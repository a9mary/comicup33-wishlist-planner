// Local preview only. Reuse Wrangler's local database, never contact Cloudflare.
const {Miniflare,convertV4MiniflareOptions}=require('miniflare');
const {randomBytes}=require('node:crypto');
const path=require('node:path'),fs=require('node:fs');
const absolute=file=>path.join(__dirname,file);
async function startAdmin(){
 const config=JSON.parse(fs.readFileSync(absolute('wrangler.jsonc'),'utf8'));
 const password=randomBytes(24).toString('base64url');
 const mf=new Miniflare(convertV4MiniflareOptions({
  host:'127.0.0.1',port:0,cf:false,modules:true,scriptPath:absolute(config.main),
  compatibilityDate:config.compatibility_date,bindings:{ADMIN_KEY:password},
  d1Databases:{DB:config.d1_databases.find(b=>b.binding==='DB').database_id},
  resourcePersistencePath:absolute('.wrangler/state/v3'),outboundService:()=>new Response(null,{status:403}),
  assets:{directory:absolute(config.assets.directory),binding:'ASSETS',run_worker_first:true,
   routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:true}}
 }));
 try{
  const {origin}=await mf.ready,db=await mf.getD1Database('DB');
  await db.prepare('SELECT COUNT(*) AS n FROM daily_totals').first();
  return {origin,password,close:()=>mf.dispose()}
 }catch(e){await mf.dispose();throw e}
}
module.exports=startAdmin;
if(require.main===module)startAdmin().then(({origin,password})=>{
 console.log('\n  CP33 | 本地管理后台（不包含线上访问量）\n');
 console.log('  打开   '+origin+'/admin/');
 console.log('  本次管理密钥   '+password);
 console.log('\n  保持窗口打开。按 Ctrl+C 停止，密钥随即失效。')
}).catch(e=>{console.error(e.message);process.exitCode=1})
