'use strict';
const $=id=>document.getElementById(id);
const columns=['day','browsers','new_browsers','opens','small_screens','wishlist_opens','route_opens','map_opens'];
const number=n=>n==null?'—':n.toLocaleString('zh-CN');
const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const short=day=>day.slice(5).replace('-','/');
let secret='',data,days=7,rows=[],page=0,point=0,idle,pending;
const sum=(list,key)=>list.reduce((s,r)=>s+(r[key]||0),0);
function lock(message=''){
 clearTimeout(idle);pending?.abort();pending=null;
 secret='';data=null;rows=[];page=point=0;
 $('dashboard').hidden=$('logout').hidden=true;
 $('archives').hidden=true;$('archiveStats').replaceChildren();
 for(const id of ['summary','plot','point','daily','actions','period','updated','chartInfo','pagination','smallNumbers','share','environment','error'])$(id).replaceChildren();
 $('login').hidden=false;$('secret').value='';$('message').textContent=message;
 $('enter').disabled=$('refresh').disabled=false
}
function active(){
 if(!secret)return;
 clearTimeout(idle);idle=setTimeout(()=>lock('闲置已超过 15 分钟，请重新登录。'),900000)
}
for(const name of ['pointerdown','keydown','wheel','touchstart'])document.addEventListener(name,active,{passive:true});
window.addEventListener('pagehide',()=>lock());
$('logout').onclick=()=>lock();
$('login').onsubmit=e=>{
 e.preventDefault();secret=$('secret').value.trim();$('secret').value='';
 if(secret)load();else lock('请输入管理密钥。')
};
$('refresh').onclick=load;
async function load(){
 if(pending||!secret)return;
 const request=pending=new AbortController(),timer=setTimeout(()=>request.abort(),12000);
 $('message').textContent='';$('error').textContent='';
 $('enter').disabled=$('refresh').disabled=true;
 try{
  const response=await fetch('/api/admin/usage',{headers:{Authorization:'Bearer '+secret},
   cache:'no-store',credentials:'omit',redirect:'error',signal:request.signal});
  const result=await response.json();
  if(pending!==request)return;
  if(response.status===401)return lock('管理密钥不正确，请重试。');
  if(result.error==='disabled')return lock('尚未配置管理密钥。请通过本地后台启动器打开，或在服务器配置 ADMIN_KEY。');
  if(!response.ok)throw Error();
  data=result;active();
  $('login').hidden=true;$('dashboard').hidden=$('logout').hidden=false;
  $('environment').hidden=!data.local;
  $('environment').textContent=data.sample?'示例数据 · 仅用于预览，不代表真实访问量':'本地预览 · 仅显示本机测试记录，不包含线上访问量';
  const time=new Date(data.now+28800000).toISOString().slice(11,16);
  $('updated').textContent=data.today+' '+time+' 更新 · 北京时间';
  drawSummary();render()
 }catch{
  if(pending!==request)return;
  if(!data)lock('暂时无法读取统计，请稍后重试。');
  else $('error').textContent='刷新失败，仍显示上次的数据。'
 }finally{
  clearTimeout(timer);
  if(pending===request){pending=null;$('enter').disabled=$('refresh').disabled=false}
 }
}
function drawSummary(){
 const cloud=data.archives;
 $('archives').hidden=!cloud;
 $('archiveStats').innerHTML=cloud?[['存档总数','total'],['今日新增','added'],['今日活跃','active'],['平均收藏件数','average'],['今日同步失败','failures']]
  .map(([label,k])=>'<div><small>'+label+'</small><b>'+number(cloud[k])+'</b></div>').join(''):'';
 const list=data.rows,today=list.find(r=>r.day===data.today),yesterday=list.find(r=>r.day===shift(data.today,-1));
 const card=(name,n,note)=>'<article class="stat panel"><span>'+name+'</span><b>'+number(n)+'</b><small>'+note+'</small></article>';
 $('summary').innerHTML=card('累计访客估算',list.length?sum(list,'new_browsers'):null,list.length?'自 '+list[0].day+' 起':'暂无统计记录')+
  [['今日访客估算','browsers'],['今日新增估算','new_browsers'],['今日打开次数','opens']]
   .map(([name,key])=>card(name,today?.[key],yesterday?'昨日 '+number(yesterday[key]):'昨日暂无记录')).join('')
}
function render(){
 const first=days?shift(data.today,1-days):data.rows[0]?.day||data.today;
 const byDay=new Map(data.rows.map(r=>[r.day,r]));
 rows=[];
 for(let day=first;day<=data.today;day=shift(day,1))rows.push(byDay.get(day)||{day});
 page=0;
 point=rows.findLastIndex(r=>r.opens!=null);
 for(const b of $('ranges').children)b.setAttribute('aria-pressed',String(+b.dataset.days===days));
 $('period').textContent=first+' 至 '+data.today;
 const total=sum(rows,'opens'),small=sum(rows,'small_screens');
 $('share').textContent=total?(100*small/total).toFixed(1)+'%':'—';
 $('smallNumbers').textContent=total?number(small)+' / '+number(total)+' 次打开':'暂无打开记录';
 const actions=[['心愿单','wishlist_opens','#cb4576'],['逛摊路线','route_opens','#9675c4'],['场馆地图','map_opens','#439c93']];
 const max=Math.max(1,...actions.map(([,k])=>sum(rows,k)));
 $('actions').innerHTML=actions.map(([name,key,color])=>{
  const n=sum(rows,key);
  return '<div class="row"><span>'+name+'</span><b>'+number(point<0?null:n)+' 次</b></div><svg aria-hidden="true"><rect width="'+(100*n/max)+'%" height="7" rx="3.5" fill="'+color+'"/></svg>'
 }).join('');
 $('csv').disabled=point<0;
 drawChart();drawTable()
}
$('ranges').onclick=e=>{if(e.target.dataset.days){days=+e.target.dataset.days;render()}};
$('metric').onchange=drawChart;
const plot=$('plot');
let xStart,xEnd;
function drawChart(){
 if(!data)return;
 const key=$('metric').value,n=rows.length,values=rows.map(r=>r[key]),valid=values.filter(v=>v!=null);
 plot.setAttribute('aria-valuemin','0');plot.setAttribute('aria-valuemax',String(n-1));
 if(!valid.length){
  $('chartInfo').textContent='';$('point').textContent='';plot.textContent='这段时间还没有收到访问记录。';
  plot.setAttribute('aria-valuenow','0');plot.setAttribute('aria-valuetext','暂无记录');return
 }
 const peak=Math.max(...valid);
 $('chartInfo').textContent=key==='browsers'?'单日最高 '+number(peak)+' 位 · '+valid.length+' 天有记录':
  '期间合计 '+number(sum(rows,key))+(key==='opens'?' 次':' 位')+' · '+valid.length+' 天有记录';
 const w=plot.clientWidth,h=plot.clientHeight,base=h-27,top=10;
 const unit=Math.pow(10,Math.floor(Math.log10(Math.max(peak,1)/4)));
 const step=Math.max(1,Math.ceil(peak/4/unit)*unit),ceiling=step*4;
 xStart=number(ceiling).length*8+12;xEnd=w-22;
 const x=i=>n===1?(xEnd+xStart)/2:xStart+i*(xEnd-xStart)/(n-1);
 const y=v=>base-v/ceiling*(base-top);
 let svg='<svg aria-hidden="true" height="'+h+'"><defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e86595" stop-opacity=".25"/><stop offset="1" stop-color="#e86595" stop-opacity=".02"/></linearGradient></defs>';
 for(let i=0;i<=4;i++){
  const at=y(i*step);
  svg+='<text text-anchor="end" x="'+(xStart-9)+'" y="'+(at+4)+'">'+number(i*step)+'</text><path stroke="#ece6ee" stroke-dasharray="4 4" d="M'+xStart+' '+at+'H'+xEnd+'"/>'
 }
 const ticks=Math.min(n,Math.max(2,Math.floor((xEnd-xStart)/60)+1));
 for(let j=0;j<ticks;j++){
  const i=ticks===1?0:Math.round((n-1)*j/(ticks-1));
  svg+='<text text-anchor="middle" x="'+x(i)+'" y="'+(h-4)+'">'+short(rows[i].day)+'</text>'
 }
 // Draw gaps for missing dates instead of inventing zeroes.
 for(let i=0;i<n;){
  if(values[i]==null){i++;continue}
  const start=i;
  let line='M'+x(i)+' '+y(values[i]);
  while(++i<n&&values[i]!=null)line+=' L'+x(i)+' '+y(values[i]);
  svg+='<path fill="url(#shade)" d="'+line+' V'+base+' H'+x(start)+' Z"/><path fill="none" stroke="#c9346b" stroke-width="2.5" stroke-linejoin="round" d="'+line+'"/>';
  if(i-start===1||n<=14)for(let j=start;j<i;j++)svg+='<circle cx="'+x(j)+'" cy="'+y(values[j])+'" r="3.5" fill="white" stroke="#c9346b" stroke-width="2"/>'
 }
 svg+='<path stroke="#ba3367" stroke-opacity=".45" d="M'+x(point)+' '+top+' V'+base+'"/>';
 if(values[point]!=null)svg+='<circle r="5" cx="'+x(point)+'" cy="'+y(values[point])+'" fill="#b62660" stroke="white" stroke-width="2"/>';
 plot.innerHTML=svg+'</svg>';
 const label=rows[point].day+' · '+$('metric').selectedOptions[0].text+' '+number(values[point]);
 $('point').textContent=label;plot.setAttribute('aria-valuenow',String(point));plot.setAttribute('aria-valuetext',label)
}
function showPoint(i){
 if(point<0||!data)return;
 const index=Math.max(0,Math.min(rows.length-1,i));
 if(point!==index){point=index;drawChart()}
}
plot.onpointermove=plot.onpointerdown=e=>showPoint(Math.round((e.clientX-plot.getBoundingClientRect().left-xStart)/(xEnd-xStart)*(rows.length-1)));
plot.onkeydown=e=>{
 const index={ArrowLeft:point-1,ArrowRight:point+1,Home:0,End:rows.length-1}[e.key];
 if(index!==undefined){e.preventDefault();showPoint(index)}
};
new ResizeObserver(drawChart).observe(plot);
const pageSize=10;
function drawTable(){
 const offset=page*pageSize,list=rows.slice().reverse().slice(offset,offset+pageSize);
 $('daily').innerHTML=list.map(row=>'<tr>'+columns.map(k=>'<td>'+(k==='day'?row[k]:number(row[k]))+'</td>').join('')+'</tr>').join('');
 $('pagination').textContent=(offset+1)+'–'+(offset+list.length)+' / '+rows.length+' 天';
 $('prev').disabled=page===0;$('next').disabled=offset+pageSize>=rows.length
}
$('prev').onclick=()=>{page--;drawTable()};
$('next').onclick=()=>{page++;drawTable()};
$('csv').onclick=()=>{
 const header=Array.from(document.querySelectorAll('th'),th=>th.textContent);
 const text=[header,...rows.map(r=>columns.map(k=>r[k]??''))].map(r=>r.join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='CP33-'+(data.sample?'示例-':data.local?'本地-':'')+rows[0].day+'-'+data.today+'.csv';
 link.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
};
