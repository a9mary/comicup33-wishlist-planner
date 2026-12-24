// Illustrative layout only. Supply your own hall labels and aisles here.
const ring=['8','1','2','3','4','5','6'];
const corp={'01':'纸鸟工坊★','42':'云帆商店'};
const streets={},maps={},facilities={};
for(const h of ring){
 facilities[h]='示例场馆，出行请查看主办方指引。';
 if(h==='5'||h==='6')continue;
 maps[h]=[[['A B C','绘本区'],['D E F','周边区']],[['G H I','文字区'],['J K L','手作区']]];
 streets[h]=['北区 绘本和周边','南区 小说与手作'];
}
const hallTitle=h=>h==='?'?'待定':h+'.1 '+('56'.includes(h)?'企业':'同人')+'馆';
const aisleOf=d=>d.row||d.booth?.[0]||'';
const business=d=>/^CPS\d\d$/.test(d.booth)&&d.id===9000000+Number(d.booth.slice(3));
function corpCard(n){
 const booth='CPS'+n,title=corp[n].replace('★','');
 return {id:9000000+Number(n),title,booth,boothName:title,theme:'企业摊',circle:'',authors:'',tags:corp[n].includes('★')?'官方集章':'',hot:0,cover:'',first:0,status:'企业摊',type:'其他',cat:4,hall:99,row:'',bRank:9000000+Number(n),tRank:0}
}
let selectedHall='8',targetBooth='',aisles=[];
function placeLabel(){return $('hall').value?hallTitle($('hall').value)+(aisles.length?' · '+aisles.join(' / '):''):''}
function mapButton(d){
 if(!d.booth)return '<span>摊位待定</span>';
 return '<button class="findPlace" data-locate="'+esc(d.booth)+'">'+icon('pin')+booth(d)+'</button>'
}
function selectPlace(h,rows=[]){
 $('hall').value=h;aisles=rows;
 search()
}
function locate(booth=''){
 countUse('map');targetBooth=booth;
 selectedHall=booth?hallOf(booth):$('hall').value||selectedHall;
 $('mapQuery').value='';drawMap();present($('venue'));$('venue').scrollTop=0
}
function drawMap(){
 const h=selectedHall,query=$('mapQuery').value.trim(),q=norm(query),words=alternatives(query);
 const match=s=>words.some(w=>norm(s).includes(w));
 const own=wishes(),mine=own.filter(d=>hallOf(d.booth)===h);
 const aim=targetBooth.match(/^[壹贰叁肆捌]([A-Z]+|[甲乙丙丁戊己庚辛壬癸])/)?.[1]||targetBooth[0];
 const out=$('mapBody');
 const hallTabs=ring.map(n=>{
  const count=own.filter(d=>hallOf(d.booth)===n&&!finished(d)).length;
  return '<button data-hall="'+n+'" aria-pressed="'+(n===h&&!q)+'">'+n+'.1<small>'+('56'.includes(n)?'企业':'同人')+(count?' · '+count:'')+'</small></button>'
 }).join('');
 $('mapTabs').innerHTML=hallTabs;
 if(!q){
  const active=$('mapTabs').querySelector('[aria-pressed=true]');
  if(active)$('mapTabs').scrollLeft=Math.max(0,active.offsetLeft-130)
 }
 function companies(n){
  return Object.keys(corp).sort().filter(k=>hallOf('CPS'+k)===n&&match('CPS'+k+corp[k])).map(k=>{
   const item=corpCard(k);
   return '<div class="company '+(targetBooth===item.booth?'aim':'')+'"><b>'+item.booth+'</b><span>'+esc(corp[k])+'</span><button class="pink" data-company="'+k+'">'+(db.wishes[item.id]?'已加入':'加路线')+'</button></div>'
  }).join('')
 }
 function zones(n){
  return (maps[n]||[]).map((band,i)=>{
   const html=band.filter(([codes,label])=>!q||match(label)||codes.split(' ').some(c=>match('壹贰叁肆伍陆柒捌'[+n-1]+c))).map(([codes,label])=>{
    const keys=codes.split(' '),selected=mine.filter(d=>keys.includes(aisleOf(d)));
    const status=!q&&selected.length?(selected.every(d=>finished(d)||visited(d))?'walked':'wanted'):'';
    return '<button class="'+status+(!q&&keys.includes(aim)?' aim':'')+'" data-zone="'+n+'" data-rows="'+codes+'"><strong>'+label+'</strong><span>'+keys.map(k=>'<i class="'+(!q&&k===aim?'target':!q&&selected.some(d=>aisleOf(d)===k)?'mine':'')+'">'+k+'</i>').join('')+'</span></button>'
   }).join('');
   return html?'<div class="bandTitle">'+(i?'南区':'北区')+' · 西至东</div><div class="bands">'+html+'</div>':''
  }).join('')
 }
 function guides(n){
  return (streets[n]||[]).filter(match).map(line=>{
   const split=line.indexOf(' ');
   return '<details class="street" '+(q?'open':'')+'><summary>'+esc(line.slice(0,split))+'</summary>'+esc(line.slice(split+1))+'</details>'
  }).join('')
 }
 if(q){
  out.innerHTML=ring.map(n=>{
   const html=zones(n)+companies(n)+guides(n)+(match(facilities[n])?facilities[n]:'');
   return html?'<button class="mapHit" data-hall="'+n+'">'+hallTitle(n)+'</button>'+html:''
  }).join('')||'<p>没找到这个街道或企业。可换个简称，或在制品页搜索摊位号。</p>';return
 }
 out.innerHTML='<div class="bar"><h3>'+hallTitle(h)+(targetBooth?' · '+esc(targetBooth):'')+'</h3>'+(maps[h]?'<button class="pink" data-zone="'+h+'">看本馆制品</button>':'')+'</div>'+
 (maps[h]&&db.follow.length?'<button class="nearby" data-zone="'+h+'" data-near>只看本馆关注的 IP</button>':'')+
 (maps[h]?'<div class="floor">'+zones(h)+'</div><p class="mapLegend">点区块筛选制品 · 粉色为心愿单，深色为所查排，灰色为已逛</p>':'')+
 '<div class="facilities">'+facilities[h]+'</div>'+
 (maps[h]?'<h3>街道和专区</h3>'+guides(h):'<h3>企业摊位 · ★ 官方集章</h3>'+companies(h))
}
function setupMap(){
 $('mapOpen').onclick=()=>locate();
 $('mapQuery').oninput=drawMap;
 $('hall').onchange=()=>selectPlace($('hall').value);
 $('placeChip').onclick=()=>selectPlace('');
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset;
  if(a.locate)return locate(a.locate);
  if(a.hall){targetBooth='';selectedHall=a.hall;$('mapQuery').value='';drawMap()}
  if(a.company)toggle(corpCard(a.company));
  if(a.zone){
   const go=()=>{
    if(overlays.length){window.addEventListener('popstate',go,{once:true});overlays.at(-1).close();return}
    if(!$('mine').hidden){location.hash='';savedY=0}
    if('near' in a){db.only=true;save(true);drawPrefs()}
    selectPlace(a.zone,a.rows?.split(' '));scrollTo(0,0)
   };go()
  }
 })
}
