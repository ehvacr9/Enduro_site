const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const scope=vm.createContext({atob,Path2D:class{lineTo(){}moveTo(){}},console});
const {cityRoad:c,cityData:data}=vm.runInContext([read('math'),'const STRIDE=6000;',read('data/corridor'),read('data/city'),read('corridor'),'({cityRoad,cityData})'].join('\n'),scope);
c.build();
const r=c.route;
let grade=0,jump=0,drift=0,last,bad=[],name;
for(let i=0;i<r.len;i+=.5){
 const q=c.point(r.spawn.s+i),hit=c.project(q.x,q.z);
 assert(hit&&hit.dist<.01);
 const h=c.height(q.x,q.z);
 if(Math.abs(q.rise)>grade){grade=Math.abs(q.rise);name=[q.name,i,h]}
 if(last!=null)jump=Math.max(jump,Math.abs(last-h));
 if(Math.abs(hit.s-q.s)>1)bad.push(i);
 drift=Math.max(drift,Math.abs(hit.s-q.s));
 const x=Math.floor((q.x+90000)/400),z=Math.floor((q.z+16000)/400);
 for(let u=x-1;u<=x+1;u++)for(let v=z-1;v<=z+1;v++)assert(data.tiles[u+'-'+v]);
 last=h
}
console.log({length:r.len,grade,jump,drift,name,bad:bad.slice(0,3),spawn:r.spawn.y,end:r.nodes.at(-1).y});
assert.equal(r.spawn.name,'康定路46巷');
assert(r.len>18000&&r.len<20000&&r.spawn.y>1);
assert(grade<.35&&jump<.2&&drift<1);
