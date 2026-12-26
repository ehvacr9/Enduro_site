// Start the first few CRF pulses on the media path while Web Audio wakes.
// Join at a quiet point between strokes, never by mixing two firing peaks.
const idleAttack=(()=>{
 const clip=$('firstIdle'),lead=Number(clip.dataset.lead);
 let active=false,timer,level,meter,meterNode,samples,join,playId=0;
 let mediaTime,advancedAt;
 function eligible(){
  // A quick rev request must not silence the clip before its replacement
  // can run. Never wait for an engine when muting or leaving this bike.
  const waiting=active&&awaitDemo&&(!engineNode||audio.state!=='running'||!audio.currentTime);
  return garageReady&&mode==='garage'&&!reportOpen()&&b.code==='CRF'&&!muted&&!document.hidden&&
   !soundOutput?.blocked&&!washBay.active&&!wardrobe.active&&(testTime<0||waiting)&&!tour&&!hornDemo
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
  detach();
  if(level&&(!join||audio.currentTime<join)){
   const now=audio.currentTime;
   if(level.cancelAndHoldAtTime)level.cancelAndHoldAtTime(now);
   else level.cancelScheduledValues(now);
   level.setTargetAtTime(1,now,.006)
  }
  level=join=null;
  showSoundState()
 }
 function detach(){
  if(meter)meterNode.disconnect(meter);
  meter=meterNode=samples=null
 }
 // During the handoff the live engine is intentionally muted. Check the raw
 // engine then, and the actual output once the media element has stopped.
 function signal(node){
  if(!node||audio.state!=='running'||audio.currentTime<=0)return false;
  if(meterNode!==node){
   detach();
   meter=audio.createAnalyser();meter.fftSize=2048;
   samples=new Float32Array(meter.fftSize);meterNode=node;node.connect(meter);
   return false
  }
  meter.getFloatTimeDomainData(samples);
  return samples.some(v=>Math.abs(v)>.001)
 }
 function hasEngine(){return signal(engineNode)}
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
  if(!eligible()||clip.ended||clip.paused)return stop();
  if(time!==mediaTime){advancedAt=now;mediaTime=time}
  const stuck=now-advancedAt>115;
  const left=clip.duration-time;
  if(join&&audio.state!=='running')hold();
  // A healthy media loop may be the only working output in a WebView.
  // Time out a stalled element, never a moving one waiting for its replacement.
  if(stuck&&(hasEngine()||now-advancedAt>4350))return stop();
  if(left<.35&&left>.08&&testTime<0&&hasEngine()){
   const end=outputTime()+left;
   // A media buffer boundary can move the estimate by 10–16 ms and
   // back. Do not retime an already scheduled firing for that jitter.
   if(end-audio.currentTime>.075&&(!join||Math.abs(end-.006-join)>.020))plan(end)
  }
  timer=setTimeout(follow,!engineNode||audio.state!=='running'?100:24)
 }
 function sync(){
  if(!active)return;
  if(!eligible())stop();
  else if(!level)hold()
 }
 function begin(){
  if(checked||active||!eligible())return;
  active=true;
  const id=++playId;
  mediaTime=clip.currentTime;advancedAt=performance.now();
  clip.loop=true;hold();
  try{
   clip.play()?.catch(()=>{if(playId===id)stop()});
   timer=setTimeout(follow,115)
  }catch{stop()}
 }
 clip.addEventListener('ended',stop);
 clip.addEventListener('error',stop);
 window.addEventListener('pagehide',stop);
 window.addEventListener('blur',stop);
 document.addEventListener('freeze',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 // Do not rely on statechange or on a possibly frozen AudioContext clock.
 // Verify once, only for the first CRF idle. Nothing runs in the render loop.
 let checked=false,watching=false,restarted=false,retries=0;
 function verify(){
  if(checked||!audio||watching||!eligible()||(!active&&audio.state!=='running'))return;
  watching=true;
  if(!active)signal(soundOutput.gate);
  let clock=audio.currentTime,moved=performance.now(),quiet,tries=0;
  function finish(){
   if(!active)detach();
   watching=false
  }
  function sample(){
   if(!eligible()||testTime>=0||++tries>80)return finish();
   const now=performance.now(),t=audio.currentTime;
   if(t!==clock){moved=now;clock=t}
   if(audio.state!=='running'){
    quiet=undefined;moved=now;
    if(!active&&tries>12)return finish()
   }else if(now-moved>360){
    // Some iOS WebViews report running with a stopped render clock.
    // Only cycle a running context, never a suspended or hidden one.
    if(!restarted){
     restarted=true;
     audio.suspend().then(()=>{
      if(!shouldSuspendAudio())resumeSound()
     }).catch(()=>{})
    }
   }else if(!engineNode){
    soundOutput.demand()
   }else if(lastMotor!==b.code||lastRide!==null){
    // A WebView may resolve resume() without delivering statechange.
    syncGarageIdle()
   }else if(active?hasEngine():signal(soundOutput.gate)){
    quiet=undefined;
    if(!active){checked=true;return finish()}
   }else{
    quiet??=t;
    if(t-quiet>=.24&&retries<2){
     quiet=undefined;
     detach();
     retryGarageIdle(++retries===2)
    }
   }
   setTimeout(sample,90)
  }
  setTimeout(sample,65)
 }
 return {begin,sync,stop,verify,get active(){return active}}
})();
