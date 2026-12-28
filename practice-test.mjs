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
function practiceTest(){
 const trailTraffic={move(){},contact(){}},keys={},ridePad={pull:null};
 const mode='ride',touchRide=false,publicRoom={active:false};
 let started=true;
 let b,selected,check=9;
 function resetSignal(){}
 function hit(){}
 function tell(){}
 function chime(){}
 function wheelWater(){}
 function spray(){}
 function setup(i,dist,speed=0){
  clearDrive();
  selected=i;b=bikes[i];model={l:b.base/2,frontR:b.front,rearR:b.back};
  const m=plan.targets[8].metres+23;
  const a=along(m),q=along(m-dist-model.l);
  record.station={logs:[{a,m,half:1.4}],method:2,end:plan.targets[9]};
  record.practice={};
  resetState(q.s);p.neutral=false;p.surface=0;p.heading=q.heading;
  p.v=speed;p.vx=speed*q.fx;p.vz=speed*q.fz;
  contactRide(0,true)
 }
 H=new Float32Array(size);
 plan=lessonRoute;
 practiceMarkers={props:[],falling:[]};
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
  const before=p.x;
  delete keys.ArrowUp;keys.Space=keys.ArrowDown=true;
  for(let j=0;j<120;j++)simulate(step);
  assert.ok(!p.logStop&&p.walk.active&&p.x>before+.1,b.code+' back away');
  keys.ArrowRight=true;
  for(let j=0;j<180;j++)simulate(step);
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
  assert.ok(p.v>1&&clutchCharge()===0,b.code+' rolling release');
  plan=trails[0];
  assert.ok(clutchCharge()>.11,b.code+' low speed clutch still available on trails');
  plan=lessonRoute;
  delete keys.Space;simulate(step);assert.equal(p.impulse,0);
  setup(i,.54);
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
  assert.equal(record.practice.lift,liftMethods[2],b.code+' stationary crossing');
  setup(i,7);
  p.standing=keys.KeyS=keys.Space=keys.ArrowUp=true;
  for(let n=0;n<105;n++)simulate(step);
  delete keys.Space;
  let lifted=false;
  for(let n=0;n<164;n++){
   simulate(step);
   if(p.lift>liftAngle){lifted=true;delete keys.ArrowUp;delete keys.KeyS;keys.KeyW=true}
  }
  assert.ok(lifted&&!record.practice.lift,b.code+' no credit away from log')
 }
 function clearDrive(){for(const key of Object.keys(keys))delete keys[key]}
 console.log('Passed parking turn, hump profile and '+bikes.length+' bikes: log contact, backing, both shoulders, rolling rejection, stationary crossing and off-target rejection')
}
source.push(practiceTest.toString().slice(practiceTest.toString().indexOf('{')+1,-1));
runInNewContext(source.join('\n'),{T,V:(...x)=>new T.Vector3(...x),console,assert});
