const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
function observeGarage(){
 window.selectBike=i=>{
  choose(i);
  const m=models[selected];plume.draw(m);
  return [m.vents.length,plume.cloud.geometry.drawRange.count,m.vents.every(v=>v.point.z>.4&&v.axis.z>.6)]
 };
 window.soilBike=()=>{coats[selected]=.8;lastChoice=-1};
 window.garageState=()=>[washPass.value,coats[selected],plume.cloud.geometry.drawRange.count,plume.cloud.visible];
 window.washSample=t=>{washClock=washDuration*t;garageFxStep(0,0);displayGarage(0);return garageState()};
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:800}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,300))}});
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
   'thumbnails();choose(0);('+observeGarage.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForFunction(()=>window.garageState&&garageState()[3]);
  for(let i=15;i>=0;i--){
   const count=i===5?2:1;
   assert.deepEqual(await page.evaluate(i=>selectBike(i),i),[count,count*58,true],'bike '+i)
  }
  await page.evaluate(()=>soilBike());await page.click('#wash');
  for(const [i,caption] of ['沖水','泡沫','沖水','吹乾'].entries()){
   const [t,coat,n,visible]=await page.evaluate(t=>washSample(t),i+.55);
   assert.equal(Math.floor(t),i);assert.ok(coat>.79&&visible&&n>=420);
   assert.match(await page.innerText('#wash'),new RegExp(caption));
   if(process.env.GARAGE_SHOTS)await page.screenshot({path:'dist/ui-wash28_'+i+'.jpg'})
  }
  assert.deepEqual(await page.evaluate(()=>washSample(4)),[-1,0,58,true]);
  await page.evaluate(()=>soilBike());await page.click('#wash');
  await page.evaluate(()=>selectBike(1));assert.equal((await page.evaluate(()=>garageState()))[0],-1);
  await page.evaluate(()=>selectBike(0));assert.ok((await page.evaluate(()=>garageState()))[1]>.79);
  await page.click('#cockpit');await page.waitForFunction(()=>!garageState()[3]);
  await page.click('#wash');await page.waitForFunction(()=>garageState()[3]);
  await page.click('#wash');assert.equal((await page.evaluate(()=>garageState()))[0],-1);
  assert.deepEqual(errors,[]);
  console.log('Passed exhaust placement, four wash phases, cleanup and interrupted wash')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
