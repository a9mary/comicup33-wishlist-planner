// Rebuild both browser entry points and the narrow IP lookup table.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const dist=path.join(__dirname,'dist','client');
const read=f=>fs.readFileSync(path.join(dist,f),'utf8').trim();
const write=(f,b)=>fs.writeFileSync(path.join(dist,f),b);
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,12);
const boot=read('data/start.js');
const meta=JSON.parse(boot.slice(boot.indexOf('=')+1,-1));
const names=JSON.parse(read('data/themes.json'));
const ids=new Map(names.map(([s],i)=>[s,i]));
assert(ids.size<65535);
const types=[],typeCounts={},rankRows=[],aisleKeys=new Map(),updates=[];
const hallOf=require('node:vm').runInNewContext(read('shared.js')+';hallOf');
const freeIds=[];
const details=JSON.parse(read('data/details/index.js').split('=').slice(1).join('=').slice(0,-1));
for(const [file,keys] of Object.entries(details)){
 const raw=fs.readFileSync(path.join(dist,'data/details',file));
 const items=JSON.parse(file.endsWith('.bin')?z.gunzipSync(raw):raw);
 for(const id of keys)if(['无料交换','无偿交换'].includes(items[id]?.spec?.交换))freeIds.push(id)
}
const index=Buffer.alloc(meta.count*4);
let count=0;
for(let i=0;i<meta.parts;i++){
 const list=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dist,'data',i+'.bin'))));
 for(const row of list){
  const name=row[3];
  if(name)assert(ids.has(name));
  if(!types.includes(row[2]))types.push(row[2]);
  typeCounts[row[2]]=(typeCounts[row[2]]||0)+1;
  index.writeUInt16LE(ids.get(name)??ids.size,4*count);
  index[4*count+2]=types.indexOf(row[2]);
  const data=[hallOf(row[10]),row[17]||row[10][0]||''],k=data.join(':');
  if(!aisleKeys.has(k))aisleKeys.set(k,rankRows.push(data)-1);
  index[4*count+3]=aisleKeys.get(k);
  updates.push([row[0],row[10],row[11],row[8],row[9],row[14]]);
  count++;
 }
}
assert.equal(count,meta.count);
assert(rankRows.length<=256);
const current=z.gzipSync(JSON.stringify(updates),{level:9});
write('data/current.bin',current);
const compressed=z.gzipSync(index,{level:9});
write('data/ip.bin',compressed);
const common=boot+'\n'+read('shared.js')+';\n'+read('aliases.js')+';\n';
const workerSource=fs.readFileSync(path.join(__dirname,'worker/search.js'),'utf8');
const search=require('./search-index.cjs')({dist,read,hash,meta,names,types,rankRows,index,workerSource});
const worker=common+'const searchVersion='+JSON.stringify(search.version)+';const rankRows='+JSON.stringify(rankRows)+';const rankTypes='+JSON.stringify(types)+';const rankUrl="data/ip.bin?v='+hash(compressed)+'";\n'+read('worker.js')+'\n';
write('filter.js',worker);
// Group consecutive runs of identical counts. Never treat a name as script text.
const grouped=[];
for(const [name,n] of names){
 if(grouped.at(-1)?.[0]!==n)grouped.push([n]);
 grouped.at(-1).push(name)
}
const compact='const themeRows='+JSON.stringify(grouped)+'.flatMap(([count,...names])=>names.map(s=>[s,count]));\n';
// A cached HTML shell may reference the latest script on the first visit after a release.
const refresh=`if(!document.getElementById('removeBox')||!document.getElementById('teamBox')||!document.getElementById('quickRating')||!document.getElementById('cloudBox')){
 const fresh=new URL(location.href);
 if(fresh.searchParams.get('ui')!=='16'){fresh.searchParams.set('ui','16');location.replace(fresh.href)}
 else document.body.textContent='页面版本已更新，请刷新后重试。'
}else{`;
const main=refresh+'\n'+common+compact+'const freeIds=new Set('+JSON.stringify(freeIds)+');const currentUrl="data/current.bin?v='+hash(current)+'";\n'+'const typeCounts='+JSON.stringify(typeCounts)+';const filterScript="filter.js?v='+hash(worker)+'";\n'+read('data/details/index.js')+'\n'+['field.js','venue.js','app.js','wishes.js','trip.js','details.js','tools.js','workbook.js','cloud.js','team.js'].map(f=>read(f)).join('\n;\n')+'\n}\n';
write('catalog.js',main);
const html=read('index.html').replace('本页使用虚构示例数据 · 仅供体验',meta.demo?'本页使用虚构示例数据 · 仅供体验':'制品信息以摊主为准').replace(/<script src="(?:data\/start|catalog)\.js[^"]*" defer><\/script>.*$/m,'<script src="catalog.js?v='+hash(main)+'" defer></script>');
assert(html.includes('catalog.js?v='+hash(main)));
write('index.html',html+'\n');
const out=path.join(__dirname,'dist');
fs.mkdirSync(path.join(out,'server'),{recursive:true});
const serverSearch=['const searchConfig='+JSON.stringify(search),read('shared.js'),read('aliases.js'),workerSource,fs.readFileSync(path.join(__dirname,'worker/archive.js'),'utf8')].join(';\n');
fs.writeFileSync(path.join(out,'server/index.js'),'const home='+JSON.stringify(html)+';\n'+serverSearch+';\n'+fs.readFileSync(path.join(__dirname,'worker/index.js'),'utf8'));
console.log({themes:names.length,mainBytes:Buffer.byteLength(main),gzipMain:z.gzipSync(main).length,ipIndex:compressed.length});
