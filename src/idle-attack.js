// A user-initiated media element can start before a suspended Web Audio
// clock advances. Play only the first CRF idle attack, never a second loop.
const idleAttack=(()=>{
 const clip=$('firstIdle');
 let used=false,active=false,releasing=false,timer,deadline;
 function eligible(){
  return garageReady&&mode==='garage'&&b.code==='CRF'&&!muted&&!document.hidden&&
   !soundOutput?.blocked&&!washBay.active&&testTime<0&&!tour&&!hornDemo
 }
 function gain(value){
  if(!soundOutput)return;
  const g=soundOutput.engineIn.gain,t=audio.currentTime;
  g.cancelScheduledValues(t);
  if(value)g.setTargetAtTime(1,t,.024);
  else g.setValueAtTime(0,t)
 }
 function stop(){
  if(!active)return;
  active=false;clearTimeout(timer);
  clip.pause();
  gain(1)
 }
 function follow(){
  if(!active)return;
  const time=clip.currentTime;
  if(!eligible()||clip.ended||performance.now()>deadline)return stop();
  if(!releasing&&time>=clip.duration-.14){releasing=true;gain(1)}
  timer=setTimeout(follow,24)
 }
 function sync(){
  if(!active)return;
  if(!eligible())stop();
  else if(!releasing)gain(0)
 }
 function begin(e){
  if(used||!e.isTrusted||!eligible())return;
  // A running pre-authorized output needs no handoff. A touchend or click
  // can be the first eligible action in an embedded iPhone browser.
  if(audio?.state==='running'&&audio.currentTime>0){used=true;return}
  if(navigator.userActivation?.isActive===false&&!['touchend','click'].includes(e.type))return;
  if(e.target.closest?.('#start,#skyLaunch,#wash,#routeSelect,#audition,#hornListen,.choice,#prev,#next,.playback'))return;
  used=active=true;
  deadline=performance.now()+1400;
  gain(0);
  try{
   clip.play()?.catch(error=>{
    stop();
    if(error.name==='NotAllowedError')used=false
   });
   // Never let an undecoded clip delay or replay over the live synth.
   timer=setTimeout(()=>clip.currentTime>0||clip.played.length?follow():stop(),115)
  }catch{stop()}
 }
 clip.addEventListener('ended',stop);
 clip.addEventListener('error',stop);
 window.addEventListener('pagehide',stop);
 window.addEventListener('blur',stop);
 document.addEventListener('freeze',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {begin,sync,stop,get active(){return active}}
})();
