// Personal archives are opt-in. Never accept team codes or expose the token in a URL.
function validArchive(s){
 if(!s||!validate({wishes:s.wishes,order:s.order,visited:s.visited})||!list(s.follow)||!list(s.block)||typeof s.only!=='boolean'||typeof s.hide!=='boolean')return false;
 if(!s.path||!['1','2','3','4','5','6','8'].includes(s.path.start)||typeof s.path.back!=='boolean')return false;
 if(Object.keys(s.path).length!==2||Object.keys(s).some(k=>!['wishes','order','visited','follow','block','only','hide','path'].includes(k)))return false;
 // A legacy batch has literal ".(null)" cover extensions.
 return Object.values(s.wishes).every(d=>!d.cover||/^\/?[\w./%-]+(?:\.\(null\))?$/.test(d.cover))
}
async function archiveUsage(db,today){
 return db.prepare(`SELECT count(*) AS total,coalesce(sum(created=?),0) AS added,
  coalesce(sum(active=?),0) AS active,round(avg(items),1) AS average,
  coalesce((SELECT failures FROM archive_errors WHERE day=?),0) AS failures
  FROM personal_archives`).bind(today,today,today).first()
}
async function personalArchive(req,db){
 const url=new URL(req.url);
 if(url.protocol!=='https:'&&!['127.0.0.1','localhost','[::1]'].includes(url.hostname))return json({error:'https'},403);
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')||
    req.headers.get('sec-fetch-site')==='cross-site')return invalid();
 const header=req.headers.get('authorization')||'';
 if(!/^Bearer [A-HJ-NP-Z2-9]{32}$/.test(header))return json({error:'key'},401);
 const token=await digest('cp33-personal:'+header.slice(7));
 if(Number(req.headers.get('content-length'))>maxSize)return json({error:'size'},413);
 const bytes=await req.arrayBuffer();
 if(bytes.byteLength>maxSize)return json({error:'size'},413);
 let input;
 try{input=JSON.parse(new TextDecoder().decode(bytes))}catch{return invalid()}
 const {action,revision,state}=input||{};
 const now=Date.now(),day=new Date(now+28800000).toISOString().slice(0,10);
 const query=(sql,...args)=>db.prepare(sql).bind(...args);
 const missing=()=>json({error:'missing'},404);
 const fail=async(error,status)=>{
  await query('INSERT INTO archive_errors(day,failures) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET failures=failures+1',day).run().catch(()=>{});
  return json({error},status)
 };
 const readCurrent=async()=>{
  const row=await query('SELECT revision,saved,active,contents FROM personal_archives WHERE token=?',token).first();
  if(!row)return missing();
  if(row.active!==day)await query('UPDATE personal_archives SET active=? WHERE token=? AND active<?',day,token,day).run();
  return json({revision:row.revision,saved:row.saved,...(row.revision===revision?{}:{state:JSON.parse(row.contents)})})
 };
 if(action==='read')return readCurrent();
 if(action==='history'){
  if(!await query('SELECT 1 AS ok FROM personal_archives WHERE token=?',token).first())return missing();
  const {results}=await query('SELECT revision,items,saved,major FROM archive_history WHERE token=? ORDER BY revision DESC',token).all();
  return json({versions:results})
 }
 if(action==='snapshot'&&Number.isSafeInteger(revision)){
  const row=await query('SELECT contents,saved FROM archive_history WHERE token=? AND revision=?',token,revision).first();
  return row?json({state:JSON.parse(row.contents),saved:row.saved,revision}):missing()
 }
 if(action!=='create'&&(!Number.isSafeInteger(revision)||revision<1))return invalid();
 if(action==='delete'&&input.confirm===true){
  const [,removed]=await db.batch([
   query('DELETE FROM archive_history WHERE token=? AND EXISTS (SELECT 1 FROM personal_archives WHERE token=? AND revision=?)',token,token,revision),
   query('DELETE FROM personal_archives WHERE token=? AND revision=?',token,revision)
  ]);
  return removed.meta.changes?json({deleted:true}):json({error:'conflict'},409)
 }
 if(!['create','write'].includes(action)||!validArchive(state))return invalid();
 const contents=JSON.stringify(state),count=Object.keys(state.wishes).length;
 try{
  if(action==='create'){
   const result=await query('INSERT OR IGNORE INTO personal_archives(token,revision,contents,items,created,active,saved) VALUES(?,1,?,?,?,?,?)',
    token,contents,count,day,day,now).run();
   return result.meta.changes?json({revision:1,saved:now}):json({error:'exists'},409)
  }
  const info=await query('SELECT revision,items FROM personal_archives WHERE token=?',token).first();
  if(!info)return missing();
  if(info.revision!==revision)return fail('conflict',409);
  if(info.items>0&&!count&&input.confirmEmpty!==true)return fail('empty',409);
  // Atomic checkpoint and compare-and-swap. Keep the first pre-write state
  // of each of the last seven days with edits, plus seven recent major edits.
  const major=+(input.checkpoint===true||count<info.items);
  const [,update]=await db.batch([
   query(`INSERT OR IGNORE INTO archive_history(token,revision,contents,items,day,saved,major)
     SELECT token,revision,contents,items,?,saved,? FROM personal_archives
     WHERE token=? AND revision=? AND (?=1 OR NOT EXISTS
      (SELECT 1 FROM archive_history WHERE token=? AND day=?))`,day,major,token,revision,major,token,day),
   query('UPDATE personal_archives SET revision=revision+1,contents=?,items=?,saved=?,active=? WHERE token=? AND revision=?',
    contents,count,now,day,token,revision),
   query(`DELETE FROM archive_history WHERE token=? AND revision NOT IN
     (SELECT min(revision) FROM archive_history WHERE token=? GROUP BY day ORDER BY day DESC LIMIT 7)
     AND revision NOT IN (SELECT revision FROM archive_history WHERE token=? AND major=1 ORDER BY revision DESC LIMIT 7)`,token,token,token)
  ]);
  if(!update.meta.changes)return fail('conflict',409);
  return json({revision:revision+1,saved:now})
 }catch{return fail('unavailable',503)}
}
