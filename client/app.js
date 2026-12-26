const $=id=>document.getElementById(id);
const detailGroups=new Map();
for(const [file,ids] of Object.entries(detailFiles))for(const id of ids)detailGroups.set(id,file);
const compactView=matchMedia('(max-width:760px)');
const fullPlaceholder=$('q').placeholder;
function fitLabels(){
 $('q').placeholder=compactView.matches?'搜标题、IP、作者或摊位':fullPlaceholder;
 $('first').options[0].text=compactView.matches?'首发状态':'全部首发状态';
 $('status').options[0].text=compactView.matches?'售卖状态':'全部售卖状态'
}
fitLabels();
compactView.addEventListener('change',fitLabels);
const paths={
sliders:'M3 7h4m4 0h10M3 17h10m4 0h4 M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
heart:'M12 21 4 13C-3 5 7-1 12 6 17-1 27 5 20 13Z',
search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
text:'M5 3h10l4 4v14H5zM14 3v6h5M9 12h6m-6 4h6',
pic:'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M15 8h1',
bag:'M4 8h16l1 13H3L4 8ZM8 10V6a4 4 0 0 1 8 0v4',
other:'M12 2 2 8l10 6 10-6-10-6ZM2 12l10 6 10-6M2 16l10 6 10-6',
spark:'M10 4Q11 13 19 13 11 14 10 22 9 14 1 13 9 12 10 4ZM19 2v6m-3-3h6',
reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
sort:'M3 6h14M3 12h10M3 18h6M19 10v11l-3-3m3 3 3-3',
pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
user:'M3 21v-2q0-5 9-5t9 5v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
close:'M5 5l14 14M5 19 19 5',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
up:'m5 15 7-7 7 7',down:'m5 9 7 7 7-7',check:'m4 13 5 5L21 6',
fire:'M10 2q8 4 6 10 4-2 3-5c7 15-9 19-14 11q-3-5 2-11 0 4 3 4 3-5 0-9Z',
leaf:'M4 20 15 9M6 18Q0 5 21 3q0 22-15 15Z',
stamp:'M4 20h16M3 16v-2a3 3 0 0 1 3-3h3c1-2-1-4-1-6a4 4 0 0 1 8 0c0 2-2 4-1 6h3a3 3 0 0 1 3 3v2Z'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n.toLocaleString('en-US');
const cats=['全部','图本','文本','图文志','周边','其他'],symbols=['all','book','text','pic','bag','other'];
let cat=0,page=1,total=boot.count,rows=boot.first.map(decode),worker,request=0,timeout,delay,detailItem,savedY=0;
let subType='',ipFacet='',strict=false,stats;
const defaults=()=>({wishes:{},follow:[],block:[],order:[],visited:[],hide:false,only:false});
const key=boot.demo?'mary.cp33.demo.v1':'mary.cp33.v1';
indexNames(themeRows.map(([s])=>s));
let loadedRaw=null,storageIssue='',personalUnsaved=false;
const rescueKey=key+'.rescue';
function decodePersonal(raw){
  const record=JSON.parse(raw);
  if(!record?.wishes||typeof record.wishes!=='object'||Array.isArray(record.wishes))throw Error('invalid');
  const data={...defaults(),...record};
  for(const field of ['follow','block','order','visited']){
   if(!Array.isArray(data[field])||!data[field].every(s=>typeof s==='string'))throw Error('invalid')
  }
  for(const [id,d] of Object.entries(data.wishes)){
   if(!d||!Number.isSafeInteger(d.id)||String(d.id)!==id||typeof d.booth!=='string'||typeof d.title!=='string'||
      !Number.isInteger(d.rating)||d.rating<1||d.rating>5)throw Error('invalid');
   fixGroup(d)
  }
  data.block=[...new Set(data.block.map(ipName))];
  data.follow=[...new Set(data.follow.map(ipName))].filter(s=>!data.block.includes(s));
  return data
}
function read(track=false){
 try{
  const raw=localStorage.getItem(key);
  const data=raw===null?defaults():decodePersonal(raw);
  if(track)loadedRaw=raw;
  return data
 }catch{
  storageIssue='读取本机清单失败，已暂停写入。请先备份原始数据。';
  try{return decodePersonal(localStorage.getItem(rescueKey))}catch{return defaults()}
 }
}
let db=read(true),room=null;
function writePersonal(next,{checkpoint=false,notify=true}={}){
 if(storageIssue||localStorage.getItem(key)!==loadedRaw){
  storageIssue||='本机清单已在别处更改，已暂停写入。请先导出当前清单。';
  throw Error('protected')
 }
 const text=JSON.stringify(next);
 if(loadedRaw&&loadedRaw!==text){
  const old=decodePersonal(loadedRaw);
  if(checkpoint||!localStorage.getItem(rescueKey)||(Object.keys(old.wishes).length&&!Object.keys(next.wishes).length)){
   localStorage.setItem(rescueKey,loadedRaw)
  }
 }
 localStorage.setItem(key,text);loadedRaw=text;personalUnsaved=false;
 if(notify)cloudEdited(checkpoint);
 cloudStatus()
}
function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,2400)}
function save(prefsOnly=false){
 try{
  if(room?.active){
   if(prefsOnly)writePersonal({...read(),...privatePrefs(db)});
   else saveShared(db)
  }else writePersonal(db)
 }catch{personalUnsaved=true;cloudStatus();toast(storageIssue||'本机未能保存，改动仅本次有效，请导出备份')}
}
const wishes=()=>Object.values(db.wishes);
function updateNav(){
 $('wish').innerHTML=$('mine').hidden?icon('heart')+(room?.active?'共享单':'心愿单')+' <b>'+wishes().length+'</b>':icon('all')+'浏览制品';
}
function drawCats(){
 $('cats').innerHTML=cats.map((name,i)=>`<button data-cat="${i}" class="${cat===i?'active':''}" aria-pressed="${i===cat}">${icon(symbols[i])}${name}</button>`).join('')
}
const cpp=d=>boot.demo||business(d)?'':`<a target="_blank" rel="noopener noreferrer" href="https://www.allcpp.cn/d/${+d.id}.do" aria-label="CPP 详情">CPP<span>详情</span></a>`;
const fallback='<span class="placeholder"><img src="logo.svg" alt="">暂无封面</span>';
document.addEventListener('error',e=>{
 const el=e.target;
 if(el.tagName!=='IMG'||el.hasAttribute('data-cover')||el.getAttribute('src')==='logo.svg')return;
 if(el.parentElement?.classList.contains('cover'))el.outerHTML=fallback;else el.src='logo.svg'
},true);
const tagText=d=>esc(d.tags.split('|').filter(Boolean).map(t=>'#'+t).join('  '));
const statusText=d=>esc(d.status)+' · '+(d.first?'首发':'非首发');
const maker=d=>esc([d.circle,d.authors].filter(Boolean).join(' / ')||'社团未标注');
function booth(d){
 const i=Number(hallOf(d.booth))-1;
 return (i>=0?'<strong>'+(i+1)+'.1 馆 · </strong>':'')+esc(d.booth||'摊位待定')+' '+esc(d.boothName)
}
function saver(d){
 const on=!!db.wishes[d.id],label=on?'移出心愿单':'加入心愿单';
 return `<button class="saver ${on?'on':''}" data-add="${d.id}" title="${label}" aria-label="${label}" aria-pressed="${on}">${icon('heart')}</button>`
}
function card(d){
 return `<article class="card"><div class="cover" data-view="${d.id}">${media(d)}<span class="hot">${icon('heart')}${num(d.hot)}</span>${d.first?'<b class="first">首发</b>':''}</div>${saver(d)}
 <div class="info"><button data-view="${d.id}" class="title" title="${esc(d.title)}">${esc(d.title||'未命名制品')}</button>
 <div class="meta">${detailGroups.has(d.id)?`<button class="moreInfo" data-view="${d.id}">查看详情</button>`:''}<span class="type t${d.cat}">${esc(d.type)}</span>${esc(d.theme||'原作未标注')}</div>
 <div class="tags" title="${tagText(d)}">${tagText(d)||'暂无标签'}</div>
 <div class="by" title="${maker(d)}">${icon('user')}${maker(d)}</div>
 <div class="booth">${mapButton(d)}</div>
 ${detailGroups.has(d.id)?`<button class="introToggle" data-intro="${d.id}" aria-expanded="false">展开简介</button><div hidden class="inlineIntro"></div>`:''}
 <div class="state"><span>${statusText(d)}</span>${cpp(d)}</div></div></article>`
}
function view(d){
 detailItem=d;
 $('detail').innerHTML=`<div class="bar"><h2>制品详情</h2><button data-close aria-label="关闭">${icon('close')}</button></div>
 <div class="full">${business(d)?'<div class="companyTag">'+esc(d.booth)+'</div>':media(d,560)}<div><h3>${esc(d.title)}</h3><p>${business(d)?hallTitle(hallOf(d.booth)):esc(d.type)+' · '+esc(d.theme)+' · ❤ '+num(d.hot)}</p>
 <p>${tagText(d)}</p><p>社团　${esc(d.circle)||'未标注'}</p><p>作者　${esc(d.authors)||'未标注'}</p>${mapButton(d)}<p>${statusText(d)}</p>
 <div id="detailActions">${detailControls(d)}</div></div></div>`;
 present($('detail'));observeCovers($('detail'));
 if(detailGroups.has(d.id)){
 $('detail').insertAdjacentHTML('beforeend','<div id="extra" aria-live="polite">正在加载详情…</div>');
 loadDetails(d,$('extra'))
 }
 $('detail').scrollTop=0
}
const empty=(text,button='')=>`<div class="empty"><img src="logo.svg" alt=""><p>${text}</p>${button}</div>`;
function render(){
 $('loading').hidden=true;$('items').removeAttribute('aria-busy');
 $('heading').textContent=subType|| (cat?cats[cat]:total===boot.count?'全部制品':'筛选结果');
 $('statsBtn').disabled=!total;
 $('total').textContent='共 '+num(total)+' 件';
 $('items').innerHTML=rows.length?rows.map(card).join(''):(db.only&&!db.follow.length?empty('还没有关注的 IP','<button class="pink" data-pref>选择关注 IP</button>'):empty('没有匹配的制品，试试其他关键词','<button class="pink" data-reset>重置筛选</button>'));
 refreshObservers();
 let max=Math.ceil(total/boot.page);
 const btn=(i,t)=>`<button data-page="${i}" ${i<1||i>max?'disabled':''} class="${i===page?'active':''}">${t}</button>`;
 let html=btn(page-1,'上一页');
 for(let i=Math.max(1,Math.min(page-1,max-2));i<=Math.min(max,Math.max(3,page+1));i++)html+=btn(i,i);
 $('pages').innerHTML=max<2?'':html+btn(page+1,'下一页')+`<span class="muted">共 ${max} 页</span><input id="goto" type="number" aria-label="跳转页码" min="1" max="${max}" value="${page}"><button id="jump">跳转</button>`
}
function failed(reason){
 $('items').removeAttribute('aria-busy');
 $('loading').hidden=false;
 if(reason==='version')$('loading').textContent='目录版本已更新，请刷新页面后再搜索。';
 else $('loading').innerHTML='更新失败，仍显示上次结果。<button data-retry class="pink">重试</button>';
 $('total').textContent=''
}
function search(p=1){
 hideQuick();
 clearTimeout(delay);
 page=p; const id=++request;
 const f={hall:$('hall').value,aisles,q:$('q').value,cat,type:subType,ip:ipFacet,strict,first:$('first').value,status:$('status').value,sort:$('sort').value,only:db.only,hide:db.hide,follow:db.follow,block:db.block,rich:$('rich').checked};
 $('sortLabel').textContent=$('sort').selectedOptions[0].text;
 drawQueryTools();filterLabels();
 if(compactView.matches&&$('mine').hidden&&scrollY>$('catalog').offsetTop)scrollTo(0,$('catalog').offsetTop);
 $('statsBtn').disabled=true;
 $('pages').innerHTML='';
 if(db.only&&!db.follow.length){worker?.postMessage({cancel:true,id});total=0;rows=[];render();return}
 if(!worker){
 try{worker=new Worker(filterScript)}catch{return failed()}
 worker.postMessage({themeNames:themeRows.map(([name])=>name)});
 worker.onerror=()=>{worker.terminate();worker=null;failed()};
 worker.onmessage=({data:r})=>{
 if(r.id!==request)return;
 if(r.error)return failed(r.error);
 if(r.progress!==undefined){$('loading').textContent='加载目录 '+r.progress+'%';return}
 total=r.count;rows=r.rows;stats=r.stats;render()
 }}
 $('total').textContent='';
 $('loading').hidden=false;$('loading').textContent='正在筛选，暂时显示上次结果…';
 $('items').setAttribute('aria-busy','true');
 worker.postMessage({id,page,f})
}
function reset(){
 subType=ipFacet='';strict=false;
 cat=0;aisles=[];$('cats').scrollLeft=0;$('hall').value='';drawCats();$('q').value=$('first').value=$('status').value='';$('sort').value='hot';$('rich').checked=false;
 db.only=db.hide=false;drawPrefs();save(true);search()
}
for(const s of boot.status)$('status').add(new Option(s,s));
for(const k of ['only','hide']){
 $(k).onchange=()=>{
  const list=k==='only'?'follow':'block';
  if($(k).checked&&!db[list].length){
   $(k).checked=false;
   openPrefs(list);
   return
  }
  db[k]=$(k).checked;drawPrefs();save(true);search()
 }
}
for(const k of ['sort','status','first','rich'])$(k).onchange=()=>search();
$('search').onsubmit=e=>{e.preventDefault();search();$('q').blur()};
function queueSearch(e){
 clearTimeout(delay);
 worker?.postMessage({cancel:true,id:++request});
 strict=false;$('statsBtn').disabled=true;$('clearSearch').hidden=!$('q').value;
 if(!e.isComposing)delay=setTimeout(()=>search(),420)
}
$('q').oninput=$('q').oncompositionend=queueSearch;
$('reset').onclick=reset;

