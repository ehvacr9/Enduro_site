// 在手機版實際建好的地形上跑遊戲交通物理。固定玩家在出發點，時間為模擬秒，非 FPS 測試。
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.freeTrail=()=>switchRoute(garageRoutes.findIndex(route=>route.free));
 window.trafficRun=async (weather,seconds)=>{
  wx=climateFor(weather,.8);
  const t=trailTraffic;
  t.startRide(false,43);
  const stats={weather,seconds,riders:t.riders.length,trees:forestGrid.size,logs:woodGrid.size,passes:0,
   aborted:0,impacts:0,longestWait:0,first:[],byName:{}};
  const attempts=new Map(),waiting=new Float32Array(t.riders.length),active=new Set(),hits=new Set();
  const hz=60;
  for(let i=0;i<seconds*hz;i++){
   // 與畫面更新分開，保留近車模型分配、樹幹、石床、路肩與碰撞判定。
   t.move(1/hz);
   if(i%30===0)t.update();
   for(const r of t.riders){
    if(!Number.isFinite(r.x+r.z+r.speed+r.side))throw Error('Invalid rider '+r.i);
    if(r.speed>1.5)active.add(r.i);
    if(r.hit){
     if(!hits.has(r)){
      stats.impacts++;
      if(stats.first.length<6)stats.first.push([i/hz,r.i,round(r.d),r.meeting?.i,r.passing?.i])
     }
     hits.add(r)
    }else hits.delete(r);
    if(r.passing)attempts.set(r,r.passing);
    else if(attempts.has(r)){
     if(r.d>attempts.get(r).d+r.passOffset+3.5){
      stats.passes++;const name=r.person[0];stats.byName[name]=(stats.byName[name]||0)+1
     }else stats.aborted++;
     attempts.delete(r)
    }
    waiting[r.i]=!r.rest&&!r.arc&&!r.hold&&r.speed<.3?waiting[r.i]+1:0;
    if(waiting[r.i]/hz>stats.longestWait){
     stats.longestWait=waiting[r.i]/hz;stats.location=[r.i,round(r.d)]
    }
   }
   if(i%(hz*15)===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
  stats.active=active.size;
  return stats
 }
}
phoneTest(install,async page=>{
 await page.tap('#introSkip');
 await page.evaluate(()=>freeTrail());await page.tap('#start');
 await page.waitForSelector('#steeringChoice[open]');
 const runs=[];
 for(const weather of [0,1,2]){
  const result=await page.evaluate(w=>trafficRun(w,1000),weather);
  console.log(JSON.stringify(result));runs.push(result)
 }
 for(const r of runs){
  assert.ok(r.trees&&r.logs&&r.riders===46&&r.active===46);
  assert.equal(r.impacts,0);
  assert.ok(r.passes>4&&r.longestWait<20)
 }
}).catch(e=>{console.error(e);process.exitCode=1});
