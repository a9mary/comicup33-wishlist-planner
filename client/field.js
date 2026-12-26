// One same-URL entry per open dialog, including the gallery above details.
const overlays=[];
// Browser restoration for same-URL dialog entries can override the list's
// position after close. Keep a few visible records so removal has a fallback.
if('scrollRestoration' in history)history.scrollRestoration='manual';
function listPosition(){
 const root=$('mine').hidden?$('items'):$('mine');
 const anchors=[];
 if(scrollY>0)for(const item of root.querySelectorAll('.card,.witem')){
  const rect=item.getBoundingClientRect();
  if(rect.top>=innerHeight&&anchors.length)break;
  if(rect.bottom>0)anchors.push([item.querySelector('[data-view]').dataset.view,rect.top]);
  if(anchors.length>=5)break
 }
 return {root,y:scrollY,anchors}
}
function restoreList(pos){
 if(!pos||pos.root!==($('mine').hidden?$('items'):$('mine')))return;
 for(const [id,top] of pos.anchors){
  const item=pos.root.querySelector('[data-view="'+id+'"]')?.closest('.card,.witem');
  if(item){scrollBy(0,item.getBoundingClientRect().top-top);return}
 }
 scrollTo(0,pos.y)
}
const dialogPositions=new WeakMap();
let returning;
function present(dialog){
 if(dialog.open)return;
 hideQuick();
 const parent=overlays.at(-1);
 const pos={parent,top:parent?.scrollTop,hash:location.hash,
  list:!parent&&['detail','removeBox','venue','editBox','cloudBox'].includes(dialog.id)?listPosition():null};
 dialogPositions.set(dialog,pos);
 dialog.showModal();
 overlays.push(dialog);
 history.pushState({sheet:dialog.id},'');
 dialog.addEventListener('close',()=>{
  if(overlays.at(-1)!==dialog)return;
  overlays.pop();
  if(history.state?.sheet===dialog.id){returning=pos;history.back()}
 },{once:true})
}
window.addEventListener('popstate',e=>{
 let pos=returning;returning=null;
 while(overlays.length&&overlays.at(-1).id!==e.state?.sheet){
  const dialog=overlays.pop();
  pos=dialogPositions.get(dialog);dialog.close()
 }
 if(!pos)return;
 const restore=()=>{
  if(location.hash!==pos.hash||overlays.at(-1)!==pos.parent)return;
  if(pos.parent?.open)pos.parent.scrollTop=pos.top;
  else restoreList(pos.list)
 };
 restore();requestAnimationFrame(restore)
});

function setupFilters(){
 const move=()=>{
  if(!compactView.matches)$('filterBox').close();
  $(compactView.matches?'filterSlot':'filterHome').append($('filterControls'))
 };
 move();compactView.addEventListener('change',move);
 $('moreFilters').onclick=()=>present($('filterBox'));
 $('clearSearch').onclick=()=>{
  $('q').value='';strict=false;search();$('q').focus({preventScroll:true})
 }
}
function filterLabels(){
 const n=[$('hall').value,$('first').value,$('status').value,$('rich').checked].filter(Boolean).length;
 const m=(db.only?db.follow.length:0)+(db.hide?db.block.length:0);
 $('quickIP').textContent=m?'IP · '+m:'IP 偏好';
 $('moreFilters').innerHTML=icon('sliders')+'筛选'+(n?' · '+n:'');
 $('placeChip').hidden=!$('hall').value;
 $('placeChip').textContent=placeLabel()+' ×';
 $('clearSearch').hidden=!$('q').value
}

