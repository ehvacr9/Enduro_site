// Use the built single-player forest, terrain and roadside obstacles in Chrome.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function install(){
 window.trafficBench=()=>{
  const t=trailTraffic,course=trails[0],passes=[];
  for(const distance of [0,85,147,410,600,1340,2320,4250]){
   const q=t.routePoint(course,distance);
   resetState(q.s);p.neutral=false;p.heading=q.heading;started=true;
   t.startRide();t.riders.splice(1);t.update();
   const other=t.riders[0],d=distance+6,point=t.routePoint(course,d);
   Object.assign(other,{point,x:point.x,z:point.z,d,speed:2,side:0,wait:0});
   p.pilot=t.driverAt(course,distance);
   const heard=t.yieldToHorn();
   let seconds=0,closest=Infinity,stopped=false;
   while(seconds<11&&p.pilot&&p.pilot.d<other.d+2){
    simulate(step);
    if(other.stopped)stopped=true;
    closest=min(closest,hypot(p.x-other.x,p.z-other.z));
    seconds+=step
   }
   passes.push({distance,heard,stopped,passed:!!p.pilot&&p.pilot.d>=other.d+2&&!!other.yielding,
    seconds:+seconds.toFixed(2),closest:+closest.toFixed(2)})
  }
  t.clear();
  return passes
 };
 window.queueBench=index=>{
  // No player obstruction. Include all trees, gradients, rest bays and junctions.
  const t=trailTraffic;
  plan=trails[index];resetState(launchS);p.x=10000;started=true;t.startRide();
  let longest=0,where;
  for(let j=0;j<12000;j++){
   t.move(.1);
   for(const r of t.riders){
    r.frozen=r.rest||r.hold||r.speed>.14?0:(r.frozen||0)+.1;
    if(r.frozen>longest){
     longest=r.frozen;
     where={i:r.i,d:round(r.d),t:j/10}
    }
   }
  }
  return {route:plan.short,riders:t.riders.length,longest:+longest.toFixed(1),where}
 }
}

phoneTest(install,async page=>{
 await page.tap('#introSkip');
 await page.tap('#routeSelect');await page.tap('[data-route="4"]');await page.tap('#lockRoute');
 await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
 const [passes,traffic]=await page.evaluate(()=>[trafficBench(),[0,1,2,3,4].map(queueBench)]);
 console.table(passes);console.log(traffic);
 assert.ok(passes.every(r=>r.heard&&r.stopped&&r.passed&&r.closest>1.03));
 for(const test of traffic)assert.ok(test.riders>=42&&test.longest<=5,JSON.stringify(test))
}).catch(e=>{console.error(e);process.exitCode=1});
