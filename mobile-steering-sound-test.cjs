const {phoneTest,assert}=require('./mobile-test-phone.cjs');
const fs=require('node:fs');

function probe(){
 // Reuse the loaded game's real map and place the front axle at a test point.
 window.trailFixture=(id,p)=>{
  const point=id===6?at(span(32,.5)):id===2?at(span(1,.4)):
   id===1?at((stones[0][0]+stones[0][1])/2):at(span(1,.1));
  p.x=point.x;p.z=point.z+.68;
  return [nearest,surfaceAt,sectionAt,branchSoil]
 };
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

// Run the production contact and sound functions with repeatable front-wheel
// contacts, independent of the terrain beneath the rear axle.
async function surfaceSamples(code){
 const make=new Function('audio','master','p','model','nearest','surfaceAt','sectionAt','branchSoil','wx','roadID','b',code);
 const samples=[];
 // ID, film, mire, angular speed, load, road ID, render Hz.
 for(const [name,id,film=0,mire=0,rate=2,load=1,road=3,fps=60] of [
  ['clay',0],['gravel',1],['mud',2],['brush',3],['grass',4],['litter',5],
  ['asphalt',6],['wet asphalt',6,1,1],['wet clay',0,.7,1],['wet gravel',1,.7,1],
  ['saturated clay',0,.7,1,2,1,1],['wet mud',2,.7,1],['slow asphalt',6,0,0,.4],
  ['light asphalt',6,0,0,2,.43],['120 Hz',6,0,0,2,1,3,120],['reverse',6,0,0,-2],
  ['map road',6],['map clay',0],['map gravel',1],['map puddle',2]
 ]){
  const audio=new OfflineAudioContext(1,16000,16000);
  const p={x:0,z:0,v:0,heading:0,walk:{speed:0},turnFlex:0,turnRub:0,turnStroke:0,fHub:{load,gap:0}};
  const terrain=name.startsWith('map ')?window.trailFixture(id,p):[()=>({s:1}),()=>id===6?0:id,()=>id===6?1:0,{road:1}];
  const {steeringNoise,steeringContact}=make(audio,audio.destination,p,{l:.68},...terrain,{film,mire},()=>road,{movingMass:214});
  let voices=0,cost=0;
  const start=audio.createBufferSource.bind(audio);
  audio.createBufferSource=()=>{voices++;return start()};
  for(let n=0;n<48;n++){
   steeringContact(rate/120,1/120);
   if((n*fps)%120===0){
    const t=performance.now();
    steeringNoise.tick(n/120);
    cost+=performance.now()-t
   }
  }
  // No more frames. A dropped callback must not leave a buzzing loop.
  const data=(await audio.startRendering()).getChannelData(0);
  let energy=0,peak=0,crossings=0,tail=0;
  for(let j=0;j<data.length;j++){
   const v=data[j];
   if(j>13600)tail=Math.max(tail,Math.abs(v));
   if(j<6400){
    energy+=v*v;peak=Math.max(peak,Math.abs(v));
    if(v*data[j-1]<0)crossings++
   }
  }
  const rms=Math.sqrt(energy/6400);
  samples.push({name,rms,peak,crossings,tail,crest:peak/rms,voices,cost})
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
 const code=fs.readFileSync('src/math.js','utf8').split('\n').slice(0,3).join('\n')+
  '\nfunction soilMire('+fs.readFileSync('src/terrain.js','utf8').split('function soilMire(')[1].split('function trailForces(')[0]+
  '\nfunction steeringContact('+fs.readFileSync('src/physics.js','utf8').split('function steeringContact(')[1].split('function simulate(')[0]+
  '\nconst steeringNoise='+fs.readFileSync('src/audio.js','utf8').split('const steeringNoise=')[1].split('function soundTick(')[0]+';return {steeringNoise,steeringContact}';
 const rows=await page.evaluate(surfaceSamples,code);
 console.table(rows);
 for(const r of rows){
  assert.ok(r.peak<.32&&r.rms>.003&&r.tail<.0001,r.name);
  assert.equal(r.voices,['wet clay','wet gravel'].includes(r.name)?2:1,r.name)
 }
 const [clay,gravel,mud,,,leaves,road,wet,damp,stones,saturated,pool,slow,light,fast,reverse]=rows;
 assert.ok(gravel.crossings>mud.crossings*1.4&&leaves.crossings>road.crossings);
 assert.ok(gravel.crest>clay.crest&&clay.crossings>damp.crossings&&stones.crossings>damp.crossings);
 assert.ok(wet.rms<road.rms&&slow.rms<road.rms&&light.rms<road.rms);
 assert.equal(saturated.rms,pool.rms);
 assert.equal(reverse.rms,road.rms);
 assert.deepEqual(rows.slice(-4).map(r=>r.rms),[road,clay,gravel,mud].map(r=>r.rms));
 assert.ok(Math.abs(fast.rms/road.rms-1)<.12);
 console.log('Passed stationary steering, lock, return, mute, contact mixes and 60/120 Hz consistency');
 // The real clutch, transmission and wheel loads must also open the rolling bus.
 await page.tap('#hud .sound');
 await page.waitForFunction(()=>!statusAtRest().turn&&!statusAtRest().muted);
 await page.tap('#padStart');
 await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
 const point=async(key,id,edge)=>{
  const rect=await page.locator('[data-control="'+key+'"]').boundingBox();
  return {id,x:rect.x+rect.width/2,y:rect.y+(edge>0?11:edge<0?rect.height-10:rect.height/2)}
 };
 const clutch=await point('Space',40,-1),up=await point('ShiftLeft',2),gas=await point('ArrowUp',3,1);
 await send('Start',up,clutch);
 await page.waitForFunction(()=>document.getElementById('gear').textContent==='1');
 await send('End',up);
 const initial=await read();
 await send('Start',gas);await send('End',clutch);
 await page.waitForFunction(()=>statusAtRest().speed>1.9,null,{timeout:8000});
 await read();await page.waitForTimeout(220);
 const rolling=await read();
 assert.ok(rolling.peak>.001&&rolling.voices>=initial.voices+2,JSON.stringify(rolling));
 await send('Start',clutch);
 const braking=await point('ArrowUp',3,-1);
 await send('Move',braking);
 await page.waitForFunction(()=>statusAtRest().speed<.15,null,{timeout:6000});
 await send('End');
 await page.waitForTimeout(690);await read();await page.waitForTimeout(160);
 const stopped=await read();
 assert.ok(stopped.peak<.0001,JSON.stringify(stopped));
 console.log('Touch start and braking',rolling,stopped)
}).catch(error=>{console.error(error);process.exitCode=1});
