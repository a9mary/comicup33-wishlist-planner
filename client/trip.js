const finished=d=>['bought','received','soldout'].includes(d.stamp);
const paidItem=d=>['bought','pickup'].includes(d.stamp);
const revisit=d=>['pickup','free'].includes(d.stamp);
const visited=d=>!revisit(d)&&db.visited.includes(stopName(d));
const markText={bought:'买到了',soldout:'缺货',free:'无料待领',received:'已领取',pickup:'已买待取'};
const money=n=>'¥'+(n/100).toLocaleString('zh-CN',{maximumFractionDigits:2});
let firstHall='8',reverseTrip=false,onlyRush=false,mineHall='',editItem;
try{
 const pref=JSON.parse(localStorage.getItem(key+'.path'));
 if(ring.includes(pref?.start)){firstHall=pref.start;reverseTrip=!!pref.back}
}catch{}
function sequence(){
 const path=reverseTrip?[...ring].reverse():ring;
 return [...path.slice(path.indexOf(firstHall)),...path.slice(0,path.indexOf(firstHall)),'?']
}
function position(d){
 const h=hallOf(d.booth),sections=maps[h];
 if(!sections)return 1000*sequence().indexOf(h)+Number(d.booth.slice(3)||0);
 const rows=sections.map(b=>b.flatMap(([s])=>s.split(' ')));
 // Serpentine by bands. East and west are based on the guide, not booth numbers.
 const rank=[...rows[0],...rows[1].reverse()].indexOf(aisleOf(d));
 return 1000*sequence().indexOf(h)+(reverseTrip?99-rank:rank)
}
function changeTrip(){
 if(db.order.length&&!confirm('应用新路线会替换已有的手动排顺序，继续吗？')){renderMine();return}
 firstHall=$('startHall').value;reverseTrip=$('direction').value==='back';
 try{localStorage.setItem(key+'.path',JSON.stringify({start:firstHall,back:reverseTrip}))}catch{}
 db.order=[];groups();if(room?.active)db.order=order.slice();
 save();renderMine()
}
function planLine(d){
 const notes=[d.opens&&d.opens+' 开摊',d.memo,d.unit!=null&&money(d.unit)+' × '+(d.qty||1),d.unit==null&&d.qty>1&&d.qty+' 件',paidItem(d)&&d.paid!=null&&'实付 '+money(d.paid),!d.stamp&&freeIds.has(d.id)&&'资料标注无料，可盖戳待领'];
 return notes.filter(Boolean).map(esc).join(' · ')
}
function summary(all,visible){
 const count=mark=>all.filter(d=>d.stamp===mark).length;
 const cost=all.filter(d=>paidItem(d)&&d.paid!=null),budget=all.filter(d=>!['free','received','soldout'].includes(d.stamp)&&d.unit!=null);
 const stats='<div class="stampSummary">'+(mineHall||route&&onlyRush?'<small>全单</small>':'')+'<b>待买 '+count(undefined)+'</b><span>待取 '+count('pickup')+'</span><span>待领 '+count('free')+'</span><span>已买 '+count('bought')+'</span><span>已领 '+count('received')+'</span><span>缺货 '+count('soldout')+'</span>'+(visible.some(finished)?'<button id="showMarked">查看完成项</button>':'')+'</div>';
 const amounts=cost.length||budget.length?'<p class="cost">预估 '+(budget.length?money(budget.reduce((s,d)=>s+d.unit*(d.qty||1),0)):'未填')+' · 实付 '+(cost.length?money(cost.reduce((s,d)=>s+d.paid,0)):'未填')+' <small>仅汇总已填写的金额</small></p>':'';
 const options=ring.map(h=>'<option value="'+h+'" '+(h===firstHall?'selected':'')+'>'+h+'.1 馆出发</option>').join('');
 const trip=route?'<div class="trip"><label class="select"><select id="startHall" aria-label="起始馆">'+options+'</select></label><label class="select"><select id="direction" aria-label="方向"><option value="next">顺向环线</option><option value="back" '+(reverseTrip?'selected':'')+'>反向环线</option></select></label><label><input id="onlyRush" type="checkbox" '+(onlyRush?'checked':'')+'>只看首摊</label></div><p class="muted">'+(db.order.length?'使用已保存的排顺序 · ':'')+'参考环线 '+sequence().slice(0,-1).map(h=>h+'.1').join(' › ')+'</p>':'';
 const nums=sequence().map(h=>{
  const items=all.filter(d=>hallOf(d.booth)===h);
  if(!items.length)return '';
  const count=mark=>items.filter(d=>d.stamp===mark).length;
  return '<button data-minehall="'+h+'" aria-pressed="'+(mineHall===h)+'"><b>'+(h==='?'?'待定':h+'.1 馆')+'</b><small>待买 '+count(undefined)+' · 待取 '+count('pickup')+' · 待领 '+count('free')+' · 已结 '+items.filter(finished).length+'</small></button>'
 }).join('');
 return stats+amounts+trip+'<div class="hallCounts"><button data-minehall="" aria-pressed="'+(!mineHall)+'">全部</button>'+nums+'</div>'
}
function plan(id){
 editItem=db.wishes[id];if(!editItem)return;
 $('planTitle').textContent=editItem.title;
 showStrategy(editItem);
 $('rush').checked=!!editItem.rush;
 for(const k of ['unit','paid'])$(k).value=editItem[k]!=null?editItem[k]/100:'';
 $('qty').value=editItem.qty||1;$('opens').value=editItem.opens||'';$('memo').value=editItem.memo||'';
 present($('editBox'))
}
$('planForm').onsubmit=e=>{
 e.preventDefault();
 if(db.wishes[editItem.id]!==editItem){$('editBox').close();toast('清单有更新，请重新打开计划');return}
 const d=editItem;
 for(const k of ['unit','paid','qty','memo','opens','rush'])delete d[k];
 for(const k of ['unit','paid'])if($(k).value!=='')d[k]=Math.round(+$(k).value*100);
 if(+$('qty').value>1)d.qty=+$('qty').value;
 for(const k of ['memo','opens'])if($(k).value.trim())d[k]=$(k).value.trim();
 if($('rush').checked)d.rush=true;
 save();renderMine();$('editBox').close();toast('购买计划已保存')
};
$('mine').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.plan)plan(b.dataset.plan);
 if('minehall' in b.dataset){mineHall=b.dataset.minehall;renderMine()}
 if(b.id==='checkData')checkData(b);
 if(b.id==='offline')saveOffline(b)
});
async function checkData(button){
 const source=db,active=room?.active;
 button.disabled=true;button.textContent='核对中…';
 try{
  const res=await fetch(currentUrl);
  if(!res.ok)throw Error();
  const current=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
  if(db!==source||room?.active!==active)throw Error();
  const changes=[],updates=[];
  for(const [id,booth,boothName,hot,status,bRank] of current){
   const d=db.wishes[id];if(!d)continue;
   if(d.booth!==booth)changes.push(d.title+'　'+(d.booth||'待定')+' → '+(booth||'待定'));
   if(d.booth!==booth||d.hot!==hot||d.status!==status||d.boothName!==boothName||d.bRank!==bRank)updates.push([d,{booth,boothName,hot,status,bRank}])
  }
  if(!updates.length){toast('与本站目录匹配的制品未发现变更');return}
  if(!confirm((active?'全组共享清单':'个人清单')+'有 '+updates.length+' 件资料更新，摊位变更 '+changes.length+' 件。按本站当前目录更新？\n'+changes.join('\n')))return;
  for(const [d,patch] of updates)fixGroup(Object.assign(d,patch));
  db.visited=db.visited.filter(k=>wishes().some(d=>stopName(d)===k));
  groups();if(db.order.length)db.order=order.slice();
  save();renderMine();toast('资料已更新，保留星级与购买记录')
 }catch{toast('核对未完成，请稍后再试')}
 finally{button.disabled=false;button.textContent='核对摊位'}
}
$('feedback').onclick=async()=>{
 present($('feedbackBox'));
 try{
  const {default:qr}=await import('./qr.js?v=2.0.4');
  const code=qr(0,'M');code.addData('https://github.com/a9mary/comicup33-wishlist-planner/issues');code.make();
  $('profileQR').innerHTML=code.createSvgTag({cellSize:5,scalable:true})
 }catch{}
};
setupMap();
// One local date marker instead of a visitor identifier.
function countUse(event){
 try{
  if($('optOut').checked||navigator.doNotTrack==='1'||navigator.globalPrivacyControl||!navigator.onLine)return;
  const payload={event},k=key+'.lastOpen',today=new Date(Date.now()+28800000).toISOString().slice(0,10);
  if(event==='open'){
   const prior=localStorage.getItem(k);
   Object.assign(payload,{daily:prior!==today,fresh:!prior,small:compactView.matches});
   localStorage.setItem(k,today)
  }
  fetch('/api/count',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{})
 }catch{}
}
try{$('optOut').checked=localStorage.getItem(key+'.optOut')==='1'}catch{}
$('optOut').onchange=()=>{try{localStorage.setItem(key+'.optOut',$('optOut').checked?'1':'0')}catch{toast('仅本次生效')}};
