import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = name => readFileSync('src/'+name+'.js','utf8');
// 以半個正弦波加速、半個正弦波減速，移動固定距離後回到靜止。
const phoneLiftSensor=runInNewContext(read('math')+'\n'+read('tilt-steering').split('const tiltSteering=')[0]+'\nphoneLiftSensor');
function liftTrace(hz,duration,distance,interrupt=false,rotation='steady'){
 const sensor=phoneLiftSensor(),hits=[];
 for(let i=0;i<2*hz;i++){
  const t=i/hz-.2;
  const pulse=t>0&&t<duration?distance*2*Math.PI/duration**2*Math.sin(2*Math.PI*t/duration):0;
  const gap=interrupt&&t>=duration/2?320:0;
  const length=9.81+pulse+.06*Math.sin(17*i);
  // 已經傾斜的握姿仍能舉放。加入少量角度飄移與手震。
  const progress=Math.max(0,Math.min(1,t/duration));
  const a=.33+.08*progress+.01*Math.sin(7*i);
  const g={x:0,y:-length*Math.sin(a),z:-length*Math.cos(a)};
  const rate=rotation==='rate'?{alpha:52}:null;
  const roll=rotation==='roll'?progress*.62:a,pitch=rotation==='pitch'?progress*.62:0;
  const action=sensor.sample(length,1000*i/hz+gap,g,rate,roll,pitch);
  if(action)hits.push(action)
 }
 return hits
}
for(const hz of [15,20,30,60,120]){
 for(const direction of [-1,1])for(const seconds of [.36,.45,.6,.75,.9])for(const metres of [.12,.15]){
  assert.deepEqual(liftTrace(hz,seconds,direction*metres),[direction],'lift '+hz+' Hz '+seconds+' s '+metres+' m')
 }
 for(const axis of ['roll','pitch','rate']){
  assert.deepEqual(liftTrace(hz,.6,.15,false,axis),[],'reject rotation reported only by '+axis)
 }
 assert.deepEqual(liftTrace(hz,.6,.15,true),[],'ignore lift interrupted by a signal gap');
 assert.deepEqual(liftTrace(hz,.1,.01),[],'ignore taps');
 assert.deepEqual(liftTrace(hz,.35,-.04),[],'ignore small adjustments')
}
// 橫放手機，握持點繞手腕轉動。高度 z = L sin(a)，二階導數是轉動附帶的垂直加速度。
// 每趟 8 次左右換邊或前後移重心，測到一次指令就算誤判，即使目前已是該姿勢。
function cornerTrace(hz,seconds,pitch,landscape,sign,withRate){
 const sensor=phoneLiftSensor(),hits=[];
 const span=(pitch?18:24)*Math.PI/180,arm=pitch ? .17 : .13;
 for(let i=0;i<(seconds*8+.6)*hz;i++){
  const phase=Math.max(0,Math.min(8,(i/hz-.25)/seconds)),k=Math.floor(phase),u=phase-k;
  const dir=k%2?-1:1,theta=2*Math.PI*u;
  const a=dir*span*(2*(u-Math.sin(theta)/(2*Math.PI))-1);
  const speed=dir*span*2*(1-Math.cos(theta))/seconds;
  const accel=dir*span*4*Math.PI*Math.sin(theta)/seconds**2;
  const heightAccel=arm*(Math.cos(a)*accel-Math.sin(a)*speed**2);
  const roll=pitch?0:a,tilt=.52+(pitch?a:0);
  const length=9.81+heightAccel+.06*Math.sin(17*i),r=sign*length;
  const g={x:landscape*r*Math.cos(roll)*Math.sin(tilt),y:landscape*r*Math.sin(roll),z:r*Math.cos(roll)*Math.cos(tilt)};
  const rate=withRate?{alpha:0,beta:0,gamma:speed*180/Math.PI}:null;
  const action=sensor.sample(length,1000*i/hz,g,rate);
  if(action)hits.push(action)
 }
 return hits
}
for(const hz of [15,30,60,120])for(const seconds of [.46,.64,.84])for(const pitch of [false,true]){
 for(const landscape of [-1,1])for(const sign of [-1,1])for(const rate of [false,true]){
  assert.deepEqual(cornerTrace(hz,seconds,pitch,landscape,sign,rate),[],'unexpected posture switch during '+(pitch?'pitch':'steering'))
 }
}
// 15 Hz 的裝置在兩段動作間可能只回報一筆靜止值，第二段的起始脈衝不能被吞掉。
for(const hz of [15,30,60,120])for(const gap of [.1,.15,.2,.25,.35,.5])for(const duration of [.38,.46,.6,.8,.9]){
 const sensor=phoneLiftSensor(),hits=[];
 for(let i=0;i<4*hz;i++){
  const t=i/hz-.3,raising=t<=duration,phase=raising?t:t-duration-gap;
  const pulse=phase>0&&phase<duration ? .15*2*Math.PI/duration**2*Math.sin(2*Math.PI*phase/duration):0;
  const length=9.81+.06*Math.sin(17*i)+(raising?pulse:-pulse);
  const action=sensor.sample(length,1000*i/hz,{x:0,y:0,z:length});
  if(action)hits.push(action)
 }
 assert.deepEqual(hits,[1,-1],'lift and lower '+hz+' Hz with '+gap+' s pause')
}
console.log('Verified 100 gestures, 120 lift/lower pairs and 192 sequences of eight turns or pitch changes');
const {bikes,groups,calibrations,suspensionSpecs,suspensionTuning,advanceSuspension,dampingForce,springDeflection,voices,topo,powerLines,towerXY,hornProfile,hornProfiles,hornOptions,buildDemo,motorConfig,PressureMotor,exhaustPulse,oilHistory,equipment,beamFor,ledBeam,bulbBeam} = runInNewContext(
  // 各取樣點大量呼叫 Math，在隔離的 VM 中保留區域參照，避免反覆查詢跨環境全域物件。
  'const Math=globalThis.Math;\n'+['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/voices','exhaust','data/terrain','data/horns'].map(read).join('\n') + '\n'+read('audio').split('function startListening(')[0] +
  '\n;({bikes,groups,calibrations,suspensionSpecs,suspensionTuning,advanceSuspension,dampingForce,springDeflection,voices,topo,powerLines,towerXY,hornProfile,hornProfiles,hornOptions,buildDemo,motorConfig,PressureMotor,exhaustPulse,oilHistory,equipment,beamFor,ledBeam,bulbBeam})'
);
// 跨車款驗證所有升檔，並讓遊戲內的聲音處理器實際合成每次換檔。
const sixSpeed=new Set(['CRF','EXC','KLX','GS','YZ125','390','DT125','EC300','TE300','RALLY','SE300']);
const fleet=readFileSync('docs/fleet.md','utf8');
const validation=readFileSync('docs/validation.md','utf8');
let changes=0;
const stored=oilHistory(0,1,0,false,8),purged=oilHistory(stored,3,.85,false,.9);
assert.ok(stored>.9&&purged<.01);
assert.equal(oilHistory(stored,1,0,true,.08),stored);
let accumulated=0;
for(let i=0;i<8*80;i++)accumulated=oilHistory(accumulated,1,0,false,1/80);
assert.ok(Math.abs(stored-accumulated)<1e-10);
// 從兩次相同種子的完整輸出分離操作聲。檢查音量與時刻，包含接火後的回位聲。
function checkControl(b,rate){
 const spec=voices[b.code].ignition,c=spec.control,electric=!!spec.crank;
 const frame={s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0,reset:true,previewStart:true};
 for(const coldStart of [false,true]){
  const spin=coldStart?spec.coldMs:spec.spinMs;
  const n=Math.ceil(rate*(spin+280)/1000),base=new Float32Array(n),output=new Float32Array(n);
  for(const left of [base,output]){
   const m=new PressureMotor(rate);
   if(left===base)m.startControl=()=>0;
   m.setup({...frame,coldStart});m.render(left,new Float32Array(n))
  }
  const peak=(ms,width)=>{
   let max=0;
   for(let i=Math.floor(rate*ms/1000);i<rate*(ms+width)/1000;i++)max=Math.max(max,Math.abs(output[i]-base[i]));
   return max
  };
  const label=b.code+' '+(coldStart?'cold':'warm')+' '+rate;
  assert.ok(peak(0,10)>.04,label+' first contact');
  if(electric){
   assert.ok(!c.returnMs&&peak(spec.crank.leadMs*.77,5)>.035,label+' relay');
   assert.ok(peak(spin+c.upMs,8)>.034,label+' button release');
   assert.equal(peak(65,spin-65),0,label+' no pedal')
  }else{
   assert.ok(!c.upMs&&peak(spin*c.free,10)>.07,label+' pedal');
   assert.ok(peak(spin*.89,12)>.08,label+' lower stop');
   assert.ok(peak(spin+c.returnMs*.23,5)>.021,label+' freewheel');
   assert.ok(peak(spin+c.returnMs,10)>.055,label+' return')
  }
  // 最長的踏桿回位和房間早期反射結束後應完全相同。
  assert.equal(peak(spin+240,30),0,label+' no repeated switch')
 }
}
// 用 128 點音訊區塊比對實際首拍與穩態，避免只測參數表。
function checkStarts(b,rate){
 const spec=voices[b.code].ignition;
 const kick=['XR','YZ125','DT125'].includes(b.code);
 assert.equal(!!spec.crank,!kick,b.code);
 assert.equal(spec.meshHz===0,kick,b.code);
 for(const cold of [true,false]){
  const label=b.code+(cold?' cold ':' warm ')+rate;
  const spin=cold?spec.coldMs:spec.spinMs,first=cold?spec.coldCycleMs:spec.firstCycleMs;
  const rise=cold?spec.coldRiseMs:spec.riseMs;
  const profile=spec.transition?.[cold?'cold':'warm'];
  if(profile){
   const {rampMs,cycleMs,holdMs}=profile;
   assert.ok(first<rampMs&&rampMs<=holdMs&&holdMs<rise,label+' phase order');
   const div=b.oil||b.code==='GS'?60:120;
   const target=ms=>PressureMotor.pickupRpm(b.idle,div,spec,cold,ms/1000,rise/1000);
   assert.equal(target(0),div*1000/first,label+' first target');
   assert.equal(target((holdMs+rampMs)/2),div*1000/cycleMs,label+' middle target');
   assert.equal(target(rise),b.idle,label+' stable target');
   assert.ok(spec.transition.coldHits.every(x=>x>=.65&&x<=1.25),label+' cold pulses')
  }
  if(!kick){
   const {leadMs,cold:c,warm:w}=spec.crank;
   const peaks=cold?c:w;
   assert.ok(peaks.length>1&&peaks.every((t,i)=>t>(i?peaks[i-1]:leadMs)&&t<spin),label+' motor');
  }
  const m=new PressureMotor(rate),l=new Float32Array(128),r=new Float32Array(128),hits=[];
  const frame={s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0};
  m.setup({...frame,reset:true,previewStart:true,coldStart:cold,layered:true});
  let peak=0,drive=0;
  for(let i=0;i<rate*(spin+rise+300)/1000;i+=128){
   const count=m.fires;
   m.render(l,r);
   if(m.fires>count)hits.push(1000*i/rate);
   for(let j=0;j<128;j++)peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));
   if((i+128)*1000<spin*rate)drive=peak
  }
  assert.ok(peak<1&&drive>.01,label+' level');
  assert.ok(Math.abs(hits[0]-spin)<3,label+' first fire '+hits[0]);
  const gap=hits[1]-hits[0];
  assert.ok(Math.abs(gap-first)<Math.max(7,first*.2),label+' pickup '+gap);
  // 平台至少容納兩次完整點火，另留 20 ms 讓曲軸跟上目標。
  if(profile&&profile.holdMs-profile.rampMs>2*profile.cycleMs+20){
   const middle=hits.filter(t=>t>spin+profile.rampMs+20&&t<spin+profile.holdMs);
   const gap=(middle.at(-1)-middle[0])/(middle.length-1);
   assert.ok(Math.abs(gap-profile.cycleMs)<5,label+' middle cadence '+gap)
  }
  const idleMs=(b.oil||b.code==='GS'?60000:120000)/b.idle;
  assert.ok(Math.abs((hits.at(-1)-hits.at(-4))/3-idleMs)<6,label+' cadence');
  assert.ok(m.startAge<0&&Math.abs(m.rpm-b.idle)<2,label+' settle');
  if(b.code==='TE300'&&cold){
   // 短補油後在快怠速區間放開，不可回到剛才的抬轉段。
   m.setup({...frame,reset:true,stalled:true});
   m.update({...frame,coldStart:true});
   const advance=ms=>{for(let i=0;i<ms*rate/1000;i+=128)m.render(l,r)};
   advance(spin+240);
   assert.ok(m.rpm>b.idle*1.12,label+' cold fast idle');
   m.update({...frame,rpm:3*b.idle,throttle:1});advance(120);
   assert.ok(m.rpm>2.9*b.idle,label+' rider input');
   m.update(frame);advance(160);
   assert.ok(m.startAge>0&&Math.abs(m.rpm-b.idle)<3,label+' no second flare')
  }
 }
}
// 以 AudioWorklet 的 128 點區塊量實際點火節拍。反覆更新輸入不應重新帶轉。
function checkVRStart(b,rate){
 const block=128,l=new Float32Array(block),r=new Float32Array(block);
 const frame={s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0,helmet:false};
 for(const mode of ['ride','wash','cold','throttle','coldThrottle']){
  const cold=mode.startsWith('cold'),gas=mode.toLowerCase().includes('throttle');
  const spin=cold?504:410,energy=new Float64Array(Math.ceil(spin/5));
  const filter=1-Math.exp(-12663/rate);let mid=0;
  const motor=new PressureMotor(rate),hits=[];
  const state=gas?{...frame,rpm:b.idle*3,throttle:1}:frame;
  motor.setup({...frame,reset:true,stalled:true});
  motor.setup({...state,coldStart:cold,garageStart:mode==='wash',layered:mode==='wash'});
  for(let i=0;i<rate*2.25;i+=block){
   if(i%(block*6)===0)motor.update(state);
   const count=motor.fires;
   motor.render(l,r);
   for(let j=0;j<block&&(i+j)*1000<spin*rate;j++){
    mid+=filter*(l[j]-mid);energy[Math.floor((i+j)*200/rate)]+=(l[j]-mid)**2
   }
   if(motor.fires>count)hits.push(1000*i/rate)
  }
  assert.ok(Math.abs(hits[0]-spin)<3,'VR first firing '+mode);
  // 直接量輸出的強弱，冷車應在相同間距上多一次起伏。
  for(let t=55;t<spin;t+=94){
   const a=Math.round(t/5),peak=Math.max(...energy.slice(a-2,a+3));
   // 首峰前 40 ms 正是繼電器吸合。先分辨吸合，再比較馬達開始帶轉後的谷值。
   const before=t===55?a-6:a-8;
   if(t===55)assert.ok(energy[a-8]>4*energy[before],'VR relay precedes motor '+mode);
   assert.ok(peak>4*energy[a+8]&&peak>4*energy[before],'VR motor peak '+mode+' '+t)
  }
  const interval=hits[1]-hits[0];
  if(gas)assert.ok(interval<50,'VR throttle overrides pickup');
  else{
   assert.ok(Math.abs(interval-110)<12,'VR pickup '+mode+' '+interval);
   assert.ok((hits[6]-hits[4])/2<(cold?130:99),'VR warm settles earlier');
   if(cold)assert.ok((hits[6]-hits[4])/2>105,'VR cold pickup');
   assert.ok(Math.abs((hits.at(-1)-hits.at(-4))/3-120000/b.idle)<8,'VR stable idle')
  }
  assert.ok(Math.abs(motor.rpm-state.rpm)<2,'VR running rpm');
  // 在接近下次點火的時刻斷電。曲軸還能轉，燃燒次數不能增加。
  const count=motor.fires;
  motor.phase=.98;
  motor.update({stalled:true,rpm:0,parked:mode==='wash'});
  for(let i=0;i<rate*.4;i+=block)motor.render(l,r);
  assert.equal(motor.fires,count,'VR firing after stop '+mode);
  assert.equal(motor.popCount,0);
  assert.ok(l.every(x=>x===0)&&r.every(x=>x===0),'VR tail ended')
 }
}

