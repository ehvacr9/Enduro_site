const {phoneTest,assert}=require('./mobile-test-phone.cjs');

// Use the actual slalom lesson and frame integrator. Only the approach to the first cone is scripted.
function probe(){
 window.inCourse=()=>mode==='ride'&&$('countdown').hidden;
 window.drillCones=()=>{pauseRide();check=plan.targets.length;retryLesson(gateLesson)};
 window.eightPreview=()=>{
  const loop=plan.eight,t=(loop.near+loop.far)/2;
  const [x,z]=dinghu.point(0,t);
  const cam=new T.OrthographicCamera(-19,19,9.4,-9.4,.1,56);
  cam.position.set(x,getHeight(x,z)+20,z);
  cam.up.set(dinghu.fz,0,-dinghu.fx);
  cam.lookAt(x,getHeight(x,z),z);
  // Move the active camera too so terrain visibility follows the preview instead of the slalom lesson.
  check=legLesson;setPracticeArea(check,true);
  const q=along(loop.begin+4);
  resetState(q.s);p.x=q.x;p.z=q.z;p.heading=q.heading;p.nav=q;
  contactRide(0,true);view(step);updateGuide(performance.now());
  camera.position.copy(cam.position);cull();
  renderer.render(world,cam);
  return renderer.domElement.toDataURL()
 };
 window.crossCone=(speed,offset,photo=false)=>{
  const {m,cone}=practiceMarkers.turns[0],q=along(m-3.4);
  resetPracticeCone(cone,practiceMarkers.props.indexOf(cone));
  practiceMarkers.cones.instanceMatrix.needsUpdate=true;
  resetState(q.s);p.neutral=false;started=true;
  p.heading=atan2(cone.origin.x-p.x,p.z-cone.origin.z);
  p.v=speed;p.vx=speed*sin(p.heading);p.vz=-speed*cos(p.heading);
  p.x-=offset*cos(p.heading);p.z-=offset*sin(p.heading);
  contactRide(0,true);
  const r={speed,offset,front:-1,rear:-1,brace:0,correction:0,lean:0,squeeze:0};
  for(let n=0;n<200;n++){
   simulate(step);
   if(p.coneFront>.005&&r.front<0)r.front=n;
   if(p.coneRear>.005&&r.rear<0)r.rear=n;
   r.brace=max(r.brace,p.coneBrace);
   if(abs(r.correction)<abs(p.coneCounter))r.correction=p.coneCounter;
   r.lean=max(r.lean,abs(p.lean));r.squeeze=max(r.squeeze,cone.squeeze);
   if(photo&&p.coneRear>.015)break
  }
  view(step);hud(0);
  const rider=model.rider.torso;
  if(photo)renderer.render(world,camera);
  return {...r,fallen:cone.fallen,fall:p.fall,body:rider.visible&&Number.isFinite(rider.position.y+rider.rotation.z)}
 }
}

phoneTest(probe,async(page,send)=>{
 const start=async()=>{
  await page.waitForSelector('#introGuide.briefing[open]');
  await page.tap('#introNext');
  await page.waitForFunction(()=>inCourse())
 };
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');
 await start();await page.evaluate(()=>drillCones());await start();
 await page.tap('#pov');
 await send('Start',{id:3,x:390,y:202});await send('Move',{id:3,x:610,y:206});await send('End');
 const [clear,left,right,slow,fast]=await page.evaluate(()=>[
  crossCone(6,.52),crossCone(6,-.22),crossCone(6,.22),crossCone(5,0),crossCone(8,0,true)
 ]);
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/cone-phone.png',scale:'css'});
 console.table([clear,left,right,slow,fast]);
 for(const r of [clear,left,right,slow,fast])assert.ok(!r.fall&&r.body&&Number.isFinite(r.lean));
 assert.ok(!clear.fallen&&!clear.brace&&clear.front<0&&clear.rear<0);
 assert.ok(left.fallen&&right.fallen&&left.correction*right.correction<0&&left.rear<0&&right.rear<0);
 for(const r of [slow,fast])assert.ok(r.fallen&&r.front>=0&&r.rear>r.front&&r.squeeze>.6&&r.brace>0);
 assert.ok(fast.rear-fast.front<slow.rear-slow.front);
 if(process.argv.includes('--shots')){
  const shot=await page.evaluate(()=>eightPreview());
  require('node:fs').writeFileSync('dist/eight-top.png',Buffer.from(shot.split(',')[1],'base64'))
 }
 console.log('Passed mobile third-person ride: miss, mirrored glances and independent wheel contacts')
}).catch(error=>{console.error(error);process.exitCode=1});
