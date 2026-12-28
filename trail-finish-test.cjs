// Run after a Beta build. Exercise the complete solo load and camera lifecycle
// without generating any leaderboard submissions or entering the public room.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function probe(){
 const taps=[];
 for(const type of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(type,e=>{
  if(mode==='fly'||taps.length){
   taps.push([mode,type,e.target.closest('button')?.id,e.clientX,e.clientY]);
  }
 },true);
 window.trailStatus=()=>({mode,finish:model?.trailFinish,
  taps,from:flight.from,atlas:atlasState.open,modal:$('modal').hidden?'':$('modal').innerText.slice(0,80),
  fleet:models.filter(m=>m.roomBike.ready).length,near:trailTraffic.riders.filter(r=>r.motor).length,
  first:firstView,restored:models.every(m=>m.studioParts.every(p=>p.o.material===p.source))});
 window.sweepFinish=()=>{
  const previous=wx,original=model,report=[];
  original.root.removeFromParent();rideParts(original,false);
  for(let i=0;i<models.length;i++){
   const m=models[i],pos=m.root.position.clone(),rot=m.root.quaternion.clone();
   wx=climateFor(i%5,.7);changeSky();
   rideParts(m,true);m.root.position.copy(original.root.position);m.root.quaternion.copy(original.root.quaternion);
   world.add(m.root);applyCoat(m,(i%3)*.3);
   const keys=new Set(m.studioParts.map(p=>p.o.material.customProgramCacheKey()));
   for(const k of ['machine','graphic','vinyl','plastic','tank'])if(!keys.has('ride-'+k))throw Error('missing '+k+' '+i);
   if(m.studioParts.some(p=>p.o.material.map!==p.source.map||p.paint===p.o.material))throw Error('zoom map or showroom light leaked');
   renderer.render(world,camera);report.push(renderer.info.render.triangles);
   if(renderer.getContext().getError())throw Error('WebGL '+i);
   m.root.removeFromParent();rideParts(m,false);m.root.position.copy(pos);m.root.quaternion.copy(rot);
   if(m.studioParts.some(p=>p.o.material!==p.source))throw Error('restore '+i)
  }
  wx=previous;changeSky();world.add(original.root);rideParts(original,true);applyCoat(original,record.coat);
  return report
 };
 window.nearRider=(distance)=>{
  const r=flight.beacons[0],v=r.rig.root.position;
  placeFlight({x:v.x,y:v.y+2.3,z:v.z+distance,pitch:.5,yaw:0,focus:r});
  flight.dirty=true;flyFrame(0,performance.now());
  return {close:r.motor?.index===r.bikeIndex&&!!r.motor.root.parent,visible:r.rig.root.visible,active:model.trailFinish}
 };
 window.endTest=()=>garageMode();
}
phoneTest(probe,async page=>{
 const errors=[];
 page.on('console',m=>{if(/Shader Error|INVALID_OPERATION|GL_INVALID|CONTEXT_LOST|VALIDATE_STATUS/i.test(m.text())&&!errors.length)errors.push(m.text().slice(0,1000))});
 const status=()=>page.evaluate(()=>trailStatus());
 await page.tap('#introSkip');await page.tap('#routeSelect');await page.tap('[data-route="0"]');
 await page.tap('#lockRoute');await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForFunction(()=>trailStatus().mode==='ride');
 const ride=await status();assert.ok(ride.finish&&ride.first);assert.equal(ride.fleet,6);
 await page.keyboard.press('KeyV');await page.waitForFunction(()=>!trailStatus().first);
 const frames=await page.evaluate(()=>sweepFinish());
 assert.equal(frames.length,19);assert.ok(frames.every(n=>n>1000));
 console.log('PASS 19 local bikes with the terrain, daylight, rain, mud, night and sunset');
 await page.tap('#rideFly');await page.waitForFunction(()=>trailStatus().mode==='fly');
 for(const [d,expected] of [[3,true],[5.6,true],[9,false],[5.6,false],[3,true]]){
  const s=await page.evaluate(v=>nearRider(v),d);
  assert.ok(s.visible&&s.active);assert.equal(s.close,expected,JSON.stringify({d,s}))
 }
 await page.waitForSelector('#loader',{state:'hidden'});
 await page.tap('#airBack');
 // Catch a second native touch click against the ride toolbar after the flight HUD hides.
 await page.waitForTimeout(350);
 const back=await status();assert.equal(back.mode,'ride',JSON.stringify(back));
 assert.ok(back.finish);
 await page.tap('#pause');assert.equal((await status()).mode,'pause');
 await page.tap('#accept');assert.equal((await status()).mode,'ride');
 await page.evaluate(()=>endTest());
 assert.ok((await status()).restored);
 assert.deepEqual(errors,[]);
 console.log('PASS third person, flight near/far hysteresis, return to riding and garage restoration')
}).catch(e=>{console.error(e);process.exitCode=1});
