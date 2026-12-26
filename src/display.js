// Game-local viewport. The browser keeps its native event coordinates for
// hit testing and pointer capture, even when the game is turned clockwise.
let innerWidth,innerHeight,turnedScreen;
function measureScreen(){
 turnedScreen=getComputedStyle(document.documentElement).getPropertyValue('--game-rotated').trim()==='1';
 innerWidth=turnedScreen?window.innerHeight:window.innerWidth;
 innerHeight=turnedScreen?window.innerWidth:window.innerHeight
}
measureScreen();
window.addEventListener('resize',measureScreen);
const gameX=e=>turnedScreen?e.clientY:e.clientX;
const gameY=e=>turnedScreen?innerHeight-e.clientX:e.clientY;
function gameRect(element){
 const r=element.getBoundingClientRect();
 if(!turnedScreen)return r;
 return {left:r.top,right:r.bottom,top:innerHeight-r.right,bottom:innerHeight-r.left,width:r.height,height:r.width}
}

// One control across the garage, riding and flight. A denied orientation lock
// must never undo a successful fullscreen request.
(()=>{
 const root=document.documentElement,buttons=document.querySelectorAll('[data-fullscreen]');
 const hint=$('screenHint'),installed=matchMedia('(display-mode: standalone)');
 const fullApp=matchMedia('(display-mode: fullscreen)');
 const native=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const launched=()=>navigator.standalone||installed.matches||fullApp.matches&&!native();
 let fitted=false,locking=false,nativeActive=false,timer,watch;
 async function landscape(){
  if(!touchRide||locking||!screen.orientation?.lock)return;
  locking=true;
  try{await screen.orientation.lock('landscape')}catch{/* WebViews use the rotated layout. */}
  finally{locking=false}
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
   try{screen.orientation?.unlock?.()}catch{}
  }
  nativeActive=active;
  root.classList.toggle('fitted',fitted);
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
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  hint.textContent=apple?'已切換滿版。想隱藏工具列？用 Safari 分享 → 加入主畫面，開啟「打開為網頁 App」後從主畫面啟動。':
    touchRide?'已切換滿版。若要隱藏工具列，請從系統瀏覽器安裝遊戲或加入主畫面。':'已切換滿版。可使用瀏覽器的全螢幕功能隱藏工具列。';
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
 window.addEventListener('pageshow',sync);
 sync();
 if(touchRide)landscape()
})();
