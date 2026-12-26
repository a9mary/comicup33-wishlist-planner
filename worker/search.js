// bundle.cjs injects searchConfig and the browser's normalization / alias rules.
const cfg=searchConfig;
const pageCache=new Map(),assetCache=new Map();
const utf8=new TextDecoder();

// A burst of cold requests must not allocate a 23 MB buffer per visitor.
// Share only completed data / promises for immutable assets, never Response
// objects. Keep the originating read alive if the first user changes query.
function sharedAsset(key,ctx,load){
 if(!assetCache.has(key)){
  const pending=load().catch(error=>{assetCache.delete(key);throw error});
  assetCache.set(key,pending);
  ctx.waitUntil(pending.catch(()=>{}))
 }
 return assetCache.get(key)
}
async function loadIndex(env,url){
 const res=await env.ASSETS.fetch(new URL('/data/search.bin?v='+cfg.version,url).href);
 if(!res.ok)throw Error('index');
 const data=await res.arrayBuffer();
 if(data.byteLength!==cfg.bytes)throw Error('index size');
 const rows=new Uint32Array(data,0,(cfg.count+1)*5);
 const directory=new Uint32Array(data,rows.byteLength,65537);
 const gaps=new Uint16Array(data,rows.byteLength+directory.byteLength,directory[65536]);
 const text=new Uint16Array(data,gaps.byteOffset+gaps.byteLength);
 if(text.length!==rows[5*cfg.count])throw Error('text size');
 return {rows,directory,gaps,text}
}

// Pick the cheapest required word group. Include every alias, using its
// rarest character for candidates, then verify exact substrings in all groups.
function candidates({directory,gaps},terms){
 if(!terms.length)return null;
 let best=Infinity,ranges;
 for(const group of terms){
  const chosen=new Set();
  let cost=0;
  for(const word of group){
   let key,length=Infinity;
   for(let i=0;i<word.length;i++){
    const c=word.charCodeAt(i),n=directory[c+1]-directory[c];
    if(n<length){length=n;key=c}
   }
   if(length&&!chosen.has(key)){chosen.add(key);cost+=length}
  }
  if(cost<best){best=cost;ranges=chosen}
 }
 const hits=[];
 for(const c of ranges){
  let id=0;
  for(let p=directory[c];p<directory[c+1];p++){
   id+=gaps[p];
   if(gaps[p]!==65535)hits.push(id)
  }
 }
 if(ranges.size<=1)return hits;
 return [...new Set(hits)].sort((a,b)=>a-b)
}
function contains(text,start,end,word){
 const limit=end-word.length,first=word.charCodeAt(0);
 outer:for(let i=start;i<=limit;i++){
  if(text[i]!==first)continue;
  for(let k=1;k<word.length;k++)if(text[i+k]!==word.charCodeAt(k))continue outer;
  return true
 }
 return false
}
function selectPage(index,f,page){
 const {rows,text}=index,{terms}=queryPlan(f.q,f.strict);
 const hits=candidates(index,terms),found=[],themes=new Map(),types={};
 const status=cfg.status.indexOf(f.status);
 const allowed=f.allowed&&new Set(f.allowed);
 const positions=cfg.rankRows.map(([hall,aisle])=>
  (!f.hall||f.hall===hall)&&(!f.aisles.length||f.aisles.includes(aisle)));
 const count=hits?hits.length:cfg.count;
 for(let k=0;k<count;k++){
  const i=hits?hits[k]:k,offset=5*i;
  const packed=rows[offset+3],flags=rows[offset+4];
  const t=packed&65535,type=cfg.types[(packed>>>16)&255];
  if(!positions[packed>>>24]||allowed&&!allowed.has(t))continue;
  if(f.type&&f.type!==type||f.cat&&f.cat!==(flags&255))continue;
  if(f.first&&+f.first!==((flags>>>8)&1)||f.status&&status!==((flags>>>9)&255))continue;
  if(f.rich&&!(flags&(1<<17)))continue;
  const theme=cfg.canonical[t];
  if(f.ip&&f.ip!==theme)continue;
  if(terms.length&&!terms.every(group=>group.some(w=>contains(text,rows[offset],rows[offset+5],w))))continue;
  found.push(i);
  // Preserve first-seen order for ties. Count before applying booth sort.
  const entry=themes.get(theme);
  if(entry)entry[1]++;else themes.set(theme,[t,1]);
  types[type]=(types[type]||0)+1
 }
 const start=(page-1)*cfg.page;
 let ids;
 if(f.sort==='bRank'&&found.length>4096){
  // Booth ranks are unique and dense. Avoid sorting a whole broad result set.
  const ranked=new Uint32Array(cfg.count);
  for(const id of found)ranked[rows[5*id+2]]=id+1;
  ids=[];
  let skipped=0;
  for(let i=0;i<ranked.length&&ids.length<cfg.page;i++){
   if(ranked[i]&&skipped++>=start)ids.push(ranked[i]-1)
  }
 }else{
  if(f.sort==='bRank')found.sort((a,b)=>rows[5*a+2]-rows[5*b+2]);
  ids=found.slice(start,start+cfg.page)
 }
 return {ids,count:found.length,
  stats:{types,themes:[...themes.values()].sort((a,b)=>b[1]-a[1])}}
}

