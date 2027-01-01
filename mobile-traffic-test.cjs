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
   Object.assign(other,{course,point,x:point.x,z:point.z,d,speed:2,side:0,wait:0});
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
  plan=trails[index];resetState(launchS);p.x=10000;started=true;t.startRide(false,43+index);
  let longest=0,where,changes=0,contacts=0,firstContact;
  const loops=new Map(),roads=new Set(),link=[new Set(),new Set()];
  for(const r of t.riders){
   if(!r.rest)loops.set(r.course.short,(loops.get(r.course.short)||0)+1);
   r.initial=r.course
  }
  for(let j=0;j<12000;j++){
   t.move(.1);
   for(const r of t.riders){
    const id=roadID(r.point.s);
    if(r.speed>.3&&!r.rest&&!r.arc){
     roads.add(id);
     if(id===4&&(index===3||!r.point.reversePath))throw Error('Wrong direction on escape slope');
     const s=r.point.s;
     if(s>marks[54]&&s<pin.low)link[Number(!!r.point.reversePath)].add(r.i);
     else if(r.point.reversePath&&id!==31&&id!==4&&s!==pin.low)throw Error('Unexpected reverse at '+s);
    }
    if(r.initial!==r.course){changes++;r.initial=r.course}
    if(r.hit&&!r.wasHit){
     contacts++;firstContact??=[j/10,r.i,r.course.short,round(r.d),round(r.point.s)]
    }
    r.wasHit=!!r.hit;
    r.frozen=r.rest||r.hold||r.speed>.14?0:(r.frozen||0)+.1;
    if(r.frozen>longest){
     longest=r.frozen;
     where={i:r.i,d:round(r.d),t:j/10}
    }
   }
  }
  return {route:plan.short,riders:t.riders.length,longest:+longest.toFixed(1),where,loops:Object.fromEntries(loops),
   roads:[...roads].sort((a,b)=>a-b),link:link.map(set=>set.size),changes,contacts,firstContact}
 }
}

phoneTest(install,async page=>{
 await page.tap('#introSkip');
 await page.tap('#routeSelect');await page.tap('#twForest');await page.tap('[data-route="4"]');await page.tap('#lockRoute');
 await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
 const [passes,traffic]=await page.evaluate(()=>[trafficBench(),[0,1,2,3,4].map(queueBench)]);
 console.table(passes);for(const test of traffic)console.log(JSON.stringify(test));
 assert.ok(passes.every(r=>r.heard&&r.stopped&&r.passed&&r.closest>1.03));
 for(const test of traffic){
  assert.ok(test.riders>=42&&test.longest<=5,JSON.stringify(test));
  assert.ok(Object.keys(test.loops).length>=5&&test.changes>0);
  assert.ok(test.link[0]&& (test.route==='逃生坡捷徑'?test.link[1]===0:test.link[1]>0));
  assert.ok([1,2,5,6,8,9,11].every(id=>test.roads.includes(id)));
  assert.equal(test.contacts,0)
 }
}).catch(e=>{console.error(e);process.exitCode=1});
