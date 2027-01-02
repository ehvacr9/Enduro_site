// Deterministic bench using the production tyre, contact, attitude and suspension solvers.
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const code=['math','data/bikes','data/equipment','data/suspension','data/damping','suspension','powertrain'].map(read);
const terrain=read('terrain');
code.push(read('main').match(/function advanceRide\([^]*?\n}/)[0].replace('simulate(step)','benchStep(step)'),terrain.slice(terrain.indexOf('const surfaceData='),terrain.indexOf('function surfaceAt(')),
 terrain.slice(terrain.indexOf('const degree='),terrain.indexOf('function turnOverStep(')),
 read('physics').split('const bikeShade=')[0]);
function bench(assert){
 let b,selected,rough=false,benchStep;
 const mode='ride',rideLog={tick(){}};
 function readSteering(){}
 function rememberRide(){}
 function recordTrip(){}
 function easeMapHeading(){}
 const keys={},plan={free:true},record={},launchS=0;
 function launchPoint(){return {x:0,z:0,heading:0,y:0}}
 function resetSignal(){}
 function surfaceAt(){return 0}
 function hit(){}
 function woodResponse(){}
 function getHeight(x,z){return rough ? .06*sin(z*2)+.013*sin(z*13):0}
 function footprint(x,z,r,out){out.y=getHeight(x,z);out.stone=0;return out}
 const soil={traction:1,rough:.2,slide:0,viscous:0,chatter:0,rut:{depth:0,wall:0}};
 function setup(i,v=0){
  selected=i;b=bikes[i];model={l:b.base/2,frontR:b.front,rearR:b.back};
  rough=false;resetState(0);p.v=v;p.neutral=false;p.rpm=b.rev*.6;p.coupling=1;
  keys.ArrowDown=false
 }
 function tick(){
  contactRide(step);
  for(const a of [b.frontAxis,b.rearAxis]){
   const wheel=a.front?p.fHub:p.rHub;
   assert.ok(Number.isFinite(p.pitch+p.height+p.lean+wheel.speed+wheel.load+p[a.u]+p[a.v]),b.code);
   assert.ok(p[a.u]>=-a.droop&&p[a.u]<=a.limit&&wheel.y>=wheel.road-rideTuning.suspension.penetration-1e-6,b.code+' wheel bounds')
  }
 }
 function drive(i,rate){
  setup(i);let t=0;accum=0;
  benchStep=()=>{
    const brake=t>=240;
    p.throttle=brake?0:.75;p.braking=Number(brake);keys.ArrowDown=brake;
    resolveTires(step,!brake,brake,p.v,surfaceData[0],soil,false,false);
    cornerStep(step,0,0,soil,wheelForces);tick();
    if(t===239)assert.ok(p.v>1&&p.z<0,b.code+' acceleration');
    t++
  };
  for(let f=0;f<rate*4;f++)advanceRide(1/rate,(f+1)*1000/rate,false);
  assert.equal(t,480);assert.equal(p.v,0,b.code+' stop');
  return [p.z,p.acc,p.cf,p.cr,p.pitch]
 }
 function brake(i,weight){
  setup(i,17);p.weight=p.bal=weight;keys.ArrowDown=true;p.braking=1;
  let peak=0,load=0,dive=0;
  for(let n=0;n<360;n++){
   resolveTires(step,false,true,p.v,surfaceData[0],soil,false,false);
   tick();load=max(load,1-p.rearShare);peak=max(peak,p.rHub.gap);dive=max(dive,p.cf)
  }
  assert.ok((weight>0||dive>0)&&load>.6&&p.v===0&&p.rHub.gap<.001,b.code+' braking');
  return peak
 }
 function jump(i,weight){
  setup(i,10);p.weight=p.bal=weight;
  for(const w of [p.fHub,p.rHub])w.speed=3;
  p.vf=p.vr=-3;
  let angle=0,air=0;
  for(let n=0;n<480;n++){
   tick();if(p.air)air++;
   if(n===45)angle=p.pitch;
   if(n===60)p.bal=0
  }
  assert.ok(air>30&&!p.air&&abs(p.pitch)<.001&&abs(p.height)<.001,b.code+' touchdown');
  return angle
 }
 function surfaceRun(type,stone=0,brake=true){
  setup(0,13);p.surface=type;p.frontStone=p.rearStone=stone;
  p.braking=Number(brake);keys.ArrowDown=brake;
  resolveTires(step,false,brake,p.v,surfaceData[type],soil,type===2,type===1);
  // Compare with coasting on the same ground to exclude mud drag.
  const speed=p.v,buzz=p.buzz;
  return {decel:brake?surfaceRun(type,stone,false).speed-speed:0,speed,buzz}
 }
 const hard=surfaceRun(0),gravel=surfaceRun(1),mud=surfaceRun(2),rock=surfaceRun(0,.05);
 assert.ok(hard.decel>mud.decel&&hard.decel>gravel.decel&&hard.decel>rock.decel);
 assert.ok(rock.buzz>gravel.buzz&&gravel.buzz>hard.buzz);
 setup(0,10);p.stand=1;p.bal=-1;
 for(let n=0;n<60;n++)tick();
 assert.ok(p.preload>.8);
 p.bal=0;
 for(let n=0;n<60;n++)tick();
 assert.ok(p.preload<.01);
 let lifted=0,peak=0;
 for(let i=0;i<bikes.length;i++){
  assert.deepEqual(drive(i,60),drive(i,120));
  setup(i,12);rough=true;
  for(let n=0;n<1200;n++){
   p.z-=p.v*step;tick();
   assert.ok(abs(p.pitch)<.65&&abs(p.height)<.4,b.code+' rough road')
  }
  const forward=brake(i,-1),back=brake(i,1);
  if(forward>.01)lifted++;peak=max(peak,forward);
  assert.ok(forward>=back-.005&&forward<.62,b.code+' rear lift '+forward);
  const noseUp=jump(i,1),noseDown=jump(i,-1);
  assert.ok(noseUp>.02&&noseDown<-.02,b.code+' air control '+[noseUp,noseDown]);
  setup(i,13);p.air=true;p.steer=1;
  for(let n=0;n<60;n++)cornerStep(step,1,0,soil,wheelForces);
  assert.ok(p.heading>.1&&abs(p.heading-p.slip)<1e-7,b.code+' whip');
  setup(i,13);
  for(let n=0;n<90;n++)leanResponse(step,.47,0,1,1);
  assert.ok(p.lean>.2&&p.lean<.8);
  for(let n=0;n<120;n++)leanResponse(step,0,0,1,0);
  assert.ok(abs(p.lean)<.001,b.code+' recenter')
 }
 console.log(bikes.length,'bikes: identical 60/120 Hz, braking, flight, landing, lean. Rear lift >1cm:',lifted,'max m',peak);
 assert.ok(lifted>0)
}
const body=bench.toString();
new Function('assert',code.join('\n')+'\n'+body.slice(body.indexOf('{')+1,body.lastIndexOf('}')))(assert);
