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
source.push(nav.slice(nav.indexOf('function closestRoute('),nav.indexOf('function switchRoute(')),
 nav.slice(nav.indexOf('function navigate('),nav.indexOf('function navHUD(')));
source.push(read('traffic').replace('return {startRide,clear,move,update,contact,pool}', 'return {startRide,clear,move,update,contact,pool,riders,routePoint,motor}'));
source.push(`
 function makeTrailRider(){return {root:{},pose(r,alpha){this.opacity=alpha}}}
 assert.equal(automatic,false);
 automatic=true;
 const keys={};plan=trails.find(r=>r.free);
 let b,selected,elapsed=0;
 function resetSignal(){}
 function hit(){}
 function tell(){}
 H=new Float32Array(size);
 // 主線須穿過兩片白板的空隙，回程穿越土肩後回到停車坪。
 const spawn=launchPoint();
 assert.equal(sectionAt(launchS),branchSoil.road);
 assert.ok(spawn.z<-16&&spawn.fz>.98);
 const gate=at(marks[2]),apron=at(finish),bank=at(finish-16);
 assert.ok(gate.x>2&&gate.x<3&&abs(gate.z-24)<.5&&width(gate.s)<1);
 assert.ok(width(start)>4&&width(finish)>4&&width(bank.s)<1.2);
 assert.ok(apron.z>11&&apron.z<14&&abs(apron.x)<1&&bank.y-apron.y>1);
 assert.ok(abs(nearest(apron.x,apron.z).s-finish)<.1);
 assert.ok(abs(nearest(at(start).x,at(start).z).s-start)<.1);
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
  assert.ok(samples.length>0&&samples.every(q=>sectionAt(q.s)===sector||i===0&&roadID(q.s)===31&&[branchSoil.road,branchSoil.entry].includes(sectionAt(q.s))),'CP '+(i+1));
  seconds+=7.2*(target.metres-begin)/(sector.low+sector.high);
  begin=target.metres;
  for(const bike of bikes){
   for(const weather of [wx,climateFor(1,.8),climateFor(2,0)]){
    const label=trailPace(sector,bike,weather);
    assert.match(label,/^[0-9]+–[0-9]+ km[/]h · [1-6](–[2-6])? 檔$/);
   }
  }
 }
 console.log('34 sections, 16 bikes, dry/rain/mud. Midpoint pace', (course.len*3.6/seconds).toFixed(2),'km/h');
 assert.ok(course.len*3.6/seconds>12&&course.len*3.6/seconds<15);
 assert.equal(sectionAt(span(1,.5)),branchSoil.bambooFace);
 assert.equal(sectionAt(span(2,.6)),branchSoil.creek);
 assert.equal(sectionAt(span(31,.6)),branchSoil.road);
 assert.equal(sectionAt(span(32,.6)),branchSoil.road);
 assert.ok(tracks[32].to-tracks[32].from>145);
 assert.equal(sectionAt(tracks[32].to),branchSoil.road);
 const cornerAt=at(tracks[31].pins[2]),eastAt=at(span(32,0));
 assert.ok(hypot(cornerAt.x-eastAt.x,cornerAt.z-eastAt.z)<.01&&abs(cornerAt.y-eastAt.y)<.01);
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
 assert.equal(shiftAtSpeed(twin,.45),2);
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
 }
 console.log('Passed section mapping, split rut, wet traction, gear load and relative speeds');
 const gears=[];
 for(const [i,bike] of bikes.entries()){
  const trail=accelerate(i,narrow,14),open=accelerate(i,launchS,30);
  gears.push(trail.gear);
  assert.ok(trail.speed<=open.speed+1&&trail.gear<=bike.count,bike.code);
  assert.equal(open.gear,bike.count,bike.code+' top gear on level pavement');
  const seen=new Set([p.gear]);
  for(let j=0;j<20/step&&p.v>0;j++){
   p.throttle=0;p.braking=1;
   const soil=trailForces(step,p.v);
   driveTrain(step,p.v,soil);seen.add(p.gear);
   resolveTires(step,false,true,false,p.v,surfaceData[0],soil,false,false)
  }
  assert.ok(p.gear===1&&p.v===0&&seen.size===bike.count,bike.code+' automatic downshift')
 }
 assert.ok(gears.some(g=>g>3));
 console.log('Passed full automatic gear range. Narrow trail peak gears',gears.join(', '));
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
 assert.ok(slow.fall&&!supported.fall);
 assert.ok(corner(4.4,-1).fall);
 assert.ok(corner(11,1).fall);
 assert.deepEqual(corner(11,1),corner(11,0));
 setup(0,narrow);
 const leanAt=(angle,v=4.1)=>{
  p.lean=angle*degree;p.v=v;
  for(let i=0;i<30;i++)extendLeg(step,false,false);
  return p.leg
 };
 assert.equal(leanAt(-16),0);assert.equal(leanAt(16),0);
 keys.ArrowLeft=true;assert.equal(leanAt(-9),-1);
 delete keys.ArrowLeft;assert.equal(leanAt(-16),0);
 keys.ArrowRight=true;assert.equal(leanAt(0),1);assert.equal(leanAt(15,8),0);
 assert.equal(leanAt(15,0),1);p.air=true;assert.equal(leanAt(-15),0);
 p.air=false;delete keys.ArrowRight;p.standing=true;leanAt(0);
 assert.ok(p.stand>.8);keys.ArrowLeft=true;leanAt(-15);assert.ok(p.stand<.1);delete keys.ArrowLeft;
 for(let i=0;i<48;i++)extendLeg(step,true,false);
 assert.equal(p.leg,0);
 assert.ok(sample(span(2,.55),4).chatter>sample(span(31,.5),4).chatter);
 // 以 0.0.28 的行進中抬輪操作檢查所有車種。
 let started=false,mode='ride';
 function spray(){}
 function rand(){return .5}
 // 全部路線仍在空氣牆內，測試最大車身、四個方向、角落及逆向推行。
 const {left,right,top,bottom}=rideBounds;
 for(const track of tracks)for(const a of track.list){
  assert.ok(a.x>left+4&&a.x<right-4&&a.z>top+4&&a.z<bottom-4)
 }
 for(const [i,bike] of bikes.entries()){
  for(const [x,z,vx,vz] of [[left,40,-12,0],[right,40,12,0],[0,top,0,-12],[0,bottom,0,12],[left,bottom,-9,9]]){
   setup(i,start);Object.assign(p,{x,z,vx,vz,v:hypot(vx,vz)});
   confineRide(step);
   const pad=bike.base/2+max(bike.front,bike.back);
   assert.ok(p.x>=left+pad&&p.x<=right-pad&&p.z>=top+pad&&p.z<=bottom-pad);
   assert.ok(!p.fall&&!p.v&&!p.vx&&!p.vz);
   assert.equal(p.walls[0].age===0,!!vx);assert.equal(p.walls[1].age===0,!!vz)
  }
 }
 setup(0,start);Object.assign(p,{x:right,z:0,vx:3,vz:8,v:hypot(3,8),heading:atan2(3,-8)});
 confineRide(step);
 assert.ok(!p.fall&&p.v===8&&p.vz===8&&!p.vx);
 setup(0,start);Object.assign(p,{x:-6,z:top+1.15,v:16,heading:0});
 contactRide(0,true);keys.KeyW=true;
 for(let j=0;j<100;j++)simulate(step);
 const wallZ=p.z;
 assert.ok(!p.fall&&p.v===0&&p.walls[1].age>.65&&p.walls[1].quiet<.05);
 delete keys.KeyW;keys.KeyS=true;
 for(let j=0;j<180;j++)simulate(step);
 assert.ok(p.z>wallZ+.1&&p.walls[1].quiet>1.12);
 p.heading=PI;p.z=wallZ;
 for(let j=0;j<100;j++)simulate(step);
 assert.ok(p.z===wallZ&&p.walk.atEdge&&!p.walk.speed&&!p.fall);
 delete keys.KeyS;keys.KeyW=true;
 for(let j=0;j<60;j++)simulate(step);
 assert.ok(p.z>wallZ+.05&&!p.walk.atEdge);
 delete keys.KeyW;
 console.log('Passed route clearance, four walls, corner, grazing, sustained input, backing and escape');
 function rollingLift(i,key,braking=false){
  setup(i,start);p.v=5;p.throttle=.72;
  keys.KeyW=true;keys[key]=true;keys.KeyS=braking;
  let peak=0;
  for(let j=0;j<54;j++){
   if(j===6)delete keys[key];
   rideStep(step);
   peak=max(peak,p.lift)
  }
  delete keys.KeyW;delete keys.KeyS;
  return peak
 }
 for(const [i,bike] of bikes.entries()){
  const peak=rollingLift(i,'ShiftLeft');
  assert.ok(peak>9*degree&&p.activeLift,bike.code);
  assert.equal(rollingLift(i,'Space'),0);
  assert.equal(rollingLift(i,'ShiftRight'),peak);
  assert.equal(rollingLift(i,'ShiftLeft',true),0)
 }
 setup(0,start);p.v=5;p.throttle=.82;keys.KeyW=true;
 for(let i=0;i<30;i++)rideStep(step);
 assert.ok(!p.activeLift&&p.lift===0);
 keys.ShiftRight=true;rideStep(step);
 assert.ok(p.activeLift&&p.lift>0&&p.burst>0);
 const first=p.burst;
 delete keys.ShiftRight;rideStep(step);keys.ShiftRight=true;rideStep(step);
 assert.ok(p.burst<first);
 delete keys.ShiftRight;delete keys.KeyW;
 setup(0,start);
 const neutral=rearShare();
 p.weight=-1;assert.ok(rearShare()<neutral);p.weight=1;assert.ok(rearShare()>neutral);
 p.weight=0;p.acc=3;assert.ok(rearShare()>neutral);p.acc=-3;assert.ok(rearShare()<neutral);
 p.acc=0;p.roadPitch=.1;assert.ok(rearShare()>neutral);p.roadPitch=-.1;assert.ok(rearShare()<neutral);
 setup(2,narrow);p.surface=2;p.v=3;p.throttle=1;p.rpm=b.shiftAt*.85;
 for(let j=0;j<32;j++)resolveTires(step,true,false,false,p.v,surfaceData[2],trailForces(step,p.v),true,false);
 assert.ok(p.rearSliding&&p.spinSpeed>1);
 p.throttle=0;
 for(let j=0;j<120;j++)resolveTires(step,false,false,false,p.v,surfaceData[2],trailForces(step,p.v),true,false);
 assert.ok(!p.rearSliding&&p.spinLoss<.01);
 automatic=false;
 for(const [i,bike] of bikes.entries()){
  setup(i,launchS);p.throttle=1;
  const soil=trailForces(step,0);
  manualShift(true);assert.equal(p.gear,1);
  keys.Space=true;keys.KeyW=true;
  for(let j=0;j<75;j++)rideStep(step);
  assert.ok(p.v===0&&p.rpm>b.idle*1.4&&p.clutch===1&&p.lift===0);
  for(let g=2;g<=b.count;g++){
   manualShift(true);assert.equal(p.gear,g);
   for(let j=0;j<48;j++)driveTrain(step,0,soil)
  }
  manualShift(true);assert.equal(p.gear,b.count);
  p.v=b.road[b.count-2];manualShift(false);assert.equal(p.gear,b.count);
  p.v=0;
  for(let g=b.count-1;g>0;g--){
   manualShift(false);assert.equal(p.gear,g);
   for(let j=0;j<48;j++)driveTrain(step,0,soil)
  }
  delete keys.Space;
  for(let j=0;j<36;j++)rideStep(step);
  assert.ok(p.v>0&&p.clutch===0);delete keys.KeyW;
  assert.equal(accelerate(i,launchS,5).gear,1)
 }
 console.log('Passed manual gearbox, clutch, overrev guard and assisted starts on 16 bikes');
 console.log('Passed 16 rolling wheelies, both Shift keys, braking, repeat input, weight transfer and rear slip');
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
 console.log('Passed leg support, turn, trunk and log hazards');
 let check=0,completed=false;
 function chime(){}
 function complete(){completed=true}
 for(const route of trails.filter(t=>!t.free)){
  setup(0,start);plan=route;completed=false;check=0;
  assert.equal(plan.nodes[0].s,launchS);
  for(const q of plan.nodes.filter(q=>q.metres<45)){
   p.x=q.x;p.z=q.z;navigate(step);
   assert.ok(!completed&&p.nav.metres<47,route.title+' outbound')
  }
  check=route.targets.length-1;
  for(let s=marks[118];s<=finish&&!completed;s+=.25){
   const q=at(s);p.x=q.x;p.z=q.z;navigate(step);
   assert.equal(completed,s>finish-.5,route.title+' return')
  }
  assert.ok(completed)
 }
 console.log('Passed outbound and finish tracking for all timed routes')
 for(const route of trails){
  plan=route;setup(0,launchS);trailTraffic.startRide();
  const {riders,pool,routePoint}=trailTraffic;
  assert.equal(riders.length,route.free?22:18);
  assert.equal(pool.length,6);
  for(const stage of route.stages.slice(1)){
   const a=routePoint(route,stage.begin-.01),b=routePoint(route,stage.begin);
   assert.ok(hypot(a.x-b.x,a.z-b.z)<.05,route.title+' junction')
  }
  for(let n=0;n<500;n++){trailTraffic.move(.1);trailTraffic.update()}
  assert.ok(riders.every(r=>Number.isFinite(r.x+r.z+r.speed+r.lean+r.stand)&&r.speed>=0));
  assert.ok(riders[0].d>35&&riders[1].d>35&&riders[2].d<500,route.title+' lot turn');
  trailTraffic.clear();assert.ok(!riders.length&&pool.every(o=>!o.root.visible&&!o.owner))
 }
 // 在同一車速下跨越升檔點，確認斷油、轉速落差和減速退檔。
 setup(0,launchS);trailTraffic.startRide();
 const other=trailTraffic.riders[2],bike=other.bike;
 other.load=.42;other.speed=bike.road[0]*bike.shiftAt*.71/bike.rev;
 other.rpm=other.speed*bike.rev/bike.road[0];const preShift=other.rpm;
 trailTraffic.motor(other,step);
 assert.ok(other.gear===2&&other.cut>0&&other.rpm<preShift);
 for(let i=0;i<72;i++)trailTraffic.motor(other,step);
 assert.ok(other.gear===2&&!other.cut&&other.throttle>.35);
 other.speed=other.load=0;trailTraffic.motor(other,step);
 assert.equal(other.gear,1);
 // 朝北追撞車尾、同向低速與橫向擦撞。貼近時仍完整繪製。
 function impactTest(speed,side=0){
  setup(0,launchS);trailTraffic.startRide();
  const r=trailTraffic.riders[0];
  Object.assign(p,{x:0,z:0,height:0,v:speed,vz:-speed,heading:0});
  Object.assign(r,{x:side,z:-1.93,speed:0,point:{fx:0,fz:-1}});
  trailTraffic.update();assert.equal(r.rig.opacity,1);
  trailTraffic.contact(step);
  return [p.v,p.kick,p.fall]
 }
 const bump=impactTest(3.6);assert.ok(bump[0]<1&&bump[1]>0&&!bump[2]);
 assert.ok(impactTest(9)[2]);assert.equal(impactTest(6,2)[0],6);
 assert.ok(impactTest(5,.32)[0]>impactTest(5)[0]);
 trailTraffic.clear();
 console.log('Passed traffic movement, junctions, parking loop and cleanup on all routes')
`);
runInNewContext(source.join('\n'),{T,V:(...x)=>new T.Vector3(...x),console,assert});
