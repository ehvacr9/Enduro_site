// Start the first few CRF pulses on the media path while Web Audio wakes.
// Join at a quiet point between strokes, never by mixing two firing peaks.
const idleAttack=(()=>{
 const clip=$('firstIdle'),lead=Number(clip.dataset.lead);
 let used=false,active=false,timer,deadline,level,meter,samples,join;
 let mediaTime,advancedAt;
 function eligible(){
  // A quick rev request must not silence the clip before its replacement
  // can run. Never wait for an engine when muting or leaving this bike.
  const waiting=active&&awaitDemo&&(!engineNode||audio.state!=='running'||!audio.currentTime);
  return garageReady&&mode==='garage'&&!reportOpen()&&b.code==='CRF'&&!muted&&!document.hidden&&
   !soundOutput?.blocked&&!washBay.active&&(testTime<0||waiting)&&!tour&&!hornDemo
 }
 function hold(){
  if(!soundOutput)return;
  level=soundOutput.engineLevel.gain;
  level.cancelScheduledValues(audio.currentTime);
  level.setValueAtTime(0,audio.currentTime);
  join=null;clip.loop=true
 }
 function stop(){
  if(!active)return;
  active=false;clearTimeout(timer);
  clip.loop=false;clip.pause();
  if(meter){engineNode.disconnect(meter);meter=samples=null}
  if(level&&(!join||audio.currentTime<join)){
   const now=audio.currentTime;
   if(level.cancelAndHoldAtTime)level.cancelAndHoldAtTime(now);
   else level.cancelScheduledValues(now);
   level.setTargetAtTime(1,now,.006)
  }
  level=join=null
 }
 // An AudioContext can report running before the first buffer arrives.
 function hasEngine(){
  if(!engineNode||audio.state!=='running'||audio.currentTime<=0)return false;
  if(!meter){
   meter=audio.createAnalyser();meter.fftSize=1024;
   samples=new Float32Array(meter.fftSize);engineNode.connect(meter);
   return false
  }
  meter.getFloatTimeDomainData(samples);
  return samples.some(v=>Math.abs(v)>.001)
 }
 function outputTime(){
  const now=audio.currentTime,stamp=audio.getOutputTimestamp?.();
  if(stamp?.contextTime>0&&stamp.performanceTime>0){
   const heard=stamp.contextTime+(performance.now()-stamp.performanceTime)/1000;
   if(heard<=now&&heard>now-.25)return heard
  }
  return now
 }
 function plan(end){
  // The compressor delays engine samples by 6 ms. Schedule the level on
  // the audio clock, even if a long garage frame covers the whole fade.
  join=end-.006;
  sendEngine({idleAt:join+lead});
  level.cancelScheduledValues(audio.currentTime);
  level.setValueAtTime(0,join-lead);
  level.linearRampToValueAtTime(1,join);
  clip.loop=false
 }
 function follow(){
  if(!active)return;
  const now=performance.now(),time=clip.currentTime;
  if(!eligible()||clip.ended||clip.paused||now>deadline)return stop();
  if(time!==mediaTime){advancedAt=now;mediaTime=time}
  const stuck=now-advancedAt>115;
  const left=clip.duration-time;
  if(join&&audio.state!=='running')hold();
  // A slow WebView can delay both paths. Do not cut off a pending play
  // just because a timer expired. Prefer actual samples from either path.
  if(stuck&&hasEngine())return stop();
  if(left<.35&&left>.08&&testTime<0&&hasEngine()){
   const end=outputTime()+left;
   // A media buffer boundary can move the estimate by 10–16 ms and
   // back. Do not retime an already scheduled firing for that jitter.
   if(end-audio.currentTime>.075&&(!join||Math.abs(end-.006-join)>.020))plan(end)
  }
  timer=setTimeout(follow,24)
 }
 function sync(){
  if(!active)return;
  if(!eligible())stop();
  else if(!level)hold()
 }
 function begin(e){
  if(used||!e.isTrusted||!eligible())return;
  if(audio?.state==='running'&&audio.currentTime>0){used=true;return}
  if(navigator.userActivation?.isActive===false&&!['touchend','click'].includes(e.type))return;
  if(e.target.closest?.('#start,#skyLaunch,#wash,#routeSelect,#dynoButton,#audition,#hornListen,.choice,#prev,#next,.playback'))return;
  used=active=true;
  // Repeat complete cycles only if the first output buffer is very late.
  mediaTime=0;advancedAt=performance.now();deadline=advancedAt+4350;
  clip.loop=true;hold();
  try{
   clip.play()?.catch(error=>{
    stop();
    if(error.name==='NotAllowedError')used=false
   });
   timer=setTimeout(follow,115)
  }catch{stop()}
 }
 clip.addEventListener('ended',stop);
 clip.addEventListener('error',stop);
 window.addEventListener('pagehide',stop);
 window.addEventListener('blur',stop);
 document.addEventListener('freeze',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 // 新訪客可能在暱稱畫面就解鎖音訊，因而完全不經過開場音檔。
 // 僅在第一次車庫怠速短暫量測混音輸出，正常出聲立即拆除，不參與逐幀更新。
 let checked=false,watching=false,retries=0;
 function verify(){
  if(checked||watching||!eligible()||audio.state!=='running'||!engineNode)return;
  watching=true;
  const tap=audio.createAnalyser();
  tap.fftSize=2048;
  const buffer=new Float32Array(tap.fftSize);
  soundOutput.gate.connect(tap);
  let since=audio.currentTime,attempts=0;
  function finish(){
   soundOutput.gate.disconnect(tap);
   watching=false
  }
  function sample(){
   if(!eligible()||audio.state!=='running'||lastMotor!==b.code||lastRide!==null||++attempts>60)return finish();
   // 音檔交接期間引擎音量會刻意歸零。等它結束，按音訊時鐘判斷持續無聲。
   if(active)since=audio.currentTime;
   else{
    tap.getFloatTimeDomainData(buffer);
    if(buffer.some(v=>Math.abs(v)>.001)){checked=true;return finish()}
    if(audio.currentTime-since>=.28){
     finish();
     if(retries++<2){lastMotor='';syncGarageIdle()}
     else checked=true;
     return
    }
   }
   setTimeout(sample,100)
  }
  setTimeout(sample,100)
 }
 return {begin,sync,stop,verify,get active(){return active}}
})();
