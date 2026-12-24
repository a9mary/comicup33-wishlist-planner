// CP33 v2：并行版，只抓指定类型，可随时手动导出
// 排除卡片/亚克力/徽章。运行后在控制台输入 exportCp33() 可随时下载当前已抓数据
(async () => {
  const EVENT_ID = 8244;
  const TYPES = {36:'漫画',37:'小说',38:'图集',39:'音乐',40:'GAME',50:'图文志',51:'海报集',52:'其他作品集',
                 44:'纸胶带',45:'COS',46:'其他',48:'手办',54:'色纸'};
  const PAGE_SIZE = 40, CONCURRENCY = 5;
  const seen = new Map(); const report = [];
  window.exportCp33 = () => {
    const out = {eventId: EVENT_ID, fetchedAt: new Date().toISOString(), count: seen.size, report, list: [...seen.values()]};
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], {type: 'application/json'}));
    a.download = 'cp33-doujinshi-v2.json'; a.click();
    console.log('已导出', seen.size, '件');
  };
  async function api(params) {
    const q = new URLSearchParams({eventId: EVENT_ID, keyword: '', orderBy: 1, typeIds: '',
      pageIndex: 1, sellStatus: '', pageSize: PAGE_SIZE, ideaType: '', tag: '', ideaStatus: '', ...params});
    const res = await fetch('/api/doujinshi/search.do?' + q, {credentials: 'include'});
    const data = await res.json();
    if (!data.isSuccess) throw new Error(JSON.stringify(data).slice(0, 200));
    return data.result;
  }
  async function fetchPartition(label, params) {
    const first = await api({...params, pageIndex: 1});
    const total = first.total, pages = Math.ceil(Math.min(total, 10000) / PAGE_SIZE);
    let got = 0;
    const add = l => { for (const it of l) if (!seen.has(it.doujinshiId)) { seen.set(it.doujinshiId, it); got++; } };
    add(first.list);
    let next = 2;
    async function worker() {
      while (next <= pages) {
        const p = next++;
        try { const r = await api({...params, pageIndex: p}); add(r.list); }
        catch (e) { console.warn(label, '第', p, '页失败', e.message); }
      }
    }
    await Promise.all(Array.from({length: Math.min(CONCURRENCY, pages)}, worker));
    report.push({label, total, newItems: got});
    console.log(label, 'total=', total, '新增', got, '累计去重', seen.size);
    return total;
  }
  for (const [tid, tname] of Object.entries(TYPES)) {
    const probe = await api({typeIds: tid, pageSize: 1});
    if (!probe.total) continue;
    if (probe.total < 10000) await fetchPartition(tname, {typeIds: tid});
    else for (let s = 0; s <= 5; s++) {
      const sub = await api({typeIds: tid, sellStatus: s, pageSize: 1});
      if (sub.total) await fetchPartition(`${tname}/状态${s}`, {typeIds: tid, sellStatus: s});
    }
  }
  console.log('v2 完成，共', seen.size, '件');
  window.exportCp33();
  alert('v2 抓取完成：共 ' + seen.size + ' 件，文件已下载');
})();
