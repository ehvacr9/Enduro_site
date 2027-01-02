// 依實際顯示預算調整 3D 畫面，HUD 解析度與固定步長不受幀率選項影響。
const quality={scale:.85,minScale:.61,brush:32,details:30,terrain:28};
let rideScale=quality.scale,rideFrameMs=1000/60;
let gapWindows=0,restFrame=false,restUntil=0;
// Only the distant scenery budget changes. Hold a tier for several stable
// windows before restoring detail. Flight and riding keep independent histories.
function sceneryBudget(){
 return {tier:0,stable:0,slow:0}
}
const roadBudget=sceneryBudget(),airBudget=sceneryBudget();
function adjustScenery(budget,busy,uneven,steady){
 // Integrated desktop GPUs can also be vertex-bound in a full room.
 // Restore desktop distance as soon as the crowd subsides.
 if(!frameRate.fast&&!handheld&&(!publicRoom.active||!busy)){
  if(!budget.tier)return false;
  budget.tier=budget.stable=budget.slow=0;
  if(budget===roadBudget)lastCull.x=Infinity;
  else flight.lastTile.x=Infinity;
  return false
 }
 const old=budget.tier;
 budget.slow=uneven?budget.slow+1:0;
 budget.stable=steady?budget.stable+1:0;
 if(budget.slow>=(busy?1:2)||busy&&!old)budget.tier=min(2,old+1);
 else if(budget.stable>=8&&old>(busy?1:0))budget.tier--;
 if(old===budget.tier)return false;
 budget.stable=budget.slow=0;
 if(budget===roadBudget)lastCull.x=Infinity;
 else flight.lastTile.x=Infinity;
 return old<budget.tier
}
// 低幀率時若只看毫秒，每幀都可能重畫第二個視角。以近期的幀間隔錯開工作。
function secondaryPeriod(base,frames,limit){
 if(frameRate.fast)base*=1.1+.15*frameRate.pressure;
 if(mode!=='ride')return min(limit,base);
 // 一段時間內反覆跳幀時，額外留一幀空間給主視角，兩段平穩後恢復。
 return min(limit,max(base,frames*rideFrameMs)+(gapWindows?rideFrameMs:0))
}
// Changing the drawing buffer while riding reallocates GPU attachments.
// Instead, draw into the lower-left viewport and let the compositor scale it.
function setRideViewport(riding,scale=rideScale){
 // 手機在風鏡合成時放大場景，畫布始終與 HUD 同大。避免主畫面模式縮放後偏離視窗。
 const ratio=riding&&(!handheld||mode==='fly')?scale/quality.scale:1;
 renderer.setViewport(0,0,innerWidth*ratio,innerHeight*ratio);
 renderer.domElement.style.transformOrigin='left bottom';
 renderer.domElement.style.transform=ratio===1?'none':'scale('+(1/ratio)+')'
}
// 同一場雨換路線時沿用已找到的繪圖比例。視窗尺寸、螢幕或天氣改變則重新衡量。
let rainSize;
function sameRainView(){
 return wx.rain&&rainSize&&rainSize.rain===wx.rain&&rainSize.width===innerWidth&&
    rainSize.target===frameRate.target&&rainSize.height===innerHeight&&rainSize.dpr===devicePixelRatio
}
function initialRideScale(){
 // 手機在雨天從較輕的繪圖負載起步，穩定後沿用原有回升機制。
 if(!sameRainView())return frameRate.fast||handheld&&wx.rain&&!plan.lesson?quality.scale-.08:quality.scale;
 // 車流散去後曾經回升的比例，未必適合換線後再次進入停車場車陣。
 return plan.lesson?rainSize.scale:min(rainSize.scale,rainSize.crowd??quality.scale)
}
function denseTraffic(){
 let near=0;
 const group=publicRoom.active?publicRoom.actors:trailTraffic.riders;
 for(const r of group)if(r.range<35*35&&++near>=5)return true;
 return false
}
let fpsStart=0,fpsFrames=0,slowWindows=0,fastWindows=0,lastCallback=0,lateFrames=0;
function resetFrameRate(){
 restFrame=false;gapWindows=restUntil=0;
 rideFrameMs=frameRate.budget;fpsStart=fpsFrames=slowWindows=fastWindows=lastCallback=lateFrames=0
}
function setFrameMode(target){
 const saved=frameRate.choose(target);
 resetFrameRate();
 if(typeof flight!=='undefined'){
  flight.lastDraw=flight.spent=flight.frames=flight.stable=0;
  flightFPSAt=flightCount=0
 }
 return saved
}
function tuneFrameRate(fps,now){
 // 每半秒看回呼間隔。連續兩段都反覆跳幀才減輕負擔，平穩的 45 或 50 Hz
 // 不會只因低於 60 就持續降解析度。回升前留五秒穩定餘裕。
 const crowded=(wx.rain||publicRoom.active)&&denseTraffic();
 // An online pack can enter view in under a second. React to repeated missed frames
 // in the first window and keep the HUD and close garments at full detail.
 const downAfter=publicRoom.active&&crowded&&lateFrames>=4?1:2;
 const uneven=lateFrames>=2||fps<frameRate.target*(frameRate.fast?.9:2/3);
 const steady=!lateFrames&&fps>=frameRate.target*.915&&frameRate.work<frameRate.budget*.8;
 frameRate.feedback(now,uneven,steady,rideScale<=minSceneScale()+.001);
 gapWindows=uneven?2:max(0,gapWindows-1);
 slowWindows=uneven?slowWindows+1:0;
 fastWindows=steady?fastWindows+1:0;
 if(adjustScenery(roadBudget,crowded,uneven,steady)&&fps>=38){
  slowWindows=0;return
 }
 if(slowWindows<downAfter&&fastWindows<10)return;
 const scale=clamp(rideScale+(slowWindows>=downAfter?-.08:.04),minSceneScale(),quality.scale);
 slowWindows=fastWindows=0;
 if(wx.rain){
  const crowd=crowded?scale:sameRainView()?rainSize.crowd:undefined;
  rainSize={scale,crowd,target:frameRate.target,rain:wx.rain,width:innerWidth,height:innerHeight,dpr:devicePixelRatio}
 }
 if(abs(rideScale-scale)<.001)return;
 rideScale=scale;
 setRideViewport(true)
}
function minSceneScale(){return frameRate.fast?.68:quality.minScale}
// Switch only on an already scheduled shadow pass. Keep the original
// attachment, and allocate the smaller one at most once for the whole session.
let fullSunMap,smallSunMap;
function chooseSunMap(){
 const shadow=shadowLight.shadow;
 if(!shadow.map)return;
 const lower=frameRate.fast&&frameRate.pressure>=2;
 if(lower&&shadow.mapSize.x===1024){
  fullSunMap=shadow.map;
  if(!smallSunMap){
   smallSunMap=fullSunMap.clone();
   smallSunMap.setSize(512,512)
  }
  shadow.map=smallSunMap;shadow.mapSize.set(512,512)
 }else if(fullSunMap&&shadow.map===smallSunMap&&(!frameRate.fast||frameRate.pressure===0)){
  shadow.map=fullSunMap;shadow.mapSize.set(1024,1024)
 }
}
// At 144 Hz, 60 fps normally alternates 2 and 3 vsyncs. Count only
// intervals beyond the longer of these, not intentional skipped paints.
function missedFrame(){
 const hz=frameRate.hz||60;
 return max(frameRate.budget*1.5,1000/hz*(Math.ceil(hz/frameRate.target-.02)+.22))
}
function updateFPS(now){
 if(mode!=='ride'||document.hidden){resetFrameRate();return}
 if(!fpsStart){
  // 開始騎乘或切回前景後，重新累積完整樣本。
  resetFrameRate();lastCallback=fpsStart=now;$('fps').textContent='— FPS';return
 }
 // 使用回呼實際到達時間，包含遊戲繪製以外的等候。模擬仍沿用 RAF 時鐘。
 const gap=now-lastCallback;
 if(gap>missedFrame())lateFrames++;
 // 剛錯過一次完整畫面時讓主視角先追上進度，避免在補算物理時又畫副視角。
 restFrame=gap>max(frameRate.budget*1.92,rideFrameMs*1.6)&&now>=restUntil;
 if(restFrame)restUntil=now+150;
 lastCallback=now;fpsFrames++;
 const duration=now-fpsStart;
 if(duration<500)return;
 const fps=1000*fpsFrames/duration;
 rideFrameMs=mix(rideFrameMs,min(50,duration/fpsFrames),.55);
 frameRate.lastFPS=round(fps);
 $('fps').textContent=frameRate.lastFPS?frameRate.lastFPS+' FPS':'<1 FPS';
 tuneFrameRate(fps,now);
 fpsStart=now;fpsFrames=lateFrames=0
}
