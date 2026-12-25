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
 await k.press('ArrowRight');await k.press('ArrowLeft');
 for(const [i,id] of ['list','soundTools','routeSelect','tools','start'].entries()){
  assert.equal(await page.innerText('#introNumber'),'0'+(i+1)+' / 05');
  const rect=await page.locator('#'+id).boundingBox(),spot=await page.locator('#introSpot').boundingBox();
  assert.ok(rect&&spot.x<=rect.x&&spot.y<=rect.y&&spot.x+spot.width>=rect.x+rect.width&&spot.y+spot.height>=rect.y+rect.height,id);
  await k.press('Enter')
 }
 await k.press('k');await page.click('#introReplay',{timeout:8000});await k.press('Escape');
 assert.equal(await guide.count(),0);
 await page.reload();await page.waitForSelector('#loader',{state:'hidden'});
 assert.equal(await guide.count(),0);
 await page.click('#keys');await page.click('#introReplay');
 await guide.waitFor();await page.click('#introSkip');
 assert.equal(await guide.count(),0);
 console.log('Garage tour, return visit and replay ready');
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
 await page.click('#pauseHome');
 await page.waitForSelector('#menu');
 assert.deepEqual(errors,[]);
 console.log('PASS');
}finally{await browser.close()}
})();
