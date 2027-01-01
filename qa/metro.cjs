const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../src/'+name+'.js','utf8');
const ctx=vm.createContext({atob,Path2D:class{lineTo(){} moveTo(){}},console});
const {metro,metroData:data,cityRoad:city,corridor,journey}=vm.runInContext([
 'const STRIDE=6000,forestIndex=0,trails=[{}],tracks={32:{from:0,to:200}};var p,plan;',
 ...['math','world-geo','data/city','data/corridor','data/metro','metro','link-stations','corridor','journey'].map(read),
 '({metro,metroData,cityRoad,corridor,journey})'
].join('\n'),ctx);
city.build();corridor.build();
const hubs=data.places.map((_,i)=>metro.location(i));
for(const q of hubs){
 assert(metro.valid(q.s));
 const hit=city.project(q.x,q.z);
 assert(hit.dist<2&&Number.isFinite(city.height(q.x,q.z)));
 const legs=metro.legs(hubs[0],q);
 assert(q===hubs[0]||legs.length>2);
 console.log(q.name,Math.round(legs.reduce((n,s)=>n+s.distance,0)),'m');
}
let km=0,upper=0,lower=0,alleys=0,crossings=0;
for(const [i,[a,b,,minor,level]] of data.edges.entries()){
 const [x,z]=data.points[a],[u,v]=data.points[b],len=Math.hypot(u-x,v-z);
 assert(len>0&&len<128);
 const q=metro.point(120*6000+i*128+len/2);
 assert(metro.valid(q.s)&&Number.isFinite(q.y)&&q.x<-28000);
 const hit=city.project(q.x,q.z);
 assert(hit.dist<1.51&&Number.isFinite(hit.y));
 if(minor)alleys++;
 if(level>0)upper++;
 if(level<0)lower++;
 if(level){
  const atGrade=city.project(q.x,q.z,metro.elevation(q.x,q.z));
  if(atGrade&&atGrade.dist<5&&Math.abs(q.y-atGrade.y)>4){
   const deck=city.project(q.x,q.z,q.y);
   assert(deck&&Math.abs(deck.y-q.y)<3.61);
   crossings++
  }
 }
 km+=len/1000;
}
console.log({upper,lower,alleys,crossings});
assert(upper&&lower&&alleys&&crossings);
ctx.plan=corridor.route;ctx.p=corridor.point(corridor.route.spawn.s+13000);
for(const q of hubs.slice(1,3)){
 const trip=journey.legs(q),distance=trip.reduce((n,s)=>n+s.distance,0);
 assert(distance>30000&&distance<100000);
}
console.log(data.edges.length,'regional segments checked,',Math.round(km),'km');
