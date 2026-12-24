// The site bundler prepends shared.js, the catalog metadata and the rank index URL.
const parts=new Map();
let token=0,lastKey='',found,themeNames,rankRequest;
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
   const data=await unpack('data/'+n+'.bin'+(typeof n==='string'?'?v=7':''));
   const json=JSON.parse(new TextDecoder().decode(data));
   if(typeof n==='number'&&json.length!==Math.min(boot.size,boot.count-n*boot.size))throw Error('size');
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
const allParts=Array.from({length:boot.parts},(_,i)=>i);
let ipKey='',positions,ipStats,stats;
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
onmessage=async({data})=>{
 if(data.themeNames){themeNames=data.themeNames;indexNames(themeNames);return}
 const {id,page,f}=data;
 token=id;
 try{
 const start=(page-1)*boot.page;
 const {terms}=queryPlan(f.q,f.strict);
 if(!f.rich&&!terms.length&&!f.first&&!f.status&&f.sort==='hot'){
  if(f.hall||f.ip||f.type||f.cat||f.only||(f.hide&&f.block.length)){
   if(!allParts.every(i=>parts.has(i))){
    await ipPage(id,f,start);
    return
   }
  }else{
   const rows=page===1?boot.first.map(decode):(await part(Math.floor(start/boot.size))).slice(start%boot.size,start%boot.size+boot.page);
   if(id===token)postMessage({id,rows,count:boot.count});return
  }
 }
 const key=JSON.stringify(f);
 if(key!==lastKey){
 const ids=f.rich?['details/cards']:allParts;
 await loadParts(ids,id);
 if(id!==token)return;
 const all=await Promise.all(ids.map(part));
 if(id!==token)return;
 const accepted=makeMatcher(f),sum=tally();
 found=[];
 for(const list of all)for(const d of list)if(matches(d,f,terms,accepted)){found.push(d);sum.add(d.theme,d.type)}
 if(f.sort==='bRank')found.sort((a,b)=>a.bRank-b.bRank);
 lastKey=key;stats=sum.finish()
 }
 if(id!==token)return;
 const rows=found.slice(start,start+boot.page).map(({search,...row})=>row);
 postMessage({id,rows,count:found.length,stats});
 }catch(e){if(id===token){token=-1;postMessage({id,error:String(e)})}}
}
