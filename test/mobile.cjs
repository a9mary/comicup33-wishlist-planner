// Run against a disposable local Worker. Replace external images locally.
const assert=require('node:assert/strict');
const start=require('./local.cjs');
const {chromium}=require('playwright');

async function main(){
 const {origin,close}=await start();
 let browser;
 try{
  browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const calls=[],files=[],errors=[];
  let fail=false,slow=false,stall=false;
  const routeLocal=async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin){
    if(req.resourceType()==='image')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40"/>'});
    return route.abort()
   }
   if(u.pathname.endsWith('.bin'))files.push(u.pathname);
   if(u.pathname==='/api/search'){
    calls.push(req.postDataJSON());
    if(stall)return;
    if(fail)return route.fulfill({status:503,body:'{}'});
    if(slow){
     const response=await route.fetch();
     await new Promise(r=>setTimeout(r,900));
     return route.fulfill({response}).catch(()=>{})
    }
   }
   return route.continue()
  };
  await context.route('**/*',routeLocal);
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  const click=s=>page.locator(s).first().click();
  const waitTotal=n=>page.getByText('共 '+n+' 件',{exact:true}).first().waitFor();
  const submit=async q=>{await page.fill('#q',q);await page.press('#q','Enter')};
  const idle=()=>page.waitForSelector('#loading',{state:'hidden'});
  const demo=start.demo,total=demo?'36':'116,803',single=demo?'壹A10':'初祥初手帐套组';
  await page.goto(origin);
  await waitTotal(total);
  await page.locator('#q').evaluate(el=>{
   el.value='ming';el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}))
  });
  await page.waitForTimeout(480);assert.equal(calls.length,0);
  const searched=page.waitForResponse(origin+'/api/search');
  await page.fill('#q','明日');
  await page.fill('#q',demo?'示例':'明日方舟');await searched;await waitTotal(demo?'36':'7,339');await idle();
  assert.equal(calls.length,1);assert.equal(await page.locator('.card').count(),30);
  await click('#statsBtn');await page.locator('#distribution button').first().waitFor();
  assert.match(await page.innerText('#scope'),demo?/36/:/7,339/);await click('#summaryBox [data-close]');
  await click('[data-page="2"]');await idle();assert.equal(calls.at(-1).page,2);
  await click('[data-page="1"]');await idle();assert.equal(calls.length,2);
  if(demo){
   await submit('Vol');await idle();
  }else{
   await submit('崩铁');await waitTotal('2,966');
   await click('#aliasSwitch');await waitTotal('152');await click('#aliasSwitch');await waitTotal('2,966');
  }
  await click('[data-cat="4"]');await idle();
  await page.getByRole('button',{name:'徽章',exact:true}).first().click();await waitTotal(demo?'3':'154');
  await click('#moreFilters');await click('#reset');await click('#filterBox > [data-close]');
  await waitTotal(total);
  slow=true;
  const started=page.waitForRequest(origin+'/api/search');
  await submit(demo?'沿海列车':'原神');await started;slow=false;
  await submit(demo?'月光邮局':'母鸡卡');await waitTotal(demo?'6':'177');await page.waitForTimeout(1050);await waitTotal(demo?'6':'177');
  fail=true;
  await submit(single);await page.waitForSelector('[data-retry]');
  assert.equal(await page.locator('.card').count(),demo?6:30);
  fail=false;await click('[data-retry]');await waitTotal('1');
  stall=true;
  await submit(demo?'雪松社  月光邮局':'水月  明舟');
  await page.waitForSelector('[data-retry]',{timeout:14500});
  assert.equal(await page.locator('.card').count(),1);
  stall=false;await click('[data-retry]');await waitTotal(demo?'6':'96');
  await submit(single);await waitTotal('1');
  assert.deepEqual(files,[]);
  console.log('Mobile: IME, debounce, paging, stats, alias, filter, stale response, 503, timeout, retry passed.',calls.length,'requests, zero .bin requests');
  await click(demo?'[data-view="10001"]':'[data-view="1854889"]');await page.waitForSelector('#extra .intro');
  await click('#detail [data-add]');await click('#detail [data-stars="5"]');
  await click('#detail .findPlace');await page.waitForSelector('#venue[open]');
  await page.goBack();await page.waitForSelector('#venue',{state:'hidden'});
  await page.goBack();await page.waitForSelector('#detail',{state:'hidden'});
  await click('#wish');await page.waitForSelector('[data-plan]');
  await click('#route');await page.waitForSelector('#skip');
  await click('#route');await page.waitForSelector('#excel');
  const [download]=await Promise.all([page.waitForEvent('download'),click('#excel')]);
  assert.match(download.suggestedFilename(),/\.xlsx$/);
  await click('#coop');await click('#createTeam');await page.waitForSelector('#teamCode:visible');
  await click('#showQR');await page.waitForSelector('#inviteQR svg');
  const code=(await page.inputValue('#teamCode')).replaceAll('-','').slice(4);
  const friend=await browser.newPage();friend.setDefaultTimeout(6000);
  await friend.route('**/*',routeLocal);await friend.goto(origin+'/#join='+code);
  await friend.locator('#joinTeam button').click();await friend.locator('#mine [data-plan]').first().waitFor();
  await friend.close();await click('#forgetTeam');await click('#teamOK');
  await page.waitForSelector('#teamBox',{state:'hidden'});await click('#wish');
  await click('#clearSearch');await waitTotal(total);
  const before=calls.length;
  await click('[data-page="2"]');await idle();
  await click('#quickIP');await click('[data-mode="block"]');await page.fill('#themeQ',demo?'月光邮局':'原神');
  await page.locator('#themes button').filter({hasText:demo?/^月光邮局\s*\d/:/^原神\s*\d/}).first().click();
  await click('#save');await waitTotal(demo?'30':'113,967');
  assert.equal(calls.length,before);assert(files.includes('/data/ip.bin'));
  for(const width of [320,390,1280]){
   await page.setViewportSize({width,height:820});await page.waitForTimeout(120);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  assert.deepEqual(errors,[]);
  console.log('PASS detail, wishlist, map, route, Excel, two-page team sharing, local IP filter, normal paging and 320/390/1280 widths')
 }finally{await browser?.close();await close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
