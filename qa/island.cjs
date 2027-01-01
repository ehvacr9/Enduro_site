// Local desktop smoke test of the national selector, using the built game.
const {chromium}=require('./iphone/node_modules/playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const dir='test-results/island';
 fs.mkdirSync(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,800))});
 page.setDefaultTimeout(180000);
 async function shot(name){
  await page.screenshot({path:dir+'/'+name+'.png'});console.log(name)
 }
 try{
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await page.click('#introSkip');
  const original=await page.textContent('#routeLabel');
  await page.keyboard.press('n');await page.waitForSelector('#twForest');
  assert.equal(await page.locator('.twTag:not(.live)').count(),2);
  assert.equal(await page.locator('#twPlaces button').count(),2);
  await shot('taiwan');
  await page.keyboard.press('Escape');await page.waitForSelector('#island',{state:'hidden'});
  await page.click('#routeSelect');await page.click('#twPlaces button:first-child');
  await page.waitForSelector('#beginnerRoute[aria-pressed=true]');
  await page.click('#coastalTrial');await page.click('#twCoast');
  await page.waitForSelector('#planSpot option:nth-child(8)',{state:'attached'});
  await page.click('#planCancel');
  assert.equal(await page.textContent('#routeLabel'),original);
  await page.click('#routeSelect');await page.click('#twCoast');await page.click('#lockRoute');
  assert.equal(await page.textContent('#routeLabel'),'水牛坑');
  await page.click('#routeSelect');await page.click('#twForest');await page.click('#lockRoute');
  assert.equal(await page.textContent('#routeLabel'),'新手主線');
  assert.deepEqual(errors,[]);
  console.log('Passed keyboard, cards, both live markers, cancel and route confirmation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
