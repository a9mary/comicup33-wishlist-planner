function kindLabel(t){return t==='其他'?'其他周边':t}
function drawQueryTools(){
 const kinds=typesByCat[cat],box=$('subtypes');
 box.hidden=kinds.length<2;
 box.innerHTML=box.hidden?'':['',...kinds].map(t=>'<button data-kind="'+t+'" aria-pressed="'+(subType===t)+'">'+(kindLabel(t)||'全部'+cats[cat])+'</button>').join('');
 const {hints}=queryPlan($('q').value);
 const text=(ipFacet?'<button id="clearIP">'+esc(ipFacet)+' ×</button>':'')+(hints.length?'<span>'+(strict?'仅搜原词':'也搜 '+esc(hints.join('、')))+'</span><button id="aliasSwitch">'+(strict?'使用别名':'仅搜原词')+'</button>':'');
 $('queryInfo').hidden=!text;$('queryInfo').innerHTML=text
}
$('subtypes').onclick=e=>{
 const b=e.target.closest('[data-kind]');
 if(b){subType=b.dataset.kind;search()}
};
$('queryInfo').onclick=e=>{
 if(e.target.id==='clearIP'){ipFacet='';search()}
 if(e.target.id==='aliasSwitch'){strict=!strict;search()}
};
$('items').addEventListener('click',async e=>{
 const b=e.target.closest('[data-intro]');
 if(!b)return;
 const box=b.nextElementSibling;
 box.hidden=!box.hidden;
 b.setAttribute('aria-expanded',String(!box.hidden));
 b.textContent=box.hidden?'展开简介':'收起简介';
 if(box.hidden||box.textContent)return;
 box.textContent='正在读取简介…';
 try{box.textContent=(await getRecord(+b.dataset.intro)).intro.trim()||'暂无文字简介'}
 catch{box.hidden=true;box.textContent='';b.setAttribute('aria-expanded','false');b.textContent='加载失败，点此重试'}
});
let byIP=true,entries=[],shownStats=0;
const missingCount=boot.count-themeRows.reduce((n,r)=>n+r[1],0);
const exactCounts=new Map();
for(const [s,n] of themeRows)exactCounts.set(ipName(s),(exactCounts.get(ipName(s))||0)+n);
const baseStats={themes:[...exactCounts].sort((a,b)=>b[1]-a[1]),types:typeCounts};
if(missingCount)baseStats.themes.push(['',missingCount]);

