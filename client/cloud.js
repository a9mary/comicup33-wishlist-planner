// Personal saves never use the collaboration room, credentials, or shared state.
const archiveKey=key+'.personal',cloudBox=$('cloudBox'),cloudBody=$('cloudBody');
const draftKey=archiveKey+'.creating';
const cloudAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cloudCount=s=>Object.keys(s.wishes).length;
// Backup validation rebuilds records in field order. Property order alone
// must never turn a read-only restore into a new server revision.
function equalArchive(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalArchive(a[k],b[k]))
}
const cloudTime=ms=>new Date(ms).toLocaleString('zh-CN',{hour12:false});
const prettyKey=code=>'CP33-P-'+code.match(/.{4}/g).join('-');
const cleanKey=value=>value.normalize('NFKC').toUpperCase().replace(/[\s-]/g,'').replace(/^CP33P(?=.{32}$)/,'');
const validCode=code=>typeof code==='string'&&/^[A-HJ-NP-Z2-9]{32}$/.test(code);
const cloudButton=(id,label,style='outline')=>'<button type="button" class="'+style+'" data-cloud="'+id+'">'+label+'</button>';
let archive=null,cloudTimer,cloudBusy=false,cloudWarning='',review=null,cloudGeneration=0;
function ensure(condition,message){
 if(!condition)throw Error(message)
}
function personalState(){
 ensure(!room?.active&&!storageIssue&&!personalUnsaved,'请先确认本机个人清单可正常保存。');
 ensure(localStorage.getItem(key)===loadedRaw,'本机清单已变化，请重新打开。');
 return {...asList(db),...privatePrefs(db),path:{start:firstHall,back:reverseTrip}}
}
function checkedState(s){
 ensure(s&&Array.isArray(s.follow)&&Array.isArray(s.block)&&[...s.follow,...s.block].every(v=>typeof v==='string')&&
  typeof s.only==='boolean'&&typeof s.hide==='boolean'&&ring.includes(s.path?.start)&&typeof s.path.back==='boolean','存档格式异常，未写入。');
 const list=validateList(s);
 ensure(Object.keys(list.wishes).length===cloudCount(s),'存档中有重复制品，已暂停恢复。');
 return {...list,...privatePrefs(s),path:s.path}
}
function loadArchive(){
 const raw=localStorage.getItem(archiveKey);
 if(raw===null)return null;
 const value=JSON.parse(raw);
 ensure(validCode(value?.code)&&Number.isSafeInteger(value.revision)&&value.revision>0,'存档连接信息异常');
 return value
}
function rememberArchive(next){
 ensure(!room?.active&&same(loadArchive(),archive),'存档连接已变化，请重新核对。');
 if(next){
  localStorage.setItem(archiveKey,JSON.stringify(next));
  if(localStorage.getItem(draftKey)===next.code)localStorage.removeItem(draftKey)
 }
 else localStorage.removeItem(archiveKey);
 archive=next;cloudWarning='';cloudStatus()
}
function syncLabel(){
 if(storageIssue)return storageIssue;
 if(personalUnsaved)return '本机保存失败，请立即导出备份';
 if(cloudBusy)return '正在同步…';
 if(cloudWarning)return cloudWarning;
 if(!archive)return '仅保存在本机 · 开启或恢复云存档';
 if(archive.reviewRequired)return '清单曾为空，请先核对云端';
 if(!navigator.onLine)return '已存本机，联网后同步';
 if(archive.dirty)return '已存本机 · 待同步';
 return '已同步 · '+cloudTime(archive.saved)
}
function cloudStatus(){
 const warning=$('storageWarning');
 if(warning){
  warning.hidden=!!room?.active||!(storageIssue||personalUnsaved);
  warning.textContent=warning.hidden?'':(storageIssue||'本机保存失败，改动仅本次有效。请到心愿单导出备份。')
 }
 const entry=$('cloudEntry');
 if(!entry)return;
 entry.textContent='☁  '+syncLabel()+'  ›';
 entry.classList.toggle('warn',!!(storageIssue||personalUnsaved||cloudWarning));
 if($('cloudState'))$('cloudState').textContent=syncLabel()
}
function cloudSoon(ms=2000){
 clearTimeout(cloudTimer);
 if(archive&&!room?.active&&!storageIssue&&!personalUnsaved&&navigator.onLine)
  cloudTimer=setTimeout(()=>cloudBusy?cloudSoon(1000):cloudRun(()=>syncArchive(false)),ms);
 cloudStatus()
}
function cloudEdited(major=false){
 if(!archive||room?.active||storageIssue)return;
 try{
  rememberArchive({...archive,dirty:true,major:!!(major||archive.major),
   reviewRequired:!!(archive.reviewRequired||(!wishes().length&&archive.count))});
  cloudSoon()
 }catch{cloudWarning='同步状态未保存，请手动核对';cloudStatus()}
}
function cloudModeChanged(){
 cloudGeneration++;review=null;
 if(cloudBox.open)cloudBox.close();
 cloudSoon(400)
}
function initCloud(){
 try{
  archive=loadArchive();cloudWarning='';
  if(archive&&(loadedRaw===null||(!room?.active&&!wishes().length&&archive.count))){
   if(!archive.reviewRequired){
    archive.reviewRequired=true;
    localStorage.setItem(archiveKey,JSON.stringify(archive))
   }
   cloudWarning='本机清单缺失，请先核对云端'
  }
  else cloudSoon(500)
 }catch{cloudWarning='本机连接信息异常，请导出备份'}
 cloudStatus()
}
window.addEventListener('storage',e=>{
 if(e.key===archiveKey||e.key===null){
  cloudGeneration++;review=null;
  if(cloudBox.open)cloudBox.close();
  initCloud()
 }
});
window.addEventListener('online',()=>cloudSoon(100));
window.addEventListener('offline',cloudStatus);
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)cloudSoon(400)
});
async function archiveCall(code,body){
 ensure(validCode(code),'请输入完整的个人存档密钥。');
 ensure(navigator.onLine,'当前离线，已暂停同步。');
 const generation=cloudGeneration,ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
 try{
  const text=JSON.stringify(body);
  ensure(new TextEncoder().encode(text).length<=1400000&&(!body.state||cloudCount(body.state)<=2500),'清单超出云存档容量，请先导出 JSON 备份。');
  const response=await fetch('/api/archive',{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+code},body:text,signal:ctrl.signal});
  const data=await response.json();
  ensure(generation===cloudGeneration&&!room?.active,'清单或设备连接已切换，请重新核对。');
  if(!response.ok){
   const messages={exists:'上次创建已成功，请核对云端清单。',missing:'没有找到存档，请检查密钥或历史版本。',empty:'本机为空，未覆盖云存档。',conflict:'另一台设备已修改，请核对云端。',size:'存档过大，未上传。',invalid:'存档格式不兼容，请导出备份。'};
   throw Error(messages[data.error]||'暂时无法同步，请重试。')
  }
  return data
 }catch(e){
  if(ctrl.signal.aborted||e instanceof TypeError)throw Error('网络异常，已保留本机清单，请重试。');
  throw e
 }finally{clearTimeout(timer)}
}
async function cloudRun(task){
 if(cloudBusy||room?.active)return;
 cloudBusy=true;cloudStatus();$('cloudMsg').textContent='';
 cloudBody.inert=true;
 try{await task()}
 catch(e){
  const message=e.name==='QuotaExceededError'?'本机空间不足，请先导出备份。':e.message;
  if(archive)cloudWarning=message;
  if(cloudBox.open)$('cloudMsg').textContent=message;
  if(archive&&navigator.onLine&&/网络异常|暂时无法同步/.test(message))cloudSoon(30000)
 }finally{
  cloudBusy=false;cloudBody.inert=false;cloudStatus()
 }
}
function describeArchive(code,version,state){
 ensure(Number.isSafeInteger(version.revision)&&version.revision>0&&Number.isFinite(version.saved),'服务器返回异常，未修改清单。');
 return {code,revision:version.revision,saved:version.saved,count:cloudCount(state),dirty:false,major:false}
}
async function createArchive(){
 const state=personalState();
 ensure(!archive&&cloudCount(state),'请先添加制品再创建存档。');
 ensure(navigator.onLine,'当前离线，请联网后创建。');
 const draft=localStorage.getItem(draftKey);
 const code=validCode(draft)?draft:Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>cloudAlphabet[n&31]).join('');
 // A timeout or full storage after server commit must not strand the key.
 localStorage.setItem(draftKey,code);
 if($('cloudInput'))$('cloudInput').value=prettyKey(code);
 // An existing token is never upserted. A new connection doesn't rewrite the old list.
 const version=await archiveCall(code,{action:'create',state});
 rememberArchive(describeArchive(code,version,state));
 if(!same(state,personalState()))cloudEdited();
 showKey()
}
async function syncArchive(manual){
 if(!archive||review||room?.active)return;
 const link=archive,state=personalState();
 if(link.reviewRequired||loadedRaw===null||(!cloudCount(state)&&link.count)){
  cloudWarning='本机清单曾为空，已阻止覆盖云端';
  if(manual)await compareRemote(link.code);
  return
 }
 if(link.dirty){
  const version=await archiveCall(link.code,{action:'write',revision:link.revision,state,checkpoint:link.major});
  if(archive?.code!==link.code)return;
  const next=describeArchive(link.code,version,state);
  if(!same(state,personalState())){next.dirty=true;next.major=archive.major}
  rememberArchive(next);
  if(next.dirty)cloudSoon()
 }else{
  const result=await archiveCall(link.code,{action:'read',revision:link.revision});
  if(archive!==link)return;
  if(result.state&&!equalArchive(state,result.state)){
   cloudWarning='云端有更新，点此核对';
   if(manual)showCompare(link.code,result);
   return
  }
  if(result.state)rememberArchive(describeArchive(link.code,result,state));
  cloudWarning=''
 }
 if(manual)cloudHome()
}

