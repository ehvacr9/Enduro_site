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
assert.equal(route.lines.length,10);assert.equal(route.spots.length,7);
for(const pt of [...route.spots,...route.network]){
 const projected=map.project(pt.x,pt.z),q=map.point(projected.s);
 assert.ok(Math.hypot(pt.x-q.x,pt.z-q.z)<.001);
 assert.ok(Number.isFinite(map.height(pt.x,pt.z)));
 assert.ok(q.width>0&&map.name(q.s));
 assert.ok(pt.x>map.bounds.left&&pt.x<map.bounds.right&&pt.z>map.bounds.top&&pt.z<map.bounds.bottom);
 assert.ok(pt.x+2900>=-1500&&pt.x+2900<-800)
}
console.log('Verified 7 starts and',route.network.length,'road samples across 10 paths');
