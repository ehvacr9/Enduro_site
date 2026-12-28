// Usage: node garage-render-test.cjs dist label [output-directory].
// The probe lives only in the headless browser. Works with the pre-0.37 client too.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,devices}=require('playwright');
const [root='dist',label='current',out='dist']=process.argv.slice(2);
function observe(){
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const meter=window.bench={gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
 const phases=meter.phases={};
 const paint=paintLoading;
 paintLoading=(percent,title)=>{
  if(percent===68||percent===100||title&&!Object.hasOwn(phases,title))phases[title||percent]=performance.now();
  return paint(percent,title)
 };
 const ready=new MutationObserver(()=>{
  if($('loader').hidden){meter.ready=performance.now();ready.disconnect()}
 });
 ready.observe($('loader'),{attributeFilter:['hidden']});
 const frame=()=>new Promise(requestAnimationFrame);
 meter.pose=(i,zoom=1,yaw=-2.102)=>{
  if(selected!==i)choose(i);
  azimuth=yaw;focusZoom=zoom;studioElevation=.179;spin=0;lastChoice=-1
 };
 meter.sample=()=>({
  calls:renderer.info.render.calls,tris:renderer.info.render.triangles,
  buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],textures:renderer.info.memory.textures,
  geometries:renderer.info.memory.geometries,programs:renderer.info.programs.length
 });
 meter.run=async()=>{
  const gaps=[],switches=[],calls=[],names=[],buffers=new Set();
  mouse=1;
  for(let j=0;j<16;j++){azimuth+=.037;await frame()}
  let last=await frame();
  for(let i=0;i<bikes.length;i++){
   if(i)choose(i);
   names.push(bikes[i].code);mouse=1;
   for(let j=0;j<60;j++){
    azimuth=-2.102+Math.PI*2*j/60;
    const t=await frame();
    gaps.push(t-last);if(!j)switches.push(t-last);last=t;
    if(j===30){
     calls.push(renderer.info.render.calls);
     const m=models[i];
     if(m.studioParts){
      if(m.studioParts.some(p=>p.o.material!==p.source))throw Error('leaked material '+i);
      if(!m.studioParts.some(p=>p.o.geometry.attributes.studioTag)||
         m.studioParts.filter(p=>p.source.map?.userData.art).length!==2)throw Error('missing surface '+i)
     }
    }
    buffers.add(gl.drawingBufferWidth)
   }
  }
  mouse=null;meter.pose(0);
  const sorted=gaps.slice().sort((a,b)=>a-b),q=n=>sorted[Math.floor(sorted.length*n)];
  return {names,frames:gaps.length,fps:gaps.length*1000/gaps.reduce((a,b)=>a+b),p95:q(.95),p99:q(.99),
   worst:Math.max(...gaps),over50:gaps.filter(x=>x>50.5).length,over100:gaps.filter(x=>x>100.5).length,
   switchMax:Math.max(...switches),calls,buffers:[...buffers]}
 }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
 try{
  const hook='thumbnails();choose(0);',raw=fs.readFileSync(path.join(root,'game.js'),'utf8');
  assert.ok(raw.includes(hook));
  const code=raw.replace(hook,()=>'('+observe.toString()+')();'+hook);
  for(const mobile of [true,false]){
   const id=label+'-'+(mobile?'phone':'desktop'),errors=[];
   const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:844,height:390}}:{viewport:{width:1440,height:900}});
   const cdp=await page.context().newCDPSession(page);
   if(mobile)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,bottom:21,top:0}});
   page.setDefaultTimeout(130000);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))});
   page.on('console',m=>{if(/Shader Error|INVALID_OPERATION|GL_INVALID|CONTEXT_LOST|VALIDATE_STATUS/i.test(m.text())){
    if(!errors.length)console.error(m.text().slice(-1300));errors.push(m.text().slice(0,120))
   }});
   await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
   await page.goto(pathToFileURL(path.join(root,'index.html')).href);
   await page.click('#introSkip');await page.waitForTimeout(950);
   const stats=await page.evaluate(()=>({ready:bench.ready,phases:bench.phases,gpu:bench.gpu,version:document.title,still:bench.sample()}));
   console.log('loaded',id,JSON.stringify(stats));assert.deepEqual(errors.slice(0,2),[]);
   if(process.argv.includes('--load-only')){
    fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(stats,null,2));
    await page.close();continue
   }
   const memory=async()=>{
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage');
    return {heap:usedSize,backing:backingStorageSize}
   };
   stats.loaded=await memory();
   stats.orbit=await page.evaluate(()=>bench.run());
   assert.equal(new Set(stats.orbit.names).size,19);
   await page.waitForTimeout(1100);
   stats.after=await memory();
   stats.end=await page.evaluate(()=>bench.sample());
   for(const [name,...pose] of [['full',0],['engine',0,2.4,-1.42],['pipe',16,1.96,-1.35],['rally',17,1.38,-2.25],['boxer',5,1.6,-1.9]]){
    await page.evaluate(p=>bench.pose(...p),pose);await page.waitForTimeout(860);
    if(name==='engine')stats.zoom=await page.evaluate(()=>bench.sample());
    await page.screenshot({path:path.join(out,id+'-'+name+'.png'),scale:'css'})
   }
   await page.evaluate(()=>bench.pose(0));await page.waitForTimeout(760);
   const restored=await page.evaluate(()=>bench.sample());
   assert.equal(restored.textures,stats.end.textures,'textures retained after vehicle change');
   assert.equal(restored.geometries,stats.end.geometries,'geometry leak');
   assert.equal(restored.programs,stats.end.programs,'late compilation');
   stats.restored=await memory();
   console.log(id,JSON.stringify(stats));
   fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(stats,null,2));
   assert.deepEqual(errors.slice(0,2),[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