function drawStats(ip){
 byIP=ip;
 $('ipTab').setAttribute('aria-pressed',String(ip));
 $('kindTab').setAttribute('aria-pressed',String(!ip));
 $('statsQ').hidden=!ip;
 const data=stats||baseStats;
 const words=alternatives(ipName($('statsQ').value));
 entries=ip?data.themes.filter(([s])=>words.some(w=>norm(s).includes(w))):Object.entries(data.types).sort((a,b)=>b[1]-a[1]);
 $('distribution').innerHTML=entries.length?'':'没有符合条件的 IP';
 $('distribution').scrollTop=shownStats=0;
 moreStats()
}
function moreStats(){
 const box=$('distribution'),start=shownStats;
 box.querySelector('#moreStats')?.remove();
 shownStats=Math.min(entries.length,start+50);
 box.insertAdjacentHTML('beforeend',entries.slice(start,shownStats).map(([s,n],i)=>
  '<button data-stat="'+(start+i)+'" '+(!s?'disabled':'')+'><span>'+esc(byIP?s||'原作未标注':kindLabel(s))+'</span><strong>'+num(n)+' 件</strong></button>'
 ).join('')+(shownStats<entries.length?'<button id="moreStats">查看更多</button>':''))
}
$('statsBtn').onclick=()=>{
 $('scope').textContent='全部匹配结果共 '+num(total)+' 件，点名称可进一步筛选。';
 $('statsQ').value='';drawStats(true);present($('summaryBox'))
};
$('ipTab').onclick=$('statsQ').oninput=()=>drawStats(true);
$('kindTab').onclick=()=>drawStats(false);
$('distribution').onclick=e=>{
 if(e.target.id==='moreStats')return moreStats();
 const b=e.target.closest('[data-stat]');
 if(!b)return;
 const name=entries[b.dataset.stat][0];
 if(byIP)ipFacet=name;
 else{cat=typesByCat.findIndex(list=>list.includes(name));subType=name;drawCats()}
 $('summaryBox').close();search()
};
function downloadFile(blob,name){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='CP33-'+name;
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function backupData(){
 groups();
 return {format:'cp33-v1',items:wishes(),order,visited:db.visited}
}
function planValid(d){
 if(d.stamp!==undefined&&!['bought','soldout','free','received','pickup'].includes(d.stamp))return false;
 if(d.rush!==undefined&&typeof d.rush!=='boolean')return false;
 for(const k of ['unit','paid','qty'])if(d[k]!==undefined&&(!Number.isSafeInteger(d[k])||d[k]<(k==='qty'?1:0)||d[k]>(k==='qty'?999:99999900)))return false;
 if(d.opens!==undefined&&(typeof d.opens!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.opens)))return false;
 return d.memo===undefined||typeof d.memo==='string'&&d.memo.length<=100
}
function checkBackup(data){
 const fail=()=>{throw Error('invalid backup')};
 if(data?.format!=='cp33-v1'||!Array.isArray(data.items)||!data.items.length||data.items.length>boot.count)fail();
 const sample=decode(boot.first[0]),keys=Object.keys(sample),seen=new Set();
 const items=data.items.map(record=>{
  const d={};
  for(const k of [...keys,'rating']){
   const v=record[k];
   if(typeof sample[k]==='string'?typeof v!=='string'||v.length>32767:!Number.isSafeInteger(v)||(v<0&&k!=='hot'))fail();
   d[k]=v
  }
  if(!d.id||seen.has(d.id)||d.first>1||d.rating<1||d.rating>5||!typesByCat[d.cat]?.includes(d.type)||d.hall>9&&d.hall!==99||!/^[A-Z甲乙丙丁戊己庚辛壬癸]*$/.test(d.row))fail();
  if(d.cover&&!/^\/?[\w./%-]+(?:\.\(null\))?$/.test(d.cover))d.cover='';
  if(!planValid(record))fail();
  for(const k of ['stamp','rush','unit','qty','paid','opens','memo'])if(record[k]!==undefined)d[k]=record[k];
  seen.add(d.id);return fixGroup(d)
 });
 function validKeys(a,fn){
  const allowed=new Set(items.map(fn));
  if(!Array.isArray(a)||!a.every(x=>typeof x==='string'))fail();
  return [...new Set(a.filter(x=>allowed.has(x)))]
 }
 return {items,order:validKeys(data.order,groupName),visited:validKeys(data.visited,stopName)}
}
let pending;
document.addEventListener('click',e=>{
 if(e.target.closest('#excel')){
  try{downloadFile(wishWorkbook(),'心愿单与路线.xlsx');toast('已生成 Excel 表格')}catch{toast('生成失败，请先导出备份')}
  return
 }
 if(!e.target.closest('#files'))return;
 $('xlsxBtn').disabled=$('backupBtn').disabled=!wishes().length;
 $('fileStatus').textContent='';$('mergeBtn').hidden=true;pending=null;
 present($('fileBox'))
});
$('xlsxBtn').onclick=()=>{
 try{downloadFile(wishWorkbook(),'心愿单与路线.xlsx');$('fileStatus').textContent='请在下载文件中打开表格，确认已保存到设备。'}
 catch{$('fileStatus').textContent='生成失败，请先导出备份。'}
};
$('backupBtn').onclick=()=>downloadFile(new Blob([JSON.stringify(backupData())],{type:'application/json'}),'心愿单备份.json');
$('importBtn').onclick=()=>{$('backupFile').value='';$('backupFile').click()};
$('backupFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 pending=null;$('mergeBtn').hidden=true;$('fileStatus').textContent='读取备份中…';
 try{
  if(file.size>16*1024*1024)throw Error();
  pending=checkBackup(JSON.parse(await file.text()));
  const n=pending.items.filter(d=>!db.wishes[d.id]).length;
  $('fileStatus').textContent=(room?.active?'将导入全组共享清单。':'')+'新增 '+n+' 件，重复 '+(pending.items.length-n)+' 件。保留原有星级、盖戳和排顺序，补充未盖戳的记录，合并已逛进度。';
  $('mergeBtn').hidden=false
 }catch{$('fileStatus').textContent='无法导入，请选择本站导出的心愿单 JSON 备份。'}
};
$('mergeBtn').onclick=()=>{
 if(!pending)return;
 groups();
 const next={...db,wishes:{...db.wishes},order:[...new Set([...order,...pending.order])],visited:[...new Set([...db.visited,...pending.visited])]};
 for(const d of pending.items){
  const old=next.wishes[d.id];
  if(!old)next.wishes[d.id]=d;
  else if(d.stamp&&!old.stamp)next.wishes[d.id]={...old,stamp:d.stamp}
 }
 try{if(room?.active)saveShared(next);else writePersonal(next,{checkpoint:true})}
 catch{$('fileStatus').textContent='存储空间不足或无法写入，原清单未改动。';return}
 db=next;pending=null;$('fileBox').close();renderMine();updateNav();
 document.querySelectorAll('.saver').forEach(b=>{const d=db.wishes[b.dataset.add];if(d)b.outerHTML=saver(d)});
 toast('合并完成，共 '+wishes().length+' 件')
};

