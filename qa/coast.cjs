// Local desktop smoke test of the coastal map, using the built game.
const {chromium}=require('./iphone/node_modules/playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const dir='test-results/coast';
 fs.mkdirSync(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1200,height:720}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,800))});
 page.setDefaultTimeout(180000);
 async function shot(name){
  await page.screenshot({path:dir+'/'+name+'.png'});console.log(name)
 }
 try{
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await page.click('#journeyGarage');await page.waitForSelector('#journeyTitle',{state:'hidden'});await page.click('#routeSelect');
  await page.click('#twCoast');await page.waitForTimeout(800);
  assert.match(await page.textContent('#areaTitle'),/水牛坑/);
  await shot('planner');await page.click('#lockRoute');await page.click('#journeyGo');
  await page.waitForSelector('#chooseArrows:visible,#hud:visible,#loader.failed:visible');
  assert.equal(await page.textContent('#loadReason'),'');
  if(await page.isVisible('#chooseArrows'))await page.click('#chooseArrows');
  await page.waitForSelector('#hud');
  await page.waitForTimeout(1800);await shot('start');
  await page.keyboard.press('u');await page.waitForTimeout(3800);
  await page.keyboard.press('u');await page.keyboard.press('r');await page.waitForTimeout(2000);
  await page.keyboard.press('m');await page.waitForSelector('#atlas[open]');
  await shot('map');await page.keyboard.press('m');
  await page.click('#rideFly');await page.waitForSelector('#airBack');
  await page.waitForSelector('#loader',{state:'hidden'});
  await shot('fly');await page.keyboard.press('f');await page.waitForSelector('#hud');
  await page.click('#home');await page.click('#confirmOK');
  await page.click('#routeSelect');await page.click('#twForest');
  await page.click('#lockRoute');
  assert.notEqual(await page.textContent('#routeLabel'),'水牛坑');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
