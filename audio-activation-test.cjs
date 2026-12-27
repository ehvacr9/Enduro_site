// Simulate WebViews that only allow creating an AudioContext inside a user
// gesture, or stall while registering the worklet. Use the actual game mix.
const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const observeIdle=require('./idle-test-meter.cjs');

// Read the first audible sample on the audio clock. A busy renderer may
// delay observation in requestAnimationFrame without delaying actual sound.
function meter(){
 class Probe extends AudioWorkletProcessor{
  process([channels]){
   const i=channels[0]?.findIndex(v=>Math.abs(v)>.001);
   if(i>=0){this.port.postMessage(1000*(currentFrame+i)/sampleRate);return false}
   return true
  }
 }
 registerProcessor('onset',Probe)
}
function probe(){
 window.audioProbe=()=>({muted,ready:garageReady,running:audio?.state==='running',
  motor:lastMotor,buffered:!!processor,suspended:audio?.state==='suspended'});
 let meter,pcm=new Float32Array(512);
 window.listenForIdle=()=>{
  const start=window.pressed;
  requestAnimationFrame(function listen(){
   if(audio&&!meter){
    meter=audio.createAnalyser();
    meter.fftSize=pcm.length;
    soundOutput.gate.connect(meter)
   }
   if(meter)meter.getFloatTimeDomainData(pcm);
   if(pcm.some(x=>Math.abs(x)>.001)){
    window.idleDelay=Math.round(performance.now()-start);
    window.clockStart=Math.round(performance.now()-start-audio.currentTime*1000)
   }
   else requestAnimationFrame(listen)
  })
 };
 window.addEventListener('pointerdown',listenForIdle,{once:true,capture:true})
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=document-user-activation-required']});
 try{
  const entry='thumbnails();choose(0);';
  const code=fs.readFileSync('dist/game.js','utf8').replace(entry,'('+probe.toString()+')();'+entry)
   .replace("encodeURIComponent(source)", "encodeURIComponent(source+"+JSON.stringify(';('+meter.toString()+')();')+")")
   .replace(/engineNode\.onaudioprocess=e=>(processor\.render\(.*\));/, `engineNode.onaudioprocess=e=>{
     $1;
     const i=e.outputBuffer.getChannelData(0).findIndex(v=>Math.abs(v)>.001);
     if(i>=0)window.firstSound??=Math.round(1000*(e.playbackTime+i/audio.sampleRate))
    };`)
   .replace("engineNode=new AudioWorkletNode(audio,'gh-engine'",`
    const onset=new AudioWorkletNode(audio,'onset',{numberOfOutputs:0});
    onset.port.onmessage=e=>window.firstSound=Math.round(e.data);
    output.gate.connect(onset);
    engineNode=new AudioWorkletNode(audio,'gh-engine'`);
  for(const mobile of [true,false]){
   const errors=[];
   const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:844,height:390}}:{viewport:{width:1200,height:720}});
   page.setDefaultTimeout(75000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
   await page.addInitScript(mobile=>{
    window.attempts=window.created=0;
    addEventListener('pointerdown',()=>window.pressed=performance.now(),{capture:true,once:true});
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
     return window.pressed?play.call(this):Promise.reject(new DOMException('gesture required','NotAllowedError'))
    };
    window.AudioContext=class extends AudioContext{
     constructor(...args){
      attempts++;
      if(!window.pressed)throw new DOMException('gesture required','NotAllowedError');
      super(...args);created++;window.opened=Math.round(performance.now()-window.pressed);
      if(!mobile)Object.defineProperty(this,'audioWorklet',{value:{addModule:()=>new Promise(()=>{})}})
     }
    }
   },mobile);
   await page.goto(pathToFileURL('dist/index.html').href);
   await page.waitForSelector('#introSkip');
   await page.evaluate(observeIdle);
   const press=selector=>mobile?page.tap(selector):page.click(selector);
   assert.deepEqual(await page.evaluate(()=>[attempts>=2,created,audioProbe().muted]),[true,0,false]);
   assert.equal(await page.getAttribute('#menu .sound','aria-pressed'),'true');
   assert.equal(await page.getAttribute('#introSound','aria-label'),'關閉聲音');
   await press('#introNext');
   await page.waitForFunction(()=>window.idleDelay!=null,null,{timeout:4000});
   await page.waitForFunction(()=>window.firstSound!=null,null,{timeout:3000});
   await page.waitForFunction(()=>idleTiming.wave!=null&&idleTiming.end!=null,null,{timeout:4000});
   const media=await page.evaluate(()=>idleTiming);
   assert.equal(media.plays,1);
   const state=await page.evaluate(()=>({...audioProbe(),created,idleDelay,opened,clockStart,firstSound:window.firstSound}));
   assert.ok(state.ready&&state.running&&!state.muted&&state.motor==='CRF');
   assert.equal(state.created,1);assert.equal(state.buffered,!mobile);
   assert.ok(Number.isFinite(state.opened));
   assert.ok(media.wave>=0&&media.wave<state.idleDelay,'media should lead the live synth');
   console.log(mobile?'Phone gesture':'Desktop gesture + stalled worklet',
    {firstMediaMs:media.wave,contextMs:state.opened,estimatedClockStartMs:state.clockStart,
     synthClockMs:state.firstSound,liveMixMs:state.idleDelay,nativeEndMs:media.end});
   await press('#introSkip');
   await press('#menu .sound');
   await page.waitForFunction(()=>audioProbe().muted&&audioProbe().suspended);
   await press('#next');
   assert.ok(await page.evaluate(()=>audioProbe().muted&&audioProbe().suspended));
   await press('#menu .sound');
   await page.waitForFunction(()=>audioProbe().running&&!audioProbe().muted);
   assert.deepEqual(await page.evaluate(()=>[created,idleTiming.plays]),[1,1]);
   if(mobile){
    // Muting before the first successful playback must not wake a second audio path.
    await page.reload();await page.waitForSelector('#introSkip');
    await press('#introSound');await press('#introSkip');
    assert.equal(await page.getAttribute('#menu .sound','aria-pressed'),'false');
    assert.deepEqual(await page.evaluate(()=>[created,audioProbe().muted,document.querySelector('#firstIdle').paused]),[0,true,true]);
    await press('#menu .sound');
    await page.waitForFunction(()=>audioProbe().running&&!audioProbe().muted);
    assert.equal(await page.evaluate(()=>created),1)
   }
   assert.deepEqual(errors,[]);
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
