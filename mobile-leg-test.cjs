const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function probe(){
 window.legs=()=>({mode,leg:p.leg,ok:!!record.practice?.leg,ignition:p.ignitionPending,
  cue:p.practiceLeg,held:!!(keys.KeyA||keys.KeyD),speed:p.v,lean:p.lean,hint:$('lessonText').textContent});
 window.checkBorder=()=>{
  const original=p,buttons=[...$('padLegs').querySelectorAll('button')];
  p={...p,v:1.25,steer:-.84,lean:-.055};
  const result=[];
  for(const pose of [{},{steer:.87,lean:.061},{pilot:{}},{pilot:null},{v:1.6},{v:1.2,air:true},{air:false,leg:1},{leg:0,lean:0}]){
   Object.assign(p,pose);ridePad.refresh();
   result.push(buttons.find(b=>b.classList.contains('supportCue'))?.dataset.control||'-')
  }
  p=original;ridePad.refresh();
  return result
 };
 window.legAt=m=>{
  const q=along(plan.eight[m]+1);
  Object.assign(p,{x:q.x,z:q.z,heading:q.heading,vx:q.fx*2.5,vz:q.fz*2.5,v:2.5,
   nav:{...q,dist:0},steer:0,lean:0});
  contactRide(0,true)
 };
 window.drillLeg=()=>{pauseRide();check=plan.targets.length;retryLesson(legLesson)}
}

phoneTest(probe,async(page,send)=>{
 const wait=condition=>page.waitForFunction(condition,null,{timeout:8500});
 const ride=()=>wait(()=>legs().mode==='ride'&&document.getElementById('countdown').hidden);
 const left='#padLegs [data-control="KeyA"]',right='#padLegs [data-control="KeyD"]';
 await page.tap('#introSkip');
 await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');
 await page.tap('#introNext');await ride();
 assert.ok(await page.isVisible(left)&&await page.isVisible(right));
 const key=async(selector,id)=>{
  const r=await page.locator(selector).boundingBox();
  return {id,x:r.x+r.width/2,y:r.y+r.height/2}
 };
 const a=await key(left,1),d=await key(right,2);
 await send('Start',a);await wait(()=>legs().leg===-1);
 await send('Cancel');
 await wait(()=>!legs().held&&legs().leg===0);
 await send('Start',d);await wait(()=>legs().leg===1);
 await send('Move',{...d,x:d.x+150});await send('End');
 await wait(()=>legs().leg===0);
 assert.equal(await page.evaluate(()=>legs().ok),false);
 assert.ok(await page.evaluate(()=>legs().ignition));
 console.log('PASS: pointer cancellation and sliding away retract both legs without credit');

 await page.evaluate(()=>drillLeg());
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.textContent('#introText'),/右腿.*右迴轉.*左迴轉.*放開/s);
 assert.match(await page.textContent('#introGuide'),/減速過丘.*遠錐右轉.*近錐左轉/);
 await page.waitForSelector('#lessonDiagram .bank');
 if(process.argv.includes('--shots')){
  await page.waitForFunction(()=>Number(document.querySelector('#lessonDiagram .ground').style.opacity)>.7);
  await page.screenshot({path:'dist/leg-demo.png',scale:'css'})
 }
 await page.tap('#introNext');await ride();
 await page.evaluate(()=>legAt('first'));
 await page.waitForSelector(right+'.lessonCue',{timeout:4500});
 assert.equal(await page.locator('#padMore').count(),0);
 assert.equal(await page.locator(left+'.lessonCue').count(),0);
 assert.deepEqual(await page.evaluate(()=>checkBorder()),['KeyA','KeyD','-','KeyD','-','-','-','-']);
 const turn=await key('[data-control="ArrowRight"]',3);
 await send('Start',d);
 await wait(()=>legs().leg>.95);
 await page.waitForSelector('[data-control="ArrowRight"].lessonCue',{timeout:1700});
 assert.equal(await page.evaluate(()=>legs().cue),0);
 await send('Start',turn);
 await wait(()=>legs().cue===1);
 await send('Cancel');
 await wait(()=>!legs().held&&!legs().leg);
 assert.equal(await page.evaluate(()=>legs().ok),false);
 await page.evaluate(()=>legAt('first'));
 await send('Start',d);await send('Start',turn);
 await wait(()=>legs().cue===1);
 await send('End',turn);
 await page.evaluate(()=>legAt('right'));
 await wait(()=>legs().leg===1&&legs().hint.includes('放開'));
 assert.equal(await page.evaluate(()=>legs().ok),false);
 await send('End');
 await wait(()=>!legs().leg&&document.getElementById('lessonTitle').textContent.includes('右腳 ✓'));
 assert.equal(await page.evaluate(()=>legs().ok),false);
 const other=await key('[data-control="ArrowLeft"]',4);
 await page.evaluate(()=>legAt('second'));
 await page.waitForSelector(left+'.lessonCue');
 await send('Start',a);await send('Start',other);
 await wait(()=>legs().cue===-1);
 await send('End');
 await wait(()=>legs().ok&&legs().leg===0);
 await wait(()=>document.getElementById('lessonTitle').textContent.includes('✓'));
 assert.equal(await page.locator('#padLegs .lessonCue').count(),0);
 console.log('PASS: low-speed side cues, stage 6 figure-eight, both legs, independent steering and peg return')
}).catch(e=>{console.error(e);process.exitCode=1});
