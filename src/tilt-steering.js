// 將重力投影到螢幕左右軸。裝置座標依手機的自然方向固定，左右橫放的符號相反。
// https://www.w3.org/TR/orientation-event/#worked-example
function screenTilt(beta,gamma,rotation){
 const rad=PI/180,b=beta*rad,g=gamma*rad,a=rotation*rad;
 return Math.asin(clamp(sin(g)*cos(b)*cos(a)+sin(b)*sin(a),-1,1))/rad
}
const tiltSteering=(()=>{
 let enabled=false,requesting=false,subscribed=false,waiting=true,revision=0,reason='';
 let rotation,center=null,angle=0,at=-Infinity,timeout,zeroTimer;
 let sum=0,count=0,first=0,away=false,blurred=false,stale=false;
 let directionAt=-Infinity,changedAt=-Infinity,lastDirection,gravitySign=0,gravityAngle,motionAt=-Infinity;
 // 記住本次開啟時各螢幕方向的中立角。短暫失焦只捨棄讀值，不改握姿基準。
 const centers=new Map();
 const quick=$('tiltQuick'),choice=$('steeringChoice');
 let chosen=false,finishChoice,setPadMode;
 // A CSS quarter turn has the same steering axis as a native left landscape turn.
 const orientation=()=>((screen.orientation?.angle??window.orientation??0)+(turnedScreen?90:0)+360)%360;
 function value(){
  if(!subscribed||center===null||stale||document.hidden||blurred||away||performance.now()-at>650)return 0;
  // 中心保留手震容差，約 27 度達到完整舵角。數值是目標行程，持續傾斜不會累加。
  const d=angle-center;
  return Math.sign(d)*clamp((abs(d)-2.5)/24.5)
 }
 function draw(){
  const pending=requesting||enabled&&(!subscribed||center===null||stale);
  quick.disabled=requesting;
  quick.setAttribute('aria-checked',String(enabled));
  quick.classList.toggle('pending',pending);
  quick.classList.toggle('error',!!reason);
  quick.textContent=requesting?'待授權':pending?(stale?'等訊號':'校正中'):'陀螺儀';
  quick.title=reason||(enabled?'關閉陀螺儀轉向':'開啟陀螺儀轉向');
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
  $('tiltHint').textContent=reason||(requesting?'請允許動作與方向存取。':!enabled?'開啟後，左右傾斜手機即可轉向。':
   center===null?'以騎乘姿勢握穩手機，正在校正…':stale?'等待動作訊號…':'左右傾斜即可轉向，回到原來的握姿就能直行。');
  $('tiltHint').classList.toggle('error',!!reason);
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
  subscribed=stale=false;center=null;at=-Infinity;
  clearTimeout(timeout);clearTimeout(zeroTimer)
 }
 function stop(message=''){
  revision++;enabled=requesting=false;reason=message;centers.clear();gravitySign=0;
  detach();draw();
  if(message&&mode==='ride')tell(message,3.8)
 }
 function listenAxis(){
  clearTimeout(zeroTimer);clearTimeout(timeout);
  rotation=orientation();center=centers.get(rotation)??null;count=sum=0;
  at=directionAt=changedAt=motionAt=-Infinity;lastDirection=undefined;
  stale=center!==null;reason='';
  if(stale)timeout=setTimeout(watchSignal,650);
  else timeout=setTimeout(()=>stop(count?'請握穩手機後再開啟陀螺儀。':'未收到感測資料。請檢查動作權限，或用手機瀏覽器開啟。'),5000);
  draw()
 }
 function watchSignal(){
  clearTimeout(timeout);
  const remaining=650-(performance.now()-at);
  if(remaining>0){timeout=setTimeout(watchSignal,remaining+10);return}
  stale=true;reason='等待動作訊號。關閉陀螺儀即可改用左右鍵。';draw()
 }
 function sample(e){
  if(!subscribed||!Number.isFinite(e.beta))return;
  if(rotation!==orientation())listenAxis();
  // In landscape only beta contributes. Some WebViews omit gamma entirely.
  if(!Number.isFinite(e.gamma)&&abs(rotation%180)!==90)return;
  const next=screenTilt(e.beta,e.gamma??0,rotation);
  if(!Number.isFinite(next))return;
  const now=performance.now();
  if(lastDirection!==next){changedAt=now;lastDirection=next}
  directionAt=now;
  if(now-changedAt>350&&now-motionAt<180&&abs(gravityAngle-next)>4)return;
  update(next,now)
 }
 function motion(e){
  if(!subscribed)return;
  const g=e.accelerationIncludingGravity;
  if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.z))return;
  if(rotation!==orientation())listenAxis();
  const length=hypot(g.x,g.y,g.z);
  if(length<5||length>16)return;
  // Project the gravity vector onto the horizontal screen axis. Some devices
  // report the opposite polarity. Determine it once while the screen faces up.
  const a=rotation*PI/180,c=cos(a),s=sin(a),now=performance.now();
  if(!gravitySign)gravitySign=Math.sign(abs(g.z)>length*.3?g.z:g.x*s+g.y*c);
  if(!gravitySign)return;
  const next=Math.asin(clamp(gravitySign*(g.y*s-g.x*c)/length,-1,1))*180/PI;
  gravityAngle=now-motionAt>300?next:mix(gravityAngle,next,1-exp(-(now-motionAt)/55));
  motionAt=now;
  // Prefer the browser's fused orientation until it is missing or frozen.
  if(now-directionAt<250&&(now-changedAt<350||abs(lastDirection-gravityAngle)<=4))return;
  update(gravityAngle,now)
 }
 function update(next,now){
  angle=next;at=now;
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
    center=sum/count;centers.set(rotation,center);watchSignal();draw();
    if(mode==='ride')tell('陀螺儀已開啟，左右傾斜即可轉向',2)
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
 function bindQuick(onChange){
  setPadMode=onChange;
  quick.hidden=false;
  quick.onclick=toggle;
  draw()
 }
 function mount(){
  $('runSummary').insertAdjacentHTML('afterend',
   '<section id="tiltConfig"><div><strong id="tiltLabel">傾斜轉向</strong><small>陀螺儀</small>'+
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
 return {bindQuick,mount,value,parked,enterRide,get enabled(){return enabled},get active(){return enabled&&subscribed&&center!==null&&!stale}}
})();
