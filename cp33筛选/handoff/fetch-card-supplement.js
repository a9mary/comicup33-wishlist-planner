// 卡片/仅供现场 补抓：ideaType=1 子集 + ideaStatus=1 子集 + 两种排序的并集
(async () => {
  const seen = new Map(); const report = [];
  async function api(p) {
    const q = new URLSearchParams({eventId:8244, keyword:'', orderBy:1, typeIds:43,
      pageIndex:1, sellStatus:4, pageSize:40, ideaType:'', tag:'', ideaStatus:'', ...p});
    const r = await fetch('/api/doujinshi/search.do?' + q, {credentials:'include'});
    const d = await r.json();
    if (!d.isSuccess) throw new Error(JSON.stringify(d).slice(0,200));
    return d.result;
  }
  async function part(label, params) {
    const first = await api({...params, pageIndex:1});
    const pages = Math.ceil(Math.min(first.total,10000)/40);
    let got = 0;
    const add = l => { for (const it of l) if (!seen.has(it.doujinshiId)) { seen.set(it.doujinshiId,it); got++; } };
    add(first.list);
    let next = 2;
    async function worker(){ while(next<=pages){ const p=next++;
      try{ add((await api({...params,pageIndex:p})).list); }catch(e){ console.warn(label,p,e.message); } } }
    await Promise.all(Array.from({length:Math.min(5,pages)},worker));
    report.push({label,total:first.total,newItems:got});
    console.log(label,'total=',first.total,'新增',got,'累计',seen.size);
  }
  await part('卡片/状态4/ideaType1', {ideaType:1});
  await part('卡片/状态4/ideaStatus1', {ideaStatus:1});
  await part('卡片/状态4/排序0最新', {orderBy:0});
  await part('卡片/状态4/排序2更新', {orderBy:2});
  const out = {fetchedAt:new Date().toISOString(), count:seen.size, report, list:[...seen.values()]};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));
  a.download='cp33-card-supplement.json'; a.click();
  alert('补抓完成：共 '+seen.size+' 件，文件已下载，压缩后发给祥子合并');
})();
