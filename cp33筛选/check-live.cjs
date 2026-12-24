const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 page.on('pageerror',e=>console.log(e.message));
 const res=await page.goto("https://cp33-mary-go-round.boiledsalamander64.chatgpt.site/",{waitUntil:'domcontentloaded',timeout:30000});
 console.log(res.status(),await page.title(),(await page.textContent('body')).trim().slice(0,100));
 await page.fill('#q','崩铁',{timeout:8000});await page.press('#q','Enter');
 await page.waitForFunction(()=>document.querySelector('#total').textContent.includes('共')&&!document.querySelector('#total').textContent.includes('116,803'),null,{timeout:50000});
 await page.waitForTimeout(2500);
 console.log(await page.locator('.cover').evaluateAll(els=>els.slice(0,5).map(el=>[el.querySelector('img')?.naturalWidth,el.querySelector('img')?.src,el.innerText])));
 console.log(await page.innerText('#total'))
 }finally{await browser.close()}
})()
