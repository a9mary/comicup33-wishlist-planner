// Verify all existing card shapes against both server and restore validation.
const fs=require('node:fs'),z=require('node:zlib'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/../'+file);
const src=file=>read(file).toString();
const api=vm.runInNewContext(src('worker/index.js').split('async function tallyUsage')[0]+
 src('worker/archive.js').split('async function archiveUsage')[0]+';validArchive');
const source=src('dist/client/tools.js');
const check=vm.runInNewContext([
 src('dist/client/data/start.js'),src('dist/client/shared.js'),
 source.slice(source.indexOf('function planValid('),source.indexOf('let pending;')),
 '({decode,checkBackup,boot})'
].join('\n'),{fixGroup:d=>d,groupName:d=>d.row,stopName:d=>d.booth});
let count=0;
for(let i=0;i<check.boot.parts;i++){
 const cards=JSON.parse(z.gunzipSync(read('dist/client/data/'+i+'.bin')));
 for(let n=0;n<cards.length;n+=500){
  const items=cards.slice(n,n+500).map(a=>({...check.decode(a),rating:3}));
  const wishes=Object.fromEntries(items.map(d=>[d.id,d]));
  assert(api({wishes,order:[],visited:[],follow:[],block:[],hide:false,only:false,path:{start:'8',back:false}}));
  const result=check.checkBackup({format:'cp33-v1',items,order:[],visited:[]});
  assert.equal(JSON.stringify(result.items),JSON.stringify(items));
  count+=items.length
 }
}
assert.equal(count,check.boot.count);
console.log('PASS',count,'catalog cards, server and backup roundtrip')
