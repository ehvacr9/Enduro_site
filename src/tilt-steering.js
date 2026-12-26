// 將重力投影到螢幕左右軸。裝置座標依手機的自然方向固定，左右橫放的符號相反。
// https://www.w3.org/TR/orientation-event/#worked-example
function screenTilt(beta,gamma,rotation){
 const rad=PI/180,b=beta*rad,g=gamma*rad,a=rotation*rad;
 return Math.asin(clamp(sin(g)*cos(b)*cos(a)+sin(b)*sin(a),-1,1))/rad
}
const tiltSteering=(()=>{
 let enabled=false,requesting=false,subscribed=false,waiting=true,revision=0,reason='';
 let rotation,center=null,angle=0,at=-Infinity,timeout,zeroTimer;
 let sum=0,count=0,first=0,away=false,blurred=false;
 // A CSS quarter turn has the same steering axis as a native left landscape turn.
 const orientation=()=>(screen.orientation?.angle??window.orientation??0)+(turnedScreen?90:0);
 function value(){
  if(!subscribed||center===null||document.hidden||blurred||away||performance.now()-at>650)return 0;
  // 中心保留手震容差，約 27 度達到完整舵角。數值是目標行程，持續傾斜不會累加。
  const d=angle-center;
  return Math.sign(d)*clamp((abs(d)-2.5)/24.5)
 }
 function draw(){
  const toggle=$('tiltToggle');
  if(!toggle)return;
  toggle.setAttribute('aria-checked',String(enabled));
  toggle.disabled=requesting;
  $('tiltCenter').hidden=!enabled;
  $('tiltHint').textContent=reason||(requesting?'請允許動作與方向存取。':!enabled?'開啟後，左右傾斜手機即可轉向。':
   center===null?'以騎乘姿勢握穩手機，正在校正…':'左右傾斜試試，握姿改變時可重新校正。');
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
  if(subscribed)window.removeEventListener('deviceorientation',sample);
  subscribed=false;center=null;at=-Infinity;
  clearTimeout(timeout);clearTimeout(zeroTimer)
 }
 function stop(message=''){
  revision++;enabled=requesting=false;reason=message;
  detach();draw();
  if(message&&mode==='ride')tell('感測器無法使用，請用左右鍵',2.4)
 }
 function calibrate(){
  clearTimeout(zeroTimer);clearTimeout(timeout);
  rotation=orientation();center=null;count=sum=0;
  timeout=setTimeout(()=>stop('未收到穩定的感測資料，請用左右鍵或改用 Safari／Chrome。'),4000);
  draw()
 }
 function sample(e){
  if(!subscribed||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  if(rotation!==orientation())calibrate();
  // 部分裝置只在角度變化時送出事件。訊號中斷先回正，恢復後沿用玩家校正過的中心。
  angle=screenTilt(e.beta,e.gamma,rotation);at=performance.now();
  if(center!==null){pointer();return}
  // 螢幕翻轉或拿起手機時重新等一小段穩定區間，避免把轉動中的角度當成正中。
  if(!count||abs(first-angle)>3){
   clearTimeout(zeroTimer);first=angle;count=sum=0;
   zeroTimer=setTimeout(()=>{
    if(abs(sum/count)>40){stop('請把手機左右放平，再開啟傾斜轉向。');return}
    center=sum/count;clearTimeout(timeout);draw()
   },320)
  }
  count++;sum+=angle
 }
 function sync(){
  if(!enabled||waiting||away||document.hidden||blurred){detach();return}
  if(subscribed)return;
  subscribed=true;
  window.addEventListener('deviceorientation',sample,{passive:true});
  calibrate()
 }
 async function toggle(){
  if(enabled){stop();return}
  if(requesting)return;
  const sensor=window.DeviceOrientationEvent;
  if(!sensor||!window.isSecureContext){stop('瀏覽器不支援傾斜轉向，請使用左右鍵。');return}
  const id=++revision;
  requesting=true;reason='';draw();
  try{
   // iOS 只能在玩家實際點擊時要求權限，無需方位角或磁力計。
   const result=sensor.requestPermission?await sensor.requestPermission():'granted';
   if(id!==revision)return;
   if(result!=='granted'){stop('未允許動作感測，仍可用左右鍵轉向。');return}
   requesting=false;enabled=true;sync();draw()
  }catch{
   if(id===revision)stop('無法取得動作感測權限，請改用左右鍵。')
  }
 }
 function mount(){
  $('runSummary').insertAdjacentHTML('afterend',
   '<section id="tiltConfig"><div><strong id="tiltLabel">傾斜轉向</strong><small>陀螺儀</small>'+
   '<button id="tiltCenter">重新校正</button><button id="tiltToggle" role="switch" aria-labelledby="tiltLabel" aria-describedby="tiltHint"></button></div>'+
   '<div id="tiltMeter" aria-hidden="true"><i></i></div><p id="tiltHint" role="status"></p></section>');
  $('tiltToggle').onclick=toggle;
  $('tiltCenter').onclick=()=>{if(subscribed)calibrate()};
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
  const rotate=()=>{if(subscribed)calibrate()};
  screen.orientation?.addEventListener?.('change',rotate);
  window.addEventListener('orientationchange',rotate)
 }
 // 回到車庫後釋放感測器，保留本頁的偏好；再次出發按當下握姿回正。
 function parked(flag){
  waiting=flag;
  if(flag&&requesting)stop();
  sync()
 }
 return {mount,value,parked,get active(){return enabled&&subscribed&&center!==null}}
})();
