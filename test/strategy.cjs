const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=file=>fs.readFileSync(__dirname+'/../dist/client/'+file+'.js','utf8');
const api=vm.runInNewContext([src('shared'),src('venue').split('\n').find(s=>s.startsWith('const business=')),
 src('wishes').split('function boothHint')[0],'({priority,strategyLabel,strategyReason})'].join('\n'),{
 stampLabel:d=>({pickup:'已买待取',free:'无料待领',bought:'买到了',received:'已领取',soldout:'缺货'})[d.stamp]
});
const rules=[
 ['随缘','随缘','随缘','随缘','随缘'],
 ['顺路看看','顺路看看','随缘','随缘','随缘'],
 ['顺路看看','优先获取','顺路看看','随缘','随缘'],
 ['优先获取','次摊','次摊','顺路看看','随缘'],
 ['优先获取','次摊','首摊','首摊','首摊']
];
let n=0;
for(let rating=1;rating<=5;rating++){
 for(const [i,hot] of [0,99,100,299,300,499,500,999,1000,20000].entries()){
  const d={hot,rating};
  assert.equal(api.strategyLabel(d),rules[rating-1][Math.floor(i/2)]);
  assert(api.strategyReason(d));
  n++
 }
}
const d={rating:4,hot:1000,first:1,status:'仅供现场'};
for(const [extra,expected] of [
 [{},'随缘'],[{hot:999},'优先获取'],[{hot:300},'首摊'],[{hot:99,rating:5},'次摊'],
 [{hot:99,rating:3},'顺路看看'],[{status:'已告罄'},'已告罄'],[{rush:true},'首摊'],
 [{stamp:'pickup',rush:true},'已买待取'],[{stamp:'free'},'无料待领'],[{stamp:'received'},'已领取'],
 [{stamp:'soldout'},'缺货'],[{stamp:'bought'},'买到了'],[{booth:'CPS01',id:9000001,hot:0},'次摊']
]){
 assert.equal(api.strategyLabel({...d,...extra}),expected);n++
}
console.log('PASS',n,'strategy and status cases')
