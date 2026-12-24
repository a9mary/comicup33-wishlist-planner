// Write a small, dependency-free OOXML package. All user and catalog strings are literal cells.
function packSheets(files){
 const encode=new TextEncoder(),local=[],directory=[];
 const table=Array.from({length:256},(_,i)=>{
  let v=i;for(let b=0;b<8;b++)v=(v>>>1)^((v&1)?0xedb88320:0);
  return v
 });
 let offset=0,size=0;
 function header(length,signature){
  const h=new DataView(new ArrayBuffer(length));
  h.setUint32(0,signature,true);return h
 }
 for(const [path,xml] of Object.entries(files)){
  const name=encode.encode(path),body=encode.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml);
  let crc=-1;
  for(const byte of body)crc=(crc>>>8)^table[(crc^byte)&255];
  const h=header(30,0x04034b50);
  h.setUint16(4,20,true);h.setUint16(12,33,true);
  h.setUint32(14,~crc,true);h.setUint32(18,body.length,true);h.setUint32(22,body.length,true);h.setUint16(26,name.length,true);
  const c=header(46,0x02014b50);
  c.setUint16(4,20,true);
  new Uint8Array(c.buffer,6,26).set(new Uint8Array(h.buffer,4));
  c.setUint32(42,offset,true);
  local.push(h,name,body);directory.push(c,name);
  offset+=30+name.length+body.length;size+=46+name.length
 }
 const end=header(22,0x06054b50);
 end.setUint16(8,directory.length/2,true);end.setUint16(10,directory.length/2,true);
 end.setUint32(12,size,true);end.setUint32(16,offset,true);
 return new Blob([...local,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function wishWorkbook(){
 const by=groups(),wish=[],routeRows=[];
 const headers=['馆排','摊位号','摊位名','制品标题','购买进度','星级','优先建议','摊位进度','原作 IP','类型','售卖状态','首发','热度','社团','作者','CPP 详情','制品 ID','单价','数量','实付','开摊','备注'];
 const widths=[14,17,22,46,14,8,14,14,25,13,13,10,10,24,32,42,13,12,9,12,12,30];
 const fields=d=>[groupName(d),d.booth||'待定',d.boothName,d.title,stampLabel(d),d.rating,ratingLabels[priority(d,d.rating)],visited(d)?'已逛':'未逛',d.theme,d.type,d.status,d.first?'是':'否',d.hot,d.circle,d.authors,boot.demo||business(d)?'':'https://www.allcpp.cn/d/'+d.id+'.do',business(d)?'':d.id,d.unit!=null?d.unit/100:'',d.qty||1,paidItem(d)&&d.paid!=null?d.paid/100:'',d.opens||'',d.memo||''];
 const markedWish=[],markedRoute=[];
 let number=0;
 for(const name of order){
  const items=by.get(name),stops=new Map();
  for(const d of items){
   const key=stopName(d);
   if(!stops.has(key))stops.set(key,[]);
   stops.get(key).push(d)
  }
  const highFirst=(a,b)=>priority(a,a.rating)-priority(b,b.rating)||a.bRank-b.bRank;
  for(const d of [...items].sort(highFirst))(finished(d)?markedWish:wish).push(fields(d));
  for(const list of stops.values()){
   number++;
   for(const d of list.sort(highFirst))(finished(d)?markedRoute:routeRows).push([number,...fields(d)])
  }
 }
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const cellText=v=>esc(String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/_x[0-9a-f]{4}_/gi,s=>'_x005F_'+s.slice(1)));
 function sheet(rows,widths){
  const col=i=>String.fromCharCode(65+i);
  const end=col(widths.length-1)+rows.length;
  const cols=widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
  const data=rows.map((r,i)=>'<row r="'+(i+1)+'" ht="'+(i?36:25)+'" customHeight="1">'+r.map((v,j)=>{
   const tag='<c r="'+col(j)+(i+1)+'" s="'+(i?2+i%2:1)+'"';
   return typeof v==='number'?tag+'><v>'+v+'</v></c>':tag+' t="inlineStr"><is><t xml:space="preserve">'+cellText(v)+'</t></is></c>'
  }).join('')+'</row>').join('');
  return '<worksheet xmlns="'+ns+'"><dimension ref="A1:'+end+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+end+'"/></worksheet>'
 }
 const relations=list=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+list.map(([kind,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+kind+'" Target="'+path+'"/>').join('')+'</Relationships>';
 const content=(path,type)=>'<Override PartName="/xl/'+path+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>';
 const fill=color=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+color+'"/><bgColor indexed="64"/></patternFill></fill>';
 const style=(font,fill)=>'<xf numFmtId="0" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>';
 return packSheets({
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+content('workbook','sheet.main')+content('styles','styles')+content('worksheets/sheet1','worksheet')+content('worksheets/sheet2','worksheet')+'</Types>',
  '_rels/.rels':relations([['officeDocument','xl/workbook.xml']]),
  'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="心愿单" sheetId="1" r:id="rId1"/><sheet name="逛摊路线" sheetId="2" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':relations([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']]),
  'xl/styles.xml':'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Microsoft YaHei"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Microsoft YaHei"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+fill('B02A56')+fill('FFF2F6')+'</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+style(1,2)+style(0,0)+style(0,3)+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  'xl/worksheets/sheet1.xml':sheet([headers,...wish,...markedWish],widths),
  'xl/worksheets/sheet2.xml':sheet([['站序',...headers],...routeRows,...markedRoute],[8,...widths])
 })
}
