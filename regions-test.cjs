const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.setDefaultTimeout(150000);
 const errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',m=>{if(/Terrain|Error|fail/.test(m.text()))console.log(m.text().slice(0,200))});
 p.on('worker',()=>console.log('Worker started'));
 await p.addInitScript(()=>localStorage.setItem('enduro-quality','performance'));
 const code=fs.readFileSync('dist/game.js','utf8');
 await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',`window.stats=()=>({chaseCut:chaseCut.value,restored:flight.details?.every(o=>o.geo.index===o.full)&&flight.blocks.every(b=>!b.view.visible),field:document.documentElement.dataset.field,mode,loaded:builtRegions,total:regionCount,width:renderer.domElement.width,scale:rideScale,enabled:renderer.shadowMap.enabled,stems:stems.length,fps:$('fps').textContent,meshes:chunks.length,elapsed});
 window.airCheck=()=>{
  const snapshot=()=>[...flight.land.children.map(m=>m.id),
   ...flight.beacons.map(r=>r.rig.root.id),
   ...[...cells.values()].map(c=>c.node.children.map(o=>o.id))];
  const before=JSON.stringify(snapshot()),auto=world.matrixWorldAutoUpdate;
  for(const kind of ['world','cp','rider','world','rider']){
   placeFlight(flightSpots(p,kind));flyFrame(.016,performance.now());
   if(before!==JSON.stringify(snapshot())||auto!==world.matrixWorldAutoUpdate||!renderer.autoClear||
     aerial.active!==(kind==='world')||streams.visible!==(wx.rain>.005))return false;
   if(kind==='world'&&(!flight.tiles.some(m=>m.geometry.index!==m.userData.fullIndex)||
      !flight.details.some(o=>o.geo.index===o.far)))return false;
   const v=airCam.position;
   if(kind==='world'&&(!flight.blocks.some(b=>b.woods&&b.view.visible)||!flight.blocks.some(b=>!b.woods&&b.view.visible)))return false;
   for(const {parts,view,bounds} of flight.blocks){
    if(parts.some(m=>m.visible===view.visible)||view.visible&&bounds.distanceToPoint(v)<110)return false
   }
   for(const m of chunks){
    const q=tileBounds(m.geometry);
    if(q.distanceToPoint(v)<70&&(!m.visible||!m.parent.visible))return false
   }
   for(const {geo,full} of flight.details){
    const q=tileBounds(geo);
    if(q.center.distanceTo(airCam.position)<q.radius+45&&geo.index!==full)return false
   }
   for(const m of flight.tiles){
    const q=tileBounds(m.geometry);
    if(q.center.distanceTo(airCam.position)<q.radius+38&&m.geometry.index!==m.userData.fullIndex)return false
   }
  }
  return !chaseCut.value&&flight.land.visible&&flight.beacons.length>0&&flight.beacons.every(r=>r.rig.owner===r&&(r.rig.root.visible||r.rig.root.position.distanceTo(airCam.position)>200))
    &&flight.tiles.every(m=>[m.userData.fullIndex,distantIndex,farIndex].includes(m.geometry.index))
    &&sections.every(o=>o.visible)
 };
 window.sceneSample=()=>[builtRegions,stems.length,forestGrid.size,bushGrid.size,chunks.length,chunks[0].uuid,chunks.at(-1).uuid,flight.land.uuid,flight.land.children.length];
 window.tune=(fps,n)=>{
  for(let i=0;i<n;i++)tuneFrameRate(fps);
  return [round(100*rideScale),renderer.domElement.width]
 };
 window.lensSize=()=>lensDrops.length&&lensBuffer&&[lensBuffer.viewport.z,lensBuffer.width,
   round(lensBuffer.texture.repeat.x*lensBuffer.width)];
 const show=showBeat;
 showBeat=n=>{if(n===3)window.atCountdown={...stats(),lens:lensSize(),ground:chunks.filter(m=>m.material===trailMat).length};show(n)};
 thumbnails();choose(0);`)}));
 await p.goto(require('url').pathToFileURL('dist/index.html').href);
 await p.click('#introSkip');
 await p.waitForSelector('#loader',{state:'hidden'});
 await p.click('#routeSelect');await p.click('#twForest');await p.click('[data-route="0"]');await p.click('#lockRoute');
 console.log(await p.evaluate(()=>stats()));
 let initial;
 assert.equal(await p.locator('#quality').count(),0);
 for(const rain of [false,true]){
  if(rain){
   await p.click('#weatherSelect');await p.locator('#forecasts button').nth(1).click();await p.click('#accept');
  }
  const t=Date.now();await p.click('#start');
  await p.waitForSelector('#hud');
  console.log('Start to HUD (ms)',Date.now()-t);
  await p.waitForFunction(()=>/^\d+ FPS/.test(stats().fps));
  const data=await p.evaluate(()=>stats());console.log(data);
  assert.equal(data.field,'worker');
  assert.equal(data.enabled,true);
  assert.equal(data.width,1088);
  const countdown=await p.evaluate(()=>window.atCountdown);
  assert.equal(countdown.mode,'countdown');
  assert.equal(countdown.elapsed,0);
  assert.equal(countdown.ground,34*47);
  assert.equal(countdown.scale,.85);
  if(rain)assert.deepEqual(countdown.lens,[1088,1088,1088]);
  assert.ok(countdown.total>1988);assert.equal(countdown.loaded,countdown.total);
  assert.equal(data.loaded,data.total);
  const sample=await p.evaluate(()=>sceneSample());
  initial??=sample;assert.deepEqual(sample,initial);
  if(!rain){
   const scales=await p.evaluate(()=>[tune(60,80),tune(30,1),tune(30,1),tune(25,14),tune(60,9),tune(60,1),tune(60,70)]);
   assert.deepEqual(scales,[85,85,77,61,61,65,85].map(s=>[s,1088]));
   await p.keyboard.press('e');await p.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
   await p.keyboard.down('Space');await p.keyboard.press('ShiftLeft');await p.keyboard.up('Space');await p.keyboard.down('ArrowUp');
   await p.waitForFunction(()=>stats().elapsed>2);
   await p.keyboard.up('ArrowUp');
   assert.deepEqual(await p.evaluate(()=>sceneSample()),initial);
   console.log('Riding reused the complete scene',initial.slice(0,5))
  }else{
   await p.waitForFunction(()=>lensSize());
   await p.evaluate(()=>tune(30,12));
   await p.waitForFunction(()=>lensSize()?.[0]<1088);
   const [used,total,sampleWidth]=await p.evaluate(()=>lensSize());
   assert.equal(total,1088);assert.equal(used,sampleWidth);
   console.log('Rain rendering viewport',used,'of',total);
  }
  await p.click('#rideFly');await p.waitForFunction(()=>stats().mode==='fly');
  assert.ok(await p.evaluate(()=>airCheck()));
  assert.deepEqual(await p.evaluate(()=>sceneSample()),initial);
  await p.keyboard.press('f');await p.waitForFunction(()=>stats().mode==='ride');
  assert.ok(await p.evaluate(()=>stats().chaseCut&&stats().restored));
  await p.click('#home');await p.click('#confirmOK');await p.waitForSelector('#menu');
 }
 assert.deepEqual(await p.evaluate(()=>sceneSample()),initial);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
