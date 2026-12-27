// Exercise a phone that reports gravity but no orientation angles. Use normal
// controls to start the bike and let the game's own physics steer it.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.probe=()=>({tilt:tiltSteering.value(),active:tiltSteering.active,steer:p.steer,
  heading:p.heading,turned:turnedScreen,mode});
 window.replayCheckpoint=()=>{pauseRide();check=plan.targets.length;retryLesson(2);resetState(p.s,true)};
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
 window.lean=(angle,sign=1,frozen=false)=>{
  clearInterval(window.stream);
  const tick=()=>{
   if(frozen)window.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:0,gamma:0}));
   const a=angle*Math.PI/180;
   const gravity={x:0,y:sign*9.81*Math.sin(a),z:sign*9.81*Math.cos(a)};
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
 await page.waitForSelector('#introGuide.briefing[open]');await tap('#introNext');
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
 await page.evaluate(()=>replayCheckpoint());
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
 await tap('#tiltToggle');assert.equal(await page.evaluate(()=>probe().tilt),0);
 await tap('#accept');
 await page.evaluate(()=>clearInterval(stream));
 console.log('PASS: signal loss, recovery, portrait lock, reversed gravity polarity and frozen angles')
}).catch(e=>{console.error(e);process.exitCode=1});
