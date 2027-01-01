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
  const script=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
   window.checkForest=async()=>{
    rideLog.start();trip.metres=432;p.v=10;rideLog.tick(1);rideLog.save();
    const previous=p;p={...at(finish),v:2,walk:{speed:0}};
    for(let i=0;i<forestIndex;i++){
     switchRoute(i);navigate(step);
     if(!plan.free||selectedTrail!==forestIndex||check||p.finishShot||trip.metres!==432)throw Error('exploration changed')
    }
    p=previous;switchRoute(forestIndex)
   };
   thumbnails();choose(0);`);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  const sound=page.locator('#homeTools .sound');
  const before=await sound.getAttribute('aria-pressed');
  await sound.click();assert.notEqual(await sound.getAttribute('aria-pressed'),before);await sound.click();
  await page.click('#full');await page.waitForSelector('#full[aria-pressed=true]');
  await page.click('#full');await page.waitForSelector('#full[aria-pressed=false]');
  await page.click('#journeyGarage');
  for(const name of ['XLR250','CT125']){
   await page.locator('#list button').filter({hasText:name}).click();
   await page.click('#dynoButton');await page.waitForSelector('#bikeReport');await page.click('#close');
   await page.click('#cockpit');await page.waitForTimeout(200);await page.click('#cockpit')
  }
  await page.click('#start');
  const original=await page.textContent('#journeyWhere');
  await page.click('#journeyMap');await page.waitForSelector('#twForest');
  assert.equal(await page.locator('.twTag:not(.live)').count(),2);
  assert.equal(await page.locator('#twPlaces button').count(),2);
  await shot('taiwan');
  await page.keyboard.press('Escape');await page.waitForSelector('#island',{state:'hidden'});
  await page.click('#journeyMap');await page.click('#twForest');
  await page.waitForSelector('#lockRoute');
  await page.click('#coastalTrial');await page.click('#twCoast');
  await page.waitForSelector('#planSpot option:nth-child(8)',{state:'attached'});
  await page.click('#planCancel');
  assert.equal(await page.textContent('#journeyWhere'),original);
  await page.click('#journeyMap');await page.click('#twCoast');await page.click('#lockRoute');
  assert.equal(await page.textContent('#journeyWhere'),'水牛坑');
  await page.click('#journeyMap');await page.click('#twForest');await page.click('#lockRoute');
  assert.equal(await page.textContent('#journeyWhere'),'光華坑');
  await page.evaluate(()=>checkForest());
  await page.click('#collect');
  assert.match(await page.innerText('#journalPages'),/432 公尺/);
  await shot('diary');await page.click('#journalBack');
  assert.deepEqual(errors,[]);
  console.log('Passed keyboard, diary, both live markers, cancel and route confirmation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
