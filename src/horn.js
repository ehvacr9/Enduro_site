// Accessory on all bikes. HELLA S70 3AL 012 588-061 specifies 460 Hz.
// The harmonic balance and envelope are game tuning, not an OEM recording.
function discHorn(ctx,output){
 const tone=ctx.createOscillator(),level=ctx.createGain();
 const harmonics=Float32Array.of(0,1,.62,.36,.77,.57,.41,.29,.09,.05,.025);
 tone.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics));
 tone.frequency.value=460;
 const start=ctx.currentTime;
 level.gain.setValueAtTime(0,start);
 level.gain.linearRampToValueAtTime(.36,start+.012);
 level.gain.linearRampToValueAtTime(.30,start+.045);
 tone.connect(level).connect(output);
 tone.onended=()=>{tone.disconnect();level.disconnect()};
 tone.start(start);
 return ()=>{
  // A quick tap should remain audible even within one audio block.
  const end=Math.max(ctx.currentTime,start+.045);
  level.gain.setValueAtTime(.30,end);
  level.gain.exponentialRampToValueAtTime(.0001,end+.055);
  tone.stop(end+.06)
 }
}
const hornButton=$('horn'),hornInputs=new Set();
let releaseHorn=null;
function pressHorn(input){
 if(mode!=='ride'||!$('modal').hidden||hornInputs.has(input))return;
 if(muted){tell('已靜音，按 B 開啟聲音',1);return}
 if(!audio||audio.state==='suspended')startAudio();
 if(!audio||!master||muted)return;
 hornInputs.add(input);
 if(!releaseHorn)releaseHorn=discHorn(audio,master);
 hornButton.setAttribute('aria-pressed','true')
}
function stopHorn(input){
 if(input===undefined)hornInputs.clear();
 else hornInputs.delete(input);
 if(hornInputs.size||!releaseHorn)return;
 releaseHorn();releaseHorn=null;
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
