// Real-time wet rides with distinct Chrome touch contacts. Only set the starting
// conditions between runs. Every throttle, turn and shift goes through the HUD.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function install(){
 window.helmetStats=()=>{
  // helmet is the sixth joint, after wheels, frame, shift lever and torso.
  const triangles=g=>{
   let count=0;
   for(const i of g.index.array.subarray(0,g.drawRange.count))if(g.attributes.riderPart.array[i]===5)count++;
   return count/3
  };
  return Array.from(riderShapes.values(),({full,near})=>[triangles(full),triangles(near)])
 };
 window.rain=()=>{wx=climateFor(1,.7);beamOn=true;weatherUI()};
 let active=false,last,begin,until,fast,frames,delays,shifts,pressed,near,peak,count,metres,lastS,braking,turning,elapsed;
 // Compare long RAF gaps with time inside the preceding game callback.
 const gameTick=tick;
 let tickMs=0,longest=0,gaps;
 tick=function(time){
  const start=performance.now();
  gameTick(time);
  tickMs=performance.now()-start;
  if(active)longest=max(longest,tickMs)
 };
 window.place=id=>{
  active=false;
  fast=id===33;
  const track=tracks[id],s=fast?track.pins[13]+26:track.from+(id===10?4:25);
  until=fast?track.pins[17]-40:s+134;
  clearKeys();treadMemory.clear();resetState(s);started=true;
  p.neutral=false;p.v=fast?21:4.35;p.gear=fast?5:1;p.rpm=p.v*b.rev/b.road[p.gear-1];
  p.vx=p.v*sin(p.heading);p.vz=-p.v*cos(p.heading);
  lastS=s;trailTraffic.startRide();
  if(!fast){
   const {riders,routePoint}=trailTraffic,course=trails[0];
   const leg=course.stages.find(t=>t.a<=p.s&&t.b>p.s&&t.dir===1);
   const d=leg.begin+p.s-leg.a;
   const other=riders.filter(r=>!r.rest&&r.course===course).sort((a,b)=>abs(a.d-d)-abs(b.d-d))[0];
   const q=routePoint(course,d-6);
   Object.assign(other,{d:d-6,x:q.x,z:q.z,point:q,side:0})
  }
  if(!plan.free||!wx.rain||!trailTraffic.riders.length)throw Error('Weather/traffic setup');
  return {riders:trailTraffic.riders.length,rain:wx.rain}
 };
 window.resetMetrics=()=>{
  frames=[];delays=[];shifts=[];gaps=[];longest=0;pressed=near=peak=count=metres=braking=turning=elapsed=0
 };
 window.measure=()=>{last=begin=performance.now();active=true};
 window.stopMeasure=()=>{active=false;elapsed+=last-begin};
 $('ridePad').addEventListener('pointerdown',e=>{
  if(!active)return;
  delays.push(performance.now()-e.timeStamp);
  if(['ShiftLeft','ControlLeft'].includes(e.target.closest('button')?.dataset.control))pressed=performance.now()
 },true);
 new MutationObserver(()=>{
  if(pressed&&active)shifts.push(performance.now()-pressed);
  pressed=0
 }).observe($('gear'),{childList:true});
 requestAnimationFrame(function loop(){
  if(active){
   const t=performance.now();
   if(t-last>100)gaps.push({gap:Math.round(t-last),tick:Math.round(tickMs),s:Math.round(lastS)});
   frames.push(t-last);last=t;
   if(abs(p.s-lastS)<5)metres+=abs(p.s-lastS);
   lastS=p.s;peak=max(peak,p.v*3.6);
   let n=0;
   for(const r of trailTraffic.riders)if((p.x-r.x)**2+(p.z-r.z)**2<35**2)n++;
   if(n)near++;count=max(count,n);
   if(keys.ArrowDown)braking++;
   if(keys.ArrowLeft||keys.ArrowRight)turning++
  }
  requestAnimationFrame(loop)
 });
 window.stats=()=>{
  const p95=a=>Math.round(a.slice().sort((a,b)=>a-b)[Math.ceil(.95*a.length)-1]);
  return {s:+(elapsed/1000).toFixed(1),m:Math.round(metres),peak:Math.round(peak),near,count,braking,turning,
   fps:+(1000*frames.length/elapsed).toFixed(1),p95Frame:p95(frames),over100:gaps.length,gaps:gaps.slice(0,3),maxTick:Math.round(longest),max:Math.round(max(...frames)),
   contacts:delays.length,p95Event:p95(delays),p95Gear:p95(shifts),changes:shifts.length}
 };
 window.sample=()=>{
  const target=at(p.s+clamp(p.v*.77,2.6,fast?20:4.5));
  const err=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
  return {ms:performance.now()-begin,v:p.v,s:p.s,turn:abs(err)>(fast ? .025 : .041)?Math.sign(err):0,gear:p.gear,
   done:p.s>=until||roadID(p.s)!==(fast?33:roadID(until)),fail:p.fall||p.recovery?'fall':p.stalled?'stall':mode!=='ride'?mode:'',
   held:[...document.querySelectorAll('#ridePad button.down')].map(el=>el.classList.contains('brake')?'ArrowDown':el.dataset.control).sort(),
   stuck:heldAt.size||steeringEvents.length||Object.values(keys).some(Boolean)}
 }
}

