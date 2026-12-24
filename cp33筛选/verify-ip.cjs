const fs=require('fs'),vm=require('vm'),z=require('zlib'),assert=require('assert/strict');
const path='cp33/dist/client/', read=p=>fs.readFileSync(path+p);
let all=[];
for(let i=0;i<39;i++)all.push(...JSON.parse(z.gunzipSync(read('data/'+i+'.bin'))));
let names=JSON.parse(read('data/themes.json')).map(t=>t[0]);
let norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
function setup(failOnce=false){
 let requests=[],response,id=0;
 const env=vm.createContext({Response,DecompressionStream,TextDecoder,AbortController,setTimeout,clearTimeout,fetch:async url=>{
  const p=url.split('?')[0];requests.push(p);
  if(failOnce){failOnce=false;return new Response(null,{status:503})}
  return new Response(read(p))
 },postMessage:r=>{if(!r.progress)response=r}});
 vm.runInContext(read('filter.js').toString(),env);
 env.onmessage({data:{themeNames:names}});
 return async (query,page=1)=>{
 const f={only:true,hide:false,follow:['罗小黑'],block:[],q:'',cat:0,first:'',status:'',sort:'hot',rich:false,...query};response=null;requests.length=0;
 await env.onmessage({data:{id:++id,f,page}});
 assert(response&&!response.error,'worker error '+response?.error);
 const src=f.rich?JSON.parse(z.gunzipSync(read('data/details/cards.bin'))):all;
 const allowed=s=>!f.only||f.follow.some(t=>norm(s).includes(norm(t)));
 const blocked=s=>f.hide&&f.block.some(t=>norm(s).includes(norm(t)));
 const expected=src.filter(d=>allowed(d[3])&&!blocked(d[3])&&(!f.cat||d[13]===f.cat)&&(!f.first||+f.first===d[12])&&(!f.status||f.status===d[9])&&(!f.q||[d[1],...d.slice(3,7),d[10],d[11]].some(s=>norm(s).includes(norm(f.q)))));
 if(f.sort==='bRank')expected.sort((a,b)=>a[14]-b[14]);
 assert.equal(response.count,expected.length);
 assert.deepEqual([...response.rows].map(d=>d.id),expected.slice((page-1)*30,page*30).map(d=>d[0]));
 const size=requests.reduce((t,p)=>t+read(p).length,0);
 console.log(JSON.stringify(query),page,response.count,requests.length,size);
 return response
 }
}
(async()=>{
 const one=setup();
 await one({});await one({},2);await one({},1);
 await setup()({follow:['崩坏星穹铁道']});await setup()({follow:['Ave Mujica']});
 await setup()({only:false,hide:true,block:['原神']});
 await setup()({follow:['罗小黑','明日方舟'],hide:true,block:['终末地']});
 await setup(true)({follow:['没有这个ip名字']});
 await one({rich:true});await one({cat:2});await one({sort:'bRank',first:'1'});await one({});await one({only:false,q:'叶修',strict:true});await one({only:false},3894);
})().catch(e=>{console.error(e);process.exitCode=1});

