// Chrome touch emulation with synthetic device orientation. No real sensor permissions requested.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.probe=()=>({mode,gate:soundOutput.gate.gain.value,state:audio.state,blocked:soundOutput.blocked,
   tilt:tiltSteering.value(),balance:tiltSteering.balance(),active:tiltSteering.active,steer:p.steer,muted,live:shortSounds.size,
   idle:lastRide===null&&lastMotor===b.code,weather:[wind,rainGain,scrubGain].map(x=>x.gain.value)});
 window.permission='denied';
 Object.defineProperty(window,'DeviceOrientationEvent',{value:{requestPermission:async()=>window.permission}});
 window.rotate=rotation=>{
  Object.defineProperty(screen.orientation,'angle',{configurable:true,value:rotation});
  screen.orientation.dispatchEvent(new Event('change'))
 };
 window.rotate(90);
 window.sampleTilt=(beta,gamma)=>window.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}));
 window.changePage=(hide)=>window.dispatchEvent(new PageTransitionEvent(hide?'pagehide':'pageshow',{persisted:true}));
 window.hideTab=hidden=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
  document.dispatchEvent(new Event('visibilitychange'))
 };
 window.rideNoise=()=>{pressHorn('KeyQ');chime(true);startCue(true);hit('water');rainGain.gain.value=.15};
 window.startTest=()=>{started=true};
 window.addEventListener('pagehide',()=>console.log('HIDDEN GATE '+soundOutput.gate.gain.value))
}
phoneTest(install,async(page,send)=>{
 const probe=()=>page.evaluate(()=>probe());
 const idle=()=>page.waitForFunction(()=>probe().gate===1&&probe().state==='running',null,{timeout:4500});
 const off=async()=>{
  await page.waitForFunction(()=>probe().gate===0&&probe().state==='suspended',null,{timeout:5000});
  assert.equal((await probe()).live,0)
 };
 await page.waitForSelector('#introSkip');
 await page.waitForFunction(()=>outputPeak()>.001,null,{timeout:4500});
 assert.deepEqual(await page.evaluate(()=>[outputs.length,loadingPeak]),[1,0]);
 await page.tap('#introSkip');await idle();
 await page.evaluate(()=>changePage(true));await off();
 await page.evaluate(()=>changePage(false));await idle();
 await page.tap('#start');await page.tap('#chooseTilt');
 assert.match(await page.innerText('#steeringStatus'),/未允許/);
 await page.tap('#chooseArrows');await page.waitForSelector('#introGuide.briefing[open]');
 await page.tap('#introNext');
 await page.tap('#padStart');
 await page.waitForSelector('#padCare');
 await page.waitForSelector('#countdown',{state:'hidden'});
 await page.tap('#pause');
 await page.tap('#tiltToggle');assert.match(await page.innerText('#tiltHint'),/未允許/);
 await page.evaluate(()=>{permission='granted';rotate(90)});
 await page.tap('#tiltToggle');
 const sample=async(a,b)=>page.evaluate(([x,y])=>{sampleTilt(x,y);return probe().tilt},[a,b]);
 const ready=()=>page.waitForFunction(()=>probe().active,null,{timeout:2600});
 // A landscape browser exposing beta alone must offer the weight buttons.
 await page.evaluate(()=>{window.testCenter=6;window.testPitch=null;window.sensor=setInterval(()=>sampleTilt(testCenter,testPitch),32)});
 await page.waitForSelector('#trialTrack.live',{timeout:4500});
 assert.ok(await page.isHidden('#pitchGain')&&await page.isHidden('#trialOK'));
 await page.fill('#tiltGain','70');await page.tap('#trialDefaults');
 assert.equal(await page.inputValue('#tiltGain'),'100');
 async function turnStep(center){
  for(const [angle,selector] of [[-10,'#tryLeft.done'],[22,'#tryRight.done'],[center,'#trialNext:enabled']]){
   await page.evaluate(a=>window.testCenter=a,angle);await page.waitForSelector(selector,{timeout:4500})
  }
  await page.tap('#trialNext')
 }
 await turnStep(0);await page.waitForSelector('#pitchFallback',{timeout:4500});
 assert.ok(await page.isHidden('#pitchGain'));await page.waitForSelector('#trialOK:enabled');
 await page.evaluate(()=>{window.testPitch=35;sampleTilt(0,35)});
 assert.ok(await page.isDisabled('#trialOK'));
 await page.waitForSelector('#pitchTrack.live',{timeout:4500});
 assert.ok(await page.isVisible('#pitchGain'));
 await page.evaluate(()=>{sampleTilt(-12,35);sampleTilt(23,35);sampleTilt(0,35)});
 assert.equal(await page.locator('#pitchChecks .done').count(),0);
 // Direction-only data with a normal 35° viewing angle: restoring must not flatten the pitch.
 await page.evaluate(()=>window.testPitch=53);
 await page.tap('#trialReset');
 assert.equal(await page.isDisabled('#trialOK'),true);
 await page.waitForSelector('#pitchTrack.live',{timeout:4500});
 assert.equal((await probe()).tilt,0);assert.equal((await probe()).balance,0);
 await page.tap('#trialDefaults');
 const restored=await probe();
 assert.ok(restored.tilt===0&&restored.balance<-.7);
 await page.evaluate(()=>window.testPitch=35);
 await page.waitForFunction(()=>probe().tilt===0&&probe().balance===0,null,{timeout:2500});
 await page.tap('#trialBack');await page.evaluate(()=>window.testCenter=6);
 await page.tap('#trialReset');await page.waitForSelector('#trialTrack.live',{timeout:4500});
 await turnStep(6);
 for(const [pitch,selector] of [[52,'#tryFront.done'],[18,'#tryBack.done'],[35,'#trialOK:enabled']]){
  await page.evaluate(p=>window.testPitch=p,pitch);
  await page.waitForSelector(selector,{timeout:4500})
 }
 // Losing only pitch must not be treated as returning to the neutral position.
 await page.evaluate(()=>window.testPitch=null);await page.waitForTimeout(480);
 assert.ok(await page.isDisabled('#trialOK'));
 await page.evaluate(()=>clearInterval(sensor));await page.waitForTimeout(850);
 assert.ok(await page.isDisabled('#trialOK'));
 await page.evaluate(()=>window.sensor=setInterval(()=>sampleTilt(testCenter,35),32));
 await page.waitForSelector('#trialOK:enabled');
 await page.tap('#trialOK');await page.evaluate(()=>clearInterval(sensor));await ready();
 for(const [angle,direction] of [[60,-1],[9,1],[35,0]]){
  for(let i=0;i<7;i++){await page.waitForTimeout(43);await sample(6,angle)}
  const state=await probe();
  assert.ok(direction?direction*state.balance>.85:state.balance===0,'pitch '+angle+' '+state.balance);
  assert.equal(state.tilt,0)
 }
 assert.equal(await sample(8,35),0);
 assert.ok((await sample(-16,35))<-.75);
 assert.ok((await sample(28,35))>.75);
 assert.ok(await page.isVisible('#tiltEdit'));
 // A duplicate orientation event and a refocus while leaned must not move neutral.
 await page.evaluate(()=>{dispatchEvent(new Event('blur'));dispatchEvent(new Event('focus'));rotate(90);sampleTilt(22,35)});
 await page.waitForTimeout(420);
 assert.equal(await sample(6,35),0);
 assert.ok(await sample(22,35)>.5);
 // A spurious rotation while leaning must not reset either calibrated axis.
 // Keep the same input across the change, allowing for the pitch smoothing filter.
 for(let i=0;i<7;i++){await page.waitForTimeout(43);await sample(26,14)}
 const beforeFlip=await probe();
 assert.ok(beforeFlip.tilt>.5&&beforeFlip.balance>.5);
 for(const angle of [-90,0,180,90]){
  const during=await page.evaluate(angle=>{
   rotate(angle);sampleTilt(26,14);return probe()
  },angle);
  assert.ok(during.active&&during.tilt>.5&&during.balance>.5,'right and rear lean '+angle);
  assert.equal(during.tilt,beforeFlip.tilt);
  await page.waitForTimeout(55)
 }
 for(let i=0;i<7;i++){await page.waitForTimeout(43);await sample(6,35)}
 const centered=await probe();
 assert.equal(centered.tilt,0);assert.equal(centered.balance,0);
 if(process.env.ENDURO_TILT_PREVIEW)await page.screenshot({path:process.env.ENDURO_TILT_PREVIEW});
 for(const id of ['#tiltToggle','#accept']){
  const r=await page.locator(id).boundingBox();
  assert.ok(r.y>=0&&r.y+r.height<=390&&r.height>=40,id+' '+JSON.stringify(r))
 }
 await page.tap('#accept');
 await page.waitForSelector('#countdown.lessonResume:not(.go)',{timeout:3500});
 await page.waitForFunction(()=>probe().mode==='ride',null,{timeout:6500});
 await page.evaluate(()=>{startTest();window.emitTilt=setInterval(()=>sampleTilt(27,35),50)});
 await page.waitForFunction(()=>probe().steer>.35,null,{timeout:3500});
 assert.equal(await page.locator('.drive.turn:visible').count(),0);
 await page.keyboard.down('ArrowLeft');
 await page.waitForFunction(()=>probe().steer<-.25,null,{timeout:3500});
 await page.keyboard.up('ArrowLeft');
 await page.waitForFunction(()=>probe().steer>.3,null,{timeout:3500});
 await page.evaluate(()=>clearInterval(emitTilt));
 await page.waitForFunction(()=>probe().tilt===0&&Math.abs(probe().steer)<.001,null,{timeout:4000});
 console.log('PASS: permission, calibration, both landscapes and portrait, analog steering, override and signal loss');
 await page.evaluate(()=>{rideNoise();hideTab(true)});await off();
 await page.evaluate(()=>hideTab(false));await idle();
 await page.evaluate(()=>{rideNoise();changePage(true)});await off();
 await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));hideTab(false)});await off();
 await page.evaluate(()=>changePage(false));await idle();
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await off();
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await idle();
 assert.equal(await sample(6,35),0);
 assert.ok(await sample(26,35)>.6);
 await page.tap('#pause');await page.tap('#pauseHome');await page.tap('#confirmCancel');
 assert.equal((await probe()).mode,'pause');
 await page.tap('#pauseHome');await page.tap('#confirmOK');
 await page.waitForFunction(()=>probe().idle&&probe().mode==='garage');
 const garage=await probe();
 assert.ok(!garage.active&&!garage.live&&garage.weather.every(v=>v===0));
 await page.tap('#menu .sound');
 await page.evaluate(()=>changePage(true));await off();
 await page.evaluate(()=>changePage(false));
 assert.ok((await probe()).muted);
 await page.tap('#menu .sound');await idle();
 const left=page.waitForEvent('console',{predicate:m=>m.text()==='HIDDEN GATE 0',timeout:6000});
 await page.goBack({waitUntil:'commit'});
 await left;
 assert.ok(page.url().endsWith('guide.html'));
 console.log('PASS: tab hide, page cache, app blur, return to garage, preserved mute and actual browser Back')
},async page=>{
 await page.tap('#loadTitle');
 await page.waitForFunction(()=>outputs[0]?.state==='running');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await page.waitForFunction(()=>outputs[0]?.state==='suspended');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 await page.waitForFunction(()=>outputs[0]?.state==='running');
 await page.waitForTimeout(280);
 assert.deepEqual(await page.evaluate(()=>[typeof window.THREE,loadingPeak,outputPeak()]),['undefined',0,0]);
 console.log('PASS: tap, pagehide and pageshow while loading remain silent')
},'guide.html').catch(e=>{console.error(e);process.exitCode=1});
