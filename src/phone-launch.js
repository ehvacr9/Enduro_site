// Run before the WebGL bundle. Only the initial entry waits for landscape.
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
 if(!portrait.matches)prompt.remove();
 else ready=new Promise(resolve=>{
  function horizontal(){return !portrait.matches&&window.innerWidth>window.innerHeight}
  function finish(){
   if(!horizontal()){prompt.classList.remove('turning');return}
   ++revision;
   decision='轉橫進入';
   window.removeEventListener('resize',check);
   window.removeEventListener('pageshow',check);
   portrait.removeEventListener?.('change',check);
   prompt.close?.();prompt.remove();capture();resolve()
  }
  function check(){
   const id=++revision;
   prompt.classList.remove('turning');
   if(portrait.matches)return;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(id!==revision||!horizontal())return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
    prompt.classList.add('turning');
    setTimeout(()=>{if(id===revision)finish()},160)
   }))
  }
  prompt.oncancel=e=>e.preventDefault();
  window.addEventListener('resize',check);
  window.addEventListener('pageshow',check);
  portrait.addEventListener?.('change',check);
  if(prompt.showModal)prompt.showModal();
  else{
   document.documentElement.append(prompt);
   prompt.setAttribute('open','');
  }
  check()
 });
 return {ready,get change(){return String(change)},snapshots:()=>({decision,...records,current:read()})}
})();
