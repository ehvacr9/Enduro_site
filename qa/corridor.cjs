const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const geo=require('../src/world-geo');
const read=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const ctx=vm.createContext({Path2D:class{moveTo(){}lineTo(){}},atob,console});
const c=vm.runInContext([read('math'),read('world-geo'),'const STRIDE=6000,cityData={};',read('link-stations'),read('data/corridor'),read('corridor'),'corridor'].join('\n'),ctx);
c.build();
const r=c.route,tiles=new Set();
let slope=0,err=0,miss=0,maxJump=0,prev;
for(let i=0;i<r.len;i+=.5){
 const q=c.point(r.spawn.s+i),a=c.project(q.x,q.z),h=c.height(q.x,q.z);
 assert(a&&Number.isFinite(h)&&a.dist<.001);
 err=Math.max(err,Math.abs(a.s-q.s));
 slope=Math.max(slope,Math.abs(q.rise));
 if(prev!=null)maxJump=Math.max(maxJump,Math.abs(h-prev));
 prev=h;
 const u=Math.floor((q.x+36000)/400),v=Math.floor((q.z+16000)/400);
 for(let x=u-1;x<=u+1;x++)for(let z=v-1;z<=v+1;z++)tiles.add(x+'-'+z)
}
for(const id of tiles)if(!vm.runInContext('corridorData.tiles["'+id+'"]',ctx))miss++;
const end=r.nodes.at(-1),gate=geo.fromScene(-4090,44,true);
assert(Math.hypot(end.x+36000-gate.x,end.z+16000-gate.z)<.01);
console.log({length:r.len,tiles:tiles.size,slope,err,miss,maxJump});
assert(err<.01);assert(slope<.31);assert.equal(miss,0);assert(r.len>15000&&r.len<17000);assert(maxJump<.25);
const stations=vm.runInContext('linkStations.stops',ctx);
assert.equal(stations.length,2);
for(const a of stations){
 assert(a.distance>25&&a.distance<60);
 for(let d=0;d<=a.distance;d+=.25){
  const x=a.q.x+a.fx*d,z=a.q.z+a.fz*d;
  assert(c.project(x,z).dist<6.5);
  assert(Number.isFinite(c.height(x,z)))
 }
 assert(Math.abs(c.height(a.x,a.z)-a.y)<.01);
 console.log(a.name,Math.round(a.s-r.spawn.s),'m',a.distance.toFixed(2),'m access')
}
const journey=vm.runInContext(read('journey')+'\njourney',ctx);
ctx.plan=r;
for(const fraction of [.1,.4,.7,.9]){
 const q=c.point(r.spawn.s+fraction*r.len);
 ctx.p=q;
 for(const dest of [r.spawn,r.nodes.at(-1),...stations]){
  const parts=journey.legs(dest);
  const estimate=parts.reduce((sum,leg)=>sum+leg.distance,0);
  assert(Math.abs(estimate-Math.abs(q.s-dest.s)-(dest.gas?dest.distance-11:0))<.01);
  assert(parts.every(leg=>Number.isFinite(leg.grade)))
 }
}
for(const a of stations){
 ctx.p={x:a.entryX,z:a.entryZ,s:a.s};
 assert(journey.legs(a)[0].distance<.001);
 assert(Math.hypot(a.x-a.entryX,a.z-a.entryZ)<=12);
 assert(c.project(a.entryX,a.entryZ).gas)
}
console.log('Quick travel uses the current road position in both directions and includes station access.');
