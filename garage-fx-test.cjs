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
 window.washFrame=(steps=45)=>{
  for(let i=0;i<steps;i++)garageFxStep(.05,0);
  displayGarage(0);
  return garageState()
 };
 window.sprayFace=seconds=>{
  const end=Math.abs(Math.sin(washAngle()))>.5;
  const spots=end?[[0,.2],[0,.55],[0,.9],[0,1.2]]:
   [[-.8,.32],[.8,.32],[-.8,.81],[-.42,.57],[-.43,1.02],[0,.48],[0,.86],[.45,.5],[.47,.86],[.86,.85]];
  for(const [z,y] of spots){
   const [clientX,clientY]=washPoint([z,y]);
   const e={pointerId:2,isPrimary:true,button:0,clientX,clientY,currentTarget:{setPointerCapture(){}}};
   washBay.down(e);
   for(let i=0;i<seconds*20;i++)garageFxStep(.05,0);
   washBay.release(e)
  }
 };
 window.washTap=()=>{
  const [clientX,clientY]=washPoint([0,.67]);
  const e={pointerId:1,isPrimary:true,button:0,clientX,clientY,currentTarget:{setPointerCapture(){}}};
  washBay.down(e);washBay.release(e);garageFxStep(1/60,0);
  return washBay.spray.force>0&&!washBay.spray.pressed
 };
 window.washDepart=()=>washBay.depart();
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
  assert.equal(await page.locator('#washGuns button:enabled').count(),3);
  assert.match(await page.innerText('#washDirt'),/80%/);
  assert.match(await page.innerText('#washStatus'),/水槍/);
  const water=await page.locator('#waterGun').boundingBox();
  await page.mouse.move(water.x+20,water.y+20);await page.mouse.down();await move(0,.6);
  const [coverage,,drops]=await frame();
  assert.ok(coverage>0&&coverage<.5&&drops>420,'drag a gun directly off the rack');
  await page.mouse.up();
  const partial=(await frame())[0];
  assert.equal((await frame())[0],partial,'no automatic progress');
  await page.click('#washExit');
  assert.ok(await page.isHidden('#start'),'there is a departure animation');
  const early=await frame();
  assert.ok(await page.isVisible('#start')&&await page.isHidden('#washStation'));
  assert.ok(early[0]===-1&&early[1]>0&&early[1]<.8,'keep partial cleaning');
  await page.evaluate(()=>soilBike());await page.click('#wash');await frame();
  assert.deepEqual(await page.locator('#washTurn button').allTextContents(),['車頭 0%','右側 0%','車尾 0%','左側 0%']);
  await page.keyboard.press('ArrowRight');await frame();assert.equal(await page.evaluate(()=>washAngle()),0);
  const gun=async id=>{
   await page.click(id);
   assert.match(await page.locator('#drag').evaluate(e=>getComputedStyle(e).cursor),/svg/);
   assert.equal(await page.getAttribute(id,'aria-pressed'),'true')
  };
  // 直接打泡沫，換風槍不能代替沖水。
  await gun('#foamGun');assert.ok(await page.evaluate(()=>washTap()));
  await move(0,.7);await page.mouse.down();await frame();await page.waitForFunction(()=>washSound());
  await page.mouse.up();await frame();
  const foam=await page.innerText('#washSoap');assert.doesNotMatch(foam,/^泡沫 0%$/);
  await gun('#airGun');await move(0,.7);await page.mouse.down();await frame();await page.mouse.up();
  assert.equal(await page.innerText('#washSoap'),foam);
  await page.click('#rewash');assert.equal((await frame())[0],0);
  assert.equal(await page.innerText('#washSoap'),'泡沫 0%');
  await gun('#waterGun');await sweep();assert.ok((await frame())[0]<.65,'one quick sweep does not finish a face');
  await page.click('#rewash');await frame();
  const faces=['#washRight','#washRear','#washLeft','#washFront'];
  for(const [i,id] of faces.entries()){
   await page.click(id);await frame();
   assert.equal(await page.evaluate(()=>washAngle()),i*Math.PI/2);
   if(i===0){
    await gun('#foamGun');await page.evaluate(()=>sprayFace(1.2));
    assert.match(await page.innerText('#washStatus'),/水槍/)
   }
   await gun('#waterGun');await page.evaluate(()=>sprayFace(3.5));await frame();
   assert.match(await page.innerText(id),/75%/);
   assert.match(await page.innerText('#washStatus'),/空氣槍/);
   await gun('#airGun');await page.evaluate(()=>sprayFace(1.35));await frame();
   assert.match(await page.innerText(id),/100%/);
   assert.equal(await page.innerText('#washPercent'),(i+1)*25+'%');
   assert.equal(await page.evaluate(()=>washSound()),false)
  }
  assert.match(await page.innerText('#washStatus'),/清洗完成/);
  assert.equal(await page.innerText('#washDirt'),'髒污 0%');
  await page.click('#lube');await frame();
  const spots=page.locator('#carePoints .target');
  const target=async j=>{
   const b=await spots.nth(j).boundingBox();
   return [b.x+b.width/2,b.y+b.height/2]
  };
  await page.mouse.click(...await target(0));await frame();
  assert.equal(await page.innerText('#lube small'),'0/2','a click cannot auto-complete care');
  await move(0,.7);await page.mouse.down();await frame();await page.mouse.up();
  assert.equal(await page.innerText('#lube small'),'0/2','missing both points');
  // Drag directly from the rack, release partway, then switch tools and resume.
  const oil=await page.locator('#lube').boundingBox();
  await page.mouse.move(oil.x+16,oil.y+10);await page.mouse.down();
  await page.mouse.move(...await target(1));
  await page.evaluate(()=>washFrame(7));
  await page.mouse.up();await frame();
  const partialDose=await spots.nth(1).innerText();
  assert.match(partialDose,/ [1-9][0-9]?%/);
  await page.click('#washLeft');await frame();
  for(const id of ['#lube','#rust']){
   await page.click(id);await frame();
   if(id==='#lube')assert.equal(await spots.nth(1).innerText(),partialDose);
   for(let j=0;j<2;j++){
    await page.mouse.move(...await target(j));await page.mouse.down();
    await page.waitForFunction(()=>washSound(),null,{timeout:5000});
    assert.equal((await frame())[2],id==='#lube'?132:260,'spray and on-target particles');
    await page.mouse.up();await frame();
    assert.equal(await page.evaluate(()=>washSound()),false);
    assert.equal(await page.locator(id+' small').innerText(),(j+1)+'/2')
   }
  }
  assert.equal(await page.innerText('#washDirt'),'髒污 0%');
  await page.click('#washExit');assert.deepEqual(await frame(),[-1,0,58,true]);
  await page.click('#wash');await frame();assert.equal(await page.innerText('#lube small'),'2/2');
  await page.click('#washExit');await frame();
  await page.evaluate(()=>washDepart());await page.click('#wash');await frame();
  assert.equal(await page.innerText('#lube small'),'0/2','a new ride resets service marks');
  await page.evaluate(()=>selectBike(5));assert.equal((await page.evaluate(()=>garageState()))[0],-1);
  await page.click('#wash');await frame();await page.click('#lube');await frame();
  assert.match(await page.innerText('#carePoints'),/側柱樞軸/);assert.equal(await page.innerText('#lube small'),'0/2');
  await page.keyboard.press('Escape');await frame();
  await page.click('#cockpit');await page.waitForFunction(()=>!garageState()[3]);
  await page.click('#wash');await frame();await page.keyboard.press('Escape');
  assert.equal((await frame())[0],-1);
  const points=await page.evaluate(()=>{
   const audit=[];
   for(let i=0;i<16;i++){
    selectBike(i);document.getElementById('wash').click();washFrame();
    const labels=[];
    for(const id of ['lube','rust']){
     document.getElementById(id).click();washFrame();
     for(const el of document.getElementById('carePoints').children){
      const b=el.getBoundingClientRect();
      if(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)!==document.getElementById('drag'))throw Error('unreachable '+i+' '+el.innerText);
      labels.push(el.innerText.split(' ')[0])
     }
    }
    audit.push(labels);document.getElementById('washExit').click();washFrame()
   }
   return audit
  });
  const pivots=['離合器','左腳踏','左腳踏','離合器','側柱','離合器','側柱','側柱','離合器','側柱','離合器','左腳踏','側柱','離合器','側柱','左腳踏'];
  points.forEach(([pivot,drive,fork,peg],i)=>{
   assert.ok(pivot.startsWith(pivots[i]));
   assert.match(drive,i===5?/側柱/:i===8?/齒輪油/:/鏈條/);
   assert.match(fork,i===5?/上三角台/:/下三角台/);assert.match(peg,/腳踏座/)
  });
  assert.deepEqual(errors,[]);
  console.log('Passed exhaust, free equipment, timed washes, rewash, four faces, two services, sound, cursors, interrupted wash and return');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
