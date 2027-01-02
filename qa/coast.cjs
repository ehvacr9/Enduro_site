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
  await page.click('#profileOpen');await page.fill('#profileName','林道騎士');await page.click('#profileSave');
  await page.click('#close');await page.click('#videoOpen');await page.click('#viewInspect');
  await page.waitForSelector('#viewReturn');await page.keyboard.press('Escape');
  await page.waitForSelector('#profileHost',{state:'hidden'});
  await page.reload();await page.click('#profileOpen');assert.equal(await page.inputValue('#profileName'),'林道騎士');
  await page.click('#close');
  const diaryKey='enduro/exploration/local';
  await page.evaluate(key=>{
   const date=new Date(2026,1,10,12).getTime();
   const rows=[0,60000,86400000].map((delta,i)=>({date:date-delta,metres:100,seconds:10,peak:36,bike:i,note:String(i)}));
   localStorage.setItem(key,JSON.stringify(rows))
  },diaryKey);
  await page.click('#collect');await page.locator('.deleteEntry').nth(1).click();await page.click('#confirmOK');
  await page.waitForFunction(()=>document.querySelectorAll('#journal article').length===2);
  assert.equal(await page.locator('#journalPages h3').count(),2);
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).map(row=>row.note),diaryKey),['0','2']);
  await page.locator('.deleteEntry').first().click();await page.click('#confirmOK');
  await page.waitForFunction(()=>document.querySelectorAll('#journalPages h3').length===1);
  await page.click('#journalBack');
  await page.click('#journeyGarage');await page.keyboard.press('f');
  await page.waitForTimeout(400);
  assert.ok(await page.isVisible('#menu'));assert.ok(await page.isHidden('#air'));
  await page.click('#start');await page.click('#journeyMap');
  await page.evaluate(()=>{document.querySelector('#twForest').click();document.querySelector('#islandExit').click()});
  await page.click('#journeyMap');await page.waitForTimeout(600);
  assert.ok(await page.isVisible('#island[open]'));
  await page.click('#twCoast');await page.waitForTimeout(800);
  assert.match(await page.textContent('#areaTitle'),/水牛坑/);
  await shot('planner');
  await page.click('#planFly');await page.waitForSelector('#airBack');await page.waitForSelector('#loader',{state:'hidden'});
  await shot('plan-fly');await page.keyboard.press('f');await page.waitForSelector('#planner');
  await page.click('#planCancel');await page.waitForSelector('#journeyTitle[open]');
  await page.click('#journeyMap');await page.click('#twCoast');await page.click('#lockRoute');await page.click('#journeyGo');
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
  await page.click('#journeyMap');await page.click('#twForest');
  await page.click('#lockRoute');
  assert.notEqual(await page.textContent('#journeyWhere'),'水牛坑');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
