const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');

const display={},document={hidden:false},wx={rain:.7};
const riders=Array.from({length:5},()=>({range:10}));
const changes=[];
const source=['math','quality'].map(n=>readFileSync('src/'+n+'.js','utf8')).join('\n');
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
