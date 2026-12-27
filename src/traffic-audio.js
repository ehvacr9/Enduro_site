// 陪騎使用獨立脈衝波，沿用車款點火節奏和齒比。音源隨近景車友輪用。
function trafficSound(r,yaw,out={}){
 const flying=mode==='fly',eye=flying?airCam.position:p;
 const dx=r.x-eye.x,dz=r.z-eye.z,dy=(r.floorY??getHeight(r.x,r.z))+.72-(flying?eye.y:p.height);
 const distance=max(.35,hypot(dx,dz,dy)),fx=sin(yaw),fz=-cos(yaw);
 const front=clamp((fx*dx+fz*dz)/distance,-1,1);
 const lateral=clamp((-fz*dx+fx*dz)/distance,-1,1);
 const radial=((r.speed*r.point.fx-(flying?0:p.vx))*dx+(r.speed*r.point.fz-(flying?0:p.vz))*dz)/distance;
 const hz=r.rpm/cadence(r.bike)*clamp(343/(343+radial),.89,1.13);
 const facing=clamp((dx*r.point.fx+dz*r.point.fz)/distance,-1,1);
 const rpm=clamp(r.rpm/r.bike.rev),cut=r.cut&&r.pedal>=0;
 const overrun=(1-r.throttle)*smooth(.2,.62,rpm)*clamp(-r.slope*3+.55*r.brake);
 const effort=r.throttle*(cut?.14:1)*(.84+.32*r.load+.28*max(0,r.slope));
 const attenuation=(1-smooth(36,54,distance))/(1+(distance/6.2)**1.54);
 const gain=attenuation*(.109+.127*effort+.065*rpm+.048*overrun)*(.89+.11*front)*(.9+.1*facing)*(cut?.48:1);
 const cutoff=(620+1660*effort+1240*rpm-410*overrun)*(.78+.22*front)/(1+.032*distance);
 out.gain=gain;out.hz=hz;out.cutoff=cutoff;out.pan=lateral*.94;out.distance=distance;
 return out
}
function makeTrafficVoice(){
 const osc=audio.createOscillator(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 const stereo=audio.createStereoPanner();
 gain.gain.value=0;filter.type='lowpass';filter.Q.value=.38;
 const base=audio.createGain();
 osc.connect(base).connect(filter).connect(stereo).connect(gain).connect(soundOutput.traffic);
 osc.start();
 return {osc,base,filter,gain,stereo,owner:null,spatial:{},faders:[]}
}
const trafficWaves=new Map();
function trafficWave(bike){
 if(!trafficWaves.has(bike.code)){
  const real=new Float32Array(25),imag=new Float32Array(25);
  const single=cadence(bike)===120;
  for(let i=1;i<imag.length;i++){
   const body=single?exp(-((i-4)**2)/13):exp(-((i-2)**2)/9);
   const tone=.44+.67*body+.16*cos(i*bike.idle*.001);
   imag[i]=tone*pow(i,-.64);real[i]=.23*imag[i]*sin(i*bike.rev*.0003)
  }
  trafficWaves.set(bike.code,audio.createPeriodicWave(real,imag))
 }
 return trafficWaves.get(bike.code)
}
// 最近的八輛車會不斷輪換。音源隨聽得到的引擎分配，避免每個席位都留下常駐振盪器。
const idleMotors=[];
function releaseTrafficAudio(){
 clearCues();
 for(const rig of trailTraffic.pool)if(rig.voice){
  idleMotors.push(rig.voice);rig.voice=null
 }
 for(const voice of idleMotors){
  voice.closed=true;voice.faders.length=0;
  retireLayers(voice);voice.gain.disconnect();voice.osc.stop()
 }
 idleMotors.length=0;lastRemoteMix=-1
}
function quietTraffic(rig){
 const voice=rig.voice;
 if(!voice?.owner)return;
 retireLayers(voice);voice.owner=null;voice.gain.gain.setTargetAtTime(0,audio.currentTime,.018);
 voice.ready=audio.currentTime+.08;idleMotors.push(voice);rig.voice=null
}
let lastRemoteMix=-1;
const closestMotors=[];
function mixTraffic(){
 if(!audio)return;
 const now=audio.currentTime,online=roomListening()&&!muted&&!document.hidden&&!soundOutput.blocked;
 const yaw=mode==='fly'?flight.yaw:sightYaw;
 if(!online)clearCues();
 if(online){
  if(now>=lastRemoteMix&&now-lastRemoteMix<.03)return;
  lastRemoteMix=now;closestMotors.length=0;
  for(const e of roomEvents){
   if(e.until<=now||!publicRoom.actors.includes(e.r)){
    e.volume.disconnect();e.stop();roomEvents.delete(e)
   }else moveCue(e,trafficSound(e.r,yaw,e.spatial))
  }
  for(const rig of trailTraffic.pool)if(rig.owner?.rpm&&rig.owner.range<54**2&&!(rig.owner.motorAfter>now))closestMotors.push(rig);
  // A small distance tie-breaker keeps adjacent bikes from swapping sample
  // layers every mix tick, without changing the attenuation or voice budget.
  for(const rig of closestMotors)rig.priority=rig.owner.range*(rig.voice?.layers ? .91 : rig.voice ? .96 : 1);
  closestMotors.sort((a,b)=>a.priority-b.priority);
  closestMotors.length=min(8,closestMotors.length);
  for(const rig of trailTraffic.pool)if(rig.voice&&!closestMotors.includes(rig))quietTraffic(rig)
 }
 for(const rig of online?closestMotors:trailTraffic.pool){
  const r=rig.owner;
  if(!online&&(mode!=='ride'||publicRoom.active)||muted||!r||r.rest||!r.rpm||r.range>=54*54){quietTraffic(rig);continue}
  if(!rig.voice){
   // 先讓舊音色淡出，再交給下一台車。短暫保留名額避免車距交錯時反覆起音。
   if(idleMotors.length&&idleMotors[0].ready>now&&online)continue;
   rig.voice=idleMotors.shift()||makeTrafficVoice()
  }
  const voice=rig.voice,f=trafficSound(r,yaw,voice.spatial);
  if(voice.owner!==r){
   retireLayers(voice);
   voice.base.gain.setValueAtTime(1,now);
   voice.osc.setPeriodicWave(trafficWave(r.bike));voice.owner=r;
   voice.osc.frequency.setValueAtTime(f.hz,now)
  }
  const detailed=online&&f.distance<(voice.layers?15:12)&&closestMotors.indexOf(rig)<3;
  if(online||voice.layers)layerEngine(voice,r,f,detailed);
  voice.osc.frequency.setTargetAtTime(f.hz,now,r.pedal?.014:.027);
  voice.stereo.pan.setTargetAtTime(f.pan,now,.032);
  voice.filter.frequency.setTargetAtTime(detailed?min(7000,2.4*f.cutoff+1600):f.cutoff,now,.041);
  voice.gain.gain.setTargetAtTime(f.gain,now,r.cut?.014:.044)
 }
}
