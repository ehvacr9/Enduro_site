const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,300));errors.push(m.text())}});
 page.setDefaultTimeout(90000);
 await page.goto(process.argv[2]||pathToFileURL('dist/index.html').href);
 await page.waitForSelector('#loader',{state:'hidden'});
 assert.equal(await page.locator('#list > *').count(),19);
 const guide=page.locator('#introGuide[open]');
 if(await page.isVisible('#riderEntry')){
  await page.fill('#entryName','導覽測試');
  await page.click('#entryGo')
 }
 const reloadGarage=async()=>{
  await page.reload();
  await page.waitForSelector('#loader',{state:'hidden'});
  assert.equal(await page.innerText('#loadPct'),'100%')
 };
 const welcome=async()=>{
  await guide.waitFor();
  assert.equal(await guide.getAttribute('data-phase'),'welcome');
  assert.ok(await page.isHidden('#introPreference'));
  assert.equal(await page.locator('#introText li').count(),0);
  assert.match(await page.innerText('#introNext'),/開始騎乘/);
  assert.doesNotMatch(await page.innerText('#introGuide'),/核心|12|系統|無法/)
 };
 await welcome();await page.click('#introSkip');
 assert.equal(await guide.count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/garage-tour')),null);
 // The full tour and the actual opt-out checkbox are exercised in departure-test.cjs.
 await reloadGarage();await welcome();await page.click('#introSkip');
 assert.equal(await guide.count(),0);
 await page.evaluate(()=>localStorage.setItem('ghk/garage-tour','done'));
 await reloadGarage();await welcome();
 await page.evaluate(()=>localStorage.setItem('ghk/garage-tour','hidden'));
 await reloadGarage();assert.equal(await guide.count(),0);
 await page.keyboard.press('k');await page.click('#introReplay',{timeout:8000});
 await welcome();assert.ok(await page.isChecked('#introHide'));
 await page.keyboard.press('Escape');assert.equal(await guide.count(),0);
 console.log('Ride invitation, garage access, opt-out, legacy preference and replay passed');
 await page.click('#next');
 await page.click('#routeSelect');
 await page.waitForSelector('#planner');
 await page.click('[data-route="0"]');await page.click('#lockRoute');
 // The full forest is heavier than the asphalt tutorial on software WebGL.
 const loading=Date.now();
 await page.evaluate(()=>{
  const status=document.getElementById('status');
  new MutationObserver(()=>{
   if(!/\d+\s*\/\s*\d+/.test(status.textContent))console.log('Loading',status.textContent)
  }).observe(status,{childList:true,subtree:true})
 });
 page.on('console',m=>{if(m.text().startsWith('Loading '))console.log(Date.now()-loading,m.text())});
 await page.click('#start');
 await page.waitForSelector('#hud:visible,#retryLoad:visible',{timeout:240000});
 assert.ok(await page.isVisible('#hud'),await page.innerText('#status'));
 await page.waitForSelector('#countdown',{state:'hidden'});
 assert.equal(await guide.count(),0);
 console.log('Ride ready');
 await page.keyboard.press('m');
 await page.waitForSelector('#atlas');
 await page.keyboard.press('Escape');
 await page.keyboard.press('Escape');
 await page.waitForSelector('#pauseHome');
 await page.click('#pauseHome');await page.click('#confirmOK');
 await page.waitForSelector('#menu');
 assert.deepEqual(errors,[]);
 console.log('PASS');
}finally{await browser.close()}
})();
