// Exercise the built client through normal menu buttons; the injected hooks
// expose diagnostics and drive shadow attachment transitions in a real WebGL context.
const {chromium,devices}=require('playwright');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
function observeRate(){
 window.auditRate=()=>({preference:frameRate.preference,target:frameRate.target,hz:frameRate.hz,fps:frameRate.lastFPS,
  count:frameRate.frames,mode,gear:p.gear,position:[p.x,p.z],gpu:frameRate.gpu,scale:rideScale});
 window.checkShadowMaps=()=>{
  // Exercise pressure and recovery regardless of host display frequency.
  const snapshots=[],original=shadowLight.shadow.map;
  frameRate.reset();
  for(let i=0;i<=120;i++)frameRate.pulse(i*1000/120,'ride');
  for(const pressure of [3,1,0,3,0]){
   frameRate.pressure=pressure;
   chooseSunMap();renderer.shadowMap.needsUpdate=true;
   renderer.render(world,camera);
   snapshots.push(shadowLight.shadow.map.width)
  }
  frameRate.reset();
  return [snapshots,original===shadowLight.shadow.map,renderer.getContext().getError()]
 }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',s=>s+'('+observeRate.toString()+')();');
  for(const mobile of [true,false]){
   const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:844,height:390}}:{viewport:{width:1280,height:720}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(110000);
   await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
   const press=selector=>mobile?page.tap(selector):page.click(selector);
   const state=()=>page.evaluate(()=>auditRate());
   async function openRates(pause=false){
    await press(pause?'#pauseProfile':'#profileOpen');await press('#profileVideo');
    await page.waitForSelector('#videoPanel');
    assert.ok(await page.isHidden('#profileForm')&&await page.isHidden('#syncPanel'));
    const inBounds=await page.evaluate(()=>[...document.querySelectorAll('#fpsOptions button,#videoHint,#profileVideo,#accept')].every(el=>{
     const b=el.getBoundingClientRect();
     return b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1&&b.height>0
    }));
    if(process.argv.includes('--shots'))await page.screenshot({path:'dist/fps-'+(mobile?'phone':'desktop')+'-'+(pause?'ride':'garage')+'.png',scale:'css'});
    assert.ok(inBounds,'frame controls fit the viewport')
   }
   await page.goto(pathToFileURL('dist/index.html').href+'?frameStats=1');
   await press('#introSkip');await openRates();
   assert.equal((await state()).preference,60);
   await press('[data-rate="120"]');
   await page.waitForFunction(()=>auditRate().hz>0);
   assert.equal(await page.getAttribute('[data-rate="120"]','aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/frame-rate/1')),'120');
   if((await state()).hz<117)await page.waitForFunction(()=>document.getElementById('videoHint').textContent.includes('自動配合'));
   await press('#profileSync');assert.ok(await page.isHidden('#videoPanel'));
   await press('#profileEdit');assert.ok(await page.isVisible('#profileForm'));
   await press('#accept');await page.reload();await press('#introSkip');
   assert.equal((await state()).preference,120);
   await press('#start');if(mobile)await press('#chooseArrows');
   await press('#introGuide.briefing[open] #introNext');
   await page.waitForFunction(()=>auditRate().mode==='ride'&&auditRate().count>80);
   const maps=await page.evaluate(()=>checkShadowMaps());
   assert.deepEqual(maps,[[512,512,1024,512,1024],true,0]);
   await page.waitForFunction(()=>auditRate().hz&&auditRate().fps);
   await press('#pause');await openRates(true);
   const prev=await state();assert.equal(prev.preference,120);
   for(const rate of [60,120,60])await press('[data-rate="'+rate+'"]');
   const next=await state();
   assert.equal(next.mode,'pause');assert.equal(next.preference,60);
   assert.deepEqual(next.position,prev.position);assert.equal(next.gear,prev.gear);
   await press('#accept');
   await page.waitForFunction(n=>auditRate().count>n+60&&auditRate().mode==='ride',next.count);
   console.log(mobile?'Phone':'Desktop',await state(),maps[0]);
   assert.deepEqual(errors,[]);
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
