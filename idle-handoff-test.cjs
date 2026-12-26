// Analyse only the game's own samples. The HTML media clock and Web Audio
// render clock have different origins. Project the end onto the output clock,
// then compare the two adjacent exhaust pulses, not JS event dispatch times.
const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

function probe(trial){
 // addInitScript also runs in the host's injected child frames.
 if(window.top!==window)return;
 const report=window.timing={plays:0,media:[],tail:[]};
 let start,ctx;
 const ms=()=>Math.round(performance.now()-start);
 function meter(){
  class Tap extends AudioWorkletProcessor{
   process([input]){
    const a=input[0];if(!a)return true;
    let power=0;
    for(let i=0;i<a.length;i++){
     const v=a[i],t=(currentFrame+i)/sampleRate;
     if(Math.abs(v)>.09&&!this.first){this.first=t;this.port.postMessage({first:t})}
     power+=v*v
    }
    if(this.first){
     this.sum=(this.sum||0)+power;
     this.count=(this.count||0)+a.length;
     if(this.count>=sampleRate*.66){
      this.port.postMessage({livePower:this.sum/this.count});return false
     }
    }
    return true
   }
  }
  registerProcessor('exhaust-meter',Tap)
 }
 const connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(next,...args){
  if(next===this.context.destination){
   const src='('+meter.toString()+')()';
   const url=location.protocol==='file:'?'data:text/javascript,'+encodeURIComponent(src):URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
   this.context.audioWorklet.addModule(url).then(()=>{
    const tap=new AudioWorkletNode(this.context,'exhaust-meter',{numberOfOutputs:0});
    tap.port.onmessage=e=>Object.assign(report,e.data);connect.call(this,tap)
   })
  }
  return connect.call(this,next,...args)
 };
 const RealNode=window.AudioWorkletNode;
 if(trial==='fallback')window.AudioWorkletNode=class extends RealNode{
  constructor(context,name,opts){
   if(name==='gh-engine')throw Error('Simulated unavailable engine module');
   super(context,name,opts)
  }
 };
 window.AudioContext=class extends AudioContext{
  constructor(options){
   if(trial==='cold'&&!start)throw new DOMException('touch required','NotAllowedError');
   super({...options,sampleRate:trial==='normal'?44100:48000});ctx=this;this.suspend();report.rate=this.sampleRate
  }
  resume(){
   if(!start)return Promise.resolve();
   if(trial==='late'&&ms()<1350)return this.waiting??=new Promise(resolve=>setTimeout(()=>resolve(super.resume()),1350-ms()));
   return super.resume()
  }
 };
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){
  return start?play.call(this):Promise.reject(new DOMException('touch required','NotAllowedError'))
 };
 addEventListener('pointerdown',e=>{if(e.isTrusted)start??=performance.now()},{capture:true});
 addEventListener('DOMContentLoaded',async()=>{
  const el=document.getElementById('firstIdle');
  el.onplaying=()=>report.plays++;
  el.onended=()=>{report.end=ms();report.duration=el.duration};
  const sample=setInterval(()=>{
   if(report.end)return clearInterval(sample);
   const left=el.duration-el.currentTime;
   if(!ctx||left>.26||left<.01||ctx.state!=='running')return;
   const s=ctx.getOutputTimestamp();
   if(s.contextTime>0)report.tail.push(s.contextTime+(performance.now()-s.performanceTime)/1000+left)
  },10);
  const stream=el.captureStream();
  const track=stream.getAudioTracks()[0]||await new Promise(resolve=>stream.onaddtrack=e=>resolve(e.track));
  const reader=new MediaStreamTrackProcessor({track,maxBufferSize:128}).readable.getReader();
  let elapsed=0,power=0,count=0;
  for(;;){
   const {value:f,done}=await reader.read();
   if(done)break;
   const a=new Float32Array(f.numberOfFrames);
   f.copyTo(a,{planeIndex:0,format:'f32-planar'});
   for(let i=0;i<a.length;i++){
    const t=elapsed+i/f.sampleRate;
    if(Math.abs(a[i])>.001)report.onset??=ms();
    if(Math.abs(a[i])>.09&&(!report.media.length||t-report.media.at(-1)>.055))report.media.push(t);
    // Compare eight cycles on each side, so both windows include
    // an equal number of naturally varying single-cylinder firings.
    if(t<el.duration&&t>=el.duration-.66){power+=a[i]*a[i];count++}
   }
   elapsed+=a.length/f.sampleRate;f.close();
   report.power=power/count
  }
 })
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=document-user-activation-required']});
 try{
 const phone=devices['iPhone 13'];
 const beta=process.argv.includes('--beta');
 const url=beta?'https://guanghua-enduro-beta.fairaura1.chatgpt.site/':pathToFileURL('dist/index.html').href;
 for(const trial of ['normal','cold','late','fallback']){
  const page=await browser.newPage({...phone,viewport:{width:844,height:390},userAgent:phone.userAgent+' Line/15.0.0'});
  page.setDefaultTimeout(65000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // A returning rider can start sound directly from the guide. Keep this
  // test identity local to the disposable browser context.
  if(beta)await page.addInitScript(()=>localStorage.setItem('ghk/display-name','山林'));
  await page.addInitScript(probe,trial);
  if(beta)await page.route('https://**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(url)?r.continue():r.abort());
  await page.goto(url);
  if(beta)console.log(await page.title());
  await page.waitForSelector('#introSkip');
  assert.equal(await page.evaluate(()=>document.getElementById('firstIdle').played.length),0);
  await page.tap('#introSound');
  await page.waitForFunction(()=>timing.livePower&&timing.end,null,{timeout:7500});
  const t=await page.evaluate(()=>timing);
  const tail=t.tail.slice(-5).sort((a,b)=>a-b);
  const end=tail[Math.floor(tail.length/2)];
  const gap=1000*(t.first-end+t.duration-t.media.at(-1));
  const change=10*Math.log10(t.livePower/t.power);
  console.log(trial,{rate:t.rate,firstMs:t.onset,pulses:t.media.length,intervalMs:+gap.toFixed(1),rmsDeltaDb:+change.toFixed(2)});
  assert.deepEqual(errors,[]);
  assert.equal(t.plays,1);
  assert.ok(t.onset>=0&&t.onset<200);
  assert.equal(t.media.length,24);
  // Distinguish a missed or doubled stroke from clock measurement jitter.
  assert.ok(Number.isFinite(end)&&Math.abs(gap-120000/1450)<20);
  assert.ok(Math.abs(change)<3);
  await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
