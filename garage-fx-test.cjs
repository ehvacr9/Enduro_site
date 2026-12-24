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
 window.washPoint=([z,y])=>{
  const v=V(Math.abs(Math.sin(models[selected].root.rotation.y))>.5?.83:.13,y,z).project(studio);
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
 };
 window.washFrame=()=>{
  for(let i=0;i<45;i++)garageFxStep(.05,0);
  displayGarage(0);
  return garageState()
 };
 window.washSides=phase=>{
  const data=washBay.mask.image.data;
  return [0,1,2,3].map(s=>data.subarray(s*data.length/4,(s+1)*data.length/4).every((n,i)=>i%4!==phase||n===255))
 };
 window.washTap=()=>{
  const [clientX,clientY]=washPoint([0,.67]);
  const e={pointerId:1,isPrimary:true,button:0,clientX,clientY,currentTarget:{setPointerCapture(){}}};
  washBay.down(e);washBay.release(e);garageFxStep(1/60,0);
  return washBay.spray.force>0&&!washBay.spray.pressed
 };
 window.washSound=()=>washAudio.playing;
 window.washAngle=()=>models[selected].root.rotation.y;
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
  const frame=()=>page.evaluate(()=>washFrame());
  const move=async(z,y)=>page.mouse.move(...await page.evaluate(x=>washPoint(x),[z,y]));
  const sweep=async()=>{
   await move(.96,.85);await page.mouse.down();
   await move(-.96,.85);await move(-.96,.32);await move(.96,.32);await page.mouse.up()
  };
  await page.evaluate(()=>soilBike());await page.click('#wash');
  assert.ok(await page.isHidden('#start')&&await page.isVisible('#washExit'));
  assert.equal((await frame())[0],0);
  await page.keyboard.press('Enter');
  await sweep();
  assert.equal((await frame())[0],0,'no cleaning without a gun');
  assert.ok(await page.isDisabled('#foamGun'));
  const water=await page.locator('#waterGun').boundingBox();
  await page.mouse.move(water.x+20,water.y+20);await page.mouse.down();await move(0,.6);
  const [coverage,,drops]=await frame();
  assert.ok(coverage>0&&coverage<.5&&drops>420,'drag a gun directly off the rack');
  await page.mouse.up();
  assert.equal((await frame())[0],coverage,'no automatic progress');
  await page.click('#washExit');
  assert.ok(await page.isVisible('#start')&&await page.isHidden('#washStation'));
  assert.deepEqual((await frame()).slice(0,2),[-1,Math.fround(.8)]);
  await page.click('#wash');await frame();
  assert.deepEqual(await page.locator('#washTurn button').allTextContents(),['車頭 0%','右側 0%','車尾 0%','左側 0%']);
  await page.keyboard.press('ArrowRight');await frame();assert.equal(await page.evaluate(()=>washAngle()),0);
  const facesInOrder=['#washRight','#washRear','#washLeft','#washFront'];
  const order=[0,2,1,3];
  for(const [i,[selector,name]] of [['#waterGun','水槍'],['#foamGun','泡沫槍'],['#waterGun','水槍'],['#airGun','空氣槍']].entries()){
   assert.match(await page.innerText('#washStatus'),new RegExp('請拿取'+name));
   await page.click(selector);
   assert.match(await page.locator('#drag').evaluate(e=>getComputedStyle(e).cursor),/svg/);
   assert.ok(await page.evaluate(()=>washTap()),'a tap lasting less than a frame still sprays');
   for(let j=0;j<4;j++){
    const side=order[(j-i+8)%4];
    assert.equal(await page.evaluate(()=>washAngle()),side*Math.PI/2);
    const reach=side%2?.18:.96;
    await move(reach,.36);await page.mouse.down();
    const [t,coat,n,visible]=await frame();
    assert.equal(Math.floor(t),i);assert.ok(coat>.79&&visible&&n>=420);
    await page.waitForFunction(()=>washSound());
    if(process.env.GARAGE_SHOTS&&j===0)await page.screenshot({path:'dist/wash-'+i+'.jpg'});
    await move(-reach,.35);await move(-reach,.91);await move(reach,.91);await page.mouse.up();
    assert.equal((await frame())[0],i+(j+1)/4);
    assert.equal(await page.evaluate(()=>washSound()),false);
    const faces=await page.evaluate(i=>washSides(i),i);
    assert.equal(faces.filter(Boolean).length,j+1);assert.ok(faces[side]);
    if(j===3)break;
    assert.match(await page.innerText('#washStatus'),/點選下一面/);
    assert.deepEqual(await page.locator('#washGuns button:enabled').evaluateAll(a=>a.map(b=>'#'+b.id)),[selector]);
    const target=facesInOrder[order[(j+1-i+8)%4]];
    await page.click(target);await frame();
    assert.equal(await page.getAttribute(target,'aria-pressed'),'true');
    assert.equal(await page.getAttribute(selector,'aria-pressed'),'true')
   }
   for(let p=0;p<=i;p++)assert.deepEqual(await page.evaluate(p=>washSides(p),p),[true,true,true,true]);
   assert.equal(await page.innerText('#washPercent'),(i+1)*25+'%')
  }
  assert.match(await page.innerText('#washStatus'),/清洗完成/);
  await page.click('#washExit');
  assert.deepEqual(await frame(),[-1,0,58,true]);
  await page.evaluate(()=>soilBike());await page.click('#wash');
  await page.evaluate(()=>selectBike(1));assert.equal((await page.evaluate(()=>garageState()))[0],-1);
  await page.evaluate(()=>selectBike(0));assert.ok((await page.evaluate(()=>garageState()))[1]>.79);
  await page.click('#cockpit');await page.waitForFunction(()=>!garageState()[3]);
  await page.click('#wash');await page.waitForFunction(()=>garageState()[3]);
  await page.keyboard.press('Escape');assert.equal((await page.evaluate(()=>garageState()))[0],-1);
  assert.deepEqual(errors,[]);
  console.log('Passed exhaust placement, tint, idle and full-load travel, manual guns and four angles per wash phase, sound, cursor, cleanup and interrupted wash')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
