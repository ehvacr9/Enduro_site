const {phoneTest,assert}=require('./mobile-test-phone.cjs');
const fs=require('node:fs');

function probe(){
 window.statusAtRest=()=>({mode,turn:p.forkTurn,rub:p.turnRub,speed:p.v,pending:p.ignitionPending,muted});
 window.meterTyre=()=>{
  const meter=audio.createAnalyser(),data=new Float32Array(4096),create=audio.createBufferSource.bind(audio);
  meter.fftSize=data.length;
  let peak=0,voices=0;
  audio.createBufferSource=()=>{
   const s=create(),connect=s.connect.bind(s);
   s.connect=node=>{
    if(s.loop&&s.buffer.sampleRate===16000){
     node.connect(meter);voices++
    }
    return connect(node)
   };
   return s
  };
  setInterval(()=>{
   meter.getFloatTimeDomainData(data);
   for(const value of data)peak=max(peak,abs(value))
  },12);
  window.measure=()=>{
   const result={peak,voices};peak=0;return result
  }
 }
}

// Render the same signal chain against controlled front contact materials.
async function surfaceSamples(code){
 const samples=[];
 for(let i=0;i<8;i++){
  const audio=new OfflineAudioContext(1,14400,16000);
  const p={x:0,z:0,heading:0,turnRub:.78,fHub:{load:1}};
  const make=new Function('audio','master','p','model','nearest','surfaceAt','sectionAt','branchSoil','wx',
   code+';return steeringNoise');
  const noise=make(audio,audio.destination,p,{l:.68},()=>({s:1}),()=>i>=6?0:i,()=>i>=6?1:0,{road:1},{film:i===7?1:0});
  for(let n=0;n<28;n++)noise.tick(n/60);
  const data=(await audio.startRendering()).getChannelData(0);
  let energy=0,peak=0,crossings=0,tail=0;
  for(let j=0;j<data.length;j++){
   const v=data[j];
   if(j>12000)tail=Math.max(tail,Math.abs(v));
   if(j<7400){
    energy+=v*v;peak=Math.max(peak,Math.abs(v));
    if(v*data[j-1]<0)crossings++
   }
  }
  samples.push({id:i,rms:Math.sqrt(energy/7400),peak,crossings,tail})
 }
 return samples
}

phoneTest(probe,async(page,send)=>{
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');await page.tap('#introNext');
 await page.waitForFunction(()=>statusAtRest().mode==='ride'&&statusAtRest().pending);
 await page.evaluate(()=>meterTyre());
 const read=()=>page.evaluate(()=>measure());
 const hold=async key=>{
  const rect=await page.locator('[data-control="'+key+'"]').boundingBox();
  await send('Start',{id:1,x:rect.x+rect.width/2,y:rect.y+rect.height/2});
  await page.waitForFunction(()=>Math.abs(statusAtRest().turn)>.4);
  await page.waitForTimeout(120);
  return read()
 };
 for(const key of ['ArrowLeft','ArrowRight']){
  const sweep=await hold(key);
  await page.waitForFunction(()=>!statusAtRest().rub);
  await page.waitForTimeout(500);await read();await page.waitForTimeout(170);
  const lock=await read();
  await send('End');await page.waitForFunction(()=>!statusAtRest().turn);
  await page.waitForTimeout(120);
  const center=await read();
  console.log(key,{sweep,lock,center});
  assert.ok(sweep.peak>.001&&lock.peak<.0001&&center.peak>.001);
  await page.waitForTimeout(420);await read()
 }
 await page.tap('#hud .sound');
 assert.ok(await page.evaluate(()=>statusAtRest().muted));
 assert.equal((await hold('ArrowLeft')).peak,0);
 await send('End');
 const status=await page.evaluate(()=>statusAtRest());
 assert.ok(status.pending&&!status.speed);
 const script=fs.readFileSync('src/audio.js','utf8').split('const steeringNoise=')[1].split('function soundTick(')[0];
 const rows=await page.evaluate(surfaceSamples,fs.readFileSync('src/math.js','utf8').split('\n').slice(0,3).join('\n')+'\nconst steeringNoise='+script);
 console.table(rows);
 for(const r of rows)assert.ok(r.peak<.25&&r.rms>.003&&r.tail<.0001);
 assert.ok(rows[1].crossings>rows[2].crossings*1.4&&rows[5].crossings>rows[6].crossings);
 assert.ok(rows[7].rms<rows[6].rms);
 console.log('Passed stationary steering, full lock, return, mute and eight contact mixes')
}).catch(error=>{console.error(error);process.exitCode=1});
