// The base revision is immutable. Only these three fields leave the device.
const teamKey=key+'.team1';
const privatePrefs=({follow,block,only,hide})=>({follow,block,only,hide});
const cloneList=value=>JSON.parse(JSON.stringify(value));
const asList=({wishes,visited,order})=>cloneList({wishes,visited,order});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const formattedCode=s=>'CP33-'+s.match(/.{4}/g).join('-');
function parseCode(text){
 const code=text.normalize('NFKC').trim().toUpperCase().replace(/[\s-]/g,'');
 return code.length===24&&code.startsWith('CP33')?code.slice(4):code
}
function validateList(data){
 if(!data||!data.wishes||Array.isArray(data.wishes))throw Error('invalid');
 const items=Object.values(data.wishes);
 if(!items.length)return {wishes:{},order:[],visited:[]};
 const checked=checkBackup({format:'cp33-v1',items,order:data.order,visited:data.visited});
 return {wishes:Object.fromEntries(checked.items.map(d=>[d.id,d])),visited:checked.visited,order:checked.order}
}
// Three-way merge only local edits. Concurrent edits of one field keep the first committed value.
function rebaseList(base,local,remote){
 const result=cloneList(remote),w=result.wishes;
 let conflict=false;
 for(const id of new Set([...Object.keys(base.wishes),...Object.keys(local.wishes)])){
  const a=base.wishes[id],b=local.wishes[id],c=w[id];
  if(same(a,b))continue;
  if(!a){if(!c)w[id]=b;else if(!same(b,c))conflict=true;continue}
  if(!b){if(same(a,c))delete w[id];else if(c)conflict=true;continue}
  if(!c){conflict=true;continue}
  for(const field of ['rating','stamp','rush','unit','qty','paid','opens','memo','booth','boothName','hot','status','bRank','hall','row']){
   if(a[field]===b[field])continue;
   if(c[field]!==a[field]&&c[field]!==b[field]){conflict=true;continue}
   if(b[field]===undefined)delete c[field];else c[field]=b[field]
  }
 }
 const visits=new Set(remote.visited),active=new Set(Object.values(w).map(stopName));
 for(const k of local.visited)if(!base.visited.includes(k))visits.add(k);
 for(const k of base.visited)if(!local.visited.includes(k))visits.delete(k);
 result.visited=[...visits].filter(k=>active.has(k));
 if(!same(local.order,base.order)){
  if(same(remote.order,base.order))result.order=local.order;
  else if(!same(remote.order,local.order))conflict=true
 }
 return {result,conflict}
}
let heartbeat=0,activeClients=0;
const windowKey=Array.from(crypto.getRandomValues(new Uint8Array(20)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
let busyRoom=null,syncTimer,netText='',volatileRoom=false,asking=null,working=false;
function persistRoom(){
 try{
  if(room)localStorage.setItem(teamKey,JSON.stringify(room));else localStorage.removeItem(teamKey);
  volatileRoom=false
 }catch{volatileRoom=true}
}
function statusLine(text){
 if(room?.active&&activeClients&&text==='已同步')text+=' · '+activeClients+' 个窗口在线';
 netText=text;
 $('teamStatus').textContent=volatileRoom?'本机未保存 · '+text:text;
 if(room&&$('teamBox').open)$('teamProgress').textContent=room.active?$('teamStatus').textContent:'当前使用个人清单'
}
function setActiveList(list){
 const pos=$('mine').hidden?null:listPosition();
 db={...privatePrefs(db),...asList(list)};
 const quick=$('quickRating').querySelector('[data-rate]');
 if(quick&&!db.wishes[quick.dataset.rate])hideQuick();
 if($('stampBox').open&&!db.wishes[stampingId])$('stampBox').close();
 updateDetail();
 updateNav();
 if(!$('mine').hidden){renderMine();restoreList(pos)}
 for(const b of document.querySelectorAll('.saver')){
  const id=+b.dataset.add;
  if(b.classList.contains('on')!==!!db.wishes[id])b.outerHTML=saver({id})
 }
}
function showMode(){
 const active=!!room?.active;
 $('teamStrip').hidden=!active;
 $('coop').lastChild.textContent=active?'协作码':'协作';
 if(active)$('teamInfo').textContent='协作中 · '+room.code.slice(-4);
 if(!active)clearTimeout(syncTimer)
}
function changeMode(active){
 activeClients=0;heartbeat=0;
 if(room)room.active=active;
 persistRoom();showMode();hideDone=false;
 setActiveList(active?room.pending||room.base:read(true));
 cloudModeChanged();
 statusLine(active?'同步中…':'');
 if(active)pullSoon(0)
}
function saveShared(next){
 room.pending=asList(next);persistRoom();
 statusLine(room.missing?'协作已结束 · 仅本机':'待同步');
 pullSoon(80)
}
async function callRoom(payload){
 const signal=new AbortController(),timer=setTimeout(()=>signal.abort(),12000);
 try{
  const response=await fetch('/api/list',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:signal.signal});
  if(!response.ok&&response.status!==409)throw Object.assign(Error('sync'),{status:response.status});
  const data=await response.json();
  if(!data.closed&&!Number.isSafeInteger(data.revision))throw Error('sync');
  return data
 }finally{clearTimeout(timer)}
}
function pullSoon(delay){
 clearTimeout(syncTimer);
 if(room?.active&&!room.missing)syncTimer=setTimeout(syncTeam,delay)
}
async function syncTeam(){
 const r=room;
 if(!r?.active||r.missing||busyRoom===r||document.hidden&&!r.pending)return;
 busyRoom=r;
 const outgoing=r.pending;
 let delay=$('mine').hidden?9000:4500;
 try{
  if(outgoing)statusLine('同步中…');
  const client=!outgoing&&Date.now()-heartbeat>30000?windowKey:undefined;
  const data=await callRoom({client,action:outgoing?'write':'read',code:r.code,revision:r.revision,state:outgoing});
  if(room!==r)return;
  if(data.online){activeClients=data.online;heartbeat=Date.now()}
  if(data.state){
   const remote=validateList(data.state);
   let final=remote;
   if(r.pending){
    const {result,conflict}=rebaseList(r.base,r.pending,remote);
    if(conflict)toast('同一项有冲突，已保留先同步的修改');
    final=result;
    r.pending=same(final,remote)?null:final
   }
   r.base=remote;r.revision=data.revision;persistRoom();
   if(r.active)setActiveList(final)
  }else if(outgoing){
   r.base=outgoing;r.revision=data.revision;
   if(r.pending===outgoing)r.pending=null;
   persistRoom()
  }
  if(r.pending)delay=150;
  statusLine(r.pending?'待同步':'已同步')
 }catch(error){
  if(room!==r)return;
  delay=10000;
  if(error.status===404){
   r.missing=true;persistRoom();statusLine('协作已结束 · 仅本机');
   if($('teamBox').open)paintTeam()
  }else if(error.status===413||error.status===400){
   delay=60000;statusLine(error.status===413?'清单过大 · 未同步':'数据异常 · 未同步')
  }else statusLine(r.pending?'网络不稳 · 待同步':'连接中断 · 自动重试')
 }finally{
  if(busyRoom===r)busyRoom=null;
  if(room===r&&r.active)pullSoon(delay)
 }
}
function paintTeam(){
 const exists=!!room;
 $('inviteQR').hidden=true;$('inviteQR').replaceChildren();$('showQR').textContent='显示二维码';
 asking=null;$('teamMsg').textContent='';
 $('teamStart').hidden=exists;$('teamExisting').hidden=!exists;$('teamConfirm').hidden=true;
 $('teamIntro').textContent='复制当前个人清单的 '+wishes().length+' 件及计划、金额、备注到共享清单。持码人都能增删、打星、盖戳和标已逛，每件全组只记一份。';
 if(!exists)return;
 $('teamTitle').textContent=room.missing?'协作已结束':'共享心愿单 · '+room.code.slice(-4);
 $('teamCode').value=formattedCode(room.code);
 $('teamShare').hidden=!!room.missing;
 $('teamProgress').textContent=room.active?netText:'当前使用个人清单';
 $('switchTeam').textContent=room.active?'切回个人清单':'返回共享清单';
 $('addPersonal').hidden=!room.active||!!room.missing;
 $('forgetTeam').textContent=room.owner&&!room.missing?'结束全组协作':'退出并忘记协作码';
 if(room.missing)$('teamProgress').textContent='该码已失效，可先导出本机保存的共享清单。'
}
function openTeam(){
 if(!working)paintTeam();present($('teamBox'))
}
function confirmTeam(text,action){
 $('teamStart').hidden=$('teamExisting').hidden=true;
 $('teamConfirm').hidden=false;$('teamQuestion').textContent=text;
 $('teamMsg').textContent='';asking=action
}
async function runAction(fn){
 if(working)return;
 working=true;$('teamMsg').textContent='正在连接，可关闭窗口，操作会继续。';
 const buttons=$('teamBox').querySelectorAll('button:not([data-close])');
 buttons.forEach(b=>b.disabled=true);
 try{await fn()}
 catch(e){
  $('teamMsg').textContent=e.status===404?'协作码无效或已过期。':e.status===413?'清单过大，请减少制品后再试。':e.status===400?'请检查协作码或清单格式。':'连接失败，请检查网络后重试。'
 if(!$('teamBox').open)toast('操作失败，请重新打开协作窗口重试')
 }finally{working=false;buttons.forEach(b=>b.disabled=false)}
}

$('coop').onclick=$('teamInfo').onclick=openTeam;
$('teamRetry').onclick=()=>{if(room?.missing)return openTeam();statusLine('同步中…');pullSoon(0)};
$('teamCancel').onclick=paintTeam;
$('teamOK').onclick=()=>asking?.();
$('createTeam').onclick=()=>runAction(async()=>{
 const state=asList(db);
 const {code,owner,revision}=await callRoom({action:'create',state});
 room={code,owner,revision,base:state};
 const stay=$('teamBox').open&&same(state,asList(db));
 changeMode(stay);paintTeam();
 if(!stay)toast('协作码已生成，可从协作窗口查看');
 $('teamMsg').textContent='已创建。复制协作码发给朋友，对方点「协作」即可加入。'
});
$('joinTeam').onsubmit=e=>{
 e.preventDefault();
 const code=parseCode($('inviteCode').value);
 if(!/^[A-HJ-NP-Z2-9]{20}$/.test(code)){
  $('teamMsg').textContent='请粘贴完整的 CP33 协作码。';return
 }
 runAction(async()=>{
  const data=await callRoom({action:'read',code,revision:0});
  room={code,base:validateList(data.state),revision:data.revision};
  $('inviteCode').value='';
  const active=$('teamBox').open;
  changeMode(active);
  if(active){
   window.addEventListener('popstate',()=>{location.hash='wishlist'},{once:true});
   $('teamBox').close()
  }
  toast(active?'已加入共享心愿单':'协作已就绪，可从协作窗口切换')
 })
};
$('copyCode').onclick=async()=>{
 try{
  await navigator.clipboard.writeText($('teamCode').value);
  $('teamMsg').textContent='已复制协作码'
 }catch{
  $('teamCode').focus();$('teamCode').select();$('teamMsg').textContent='已选中协作码，请长按复制。'
 }
};
$('teamCode').onclick=e=>e.target.select();
$('switchTeam').onclick=()=>{
 if(room.active&&room.pending&&!room.missing){
  $('teamMsg').textContent='还有改动未同步，请联网同步后再切换。';pullSoon(0);return
 }
 changeMode(!room.active);$('teamBox').close();toast(room.active?'已切回共享清单':'已切回个人清单')
};
$('addPersonal').onclick=()=>{
 const missing=Object.values(read().wishes).filter(d=>!db.wishes[d.id]);
 if(!missing.length){$('teamMsg').textContent='个人清单中没有需要追加的制品。';return}
 confirmTeam('将个人清单中新增的 '+missing.length+' 件和星级追加到全组清单，已有制品保持不变。将共享购买计划和备注，不带入个人盖戳及实付。',()=>{
  for(const {stamp,paid,...d} of missing)db.wishes[d.id]??=d;
  save();setActiveList(db);$('teamBox').close();toast('已追加到共享清单')
 })
};
$('forgetTeam').onclick=()=>{
 const end=room.owner&&!room.missing;
 confirmTeam(end?'结束后将删除服务器上的共享清单，所有人的协作码都会失效。个人清单不受影响。':'将从本机移除这份共享清单和待同步修改。个人清单不受影响。',()=>runAction(async()=>{
  if(end){
   try{await callRoom({action:'close',code:room.code,owner:room.owner})}
   catch(e){if(e.status!==404)throw e}
  }
  room=null;changeMode(false);$('teamBox').close();toast(end?'全组协作已结束':'已退出协作')
 }))
};
window.addEventListener('online',()=>pullSoon(0));
document.addEventListener('visibilitychange',()=>{if(!document.hidden||room?.pending)pullSoon(0)});
window.addEventListener('storage',e=>{if(e.key===teamKey&&room?.active)pullSoon(100)});
try{
 const cached=JSON.parse(localStorage.getItem(teamKey));
 if(cached&&/^[A-HJ-NP-Z2-9]{20}$/.test(cached.code)){
  cached.base=validateList(cached.base);
  if(cached.pending)cached.pending=validateList(cached.pending);
  room=cached;
  if(room.active)db={...privatePrefs(db),...asList(room.pending||room.base)}
 }
}catch{}
function inviteLink(){
 return location.origin+'/#join='+room.code
}
$('shareLink').onclick=async()=>{
 const url=inviteLink();
 try{
  if(navigator.share)await navigator.share({title:'CP33 共享心愿单',url});
  else{await navigator.clipboard.writeText(url);$('teamMsg').textContent='已复制邀请链接'}
 }catch(e){if(e.name!=='AbortError')window.prompt('请复制邀请链接',url)}
};
$('showQR').onclick=async()=>{
 const box=$('inviteQR'),current=room;
 if(!box.hidden){box.hidden=true;$('showQR').textContent='显示二维码';return}
 try{
  const {default:qr}=await import('./qr.js?v=2.0.4');
  if(!room||room!==current||room.missing)return;
  const code=qr(0,'M');code.addData(inviteLink());code.make();
  box.innerHTML=code.createSvgTag({cellSize:5,scalable:true});
  box.hidden=false;$('showQR').textContent='收起二维码'
 }catch{$('teamMsg').textContent='二维码加载失败，请用分享链接。'}
};
function receiveInvite(){
 const match=/^#join=([A-HJ-NP-Z2-9]{20})$/.exec(location.hash);
 if(!match)return;
 history.replaceState(null,'',location.pathname+location.search);
 openTeam();
 if(room)$('teamMsg').textContent=room.code===match[1]?'已经加入这份清单。':'本机已关联其他清单，未切换。请先备份并检查当前协作。';
 else{
  $('inviteCode').value=formattedCode(match[1]);
  $('teamMsg').textContent='已填入邀请，点「加入」后查看共享清单。个人清单会保留。'
 }
}
setupFilters();showMode();countUse('open');
drawPrefs();drawCats();render();navigate();if(db.only||db.hide)search();
if(room?.active){statusLine(room.missing?'协作已结束 · 仅本机':room.pending?'待同步':'同步中…');pullSoon(0)}
window.addEventListener('hashchange',receiveInvite);
receiveInvite();
initCloud();
