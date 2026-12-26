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

// Optional trace for Chrome. Keep it separate from the release FPS runs.
// A marker at the next RAF closes each interval. Use its actual timestamp,
// not navigationStart or Date.now(), to correlate browser threads.
async function traceRides(page){
 const session=await page.context().newCDPSession(page);
 const names=new Map(),markers=[],events=[];
 session.on('Tracing.dataCollected',({value})=>{
  for(const e of value){
   if(e.name==='thread_name')names.set(e.tid,e.args.name);
   if(e.name.startsWith('rideGap-')&&e.cat.includes('user_timing'))markers.push(e);
   if(e.ph==='X'&&e.dur>=4000)events.push({name:e.name,tid:e.tid,start:e.ts,end:e.ts+e.dur,thread:e.tdur})
  }
 });
 return {
  async start(){
   events.length=markers.length=0;
   const categories=process.argv.includes('--gpu-events')?
    '-*,blink.user_timing,devtools.timeline,gpu,disabled-by-default-gpu.service,disabled-by-default-gpu.decoder,toplevel':
    '-*,blink.user_timing,devtools.timeline,disabled-by-default-devtools.timeline,v8,disabled-by-default-v8.gc,toplevel';
   await session.send('Tracing.start',{categories,options:'record-as-much-as-possible'})
  },
  async stop(){
   const finished=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
   await session.send('Tracing.end');
   const {dataLossOccurred}=await finished;
   const ms=us=>Math.round(us/100)/10;
   const gaps=markers.map(mark=>{
    const [,frame,duration]=mark.name.split('-'),start=mark.ts-Number(duration)*1000;
    // Browser events can nest or start in the preceding frame. Report the
    // intersection separately from the full duration, never add them up.
    const work=[];
    for(const e of events){
     if(e.start>=mark.ts||e.end<=start)continue;
     const overlap=ms(Math.min(e.end,mark.ts)-Math.max(e.start,start));
     if(overlap<4||e.name==='ThreadControllerImpl::RunTask'||e.name==='ThreadPool_RunTask')continue;
     const thread=e.tid===mark.tid?'main':names.get(e.tid);
     if(thread==='GpuVSyncThread'||thread==='CrGpuMain'&&e.name==='RunTask')continue;
     work.push({thread,name:e.name,offset:ms(e.start-start),elapsed:ms(e.end-e.start),overlap,
      threadTime:e.thread==null?null:ms(e.thread)})
    }
    work.sort((a,b)=>b.overlap-a.overlap);
    return {i:Number(frame),gap:Number(duration),tasks:work.slice(0,process.argv.includes('--gpu-events')?24:8)}
   }).sort((a,b)=>b.gap-a.gap);
   console.log('Trace',JSON.stringify({dataLossOccurred,gaps:gaps.filter((g,i)=>i<3||g.gap>100)}))
  }
 }
}

