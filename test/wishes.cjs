const assert=require('node:assert/strict');
const start=require('./local.cjs');
const {chromium}=require('playwright');
async function run(){
 const {origin,close}=await start();
 let browser;
 try{
  browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
  const errors=[];
  async function open(){
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const page=await context.newPage();
   await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():
    r.request().resourceType()==='image'?r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40"/>'}):r.abort());
   page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin);await page.waitForSelector('.card');
   return page
  }
  const p=await open(),tap=s=>p.locator(s).first().tap(),y=()=>p.evaluate(()=>scrollY);
  const snap=async name=>{
   if(!process.argv.includes('--snap'))return;
   await p.waitForTimeout(270);
   await p.screenshot({path:'.wrangler/tmp/wish-'+name+'.png'})
  };
  const center=async s=>{await p.locator(s).first().evaluate(el=>el.scrollIntoView({block:'center'}));await p.waitForTimeout(120);return y()};
  async function stays(label,old){
   await p.waitForTimeout(300);
   const current=await y();console.log(label,old,current);
   if(!process.argv.includes('--baseline'))assert(Math.abs(old-current)<4,label)
  }
  const card='.card:nth-child(17)',heart=card+' .saver',cover=card+' .cover';
  let top=await center(cover);
  await tap(cover);await tap('#detail [data-close]');await stays('close detail',top);
  top=await center(heart);await tap(heart);await tap(heart);
  await tap('#cancelRemove');await stays('cancel removal',top);
  top=await center(heart);await tap(heart);await tap('#confirmRemove');await stays('confirm removal',top);
  top=await center(cover);await tap(cover);await p.goBack();await stays('system back',top);
  if(process.argv.includes('--baseline'))return;
  const wait=()=>p.waitForTimeout(200);
  const saved=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).wishes,start.storageKey);
  const id=await p.getAttribute(heart,'data-add');
  const next='.card:nth-child(18) .saver',other=await p.getAttribute(next,'data-add');
  await tap(heart);
  await snap('quick');
  assert.equal((await saved())[id].rating,3);
  await tap(next);await tap('#quickRating [data-stars="5"]');
  assert.equal((await saved())[id].rating,3);assert.equal((await saved())[other].rating,5);
  await stays('two saves + quick rating',top);
  const testCard='.card:nth-child(14)',testId=await p.getAttribute(testCard+' .saver','data-add');
  top=await center(testCard+' .cover');await tap(testCard+' .cover');
  await snap('detail');
  await tap('#detail [data-stars="4"]');
  assert.equal((await saved())[testId].rating,4);
  // Simulate a mobile browser resetting the underlying scroll while modal.
  await p.evaluate(()=>scrollTo(0,0));
  await tap('#detail [data-close]');await stays('forced scroll reset',top);
  top=await center(cover);
  await tap(cover);
  await tap('#detail .findPlace');await p.goBack();await wait();
  assert(await p.isVisible('#detail'));await p.goBack();await stays('nested back',top);
  await p.evaluate(()=>document.querySelector('#wish').click());await p.waitForSelector('.witem');
  await p.evaluate(()=>document.querySelector('#wish').click());await stays('catalog restore',top);
  const second=await p.context().newPage();
  await second.goto(origin+'/#wishlist');await second.waitForSelector('#sortWishes');
  await second.locator('[data-rate="'+id+'"][data-stars="2"]').tap();
  await stays('other tab updated a rating',top);assert.equal((await saved())[id].rating,2);await second.close();
  await p.setViewportSize({width:320,height:690});
  await center('.card:nth-child(12) .saver');await tap('.card:nth-child(12) .saver');
  await snap('narrow');
  assert(await p.evaluate(()=>[...document.querySelectorAll('#quickRating button')].every(el=>{
   const rect=el.getBoundingClientRect();
   return rect.left>=0&&rect.right<=innerWidth&&rect.width>=36&&rect.bottom<=innerHeight
  })));
  await p.waitForSelector('#quickRating',{state:'hidden',timeout:4800});
  await tap('.card:nth-child(11) .saver');await tap('#dismissRating');assert(await p.isHidden('#quickRating'));
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(key=>{
   const data=JSON.parse(localStorage.getItem(key)),base=Object.values(data.wishes)[0];
   data.wishes={};
   for(let i=1;i<=14;i++){
    const booth=i<=2?'壹A01':'壹A'+String(i).padStart(2,'0');
    data.wishes[i]={...base,id:i,booth,boothName:'测试摊位',title:'测试制品'+i,first:0,status:'策划中',rating:4,bRank:i,hot:i===1?1000:i===2?999:20}
   }
   localStorage.setItem(key,JSON.stringify(data));
  },start.storageKey);
  await p.reload();await tap('#wish');await p.waitForSelector('#sortWishes');
  const ids=()=>p.locator('.witem [data-plan]').evaluateAll(items=>items.map(b=>+b.dataset.plan));
  const rate=(id,n)=>tap('#mine [data-rate="'+id+'"][data-stars="'+n+'"]');
  const label=id=>p.innerText('#mine [data-plan="'+id+'"]');
  const initial=await ids();
  assert.equal(initial.at(-1),1);
  assert.equal(await label(1),'随缘 · 计划');assert.equal(await label(2),'顺路看看 · 计划');
  await tap('[data-plan="1"]');assert.match(await p.innerText('#strategyInfo'),/同摊另有 1 件/);
  await snap('strategy');
  assert.match(await p.innerText('#strategyInfo'),/1,000/);await tap('#editBox [data-close]');await wait();
  top=await center('[data-rate="1"]');await rate(1,5);await stays('in place rating',top);
  assert.equal(await label(1),'首摊 · 计划');assert.deepEqual(await ids(),initial);
  assert.equal(await p.innerText('#sortWishes'),'重新排序 · 1');
  await rate(1,4);assert.equal(await p.innerText('#sortWishes'),'重新排序');
  await rate(1,5);await rate(2,1);assert.equal(await p.innerText('#sortWishes'),'重新排序 · 2');
  await tap('#wish');await p.waitForSelector('#catalog');await tap('#wish');await p.waitForSelector('#sortWishes');
  assert.deepEqual(await ids(),initial);
  await p.reload();await p.waitForSelector('#sortWishes');assert.deepEqual(await ids(),initial);
  await tap('#sortWishes');assert.equal((await ids())[0],1);assert.equal((await ids()).at(-1),2);
  assert.equal(await p.innerText('#sortWishes'),'重新排序');
  await snap('list');
  await tap('#route');await p.waitForSelector('#skip');
  assert.match(await p.innerText('.sameBooth'),/同摊 2 件/);
  await p.check('#onlyRush');assert.deepEqual(await ids(),[1]);
  await p.uncheck('#onlyRush');await tap('#route');await p.waitForSelector('#sortWishes');
  await tap('[data-plan="2"]');await p.check('#rush');await tap('#planForm button');await wait();
  assert.equal(await label(2),'首摊 · 计划');assert.equal((await ids()).at(-1),2);
  await tap('[data-stamp="2"]');await tap('[data-mark="pickup"]');await wait();
  assert.equal(await label(2),'已买待取 · 计划');
  const pos=await center('[data-plan="9"]');
  await tap('[data-add="9"].remove');await p.evaluate(()=>scrollTo(0,0));
  await tap('#confirmRemove');await stays('wishlist removal',pos);
  assert(!(await saved())[9]);
  for(const width of [320,390,1280]){
   await p.setViewportSize({width,height:844});await wait();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert(await p.evaluate(()=>[...document.querySelectorAll('.witem')].every(row=>{
    const a=row.querySelector('.recommend').getBoundingClientRect(),b=row.querySelector('.stampBtn').getBoundingClientRect();
    return a.right<=b.left||a.bottom<=b.top||b.bottom<=a.top
   })), 'strategy and stamp overlap '+width)
  }
  console.log('PASS ratings, frozen sort, persistence, manual changes, route, progress and layout');
  await p.setViewportSize({width:390,height:844});
  const [file]=await Promise.all([p.waitForEvent('download'),tap('#excel')]);
  const xml=require('node:fs').readFileSync(await file.path(),'utf8');
  for(const text of ['逛摊策略','获取意愿','已买待取','首摊'])assert(xml.split(text).length>=3,text);
  await tap('#coop');await tap('#createTeam');await p.waitForSelector('#teamCode:visible');
  const code=(await p.inputValue('#teamCode')).replaceAll('-','').slice(4);
  await tap('#teamBox [data-close]');await wait();
  const peer=await open();
  await peer.goto(origin+'/#join='+code);await peer.locator('#joinTeam button').tap();
  await peer.waitForSelector('#sortWishes');
  const order=await ids(),startAt=await center('[data-plan="10"]');
  const synced=peer.waitForResponse(r=>r.url().endsWith('/api/list')&&r.request().postDataJSON()?.action==='write');
  await peer.locator('#mine [data-rate="1"][data-stars="1"]').tap();await synced;
  await p.evaluate(()=>document.querySelector('#teamRetry').click());
  await p.waitForSelector('#mine [data-rate="1"][data-stars="1"][aria-pressed="true"]');
  await stays('remote star update',startAt);
  assert.deepEqual(await ids(),order);
  assert.equal(await p.innerText('#sortWishes'),'重新排序 · 1');
  await tap('#sortWishes');assert.notDeepEqual(await ids(),order);
  assert.equal(await peer.innerText('#sortWishes'),'重新排序 · 1');
  await peer.close();
  console.log('PASS Excel both sheets and two independent shared list orders');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
