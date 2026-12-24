const detailCache=new Map();
let gallery=[],imageIndex=0;
async function getRecord(id){
 const group=detailGroups.get(id);
  if(!detailCache.has(group)){
   const task=(async()=>{
   const res=await fetch('data/details/'+group+'?v=7');
   if(!res.ok)throw Error(res.status);
   const payload=group.endsWith('.bin')?new Response(res.body.pipeThrough(new DecompressionStream('gzip'))):res;
   return payload.json()
   })();
   if(detailCache.size>=12)detailCache.delete(detailCache.keys().next().value);
   detailCache.set(group,task);
   task.catch(()=>{if(detailCache.get(group)===task)detailCache.delete(group)})
  }
 const record=(await detailCache.get(group))[id];
 if(!record)throw Error('Missing details');
 return record
}
async function loadDetails(d,container){
 try{
  const data=await getRecord(d.id);
  if(!container.isConnected||!$('detail').open)return;
  const {intro,spec,images,joined,joinedCount}=data;
  const cp=joined.find(x=>x.eventName==='COMICUP 33');
  const entries=Object.entries(spec).filter(([,v])=>v);
  if(cp)entries.push(['CP33 参展日期',cp.enterTime]);
  const specs=entries.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const events=joined.map(x=>`<li><time>${esc(x.enterTime)}</time><b>${esc(x.eventName)}</b><span>${esc(x.position||'摊位未标注')}</span></li>`).join('');
  gallery=images;
  const thumbnails=images.map((url,i)=>`<button data-pic="${i}" aria-label="查看第 ${i+1} 张大图"><img alt="制品图 ${i+1}" loading="lazy" decoding="async" src="${esc(url)}"></button>`).join('');
  container.innerHTML=`${specs?'<h3>制品信息</h3><dl>'+specs+'</dl>':''}
  ${images.length?`<h3>制品图片 <small>${images.length} 张 · 点开看大图</small></h3><div class="thumbnails">${thumbnails}</div>`:''}
  ${intro.trim()?`<h3>制品简介</h3><p class="intro">${esc(intro)}</p>`:''}
  ${joinedCount?'<details><summary>参展记录（'+joinedCount+'）</summary><ul>'+events+'</ul></details>':''}`;
  container.onclick=e=>{
   const b=e.target.closest('[data-pic]');
   if(b)showImage(+b.dataset.pic)
  }
 }catch{
  container.innerHTML='<button class="pink">详情加载失败，点击重试</button>';
  container.querySelector('button').onclick=()=>{container.textContent='正在加载详情…';loadDetails(d,container)}
 }
}
const stage=$('imageStage'),viewer=$('viewer'),slider=$('scalePic');
const pointers=new Map();
let scale=1,offsetX=0,offsetY=0;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function drawImage(){
 const img=stage.firstElementChild;
 if(!img)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 const fit=img.naturalWidth?Math.min(w/img.naturalWidth,h/img.naturalHeight):0;
 const dx=Math.max(0,(img.naturalWidth*fit*scale-w)/2);
 const dy=Math.max(0,(img.naturalHeight*fit*scale-h)/2);
 offsetX=clamp(offsetX,-dx,dx);
 offsetY=clamp(offsetY,-dy,dy);
 stage.classList.toggle('canPan',dx>0||dy>0);
 img.style.transform=`translate(${offsetX}px,${offsetY}px) scale(${scale})`;
 const pct=Math.round(scale*100);
 slider.value=pct;
 $('scaleValue').textContent=pct+'%';
 slider.setAttribute('aria-valuetext',pct+'%');
 $('smallerPic').disabled=scale<=0.25;
 $('largerPic').disabled=scale>=8;
}
// Keep the point beneath the cursor or pinch midpoint stationary as magnification changes.
function zoomTo(target,x=0,y=0,moveX=0,moveY=0){
 const next=clamp(target,0.25,8);
 offsetX=x+(offsetX-x)*next/scale+moveX;
 offsetY=y+(offsetY-y)*next/scale+moveY;
 scale=next;
 drawImage()
}
function fitPicture(){
 offsetX=offsetY=0;
 scale=1;
 drawImage()
}
function showImage(n){
 imageIndex=(n+gallery.length)%gallery.length;
 $('imageCount').textContent='制品图片　'+(imageIndex+1)+' / '+gallery.length;
 pointers.clear();
 stage.innerHTML=`<img draggable="false" src="${esc(gallery[imageIndex])}" alt="制品图 ${imageIndex+1}">`;
 stage.firstElementChild.onload=drawImage;
 $('previousPic').disabled=$('nextPic').disabled=gallery.length<2;
 if(!viewer.open)present(viewer);
 fitPicture()
}
$('previousPic').onclick=()=>showImage(imageIndex-1);
$('nextPic').onclick=()=>showImage(imageIndex+1);
$('fitPic').onclick=fitPicture;
slider.oninput=()=>zoomTo(Number(slider.value)/100);
$('smallerPic').onclick=()=>zoomTo(scale-0.25);
$('largerPic').onclick=()=>zoomTo(scale+0.25);
function point(e){
 const box=stage.getBoundingClientRect();
 return {x:e.clientX-box.left-box.width/2,y:e.clientY-box.top-box.height/2}
}
stage.addEventListener('wheel',e=>{
 e.preventDefault();
 const p=point(e);
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
 zoomTo(scale*Math.exp(-clamp(delta*(e.ctrlKey?0.009:0.0018),-0.45,0.45)),p.x,p.y)
},{passive:false});
function gesture(){
 const [a,b]=pointers.values();
 if(!b)return {...a,span:1};
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
stage.onpointerdown=e=>{
 if(e.button!==0||pointers.size>=2)return;
 stage.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,point(e))
};
stage.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 const old=gesture();
 pointers.set(e.pointerId,point(e));
 const now=gesture();
 zoomTo(scale*now.span/old.span,old.x,old.y,now.x-old.x,now.y-old.y)
};
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
viewer.onclose=()=>pointers.clear();
new ResizeObserver(drawImage).observe(stage);
viewer.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='+'||e.key==='=')zoomTo(scale+0.25);
 if(e.key==='-')zoomTo(scale-0.25);
 if(e.key==='0')fitPicture();
 if(e.target===slider)return;
 if(e.key==='ArrowLeft')showImage(imageIndex-1);
 if(e.key==='ArrowRight')showImage(imageIndex+1)
};
$('detail').addEventListener('close',()=>{$('detail').replaceChildren();gallery=[];refreshObservers()});
