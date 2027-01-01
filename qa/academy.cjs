// Local desktop smoke test of the training course, using the built game.
const {chromium}=require('./iphone/node_modules/playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const dir='test-results/academy';
 fs.mkdirSync(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1200,height:720}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))});
 page.setDefaultTimeout(180000);
 async function shot(name){
  await page.screenshot({path:dir+'/'+name+'.png'});console.log(name)
 }
 try{
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await page.click('#introSkip');await page.click('#routeSelect');
  await page.click('#twSchool');await page.waitForTimeout(800);
  assert.match(await page.innerText('#planNums'),/虛擬訓練場/);
  await shot('planner');await page.click('#lockRoute');await page.click('#journeyGo');
  await page.waitForSelector('#introGuide.briefing[open],#loader.failed');
  assert.equal(await page.innerText('#loadReason'),'');
  await page.click('#introNext');await page.waitForSelector('#hud');
  await page.waitForTimeout(1800);await shot('start');
  await page.keyboard.press('m');await page.waitForSelector('#atlas[open]');
  await shot('map');assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
