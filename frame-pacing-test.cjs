const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');

const display={},document={hidden:false},wx={rain:.7};
const riders=Array.from({length:5},()=>({range:10}));
const changes=[];
const source=['math','frame-rate','quality'].map(n=>readFileSync('src/'+n+'.js','utf8')).join('\n');
const {updateFPS,initialRideScale,scale,period,rest}=runInNewContext(source+
 '\n({updateFPS,initialRideScale,period:()=>secondaryPeriod(150,6,230),rest:()=>restFrame,scale:()=>round(rideScale*100)})',{
 document,wx,handheld:false,publicRoom:{active:false},mode:'ride',plan:{lesson:false},trailTraffic:{riders},
 innerWidth:1280,innerHeight:720,devicePixelRatio:1,$:()=>display,
 renderer:{domElement:{style:{}},setViewport(x,y,w){changes.push(Math.round(w))}}
});
let time=100;
updateFPS(time);
function feed(pattern,repeats){
 for(let i=0;i<repeats;i++)for(const ms of pattern)updateFPS(time+=ms)
}
// 相同 50 FPS，穩定的 20 ms 保持原畫質，重複出現 40 ms 間隔才降低負擔。
feed([20],125);
assert.equal(display.textContent,'50 FPS');
assert.equal(scale(),85);
const jitter=[40,15,15,15,15];
const stable=period();
feed(jitter,5);assert.equal(scale(),85);
assert.ok(period()>stable);
feed(jitter,5);assert.equal(scale(),77);
assert.equal(display.textContent,'50 FPS');
assert.equal(Math.round(initialRideScale()*100),77);
feed([20],100);assert.equal(scale(),77);assert.equal(period(),stable);
feed([40],1);assert.ok(rest());
feed([40],1);assert.ok(!rest());
feed([20],46);assert.equal(scale(),77);
feed([120,...Array(19).fill(20)],1);
feed([20],25);assert.equal(scale(),77);
// 背景和前景分開計算，恢復繪圖比例前要累積十個流暢視窗。
feed(jitter,5);
document.hidden=true;feed([300],2);
document.hidden=false;feed([16],1);
feed(jitter,5);assert.equal(scale(),77);
feed([16],32*9);assert.equal(scale(),77);
feed([16],32);assert.equal(scale(),81);
assert.deepEqual(changes,[1160,1220]);
feed([600],1);assert.equal(display.textContent,'2 FPS','show the actual delay');
assert.equal(scale(),81);
// 手機即使降載，最後的合成畫面仍必須填滿固定的 HUD 範圍。
const screen={handheld:true,mode:'ride',innerWidth:844,innerHeight:390,renderer:{
 domElement:{style:{}},setViewport(...args){this.view=args}
}};
const viewport=runInNewContext(source+'\nsetRideViewport',screen);
for(const ratio of [.85,.77,.69,.61]){
 viewport(true,ratio);
 assert.deepEqual(screen.renderer.view,[0,0,844,390]);
 assert.equal(screen.renderer.domElement.style.transform,'none')
}
console.log('Passed steady and uneven 50 FPS, isolated stall, rain carryover, tab resume and gradual recovery');

const stored=new Map(),localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
const create=runInNewContext(source+'\ncreateFrameRate',{localStorage});
for(const hz of [59.94,60,60.02,75,90,119.88,120,144,165,240]){
 for(const rate of [60,120]){
  const clock=create();
  assert.ok(clock.choose(rate));
  const slots=[];
  for(let i=0;i<=hz*60;i++){
   if(clock.pulse(Math.round(i*10000/hz)/10,'ride'))slots.push(i)
  }
  assert.equal(clock.hz,Math.round(hz));
  const expected=Math.min(hz,rate);
  assert.ok(Math.abs((slots.length-1)/60-expected)<.085,hz+' Hz, '+rate+' fps');
  const ratio=Math.max(1,Math.round(hz)/rate);
  for(let i=1;i<slots.length;i++){
   const gap=slots[i]-slots[i-1];
   assert.ok(gap===Math.floor(ratio)||gap===Math.ceil(ratio),'irregular '+hz+' Hz '+rate+' fps '+gap)
  }
 }
}
const clock=create();
assert.equal(clock.preference,120);
assert.ok(!clock.choose(90));
for(let i=0;i<=120;i++)clock.pulse(i*1000/120,'ride');
assert.equal(clock.target,120);
for(let t=1000;t<=5000;t+=500)clock.feedback(t,true,false,true);
assert.ok(clock.limited&&clock.target===60&&clock.preference===120);
clock.pulse(26000,'ride');
assert.equal(clock.target,120);
clock.reset();
for(let i=0;i<=60;i++)clock.pulse(i*1000/60,'ride');
assert.equal(clock.target,60);
assert.ok(clock.pulse(4100,'ride'));
assert.ok(!clock.pulse(4101,'ride'),'no catch-up burst');
assert.ok(clock.choose(60)&&create().preference===60);
assert.ok(clock.pulse(4102,'ride'),'first frame after changing mode');
assert.ok(clock.pulse(4103,'fly'),'first frame after scene transition');
const restricted=runInNewContext(source+'\nframeRate',{});
assert.equal(restricted.preference,60);
assert.ok(!restricted.choose(120)&&restricted.preference===120);
console.log('Passed 20 cadence profiles, immediate switching, busy fallback, recovery and restricted storage');