const covers=new IntersectionObserver(changes=>{
 for(const {target:img,isIntersecting} of changes){
  if(!isIntersecting||!img.isConnected||img.hasAttribute('src'))continue;
  covers.unobserve(img);
  requestCover(img)
 }
});
function observeCovers(root){
 root.querySelectorAll('[data-cover]:not([src])').forEach(img=>covers.observe(img))
}
function media(d,size=320){
 if(!d.cover)return fallback;
 return `<span class="picture pending"><img data-cover="${esc(d.cover)}" data-size="${size}" decoding="async" alt="${esc(d.title)}"></span>`
}
function requestCover(img,attempt=0){
 if(!img.isConnected)return;
 const box=img.parentElement;
 box.className='picture pending';
 const w=+img.dataset.size;
 const small=thumbnail(w);
 let timer;
 const fail=()=>{
  clearTimeout(timer);
  img.onload=img.onerror=null;
  if(!img.isConnected)return;
  if(!attempt)return requestCover(img,1);
  box.className='picture broken';
  if(box.closest('button'))return;
  const retry=document.createElement('button');
  retry.className='pink retryPhoto';retry.textContent='重试封面';
  retry.onclick=e=>{e.stopPropagation();retry.remove();requestCover(img)};
  box.append(retry)
 };
 img.onerror=fail;
 img.onload=()=>{clearTimeout(timer);box.className='picture'};
 timer=setTimeout(fail,attempt?18000:10000);
 img.src='https://imagecdn3.allcpp.cn/upload'+img.dataset.cover+'?x-oss-process='+(attempt?'style/rectangle_450-600_60':small)
}
function refreshObservers(){
 covers.disconnect();
 if($('mine').hidden)observeCovers($('items'));else observeCovers($('mine'));
 if($('detail').open)observeCovers($('detail'))
}
function detailControls(d){
 const item=db.wishes[d.id];
 return `<div class="actions"><button class="pink" data-add="${d.id}">${icon('heart')}${item?'移出心愿单':'加入心愿单'}</button>${cpp(d)}</div>`+
 stars(item||{id:d.id,rating:0})+'<p class="rated" role="status">'+
 (item?'已加入 · '+item.rating+' 星 · '+strategyLabel(item)+(item.hot>=300?' · 高热度':'')+boothHint(item):'点星星即可加入心愿单并评分')+'</p>'
}
function updateDetail(){
 if($('detail').open&&$('detailActions'))$('detailActions').innerHTML=detailControls(detailItem)
}
function stars(d){
 return `<div class="stars" role="group" aria-label="获取意愿，当前 ${d.rating} 星"><span>获取意愿</span>${[1,2,3,4,5].map(n=>`<button type="button" title="${n} 星" aria-label="设置为 ${n} 星" aria-pressed="${n===d.rating}" data-rate="${d.id}" data-stars="${n}" class="${n<=d.rating?'lit':''}">${icon('star')}</button>`).join('')}</div>`
}
function thumbnail(w){return 'image/resize,m_lfit,w_'+w+',h_'+Math.round(w*4/3)+'/format,webp/quality,q_70'}
let saving=false;
async function saveOffline(button){
 if(saving)return;
 saving=true;button.disabled=true;
 const items=wishes(),failed=[];
 try{
  button.textContent='准备中…';
  if(!('serviceWorker' in navigator)||!('caches' in window))throw Error();
  await navigator.serviceWorker.register('offline.js',{updateViaCache:'none'});
  await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,15000))]);
  const cache=await caches.open('cp33-walk-v1');
  const paths=[...new Set(['/','logo.svg','rabbit.svg','ticket.svg','qr.js?v=2.0.4',...Array.from(document.querySelectorAll('link[rel=stylesheet],script[src]'),el=>el.href||el.src).filter(url=>new URL(url).origin===location.origin)])];
  await cache.addAll(paths);
  const images=[...new Set(items.filter(d=>d.cover&&/^\/[\w./%-]+$/.test(d.cover)).map(d=>'https://imagecdn3.allcpp.cn/upload'+d.cover+'?x-oss-process='+thumbnail(160)))];
  let i=0,done=0;
  async function next(){
   while(i<images.length){
    const url=images[i++];
    try{
     if(!await cache.match(url)){
      const response=await fetch(url,{mode:'no-cors',credentials:'omit',signal:AbortSignal.timeout(13000)});
      if(!response.ok&&response.type!=='opaque')throw Error();
      if(response.type!=='opaque'&&self.createImageBitmap)(await createImageBitmap(await response.clone().blob())).close();
      else if(response.type==='opaque'){
       const test=new Image();test.referrerPolicy='no-referrer';test.src=url;await test.decode()
      }
      await cache.put(url,response)
     }
    }catch{failed.push(url)}
    button.textContent='缩略图 '+(++done)+'/'+images.length
   }
  }
  await Promise.all([next(),next(),next()]);
  toast('已缓存页面和地图，封面请求 '+(images.length-failed.length)+'/'+images.length);
  button.textContent='重新准备离线版'
 }catch{button.textContent='重试离线准备';toast('缓存失败，请导出 Excel 留存')}
 finally{button.disabled=false;saving=false}
}
