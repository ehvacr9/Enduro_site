// Run after node build.mjs. Time actual menu/route transitions, excluding control selection and countdown.
const {chromium,devices}=require('playwright');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

function observeRoute(){
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 console.log('ROUTE',ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));
 let start,stage,last,events,compiles,bytes=0;
 const allocate=gl.bufferData.bind(gl);
 gl.bufferData=(...args)=>{
  if(mode==='loading')bytes+=args[1]?.byteLength||Number(args[1])||0;
  return allocate(...args)
 };
 const load=startLoading,update=setLoading;
 let regionWait=0;
 const paint=paintLoading;
 paintLoading=async(...a)=>{
  const at=performance.now();
  await paint(...a);
  if(start&&a[0]>=18&&a[0]<=82)regionWait+=performance.now()-at
 };
 startLoading=(...a)=>{
  start=last=performance.now();stage='start';events={};compiles=[];bytes=regionWait=0;
  load(...a)
 };
 setLoading=(n,label)=>{
  const key=label?.replace(/\s*\d+\s*\/\s*\d+$/,'');
  if(start&&key&&key!==stage){
   const now=performance.now();
   events[stage]=(events[stage]||0)+Math.round(now-last);stage=key;last=now;
   console.log('ROUTE',Math.round(now-start),key)
  }
  update(n,label)
 };
 const compile=renderer.compile.bind(renderer);
 renderer.compile=(...args)=>{
  const at=performance.now(),materials=compile(...args);
  if(start&&mode==='loading')compiles.push({stage,cpu:Math.round(performance.now()-at),materials:materials.size});
  return materials
 };
 window.routeMode=()=>mode;
 window.routeMetrics=()=>{
  const near=chunks.filter(m=>{
   const {center,radius}=tileBounds(m.geometry);
   return center.distanceTo(camera.position)<35+radius
  });
  const full=near.filter(m=>m.userData.fullIndex);
  return {route:plan.short,ms:Math.round(last-start),stage,events,compiles,field:document.documentElement.dataset.field,
   regionFrameWait:Math.round(regionWait),bufferMiB:Math.round(bytes/1048576),
   regions:builtRegions,cells:cells.size,chunks:chunks.length,near:near.length,
   full:full.filter(m=>m.geometry.index===m.userData.fullIndex).length,
   fullExpected:full.length,nearVertices:near.reduce((t,m)=>t+m.geometry.attributes.position.count,0),
   bikes:trailTraffic.riders.length,...renderer.info.memory,shaders:renderer.info.programs.length,
   heap:Math.round(performance.memory.usedJSHeapSize/1048576),lost:gl.isContextLost()}
 }
}

async function run(browser,device){
 const mobile=device==='phone';
 const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:844,height:390}}:{viewport:{width:1280,height:720}});
 const errors=[];
 page.setDefaultTimeout(120000);
 if(process.env.ROUTE_STALLED_WORKER)await page.addInitScript(()=>{
  const WorkerImpl=window.Worker;
  window.Worker=class extends WorkerImpl{
   constructor(url,options){
    if(options?.name==='enduro-field')return {postMessage(){},terminate(){}};
    super(url,options)
   }
  }
 });
 // Optional fault injection for throttled animation callbacks during region creation only.
 if(process.env.ROUTE_FRAME_DELAY)await page.addInitScript(delay=>{
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>{
   const pct=parseInt(document.querySelector('#loadPct')?.textContent);
   return raf(document.querySelector('#loadTitle')?.textContent==='新手主線'&&pct>=18&&pct<=82?
    t=>setTimeout(()=>fn(t),delay):fn)
  }
 },Number(process.env.ROUTE_FRAME_DELAY));
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.text().startsWith('ROUTE')||m.type()==='error')console.log(m.text())});
 const build=process.env.ROUTE_BUILD||'dist';
 const script=readFileSync(build+'/game.js','utf8').replace('thumbnails();choose(0);',s=>'('+observeRoute.toString()+')();'+s);
 await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
 const press=s=>mobile?page.tap(s):page.click(s);
 try{
  await page.goto(pathToFileURL(build+'/index.html').href);
  for(let i=0;i<=Number(process.env.ROUTE_RELOADS||0);i++){
   if(i)await page.reload();
   await press('#introSkip');
   console.log('GARAGE',device,i,await page.evaluate(()=>Math.round(performance.now())))
  }
  await press('#next');
  let first,flights=0;
  for(const id of (process.env.ROUTE_IDS||'0,1,4,0').split(',')){
   await press('#routeSelect');await press('#twForest');await press('[data-route="'+id+'"]');await press('#lockRoute');
   await press('#start');
   // A comparison build can run past the regression limit so the slow stage is measured.
   await page.waitForSelector('#loader[hidden],#retryLoad:visible',{state:'attached',timeout:process.env.ROUTE_BUILD?240000:90000});
   assert.ok(await page.isHidden('#retryLoad'),await page.textContent('#status'));
   if(await page.isVisible('#chooseArrows'))await press('#chooseArrows');
   await page.waitForSelector('#hud:visible');
   await page.waitForSelector('#countdown',{state:'hidden'});
   const data=await page.evaluate(()=>routeMetrics());
   console.log('RESULT',device,id,JSON.stringify(data));
   assert.equal(data.lost,false);assert.equal(data.stage,'起點就緒');
   if(!process.env.ROUTE_BUILD)assert.ok(data.ms<90000,'route load exceeded 90 s');
   assert.equal(data.field,process.env.ROUTE_STALLED_WORKER?'main':'worker');
   assert.equal(data.full,data.fullExpected);
   assert.ok(data.nearVertices>0&&data.bikes>0);
   if(first){
    assert.equal(data.chunks,first.chunks);
    assert.equal(data.regions,first.regions);
    assert.ok(!('建立山稜與溪谷' in data.events))
    assert.equal(data.compiles.length,0,'route-only change must not recompile')
   }else first=data;
   if(process.env.ROUTE_SHOTS)await page.screenshot({path:'dist/'+process.env.ROUTE_SHOTS+'-'+device+'-'+id+'.png',scale:'css'});
   if(process.env.ROUTE_FLIGHT&&flights<2){
    await press('#rideFly');
    await page.waitForFunction(()=>routeMode()==='fly'&&document.querySelector('#loader').hidden);
    const air=await page.evaluate(()=>routeMetrics());
    assert.equal('預載飛行地景' in air.events,!mobile&&!flights);
    assert.equal(data.bikes,air.bikes);
    console.log('FLIGHT',device,flights++,air.ms);
    if(mobile)await press('#airBack');else await page.keyboard.press('f');
    await page.waitForFunction(()=>routeMode()==='ride');
    assert.equal((await page.evaluate(()=>routeMetrics())).bikes,data.bikes)
   }
   await press('#home');await press('#confirmOK');await page.waitForSelector('#menu:visible')
  }
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']});
 try{
  for(const device of process.argv.length>2?process.argv.slice(2):['desktop','phone'])await run(browser,device)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
