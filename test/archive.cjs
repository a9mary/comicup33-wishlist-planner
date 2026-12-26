const assert=require('node:assert/strict'),fs=require('node:fs'),z=require('node:zlib'),vm=require('node:vm');
const start=require('./local.cjs');
const decode=vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/client/shared.js','utf8')+';decode');
const [one,two]=JSON.parse(z.gunzipSync(fs.readFileSync(__dirname+'/../dist/client/data/0.bin'))).slice(0,2).map(a=>({...decode(a)}));
Object.assign(one,{rating:4,stamp:'pickup',unit:5000,qty:2,paid:10000,memo:'本机测试备注',rush:true,opens:'10:15'});
two.rating=3;
const legacy={wishes:{[one.id]:one},visited:[one.booth],order:[one.booth[0]+'馆 '+one.row+' 排'],follow:['原神'],block:['第五人格'],only:false,hide:false};
const state={...legacy,path:{start:'1',back:true}};
async function test(){
 const admin=require('crypto').randomBytes(24).toString('hex');
 const old=async db=>Promise.all(['daily_totals','shared_lists','room_presence'].map(table=>db.prepare('SELECT * FROM '+table).first()));
 let previous;
 const {origin,db,close}=await start(true,{ADMIN_KEY:admin},async(db,name)=>{
  if(!name.startsWith('0002'))return;
  await db.batch([
   db.prepare("INSERT INTO shared_lists VALUES('prior','owner',6,'old-wishlist',9999999999)"),
   db.prepare("INSERT INTO room_presence VALUES('member','prior',9999999999)"),
   db.prepare("INSERT INTO daily_totals(day,opens) VALUES('2026-01-10',678)")
  ]);
  previous=await old(db)
 });
 const code='A'.repeat(32);
 const post=async(body,status,token=code)=>{
  const res=await fetch(origin+'/api/archive',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await res.json();assert.equal(res.status,status,body.action+' '+JSON.stringify(result).slice(0,100));
  assert.match(res.headers.get('cache-control'),/no-store/);return result
 };
 try{
  assert.deepEqual(await old(db),previous);
  await post({action:'read'},401,'A'.repeat(20));
  await post({action:'read'},404);
  await post({action:'create',state},200);
  await post({action:'create',state:{...state,wishes:{}}},409);
  assert(!JSON.stringify(await db.prepare('SELECT * FROM personal_archives').first()).includes(code));
  await post({action:'write',state:{...state,wishes:{}},revision:1},409);
  await post({action:'write',state:{...state,unknown:'data'},revision:1},400);
  const other={...state,wishes:{...state.wishes,[two.id]:two}};
  await post({action:'write',state:other,revision:1},200);
  await post({action:'write',state,revision:1},409);
  assert.deepEqual((await post({action:'read'},200)).state,other);
  assert.deepEqual((await post({action:'snapshot',revision:1},200)).state,state);
  await post({action:'snapshot',revision:1},404,'B'.repeat(32));
  const stats=async()=>await (await fetch(origin+'/api/admin/usage',{headers:{authorization:'Bearer '+admin}})).json();
  const report=await stats();
  assert.deepEqual(report.archives,{total:1,added:1,active:1,average:2,failures:2});
  assert(!JSON.stringify(report).includes(one.memo));
  const compete=async rating=>fetch(origin+'/api/archive',{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/json'},
   body:JSON.stringify({action:'write',revision:2,state:{...state,wishes:{[one.id]:{...one,rating}}}})});
  const races=await Promise.all([compete(3),compete(5)]);
  assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
  for(let i=3;i<15;i++)await post({action:'write',revision:i,state,checkpoint:true},200);
  const snapshots=(await post({action:'history'},200)).versions;
  assert.equal(snapshots.length,8);assert.equal(snapshots.at(-1).revision,1);
  await post({action:'delete',revision:15},400);
  await post({action:'delete',revision:1,confirm:true},409);
  await post({action:'delete',revision:15,confirm:true},200);
  await post({action:'read'},404);await post({action:'snapshot',revision:1},404);
  assert.equal((await stats()).archives.total,0);
  assert.deepEqual(await old(db),previous);
  console.log('PASS additive migration, legacy tables unchanged, key separation, version races, empty guard, history, stats, explicit deletion')
 }finally{await close()}
}
module.exports={one,two,state,legacy};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1})
