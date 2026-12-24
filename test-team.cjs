const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=p=>fs.readFileSync('dist/client/'+p,'utf8');
const source=js('team.js');
const lib=vm.createContext({crypto:globalThis.crypto,key:'local',stopName:d=>d.booth||'未标注-'+d.id});
vm.runInContext(js('data/start.js')+'\n'+js('shared.js')+'\n'+source.slice(0,source.indexOf('let busyRoom')),lib);
const sample=vm.runInContext('boot.first.slice(0,4).map(a=>({...decode(a),rating:3}))',lib);
(async()=>{
 const origin='http://127.0.0.1:'+(Number(process.argv[2])||8787);
 const call=async (params,status=200)=>{
  const res=await fetch(origin+'/api/list',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
  assert.equal(res.status,status);return res.json()
 };
 const root=await fetch(origin,{signal:AbortSignal.timeout(15000)});
 const home=await root.text();
 console.log('home',root.status,'new app',home.includes('teamBox'));
 assert(home.includes('teamBox'));
 assert.equal(home.trim(),js('index.html').trim(),'Local build and server differ. Check the port.');
 for(const asset of ['/data/0.bin','/catalog.js','/team.css']){
  const response=await fetch(origin+asset,{signal:AbortSignal.timeout(15000)});
  console.log(asset,response.status,response.headers.get('content-type'));
  assert.equal(response.status,200);
  if(asset==='/catalog.js')assert((await response.text()).includes('saveShared'));
  else await response.body.cancel()
 }
 const base={wishes:Object.fromEntries(sample.slice(0,3).map(d=>[d.id,d])),visited:[],order:[]};
 const {code,owner}=await call({action:'create',state:base});
 try{
 const read=revision=>call({action:'read',code,revision});
 assert.deepEqual((await read(0)).state,structuredClone(base));
 assert.equal((await read(1)).state,undefined);
 if(!process.argv.includes('--published')){
  for(const [client,n] of [['A'.repeat(20),1],['B'.repeat(20),2],['B'.repeat(20),2]])assert.equal((await call({action:'read',code,revision:1,client})).online,n);
 }
 assert.equal(lib.parseCode('CP33-'+code.match(/.{4}/g).join('-')),code);
 const [a,b,c,d]=sample.map(r=>r.id);
 let s=structuredClone(base),t=structuredClone(base);
 s.wishes[a].stamp='bought';s.wishes[b].rating=1;delete s.wishes[c];
 t.wishes[a].rating=5;t.wishes[b].stamp='soldout';t.visited.push(t.wishes[b].booth);t.wishes[d]=sample[3];
 await call({action:'write',code,revision:1,state:s});
 const stale=await call({action:'write',code,revision:1,state:t},409);
 const m=lib.rebaseList(base,t,stale.state);
 assert.equal(m.conflict,false);
 await call({action:'write',code,revision:stale.revision,state:m.result});
 const got=(await read(0)).state;
 assert.equal(got.wishes[a].stamp,'bought');assert.equal(got.wishes[a].rating,5);
 assert.equal(got.wishes[b].stamp,'soldout');assert.equal(got.wishes[b].rating,1);
 assert(!got.wishes[c]&&got.wishes[d]);assert.equal(got.visited.length,1);
 const clash=structuredClone(base);clash.wishes[a].stamp='soldout';
 const conflict=lib.rebaseList(base,clash,s);
 assert(conflict.conflict&&conflict.result.wishes[a].stamp==='bought');
 await call({action:'write',code,revision:3,state:{...s,follow:['IP']}},400);
 await call({action:'close',code,owner:code},404);
 }finally{await call({action:'close',code,owner})}
 await call({action:'read',code,revision:0},404);
 console.log('D1 tests passed: assets, create/join, unchanged poll, concurrent add/remove/rate/stamp/visit, conflict resolution, prefs exclusion, owner close and revoked invite');
})().catch(e=>{console.error(e.message,e.cause?.code||'');process.exitCode=1});
