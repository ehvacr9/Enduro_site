// Game-local viewport. The browser keeps its native event coordinates for
// hit testing and pointer capture, even when the game is turned clockwise.
let innerWidth,innerHeight,turnedScreen,rideFlipped=false,rideAxis=null;
function viewportAxis(){
 const angle=screen.orientation?.angle??window.orientation??0;
 return (angle+(turnedScreen?90:0)+360)%360
}
// The sensors keep reporting in device coordinates when the browser turns.
// Use the same physical landscape side for steering and controls until parking.
function gameAxis(){return rideAxis?.angle??viewportAxis()}
const viewMeasure=document.getElementById('viewMeasure');
let lastInsets='',originY=0;
function measureScreen(){
 const root=document.documentElement,view=window.visualViewport;
 turnedScreen=getComputedStyle(root).getPropertyValue('--game-rotated').trim()==='1';
 const standalone=root.classList.contains('installedGame')||!!(document.fullscreenElement||document.webkitFullscreenElement);
 const fit=touchRide||standalone;
 let w=window.innerWidth,h=window.innerHeight;
 originY=0;
 if(fit){
  // Measure the browser's drawing area in physical axes. screen.width/height
  // include OS-owned pixels and are used only in the diagnostic report.
  const css=getComputedStyle(viewMeasure);
  const cw=round(parseFloat(css.width)),ch=round(parseFloat(css.height));
  const sameWay=(x,y)=>x>0&&y>0&&(x>y)===(cw>ch);
  const visual=view&&abs(view.scale-1)<.01&&sameWay(view.width,view.height);
  if(cw&&ch){
   if(standalone){
    // After a bar retracts the CSS viewport or the two JS sizes can lag.
    // The CSS probe is independent of canvas size, including while rotated.
    if(!sameWay(w,h)){w=cw;h=ch}
    else if(visual&&abs(w-view.width)<=1&&abs(h-view.height)<=1){
     w=max(cw,round(view.width));h=max(ch,round(view.height))
    }else{w=cw;h=ch}
   }else{
    w=visual?round(view.width):cw;h=visual?round(view.height):ch;
    if(visual&&!turnedScreen)originY=round(view.offsetTop)
   }
  }
  lastInsets=css.padding
 }
 innerWidth=turnedScreen?h:w;innerHeight=turnedScreen?w:h;
 const turn=rideAxis?(viewportAxis()-rideAxis.angle+360)%360:0;
 // Resize and orientation can arrive in either order. Wait out a quarter-turn mismatch.
 if(turn===0||turn===180){
  rideFlipped=turn===180;
  root.classList.toggle('rideFlipped',rideFlipped)
 }
 if(fit){
  root.style.setProperty('--app-width',innerWidth+'px');
  root.style.setProperty('--app-height',innerHeight+'px');
  root.style.setProperty('--app-left','0px');
  root.style.setProperty('--app-top',originY+'px');
  root.classList.toggle('shortGarage',innerHeight<364)
 }
}
measureScreen();
window.addEventListener('resize',measureScreen);
function gameX(e){
 const x=turnedScreen?e.clientY:e.clientX;
 return rideFlipped?innerWidth-x:x
}
function gameY(e){
 const y=turnedScreen?innerHeight-e.clientX:e.clientY-originY;
 return rideFlipped?innerHeight-y:y
}
function gameRect(element){
 let r=element.getBoundingClientRect();
 if(turnedScreen)r={left:r.top,right:r.bottom,top:innerHeight-r.right,bottom:innerHeight-r.left,width:r.height,height:r.width};
 if(originY)r={left:r.left,right:r.right,top:r.top-originY,bottom:r.bottom-originY,width:r.width,height:r.height};
 if(!rideFlipped)return r;
 return {left:innerWidth-r.right,right:innerWidth-r.left,top:innerHeight-r.bottom,bottom:innerHeight-r.top,width:r.width,height:r.height}
}

