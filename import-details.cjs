// node import-details.cjs <one or more CP33 detail JSON exports, oldest first>
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const data=path.join(__dirname,'dist','client','data'), dest=path.join(data,'details');
const read=p=>fs.readFileSync(path.join(dest,p));
const unpack=(name)=>JSON.parse(name.endsWith('.bin')?z.gunzipSync(read(name)):read(name));
const packed=value=>z.gzipSync(JSON.stringify(value),{level:9});
const readJson=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
function importDetails(sources){
const by=new Map(), files={}, skipped=new Set();
fs.mkdirSync(dest,{recursive:true});
if(fs.existsSync(path.join(dest,'index.js'))){
 const raw=read('index.js').toString().trim();
 const index=JSON.parse(raw.slice(raw.indexOf('=')+1,-1));
 if(Array.isArray(index)){
  for(let i=0;i<index.length;i+=32)files[i/32+'.json']=index.slice(i,i+32)
 }else Object.assign(files,index);
 for(const [name,ids] of Object.entries(files)){
  const existing=unpack(name);
  for(const id of ids){
   assert.equal(existing[id].id,id);
   assert(!by.has(id));
   by.set(id,existing[id]);
  }
 }
}
const original=new Map(by);
for(const file of sources){
 const batch=readJson(file);
 assert.equal(batch.list.length,batch.count);
 for(const d of batch.list){
  assert(Number.isSafeInteger(d.id)&&d.id>0);
  assert(d.spec&&typeof d.intro==='string'&&Array.isArray(d.images)&&Array.isArray(d.joined));
  assert(d.images.every(url=>url.startsWith('https://imagecdn3.allcpp.cn/upload/')));
  assert.equal(d.joinedCount,d.joined.length);
  if(!d.images.length&&!d.intro.trim()&&!Object.keys(d.spec).length&&!d.joined.length){
   if(!by.has(d.id))skipped.add(d.id);
   continue
  }
  skipped.delete(d.id);
  by.set(d.id,d)
 }
}
const cards=[];
for(const name of fs.readdirSync(data).filter(x=>/^\d+\.bin$/.test(x)).sort((a,b)=>parseInt(a)-parseInt(b))){
 for(const row of JSON.parse(z.gunzipSync(fs.readFileSync(path.join(data,name)))))if(by.has(row[0]))cards.push(row)
}
assert.equal(cards.length,by.size,'Unmatched catalog IDs');
const fresh=cards.map(d=>d[0]).filter(id=>!original.has(id));
for(let i=0;i<fresh.length;i+=128)files['part-'+Object.keys(files).length+'.bin']=fresh.slice(i,i+128);
const write=(name,content)=>fs.writeFileSync(path.join(dest,name),content);
let largest=0;
for(const [name,ids] of Object.entries(files)){
 const group=Object.fromEntries(ids.map(id=>[id,by.get(id)]));
 if(!ids.every(id=>original.has(id)&&JSON.stringify(original.get(id))===JSON.stringify(by.get(id)))){
  write(name,name.endsWith('.bin')?packed(group):JSON.stringify(group))
 }
 assert.deepEqual(unpack(name),group);
 largest=Math.max(largest,read(name).length)
}
assert.equal(new Set(Object.values(files).flat()).size,by.size);
write('cards.bin',packed(cards));
assert.deepEqual(unpack('cards.bin'),cards);
write('index.js','const detailFiles='+JSON.stringify(files)+';');
require('./bundle.cjs');
console.log({previous:original.size,added:fresh.length,total:by.size,images:[...by.values()].reduce((s,d)=>s+d.images.length,0),empty:[...skipped],groups:Object.keys(files).length,largest,catalogBytes:read('cards.bin').length,indexBytes:read('index.js').length});
}
module.exports=importDetails;
if(require.main===module)importDetails(process.argv.slice(2));
