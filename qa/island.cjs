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
    const config={bike:0,route:0,weather:0},id=rideKey(config),date=1650000000000;
    const best={time:12500,date,metres:1250,peak:48,falls:0,rescues:0,splits:[]};
    const path=new Int16Array([0,0,0,0,0,16,0,0,0,0,10,20,12500,0,20,0,0,0,0,0]);
    await rideHistory.merge([{id,first:date,total:1,own:1,best,path}]);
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
  await page.click('#journeyGarage');await page.waitForSelector('#journeyTitle',{state:'hidden'});
  const original=await page.textContent('#routeLabel');
  await page.keyboard.press('n');await page.waitForSelector('#twForest');
  assert.equal(await page.locator('.twTag:not(.live)').count(),2);
  assert.equal(await page.locator('#twPlaces button').count(),2);
  await shot('taiwan');
  await page.keyboard.press('Escape');await page.waitForSelector('#island',{state:'hidden'});
  await page.click('#routeSelect');await page.click('#twForest');
  await page.waitForSelector('#lockRoute');
  await page.click('#coastalTrial');await page.click('#twCoast');
  await page.waitForSelector('#planSpot option:nth-child(8)',{state:'attached'});
  await page.click('#planCancel');
  assert.equal(await page.textContent('#routeLabel'),original);
  await page.click('#routeSelect');await page.click('#twCoast');await page.click('#lockRoute');await page.click('#journeyGarage');
  assert.equal(await page.textContent('#routeLabel'),'水牛坑');
  await page.click('#routeSelect');await page.click('#twForest');await page.click('#lockRoute');await page.click('#journeyGarage');
  assert.equal(await page.textContent('#routeLabel'),'自由探索');
  await page.evaluate(()=>checkForest());
  await page.click('#collect');
  assert.match(await page.innerText('#rideList'),/432 m/);
  await page.click('#rideList button');await page.waitForSelector('#bestMap');
  await shot('legacy');await page.click('#backToShelf');await page.click('#close');
  assert.deepEqual(errors,[]);
  console.log('Passed keyboard, cards, both live markers, cancel and route confirmation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