// CSS landscape uses a physical horizontal swipe to scroll vertically.
// Capture after a small threshold so taps still reach buttons and detail rows.
function bindTurnedScroll(list,enabled=()=>true,horizontal=false){
 let drag=null;
 const coordinate=horizontal?gameX:gameY,scroll=horizontal?'scrollLeft':'scrollTop';
 list.onpointerdown=e=>{
  if(!turnedScreen||e.pointerType!=='touch'||!e.isPrimary||!enabled(e))return;
  if(horizontal?list.scrollWidth<=list.clientWidth:list.scrollHeight<=list.clientHeight)return;
  drag={id:e.pointerId,start:coordinate(e),offset:list[scroll],active:false}
 };
 list.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const d=drag.start-coordinate(e);
  if(!drag.active){
   if(abs(d)<6)return;
   list.setPointerCapture(e.pointerId);drag.active=true
  }
  list[scroll]=drag.offset+d
 };
 list.onpointerup=list.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
}
bindTurnedScroll($('list'),()=>true,true);
bindTurnedScroll($('washStation'));
bindTurnedScroll(document.querySelector('#modal .dialog'),e=>!!$('bikeReport')||!!$('profilePanel')||!!$('collection')&&e.target!==$('bestMap')&&!e.target.closest('#shelfMenu'));

// Keep native selection and page zoom out of the play area without consuming
// pointer events used by the camera, maps, and multi-finger controls.
(()=>{
 const surfaces='#hud,#scene,#drag,#air,#atlas,#airAtlas,#planner,#countdown,#steeringChoice,#introGuide,#riderEntry,#actionConfirm,#crystalViewer,#modal,#wardrobe';
 function guard(e){
  if(!e.cancelable||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
  const viewport=e.target===document||e.target===document.body||e.target===document.documentElement;
  if(e.target.closest?.(surfaces)||(viewport&&['ride','fly','atlas','plan','countdown'].includes(mode)))e.preventDefault()
 }
 document.addEventListener('selectstart',guard,true);
 const options={capture:true,passive:false};
 document.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)guard(e)},options);
 if(!touchRide)return;
 for(const type of ['gesturestart','gesturechange','gestureend','dblclick','contextmenu']){
  document.addEventListener(type,guard,options)
 }
 document.addEventListener('touchmove',e=>{if(e.touches.length>1)guard(e)},options);
})();

