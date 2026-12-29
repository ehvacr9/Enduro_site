// Chrome Web Audio, isolated tyre bus. Optional WAV contains identical manoeuvres on four surfaces.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function render({code,preview}){
 const make=new Function('audio','master','p','model','nearest','surfaceAt','sectionAt','branchSoil','wx','roadID','b','scrubFilter','scrubGain',code);
 const raw=[],rows=[],hz=16000;
 const rms=(data,start,end)=>{
  let energy=0;
  for(let j=Math.round(start*hz);j<Math.round(end*hz);j++)energy+=data[j]**2;
  return Math.sqrt(energy/((end-start)*hz))
 };
 for(const [surface,id] of [['asphalt',6],['clay',0],['gravel',1],['mud',2]]){
  const row={surface};rows.push(row);
  const cases=['ride','slow','fast','straight','corner','brake','skid','spin','air','wet','120Hz','stop'];
  for(const test of cases){
   const sample=test==='ride',duration=sample?5:.85;
   const audio=new OfflineAudioContext(1,hz*duration,hz),master=audio.destination;
   const filter=audio.createBiquadFilter(),gain=audio.createGain(),noise=audio.createBufferSource();
   filter.type='bandpass';filter.Q.value=1.1;gain.gain.value=0;
   noise.buffer=audio.createBuffer(1,hz*2,hz);
   let seed=341;
   const air=noise.buffer.getChannelData(0);
   for(let j=0;j<air.length;j++)air[j]=((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1;
   noise.connect(filter).connect(gain).connect(master);noise.loop=true;noise.start();
   const p={x:0,z:0,s:1,heading:0,surface:id===6?0:id,turnStroke:0,turnFlex:0,turnRub:0,walk:{speed:0},
    fHub:{load:1,gap:0},rHub:{load:1,gap:0},v:8,braking:0,brakeSlip:0,spinSpeed:0,spinLoss:0,
    scrub:0,slip:0,lean:0,depth:0,brush:0,lift:0};
   const wet=test==='wet';
   const {steeringNoise,steeringContact}=make(audio,master,p,{l:.68,rearR:.34},()=>({s:1}),
    ()=>p.surface,()=>id===6?1:0,{road:1},{film:wet?.7:0,mire:wet?1:0},()=>3,{movingMass:214},filter,gain);
   const create=audio.createBufferSource.bind(audio);
   let sources=0;
   audio.createBufferSource=()=>{sources++;return create()};
   if(test==='slow')p.v=1.6;
   if(test==='fast')p.v=17;
   if(test==='corner'){p.lean=.5;p.scrub=.09}
   if(test==='brake'){p.braking=.8;p.brakeSlip=.055}
   if(test==='skid'){p.braking=1;p.brakeSlip=.35;p.scrub=.55;p.slip=.19}
   if(test==='spin'){p.v=0;p.spinSpeed=5;p.spinLoss=.95}
   if(test==='air')p.air=true;
   const ramp=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
   for(let n=0;n<(sample?540:60);n++){
    const t=n/120;
    let rate=0;
    if(sample){
     // Static turn → straighten and start → accelerate → lean → rear spin → brake to rest.
     rate=t<.09?0:t<.47?1.5:t<.58?0:t<1.03?-1.27:0;
     p.v=12*ramp(t,.57,2.1)*(1-ramp(t,3.45,4.38));
     p.lean=.5*Math.sin(Math.PI*ramp(t,2,2.86));
     p.spinSpeed=6*Math.sin(Math.PI*ramp(t,2.9,3.44));
     p.spinLoss=p.spinSpeed/Math.max(1.4,p.v+p.spinSpeed);
     p.braking=ramp(t,3.47,3.8);
     p.brakeSlip=.32*Math.sin(Math.PI*ramp(t,3.55,4.26));
     p.scrub=.15*p.lean+.4*p.spinLoss+p.brakeSlip
    }
    if(test==='stop'&&n>=23)p.v=0;
    steeringContact(rate/120,1/120);
    if(test==='120Hz'||!(n%2)){
     steeringNoise.tick(t);steeringNoise.roll(t)
    }
   }
   const data=(await audio.startRendering()).getChannelData(0);
   row[test]=rms(data,.09,.49);
   row.peak=Math.max(row.peak||0,data.reduce((m,x)=>Math.max(m,Math.abs(x)),0));
   row.voices=Math.max(row.voices||0,sources);
   row.tail=Math.max(row.tail||0,rms(data,duration-.04,duration));
   if(sample){
    if(preview)for(const v of data)raw.push(Math.round(32767*Math.min(1,Math.max(-1,v*2.6))));
    row.handoff=Math.min(...Array.from({length:14},(_,i)=>rms(data,.62+i*.045,.665+i*.045)))
   }
  }
 }
 return {rows,raw}
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  const code=fs.readFileSync('src/math.js','utf8').split('\n').slice(0,3).join('\n')+'\nfunction soilMire('+fs.readFileSync('src/terrain.js','utf8').split('function soilMire(')[1].split('function trailForces(')[0]+'\nfunction steeringContact('+fs.readFileSync('src/physics.js','utf8').split('function steeringContact(')[1].split('function simulate(')[0]+'\nconst steeringNoise='+fs.readFileSync('src/audio.js','utf8').split('const steeringNoise=')[1].split('function soundTick(')[0]+';return {steeringNoise,steeringContact}';
  const {rows,raw}=await page.evaluate(render,{code,preview:!!process.argv[2]});
  console.table(rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(5):v]))));
  for(const r of rows){
   assert.ok(r.peak<.38&&r.voices<=4&&r.tail<.0002&&r.air===0,r.surface+' headroom and silence');
   assert.ok(r.fast>r.slow&&r.handoff>.0015&&r.spin>.003,r.surface+' speed and handoff');
   assert.ok(r.skid>r.brake&&r.brake>r.straight&&r.corner>r.straight,r.surface+' braking and cornering');
   assert.ok(Math.abs(r['120Hz']/r.straight-1)<.06,r.surface+' frame rate');
  }
  if(process.argv[2]){
   const data=Buffer.from(Int16Array.from(raw).buffer),h=Buffer.alloc(44);
   h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVEfmt ',8);
   h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(16000,24);
   h.writeUInt32LE(32000,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);
   h.write('data',36);h.writeUInt32LE(data.length,40);
   fs.writeFileSync(process.argv[2],Buffer.concat([h,data]))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
