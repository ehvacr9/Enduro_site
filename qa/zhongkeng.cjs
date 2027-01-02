const fs=require('fs'),assert=require('node:assert/strict');
const modules=['math','data/zhongkeng-dtm','data/zhongkeng-tracks','zhongkeng'];
const load=new Function('canvas','Path2D','garageRoutes','const STRIDE=6000;'+modules.map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')+'\nreturn zhongkengMap');
const canvas=()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
const routes=[],m=load(canvas,class{moveTo(){}lineTo(){}},routes);
const r=m.load();assert.equal(r.short,'中坑');assert.equal(r.title,'中坑');assert.equal(m.load(),r);assert.equal(routes.length,1);
const samples=r.network;
console.log('Total',r.distance,'main loop',r.len,'altitudes',Math.min(...samples.map(q=>q.y)),Math.max(...samples.map(q=>q.y)));
assert.ok(r.len>2500&&r.distance>4000&&r.spots.length>=10);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
assert.ok(dist(r.nodes[0],r.nodes.at(-1))<.01);
// Gate is a dead end. Other endpoints must join a branch or close their own loop.
const seen=new Set([r.nodes]);
for(const path of seen)for(const l of r.lines){
 if(seen.has(l))continue;
 if([l[0],l.at(-1)].some(q=>path.some(a=>dist(a,q)<3))||
    [path[0],path.at(-1)].some(q=>l.some(a=>dist(a,q)<3)))seen.add(l)
}
assert.equal(seen.size,r.lines.length);
let steepest=0;
for(const l of r.lines){
 for(const q of (l===r.lines[8]?[l.at(-1)]:[l[0],l.at(-1)]))assert.ok(r.lines.some(k=>k.some(a=>(k!==l||Math.abs(a.s-q.s)>15)&&dist(a,q)<3)),l[0].label+' disconnected '+q.s);
 for(const q of l){
  const a=m.point(q.s),b=m.project(q.x,q.z);
  assert.ok(b.dist<.001&&dist(a,q)<.01&&Math.abs(a.y-q.y)<.01&&Number.isFinite(a.heading),q.s);
  assert.ok(a.y>100&&a.y<300&&m.name(q.s));
  assert.ok(q.x>m.bounds.left&&q.x<m.bounds.right&&q.z>m.bounds.top&&q.z<m.bounds.bottom);
  assert.ok(Math.abs(q.rise)<.65&&Math.abs(m.point(b.s).y-q.y)<.04);
  steepest=Math.max(steepest,Math.abs(q.rise))
 }
}
for(const s of r.spots){
 const q=m.project(s.x,s.z);
 console.log(s.name,Math.round(s.y),s.x.toFixed(1),s.z.toFixed(1),s.heading.toFixed(2));
 assert.ok(q.dist<.01&&m.surface(s.x,s.z,0,s.s)<3)
}
for(const line of r.lines){
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i];
  const p=m.point((a.s+b.s)/2),projected=m.project(p.x,p.z);
  assert.ok(projected.dist<.002&&Math.abs(m.height(p.x,p.z)-p.y)<.001)
 }
}
const rollers=r.lines[13].filter(q=>q.z>108&&q.z<136);
assert.ok(Math.max(...rollers.map(q=>q.y))-Math.min(...rollers.map(q=>q.y))>.45);
assert.ok(r.lines[9].filter(q=>m.depth(q.x,q.z)>.01).length>30);
console.log(samples.length,'samples. Max grade',steepest);
