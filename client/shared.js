const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
function decode(a){
 const [id,title,type,theme,tags,circle,authors,cover,hot,status,booth,boothName,first,cat,bRank,tRank,hall,row]=a;
 return {id,title,type,theme,tags,circle,authors,cover,hot,status,booth,boothName,first,cat,bRank,tRank,hall,row}
}
const ratingLabels=['首摊','次摊','优先获取','顺路看看','随缘'];
function priority(d,r){return d.rush?0:5-r}
function scarce(d){return d.hot>=300||d.status==='仅供现场'&&d.first}
function hallOf(b){
 if(!b)return '?';
 if(/^[创游]/.test(b))return '1';
 if(b.startsWith('CPS'))return +b.slice(3)<=37?'6':'5';
 const i='壹贰叁肆伍陆柒捌'.indexOf(b[0]);
 return i<0?'?':String(i+1)
}
function matches(d,f,terms,accepted){
 if(f.hall&&hallOf(d.booth)!==f.hall||f.aisles?.length&&!f.aisles.includes(d.row||d.booth[0]))return false;
 if(f.type&&d.type!==f.type||f.ip&&ipName(d.theme)!==f.ip)return false;
 if(f.cat&&d.cat!==f.cat||f.first&&+d.first!==+f.first||f.status&&d.status!==f.status)return false;
 if((f.only||f.hide&&f.block.length)&&!accepted(d.theme))return false;
 if(!terms.length)return true;
 d.search??=[d.title,d.theme,d.tags,d.circle,d.authors,d.booth,d.boothName].map(norm).join('\n');
 return terms.every(group=>group.some(t=>d.search.includes(t)))
}
const typesByCat=[[],['漫画','图集','海报集'],['小说'],['图文志'],['卡片','亚克力','徽章','色纸','纸胶带','COS','手办','其他'],['音乐','GAME','其他作品集']];
const typesAll=typesByCat.flat();
