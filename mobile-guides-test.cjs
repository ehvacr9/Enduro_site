// Use the real garage, pause overlay and touch controls. Only the course checkpoint is advanced by the fixture.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
 Object.defineProperty(window,'DeviceMotionEvent',{value:{requestPermission:async()=>'granted'}});
 Object.defineProperty(screen.orientation,'angle',{configurable:true,get:()=>turnedScreen?0:90});
 window.grip=(roll,pitch)=>{
  clearInterval(window.stream);
  const tick=()=>{
   const a=roll*degree,b=pitch*degree;
   const gravity={x:9.81*cos(a)*sin(b),y:9.81*sin(a),z:9.81*cos(a)*cos(b)};
   dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:gravity}))
  };
  window.stream=setInterval(tick,28);tick()
 };
 window.state=()=>({mode,pull:ridePad.pull,clutch:p.clutch,pressure:p.pressure,gear:p.neutral?0:p.gear,balance:tiltSteering.balance(),tilt:tiltSteering.active,
  turn:tiltSteering.value(),pending:p.lessonShift,skills:record.practice,feathered:p.feathered,slowed:p.slowed,stopped:p.stopped,
  full:!!keys.Space,speed:p.v,impulse:p.impulse,stage:check,cue:[...$('hud').querySelectorAll('.lessonCue')].map(el=>el.id||el.dataset.control),hint:$('lessonText').textContent});
 window.previewGuide=i=>{
  pauseRide();
  $('modal').hidden=true;
  $('introGuide').close();
  check=plan.targets.length;
  record.drill=null;
  retryLesson(i);
  return state()
 };
 window.showResults=(drill=false)=>{
  $('introGuide').close();
  check=plan.targets.length;
  record.practice={steering:true,balance:true,control:true,upshift:true,gates:true,third:true,leg:true,transfer:true};
  record.drill=drill?{index:1,saved:{downshift:true}}:null;
  finishLesson()
 };
 window.auditResults=()=>{
  const board=$('modal').querySelector('.dialog'),bounds=gameRect(board);
  const bad=[];
  const visible=[...board.querySelectorAll('button')].filter(el=>el.offsetWidth);
  for(const el of visible){
   const r=gameRect(el),id=el.id||el.textContent;
   if(r.left<bounds.left||r.right>bounds.right||r.top<bounds.top||r.bottom>bounds.bottom||
    r.height<39||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push([id,'overflow',r]);
   const physical=el.getBoundingClientRect();
   if(!el.contains(document.elementFromPoint(physical.x+physical.width/2,physical.y+physical.height/2)))bad.push([id,'covered'])
  }
  if(board.scrollHeight>board.clientHeight+1||board.scrollWidth>board.clientWidth+1)bad.push('dialog overflow');
  return {bad,count:visible.length}
 };
 // Verify live control cues separately from the three-beat demonstration.
 window.stepsAt=i=>{
  const issues=[],s=record.practice;
  function step(name,change={},held={}){
   $('introGuide').close();
   Object.assign(p,change);
   updateClutch();
   // Replace held buttons for the next sample without cancelling the simulated shift.
   for(const code in keys)delete keys[code];
   Object.assign(keys,held);ridePad.refresh();lessonHUD();
   const cues=[...$('hud').querySelectorAll('.lessonCue')].map(b=>b.dataset.hint);
   if(state().hint.includes('底部底部'))issues.push(state().hint);
   if(name?cues.length!==1||cues[0]!==name:cues.length)issues.push([name,cues,state().hint]);
   const road=gameRect($('course'));
   if(road.bottom>$('hud').clientHeight*.4)issues.push('HUD depth '+road.bottom);
   const lever=gameRect($('padClutch')),press=gameRect($('padClutch').querySelector('.clutchPress'));
   if(lever.width<55||press.height<44||gameRect($('horn')).left-lever.right<7)issues.push(['clutch clearance',lever,press]);
   for(const el of $('hud').querySelectorAll('button')){
    if(!el.offsetWidth||$('course').contains(el))continue;
    const r=gameRect(el);
    if(road.left<r.right&&road.right>r.left&&road.bottom>r.top&&road.top<r.bottom)issues.push('HUD vs '+(el.id||el.dataset.control))
   }
  }
  const shift=(up,gear)=>{
   step('油門',{v:6},{ArrowUp:.5});
   step('離合器',{v:5.8});
   step(up?'升檔':'降檔',{clutch:1},{Space:true});
   if(!up)step('降檔',{}, {Space:true,ArrowUp:.35});
   step('離合器',{gear,lessonShift:up?'upshift':'downshift'},{Space:true});
   if(/慢|100%/.test(state().hint)||!state().hint.includes(up?'補油':'平順'))issues.push(state().hint);
   step(null,{clutch:.46}); // finger lifted, lever returning automatically
   p.clutch=0;p.lessonShift=null;updateClutch()
  };
  switch(i){
   case 0:
    s.balance=s.steering=true;
    step('發動');step('離合器',{stalled:false,ignitionPending:false});
    step('升檔',{clutch:1},{Space:true});step('油門',{neutral:false},{Space:true});
    step('離合器',{clutch:.52},{ArrowUp:.4});
    p.nav.metres=12;step('油門',{clutch:0,v:3});
    break;
   case 1:shift(true,2);s.upshift=true;step(null);break;
   case 2:
    for(let n=0;n<3;n++){record.station.passed=n;step(null)}
    break;
   case 3:step('油門',{v:4});shift(true,3);break;
   case 4:shift(false,2);s.downshift=true;step(null);break;
   case 8:step('站立');step(null,{standing:true});step('坐下',{awaitSeat:true});break;
   case 5:
    step(null,{transferPhase:0});step(null,{transferPhase:1});step(null,{transferPhase:2});
    s.transfer=true;step(null,{v:4});break;
   case 7:
    step('離合器');step('油門',{clutch:.5});step('離合器',{}, {ArrowUp:.3});
    step('離合器',{feathered:true},{ArrowUp:.3});s.control=true;step(null,{clutch:0});break;
   case 6:{
    const loop=record.station.eight;
    step(null);
    p.nav.metres=loop.first+3;
    step('右腿',{steer:.5,lean:.06});step(null,{},{KeyD:true});
    step('左腿',{steer:-.5,lean:-.06},{KeyA:true});
    step(null,{steer:.5,lean:.06,practiceLeg:1},{KeyD:true});
    p.nav.metres=loop.right-1;step('右腿',{steer:0,lean:0},{KeyD:true});
    p.nav.metres=loop.right+5;step(null,{practiceLeg:0});
    s.rightLeg=true;p.nav.metres=loop.second+2;
    step('左腿',{steer:-.5,lean:-.06});
    s.leftLeg=s.leg=true;step(null);break
   }
   case 9:{
    step('站立',{v:3});step(null,{standing:true,stand:1});
    const log=record.station.logs[0];
    step('油門',{x:log.a.x-3*log.a.fx,z:log.a.z-3*log.a.fz,shiftBody:.8});
    step(null,{activeLift:true,lift:.25});break
   }
   case 10:step('油門',{v:6},{ArrowUp:.3});step('煞車');step('煞車',{slowed:true},{ArrowDown:.4});break;
   case 11:
    step('離合器');step('煞車',{clutch:.9},{Space:true});
    step('煞車',{v:0,stopped:true},{Space:true,ArrowDown:.5});step('油門',{}, {Space:true});
    step('離合器',{}, {ArrowUp:.4});s.restart=true;step(null,{v:3,clutch:0});break
  }
  clearKeys();
  return issues
 };
 window.inspectGuide=()=>{
  const safe=gameRect($('introBounds')),card=gameRect($('introCard')),issues=[];
  const overlaps=r=>r.left<card.right&&r.right>card.left&&r.top<card.bottom&&r.bottom>card.top;
  for(const el of document.querySelectorAll('#introCard,#introNext,#introSkip,#introBack,#introPreference,#liftMethods button')){
   if(!el.offsetWidth)continue;
   const r=gameRect(el);
   if(r.left<safe.left-1||r.right>safe.right+1||r.top<safe.top-1||r.bottom>safe.bottom+1||
     el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push('overflow '+el.id)
  }
  const copy=$('introCopy');
  if(copy.scrollHeight>copy.clientHeight+2||copy.scrollWidth>copy.clientWidth+2)issues.push('copy '+(copy.scrollHeight-copy.clientHeight));
  if($('introGuide').classList.contains('briefing')){
   const marks=[...$('lessonSpots').querySelectorAll('rect')];
   const key=lessonControl($('introText').querySelector('.demoNow kbd')?.textContent);
   if(!tiltSteering.active||!$('ridePad').classList.contains('motion'))issues.push('gyro off');
   const up=gameRect(lessonControl('升檔')),down=gameRect(lessonControl('降檔'));
   if(Math.abs(up.height-down.height)>.1||Math.abs(up.width-down.width)>.1||up.bottom>down.top)issues.push('unequal shift buttons');
   if(marks.length!==Number(!!key?.offsetWidth)||key&&key.offsetWidth&&marks[0]?.dataset.target!==(key.id||key.dataset.control))issues.push('wrong demo key');
   if(!$('lessonDiagram').querySelector('svg').clientWidth)issues.push('missing animation');
   for(const el of $('hud').querySelectorAll('button')){
    if(el.offsetWidth&&getComputedStyle(el).visibility!=='hidden'&&!$('course').contains(el)&&overlaps(gameRect(el)))issues.push('control '+(el.id||el.dataset.control))
   }
   for(const mark of marks){
    const id=mark.dataset.target,r=gameRect(mark);
    if(overlaps(r))issues.push('overlap '+id);
    const key=$(id)||document.querySelector('[data-control="'+id+'"]');
    const b=gameRect(key);
    if(!b.width||abs(b.left-r.left)>2||abs(b.top-r.top)>2)issues.push('misaligned '+id)
   }
  }else if(!$('introSpot').hidden&&overlaps(gameRect($('introSpot'))))issues.push('overlap');
  return issues
 }
}
phoneTest(install,async(page,send)=>{
 const client=await page.context().newCDPSession(page);
 const sizes=[[844,390,47,21],[568,320,0,0],[667,375,0,0],[844,295,47,21],[932,430,59,21],[390,844,47,34]];
 const resize=async([width,height,edge,bottom])=>{
  await page.setViewportSize({width,height});
  const insets=width<height?{left:0,right:0,top:edge,bottom}:{left:edge,right:edge,top:0,bottom};
  await client.send('Emulation.setSafeAreaInsetsOverride',{insets});
  await page.waitForTimeout(240)
 };
 await page.waitForSelector('#introSkip');
 const failures=[];
 for(const size of sizes){
  await resize(size);
  const result=await page.evaluate(()=>inspectGuide());
  assert.ok(await page.isHidden('#introPreference'));
  assert.ok(await page.isVisible('#introSkip'));
  if(result.length)failures.push(['garage',size,result])
 }
 await resize(sizes[0]);
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseTilt');
 const pose=(a,b)=>page.evaluate(([a,b])=>grip(a,b),[a,b]);
 const wait=async fn=>{
  try{await page.waitForFunction(fn,null,{timeout:8500})}
  catch(error){console.error(String(fn),await page.evaluate(()=>state()));throw error}
 };
 await pose(0,0);await page.waitForSelector('#trialTrack.live',{timeout:6000});
 // Steering may have been tested on the table. Lifting is not a backward lean.
 async function steer(pitch){
  for(const [roll,sel] of [[-18,'#tryLeft.done'],[18,'#tryRight.done'],[0,'#trialNext:enabled']]){
   await pose(roll,pitch);await page.waitForSelector(sel,{timeout:5000})
  }
 }
 await page.fill('#tiltGain','115');await steer(0);await page.check('#lockTurn');
 assert.ok(await page.isDisabled('#tiltGain')&&await page.isDisabled('#trialReset'));
 await page.waitForSelector('#trialNext:enabled');await page.tap('#trialNext');
 await page.waitForSelector('#pitchTrack.live',{timeout:4500});await pose(0,36);
 for(let j=0;j<14;j++){
  await page.waitForTimeout(60);assert.equal(await page.evaluate(()=>state().balance),0)
 }
 assert.equal(await page.locator('#tryBack.done').count(),0);
 await page.waitForSelector('#lockLean:enabled',{timeout:4000});
 await pose(0,48);await page.tap('#trialReset');await page.waitForSelector('#pitchTrack.live',{timeout:4000});
 await wait(()=>state().turn===0&&state().balance===0);
 await page.tap('#trialDefaults');await wait(()=>state().balance>.1);
 assert.equal(await page.inputValue('#tiltGain'),'115');
 await page.fill('#pitchGain','120');await page.check('#lockLean');
 assert.ok(await page.isDisabled('#pitchGain')&&await page.isDisabled('#trialDefaults'));
 await page.tap('#trialBack');assert.ok(await page.isChecked('#lockTurn'));
 await page.uncheck('#lockTurn');await pose(12,48);await page.tap('#trialReset');
 await page.waitForSelector('#trialTrack.live',{timeout:4000});await wait(()=>state().turn===0&&state().balance>.1);
 await page.tap('#trialDefaults');await wait(()=>state().turn>.3&&state().balance>.1);
 assert.equal(await page.inputValue('#pitchGain'),'120');
 await steer(36);await page.tap('#trialNext');assert.ok(await page.isChecked('#lockLean'));
 await page.uncheck('#lockLean');await page.tap('#trialDefaults');
 await wait(()=>state().turn===0&&state().balance===0);
 console.log('Passed flat pickup, separate roll and pitch locks, recenter and defaults');
 await pose(0,41);await page.waitForTimeout(450);
 assert.equal(await page.evaluate(()=>state().balance),0);
 for(const [tilt,sel] of [[18,'#tryFront.done'],[54,'#tryBack.done'],[36,'#trialOK:enabled']]){
  await pose(0,tilt);await page.waitForSelector(sel,{timeout:5000})
 }
 await page.tap('#trialOK');
 await page.waitForSelector('#introGuide.briefing[open], #retryLoad:visible',{timeout:12000}).catch(async error=>{
  console.error(await page.evaluate(()=>[state(),document.querySelector('dialog[open]')?.id,document.querySelector('#status')?.textContent]));
  throw error
 });
 assert.ok(await page.isHidden('#retryLoad'),await page.textContent('#status'));
 assert.match(await page.innerText('#introText'),/向左傾斜/);
 for(const size of sizes){
  await resize(size);
  const results=[];
  await page.evaluate(()=>showResults());
  assert.equal(await page.innerText('#heading'),'新手教學已完成');
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/finish-'+size[0]+'.png',scale:'css'});
  await page.tap('#viewPractice');
  for(const [name,count] of [['results',18],['stages',16],['drill',18]]){
   if(name==='stages')await page.tap('#lessonFrom');
   if(name==='drill'){
    await page.tap('#stageGrid [data-stage="10"]');
    assert.equal(await page.evaluate(()=>document.querySelector('#lessonFrom').value),'10');
    await page.evaluate(()=>showResults(true));
    assert.ok(await page.isVisible('#skillGrid [data-stage="4"].earned'))
   }
   const audit=await page.evaluate(()=>auditResults());
   if(audit.bad.length||audit.count!==count)failures.push([name,size,audit]);
   if(process.argv.includes('--shots'))await page.screenshot({path:'dist/'+name+size[0]+'x'+size[1]+'.png',scale:'css'})
  }
  await page.tap('#skillGrid [data-stage="8"]');
  await page.tap('#retryLesson');
  await page.waitForSelector('#introGuide.briefing[open]');
  assert.equal(await page.evaluate(()=>state().stage),8);
  for(let i=0;i<12;i++){
   const [info,issues]=await page.evaluate(i=>[previewGuide(i),inspectGuide()],i);
   results.push(info.hint);
   if(issues.length)failures.push(['lesson',size,i+1,issues]);
   if(i===9){
    const methods=await page.evaluate(()=>{
     const errors=[];
     if($('liftMethods').children[0].getAttribute('aria-pressed')!=='true')errors.push('CRF first log should start seated');
     for(const n of [0,2,1]){
      $('liftMethods').children[n].click();
      errors.push(...inspectGuide())
     }
     return errors
    });
    if(methods.length)failures.push(['lift choices',size,methods])
   }
   if(process.argv.includes('--shots')&&size[0]===844&&size[1]===390&&[1,8,9].includes(i))await page.screenshot({path:'dist/lesson'+i+'.png',scale:'css'})
   const steps=await page.evaluate(i=>stepsAt(i),i);
   if(steps.length)failures.push(['actions',size,i+1,steps])
  }
  if(size===sizes[0])console.log(results);
  await page.evaluate(()=>previewGuide(0));
  if(failures.length)console.log(size,failures.slice(-1));
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/brief'+size[0]+'x'+size[1]+'.png',scale:'css'})
 }
 await resize(sizes[0]);await page.evaluate(()=>previewGuide(0));
 await page.tap('#introNext');
 const cue=async id=>{
  try{await page.waitForFunction(id=>state().cue.length===1&&state().cue[0]===id,id,{timeout:6500})}
  catch(e){console.error('expected',id,await page.evaluate(()=>state()));throw e}
 };
 for(const [a,b,hint] of [[-18,36,'向右傾斜'],[18,36,'轉回正中'],[0,36,'前傾'],[0,18,'後傾'],[0,54,'原來的握姿']]){
  await pose(a,b);await page.waitForFunction(t=>!state().cue.length&&state().hint.includes(t),hint,{timeout:5000})
 }
 await pose(0,36);await cue('padStart');
 await page.tap('#padStart');await cue('padClutch');
 assert.ok(await page.isVisible('#padClutch.quickCue'));
 const r=await page.locator('#padClutch').boundingBox(),gas=await page.locator('#padGas').boundingBox();
 const pos=n=>({id:1,x:r.x+r.width/2,y:r.y+r.height-12-(n?4+n*r.height*.56:0)});
 const fuel={id:2,x:gas.x+gas.width/2,y:gas.y+gas.height*.23};
 const u=await page.locator('[data-control="ShiftLeft"]').boundingBox();
 const up={id:3,x:u.x+u.width/2,y:u.y+u.height/2};
 const top={...pos(0),y:r.y+12};
 // An upper-rail touch even over the striped zone starts at the current lever, not at the contact.
 const middle={...top,y:r.y+.33*r.height};
 await send('Start',middle);await wait(()=>state().pull===0);
 await send('Move',{...middle,x:middle.x+20,y:middle.y+3});
 await page.waitForTimeout(80);
 assert.equal(await page.evaluate(()=>state().clutch),0);
 await send('End');await wait(()=>state().pull===null);
 await send('Start',top);await wait(()=>state().pull===0);
 await send('Move',{...top,y:top.y+r.height*.28+4});await wait(()=>Math.abs(state().clutch-.5)<.07);
 await send('Start',up);await send('End',up);await page.waitForTimeout(180);
 assert.equal(await page.evaluate(()=>state().gear),0);
 await send('Cancel');await wait(()=>state().clutch===0);
 assert.equal(await page.getAttribute('#padClutch','aria-valuenow'),'100');
 await send('Start',pos(0));await cue('ShiftLeft');
 assert.equal(await page.evaluate(()=>state().clutch),1);
 await send('Start',up);await send('End',up);await cue('padGas');
 await send('Start',fuel);await cue('padClutch');
 await send('Move',pos(.5));await wait(()=>Math.abs(state().clutch-.5)<.07&&state().speed>.1);
 assert.equal(await page.getAttribute('#gear','data-clutch'),'friction');
 assert.ok(await page.isVisible('#padClutch.friction'));
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/clutch.png',scale:'css'});
 await send('Move',pos(.75));await wait(()=>state().clutch>.15&&state().clutch<.37);
 await send('End',pos(.75));await wait(()=>state().clutch===0);
 assert.equal(await page.evaluate(()=>state().impulse),0);
 await wait(()=>state().speed>3);await send('End');await page.tap('#pov');
 assert.doesNotMatch((await page.evaluate(()=>state())).hint,/視角|人稱/);
 await page.tap('#pov');
 // Start each drill at its normal speed, then use the two real touch controls.
 const d=await page.locator('[data-control="ControlLeft"]').boundingBox();
 const down={id:3,x:d.x+d.width/2,y:d.y+d.height/2};
 for(const [stage,shift,gear,skill] of [[1,up,2,'upshift'],[3,up,3,'third'],[4,down,2,'downshift']]){
  await page.evaluate(i=>previewGuide(i),stage);
  await page.tap('#introNext');
  assert.equal(await page.evaluate(()=>state().mode),'ride');assert.ok(await page.isHidden('#countdown'));
  await send('Start',pos(0));await wait(()=>state().full);
  await send('Start',shift);await send('End',shift);
  if(stage===3){
   await send('Move',pos(.5));await wait(()=>state().gear===3&&state().pending&&state().pressure<1);
   await page.waitForTimeout(210);
   const held=await page.evaluate(()=>state());
   assert.ok(!held.skills.third&&held.pressure>0&&held.pressure<1);
   assert.match(held.hint,/放開離合器.*補油/);
   await send('Move',pos(.93));
   await wait(()=>state().skills.third&&state().pressure===1&&state().clutch>0)
  }
  await send('End');
  await page.waitForFunction(([g,k])=>state().gear===g&&state().skills[k]&&!state().pending,[gear,skill],{timeout:3000});
  console.log('Shift',stage,skill,'credited in gear',gear)
 }
 const drill=async stage=>{
  await page.evaluate(i=>previewGuide(i),stage);
  await page.tap('#introNext');assert.equal(await page.evaluate(()=>state().mode),'ride');assert.ok(await page.isHidden('#countdown'))
 };
 const small={...fuel,y:gas.y+gas.height*.35},brake={...fuel,y:gas.y+gas.height*.74};
 await drill(7);await cue('padClutch');
 assert.ok(await page.isVisible('#padClutch.railCue'));
 await send('Start',top,small);await send('Move',{...top,y:top.y+r.height*.28+4});
 await wait(()=>state().feathered&&!state().skills.control);
 await send('End',pos(.5));await wait(()=>state().skills.control);await send('End');
 await drill(10);await send('Start',brake);await wait(()=>state().slowed);await send('End');
 await drill(11);await send('Start',pos(0),brake);
 await wait(()=>state().stopped&&!state().skills.restart);await send('End',brake);
 await send('Start',small);await send('Move',pos(.5));
 await wait(()=>state().speed>.1&&!state().skills.restart);
 await send('End',pos(.5));await wait(()=>state().skills.restart);await send('End');
 console.log('Passed live friction zone, braking, complete stop and restart on phone controls');
 await page.evaluate(()=>showResults());
 await page.tap('#accept');await page.waitForSelector('#menu');
 assert.deepEqual(failures,[],JSON.stringify(failures));
 console.log('Passed guide choice, 12 gyro lessons and both completion screens in 6 phone layouts, live motion, starting, clutch engagement and quick shifting')
}).catch(e=>{console.error(e);process.exitCode=1});