function installProbe(){
 // Include the HUD even when it follows the WebGL submission.
 const gameTick=tick;
 tick=time=>{window.rideBegin?.(time);gameTick(time);window.rideEnd?.(time)};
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
 // 逐像素回歸只在 --pixels 開啟。它會等待 GPU，不能用這一輪代表流暢度。
 window.compareViews=withWater=>{
  const gl=renderer.getContext(),{width:w,height:h}=renderer.domElement;
  function photo(draw){
   draw();
   const rgb=new Uint8Array(w*h*4);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
   return {rgb,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}
  }
  function compare(a,b){
   let changed=0,peak=0;
   for(let i=0;i<a.rgb.length;i+=4){
    const d=max(abs(a.rgb[i]-b.rgb[i]),abs(a.rgb[i+1]-b.rgb[i+1]),abs(a.rgb[i+2]-b.rgb[i+2]));
    changed+=+(d>2);peak=max(peak,d)
   }
   return {changed,peak,fewerCalls:a.calls-b.calls,fewerTriangles:a.triangles-b.triangles}
  }
  const original=()=>renderer.render(world,camera);
  const full=photo(original),trimmed=photo(renderTrailView);
  let details,bike;
  try{trafficDetails.gather();details=photo(renderTrailView)}finally{trafficDetails.restore()}
  try{rideParts(model,false);bike=photo(original)}finally{rideParts(model,true)}
  // 讓副視角也使用相同的遠景清單，比對它自己的視錐裁切。測試時仍在同一畫布讀回。
  function secondary(eye){
   if(!eye)return null;
   const scene=()=>renderer.render(world,eye);
   let baseline;
   try{
    for(const m of outsideMirrors)m.visible=false;
    baseline=photo(scene)
   }finally{for(const m of outsideMirrors)m.visible=true}
   return compare(baseline,photo(()=>drawMirror(eye)))
  }
  const rear=secondary(rearCamera);
  let water=null;
  // 車輪離開水坑後 reflectedPool 會清空，倒影相機仍保留剛才使用的投影。
  if(reflectedPool||withWater){
   try{liquid.visible=false;water=secondary(mirror)}finally{liquid.visible=true}
  }
  return {pixels:w*h,scenery:compare(full,trimmed),rear,water,traffic:compare(trimmed,details),cockpit:compare(bike,full)}
 };
 const programSets=new Set();
 window.resources=()=>{
  if(!ridePrograms||ridePrograms.bike!==model||ridePrograms.details!==trafficDetails||ridePrograms.water!==pondGroup)
   throw Error('Wrong start programs');
  programSets.add(ridePrograms);
  return [pondGroup.uuid,programSets.size]
 };
 window.rideInfo=()=>{
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),innerWidth,innerHeight,renderer.getPixelRatio(),mode,trailTraffic.riders.length,wx.rain,b.code,model.instruments.mirrors.length]
 };
 // Outside the timed section, compare the shared transforms with a complete scene update.
 function verifyDetail(){
  if(rideHidden.length||rideTrimmed.length||rideTiles.some(m=>m.geometry.drawRange.start!==0||m.geometry.drawRange.count!==Infinity))throw Error('Leaked cull range');
  if(!world.matrixWorldAutoUpdate||renderer.getRenderTarget()||!liquid.visible)throw Error('Render state leaked');
  const objects=[];
  world.traverseVisible(o=>objects.push([o,o.matrixWorld.clone()]));
  world.updateMatrixWorld(true);
  if(objects.some(([o,m])=>!m.equals(o.matrixWorld)))throw Error('Stale transform');
  if(guideGroup.visible){
   const {from,phase}=arrows.userData,branch=chosenSpur(p);
   if(arrows.userData.plan!==plan||!arrows.count)throw Error('Missing guide');
   for(let i=0;i<arrows.count;i++){
    const m=(from+i)*4.9,a=arrowPoint(guidePoint(m,branch)),matrix=new T.Matrix4();
    arrows.getMatrixAt(i,matrix);
    if(abs(phase.getX(i)-m)>.001||hypot(matrix.elements[12]-a.x,matrix.elements[14]-a.z)>.001)throw Error('Guide position')
   }
  }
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
 window.measureRide=(name,limit=0,trace=false)=>new Promise((resolve,reject)=>{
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
  let row,shadowBefore,dialBefore,miniBefore;
  // Frame i ends at the next RAF callback. Record the work done during that interval.
  window.rideBegin=time=>{
   const t=performance.now();
   began??=t;
   if(prev!=null){
    const dt=t-prev;
    if(window.noteFrame)window.noteFrame(i<=0?'entry':name,dt);
    if(trace&&dt>40)performance.mark('rideGap-'+(i-1)+'-'+dt.toFixed(2));
    row.gap=dt;row.nextDelay=t-time;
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
    const heavy=r=>r.mirror||r.reflections||r.shadow;
    const group=list=>{
     if(!list.length)return null;
     const avg=k=>list.reduce((a,b)=>a+b[k],0)/list.length;
     return {n:list.length,cpu:+avg('cpu').toFixed(2),outside:+(avg('gap')-avg('cpu')).toFixed(2),calls:round(avg('calls')),triangles:round(avg('triangles')),p95:pct(list,.95)}
    };
    // 不重設騎士，依實際經過時間切段，檢查長騎後是否逐漸變慢。
    const windows=[];
    if(live&&limit){
     let elapsed=0,windowStart=0,first=0;
     for(let j=0;j<count;j++){
      elapsed+=rows[j].gap;
      if(elapsed<30000*(windows.length+1)&&j+1<count)continue;
      const slice=rows.slice(first,j+1);
      windows.push({to:round(elapsed/1000),fps:+(1000*slice.length/(elapsed-windowStart)).toFixed(1),
       p95:pct(slice,.95),over100:slice.filter(r=>r.gap>100).length});
      first=j+1;windowStart=elapsed
     }
    }
    const passes=r=>['mirror','shadow','reflections','mini','dial'].filter(k=>r[k]);
    const breakdown=live?{
     windows,
     busy:group(busy),main:group(busy.filter(r=>!heavy(r)&&!r.mini&&!r.dial)),
     mirror:group(busy.filter(r=>r.mirror)),shadow:group(busy.filter(r=>r.shadow)),
     dial:group(busy.filter(r=>r.dial)),mini:group(busy.filter(r=>r.mini)),
     sharedViews:rows.filter(r=>r.shadow&&(r.mirror||r.reflections)).length,
     stacked:group(busy.filter(r=>heavy(r)&&(r.dial||r.mini))),
     // Log the three slowest intervals even when there are no stalls.
     worst:rows.map((r,i)=>({r,i})).sort((a,b)=>b.r.gap-a.r.gap).filter(({r},i)=>i<3||r.gap>100)
      .map(({i,r})=>({
       i,near:r.near,ms:+r.gap.toFixed(1),cpu:+r.cpu.toFixed(1),outside:+(r.gap-r.cpu).toFixed(1),
       callbackDelay:+r.late.toFixed(1),nextDelay:+r.nextDelay.toFixed(1),calls:r.calls,
       passes:passes(r),priorPasses:i?passes(rows[i-1]):null,
       before:i?+rows[i-1].gap.toFixed(1):null,after:i+1<count?+rows[i+1].gap.toFixed(1):null
      }))
    }:undefined;
    resolve({name,crowd,breakdown,secs:+(mean('gap')*count/1000).toFixed(1),count,links,detail,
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
   prev=t;shadowBefore=shadowStamp;dialBefore=model.instruments.tex?.version;miniBefore=miniState.last;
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
    shadow:shadowStamp!==shadowBefore,mirror:mirrorStamp===time,mini:miniState.last!==miniBefore,
    dial:model.instruments.tex?.version!==dialBefore,late:prev-time,
    scale:rideScale,kmh:3.6*p.v,near:trailTraffic.riders.filter(r=>r.range<35*35).length,
    wet:+p.wakes.some(w=>w.wet),drops:lensDrops.length,reflections:+(waterStamp===time)};
   i++
  }
 });
}
(async()=>{
 const endurance=process.argv.includes('--endurance');
 const duration=process.argv.find(arg=>arg.startsWith('--seconds='));
 const seconds=duration?Number(duration.slice(10)):endurance?90:0;
 assert.ok(!duration||Number.isFinite(seconds)&&seconds>=10&&(endurance||process.argv.includes('--live-only')));
 const timeout=setTimeout(()=>{console.error('Ride benchmark timeout');process.exit(1)},480000+3000*seconds);timeout.unref();
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.setDefaultTimeout(240000);
  const errors=[];
  page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader/i.test(m.text()))errors.push(m.text().slice(0,512))});
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const entry='thumbnails();choose(0);';
  const code=fs.readFileSync('dist/game.js','utf8').replace(entry,()=>'('+installProbe.toString()+')();'+entry);
  assert.ok(code.includes('window.measureRide='));
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.waitForSelector('#loader',{state:'hidden'});
  const liveOnly=endurance||process.argv.includes('--live-only');
  const trace=process.argv.includes('--trace')?await traceRides(page):null;
  assert.ok(trace||!process.argv.includes('--gpu-events'),'--gpu-events requires --trace');
  assert.ok(!trace||liveOnly,'--trace requires --live-only or --endurance');
  async function route(id){
   await page.click('#routeSelect');await page.click('[data-route="'+id+'"]');await page.click('#lockRoute')
  }
  async function startRide(){
   await page.click('#start');await page.waitForSelector('#hud:visible,#retryLoad:visible');
   if(await page.isVisible('#retryLoad'))throw Error(await page.innerText('#status'));
   await page.waitForSelector('#countdown',{state:'hidden'});
   await page.keyboard.press('e');
   await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
   const info=await page.evaluate(()=>window.rideInfo());
   console.log(info);assert.equal(info[4],'ride');
   return info
  }
  await route(liveOnly?0:4);
  async function run(name,startPilot=false){
   // In diagnostics arm the observer at keydown, so a hitch between Playwright's
   // key press and the next evaluate call cannot escape the trace.
   if(trace){
    await trace.start();
    if(startPilot)await page.evaluate(ms=>{
     window.startSample=new Promise(resolve=>addEventListener('keydown',()=>{
      resolve(window.measureRide('live',ms,true))
     },{once:true}))
    },seconds*1000)
   }
   if(startPilot)await page.keyboard.press('u');
   const before=cpuTimes();
   const result=trace&&startPilot?await page.evaluate(()=>window.startSample):
    await page.evaluate(args=>window.measureRide(...args),[name,seconds*1000,!!trace]);
   const after=cpuTimes(),elapsed=after.elapsed-before.elapsed;
   if(elapsed>0)result.hostBusyPercent=Math.round(100*(1-(after.idle-before.idle)/elapsed));
   result.availableMiB=Math.round(os.freemem()/1048576);
   if(trace)await trace.stop();
   if(seconds)result.geometryMiB=await page.evaluate(()=>geometryMiB());
   console.log(JSON.stringify(result));
   assert.ok(result.fps>0&&result.triangles>0&&result.detail>0);
   assert.deepEqual(result.links,[],'Unexpected WebGL program change');
   if(process.argv.includes('--pixels')){
    const image=await page.evaluate(wet=>compareViews(wet),result.reflections>0);
    if(result.reflections)assert.ok(image.water,'Missing water view comparison');
    console.log('Pixel comparison',name,JSON.stringify(image));
    for(const key of ['scenery','rear','water'])if(image[key])assert.equal(image[key].peak,0,'Culling changed '+key);
    // 容許透明接地影排序與矩陣浮點精度在少數邊緣畫素產生差異。
    for(const k of ['traffic','cockpit'])assert.ok(image[k].changed/image.pixels<.001,k+' pixels changed')
   }
   if(name==='fast')assert.ok(result.kmh>70);
   if(name==='group')assert.ok(result.near>=3);
   if(name==='pool'||name==='rain')assert.ok(result.wet>0&&result.drops>0&&result.reflections>0);
   if(name==='live')assert.ok(result.metres>5&&result.drops>0&&result.pilot)
  }
  const rounds=process.argv.includes('--repeat')?3:1;
  for(const rain of liveOnly?[true]:[false,true]){
   if(rain){
    if(!liveOnly){await page.click('#home');await page.click('#confirmOK')};
    await page.click('#weatherSelect');await page.click('[data-sky="1"]');await page.click('#accept')
   }
   const info=await startRide();
   assert.equal(info[5],liveOnly?42:46);assert.equal(info[6]>0,rain);
   if((liveOnly||!rain)&&process.argv.includes('--profile'))console.log('GPU timer available',await page.evaluate(()=>installTiming()));
   if(liveOnly){
    const initial=await page.evaluate(()=>resources());
    for(let i=0;i<(endurance?3:rounds);i++){
     if(endurance&&i){
      await page.click('#home');await page.click('#confirmOK');await route(i===1?4:0);
      const next=await startRide();
      assert.equal(next[5],i===1?46:42);assert.equal(next[6],info[6]);
      assert.deepEqual(await page.evaluate(()=>resources()),initial,'Rebuilt unchanged water or shader set')
     }
     await run('live',endurance||!i)
    }
   }else{
    for(let i=0;i<rounds;i++)for(const name of rain?['rain']:['fast','pool','group'])await run(name)
   }
  }
  if(!liveOnly&&process.argv.includes('--live')){
   await page.click('#home');await page.click('#confirmOK');await route(0);
   const info=await startRide();assert.equal(info[5],42);assert.ok(info[6]>0);
   await page.keyboard.press('u');await run('live')
  }
  if(process.argv.includes('--profile'))console.log('Frame profile',JSON.stringify(await page.evaluate(()=>report())));
  assert.deepEqual(errors,[]);
 }finally{clearTimeout(timeout);await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
