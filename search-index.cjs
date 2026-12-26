// Build once from the exact shards used by browsing. Only the server reads this file.
const fs=require('node:fs'), z=require('node:zlib'), assert=require('node:assert/strict');
const vm=require('node:vm'), path=require('node:path');

module.exports=function buildIndex({dist,read,hash,meta,names,types,rankRows,index,workerSource}){
 const logic=read('shared.js')+';\n'+read('aliases.js');
 const {decode,searchText,indexNames,ipName}=vm.runInNewContext(logic+';({decode,searchText,indexNames,ipName})');
 const themes=names.map(([name])=>name).concat('');
 indexNames(themes);
 const canonical=themes.map(ipName);
 const rich=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dist,'data/details/cards.bin'))));
 const postings=new Map(),texts=[],shards=[];
 // Five uint32s per item: text offset, shard byte offset, booth rank,
 // packed IP/type/aisle, and category/first/status/detail flags.
 const rows=Buffer.alloc((meta.count+1)*20);
 const ranks=new Uint8Array(meta.count);
 let i=0,pos=0,detail=0;
 for(let n=0;n<meta.parts;n++){
  const raw=fs.readFileSync(path.join(dist,'data',n+'.bin'));
  const bytes=z.gunzipSync(raw);
  const list=JSON.parse(bytes);
  assert(bytes.equals(Buffer.from(JSON.stringify(list))),'Unexpected shard formatting');
  let offset=1;
  for(const a of list){
   const d=decode(a),text=searchText(d),hasDetails=rich[detail]?.[0]===d.id;
   if(hasDetails)assert.deepEqual(rich[detail++],a);
   const status=meta.status.indexOf(d.status);
   assert(status>=0&&status<256&&d.cat<256);
   assert(Number.isInteger(d.bRank)&&ranks[d.bRank]===0,'Expected unique booth rank');
   ranks[d.bRank]=1;
   rows.writeUInt32LE(pos,i*20);
   rows.writeUInt32LE(offset,i*20+4);
   rows.writeUInt32LE(d.bRank,i*20+8);
   rows.writeUInt32LE(index.readUInt32LE(i*4),i*20+12);
   rows.writeUInt32LE(d.cat+(d.first<<8)+(status<<9)+(hasDetails<<17),i*20+16);
   offset+=Buffer.byteLength(JSON.stringify(a))+1;
   texts.push(text);
   pos+=text.length;
   // UTF-16 code units match JS includes(), including non-BMP text.
   for(const c of new Set(text.split(''))){
    if(c==='\n')continue;
    const code=c.charCodeAt(0);
    if(!postings.has(code))postings.set(code,[]);
    postings.get(code).push(i)
   }
   i++
  }
  assert.equal(offset,bytes.length);
  shards.push([hash(raw),bytes.length])
 }
 assert.equal(detail,rich.length);
 assert.equal(i,meta.count);
 rows.writeUInt32LE(pos,i*20);
 const directory=Buffer.alloc(65537*4),gaps=[];
 for(let c=0;c<65536;c++){
  directory.writeUInt32LE(gaps.length,c*4);
  let last=0;
  for(const id of postings.get(c)||[]){
   let gap=id-last;
   while(gap>=65535){gaps.push(65535);gap-=65535}
   gaps.push(gap);last=id
  }
 }
 directory.writeUInt32LE(gaps.length,65536*4);
 const deltas=Buffer.alloc(gaps.length*2);
 gaps.forEach((gap,k)=>deltas.writeUInt16LE(gap,k*2));
 const data=Buffer.concat([rows,directory,deltas,Buffer.from(texts.join(''),'utf16le')]);
 assert(data.length<25*1024*1024,'Split search index before adding more data');
 const {count,size,page,status}=meta;
 const config={count,size,page,status,types,rankRows,canonical,shards,bytes:data.length};
 config.version=hash(hash(data)+JSON.stringify(config)+logic+workerSource);
 fs.writeFileSync(path.join(dist,'data/search.bin'),data);
 return config
}
