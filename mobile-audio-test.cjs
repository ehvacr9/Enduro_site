// Probe the running game's Web Audio mix, not a speaker or system volume.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function install(){
 const tap=audio.createAnalyser(),data=new Float32Array(256);
 tap.fftSize=data.length;master.connect(tap);
 let reading=null;
 window.arm=async(kind,suspend)=>{
  if(suspend&&audio.state==='running')await audio.suspend();
  reading=null;
  window.addEventListener('pointerdown',()=>{
   const start=performance.now();
   requestAnimationFrame(function sample(){
    tap.getFloatTimeDomainData(data);
    const ms=Math.round(performance.now()-start);
    if(audio.state==='running'&&data.some(v=>Math.abs(v)>.001))reading={kind,ms};
    else if(ms<3000)requestAnimationFrame(sample)
   })
  },{once:true,capture:true})
 };
 window.sensed=()=>reading;
 window.viewState=()=>({first:firstView,standing:p.standing,radius:rideLook.radius,yaw:rideLook.yaw,held:heldAt.has('ArrowUp')});
 window.statusNow=()=>({state:audio.state,muted,mode,beam:beamOn,contacts:hornInputs.size,tones:liveHornTones,
  credit:!!record.practice?.horn,held:[...heldAt.keys()],gas:!!keys.ArrowUp,brake:!!keys.ArrowDown});
 window.retryHorn=()=>{
  pauseRide();check=plan.targets.length;retryLesson(2);
  // Remain stationary at the real practice checkpoint to isolate the horn.
  resetState(p.s,true)
 };
 window.testTiming=()=>{
  clearKeys();
  const t=last-accum*1000,e={code:'ArrowRight',fromPad:true,timeStamp:t-100};
  rideButtonDown(e);rideButtonUp(e);
  readSteering(t+step*500);
  const short=!!keys.ArrowRight;
  readSteering(t+step*1500);
  const released=!keys.ArrowRight;
  rideButtonDown(e);rideButtonUp(e);rideButtonDown(e);
  readSteering(t+step*2500);
  const held=!!keys.ArrowRight;
  clearKeys();
  return [short,released,held]
 };
}

