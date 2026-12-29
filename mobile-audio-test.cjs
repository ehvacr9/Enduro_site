// Probe the running game's Web Audio mix, not a speaker or system volume.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
const observeIdle=require('./idle-test-meter.cjs');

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
 window.viewState=()=>({first:firstView,standing:p.standing,radius:rideLook.radius,yaw:rideLook.yaw,held:ridePad.gas>0});
 window.statusNow=()=>({state:audio.state,muted,mode,beam:beamOn,contacts:hornInputs.size,tones:liveHornTones,
  credit:!!record.practice?.horn,held:[...heldAt.keys()],gas:!!keys.ArrowUp,brake:!!keys.ArrowDown});
 window.retryHorn=()=>{
  pauseRide();check=plan.targets.length;retryLesson(gateLesson);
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
 assert.deepEqual(await page.evaluate(()=>[outputs.length,loadingPeak]),[1,0]);
 // A blocked autoplay must leave sound enabled. The guide's first ordinary tap restores it.
 assert.equal(await page.getAttribute('#introSound','aria-pressed'),'true');
 assert.equal(await page.getAttribute('#menu .sound','aria-label'),'關閉聲音');
 await page.evaluate(observeIdle);
 await page.evaluate(()=>{
  assertSilent();
  window.addEventListener('pointerdown',()=>{
   const at=performance.now(),clock=outputs[0].currentTime;
   function detect(){
    if(outputPeak()>.001){
     window.garageOnset={elapsed:Math.round(performance.now()-at),audioMs:Math.round((outputs[0].currentTime-clock)*1000)}
    }else setTimeout(detect,5)
   }
   detect()
  },{once:true,capture:true})
 });
 await page.tap('#introSkip');
 await page.evaluate(()=>window.trackLoad(1));
 await page.waitForFunction(()=>outputs[0].state==='running'&&window.garageOnset,null,{timeout:4500});
 await page.waitForFunction(()=>idleTiming.end!=null&&idleTiming.wave!=null,null,{timeout:3900});
 const onset=await page.evaluate(()=>({...idleTiming,live:garageOnset.elapsed}));
 assert.equal(onset.plays,1);
 assert.ok(onset.wave>=0&&onset.wave<onset.live);
 console.log('Skip guide to media samples and live engine (ms)',onset);
 assert.equal(await page.evaluate(()=>outputs.length),1);
 console.log('PASS: silent loading and idle on first interaction after blocked autoplay');
 await page.tap('#start');await page.tap('#chooseArrows');await page.waitForSelector('#introGuide.briefing[open]');
 const phases=await page.evaluate(()=>loadFrames);
 for(const frames of phases){
  assert.ok(frames.length>=2);
  assert.ok(frames.every(([n,fill,y],i)=>n===fill&&y===frames[0][2]&&(!i||n>=frames[i-1][0])),JSON.stringify(frames));
  assert.equal(frames.at(-1)[0],100)
 }
 console.log('PASS: progress matches rail on every garage and ride frame',phases.map(f=>f.length));
 await page.waitForTimeout(500);
 assert.equal((await status()).state,'running');
 await page.tap('#introNext');
 await page.evaluate(()=>arm('Starter',false));
 await page.tap('#padStart');await audible();
 await page.waitForSelector('#padCare');
 const light=(await status()).beam;
 await page.tap('#beam');assert.equal((await status()).beam,!light);
 const care=await page.locator('#padCare').boundingBox();
 await page.touchscreen.tap(care.x+care.width*.75,care.y+care.height*.5);
 assert.equal((await status()).beam,!light,'empty half must not toggle the light');
 await page.waitForSelector('#countdown',{state:'hidden'});
 assert.deepEqual(await page.evaluate(()=>testTiming()),[true,true,true]);
 // First contact stays on throttle. A second contact has no native click in Chrome.
 const point=async(selector,id)=>{
  const r=await page.locator(selector).boundingBox();return {id,x:r.x+r.width/2,y:r.y+r.height/2}
 };
 const heldGas=await point('[data-control="ArrowUp"]',1);
 heldGas.y=(await page.locator('#padGas').boundingBox()).y+11;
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
 assert.match(await page.textContent('#introText'),/保持三檔.*左轉.*首錐.*右轉.*第二個錐筒.*左轉.*回正/);
 await page.waitForTimeout(450);
 assert.equal((await status()).state,'running');
 await page.tap('#introNext');
 await page.waitForFunction(()=>statusNow().mode==='ride');
 await page.waitForSelector('#padStart.lessonCue');
 assert.ok(await page.isVisible('#ridePad #horn'));
 const points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#ridePad button')].map((b,i)=>{
  const r=b.getBoundingClientRect();
  return [b.dataset.control||b.id,{id:i+1,x:r.x+r.width/2,y:r.y+r.height/2}]
 })));
 const {horn,ArrowUp:gas,Space:clutch}=points;
 const lever=await page.locator('#padClutch').boundingBox();clutch.y=lever.y+lever.height-10;
 const bar=await page.locator('#padGas').boundingBox();gas.y=bar.y+12;
 const brake={...gas,y:bar.y+bar.height-12};
 assert.ok(horn.x<page.viewportSize().width*.3);
 await page.waitForSelector('#countdown',{state:'hidden'});
 await page.evaluate(()=>arm('Horn after suspended context',true));
 await send('Start',horn,clutch,gas);
 await audible();
 const s=await status();
 assert.ok(!s.credit&&s.contacts===1&&s.tones>0&&!s.muted);
 assert.equal(await page.locator('#horn.lessonCue').count(),0);
 await send('Move',{...gas,x:gas.x-12});
 assert.ok((await status()).gas);
 await send('Move',{...brake,id:gas.id});
 await page.waitForTimeout(90);
 const after=await status();
 assert.deepEqual(after.held,['Space']);assert.ok(!after.gas&&after.brake&&after.contacts===1);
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
 console.log('PASS: idle, starter, lesson pause, light, empty slot, unscored horn, drag, cancel and mute')
},async page=>{
 assert.equal(await page.evaluate(()=>typeof window.THREE),'undefined');
 await page.evaluate(()=>{
  window.loadFrames=[[],[]];
  window.trackLoad=phase=>{
   const rail=document.getElementById('loadRail'),bar=document.getElementById('loadBar');
   requestAnimationFrame(function frame(){
    if(!document.getElementById('loader').hidden){
     const b=bar.getBoundingClientRect(),r=rail.getBoundingClientRect();
     const fill=Math.round(100*Math.max(0,Math.min(b.right,r.right)-Math.max(b.left,r.left))/r.width);
     const n=Number(rail.getAttribute('aria-valuenow'));
     loadFrames[phase].push([n,fill,r.top]);
     if(n===100)return
    }
    requestAnimationFrame(frame)
   })
  };
  trackLoad(0)
 });
 // Keep the prebuilt context suspended until a real user action unlocks it.
 await page.evaluate(async()=>{
  const ctx=outputs[0],resume=ctx.resume.bind(ctx);
  // Playwright evaluation itself can set userActivation. Gate this mock
  // on the actual touchscreen input, including when loading takes <5 s.
  let touched=false;
  window.addEventListener('pointerdown',e=>{touched=e.isTrusted},{capture:true,once:true});
  const clip=document.getElementById('firstIdle'),play=clip.play.bind(clip);
  clip.play=()=>touched?play():Promise.reject(new DOMException('Blocked autoplay','NotAllowedError'));
  ctx.resume=()=>touched?resume():Promise.resolve();
  await ctx.suspend();
  window.assertSilent=()=>{if(ctx.state!=='suspended'||outputPeak()||document.getElementById('firstIdle').played.length)throw Error('Unexpected autoplay')}
 });
 await page.waitForTimeout(1250);
 assert.equal(await page.evaluate(()=>outputPeak()),0);
 console.log('PASS: one silent output prepared before renderer download without a tap')
}).catch(e=>{console.error(e);process.exitCode=1});
