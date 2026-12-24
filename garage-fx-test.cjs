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
 window.readTail=()=>{
  const demo=buildDemo(b),m=models[selected],geometry=plume.cloud.geometry;
  const pos=geometry.attributes.position,attr=geometry.attributes.particle;
  const origin=m.vents[0].point.clone().applyMatrix4(m.frame.matrixWorld);
  // 同一批粒子在相同年齡比較，避免離出口最遠的一團恰好有不同的渦流方向。
  let clock=Math.ceil(garageFxTime)+.004;
  function snapshot(frame){
   testTime=frame/120;auditionOffset=0;
   clock+=geometry.drawRange.count*2/80;garageFxTime=clock;plume.draw(m);
   let reach=0,blue=0;
   for(let j=0;j<58;j++){
    reach=Math.max(reach,origin.distanceTo(V().fromBufferAttribute(pos,j)));
    blue=Math.max(blue,-attr.getZ(j))
   }
   return {reach,blue}
  }
  const idle=snapshot(-120),loaded=snapshot(demo.marks[3]-1),end=snapshot(demo.end-1);
  testTime=-1;
  return [idle,loaded,end]
 };
 window.soilBike=()=>{coats[selected]=.8;lastChoice=-1};
 window.garageState=()=>[washPass.value,coats[selected],plume.cloud.geometry.drawRange.count,plume.cloud.visible];
 window.washSample=t=>{for(let i=0;i<500&&washClock>=0&&washPass.value<t;i++)garageFxStep(.05,0);displayGarage(0);return garageState()};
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
   assert.deepEqual(await page.evaluate(i=>selectBike(i),i),[count,count*58,true],'bike '+i);
   const [idle,loaded,end]=await page.evaluate(()=>readTail());
   assert.equal(idle.blue>0,[2,11,13,15].includes(i),'smoke '+i);
   assert.ok(loaded.reach>idle.reach*1.5&&Math.abs(end.reach-idle.reach)<.01,'flow '+i+' '+JSON.stringify({idle,loaded,end}))
  }
  await page.evaluate(()=>soilBike());await page.click('#wash');
  await page.waitForFunction(()=>garageState()[0]>.02);
  await page.mouse.move(390,325);await page.mouse.down();await page.mouse.move(520,410,{steps:8});await page.mouse.up();
  assert.equal(await page.innerText('#washAuto'),'自動完成');
  const coverage=await page.evaluate(()=>garageState()[0]);
  await page.waitForTimeout(160);
  assert.equal(await page.evaluate(()=>garageState()[0]),coverage);
  await page.click('#washAuto');
  await page.click('#wash');assert.ok(await page.isHidden('#washPanel'));
  await page.click('#wash');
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
  console.log('Passed exhaust placement, tint, idle and full-load travel, four wash phases, cleanup and interrupted wash')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