// A restore is always previewed. Unrelated items and visits default to a union.
// For duplicate IDs, display both versions; never silently discard changed fields.
function itemInfo(d){
 return [d.rating+' 星',stampLabel(d),d.rush?'指定首摊':'',planLine(d),d.booth].filter(Boolean).join(' · ')
}
function choice(id,local,remote){
 return '<select data-choice="'+id+'"><option value="local">本机 · '+esc(local)+'</option><option value="remote">存档 · '+esc(remote)+'</option></select>'
}
function showCompare(code,version,historical=false){
 if(!cloudBox.open)return;
 const local=personalState(),remote=checkedState(version.state),a=cloudCount(local),b=cloudCount(remote);
 const duplicates=Object.keys(local.wishes).filter(id=>remote.wishes[id]);
 const conflicts=duplicates.filter(id=>!equalArchive(local.wishes[id],remote.wishes[id]));
 const prefs=s=>[s.follow,s.block,s.only,s.hide],path=s=>[s.order,s.path];
 review={code,version,local,remote,historical,link:archive};
 const title=historical?'历史存档':'云端存档';
 let html='<h3>核对'+title+'</h3><p>'+cloudTime(version.saved)+' · 版本 '+version.revision+'</p>'+
  '<p class="cloudNote">本机 '+a+' 件 · 存档 '+b+' 件 · 重复 '+duplicates.length+' 件<br>合并后共 '+(a+b-duplicates.length)+' 件，保留双方已逛进度。</p>';
 if(conflicts.length)html+='<h4>有 '+conflicts.length+' 件记录不同，请选择保留哪一份</h4>';
 for(const id of conflicts){
  const l=local.wishes[id],r=remote.wishes[id];
  html+='<label>'+esc(l.title)+'<small>本机 · '+esc(itemInfo(l))+'<br>存档 · '+esc(itemInfo(r))+'</small>'+choice(id,'保留本机记录','保留存档记录')+'</label>'
 }
 if(!same(prefs(local),prefs(remote))&&(local.follow.length||local.block.length)){
  html+='<label>IP 偏好'+choice('prefs',local.follow.length+' 关注 / '+local.block.length+' 屏蔽',remote.follow.length+' 关注 / '+remote.block.length+' 屏蔽')+'</label>'
 }
 if(a&& !same(path(local),path(remote)))html+='<label>路线设置'+choice('path',local.path.start+'.1 馆出发',remote.path.start+'.1 馆出发')+'</label>';
 html+=cloudButton('merge','合并并同步 · '+(a+b-duplicates.length)+' 件','primary')+
  cloudButton('replace','只用'+title+' · '+b+' 件')+cloudButton('cancel','取消');
 cloudBody.innerHTML=html;cloudBox.scrollTop=0
}
async function compareRemote(code){
 const result=await archiveCall(code,{action:'read'});
 showCompare(code,result)
}
function mergedState(){
 const {local,remote}=review,chosen={};
 for(const el of cloudBody.querySelectorAll('[data-choice]'))chosen[el.dataset.choice]=el.value;
 const next=cloneList(remote);
 for(const [id,d] of Object.entries(local.wishes))if(chosen[id]!=='remote')next.wishes[id]=d;
 if(chosen.prefs==='local')Object.assign(next,privatePrefs(local));
 if(chosen.path==='local'){next.order=local.order;next.path=local.path}
 next.visited=[...new Set([...local.visited,...remote.visited])];
 return next
}
function confirmRestore(replace){
 review.target=replace?review.remote:mergedState();
 const count=cloudCount(review.target);
 cloudBody.innerHTML='<h3>确认'+(replace?'使用存档':'合并')+'？</h3><p>将保存 '+count+' 件制品。'+
  (replace?'本机现有清单会被替换。':'存档和本机将使用合并后的记录。')+
  '操作前保留一份本机副本。'+(review.historical?'所选历史版本将成为新的云端记录。':'')+'</p>'+
  cloudButton('apply','确认并保存','primary')+cloudButton('cancel','取消')
}
async function applyReview(){
 const plan=review,{code,link,local,target,historical}=plan;
 const unchanged=()=>ensure(review===plan&&archive===link&&same(local,personalState()),'本机记录已更新，请取消并重新核对。');
 unchanged();
 const expected=historical?link.revision:plan.version.revision;
 const latest=await archiveCall(code,{action:'read'});
 unchanged();ensure(latest.revision===expected,'云端记录已更新，请取消并重新核对。');
 const previous=loadedRaw,oldPath=localStorage.getItem(key+'.path');
 localStorage.setItem(rescueKey,previous||JSON.stringify(defaults()));
 localStorage.setItem(rescueKey+'.path',oldPath||JSON.stringify(local.path));
 let version=latest;
 if(!equalArchive(latest.state,target)){
  version=await archiveCall(code,{action:'write',state:target,revision:expected,checkpoint:true,confirmEmpty:!cloudCount(target)});
 }
 unchanged();
 const {path,...next}=target;
 const connection=describeArchive(code,version,target);
 try{
  writePersonal(next,{notify:false});
  localStorage.setItem(key+'.path',JSON.stringify(path));
  rememberArchive(connection)
 }catch(e){
  if(loadedRaw!==previous&&localStorage.getItem(key)===loadedRaw){
   if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);
   loadedRaw=previous;
   if(oldPath===null)localStorage.removeItem(key+'.path');else localStorage.setItem(key+'.path',oldPath)
  }
  throw e
 }
 const before=activePrefs();
 firstHall=path.start;reverseTrip=path.back;
 Object.assign(db,privatePrefs(next));setActiveList(next);drawPrefs();
 if(before!==activePrefs())search();
 review=null;cloudHome();$('cloudMsg').textContent='已保存并同步 '+cloudCount(target)+' 件制品。'
}

