const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');

// 只在測試頁觀察合成器的輸入和主音量之後的波形。
function inspectAudio(){
 const send=sendEngine;
 window.startupCommands=[];
 window.garageStops=[];
 window.parkEvents=[];
 window.startEvents=[];
 window.startReading=()=>{
  const {cold,spin,rise}=startPreview,spec=voiceFor(b).ignition;
  const interval=cold?spec.coldCycleMs:spec.firstCycleMs;
  const rpm=Math.round((b.oil||b.code==='GS'?60000:120000)/interval);
  return startPreviewRpm(spin-.01)===0&&startPreviewRpm(spin+.01)===rpm&&startPreviewRpm(spin+rise+.01)===b.idle
 };
 window.selectVR=()=>choose(bikes.findIndex(s=>s.code==='VR'));
 let analyser,command;
 sendEngine=data=>{
  if(!window.startupCommands.length||!garageReady)startupCommands.push({
   code:data.s?.code,rpm:data.rpm,ready:garageReady,loaderHidden:$('loader').hidden,interactive:!$('menu').inert
  });
  if(data.previewStart)startEvents.push([data.coldStart,data.layered]);
  if(data.parked||data.garageStart)parkEvents.push([data.parked?'off':'on',washBay.active,models[selected].root.position.z]);
  if(data.stalled)garageStops.push('stop');
  if(data.s&&garageStops.at(-1)==='stop'&&data.reset===false)garageStops.push('start');
  if(data.s){
   const demo=buildDemo(b);
   command={code:data.s.code,rpm:data.rpm,stage:data.track?demo.marks.findIndex((m,i)=>m-(i===demo.coast?36:i>=3?45:0)===data.offset):null};
  }
  send(data)
 };
 window.garageAudio=()=>{
  if(!audio||!command)return {};
  if(!analyser){
   analyser=audio.createAnalyser();analyser.fftSize=4096;
   master.connect(analyser)
  }
  const samples=new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(samples);
  return {state:audio.state,code:b.code,idle:b.idle,meter:models[selected].instruments.last.split('/')[2],
   command,peak:Math.max(...samples),gain:master.gain.value}
 };
 window.suspendGarage=()=>audio.suspend()
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:700}});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
   '('+inspectAudio.toString()+')();thumbnails();choose(0);');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#introSkip');
  const state=()=>page.evaluate(()=>garageAudio());
  async function idling(){
   await page.waitForFunction(()=>{
    const s=garageAudio();
    return s.state==='running'&&s.command.stage===null&&s.peak>.001&&Math.abs(s.gain-.53)<.01
   });
   const s=await state();
   assert.equal(s.command.code,s.code);
   assert.equal(s.command.rpm,s.idle);
   assert.equal(Number(s.meter),s.idle);
   return s.code
  }
  const quiet=()=>page.waitForFunction(()=>{
   const s=garageAudio();
   return s.state==='running'&&s.gain<.00001&&s.peak<.00001
  },null,{timeout:5000});
  const first=await idling();
  assert.deepEqual(await page.evaluate(()=>startupCommands),[{code:'CRF',rpm:1450,ready:true,loaderHidden:true,interactive:true}]);
  await page.click('#introSkip');
  console.log('Passed automatic idle only after garage is visible');
  await page.click('#wash');
  await page.waitForSelector('#washConfirm:enabled');
  await page.waitForFunction(()=>garageAudio().peak<.00001);
  assert.ok((await state()).gain>.2,'washing keeps equipment audio available');
  await page.keyboard.press('b');await page.waitForFunction(()=>garageAudio().state==='suspended');
  await page.keyboard.press('b');await page.waitForFunction(()=>garageAudio().state==='running');
  await page.waitForTimeout(480);
  assert.ok((await state()).peak<.00001);
  await page.click('#washExit');
  await page.waitForSelector('#start');await idling();
  assert.deepEqual(await page.evaluate(()=>garageStops),['stop','start']);
  assert.deepEqual(await page.evaluate(()=>parkEvents),[['off',true,0],['on',true,0]]);
  // 進場未停妥便返回，不應送出多餘的熄火、起動命令。
  await page.evaluate(()=>{document.querySelector('#wash').click();document.querySelector('#washExit').click()});
  await page.waitForSelector('#start');await idling();
  assert.deepEqual(await page.evaluate(()=>garageStops),['stop','start']);
  console.log('Passed garage stop at rest, wash silence, mute, departure ignition and early exit');
  await page.evaluate(()=>suspendGarage());
  await page.click('#next');
  assert.notEqual(await idling(),first);
  await page.click('#audition');
  assert.equal((await state()).command.stage,1);
  await page.click('#audition');await idling();
  await page.click('#dynoButton');await quiet();
  await page.click('#fullDemo');assert.equal((await state()).command.stage,1);
  await page.click('#listen0');assert.equal((await state()).command.stage,0);
  // 八或九個分段鍵及所有升檔落點須留在面板內。
  async function checkPanel(gears){
   await page.locator('#voiceNotes').evaluate(el=>el.open=true);
   assert.equal(await page.locator('.listenBar button').count(),gears+3);
   assert.equal(await page.locator('.soundData b').count(),gears-1);
   for(const width of [360,480,1024]){
    await page.setViewportSize({width,height:700});
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.listenBar,.soundData,.listenBar button')]
     .every(el=>el.scrollWidth<=el.clientWidth+1)),gears+' speed at '+width)
   }
  }
  await checkPanel(5);
  // YZ 的收油和 CRF 的六檔同為索引 7。換車時須保留意圖。
  await page.click('#reportPrev');
  await checkPanel(6);
  assert.equal(await page.innerText('#listen7'),'六檔');
  await page.click('#listen7');assert.equal((await state()).command.stage,7);
  await page.click('#reportNext');assert.equal((await state()).command.stage,6);
  assert.equal(await page.innerText('#listen6'),'五檔');
  await page.click('#reportPrev');assert.equal((await state()).command.stage,7);
  await page.click('#reportNext');await page.click('#listen7');
  assert.equal((await state()).command.stage,7);
  await page.click('#reportPrev');assert.equal((await state()).command.stage,8);
  await page.click('#reportNext');
  await page.keyboard.press('Escape');await idling();
  await page.keyboard.press('b');
  await page.waitForFunction(()=>garageAudio().state==='suspended');
  await page.click('#prev');assert.equal((await state()).state,'suspended');
  await page.keyboard.press('b');assert.equal(await idling(),first);
  await page.click('#routeSelect');await page.click('#twForest');
  await page.waitForFunction(()=>garageAudio().peak<.00001);
  assert.equal((await state()).state,'running','short route selection should keep the silent clock warm');
  await page.waitForFunction(()=>garageAudio().state==='suspended');
  await page.click('#lockRoute');await idling();
  await page.click('#lightsOpen');
  await page.waitForFunction(()=>garageAudio().gain<.1);
  await page.click('#lightsOpen');await idling();
  await page.click('#audition');
  await page.waitForSelector('#audition .icon-play',{timeout:60000});
  await idling();assert.deepEqual(errors,[]);
  console.log('Passed garage idle waveform, wake, bike changes, mute, route selection, lamps, throttle blips and return to idle');
  // VR150H 比較試聽共用實際引擎，停止後不可繼續帶轉或跳入補油。
  await page.evaluate(()=>selectVR());await idling();
  await page.click('#dynoButton');
  for(const width of [360,1024]){
   await page.setViewportSize({width,height:700});
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.startCompare,.startCompare button')]
    .every(el=>el.scrollWidth<=el.clientWidth+1)),'VR starter comparison width '+width)
  }
  await quiet();await page.click('#coldStart');
  await page.waitForSelector('#coldStart[aria-pressed=true]');
  await page.waitForFunction(()=>garageAudio().peak>.001);
  await page.waitForFunction(()=>document.getElementById('soundReading').textContent.startsWith('怠速'));
  await page.waitForSelector('#coldStart[aria-pressed=false]');
  await quiet();
  await page.click('#warmStart');await page.waitForSelector('#warmStart[aria-pressed=true]');
  await page.click('#warmStart');await quiet();
  assert.deepEqual(await page.evaluate(()=>startEvents),[[true,true],[false,true]]);
  await page.click('#coldStart');await page.click('#reportNext');
  await quiet();
  assert.equal(await page.locator('.startCompare [aria-pressed=true]').count(),0);
  assert.equal(await page.evaluate(()=>startEvents.length),3);
  const tested=new Set();
  for(let i=0;i<19;i++){
   const {code}=await state();
   if(!await page.locator('#voiceNotes').evaluate(el=>el.open))await page.click('#voiceNotes summary');
   const reference=page.locator('#soundPanel .testLinks a').first();
   assert.match(await reference.getAttribute('href'),/^https:\/\/www\.youtube\.com\/watch\?v=/,code);
   if(code==='TE300'){
    assert.match(await reference.innerText(),/2024 Pro 冷車/);
    assert.ok(await page.locator('#soundPanel a[href*="dA6jYvKE0BY"][href*="2473s"]').count())
   }
   const kick=['XR','YZ125','DT125'].includes(code);
   assert.equal(await page.locator('.startCompare span').textContent(),kick?'腳發試聽':'電發試聽',code);
   for(const button of ['#coldStart','#warmStart']){
    await page.click(button);await page.waitForSelector(button+'[aria-pressed=true]');
    assert.ok(await page.evaluate(()=>startReading()),code+' pickup display');
   }
   assert.deepEqual(await page.evaluate(()=>startEvents.slice(-2)),[[true,true],[false,true]],code);
   tested.add(code);
   await page.click('#reportNext');
   await quiet();
   assert.equal(await page.locator('.startCompare [aria-pressed=true]').count(),0);
  }
  await page.click('#close');await idling();
  assert.equal(tested.size,19);assert.deepEqual(errors,[]);
  console.log('Passed 19 cold/warm comparisons, starter layers, quiet report, garage idle restoration, cancellation and bike changes');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
