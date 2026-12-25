// 先執行 node build.mjs，再執行 node steering-test.cjs [--json]。只對這次測試的網頁加入量測入口。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:640}}),errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.setDefaultTimeout(185000);
  const script=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',()=>`
  window.probeSteering=()=>{
   ${steeringRun.toString()}
   trailTraffic.clear();
   const data=bikes.map((_,i)=>steeringRun(i));
   mode='pause';return data
  };
  thumbnails();choose(0);`);
  assert.ok(script.includes("window.probeSteering="),"game.js injection point");
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');await page.click('#routeSelect');
  await page.click('[data-route="4"]');await page.click('#lockRoute');await page.click('#start');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  const data=await page.evaluate(()=>probeSteering());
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
 if(process.argv.includes('--json'))console.log(JSON.stringify(data));
 else console.table(data.map(({bike,taps,left,right,trails})=>({
  bike,ms90:Math.round((left.lock+right.lock)/2),metres:((left.span+right.span)/2).toFixed(2),
  deg100:taps[1].deg.toFixed(3),cm100:taps[1].cm.toFixed(1),
  peakError:Math.max(...trails.map(t=>t.worst)).toFixed(3),reversals:trails.reduce((n,t)=>n+t.swaps,0)
 })));
 verify(data)
}).catch(error=>{console.error(error);process.exitCode=1});