const cloudBack=()=>cloudButton('cancel','返回');
function cloudHome(){
 review=null;$('cloudMsg').textContent='';
 cloudBox.scrollTop=0;
 if(storageIssue||personalUnsaved){
  cloudBody.innerHTML='<p class="cloudNote">'+esc(syncLabel())+'</p><p>请勿清除网站数据。可先保存本机原始记录，以及页面中仍可见的清单。</p>'+
   cloudButton('raw','导出原始记录')+cloudButton('rescue','导出本机保护副本')+
   (wishes().length?cloudButton('export','导出当前清单'):'')+(archive?cloudButton('key','查看存档密钥'):'');
  return
 }
 const backup=localStorage.getItem(rescueKey)?cloudButton('rescue','下载本机保护副本'):'';
 if(!archive){
  cloudBody.innerHTML='<h3>本机心愿单 · '+wishes().length+' 件</h3>'+
   '<p>开启后，制品、星级、盖戳、价格、实付、备注、路线及 IP 偏好将上传到本站，长期保留至你主动删除。团队清单不包含在内。</p>'+
   '<p class="cloudNote">无需注册。请把密钥保存在浏览器以外，持有者可以查看、修改或删除这份存档。密钥丢失后无法通过账号找回。</p>'+
   (wishes().length?cloudButton('create','创建我的云存档','primary'):'')+
   '<h3>已有存档？</h3><label>个人存档密钥<input id="cloudInput" type="password" autocomplete="off" spellcheck="false" placeholder="CP33-P-…" maxlength="80"></label>'+
   '<div class="cloudPair">'+cloudButton('load','核对云端清单','pink')+cloudButton('scan','导入密钥卡')+'</div>'+
   '<input hidden type="file" accept="image/*" id="cardFile"><p>会先展示清单差异，确认后才保存。密钥卡仅在本机识别。</p>'+backup;
  $('cardFile').onchange=()=>{const file=$('cardFile').files[0];if(file)cloudRun(()=>importCard(file))};
  const draft=localStorage.getItem(draftKey);
  if(validCode(draft)){
   $('cloudInput').value=prettyKey(draft);
   $('cloudMsg').textContent='上次创建尚未确认，已填入当时的密钥。请先核对云端清单。'
  }
  $('cloudInput').onkeydown=e=>{if(e.key==='Enter')cloudBody.querySelector('[data-cloud=load]').click()};
  return
 }
 cloudBody.innerHTML='<h3>个人存档 · 尾号 '+archive.code.slice(-4)+'</h3><p id="cloudState" class="cloudNote"></p>'+
  '<p>本机 '+wishes().length+' 件 · 最近同步 '+archive.count+' 件。修改后自动同步，断网时先保存在本机。</p>'+
  cloudButton('retry','立即同步','primary')+cloudButton('compare','核对本机与云端')+
  (archive.count&&!wishes().length?cloudButton('empty','确认同步空清单','cloudDanger'):'')+
  '<div class="cloudPair">'+cloudButton('key','查看密钥卡')+cloudButton('history','历史存档')+'</div>'+
  backup+cloudButton('unlink','断开本机连接')+cloudButton('delete','删除云存档','cloudDanger');
 cloudStatus()
}
function showKey(){
 const token=prettyKey(archive.code);
 cloudBody.innerHTML='<h3>请单独保存你的密钥</h3><p>请勿发给队友或发到社交平台。多人逛展请使用「协作」。</p>'+
  '<input id="archiveCode" readonly aria-label="个人存档密钥" value="'+token+'">'+
  '<div class="cloudPair">'+cloudButton('copy','复制密钥')+cloudButton('card','保存密钥卡','pink')+'</div>'+
  '<div id="cardPreview"></div><p>更换设备时，从心愿单进入「云存档」，输入密钥或导入密钥卡。</p>'+cloudButton('cancel','我已保存','primary');
 $('archiveCode').onclick=e=>e.target.select()
}
async function saveKeyCard(){
 const code=archive.code,{default:qr}=await import('./qr.js?v=2.0.4');
 const matrix=qr(0,'M');matrix.addData(prettyKey(code));matrix.make();
 const canvas=document.createElement('canvas');canvas.width=800;canvas.height=1000;
 const c=canvas.getContext('2d');
 c.fillStyle='#fff0f5';c.fillRect(0,0,800,1000);
 c.fillStyle='#fff';c.fillRect(36,36,728,928);
 function line(label,y,size,color='#422a3b',font='sans-serif'){
  c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px '+font;c.fillText(label,400,y,660)
 }
 line('CP33   /   我的云存档',124,48,'#b62b60');
 line('个人密钥  ·  请勿转发',180,29);
 const n=matrix.getModuleCount(),scale=Math.floor(420/n),start=Math.round((800-n*scale)/2);
 c.fillStyle='#291928';
 for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(matrix.isDark(row,col))c.fillRect(start+col*scale,230+row*scale,scale,scale);
 const text=prettyKey(code);
 const groups=code.match(/.{4}/g);
 line('CP33-P-'+groups.slice(0,4).join('-'),718,38,'#9c2754','monospace');
 line(groups.slice(4).join('-'),770,38,'#9c2754','monospace');
 line('心愿单 → 个人云存档 → 导入密钥卡',854,28);
 line('持有密钥的人可以查看、修改和删除存档',910,24,'#86536b');
 const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 ensure(file&&archive?.code===code&&cloudBox.open&&$('cardPreview'),'请重新打开密钥卡。');
 const img=new Image();img.src=canvas.toDataURL();img.alt='个人密钥卡，长按可保存';
 $('cardPreview').replaceChildren(img);
 downloadFile(file,'个人密钥卡-请勿转发.png');
 $('cloudMsg').textContent='若未自动下载，请长按图片保存。'
}
async function importCard(file){
 ensure(file.size<=12*1024*1024,'请使用小于 12 MB 的密钥卡图片。');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;
  await Promise.all([image.decode(),import('./vendor/jsQR-1.4.0.js')]);
  const canvas=document.createElement('canvas'),ratio=Math.min(1,1500/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=image.naturalWidth*ratio;canvas.height=image.naturalHeight*ratio;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const result=globalThis.jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
  ensure(result?.data.startsWith('CP33-P-')&&validCode(cleanKey(result.data)),'未识别个人密钥卡，请手动输入密钥。');
  if($('cloudInput'))$('cloudInput').value=result.data;
  $('cloudMsg').textContent='已在本机识别密钥，请点「核对云端清单」。'
 }finally{URL.revokeObjectURL(url)}
}
async function showHistory(){
 const {versions}=await archiveCall(archive.code,{action:'history'});
 cloudBody.innerHTML='<h3>历史存档</h3><p>保留最近 7 个有修改的日期的首次变更前副本，以及最近 7 次重要变更前的副本。选择版本后先核对，再确认。</p>'+
  (versions.map(v=>cloudButton('snapshot-'+v.revision,cloudTime(v.saved)+' · '+v.items+' 件 · v'+v.revision)).join('')||'<p>还没有历史版本。</p>')+cloudBack()
}
function exportRescue(raw){
 const record=localStorage.getItem(raw?key:rescueKey);
 ensure(record,'未找到本机记录。');
 if(raw){downloadFile(new Blob([record],{type:'application/json'}),'原始记录.json');return}
 const data=decodePersonal(record);
 downloadFile(new Blob([JSON.stringify({format:'cp33-v1',items:Object.values(data.wishes),order:data.order,visited:data.visited,
  ...privatePrefs(data),path:JSON.parse(localStorage.getItem(rescueKey+'.path')||'null')})],{type:'application/json'}),'保护副本.json')
}
async function cloudAction(id){
 if(id==='cancel'){cloudHome();return}
 if(id==='raw'||id==='rescue')return exportRescue(id==='raw');
 if(id==='export')return downloadFile(new Blob([JSON.stringify(backupData())],{type:'application/json'}),'心愿单备份.json');
 if(id==='create')return createArchive();
 if(id==='load')return compareRemote(cleanKey($('cloudInput').value));
 if(id==='scan')return $('cardFile').click();
 if(id==='key')return showKey();
 if(id==='card')return saveKeyCard();
 if(id==='copy'){
  try{await navigator.clipboard.writeText($('archiveCode').value);$('cloudMsg').textContent='已复制，请妥善保管。'}
  catch{$('archiveCode').select();$('cloudMsg').textContent='请长按密钥并复制。'}
  return
 }
 if(id==='retry')return syncArchive(true);
 if(id==='compare')return compareRemote(archive.code);
 if(id==='merge'||id==='replace')return confirmRestore(id==='replace');
 if(id==='apply')return applyReview();
 if(id==='history')return showHistory();
 if(id==='empty'){
  cloudBody.innerHTML='<h3>确认将云端心愿单清空？</h3><p>云端有 '+archive.count+' 件制品。若本机数据意外丢失，请取消并选择「核对本机与云端」。继续前会自动保留历史版本。</p>'+
   '<label>请输入「清空」确认<input id="cloudConfirm" autocomplete="off"></label>'+cloudButton('confirm-empty','确认同步空清单','cloudDanger')+cloudBack();
  return
 }
 if(id==='confirm-empty'){
  const state=personalState();
  ensure($('cloudConfirm').value==='清空'&&!cloudCount(state),'请核对清单和确认文字。');
  const version=await archiveCall(archive.code,{action:'write',revision:archive.revision,state,confirmEmpty:true,checkpoint:true});
  rememberArchive(describeArchive(archive.code,version,state));cloudHome();
  return
 }
 if(id.startsWith('snapshot-')){
  const data=await archiveCall(archive.code,{action:'snapshot',revision:+id.slice(9)});
  return showCompare(archive.code,data,true)
 }
 if(id==='unlink'||id==='delete'){
  const deleting=id==='delete';
  cloudBody.innerHTML='<h3>'+(deleting?'删除云存档和全部历史？':'断开这台设备？')+'</h3><p>'+
   (deleting?'这会永久删除服务器上的存档及其历史，其他设备也将无法同步。':'请先保存密钥。断开后本机不再同步，云端仅保留上次同步的内容。')+
   '本机心愿单会保留。</p><label>输入密钥末四位 '+archive.code.slice(-4)+' 确认<input id="cloudConfirm" autocomplete="off" maxlength="4"></label>'+
   cloudButton('confirm-'+id,deleting?'永久删除云存档':'断开连接','cloudDanger')+cloudBack();
  return
 }
 if(id==='confirm-delete'||id==='confirm-unlink'){
  ensure($('cloudConfirm').value.toUpperCase()===archive.code.slice(-4),'末四位不匹配。');
  if(id==='confirm-delete')await archiveCall(archive.code,{action:'delete',revision:archive.revision,confirm:true});
  rememberArchive(null);cloudHome();$('cloudMsg').textContent='本机心愿单已保留。'
 }
}
$('mine').addEventListener('click',e=>{
 if(!e.target.closest('#cloudEntry')||room?.active)return;
 cloudHome();present(cloudBox)
});
cloudBody.onclick=e=>{
 const action=e.target.closest('[data-cloud]')?.dataset.cloud;
 if(action)cloudRun(()=>cloudAction(action))
};
cloudBox.addEventListener('close',()=>{
 review=null;cloudBody.replaceChildren();$('cloudMsg').textContent='';
 if(archive?.dirty&&!cloudWarning)cloudSoon()
});
