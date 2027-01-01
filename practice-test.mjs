// Exercise the same 120 Hz physics as the browser, with a flat road and no GPU.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('./vendor/three.min.js');
const read=name=>readFileSync('src/'+name+'.js','utf8');
const source=['math','random','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/terrain','datum','routes','field','data/trail','data/voices'].map(read);
const nav=read('navigation');
source.push(read('audio').split('const gearDigits=')[0],read('model/starting'),read('terrain').split('// 分段合併路面')[0],read('physics').split('const bikeShade=')[0],
 nav.slice(nav.indexOf('function chosenSpur('),nav.indexOf('const cuePoints=')),
 nav.slice(nav.indexOf('function along('),nav.indexOf('function switchRoute(')),
 nav.slice(nav.indexOf('function weavingAt('),nav.indexOf('function navHUD(')),
 read('recovery'),read('tutorial'));
const main=read('main'),camera=read('camera');
source.push(read('frame-rate'),
 main.slice(main.indexOf('function readSteering('),main.indexOf('function clearKeys(')),
 main.slice(main.indexOf('function advanceRide('),main.indexOf('function updateRideMatrices(')),
 camera.slice(camera.indexOf('const displayFields='),camera.indexOf('const riderSight=')));
function practiceTest(){
 const trailTraffic={move(){},contact(){},update(){}},keys={},ridePad={pull:null};
 const mode='ride',touchRide=false,publicRoom={active:false};
 let started=true;
 let b,selected,check=liftLesson;
 function resetSignal(){}
 let coneHits=0,rollHits=0,shadowMoved=false;
 function hit(type){if(type==='cone')coneHits++;if(type==='coneRoll')rollHits++}
 function tell(){}
 function chime(){}
 function wheelWater(){}
 function spray(){}
 function setup(i,dist,speed=0){
  clearDrive();
  selected=i;b=bikes[i];model={l:b.base/2,frontR:b.front,rearR:b.back};
  const m=plan.targets[liftLesson-1].metres+logOffsets[0];
  const a=along(m),q=along(m-dist-model.l);
 record.station={logs:[{a,m,half:1.4}],end:plan.targets[liftLesson]};
  record.practice={};
  resetState(q.s);p.neutral=false;p.surface=0;p.heading=q.heading;
  p.v=speed;p.vx=speed*q.fx;p.vz=speed*q.fz;
  contactRide(0,true)
 }
 H=new Float32Array(size);
 plan=lessonRoute;
 // 將真實輪距、不同方向與接觸方式投影到同一個地面座標系，使用正式實例矩陣。
 const cones=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
 const cone=practiceCone(new T.Object3D());
 practiceMarkers={cones,props:[cone]};
 // 尚未發動即可轉向。停在舵角、單輪離地和感測器的小幅漂移不應持續磨胎。
 for(const i of bikes.keys()){
  setup(i,10);p.ignitionPending=p.stalled=true;
  const {x,z}=p;
  function steer(seconds){
   let peak=0;
   for(let n=0;n<seconds/step;n++){simulate(step);peak=max(peak,p.turnRub)}
   return peak
  }
  keys.tilt=.001;
  assert.equal(steer(.4),0);
  keys.tilt=0;keys.ArrowRight=true;
  assert.ok(steer(1)>.25&&p.forkTurn>.4&&!p.turnRub,b.code+' full lock');
  keys.ArrowRight=false;
  assert.ok(steer(.6)>.25&&!p.turnRub);
  // A small alternating wobble stays inside the contact patch. A sustained
  // turn builds slip, then reverses only after unloading the old deflection.
  p.turnFlex=0;
  for(let n=0;n<120;n++){
   steeringContact(n%2?.006:-.006,step);
   assert.equal(p.turnRub,0)
  }
  for(let n=0;n<15;n++)steeringContact(.006,step);
  assert.ok(p.turnStroke>0&&p.turnRub>.1);
  const stroke=p.turnStroke,rub=p.turnRub;
  steeringContact(-.006,step);
  assert.ok(p.turnStroke===stroke&&p.turnRub<rub);
  for(let n=0;n<15;n++)steeringContact(-.006,step);
  assert.ok(p.turnStroke<0&&p.turnRub>.1);
  for(const v of [0,.8,1.65,4]){
   p.v=v;
   for(let n=0;n<30;n++)steeringContact(-.006,step);
   if(!v)assert.equal(p.turnRub,rub);
   else if(v<1.65)assert.ok(p.turnRub>0&&p.turnRub<rub);
   else assert.equal(p.turnRub,0)
  }
  p.v=0;p.fHub.gap=.05;keys.ArrowLeft=true;
  assert.equal(steer(.6),0);assert.ok(p.forkTurn<-.4&&p.x===x&&p.z===z)
 }
 console.log('Passed 19 stationary steering sweeps, reversals, roll-off, release, sensor jitter, full lock and wheel lift');
 // 固定輪跡的台架，保留兩端的實際避震、胎徑及車重。速度只由碰錐改變。
 function impact(index,speed,side=0,{back=false,lift=0,air=false,heading=0,stand=0,bank=0,hold=false,down=false,clearAxle=null}={}){
  setup(index,10);record.station={};
  const fx=sin(heading),fz=-cos(heading),sign=back?-1:1;
  const ahead=sign*(model.l+.83);
  p.heading=heading;p.lift=lift;p.stand=stand;p.lean=bank;
  p.v=back?0:speed;p.walk.speed=back?speed:0;
  p.vx=sign*speed*fx;p.vz=sign*speed*fz;
  const [x,z]=[p.x+ahead*fx-side*fz,p.z+ahead*fz+side*fx];
  cone.origin.set(x,getHeight(x,z)+.018,z);resetPracticeCone(cone,0);
  if(down){
   Object.assign(cone,{fallen:true,touched:true,angle:PI/2+atan2(.202,.5),fx:0,fz:-1,yawAtHit:0});
   drawCone(cone,0)
  }
  contactRide(0,true);coneHits=rollHits=0;shadowMoved=false;
  let samples=0,first=-1,front=-1,rear=-1,cf=0,cr=0,squeeze=0,brace=0,correct=0;
  const elapsed=1.8+(speed>0?4/speed:0);
  for(let n=0;n<elapsed/step;n++){
   if(!hold||front<0){
    p.x+=p.vx*step;p.z+=p.vz*step
   }else p.v=p.vx=p.vz=0;
   if(clearAxle)p[clearAxle].gap=.07;
   if(air){p.air=true;advancePracticeCones(step,fx*model.l,fz*model.l)}
   else contactRide(step);
   if(cone.touched&&first<0)first=n;
   if(p.coneFront>.005){samples++;if(front<0)front=n}
   if(p.coneRear>.005&&rear<0)rear=n;
   cf=max(cf,p.cf);cr=max(cr,p.cr);squeeze=max(squeeze,cone.squeeze);
   brace=max(brace,p.coneBrace);correct=max(correct,abs(p.coneCounter));
   assert.ok(Number.isFinite(p.height+p.lean+p.pitch+p.v+cone.pose.position.y));
   if(cone.touched){
    const e=cone.pose.matrix.elements;
    const floor=e[13]-.235*(abs(e[1])+abs(e[9]));
    assert.ok(abs(floor-.018)<1e-5)
   }
  }
  const dx=cone.pose.position.x-x,dz=cone.pose.position.z-z;
  const after=back?p.walk.speed:p.v;
  assert.ok(abs(hypot(p.vx,p.vz)-after)<1e-6);
  assert.ok(!cone.moving&&!p.fall&&p.coneBrace<.001);
  const result={samples,first,front,rear,cf,cr,squeeze,brace,correct,coneHits,rollHits,fallen:cone.fallen,
   kick:p.kick,loss:speed-after,slide:hypot(dx,dz),lateral:-dx*fz+dz*fx,yaw:p.kickYaw,risk:p.risk};
  if(!hold)assert.ok(cone.squeeze===0&&cone.contacts===0);
  if(!down)assert.equal(shadowMoved,!!coneHits);
  // 正確通過的一側，只有未撞倒的錐筒才能取得繞錐成果。
  if(!heading&&!air&&speed&&!hold&&(cone.fallen||!coneHits)){
   p.nav.metres=100;
   const gate={passed:0,cleared:0,gates:[{cone,a:{x:p.x-1,z:p.z,fx:0,fz:-1,s:p.s,heading},side:1,m:100}]};
   practiceCones(gate);
   assert.equal(gate.passed,1);assert.equal(gate.cleared,cone.fallen?0:1)
  }
  resetPracticeCone(cone,0);
  assert.ok(!cone.touched&&!cone.contacts&&!cone.fallen&&cone.pose.position.equals(cone.origin)&&!cone.pose.rotation.x);
  return result
 }
 for(const i of bikes.keys()){
  for(const speed of [1.5,4,8,13]){
   const r=impact(i,speed);
   if(!i)console.log('Cone m/s, axle delay (ms), speed loss (%)',speed,Math.round(1000*(r.rear-r.front)*step),(100*r.loss/speed).toFixed(2));
   assert.ok(r.first>=0&&r.first<r.front&&r.front<r.rear&&r.rollHits===2&&r.coneHits===1,b.code+' '+speed+' '+JSON.stringify(r));
   assert.ok(r.cf>.003&&r.cr>.003&&r.squeeze>.6&&r.brace>0&&r.fallen&&r.loss>0&&r.loss<speed*.1);
   assert.ok(abs((r.rear-r.front)*step-b.base/speed)<.12+b.base/speed*.15)
  }
  const direct=impact(i,6),left=impact(i,6,-.22),right=impact(i,6,.22),slow=impact(i,1.5);
  const crossed=[0,30,60,90].map(deg=>impact(i,6,0,{heading:deg*PI/180,down:true}));
  if(!i)console.log('Downed cone 0/30/60/90°, front contact (ms)',crossed.map(r=>Math.round(1000*r.samples*step)));
  for(const r of crossed)assert.ok(!r.coneHits&&r.rollHits===2&&r.front>=0&&r.rear>r.front&&!r.slide,JSON.stringify(r));
  assert.ok(crossed[0].samples>crossed[3].samples);
  assert.ok(direct.kick>right.kick&&direct.loss>left.loss&&left.yaw*right.yaw<0);
  assert.ok(left.lateral<0&&right.lateral>0&&right.rear<0&&right.correct>0);
  assert.ok(direct.kick>slow.kick&&direct.loss>slow.loss&&direct.slide>slow.slide);
  const frontOnly=impact(i,6,0,{down:true,clearAxle:'rHub'}),rearOnly=impact(i,6,0,{down:true,clearAxle:'fHub'});
  assert.ok(frontOnly.front>=0&&frontOnly.rear<0&&frontOnly.rollHits===1);
  assert.ok(rearOnly.front<0&&rearOnly.rear>=0&&rearOnly.rollHits===1);
  const back=impact(i,.75,0,{back:true,heading:PI/2});
  assert.ok(back.rear>=0&&back.front>back.rear&&back.rollHits===2,JSON.stringify(back));
  const lift=impact(i,8,0,{lift:.65});
  assert.ok(lift.front<0&&lift.rear>=0&&lift.rollHits===1,JSON.stringify(lift));
  for(const miss of [impact(i,5,0,{air:true}),impact(i,0),impact(i,7,.37)]){
   assert.ok(!miss.coneHits&&!miss.rollHits&&!miss.loss&&!miss.kick&&!miss.fallen)
  }
  assert.equal(impact(i,4,0,{hold:true}).rollHits,1);
  const sit=impact(i,6,.15,{bank:.4}),stand=impact(i,6,.15,{bank:.4,stand:1});
  assert.ok(sit.risk>stand.risk&&stand.risk>0&&stand.kick<sit.kick);
  assert.ok(!impact(i,2,.266).fallen)
 }
 console.log('Passed 19 bikes: two independent axles, four speeds, stand, bank, reverse, glances, airborne, stationary, wheelie and reset');
 // 用實際轉向、油門與彎內腳輸入跑完 8 字，包含兩次中央交叉及重疊的出口。
 const loop=plan.eight,markers=figureEightCones(loop);
 const clearance=Math.min(...markers.map(item=>Math.min(...loop.points.map(q=>hypot(q.x-item.origin.x,q.z-item.origin.z)))));
 assert.equal(markers.length,2);
 assert.ok(clearance>=loop.radius-.05);
 for(const [i,t] of [loop.near,loop.far].entries()){
  const [x,z]=academy.pad.point(0,t);
  assert.ok(hypot(markers[i].origin.x-x,markers[i].origin.z-z)<.01)
 }
 console.log('Figure eight markers and closest centreline distance',markers.length,clearance);
 practiceMarkers={cones:new T.InstancedMesh(cones.geometry,cones.material,markers.length),props:markers};
 check=legLesson;
 assert.equal(plan.targets.length,9);
 assert.equal(lessonItems.length,plan.targets.length);
 assert.deepEqual(lessonItems.map(item=>item[1]),['launch','upshift','third','gates','fourth','downshift','leg','stand','lift']);
 assert.ok(plan.targets[gateLesson].metres-plan.targets[thirdLesson].metres>140);
 assert.ok(plan.targets[fourthLesson].metres<500);
 for(let m=0;m<academy.end;m+=.7){
  const q=at(academy.start+m),hit=nearest(q.x,q.z);
  assert.ok(q.x>rideBounds.right&&hit.dist<.001&&abs(hit.s-q.s)<.001);
  assert.equal(getHeight(q.x,q.z),0)
 }
 assert.ok(lessonItems[gateLesson][2]===3&&lessonItems[downLesson][2]===4);
 assert.equal(lessonItems[8][1],'lift');
 const entryBands=eightOffsets.map(d=>({m:loop.begin+d,a:along(loop.begin+d),half:2.18}));
 assert.ok(entryBands[0].m>plan.targets[legLesson-1].metres&&entryBands[1].m<loop.begin);
 // Check the actual rendered plane transforms, including both visits to the crossing.
 const worldReady=true,twinSpurs=[],matrix=new T.Matrix4(),up=new T.Vector3();
 guideGroup={};activeFlag={};
 arrows=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),19);
 arrows.userData={eye:new T.Vector2(),clock:{},phase:new T.InstancedBufferAttribute(new Float32Array(19),1),marker:new T.Object3D()};
 record.station={eight:loop,end:plan.targets[legLesson]};
 for(let m=loop.begin-15;m<loop.end;m+=.31){
  const q=along(m);
  p.x=q.x;p.z=q.z;p.s=q.s;p.nav=closestRoute(p.x,p.z);
  assert.ok(abs(p.nav.metres-m)<(q.eight?.04:.72),'branch at '+m);
  updateGuide(m);
  assert.equal(arrows.count,6);
  for(let j=0;j<arrows.count;j++){
   const d=arrows.userData.phase.getX(j);
   assert.ok(d>=p.nav.metres-.001&&d<=p.nav.metres+10.81);
   const a=along(d);
   arrows.getMatrixAt(j,matrix);up.set(0,1,0).transformDirection(matrix);
   assert.ok(hypot(matrix.elements[12]-a.x,matrix.elements[14]-a.z)<.001);
   assert.ok(up.x*a.fx+up.z*a.fz>.998,'wrong direction at '+d)
  }
 }
 // A slightly wide far turn must not send the rider straight down the exit.
 const apex=(loop.first+loop.right)/2;
 p.nav={metres:apex};
 const wide=closestRoute(...academy.pad.point(2.8,loop.far+7.5));
 assert.ok(wide.metres>apex&&wide.metres<loop.right);
 assert.ok(closestRoute(...academy.pad.point(4.8,loop.far+14)).metres>loop.left);
 for(const q of loop.points)assert.ok(abs(academy.pad.lateral(q.x,q.z))<6.48,'inside asphalt lane');
 for(let i=0;i<bikes.length;i++){
  setup(i,10,3);
  markers.forEach(resetPracticeCone);coneHits=rollHits=0;
  const start=loop.begin-18,q=along(start);
  record.station={eight:loop,from:start,end:plan.targets[legLesson],bands:entryBands};
  resetState(q.s);p.neutral=false;p.surface=0;p.heading=q.heading;p.nav={...q,metres:start,dist:0};
  p.v=3;p.vx=3*q.fx;p.vz=3*q.fz;contactRide(0,true);
  const hits=[0,0],raised=[false,false];
  let peak=0;
  for(let j=0;j<8200&&p.nav.metres<loop.end;j++){
   const m=p.nav.metres,target=along(m+2.5);
   const aim=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
   keys.tilt=clamp(Math.atan(2*b.base*sin(aim)/2.5)/b.lock,-1,1);
   keys.ArrowUp=p.v<2.9?.36:0;
   const side=eightSide(loop,m);
   // 直線上預先伸腿又收回，不可取得彎道成果。
   keys.KeyD=side===1||m<loop.begin+4;keys.KeyA=side===-1;
   if(m<loop.first)assert.ok(!p.practiceLeg&&!record.practice.rightLeg);
   if(m>loop.right+4&&m<loop.second)assert.ok(record.practice.rightLeg&&!record.practice.leg);
   simulate(step);
   for(const [k,wheel] of [p.fHub,p.rHub].entries()){
    if(wheel.road>.01&&!raised[k])hits[k]++;
    raised[k]=wheel.road>.01
   }
   peak=max(peak,p.nav.dist);
   if(p.fall||p.stalled||peak>2)break
  }
  assert.ok(p.nav.metres>=loop.end&&peak<1&&!p.fall&&!p.stalled,b.code+' figure eight');
  assert.deepEqual(hits,[2,2],b.code+' figure eight approach');
  assert.ok(record.practice.rightLeg&&record.practice.leftLeg&&record.practice.leg&&!p.leg,b.code+' peg returns');
  assert.ok(!coneHits&&!rollHits,b.code+' clear of every marker');
 }
 // 同一個交叉點有兩個車頭方向。R 救援後必須回到同一支線。
 let rescues=0;
 function clearKeys(){clearDrive()}
 function clearSpray(){}
 // 行進、逆行與原地轉動都走正式導航回呼。兩次經過中央不得互相借用進度。
 const crossing=(loop.right+loop.second)/2,firstCross=loop.first-(loop.second-loop.right)/2;
 function rideTo(q,yaw=q.heading){
  Object.assign(p,{x:q.x,z:q.z,heading:yaw});
  navigate(step)
 }
 function enterAt(m){
  const q=along(m);
  resetState(q.s);
  p.nav=p.lastOnLine={...q,dist:0};
  rideTo(q)
 }
 for(const [m,wrong,target] of [[firstCross,crossing,'遠錐右彎'],[crossing,firstCross,'近錐左彎']]){
  for(const side of [-1,1]){
   enterAt(m);
   const anchor=p.lastOnLine;
   for(let n=1;n<=120;n++){
    const q=along(wrong+side*n/10);
    rideTo(q,q.heading+(side<0?PI:0));
    assert.ok(abs(p.nav.metres-m)<.05&&p.nav.rejoin,'wrong crossing must not advance');
    assert.equal(p.lastOnLine,anchor)
   }
   const path=p.nav.rejoin.path;
   assert.ok(lessonWarning().includes(target));
   updateGuide(m);
   assert.equal(arrows.count,6);
   for(let i=0;i<6;i++){
    arrows.getMatrixAt(i,matrix);up.set(0,1,0).transformDirection(matrix);
    const a=path[i+1];
    assert.ok(hypot(matrix.elements[12]-a.x,matrix.elements[14]-a.z)<.001);
    assert.ok(up.x*sin(a.heading)-up.z*cos(a.heading)>.999)
   }
   // Returning on the wrong tangent must not release the correction at the intersection.
   rideTo(along(wrong));assert.ok(p.nav.rejoin);
   for(let n=0;n<35;n++)rideTo(along(m),along(m).heading+.92+.02*sin(n));
   assert.ok(p.nav.rejoin);
   rideTo(along(m+1));
   assert.ok(!p.nav.rejoin&&abs(p.nav.metres-m-1)<.05);
   updateGuide(m);assert.ok(!arrows.userData.path);
   for(let d=1;d<16;d+=.15){
    rideTo(along(m+d));
    assert.ok(!p.nav.rejoin&&abs(p.nav.metres-m-d)<.05)
   }
  }
 }
 for(const m of [apex,(loop.left+loop.second)/2]){
  enterAt(m);
  for(let d=0;d<15;d+=.1){
   const q=along(m-d);rideTo(q,q.heading+PI);
   assert.ok(abs(p.nav.metres-m)<.05&&p.nav.rejoin)
  }
  assert.match(lessonWarning(),/方向相反/);
  rideTo(along(m+9));
  assert.ok(!p.nav.rejoin&&abs(p.nav.metres-m-9)<.45,'merge ahead on the same arc')
 }
 enterAt(firstCross);
 for(let d=0;d<=6;d+=.1){
  const q=along(firstCross);
  rideTo({...q,x:q.x+d*q.fz,z:q.z-d*q.fx})
 }
 assert.ok(p.nav.rejoin);
 rideTo(along(firstCross+2));assert.ok(!p.nav.rejoin);
 enterAt(firstCross);
 rideTo(along(crossing));
 rideTo(along(loop.end+8));
 assert.ok(!p.nav.rejoin&&p.nav.metres>loop.end,'optional exercise must not lock the rest of the lap');
 console.log('Passed both crossing visits, 4 wrong branches, heading jitter, reverse, side drift, rejoin and open exit');
 // 人工調頭後，從錯線上距中央 7 m 處瞄準 HUD 的第二支箭頭，用實際轉向及懸吊接回。
 for(const [m,wrong] of [[firstCross,crossing],[crossing,firstCross]])for(const side of [-1,1]){
  const q=along(wrong+side*7),yaw=q.heading+(side>0?PI:0);
  for(const i of bikes.keys()){
   setup(i,10,3);
   markers.forEach(resetPracticeCone);coneHits=rollHits=0;
   record.station={eight:loop,from:loop.begin-18,end:plan.targets[legLesson]};
   resetState(q.s);
   Object.assign(p,{neutral:false,surface:0,x:q.x,z:q.z,heading:yaw,v:2.4,vx:2.4*sin(yaw),vz:-2.4*cos(yaw)});
   p.nav=p.lastOnLine={...along(m),dist:0};
   contactRide(0,true);navigate(step);
   assert.ok(p.nav.rejoin);
   let transitions=0;
   for(let j=0;j<1200&&p.nav.metres<=m+12&&!p.fall&&!p.stalled;j++){
    const back=p.nav.rejoin,aim=back?.path[2]||along(p.nav.metres+2.5);
    const turn=delta(atan2(aim.x-p.x,p.z-aim.z)-p.heading);
    keys.tilt=clamp(Math.atan(2*b.base*sin(turn)/2.5)/b.lock,-1,1);
    keys.ArrowUp=p.v<2.65?.36:0;
    simulate(step);
    if(!!back!==!!p.nav.rejoin)transitions++
   }
   assert.ok(p.nav.metres>m+12&&transitions===1&&!p.fall&&!p.stalled&&!coneHits&&!rollHits,b.code+' rejoin '+m+' side '+side)
  }
 }
 clearDrive();
 console.log('Passed',bikes.length*4,'physical rejoins after turning back on a wrong branch');
 for(const m of [firstCross,crossing,loop.left+12]){
  const q=along(m);
  enterAt(m);rideTo(q,q.heading+PI);assert.ok(p.nav.rejoin);
  rescue();
  for(let j=0;p.recovery&&j<recoverySeconds/step+1;j++)recoveryStep(step);
  assert.ok(!p.recovery,'rescue completed');
  assert.ok(hypot(p.x-q.x,p.z-q.z)<.45&&abs(delta(p.heading-q.heading))<.1,'rescue direction');
  assert.ok(abs(closestRoute(p.x,p.z).metres-m)<.45,'rescue progress')
 }
 console.log('Passed 19 figure eights, no straight-line credit, both inside legs, peg returns and rescue');
 check=liftLesson;record.station=null;
 const end=plan.targets[liftLesson];
 setup(0,2);
 resetState(academy.start+academy.stop);p.neutral=false;p.braking=1;
 p.d=3.5;lessonPractice(step);assert.ok(!record.practice.stop);
 p.d=0;p.v=2;lessonPractice(step);assert.ok(!record.practice.stop);
 p.v=0;lessonPractice(step);assert.ok(record.practice.stop&&p.waitBrakeRelease);
 console.log('Passed targeted stop and moving/off-box rejection');
 assert.ok(abs(end.x-3000)<1e-6&&end.z===400&&end.fx<-.99);
 for(const corner of [500,academy.south,academy.south+300+loop.extra,academy.west+loop.extra]){
  const a=guidePoint(corner-.1),b=guidePoint(corner+.1);
  assert.ok(hypot(a.x-b.x,a.z-b.z)<.21&&abs(delta(a.heading-b.heading))<.01)
 }
 assert.ok(humpHeight(0)>.045&&humpHeight(.56)===0);
 const standFrom=plan.targets[standLesson-1].metres;
 const bands=humpOffsets.map(d=>({a:along(standFrom+d),half:2.18}));
 assert.equal(bands.length,5);
 const liftFrom=plan.targets[liftLesson-1].metres;
 const approachBands=slowOffsets.map(d=>({a:along(liftFrom+d),half:2.18}));
 assert.equal(approachBands.length,2);
 assert.ok(logOffsets[0]-slowOffsets.at(-1)>=15);
 for(const i of bikes.keys()){
  // Front / rear contact timing comes from axle positions, not a timer or animation.
  setup(i,3,6);
  const band=record.station.logs[0].a;
  record.station={bands:[{a:band,half:1.4}]};
  const times=[null,null],peaks=[0,0];
  for(let n=0;n<220;n++){
   const d=6*n*step-2;
   p.x=band.x+d*band.fx;p.z=band.z+d*band.fz;p.heading=band.heading;
   contactRide(step);
   for(const [k,w] of [p.fHub,p.rHub].entries()){
    if(times[k]===null&&w.road>.002)times[k]=n*step;
    peaks[k]=max(peaks[k],k?p.cr:p.cf)
   }
  }
  assert.ok(times[0]>0&&abs(times[1]-times[0]-b.base/6)<=step+.00001,b.code+' wheelbase delay');
  assert.ok(peaks.every(x=>x>.012)&&abs(p.cf)+abs(p.cr)<.002,b.code+' stroke and settling');
  // Follow the teaching line and count independent wheel contacts across the full set.
  setup(i,3,6);
  record.station={bands};
  const hits=[0,0],raised=[false,false];
  for(let d=0;d<36;d+=6*step){
   const at=along(standFrom+d);
   p.x=at.x;p.z=at.z;p.heading=at.heading;
   contactRide(step);
   for(const [k,wheel] of [p.fHub,p.rHub].entries()){
    if(wheel.road>.01&&!raised[k])hits[k]++;
    raised[k]=wheel.road>.01
   }
  }
  assert.ok(hits.every(count=>count===5),b.code+' front/rear hump contacts '+hits);
  record.station={bands:approachBands};
  const peaksBeforeLog=[0,0],over=[false,false];
  for(let d=0;d<logOffsets[0]-3;d+=6*step){
   const at=along(liftFrom+d);
   p.x=at.x;p.z=at.z;p.heading=at.heading;
   contactRide(step);
   for(const [k,wheel] of [p.fHub,p.rHub].entries()){
    if(wheel.road>.01&&!over[k])peaksBeforeLog[k]++;
    over[k]=wheel.road>.01
   }
  }
  assert.deepEqual(peaksBeforeLog,[2,2],b.code+' approach bumps');
  // Rolling techniques can still cross a log, but cannot earn a stopped clutch launch.
  const rolling=[false,false];
  for(const method of [0,1]){
   approaches:for(const gap of [3.1,2.5,3.8]){
    setup(i,7,clamp(.31*bikes[i].road[0],3,4.4));
    p.standing=method===1;
    const log=record.station.logs[0];
    let release=false;
    for(let n=0;n<550&&!p.logStop&&!p.backTime;n++){
     const d=(log.a.x-p.x)*log.a.fx+(log.a.z-p.z)*log.a.fz-model.l;
     if(!release){keys.KeyS=d<gap+1.7;keys.ArrowUp=d<gap?1:p.v<3.5?.32:0}
     simulate(step);
     if(p.overLog||p.lift>.44){
      release=true;delete keys.ArrowUp;delete keys.KeyS;keys.KeyW=true
     }
     assert.ok(!record.practice.lift);
     if(p.overLog){
      assert.equal(p.liftKind,liftMethods[method]);
      for(let j=0;j<240&&p.activeLift;j++)simulate(step);
      assert.ok(!p.activeLift&&!p.overLog&&!record.practice.lift,b.code+' rolling pass cleared at landing');
      rolling[method]=true;
      break approaches
     }
    }
   }
  }
  if(!deepShiftBikes.has(b.code))assert.ok(rolling[1],b.code+' standing approach');
  if(!i)assert.ok(rolling[0],'CRF seated power crossing');
  setup(i,4,4);keys.ArrowUp=.36;
  for(let j=0;j<120&&!p.logStop;j++)simulate(step);
  assert.ok(p.logStop&&p.v===0&&!record.practice.lift,b.code+' tyre blocked');
  assert.match(logRetreatHint(),/後退/);
  const before=p.x;
  delete keys.ArrowUp;keys.Space=keys.ArrowDown=true;
  for(let j=0;j<120;j++)simulate(step);
  assert.ok(!p.logStop&&p.walk.active&&p.x>before+.1,b.code+' back away');
  keys.ArrowRight=true;
  for(let j=0;j<180;j++)simulate(step);
  assert.doesNotMatch(logRetreatHint(),/後退/);
  assert.ok(p.walk.look<-.98&&p.forkTurn>0,b.code+' right shoulder');
  delete keys.ArrowRight;
  for(let j=0;j<43;j++)simulate(step);
  assert.ok(p.walk.look<-.98);
  keys.ArrowLeft=true;
  for(let j=0;j<180;j++){
   const a=p.walk.look;
   simulate(step);
   assert.ok(abs(p.walk.look-a)<.045,'no camera snap')
  }
  assert.ok(p.walk.look>.98&&p.forkTurn<0);
  clearDrive();
  for(let j=0;j<106;j++)simulate(step);
  assert.equal(p.walk.look,0);
  setup(i,6,3);
  p.standing=keys.KeyS=keys.Space=keys.ArrowUp=true;
  for(let n=0;n<54;n++)simulate(step);
  const rollingCharge=clutchCharge();
  assert.ok(p.v>1&&rollingCharge>.11,b.code+' rolling release');
  plan=trails[0];
  assert.equal(clutchCharge(),rollingCharge,b.code+' identical clutch energy on trail');
  plan=lessonRoute;
  delete keys.Space;simulate(step);
  assert.ok(p.impulse>0&&!p.stillPop&&!record.practice.lift,b.code+' moving release cannot count as standing start');
  const sample={...p,clutch:0,coupling:1,throttle:1};
  for(const course of [lessonRoute,trails[0]]){
   plan=course;p={...sample};
   onRearWheel(step,false,p.v,{thrust:0});
   assert.equal(p.activeLift,false,b.code+' unloaded tyre cannot lift');
   onRearWheel(step,false,p.v,{thrust:15});
   assert.ok(p.activeLift&&!p.liftFromStop,b.code+' actual thrust required');
   const pose=[p.lift,p.pitchRate,p.liftKind];
   if(course===lessonRoute)sample.reference=pose;
   else assert.deepEqual(pose,sample.reference)
  }
  plan=lessonRoute;
  for(const clearance of [.54,.80]){
   setup(i,clearance);
   p.standing=keys.KeyS=keys.Space=keys.ArrowUp=true;
   for(let n=0;n<180&&clutchCharge()<.95;n++)simulate(step);
   assert.ok(clutchCharge()>=.95&&p.v<.06,b.code+' stationary charge');
   delete keys.Space;
   let crossed=false;
   for(let n=0;n<320&&!record.practice.lift;n++){
    simulate(step);
    if(p.overLog){
     crossed=true;delete keys.ArrowUp;delete keys.KeyS;keys.KeyW=true
    }
    if(!crossed||p.activeLift||p.air)assert.ok(!record.practice.lift,'early credit')
   }
   // The standard trace cannot lift the heavy GS. Never increase thrust for a training result.
   assert.equal(record.practice.lift,b.code==='GS'?undefined:liftMethods[2],b.code+' stationary crossing');
   if(b.code==='GS')assert.ok(!p.overLog&&!crossed&&p.logStop);
  }
  setup(i,7);
  p.standing=keys.KeyS=keys.Space=keys.ArrowUp=true;
  for(let n=0;n<105;n++)simulate(step);
  delete keys.Space;
  let lifted=false;
  for(let n=0;n<164;n++){
   simulate(step);
   if(p.lift>liftAngle){lifted=true;delete keys.ArrowUp;delete keys.KeyS;keys.KeyW=true}
  }
  assert.equal(lifted,b.code!=='GS',b.code+' reference launch');
  assert.ok(!record.practice.lift,b.code+' no credit away from log')
 }
 // Replay precisely the same timestamped controls through the real accumulator.
 // Presentation sampling must never modify a timed run or the next physics step.
 const steeringEvents=[];
 let elapsed=0,pendingScene=0,ticks=0;
 function easeMapHeading(){}
 function animateSpray(){}
 function recordTrip(){ticks++}
 function replay(i,hz,cap,swap=false){
  check=liftLesson;plan=lessonRoute;
  setup(i,10,4);plan=trails[0];record.station=null;
  resetState(tracks[33].from+130);p.neutral=false;p.v=4;p.vx=4*sin(p.heading);p.vz=-4*cos(p.heading);
  ticks=elapsed=accum=pendingScene=0;camReset=false;
  const clock=createFrameRate();
  clock.choose(cap);
  for(const [at,code,down] of [[17,'ArrowUp',1],[195,'ArrowRight',1],[252,'ArrowRight',0],
   [314,'ArrowUp',0],[333,'Space',1],[380,'ShiftLeft',1],[440,'Space',0],[545,'ArrowUp',1],
   [664,'ArrowLeft',1],[729,'ArrowLeft',0],[987,'ArrowUp',0],[1055,'ArrowDown',1],[1177,'ArrowDown',0]]){
   steeringEvents.push({at,code,down})
  }
  const path=[];
  for(let n=1;n<=2*hz;n++){
   if(swap&&n===hz)clock.choose(120);
   const time=1000*n/hz,draw=clock.pulse(time,'ride');
   const dt=advanceRide(1/hz,time,draw);
   pendingScene=draw?0:pendingScene+dt;
   if(draw){
    const sample=rideSample(accum/step);
    assert.ok(Number.isFinite(sample.x)&&Number.isFinite(sample.heading))
   }
   if(n%(hz/2)===0)path.push([p.x,p.z,p.heading,p.v,p.rpm,p.gear,p.pitch,p.lift,p.lean,p.clutch,elapsed,ticks])
  }
  assert.equal(ticks,240);assert.ok(Math.abs(elapsed-2)<1e-10);
  assert.equal(steeringEvents.length,0);
  return path
 }
 for(const i of bikes.keys()){
  const reference=replay(i,60,60);
  for(const test of [[120,60],[120,120],[144,60],[144,120],[240,60,true]]){
   assert.deepEqual(replay(i,...test),reference,b.code+' divergent replay '+test)
  }
 }
 console.log('Passed 19 timed physics replays at 60/120/144/240 Hz including a mid-ride switch');
 function clearDrive(){for(const key of Object.keys(keys))delete keys[key]}
 console.log('Passed academy turns, hump profile and '+bikes.length+' bikes: log contact, backing, both shoulders, matching trail torque, 18 stationary crossings, GS no forced lift and off-target rejection')
}
source.push(practiceTest.toString().slice(practiceTest.toString().indexOf('{')+1,-1));
runInNewContext(source.join('\n'),{T,V:(...x)=>new T.Vector3(...x),console,assert});