phoneTest(install,async(page,send)=>{
 await page.tap('#introSkip');
 await page.tap('#routeSelect');await page.tap('#twForest');await page.tap('[data-route="4"]');await page.tap('#lockRoute');
 await page.evaluate(()=>rain());
 await page.tap('#start');await page.tap('#chooseArrows');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
 const helmets=await page.evaluate(()=>helmetStats());
 console.log('Helmet triangles [solo, online near]',helmets[0], 'variants',helmets.length);
 assert.ok(helmets.length&&helmets.every(([simple,near])=>simple>0&&simple<near));
 const points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#ridePad [data-control]')].map((b,i)=>{
  const r=b.getBoundingClientRect();
  return [b.dataset.control,{id:i+1,x:r.x+r.width/2,y:r.y+r.height/2}]
 })));
 const axis=await page.locator('#padGas').boundingBox();
 const lever=await page.locator('#padClutch').boundingBox();
 points.Space.y=lever.y+lever.height-10;
 points.ArrowUp.y=axis.y+10;
 points.ArrowDown={...points.ArrowUp,y:axis.y+axis.height-10};
 const held=new Set();
 async function apply(want){
  const add=want.filter(k=>!held.has(k)),drop=[...held].filter(k=>!want.includes(k));
  if(drop.length)await send('End',...drop.map(k=>points[k]));
  if(add.length)await send('Start',...add.map(k=>points[k]));
  held.clear();for(const k of want)held.add(k)
 }
 const duration=Number(process.argv[2]||90)*1000;
 const ids=process.argv.length>3?process.argv.slice(3).map(Number):[10,33,9];
 assert.ok(Number.isFinite(duration)&&duration>0&&ids.every(id=>[10,33,9].includes(id)));
 for(const id of ids){
  const fast=id===33;
  let lastReport=performance.now(),total=0,passes=0,four=0,expected=0,lastStats;
  await page.evaluate(()=>resetMetrics());
  while(total<duration){
   const setup=await page.evaluate(id=>place(id),id);
   if(!passes++)console.log('track',id,setup);
   await page.waitForTimeout(180);
   await page.evaluate(()=>measure());
   let next=1200,release=0,shift,goal,ms;
   for(;;){
    const state=await page.evaluate(()=>sample());
    ms=state.ms;
    if(state.fail){throw Error('Unexpected '+JSON.stringify(state))}
    assert.deepEqual(state.held,[...held].sort());
    if(goal&&ms>release+200){assert.equal(state.gear,goal);goal=0}
    if(!goal&&(total+ms>=duration||state.done||ms>45000))break;
    const want=[],t=Math.floor(ms/3500)%2,target=fast?(t?17:22):(t?3.85:5.1);
    if(state.turn)want.push(state.turn<0?'ArrowLeft':'ArrowRight');
    if(state.v<target)want.push('ArrowUp');
    else if(state.v>target+.42)want.push('ArrowDown');
    if(ms>=next&&want.length&&state.v>2.6&&(want.length>1||ms>next+450)){
     const up=state.gear===(fast?5:1);
     shift=up?'ShiftLeft':'ControlLeft';goal=state.gear+(up?1:-1);
     next=ms+2200;release=ms+175;expected++;
     if(want.length===2)four++
    }
    if(ms<release)want.push('Space',shift);
    await apply(want);
    await page.waitForTimeout(66)
   }
   await page.evaluate(()=>stopMeasure());
   await apply([]);await page.waitForTimeout(180);
   const result=await page.evaluate(()=>sample());
   assert.deepEqual(result.held,[]);assert.ok(!result.stuck);
   lastStats=await page.evaluate(()=>stats());
   total=lastStats.s*1000;
   if(performance.now()-lastReport>26000){
    console.log('progress',id,JSON.stringify(lastStats));lastReport=performance.now()
   }
   if(passes>Math.ceil(duration/4000)+2)throw Error('Unexpected resets '+JSON.stringify(lastStats))
  }
  console.log(id,JSON.stringify({...lastStats,four,expected,passes}));
  assert.equal(lastStats.changes,expected)
 }
}).catch(e=>{console.error(e);process.exitCode=1});
