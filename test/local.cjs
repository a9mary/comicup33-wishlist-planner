// Ephemeral local runtime, with no link to a hosted database or external network.
const {Miniflare,convertV4MiniflareOptions}=require('miniflare');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
async function start(initDB=true,bindings={},beforeMigration){
 const mf=new Miniflare(convertV4MiniflareOptions({
  host:'127.0.0.1',port:0,cf:false,modules:true,scriptPath:path.join(root,'dist/server/index.js'),
  compatibilityDate:'2026-12-01',d1Databases:['DB'],d1Persist:false,bindings,outboundService:()=>new Response(null,{status:403}),
  assets:{directory:path.join(root,'dist/client'),binding:'ASSETS',run_worker_first:true,
   routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:true}}
 }));
 try{
  const {origin}=await mf.ready;
  if(!initDB)return {origin,close:()=>mf.dispose()};
  const db=await mf.getD1Database('DB');
  for(const file of fs.readdirSync(path.join(root,'drizzle')).filter(n=>n.endsWith('.sql')).sort()){
   if(beforeMigration)await beforeMigration(db,file);
   const sql=fs.readFileSync(path.join(root,'drizzle',file),'utf8');
   for(const statement of sql.split('--> statement-breakpoint'))await db.prepare(statement.trim()).run()
  }
  return {origin,db,close:()=>mf.dispose()}
 }catch(e){await mf.dispose();throw e}
}
module.exports=start;
const boot=require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'dist/client/data/start.js'),'utf8')+';boot');
start.demo=boot.demo;
start.storageKey=boot.demo?'mary.cp33.demo.v1':'mary.cp33.v1';
if(require.main===module)start().then(({origin})=>console.log(origin));
