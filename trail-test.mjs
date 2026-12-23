// 固定路面測試分離地形與轉向，齒比、輪胎、換檔、推力均使用遊戲的 120 Hz 模型。
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('./vendor/three.min.js');
const read=name=>readFileSync('src/'+name+'.js','utf8');
const source=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/terrain','datum','routes','field'].map(read);
source.push(read('terrain').split('// 分段合併路面')[0],read('physics').split('const bikeShade=')[0]);
source.push(`
 const keys={},plan={free:true};
 let b,selected,elapsed=0;
 function resetSignal(){}
 function hit(){}
 function tell(){}
 H=new Float32Array(size);
 const narrow=span(1,.39);
 function setup(index,s){
  selected=index;b=bikes[index];model={l:b.base/2,frontR:b.front,rearR:b.back};
  resetState(s);p.surface=0
 }
 function accelerate(i,s,seconds,limit=Infinity){
  setup(i,s);
  let peak=0,gear=1;
  for(let j=0;j<seconds/step;j++){
   const go=p.v<limit,soil=trailForces(step,p.v);
   p.throttle=approach(p.throttle,go?1:0,b.response,step);
   driveTrain(step,p.v,soil);
   const tires=resolveTires(step,go,false,false,p.v,surfaceData[0],soil,false,false);
   balanceStep(step,soil,tires);
   peak=max(peak,p.v*3.6);gear=max(gear,p.gear);
   if(p.fall)break
  }
  return {gear,speed:round(peak),fell:!!p.fall}
 }
 const gears=[];
 for(const [i,bike] of bikes.entries()){
  const trail=accelerate(i,narrow,12),open=accelerate(i,start,12),paced=accelerate(i,narrow,12,7.7);
  gears.push(trail.gear);
  assert.ok(trail.gear<=3&&!trail.fell&&open.gear>3,bike.code);
  assert.ok(paced.gear<=3&&!paced.fell&&paced.speed>20,bike.code);
  assert.ok(open.speed>trail.speed,bike.code)
 }
 console.log('Peak trail gears in fleet order',gears.join(', '));
 function corner(v,leg){
  setup(0,narrow);p.v=v;p.steer=.94;p.leg=leg;
  let tire;
  for(let i=0;i<240&&!p.fall;i++){
   p.v=v;
   let soil=trailForces(step,v);
   tire=resolveTires(step,false,false,false,v,surfaceData[0],soil,false,false);
   cornerStep(step,1,1,soil,tire);balanceStep(step,soil,tire)
  }
  return {slip:p.slip,fall:!!p.fall}
 }
 const slow=corner(4.4,0),supported=corner(4.4,1);
 assert.ok(!slow.fall&&supported.slip<slow.slip);
 assert.equal(corner(4.4,-1).slip,slow.slip);
 assert.ok(corner(11,1).fall);
 assert.deepEqual(corner(11,1),corner(11,0));
 setup(0,narrow);
 keys.KeyZ=true;
 for(let i=0;i<30;i++)extendLeg(step,-1,false,false);
 assert.equal(p.leg,-1);
 p.air=true;
 for(let i=0;i<30;i++)extendLeg(step,-1,false,false);
 assert.equal(p.leg,0);
 p.air=false;p.v=8;
 extendLeg(step,1,false,false);
 assert.equal(p.leg,0);
 function tree(speed){
  setup(0,narrow);p.heading=0;p.v=speed;p.vz=-speed;
  forestGrid.clear();
  trunk([p.x,-.3,p.z-1.08],[p.x,4,p.z-1.08],.22,.22);
  assert.ok(trunkPush());return p.fall>0
 }
 assert.ok(!tree(2)&&tree(9));
 for(const v of [3,10]){
  setup(0,narrow);p.v=v;
  woodResponse({barrier:{run:{sign:1},c:1}},{},step);
  assert.equal(!!p.fall,v===10);
  assert.equal(p.v,0)
 }
 console.log('Passed leg support, turn, trunk and log hazards')
`);
runInNewContext(source.join('\n'),{T,V:(...x)=>new T.Vector3(...x),console,assert});
