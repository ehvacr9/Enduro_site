// 先執行 node build.mjs，再執行 node steering-test.cjs [--traffic] [--json]。只對這次測試的網頁加入量測入口。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const traffic=process.argv.includes('--traffic');
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:640}}),errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.setDefaultTimeout(185000);
  const script=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',()=>`
  window.probeSteering=withTraffic=>{
   ${steeringRun.toString()}
   ${trafficBend.toString()}
   ${extendedCadence.toString()}
   ${wetSteering.toString()}
   if(!withTraffic)trailTraffic.clear();
   const data=withTraffic ? wetSteering() : bikes.map((_,i)=>steeringRun(i));
   mode='pause';return data
  };
  thumbnails();choose(0);`);
  assert.ok(script.includes("window.probeSteering="),"game.js injection point");
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');await page.click('#routeSelect');await page.click('#twForest');
  await page.click('[data-route="4"]');await page.click('#lockRoute');await page.click('#start');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  const data=await page.evaluate(flag=>window.probeSteering(flag),traffic);
  assert.deepEqual(errors,[]);
  return data
 }finally{await browser.close()}
}

function steeringRun(i){
 selected=i;b=bikes[i];model=garageBike(i);
 const road=tracks[33].pins,deg=180/PI;
 // 固定各段起始位置和速度。之後只透過按鍵和遊戲的 120 Hz 物理步進前進。
 function start(s,speed,gear){
  clearKeys();treadMemory.clear();resetState(s);started=true;
  p.neutral=false;p.v=speed;p.gear=gear;p.rpm=speed*b.rev/b.road[gear-1];
  p.vx=speed*sin(p.heading);p.vz=-speed*cos(p.heading)
 }
 // 54 km/h 拉離合器滑行，從按下起算 1 秒，量測車頭與橫移量。
 function straight(dir,ticks){
  start(road[6]+15,15,b.count);
  const heading=p.heading,x=p.x,z=p.z;
  keys.Space=true;p.clutch=1;
  for(let j=0;j<120;j++){
   keys.ArrowLeft=dir<0&&j<ticks;keys.ArrowRight=dir>0&&j<ticks;
   simulate(step)
  }
  return [deg*delta(p.heading-heading),((p.x-x)*cos(heading)+(p.z-z)*sin(heading))*100,p.steer,p.fall||p.stalled]
 }
 // 頂湖路一檔迴轉，伸出內側腳。lock 記錄輸入達九成的毫秒數。
 function circle(dir){
  start((road[14]+road[16])/2,2.5,1);
  const heading=atan2(dinghu.fx,-dinghu.fz),[x,z]=dinghu.point(-3*dir,85);
  Object.assign(p,{x,z,heading,vx:dinghu.fx*p.v,vz:dinghu.fz*p.v});contactRide(0,true);
  keys.ArrowLeft=keys.KeyA=dir<0;keys.ArrowRight=keys.KeyD=dir>0;
  let angle=0,lock=0,sec=0,depth=0;
  for(let j=0;j<720&&angle<PI;j++){
   const before=p.heading;
   keys.ArrowUp=p.v<2.5;simulate(step);
   sec+=step;angle+=dir*delta(p.heading-before);
   depth=max(depth,(p.x-x)*dinghu.fx+(p.z-z)*dinghu.fz);
   if(!lock&&p.steer*dir>=.9)lock=sec;
   if(p.fall||p.backTime||p.stalled)break
  }
  return {ok:angle>=PI&&!p.fall,lock:lock*1000,sec,depth,span:dir*(dinghu.lateral(p.x,p.z)+3*dir)}
 }
 // 只在固定間隔更新左右鍵，直行時鬆開。換邊次數忽略中間的鬆鍵時間。
 function trail(id,from,to,period=10,speed=4.8){
  const path=tracks[id],end=path.from+to;
  start(path.from+from,speed,(id===12||b.road[0]>speed*1.3)?1:2);
  let d=p.s,lastTurn=0,swaps=0,sum=0,worst=0,n=0,out=0,peak=0;
  for(let j=0;j<7200&&d<end;j++){
   if(j%period===0){
    const target=at(d+clamp(p.v*.77,2.6,4.5));
    const err=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
    const turn=abs(err)>.041?Math.sign(err):0;
    if(turn&&lastTurn*turn<0)swaps++;
    if(turn)lastTurn=turn;
    keys.ArrowRight=turn>0;keys.ArrowLeft=turn<0
   }
   keys.ArrowUp=p.v<speed;keys.ArrowDown=p.v>speed+.65;
   simulate(step);
   if(p.fall||p.backTime||p.stalled||roadID(p.s)!==id)break;
   d=p.s;n++;sum+=p.d*p.d;worst=max(worst,abs(p.d));peak=max(peak,abs(p.steer));
   if(abs(p.d)>width(d))out++
  }
  return {ok:d>=end,rms:sqrt(sum/max(n,1)),worst,swaps,out,peak,dist:d-path.from,sec:n*step,why:p.fall?'fall':p.backTime?'loop-out':p.stalled?'stall':roadID(p.s)!==id?'track':d<end?'timeout':''}
 }
 const taps=[8,12,18].map(t=>{
  const r=straight(1,t),l=straight(-1,t);
  return {deg:(r[0]-l[0])/2,cm:(r[1]-l[1])/2,asym:abs(r[0]+l[0]),ok:!r[2]&&!l[2]&&!r[3]&&!l[3]}
 });
 const left=circle(-1),right=circle(1);
 const trails=[
  trail(10,4,140),trail(9,25,165),
  trail(10,4,140,14),trail(9,25,165,14),
  trail(12,4,168,12,4.35) // 竹林 XC 的上坡固定一檔
 ];
 return {bike:b.code,taps,left,right,trails}
}

function trafficBend(i,sky,id,period){
 selected=i;b=bikes[i];model=garageBike(i);
 if(wx.id!==sky){wx=climateFor(sky,setupRain[sky]);changeSky()}
 // 右岸窄轍、萊爾富下坡右線。一檔起步，空曠時目標速度 15.66 km/h。
 const path=tracks[id],from=id===10?4:25,end=path.from+(id===10?140:165),speed=4.35;
 clearKeys();treadMemory.clear();resetState(path.from+from);started=true;
 p.neutral=false;p.v=speed;p.gear=1;p.rpm=speed*b.rev/b.road[0];
 p.vx=speed*sin(p.heading);p.vz=-speed*cos(p.heading);
 trailTraffic.startRide();
 const {riders,routePoint}=trailTraffic,course=trails[0];
 const leg=course.stages.find(t=>t.a<=p.s&&t.b>p.s&&t.dir===1);
 const startD=leg.begin+p.s-leg.a;
 // 只調整一位同路線車友的起始位置。之後由遊戲決定車流、避讓和碰撞。
 const other=riders.filter(r=>!r.rest&&r.course===course).sort((a,b)=>abs(a.d-startD)-abs(b.d-startD))[0];
 const offset=period===12?9:-6;
 const place=startD+offset,q=routePoint(course,place);
 Object.assign(other,{d:place,x:q.x,z:q.z,point:q,side:0});
 const cadence=period==='mixed'?[8,15,10,17,9,14,13,11]:[period];
 let next=0,decision=0;
 let lastTurn=0,swaps=0,sum=0,worst=0,n=0,out=0,peak=0,near=0,hits=0,minDist=Infinity,low=1;
 let cap=speed,slowed=0,stopped='';
 for(let j=0;j<9000&&p.s<end;j++){
  if(j===next){
   next+=cadence[decision++%cadence.length];
   const target=at(p.s+clamp(p.v*.77,2.6,4.5));
   const err=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
   const turn=abs(err)>.041?Math.sign(err):0;
   if(turn&&lastTurn*turn<0)swaps++;
   if(turn)lastTurn=turn;
   keys.ArrowRight=turn>0;keys.ArrowLeft=turn<0
  }
  // 每 50 毫秒更新附近車友模型與跟車速度，前車只影響油門和煞車。
  if(j%6===0){
   trailTraffic.update();
   cap=speed;let close=false;
   for(const r of riders){
    if(!r.rig||r.rest)continue;
    const x=r.x-p.x,z=r.z-p.z,dist=hypot(x,z);
    if(r.speed>.5&&dist<12){close=true;minDist=min(minDist,dist)}
    const gap=x*sin(p.heading)-z*cos(p.heading);
    if(gap>0&&gap<10&&abs(x*cos(p.heading)+z*sin(p.heading))<1.6)
     cap=min(cap,max(1.6,r.speed+.72*(gap-5)))
   }
   if(close)near+=step*6
  }
  if(cap<speed-.1)slowed+=step;
  keys.ArrowUp=p.v<cap;keys.ArrowDown=p.v>cap+.6;
  const before=p.contactDelay;
  simulate(step);
  if(p.contactDelay>before)hits++;
  if(p.fall||p.backTime||p.stalled||roadID(p.s)!==id){stopped=p.fall?'fall':p.backTime?'loop':p.stalled?'stall':'track';break}
  n++;sum+=p.d*p.d;worst=max(worst,abs(p.d));peak=max(peak,abs(p.steer));low=min(low,p.traction);
  if(abs(p.d)>width(p.s))out++
 }
 return {bike:b.code,sky,id,period,offset,swaps,rms:sqrt(sum/max(n,1)),worst,out,peak,low,hits,
  near,slowed,minDist,count:riders.length,sec:n*step,dist:p.s-path.from,why:stopped||(p.s<end?'timeout':'')}
}

function extendedCadence(code){
 return ['KLX','GS','XG','RALLY','DT125','XR650L'].includes(code)
}

function wetSteering(){
 const data=[];
 for(const sky of [1,2])for(let i=0;i<bikes.length;i++)for(const id of [10,9]){
  const periods=[10,12,14,'mixed'];
  if(extendedCadence(bikes[i].code))periods.push(8,9,11,13,15,16,18);
  for(const period of periods)data.push(trafficBend(i,sky,id,period))
 }
 return data
}

function verifyTraffic(data){
 const fleet=new Set(data.map(t=>t.bike));
 assert.equal(fleet.size,19);
 const stats=[];
 for(const bike of fleet){
  const rows=data.filter(t=>t.bike===bike);
  const cases=new Set(rows.map(t=>[t.id,t.sky,t.period].join('/')));
  assert.equal(cases.size,extendedCadence(bike)?44:16,bike+' coverage');
  for(const t of rows){
   const label=JSON.stringify(t);
   assert.ok(!t.why && !t.out && !t.hits && t.low<.7,label);
   assert.ok(t.count>1 && t.near>1 && t.minDist<12,label);
   if(t.offset>0)assert.ok(t.slowed>10,label);
   assert.ok(t.rms<.18 && t.worst<.46 && t.swaps<=36,label)
  }
  if(bike==='KLX')assert.ok(rows.filter(t=>t.period===18).every(t=>t.swaps<26),'KLX long pulses');
  stats.push({bike,runs:rows.length,
   switches:rows.reduce((s,t)=>s+t.swaps,0),
   rmsCm:(100*rows.reduce((s,t)=>s+t.rms,0)/rows.length).toFixed(1),
   maxCm:(100*Math.max(...rows.map(t=>t.worst))).toFixed(1),
   closest:Math.min(...rows.map(t=>t.minDist)).toFixed(2)})
 }
 return stats
}

function verify(data){
 assert.equal(data.length,19);
 assert.equal(new Set(data.map(row=>row.bike)).size,19);
 for(const {bike,taps,left,right,trails} of data){
  assert.equal(taps.length,3);
  assert.equal(trails.length,5);
  for(const turn of [left,right]){
   assert.ok(turn.ok && turn.lock>150 && turn.lock<=265 && turn.sec<4.25,bike+' U-turn '+JSON.stringify(turn));
   assert.ok(turn.span>2.5 && turn.span<6.3,bike+' U-turn width '+turn.span)
  }
  for(const [i,tap] of taps.entries()){
   assert.ok(tap.ok && tap.deg>0 && tap.cm>0 && tap.asym<.015,bike+' off-centre '+JSON.stringify(tap));
   if(i)assert.ok(tap.deg>taps[i-1].deg && tap.cm>taps[i-1].cm,bike+' non-progressive tap')
  }
  assert.ok(taps[1].deg>=.245 && taps[1].deg<=.44,bike+' 100 ms tap '+taps[1].deg);
  for(const [i,bend] of trails.entries()){
   assert.ok(bend.ok && !bend.out && bend.rms<.26 && bend.worst<.75 && bend.swaps<=35,bike+' trail '+i+' '+JSON.stringify(bend))
  }
 }
}

run().then(data=>{
 const json=process.argv.includes('--json');
 if(json)console.log(JSON.stringify(data));
 if(traffic){
  const stats=verifyTraffic(data);
  if(!json)console.table(stats);
  return
 }
 if(!json)console.table(data.map(({bike,taps,left,right,trails})=>({
  bike,ms90:Math.round((left.lock+right.lock)/2),metres:((left.span+right.span)/2).toFixed(2),
  deg100:taps[1].deg.toFixed(3),cm100:taps[1].cm.toFixed(1),
  peakError:Math.max(...trails.map(t=>t.worst)).toFixed(3),reversals:trails.reduce((n,t)=>n+t.swaps,0)
 })));
 verify(data)
}).catch(error=>{console.error(error);process.exitCode=1});
