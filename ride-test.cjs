const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');

function observe(){
 window.readRide=()=>({
  mode,elapsed,check,rescues,trip:trip.metres,x:p.x,z:p.z,v:p.v,gear:p.gear,leg:p.leg,
  signal:p.signal,signalAge:p.signalAge,view:firstView,brake:p.braking,
  lift:p.lift,rpm:p.rpm,traffic:trailTraffic.riders.map(r=>r.d),
  feet:model.rider.legs.map(l=>l.boot.position.toArray()),risk:p.risk
 });
 window.rescueTest=()=>{rescue();return cos(p.heading-launchPoint().heading)>.99};
 window.leanTest=angle=>{
  p.lean=angle*degree;p.v=angle?4:0;
  for(let j=0;j<48;j++)extendLeg(step,false,false);
  positionFeet(model,()=>{},p);
  return readRide()
 };
 window.freeClock=()=>[elapsed,dialSample().seconds,plan.free,$('clock').hidden,$('progress').hidden];
 window.parkingCheck=()=>{
  const report={vansAndBikes:stems.filter(t=>t.kind===4).length,rockBeds:rockBeds.length,roots:woodRuns.length-logs.length};
  const blocked=[];
   if(landSigns.some(item=>item.name.includes('頂湖六街')))blocked.push('extra street label');
   const end=at(span(32,.95));
   if(!sections.some(o=>o.children.length&&hypot(o.position.x-end.x,o.position.z-end.z)<24))blocked.push('missing wall at east end');
  for(const [from,to] of [[marks[0],start+36],[finish-32,finish+4],[span(31,0),span(31,1)],[span(32,0),span(32,1)]]){
   for(let s=from;s<=to;s+=.25){
    const {x,z}=at(s);
    for(const stem of nearby(forestGrid,x,z)){
     if(stem.kind===2)continue;
     if(hypot(x-stem.x,z-stem.z)<stem.r+.86)blocked.push([s,stem.kind])
    }
   }
  }
  for(let z=16;z<27;z+=.25){
   for(const stem of nearby(forestGrid,2.55,z)){
    if(stem.kind!==2&&hypot(2.55-stem.x,z-stem.z)<stem.r+.72)blocked.push([z,stem.kind])
   }
  }
  for(let d=0;d<=30;d+=.25){
   const {x,z}=trailTraffic.routePoint(plan,plan.len+d);
   for(const stem of nearby(forestGrid,x,z)){
    if(stem.kind!==2&&hypot(x-stem.x,z-stem.z)<stem.r+.52)blocked.push(['lot turn',d,stem.kind,x,z])
   }
  }
  return {...report,blocked}
 };
 window.atlasText=()=>{
  const g=chartCanvas.getContext('2d'),paint=g.fillText,labels=[];
  g.fillText=function(s,...args){labels.push(s);paint.call(this,s,...args)};
  try{paintAtlas()}finally{g.fillText=paint}
  return labels.join(' ')
 };
 window.flightWallTest=async()=>{
  const before=[p.x,p.z,p.kick,elapsed,...readRide().traffic];
  await enterFlight(false);
  if(mode!=='fly')throw Error('Flight unavailable');
  const {left,right,top,bottom}=rideBounds,v=airCam.position;
  placeFlight({x:right+20,z:top-30,y:200,yaw:0,pitch:.28});
  const placed=v.x<right&&v.z>top&&boundaryPanels.every(o=>!o.visible);
  keys.KeyW=keys.KeyD=true;flyFrame(.08,performance.now());
  const ne=v.x<right&&v.z>top&&flight.vel.lengthSq()===0&&boundaryPanels.every(o=>o.visible&&o.position.y===v.y);
  placeFlight({x:left,z:bottom,y:510,yaw:0,pitch:PI/2});
  keys.KeyS=keys.KeyA=true;flyFrame(.08,performance.now());
  const sw=v.x>left&&v.z<bottom&&flight.vel.lengthSq()===0&&boundaryPanels.every(o=>o.visible&&o.position.y===v.y);
  stopFlightMotion();clipFlight(1.2);showBoundary(flight.walls);
  const faded=boundaryPanels.every(o=>!o.visible);
  leaveFlight();
  const after=[p.x,p.z,p.kick,elapsed,...readRide().traffic];
  return [placed,ne,sw,faded,mode==='ride'&&before.every((n,i)=>n===after[i])]
 };
 window.wallTest=()=>{
  const tally=rescues;
  resetState(tracks[31].to);p.z=rideBounds.top+.5;p.v=9;p.vz=-9;p.heading=0;
  confineRide(step);contactRide(0,true);
  firstView=true;camReset=true;view(.01);
  showBoundary();plume.ride(.05,rideMotorFrame());renderer.render(world,camera);
  const hit=boundaryPanels[1],front=hit.visible&&hit.position.z===rideBounds.top&&!plume.cloud.visible;
  firstView=false;camReset=true;view(.01);plume.ride(.05,rideMotorFrame());renderer.render(world,camera);
  const rear=plume.cloud.visible&&plume.cloud.parent===world;
  const before=p.walls[1].quiet;
  confineRide(1.2);showBoundary();
  return [front,rear,!hit.visible,before,!p.fall&&p.v===0&&tally===rescues]
 };
 window.mapSound=()=>audio?.state;
 window.cleanInput=()=>steeringEvents.length===0&&!heldAt.size&&!Object.keys(keys).length&&!hornInputs.size;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:720}});
  page.setDefaultTimeout(150000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const code=readFileSync('dist/game.js','utf8')
   .replace('return {startRide,clear,update}', 'return {startRide,clear,update,riders,routePoint}')
   .replace('thumbnails();choose(0);',
   'thumbnails();choose(0);('+observe.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#info');
  assert.equal(await page.locator('#filmGuide .filmPace').count(),34);
  assert.equal(await page.locator('#branchGuide .filmLine').count(),8);
  assert.doesNotMatch(await page.textContent('#branchGuide'),/頂湖六街|沿牆柏油路/);
  assert.match(await page.textContent('#branchGuide'),/溪床圓石/);
  await page.selectOption('#cpPicker','13');
  assert.match(await page.innerText('#clipNow .filmPace'),/雙轍橫根/);
  assert.equal(await page.locator('#clipNow a[href*="Eu36-luZzT8"]').count(),1);
  await page.selectOption('#cpPicker','32');
  assert.match(await page.innerText('#clipNow .filmPace'),/km\/h/);
  assert.equal(await page.locator('#clipNow .slopeLinks > div').count(),6);
  await page.selectOption('#cpPicker','33');
  assert.equal(await page.locator('#clipNow a[href*="qC-eynA1sfY"][href*="2093s"]').count(),1);
  await page.click('#close');
  await page.click('#start');await page.waitForSelector('#hud');
  await page.waitForSelector('#countdown',{state:'hidden'});
  const park=await page.evaluate(()=>parkingCheck());
  console.log(park);
  assert.ok(park.rockBeds>10&&park.roots>50&&park.vansAndBikes>0);
  assert.deepEqual(park.blocked,[]);
  const state=()=>page.evaluate(()=>readRide()),k=page.keyboard;
  const still=await state();
  assert.ok(Math.abs(still.z+17.77)<.2&&still.traffic.length===18);
  assert.ok(await page.evaluate(()=>rescueTest()));
  await k.press('z');assert.equal((await state()).leg,0);
  const [left,right,returned]=await page.evaluate(()=>[-16,16,0].map(leanTest));
  assert.equal(left.leg,-1);assert.equal(right.leg,1);assert.equal(returned.leg,0);
  assert.ok(left.feet[0][0]<still.feet[0][0]-.05);
  assert.deepEqual(left.feet[1],still.feet[1]);
  assert.ok(right.feet[1][0]>still.feet[1][0]+.05);
  assert.deepEqual(right.feet[0],still.feet[0]);
  await k.press(',');await k.down('w');
  await page.waitForFunction(()=>readRide().v>4.2);
  assert.equal((await state()).lift,0);
  await k.down('Space');
  await page.waitForFunction(()=>readRide().lift>.12);
  await k.up('Space');
  await k.press('m');
  const frozen=await state();
  const labels=await page.evaluate(()=>atlasText());
  assert.ok(labels.length>0);assert.doesNotMatch(labels,/頂湖六街|沿牆柏油路/);
  assert.ok(frozen.traffic[1]>still.traffic[1]);
  assert.equal(frozen.mode,'atlas');assert.ok(frozen.v>0&&frozen.elapsed>0);
  await k.up('w');
  await page.waitForFunction(()=>mapSound()==='suspended');
  assert.match(await page.innerText('#mapPace'),/模擬 .*km\/h .*檔/);
  for(const key of ['v','r','f','.','p','z','w','d','s','Shift','h','0','=','-'])await k.press(key);
  for(const [width,height] of [[1200,720],[390,760],[740,360]]){
   await page.setViewportSize({width,height});
   const rect=await page.locator('#atlas').boundingBox();
   assert.ok(rect.width>=.89*width&&rect.height>=.88*height);
   assert.ok(Math.abs(rect.x*2+rect.width-width)<2&&Math.abs(rect.y*2+rect.height-height)<2);
   assert.ok((await page.locator('#trailChart').boundingBox()).height>height*.5);
   await page.click('#mapHere');await page.click('#mapFit');
   assert.equal(await page.locator('#mapFit').getAttribute('aria-pressed'),'true')
  }
  assert.deepEqual(await state(),frozen);
  assert.ok(await page.evaluate(()=>cleanInput()));
  await k.press('Escape');
  await page.waitForFunction(t=>readRide().elapsed>t&&mapSound()==='running',frozen.elapsed);
  assert.equal((await state()).mode,'ride');
  await page.click('#miniOpen');await page.click('#atlasExit');
  assert.equal((await state()).mode,'ride');
  await k.press('m');await k.press('m');
  assert.equal((await state()).mode,'ride');
  await page.setViewportSize({width:1200,height:720});
  await k.press('Escape');await page.click('#pauseHome');
  await page.click('#routeSelect');await page.click('[data-route="4"]');await page.click('#lockRoute');
  await page.click('#start');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await k.down('w');await page.waitForFunction(()=>readRide().trip>2);
  await k.up('w');await k.press('m');
  assert.deepEqual(await page.evaluate(()=>freeClock()),[0,null,true,true,true]);
  await k.press('Escape');assert.equal((await state()).mode,'ride');
  assert.equal((await state()).traffic.length,22);
  assert.deepEqual(await page.evaluate(()=>flightWallTest()),[true,true,true,true,true]);
  assert.deepEqual(await page.evaluate(()=>wallTest()),[true,true,true,0,true]);
  assert.deepEqual(errors,[]);
  console.log('Passed parking clearance, rescue, traffic, ride/flight walls, rider feet, map, input, sound and clock pause/resume')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
