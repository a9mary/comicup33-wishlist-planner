// Public catalog APIs never return site metrics.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>alphabet[b&31]).join('');
async function digest(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
const lifetime=30*86400, maxSize=1400000;
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const invalid=()=>json({error:'invalid'},400);
const isKey=k=>typeof k==='string'&&/^[A-HJ-NP-Z2-9]{20}$/.test(k);
const list=v=>Array.isArray(v)&&v.length<=2500&&v.every(x=>typeof x==='string'&&x.length<=128);
const keys=['id','title','type','theme','tags','circle','authors','cover','hot','status','booth','boothName','first','cat','bRank','tRank','hall','row','rating'];
const stringKeys=new Set(['title','type','theme','tags','circle','authors','cover','status','booth','boothName','row']);
const kinds=[[],['漫画','图集','海报集'],['小说'],['图文志'],['卡片','亚克力','徽章','色纸','纸胶带','COS','手办','其他'],['音乐','GAME','其他作品集']];
function planValid(d){
 if(d.stamp!==undefined&&!['bought','soldout','free','received','pickup'].includes(d.stamp))return false;
 if(d.rush!==undefined&&typeof d.rush!=='boolean')return false;
 for(const k of ['unit','paid','qty'])if(d[k]!==undefined&&(!Number.isSafeInteger(d[k])||d[k]<(k==='qty'?1:0)||d[k]>(k==='qty'?999:99999900)))return false;
 if(d.opens!==undefined&&(typeof d.opens!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.opens)))return false;
 return d.memo===undefined||typeof d.memo==='string'&&d.memo.length<=100
}
function validate(s){
 if(!s||!list(s.visited)||!list(s.order)||!s.wishes||typeof s.wishes!=='object'||Array.isArray(s.wishes))return false;
 const rows=Object.entries(s.wishes);
 if(rows.length>2500||Object.keys(s).some(k=>!['order','visited','wishes'].includes(k)))return false;
 for(const [id,d] of rows){
  if(!d||String(d.id)!==id||d.id<1||d.rating<1||d.rating>5||d.first>1||d.hall>9&&d.hall!==99||!kinds[d.cat]?.includes?.(d.type))return false;
  for(const k of keys){
   const v=d[k];
   if(stringKeys.has(k)?typeof v!=='string'||v.length>1024:!Number.isSafeInteger(v)||(k!=='hot'&&v<0))return false
  }
  if(Object.keys(d).some(k=>!['stamp','rush','unit','qty','paid','opens','memo'].includes(k)&&!keys.includes(k))||!/^[A-Z甲乙丙丁戊己庚辛壬癸]{0,6}$/.test(d.row))return false;
  if(!planValid(d))return false
 }
 return true
}
async function tallyUsage(req,db){
 if(req.method!=='POST'||req.headers.get('sec-fetch-site')==='cross-site'||!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>128)return invalid();
 const data=await req.json().catch(()=>null);
 if(!['open','wish','route','map'].includes(data?.event))return invalid();
 const day=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
 const open=data.event==='open';
 await db.prepare(`INSERT INTO daily_totals (day,opens,browsers,new_browsers,small_screens,wishlist_opens,route_opens,map_opens)
 VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(day) DO UPDATE SET opens=opens+excluded.opens,browsers=browsers+excluded.browsers,new_browsers=new_browsers+excluded.new_browsers,small_screens=small_screens+excluded.small_screens,wishlist_opens=wishlist_opens+excluded.wishlist_opens,route_opens=route_opens+excluded.route_opens,map_opens=map_opens+excluded.map_opens`)
 .bind(day,+open,+(open&&data.daily===true),+(open&&data.fresh===true),+(open&&data.small===true),+(data.event==='wish'),+(data.event==='route'),+(data.event==='map')).run();
 return new Response(null,{status:204})
}
async function onlineCount(db,room,client,now){
 if(!isKey(client))return;
 const token=await digest(room+client);
 const batch=await db.batch([
  db.prepare('DELETE FROM room_presence WHERE token IN (SELECT token FROM room_presence WHERE expiry<=? LIMIT 24)').bind(now),
  db.prepare('INSERT INTO room_presence (token,room,expiry) VALUES(?,?,?) ON CONFLICT(token) DO UPDATE SET expiry=excluded.expiry').bind(token,room,now+90000),
  db.prepare('SELECT count(*) AS n FROM room_presence WHERE room=? AND expiry>?').bind(room,now)
 ]);
 return batch[2].results[0].n
}
async function collaborate(req,db){
 if(req.method!=='POST')return json({error:'POST required'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return invalid();
 if(+req.headers.get('content-length')>maxSize)return json({error:'size'},413);
 let input;
 try{
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>maxSize)return json({error:'size'},413);
  input=JSON.parse(new TextDecoder().decode(bytes))
 }catch{return invalid()}
 if(!input||typeof input!=='object')return invalid();
 const {action,revision,state}=input,now=Math.floor(Date.now()/1000);
 if(!['create','read','write','close'].includes(action))return invalid();
 if(action==='create'||action==='write'){
  if(Object.keys(state?.wishes||{}).length>2500)return json({error:'size'},413);
  if(!validate(state))return invalid()
 }
 const code=action==='create'?randomKey():input.code;
 if(!isKey(code))return invalid();
 const room=await digest(code);
 const missing=()=>json({error:'missing'},404);
 if(action==='create'){
  const owner=randomKey();
  await db.batch([
   db.prepare('DELETE FROM shared_lists WHERE room IN (SELECT room FROM shared_lists WHERE expires<=? LIMIT 16)').bind(now),
   db.prepare('INSERT INTO shared_lists(room,owner,revision,contents,expires) VALUES(?,?,1,?,?)').bind(room,await digest(owner),JSON.stringify(state),now+lifetime)
  ]);
  return json({code,owner,revision:1})
 }
 if(action==='close'){
  if(!isKey(input.owner))return missing();
  const closed=await db.prepare('DELETE FROM shared_lists WHERE room=? AND owner=?').bind(room,await digest(input.owner)).run();
  if(closed.meta.changes)await db.prepare('DELETE FROM room_presence WHERE room=?').bind(room).run().catch(()=>{});
  return closed.meta.changes?json({closed:true}):missing()
 }
 if(!Number.isSafeInteger(revision)||revision<0)return invalid();
 if(action==='write'){
  const update=await db.prepare('UPDATE shared_lists SET contents=?,revision=revision+1,expires=? WHERE room=? AND revision=? AND expires>?').bind(JSON.stringify(state),now+lifetime,room,revision,now).run();
  if(update.meta.changes)return json({revision:revision+1})
 }
 const record=await db.prepare('SELECT revision,CASE WHEN revision<>? THEN contents END AS contents FROM shared_lists WHERE room=? AND expires>?').bind(revision,room,now).first();
 if(!record)return missing();
 const online=await onlineCount(db,room,input.client,now).catch(()=>undefined);
 return json({online,revision:record.revision,...(record.contents?{state:JSON.parse(record.contents)}:{})},action==='write'?409:200)
}
// The administrator only receives the counters already collected by tallyUsage.
// ADMIN_KEY must be supplied at runtime, never in the bundle or the URL.
async function adminUsage(req,env){
 const url=new URL(req.url);
 const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname);
 if(!local&&url.protocol!=='https:')return json({error:'https'},403);
 if(req.method!=='GET')return json({error:'method'},405);
 if(req.headers.get('sec-fetch-site')==='cross-site')return json({error:'origin'},403);
 const secret=env.ADMIN_KEY;
 if(typeof secret!=='string'||secret.length<32)return json({error:'disabled'},503);
 const auth=req.headers.get('authorization')||'';
 if(!auth.startsWith('Bearer ')||auth.length>519)return json({error:'unauthorized'},401);
 const encode=new TextEncoder();
 const hash=value=>crypto.subtle.digest('SHA-256',encode.encode(value));
 const [given,expected]=await Promise.all([hash(auth.slice(7)),hash(secret)]);
 if(!crypto.subtle.timingSafeEqual(given,expected))return json({error:'unauthorized'},401);
 const now=Date.now(),today=new Date(now+28800000).toISOString().slice(0,10);
 const {results}=await env.DB.prepare(`SELECT day,opens,browsers,new_browsers,small_screens,
  wishlist_opens,route_opens,map_opens FROM daily_totals WHERE day<=? ORDER BY day`).bind(today).all();
 const archives=await archiveUsage(env.DB,today).catch(()=>null);
 return json({now,today,rows:results,archives,local,sample:local&&env.ADMIN_SAMPLE==='1'})
}
export default {
 async fetch(req,env,ctx){
  const path=new URL(req.url).pathname;
  if(path==='/api/archive'){
   try{return await personalArchive(req,env.DB)}
   catch{return json({error:'unavailable'},503)}
  }
  if(path==='/api/admin/usage'){
   try{return await adminUsage(req,env)}
   catch{return json({error:'unavailable'},503)}
  }
  if(path==='/api/search'){
   try{return await searchCatalog(req,env,ctx)}
   catch{return json({error:'unavailable'},503)}
  }
  if(path==='/api/count'){
   try{return await tallyUsage(req,env.DB)}catch{return json({error:'unavailable'},503)}
  }
  if(path==='/api/list'){
   try{return await collaborate(req,env.DB)}
   catch{return json({error:'unavailable'},503)}
  }
  if(path==='/'||path==='/index.html')return new Response(home,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'}});
  return env.ASSETS?env.ASSETS.fetch(req):new Response('Not found',{status:404})
 }
}