// 用 5 ms 能量峰核對輸出，涵蓋剛點火和即將到下一拍時斷電的情況。
function checkVRStop(b,rate){
 const frame={s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0,helmet:false};
 for(const ms of [260,301,327,419]){
  const m=new PressureMotor(rate),cut=Math.round(ms*rate/1000);
  const l=new Float32Array(rate),r=new Float32Array(rate);
  m.setup({...frame,reset:true});m.render(l.subarray(0,cut),r.subarray(0,cut));
  const fire=m.lastFire*1000/rate,count=m.fires;
  m.update({stalled:true,rpm:0,parked:true});m.render(l.subarray(cut),r.subarray(cut));
  assert.equal(m.fires,count);
  // 和影片採相同截止頻率，低通約 256 Hz，高頻取扣除約 2 kHz 低通後的殘差。
  const bass=new Float64Array(200),treble=new Float64Array(200);
  const a=1-Math.exp(-1609/rate),c=1-Math.exp(-12663/rate);
  let low=0,mid=0;
  for(let i=0;i<rate;i++){
   const j=Math.floor(i*200/rate),z=(l[i]+r[i])*.5;
   low+=a*(z-low);mid+=c*(z-mid);
   bass[j]+=low*low;treble[j]+=(z-mid)**2
  }
  function peak(band,from,to){
   const start=Math.ceil(from/5),end=Math.ceil(to/5);
   return band.indexOf(Math.max(...band.subarray(start,end)),start)
  }
  const beat=peak(bass,fire-4,fire+40),last=peak(bass,fire+90,fire+190);
  const click=peak(treble,last*5+60,last*5+215);
  assert.ok(Math.abs((last-beat)*5-142)<=6,'VR last two low peaks');
  assert.ok(Math.abs((click-last)*5-128)<=6,'VR shutdown click timing');
  assert.ok(treble[click]>bass[click]&&treble[click]>treble[last],'VR distinct high click');
  assert.ok(l.subarray(cut+Math.round(.4*rate)).every(v=>v===0),'VR silent after parking')
 }
}

