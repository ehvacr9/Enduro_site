const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=name=>fs.readFileSync('src/'+name+'.js','utf8');
const physics=src('physics');
const p={gear:1,neutral:true,v:0,rpm:1400,pressure:0,throttle:0,shift:0,brakeSlip:0,spinSpeed:0,roadPitch:0,toeAge:0,walk:{}};
const keys={},messages=[];
const {b,manualShift,requestPadShift,clutchStep,driveTrain,restartMotor,manual}=vm.runInNewContext([
 src('math'),src('data/bikes'),'const suspensionAxis=()=>({k:1});',src('powertrain'),
 'let b=bikes.find(a=>a.code==="CT");',
 physics.slice(physics.indexOf('function selectGear('),physics.indexOf('function driveAccel(')),
 '({b,manualShift,requestPadShift,clutchStep,driveTrain,restartMotor,manual(){b=bikes[0]}})'
].join('\n'),{p,keys,touchRide:false,plan:{},tell:x=>messages.push(x),hit(){}});
function advance(n=120){
 for(let i=0;i<n;i++){clutchStep(1/120,false);driveTrain(1/120,p.v)}
}
function tap(up){
 requestPadShift(up);p.pedalKey=null;advance(20)
}
assert.equal(b.count,4);
manualShift(true);advance();
assert.equal(p.neutral,false);
assert.equal(p.coupling,0);
p.throttle=1;advance();
assert.equal(p.coupling,0);
p.pedalKey=null;advance();
assert.equal(p.coupling,1);
keys.ArrowUp=true;manualShift(true);
assert.equal(p.gear,1);
assert.match(messages.pop(),/收油/);
keys.ArrowUp=false;p.throttle=0;p.v=b.road[0]*.8;
advance();assert.equal(p.coupling,1);
tap(true);assert.equal(p.gear,2);
p.v=b.road[0];tap(false);assert.equal(p.gear,2);
p.v=b.road[0]*.7;tap(false);assert.equal(p.gear,1);
tap(false);assert.equal(p.neutral,false);
for(const g of [2,3,4]){tap(true);assert.equal(p.gear,g)}
tap(true);assert.equal(p.neutral,false);
p.v=0;advance(240);assert.equal(p.coupling,0);assert.ok(!p.stalled);
p.stalled=true;restartMotor();assert.equal(p.stalled,true);
tap(true);assert.ok(p.neutral);assert.equal(p.gear,1);
p.stalled=false;tap(true);tap(false);assert.ok(p.neutral);
manual();manualShift(true);assert.ok(p.neutral);
keys.Space=true;manualShift(true);assert.ok(!p.neutral);
console.log('CT125 centrifugal drive, pedal, shift locks, neutral, restart and manual clutch passed');
