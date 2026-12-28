// Vertical-response checks use the actual 19 vehicle definitions and wheel solver, SI units.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const read=name=>readFileSync('src/'+name+'.js','utf8');
const code=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain'].map(read);
const {bikes,advanceWheel,wheelSupport,humpHeight}=runInNewContext(code.join('\n')+'\n'+
 read('physics').match(/function humpHeight[^\n]+/)[0]+'\n({bikes,advanceWheel,wheelSupport,humpHeight})');
const frontTravel=[],rearTravel=[],slowPeak=[],landing=[],bottomed=[];
for(const b of bikes){
 const tag=b.code;
 for(const a of [b.frontAxis,b.rearAxis]){
  const h=1/120;
  assert.ok(Math.abs(a.droop+a.limit-(a.front?b.fTravel:b.rTravel)/1000)<1e-8);
  function trace(road,n=420,target=0){
   const p={cf:0,cr:0,vf:0,vr:0,kick:0},w=wheelSupport(0),out=[];
   for(let i=0;i<n;i++){
    const y=road(i*h);
    advanceWheel(p,a,w,y,target,h);
    const x=p[a.u],body=w.y-x;
    assert.ok(Number.isFinite(x+body+w.speed+w.load+p[a.v]),tag+' finite');
    assert.ok(x>=-a.droop&&x<=a.limit&&w.load>=0&&w.y>=y-.032001,tag+' limits');
    out.push({x,load:w.load,gap:w.gap,impact:w.impact,y:w.y,body,stop:w.stop})
   }
   return out
  }
  const peak=rows=>Math.max(...rows.map(r=>r.x));
  const flat=()=>0;
  const rest=trace(flat,120).at(-1);
  assert.ok(Math.abs(rest.x)+Math.abs(rest.body)+Math.abs(rest.load-1)<1e-8,tag+' static equilibrium');
  const slow=trace(t=>humpHeight((t-.6)*1.4));
  const fast=trace(t=>humpHeight((t-.6)*7));
  assert.ok(peak(fast)>peak(slow)*1.25,tag+' speed response');
  assert.ok(Math.abs(fast.at(-1).x)+Math.abs(fast.at(-1).body)<.0002,tag+' hump settles');
  const corrugated=trace(t=>t<1.6?.027*Math.sin(33*t):0,640);
  assert.ok(Math.min(...corrugated.map(r=>r.load))<.9&&Math.abs(corrugated.at(-1).x)<.0001,tag+' repeated unloading');
  const drop=trace(t=>t<.25?0:-.28,540);
  assert.ok(drop.some(r=>r.gap>.04&&r.load<.2),tag+' no ground force in flight');
  assert.ok(drop.some(r=>r.impact>1),tag+' landing detected');
  const landed=drop.at(-1);
  assert.ok(Math.abs(landed.y+.28)+Math.abs(landed.x)+Math.abs(1-landed.load)<.001,tag+' settle after landing');
  assert.ok(trace(flat,240,.027).at(-1).x>.024&&trace(flat,240,-.02).at(-1).x<-.018,tag+' load transfer');
  const limit=trace(t=>t<.25?0:-1.4,760);
  // The same large drop must not bottom every long-travel fork.
  const stop=limit.some(r=>r.stop>0);
  if(stop)assert.equal(peak(limit),a.limit);
  bottomed.push(stop);
  assert.ok(peak(limit)>peak(drop)&&Math.abs(limit.at(-1).body+1.4)<.001,tag+' recover from large drop');
  (a.front?frontTravel:rearTravel).push(peak(fast));
  slowPeak.push(peak(slow));landing.push(peak(drop))
 }
}
assert.ok(bottomed.some(Boolean)&&bottomed.some(x=>!x));
const range=values=>[Math.min(...values),Math.max(...values)].map(v=>+(v*1000).toFixed(1));
console.log('Passed',bikes.length*2,'wheel ends, peak compression mm',{slow:range(slowPeak),front:range(frontTravel),rear:range(rearTravel),drop:range(landing)});
