const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function probe(){
 window.legs=()=>({mode,leg:p.leg,ok:!!record.practice?.leg,ignition:p.ignitionPending});
 window.drillLeg=()=>{pauseRide();check=plan.targets.length;retryLesson(8)}
}

phoneTest(probe,async(page,send)=>{
 const wait=condition=>page.waitForFunction(condition,null,{timeout:8500});
 const ride=()=>wait(()=>legs().mode==='ride'&&document.getElementById('countdown').hidden);
 const left='#padRight [data-control="KeyA"]',right='#padRight [data-control="KeyD"]';
 await page.tap('#introSkip');
 await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');
 await page.tap('#introNext');await ride();
 if(!await page.isVisible(left))await page.tap('#padMore');
 await page.tap(left);
 await wait(()=>legs().ok&&legs().leg===0);
 assert.ok(await page.evaluate(()=>legs().ignition));
 console.log('PASS: one tap before ignition completes the exercise');

 await page.evaluate(()=>drillLeg());
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.match(await page.innerText('#introText'),/左腿.*右腿.*放開/s);
 await page.tap('#introNext');await ride();
 await page.waitForSelector(right+'.cue',{timeout:4500});
 await page.tap('#padMore');await page.waitForSelector('#padMore.cue',{timeout:4500});
 await page.tap('#padMore');
 await page.waitForSelector(left+'.cue',{timeout:4500});
 const r=await page.locator(right+'.cue').boundingBox();
 await send('Start',{id:1,x:r.x+r.width/2,y:r.y+r.height/2});
 await wait(()=>legs().leg>.95);
 assert.equal(await page.evaluate(()=>legs().ok),false);
 await send('End');
 await wait(()=>legs().ok&&legs().leg===0);
 await wait(()=>document.getElementById('lessonTitle').textContent.includes('✓'));
 assert.equal(await page.locator('#padRight .cue').count(),0);
 console.log('PASS: stage 9 highlights both legs, holding and releasing completes practice')
}).catch(e=>{console.error(e);process.exitCode=1});