phoneTest(install,async(page,send)=>{
 const status=()=>page.evaluate(()=>statusNow());
 async function audible(){
  await page.waitForFunction(()=>sensed(),null,{timeout:4000});
  console.log(await page.evaluate(()=>sensed()))
 }
 await page.waitForSelector('#introSkip');
 assert.deepEqual(await page.evaluate(()=>[outputs.length,outputs[0].state]),[1,'running']);
 assert.ok(await page.evaluate(()=>{
  const data=new Float32Array(256);earlyOutput.getFloatTimeDomainData(data);
  return data.some(v=>Math.abs(v)>.001)
 }),'The original output must remain audible after handoff');
 await page.evaluate(()=>arm('Garage idle after suspension',true));
 await page.tap('#introSkip');await audible();
 await page.tap('#start');await page.waitForSelector('#introGuide.briefing[open]');
 await page.waitForTimeout(500);
 assert.equal((await status()).state,'running');
 await page.tap('#introNext');
 await page.evaluate(()=>arm('Starter',false));
 await page.tap('#padStart');await audible();
 await page.waitForSelector('#padCare');
 const light=(await status()).beam;
 await page.tap('#beam');assert.equal((await status()).beam,!light);
 await page.tap('#padWipe');
 await page.waitForSelector('#countdown',{state:'hidden'});
 assert.deepEqual(await page.evaluate(()=>testTiming()),[true,true,true]);
 // First contact stays on throttle. A second contact has no native click in Chrome.
 const point=async(selector,id)=>{
  const r=await page.locator(selector).boundingBox();return {id,x:r.x+r.width/2,y:r.y+r.height/2}
 };
 const heldGas=await point('[data-control="ArrowUp"]',1);
 const camera=await point('#pov',2),stance=await point('#padStand',3);
 const a={id:4,x:340,y:165},b={id:5,x:460,y:165};
 const press=async key=>{await send('Start',key);await send('End',key)};
 await send('Start',heldGas);await press(camera);await press(stance);
 await page.waitForFunction(()=>!viewState().first&&viewState().standing&&viewState().held,null,{timeout:3000});
 await send('Start',a);await send('Move',{...a,x:390});await send('End',{...a,x:390});
 await page.waitForFunction(()=>viewState().yaw>.15,null,{timeout:3000});
 await send('Start',a,b);await send('Move',{...b,x:565});
 await page.waitForFunction(()=>viewState().radius<5,null,{timeout:3000});
 await send('End',a,b);
 await press(stance);await press(camera);
 await page.waitForFunction(()=>viewState().first&&!viewState().standing&&viewState().held,null,{timeout:3000});
 await send('End',heldGas);
 console.log('PASS: camera, stance, look and pinch while holding throttle');
 await page.evaluate(()=>retryHorn());
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.innerText('#introText'),/左下角.*喇叭/);
 await page.waitForTimeout(450);
 assert.equal((await status()).state,'running');
 await page.tap('#introNext');
 await page.waitForFunction(()=>statusNow().mode==='ride');
 await page.waitForSelector('#ridePad #horn.cue');
 const points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#ridePad button')].map((b,i)=>{
  const r=b.getBoundingClientRect();
  return [b.dataset.control||b.id,{id:i+1,x:r.x+r.width/2,y:r.y+r.height/2}]
 })));
 const {horn,ArrowUp:gas,ArrowDown:brake,Space:clutch}=points;
 assert.ok(horn.x<page.viewportSize().width*.3);
 await page.waitForSelector('#countdown',{state:'hidden'});
 await page.evaluate(()=>arm('Horn after suspended context',true));
 await send('Start',horn,clutch,gas);
 await audible();
 const s=await status();
 assert.ok(s.credit&&s.contacts===1&&s.tones>0&&!s.muted);
 await page.waitForSelector('#horn.cue',{state:'detached'});
 await send('Move',{...gas,x:gas.x-12});
 assert.ok((await status()).held.includes('ArrowUp'));
 await send('Move',{...brake,id:gas.id});
 await page.waitForTimeout(90);
 const after=await status();
 assert.deepEqual(after.held,['Space']);assert.ok(!after.gas&&!after.brake&&after.contacts===1);
 await send('Cancel');
 await page.waitForTimeout(300);
 const end=await status();
 assert.ok(!end.contacts&&!end.tones&&!end.held.length);
 await page.tap('#actions .sound');
 await page.waitForTimeout(350);
 await send('Start',horn);
 const silent=await status();assert.ok(silent.muted&&silent.contacts&&!silent.tones);
 await send('End',horn);
 await page.tap('#actions .sound');
 await page.waitForFunction(()=>statusNow().state==='running'&&!statusNow().muted);
 console.log('PASS: idle, starter, lesson pause, light, wipe, horn credit, drag, cancel and mute')
},async page=>{
 await page.waitForSelector('#soundUnlock',{timeout:8000});
 await page.evaluate(()=>{
  const connect=AudioNode.prototype.connect;
  window.addEventListener('pointerdown',()=>window.gestureTime=performance.now(),{once:true,capture:true});
  AudioNode.prototype.connect=function(next,...args){
   if(next===this.context.destination){
    const analyser=this.context.createAnalyser(),data=new Float32Array(256);
    analyser.fftSize=data.length;connect.call(this,analyser);
    requestAnimationFrame(function measure(){
     analyser.getFloatTimeDomainData(data);
     if(data.some(v=>Math.abs(v)>.001)){
      window.earlyIdleMs=Math.round(performance.now()-gestureTime);
      window.earlyOutput=analyser;
      AudioNode.prototype.connect=connect
     }else requestAnimationFrame(measure)
    })
   }
   return connect.call(this,next,...args)
  }
 });
 const r=await page.locator('#soundUnlock').boundingBox();
 await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
 await page.waitForFunction(()=>outputs[0]?.state==='running'&&window.earlyIdleMs>=0,null,{timeout:6000});
 assert.equal(await page.evaluate(()=>typeof window.THREE),'undefined');
 console.log('PASS: garage idle waveform before renderer download (ms)',await page.evaluate(()=>earlyIdleMs))
}).catch(e=>{console.error(e);process.exitCode=1});
