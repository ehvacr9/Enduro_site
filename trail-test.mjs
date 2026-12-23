// 固定路面測試分離地形與轉向，齒比、輪胎、換檔、推力均使用遊戲的 120 Hz 模型。
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('./vendor/three.min.js');
const read=name=>readFileSync('src/'+name+'.js','utf8');
const source=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/terrain','datum','routes','field','data/trail'].map(read);
source.push(read('terrain').split('// 分段合併路面')[0],read('physics').split('const bikeShade=')[0]);
const nav=read('navigation');
source.push(nav.slice(nav.indexOf('const whole='),nav.indexOf('const cuePoints=')));
source.push(`
 const keys={};plan=trails.find(r=>r.free);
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
 // 全線依物理位置查表。跨越道路接點的 CP 也須對到同一組條件。
 const course=trails[0];
 assert.equal(course.targets.length,34);
 assert.equal(xcSections.length,course.targets.length+1);
 let begin=0,seconds=0;
 for(const [i,target] of course.targets.entries()){
  const sector=xcSections[i+1];
  const samples=course.nodes.filter(q=>q.metres>begin+.01&&q.metres<target.metres-.01);
  assert.ok(samples.length>0&&samples.every(q=>sectionAt(q.s)===sector),'CP '+(i+1));
  seconds+=7.2*(target.metres-begin)/(sector.low+sector.high);
  begin=target.metres;
  for(const bike of bikes){
   for(const weather of [wx,climateFor(1,.8),climateFor(2,0)]){
    const label=trailPace(sector,bike,weather);
    assert.match(label,/^[0-9]+–[0-9]+ km[/]h · [1-3](–[2-3])? 檔$/);
   }
  }
 }
 console.log('34 sections, 16 bikes, dry/rain/mud. Midpoint pace', (course.len*3.6/seconds).toFixed(2),'km/h');
 assert.ok(course.len*3.6/seconds>12&&course.len*3.6/seconds<15);
 assert.equal(sectionAt(span(1,.5)),branchSoil.bambooFace);
 assert.equal(sectionAt(span(2,.6)),branchSoil.creek);
 assert.equal(sectionAt(span(31,.6)),branchSoil.road);
 for(const track of tracks){
  for(const point of track.list)assert.ok(sectionAt(point.s),roadNames[track.id]);
 }
 for(const sector of Object.values(branchSoil)){
  assert.ok(sector.low<sector.high);
  for(const bike of bikes)assert.ok(!trailPace(sector,bike,wx).includes('NaN'))
 }
 assert.equal(sectionAt(span(4,.12)),xcSections[24]);
 assert.ok(!gravel(span(11,.22))&&gravel(span(11,.54)));
 const twin=marks[61]+19;
 assert.ok(gauge(twin)>.3&&gauge(marks[61]+39)<.05);
 function sample(s,v,d=0){
  setup(0,s);p.d=d;
  return trailForces(step,v)
 }
 const center=rutOffset(twin)+gauge(twin);
 assert.ok(sample(twin,4,center+.25).rut.wall>sample(twin,4,center).rut.wall);
 assert.ok(hill(twin,center,0)<hill(twin,rutOffset(twin),0));
 const straight=span(11,.22),rocks=span(11,.54);
 const ledge=sample(rocks,6),flow=sample(straight,6);
 assert.ok(ledge.chatter>flow.chatter&&ledge.traction<flow.traction);
 const leaf=sample(marks[16],4);
 wx=climateFor(1,.8);
 const soaked=sample(marks[16],4);
 assert.ok(soaked.traction<leaf.traction&&soaked.viscous>leaf.viscous);
 assert.ok(soaked.traction<sample(marks[24],4).traction);
 wx=climateFor(0,0);
 // 同速、同車，輕油門巡航可進二檔。加大油門、阻力或坡度後保留低檔。
 function shiftAtSpeed(s,demand,slope=0,extra=0){
  const v=18/3.6,soil=sample(s,v);
  p.throttle=p.driveDemand=demand;p.roadPitch=slope;
  soil.chatter+=extra;
  driveTrain(step,v,soil);
  return p.gear
 }
 assert.equal(shiftAtSpeed(marks[24],.45),2);
 assert.equal(shiftAtSpeed(marks[24],1),1);
 assert.equal(shiftAtSpeed(marks[24],.45,0,20),1);
 assert.equal(shiftAtSpeed(twin,.45),1);
 const coast=bikes[0].road[0]*bikes[0].shiftAt/bikes[0].rev*1.001;
 let downhill=sample(rocks,coast);
 p.braking=.65;p.roadPitch=-.3;
 driveTrain(step,coast,downhill);assert.equal(p.gear,1);
 p.braking=0;driveTrain(step,coast,downhill);assert.equal(p.gear,2);
 for(const bike of [0,5,6,12]){
  const terrain=sample(span(10,.66),7/3.6);
  b=bikes[bike];p.throttle=p.driveDemand=.45;
  driveTrain(step,7/3.6,terrain);assert.equal(p.gear,1)
 }
 for(let i=0;i<bikes.length;i++){
  const dirt=accelerate(i,straight,8),descent=accelerate(i,rocks,8),bank=accelerate(i,span(10,.62),8);
  assert.ok(descent.speed<dirt.speed&&bank.speed<dirt.speed,bikes[i].code);
  assert.ok(descent.gear<=3&&bank.gear<=3,bikes[i].code)
 }
 console.log('Passed section mapping, split rut, wet traction, gear load and relative speeds');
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
 const leanAt=(angle,v=4.1)=>{
  p.lean=angle*degree;p.v=v;
  for(let i=0;i<30;i++)extendLeg(step,false,false);
  return p.leg
 };
 assert.equal(leanAt(-10),0);assert.equal(leanAt(-13),-1);
 assert.equal(leanAt(-9),-1);assert.equal(leanAt(-6),0);
 assert.equal(leanAt(15),1);assert.equal(leanAt(15,8),0);
 assert.equal(leanAt(15,0),0);p.air=true;assert.equal(leanAt(-15),0);
 p.air=false;assert.equal(leanAt(-15),-1);
 for(let i=0;i<48;i++)extendLeg(step,true,false);
 assert.equal(p.leg,0);
 assert.ok(sample(span(2,.55),4).chatter>sample(span(31,.5),4).chatter);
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
