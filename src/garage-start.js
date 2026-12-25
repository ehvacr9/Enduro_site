// 洗車間與騎乘發動的機械聲混音。資料範圍與影片對照見 docs/validation.md。
// 按鍵速率、按鍵音量、啟動前間隔 ms、起動機構速率與音量。帶轉長度沿用引擎設定。
const garageCues=(()=>{
 const mixByBike={
  CRF:   [1.06,.78, 85,1.07,.87],
  YZ:    [1.18,.74, 60,1.14,.88],
  EXC:   [1.16,.70, 58,1.14,.79],
  'DR-Z':[ .92,.86,110, .92,.96],
  KLX:   [1.09,.72, 83,1.08,.83],
  GS:    [ .88,.62, 95, .88,.77],
  150:   [1.13,.83,125,1.17,.74],
  XG:    [1.02,.74,105,1.09,.83],
  XR:    [ .94,.79,180, .88,.91],
  SEROW: [ .99,.78,118, .97,.89],
  VR:    [ .96,.77, 97,1.04,.75],
  YZ125: [1.22,.70,110,1.24,.72],
  390:   [1.04,.76, 75,1.11,.88],
  DT125: [1.03,.80,145,1.06,.76],
  XR650L:[ .91,.87,130, .82,1.02],
  TE300: [1.06,.71, 53,1.14,.72],
  RALLY: [.94,.81, 64,1.01,.85],
  SE300: [1.12,.76, 49,1.18,.74],
  EC300: [1.13,.71, 56,1.14,.75]
 };
 const clips={},live=new Set();
 const decoding=new Set();
 function prepare(ride=false){
  if(!audio||muted)return;
  for(const [name,data] of Object.entries(garageClips)){
   if(ride&&name!=='switch'&&name!==(voiceFor(b).ignition.crank?'starter':'kick'))continue;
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
    levels[i]=level*PressureMotor.crankGain(crank,at+delay,cold)*min(1,(length-at)/fade)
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
 function button(off,volume=1){
  if(!off&&(b.code==='XR'||b.code==='YZ125'))return false;
  const [speed,level]=mixByBike[b.code];
  return play('switch',speed*(off?.94:1.06),level*(off?.5:.78)*volume,.16)
 }
 function drive(cold=false){
  const spec=voiceFor(b).ignition,{releaseMs,crank}=spec;
  const [,,,speed,level]=mixByBike[b.code];
  // 電發齒輪在接火時收掉，腳發讓踏桿回彈的尾音延續到第一拍。
  if(crank){
   const delay=crank.leadMs*.001;
   const span=PressureMotor.spinSeconds(spec,cold)-delay;
   return play('starter',speed,level*.7,span,releaseMs*.001,delay,crank,cold)
  }
  const stroke=PressureMotor.spinSeconds(spec,cold);
  return play('kick',speed*spec.spinMs*.001/stroke,level,stroke+.15)
 }
 function shutter(open){
  // 門片抵達終點時保留短暫的煞停或落地餘響。
  return play(open?'shutter-up':'shutter-down',1,open?.32:.275,open?1.59:1.70)
 }
 function stop(){for(const src of live)src.stop();live.clear()}
 return {prepare,button,drive,shutter,stop,get lead(){return mixByBike[b.code][2]*.001}}
})();
