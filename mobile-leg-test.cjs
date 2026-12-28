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
 window.drillLeg=()=>{pauseRide();check=plan.targets.length;retryLesson(8)}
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
 assert.match(await page.textContent('#introText'),/右腿.*平衡.*放開.*右腿/s);
 assert.match(await page.textContent('#introGuide'),/左彎換左腿/);
 await page.waitForSelector('#lessonDiagram .bank');
 if(process.argv.includes('--shots')){
  await page.waitForFunction(()=>Number(document.querySelector('#lessonDiagram .ground').style.opacity)>.7);
  await page.screenshot({path:'dist/leg-demo.png',scale:'css'})
 }
 await page.tap('#introNext');await ride();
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
 await send('Start',d);await send('Start',turn);
 await wait(()=>legs().cue===1);
 await send('End',turn);
 await wait(()=>legs().leg===1&&legs().hint.includes('收回腳踏'));
 assert.equal(await page.evaluate(()=>legs().ok),false);
 await send('End');
 await wait(()=>legs().ok&&legs().leg===0);
 await wait(()=>document.getElementById('lessonTitle').textContent.includes('✓'));
 assert.equal(await page.locator('#padLegs .lessonCue').count(),0);
 console.log('PASS: low-speed side cues, stage 9 inside support, independent steering and peg return')
}).catch(e=>{console.error(e);process.exitCode=1});
