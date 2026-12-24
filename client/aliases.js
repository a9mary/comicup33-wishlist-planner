// Curated lookup sets. Short ambiguous shorthands expand only when typed on their own.
const aliasSets=[
 ['崩坏星穹铁道','崩壞星穹铁道','崩坏之星穹铁道','崩铁','星穹铁道','Honkai Star Rail','HSR'],
 ['全职高手','全职','The Kings Avatar'],['叶修','君莫笑','叶不羞'],
 ['罗小黑战记','罗小黑战纪','罗小黑','The Legend of Hei'],['Ave Mujica','母鸡卡','颂乐人偶'],
 ['BanG Dream','邦邦','バンドリ'],['少女歌剧','少歌','Revue Starlight'],
 ['明日方舟','明舟','舟游','Arknights'],['燕云十六声','燕云','燕云16声','Where Winds Meet'],
 ['偶像梦幻祭','偶梦','Ensemble Stars','ES!!'],['鬼灭之刃','鬼灭','Kimetsu no Yaiba'],
 ['第五人格','第五','Identity V','IDV'],['苏丹的游戏','苏丹游戏','Sultans Game'],
 ['恋与深空','恋深','Love and Deepspace'],['原神','Genshin Impact','Genshin'],
 ['绝区零','ZZZ','Zenless Zone Zero'],['崩坏3','崩坏三','Honkai Impact 3rd'],
 ['诡秘之主','诡秘','Lord of the Mysteries','LOTM'],['边狱巴士','边狱公司','Limbus Company'],
 ['最终幻想14','最终幻想十四','FF14','FFXIV','Final Fantasy XIV'],
 ['最终幻想7','最终幻想七','FF7','FFVII','Final Fantasy VII'],
 ['盗墓笔记','盗笔','DMBJ'],['迷宫饭','Dungeon Meshi','Delicious in Dungeon'],
 ['剑网3','剑网三','剑侠情缘网络版叁','剑侠情缘网络版3','JX3'],
 ['石纪元','Dr Stone'],['银魂','Gintama'],['火影忍者','火影','Naruto'],
 ['哈利波特','哈波','Harry Potter','HP'],['排球少年','小排球','Haikyuu'],
 ['变形金刚','Transformers'],['时空中的绘旅人','绘旅人'],
 ['王者荣耀','王者','Honor of Kings'],['刀剑乱舞','刀乱','Touken Ranbu'],
 ['文豪野犬','文野','Bungou Stray Dogs'],['FGO','Fate Grand Order','命运冠位指定'],
 ['黑塔利亚','APH','Hetalia'],['全知读者视角','全知读者','ORV'],
 ['咒术回战','咒回','Jujutsu Kaisen','JJK'],['漫威','Marvel'],['塞尔达传说','塞尔达','Zelda'],
 ['重返未来1999','重返未来','重返1999','Reverse 1999'],['世界计划','PJSK','Project Sekai','啤酒烧烤'],
 ['海贼王','航海王','One Piece'],['从零开始的异世界生活','Re0','Re Zero'],
 ['全职猎人','Hunter x Hunter','HxH'],['逆转裁判','逆裁','Ace Attorney'],
 ['女神异闻录5','Persona 5','P5R','P5'],['女神异闻录4','Persona 4','P4G','P4'],['女神异闻录3','Persona 3','P3R','P3'],
 ['无期迷途','无期','Path to Nowhere'],['守望先锋','守望','Overwatch','OW2'],
 ['恋与制作人','恋与','恋制'],['光与夜之恋','光夜'],['鸣潮','Wuthering Waves'],
 ['英雄联盟','LOL','League of Legends'],['时光代理人','时光代理','Link Click'],
 ['异形舞台','Alien Stage','ALNST'],['空洞骑士','Hollow Knight'],
 ['金牌得主','Medalist'],['宝可梦','神奇宝贝','口袋妖怪','精灵宝可梦','Pokemon','Pokémon'],
 ['生化危机','Resident Evil'],['蔚蓝档案','碧蓝档案','Blue Archive'],
 ['彩虹社','Nijisanji'],['使命召唤','Call of Duty','COD'],['灌篮高手','Slam Dunk'],
 ['蓝色监狱','蓝锁','Blue Lock'],['博德之门3','博德之门三','BG3','Baldurs Gate 3'],
 ['星球大战','星战','Star Wars'],['魔道祖师','魔道','MDZS'],['天官赐福','天官','TGCF'],
 ['无畏契约','瓦罗兰特','Valorant'],['星露谷物语','星露谷','Stardew Valley'],
 ['家庭教师Reborn','家庭教师','家教Reborn'],['JOJO的奇妙冒险','JoJo'],
 ['鬼泣','Devil May Cry','DMC'],['魔法少女小圆','魔圆','Madoka Magica'],
 ['艾尔登法环','老头环','Elden Ring'],['斯普拉遁','喷射战士','Splatoon'],
 ['动物森友会','动森','动物之森','Animal Crossing'],['魔卡少女樱','百变小樱','Cardcaptor Sakura'],
 ['海猫鸣泣之时','海猫','Umineko'],['电锯人','链锯人','Chainsaw Man'],
 ['新世纪福音战士','EVA','Evangelion'],['葬送的芙莉莲','芙莉莲','Frieren']
];
const aliasMap=new Map();
for(const set of aliasSets)for(const word of set)aliasMap.set(norm(word),set);
function alternatives(word,strict=false){
 const key=norm(word),group=!strict&&aliasMap.get(key);
 if(!group)return [key];
 // Avoid expanding a full name into short, ambiguous substrings like HP or 全职.
 return [...new Set([key,norm(group[0]),...group.map(norm).filter(s=>s.length>2||['崩铁','明舟','舟游','恋深','蓝锁','少歌','鬼灭'].includes(s))])]
}
function queryPlan(q,strict=false){
 const words=q.trim().split(/\s+/).filter(x=>norm(x));
 const parts=aliasMap.has(norm(q))?[q]:words;
 const terms=parts.map(w=>alternatives(w,strict));
 const hints=parts.map(w=>{
  const group=aliasMap.get(norm(w));
  return group?.find(x=>norm(x)!==norm(w)&&alternatives(w).includes(norm(x)))
 }).filter(Boolean);
 return {terms,hints:[...new Set(hints)]}
}
// Preferences match the normalized work name, including crossover works.
// Keep ambiguous shorthand (e.g. 恋与, HP) out of substring expansion.
const ipNames=new Map();
for(const words of aliasSets){
 const [name]=words;
 for(const word of words)if(alternatives(name).includes(norm(word)))ipNames.set(norm(word),name)
}
for(const word of ['Mujica','Ave Mujica 颂乐人偶'])ipNames.set(norm(word),'Ave Mujica');
function ipName(s){return ipNames.get(norm(s))||s}
function indexNames(names){
 for(const name of names){
  const k=norm(name);
  if(k&&!ipNames.has(k))ipNames.set(k,name)
 }
}
const ipKeyOf=s=>norm(ipName(s));
function ipTest(list){
 const keys=list.map(ipKeyOf).filter(Boolean);
 return text=>keys.some(key=>text.includes(key))
}
function preferenceRows(rows){
 const groups=new Map();
 for(const [s,n] of rows){
  const key=ipKeyOf(s);
  if(!key)continue;
  if(!groups.has(key))groups.set(key,[ipName(s),0,key]);
  groups.get(key)[1]+=n
 }
 // Snapshot exact counts before distributing each source to its matching names.
 const source=[...groups.values()].map(([,n,k])=>[k,n]);
 for(const [text,n] of source){
  const seen=new Set([text]);
  for(let i=0;i<text.length;i++)for(let j=i+1;j<=text.length;j++){
   const part=text.slice(i,j);
   if(groups.has(part)&&!seen.has(part)){groups.get(part)[1]+=n;seen.add(part)}
  }
 }
 return [...groups.values()].sort((a,b)=>b[1]-a[1])
}
