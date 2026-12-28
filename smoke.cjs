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
  const stages=await page.locator('#introText li').allTextContents();
  assert.equal(stages.length,3);
  assert.doesNotMatch(stages[0],/穿裝備/);
  assert.match(stages[2],/穿裝備/)
 };
 await welcome();await page.click('#introNext');
 assert.equal(await guide.getAttribute('data-task'),'routeSelect');
 assert.ok(await page.isHidden('#introSkip'));
 assert.ok(await page.evaluate(()=>!!document.querySelector('#kitOpen').closest('[inert]')));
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
 console.log('Garage welcome, route-first tour, opt-out, legacy preference and replay passed');
 await page.click('#next');
 await page.click('#routeSelect');
 await page.waitForSelector('#planner');
 await page.click('[data-route="0"]');await page.click('#lockRoute');
 await page.click('#start');
 await page.waitForSelector('#hud');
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
