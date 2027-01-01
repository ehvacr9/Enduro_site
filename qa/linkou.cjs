const geo=require('../src/world-geo'),assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib'),root=__dirname+'/../world/linkou/';
const raw=k=>zlib.gunzipSync(Buffer.from(fs.readFileSync(root+k+'.js','utf8').split("'")[1],'base64'));
const grid=k=>new Int32Array(Uint8Array.from(raw(k)).buffer);
const overview=grid('overview'),nodes=new Map(),ways=new Set();
assert.equal(overview.length,1501*1601);
assert.equal(overview.reduce((n,h)=>n+(h!==-2147483648),0),2097103);
for(const [p,e,n,h] of [[geo.forest,286459.40486,2769564.20465,24714],[geo.coast,282028.19,2779070.62,1229]]){
 assert(Math.hypot(geo.E+p.x-e,geo.N-p.z-n)<.01);
 assert.equal(overview[Math.round(p.z/20)*1501+Math.round(p.x/20)],h);
 const q=geo.unproject(p.x,p.z),r=geo.project(q.lon,q.lat);
 assert(Math.hypot(p.x-r.x,p.z-r.z)<.001);
 const coast=p===geo.coast,a=geo.fromScene(135,-525,coast),b=geo.toScene(a.x,a.z,coast);
 assert(Math.hypot(b.x-135,b.z+525)<1e-6);
 const t=geo.tile(p.x,p.z);
 assert(Math.abs(geo.sample(grid('terrain/'+t.key),t.u,t.v)-geo.sample(overview,p.x,p.z,1501))<1e-6)
}
assert.equal(geo.tile(-1,0),null);
assert.equal(geo.tile(30000,32000).key,'14-15');
assert.equal(geo.sample(overview,0,0,1501),null);
for(let i=0;i<15;i++)for(let j=0;j<16;j++){
 const key=i+'-'+j,t=grid('terrain/'+key);
 assert.equal(t.length,10201);
 for(let v=0;v<=100;v++)for(let u=0;u<=100;u++)
  assert.equal(t[v*101+u],overview[(j*100+v)*1501+i*100+u]);
 for(const [id,tags,line] of JSON.parse(raw('roads/'+key))){
  ways.add(id);assert(tags.highway&&line.length>=2);
  for(const [node,x,z] of line){
   const point=x+','+z;
   if(nodes.has(node))assert.equal(nodes.get(node),point);
   else nodes.set(node,point)
  }
 }
}
assert.equal(ways.size,82693);assert.equal(nodes.size,393807);
assert.equal(JSON.parse(raw('restrictions')).length,419);
console.log('Linkou projection, scene transforms, elevation, all 240 tile pairs and OSM node consistency passed');
