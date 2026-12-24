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
 console.log('Garage ready');
 await page.click('#next');
 await page.click('#routeSelect');
 await page.waitForSelector('#planner');
 await page.click('[data-route="0"]');await page.click('#lockRoute');
 await page.click('#start');
 await page.waitForSelector('#hud');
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