assert.equal(bikes.filter(b=>voices[b.code].ignition.transition).length,14);
for(const code of ['EXC','EC300'])assert.equal(voices[code].ignition.meshHz,voices.TE300.ignition.meshHz);
for(const b of bikes){
 const d=buildDemo(b),n=sixSpeed.has(b.code)?6:5;
 assert.equal(b.count,n,b.code);
 assert.equal(d.coast,n+2);
 assert.equal(d.marks.length,d.names.length);
 assert.equal(d.shifts.length,n-1);
 assert.equal(d.names.at(-2),n===6?'六檔':'五檔');
 assert.ok(d.tape.every(Number.isFinite));
 const ports=b.code==='GS'?2:1;
 const pulse=i=>exhaustPulse({},b,ports,...d.tape.subarray(i*6,i*6+5),0);
 const idle=pulse(0),blip=pulse(d.marks[1]+19),closed=pulse(d.marks[d.coast]+60);
 const two=['EXC','DT125','YZ125','EC300','TE300','SE300'].includes(b.code);
 assert.equal(!!b.oil,two,b.code);
 assert.equal(voices[b.code].kind==='two',two,b.code);
 assert.equal(idle.blue>0,two,b.code);
 const reopen=h=>exhaustPulse({},b,ports,2*b.idle,.7,.3,0,false,.85,h);
 const first=reopen(stored),repeat=reopen(purged);
 assert.equal(first.alpha>repeat.alpha,two,b.code+' throttle after idle');
 assert.equal(first.blue>repeat.blue,two,b.code+' tint');
 assert.ok(two?first.blue<.8&&first.alpha<.24:idle.alpha<.02&&first.alpha<.05,b.code);
 // 固定工況與喇叭來源須和逐車核對表一致，包含使用同系替代音的車款。
 const name=b.make+' '+({XR:'XR400R',VR:'VR150H','390':'390 Adventure SW'}[b.code]||b.name);
 const steadyGas=cut=>exhaustPulse({},b,ports,b.shiftAt*.8,.75,.8,0,cut,0);
 const levels=[exhaustPulse({},b,ports,b.idle,0,0,0,false,0,stored),first,steadyGas(false),steadyGas(true)];
 assert.ok(validation.includes('| '+name+' | '+levels.map(p=>(100*p.alpha).toFixed(2)).join(' | ')+' |'),b.code+' smoke table');
 const horn=hornProfile(b.code),hz=(b.idle/(two||b.code==='GS'?60:120)).toFixed(1);
 assert.ok(validation.includes('| '+name+' | '+b.idle+' | '+hz+' | ['+horn.hz+'](https://www.youtube.com/'+horn.link+')'),b.code+' sound table');
 for(const rate of [44100,48000]){
  checkStarts(b,rate);checkControl(b,rate);
  if(b.code==='VR'){checkVRStart(b,rate);checkVRStop(b,rate)}
  const m=new PressureMotor(rate),l=new Float32Array(rate/2),r=new Float32Array(l.length);
  m.setup({s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0,helmet:false,reset:true});
  m.render(l,r);
  // 以相同初始相位比較試聽帶、騎乘資料與視角切換，不包含路面及天氣混音。
  const demoMotor=new PressureMotor(rate),rideMotor=new PressureMotor(rate);
  demoMotor.setup({s:motorConfig(b),track:d.tape,reset:true});
  rideMotor.setup({s:motorConfig(b),rpm:b.idle,throttle:0,load:0,coast:0,helmet:true,reset:true});
  function compareMix(motor,stage){
   const left=new Float32Array(l.length),right=new Float32Array(r.length);
   motor.render(left,right);
   assert.ok(l.every((v,i)=>left[i]===v&&right[i]===r[i]),b.code+' '+stage+' mix '+rate)
  }
  compareMix(demoMotor,'garage');compareMix(rideMotor,'idle');
  const expected=b.idle*.5/(two||b.code==='GS'?60:120);
  assert.ok(Math.abs(m.fires-expected)<1.5,b.code+' idle cadence '+m.fires);
  const rms=a=>Math.sqrt(a.reduce((n,x)=>n+x*x,0)/a.length);
  const steady=rms(l);
  assert.ok(steady>.001&&steady<.5&&rms(r)>.001,b.code+' idle '+steady);
  m.update({rpm:b.shiftAt*.8,throttle:.75,load:.8,coast:0,helmet:false});
  m.render(l,r);
  rideMotor.update({rpm:b.shiftAt*.8,throttle:.75,load:.8,coast:0,helmet:true});
  compareMix(rideMotor,'acceleration');
  assert.ok(rms(l)>steady&&rms(r)>steady,b.code+' acceleration');
  for(const a of [l,r])assert.ok(a.every(x=>Math.abs(x)<1),b.code+' peak '+Math.max(...a.map(Math.abs)));
  // 重複送入狀態，確認不會逐幀重播。兩種輸出取樣率的帶轉時間應相同。
  const idleFrame={rpm:b.idle,throttle:0,load:.029,coast:0,helmet:true};
  const stalled={...idleFrame,rpm:0,stalled:true};
  m.update({...idleFrame,rpm:b.idle*.48});m.render(l,r);
  m.update(stalled);m.render(l,r);
  assert.ok(rms(l.subarray(0,rate*.14))>.004&&rms(r.subarray(rate*.23))===0,b.code+' stops');
  m.update(stalled);m.render(l,r);
  assert.ok(m.rpm===0&&!rms(l)&&!rms(r),b.code+' silent after stall');
  m.update(idleFrame);
  assert.equal(m.kickStart,['XR','YZ125','DT125'].includes(b.code));
  const spec=voices[b.code].ignition;
  assert.equal(m.spinTime,spec.spinMs*.001);
  const bikeName=b.code==='390'?'KTM 390 Adventure':name;
  assert.ok(validation.includes('| '+bikeName+' | '+spec.spinMs+' | '+spec.stopMs+' | '),b.code+' ignition documentation');
  const row=validation.split('\n').find(line=>line.startsWith('| ['+bikeName+'](')&&line.includes(' | '+(m.kickStart?'腳發':'電發')+' | '));
  const timings=[[spec.coldMs,spec.spinMs],[spec.coldCycleMs,spec.firstCycleMs],[spec.coldRiseMs,spec.riseMs]];
  assert.ok(row?.includes(' | '+timings.map(pair=>pair.join(' / ')).join(' | ')+' | '),b.code+' start timing documentation');
  assert.ok(spec.pickup.every(g=>g>=.65&&g<=1.25)&&spec.settleMs>60&&spec.settleMs<180);
  assert.ok(spec.bounce>0&&spec.stopMs*(1+spec.bounce)<175&&spec.releaseGain>0&&spec.releaseGain<2);
  assert.ok(spec.stopMs>30&&spec.stopMs<95&&spec.spinMs>200&&spec.spinMs<460);
  assert.ok(m.kickStart?spec.meshHz===0:spec.meshHz>500);
  assert.ok(spec.rebound>0&&spec.rebound<1&&spec.pulses>1&&spec.drag<1);
  const split=Math.floor(rate*m.spinTime);
  m.render(l.subarray(0,split),r.subarray(0,split));
  assert.ok(!m.fires&&rms(l.subarray(0,split))>.005,b.code+' cranks without firing');
  m.update(idleFrame);m.render(l.subarray(split),r.subarray(split));
  assert.ok(m.fires>0&&rms(l.subarray(split))>.005,b.code+' ignition');
  for(const a of [l,r])assert.ok(a.every(x=>Math.abs(x)<1),b.code+' restart peak');
  m.render(l,r);m.render(l.subarray(0,rate*.1),r.subarray(0,rate*.1));
  assert.ok(Math.abs(m.rpm-b.idle)<6&&m.startAge===-1,b.code+' settles to idle');
  // 洗車間從正常怠速斷電、停妥靜音，再依這台車的帶轉長度接火。
  const idleGarage={...idleFrame,s:motorConfig(b),helmet:false,load:0};
  m.setup({...idleGarage,reset:true});m.render(l,r);
  const beforePark=m.fires;
  m.update({stalled:true,rpm:0,parked:true});m.render(l,r);
  if(['TE300','RALLY','SE300'].includes(b.code)){
   assert.equal(m.fires,beforePark,b.code+' spark after power off');
   assert.ok(spec.releaseMs>0&&spec.releaseMs<spec.spinMs&&spec.pickup.length>=3)
  }
  assert.ok(m.parked&&rms(l.subarray(0,rate*.14))>.004,b.code+' parking tail');
  // 分開檢查停車後的第二響與完全靜音，不把剪接空白當作停轉。
  const gap={XR650L:154,SEROW:226,VR:128,TE300:48,RALLY:87,SE300:57}[b.code];
  if(gap){
   const t=m.parkImpact/m.parkRate+gap*.001;
   assert.equal(spec.parkGapMs,gap);
   assert.ok(rms(l.subarray(rate*t,rate*(t+.018)))>.008,b.code+' second mechanical sound');
   if(gap>100)assert.ok(rms(l.subarray(rate*(t-.038),rate*(t-.002)))<.005,b.code+' gap before second sound')
  }
  const quiet=rate*(gap>100?.45:.34);
  assert.ok(!rms(l.subarray(quiet))&&!rms(r.subarray(quiet)),b.code+' quiet in bay');
  m.setup({...idleGarage,reset:false,garageStart:true});
  m.render(l.subarray(0,split),r.subarray(0,split));
  assert.ok(m.garageStart&&!m.fires&&rms(l.subarray(0,split))>.005,b.code+' departure starter');
  m.render(l.subarray(split),r.subarray(split));
  assert.ok(m.fires>0&&rms(l.subarray(split))>.005,b.code+' garage pickup');
  for(const a of [l,r])assert.ok(a.every(x=>Math.abs(x)<1),b.code+' garage peak');
  m.render(l,r);m.render(l.subarray(0,rate*.1),r.subarray(0,rate*.1));
  assert.ok(Math.abs(m.rpm-b.idle)<6&&m.startAge===-1,b.code+' garage idle');
  m.setup({...stalled,s:motorConfig(b),reset:true});m.render(l,r);
  assert.ok(!rms(l)&&!rms(r),b.code+' no replay when sound is re-enabled')
 }
 assert.ok(b.cc>=123&&b.cc<=1254&&blip.jet>idle.jet&&blip.alpha>idle.alpha,b.code);
 assert.ok(closed.alpha<idle.alpha,b.code+' coast');
 const last=d.shifts.at(-1),row=b.gearSet.map(g=>g.toFixed(3)).join(' / ');
 assert.ok(fleet.includes('| '+row+' | '+last.label+' | '+b.shiftAt+' → '+Math.round(last.after)+' |'),b.code+' gearbox documentation');
 assert.equal(d.tape.at(-1),n);
 assert.ok(Math.abs(d.tape.at(-6)-b.idle)<1);
 for(let i=1;i<n;i++){
  const mark=d.marks[i+2],k=mark*6,shift=d.shifts[i-1];
  const cut=pulse(mark),before=pulse(mark-1),after=pulse(mark+Math.ceil(b.cut*.12));
  assert.ok(cut.alpha<before.alpha*.25&&cut.jet<before.jet&&after.alpha>cut.alpha*3,b.code+' exhaust '+i);
  assert.equal(d.tape[k-1],i);
  assert.equal(d.tape[k+5],i+1);
  assert.equal(d.tape[k+4],1);
  assert.ok(Math.abs(b.shiftAt-shift.before)<=20);
  assert.ok(Math.abs(shift.after-b.shiftAt*b.gearSet[i]/b.gearSet[i-1])<.01,b.code);
  assert.ok(d.tape[d.marks[i+3]*6-6]>shift.after,b.code);
  const sr=44100,m=new PressureMotor(sr),l=new Float32Array(Math.ceil(sr*(.1+b.cut/1000))),r=new Float32Array(l.length);
  m.setup({s:motorConfig(b),track:d.tape,offset:mark-2,reset:true});
  m.render(l,r);
  assert.equal(m.changeCount,1,b.code);
  for(const a of [l,r])assert.ok(a.every(Number.isFinite)&&a.some(x=>Math.abs(x)>.001),b.code);
  changes++;
 }
}
assert.equal(changes,87);
console.log('Verified ride and garage stalls, silent stops, cold and warm starts, firing intervals and return to idle at 44.1/48 kHz on',bikes.length,'bikes');
console.log('Verified',changes,'upshifts in sound and exhaust');
assert.ok(powerLines.length && towerXY.length);
assert.equal(topo.cm.length,topo.n*topo.m);
assert.equal(groups.length,bikes.length);
const codes=bikes.map(b=>b.code);
assert.deepEqual(Object.keys(equipment).sort(),[...codes].sort());
for(const code of codes){
 const e=equipment[code],beam=beamFor(code);
 assert.ok(['aux','bulb','led'].includes(e.type)&&e.light&&e.horn&&new URL(e.ref).protocol==='https:',code);
 assert.ok(fleet.includes(e.light+'[資料]('+e.ref+') | '+e.horn),code+' equipment documentation');
 assert.equal(beam===ledBeam,['EXC','GS','390','EC300','TE300','RALLY','SE300','YZ','YZ125'].includes(code),code);
 assert.equal(beam===bulbBeam,beam!==ledBeam,code)
}
const {signalSpecs,signalVoices,signalSample,signalGain,comfortCancel,blinkTiming,signalCancelTime}=runInNewContext(
 ['math','data/signals','signals'].map(read).join('\n')+'\n;({signalSpecs,signalVoices,signalSample,signalGain,comfortCancel,blinkTiming,signalCancelTime})'
);
const equipped=[...codes].filter(code=>!['YZ','YZ125','XR'].includes(code));
assert.deepEqual(Object.keys(signalSpecs).sort(),equipped.sort());
for(const code of equipped){
 const s=signalSpecs[code];
 assert.ok(signalVoices[s.sound]&&s.operation&&s.basis&&s.refs.length&&s.videos.length,code);
 assert.ok(s.y<0&&!!s.stroke!==!!s.tilt,code);
 for(const [,url] of s.refs)assert.equal(new URL(url).protocol,'https:');
 for(const [,url] of s.videos)assert.match(url,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s)?$/);
}
assert.equal(signalSpecs.EXC.sound,signalSpecs.EC300.sound);
for(const [code,spec] of Object.entries(signalSpecs)){
 const {period,lit}=blinkTiming(spec);
 assert.equal(period,code==='KLX'?.61:.70);
 assert.equal(lit,code==='KLX'?.40:.35);
 assert.equal(signalCancelTime(spec),period*2+lit)
}
assert.equal(signalSpecs.GS.layout,'comfort');
assert.equal(signalVoices[signalSpecs.GS.sound].pulse,0);
for(const [name,voice] of Object.entries(signalVoices)){
 assert.ok(voice.pulse>=0&&voice.pulse<=.18,name);
 const moving={v:12,throttle:.65};
 for(const pulse of [false,true]){
  const near=signalGain(voice,pulse,moving,false),far=signalGain(voice,pulse,moving,true);
  if(pulse&&!voice.pulse)assert.equal(near+far,0);
  else assert.ok(far>0&&far<near&&near<signalGain(voice,pulse,null,false),name+' perspective')
 }
 for(const sampleRate of [44100,48000]){
  const ctx={sampleRate,createBuffer:(c,n)=>{const data=new Float32Array(n);return {getChannelData:()=>data}}};
  const samples=event=>signalSample(ctx,voice,event).getChannelData(0);
  const select=samples('select'),cancel=samples('cancel');
  assert.notDeepEqual(select,cancel);
  for(const a of [select,cancel,...(voice.pulse?[samples('on'),samples('off')]:[])]){
   const peak=Math.max(...a.map(Math.abs));
   assert.ok(peak>.08&&peak<.65&&a[0]===0&&Math.abs(a.at(-1))<.0001,name)
  }
 }
}
assert.ok(!comfortCancel(29,49,15,8,false)&&comfortCancel(29,50,0,8,false));
assert.ok(!comfortCancel(65,99,0,5,false)&&comfortCancel(65,100,0,5,false));
assert.ok(comfortCancel(65,45,10,5,false)&&!comfortCancel(65,45,10,5,true));
assert.ok(!comfortCancel(101,90,0,3,false)&&comfortCancel(101,95,0,3.16,false));
assert.ok(!comfortCancel(101,95,0,3.16,true)&&comfortCancel(101,150,0,5,true));
console.log('Verified',equipped.length,'switch profiles, synthetic clicks and GS short/long press thresholds');
assert.equal(new Set(codes).size,bikes.length);
assert.deepEqual([...codes].sort(),Object.keys(voices).sort());
assert.deepEqual([...codes].sort(),Array.from(calibrations,b=>b.code).sort());
assert.deepEqual([...codes].sort(),Object.keys(suspensionSpecs).sort());
assert.equal(suspensionSpecs['150'].rearBasis,'原廠後軸行程');
assert.equal(suspensionSpecs.VR.frontBasis,'遊戲估值');
assert.equal(suspensionSpecs.VR.rearBasis,'遊戲估值');
assert.deepEqual([...codes].sort(),Object.keys(suspensionTuning).sort());
for(const {code,fTravel,rTravel,frontAxis,rearAxis} of bikes){
 const s=suspensionSpecs[code];
 const tune=suspensionTuning[code];
 assert.ok(tune.settings&&tune.feel&&tune.refs.length&&tune.videos.length,code);
 for(const [label,url] of tune.refs)assert.ok(label&&new URL(url).protocol==='https:',code);
 for(const [label,url] of tune.videos)assert.ok(label&&/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(&t=\d+s)?$/.test(url),code);
 for(const axis of [frontAxis,rearAxis]){
  const data=axis.front?tune.front:tune.rear;
  assert.notEqual(!!data.rate,!!data.support,code);
  assert.ok([fTravel,rTravel,data.rate??data.support,axis.k,axis.stiff,axis.low,axis.high,axis.rebound].every(n=>Number.isFinite(n)&&n>0),code);
  if(data.rate&&!axis.front)assert.ok(data.motionRatio>0&&data.motionRatio<1,code);
  if(data.second)assert.ok(data.second>data.rate&&data.transition>0&&data.transition<1,code);
  assert.equal(dampingForce(axis,-.5),-.5*axis.rebound);
  assert.equal(dampingForce(axis,.1),.1*axis.low);
  assert.ok(Math.abs(dampingForce(axis,.5)-(.24*axis.low+.26*axis.high))<1e-8,code);
  assert.equal(springDeflection(axis,0),0);
  assert.ok(springDeflection(axis,axis.limit)>axis.limit,code);
  // 從靜止到連續落差，再卸載。檢查方向、觸底、伸張極限和回穩。
  const state={cf:0,cr:0,vf:0,vr:0,kick:0};
  const run=target=>{
   advanceSuspension(state,axis,target,1/120);
   assert.ok(state[axis.u]>=-axis.droop&&state[axis.u]<=axis.limit&&Number.isFinite(state[axis.v]),code)
  };
  for(let i=0;i<120;i++)run(.02/axis.k);
  assert.ok(Math.abs(state[axis.u]-.02/axis.k)<.001,code);
  for(let i=0;i<480;i++){
   if(i%80===0)state[axis.v]+=2.4;
   run(i%80<35?axis.limit*2:-axis.droop*1.1)
  }
  for(let i=0;i<240;i++)run(0);
  assert.ok(Math.abs(state[axis.u])<.0001&&Math.abs(state[axis.v])<.001,code)
 }
 assert.ok(['usd','boot','plain','tele'].includes(s.kind)&&s.tube>0,code);
 assert.equal(!!s.tubeEstimated,['VR','DT125'].includes(code),code);
 assert.ok(s.front&&s.rear&&s.frontBasis&&s.rearBasis&&s.note,code);
 assert.ok(s.refs.length&&s.refs.every(([label,url])=>label&&new URL(url).protocol==='https:'),code);
}
const axisOf=code=>bikes.find(b=>b.code===code).frontAxis;
assert.ok(axisOf('YZ').k>axisOf('YZ125').k&&axisOf('YZ125').k>axisOf('CRF').k);
assert.ok(axisOf('EC300').high<axisOf('EXC').high);
assert.ok(axisOf('XG').extra>0&&bikes.find(b=>b.code==='DT125').rearAxis.extra>0);
console.log('Verified spring and damping response on',2*bikes.length,'axes');
const hornHz={GS:360,CRF:441,XR650L:427,'150':413,SEROW:436,KLX:412,'390':400,'DR-Z':315,XG:397,DT125:431,XR:441,VR:430,YZ:406,YZ125:406,EXC:465,EC300:465,TE300:418,RALLY:420,SE300:465};
const hornReport=readFileSync('docs/horns.md','utf8');
const kitHz=[460,457,419,519];
const menuHz={YZ:[406,...kitHz],YZ125:[406,450,...kitHz],XR:[441,435,...kitHz],VR:[430,...kitHz],
 'DR-Z':[315,440],EXC:[465,425,460],EC300:[465,425,460],TE300:[418,465,425,460],RALLY:[420,465,425,460],SE300:[465,420,425,460]};
