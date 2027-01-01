// 執行與 Worker 相同的路基與半公尺網格，檢查輪胎實際接觸面，不能只量控制點。
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('./vendor/three.min.js');
const read=name=>readFileSync(new URL('./src/'+name+'.js',import.meta.url),'utf8');
const source=['math','data/terrain','datum','routes','field','data/trail','data/bikes','data/equipment',
 'data/suspension','data/damping','suspension','powertrain'].map(read);
source.push(read('terrain').split('// 分段合併路面')[0],read('physics').split('const bikeShade=')[0],
 read('scenery').match(/function clearRoad[^\n]+/)[0]);
source.push(`
 const plan={free:true};
 let b;
 function resetSignal(){}
 function hit(){}
 function scan(bike,a,z,side,v){
  b=bike;model={l:b.base/2,frontR:b.front,rearR:b.back};
  resetState(a);
  let pitch=0,gap=0;
  for(let s=a;s<=z;s+=v*step){
   const q=at(s),[x,y]=offset(q,rutOffset(s)+side*gauge(s));
   p.x=x;p.z=y;p.v=v;p.heading=q.heading;p.s=s;
   contactRide(step,s===a);
   pitch=max(pitch,p.roadPitch);
   gap=max(gap,p.fHub.gap,p.rHub.gap)
  }
  return {pitch,gap}
 }
 buildField();buildTimber();wx=climateFor(2,0);
 return {marks,tracks,at,xyz,gauge,rutOffset,treadAt,nearest,fieldName,scan,bikes}
`);
const {marks,tracks,at,xyz,gauge,rutOffset,treadAt,nearest,fieldName,scan,bikes}=
 new Function('T','V',source.join('\n'))(T,(...a)=>new T.Vector3(...a));
const start=marks[115],end=marks[116],spur=tracks[26];
const height=(s,d=0)=>xyz(s,d)[1];
for(const [s,t] of [[start,spur.from],[end,spur.to],[tracks[29].to,spur.pins[2]]]){
 const a=at(s),b=at(t);
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.01);
 assert.ok(Math.abs(a.y-b.y)<.01&&Math.abs(height(s)-height(t))<.01,'fork at '+s)
}
function inspect(a,b){
 const maxGrade=run=>{
  let peak=-Infinity;
  for(let s=a;s<=b-run;s+=.25)peak=Math.max(peak,(height(s+run)-height(s))/run);
  return peak
 };
 const rise=height(b)-height(a),short=maxGrade(1),long=maxGrade(10);
 const grades=[short,long].map(g=>(100*g).toFixed(1)+'%');
 console.log(fieldName((a+b)/2),(b-a).toFixed(2)+' m','rise',rise.toFixed(2),'m, peak 1/10 m grades',...grades);
 assert.ok(rise>7&&rise<7.6);
 assert.ok(short<long+.13,'abrupt step');
 return long
}
const direct=inspect(start,end),bypass=inspect(spur.from,spur.to);
assert.ok(direct>.45&&direct<.53&&bypass>.33&&bypass<direct-.075);
assert.equal(gauge(start),0);
assert.equal(gauge(end),0);
const relief=[];
for(let s=start+6.5;s<=end-6.5;s+=.125){
 const c=rutOffset(s),g=gauge(s);
 assert.ok(g>.34&&g<.48);
 const ridge=height(s,c);
 const depths=[c-g,c+g].map(d=>{
  const [x,y,z]=xyz(s,d),r=nearest(x,z,true);
  assert.ok(Math.abs(r.s-s)<.05&&Math.abs(r.d-d)<.01);
  assert.ok(treadAt(r.s,r.d).depth>.02,'tyre must follow wet groove');
  return ridge-y
 });
 assert.equal(treadAt(s,c).depth,0,'no third rut between the two lines');
 relief.push((depths[0]+depths[1])/2)
}
relief.sort((a,b)=>a-b);
const median=relief[Math.floor(relief.length/2)];
console.log('Median centre ridge above grooves',(median*100).toFixed(1),'cm');
assert.ok(median>.02&&median<.15);
assert.ok(gauge((spur.from+spur.to)/2)<.08,'singletrack around the trees');
// 固定行進速度，只測前後輪沿轍跨過坡折及裸根的反應，不模擬油門或玩家選線。
let maxGap=0;
for(const bike of bikes)for(const speed of [2,4]){
 const left=scan(bike,start,end,-1,speed),right=scan(bike,start,end,1,speed);
 const around=scan(bike,spur.from,spur.to,0,speed);
 assert.ok(around.pitch>.2&&around.pitch<Math.min(left.pitch,right.pitch),bike.code+' pitch');
 maxGap=Math.max(maxGap,left.gap,right.gap,around.gap)
}
console.log(bikes.length,'bikes, 3 lines at 2 and 4 m/s, peak tyre clearance',(maxGap*1000).toFixed(1),'mm');
assert.ok(maxGap<.08,'unexpected launch');
