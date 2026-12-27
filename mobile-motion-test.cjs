// Exercise a phone that reports gravity but no orientation angles. Use normal
// controls to start the bike and let the game's own physics steer it.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.probe=()=>({tilt:tiltSteering.value(),active:tiltSteering.active,steer:p.steer,
  fork:p.forkTurn,bars:model.steer.rotation.y,weight:p.weight,standing:p.standing,rise:p.stand,seat:p.awaitSeat,
  skills:record.practice,started,elapsed,x:p.x,z:p.z,heading:p.heading,turned:turnedScreen,mode});
 window.replayCheckpoint=(index=2)=>{pauseRide();check=plan.targets.length;retryLesson(index);if(index===2)resetState(p.s,true)};
 window.lessonDirections=()=>[2,4,6,7,8,11].flatMap(i=>lessonBriefing(i).map(touchInstruction)).join(' ');
 window.rotate=angle=>{
  Object.defineProperty(screen.orientation,'angle',{configurable:true,value:angle});
  screen.orientation.dispatchEvent(new Event('change'))
 };
 window.rotate(90);
 window.calls=0;
 Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
 Object.defineProperty(window,'DeviceMotionEvent',{value:{requestPermission:async()=>{
  calls++;
  window.dispatchEvent(new Event('blur'));
  return 'granted'
 }}});
 window.heave=async direction=>{
  const start=performance.now();
  window.pulse=()=>direction*2.4*Math.sin(2*Math.PI*Math.min(1,(performance.now()-start)/560));
  await new Promise(r=>setTimeout(r,720));
  window.pulse=null
 };
 // Ride eight alternating bends with wrist arc, pitch changes and no intended stance change.
 window.carve=async side=>{
  clearInterval(window.stream);
  const start=performance.now(),{x,z,standing}=p;
  const stats={minTurn:0,maxTurn:0,minWeight:0,maxWeight:0,flips:0,minSpeed:p.v,maxSpeed:p.v};
  for(;;){
   const phase=(performance.now()-start)/620;
   if(phase>=8)break;
   const roll=4+17*Math.cos(Math.PI*phase),pitch=18*Math.sin(Math.PI*phase);
   const a=roll*Math.PI/180,b=pitch*Math.PI/180;
   const r=9.81+(Math.floor(phase)%2?-1:1)*2.2*Math.sin(2*Math.PI*phase);
   const gravity={x:side*r*Math.cos(a)*Math.sin(b),y:side*r*Math.sin(a),z:r*Math.cos(a)*Math.cos(b)};
   if(side<0)dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:side*roll,gamma:-side*pitch}));
   dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:gravity}));
   if(p.standing!==standing)stats.flips++;
   stats.minSpeed=Math.min(stats.minSpeed,p.v);stats.maxSpeed=Math.max(stats.maxSpeed,p.v);
   stats.minTurn=Math.min(stats.minTurn,p.steer);stats.maxTurn=Math.max(stats.maxTurn,p.steer);
   stats.minWeight=Math.min(stats.minWeight,p.weight);stats.maxWeight=Math.max(stats.maxWeight,p.weight);
   await new Promise(r=>setTimeout(r,16))
  }
  lean(4*side);
  return {...stats,standing,metres:Math.hypot(p.x-x,p.z-z),mode}
 };
 window.lean=(angle,sign=1,frozen=false,pitch=0)=>{
  clearInterval(window.stream);
  const tick=()=>{
   if(frozen)window.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:0,gamma:0}));
   const a=angle*Math.PI/180;
   const r=sign*(9.81+(window.pulse?.()||0)),b=pitch*Math.PI/180;
   const gravity={x:r*Math.cos(a)*Math.sin(b),y:r*Math.sin(a),z:r*Math.cos(a)*Math.cos(b)};
   window.dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:gravity}))
  };
  tick();window.stream=setInterval(tick,32)
 }
}
phoneTest(install,async(page,send)=>{
 const wait=condition=>page.waitForFunction(condition,null,{timeout:5500});
 const toggle=page.locator('#tiltToggle');
 const tap=selector=>page.tap(selector,{timeout:6500});
 const point=async(key,id)=>{
  const box=await page.locator('[data-control="'+key+'"]').boundingBox();
  return {id,x:box.x+box.width/2,y:box.y+(key==='ArrowUp'?10:box.height/2)}
 };
 await page.waitForSelector('#introSkip');await tap('#introSkip');
 await tap('#start');await page.waitForSelector('#steeringChoice[open]');
 assert.equal(await page.isVisible('#countdown'),false);
 assert.equal(await page.evaluate(()=>calls),0);
 await tap('#chooseTilt');
 assert.match(await page.innerText('#steeringStatus'),/校正/);
 await page.evaluate(()=>lean(4));await wait(()=>probe().active);
 assert.equal(await page.evaluate(()=>calls),1);
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.innerText('#introText'),/向左、向右.*上緣前推/);
 await tap('#introNext');
 assert.equal(await page.locator('.drive.turn:visible').count(),0);
 assert.equal(await page.locator('#tiltQuick,#tiltReadout,#padMore').count(),0);
 assert.equal(await page.locator('.padExtra button:visible').count(),6);
 const hints=await page.evaluate(()=>lessonDirections());
 assert.match(hints,/向右傾斜/);assert.doesNotMatch(hints,/\[左轉\]|\[右轉\]|轉向鍵|方向鍵/);
 // Reopen the lesson prompt with its three-second countdown. A tilt while
 // switching apps must still be interpreted against the first 4° reading.
 const interrupt=async()=>{
  await page.evaluate(()=>{dispatchEvent(new Event('blur'));lean(19);dispatchEvent(new Event('focus'));rotate(90)});
  await page.waitForTimeout(480);
  assert.ok(await page.evaluate(()=>probe().tilt>.4))
 };
 const neutral=async()=>{
  await page.evaluate(()=>lean(4));
  await wait(()=>probe().mode==='ride'&&probe().active&&probe().tilt===0&&Math.abs(probe().steer)<.01)
 };
 await neutral();
 const still=()=>page.evaluate(()=>{const {started,elapsed,x,z,heading}=probe();return {started,elapsed,x,z,heading}});
 const origin=await still();
 assert.ok(!origin.started&&!origin.elapsed);
 await page.evaluate(()=>lean(-16));
 await wait(()=>probe().fork<-.2&&probe().skills.turns?.[-1]);
 const bars=await page.evaluate(()=>probe().bars);
 await page.evaluate(()=>lean(24));
 await wait(()=>probe().fork>.2&&probe().skills.turns?.[1]);
 assert.ok(await page.evaluate(left=>Math.abs(probe().bars-left)>.3,bars));
 await neutral();await wait(()=>probe().skills.steering);
 await page.evaluate(()=>lean(4,1,false,-20));
 await wait(()=>probe().weight<-.55&&probe().skills.leans?.[-1]);
 await page.evaluate(()=>lean(4,1,false,20));
 await wait(()=>probe().weight>.55&&probe().skills.leans?.[1]);
 await neutral();await wait(()=>probe().skills.balance);
 assert.ok(!await page.evaluate(()=>probe().standing));
 await page.evaluate(()=>lean(18));await wait(()=>probe().steer>.3);
 await page.evaluate(()=>heave(1));await wait(()=>probe().rise>.8);
 await page.evaluate(()=>heave(1));assert.ok(await page.evaluate(()=>probe().standing));
 await page.evaluate(()=>heave(-1));await wait(()=>!probe().standing&&probe().rise<.08);
 await neutral();
 assert.deepEqual(await still(),origin);
 console.log('PASS: left and right 3D handlebar movement, pitch and lift/lower without starting, turning the bike or advancing time');
 await page.evaluate(()=>replayCheckpoint(1));
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.innerText('#introText'),/往上舉[\s\S]*放下手機/);
 await page.evaluate(()=>heave(1));
 assert.ok(!await page.evaluate(()=>probe().standing));
 await tap('#introNext');await neutral();
 await page.evaluate(()=>heave(1));await wait(()=>probe().seat);
 await page.evaluate(()=>heave(-1));await wait(()=>probe().skills.stand&&!probe().standing);
 console.log('PASS: paused gesture ignored, tutorial stand, hold for one second and sit while riding');
 for(const side of [1,-1]){
  await page.evaluate(side=>{replayCheckpoint(1);rotate(side===1?90:270);lean(4*side)},side);
  await page.waitForSelector('#introGuide.briefing[open]');
  await wait(()=>probe().active&&probe().tilt===0);
  await tap('#introNext');await wait(()=>probe().mode==='ride');
  // Keep light throttle throughout, including while raising the phone.
  const gas=await page.locator('#padGas').boundingBox();
  await send('Start',{id:1,x:gas.x+gas.width/2,y:gas.y+gas.height/2-6-.13*(gas.height/2-20)});
  if(side<0){await page.evaluate(()=>heave(1));await wait(()=>probe().rise>.8)}
  const result=await page.evaluate(side=>carve(side),side);
  await send('End');
  console.log('Eight bends (landscape '+(side===1?90:270)+')',result);
  assert.equal(result.mode,'ride');assert.ok(result.metres>8&&result.minSpeed>1.5);
  assert.equal(result.standing,side<0);assert.equal(result.flips,0);
  assert.ok(result.minTurn<-.22&&result.maxTurn>.22&&result.minWeight<-.25&&result.maxWeight>.25)
 }
 await page.evaluate(()=>{replayCheckpoint();rotate(90);lean(4)});
 await page.waitForSelector('#introGuide.briefing[open]');
 await interrupt();await tap('#introNext');await page.waitForSelector('#countdown.lessonResume');await neutral();
 await page.waitForSelector('#countdown',{state:'hidden'});
 await tap('#pause');assert.equal(await page.getAttribute('#tiltToggle','aria-checked'),'true');
 await interrupt();
 assert.ok(await page.isVisible('#tiltMeter'));
 assert.ok(await page.evaluate(()=>parseFloat(document.getElementById('tiltMeter').style.getPropertyValue('--offset'))>10));
 await tap('#accept');await neutral();
 await tap('#miniOpen');await page.waitForSelector('#atlas[open]');await interrupt();
 await tap('#atlasExit');await neutral();
 await tap('#rideFly');await page.waitForSelector('#loader',{state:'hidden'});
 await interrupt();await tap('#airBack');await neutral();
 console.log('PASS: original neutral after briefing countdown, pause, map, flight and app focus');
 await tap('#padStart');await page.waitForSelector('#padCare');
 await send('Start',await point('Space',1),await point('ShiftLeft',2));
 await wait(()=>document.getElementById('gear').textContent==='1');
 await send('End');await send('Start',await point('ArrowUp',1));
 await wait(()=>Number(document.getElementById('km').textContent)>2);
 await page.evaluate(()=>{window.entry=probe().heading;lean(21)});
 await wait(()=>probe().steer>.35&&Math.abs(probe().heading-entry)>.01);
 await page.evaluate(()=>lean(-21));await wait(()=>probe().steer<-.35);
 await send('End');await neutral();
 console.log('PASS: pre-ride permission prompt, motion-only steering and actual heading change in first gear');
 await page.evaluate(()=>clearInterval(stream));
 await wait(()=>!probe().active&&probe().tilt===0);
 await tap('#pause');await wait(()=>document.getElementById('tiltState').textContent==='等訊號');
 await page.evaluate(()=>lean(4));await wait(()=>probe().active);
 for(const route of [0,4]){
  if(route!==0)await tap('#pause');
  await tap('#pauseHome');await tap('#confirmOK');
  await tap('#routeSelect');await tap('[data-route="'+route+'"]');await tap('#lockRoute');
  await page.evaluate(()=>lean(19));
  await tap('#start');await page.waitForFunction(()=>probe().mode==='ride');
  assert.ok(await page.evaluate(()=>probe().tilt>.4));
  await neutral();await tap('#pause');await interrupt();await tap('#accept');await neutral()
 }
 console.log('PASS: remembered neutral across garage, timed and free rides');
 await tap('#pause');await tap('#tiltToggle');assert.equal(await toggle.getAttribute('aria-checked'),'false');
 assert.equal(await page.isVisible('#tiltMeter'),false);await tap('#accept');
 assert.equal(await page.locator('.drive.turn:visible').count(),2);
 await page.evaluate(()=>{clearInterval(stream);rotate(0)});
 await page.setViewportSize({width:390,height:844});await wait(()=>probe().turned);
 await tap('#pause');await tap('#tiltToggle');await page.evaluate(()=>lean(0,-1,true));await wait(()=>probe().active);
 await page.evaluate(()=>lean(21,-1,true));await wait(()=>probe().tilt>.6);
 await page.evaluate(()=>lean(-21,-1,true));await wait(()=>probe().tilt<-.6);
 // A live orientation event can supply both angles. Do not drop acceleration in that path.
 await page.evaluate(()=>lean(0,-1,true));await wait(()=>probe().tilt===0);
 await tap('#accept');await wait(()=>probe().mode==='ride');
 await page.evaluate(()=>heave(1));await wait(()=>probe().standing);
 await tap('#padStand');await wait(()=>!probe().standing);
 await tap('#pause');
 console.log('PASS: lift with fused orientation and negative gravity, manual sit override');
 await tap('#tiltToggle');assert.equal(await page.evaluate(()=>probe().tilt),0);
 await tap('#accept');
 await page.evaluate(()=>clearInterval(stream));
 console.log('PASS: signal loss, recovery, portrait lock, reversed gravity polarity and frozen angles')
}).catch(e=>{console.error(e);process.exitCode=1});
