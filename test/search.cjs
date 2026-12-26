// Compare the shipped browser Worker + local HTTP endpoint to the original
// exhaustive match, including all stats, order and all fields of each card.
const fs=require('node:fs'),vm=require('node:vm'),z=require('node:zlib');
const assert=require('node:assert/strict');
const start=require('./local.cjs');
const read=n=>fs.readFileSync(__dirname+'/../dist/client/'+n);
const names=JSON.parse(read('data/themes.json')).map(t=>t[0]);
const logic=vm.runInNewContext(read('shared.js')+';\n'+read('aliases.js')+
 ';({decode,matches,ipName,ipTest,ipKeyOf,indexNames,queryPlan})');
logic.indexNames(names);
const load=n=>JSON.parse(z.gunzipSync(read('data/'+n+'.bin'))).map(logic.decode);
const rich=load('details/cards'),all=[];
const source=read('filter.js').toString();
const boot=vm.runInNewContext(read('data/start.js')+';boot');
for(let i=0;i<boot.parts;i++)all.push(...load(i));
function reference(f,page){
 const {terms}=logic.queryPlan(f.q,f.strict);
 const allow=logic.ipTest(f.follow),deny=logic.ipTest(f.block);
 const accept=s=>(!f.only||allow(logic.ipKeyOf(s)))&&(!f.hide||!deny(logic.ipKeyOf(s)));
 const hits=(f.rich?rich:all).filter(d=>logic.matches(d,f,terms,accept));
 const themes=new Map(),types={};
 for(const d of hits){
  const t=logic.ipName(d.theme);
  themes.set(t,(themes.get(t)||0)+1);types[d.type]=(types[d.type]||0)+1
 }
 if(f.sort==='bRank')hits.sort((a,b)=>a.bRank-b.bRank);
 const rows=hits.slice((page-1)*boot.page,page*boot.page).map(({search,...d})=>d);
 return {rows,count:hits.length,stats:{types,themes:[...themes].sort((a,b)=>b[1]-a[1])}}
}
const defaults={hall:'',aisles:[],q:'',cat:0,type:'',ip:'',strict:false,first:'',status:'',sort:'hot',
 only:false,hide:false,follow:[],block:[],rich:false};
async function main(){
 const {origin,close}=await start(false);
 try{
  let latest,id=0,requests=0,bytes,body;
  const context=vm.createContext({AbortController,setTimeout,clearTimeout,postMessage:r=>latest=r,
   fetch:async(path,options)=>{
    assert.equal(path,'/api/search');requests++;body=JSON.parse(options.body);
    const r=await fetch(origin+path,options);
    assert.equal(r.status,200);
    const data=await r.arrayBuffer();bytes=data.byteLength;
    return new Response(data)
   }});
  vm.runInContext(source,context);
  await context.onmessage({data:{themeNames:names}});
  async function check(args,page=1){
   const f={...defaults,...args},before=requests;
   latest=null;
   const t=performance.now();
   await context.onmessage({data:{id:++id,page,f}});
   const ms=Math.round(performance.now()-t);
   assert(latest&&!latest.error,JSON.stringify(latest));assert.equal(latest.id,id);
   const {id:ignored,...result}=JSON.parse(JSON.stringify(latest));
   const expected=reference(f,page);
   assert.deepEqual(result,expected);
   console.log(JSON.stringify(args),page,result.count,requests===before?'local hit':bytes+' bytes',ms+' ms');
   return result
  }
  const post=async data=>fetch(origin+'/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const version=vm.runInContext('searchVersion',context);
  const queries=boot.demo?['月光邮局','沿海列车']:['Ave Mujica','明舟'];
  const cold=await Promise.all(Array.from({length:12},(_,i)=>post({version,page:1,
   f:{...defaults,q:queries[i%2]}})));
  for(const [i,r] of cold.entries()){
   assert.equal(r.status,200);assert.equal((await r.json()).count,reference({...defaults,q:queries[i%2]},1).count)
  }
  await check({q:boot.demo?'示例':'明日方舟'});
  await check({q:boot.demo?'示例':'明日方舟'},2);
  await check({q:boot.demo?'示例':'明日方舟'});assert.equal(requests,2);
  for(const q of ['月光邮局','薄荷星球','雪松社','壹A10','初祥初手帐套组','崩铁','母鸡卡','君莫笑','全职','HP','Honkai Star Rail','ＡＶＥ　Ｍｕｊｉｃａ',
   '水月  明舟','壹Ｓ２９','Namie老師','下岗社会垃圾无害化处理再就业','YuGi','福珀斯之环','的','A','1','不存在123zzz','𠮷','!!鬼灭!!'])await check({q});
  await check({q:'崩铁',strict:true});
  await check({q:'崩铁',cat:4,type:'徽章'});
  await check({q:'原神',ip:'原神',first:'0'});
  await check({q:'社',hall:'8',aisles:['壬','辛','庚','己','戊'],sort:'bRank'},2);
  await check({q:'A',only:true,follow:['明舟','原神'],hide:true,block:['原神']});
  await check({q:'A',hide:true,block:['原神']});
  await check({q:'AB',follow:['原神'],block:['第五人格']});
  assert(!('allowed' in body.f||'follow' in body.f||'block' in body.f));
  await check({rich:true});await check({rich:true},Math.ceil(rich.length/boot.page));
  await check({q:'的',rich:true,first:'1',sort:'bRank'});
  await check({first:'0'});await check({first:'1'});
  await check({sort:'bRank'},Math.ceil(all.length/boot.page));
  await check({sort:'bRank',q:'的'},Math.min(56,Math.ceil(all.length/boot.page)));
  await check({sort:'bRank',hall:'8',first:'0'},Math.min(100,Math.ceil(all.length/boot.page)));
  for(const status of boot.status)await check({status});
  assert.equal((await post({...body,version:'stale'})).status,409);
  assert.equal((await post({...body,page:-1})).status,400);
  const responses=await Promise.all(Array.from({length:12},(_,i)=>post({...body,f:{...body.f,q:String(i),status:''}})));
  for(const r of responses){assert.equal(r.status,200);assert((await r.json()).rows.length<=boot.page)}
  console.log('PASS',id,'comparisons, 12 cold + 12 warm concurrent requests, rejected invalid/stale inputs')
 }finally{await close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
