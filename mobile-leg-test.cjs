const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function probe(){
 window.legs=()=>({mode,leg:p.leg,ok:!!record.practice?.leg,ignition:p.ignitionPending});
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
 await page.tap(left);
 await wait(()=>legs().leg<0);
 await wait(()=>legs().leg===0);
 assert.equal(await page.evaluate(()=>legs().ok),false);
 assert.ok(await page.evaluate(()=>legs().ignition));
 console.log('PASS: one tap before ignition moves the leg without crediting a later exercise');

 await page.evaluate(()=>drillLeg());
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.textContent('#introText'),/右腿.*左腿.*放開/s);
 await page.tap('#introNext');await ride();
 await page.waitForSelector(right+'.lessonCue',{timeout:4500});
 assert.equal(await page.locator('#padMore').count(),0);
 assert.equal(await page.locator(left+'.lessonCue').count(),0);
 const r=await page.locator(right+'.lessonCue').boundingBox();
 await send('Start',{id:1,x:r.x+r.width/2,y:r.y+r.height/2});
 await wait(()=>legs().leg>.95);
 assert.equal(await page.evaluate(()=>legs().ok),false);
 await send('End');
 await wait(()=>legs().ok&&legs().leg===0);
 await wait(()=>document.getElementById('lessonTitle').textContent.includes('✓'));
 assert.equal(await page.locator('#padLegs .lessonCue').count(),0);
 console.log('PASS: stage 9 highlights one leg, holding and releasing completes practice')
}).catch(e=>{console.error(e);process.exitCode=1});
