// Test the built game with real multi-contact browser input. Set only the initial
// checkpoint, speed and vehicle. Shifts, clutch return and skill credit run live.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 let run;
 window.setupShift=([index,gear,stage,speed])=>{
  clearKeys();
  if(index!==selected){
   rideParts(model,false);model.root.removeFromParent();
   selected=index;b=bikes[index];model=garageBike(index);
   rideParts(model,true);world.add(model.root);record.coat=coats[index]
  }
  check=lessonItems.findIndex(([,key])=>key===stage);
  if(check<0)throw Error('Unknown shift exercise '+stage);
  record.practice={};setPracticeArea(check);
  const q=along(record.station.from);
  resetState(q.s);p.heading=q.heading;p.neutral=!gear;p.gear=gear||1;
  p.v=speed??min(6,b.road[0]*.7);p.vx=p.v*sin(q.heading);p.vz=-p.v*cos(q.heading);
  p.rpm=max(b.idle,p.v*b.rev/b.road[p.gear-1]);contactRide(0,true);started=true;
  run={bike:b.code,gears:[gear],early:false,impulse:0,pulse:0,peak:0,elapsed:0,partial:0,lift:0,other:false};
  return {name:b.code,bite:b.friction.bite}
 };
 const advance=rideStep;
 rideStep=function(h){
  advance(h);
  if(!run)return;
  const skills=record.practice;
  run.elapsed+=h;
  const gear=p.neutral?0:p.gear;
  if(gear!==run.gears.at(-1))run.gears.push(gear);
  if(p.coupling>0&&p.coupling<1&&p.pressure>0&&p.pressure<1&&p.v>.1)run.partial+=h;
  if(p.lift>run.lift){run.lift=p.lift;run.kind=p.liftKind}
  if(keys.KeyA||keys.KeyD||p.standing||p.signal||hornInputs.size)run.other=true;
  if(!run.credit&&(skills.upshift||skills.downshift||skills.third||skills.fourth)){
   run.credit=round(run.elapsed*1000);
   run.early=!!(p.shift||p.padShift||keys.Space||p.pressure<1)
  }
  if(p.pressure===0&&p.throttle>0){
   run.pulse=max(run.pulse,p.throttle);run.peak=max(run.peak,p.rpm-b.idle)
  }
  run.impulse=max(run.impulse,p.impulse)
 };
 window.shiftState=()=>({...run,mode,skills:record.practice,pending:p.padShift||p.lessonShift,
  clutch:p.clutch,gear:p.neutral?0:p.gear,stalled:p.stalled,v:p.v,pressure:p.pressure,
  held:!!(keys.ArrowUp||keys.Space||keys.ArrowDown||keys.KeyS||ridePad.pull!=null)})
}
phoneTest(install,async(page,send)=>{
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');await page.tap('#introNext');
 await page.waitForSelector('#padClutch');
 async function contact(selector,id,height=.5){
  const box=await page.locator(selector).boundingBox();
  return {id,x:box.x+box.width/2,y:box.y+box.height*height}
 }
 const clutch=await contact('#padClutch',4,.93),gas=await contact('#padGas',2,.24);
 const lever=await page.locator('#padClutch').boundingBox();
 const top={...clutch,y:lever.y+14};
 const half={...clutch,y:clutch.y-4-lever.height*.28};
 const light=await contact('#padGas',2,.35),full=await contact('#padGas',2,.05);
 const back=await contact('[data-control="KeyS"]',3);
 const up=await contact('[data-control="ShiftLeft"]',1),down=await contact('[data-control="ControlLeft"]',1);
 const state=()=>page.evaluate(()=>shiftState());
 const wait=async fn=>{
  try{await page.waitForFunction(fn,null,{timeout:5200})}
  catch(e){console.error(String(fn),await state());throw e}
 };
 let count=0;
 const lifts=[],standingLifts=[],grounded=[];
 for(let i=0;i<19;i++){
  const {name}=await page.evaluate(i=>setupShift([i,0,'launch',0]),i);
  await send('Start',clutch,up);await send('End',up);
  await wait(()=>shiftState().gear===1&&shiftState().clutch===1);
  await send('Start',light);await send('Move',half);
  await wait(()=>shiftState().partial>.22);
  const s=await state();
  assert.ok(s.partial>.2&&s.pressure>0&&s.pressure<1,JSON.stringify(s));
  assert.equal(await page.getAttribute('#gear','data-clutch'),'friction');
  await send('End',half);await wait(()=>shiftState().pressure===1&&shiftState().clutch===0&&shiftState().v>1.35);
  await send('End');await wait(()=>!shiftState().held);
  const launch=await state();
  assert.deepEqual(launch.gears,[0,1]);
  assert.ok(!launch.stalled&&!launch.impulse&&!launch.other&&launch.v>1,JSON.stringify(launch));
  // The clutch exercise now starts from a complete stop.
  await page.evaluate(i=>setupShift([i,1,'lift',0]),i);
  await send('Start',clutch,full,back);
  await wait(()=>shiftState().pulse>.96&&shiftState().elapsed>.48);
  await send('End',clutch);
  await wait(()=>shiftState().impulse>.15&&!shiftState().clutch);
  await page.waitForTimeout(220);await send('End');await wait(()=>!shiftState().held);
  const wheel=await state();
  if(wheel.kind==='彈離合器孤輪'&&wheel.lift>0)lifts.push(name);
  else{
   // Keep the same lever action but move the rider's weight further back by standing.
   await page.evaluate(i=>setupShift([i,1,'lift',0]),i);
   await page.tap('#padStand');
   await send('Start',clutch,full,back);
   await wait(()=>shiftState().pulse>.96&&shiftState().elapsed>.55);
   await send('End',clutch);
   await wait(()=>shiftState().impulse>.15&&!shiftState().clutch);
   await page.waitForTimeout(220);await send('End');await wait(()=>!shiftState().held);
   const standing=await state();
   assert.ok(standing.other&&!standing.stalled,JSON.stringify(standing));
   if(standing.kind==='彈離合器孤輪'&&standing.lift>0)standingLifts.push(name);
   else grounded.push(name)
  }
  assert.ok(!wheel.stalled&&!wheel.other,JSON.stringify(wheel));
  console.log(name,'start/partial',s.v.toFixed(1),'m/s, pop',wheel.impulse.toFixed(2),wheel.kind||'grounded',Math.round(wheel.lift*180/Math.PI),'deg');
  const result=[];
  for(const [gears,key] of [[[1,2],'upshift'],[[2,3],'third'],[[3,4],'fourth'],[[4,3,2],'downshift'],[[3,2],'downshift']]){
   await page.evaluate(args=>setupShift(args),[i,gears[0],key]);
   // Stay clear of the physical end stop. A little above the bite point must not shift.
   if(key==='upshift'){
    await send('Start',top);await send('Move',{...top,y:top.y+4+lever.height*.28});
    await wait(()=>shiftState().pressure>0&&shiftState().pressure<1);
    await send('Start',up);await send('End',up);
    await page.waitForTimeout(100);await wait(()=>!shiftState().pending);
    const partial=await page.evaluate(()=>shiftState());
    assert.equal(partial.gear,1,name+' rejected in friction zone');
    assert.ok(!partial.credit);await send('End')
   }
   if(key!=='downshift'){
    // Two fingers land together, with the gear button first. Reopen gas promptly.
    await send('Start',up,clutch);await send('End');
    await send('Start',gas);await page.waitForTimeout(100);await send('End')
   }else if(gears.length===3){
    await send('Start',clutch,down);await send('End',down);
    await send('Start',down);await send('End')
   }else{
    await send('Start',clutch,down);await send('Start',gas);await send('End',down);
    await page.waitForTimeout(100);await send('End',gas);await send('End')
   }
   try{
    await page.waitForFunction(k=>{
     const s=shiftState();
     return s.skills[k]&&!s.pending&&!s.held&&!s.clutch
    },key,{timeout:4500})
   }catch(error){console.error(name,gears,await page.evaluate(()=>shiftState()));throw error}
   const s=await page.evaluate(()=>shiftState()),msg=JSON.stringify(s);
   assert.deepEqual(s.gears,gears,msg);
   assert.equal(s.mode,'ride',msg);
   assert.ok(!s.early&&!s.impulse&&!s.stalled&&!s.other,msg);
   assert.equal(!!s.skills.downshift,key==='downshift',msg);
   // Each continuous section credits only its own shift, even when practising it in isolation.
   assert.equal(!!s.skills.upshift,key==='upshift',msg);
   assert.equal(!!s.skills.third,key==='third',msg);
   assert.equal(!!s.skills.fourth,key==='fourth',msg);
   if(gears[0]===3&&key==='downshift')assert.ok(s.pulse>.1&&s.peak>0,msg);
   result.push(s.credit);count++;
   if(gears[0]===3&&key==='downshift')console.log(name,result.join('/'),'ms to credit, blip peak above idle',Math.round(s.peak),'rpm')
  }
 }
 console.log('Passed',count,'live phone shifts on 19 bikes')
 console.log('Clutch lifts',lifts.length,lifts.join(','),'standing',standingLifts,'grounded',grounded);
 assert.ok(lifts.length);
 // A system-cancelled clutch gesture must not finish a skill on the player's behalf.
 await page.evaluate(()=>setupShift([0,2,'third']));
 await send('Start',clutch,up);await send('End',up);
 await page.waitForFunction(()=>shiftState().gear===3&&shiftState().clutch===1);
 await send('Cancel');
 await page.waitForFunction(()=>!shiftState().clutch&&!shiftState().held);
 const cancelled=await page.evaluate(()=>shiftState());
 assert.ok(!cancelled.pending&&!cancelled.credit&&!cancelled.skills.third&&!cancelled.skills.upshift);
 console.log('Passed touch cancellation during clutch hold');
 // Releasing outside the lever, manually easing it out, and system interruption
 // must never count as a clutch pop, even after a sustained rev.
 for(const action of ['cancel','edge','ease']){
  await page.evaluate(()=>setupShift([0,1,'lift',0]));
  await send('Start',clutch,full);
  await wait(()=>shiftState().pulse>.96&&shiftState().elapsed>.4);
  if(action==='cancel')await send('Cancel');
  else{
   const point=action==='edge'?{...clutch,x:clutch.x+lever.width+20,y:clutch.y-3}:{...clutch,y:clutch.y-15};
   await send('Move',point);
   if(action==='edge'){
    await page.waitForTimeout(90);
    assert.equal((await state()).clutch,1);
    assert.equal(await page.locator('#padClutch.down').count(),1)
   }
   await send('End',point)
  }
  await wait(()=>!shiftState().clutch);
  if(action!=='cancel')await send('End');
  await wait(()=>!shiftState().held);
  const s=await state();
  assert.ok(!s.impulse&&!s.other&&!s.pending,JSON.stringify(s))
 }
 console.log('Passed clutch pop rejection on cancellation, drag over horn, and eased release')
}).catch(e=>{console.error(e);process.exitCode=1});
