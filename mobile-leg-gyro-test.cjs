// Chrome iPhone landscape. Run the real calibration and a live two-hand exercise first.
// The repeatable sweep uses a speed fixture, a 120 Hz clock and 60 Hz motion events.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
 Object.defineProperty(window,'DeviceMotionEvent',{value:{requestPermission:async()=>'granted'}});
 Object.defineProperty(screen.orientation,'angle',{configurable:true,get:()=>90});
 function emit(roll,pitch=36){
  const r=roll*degree,t=pitch*degree;
  dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:{
   x:9.81*cos(r)*sin(t),y:9.81*sin(r),z:9.81*cos(r)*cos(t)
  }}))
 }
 let stream;
 window.holdPhone=(r,t)=>{clearInterval(stream);emit(r,t);stream=setInterval(()=>emit(r,t),20)};
 window.legAt=m=>{
  const q=along(plan.eight[m]+1);
  Object.assign(p,{x:q.x,z:q.z,heading:q.heading,vx:q.fx*2.5,vz:q.fz*2.5,v:2.5,
   nav:{...q,dist:0},steer:0,lean:0});
  contactRide(0,true)
 };
 window.drill=()=>{pauseRide();check=plan.targets.length;retryLesson(legLesson)};
 window.legState=()=>({mode,tilt:tiltSteering.value(),v:p.v,lean:p.lean,steer:p.steer,
  leg:p.leg,balanced:p.practiceLeg,done:!!record.practice.leg,hint:$('lessonText').textContent});
 window.sweep=()=>{
  clearInterval(stream);
  let clock=performance.now()+500,frames=0;
  // Run the same sensor trace independently of the speed of the host GPU.
  Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
  const failures=[],totals={turn:0,weave:0,mud:0,contacts:0,cues:0,counter:0,wetCues:0,crossChecks:0,
   bendContacts:0,pegReturns:0,maxReturnMs:0,lateLoads:0,stale:0,falseHits:0};
  const stats=[];
  try{
   mode='ride';check=legLesson;started=true;record.station=null;
   for(let i=0;i<bikes.length;i++){
    selected=i;b=bikes[i];model=garageBike(i);
    let slow=0,wet=0,spin=0;
    for(const sign of [-1,1])for(const kind of ['turn','weave','mud','outside','reverse','noise','counter','counterFast']){
     const counter=kind.startsWith('counter'),wetRun=kind==='mud'||counter,uturn=kind==='turn',weave=kind==='weave';
     clearKeys();record.practice={};wx=climateFor(wetRun?1:0,wetRun?.97:0);
     resetState(wetRun?span(1,.39):start);
     p.neutral=false;p.surface=0;
     const v=uturn?1.32:kind==='counterFast'?4.12:wetRun?3.35:2.32;
     p.rpm=max(b.idle,v*b.rev/b.road[0]);p.v=v;
     const seen=new Set(),supports=new Set();
     let held=0,peak=0,sweep=0,release=-1,prev=0,prompt=false,peg=true,firstLoad=0,corrected=false,reversed=false;
     const input=side=>({code:side<0?'KeyA':'KeyD',timeStamp:clock,fromPad:true});
     const fail=label=>failures.push([b.code,sign,kind,label]);
     function frame(roll,foot){
      clock+=step*1000;
      if(!(frames++%2))emit(roll);
      if(foot!==held){
       if(held)rideButtonUp(input(held));
       if(foot)rideButtonDown(input(foot));
       held=foot
      }
      readSteering(clock);
      p.v=v;extendLeg(step);
      const yaw=p.heading,fast=steeringInput(step,keys.tilt,v,!!keys.tilt);
      const soil=trailForces(step,v);
      p.throttle=wetRun?1:0;
      const tire=resolveTires(step,wetRun,false,v,surfaceData[0],soil,false,false);
      cornerStep(step,keys.tilt,fast,soil,tire);
      sweep+=sign*delta(p.heading-yaw);
      contactRide(step);balanceStep(step,soil,tire);
      if(wetRun)spin=max(spin,p.spinLoss);
      if(p.practiceLeg)supports.add(p.practiceLeg);
      if(p.dab&&p.dab.load>0){
       if(!firstLoad)firstLoad=frames;
       if(held!==p.dab.side||p.dab.release)totals.lateLoads++;
       seen.add(p.dab.side);peak=max(peak,p.dab.load)
      }
      if(!p.leg)peg=true;
      else if(prev&&prev*p.leg<0&&!peg)fail('jumped peg');
      if(p.leg){prev=Math.sign(p.leg);peg=false}
      // Sample every step during a quick countersteer. Otherwise check the normal HUD cadence.
      if(counter||frames%6===0){
       if(counter&&sign*p.steer<0)reversed=true;
       ridePad.refresh();lessonHUD();
       const cue=$('padLegs').querySelector('.supportCue');
       const label=$('padLegs').querySelector('.lessonCue')?.dataset.control;
       const text=$('lessonText').textContent;
       // Lateral slip and rear wheelspin can begin at different times. Compare against raw
       // tyre/terrain state, not the helper that chooses the game's highlighted button.
       const loose=soil.mud+.75*soil.sub+.48*(1-soil.traction)>.12;
       const slide=p.rearSliding||smooth(.045,.17,abs(p.slip))+.72*p.spinLoss+.5*p.brakeSlip>.24;
       const slip=wetRun&&loose&&slide&&abs(p.lean)>.06&&p.v<=4.65;
       if(counter&&!!cue!==slip)fail(['missed or stale skid cue',slip,p.lean,p.steer]);
       if(cue){
        const side=cue.dataset.control==='KeyD'?1:-1;
        if(p.lean*side<=0||held||!slip&&(p.steer*side<=0||p.v>=5/3.6))fail(['wrong border',p.steer,p.lean,p.spinLoss]);
        if(!record.practice.leg){
         totals.crossChecks++;
         if(label!==cue.dataset.control||!text.includes(side<0?'左腿':'右腿'))fail(['hint conflict',label,text])
        }
        if(slip&&side*p.steer<0)corrected=true;
        prompt=true
       }
       if(label&&held&&!text.includes('放開'))fail(['prompt already held',text]);
       if(text.includes('點地')&&!firstLoad)fail('contact message before contact')
      }
     }
     // Settle the neutral sensor between runs.
     clock+=400;emit(0);
     if(uturn){
      for(let j=0;j<900&&sweep<PI;j++)frame(sign*28,j>=84?sign:0);
      if(sweep<PI||!prompt||!seen.has(sign)||p.fall)fail(['turn',sweep,prompt,peak]);
      if(prompt)totals.cues++;
      slow=max(slow,peak);totals.turn++
     }else if(weave){
      for(const s of [sign,-sign,sign]){
       for(let j=0;j<93;j++)frame(s*24,j<85?s:0);
       if(!seen.has(s))fail('missing support '+s);
       else totals.bendContacts++;
       seen.clear()
      }
      totals.weave++
     }else if(counter){
      const angle=kind==='counter'?24:28;
      for(let j=0;j<90;j++)frame(sign*angle,0);
      for(let j=0;j<42;j++)frame(-sign*angle,0);
      if(!prompt||!reversed||supports.size||peak)fail(['steer correction',prompt,reversed]);
      totals.counter++;
      if(corrected)totals.wetCues++
     }else if(wetRun){
      for(let j=0;j<90;j++)frame(sign*24,j<13?0:sign);
      if(!seen.has(sign)||!p.rearSliding||peak<=0)fail(['slip',peak,p.spinLoss,p.slip]);
      wet=max(wet,peak);totals.mud++
     }else if(kind==='reverse'){
      for(let j=0;j<70;j++)frame(sign*24,sign);
      for(let j=0;j<66;j++)frame(-sign*24,sign);
      if(p.practiceLeg===sign)totals.stale++
     }else{
      for(let j=0;j<90;j++)frame(kind==='noise'?sin(j*.35)*4.2:sign*24,-sign);
      if(supports.size||peak)fail('false support')
     }
     if(firstLoad)totals.contacts++;
     for(let j=0;j<70;j++){
      frame(0,0);
      if(!p.leg&&release<0)release=j+1
     }
     if(p.leg||p.dab||release<0||release>24)fail(['peg return',release]);
     if(uturn||kind==='mud'||weave){
      if(!record.practice.leg)fail('missed credit');
      else totals.pegReturns++;
      totals.maxReturnMs=max(totals.maxReturnMs,Math.round(release*step*1000))
     }else if(record.practice.leg)totals.falseHits++
    }
    stats.push([b.code,slow,wet,spin])
   }
   return {totals,stats,frames,failures}
  }finally{delete performance.now;mode='pause';clearKeys()}
 }
}
phoneTest(install,async(page,send)=>{
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseTilt');
 const pose=(r,t=36)=>page.evaluate(([r,t])=>holdPhone(r,t),[r,t]);
 for(const [r,t,selector] of [[0,36,'#trialTrack.live'],[-18,36,'#tryLeft.done'],[18,36,'#tryRight.done'],
  [0,36,'#trialNext:enabled'],[0,36,'#pitchTrack.live'],[0,18,'#tryFront.done'],[0,54,'#tryBack.done'],[0,36,'#trialOK:enabled']]){
  await pose(r,t);await page.waitForSelector(selector,{timeout:12000});
  if(selector==='#trialNext:enabled')await page.tap('#trialNext')
 }
 await page.tap('#trialOK');await page.waitForSelector('#introGuide.briefing[open]');
 await page.tap('#introNext');await page.evaluate(()=>drill());
 if(process.argv.includes('--shots')){
  await page.waitForFunction(()=>Number(document.querySelector('#lessonDiagram .ground').style.opacity)>.7);
  await page.screenshot({path:'dist/leg-gyro-demo.png',scale:'css'})
 }
 for(const [key,side] of [['KeyD','右'],['KeyA','左']]){
  // Both the press and release steps highlight this control. Inspect the press atomically.
  const sample=await page.waitForFunction(key=>{
   const row=document.querySelector('#introText li:first-child.demoNow');
   if(row&&document.querySelector('#lessonSpots [data-target="'+key+'"]')){
    return [row.textContent.replace(/\s/g,''),document.querySelector('#lessonDiagram svg').style.transform]
   }
  },key,{timeout:18000});
  const [text,mirror]=await sample.jsonValue();
  assert.ok(text.includes(side+'彎長按'+side+'腿'),text);
  assert.equal(mirror,key==='KeyA'?'scaleX(-1)':'')
 }
 const r=await page.locator('#padLegs [data-control="KeyD"]').boundingBox();
 const wait=async fn=>{
  try{await page.waitForFunction(fn,null,{timeout:3000})}
  catch(e){console.error(await page.evaluate(()=>legState()));throw e}
 };
 await page.tap('#introNext');
 await page.evaluate(()=>legAt('first'));
 await send('Start',{id:1,x:r.x+r.width/2,y:r.y+r.height/2});
 await wait(()=>legState().leg>.95);await pose(19);
 await wait(()=>legState().balanced===1);
 await wait(()=>legState().hint.includes('沿箭頭'));
 assert.ok(await page.locator('#padLegs button.down').evaluate(button=>
  getComputedStyle(button).color===getComputedStyle(button.querySelector('svg')).color));
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/leg-gyro-ride.png',scale:'css'});
 await pose(0);await wait(()=>Math.abs(legState().steer)<.1);
 await page.evaluate(()=>legAt('right'));
 await wait(()=>legState().hint.includes('放開')&&document.querySelector('#padLegs .lessonCue')?.dataset.control==='KeyD');
 await send('End');await wait(()=>legState().leg===0);
 assert.ok(!await page.evaluate(()=>legState().done));
 const l=await page.locator('#padLegs [data-control="KeyA"]').boundingBox();
 await page.evaluate(()=>legAt('second'));await pose(-19);
 await send('Start',{id:2,x:l.x+l.width/2,y:l.y+l.height/2});
 await wait(()=>legState().balanced===-1);
 await send('End');await wait(()=>legState().done&&legState().leg===0);
 const {totals,stats,frames,failures}=await page.evaluate(()=>sweep());
 console.log('sweep',totals,frames,stats.length,'bikes',failures.length,JSON.stringify(failures.slice(0,10)));
 console.log('load and spin ranges',[1,2,3].map(k=>[Math.min(...stats.map(x=>x[k])),Math.max(...stats.map(x=>x[k]))]));
 assert.equal(stats.length,19);
 assert.equal(failures.length,0);
 assert.equal(totals.pegReturns,114);
 assert.equal(totals.bendContacts,114);
 assert.equal(totals.counter,76);
 assert.ok(totals.wetCues>0);
 assert.equal(totals.stale+totals.falseHits+totals.lateLoads,0)
}).catch(e=>{console.error(e);process.exitCode=1});
