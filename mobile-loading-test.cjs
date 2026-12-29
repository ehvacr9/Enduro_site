const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

// Exercise touch and the mobile rendering path in Chrome. This cannot simulate iOS process limits.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,userAgent:phone.userAgent+' Line/15.0.0'});
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('crash',()=>errors.push('page crash'));
  await page.addInitScript(()=>{
   window.addEventListener('webglcontextlost',()=>window.lostGL=true,true);
  });
  const saved=()=>page.evaluate(()=>sessionStorage.getItem('ghk/scene-load'));
  const meta=page.locator('#loadMeta');
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.tap('#introSkip');
  assert.equal(await meta.textContent(),'');
  assert.equal(await page.locator('#list .choice').count(),19);
  assert.equal(await page.evaluate(()=>document.querySelector('#scene').getContext('webgl2').getContextAttributes().antialias),false);

  // Interrupt a real load before world construction finishes. Check that the hint is consumed once.
  // Cached terrain can jump directly from 18 to 83. Observe a real persisted checkpoint.
  await page.tap('#start');
  await page.waitForFunction(()=>{
   const pct=JSON.parse(sessionStorage.getItem('ghk/scene-load'))?.percent;
   return pct>=18&&pct<100
  },null,{polling:25,timeout:30000});
  await page.reload();
  await page.waitForSelector('#introSkip');
  assert.match(await meta.textContent(),/上次騎乘載入停在 \d+%/);
  assert.equal(await saved(),null);
  await page.tap('#introSkip');

  // Returning from flight must restore visibility and the next bike's released buffers.
  for(const button of ['skyLaunch','start']){
   const flying=button==='skyLaunch';
   await page.tap('#'+button);
   await page.waitForFunction(()=>document.querySelector('#loader').hidden||!document.querySelector('#retryLoad').hidden);
   assert.equal(await page.isVisible('#retryLoad'),false,await page.textContent('#status'));
   assert.equal(await page.textContent('#loadPct'),'100%');
   assert.equal(await saved(),null);
   assert.ok(!await page.evaluate(()=>window.lostGL));
   if(flying){
    await page.tap('#airFull');
    await page.waitForFunction(()=>document.fullscreenElement||!document.getElementById('screenHint').hidden,null,{timeout:4000});
    if(await page.evaluate(()=>!!document.fullscreenElement)){
     await page.tap('#airFull');
     await page.waitForFunction(()=>!document.fullscreenElement)
    }
    await page.tap('#airBack');
    await page.tap('#list .choice:nth-child(2)');
    assert.equal(await page.getAttribute('#list .choice:nth-child(2)','aria-pressed'),'true')
   }else{
    await page.tap('#chooseArrows');
    await page.waitForSelector('#introGuide[open].briefing');
    await page.tap('#introNext');
    await page.tap('#home');await page.tap('#confirmOK')
   }
   await page.waitForSelector('#menu')
  }
  assert.deepEqual(errors,[]);
  console.log('Mobile interruption, flight, bike change and tutorial entry passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
