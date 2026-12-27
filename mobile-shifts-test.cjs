// Test the built game with real multi-contact browser input. Set only the initial
// checkpoint, speed and vehicle. Shifts, clutch return and skill credit run live.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 let run;
 window.setupShift=([index,gear,stage])=>{
  clearKeys();
  if(index!==selected){
   rideParts(model,false);model.root.removeFromParent();
   selected=index;b=bikes[index];model=garageBike(index);
   rideParts(model,true);world.add(model.root);record.coat=coats[index]
  }
  check=record.briefed=stage;record.practice={};
  const q=along(plan.targets[stage-1].metres+2);
  resetState(q.s);p.heading=q.heading;p.neutral=false;p.gear=gear;
  p.v=min(6,b.road[0]*.7);p.vx=p.v*sin(q.heading);p.vz=-p.v*cos(q.heading);
  p.rpm=max(b.idle,p.v*b.rev/b.road[gear-1]);contactRide(0,true);started=true;
  run={bike:b.code,gears:[gear],early:false,impulse:0,pulse:0,peak:0,elapsed:0};
  return {name:b.code,bite:b.friction.bite}
 };
 const advance=rideStep;
 rideStep=function(h){
  advance(h);
  if(!run)return;
  const skills=record.practice;
  run.elapsed+=h;
  if(p.gear!==run.gears.at(-1))run.gears.push(p.gear);
  if(!run.credit&&(skills.upshift||skills.downshift||skills.third)){
   run.credit=round(run.elapsed*1000);
   run.early=!!(p.shift||p.padShift||keys.Space||p.pressure<1)
  }
  if(p.pressure===0&&p.throttle>0){
   run.pulse=max(run.pulse,p.throttle);run.peak=max(run.peak,p.rpm-b.idle)
  }
  run.impulse=max(run.impulse,p.impulse)
 };
 window.shiftState=()=>({...run,mode,skills:record.practice,pending:p.padShift||p.lessonShift,
  clutch:p.clutch,gear:p.gear,stalled:p.stalled,held:!!(keys.ArrowUp||keys.Space||keys.ArrowDown)})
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
 const position=travel=>({...clutch,y:lever.y+15+(1-travel)*(lever.height-30)});
 const up=await contact('[data-control="ShiftLeft"]',1),down=await contact('[data-control="ControlLeft"]',1);
 let count=0;
 for(let i=0;i<19;i++){
  const result=[];
  for(const [gears,stage,key] of [[[1,2],1,'upshift'],[[2,3],3,'third'],[[4,3,2],4,'downshift'],[[3,2],4,'downshift']]){
   const {name,bite}=await page.evaluate(args=>setupShift(args),[i,gears[0],stage]);
   // Stay clear of the physical end stop. A little above the bite point must not shift.
   if(stage===1){
    await send('Start',position(bite+.04),up);await send('End',up);
    await page.waitForFunction(()=>shiftState().clutch>.5&&!shiftState().pending);
    const partial=await page.evaluate(()=>shiftState());
    assert.equal(partial.gear,1,name+' rejected in friction zone');
    assert.ok(!partial.credit);await send('End')
   }
   Object.assign(clutch,position(bite-.02));
   if(stage<4){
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
   assert.ok(!s.early&&!s.impulse&&!s.stalled,msg);
   assert.equal(!!s.skills.downshift,stage===4,msg);
   assert.equal(!!s.skills.upshift,stage<4,msg);
   assert.equal(!!s.skills.third,stage===3,msg);
   if(gears[0]===3)assert.ok(s.pulse>.1&&s.peak>0,msg);
   result.push(s.credit);count++;
   if(gears[0]===3)console.log(name,result.join('/'),'ms to credit, blip peak above idle',Math.round(s.peak),'rpm')
  }
 }
 console.log('Passed',count,'live phone shifts on 19 bikes')
 // A system-cancelled clutch gesture must not finish a skill on the player's behalf.
 await page.evaluate(()=>setupShift([0,2,3]));
 Object.assign(clutch,position(0));
 await send('Start',clutch,up);await send('End',up);
 await page.waitForFunction(()=>shiftState().gear===3&&shiftState().clutch===1);
 await send('Cancel');
 await page.waitForFunction(()=>!shiftState().clutch&&!shiftState().held);
 const cancelled=await page.evaluate(()=>shiftState());
 assert.ok(!cancelled.pending&&!cancelled.credit&&!cancelled.skills.third&&!cancelled.skills.upshift);
 console.log('Passed touch cancellation during clutch hold')
}).catch(e=>{console.error(e);process.exitCode=1});
