const assert=require('node:assert/strict'),fs=require('node:fs');
const start=require('./local.cjs');
const password=require('node:crypto').randomBytes(24).toString('base64url');
const {chromium}=require('playwright');
async function run(){
 const disabled=await start(false);
 try{assert.equal((await fetch(disabled.origin+'/api/admin/usage')).status,503)}
 finally{await disabled.close()}
 const {origin,db,close}=await start(true,{ADMIN_KEY:password,ADMIN_SAMPLE:'1'});
 let browser;
 try{
  const get=async(key=password,method='GET')=>fetch(origin+'/api/admin/usage',{method,headers:key?{authorization:'Bearer '+key}:{}});
  assert.equal((await get('')).status,401);assert.equal((await get('wrong')).status,401);
  assert.equal((await get(password,'POST')).status,405);
  const response=await get();assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control'),/no-store/);
  const {today,rows}=await response.json();assert.deepEqual(rows,[]);
  browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
  const page=await browser.newPage({viewport:{width:1320,height:980}});
  const errors=[],requests=[];
  page.setDefaultTimeout(5000);
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());requests.push(u.href);
   return u.origin===origin?route.continue():route.abort()
  });
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/admin/');
  const login=async key=>{await page.fill('#secret',key);await page.click('#enter')};
  await login('invalid');await page.waitForSelector('#message:not(:empty)');assert(await page.isHidden('#dashboard'));
  await login(password);await page.waitForSelector('#dashboard');
  assert.match(await page.innerText('#plot'),/还没有/);
  assert(await page.isDisabled('#csv'));
  const post=async data=>assert.equal((await fetch(origin+'/api/count',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)})).status,204);
  await post({event:'open',daily:true,fresh:true,small:true});await post({event:'open',daily:false,fresh:false});
  for(const event of ['wish','map','route'])await post({event});
  const measured=(await (await get()).json()).rows;
  assert.deepEqual(measured,[{day:today,opens:2,browsers:1,new_browsers:1,small_screens:1,wishlist_opens:1,route_opens:1,map_opens:1}]);
  await page.click('#refresh');await page.waitForSelector('#plot svg');assert.equal(await page.innerText('#share'),'50.0%');
  // Seed the disposable test instance only. Never write to the local preview database.
  let total=0;
  const statements=[];
  for(let i=0;i<42;i++){
   if(i===17)continue;
   const day=new Date(Date.parse(today)-i*86400000).toISOString().slice(0,10);
   const visits=[584,754,577,491,369,415,243][i%7]+Math.floor(150/(1+i));
   const fresh=Math.floor(visits*.39),opens=Math.floor(visits*1.7);
   total+=fresh;
   statements.push(db.prepare('INSERT OR REPLACE INTO daily_totals VALUES(?,?,?,?,?,?,?,?)')
    .bind(day,opens,visits,fresh,Math.floor(opens*.824),Math.floor(visits*.6),Math.floor(visits*.26),Math.floor(visits*.41)))
  }
  await db.batch(statements);await page.click('#refresh');
  await page.waitForFunction(()=>document.querySelector('#summary b').textContent!=='1');
  assert.deepEqual(await page.locator('.stat b').allTextContents(),[total.toLocaleString('zh-CN'),'734','286','1,247']);
  assert.equal(await page.locator('#daily tr').count(),7);
  await page.mouse.move(0,0);
  const snap=async name=>{if(process.argv.includes('--snap'))await page.screenshot({path:'.wrangler/tmp/admin-'+name+'.png'})};
  await snap('desktop');
  await page.click('[data-days="30"]');await page.selectOption('#metric','opens');
  await page.click('#next');assert.match(await page.innerText('#pagination'),/11–20/);
  assert.match(await page.innerText('#daily'),/—/);
  await page.locator('#plot').press('Home');assert.equal(await page.getAttribute('#plot','aria-valuenow'),'0');
  const [csv]=await Promise.all([page.waitForEvent('download'),page.click('#csv')]);
  const lines=fs.readFileSync(await csv.path(),'utf8').split('\r\n');
  assert.equal(lines.length,31);assert(lines.at(-1).startsWith(today+',734,286,1247,'));
  await page.click('[data-days="90"]');assert.match(await page.innerText('#pagination'),/90 天/);
  await page.click('[data-days="0"]');assert.match(await page.innerText('#pagination'),/42 天/);
  await page.click('[data-days="7"]');await page.selectOption('#metric','browsers');
  for(const width of [320,390,768,1024]){
   await page.setViewportSize({width,height:884});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(150);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
   if(width===390)await snap('mobile')
  }
  await page.click('#logout');assert(await page.isHidden('#dashboard'));
  assert.equal(await page.innerText('#summary'),'');assert.equal(await page.inputValue('#secret'),'');
  assert(!requests.some(u=>u.includes(password)||u.includes('/api/count')));
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(errors,[]);console.log('PASS disabled, auth, daily counters, repeat visits, CSV, date ranges, responsive layouts, logout, no self counting')
 }finally{await browser?.close();await close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
