// Exercise the same 120 Hz physics as the browser, with a flat road and no GPU.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('./vendor/three.min.js');
const read=name=>readFileSync('src/'+name+'.js','utf8');
const source=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain','data/terrain','datum','routes','field','data/trail','data/voices'].map(read);
const nav=read('navigation');
source.push(read('audio').split('const gearDigits=')[0],read('model/starting'),read('terrain').split('// 分段合併路面')[0],read('physics').split('const bikeShade=')[0],
 nav.slice(nav.indexOf('function guidePoint('),nav.indexOf('const cuePoints=')),
 nav.slice(nav.indexOf('function along('),nav.indexOf('function switchRoute(')),
 nav.slice(nav.indexOf('function navigate('),nav.indexOf('function navHUD(')),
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
 let b,selected,check=9;
 function resetSignal(){}
 let coneHits=0,shadowMoved=false;
 function hit(type){if(type==='cone')coneHits++}
 function tell(){}
 function chime(){}
 function wheelWater(){}
 function spray(){}
 function setup(i,dist,speed=0){
  clearDrive();
  selected=i;b=bikes[i];model={l:b.base/2,frontR:b.front,rearR:b.back};
  const m=plan.targets[8].metres+logOffsets[0];
  const a=along(m),q=along(m-dist-model.l);
  record.station={logs:[{a,m,half:1.4}],method:2,end:plan.targets[9]};
  record.practice={};
  resetState(q.s);p.neutral=false;p.surface=0;p.heading=q.heading;
  p.v=speed;p.vx=speed*q.fx;p.vz=speed*q.fz;
  contactRide(0,true)
 }
 H=new Float32Array(size);
 plan=lessonRoute;
 // 將真實輪距、不同方向與接觸方式投影到同一個地面座標系，使用正式實例矩陣。
 const cones=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
 const cone=practiceCone(100,new T.Object3D());
 practiceMarkers={cones,props:[cone],falling:[]};
 function impact(index,speed,side=0,{back=false,lift=0,air=false,rear=back,heading=0,miss=false}={}){
  setup(index,10);
  const fx=Math.sin(heading),fz=-Math.cos(heading),axle=(rear?-1:1)*model.l;
  p.nav.metres=100;p.heading=heading;p.lift=lift;p.air=air;
  p.v=back?0:speed;p.walk.speed=back?speed:0;
  p.vx=(p.v-p.walk.speed)*fx;p.vz=(p.v-p.walk.speed)*fz;
  p.vf=p.vr=p.kick=p.kickYaw=0;
  const [x,z]=[p.x+axle*fx-side*fz,p.z+axle*fz+side*fx];
  cone.origin.set(x,getHeight(x,z)+.018,z);resetPracticeCone(cone,0);
  coneHits=0;shadowMoved=false;
  practiceCones({},step);
  if(miss){
   assert.ok(!cone.fallen&&!coneHits&&!p.kick&&!shadowMoved);return
  }
  const after=back?p.walk.speed:p.v;
  assert.ok(after<speed&&after>speed*.9&&shadowMoved&&cone.fallen&&p.kick>0);
  assert.ok(rear?p.vr>0&&!p.vf:p.vf>0&&!p.vr);
  assert.ok(abs(hypot(p.vx,p.vz)-after)<1e-6);
  // 覆蓋連續接觸，倒下後不再碰撞。倒錐不給繞錐完成記號。
  const gate={passed:0,cleared:0,gates:[{cone,a:{x:p.x+fz,z:p.z-fx,fx,fz,s:p.s,heading},side:1,m:100}]};
  for(let i=0;i<145;i++)practiceCones(gate,step);
  assert.equal(gate.cleared,0);assert.equal(coneHits,1);assert.equal(practiceMarkers.falling.length,0);
  assert.equal(back?p.walk.speed:p.v,after);
  const dx=cone.pose.position.x-x,dz=cone.pose.position.z-z;
  assert.ok((dx*fx+dz*fz)*(back?-1:1)>0);
  assert.ok(abs(-dx*fz+dz*fx)>.4,b.code+' clear of following wheel');
  if(side)assert.ok((-dx*fz+dz*fx)*side>0);
  assert.ok(cone.pose.rotation.x<-PI/2&&!p.fall);
  resetPracticeCone(cone,0);
  assert.ok(!cone.fallen&&cone.pose.position.equals(cone.origin)&&!cone.pose.rotation.x);
  return {kick:p.kick,loss:speed-after,distance:hypot(dx,dz),yaw:p.kickYaw}
 }
 for(const i of bikes.keys()){
  const straight=impact(i,6),right=impact(i,6,.22),left=impact(i,6,-.22),slow=impact(i,1.5);
  assert.ok(straight.kick>right.kick&&straight.loss>left.loss&&left.yaw*right.yaw<0);
  assert.ok(straight.kick>slow.kick&&straight.distance>slow.distance);
  impact(i,.75,0,{back:true,heading:PI/2});
  impact(i,8,0,{lift:.65,rear:true});
  impact(i,8,0,{lift:.65,miss:true});
  impact(i,5,0,{air:true,miss:true});impact(i,0,0,{miss:true});impact(i,7,.34,{miss:true})
 }
 console.log('Passed 19 bikes: front/rear cone contact, glances, reverse, lift, air, no repeated hit and reset');
 practiceMarkers={props:[],falling:[]};
 // 用實際轉向、油門與彎內腳輸入跑完 8 字，包含兩次中央交叉及重疊的出口。
 const loop=plan.eight;
 check=legLesson;
 for(const q of loop.points)assert.ok(abs(dinghu.lateral(q.x,q.z))<6.48,'inside asphalt lane');
 for(let i=0;i<bikes.length;i++){
  setup(i,10,3);
  const q=along(loop.begin-5);
  record.station={eight:loop,from:loop.begin-5,end:plan.targets[6]};
  resetState(q.s);p.neutral=false;p.surface=0;p.heading=q.heading;p.nav={...q,metres:loop.begin-5,dist:0};
  p.v=3;p.vx=3*q.fx;p.vz=3*q.fz;contactRide(0,true);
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
   peak=max(peak,p.nav.dist);
   if(p.fall||p.stalled||peak>2)break
  }
  assert.ok(p.nav.metres>=loop.end&&peak<1&&!p.fall&&!p.stalled,b.code+' figure eight');
  assert.ok(record.practice.rightLeg&&record.practice.leftLeg&&record.practice.leg&&!p.leg,b.code+' peg returns');
 }
 // 同一個交叉點有兩個車頭方向。R 救援後必須回到同一支線。
 let rescues=0;
 function clearKeys(){clearDrive()}
 function clearSpray(){}
 for(const m of [loop.first-6,(loop.right+loop.second)/2,loop.left+12]){
  const q=along(m);
  p.nav=p.lastOnLine={...q,dist:0};
  rescue();
  for(let j=0;p.recovery&&j<recoverySeconds/step+1;j++)recoveryStep(step);
  assert.ok(!p.recovery,'rescue completed');
  assert.ok(hypot(p.x-q.x,p.z-q.z)<.45&&abs(delta(p.heading-q.heading))<.1,'rescue direction');
  assert.ok(abs(closestRoute(p.x,p.z).metres-m)<.45,'rescue progress')
 }
 console.log('Passed 19 figure eights, no straight-line credit, both inside legs, peg returns and rescue');
 check=9;record.station=null;
 const corner=plan.stages[2].end,end=plan.targets[11];
 assert.ok(end.z>-2&&end.z<2&&end.fz>.95);
 const incoming=along(corner-6),outgoing=along(corner+6);
 assert.ok(delta(outgoing.heading-incoming.heading)<-1.2);
 let last=guidePoint(corner-5);
 for(let m=corner-4.8;m<=corner+5;m+=.2){
  const next=guidePoint(m);
  assert.ok(next.x-last.x<.04&&next.z-last.z>-.03&&hypot(next.x-last.x,next.z-last.z)<.26);
  last=next
 }
 assert.ok(humpHeight(0)>.045&&humpHeight(.56)===0);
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
  // Check that the suggested rolling technique actually works with an obstacle ahead.
  const rolling=[false,false];
  for(const method of [0,1]){
   approaches:for(const gap of [3.1,2.5,3.8]){
    setup(i,7,clamp(.31*bikes[i].road[0],3,4.4));
    record.station.method=method;p.standing=method===1;
    const log=record.station.logs[0];
    let release=false;
    for(let n=0;n<550&&!p.logStop&&!p.backTime;n++){
     const d=(log.a.x-p.x)*log.a.fx+(log.a.z-p.z)*log.a.fz-model.l;
     if(!release){keys.KeyS=d<gap+1.7;keys.ArrowUp=d<gap?1:p.v<3.5?.32:0}
     simulate(step);
     if(p.overLog||p.lift>.44){
      release=true;delete keys.ArrowUp;delete keys.KeyS;keys.KeyW=true
     }
     if(record.practice.lift){
      assert.equal(record.practice.lift,liftMethods[method]);
      rolling[method]=true;
      break approaches
     }
    }
   }
  }
  if(!popFirst.has(b.code))assert.ok(rolling[1],b.code+' recommended standing approach');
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
  check=9;plan=lessonRoute;
  setup(i,10,4);plan=trails[0];record.station=null;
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
 console.log('Passed parking turn, hump profile and '+bikes.length+' bikes: log contact, backing, both shoulders, matching trail torque, 18 stationary crossings, GS no forced lift and off-target rejection')
}
source.push(practiceTest.toString().slice(practiceTest.toString().indexOf('{')+1,-1));
runInNewContext(source.join('\n'),{T,V:(...x)=>new T.Vector3(...x),console,assert});
