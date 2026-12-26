const fs=require("node:fs"), z=require("node:zlib"), path=require("node:path");
const custom=process.argv[2]|| (fs.existsSync('catalog.local.json')?'catalog.local.json':null);
const src=custom||'examples/catalog.json';
const client=path.join(__dirname,'dist','client');
fs.cpSync(path.join(__dirname,'client'),client,{recursive:true});
const {list,count}=JSON.parse(fs.readFileSync(src,'utf8'));
if(list.length!==count||new Set(list.map(x=>x.id)).size!==count)throw Error('Check source count / duplicate IDs');
const output=path.join(__dirname,'dist','client','data');
// Clear only the generated shards so an old dataset cannot be deployed by mistake.
for(const dir of [output,path.join(output,'details')]){
 if(!fs.existsSync(dir))continue;
 for(const name of fs.readdirSync(dir)){
  if(/^(?:(?:part-)?\d+\.(?:json|bin)|(?:cards|current|ip|search)\.bin|(?:start|index)\.js|themes\.json)$/.test(name))
   fs.unlinkSync(path.join(dir,name));
 }
}
fs.mkdirSync(output,{recursive:true});
const write=(name,data)=>fs.writeFileSync(path.join(output,name),data);
const cats=[[],['漫画','图集','海报集'],['小说'],['图文志'],['卡片','纸胶带','COS','手办','亚克力','徽章','色纸','其他'],['音乐','GAME','其他作品集']];
const coll=new Intl.Collator('zh-CN',{numeric:true});
const halls='壹贰叁肆伍陆柒捌玖拾';
function booth(x){let match=/^([壹贰叁肆伍陆柒捌玖拾])([A-Z]+|[甲乙丙丁戊己庚辛壬癸])\d/.exec(x.booth);return match?[halls.indexOf(match[1]),match[2]]:[99,'']}
for(const d of list){[d.hall,d.row]=booth(d);d.cat=cats.findIndex(a=>a.includes(d.type));if(d.cat<1)throw Error(d.type)}
list.sort((a,b)=>a.hall-b.hall||coll.compare(a.row,b.row)||coll.compare(a.booth,b.booth)||b.hot-a.hot).forEach((d,i)=>d.bRank=i);
list.sort((a,b)=>coll.compare(a.title,b.title)).forEach((d,i)=>d.tRank=i);
list.sort((a,b)=>b.hot-a.hot);
const themes=new Map;
for(const x of list)if(x.theme)themes.set(x.theme,(themes.get(x.theme)||0)+1);
const page=30,size=3000,parts=Math.ceil(count/size);
function encode(d){return [d.id,d.title,d.type,d.theme,d.tags,d.circle,d.authors,d.cover,d.hot,d.status,d.booth,d.boothName,+d.first,d.cat,d.bRank,d.tRank,d.hall,d.row]}
const boot={demo:!custom,page,size,count,parts,status:[...new Set(list.map(x=>x.status))],first:list.slice(0,page).map(encode)};
write('start.js','const boot='+JSON.stringify(boot)+';');
write('themes.json',JSON.stringify([...themes].sort((a,b)=>b[1]-a[1])));
let bytes=0;
for(let n=0;n<parts;n++){
 const packed=z.gzipSync(JSON.stringify(list.slice(n*size,(n+1)*size).map(encode)),{level:9});
 write(n+'.bin',packed);bytes+=packed.length;
}
console.log({count,parts,bytes,initial:fs.statSync(path.join(output,'start.js')).size,themes:themes.size});
const detailSource=custom?(process.argv[3]||'details.local.json'):'examples/details.json';
const inputs=process.argv[3]||!custom||fs.existsSync(detailSource)?[detailSource]:[];
require('./import-details.cjs')(inputs);
