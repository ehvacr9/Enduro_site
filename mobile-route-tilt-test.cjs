// Fresh phone sessions, deliberately skipping the lesson. Only the sensor
// readings and permission grant are synthetic. Use the normal route picker.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 Object.defineProperty(screen.orientation,'angle',{configurable:true,value:90});
 window.grants=0;
 Object.defineProperty(window,'DeviceOrientationEvent',{value:{
  requestPermission:async()=>{window.grants++;return 'granted'}
 }});
 window.report=()=>({mode,lesson:!!plan.lesson,free:!!plan.free,turn:tiltSteering.value(),pitch:tiltSteering.balance()});
 window.grip=(beta,gamma)=>{
  clearInterval(window.sensor);
  const emit=()=>dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}));
  emit();window.sensor=setInterval(emit,32)
 }
}
async function direct(page,route){
 const select=async id=>{
  await page.tap('#routeSelect');await page.tap('#twForest');await page.tap('[data-route="'+id+'"]');
  await page.tap('#lockRoute');await page.tap('#start')
 };
 const hold=(roll,pitch=35)=>page.evaluate(([r,p])=>grip(r,p),[roll,pitch]);
 const waiting=async()=>{
  assert.equal(await page.isVisible('#countdown'),false);
  assert.equal(await page.isVisible('#hud'),false);
  assert.equal(await page.isVisible('#steeringChoice'),true)
 };
 const ready=()=>page.waitForFunction(()=>report().mode==='ride',null,{timeout:15000});
 await page.tap('#introSkip');await select(route);
 await page.waitForSelector('#steeringChoice[open]');await waiting();
 assert.equal(await page.evaluate(()=>grants),0);
 const initial=await page.evaluate(()=>report());
 assert.equal(initial.lesson,false);assert.equal(initial.free,route===4);
 await page.tap('#chooseTilt');await page.waitForSelector('#tiltTrial',{timeout:4000});
 if(route===0){
  await page.tap('#trialCancel');await waiting();
  await page.tap('#chooseTilt')
 }
 await hold(3);await page.waitForSelector('#trialTrack.live',{timeout:5000});
 await waiting();assert.ok(await page.isDisabled('#trialOK'));
 for(const [r,p,key] of [[-14,35,'Left'],[20,35,'Right'],[3,55,'Front'],[3,15,'Back']]){
  if(key==='Front'){
   await hold(3);await page.waitForSelector('#trialNext:enabled',{timeout:4500});
   await page.tap('#trialNext');await page.waitForSelector('#pitchTrack.live',{timeout:4500})
  }
  await hold(r,p);
  await page.waitForSelector('#try'+key+'.done',{timeout:4500});
  await waiting();assert.ok(await page.isDisabled('#trialOK'))
 }
 await hold(3);await page.waitForSelector('#trialOK:enabled',{timeout:4500});
 await waiting();
 await page.tap('#trialOK');await page.waitForSelector('#countdown',{timeout:3000});await ready();
 const grants=await page.evaluate(()=>window.grants);
 assert.equal(grants,route===0?2:1);
 await hold(21);await page.waitForFunction(()=>report().turn>.5,null,{timeout:3500});
 await page.tap('#pause');await page.tap('#pauseHome');await page.tap('#confirmOK');
 await select(route===0?4:0);await ready();
 assert.equal(await page.isVisible('#steeringChoice'),false);
 assert.equal(await page.evaluate(()=>window.grants),grants);
 assert.ok(await page.evaluate(()=>report().turn>.5),'changing route must not silently recenter');
 await hold(3);await page.waitForFunction(()=>report().turn===0&&report().pitch===0,null,{timeout:3000});
 console.log('PASS direct',route===0?'timed':'free','four directions, explicit confirmation, countdown and retained calibration')
}
(async()=>{
 for(const route of [0,4])await phoneTest(install,page=>direct(page,route))
})().catch(e=>{console.error(e);process.exitCode=1});
