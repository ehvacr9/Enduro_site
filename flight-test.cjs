// Run after build.mjs. Use the game's RAF loop and real WebGL renderer.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

function installProbe(){
 const draw=flyFrame;
 const sampleCount=96,settle=24;
 const paths={
  high:i=>[-80+i,365,820,0,1.1],
  low:i=>{
   const q=at(start+92+i*.22),next=at(q.s+6);
   return [q.x,q.z,3.2,atan2(next.x-q.x,q.z-next.z),.16]
  },
  fast:i=>[-36,510-i*5,165,0,.65],
  turn:i=>[-36,365,38,i*2*PI/sampleCount,.38]
 };
 window.beginFlight=async()=>{
  switchRoute(0);await enterFlight(false);
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),innerWidth,innerHeight,renderer.getPixelRatio(),mode,flight.beacons.length]
 };
 window.probePose=()=>[...airCam.position.toArray(),flight.yaw,flight.pitch];
 window.waitForFrames=async n=>{
  for(let i=0;i<n;i++)await new Promise(requestAnimationFrame);
  return probePose()
 };
 window.viewPath=(name,i)=>{
  const [x,z,height,yaw,pitch]=paths[name](i);
  placeFlight({x,z,y:airFloor(x,z)+height,yaw,pitch});
  return waitForFrames(2)
 };
 window.addEventListener('keyup',()=>{window.atRelease=probePose()});
 window.blurMoving=async()=>{
  await waitForFrames(4);
  flyZoom(.17);turnFlight(45,18,.0046);
  window.dispatchEvent(new Event('blur'));
  return probePose()
 };
 window.probeSweep=async()=>{
  const before=probePose();
  turnFlight(4200,-3100,.0046);
  const spike=await waitForFrames(2);
  for(let i=0;i<36;i++)turnFlight(36,0,.00265);
  const turn=await waitForFrames(2);
  return {before,spike,turn,after:await waitForFrames(12)}
 };
 window.detailSweep=()=>{
  // Cross both LOD thresholds repeatedly. Camera control and imagery must stay independent.
  const q=at(start+100);
  let near=0,far=0;
  for(const h of [3,64,125,240,550,820,460,162,86,34,3]){
   const v=airCam.position;
   placeFlight({x:q.x,z:q.z,y:q.y+h,yaw:0,pitch:.5});
   const before=probePose();
   draw(.05,performance.now());
   if(probePose().some((n,i)=>n!==before[i]))throw Error('Uncommanded movement at '+h);
   for(const b of flight.blocks){
    if(b.parts.some(m=>m.visible===b.view.visible))throw Error('Overlapping or missing scenery');
    if(b.view.visible&&b.bounds.distanceToPoint(v)<100)throw Error('Premature LOD');
    if(b.view.visible)far++;
   }
   for(const m of chunks){
    const gap=m.geometry.boundingSphere.distanceToPoint(v);
    if(gap<32){
     if(!m.visible||!m.parent.visible||m.userData.fullIndex&&m.geometry.index!==m.userData.fullIndex)throw Error('Near geometry lost');
     near++
    }
   }
   for(const {geo,full} of flight.details){
    if(geo.boundingSphere.distanceToPoint(v)<35&&geo.index!==full)throw Error('Missing gravel/foliage')
   }
  }
  return {near,far}
 };
 window.measureFlight=name=>new Promise(resolve=>{
  let i=-settle,prev,calls=0,triangles=0,scale=0;
  const gaps=[],cpu=[];
  stopFlightMotion();flight.lastDraw=flight.spent=flight.frames=0;
  flyFrame=(h,t)=>{
   const start=performance.now();
   if(i>0)gaps.push(start-prev);
   if(i===sampleCount){
    flyFrame=draw;
    const mean=list=>list.reduce((a,b)=>a+b)/list.length;
    const pct=(list,p)=>+list.sort((a,b)=>a-b)[Math.ceil(p*list.length)-1].toFixed(1);
    resolve({name,fps:+(1000/mean(gaps)).toFixed(1),median:pct(gaps,.5),p95:pct(gaps,.95),max:pct(gaps,1),
     over50:gaps.filter(n=>n>50).length,over100:gaps.filter(n=>n>100).length,cpuMedian:pct(cpu,.5),
     calls:Math.round(calls/i),triangles:Math.round(triangles/i),scale:+(scale/i).toFixed(2)});
    return
   }
   const [x,z,height,yaw,pitch]=paths[name](i);
   airCam.position.set(x,airFloor(x,z)+height,z);
   Object.assign(flight,{yaw,pitch,dirty:true});
   draw(h,t);
   if(i>=0){
    cpu.push(performance.now()-start);
    calls+=renderer.info.render.calls;triangles+=renderer.info.render.triangles;scale+=flight.scale;
   }
   prev=start;i++;
  }
 });
}
async function checkControls(page){
 const start=await page.evaluate(()=>viewPath('high',24));
 const steady=async note=>{
  const {atRelease,after}=await page.evaluate(async()=>({atRelease:window.atRelease,after:await waitForFrames(15)}));
  assert.deepEqual(after,atRelease,note);
  return after
 };
 const k=page.keyboard;
 await k.down('Shift');await k.down('w');
 await page.evaluate(()=>waitForFrames(12));await k.up('w');
 const travel=await steady('Momentum after releasing W');
 assert.ok(travel[2]<start[2]-10);
 await k.up('Shift');
 await k.down('ArrowRight');await page.evaluate(()=>waitForFrames(7));await k.up('ArrowRight');
 const stopped=await steady('Yaw drift');
 assert.ok(stopped[3]>travel[3]);assert.deepEqual(stopped.slice(0,3),travel.slice(0,3));
 await k.down('d');await k.press('m');
 assert.equal(await page.locator('#airAtlas').evaluate(el=>el.open),true);
 const mapped=await page.evaluate(()=>probePose());
 await k.up('d');await k.press('m');
 assert.deepEqual(await page.evaluate(()=>waitForFrames(12)),mapped,'Map changed camera pose');
 await k.down('w');await k.down('ArrowUp');
 const blurred=await page.evaluate(()=>blurMoving());
 assert.deepEqual(await page.evaluate(()=>waitForFrames(15)),blurred,'Movement after blur');
 await k.up('w');await k.up('ArrowUp');
 const {before,spike,turn,after}=await page.evaluate(()=>probeSweep());
 assert.deepEqual(spike,before);assert.deepEqual(turn,after);
 assert.ok(turn[3]-before[3]>0&&turn[3]-before[3]<=.280001,'Burst turn exceeded limit');
 await page.mouse.click(640,360);
 await page.waitForFunction(()=>['locked','window'].includes(document.querySelector('#mouseHint').dataset.state));
 const lock=await page.evaluate(async()=>{
  const a=probePose();
  for(let i=0;i<2;i++)document.dispatchEvent(new MouseEvent('mousemove',{movementX:1380,movementY:-736}));
  return {a,b:await waitForFrames(6),state:document.querySelector('#mouseHint').dataset.state}
 });
 assert.deepEqual(lock.a,lock.b,'Pointer lock jump');
 await k.press('Escape');
 const result=await page.evaluate(()=>detailSweep());
 assert.ok(result.near&&result.far);
 console.log('Input and LOD checks passed',lock.state,result)
}
(async()=>{
 const timeout=setTimeout(()=>{console.error('Flight test timeout');process.exit(1)},480000);timeout.unref();
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.setDefaultTimeout(240000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const entry='thumbnails();choose(0);';
  const code=fs.readFileSync('dist/game.js','utf8').replace(entry,()=>'('+installProbe.toString()+')();'+entry);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#loader',{state:'hidden'});
  const info=await page.evaluate(()=>window.beginFlight());
  console.log(info);assert.equal(info[4],'fly');assert.ok(info[5]>0);
  const rounds=process.argv.includes('--repeat')?3:1;
  for(let i=0;i<rounds;i++)for(const name of ['high','low','fast','turn']){
   const result=await page.evaluate(n=>window.measureFlight(n),name);
   console.log(JSON.stringify(result));
   assert.ok(result.fps>0&&result.triangles>0);
  }
  await checkControls(page);
  assert.deepEqual(errors,[]);
 }finally{clearTimeout(timeout);await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
