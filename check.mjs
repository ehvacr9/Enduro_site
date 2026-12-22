import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = name => readFileSync('src/'+name+'.js','utf8');
const {bikes,groups,calibrations,voices,topo,powerLines,towerXY,hornProfile,hornProfiles} = runInNewContext(
  ['data/bikes','data/voices','data/terrain','data/horns'].map(read).join('\n') +
  '\n;({bikes,groups,calibrations,voices,topo,powerLines,towerXY,hornProfile,hornProfiles})'
);
assert.ok(powerLines.length && towerXY.length);
assert.equal(topo.cm.length,topo.n*topo.m);
assert.equal(groups.length,bikes.length);
const codes=bikes.map(b=>b.code);
assert.equal(new Set(codes).size,bikes.length);
assert.deepEqual([...codes].sort(),Object.keys(voices).sort());
assert.deepEqual([...codes].sort(),Array.from(calibrations,b=>b.code).sort());
const hornHz={GS:360,CRF:441,XR650L:427,'150':413,SEROW:436};
assert.equal(hornProfiles.length,Object.keys(hornHz).length+1);
for(const [i,code] of codes.entries()){
 const {bike,hz,amps}=hornProfile(code);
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
