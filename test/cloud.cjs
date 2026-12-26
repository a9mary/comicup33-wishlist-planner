const assert=require('node:assert/strict'),fs=require('node:fs');
const start=require('./local.cjs');
const {legacy,one,two,state}=require('./archive.cjs');
const {chromium}=require('playwright');
async function main(){
 const admin=require('node:crypto').randomBytes(24).toString('hex');
 const {origin,close}=await start(true,{ADMIN_KEY:admin});
 const key=start.storageKey,link=key+'.personal',original=JSON.stringify(legacy);
 let browser;
 const errors=[],calls=[],pages=[];
 const read=(p,k=key)=>p.evaluate(k=>localStorage.getItem(k),k);
 const stored=async p=>JSON.parse(await read(p));
 const click=(p,id)=>p.locator('[data-cloud="'+id+'"]').click();
 const entry=async p=>{await p.click('#cloudEntry');await p.waitForSelector('#cloudBox[open]')};
 const dismiss=async p=>{await p.click('#cloudBox [data-close]');await p.waitForTimeout(150)};
 const synced=async(p,r)=>p.waitForFunction(([key,rev])=>{
  const a=JSON.parse(localStorage.getItem(key));return a?.revision===rev&&!a.dirty
 },[link,r]);
 const snap=async(p,n)=>{if(process.argv.includes('--snap'))await p.screenshot({path:'.wrangler/tmp/cloud-'+n+'.png'})};
 async function open(raw,width=390){
  const context=await browser.newContext({viewport:{width,height:820},isMobile:true,hasTouch:true});
  await context.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin)return req.resourceType()==='image'?route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'}):route.abort();
   if(u.pathname==='/api/archive')calls.push(req.postDataJSON().action);
   return route.continue()
  });
  const p=await context.newPage();pages.push(p);
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
  await p.addInitScript(({raw,key,path})=>{
   if(sessionStorage.getItem('fixture'))return;
   sessionStorage.setItem('fixture','yes');
   if(raw!=null){localStorage.setItem(key,raw);localStorage.setItem(key+'.path',JSON.stringify(path))}
  },{raw,key,path:state.path});
  await p.goto(origin+'/#wishlist');await p.waitForSelector('#cloudEntry');
  return p
 }
 try{
  browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
  const bad=await open('{"wishes":');
  assert.match(await bad.innerText('#cloudEntry'),/暂停写入/);
  await bad.click('#wish');await bad.locator('.saver').first().click();
  assert.equal(await read(bad),'{"wishes":');await bad.close();
  const full=await open(original);
  await full.evaluate(k=>{
   const write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(name,value){
    if(name===k)throw new DOMException('test full','QuotaExceededError');
    return write.call(this,name,value)
   }
  },key);
  await full.click('#mine [data-stars="2"]');
  assert.equal(await read(full),original);
  assert.match(await full.innerText('#storageWarning'),/保存失败/);
  await full.close();
  const a=await open(original);
  await a.reload();await entry(a);await snap(a,'home');
  assert.equal(await read(a),original);assert.deepEqual(calls,[]);
  await click(a,'create');await a.waitForSelector('#archiveCode');
  const token=await a.inputValue('#archiveCode');
  assert.match(token,/^CP33-P-([A-Z2-9]{4}-){7}[A-Z2-9]{4}$/);assert.equal(await read(a),original);
  const [file]=await Promise.all([a.waitForEvent('download'),click(a,'card')]);
  const png=fs.readFileSync(await file.path());assert.equal(png[0],137);
  await dismiss(a);
  await a.context().setOffline(true);
  await a.click('#mine [data-stars="5"]');
  assert.equal((await stored(a)).wishes[one.id].rating,5);
  await a.context().setOffline(false);await synced(a,2);
  assert.equal(await read(a,key+'.rescue'),original);
  console.log('PASS corrupt storage, untouched legacy bytes, opt-in, offline first and reconnect');
  const b=await open(null,320);
  await entry(b);
  const [picker]=await Promise.all([b.waitForEvent('filechooser'),click(b,'scan')]);
  await picker.setFiles({name:'card.png',mimeType:'image/png',buffer:png});
  await b.waitForFunction(()=>document.getElementById('cloudInput').value.length>20);
  assert.equal(await b.inputValue('#cloudInput'),token);
  await click(b,'load');await b.waitForSelector('[data-cloud=merge]');
  assert.equal(await read(b),null);
  await click(b,'merge');await click(b,'apply');await synced(b,2);
  assert.equal((await stored(b)).wishes[one.id].memo,one.memo);
  assert.equal((await stored(b)).wishes[one.id].rating,5);
  assert.deepEqual((await stored(b)).follow,legacy.follow);
  assert.deepEqual((await stored(b)).visited,legacy.visited);
  assert.deepEqual(JSON.parse(await read(b,key+'.path')),state.path);
  await dismiss(b);
  await b.click('#mine [data-stars="3"]');await synced(b,3);
  await a.click('#mine [data-stars="2"]');
  await a.waitForFunction(()=>document.getElementById('cloudEntry').textContent.includes('另一台设备'));
  assert.equal((await stored(a)).wishes[one.id].rating,2);
  await entry(a);await click(a,'compare');await a.waitForSelector('[data-choice]');
  await snap(a,'difference');
  await a.selectOption('[data-choice="'+one.id+'"]','remote');
  await click(a,'merge');await click(a,'apply');await synced(a,3);
  assert.equal((await stored(a)).wishes[one.id].rating,3);
  console.log('PASS key-card QR roundtrip, empty device restore, version conflict, explicit choice');
  await click(a,'history');await click(a,'snapshot-1');await click(a,'replace');await click(a,'apply');
  await synced(a,4);assert.equal((await stored(a)).wishes[one.id].rating,4);
  await dismiss(a);
  const writes=calls.filter(v=>v==='write').length;
  await b.evaluate(k=>localStorage.removeItem(k),key);await b.reload();
  await b.waitForSelector('#cloudEntry');
  assert.match(await b.innerText('#cloudEntry'),/缺失|为空/);
  await b.click('#wish');await b.locator('.saver').nth(1).click();
  await b.waitForTimeout(2200);
  assert.equal(calls.filter(v=>v==='write').length,writes);
  assert.equal(JSON.parse(await read(b,link)).reviewRequired,true);
  console.log('PASS quota, partially missing local storage and first new addition blocked from overwriting cloud');
  const local=JSON.stringify({...legacy,wishes:{[two.id]:two},visited:[],order:[]});
  const c=await open(local);await entry(c);await c.fill('#cloudInput',token);
  await click(c,'load');await c.waitForSelector('[data-cloud=merge]');
  assert.equal(await read(c),local);
  await click(c,'merge');await click(c,'apply');await synced(c,5);
  assert.equal(Object.keys((await stored(c)).wishes).length,2);
  assert.equal(await read(c,key+'.rescue'),local);
  await dismiss(c);
  await c.click('#coop');await c.click('#createTeam');await c.waitForSelector('#teamCode:visible');
  await c.click('#teamBox [data-close]');await c.waitForTimeout(180);
  assert.equal(await c.locator('#cloudEntry').count(),0);
  const before=await read(c);await c.locator('#mine [data-stars="1"]').first().click();
  assert.equal(await read(c),before);assert.equal(JSON.parse(await read(c,link)).dirty,false);
  await c.waitForFunction(k=>!JSON.parse(localStorage.getItem(k+'.team1')).pending,key);
  await c.click('#coop');await c.click('#switchTeam');await c.waitForSelector('#cloudEntry');
  assert.equal(await read(c),before);
  console.log('PASS history restore, text key, nonempty merge and team isolation');
  const dash=await browser.newPage({viewport:{width:390,height:820}});
  await dash.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await dash.goto(origin+'/admin/');await dash.fill('#secret',admin);await dash.click('#enter');
  await dash.waitForSelector('#archiveStats b');assert.deepEqual(await dash.locator('#archiveStats b').allTextContents(),['1','1','1','2','1']);
  await dash.close();
  await entry(c);await click(c,'delete');await c.fill('#cloudConfirm',token.slice(-4));await click(c,'confirm-delete');
  await c.waitForSelector('[data-cloud=create]');assert.equal(await read(c,link),null);
  assert.equal(await read(c),before);
  assert.deepEqual(errors,[]);console.log('PASS admin metrics, cloud deletion preserves personal local data')
 }catch(e){
  for(const p of pages)if(!p.isClosed())console.log(await p.evaluate(()=>['cloudEntry','cloudMsg'].map(id=>document.getElementById(id)?.textContent)),errors);
  console.log('actions',calls);throw e
 }finally{await browser?.close();await close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
