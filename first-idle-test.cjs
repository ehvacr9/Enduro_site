// Run the built garage with one real tap and inject failures at the WebView boundary.
// No device or microphone capture. Measure the game's output and the decoded WAV.
const {chromium,devices}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const observeIdle=require('./idle-test-meter.cjs');
function simulate(trial){
 localStorage.setItem('ghk/display-name','山林');
 const log=window.log={taps:0,created:0,restores:0,commands:0};
 let pressed=0,frozen=trial==='frozen';
 addEventListener('pointerdown',()=>{pressed=performance.now();log.taps++},true);
 addEventListener('touchend',()=>{log.release??=Math.round(performance.now()-pressed)},true);
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){
  if(!pressed)return Promise.reject(new DOMException('gesture required','NotAllowedError'));
  if(this.id==='firstIdle')log.play??=Math.round(performance.now()-pressed);
  return play.call(this)
 };
 window.AudioContext=class extends AudioContext{
  constructor(opts){super(opts);log.created++;super.suspend()}
  get state(){return frozen?'running':super.state}
  get currentTime(){return frozen ? .12 : super.currentTime}
  suspend(){
   if(frozen){log.restores++;frozen=false}
   return super.suspend()
  }
  resume(){
   if(!pressed&&!log.restores||frozen)return Promise.resolve();
   if(trial==='late'&&performance.now()<pressed+5100){
    return this.waiting??=new Promise(resolve=>setTimeout(()=>resolve(super.resume()),5100))
   }
   return super.resume()
  }
  addEventListener(name,fn,...opts){
   if(name!=='statechange'||trial!=='no-event')super.addEventListener(name,fn,...opts)
  }
 };
 if(trial==='media-stall'){
  HTMLMediaElement.prototype.play=()=>pressed?new Promise(()=>{}):Promise.reject(new DOMException('gesture required','NotAllowedError'))
 }
 if(trial==='no-event'){
  HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Media blocked','NotAllowedError'))
 }
 window.AudioWorkletNode=class extends AudioWorkletNode{
  constructor(context,name,opts){
   super(context,name,opts);
   if(name!=='gh-engine')return;
   const send=this.port.postMessage.bind(this.port);
   this.port.postMessage=message=>{
    if(message.s?.code==='CRF'){
     log.commands++;
     if(trial==='silent'||trial==='dropped'&&log.commands===1)return
    }
    send(message)
   }
  }
 }
}
function readout(){
 const meter=audio.createAnalyser(),pcm=new Float32Array(meter.fftSize);
 soundOutput.gate.connect(meter);
 window.sample=()=>{
  meter.getFloatTimeDomainData(pcm);
  return {...log,bike:b.code,live:Math.max(...pcm.map(Math.abs))>.001,ready:garageReady,
   active:idleAttack.active,buffered:!!processor,playing:!$('firstIdle').paused,
   clock:audio.currentTime,level:master.gain.value,media:window.idleTiming?.wave,firstPlay:window.idleTiming?.playing}
 }
}
(async()=>{
 const phone=devices['iPhone 13'],url='https://crf.invalid/';
 const game=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);','('+readout.toString()+')();thumbnails();choose(0);');
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const selected=process.argv.slice(2);
  for(const trial of selected.length?selected:['frozen','no-event','dropped','silent','media-stall','late','leave']){
   const page=await browser.newPage({...phone,viewport:{width:844,height:390},userAgent:phone.userAgent+' Line/15.0.0'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(simulate,trial);
   await page.route('https://**/*',route=>{
    const path=route.request().url();
    if(!path.startsWith(url))return route.abort();
    const file=new URL(path).pathname;
    if(file==='/game.js')return route.fulfill({contentType:'text/javascript',body:game});
    return route.fulfill({path:'dist'+file})
   });
   await page.goto(url+'index.html');
   await page.waitForSelector('#introSkip',{timeout:90000});
   await page.evaluate(observeIdle);
   if(trial!=='frozen')assert.deepEqual(await page.evaluate(()=>[sample().live,sample().playing,sample().taps]),[false,false,0]);
   if(trial!=='frozen')await page.tap('#introSound');
   if(trial==='leave'){
    await page.waitForFunction(()=>sample().media>=0&&sample().active,null,{timeout:2600});
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    await page.waitForTimeout(560);
    assert.deepEqual(await page.evaluate(()=>[sample().live,sample().active,sample().playing]),[false,false,false]);
    assert.deepEqual(errors,[]);
    console.log('Page hidden during handoff, both outputs silent');
    await page.close();continue
   }
   if(trial==='late'){
    await page.waitForTimeout(4650);
    assert.ok(await page.evaluate(()=>sample().playing&&sample().active&&!sample().live))
   }
   await page.waitForFunction(()=>sample().live&&!sample().active,null,{timeout:5100}).catch(()=>{});
   await page.waitForTimeout(410);
   const result=await page.evaluate(()=>sample());
   console.log(trial,JSON.stringify(result));
   assert.deepEqual(errors,[]);
   assert.ok(result.live&&result.ready&&!result.playing&&!result.active);
   assert.equal(result.taps,trial==='frozen'?0:1);assert.equal(result.created,1);assert.equal(result.bike,'CRF');
   assert.equal(result.buffered,trial==='silent');
   if(trial==='dropped')assert.equal(result.commands,2);
   if(trial==='frozen')assert.equal(result.restores,1);
   if(!['frozen','no-event','media-stall'].includes(trial))assert.ok(result.media>=0&&result.media<350);
   await page.tap('#introSound');
   await page.waitForFunction(()=>!sample().live&&!sample().playing,null,{timeout:3000});
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
