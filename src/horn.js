// Cache wavetables per context. Each press gets its own click-free envelope.
const hornWaves=new WeakMap();
let liveHornTones=0;
function discHorn(ctx,output,profile,volume=.30){
 let waves=hornWaves.get(ctx);
 if(!waves)hornWaves.set(ctx,waves=new Map());
 if(!waves.has(profile)){
  const partials=Float32Array.of(0,...profile.amps);
  waves.set(profile,ctx.createPeriodicWave(new Float32Array(partials.length),partials))
 }
 const tone=ctx.createOscillator(),level=ctx.createGain();
 tone.setPeriodicWave(waves.get(profile));
 tone.frequency.value=profile.hz;
 const start=ctx.currentTime;
 level.gain.setValueAtTime(0,start);
 level.gain.linearRampToValueAtTime(volume*1.2,start+.012);
 level.gain.linearRampToValueAtTime(volume,start+.045);
 tone.connect(level).connect(output);
 tone.onended=()=>{
  tone.disconnect();level.disconnect();
  if(ctx===audio&&--liveHornTones===0&&audioIdle())scheduleAudioIdle()
 };
 tone.start(start);
 if(ctx===audio)liveHornTones++;
 return ()=>{
  // A quick tap should remain audible even within one audio block.
  const end=Math.max(ctx.currentTime,start+.045);
  level.gain.setValueAtTime(volume,end);
  level.gain.exponentialRampToValueAtTime(.0001,end+.055);
  tone.stop(end+.06)
 }
}
let hornDemo=null,hornTimer;
function stopHornDemo(){
 if(!hornDemo)return;
 clearTimeout(hornTimer);
 hornDemo();hornDemo=null;
 $('hornDemo')?.setAttribute('aria-pressed','false');
 soundSet()
}
function playHornDemo(){
 if(muted||mode!=='garage')return;
 stopHornDemo();
 if(testTime>=0)stopListening();
 startAudio();
 if(muted||!audio)return;
 // Preview directly at listening-guide level while the engine bus stays muted.
 clearTimeout(idleTimer);
 hornDemo=discHorn(audio,audio.destination,hornProfile(b.code),.095);
 $('hornDemo').setAttribute('aria-pressed','true');
 hornTimer=setTimeout(stopHornDemo,450)
}
function hornControls(code){
 const profile=hornProfile(code);
 return '<div class="hornDemo"><button id="hornDemo" aria-pressed="false"'+(muted?' disabled':'')+'>'+
  (muted?'喇叭已靜音':'試聽喇叭')+'</button><span>'+profile.hz+' Hz · '+(profile.code?profile.tag:'模擬加裝 S70')+
  '</span><a href="horns.html" target="_blank" rel="noopener">比較音色 ↗</a></div>'
}
const hornButton=$('horn'),hornInputs=new Set();
let releaseHorn=null,activeHorn=null,hornPhase=0,hornTap=false;
// 短按也完整觸鍵一次，長按則停在按下的位置。動畫不依賴音訊是否啟用。
function animateHorn(horn,h){
 if(!hornPhase&&!hornTap&&!hornInputs.size)return;
 if(hornTap||hornInputs.size){
  hornPhase=min(1,hornPhase+h/.11);
  if(hornPhase===1)hornTap=false
 }else hornPhase=max(0,hornPhase-h/.14);
 poseHorn(horn,hornPhase);
 activeHorn=hornPhase?horn:null
}
function labelHorn(){
 const sound=hornProfile(b.code);
 hornButton.title=b.name+' · '+sound.hz+' Hz · '+(sound.code?sound.tag+' · 合成音':'模擬加裝 S70')+'　按住鳴笛 (C)';
 hornButton.setAttribute('aria-label',b.name+' 按住鳴笛，'+sound.hz+' 赫茲')
}
function pressHorn(input){
 if(mode!=='ride'||!$('modal').hidden||hornInputs.has(input))return;
 hornInputs.add(input);
 hornTap=true;
 hornButton.setAttribute('aria-pressed','true');
 if(muted){tell('已靜音，按 B 開啟聲音',1);return}
 if(!audio||audio.state==='suspended')startAudio();
 if(!audio||!master||muted)return;
 if(!releaseHorn)releaseHorn=discHorn(audio,master,hornProfile(b.code))
}
function stopHorn(input){
 if(input===undefined){
  hornInputs.clear();hornPhase=0;hornTap=false;
  if(activeHorn)poseHorn(activeHorn,0);
  activeHorn=null
 }else if(!hornInputs.delete(input)||hornInputs.size)return;
 if(releaseHorn){releaseHorn();releaseHorn=null}
 hornButton.setAttribute('aria-pressed','false')
}
hornButton.onpointerdown=e=>{
 if(e.button!==0)return;
 e.preventDefault();
 hornButton.setPointerCapture(e.pointerId);
 pressHorn(e.pointerId)
};
hornButton.onpointerup=hornButton.onpointercancel=hornButton.onlostpointercapture=e=>stopHorn(e.pointerId);
hornButton.oncontextmenu=e=>e.preventDefault();
// Assistive activation without pointer events.
hornButton.onclick=e=>{
 if(!e.pointerType&&e.detail===0){pressHorn('click');stopHorn('click')}
};
hornButton.onkeydown=e=>{
 if(!['Enter','Space'].includes(e.code))return;
 e.preventDefault();e.stopPropagation();
 if(!e.repeat)pressHorn(e.code)
};
hornButton.onblur=()=>{stopHorn('Enter');stopHorn('Space')};
