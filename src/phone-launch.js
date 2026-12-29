// Run before the WebGL bundle. Only the first screen waits for a decision.
const phoneLaunch=(()=>{
 const prompt=document.getElementById('turnPrompt'),probe=document.getElementById('viewMeasure');
 const portrait=matchMedia('(orientation: portrait) and (any-pointer: coarse) and (max-width: 600px)');
 const records={};
 let last,timer,revision=0,change=0,decision='直接進入',ready;
 function read(){
  const v=window.visualViewport,css=getComputedStyle(probe);
  const scene=document.getElementById('scene'),r=scene?.getBoundingClientRect();
  const angle=screen.orientation?.angle??window.orientation;
  const stand=navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const n=x=>Math.round(x*10)/10;
  const pair=(w,h)=>n(w)+' × '+n(h);
  // No UA, location, nickname or saved player data. Values are CSS pixels.
  return {
   time:Math.round(performance.now()),host:document.fullscreenElement||document.webkitFullscreenElement?'全螢幕':stand?'主畫面':'分頁',
   direction:(matchMedia('(orientation: portrait)').matches?'直向':'橫向')+(angle==null?'':' '+angle+'°'),
   screen:pair(screen.width,screen.height),window:pair(innerWidth,innerHeight),
   visual:v?pair(v.width,v.height)+' @ '+n(v.offsetLeft)+', '+n(v.offsetTop)+' / '+v.scale:'未提供',
   css:pair(parseFloat(css.width),parseFloat(css.height)),
   safe:['Top','Right','Bottom','Left'].map(k=>parseFloat(css['padding'+k])).join(' / '),
   canvas:r?pair(r.width,r.height)+' @ '+n(r.left)+', '+n(r.top):'準備中',
   rotation:getComputedStyle(document.documentElement).getPropertyValue('--game-rotated').trim()==='1'?
    (document.documentElement.classList.contains('rideFlipped')?'-90°':'90°'):
    (document.documentElement.classList.contains('rideFlipped')?'180°':'0°')
  }
 }
 function capture(){
  const next=read();
  if(last&&last.direction!==next.direction){
   records.before=last;records.after=next
  }
  last=next;change++
 }
 function settle(){
  clearTimeout(timer);timer=setTimeout(capture,320)
 }
 const touch=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0;
 records.boot=last=read();
 if(touch){
  for(const key of ['resize','pageshow','orientationchange'])window.addEventListener(key,settle);
  screen.orientation?.addEventListener?.('change',settle);
  window.visualViewport?.addEventListener('resize',settle)
 }
 if(!portrait.matches||typeof prompt.showModal!=='function')prompt.remove();
 else ready=new Promise(resolve=>{
  function finish(fallback){
   if(!prompt.open)return;
   ++revision;
   decision=fallback?'保留方向':'轉橫進入';
   window.removeEventListener('resize',check);
   portrait.removeEventListener?.('change',check);
   prompt.close();prompt.remove();capture();resolve()
  }
  function check(){
   const id=++revision;
   prompt.classList.remove('turning');
   if(portrait.matches)return;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(id!==revision||portrait.matches||innerWidth<=innerHeight)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish(false);return}
    prompt.classList.add('turning');
    setTimeout(()=>{if(id===revision&&!portrait.matches)finish(false)},160)
   }))
  }
  prompt.oncancel=e=>{e.preventDefault();finish(true)};
  document.getElementById('keepDirection').onclick=()=>finish(true);
  window.addEventListener('resize',check);
  portrait.addEventListener?.('change',check);
  prompt.showModal();check()
 });
 return {ready,get change(){return String(change)},snapshots:()=>({decision,...records,current:read()})}
})();
