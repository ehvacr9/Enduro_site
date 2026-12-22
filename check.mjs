import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = name => readFileSync('src/'+name+'.js','utf8');
const {bikes,groups,calibrations,suspensionSpecs,voices,topo,powerLines,towerXY,hornProfile,hornProfiles} = runInNewContext(
  ['data/bikes','data/suspension','data/voices','data/terrain','data/horns'].map(read).join('\n') +
  '\n;({bikes,groups,calibrations,suspensionSpecs,voices,topo,powerLines,towerXY,hornProfile,hornProfiles})'
);
assert.ok(powerLines.length && towerXY.length);
assert.equal(topo.cm.length,topo.n*topo.m);
assert.equal(groups.length,bikes.length);
const codes=bikes.map(b=>b.code);
assert.equal(new Set(codes).size,bikes.length);
assert.deepEqual([...codes].sort(),Object.keys(voices).sort());
assert.deepEqual([...codes].sort(),Array.from(calibrations,b=>b.code).sort());
assert.deepEqual([...codes].sort(),Object.keys(suspensionSpecs).sort());
assert.equal(suspensionSpecs['150'].rearBasis,'原廠後軸行程');
assert.equal(suspensionSpecs.VR.frontBasis,'遊戲估值');
assert.equal(suspensionSpecs.VR.rearBasis,'遊戲估值');
for(const {code,fTravel,rTravel,kF,kR,dF,dR} of calibrations){
 const s=suspensionSpecs[code];
 assert.ok([fTravel,rTravel,kF,kR,dF,dR].every(n=>Number.isFinite(n)&&n>0),code);
 assert.ok(['usd','boot','plain','tele'].includes(s.kind)&&s.tube>0,code);
 assert.equal(!!s.tubeEstimated,['VR','DT125'].includes(code),code);
 assert.ok(s.front&&s.rear&&s.frontBasis&&s.rearBasis&&s.note,code);
 assert.ok(s.refs.length&&s.refs.every(([label,url])=>label&&new URL(url).protocol==='https:'),code);
}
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