// Each item has its own mark, independent of booth visits and route order.
let stampingId;
function applyStamp(id,mark,undo=false){
 const d=db.wishes[id];
 if(!d)return;
 const previous=d.stamp;
 if(mark===previous)return;
 if(mark)d.stamp=mark;else delete d.stamp;
 renderMine();
 toast(undo?'已撤销':!mark?'已恢复到待买':stampLabel(d)+(finished(d)?' · 已移到底部':' · 保留在待办'));
 if(!undo){
  const button=document.createElement('button');
  button.textContent='撤销';
  button.onclick=()=>{
   if(db.wishes[id]===d&&d.stamp===mark)applyStamp(id,previous,true);
   else toast('清单有变动，请重新查看')
  };
  $('toast').append(button);
  clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,4400)
 }
 save()
}
$('mine').addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.id==='stampTop'){scrollTo(0,0);return}
 if(b.id==='showMarked'){
  if(route&&hideDone){hideDone=false;renderMine();toast('已显示已逛摊位')}
  $('markedList')?.scrollIntoView({block:'start'});return
 }
 if(!b.dataset.stamp)return;
 stampingId=+b.dataset.stamp;
 const item=db.wishes[stampingId];
 $('stampBox').querySelector('[data-mark="free"]').classList.toggle('suggest',freeIds.has(item.id));
 $('stampItem').textContent=item.title||'未命名制品';
 $('stampBooth').textContent=[item.booth||'摊位待定',item.boothName].join(' ');
 $('clearStamp').hidden=!item.stamp;
 for(const choice of $('stampBox').querySelectorAll('.stampOptions button')){
  choice.setAttribute('aria-pressed',String(item.stamp===choice.dataset.mark))
 }
 present($('stampBox'))
});
$('stampBox').onclick=e=>{
 const choice=e.target.closest('[data-mark]');
 if(!choice)return;
 $('stampBox').close();
 applyStamp(stampingId,choice.dataset.mark||undefined)
};
window.addEventListener('storage',e=>{if(e.key===key)$('stampBox').close()});
window.addEventListener('hashchange',()=>{$('stampBox').close();$('toast').hidden=true});
