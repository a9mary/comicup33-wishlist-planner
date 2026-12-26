// The site bundler prepends shared.js, the catalog metadata and the rank index URL.
const parts=new Map();
let token=0,themeNames,rankRequest,pending;
const recent=new Map();
async function unpack(url){
 for(let attempt=0;;attempt++){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),18000);
  try{
   const res=await fetch(url,{signal:controller.signal,cache:attempt?'reload':'default'});
   if(!res.ok||!res.body)throw Error(res.status);
   const stream=res.body.pipeThrough(new DecompressionStream('gzip'));
   return await new Response(stream).arrayBuffer()
  }catch(e){if(attempt)throw e}
  finally{clearTimeout(timer)}
 }
}
function part(n){
 if(!parts.has(n))parts.set(n,(async()=>{
   const data=await unpack('data/'+n+'.bin');
   const json=JSON.parse(new TextDecoder().decode(data));
   if(json.length!==Math.min(boot.size,boot.count-n*boot.size))throw Error('size');
   return json.map(decode)
 })().catch(e=>{parts.delete(n);throw e}));
 return parts.get(n)
}
function ranks(){
 if(!rankRequest)rankRequest=unpack(rankUrl).then(buf=>{
  if(buf.byteLength!==boot.count*4)throw Error('index size');
  return new DataView(buf)
 }).catch(e=>{rankRequest=null;throw e});
 return rankRequest
}
function makeMatcher(f){
 const allow=ipTest(f.follow),block=ipTest(f.block), cache=new Map();
 return theme=>{
  if(!cache.has(theme)){
   const t=ipKeyOf(theme);
   cache.set(theme,(!f.only||allow(t))&&(!f.hide||!block(t)));
  }
  return cache.get(theme)
 }
}
async function loadParts(indices,id){
 let cursor=0,complete=0;
 async function next(){
  while(cursor<indices.length&&id===token){
   await part(indices[cursor++]);
   complete++;
   if(id===token&&indices.length>1)postMessage({id,progress:Math.round(100*complete/indices.length)})
  }
 }
 await Promise.all(Array.from({length:Math.min(4,indices.length)},next))
}
let ipKey='',positions,ipStats;
function tally(){
 const themes=new Map(),types={};
 return {
  add(theme,type){theme=ipName(theme);themes.set(theme,(themes.get(theme)||0)+1);types[type]=(types[type]||0)+1},
  finish(){return {types,themes:[...themes].sort((a,b)=>b[1]-a[1])}}
 }
}
async function ipPage(id,f,start){
 const key=JSON.stringify([f.only&&f.follow,f.hide&&f.block,f.type,f.cat,f.ip,f.hall,f.aisles]);
 if(key!==ipKey){
  const index=await ranks();
  if(id!==token)return;
  const accepted=makeMatcher(f),names=themeNames.concat(''),sum=tally();
  const flags=names.map(s=>(!f.ip||ipName(s)===f.ip)&&accepted(s));
  positions=[];
  for(let i=0;i<boot.count;i++){
   const t=index.getUint16(4*i,true);
   if(f.hall){
    const [hall,row]=rankRows[index.getUint8(4*i+3)];
    if(hall!==f.hall||f.aisles?.length&&!f.aisles.includes(row))continue
   }
   if(!flags[t])continue;
   const type=rankTypes[index.getUint8(4*i+2)];
   if(f.cat&&!typesByCat[f.cat].includes(type)||f.type&&type!==f.type)continue;
   positions.push(i);sum.add(names[t],type)
  }
  ipKey=key;ipStats=sum.finish()
 }
 const hits=positions.slice(start,start+boot.page);
 const shard=i=>Math.floor(i/boot.size);
 const needed=[...new Set(hits.filter(i=>i>=boot.first.length).map(shard))];
 await loadParts(needed,id);
 if(id!==token)return;
 const rows=await Promise.all(hits.map(async i=>i<boot.first.length?decode(boot.first[i]):(await part(shard(i)))[i%boot.size]));
 if(id===token)postMessage({id,rows,count:positions.length,stats:ipStats})
}
async function remotePage(id,page,filters){
 const {only,hide,follow,block,...f}=filters;
 if(only||hide&&block.length){
  const accept=makeMatcher(filters);
  f.allowed=[];
  themeNames.concat('').forEach((name,i)=>{if(accept(name))f.allowed.push(i)})
 }
 const body=JSON.stringify({version:searchVersion,page,f});
 const hit=recent.get(body);
 if(hit&&hit.until>Date.now()){postMessage({id,...hit.result});return}
 const controller=pending=new AbortController();
 const timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch('/api/search',{method:'POST',signal:controller.signal,
   headers:{'Content-Type':'application/json'},body});
  if(response.status===409){
   if(id===token)postMessage({id,error:'version'});
   return
  }
  if(!response.ok)throw Error('search '+response.status);
  const {version,count,rows,stats}=await response.json();
  if(id!==token)return;
  if(version!==searchVersion||!Number.isInteger(count)||count<0||count>boot.count||
   rows.length!==Math.max(0,Math.min(boot.page,count-(page-1)*boot.page)))throw Error('search response');
  stats.themes=stats.themes.map(([t,n])=>[ipName(themeNames[t]||''),n]);
  const result={count,rows:rows.map(decode),stats};
  if(recent.size>=12)recent.delete(recent.keys().next().value);
  recent.set(body,{until:Date.now()+120000,result});
  postMessage({id,...result})
 }finally{
  clearTimeout(timer);
  if(pending===controller)pending=null
 }
}
onmessage=async({data})=>{
 if(data.themeNames){themeNames=data.themeNames;indexNames(themeNames);return}
 const {id,page,f}=data;
 token=id;
 pending?.abort();
 if(data.cancel)return;
 try{
 const start=(page-1)*boot.page;
 const {terms}=queryPlan(f.q,f.strict);
 if(!f.rich&&!terms.length&&!f.first&&!f.status&&f.sort==='hot'){
  if(f.hall||f.ip||f.type||f.cat||f.only||(f.hide&&f.block.length)){
   await ipPage(id,f,start);
   return
  }else{
   const rows=page===1?boot.first.map(decode):(await part(Math.floor(start/boot.size))).slice(start%boot.size,start%boot.size+boot.page);
   if(id===token)postMessage({id,rows,count:boot.count});return
  }
 }
 await remotePage(id,page,f)
 }catch(e){if(id===token){token=-1;postMessage({id,error:String(e)})}}
}
