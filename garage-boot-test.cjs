const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const assert=require('node:assert/strict');

// 在音訊執行緒量測壓縮器輸出，首幀編譯期間主執行緒的計時器可能無法執行。
function installMeter(){
 class IdleMeter extends AudioWorkletProcessor{
  process(inputs){
   const wave=inputs[0][0];
   if(!wave)return true;
   for(let i=0;i<wave.length;i++)if(Math.abs(wave[i])>.001){
    this.port.postMessage((currentFrame+i)/sampleRate);
    return false
   }
   return true
  }
 }
 registerProcessor('idle-meter',IdleMeter)
}
function instrument(code){
 const meter=';('+installMeter.toString()+')()';
 return code.replace('game(window.THREE);','window.probe={contexts:0,starts:[]};game(window.THREE);')
  .replace('audio=new (window.AudioContext','probe.contexts++;probe.open=performance.now();audio=new (window.AudioContext')
  .replace('master.connect(limit)','window.idleBus=limit;master.connect(limit)')
  .replace('new Blob([source],','new Blob([source+'+JSON.stringify(meter)+'],')
  .replace("engineNode=new AudioWorkletNode(audio,'gh-engine'",`
   const meter=new AudioWorkletNode(audio,'idle-meter',{numberOfOutputs:0});
   meter.port.onmessage=e=>{probe.sample=e.data};
   idleBus.connect(meter);
   engineNode=new AudioWorkletNode(audio,'gh-engine'`)
  .replace('function sendEngine(state){',`function sendEngine(state){
   if(state.s)probe.starts.push({at:performance.now(),code:state.s.code,rpm:state.rpm});`)
  .replace('thumbnails();choose(0);',`
   window.readIdle=()=>({...probe,state:audio?.state,node:engineNode?.constructor.name,code:b.code,idle:b.idle});
   probe.models=performance.now();thumbnails();choose(0);`)
  .replace('function openFirstGarage(){','function openFirstGarage(){probe.ready=performance.now();probe.clock=audio?.currentTime||0;')
  .replace('displayGarage(h);lastAz=',`
   probe.paint??=performance.now();displayGarage(h);probe.painted??=performance.now();lastAz=`)
}
const code=instrument(readFileSync('dist/game.js','utf8'))
 .replace('await audio.audioWorklet.addModule(uri);','if(window.slowModule)await new Promise(resolve=>window.releaseModule=resolve);await audio.audioWorklet.addModule(uri);');
const server=createServer((req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:index\.html|styles\.css|game\.js|three\.min\.js|previews\/\d+\.webp)$/.test(file)){
  res.writeHead(404);res.end();return
 }
 res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','webp':'image/webp','html':'text/html'})[file.split('.').pop()]);
 res.end(file==='/game.js'?code:readFileSync('dist'+file))
});
async function run(blocked){
 const policy=blocked?'document-user-activation-required':'no-user-gesture-required';
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy='+policy]});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:730}});
  page.setDefaultTimeout(45000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
  await page.waitForSelector('#introGuide[open]');
  const read=()=>page.evaluate(()=>readIdle());
  const before=await read();
  assert.equal(before.node,'AudioWorkletNode');
  assert.ok(before.open<before.models);
  assert.equal(before.starts.length,1);
  assert.equal(before.starts[0].code,before.code);
  assert.equal(before.starts[0].rpm,before.idle);
  assert.ok(before.starts[0].at<=before.paint,'idle command must precede first draw');
  if(blocked){
   assert.equal(before.state,'suspended');
   assert.equal(before.sample,undefined);
   await page.click('#introSkip')
  }
  await page.waitForFunction(()=>probe.sample>0);
  const after=await read(),delay=Math.round((after.sample-after.clock)*1000);
  console.log(policy,{submit:Math.round(after.starts[0].at-after.ready),signalMs:delay,drawMs:Math.round(after.painted-after.paint)});
  assert.equal(after.state,'running');
  assert.ok(delay<180,'audio clock time to first waveform');
  assert.equal(after.contexts,1);assert.equal(after.starts.length,1);
  if(!blocked){
   await page.addInitScript(()=>{localStorage.clear();window.slowModule=true});
   await page.reload();
   await page.waitForSelector('#introGuide[open]',{timeout:15000});
   const pending=await read();
   assert.equal(pending.starts.length,0);
   await page.click('#introSkip');await page.click('#next');
   await page.keyboard.press('b');
   await page.evaluate(()=>releaseModule());
   await page.waitForFunction(()=>readIdle().node==='AudioWorkletNode');
   assert.equal((await read()).starts.length,0);
   await page.keyboard.press('b');
   await page.waitForFunction(()=>probe.sample>0);
   const late=await read();
   assert.notEqual(late.code,pending.code);
   assert.equal(late.starts.length,1);assert.equal(late.starts[0].code,late.code);
   assert.equal(late.contexts,1);
   console.log('Late module kept garage available and respected mute and changed bike')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{await run(false);await run(true)}finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
