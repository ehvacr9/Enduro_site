// Exercise a phone that reports gravity but no orientation angles. Use normal
// controls to start the bike and let the game's own physics steer it.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.probe=()=>({tilt:tiltSteering.value(),active:tiltSteering.active,steer:p.steer,
  heading:p.heading,turned:turnedScreen,mode});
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
 const quick=page.locator('#tiltQuick');
 const tap=selector=>page.tap(selector,{timeout:6500});
 const point=async(key,id)=>{
  const box=await page.locator('[data-control="'+key+'"]').boundingBox();
  return {id,x:box.x+box.width/2,y:box.y+box.height/2}
 };
 await page.waitForSelector('#introSkip');await tap('#introSkip');
 await tap('#start');await page.waitForSelector('#introGuide.briefing[open]');
 await tap('#introNext');await page.waitForSelector('#countdown',{state:'hidden'});
 await tap('#tiltQuick');
 assert.equal(await quick.innerText(),'校正中');
 await page.evaluate(()=>lean(0));await wait(()=>probe().active);
 assert.equal(await page.evaluate(()=>calls),1);
 await tap('#pause');assert.equal(await page.getAttribute('#tiltToggle','aria-checked'),'true');
 await tap('#accept');
 await tap('#padStart');await page.waitForSelector('#padCare');
 await send('Start',await point('Space',1),await point('ShiftLeft',2));
 await wait(()=>document.getElementById('gear').textContent==='1');
 await send('End');await send('Start',await point('ArrowUp',1));
 await wait(()=>Number(document.getElementById('km').textContent)>2);
 await page.evaluate(()=>{window.entry=probe().heading;lean(21)});
 await wait(()=>probe().steer>.35&&Math.abs(probe().heading-entry)>.01);
 await page.evaluate(()=>lean(-21));await wait(()=>probe().steer<-.35);
 await send('End');await page.evaluate(()=>lean(0));await wait(()=>Math.abs(probe().steer)<.05);
 console.log('PASS: HUD permission prompt, motion-only steering and actual heading change in first gear');
 await page.evaluate(()=>clearInterval(stream));
 await wait(()=>!probe().active&&probe().tilt===0);
 assert.equal(await quick.innerText(),'等訊號');
 await page.evaluate(()=>lean(0));await wait(()=>probe().active);
 await tap('#tiltQuick');assert.equal(await quick.getAttribute('aria-checked'),'false');
 await page.evaluate(()=>{clearInterval(stream);rotate(0)});
 await page.setViewportSize({width:390,height:844});await wait(()=>probe().turned);
 await tap('#tiltQuick');await page.evaluate(()=>lean(0,-1,true));await wait(()=>probe().active);
 await page.evaluate(()=>lean(21,-1,true));await wait(()=>probe().tilt>.6);
 await page.evaluate(()=>lean(-21,-1,true));await wait(()=>probe().tilt<-.6);
 await tap('#tiltQuick');assert.equal(await page.evaluate(()=>probe().tilt),0);
 await page.evaluate(()=>clearInterval(stream));
 console.log('PASS: signal loss, recovery, portrait lock, reversed gravity polarity and frozen angles')
}).catch(e=>{console.error(e);process.exitCode=1});
