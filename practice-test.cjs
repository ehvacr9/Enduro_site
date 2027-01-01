const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.driveWithPilot=()=>{
  const values={accelerating:0,braking:0,disengaged:0,engaged:0,errors:0};
  let time=performance.now();
  for(let i=0;i<900&&p.pilot;i++){
   advanceRide(1/30,time+=1000/30);
   const gas=Number($('padGas').getAttribute('aria-valuenow'));
   const clutch=Number($('padClutch').getAttribute('aria-valuenow'));
   if(gas>0)values.accelerating++;
   if(gas<0)values.braking++;
   if(clutch===0)values.disengaged++;
   if(clutch===100)values.engaged++;
   const slider=Number($('padGas').style.getPropertyValue('--open'));
   if(ridePad.gas||ridePad.brake||ridePad.pull!=null||gas!==round(slider*100)||
      gas>0&&gas!==round(100*p.throttle)||gas<0&&gas!==round(-100*p.braking)||
      clutch!==round(100*(1-p.clutch)))values.errors++
  }
  last=performance.now();
  return values
 };
 window.practiceState=()=>[mode,check,p.gear,p.v,!!record.trace,record.station?.from,p.nav.metres];
 window.areaTest=i=>{
  if(i!==check){
   $('introNext').click();pauseRide();startPractice(i,'test')
  }
  const card=gameRect($('introCard')),button=gameRect($('introNext')),demo=gameRect($('lessonDiagram'));
  const bad=[];
  for(const key of $('hud').querySelectorAll('button')){
   if(!key.offsetWidth||$('course').contains(key)||getComputedStyle(key).visibility==='hidden')continue;
   const r=gameRect(key);
   if(r.bottom>card.top&&r.top<card.bottom&&r.left<card.right&&r.right>card.left)bad.push(key.id||key.dataset.control)
  }
  return [i,round(card.width),round(card.height),round(demo.width),round(card.left),round(card.top),bad,button.bottom>innerHeight||button.right>innerWidth,abs(p.nav.metres-record.station.from)>.9]
 };
 window.testPilotPad=()=>{
  const result=[];
  const show=()=>{ridePad.paintGas();result.push([$('padGas').getAttribute('aria-valuenow'),ridePad.gas,ridePad.brake])};
  p.pilot={brake:false};p.throttle=.67;show();
  p.pilot.brake=true;p.braking=.48;show();p.pilot=null;p.throttle=p.braking=0;show();
  return result
 }
}
phoneTest(install,async page=>{
 if(process.argv.includes('--pilot')){
  await page.tap('#introSkip');await page.tap('#routeSelect');await page.tap('#twForest');await page.tap('[data-route="0"]');
  await page.tap('#lockRoute');await page.tap('#start');await page.tap('#chooseArrows');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await page.tap('#pilot');
  const values=await page.evaluate(()=>driveWithPilot());
  console.log('Pilot 30s',values);
  assert.ok(!values.errors&&values.accelerating&&values.braking&&values.disengaged&&values.engaged);
  await page.tap('#pilot');
  await page.waitForSelector('#padGas[aria-valuenow="0"]',{timeout:4000});
  return
 }
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.ok(await page.isVisible('#lessonDiagram svg'));
 assert.deepEqual(await page.evaluate(()=>testPilotPad()),[['67',0,0],['-48',0,0],['0',0,0]]);
 const issues=[];
 for(const [width,height] of [[844,390],[568,320],[667,375],[932,430],[390,844]]){
  await page.setViewportSize({width,height});
  await page.waitForTimeout(270);
  for(let i=0;i<12;i++){
   const r=await page.evaluate(index=>areaTest(index),i);
   if(r[6].length||r[7]||r[8]||r[3]<80)issues.push([width,r]);
   if(process.argv.includes('--shots')&&[0,2,9].includes(i))await page.screenshot({path:'dist/practice-'+width+'-'+i+'.png',scale:'css'})
  }
 }
 console.log('layout',issues.length,JSON.stringify(issues.slice(0,4)));
 await page.evaluate(()=>areaTest(0));await page.tap('#introNext');
 assert.deepEqual((await page.evaluate(()=>practiceState())).slice(0,2),['ride',0]);
 assert.ok(await page.isHidden('#countdown'));
 const client=await page.context().newCDPSession(page);
 for(const key of ['ArrowLeft','ArrowRight','KeyW','KeyS']){
  const selector='[data-control="'+key+'"].lessonCue';
  const el=await page.waitForSelector(selector,{timeout:6000});
  const {x,y,width,height}=await el.boundingBox();
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
  try{await page.waitForSelector(selector,{state:'hidden',timeout:5000})}
  finally{await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 }
 await page.waitForSelector('#padStart.lessonCue',{timeout:5000});
 await page.tap('#padStart');await page.waitForSelector('#padClutch.lessonCue',{timeout:6000});
 assert.deepEqual(issues,[]);
 console.log('PASS 12 practice areas, 5 mobile viewports, immediate start and pilot slider');
}).catch(e=>{console.error(e);process.exitCode=1});