const themes=preferenceRows(themeRows);
let draft,mode,filtered=[],shown=0;
function drawPrefs(){
 filterLabels();
 $('only').checked=db.only;
 $('hide').checked=db.hide;
 const tags=[];
 for(const [list,enabled,title] of [['follow',db.only,'关注'],['block',db.hide,'屏蔽']]){
  const names=db[list];
  $(list+'Count').textContent=names.length;
  if(!names.length)continue;
  const preview=names.slice(0,3).map(name=>`<span>${esc(name)}</span>`).join('');
  tags.push(`<button class="ipGroup ${enabled?'enabled':''}" data-list="${list}" aria-label="管理已${title}的 IP"><b>${title}${enabled?'':' · 未启用'}</b>${preview}${names.length>3?'<small>+'+(names.length-3)+'</small>':''}</button>`)
 }
 $('ipTags').hidden=!tags.length;
 $('ipTags').innerHTML=tags.join('');
 $('ipHint').textContent=!tags.length?'选择想关注或屏蔽的作品':db.only||db.hide?'已按 IP 偏好筛选':'偏好已保存，筛选未开启'
}
function openPrefs(initialMode='follow',selected=false){
 draft={follow:new Set(db.follow),block:new Set(db.block)};
 mode=initialMode;$('themeQ').value='';$('selectedOnly').checked=selected;
 themeList();
 present($('prefs'));
}
function drawModes(){
 $('modes').innerHTML=['follow','block'].map((k,i)=>`<button data-mode="${k}" class="${mode===k?'active':''}">${i?'屏蔽':'关注'} · ${draft[k].size}</button>`).join('');
}
function themeList(keep=false){
 drawModes();
 const term=norm($('themeQ').value),top=keep?$('themes').scrollTop:0;
 const options=alternatives(ipName(term));
 filtered=!term&&!$('selectedOnly').checked?themes:themes.filter(([s,n,t])=>options.some(x=>t.includes(x))&&(!$('selectedOnly').checked||draft[mode].has(s)));
 $('themes').innerHTML='';shown=0;
 moreThemes(keep?Math.ceil(top/36)+40:40);
 if(!filtered.length)$('themes').innerHTML=empty('没有符合条件的 IP');
 $('themes').scrollTop=top
}
function themeButton(i){
 const [s,count]=filtered[i],on=draft[mode].has(s);
 return `<button class="${on?'active':''}" aria-pressed="${on}" data-theme="${i}"><span>${on?icon('check')+' ':''}${esc(s)}</span><small>${num(count)} 件${draft[mode==='follow'?'block':'follow'].has(s)?(mode==='follow'?' · 已屏蔽':' · 已关注'):''}</small></button>`
}
function moreThemes(n=40){
 const end=Math.min(filtered.length,shown+n);
 let html='';
 for(;shown<end;shown++)html+=themeButton(shown);
 $('themes').insertAdjacentHTML('beforeend',html)
}
$('themes').onscroll=()=>{const e=$('themes');if(e.scrollHeight-e.scrollTop-e.clientHeight<160)moreThemes()};
$('pref').onclick=()=>openPrefs();
$('themeQ').oninput=$('selectedOnly').onchange=()=>themeList();
$('clearMode').onclick=()=>{draft[mode].clear();themeList()};
function commitPrefs(apply){
 const before=activePrefs();
 db.follow=[...draft.follow];db.block=[...draft.block];
 db.only=!!db.follow.length&&(apply||db.only);
 db.hide=!!db.block.length&&(apply||db.hide);
 save(true);drawPrefs();$('prefs').close();
 if(before!==activePrefs())search();
 toast(apply&&(db.only||db.hide)?'已应用 IP 偏好':'已保存 IP 偏好')
}
function activePrefs(){return JSON.stringify([db.only?db.follow:null,db.hide?db.block:null])}
$('save').onclick=()=>commitPrefs(true);
$('saveOnly').onclick=()=>commitPrefs(false);
const hallNames='壹贰叁肆伍陆柒捌玖拾';
function fixGroup(d){
 const m=/^([壹贰叁肆伍陆柒捌玖拾])([A-Z]+|[甲乙丙丁戊己庚辛壬癸])\d/.exec(d.booth);
 d.hall=m?'壹贰叁肆伍陆柒捌玖拾'.indexOf(m[1]):99;d.row=m?m[2]:'';
 return d
}
const groupName=d=>business(d)?hallTitle(hallOf(d.booth)):d.booth.startsWith('创')?'壹馆 创摊一':d.booth.startsWith('游')?'壹馆 原创游戏一':d.hall===99?'其他':hallNames[d.hall]+'馆 '+d.row+' 排';
const stopName=d=>d.booth||'未标注-'+d.id;
function stampLabel(d){return markText[d.stamp]||'待买'}
let route=false,hideDone=false,order=[];
function groups(){
 const by=new Map;
 for(const d of wishes().sort((a,b)=>position(a)-position(b)||a.bRank-b.bRank)){
 const name=groupName(d);
 if(!by.has(name))by.set(name,[]);
 by.get(name).push(d)
 }
 order=[...db.order.filter(k=>by.has(k)),...[...by.keys()].filter(k=>!db.order.includes(k))];
 return by
}
function wItem(d){
 return `<div class="witem${finished(d)?' marked':''}"><button data-view="${d.id}">${business(d)?'<span class="companyTag">'+esc(d.booth)+'</span>':media(d,160)}</button>
 <div class="wbody"><button class="name" data-view="${d.id}">${esc(d.title)}</button>
 <div class="tags">${route?(business(d)?'企业摊':maker(d)):mapButton(d)}${business(d)?'':' · ❤ '+num(d.hot)+' · '+statusText(d)}</div>
 ${planLine(d)?'<div class="planLine">'+planLine(d)+'</div>':''}
 ${stars(d)}</div>
 ${planButton(d)}
 <button data-stamp="${d.id}" aria-haspopup="dialog" aria-label="${d.stamp?stampLabel(d)+'，修改盖戳':'盖戳'}" class="stampBtn">${d.stamp?'<span class="seal '+d.stamp+'">'+stampLabel(d)+'</span>':icon('stamp')+'盖戳'}</button>
 ${cpp(d)}
 <button data-add="${d.id}" aria-label="移出心愿单" title="移出心愿单" class="remove">${icon('close')}</button></div>`
}
function wishRows(list){
 if(!route)return list.sort(compareWishes).map(wItem).join('');
 const visits=new Map();
 for(const d of list){
  const name=stopName(d);
  if(!visits.has(name))visits.set(name,[]);
  visits.get(name).push(d)
 }
 let html='';
 for(const [name,items] of visits){
  const checked=db.visited.includes(name),again=items.some(revisit);
  html+=`<section class="${checked&&!again?'done':''}"><div class="row stop">${mapButton(items[0])}<label><input type="checkbox" data-visit="${items[0].id}" ${checked?'checked':''}>已逛</label></div>${items.length>1&&!finished(items[0])?'<p class="sameBooth">同摊 '+items.length+' 件，可一起办</p>':''}${items.sort(compareWishes).map(wItem).join('')}</section>`
 }
 return html
}
function renderMine(){
 prepareOrder();
 const expanded=$('mine').querySelector('.rules')?.open;
 const by=groups(),all=wishes();
 if(!all.length)onlyRush=false;
 if(!all.some(d=>hallOf(d.booth)===mineHall))mineHall='';
 const show=d=>(!mineHall||mineHall===hallOf(d.booth))&&(!route||!onlyRush||priority(d)===0);
 const stops=new Set(all.filter(d=>show(d)&&!finished(d)&&!visited(d)).map(stopName));
  let header=`<div class="bar"><div><h1>${route?'逛摊路线':room?.active?'共享心愿单':'我的心愿单'} · ${route?'还剩 '+stops.size+' 站':all.length+' 件'}</h1>
 <p class="muted">${room?.active?'全组共享修改，':''}${route?'可按排调序。已完成的制品沉底，已逛摊位有待取或待领时仍计入剩余。':'打星即保存，点「重新排序」更新排内顺序。'}</p></div>
 <div class="actions">${all.length&&!route?'<button id="offline" class="outline">备好离线版</button><button id="checkData" class="outline">核对摊位</button>':''}${all.length&&!route?'<button class="outline" id="excel">导出 Excel</button>':''}<button class="outline" id="files">${all.length?'备份与导入':'导入心愿单'}</button>${route?'<label class="muted"><input type="checkbox" id="skip" '+(hideDone?'checked':'')+'>隐藏已逛</label><button class="outline" id="restore">恢复排序</button>':''}
 ${all.length&&!route?'<button class="outline" id="sortWishes">重新排序</button>':''}
 ${all.length?'<button class="pink" id="route">'+icon(route?'heart':'pin')+(route?'返回心愿单':'规划路线')+'</button>':''}</div></div>`;
 const todo=[],marked=[];
 if(!route&&!room?.active)header+='<button id="cloudEntry" type="button" aria-haspopup="dialog"></button>';
 order.forEach((name,index)=>{
  const visible=by.get(name).filter(d=>show(d)&&(!route||!hideDone||!visited(d)));
  for(const target of [todo,marked]){
   const list=visible.filter(d=>finished(d)===(target===marked));
   if(list.length)target.push({name,index,list})
  }
 });
 if(all.length)header+=summary(all,all.filter(show));
 if(all.length&&!route)header+='<details class="rules"><summary>逛摊策略怎么算？</summary><p>星级代表获取意愿。5 星高热度优先冲，低热度可稍晚去。4 星且热度达到 1,000 时建议随缘。仅供现场的首发制品会酌情提前。热度仅供参考，无法反映实时队伍和库存。</p><p>点「计划」查看理由、指定首摊或记录价格和开摊时间。重新排序只调整本机各排内的顺序，不改变路线。已完成和缺货的制品另列。</p><p>核对摊位使用本站当前的制品目录。离线版在此浏览器保存页面、地图和清单缩略图，更新清单后可重新准备。</p></details>';
 function section({name,index,list},pos,visible){
  const move=(step,label,iconName)=>`<button class="move" aria-label="${label}" data-move="${index}" data-to="${visible[pos+step]?.index??''}" ${visible[pos+step]?'':'disabled'}>${icon(iconName)}</button>`;
  const arrows=route&&visible===todo?'<div class="actions">'+move(-1,'上移','up')+move(1,'下移','down')+'</div>':'';
  return `<section class="group"><div class="row"><h2>${esc(name)}　<span class="muted">${list.length} 件</span></h2>${arrows}</div>${wishRows(list)}</section>`
 }
 let html=todo.map(section).join('');
 if(marked.length)html+='<div id="markedList"><div class="row"><h2>完成及缺货 · '+marked.reduce((n,g)=>n+g.list.length,0)+' 件</h2><button id="stampTop">回到顶部</button></div>'+marked.map(section).join('')+'</div>';
 $('mine').innerHTML=header+(html||empty(all.length?'当前筛选下没有其他摊位':'心愿单还是空的，点制品封面上的爱心加入吧','<button class="pink" data-back>浏览制品</button>'));
 if(expanded&&$('mine').querySelector('.rules'))$('mine').querySelector('.rules').open=true;
 showSortCount();
 cloudStatus();
 refreshObservers()
}
let catalogPosition;
function navigate(){
 hideQuick();
 const mine=location.hash==='#wishlist'||location.hash==='#route';
 if(mine&&$('mine').hidden){savedY=scrollY;catalogPosition=listPosition()}
 route=location.hash==='#route';mineHall='';
 $('mine').hidden=!mine;$('catalog').hidden=mine;
 updateNav();
 if(mine){renderMine();countUse(route?'route':'wish')}else refreshObservers();
 if(!mine&&savedY&&catalogPosition)restoreList(catalogPosition);
 else window.scrollTo(0,mine?0:savedY)
}
function back(){if(!$('mine').hidden)location.hash='';else scrollTo(0,0)}
$('home').onclick=back;
$('wish').onclick=()=>{if($('mine').hidden)location.hash='wishlist';else back()};
window.onhashchange=navigate;
// Embedded browsers may silently reject window.confirm. Keep removal inside the app.
let pendingRemoval=null;
function toggle(d,rating=3){
 const item=db.wishes[d.id];
 if(item){
  if($('removeBox').open)return;
  const group=room?.active?room.code:null;
  pendingRemoval={id:item.id,group,snapshot:JSON.stringify(item)};
  $('removeTitle').textContent=group?'从全组共享清单移出？':'从心愿单移出？';
  $('removeItem').textContent=item.title||'未命名制品';
  $('removeHint').textContent=(group?'全组成员都会看到这次移出。':'')+'星级、盖戳和购买计划也会一并移除。';
  $('removeError').hidden=true;
  $('confirmRemove').hidden=false;
  $('cancelRemove').textContent='取消';
  present($('removeBox'));
  return
 }
 const {search,stamp,unit,qty,paid,rush,opens,memo,...record}=d;
 db.wishes[d.id]={...record,rating};
 refreshWish(d);
 if(!$('detail').open)showQuick(db.wishes[d.id])
}
$('removeBox').addEventListener('close',()=>{
 if(!$('removeBox').open)pendingRemoval=null
});
$('confirmRemove').onclick=()=>{
 const pending=pendingRemoval;
 if(!pending||!$('removeBox').open)return;
 const item=db.wishes[pending.id];
 if(!item||pending.group!==(room?.active?room.code:null)||JSON.stringify(item)!==pending.snapshot){
  $('removeError').hidden=false;
  $('confirmRemove').hidden=true;
  $('cancelRemove').textContent='返回清单';
  return
 }
 pendingRemoval=null;
 delete db.wishes[item.id];
 prepareOrder();
 const stop=stopName(item);
 if(!wishes().some(x=>stopName(x)===stop))db.visited=db.visited.filter(x=>x!==stop);
 $('removeBox').close();
 toast('已移出心愿单');
 refreshWish(item)
};
function refreshWish(d){
 save();updateNav();
 const b=document.querySelector('.saver[data-add="'+d.id+'"]');
 if(b)b.outerHTML=saver(d);
 if(!$('mine').hidden)renderMine();
 if($('venue').open)drawMap();
 updateDetail()
}
function jump(){
 const n=+$('goto').value;if(Number.isInteger(n)&&n>=1&&n<=Math.ceil(total/boot.page)){search(n);scrollTo(0,0)}else toast('请输入有效页码')
}
document.addEventListener('keydown',e=>{if(e.target.id==='goto'&&e.key==='Enter')jump()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-view]');if(!b)return;
 const a=b.dataset;
 if('close' in a)return b.closest('dialog').close();
 if('view' in a||'add' in a){
 const id=+(a.view||a.add),d=db.wishes[id]||rows.find(x=>x.id===id)||detailItem;
 return a.view?view(d):toggle(d)
 }
 if(a.cat!==undefined){cat=+a.cat;subType='';drawCats();const active=$('cats').querySelector('.active');$('cats').scrollLeft=Math.max(0,active.offsetLeft-80);search()}
 if(a.page){search(+a.page);scrollTo(0,0)}
 if(b.id==='jump')jump();
 if('retry' in a)search(page);
 if('reset' in a)reset();
 if('pref' in a)openPrefs();
 if(a.list)openPrefs(a.list,true);
 if(a.mode){mode=a.mode;themeList()}
 if(a.theme!==undefined){
 const name=filtered[+a.theme][0];
 if(draft[mode].has(name))draft[mode].delete(name);
 else{draft[mode].add(name);draft[mode==='follow'?'block':'follow'].delete(name)}
 if($('selectedOnly').checked)themeList(true);
 else{
  const focused=document.activeElement===b;
  b.outerHTML=themeButton(+a.theme);
  drawModes();
  if(focused)$('themes').querySelector('[data-theme="'+a.theme+'"]').focus({preventScroll:true})
 }
 }
 if('back' in a)back();
 if(b.id==='route')location.hash=route?'wishlist':'route';
 if(a.rate)rateWish(b);
 if(b.id==='sortWishes')sortWishes();
 if(a.move!==undefined){
 const i=+a.move,j=+a.to;
 [order[i],order[j]]=[order[j],order[i]];db.order=order.slice();save();renderMine()
 }
 if(b.id==='restore'){db.order=[];save();renderMine()}
});
$('mine').onchange=e=>{
 if(['startHall','direction'].includes(e.target.id))return changeTrip();
 if(e.target.id==='onlyRush'){onlyRush=e.target.checked;renderMine();return}
 if(e.target.dataset.visit){
 const name=stopName(db.wishes[e.target.dataset.visit]);
 db.visited=db.visited.filter(k=>k!==name);if(e.target.checked)db.visited.push(name);save()
 }else if(e.target.id==='skip')hideDone=e.target.checked;
 renderMine()
};
window.addEventListener('storage',e=>{
 if(e.key!==key||personalUnsaved)return;
 if(e.newValue===null){storageIssue='本机数据被移除，已暂停写入。请先导出清单。';cloudStatus();return}
 const before=activePrefs();
 const stored=read(true);
 if(storageIssue){cloudStatus();return}
 Object.assign(db,privatePrefs(stored));
 if(!room?.active)setActiveList(stored);
 drawPrefs();
 if(before!==activePrefs())search()
});
