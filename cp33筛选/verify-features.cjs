const fs=require('fs'),vm=require('vm'),z=require('zlib'),assert=require('assert/strict');
const path='cp33/dist/client/', read=p=>fs.readFileSync(path+p),source=p=>read(p).toString();
let all=[];
for(let i=0;i<39;i++)all.push(...JSON.parse(z.gunzipSync(read('data/'+i+'.bin'))));
let names=JSON.parse(read('data/themes.json')).map(t=>t[0]);
async function test(){
let response,id=0;
const env=vm.createContext({Response,DecompressionStream,TextDecoder,TextEncoder,Blob,AbortController,setTimeout,clearTimeout,fetch:async url=>new Response(read(url.split('?')[0])),postMessage:r=>{if(!r.progress)response=r}});
const run=s=>vm.runInContext(s,env);
run(source('filter.js'));
env.onmessage({data:{themeNames:names}});
console.log('alias groups',run('aliasSets.length'));
async function query(args){
 const f={only:false,hide:false,follow:[],block:[],q:'',cat:0,first:'',status:'',sort:'hot',rich:false,...args};response=null;
 await env.onmessage({data:{id:++id,f,page:1}});
 assert(response&&!response.error,response?.error);
 {
 assert.equal(response.stats.themes.reduce((a,r)=>a+r[1],0),response.count);
 assert.equal(Object.values(response.stats.types).reduce((a,b)=>a+b,0),response.count);
 }
 console.log(args,response.count);return response
}
for(const type of run('typesByCat[4]')){
 let res=await query({cat:4,type});assert.equal(res.count,all.filter(x=>x[2]===type).length)
}
for(const q of ['崩铁','母鸡卡','叶修','君莫笑','罗小黑','AVE MUJICA']){
 const n=(await query({q,strict:true})).count;
 assert((await query({q})).count>=n)
}
let q={q:'崩铁',type:'徽章',cat:4},n=(await query(q)).count;
assert(n>0);
assert(!/exportBtn|exportBox|csvBtn|标题顺序/.test(source('index.html')));
assert(!/exportCSV|exportAll/.test(source('filter.js')));
const app=source('app.js'),tools=source('tools.js');
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
run(slice(app,'const esc=','const num=')+'let db={wishes:{},order:[],visited:[]};const wishes=()=>Object.values(db.wishes);'+slice(app,'const hallNames=','function wItem')+slice(tools,'function backupData','let pending;')+source('workbook.js'));
env.all=all;
run('const sampleItems=all.map(x=>({...decode(x),rating:4}))');
assert.equal(run("checkBackup({items:sampleItems,format:'cp33-v1',visited:[],order:[]}).items.length"),all.length);
assert.throws(()=>run("checkBackup({items:[{...sampleItems[0],rating:0}],format:'cp33-v1',visited:[],order:[]})"));
run("let [a,b,c]=sampleItems; b={...b,booth:a.booth,row:a.row,hall:a.hall,rating:5,title:'=1+2 & <> 日本語'}; db.wishes={a,b,c};db.visited=[a.booth];groups();db.order=order.reverse();checkBackup(backupData())");
run("a.stamp='bought';c.stamp='soldout'");
assert.equal(run('checkBackup(backupData()).items.map(stampLabel).join()'),'买到了,待买,缺货');
assert.throws(()=>run("checkBackup({...backupData(),items:[{...a,stamp:'bad'}]})"));
const workbook=run('wishWorkbook()');
fs.writeFileSync('verify-features.xlsx',Buffer.from(await workbook.arrayBuffer()));
console.log('sheet bytes',workbook.size);
}
test().catch(e=>{console.error(e);process.exitCode=1})
