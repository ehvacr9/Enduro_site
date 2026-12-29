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
   // The name dialog can appear while the garage is still loading silently.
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
   await page.waitForSelector('#entryName');
   return page
  }
  const p=await open();
  await p.waitForFunction(()=>riderInfo().warm>=3,null,{timeout:5000});
  await hearIdle(p,1);
  assert.deepEqual(await p.evaluate(()=>[riderInfo().garageReady,inputs,document.getElementById('menu').inert]),[true,0,true]);
  assert.equal(await p.getAttribute('#entrySound','aria-pressed'),'true');
  const key=async label=>p.locator('#namePad').getByRole('button',{name:label,exact:true}).tap({timeout:4500});
  const openPad=async field=>{
   await p.tap(field);
   await p.waitForSelector('#namePad[open]',{timeout:5000});
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#namePad button:not([hidden])')].every(b=>{
    const r=b.getBoundingClientRect();
    return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.width>=30&&r.height>=36
   })));
  };
  await p.setViewportSize({width:320,height:568});await p.waitForTimeout(250);
  await openPad('#entryName');
  await key('ㄕ');await key('ㄢ');await key('山');await key('ABC');await key('7');await key('完成');
  assert.equal(await p.inputValue('#entryName'),'山7');
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(250);
  await p.tap('#entryName');assert.equal(await p.locator('#namePad').count(),0);
  await p.fill('#entryName','山徑 7');await p.check('#entryRegister');await p.tap('#entryGo');
  await p.tap('#confirmCancel');
  assert.equal(await p.inputValue('#entryName'),'山徑 7');
  assert.equal(await p.evaluate(()=>localStorage.getItem('ghk/rider-v1')),null);
  await p.tap('#entryGo');await p.tap('#confirmOK');
  await p.waitForSelector('#introSkip',{timeout:10000});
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
   await p.tap('#profileOpen');assert.equal(await p.inputValue('#profileName'),saved.name);
   if(width===390){
    await openPad('#profileName');await key('清除');await key('ㄑ');await key('ㄧ');await key('ˊ');await key('騎');
    await key('ABC');await key('大寫');await key('B');await key('退格');await key('A');await key('完成');
    assert.equal(await p.inputValue('#profileName'),'騎A');
    await openPad('#profileName');await key('清除');await key('取消');
    assert.equal(await p.inputValue('#profileName'),'騎A');
    assert.equal(await p.evaluate(()=>riderInfo().name),saved.name)
   }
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
  await q.tap('#entrySwitch');await q.fill('#entryCode','100');await q.tap('#entryGo');
  assert.ok(await q.isVisible('#welcomeError'));
  await q.fill('#entryCode',saved.code);await q.tap('#entryGo');await q.tap('#confirmOK');
  await q.waitForSelector('#introSkip',{timeout:10000});
  await hearIdle(q,2);
  assert.equal(await q.evaluate(()=>riderInfo().name),saved.name);
  assert.deepEqual(errors,[]);
  console.log('PASS: hands-free autoplay before nickname and on reload, optional online profile, remembered nickname, sync code recovery on another device')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
