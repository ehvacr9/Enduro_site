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
 await guide.waitFor();
 const k=page.keyboard;
 const preference=page.getByRole('checkbox',{name:'不要再顯示'});
 const reloadGarage=async()=>{
  await page.reload();
  await page.waitForSelector('#loader',{state:'hidden'});
  assert.equal(await page.innerText('#loadPct'),'100%')
 };
 assert.ok(await preference.isHidden());
 await k.press('ArrowRight');await k.press('ArrowLeft');
 const targets=['list','soundTools','kitOpen','wash','routeSelect','tools','start'];
 const toLastStep=async()=>{
  await guide.waitFor();
  for(let i=1;i<targets.length;i++)await k.press('ArrowRight');
  assert.ok(await preference.isVisible())
 };
 for(const [i,id] of targets.entries()){
  if(id==='kitOpen'||id==='wash'){
   assert.equal(await page.innerText('#introTitle'),await page.innerText('#'+id+' span'));
   assert.ok((await page.innerText('#introText')).includes(id==='wash'?'保養':'儲存'))
  }
  assert.equal(await page.innerText('#introNumber'),'0'+(i+1)+' / 07');
  assert.equal(await preference.isVisible(),i===targets.length-1,'Opt-out on final step only');
  if(i===targets.length-1)assert.equal(await preference.isChecked(),false);
  assert.equal(await page.isVisible('#introSkip'),i<targets.length-1,'Skip only before the final step');
  assert.equal(await page.isVisible('#introBack'),i>0);
  assert.equal((await page.innerText('#introNext')).trim(),i===targets.length-1?'完成導覽':'下一步');
  const rect=await page.locator('#'+id).boundingBox(),spot=await page.locator('#introSpot').boundingBox();
  assert.ok(rect&&spot.x<=rect.x&&spot.y<=rect.y&&spot.x+spot.width>=rect.x+rect.width&&spot.y+spot.height>=rect.y+rect.height,id);
  await k.press('Enter')
 }
 assert.equal(await guide.count(),0);
 // 完成不會停用。舊版已經看完導覽的紀錄，也不代表同意停用。
 await reloadGarage();await guide.waitFor();
 await page.click('#introSkip');
 assert.equal(await guide.count(),0);
 await page.evaluate(()=>localStorage.setItem('ghk/garage-tour','done'));
 await reloadGarage();await toLastStep();
 assert.equal(await preference.isChecked(),false);
 await preference.check();await page.click('#introBack');
 assert.equal(await preference.isVisible(),false);
 await page.click('#introNext');
 assert.equal(await preference.isChecked(),true);
 await page.click('#introNext');
 await reloadGarage();
 assert.equal(await guide.count(),0);
 await k.press('k');await page.click('#introReplay',{timeout:8000});
 await toLastStep();
 assert.equal(await preference.isChecked(),true);
 await preference.uncheck();await page.click('#introNext');
 await reloadGarage();await toLastStep();
 assert.equal(await preference.isChecked(),false);
 await k.press('Escape');
 assert.equal(await guide.count(),0);
 console.log('Garage tour, return visit, opt-out, legacy preference and replay passed');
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
