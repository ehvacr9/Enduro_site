import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = name => readFileSync('src/'+name+'.js','utf8');
const {bikes,groups,calibrations,suspensionSpecs,suspensionTuning,advanceSuspension,dampingForce,springDeflection,voices,topo,powerLines,towerXY,hornProfile,hornProfiles} = runInNewContext(
  ['math','data/bikes','data/suspension','data/damping','suspension','powertrain','data/voices','data/terrain','data/horns'].map(read).join('\n') +
  '\n;({bikes,groups,calibrations,suspensionSpecs,suspensionTuning,advanceSuspension,dampingForce,springDeflection,voices,topo,powerLines,towerXY,hornProfile,hornProfiles})'
);
assert.ok(powerLines.length && towerXY.length);
assert.equal(topo.cm.length,topo.n*topo.m);
assert.equal(groups.length,bikes.length);
const codes=bikes.map(b=>b.code);
const {signalSpecs,signalVoices,signalSample,comfortCancel}=runInNewContext(
 ['math','data/signals','signals'].map(read).join('\n')+'\n;({signalSpecs,signalVoices,signalSample,comfortCancel})'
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
assert.equal(signalSpecs.GS.layout,'comfort');
assert.equal(signalVoices[signalSpecs.GS.sound].pulse,0);
for(const [name,voice] of Object.entries(signalVoices)){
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
console.log('Verified 13 switch profiles, synthetic clicks and GS short/long press thresholds');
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
const hornHz={GS:360,CRF:441,XR650L:427,'150':413,SEROW:436,KLX:412,'390':400};
assert.equal(hornProfiles.length,Object.keys(hornHz).length+1);
for(const [i,code] of codes.entries()){
 const {bike,hz,amps,link,code:assigned}=hornProfile(code);
 if(hornHz[code]){
  assert.equal(assigned,code);
  assert.match(link,/^(watch\?v=|shorts\/)[\w-]{11}(&t=\d+s)?$/)
 }else assert.equal(assigned,undefined);
 assert.equal(hz,hornHz[code]??460,code);
 assert.equal(bike,hornHz[code]?i:undefined,code);
 assert.ok(amps.length>=10&&Math.max(...amps)===100&&amps.every(v=>v>=0));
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