const references={XR:'CRF',YZ125:'YZ',EC300:'EXC',SE300:'EXC'};
for(const code of codes){
 const options=hornOptions(code),p=hornProfile(code);
 assert.deepEqual(Array.from(options||[],v=>v.hz),menuHz[code]||[],code);
 if(options)assert.equal(options[0],p,code);
 assert.equal(p.hz,hornHz[code],code);
 assert.equal(p.code,references[code]||code,code);
 assert.equal(p.bike,codes.indexOf(p.code),code);
 assert.ok(!p.option,code+' must not default to an accessory');
}
for(const code of ['TE300','RALLY','SE300']){
 const url=equipment[code].hornRef;
 assert.equal(new URL(url).protocol,'https:');
 assert.ok(hornReport.includes(url),code+' horn parts diagram');
}
assert.equal(hornProfiles.length,23);
assert.equal(new Set(hornProfiles.map(p=>p.link)).size,hornProfiles.length);
for(const p of hornProfiles){
 assert.ok(p.bike===undefined?p.badge:bikes[p.bike]);
 assert.match(p.link,/^(watch\?v=|shorts\/)[\w-]{11}(&t=\d+s)?$/);
 assert.ok(hornReport.includes('https://www.youtube.com/'+p.link),p.name+' source');
 if(p.amps.length===12)assert.ok(hornReport.includes('`'+p.amps.join(',')+'`'),p.name+' harmonics');
 assert.ok(p.amps.length>=10&&p.hz<1000,p.name);
 assert.ok(p.hz*p.amps.length<22050&&(p.trim??1)>0&&(p.trim??1)<=1,p.name);
 assert.ok(p.note&&p.tag&&p.label&&Math.max(...p.amps)===100&&p.amps.every(v=>v>=0));
}
for (const spec of calibrations) {
  assert.ok(spec.gearSet.every(g=>g>0),spec.code);
  assert.ok(spec.curve.length>1,spec.code);
  spec.curve.forEach(([rpm,nm],i)=>{
    assert.ok(Number.isFinite(nm) && Number.isFinite(rpm),spec.code);
    if(i) assert.ok(rpm>spec.curve[i-1][0],spec.code);
  });
}
console.log('Verified',bikes.length,'bikes and',topo.cm.length,'terrain samples');
