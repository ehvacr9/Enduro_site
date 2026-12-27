// 將重力投影到螢幕左右軸。裝置座標依手機的自然方向固定，左右橫放的符號相反。
// https://www.w3.org/TR/orientation-event/#worked-example
function screenTilt(beta,gamma,rotation){
 const rad=PI/180,b=beta*rad,g=gamma*rad,a=rotation*rad;
 return Math.asin(clamp(sin(g)*cos(b)*cos(a)+sin(b)*sin(a),-1,1))/rad
}
// 手腕轉向時也會帶著手機上下移動。以舉放開始時的握姿為準，
// 只辨認角度穩定的垂直加速及反向減速，不從加速度長期推算高度。
function phoneLiftSensor(){
 let previous,accel,dir,start,speed,peak,travel,spin,settle,rested;
 let gravity=9.81,ax,ay,az,initialRoll,initialPitch;
 const limit=12*PI/180,alignment=cos(limit);
 function endGesture(now){
  accel=dir=speed=peak=travel=spin=0;settle=now;rested=false
 }
 function reset(){previous=null;endGesture(null)}
 reset();
 function sample(length,now,g,rate,roll=0,pitch=0){
  if(!Number.isFinite(length)||abs(length-gravity)>8){reset();return 0}
  if(previous===now)return 0;
  const gap=previous===null?0:now-previous;
  const x=g.x/length,y=g.y/length,z=g.z/length;
  if(gap<0||gap>150)endGesture(now);
  previous=now;
  if(gap<=0||gap>150){ax=x;ay=y;az=z;return 0}
  const dt=min(gap,60)*.001;
  const rotation=rate?hypot(rate.alpha||0,rate.beta||0,rate.gamma||0):0;
  // 向量夾角不受橫放方向及重力正負號影響。角速度捕捉繞垂直軸旋轉和連續反打。
  if(dir)spin+=max(0,rotation-5)*dt;
  const turning=dir&&(abs(roll-initialRoll)>limit||abs(delta(pitch-initialPitch))>limit);
  if(turning||rotation>85||spin>13||ax*x+ay*y+az*z<alignment)endGesture(now);
  if(!dir){ax=x;ay=y;az=z}
  // 轉向、急停後等手勢收尾，避免把尾端的反向脈衝當成下一次舉放。
  if(settle!==null){
   // 低頻感測器可能只送來一筆靜止值。若已跨過穩定期，保留下一個手勢的起始脈衝。
   const quiet=abs(length-gravity)<=.42&&rotation<=32;
   if(now-settle<85||rotation>32||!rested&&!quiet){
    if(!quiet)settle=now;
    rested=quiet;
    return 0
   }
   settle=null
  }
  accel+=(length-gravity-accel)*(1-exp(-dt/.025));
  if(!dir){
   if(abs(accel)<.35)gravity+=(length-gravity)*(1-exp(-dt/1.5));
   if(abs(accel)<.53)return 0;
   dir=Math.sign(accel);start=now;initialRoll=roll;initialPitch=pitch
  }
  speed+=dir*accel*dt;
  peak=max(peak,speed);
  travel+=speed*dt;
  const brake=peak-speed,age=now-start;
  if(age>1050||speed<0||brake>.08&&brake>=peak*.50){
   const result=age>=140&&age<=1050&&peak>=.16&&travel>=.065?dir:0;
   endGesture(now);
   return result
  }
  return 0
 }
 return {sample,reset}
}
const tiltSteering=(()=>{
 const lift=phoneLiftSensor();
 let enabled=false,requesting=false,subscribed=false,waiting=true,revision=0,reason='';
 let rotation,center=null,angle=0,at=-Infinity,timeout,zeroTimer;
 let pitch=0,pitchZero=null,gravityPitch=0,pitchAt=-Infinity;
 const pitchCenters=new Map();
 let sum=0,count=0,first=0,away=false,blurred=false,stale=false;
 let directionAt=-Infinity,lastDirection,gravitySign=0,gravityAngle,motionAt=-Infinity;
 let useGravity=false,disagreeAt=null,agreeAt=null,pendingAngle=false,pendingPitch;
 const gravityCenters=new Map();
 // 記住本次開啟時各螢幕方向的中立角。短暫失焦只捨棄讀值，不改握姿基準。
 const centers=new Map();
 const choice=$('steeringChoice');
 let chosen=false,finishChoice,setPadMode;
 // A CSS quarter turn has the same steering axis as a native left landscape turn.
 const orientation=()=>((screen.orientation?.angle??window.orientation??0)+(turnedScreen?90:0)+360)%360;
 function balance(){
  if(!subscribed||center===null||pitchZero===null||stale||document.hidden||blurred||away||performance.now()-pitchAt>650)return 0;
  const d=delta(pitch-pitchZero)*180/PI;
  return abs(d)<=4?0:Math.sign(d)*smooth(4,23,abs(d))
 }
 function value(){
  if(!subscribed||center===null||stale||document.hidden||blurred||away||performance.now()-at>650)return 0;
  // 中心保留手震容差，約 27 度達到完整舵角。數值是目標行程，持續傾斜不會累加。
  const d=angle-center;
  // 在正中附近漸進施力，超過 6° 維持原本的舵角曲線。
  return abs(d)<=2.5?0:Math.sign(d)*clamp((abs(d)-2.5)/24.5)*smooth(2.5,6,abs(d))
 }
 function draw(){
  const pending=requesting||enabled&&(!subscribed||center===null||stale);
  setPadMode(enabled);
  if(choice.open){
   if(enabled&&center!==null)finishChoice();
   else{
    const primary=$('chooseTilt');
    primary.disabled=pending;
    primary.querySelector('b').hidden=pending||!!reason;
    primary.querySelector('span').textContent=requesting?'等待授權':enabled?'校正中…':reason?'再試一次':'開啟陀螺儀';
    $('steeringStatus').textContent=reason||(requesting?'請允許動作與方向存取，或選用左右鍵。':'橫握手機，保持平穩，正在校正轉向。')
   }
  }
  const toggle=$('tiltToggle');
  if(!toggle)return;
  toggle.setAttribute('aria-checked',String(enabled));
  toggle.disabled=requesting;
  $('tiltHint').textContent=reason||(requesting?'請允許動作與方向存取。':!enabled?'開啟後，左右轉向、前後調整重心。':
   center===null?'以騎乘姿勢握穩手機，正在校正…':stale?'等待動作訊號…':'左右傾斜轉向，上緣前推或後拉調整重心。'+(canLift()?'握穩角度後，整支舉起站立、放下坐回。':'用站立／坐下鍵切換騎姿。'));
  $('tiltHint').classList.toggle('error',!!reason);
  $('tiltState').textContent=requesting?'待授權':!enabled?'左右鍵':center===null?'校正中':stale?'等訊號':'已開啟';
  $('tiltMeter').hidden=!enabled;
  pointer()
 }
 function pointer(){
  if(mode==='pause'){
   const meter=$('tiltMeter');
   if(meter)meter.style.setProperty('--offset',value()*46+'%')
  }
 }
 function detach(){
  if(subscribed){
   window.removeEventListener('deviceorientation',sample);
   window.removeEventListener('devicemotion',motion)
  }
  subscribed=stale=false;center=null;at=motionAt=-Infinity;lift.reset();
  clearTimeout(timeout);clearTimeout(zeroTimer)
 }
 function stop(message=''){
  revision++;enabled=requesting=false;reason=message;centers.clear();pitchCenters.clear();gravityCenters.clear();gravitySign=0;
  detach();draw();
  if(message&&mode==='ride')tell(message,3.8)
 }
 function listenAxis(){
  lift.reset();
  clearTimeout(zeroTimer);clearTimeout(timeout);
  rotation=orientation();center=centers.get(rotation)??null;count=sum=0;
  pitchZero=pitchCenters.get(rotation)??null;pitchAt=-Infinity;
  at=directionAt=motionAt=-Infinity;lastDirection=undefined;
  pendingAngle=useGravity=false;disagreeAt=agreeAt=null;
  stale=center!==null;reason='';
  if(stale)timeout=setTimeout(watchSignal,650);
  else timeout=setTimeout(()=>stop(count?'請握穩手機後再開啟陀螺儀。':'未收到感測資料。請檢查動作權限，或用手機瀏覽器開啟。'),5000);
  draw()
 }
 function watchSignal(){
  clearTimeout(timeout);
  const remaining=650-(performance.now()-at);
  if(remaining>0){timeout=setTimeout(watchSignal,remaining+10);return}
  lift.reset();stale=true;reason='等待動作訊號。可在暫停視窗改用左右鍵。';draw()
 }
 function sample(e){
  if(!subscribed||!Number.isFinite(e.beta))return;
  if(rotation!==orientation())listenAxis();
  // In landscape only beta contributes. Some WebViews omit gamma entirely.
  if(!Number.isFinite(e.gamma)&&abs(rotation%180)!==90)return;
  const next=screenTilt(e.beta,e.gamma??0,rotation);
  if(!Number.isFinite(next))return;
  const now=performance.now();
  lastDirection=next;directionAt=now;pendingAngle=false;
  if(useGravity&&now-motionAt<180)return;
  const a=rotation*PI/180,b=e.beta*PI/180,g=(e.gamma??0)*PI/180;
  const up=sin(b)*cos(a)-sin(g)*cos(b)*sin(a);
  const tilt=Number.isFinite(e.gamma)?atan2(up,cos(g)*cos(b)):now-motionAt<180?gravityPitch:null;
  // 方向角突然跳動時先等下一筆重力資料印證，避免把單筆異常送到車把。
  if(center!==null&&now-motionAt<75&&abs(next-angle)>8){
   const reference=gravityAngle+center-(gravityCenters.get(rotation)??center);
   if(abs(next-reference)>6){pendingAngle=true;pendingPitch=tilt;return}
  }
  update(next,now,tilt)
 }
 function motion(e){
  if(!subscribed)return;
  const g=e.accelerationIncludingGravity;
  if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.z))return;
  if(rotation!==orientation())listenAxis();
  const length=hypot(g.x,g.y,g.z),now=performance.now();
  // 即使方向由 deviceorientation 提供，也需要獨立判斷垂直移動。
  if(mode==='ride'&&center!==null&&!stale&&now-at<=650&&!p.pilot&&!p.fall&&!p.backTime&&!p.recovery&&!p.finishShot){
   // 使用事件時間，避免同一幀集中送達的感測資料改變舉放速度。
   const time=e.timeStamp>0?e.timeStamp:now;
   const direction=lift.sample(length,time,g,e.rotationRate,angle*PI/180,pitch);
   if(direction)setRidingStance(direction>0)
  }else lift.reset();
  // 快速舉放時仍取樣動作，但過大的加速度不拿來推算轉向與重心。
  if(length<5||length>16)return;
  // Project the gravity vector onto the horizontal screen axis. Some devices
  // report the opposite polarity. Determine it once while the screen faces up.
  const a=rotation*PI/180,c=cos(a),s=sin(a);
  if(!gravitySign)gravitySign=Math.sign(abs(g.z)>length*.3?g.z:g.x*s+g.y*c);
  if(!gravitySign)return;
  // 扣掉可信的平移加速度，避免舉放、晃動和橫向移動帶走轉向中心。
  let x=g.x,y=g.y,z=g.z,n=length;
  const linear=e.acceleration;
  if(linear&&Number.isFinite(linear.x)&&Number.isFinite(linear.y)&&Number.isFinite(linear.z)){
   const norm=hypot(x-linear.x,y-linear.y,z-linear.z);
   if(abs(norm-9.81)<.65){x-=linear.x;y-=linear.y;z-=linear.z;n=norm}
  }
  const next=Math.asin(clamp(gravitySign*(y*s-x*c)/n,-1,1))*180/PI;
  gravityPitch=atan2(gravitySign*(x*s+y*c),gravitySign*z);
  gravityAngle=now-motionAt>300?next:mix(gravityAngle,next,1-exp(-(now-motionAt)/55));
  motionAt=now;
  const neutral=gravityCenters.get(rotation)??center;
  const adjusted=gravityAngle+(center===null?0:center-neutral);
  // 有些瀏覽器方向角會慢慢偏移，或只剩小數點在跳動。兩組訊號持續不一致
  // 才交給重力，重新吻合後再交還。長時間壓彎也不會把彎中握姿當作正中。
  if(now-directionAt<180){
   const diff=abs(lastDirection-adjusted);
   if(!useGravity){
    const stable=abs(n-9.81)<.6&&abs(gravityAngle-next)<1.8;
    if(center===null||diff<2||!stable)disagreeAt=null;
    else if(now-(disagreeAt??=now)>=(diff>6?80:160)){useGravity=true;agreeAt=null}
   }else if(diff>1)agreeAt=null;
   else if(now-(agreeAt??=now)>=180){useGravity=false;disagreeAt=null}
   if(!useGravity){
    // 真正的快速轉向會同時出現在兩組資料。用本次原始方向核對，不等平滑值追上。
    if(pendingAngle&&now-directionAt<75&&abs(lastDirection-(next+center-neutral))<5){
     pendingAngle=false;update(lastDirection,now,pendingPitch)
    }
    return
   }
  }else disagreeAt=agreeAt=null;
  update(adjusted,now,gravityPitch)
 }
 function update(next,now,tilt){
  angle=next;at=now;
  if(tilt!=null&&abs(next)<65){
   pitch=now-pitchAt>300?tilt:pitch+delta(tilt-pitch)*(1-exp(-(now-pitchAt)/65));
   pitchAt=now;
   if(center!==null&&pitchZero===null){pitchZero=pitch;pitchCenters.set(rotation,pitch)}
  }
  if(center!==null){
   if(stale){stale=false;reason='';watchSignal();draw()}
   else pointer();
   return
  }
  // 螢幕翻轉或拿起手機時重新等一小段穩定區間，避免把轉動中的角度當成正中。
  if(!count||abs(first-angle)>3){
   clearTimeout(zeroTimer);first=angle;count=sum=0;
   zeroTimer=setTimeout(()=>{
    if(abs(sum/count)>40){stop('請把手機左右放平，再開啟傾斜轉向。');return}
    center=sum/count;centers.set(rotation,center);
    if(performance.now()-motionAt<180)gravityCenters.set(rotation,gravityAngle);
    if(pitchAt!==-Infinity){pitchZero=pitch;pitchCenters.set(rotation,pitch)}
    watchSignal();draw();
    if(mode==='ride')tell('左右轉向，前後調整重心'+(canLift()?'，舉起站立、放下坐回':''),2)
   },320)
  }
  count++;sum+=angle
 }
 function sync(){
  if(!enabled||waiting||away||document.hidden||blurred){detach();return}
  if(subscribed)return;
  subscribed=true;
  window.addEventListener('deviceorientation',sample,{passive:true});
  window.addEventListener('devicemotion',motion,{passive:true});
  listenAxis()
 }
 async function toggle(){
  if(enabled){stop();if(mode==='ride')tell('已切回左右鍵轉向',1.6);return}
  if(requesting)return;
  const sensors=[window.DeviceOrientationEvent,window.DeviceMotionEvent];
  const sensor=sensors.find(s=>typeof s?.requestPermission==='function')||sensors.find(Boolean);
  if(!sensor||!window.isSecureContext){stop('瀏覽器不支援傾斜轉向，請使用左右鍵。');return}
  const id=++revision;
  requesting=true;reason='';draw();
  try{
   // iOS 只能在玩家實際點擊時要求權限，無需方位角或磁力計。
   const result=sensor.requestPermission?await sensor.requestPermission():'granted';
   if(id!==revision)return;
   if(result!=='granted'){stop('未允許動作感測，仍可用左右鍵轉向。');return}
   // The system prompt can blur the WebView without a matching focus event.
   if(!away&&!document.hidden)blurred=false;
   requesting=false;enabled=true;sync();draw();
   if(mode==='ride')tell('請握穩手機，正在校正陀螺儀',2)
  }catch{
   if(id===revision)stop('無法取得動作感測權限，請改用左右鍵。')
  }
 }
 // Ask once per page, after the scene is ready and before the countdown.
 // The permission request must run inside the actual tap, not after loading.
 function enterRide(){
  parked(false);
  if(chosen)return;
  return new Promise(resolve=>{
   finishChoice=()=>{
    chosen=true;
    choice.close();
    finishChoice=null;
    resolve()
   };
   const useButtons=()=>{
    finishChoice();
    stop()
   };
   $('chooseTilt').onclick=toggle;
   $('chooseArrows').onclick=useButtons;
   choice.oncancel=e=>{e.preventDefault();useButtons()};
   choice.showModal()
  })
 }
 function bindPad(onChange){
  setPadMode=onChange;
  draw()
 }
 function mount(){
  $('runSummary').insertAdjacentHTML('afterend',
   '<section id="tiltConfig"><div><strong id="tiltLabel">陀螺儀轉向</strong><small id="tiltState"></small>'+
   '<button id="tiltToggle" role="switch" aria-labelledby="tiltLabel" aria-describedby="tiltHint"></button></div>'+
   '<div id="tiltMeter" aria-hidden="true"><i></i></div><p id="tiltHint" role="status"></p></section>');
  $('tiltToggle').onclick=toggle;
  draw()
 }
 if(touchRide){
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)blurred=false;sync()});
  window.addEventListener('pagehide',()=>{away=true;sync()});
  window.addEventListener('pageshow',()=>{away=blurred=false;sync()});
  window.addEventListener('blur',()=>{blurred=true;sync()});
  const focus=()=>{if(blurred){blurred=false;sync()}};
  window.addEventListener('focus',focus);
  window.addEventListener('pointerdown',focus,{capture:true,passive:true});
  const rotate=()=>{if(subscribed&&rotation!==orientation())listenAxis()};
  screen.orientation?.addEventListener?.('change',rotate);
  window.addEventListener('orientationchange',rotate)
 }
 // 回到車庫後釋放感測器，保留本頁的偏好與中立角。
 function parked(flag){
  waiting=flag;
  if(flag&&requesting)stop();
  sync()
 }
 function canLift(){return subscribed&&performance.now()-motionAt<650}
 return {bindPad,mount,value,balance,parked,enterRide,resetLift:lift.reset,canLift,
  get hasPitch(){return subscribed&&pitchZero!==null&&performance.now()-pitchAt<650},
  get enabled(){return enabled},get active(){return enabled&&subscribed&&center!==null&&!stale}}
})();
