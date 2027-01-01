const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync('src/'+name+'.js','utf8');
const saved=new Map(),scope={
 window:{addEventListener(){}},$:()=>({}),playerAccount:{user:()=>null},
 localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
 plan:{free:true},wx:{mire:0},p:{rpm:5000,v:8,spinSpeed:0,throttle:.65,roadPitch:.2},
 killMotor(){scope.p.stalled=true},tell(){},togglePilot(){scope.p.pilot=null}
};
const {calibrations,service,tankLitres,fuelRate}=vm.runInNewContext(
 [read('math'),read('data/bikes'),read('service'),'({calibrations,service,tankLitres,fuelRate})'].join('\n'),scope);
assert.equal(calibrations.length,19);
for(const bike of calibrations){
 scope.b=bike;
 assert.ok(tankLitres[bike.code]>0);
 const level=fuelRate(bike,5000,.5,0,10);
 assert.ok(level>fuelRate(bike,1500,0,0,0));
 assert.ok(level<fuelRate(bike,5000,.5,.2,10));
 service.start();
 service.tick(1);assert.ok(service.stats.used>0&&service.stats.climb>0);
 service.damage('impact',.2);
 service.damage('fall',.1);
 assert.equal(service.stats.falls,1);assert.equal(service.stats.impacts,1);
 assert.ok(service.grip<1&&service.power<1);
 service.end();assert.equal(service.power,1);
 scope.plan.coastal=true;service.start();assert.ok(service.power<1);
 scope.p.stalled=true;service.tick(1);assert.equal(service.stats.used,0);
 scope.p.stalled=false;service.end()
}
assert.equal(saved.size,19);
scope.plan={lesson:true};service.start();service.tick(1);service.damage('fall',1);
assert.equal(service.stats,null);assert.equal(service.power,1);
scope.plan={free:true};service.start();
scope.p.pilot={};service.tick(1e8);
assert.ok(service.empty()&&scope.p.stalled&&!scope.p.pilot);
assert.equal(service.emergency(),true);assert.equal(service.stats.litres,.5);
assert.equal(service.emergency(),false);
service.end();service.start();assert.ok(!service.empty());
console.log('Passed 19 tanks, fuel demand, damage, persistence across maps, tutorial isolation and emergency reserve');
const road=[{distance:16080,grade:.01,dirt:false}];
const low=service.estimate(road);
assert(low.low&&low.blocked);
assert.equal(service.travel(road),false);
assert.equal(service.stats.used,0);
scope.playerAccount.user=()=>({shelf:'trip'});
for(const bike of calibrations){
 scope.b=bike;service.start();
 const q=service.estimate(road);
 assert(!q.blocked&&q.tires>0&&q.engine>0&&q.used>0);
 assert(service.estimate([{...road[0],grade:.15}]).used>q.used);
 assert(service.travel(road));
 assert.equal(service.stats.used,q.used);
 assert(service.grip<1&&service.power<1);
 service.end();service.start();
 assert(Math.abs(service.estimate([]).fuel-q.fuel)<1e-8);
 for(let i=0;i<3;i++){service.damage('fall',1);scope.p.stalled=true;service.tick(2)}
 assert(service.estimate(road).worn);
 assert.equal(service.travel(road),false);
 service.end()
}
console.log('Quick ride estimates, fuel and wear limits, persistence passed for 19 bikes');
