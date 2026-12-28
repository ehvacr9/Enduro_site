// 手機版實景與玩家的 120 Hz 物理。同步執行，讓繪圖用的 RAF 不介入計時。
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 const t=trailTraffic;
 window.freeTrail=()=>switchRoute(garageRoutes.findIndex(route=>route.free));
 window.exercise=(weather,seconds)=>{
  wx=climateFor(weather,.8);
  const route=trails[0];
  function place(d,reverse=false){
   const q=t.routePoint(route,d);
   clearKeys();resetState(q.s);p.heading=q.heading+(reverse?PI:0);started=true;
   mode='ride';p.neutral=false;
  }
  const result={weather,seconds},events=[];
  let stamp=0,touches=0,lastTouch=-1;
  const contact=t.contact;
  t.contact=h=>{
   const x=p.x,z=p.z;
   contact(h);
   if(x!==p.x||z!==p.z){
    touches++;
    if(stamp-lastTouch>.3&&events.length<10){
     const r=t.riders.reduce((a,r)=>hypot(a.x-x,a.z-z)<hypot(r.x-x,r.z-z)?a:r);
     events.push(['contact',stamp,r.i,r.d,r.side,p.d,p.v,r.yielding,r.speed,p.pilot?.d,r.playerSide,width(r.point.s)].map(n=>n?.toFixed?+n.toFixed(2):n))
    }
    lastTouch=stamp
   }
  };
  if(!seconds){
   place(1696);
   const lineup=t.lineup(plan);
   for(const scene of ['slow','stop','meet','horn']){
    const stats=result[scene]={ok:0,contacts:0,following:[],metres:0};
    for(let i=0;i<14;i++){
     const front=scene==='horn',reverse=scene==='meet';
     const start=reverse?1712:1696;
     place(start,reverse);
     t.clear();lastTouch=-1;
     const r={...lineup[i]},d=start+(front?10:reverse?-15:-10),q=t.routePoint(route,d);
     Object.assign(r,{course:route,point:q,x:q.x,z:q.z,d,speed:3,wait:0,side:0,hold:0,effort:0});
     t.riders.splice(0,t.riders.length,r);t.update();
     const prev=touches;
     let stopped=false,passed=false,travel=0,gap=0;
     if(front)pressHorn(112);
     for(let k=0;k<14/step;k++){
      stamp=k*step;
      if(k===24&&front)stopHorn(112);
      const speed=scene==='stop'&&stamp>2?0:front?2.7:1.48;
      keys.ArrowUp=speed?clamp(.21+.58*(speed-p.v),.02,.65):0;
      keys.ArrowDown=!speed&&p.v>.16?.46:0;
      keys.Space=!speed||p.v>speed+.12;
      simulate(step);travel+=p.v*step;
      gap=(p.x-r.x)*q.fx+(p.z-r.z)*q.fz;
      stopped||=!!r.stopped;
      if(front?gap>3.5:gap< -3.5){passed=true;break}
      if(p.fall||p.backTime)break
     }
     if(passed&&(!front||stopped))stats.ok++;
     else if(scene==='slow'&&gap>2.5&&gap<10&&r.speed>.5)stats.following.push(r.person[0]);
     else throw Error(scene+' '+r.person[0]+' gap '+gap);
     assertRide(travel>2&&!p.fall&&!p.stalled&&!p.backTime,scene);
     stats.contacts+=touches-prev;stats.metres+=round(travel)
    }
   }
  }else{
   place(0);t.startRide(false,43);togglePilot();
   const waiting=new Float32Array(t.riders.length),near=new Map(),hits=new Set(),heard=new Set(),yielded=new Set();
   const stats=result.ride={riders:t.riders.length,metres:0,passes:0,stoppedPasses:0,horns:0,impacts:0,longest:0,playerWait:0,queues:0,restart:0};
   const pending=new Map();
   let nextHorn=0,wait=0;
   for(let k=0;k<seconds/step;k++){
    stamp=k*step;
    const cycle=stamp%90,stop=cycle>28&&cycle<47;
    if(stop&&p.pilot)togglePilot();
    if(!stop&&!p.pilot){clearKeys();togglePilot()}
    if(stop){
     keys.Space=true;keys.ArrowDown=p.v>.16?.55:0
    }else{
     if(!p.pilot)throw Error('Player lost route at '+stamp);
     p.pilot.pace=cycle<28?.45:1
    }
    simulate(step);
    if(p.fall||p.recovery||p.backTime)throw Error('Player fell at '+stamp);
    stats.metres+=p.v*step;
    if(k%30===0)t.update();
    wait=!stop&&p.v<.3?wait+step:0;
    stats.playerWait=max(wait,stats.playerWait);
    for(const r of t.riders){
     if(r.hit){if(!hits.has(r)){stats.impacts++;hits.add(r);if(events.length<14)events.push(['impact',round(stamp),r.i,round(r.d)])}}else hits.delete(r);
     waiting[r.i]=!r.arc&&!r.rest&&!r.hold&&!r.yielding&&r.speed<.3?waiting[r.i]+step:0;
     stats.longest=max(stats.longest,waiting[r.i]);
     if(stop&&waiting[r.i]>2&&hypot(r.x-p.x,r.z-p.z)<12&&!pending.has(r)){
      pending.set(r,stamp+47-cycle);stats.queues++
     }
     if(pending.has(r)&&r.speed>.3){
      stats.restart=max(stats.restart,stamp-pending.get(r));pending.delete(r)
     }
     if(r.stopped&&heard.has(r))yielded.add(r);
     if(r.rest||r.arc||abs(p.x-r.x)>24||abs(p.z-r.z)>24){near.delete(r);continue}
     const q=r.point,x=p.x-r.x,z=p.z-r.z,ahead=x*q.fx+z*q.fz;
     if(abs(x*q.fz-z*q.fx)>2.6||cos(p.heading-q.heading)<.75)continue;
     if(ahead>3&&ahead<12)near.set(r,true);
     if(ahead< -3&&near.delete(r)){stats.passes++;if(stop)stats.stoppedPasses++}
     if(stamp>=nextHorn&&cycle>49&&ahead< -5&&ahead> -19&&!r.yielding){
      pressHorn(112);stopHorn(112);nextHorn=stamp+12;stats.horns++;
      for(const o of t.riders)if(o.yielding)heard.add(o)
     }
    }
   }
   stats.heard=heard.size;stats.yielded=yielded.size;
   assertRide(!pending.size,'Queue did not clear')
  }
  t.contact=contact;t.clear();clearKeys();
  return {...result,touches,events}
 };
 function assertRide(ok,label){if(!ok)throw Error(label)}
}
phoneTest(install,async page=>{
 await page.tap('#introSkip');
 await page.evaluate(()=>freeTrail());await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
 const results=[];
 for(const seconds of [0,1200])for(const w of [1,2]){
  const r=await page.evaluate(([w,s])=>exercise(w,s),[w,seconds]);
  console.log(JSON.stringify(r));results.push(r)
 }
 for(const r of results){
  assert.equal(r.touches,0);
  if(r.seconds){
   const s=r.ride;
   assert.equal(s.riders,46);assert.equal(s.impacts,0);
   assert.ok(s.metres>1800&&s.passes>0&&s.stoppedPasses>0&&s.horns>0&&s.yielded>0);
   assert.ok(s.longest<21&&s.restart<4&&s.playerWait<7)
  }else{
   assert.equal(r.slow.following.length+r.slow.ok,14);assert.ok(r.slow.ok>=7&&r.slow.following.length);
   for(const stage of [r.meet,r.horn,r.stop])assert.equal(stage.ok,14)
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1});
