// Exercise a phone that reports gravity but no orientation angles. Use normal
// controls to start the bike and let the game's own physics steer it.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
 window.dispatchEvent(new Event('pageshow'));
 window.riderScreen=()=>{
  const rect=$('scene').getBoundingClientRect(),hud=$('hud').getBoundingClientRect();
  const gl=renderer.getContext(),viewport=gl.getParameter(gl.VIEWPORT);
  return {size:[innerWidth,innerHeight],aspect:camera.aspect,installed:document.documentElement.classList.contains('installedGame'),
   canvas:[rect.left,rect.top,rect.width,rect.height],hud:[hud.left,hud.top,hud.width,hud.height],
   viewport:Array.from(viewport),buffer:[$('scene').width,$('scene').height],
   drawn:[lensBuffer.viewport.z,lensBuffer.viewport.w],yaw:rideLook.yaw,pitch:rideLook.pitch,radius:rideLook.radius,firstView,
   orbit:atan2(chasePivot.x-camera.position.x,camera.position.z-chasePivot.z),flightYaw:flight.yaw}
 };
 window.probe=()=>({tilt:tiltSteering.value(),balance:tiltSteering.balance(),active:tiltSteering.active,steer:p.steer,
  fork:p.forkTurn,bars:model.steer.rotation.y,weight:p.weight,standing:p.standing,rise:p.stand,seat:p.awaitSeat,
  skills:record.practice,started,elapsed,x:p.x,z:p.z,heading:p.heading,turned:turnedScreen,mode});
 window.thirdGearFall=()=>{p.gear=3;p.neutral=false;tipOver('三檔倒車',1,'front',.6)};
 window.replayCheckpoint=(index=2)=>{pauseRide();check=plan.targets.length;retryLesson(index);if(index===2)resetState(p.s,true)};
 window.practiceStanding=()=>window.replayCheckpoint(standLesson);
 window.humpLayout=()=>{
  const {strips,logs}=practiceMarkers,area=record.station,pose=new T.Matrix4();
  return {count:strips.count,logs:logs.count,distances:area.bands.map(({m,a},i)=>{
   strips.getMatrixAt(i,pose);
   if(hypot(pose.elements[12]-a.x,pose.elements[14]-a.z)>.001)throw Error('Misplaced speed hump '+i);
   return Math.round(m-area.from)
  })}
 };
 window.lessonDirections=()=>['按 ← 左轉','按 → 右轉'].map(touchInstruction).join(' ');
 window.rotate=angle=>{
  Object.defineProperty(screen.orientation,'angle',{configurable:true,value:angle});
  screen.orientation.dispatchEvent(new Event('change'))
 };
 // Start a new physical grip between the two independent steering runs.
 window.changeGrip=angle=>{rideDisplay.park();rotate(angle);rideDisplay.start()};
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
  return {...stats,standing,metres:Math.hypot(p.x-x,p.z-z),mode,off:p.nav.dist,fall:!!p.fall,stun:p.stun}
 };
 window.lean=(angle,sign=1,frozen=false,pitch=0)=>{
  clearInterval(window.stream);
  const tick=()=>{
   if(frozen)window.dispatchEvent(Object.assign(new Event('deviceorientation'),{
    beta:frozen===true?0:frozen+.18*Math.sin(performance.now()/110),gamma:0
   }));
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
  return {id,x:box.x+box.width/2,y:box.y+(key==='ArrowUp'?10:key==='Space'?box.height-10:box.height/2)}
 };
 await page.waitForSelector('#introSkip');await tap('#introSkip');
 await tap('#start');await page.waitForSelector('#steeringChoice[open]');
 assert.equal(await page.isVisible('#countdown'),false);
 assert.equal(await page.evaluate(()=>calls),0);
 await tap('#chooseTilt');
 assert.match(await page.innerText('#steeringStatus'),/校正/);
 assert.deepEqual(await page.locator('#tiltTrial button:visible').allInnerTexts(),['恢復預設','重新取中','下一步']);
 assert.equal(await page.isVisible('#chooseArrows'),false);
 await tap('#trialCancel');
 assert.ok(await page.isVisible('#chooseArrows'));
 assert.equal(await page.isVisible('#countdown'),false);
 await tap('#chooseTilt');
 const turn=async angle=>page.evaluate(a=>lean(a),angle);
 const pitch=async (angle,weight)=>page.evaluate(([a,w])=>lean(a,1,false,w),[angle,weight]);
 const steerStep=async (center,zero=0,move=pitch)=>{
  await move(center-16,zero);await page.waitForSelector('#tryLeft.done',{timeout:4500});
  assert.ok(await page.isDisabled('#trialOK'));
  await move(center+16,zero);await page.waitForSelector('#tryRight.done',{timeout:4500});
  assert.ok(await page.isDisabled('#trialOK'));
  await move(center,zero);await page.waitForTimeout(460);
  assert.ok(await page.isDisabled('#trialOK'),'steering alone cannot complete calibration');
  await page.waitForSelector('#trialNext:enabled',{timeout:4500});
  await tap('#trialNext');await page.waitForSelector('#pitchTrack.live',{timeout:4500});
 };
 const trial=async (center,zero=0,move=pitch,action='')=>{
  await steerStep(center,zero,move);
  // This fixture uses an explicitly selected flat grip.
  if(action==='center'||(await page.innerText('#steeringStatus')).includes('拿起手機')){
   await tap('#trialReset');await page.waitForSelector('#pitchTrack.live',{timeout:4500})
  }
  if(action==='gain')await page.fill('#pitchGain','115');
  if(action==='defaults')await tap('#trialDefaults');
  await move(center,zero-18);await page.waitForSelector('#tryFront.done',{timeout:4000});
  assert.ok(await page.isDisabled('#trialOK'));
  await move(center,zero+18);await page.waitForSelector('#tryBack.done',{timeout:4000});
  assert.ok(await page.isDisabled('#trialOK'));
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/gyro-pitch.png',scale:'css'});
  await move(center,zero);await page.waitForSelector('#trialOK:enabled',{timeout:4000});
  assert.ok(await page.isVisible('#steeringChoice'));
  await tap('#trialOK');await page.waitForSelector('#steeringChoice',{state:'hidden'})
 };
 await turn(12);await page.waitForTimeout(360);await turn(4);await page.waitForTimeout(400);
 assert.ok(await page.isDisabled('#trialOK'));
 await page.waitForSelector('#trialTrack.live');
 assert.ok(await page.isDisabled('#trialOK'));
 const defaults=async()=>{
  await tap('#trialDefaults');
  assert.ok(await page.isVisible('#trialTrack.live'));
  assert.ok(await page.isEnabled('#trialDefaults'));
  assert.ok(await page.isDisabled('#trialOK'));
  assert.equal(await page.inputValue('#tiltGain'),'100');
  assert.equal(await page.innerText('#tiltPercent'),'100%')
 };
 // 兩軸已是 100% 時仍能撤銷誤取中，且手機不動就立刻看得到左轉。
 assert.ok(await page.isEnabled('#trialDefaults'));
 await turn(-16);await tap('#trialReset');await page.waitForSelector('#trialTrack.live',{timeout:4000});
 await wait(()=>probe().tilt===0);
 await defaults();
 assert.ok(await page.evaluate(()=>probe().tilt<-.5&&parseFloat(document.getElementById('trialTrack').style.getPropertyValue('--testX'))<0));
 await page.waitForTimeout(950);
 assert.ok(await page.evaluate(()=>probe().tilt<-.5),'a sustained tilt must not become neutral again');
 await turn(0);await wait(()=>probe().tilt===0);
 await turn(16);await wait(()=>probe().tilt>.5);
 console.log('PASS: an accidental left-tilt recenter can be undone even at 100% sensitivity');
 await page.fill('#tiltGain','125');
 await turn(-12);await page.waitForSelector('#tryLeft.done',{timeout:4500});
 await turn(4);await page.waitForTimeout(350);
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/gyro-calibration.png',scale:'css'});
 await defaults();
 assert.equal(await page.locator('.tiltChecks .done').count(),0);
 await turn(4);await tap('#trialReset');await page.waitForSelector('#trialTrack.live',{timeout:4000});
 await trial(4);await wait(()=>probe().active);
 assert.equal(await page.evaluate(()=>calls),2);
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.innerText('#introText'),/向左傾斜/);
 assert.deepEqual(await page.locator('#introText .tiltCue').allTextContents(),['向左傾斜','向右傾斜']);
 assert.equal(await page.locator('#lessonSpots rect').count(),0);
 assert.ok(await page.locator('#introCopy').evaluate(el=>el.scrollHeight<=el.clientHeight+2));
 await tap('#introNext');
 assert.equal(await page.locator('.drive.turn:visible').count(),0);
 assert.equal(await page.locator('#tiltQuick,#tiltReadout,#padMore').count(),0);
 assert.equal(await page.locator('.padExtra button:visible').count(),4);
 assert.ok(await page.isVisible('#padStand'));
 assert.equal(await page.isVisible('#padLean'),false);
 const stance=await page.locator('#padStand').boundingBox();
 assert.ok(stance.x<220&&stance.height>=44&&stance.width>=60);
 const position=async key=>page.locator('[data-control="'+key+'"]').boundingBox();
 for(const [boot,light] of [['KeyA','KeyZ'],['KeyD','KeyX']]){
  const leg=await position(boot),signal=await position(light);
  assert.ok(leg.x<220&&signal.y+signal.height<=leg.y&&Math.abs(leg.x-signal.x)<1)
 }
 const hints=await page.evaluate(()=>lessonDirections());
 assert.match(hints,/向右傾斜/);assert.doesNotMatch(hints,/\[左轉\]|\[右轉\]|轉向鍵|方向鍵/);
 // Reopen the demonstration and resume immediately. A tilt while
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
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
 await page.evaluate(()=>lean(24));await page.waitForTimeout(500);
 assert.ok(await page.evaluate(()=>probe().mode==='ride'&&probe().active));
 await page.setViewportSize({width:844,height:390});await page.waitForSelector('#turnPrompt',{state:'detached'});
 await neutral();
 const screenCheck=async()=>{
  const r=await page.evaluate(()=>riderScreen());
  assert.ok(r.installed);
  assert.deepEqual(r.canvas,r.hud);assert.deepEqual(r.canvas,[0,0,page.viewportSize().width,page.viewportSize().height]);
  assert.deepEqual(r.viewport,[0,0,...r.buffer]);
  assert.ok(Math.abs(r.aspect-r.size[0]/r.size[1])<.001);
  assert.ok(r.drawn[0]>=r.size[0]*1.2&&r.drawn[1]>=r.size[1]*1.2);
  console.log('Standalone canvas and HUD',r.canvas,'scene',r.drawn,'output',r.buffer)
 };
 await screenCheck();
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/gyro-hud.png',scale:'css'});
 await wait(()=>riderScreen().firstView);
 await send('Start',{id:1,x:408,y:182});
 await send('Move',{id:1,x:490,y:225});await wait(()=>Math.abs(riderScreen().yaw)>.2);
 await send('End');
 await wait(()=>Math.abs(riderScreen().yaw)<.005&&Math.abs(riderScreen().pitch)<.005);
 await tap('#pov');await wait(()=>!riderScreen().firstView);
 // Four separate swipes must cross a full revolution. Check the actual camera position as well as the input.
 const getView=()=>page.evaluate(()=>riderScreen());
 const startView=await getView(),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
 for(let i=1;i<=4;i++){
  await send('Start',{id:1,x:300,y:174});
  await send('Move',{id:1,x:518,y:i===1?214:174});
  await send(i===2?'Cancel':'End');
  if(i===3)await page.evaluate(()=>dispatchEvent(new Event('resize')));
  await page.waitForTimeout(520);
  const view=await getView(),expected=218*.008*i;
  assert.ok(!view.firstView&&Math.abs(wrap(view.yaw-expected))<.05&&Math.abs(view.pitch-.2)<.02,'persistent orbit after swipe '+i);
  assert.ok(Math.abs(wrap(view.orbit-startView.orbit-expected))<.06,'camera position after swipe '+i)
 }
 const pair=span=>[{id:1,x:418-span,y:193},{id:2,x:418+span,y:193}];
 await send('Start',...pair(42));await send('Move',...pair(76));await send('End');
 await wait(()=>riderScreen().radius<5);
 await page.waitForTimeout(400);
 const pinched=await getView();
 assert.ok(Math.abs(wrap(pinched.yaw-4*218*.008))<.02&&Math.abs(pinched.pitch-.2)<.02);
 for(let i=0;i<2;i++){await send('Start',{id:1,x:416,y:195});await send('End')}
 await wait(()=>{const v=riderScreen();return !v.firstView&&v.yaw===0&&v.pitch===0&&Math.abs(v.radius-6.95)<.01});
 console.log('PASS: first-person return, 360° orbit over four swipes, cancel, resize, pinch and double-tap reset');
 await tap('#pov');await wait(()=>riderScreen().firstView);
 const [spike,confirmed]=await page.evaluate(()=>{
  lean(4);
  dispatchEvent(Object.assign(new Event('deviceorientation'),{beta:23,gamma:0}));
  const before=probe().tilt;
  lean(23);
  return [before,probe().tilt]
 });
 assert.equal(spike,0,'one spurious orientation sample must not deflect the bars');
 assert.ok(confirmed>.6,'confirmed turn should apply on the matching motion event');
 await neutral();
 await page.evaluate(()=>lean(4,1,14));
 await page.waitForTimeout(650);
 assert.ok(await page.evaluate(()=>probe().tilt===0&&Math.abs(probe().fork)<.01));
 await page.evaluate(()=>lean(20,1,20));await page.waitForTimeout(850);
 assert.ok(await page.evaluate(()=>probe().tilt>.5&&probe().fork>.15));
 await page.evaluate(()=>lean(4,1,4));await neutral();
 console.log('PASS: noisy orientation drift, sustained turn and recenter');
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
 await pitch(4,-14);await wait(()=>probe().balance<-.47);
 const forward=await page.evaluate(()=>-probe().balance);
 await pitch(4,14);await wait(()=>probe().balance>.53);
 const backward=await page.evaluate(()=>probe().balance);
 assert.ok(backward>forward+.02&&backward<forward+.09,'small extra rearward response at the same angle');
 await page.evaluate(()=>lean(4,1,false,-20));
 await wait(()=>probe().weight<-.55&&!probe().skills.leans);
 await page.evaluate(()=>lean(4,1,false,20));
 await wait(()=>probe().weight>.55&&!probe().skills.leans);
 await neutral();await wait(()=>probe().balance===0);
 assert.ok(!await page.evaluate(()=>probe().standing));
 await page.evaluate(()=>lean(18));await wait(()=>probe().steer>.3);
 await page.evaluate(()=>heave(1));assert.ok(!await page.evaluate(()=>probe().standing));
 await tap('#padStand');await wait(()=>probe().rise>.8);
 assert.equal(await page.innerText('#padStand'),'坐下');
 await page.evaluate(()=>heave(-1));assert.ok(await page.evaluate(()=>probe().standing));
 await tap('#padStand');await wait(()=>!probe().standing&&probe().rise<.08);
 await neutral();
 assert.deepEqual(await still(),origin);
 console.log('PASS: left and right 3D handlebar movement, pitch and posture button without starting, turning the bike or advancing time');
 await page.evaluate(()=>practiceStanding());
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.innerText('#introText'),/站立/);
 assert.deepEqual(await page.evaluate(()=>humpLayout()),{count:5,logs:3,distances:[12,17,22,27,32]});
 await page.evaluate(()=>heave(1));
 assert.ok(!await page.evaluate(()=>probe().standing));
 await tap('#introNext');await neutral();
 // 站姿吸震練習要實際站著騎過減速丘，滑行會在到達前停住。
 await tap('#padStand');
 const throttle=await page.locator('#padGas').boundingBox();
 await send('Start',{id:1,x:throttle.x+throttle.width/2,y:throttle.y+throttle.height/2-6-.28*(throttle.height/2-20)});
 try{await page.waitForFunction(()=>probe().seat,null,{timeout:22000})}
 finally{await send('End')}
 await tap('#padStand');await wait(()=>probe().skills.stand&&!probe().standing);
 console.log('PASS: paused gesture ignored, ride over speed strips standing and sit again');
 for(const side of [1,-1]){
  await page.evaluate(side=>{replayCheckpoint(1);changeGrip(side===1?90:270);lean(4*side)},side);
  await page.waitForSelector('#introGuide.briefing[open]');
  await wait(()=>probe().active&&probe().tilt===0);
  await tap('#introNext');await wait(()=>probe().mode==='ride');
  // Keep the right thumb on the throttle while the other hand changes stance.
  const gas=await page.locator('#padGas').boundingBox();
  await send('Start',{id:1,x:gas.x+gas.width/2,y:gas.y+gas.height/2-6-.13*(gas.height/2-20)});
  if(side<0){
   await send('Start',await point('KeyC',2));await send('End',await point('KeyC',2));await wait(()=>probe().rise>.8);
   assert.ok(await page.locator('#padGas.down').count())
  }
  const result=await page.evaluate(side=>carve(side),side);
  await send('End');
  console.log('Eight bends (landscape '+(side===1?90:270)+')',result);
  assert.equal(result.mode,'ride');assert.ok(result.metres>8&&result.minSpeed>1.5);
  assert.equal(result.standing,side<0);assert.equal(result.flips,0);
  assert.ok(result.minTurn<-.22&&result.maxTurn>.22&&result.minWeight<-.25&&result.maxWeight>.25)
 }
 await page.evaluate(()=>{replayCheckpoint();changeGrip(90);lean(4)});
 await page.waitForSelector('#introGuide.briefing[open]');
 await interrupt();await tap('#introNext');assert.ok(await page.isHidden('#countdown'));await neutral();
 await page.waitForSelector('#countdown',{state:'hidden'});
 await tap('#pause');assert.equal(await page.getAttribute('#tiltToggle','aria-checked'),'true');
 await tap('#tiltEdit');await turn(10);await page.waitForSelector('#trialTrack.live');
 await page.fill('#tiltGain','120');await steerStep(4);await page.fill('#pitchGain','85');await tap('#trialCancel');await turn(4);
 await wait(()=>probe().active&&probe().tilt===0);
 await tap('#tiltEdit');assert.equal(await page.inputValue('#tiltGain'),'100');assert.equal(await page.inputValue('#pitchGain'),'100');
 await page.waitForSelector('#trialTrack.live');await page.fill('#tiltGain','110');
 await trial(4,0,pitch,'gain');
 assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/tilt-gain')),'1.1');
 assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/pitch-gain')),'1.15');
 await interrupt();
 assert.ok(await page.isVisible('#tiltMeter'));
 assert.ok(await page.evaluate(()=>parseFloat(document.getElementById('tiltMeter').style.getPropertyValue('--offset'))>10));
 await tap('#accept');await neutral();
 await tap('#miniOpen');await page.waitForSelector('#atlas[open]');await interrupt();
 await tap('#atlasExit');await neutral();
 await tap('#rideFly');await page.waitForSelector('#loader',{state:'hidden'});
 const air=(await getView()).flightYaw;
 await send('Start',{id:1,x:360,y:180});await send('Move',{id:1,x:430,y:180});await send('End');
 await page.waitForTimeout(530);
 const flightAngle=(await getView()).flightYaw;
 assert.ok(Math.abs(wrap(flightAngle-air))>.06);
 await page.waitForTimeout(350);
 assert.ok(Math.abs(wrap((await getView()).flightYaw-flightAngle))<.01);
 console.log('PASS: free flight holds heading after touch release');
 await interrupt();await tap('#airBack');
 assert.equal(await page.evaluate(()=>probe().mode),'ride','one tap returns from flight after dragging');
 await neutral();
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
 await page.evaluate(()=>thirdGearFall());
 await page.waitForSelector('#recovery:not([hidden])');
 assert.equal(await page.innerText('#gear'),'3');
 await page.waitForSelector('#recovery',{state:'hidden',timeout:20000});
 await page.waitForSelector('[data-control="Space"].nextStep');
 assert.equal(await page.innerText('#gear'),'3');
 assert.equal(await page.innerText('#rpm'),'0');
 assert.match(await page.innerText('#toast'),/保留 3 檔/);
 assert.match(await page.textContent('#lessonText'),/3 檔.*離合器.*發動/);
 assert.equal(await page.locator('#ridePad .lessonCue:not(#padClutch)').count(),0);
 const toast=await page.locator('#toast').boundingBox(),left=await page.locator('.leftGrip').boundingBox(),right=await page.locator('.rightGrip').boundingBox();
 assert.ok(toast.x>=left.x+left.width&&toast.x+toast.width<=right.x);
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/gyro-recovery.png',scale:'css'});
 await send('Start',await point('Space',1));
 await page.waitForSelector('#padStart.nextStep',{timeout:3000});
 await send('Start',await point('KeyE',2));
 await page.waitForSelector('#padCare',{timeout:4000});
 assert.ok(Number(await page.innerText('#rpm'))>0);
 assert.equal(await page.innerText('#gear'),'3');
 await send('End');
 console.log('PASS: third gear retained, clutch and direct warm start on the touch HUD');
 await page.evaluate(()=>clearInterval(stream));
 await wait(()=>!probe().active&&probe().tilt===0);
 await tap('#pause');await wait(()=>document.getElementById('tiltState').textContent==='等訊號');
 await page.evaluate(()=>lean(4));await wait(()=>probe().active);
 for(const route of [0,4]){
  if(route!==0)await tap('#pause');
  await tap('#pauseHome');await tap('#confirmOK');
  await tap('#routeSelect');await tap('#twForest');await tap('[data-route="'+route+'"]');await tap('#lockRoute');
  await page.evaluate(()=>lean(19));
  await tap('#start');await page.waitForFunction(()=>probe().mode==='ride');
  assert.ok(await page.evaluate(()=>probe().tilt>.4));
  await neutral();await tap('#pause');await interrupt();await tap('#accept');await neutral()
 }
 console.log('PASS: remembered neutral across garage, timed and free rides');
 await tap('#pause');await pitch(13,12);await tap('#tiltEdit');
 await page.waitForSelector('#trialTrack.live');
 assert.equal(await page.inputValue('#tiltGain'),'110');
 assert.equal(await page.inputValue('#pitchGain'),'115');
 const saved=()=>page.evaluate(()=>['ghk/tilt-gain','ghk/pitch-gain'].map(id=>localStorage.getItem(id)));
 // Save a tilted grip first, then verify restore, cancel and confirm as separate operations.
 await tap('#trialReset');await page.waitForSelector('#trialTrack.live',{timeout:4000});
 await trial(13,12,pitch,'center');await wait(()=>probe().active&&probe().tilt===0&&probe().balance===0);
 await tap('#tiltEdit');await wait(()=>probe().active);
 await defaults();await wait(()=>probe().tilt>.37&&probe().balance===0);
 await steerStep(0,12);await tap('#trialDefaults');
 await pitch(13,12);await wait(()=>probe().tilt>.37&&probe().balance>.3);
 await tap('#trialCancel');await wait(()=>probe().active&&probe().tilt===0&&probe().balance===0);
 assert.deepEqual(await saved(),['1.1','1.15']);
 await tap('#tiltEdit');await page.waitForSelector('#trialTrack.live');
 assert.equal(await page.inputValue('#tiltGain'),'110');assert.equal(await page.inputValue('#pitchGain'),'115');
 await defaults();
 assert.deepEqual(await saved(),['1.1','1.15']);
 await trial(0,0,pitch,'defaults');assert.deepEqual(await saved(),['1','1']);await wait(()=>probe().active&&probe().tilt===0&&probe().balance===0);
 // 預設中立區 ±6°。前推 16° 達 10/16 行程，後拉 16° 達 10/15 行程。
 for(const [degrees,expected] of [[-16,-.684],[-5,0],[5,0],[16,.741]]){
  await pitch(0,degrees);await page.waitForTimeout(580);
  const v=await page.evaluate(()=>probe().balance);
  assert.ok(Math.abs(v-expected)<.012,'default pitch response '+degrees+'° = '+v)
 }
 await pitch(0,0);await wait(()=>probe().balance===0);
 await turn(-9);await page.waitForTimeout(580);
 const steer=await page.evaluate(()=>probe().tilt);
 assert.ok(Math.abs(steer+6.5/24.5)<.008,'default turn response '+steer);
 await turn(0);await wait(()=>probe().tilt===0);
 console.log('PASS: cancel retains the saved grip, restore returns to horizontal and initial pitch, confirmation saves both gains');
 await tap('#tiltToggle');assert.equal(await toggle.getAttribute('aria-checked'),'false');
 assert.equal(await page.isVisible('#tiltMeter'),false);await tap('#accept');
 assert.equal(await page.locator('.drive.turn:visible').count(),2);
 assert.equal(await page.locator('#padStand:visible,#padLean:visible').count(),2);
 await page.evaluate(()=>{clearInterval(stream);rotate(0)});
 await page.setViewportSize({width:390,height:844});await wait(()=>!probe().turned);
 await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
 await page.evaluate(()=>rotate(90));
 await page.setViewportSize({width:844,height:390});await page.waitForSelector('#turnPrompt',{state:'detached'});
 await tap('#pause');await tap('#tiltToggle');
 const reversed=(angle,weight)=>page.evaluate(([a,w])=>lean(a,-1,false,w),[angle,weight]);
 await reversed(0,0);await tap('#trialReset');await page.waitForSelector('#trialTrack.live',{timeout:4500});
 await trial(0,0,reversed);
 await page.evaluate(()=>lean(0,-1,true));await wait(()=>probe().active);
 await page.evaluate(()=>lean(21,-1,true));await wait(()=>probe().tilt>.6);
 await page.evaluate(()=>lean(-21,-1,true));await wait(()=>probe().tilt<-.6);
 // A live orientation event can supply both angles. Do not drop acceleration in that path.
 await page.evaluate(()=>lean(0,-1,true));await wait(()=>probe().tilt===0);
 await tap('#accept');await wait(()=>probe().mode==='ride');
 await tap('#padStand');await wait(()=>probe().standing);
 await page.evaluate(()=>heave(-1));assert.ok(await page.evaluate(()=>probe().standing));
 await tap('#padStand');await wait(()=>!probe().standing);
 await screenCheck();
 await tap('#pause');
 console.log('PASS: posture button independent of vertical motion, even with negative gravity');
 await tap('#tiltToggle');assert.equal(await page.evaluate(()=>probe().tilt),0);
 await tap('#accept');
 await page.evaluate(()=>clearInterval(stream));
 console.log('PASS: signal loss, recovery, portrait pause, reversed gravity polarity and frozen angles')
}).catch(e=>{console.error(e);process.exitCode=1});
