// Run after build. Chrome iPhone landscape, live permission/calibration + real touch,
// then repeat identical motion and slider traces at the game's physics rate.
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
 let stream,latest=0;
 window.holdPhone=(r,t)=>{clearInterval(stream);emit(r,t);stream=setInterval(()=>emit(r,t),20)};
 window.drill=()=>{pauseRide();check=plan.targets.length;retryLesson(liftLesson)};
 // Run the approach from the real section entry without waiting for the renderer.
 window.approachWood=()=>{
  if(p.nav.metres-record.station.from>5||p.neutral||p.gear!==1)throw Error('unexpected drill entry');
  keys.ArrowUp=.33;
  for(let j=0;j<1600&&!p.logStop;j++){
   const line=along(p.nav.metres+3);
   keys.tilt=clamp(delta(atan2(line.x-p.x,p.z-line.z)-p.heading)*2,-1,1);
   simulate(step)
  }
  clearKeys();hudTimer=0;lessonHUD();last=performance.now();
  return !!p.logStop
 };
 window.state10=()=>({v:p.v,stalled:p.stalled,tilt:keys.balance,shift:p.shiftBody,lever:p.clutch,gas:p.throttle,
  hint:$('lessonText').textContent,gear:p.neutral?0:p.gear,over:p.overLog,blocked:!!p.logStop,lift:p.lift,kind:p.liftKind,charge:clutchCharge(),mode,score:record.practice.lift});
 window.wheelSweep=()=>{
  clearInterval(stream);
  let now=Math.max(latest,performance.now())+800;
  Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
  const issues=[],stats=[],totals={runs:0,cues:0,landings:0,limited:0,guard:0};
  const begin=along(plan.targets[liftLesson-1].metres);
  const config=record.station;
  const original=selected;
  try{
   mode='ride';check=liftLesson;started=true;
   for(let i=0;i<bikes.length;i++){
    selected=i;b=bikes[i];model=garageBike(i);
    const result=[b.code];stats.push(result);
    for(let method=0;method<8;method++){
     clearKeys();record.practice={};
     record.station={from:plan.targets[liftLesson-1].metres,end:plan.targets[liftLesson],props:[]};
     resetState(begin.s);p.heading=begin.heading;p.neutral=false;p.v=method>=2?0:liftEntrySpeed();p.rpm=max(b.idle,p.v*b.rev/b.road[0]);
     p.vx=p.v*sin(p.heading);p.vz=-p.v*cos(p.heading);contactRide(0,true);
     const fail=(...args)=>{if(issues.length<12)issues.push([b.code,method,...args])};
     const lever=(v,cancel=false)=>{
      recordPadAxis('pull',v,now,cancel);
      recordSteering({code:'Space',fromPad:true,timeStamp:now},v===1)
     };
     let peak=0,kind='',witness=false,down=false,charge=0,seenPop=false,ready=false,release=125;
     now+=420;emit(0,36);
     for(let n=0;n<320;n++){
      now+=step*1000;
      if(n%2===0)emit(0,down?15:64);
      if(n===2&&method!==0)setRidingStance(true);
      if(n===24&&method>=2&&method!==6)lever(1);
      if(n===44&&method!==3)recordPadAxis('gas',1,now);
      if(n===122&&method===7)recordPadAxis('gas',-1,now);
      if(n===release&&method>=2&&method!==4&&method!==6){
       if(method===5)recordPadAxis('gas',0,now);
       lever(null,method===5)
      }
      if(n===45&&method===6)recordPadAxis('gas',0,now);
      if(!down&&p.lift>11*degree){down=true;recordPadAxis('gas',0,now)}
      readSteering(now);simulate(step);
      charge=max(charge,clutchCharge());seenPop||=p.impulse>.11;
      if(p.activeLift){
       if(!kind)kind=p.liftKind;
       if(p.lift>liftAngle&&!p.air)witness=true;
       if(record.practice.lift)fail('premature credit');
       peak=max(peak,p.lift/degree)
      }
      if(n%6===0&&method<3){
       ridePad.refresh();lessonHUD();totals.cues++;
       const tip=$('lessonText').textContent;
       const cue=document.querySelector('#hud .lessonCue')?.dataset.hint;
       if(tip.includes('快速放開離合器，保持油門')){
        if(cue!=='離合器'||clutchCharge()<.55||p.pressure!==0)fail('false release',n,tip,charge);
        if(!ready)release=n+12;
        ready=true
       }
       if(method===2&&p.activeLift&&p.lift>liftAngle&&keys.ArrowUp&&cue!=='油門')fail('missing roll off',tip);
       if(p.activeLift&&p.lift>liftAngle){
        modeHUD();
        if($('wheelText').textContent!=='收油、前傾')fail('conflicting wheelie HUD',tip,$('wheelText').textContent)
       }
       if(tip.includes('手機後傾，讓重心移向後輪')&&p.shiftBody>.93)fail('late weight cue',tip,p.shiftBody);
       if(cue==='站立'&&p.standing)fail('already standing',tip)
      }
      if(record.practice.lift||p.backTime||p.fall||down&&!p.activeLift)break
     }
     const scored=record.practice.lift;
     if(method<3){
      totals.runs++;result.push(scored?round(peak):0);
      if(scored)totals.landings++;else totals.limited++;
      if(scored!==undefined&&(!witness||scored!==liftMethods[method]||p.activeLift||p.lift!==0))fail('wrong credit',scored,peak);
      if(method<2&&scored)fail('rolling approach counted as a stopped launch');
      if(method===2&&witness&&!scored)fail('missed landing',peak,kind);
      if(method===2&&(!seenPop||!ready||(!scored&&b.code!=='GS')))fail('pop timing',charge,peak,kind,ready);
      if(method===2&&!scored&&peak>liftAngle/degree)fail('above threshold without credit');
      if(method<2&&witness&&kind!==liftMethods[method])fail('rolling technique',kind);
      if(!method&&p.standing||method===1&&seenPop)fail('wrong input')
     }else{
      totals.guard++;
      if(scored||seenPop)fail('dry, disengaged, cancel, tap or brake',kind)
     }
    }
   }
   return {totals,stats,issues}
  }finally{
   latest=now;delete performance.now;selected=original;b=bikes[original];model=garageBike(original);mode='pause';clearKeys();record.station=config
  }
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
 assert.equal(await page.locator('#liftMethods').count(),0);
 assert.equal(await page.innerText('#introTitle'),'彈離合器孤輪');
 const demo=await page.textContent('#introText');
 assert.doesNotMatch(demo,/上緣|拉桿|回彈|動力孤輪|站孤/);
 assert.match(demo,/一檔.*減速.*按住離合器底部.*後傾.*上推油門.*快速放開離合器，保持油門.*越過橫木就鬆開油門.*前傾/);
 if(await page.locator('#introCard').evaluate(el=>el.scrollHeight>el.clientHeight+2))throw Error('demo clipped');
 for(const [n,id] of [null,'padClutch','padStand',null,'padGas','padClutch','padGas',null].entries()){
  await page.waitForFunction(n=>document.querySelectorAll('#introText li')[n]?.classList.contains('demoNow'),n,{timeout:12500});
  const active=await page.locator('#lessonSpots [data-target]').evaluateAll(nodes=>nodes.map(el=>el.dataset.target));
  assert.deepEqual(active,id?[id]:[]);
  if(n===3&&process.argv.includes('--shots')){
   await page.waitForTimeout(450);
   await page.screenshot({path:'dist/gyro-10.png',scale:'css'})
  }
 }
 const point=async(selector,id,fraction)=>{
  const r=await page.locator(selector).boundingBox();return {id,x:r.x+r.width/2,y:r.y+r.height*fraction}
 };
 const pull=await point('#padClutch',1,.93),gas=await point('#padGas',2,.065);
 await page.tap('#introNext');
 try{
  const start=await page.evaluate(()=>state10());
  assert.ok(start.v>0);assert.equal(start.gear,1);
  const brake=await point('#padGas',3,.96),stand=await point('#padStand',4,.5);
  const wait=fn=>page.waitForFunction(fn,null,{timeout:6500});
  assert.equal(await page.evaluate(()=>approachWood()),true);
  await wait(()=>state10().hint.includes('後退'));
  await send('Start',pull);await wait(()=>state10().hint.includes('煞車'));
  await send('Start',brake);await wait(()=>state10().hint.includes('已退開'));
  await send('End',brake);
  if(await page.evaluate(()=>state10().stalled)){
   const ignition=await point('#padStart',5,.5);
   await send('Start',ignition);await send('End',ignition)
  }
  await wait(()=>state10().hint.includes('站立'));
  await send('Start',stand);await send('End',stand);await pose(0,64);
  await wait(()=>state10().hint.includes('油門'));
  await send('Start',gas);await wait(()=>state10().hint.includes('快速放開離合器，保持油門'));
  await send('End',pull);await wait(()=>state10().kind==='彈離合器孤輪'&&state10().over);
  await send('End');await pose(0,15);
  await wait(()=>state10().score==='彈離合器孤輪')
 }catch(e){console.error(await page.evaluate(()=>state10()));throw e}
 console.log('PASS live gyro + stand, multi-touch clutch and throttle, controlled landing');
 const r=await page.evaluate(()=>wheelSweep());
 console.log(JSON.stringify(r));
 assert.equal(r.stats.length,19);assert.deepEqual(r.issues,[]);
}).catch(e=>{console.error(e);process.exitCode=1});
