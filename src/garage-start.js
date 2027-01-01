// 洗車間與騎乘發動的機械聲混音。資料範圍與影片對照見 docs/validation.md。
// 熄火開關速率與音量、起動機構速率與音量。帶轉長度沿用引擎設定。
const garageCues=(()=>{
 const mixByBike={
  CRF:   [1.06,.78,1.07,.87],
  YZ:    [1.18,.74,1.14,.88],
  EXC:   [1.16,.70,1.14,.79],
  'DR-Z':[ .92,.86, .92,.96],
  KLX:   [1.09,.72,1.08,.83],
  GS:    [ .88,.62, .88,.77],
  150:   [1.13,.83,1.17,.74],
  XG:    [1.02,.74,1.09,.83],
  CT:[1.18,.75,1.16,.7],XLR:[1.07,.82,1.06,.78],
  XR:    [ .94,.79, .88,.91],
  SEROW: [ .99,.78, .97,.89],
  VR:    [ .96,.77,1.04,.75],
  YZ125: [1.22,.70,1.24,.72],
  390:   [1.04,.76,1.11,.88],
  DT125: [1.03,.80,1.06,.76],
  XR650L:[ .91,.87, .82,1.02],
  TE300: [1.06,.71,1.14,.72],
  RALLY: [.94,.81,1.01,.85],
  SE300: [1.12,.76,1.18,.74],
  EC300: [1.13,.71,1.14,.75]
 };
 const clips={},live=new Set();
 const decoding=new Set();
 function prepare(ride=false){
  if(!audio||muted)return;
  for(const [name,data] of Object.entries(garageClips)){
   if(ride&&name!==(voiceFor(b).ignition.crank?'starter':'kick'))continue;
   if(clips[name]||decoding.has(name))continue;
   decoding.add(name);
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   audio.decodeAudioData(bytes.buffer).then(clip=>{clips[name]=clip}).catch(()=>{}).finally(()=>decoding.delete(name))
  }
 }
 // 只在事件當下播放已就緒的片段。延遲解碼或解除靜音均不重播。
 function play(name,speed,level,span,fade,delay=0,crank=null,cold=false){
  const clip=clips[name];
  if(!clip||muted||document.hidden||audio.state!=='running')return false;
  const src=audio.createBufferSource(),vol=audio.createGain(),t=audio.currentTime+delay;
  if(crank)speed=min(speed,clip.duration/span);
  src.buffer=clip;src.playbackRate.value=speed;
  const length=min(span,clip.duration/speed);
  if(crank){
   // 從按鍵開始計時，與引擎音軌對齊。最後一次強峰之後先卸載，再接火。
   const levels=new Float32Array(Math.ceil(length*1000)+1);
   for(let i=0;i<levels.length-1;i++){
    const at=i*length/(levels.length-1);
    levels[i]=level*PressureMotor.crankGain(crank,at+crank.leadMs*.001,cold)*min(1,(length-at)/fade)
   }
   vol.gain.setValueCurveAtTime(levels,t,length)
  }else{
   vol.gain.setValueAtTime(level,t);
   vol.gain.setValueAtTime(level,t+length-min(length,fade||min(.042,.18*length)));
   vol.gain.linearRampToValueAtTime(0,t+length)
  }
  if(crank){
   const filter=audio.createBiquadFilter();
   filter.type='highpass';filter.frequency.value=520;filter.Q.value=.7;
   src.connect(filter).connect(vol)
  }else src.connect(vol);
  vol.connect(master);live.add(src);
  src.onended=()=>{live.delete(src);src.disconnect();vol.disconnect()};
  src.start(t);src.stop(t+length);
  return true
 }
 // 發動的按鈕與踏桿由 PressureMotor 逐拍合成，通用開關聲只留給熄火。
 function stopSwitch(){
  const [speed,level]=mixByBike[b.code];
  return play('switch',speed*.94,level*.5,.16)
 }
 function drive(cold=false,prepare=0){
  const spec=voiceFor(b).ignition,{releaseMs,crank}=spec;
  const [,,speed,level]=mixByBike[b.code];
  // 電發齒輪在接火時收掉，腳發讓踏桿回彈的尾音延續到第一拍。
  if(crank){
   const delay=crank.leadMs*.001;
   const span=PressureMotor.spinSeconds(spec,cold)-delay;
   return play('starter',speed,level*.7,span,releaseMs*.001,delay+prepare,crank,cold)
  }
  const stroke=PressureMotor.spinSeconds(spec,cold);
  return play('kick',speed*spec.spinMs*.001/stroke,level*.54,stroke+.15,0,prepare)
 }
 function shutter(open){
  // 門片抵達終點時保留短暫的煞停或落地餘響。
  return play(open?'shutter-up':'shutter-down',1,open?.32:.275,open?1.59:1.70)
 }
 function stop(){for(const src of live)src.stop();live.clear()}
 return {prepare,stopSwitch,drive,shutter,stop}
})();
