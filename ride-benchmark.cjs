// Run after build.mjs. Use the game's RAF loop and real WebGL renderer.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');

// Sample the host outside the measured frames. This includes other applications.
function cpuTimes(){
 let elapsed=0,idle=0;
 for(const {times} of os.cpus()){
  for(const value of Object.values(times))elapsed+=value;
  idle+=times.idle
 }
 return {elapsed,idle}
}
const {pathToFileURL}=require('node:url');

function installProbe(){
 window.installTiming=()=>{
  const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  // Time only already available GPU results. Never wait on readPixels or finish.
  const keys=['map','hud','sim','move','rig','view','reflect','render','matrix','webgl'];
  const stats={};let sample,query;const pending=[];
  function profile(fn,key){
   return function(...args){
    if(!sample)return fn.apply(this,args);
    const start=performance.now(),result=fn.apply(this,args);
    sample[key]+=performance.now()-start;return result
   }
  }
  updateMini=profile(updateMini,'map');hud=profile(hud,'hud');
  renderer.render=profile(renderer.render,'webgl');updateRideMatrices=profile(updateRideMatrices,'matrix');
  trailTraffic.move=profile(trailTraffic.move,'move');trailTraffic.update=profile(trailTraffic.update,'rig');
  advanceRide=profile(advanceRide,'sim');view=profile(view,'view');
  reflectTrail=profile(reflectTrail,'reflect');reflectBars=profile(reflectBars,'reflect');renderRide=profile(renderRide,'render');
  function collect(){
   if(pending.length&&gl.getParameter(ext.GPU_DISJOINT_EXT)){
    for(const item of pending)gl.deleteQuery(item.query);
    pending.length=0
   }
   while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
    const {query,owner}=pending.shift();
    owner.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
    gl.deleteQuery(query)
   }
  }
  window.startTiming=()=>{
   collect();
   sample={begin:performance.now()};for(const key of keys)sample[key]=0;
   if(ext&&pending.length<64){query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query)}
  };
  window.endTiming=()=>{
   if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push({query,owner:sample});query=null}
   sample.end=performance.now();
  };
  window.noteFrame=(n,dt)=>{
   const list=stats[n]??=[];
   Object.assign(sample,{gap:dt,draw:sample.end-sample.begin,outside:dt-sample.end+sample.begin});
   sample.i=list.length;list.push(sample);sample=null
  };
  window.report=()=>{
   collect();
   for(const [n,list] of Object.entries(stats)){
    const out={n,count:list.length};
    for(const key of [...keys,'draw','outside','gpu','gap']){
     const a=list.map(v=>v[key]).filter(Number.isFinite).sort((a,b)=>a-b);
     if(a.length)out[key]=[.5,.95,1].map(p=>+a[Math.ceil(p*a.length)-1].toFixed(2))
    }
    out.long=list.filter(s=>s.gap>100).map(s=>[s.i,s.gap,s.webgl,s.sim,s.view,s.hud,s.map,s.outside,s.gpu].map(v=>v==null?null:+v.toFixed(1)));
    stats[n]=out
   }
   return stats
  };
  return !!ext
 };
 // Count shared attribute storage once, outside the timed ride.
 window.geometryMiB=()=>{
  const buffers=new Set();
  world.traverse(o=>{
   if(!o.geometry)return;
   for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])if(a)buffers.add(a.array.buffer)
  });
  return round([...buffers].reduce((sum,b)=>sum+b.byteLength,0)/1048576)
 };
 window.pondGroupId=()=>pondGroup.uuid;
 window.rideInfo=()=>{
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),innerWidth,innerHeight,renderer.getPixelRatio(),mode,trailTraffic.riders.length,wx.rain,b.code,model.instruments.mirrors.length]
 };
 // Outside the timed section, compare the shared transforms with a complete scene update.
 function verifyDetail(){
  if(!world.matrixWorldAutoUpdate||renderer.getRenderTarget()||!liquid.visible)throw Error('Render state leaked');
  const objects=[];
  world.traverseVisible(o=>objects.push([o,o.matrixWorld.clone()]));
  world.updateMatrixWorld(true);
  if(objects.some(([o,m])=>!m.equals(o.matrixWorld)))throw Error('Stale transform');
  let nearby=0;
  for(const m of chunks){
   if(tileBounds(m.geometry).distanceToPoint(camera.position)>27.5)continue;
   if(!m.visible||!m.parent.visible||m.userData.fullIndex&&m.geometry.index!==m.userData.fullIndex)
    throw Error('Near scene detail lost');
   nearby++
  }
  if(trailTraffic.riders.some(r=>r.range<35**2&&(!r.rig?.root.visible||r.rig.owner!==r)))throw Error('Nearby rider missing');
  return nearby
 }
 // Put the bike on the same line at the beginning of each scripted frame.
 // The live ride only observes. Both modes use the real clock and game loop.
 window.measureRide=(name,limit=0)=>new Promise((resolve,reject)=>{
  const live=name==='live',settle=live?0:24;
  let count=live?600:120,began;
  const [center,d,v,gear]=live?[]:{
   fast:[tracks[33].pins[13]+26,0,22,5],
   pool:[pools[0][0],pools[0][1],8,2],
   group:[start+6,0,5,1],
   rain:[pools[4][0],pools[4][1],9,2]
  }[name];
  function distance(i){return center+(i-count/2)*v/60}
  let i=-settle,prev,programs=renderer.info.programs.length;
  const rows=[],entry=[],links=[];
  if(!live){
   clearKeys();wipeLens();clearSpray();resetState(distance(i));started=true;
   trailTraffic.startRide();keys.ArrowUp=true
  }
  const from=trip.metres;
  let row;
  window.rideBegin=()=>{
   const t=performance.now();
   began??=t;
   if(prev!=null){
    const dt=t-prev;
    if(window.noteFrame)window.noteFrame(i<=0?'entry':name,dt);
    row.gap=dt;
    (i<=0?entry:rows).push(row)
   }
   if(mode!=='ride'){reject(Error('Left riding mode'));return}
   if(live&&limit?t-began>=limit:i===count){
    count=i;
    window.rideBegin=window.rideEnd=null;clearKeys();
    const mean=key=>rows.reduce((a,b)=>a+b[key],0)/count;
    const pct=(list,p)=>+list.map(r=>r.gap).sort((a,b)=>a-b)[Math.ceil(p*list.length)-1].toFixed(1);
    let detail;
    try{detail=verifyDetail()}catch(error){reject(error);return}
    // Group every frame with at least five other riders within 35 metres.
    const busy=rows.filter(r=>r.near>=5);
    const crowd=busy.length?{n:busy.length,calls:round(busy.reduce((a,b)=>a+b.calls,0)/busy.length),
     fps:+(1000*busy.length/busy.reduce((a,b)=>a+b.gap,0)).toFixed(1),p95:pct(busy,.95)}:null;
    resolve({name,crowd,secs:+(mean('gap')*count/1000).toFixed(1),count,links,detail,
     tex:renderer.info.memory.textures,geo:renderer.info.memory.geometries,pilot:!!p.pilot,metres:round(trip.metres-from),
     warmMax:settle?pct(entry,1):0,warm50:entry.filter(r=>r.gap>50).length,warm100:entry.filter(r=>r.gap>100).length,
     fps:+(1000/mean('gap')).toFixed(1),p50:pct(rows,.5),p95:pct(rows,.95),p99:pct(rows,.99),max:pct(rows,1),
     over50:rows.filter(r=>r.gap>50).length,over100:rows.filter(r=>r.gap>100).length,cpu:+mean('cpu').toFixed(2),
     calls:round(mean('calls')),triangles:round(mean('triangles')),scale:+mean('scale').toFixed(2),kmh:round(mean('kmh')),near:round(mean('near')),wet:round(mean('wet')*count),drops:round(mean('drops')),reflections:round(mean('reflections')*count)});
    return
   }
   if(!live){
    const s=distance(i),q=at(s),[x,z]=offset(q,d);
    Object.assign(p,{x,z,s,d,v,gear,heading:q.heading,neutral:false,stalled:false,slip:0,lean:0,rollRate:0,risk:0,fall:0,stun:0});
    if(i===-settle)contactRide(0,true);
    rememberRide()
   }
   prev=t;
   renderer.info.autoReset=false;renderer.info.reset();
   if(window.startTiming)window.startTiming();
  };
  window.rideEnd=time=>{
   if(window.endTiming)window.endTiming();
   renderer.info.autoReset=true;
   if(renderer.info.programs.length!==programs){
    links.push([i,programs,renderer.info.programs.length]);
    programs=renderer.info.programs.length
   }
   row={cpu:performance.now()-prev,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    scale:rideScale,kmh:3.6*p.v,near:trailTraffic.riders.filter(r=>r.range<35*35).length,
    wet:+p.wakes.some(w=>w.wet),drops:lensDrops.length,reflections:+(waterStamp===time)};
   i++
  }
 });
}
(async()=>{
 const endurance=process.argv.includes('--endurance');
 const seconds=Number(process.argv.find(arg=>arg.startsWith('--seconds='))?.slice(10)??90);
 assert.ok(!endurance||Number.isFinite(seconds)&&seconds>=10);
 const timeout=setTimeout(()=>{console.error('Ride benchmark timeout');process.exit(1)},480000+(endurance?3000*seconds:0));timeout.unref();
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.setDefaultTimeout(240000);
  const errors=[];
  page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader/i.test(m.text()))errors.push(m.text().slice(0,512))});
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const entry='thumbnails();choose(0);';
  const code=fs.readFileSync('dist/game.js','utf8').replace('function tick(time){', 'function tick(time){if(window.rideBegin)window.rideBegin();')
   .replace('applyCoat(model,record.coat);drawRideFrame(h,time)','applyCoat(model,record.coat);drawRideFrame(h,time);if(window.rideEnd)window.rideEnd(time)')
   .replace(entry,()=>'('+installProbe.toString()+')();'+entry);
  assert.ok(code.includes('window.rideBegin();')&&code.includes('window.rideEnd(time)')&&code.includes('window.measureRide='));
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#loader',{state:'hidden'});
  const liveOnly=endurance||process.argv.includes('--live-only');
  async function route(id){
   await page.click('#routeSelect');await page.click('[data-route="'+id+'"]');await page.click('#lockRoute')
  }
  async function startRide(){
   await page.click('#start');await page.waitForSelector('#hud:visible,#retryLoad:visible');
   if(await page.isVisible('#retryLoad'))throw Error(await page.innerText('#status'));
   await page.waitForSelector('#countdown',{state:'hidden'});
   const info=await page.evaluate(()=>window.rideInfo());
   console.log(info);assert.equal(info[4],'ride');
   return info
  }
  await route(liveOnly?0:4);
  async function run(name){
   const before=cpuTimes();
   const result=await page.evaluate(([n,ms])=>window.measureRide(n,ms),[name,endurance?seconds*1000:0]);
   const after=cpuTimes(),elapsed=after.elapsed-before.elapsed;
   if(elapsed>0)result.hostBusyPercent=Math.round(100*(1-(after.idle-before.idle)/elapsed));
   result.availableMiB=Math.round(os.freemem()/1048576);
   if(endurance)result.geometryMiB=await page.evaluate(()=>geometryMiB());
   console.log(JSON.stringify(result));
   assert.ok(result.fps>0&&result.triangles>0&&result.detail>0);
   assert.deepEqual(result.links,[],'Unexpected WebGL program change');
   if(name==='fast')assert.ok(result.kmh>70);
   if(name==='group')assert.ok(result.near>=3);
   if(name==='pool'||name==='rain')assert.ok(result.wet>0&&result.drops>0&&result.reflections>0);
   if(name==='live')assert.ok(result.metres>5&&result.drops>0&&result.pilot)
  }
  const rounds=process.argv.includes('--repeat')?3:1;
  for(const rain of liveOnly?[true]:[false,true]){
   if(rain){
    if(!liveOnly)await page.click('#home');
    await page.click('#weatherSelect');await page.click('[data-sky="1"]');await page.click('#accept')
   }
   const info=await startRide();
   assert.equal(info[5],liveOnly?42:46);assert.equal(info[6]>0,rain);
   if((liveOnly||!rain)&&process.argv.includes('--profile'))console.log('GPU timer available',await page.evaluate(()=>installTiming()));
   if(liveOnly){
    const pond=await page.evaluate(()=>pondGroupId());
    for(let i=0;i<(endurance?3:rounds);i++){
     if(endurance&&i){
      await page.click('#home');await route(i===1?4:0);
      const next=await startRide();
      assert.equal(next[5],i===1?46:42);assert.equal(next[6],info[6]);
      assert.equal(await page.evaluate(()=>pondGroupId()),pond,'Rebuilt unchanged water')
     }
     if(endurance||!i)await page.keyboard.press('u');
     await run('live')
    }
   }else{
    for(let i=0;i<rounds;i++)for(const name of rain?['rain']:['fast','pool','group'])await run(name)
   }
  }
  if(!liveOnly&&process.argv.includes('--live')){
   await page.click('#home');await route(0);
   const info=await startRide();assert.equal(info[5],42);assert.ok(info[6]>0);
   await page.keyboard.press('u');await run('live')
  }
  if(process.argv.includes('--profile'))console.log('Frame profile',JSON.stringify(await page.evaluate(()=>report())));
  assert.deepEqual(errors,[]);
 }finally{clearTimeout(timeout);await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
