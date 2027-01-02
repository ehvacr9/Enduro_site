// Exercise the same bundled projection and height code as the browser, without WebGL.
const fs=require('node:fs'),assert=require('node:assert/strict');
const game=fs.readFileSync('dist/game.js','utf8');
const begin=game.indexOf('const coastMap=(()=>{'),end=game.indexOf('\n})();',begin);
assert.ok(begin>=0&&end>begin);
class Path2D{moveTo(){} lineTo(){}}
const canvas=()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData(){}})});
const garageRoutes=[];
const create=new Function('canvas','Path2D','garageRoutes',fs.readFileSync('src/math.js','utf8')+
 '\nconst STRIDE=6000;\n'+game.slice(begin,end+6)+'\nreturn coastMap');
const map=create(canvas,Path2D,garageRoutes),route=map.load();
assert.equal(map.load(),route);assert.equal(garageRoutes.length,1);
assert.ok(route.distance>4400&&route.distance<4500);
assert.equal(route.lines.length,17);assert.equal(route.spots.length,12);
for(const pt of route.spots)assert.equal(map.name(pt.s),pt.name);
const cave=route.spots.at(-1);
assert.equal(cave.name,'蝙蝠洞');
assert.ok(cave.z>400&&cave.x> -3800);
const ford=map.point(cave.s+8);
assert.ok(map.depth(ford.x,ford.z)>.025&&map.depth(ford.x,ford.z)<.15);
assert.equal(map.surface(ford.x,ford.z,0,ford.s),2);
assert.equal(map.surface(cave.x,cave.z,0,cave.s),1);
assert.equal(map.name(cave.s-80),'蝙蝠洞');
const mouth=map.point(cave.s+200);
assert.ok(mouth.z>429&&mouth.z<433);
assert.ok(Math.abs((mouth.x-cave.x)*cave.fz-(mouth.z-cave.z)*cave.fx)<.05);
for(const pt of [...route.spots,...route.network]){
 const projected=map.project(pt.x,pt.z),q=map.point(projected.s);
 assert.ok(Math.hypot(pt.x-q.x,pt.z-q.z)<.001);
 assert.ok(Number.isFinite(map.height(pt.x,pt.z)));
 assert.ok(q.width>0&&map.name(q.s));
 assert.ok(pt.x>map.bounds.left&&pt.x<map.bounds.right&&pt.z>map.bounds.top&&pt.z<map.bounds.bottom);
 assert.ok(pt.x>-6500&&pt.x<-2000)
}
console.log('Verified 12 starts and',route.network.length,'road samples across 17 paths');
