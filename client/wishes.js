// Rows are 1–5 stars. Columns start at 0, 100, 300, 500 and 1000 heat.
const strategyRanks=[
 [4,4,4,4,4],
 [3,3,4,4,4],
 [3,2,3,4,4],
 [2,1,1,3,4],
 [2,1,0,0,0]
];
const onsiteFirst=d=>d.status==='仅供现场'&&d.first&&d.rating>=4&&!(d.rating===4&&d.hot>=1000);
function priority(d){
 if(d.stamp)return 5;
 if(d.rush)return 0;
 if(d.status==='已告罄')return 5;
 if(business(d)||!Number.isFinite(d.hot)||d.hot<0)return 5-d.rating;
 const col=d.hot>=1000?4:d.hot>=500?3:d.hot>=300?2:d.hot>=100?1:0;
 return Math.max(0,strategyRanks[d.rating-1][col]-(onsiteFirst(d)?1:0))
}
function strategyLabel(d){
 return d.stamp?stampLabel(d):ratingLabels[priority(d)]||'已告罄'
}
function strategyReason(d){
 if(d.stamp)return '已标记为「'+stampLabel(d)+'」，按当前进度安排。';
 if(d.rush)return '已手动指定为首摊。'+(d.status==='已告罄'?'目录标为已告罄，出发前请先确认。':'');
 if(d.status==='已告罄')return '目录标为已告罄，请先确认是否补货。';
 if(business(d)||!Number.isFinite(d.hot)||d.hot<0)return '没有可参考的热度，按获取意愿安排。';
 if(d.rating===4&&d.hot>=1000)return '热度已达 1,000，可能需要排长队。建议先去更想要的摊位，有余力再来。';
 if(onsiteFirst(d))return '仅供现场的首发制品，获取意愿较高，建议尽早前往。';
 if(d.rating===5)return d.hot>=300?'很想要且热度较高，建议第一时间前往。':'很想要，但热度相对较低，可以先去更热门的首摊。';
 if(d.hot>=500)return '热度较高，建议先看现场队伍，避免影响其他行程。';
 return ['','兴趣较低，有空再看。','可以顺路看看，无需专程排队。','结合当前热度，留出时间顺路逛逛。','获取意愿较高，建议提前安排时间。'][d.rating]
}
function boothHint(d){
 if(!d.booth||finished(d))return '';
 const others=wishes().filter(x=>x.id!==d.id&&x.booth===d.booth&&!finished(x)&&!(x.status==='已告罄'&&!x.rush&&!x.stamp));
 if(!others.length)return '';
 return ' · 同摊另有 '+others.length+' 件'+(others.some(x=>priority(x)===0)?'，可随首摊一起办':'，可一起办')
}
function showStrategy(d){
 const heat=business(d)||d.hot<0?'暂无':num(d.hot);
 $('strategyInfo').innerHTML='<strong>逛摊策略 · '+strategyLabel(d)+'</strong><div>获取意愿 '+d.rating+' 星 · 热度 '+heat+boothHint(d)+'</div><p>'+strategyReason(d)+'</p>'
}
function planButton(d){
 const label=strategyLabel(d);
 return '<button data-plan="'+d.id+'" class="recommend r'+priority(d)+'" aria-label="'+label+'，编辑购买计划">'+label+' · 计划</button>'
}

// Keep the last applied sort keys private to this tab, separate from shared
// ratings and the user's manual route order. Only new records get a fresh key.
const sortValue=d=>priority(d)*10+5-d.rating;
let sortScope,applied=new Map();
function prepareOrder(reset=false){
 const scope=key+'.sort.'+(room?.active?room.code.slice(-10):'personal');
 if(sortScope!==scope){
  sortScope=scope;
  try{applied=new Map(JSON.parse(sessionStorage.getItem(scope)||'[]'))}
  catch{applied=new Map()}
 }
 let changed=reset;
 for(const id of applied.keys())if(!db.wishes[id]){applied.delete(id);changed=true}
 for(const d of wishes())if(reset||!applied.has(d.id)){
  applied.set(d.id,sortValue(d));changed=true
 }
 if(changed)try{sessionStorage.setItem(scope,JSON.stringify([...applied]))}catch{}
}
const compareWishes=(a,b)=>applied.get(a.id)-applied.get(b.id)||a.bRank-b.bRank;
function showSortCount(){
 const button=$('sortWishes');
 if(!button)return;
 const count=wishes().filter(d=>applied.get(d.id)!==sortValue(d)).length;
 button.textContent='重新排序'+(count?' · '+count:'');
 button.classList.toggle('changed',!!count)
}
function sortWishes(){
 prepareOrder(true);renderMine();toast('已按逛摊策略更新各排内的顺序')
}

let quickTimer;
function hideQuick(){
 clearTimeout(quickTimer);
 $('quickRating').hidden=true;
 $('quickRating').replaceChildren()
}
function showQuick(d){
 const panel=$('quickRating');
 ($('venue').open?$('venue'):document.body).append(panel);
 clearTimeout(timeout);$('toast').hidden=true;
 clearTimeout(quickTimer);
 panel.innerHTML='<div><b>已加入</b><span>'+esc(d.title||'未命名制品')+'</span><button aria-label="关闭快捷评分" id="dismissRating">'+icon('close')+'</button></div>'+stars(d);
 panel.hidden=false;
 $('dismissRating').onclick=hideQuick;
 quickTimer=setTimeout(hideQuick,4000)
}
$('venue').addEventListener('close',hideQuick);
function rateWish(button){
 const id=+button.dataset.rate,rating=+button.dataset.stars,d=db.wishes[id];
 if(!d){
  if(button.closest('#detail')&&detailItem?.id===id)toggle(detailItem,rating);
  return
 }
 d.rating=rating;save();updateDetail();
 if(button.closest('#quickRating')){
  hideQuick();toast('已设为 '+rating+' 星')
 }
 if($('mine').hidden)return;
 if(route&&onlyRush){renderMine();return}
 const row=$('mine').querySelector('[data-plan="'+id+'"]')?.closest('.witem');
 if(row){
  const group=row.querySelector('.stars');
  group.setAttribute('aria-label','获取意愿，当前 '+rating+' 星');
  for(const star of group.querySelectorAll('button')){
   star.classList.toggle('lit',+star.dataset.stars<=rating);
   star.setAttribute('aria-pressed',String(+star.dataset.stars===rating))
  }
  row.querySelector('[data-plan]').outerHTML=planButton(d)
 }
 showSortCount()
}
