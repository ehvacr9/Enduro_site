// One background pass through the same 19 pressure models as the player's engine.
// Seven seconds of mono audio per bike would be expensive on the audio thread.
const roomSamples=new Map(),roomEvents=new Set();
let roomAudioJob;
function renderRoomBanks(){
 self.onmessage=({data:configs})=>{
  const rate=24000,motor=new PressureMotor(rate);
  for(const s of configs){
   const clips={};
   for(const [key,rpm,load] of [['idle',s.idle,0],['pull',s.rev*.45,.57],['open',s.rev*.81,.97],['cold',0,0],['warm',0,0]]){
    const start=!rpm,coldStart=key==='cold';
    motor.setup({s,reset:true,rpm:rpm||s.idle,throttle:load,load,coast:0,previewStart:start,coldStart});
    const n=start?Math.ceil((motor.spinTime+.26)*rate):Math.round(rate*motor.div*Math.round(.5*rpm/motor.div)/rpm);
    const lead=start?0:Math.round(rate*.48),L=new Float32Array(n+lead),R=new Float32Array(L.length);
    motor.render(L,R,0);
    const out=new Float32Array(n);
    let power=0;
    for(let i=0;i<n;i++){
     const j=i+lead,t=Math.min(1,(n-i)/512);
     let x=(L[j]+R[j])*.5*t;
     if(!start&&t<1)x+=(L[j-n]+R[j-n])*.5*(1-t);
     out[i]=x;power+=x*x
    }
    const norm=Math.min(6,(start?.21:.18)/Math.max(.00001,Math.sqrt(power/n)));
    for(let i=0;i<n;i++)out[i]=Math.tanh(out[i]*norm);
    clips[key]=out
   }
   postMessage({code:s.code,rate,clips},Object.values(clips).map(c=>c.buffer))
  }
 }
}
function prepareRoomAudio(){
 if(!audio||roomAudioJob||roomSamples.size===bikes.length)return;
 const code='const mix=(a,b,t)=>a+(b-a)*t;\n'+engineNm.toString()+'\n'+PressureMotor.toString()+'\n('+renderRoomBanks.toString()+')()';
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{
  const w=roomAudioJob=new Worker(url);
  const done=()=>{w.terminate();roomAudioJob=null};
  w.onerror=done;
  w.onmessage=({data:{code,rate,clips}})=>{
   for(const key of Object.keys(clips)){
    const buffer=audio.createBuffer(1,clips[key].length,rate);
    buffer.copyToChannel(clips[key],0);clips[key]=buffer
   }
   roomSamples.set(code,clips);
   if(roomSamples.size===bikes.length)done()
  };
  w.postMessage(bikes.map(motorConfig))
 }catch{roomAudioJob?.terminate();roomAudioJob=null}
 finally{URL.revokeObjectURL(url)}
}
function roomListening(){
 return (mode==='ride'||mode==='fly'&&!$('airAtlas').open)&&publicRoom.active
}
function remoteCue(r,type){
 if(!audio||!roomListening()||muted||document.hidden||soundOutput.blocked||roomEvents.size>=5||audio.state!=='running')return;
 const beep=type==='horn',f=trafficSound(r,mode==='fly'?flight.yaw:sightYaw);
 if(f.distance>=(beep?32:28)||beep&&liveHornTones>=3)return;
 if(!beep&&performance.now()-(r.lastStart??-Infinity)<900)return;
 const pan=audio.createStereoPanner(),volume=audio.createGain(),at=audio.currentTime;
 pan.pan.value=f.pan;pan.connect(volume).connect(soundOutput.traffic);
 let src,stop;
 if(beep){
  let release=discHorn(audio,pan,hornProfile(r.bike.code),.24);
  stop=()=>{if(release){release();release=null}};
  setTimeout(stop,185)
 }else{
  r.lastStart=performance.now();
  const clip=roomSamples.get(r.bike.code)?.[type];
  if(clip){
   src=audio.createBufferSource();src.buffer=clip;src.connect(pan);src.start();
   r.motorAfter=at+clip.duration-.115
  }else{
   // Restricted WebViews may not support Blob workers. Use the engine's own
   // switch/ratchet, compression and pickup envelope in short offline chunks.
   const motor=new PressureMotor(16000);
   motor.setup({s:motorConfig(r.bike),reset:true,rpm:r.bike.idle,load:0,throttle:0,coast:0,previewStart:true,coldStart:type==='cold'});
   const b=audio.createBuffer(1,Math.ceil(16000*(motor.spinTime+.2)),16000);
   motor.render(b.getChannelData(0),new Float32Array(b.length),0);
   src=audio.createBufferSource();src.buffer=b;src.connect(pan);src.start();r.motorAfter=at+b.duration-.1
  }
  stop=()=>src.stop()
 }
 const e={r,type,pan,volume,stop,spatial:f,until:at+(beep?.27:src.buffer.duration)};
 roomEvents.add(e);moveCue(e,f,true)
}
function moveCue(e,f,first=false){
 const g=(1-smooth(17,e.type==='horn'?32:28,f.distance))/(1+(f.distance/6.2)**1.65);
 if(first)e.volume.gain.value=g;
 else{
  e.volume.gain.setTargetAtTime(g,audio.currentTime,.025);
  e.pan.pan.setTargetAtTime(f.pan,audio.currentTime,.03)
 }
}
function clearCues(){
 for(const e of roomEvents){e.volume.disconnect();e.stop();if(e.type!=='horn')e.r.motorAfter=0}
 roomEvents.clear()
}
// The three nearest engines crossfade the original idle, load and high-rpm loops.
// More distant vehicles share the cheaper oscillator pool. A voice never doubles.
function retireLayers(v){
 if(!v.layers)return;
 const t=audio.currentTime;
 for(const {src,g} of v.layers){
  g.gain.setTargetAtTime(0,t,.012);src.stop(t+.065);
  src.onended=()=>{
   src.disconnect();g.disconnect();
   if(!v.closed&&v.faders.length<3)v.faders.push(g)
  }
 }
 v.layers=null
}
function layerEngine(v,r,f,near){
 const bank=near&&roomSamples.get(r.bike.code),t=audio.currentTime;
 if(!bank){
  if(v.layers){retireLayers(v);v.base.gain.setTargetAtTime(1,t,.025)}
  return
 }
 if(!v.layers){
  v.base.gain.setTargetAtTime(0,t,.025);
  v.layers=['idle','pull','open'].map((k,i)=>{
   // Sources are single use. Reuse the fader only after the old source ended.
   const src=audio.createBufferSource(),g=v.faders.pop()||audio.createGain();
   g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);
   src.buffer=bank[k];src.loop=true;src.connect(g).connect(v.filter);
   const rpm=[r.bike.idle,r.bike.rev*.45,r.bike.rev*.81][i];
   src.playbackRate.value=clamp(f.hz*cadence(r.bike)/rpm,.4,2.1);src.start();
   return {src,g,rpm}
  })
 }
 const low=1-smooth(r.bike.idle*1.05,r.bike.rev*.4,r.rpm),high=smooth(.46,.76,r.rpm/r.bike.rev);
 for(let i=0;i<v.layers.length;i++){
  const {src,g,rpm}=v.layers[i];
  src.playbackRate.setTargetAtTime(clamp(f.hz*cadence(r.bike)/rpm,.4,2.1),t,.02);
  g.gain.setTargetAtTime(1.8*sqrt(i===0?low:i===1?max(0,1-low-high):high),t,.022)
 }
}
