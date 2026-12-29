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
let homeInsets='';
function measureScreen(){
 turnedScreen=getComputedStyle(document.documentElement).getPropertyValue('--game-rotated').trim()==='1';
 const root=document.documentElement,view=window.visualViewport;
 const standalone=root.classList.contains('installedGame')||!!(document.fullscreenElement||document.webkitFullscreenElement);
 const fit=touchRide||standalone;
 // The layout, visual and dynamic CSS viewports can settle on different frames.
 // Read all three in physical axes before applying the optional CSS quarter turn.
 const cw=fit?viewMeasure.offsetWidth:0,ch=fit?viewMeasure.offsetHeight:0;
 const sameWay=(w,h)=>w>0&&h>0&&(!cw||!ch||(w>h)===(cw>ch));
 const visible=fit&&view&&abs(view.scale-1)<.01&&sameWay(view.width,view.height);
 let w=window.innerWidth,h=window.innerHeight;
 if(fit){
  if(!sameWay(w,h)&&cw&&ch){w=cw;h=ch}
  const layout=sameWay(root.clientWidth,root.clientHeight);
  w=max(w,cw,layout?root.clientWidth:0,visible?round(view.width):0);
  h=standalone?max(h,ch,layout?root.clientHeight:0,visible?round(view.height):0):visible?round(view.height):ch||h;
  // Ignore an old oversize measurement when both current viewport signals agree.
  if(visible&&cw&&abs(cw-view.width)<=1)w=cw;
  if(standalone&&visible&&ch&&abs(ch-view.height)<=1)h=ch
 }
 innerWidth=turnedScreen?h:w;innerHeight=turnedScreen?w:h;
 // Only recover a phone-sized safe-area deficit in a full-screen host.
 // Never stretch a browser tab, split window or the area above a keyboard.
 const home=standalone&&root.classList.contains('homePhone');
 const physical=home?getComputedStyle(viewMeasure):null;
 let edge=0;
 if(standalone&&touchRide&&(home||!document.activeElement?.matches('input,textarea,[contenteditable=true]'))){
  const long=max(screen.width,screen.height),short=min(screen.width,screen.height);
  const dx=long-innerWidth,dy=short-innerHeight;
  const smallGap=dx>=-1&&dx<=min(140,long*.18);
  const shortGap=abs(dy)<=1||dy>0&&(dy>=18||dx>=36)&&dy<=min(68,short*.17);
  if(short<=600&&smallGap&&shortGap){
   innerWidth=max(long,innerWidth);innerHeight=max(short,innerHeight);
   // In a portrait Home Screen launch, iOS can reserve a status-bar strip
   // on the long axis. Keep controls inside the visible part until it clears.
   if(home){
    // The probe sits inside the rotated body. Its bounding rectangle has
    // already swapped axes, whereas its computed CSS size is still physical.
    // WebKit may keep 100dvh at 797 after the window has already grown to
    // 844. Reclaim that strip without waiting for a physical quarter turn.
    const available=turnedScreen?max(parseFloat(physical.height),window.innerHeight):max(parseFloat(physical.width),window.innerWidth);
    const missing=long-available;
    if(missing>1&&missing<=min(144,long*.18))edge=round(missing)
   }
  }
 }
 if(home){
  // Inset-only changes can arrive with no resize and no change in camera aspect.
  homeInsets=edge+'|'+physical.padding;
  root.style.setProperty('--home-edge',edge+'px')
 }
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
  root.style.setProperty('--app-top',(visible&&!standalone&&!turnedScreen?round(view.offsetTop):0)+'px');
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
 const y=turnedScreen?innerHeight-e.clientX:e.clientY;
 return rideFlipped?innerHeight-y:y
}
function gameRect(element){
 let r=element.getBoundingClientRect();
 if(turnedScreen)r={left:r.top,right:r.bottom,top:innerHeight-r.right,bottom:innerHeight-r.left,width:r.height,height:r.width};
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

// Mobile already fills the available viewport. Keep orientation and resize handling
// independent of the desktop fullscreen controls.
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
 const launched=()=>navigator.standalone||installed.matches||fullApp.matches&&!native();
 let fitted=false,nativeActive=false,timer,watch;
 function unlock(){
  try{screen.orientation?.unlock?.()}catch{}
 }
 async function landscape(){
  if(!touchRide||!screen.orientation?.lock)return;
  // Never block loading on a browser permission or a pending orientation change.
  try{await screen.orientation.lock(rideAxis?.type??'landscape')}catch{/* Keep the CSS fallback. */}
 }
 function start(){
  if(!touchRide||rideAxis)return;
  measureScreen();
  const angle=viewportAxis(),type=screen.orientation?.type;
  rideAxis={angle,type:!turnedScreen&&type?.startsWith('landscape-')?type:
   angle===270?'landscape-secondary':'landscape-primary'};
  landscape()
 }
 function park(){
  if(!rideAxis)return;
  rideAxis=null;
  unlock();measureScreen();landscape()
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
   if(rideAxis)landscape();else unlock()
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
  const w=innerWidth,h=innerHeight,rotated=turnedScreen,reversed=rideFlipped,insets=homeInsets;
  measureScreen();
  const changed=flip||w!==innerWidth||h!==innerHeight||rotated!==turnedScreen||reversed!==rideFlipped||insets!==homeInsets;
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
 if(touchRide)landscape();
 return {start,park,launched,settleScreen,applyLayout}
})();
