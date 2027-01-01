const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=name=>fs.readFileSync('src/'+name+'.js','utf8');
const game=vm.runInNewContext([source('math'),source('data/bikes'),source('handling').split('function beginHandling')[0],
 '({calibrations,liftSeconds,handSpeed})'].join('\n'));
const {calibrations,liftSeconds,handSpeed}=game;
assert.equal(calibrations.length,21);
for(const {mass} of calibrations){
 const flat=liftSeconds(mass,0,0,1,0);
 assert.ok(flat>1&&flat<5);
 assert.ok(liftSeconds(mass,.2,-.3,1,.6)>flat);
 assert.ok(liftSeconds(mass,0,-.3,1,0)>liftSeconds(mass,0,-.3,-1,0));
 for(const lateral of [true,false]){
  const level=handSpeed(mass,0,lateral,0);
  assert.ok(level>0&&level<1.4);
  assert.ok(handSpeed(mass,.24,lateral,0)<level);
  assert.ok(handSpeed(mass,.24,lateral,.5)<handSpeed(mass,.24,lateral,0));
 }
}
for(const code of ['EXC','CRF','GS']){
 const {mass}=calibrations.find(b=>b.code===code);
 console.log(code,mass,liftSeconds(mass,0,0,1,0).toFixed(2),handSpeed(mass,.2,false,0).toFixed(2))
}
assert.ok(handSpeed(111,.2,false,0)>handSpeed(249,.2,false,0));
assert.ok(liftSeconds(111,0,0,1,0)<liftSeconds(249,0,0,1,0));
console.log('Passed 21 bike handling profiles');

// Exercise the production clutch timing with a held or released lever and zero wheel speed.
function stallFrames(mass,pitch,neutral=false,pulled=false){
 const p={roadPitch:pitch,v:0,neutral,stallTime:0,pressure:1,impulse:0,heldClutch:0,clutch:0};
 const scope={p,b:{mass},keys:{Space:pulled},plan:{free:true},touchRide:false,
  updateClutch(){p.pressure=1-p.clutch},launchLoad:()=>0};
 const clutch=vm.runInNewContext(source('math')+'\n'+source('physics').match(/function clutchStep[^]*?\n}/)[0]+'\nclutchStep',scope);
 for(let i=1;i<=120;i++){
  clutch(1/120,false);
  if(p.stalled){assert.equal(p.rpm,0);return i}
 }
 return Infinity
}
assert.ok(stallFrames(249,.3)<stallFrames(111,.3));
assert.ok(stallFrames(111,.3)<stallFrames(111,0));
assert.equal(stallFrames(249,.3,true),Infinity);
assert.equal(stallFrames(249,.3,false,true),Infinity);
console.log('Passed uphill stall timing and neutral / clutch isolation');

// Ground push is separate from assisted handling. Fix the wheel clearance and compare
// the same phase of the rider's foot stroke, including input and obstacle gates.
function reverse(mass,pitch,{neutral=true,barrier=false}={}){
 const code=source('physics'),p={walk:{pins:[null,null],hold:0,drop:0,blocked:0,phase:0,locked:0,speed:0},v:0,
  lean:0,pressure:1,neutral,roadPitch:pitch,heading:0,brush:0,x:0,z:0,rear:0};
 const push=vm.runInNewContext(source('math')+'\n'+code.match(/const pushDelay=.*?;/)[0]+'\n'+
  code.match(/function groundPush[^]*?\n}/)[0]+'\ngroundPush',
  {p,b:{mass},model:{l:.7},keys:{},tell(){},footprint:()=>({barrier,penetration:.1,y:0})});
 for(let i=0;i<120;i++)push(1/120,true,{traction:1,sub:0,mud:0});
 return p.walk.speed
}
assert.ok(reverse(111,0)>reverse(249,0));
assert.ok(reverse(249,0)>reverse(249,-.2));
assert.ok(reverse(111,.15)>reverse(111,0));
assert.equal(reverse(111,0,{neutral:false}),0);
assert.equal(reverse(111,0,{barrier:true}),0);
console.log('Passed reverse mass, grade, clutch lock and rear barrier checks');
