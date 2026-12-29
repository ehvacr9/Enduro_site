const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const {createBoard}=await import('./leaderboard/fixture.mjs');
  const {send}=createBoard(),errors=[];
  const site='https://entry.invalid';
  const code=fs.readFileSync('dist/game.js','utf8')
    .replace(/location\.origin==='https:\/\/guanghua-enduro(?:-beta)?\.fairaura1\.chatgpt\.site'/,'true')
    .replace('function sendEngine(state){',`function sendEngine(state){
     if(state.s&&(!garageReady||!$('loader').hidden))throw Error('Engine started while loading');
     if(state.s?.code==='CRF'&&++idleStarts===1&&window.loseIdle)return;`)
    .replace('thumbnails();choose(0);',`
     let idleStarts=0;
     const meter=audio.createAnalyser(),samples=new Float32Array(meter.fftSize);
     soundOutput.gate.connect(meter);
     window.riderInfo=()=>{
      meter.getFloatTimeDomainData(samples);
      return {name:standings.displayName(),warm:demoCache.size,garageReady,idleStarts,bike:b.code,
       peak:Math.max(...samples.map(Math.abs)),volume:master.gain.value}
     };thumbnails();choose(0);`);
  async function hearIdle(page,count){
   // Autoplay begins after the garage is ready, with no form submission.
   await page.waitForFunction(()=>riderInfo().garageReady);
   await page.waitForFunction(()=>riderInfo().peak>.001,null,{timeout:6000});
   await page.waitForTimeout(750);
   const {bike,idleStarts,peak}=await page.evaluate(()=>riderInfo());
   assert.equal(bike,'CRF');assert.equal(idleStarts,count);assert.ok(peak>.001);
   console.log('CRF300L idle, setups',idleStarts,'output peak',peak.toFixed(3))
  }
  async function open(lose=false){
   const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
   await page.addInitScript(lose=>{
    window.loseIdle=lose;
    window.inputs=0;
    for(const event of ['pointerdown','keydown','click'])addEventListener(event,e=>{if(e.isTrusted)inputs++},true)
   },lose);
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(95000);
   await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.pathname.startsWith('/v1/')){
     const result=await send(url.pathname.slice(4)+url.search,JSON.parse(req.postData()||'null'));
     return route.fulfill({status:result.status,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:await result.text()})
    }
    if(url.origin!==site)return route.abort();
    if(url.pathname==='/game.js')return route.fulfill({contentType:'text/javascript',body:code});
    return route.fulfill({path:'dist'+url.pathname})
   });
   await page.goto(site+'/index.html');
   await page.waitForSelector('#introSkip');
   assert.equal(await page.locator('#riderEntry,#entryName').count(),0);
   assert.deepEqual(await page.evaluate(()=>[riderInfo().name,localStorage.getItem('ghk/display-name'),localStorage.getItem('ghk/room-alias-v1/local'),localStorage.getItem('ghk/rider-v1')]),['',null,null,null]);
   return page
  }
  const p=await open();
  await p.waitForFunction(()=>riderInfo().warm>=3,null,{timeout:12000});
  await hearIdle(p,1);
  assert.deepEqual(await p.evaluate(()=>[riderInfo().garageReady,inputs,document.getElementById('menu').inert]),[true,0,false]);
  assert.equal(await p.getAttribute('#introSound','aria-pressed'),'true');
  await p.tap('#introSkip');await p.tap('#profileOpen');
  assert.equal(await p.inputValue('#profileName'),'');
  const alias=await p.inputValue('#profileAlias');
  assert.match(alias,/^林道客\d{4}$/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('ghk/room-alias-v1/local')),alias);
  await p.fill('#profileName','---');await p.tap('#profileSave');
  assert.match(await p.innerText('#profileFeedback'),/名稱限/);
  await p.fill('#profileName','山徑 7');await p.tap('#profileRegister');await p.tap('#confirmCancel');
  assert.equal(await p.inputValue('#profileName'),'山徑 7');
  assert.equal(await p.evaluate(()=>localStorage.getItem('ghk/rider-v1')),null);
  await p.tap('#profileRegister');await p.tap('#confirmOK');
  await p.waitForFunction(()=>riderInfo().name==='山徑 7');
  assert.equal(await p.inputValue('#profileAlias'),alias);
  await hearIdle(p,1);
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('ghk/rider-v1')));
  assert.equal(saved.name,'山徑 7');
  await p.reload();await p.waitForSelector('#introSkip');
  assert.equal(await p.locator('#riderEntry').count(),0);
  await hearIdle(p,1);
  assert.equal(await p.evaluate(()=>inputs),0);
  await p.tap('#introSkip');
  for(const [width,height] of [[844,390],[390,844],[667,375]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(200);

   if(width===390){
    await p.waitForSelector('#turnPrompt[open]');
    await p.setViewportSize({width:844,height:390});
    await p.waitForSelector('#turnPrompt',{state:'detached'})
   }
   await p.tap('#profileOpen');assert.equal(await p.inputValue('#profileName'),saved.name);
   assert.equal(await p.inputValue('#profileAlias'),alias);
   await p.tap('#profileName');assert.equal(await p.locator('#namePad').count(),0);
   await p.fill('#profileName','騎A');assert.equal(await p.evaluate(()=>riderInfo().name),saved.name);
   await p.tap('#profileSync');
   assert.equal(await p.getAttribute('#privateCode','type'),'password');
   await p.tap('#revealCode');assert.ok(await p.inputValue('#privateCode')===saved.code);
   await p.tap('#profileEdit');assert.equal(await p.inputValue('#privateCode'),'');
   await p.tap('#close');await p.tap('#ranks');
   assert.equal(await p.locator('#board input[type=password],#board #restoreForm,#board #profileSave').count(),0);
   await p.tap('#close')
  }
  await p.close();
  // A lost setup must recover before a returning rider touches the page.
  const q=await open(true);
  await hearIdle(q,2);
  assert.equal(await q.evaluate(()=>inputs),0);
  await q.tap('#introSkip');await q.tap('#profileOpen');
  const secondAlias=await q.inputValue('#profileAlias');
  assert.match(secondAlias,/^林道客\d{4}$/);
  await q.tap('#profileSync');
  await q.fill('#restoreCode','100');await q.tap('#restoreForm button');
  assert.match(await q.innerText('#profileFeedback'),/32/);
  await q.fill('#restoreCode',saved.code);await q.tap('#restoreForm button');await q.tap('#confirmOK');
  await q.waitForFunction(()=>riderInfo().name==='山徑 7');
  await q.tap('#profileEdit');assert.equal(await q.inputValue('#profileAlias'),secondAlias);
  await hearIdle(q,2);
  assert.equal(await q.evaluate(()=>riderInfo().name),saved.name);
  assert.deepEqual(errors,[]);
  console.log('PASS: direct entry, persistent device alias, hands-free autoplay on first visit and reload, optional online profile, remembered nickname, sync code recovery on another device')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
