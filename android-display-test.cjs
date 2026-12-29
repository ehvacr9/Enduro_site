// Chrome's Android emulation. Exercise a real document fullscreen request,
// not just the success callback. Simulate denied permissions separately.
const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const origin='https://enduro.invalid';
async function run(browser){
 const phone=devices['Pixel 5'],wide={width:851,height:393},errors=[];
 const p=await browser.newPage({...phone,viewport:{width:393,height:851},deviceScaleFactor:1});
 p.setDefaultTimeout(110000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',route=>{
  const url=new URL(route.request().url());
  const file='dist/'+(url.pathname.slice(1)||'index.html');
  if(url.origin!==origin||!fs.existsSync(file))return route.abort();
  return route.fulfill({path:file})
 });
 await p.addInitScript(()=>{
  localStorage.setItem('ghk/display-name','AndroidTest');
  window.trace=[];
  const real=Element.prototype.requestFullscreen;
  Element.prototype.requestFullscreen=function(...args){
   trace.push(['request',navigator.userActivation.isActive]);
   return window.blockFull?Promise.reject(new DOMException('denied','NotAllowedError')):real.apply(this,args)
  };
  const lock=screen.orientation.lock.bind(screen.orientation);
  screen.orientation.lock=async name=>{
   trace.push(['lock',!!document.fullscreenElement,name]);
   return lock(name)
  };
  document.addEventListener('fullscreenchange',()=>trace.push(['full',!!document.fullscreenElement]));
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.reportText=text}}})
 });
 const tap=q=>p.tap(q),wait=q=>p.waitForSelector(q);
 const screenshot=name=>p.screenshot({path:'dist/android-'+name+'.png'});
 const log=()=>p.evaluate(()=>trace);
 const c=await p.context().newCDPSession(p);
 const touch=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
 await p.goto(origin+'/');
 assert.match(await p.evaluate(()=>navigator.userAgent),/Android/);
 await wait('#turnPrompt[open]');await screenshot('portrait');
 assert.equal(await p.locator('#turnPrompt button').count(),0);
 await p.keyboard.press('Escape');await p.touchscreen.tap(196,426);
 assert.ok(await p.isVisible('#turnPrompt[open]')&&await p.isHidden('#homeGuide'));
 await p.setViewportSize(wide);await tap('#homeLater');await tap('#introSkip');
 assert.equal(await p.locator('#turnPrompt').count(),0);
 assert.deepEqual(await log(),[]);
 await tap('#profileOpen');await tap('#profileVideo');await tap('#viewInspect');
 await wait('[data-snapshot=before]:enabled');await tap('[data-snapshot=before]');
 assert.match(await p.innerText('#viewReadings'),/直向/);
 await tap('[data-snapshot=after]');assert.match(await p.innerText('#viewReadings'),/橫向/);
 await tap('#viewCopy');const data=await p.evaluate(()=>window.reportText);
 assert.ok(data.includes('旋轉前')&&data.includes('旋轉後')&&!data.includes('AndroidTest'));
 await screenshot('diagnostics');await tap('#close');
 await tap('#start');await wait('#steeringChoice[open]');
 const events=await log();console.log('Chrome',browser.version(),'Pixel 5',JSON.stringify(events));
 assert.deepEqual(events[0],['request',true]);
 assert.ok(events.some(([k,on])=>k==='full'&&on));
 assert.ok(!events.some(([k])=>k==='lock'),'locking landscape hides physical rotations');
 await tap('#chooseArrows');await tap('#introNext');await wait('#padGas');
 await screenshot('ride');
 const finger=async(q,id,ratio)=>{
  const r=await p.locator(q).boundingBox();return {id,x:r.x+r.width/2,y:r.y+r.height*ratio}
 };
 const gas=await finger('#padGas',1,.1),clutch=await finger('#padClutch',2,.92);
 await touch('touchStart',[gas,clutch]);
 await p.waitForFunction(()=>document.querySelectorAll('#ridePad .down').length>=2);
 await p.setViewportSize({...wide,height:374});
 await p.waitForTimeout(350);
 assert.ok(await p.locator('#ridePad .down').count()>=2,'toolbar-only resize released input');
 await p.setViewportSize({width:393,height:851});
 await wait('#turnPrompt[open]');await screenshot('pause-portrait');
 await p.waitForFunction(()=>!document.querySelector('#ridePad .down'));
 await touch('touchEnd');await p.setViewportSize(wide);
 await p.waitForFunction(()=>!document.querySelector('#turnPrompt')&&!document.getElementById('hud').hidden);
 await tap('#pause');await wait('#pauseHome');await p.setViewportSize({width:393,height:851});
 await wait('#turnPrompt[open]');await p.keyboard.press('Escape');
 assert.ok(await p.isVisible('#turnPrompt[open]'));
 await p.setViewportSize(wide);await p.waitForSelector('#turnPrompt',{state:'detached'});
 await wait('#pauseHome');await tap('#pauseHome');await tap('#confirmOK');
 // Chrome can clear fullscreenElement a frame before dispatching fullscreenchange.
 // Wait for the exit event before clearing the trace for the denied request.
 await p.waitForFunction(()=>!document.fullscreenElement&&!document.getElementById('menu').hidden&&
  trace.some(([key,on])=>key==='full'&&!on));
 console.log('PASS native fullscreen, diagnostics, clutch and throttle cancellation, pause preserved');
 await p.evaluate(()=>{window.blockFull=true;trace.length=0});
 await tap('#skyLaunch');await wait('#airReset');await p.waitForSelector('#loader',{state:'hidden'});
 assert.deepEqual(await log(),[['request',true]]);
 await screenshot('flight');await tap('#airMap');await tap('#airChartBack');await tap('#airBack');
 await wait('#start');assert.deepEqual(errors,[]);
 console.log('PASS refused fullscreen continues into flight and back');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