// Android requests immersive mode on entry. Desktop keeps explicit controls.
const rideDisplay=(()=>{
 const root=document.documentElement;
 const buttons=Array.from(document.querySelectorAll('[data-fullscreen]'));
 if(touchRide){
  for(const button of buttons)button.remove();
  buttons.length=0
 }
 const hint=$('screenHint'),installed=matchMedia('(display-mode: standalone)');
 const fullApp=matchMedia('(display-mode: fullscreen)');
 const native=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const launched=()=>!!(navigator.standalone||installed.matches||fullApp.matches&&!native());
 const android=touchRide&&/Android/i.test(navigator.userAgent);
 let autoFull=false,requesting=false,cancelFull=false;
 function immerse(){
  if(!android||launched()||native()||requesting||!document.fullscreenEnabled||!root.requestFullscreen||
     navigator.userActivation?.isActive===false)return false;
  // Preserve the initiating tap. Do not wait for models, networking or sensors.
  requesting=true;cancelFull=false;
  try{
   root.requestFullscreen({navigationUI:'hide'}).then(()=>{
    autoFull=document.fullscreenElement===root;
    if(cancelFull){exitImmersive();return}
    settleScreen()
   },()=>{}).finally(()=>{requesting=false});
   return true
  }catch{requesting=false;return false}
 }
 function exitImmersive(){
  cancelFull=true;
  if(autoFull&&document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  autoFull=false
 }
 let fitted=false,nativeActive=false,timer,watch;
 function unlock(){
  try{screen.orientation?.unlock?.()}catch{}
 }
 async function landscape(){
  if(!touchRide||!screen.orientation?.lock||android&&!launched()&&!native())return;
  // Never block loading on a browser permission or a pending orientation change.
  try{await screen.orientation.lock(rideAxis?.type??'landscape')}catch{/* Keep the CSS fallback. */}
 }
 function start(){
  if(!touchRide||rideAxis)return;
  measureScreen();
  const angle=viewportAxis(),type=screen.orientation?.type;
  rideAxis={angle,type:!turnedScreen&&type?.startsWith('landscape-')?type:
   angle===270?'landscape-secondary':'landscape-primary'};
  if(!requesting&&!immerse())landscape()
 }
 function park(){
  if(!rideAxis)return;
  rideAxis=null;
  exitImmersive();unlock();measureScreen();if(launched())landscape()
 }
 function hide(){
  clearTimeout(timer);hint.hidden=true
 }
 function sync(){
  const active=!!native();
  if(active){
   clearTimeout(watch);hide();fitted=false;
   if(!nativeActive)landscape()
  }else if(nativeActive&&touchRide){
   autoFull=false;unlock();if(rideAxis&&launched())landscape()
  }
  nativeActive=active;
  root.classList.toggle('fitted',fitted);
  root.classList.toggle('installedGame',!!launched());
  const on=active||fitted;
  for(const button of buttons){
   const label=active?'退出全螢幕':fitted?'退出滿版':launched()?'切換滿版':'切換全螢幕';
   button.setAttribute('aria-label',label);button.title=label;
   button.setAttribute('aria-pressed',String(on));
   button.querySelector('path').setAttribute('d',on?'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6':icons.full)
  }
 }
 function fit(){
  clearTimeout(watch);
  if(native()){sync();return}
  if(fitted)return;
  fitted=true;sync();
  if(launched())return;
  hint.textContent='已切換滿版。可使用瀏覽器的全螢幕功能隱藏工具列。';
  hint.hidden=false;timer=setTimeout(hide,5600)
 }
 async function toggle(){
  hide();clearTimeout(watch);
  if(fitted){fitted=false;sync();return}
  if(native()){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   try{await exit.call(document)}catch{}
   sync();return
  }
  const request=root.requestFullscreen||root.webkitRequestFullscreen;
  if(launched()||!request){fit();return}
  try{
   const result=root.requestFullscreen?request.call(root,{navigationUI:'hide'}):request.call(root);
   if(result?.then)await result;
   // Older WebKit returns void and signals completion by event only.
   if(native())sync();else watch=setTimeout(fit,850)
  }catch{fit()}
 }
 for(const button of buttons){
  // A swipe or another finger on the throttle can suppress the browser's click.
  // Use the touch release inside the button, and ignore its duplicate click.
  let finger=null;
  button.onpointerdown=e=>{finger=e.pointerType==='touch'?e.pointerId:null};
  button.onpointercancel=()=>{finger=null};
  button.onpointerup=e=>{
   if(finger===e.pointerId&&button.contains(document.elementFromPoint(e.clientX,e.clientY)))toggle()
  };
  button.onclick=e=>{if(finger===null||!e.detail||!e.isTrusted)toggle()}
 }
 for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,sync);
 // 在尺寸收斂後同步 HUD、攝影機比例和觸控座標，避免同幀重建多次畫布。
 let layoutFrame,settle,flip=false;
 function applyLayout(){
  const w=innerWidth,h=innerHeight,rotated=turnedScreen,reversed=rideFlipped,insets=lastInsets,top=originY;
  measureScreen();
  const changed=flip||w!==innerWidth||h!==innerHeight||rotated!==turnedScreen||reversed!==rideFlipped||insets!==lastInsets||top!==originY;
  flip=false;
  if(changed)window.dispatchEvent(new Event('resize'))
 }
 function syncLayout(){
  if(!touchRide&&!launched()||layoutFrame)return;
  layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;applyLayout()})
 }
 function turned(){
  // 90° ↔ 270° 不一定觸發 resize。讓同尺寸的右側面板、車庫取景與導覽一起重排。
  flip=true;syncLayout();clearTimeout(settle);
  settle=setTimeout(syncLayout,420)
 }
 // 主畫面首次進站也執行收斂，不等待實際轉向。只在視口變化時重建畫布。
 let settleId=0;
 function settleScreen(){
  sync();syncLayout();
  if(!touchRide&&!launched())return;
  const id=++settleId;
  requestAnimationFrame(()=>{if(id===settleId)syncLayout()});
  for(const delay of [120,440,1000])setTimeout(()=>{if(id===settleId)syncLayout()},delay)
 }
 window.addEventListener('pageshow',()=>{settleScreen();if(rideAxis)landscape()});
 window.addEventListener('load',settleScreen,{once:true});
 installed.addEventListener?.('change',settleScreen);
 fullApp.addEventListener?.('change',settleScreen);
 if(typeof ResizeObserver!=='undefined'&&touchRide){
  const observer=new ResizeObserver(syncLayout);
  observer.observe(root);observer.observe(viewMeasure)
 }
 window.visualViewport?.addEventListener('resize',syncLayout);
 window.visualViewport?.addEventListener('scroll',syncLayout);
 window.addEventListener('orientationchange',turned);
 screen.orientation?.addEventListener?.('change',turned);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)settleScreen()});
 settleScreen();measureScreen();
 // 從首幀套用橫向版面。原生方向鎖定失敗時，維持 CSS 旋轉與相同觸控座標。
 if(touchRide&&launched()&&!$('turnPrompt')?.open)landscape();
 return {start,park,launched,settleScreen,applyLayout,immerse,exitImmersive}
})();
