// Real touch events drive the game RAF loop, including simultaneous flight inputs.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.viewCourse=key=>{
  const root=practiceMarkers;
  if(!key)return [garageRouteIndex(),!!root?.visible,!!record.station];
  if(!root?.visible||!root.parent||record.station)throw Error('flight must only preview lesson props');
  const object=root[key],m=new T.Matrix4();
  object.getMatrixAt(key==='cones'?object.count-1:0,m);
  const x=m.elements[12],z=m.elements[14];
  const q=(key==='entry'?root.entryBands:key==='strips'?root.standBands:key==='logs'?root.logSites:root.slowBands)[0].a;
  if(key!=='cones'&&hypot(x-q.x,z-q.z)>.01)throw Error('flight and wheel positions differ');
  const yaw=key==='cones'?0:q.heading;
  placeFlight({x:x-6*sin(yaw),z:z+6*cos(yaw),y:getHeight(x,z)+3.5,yaw,pitch:.47});
  return object.visible&&object.count
 };
 window.airProbe=()=>({
  mode,x:flightStick.x,z:flightStick.z,boost:flightStick.boost,yaw:flight.yaw,pitch:flight.pitch,
  pos:airCam.position.toArray(),speed:flight.vel.length(),held:[...flight.held.keys()],
  fingers:flight.drag.size,lift:flight.lift,turned:turnedScreen
 })
}
phoneTest(install,async(page,send)=>{
 const state=()=>page.evaluate(()=>airProbe());
 const wait=async fn=>{
  try{await page.waitForFunction(fn,null,{timeout:8000})}
  catch(e){console.error(await state());throw e}
 };
 const point=async(selector,id)=>{
  const r=await page.locator(selector).boundingBox();
  assert.ok(r,selector);return {id,x:r.x+r.width/2,y:r.y+r.height/2}
 };
 const shot=async id=>{if(process.argv.includes('--shots'))await page.screenshot({path:'dist/air-'+id+'.png',scale:'css'})};
 const frames=n=>page.evaluate(async n=>{while(n--)await new Promise(requestAnimationFrame)},n);
 const stopped=async()=>{
  await wait(()=>{const a=airProbe();return !a.fingers&&!a.held.length&&!a.x&&!a.z&&!a.speed&&!a.lift});
  const a=await state();await frames(4);
  assert.deepEqual(await state(),a,'drift after release')
 };
 await page.tap('#introSkip');await page.tap('#skyLaunch');
 await page.waitForSelector('#loader',{state:'hidden'});
 await wait(()=>airProbe().mode==='fly');await shot('start');
 for(const [key,count] of [['entry',2],['strips',5],['approach',2],['logs',3],['cones',null]]){
  const actual=await page.evaluate(k=>viewCourse(k),key);
  assert.ok(count===null?actual>2:actual===count,key);
  await frames(5);await shot(key)
 }
 await page.tap('#airReset');await stopped();
 page.setDefaultTimeout(8500);
 for(const [width,height] of [[844,390],[568,320],[667,375],[844,295],[932,430],[390,844],[844,390]]){
  await page.setViewportSize({width,height});await frames(5);
  if(height>width){
   await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
   const c=await point('#airTouch',1);
   await send('Start',c);await send('Move',{...c,x:c.x+33});
   await send('End');await stopped();
   continue
  }
  await page.waitForSelector('#turnPrompt',{state:'detached'});
  const issue=await page.evaluate(()=>{
   const ids=['#airTouch','#airPad','#airRead','#airIndex','#air .surveyButtons'];
   const boxes=ids.map(id=>document.querySelector(id).getBoundingClientRect());
   for(const [i,b] of boxes.entries()){
    if(!b.width||!b.height||b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1)return [ids[i],b.toJSON()];
    for(let j=0;j<i;j++){
     const a=boxes[j];
     if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)return [ids[j],ids[i]]
    }
   }
   for(const b of document.querySelectorAll('#airPad button,#air .surveyButtons button,#airTouch')){
    const r=b.getBoundingClientRect();
    if(Math.min(r.width,r.height)<39||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return b.outerHTML.slice(0,80)
   }
  });
  if(width===568||width===844&&height===295)await shot(width+'x'+height);
  assert.ok(!issue,width+'x'+height+' '+JSON.stringify(issue));
 }
 console.log('Flight layout, touch targets and portrait pause passed');
 const stick=await point('#airTouch',1),up=await point('[data-fly=KeyE]',2),down=await point('[data-fly=KeyQ]',2);
 const look={id:3,x:526,y:168},right={...look,x:570,y:191};
 const slow={...stick,y:stick.y-18},fast={...stick,y:stick.y-80};
 const initial=await state();
 await send('Start',stick);await send('Move',{...stick,x:stick.x+2});await frames(2);
 assert.deepEqual((await state()).pos,initial.pos,'movement inside dead zone');
 await send('Move',slow);await wait(()=>airProbe().speed>1.5);
 const a=await state();assert.ok(a.z>0&&a.z<.6&&a.boost===1);
 await send('Move',fast);await wait(()=>airProbe().boost>2&&airProbe().speed>10);
 await send('Start',fast,up);await send('Start',fast,up,look);await send('Move',fast,up,right);
 await wait(()=>airProbe().fingers===1&&airProbe().held.includes('KeyE'));
 await frames(5);
 const b=await state();
 assert.ok(b.pos[1]>a.pos[1]&&b.yaw>a.yaw&&b.pitch>a.pitch&&b.speed>a.speed);
 await shot('flying');
 await send('End',up);await frames(3);
 const c=await state();assert.ok(c.z>.95&&!c.held.length&&c.fingers===1);
 await send('Cancel');await stopped();
 await send('Start',down);await wait(()=>airProbe().speed>1);
 await frames(4);await send('End');await stopped();assert.ok((await state()).pos[1]<c.pos[1]);
 console.log('Dead zone, fine speed, boost, three-finger movement, height and look passed');
 const other={id:4,x:326,y:168},apart={...other,x:273};
 await send('Start',look);await send('Start',look,other);await send('Move',look,apart);await frames(3);
 assert.ok((await state()).pos[1]<c.pos[1]);
 await send('End',apart);await send('Move',right);await send('End');await stopped();
 console.log('Two to one finger handoff passed');
 const mini=await point('#airMini',5),before=await state();
 await send('Start',mini);await send('Move',{...mini,x:mini.x+24});await send('End');await frames(2);
 assert.deepEqual((await state()).pos,before.pos,'mini map drag caused a teleport');
 await page.tap('#airMini');await frames(2);assert.notDeepEqual((await state()).pos,before.pos);
 await page.tap('#airReset');await stopped();
 for(const key of ['airLines','airTop']){
  const old=await page.getAttribute('#'+key,'aria-pressed');
  await page.tap('#'+key);await frames(2);
  assert.notEqual(await page.getAttribute('#'+key,'aria-pressed'),old);
  await page.tap('#'+key);await frames(2);assert.equal(await page.getAttribute('#'+key,'aria-pressed'),old)
 }
 console.log('Mini map drag, tap and return to origin passed');
 await send('Start',stick);await send('Move',fast);
 // Lift the map finger while the joystick is still held. No synthetic click is required.
 const map=await point('#airMap',4);
 await send('Start',map);await send('End',map);await send('End');
 await page.waitForSelector('#airAtlas[open]');await page.tap('#airChartBack');await page.waitForSelector('#airAtlas',{state:'hidden'});await stopped();
 console.log('Map pause and return passed');
 await send('Start',up);await page.evaluate(()=>dispatchEvent(new Event('blur')));await send('End');await stopped();
 await send('Start',stick);await send('Move',fast);await page.setViewportSize({width:390,height:844});await send('End');await stopped();
 await frames(3);await shot('turned');
 await page.setViewportSize({width:844,height:390});await page.waitForSelector('#turnPrompt',{state:'detached'});
 await page.tap('#airBack');await wait(()=>airProbe().mode==='garage');await page.waitForSelector('#menu');
 assert.deepEqual(await page.evaluate(()=>viewCourse()),[5,false,false]);
 // Preview an unconfirmed lesson from a different locked route, then preview a trail.
 await page.tap('#routeSelect');await page.tap('#twForest');await page.tap('#beginnerRoute');await page.tap('#lockRoute');
 await page.tap('#routeSelect');await page.tap('#twSchool');await page.tap('#lessonRoute');
 for(const lesson of [true,false]){
  if(!lesson)await page.tap('#beginnerRoute');
  await page.tap('#planFly');await page.waitForSelector('#loader',{state:'hidden',timeout:120000});
  await wait(()=>airProbe().mode==='fly');
  assert.deepEqual(await page.evaluate(()=>viewCourse()),[0,lesson,false]);
  await page.tap('#airBack');await wait(()=>airProbe().mode==='plan')
 }
 console.log('Pinch, mini map taps, map pause, blur, rotation and return passed')
}).catch(e=>{console.error(e);process.exitCode=1});