// Keep bytes, not 116k decoded objects. Only parse cards on this page.
async function readShard(env,url,n){
 const [hash,length]=cfg.shards[n];
 const res=await env.ASSETS.fetch(new URL('/data/'+n+'.bin?v='+hash,url).href);
 if(!res.ok)throw Error('shard');
 const bytes=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(bytes.length!==length)throw Error('shard size');
 return bytes
}
async function cards(env,url,index,ids,ctx){
 const groups=new Map(),result=[];
 ids.forEach((id,k)=>{
  const n=Math.floor(id/cfg.size);
  if(!groups.has(n))groups.set(n,[]);
  groups.get(n).push([id,k])
 });
 const jobs=[...groups];
 async function next(){
  while(jobs.length){
   const [n,items]=jobs.pop(),bytes=await sharedAsset(n,ctx,()=>readShard(env,url,n));
   for(const [id,k] of items){
    const end=(id+1)%cfg.size===0||id+1===cfg.count?bytes.length:index.rows[5*(id+1)+1];
    result[k]=JSON.parse(utf8.decode(bytes.subarray(index.rows[5*id+1],end-1)))
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(4,jobs.length)},next));
 return result
}
function validSearch(f,page){
 return Number.isInteger(page)&&page>=1&&page<=Math.ceil(cfg.count/cfg.page)&&
  f&&typeof f.q==='string'&&f.q.length<=4096&&f.q.trim().split(/\s+/).length<=128&&
  ['hall','type','ip','status'].every(k=>typeof f[k]==='string'&&f[k].length<=1024)&&
  Array.isArray(f.aisles)&&f.aisles.length<=128&&f.aisles.every(v=>typeof v==='string'&&v.length<=12)&&
  Number.isInteger(f.cat)&&f.cat>=0&&f.cat<typesByCat.length&&
  ['','1','0'].includes(f.first)&&['hot','bRank'].includes(f.sort)&&
  typeof f.strict==='boolean'&&typeof f.rich==='boolean'&&
  (f.allowed==null||Array.isArray(f.allowed)&&f.allowed.length<=cfg.canonical.length&&
   f.allowed.every(t=>Number.isInteger(t)&&t>=0&&t<cfg.canonical.length))
}
async function searchCatalog(req,env,ctx){
 if(req.method!=='POST'||req.headers.get('sec-fetch-site')==='cross-site'||
  !req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>65536)return invalid();
 const body=await req.json().catch(()=>null);
 if(!body||!validSearch(body.f,body.page))return invalid();
 const {f,page,version}=body;
 if(version!==cfg.version)return json({error:'version'},409);
 // Public searches may be reused by this Worker for 5 minutes. Never retain
 // preference filters, request objects or request-bound streams in shared storage.
 const key=f.allowed==null?JSON.stringify([version,page,f]):null;
 const cached=key&&pageCache.get(key);
 if(cached&&cached.until>Date.now())return json(cached.result);
 const index=await sharedAsset('index',ctx,()=>loadIndex(env,req.url));
 const {ids,count,stats}=selectPage(index,f,page);
 const result={version,count,stats,rows:await cards(env,req.url,index,ids,ctx)};
 if(key){
  if(pageCache.size>=64)pageCache.delete(pageCache.keys().next().value);
  pageCache.set(key,{until:Date.now()+300000,result})
 }
 return json(result)
}
