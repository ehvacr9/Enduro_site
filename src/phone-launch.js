// Keep the same modal above the game at launch and on later turns.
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
  clearTimeout(timer);
  timer=setTimeout(()=>{
   // WebKit can update the visible viewport before the media query or
   // defer animation frames during startup. Recheck once after it settles.
   if(blocked&&horizontal())finish();
   else{
    if(!blocked&&portrait.matches)hold();
    capture()
   }
  },320)
 }
 const touch=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0;
 records.boot=last=read();
 if(touch){
  for(const key of ['resize','pageshow','orientationchange'])window.addEventListener(key,settle);
  screen.orientation?.addEventListener?.('change',settle);
  window.visualViewport?.addEventListener('resize',settle)
 }
 let blocked=false,enter;
 const note=document.getElementById('turnNote'),initialNote=note.innerHTML;
 if(portrait.matches)ready=new Promise(resolve=>{enter=resolve});
 prompt.remove();
 // Loading can finish while upright and open a calibration or briefing dialog.
 // Keep the orientation prompt on top without dismissing the dialog beneath it.
 const dialogs=new MutationObserver(changes=>{
  if(blocked&&prompt.showModal&&changes.some(({target})=>target!==prompt&&target.tagName==='DIALOG'&&target.open)){
   prompt.close();prompt.showModal()
  }
 });
 function hold(){
  if(blocked)return;
  blocked=true;
  if(!enter)note.innerHTML='遊戲已暫停，轉橫後會回到原畫面。<br>若畫面沒有旋轉，請解除直向鎖定。';
  else note.innerHTML=initialNote;
  if(prompt.showModal){
   document.body.append(prompt);prompt.showModal();
   dialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
  }else{
   document.documentElement.append(prompt);prompt.setAttribute('open','')
  }
  document.dispatchEvent(new Event('phoneholdchange'))
 }
 function horizontal(){return !document.hidden&&!portrait.matches&&window.innerWidth>window.innerHeight}
 function finish(){
  if(!horizontal()){prompt.classList.remove('turning');return}
  ++revision;dialogs.disconnect();
  prompt.close?.();prompt.remove();blocked=false;
  if(enter){decision='轉橫進入';enter();enter=null}
  capture();document.dispatchEvent(new Event('phoneholdchange'))
 }
 function check(){
  if(!blocked&&!portrait.matches)return;
  const id=++revision;
  settle();
  prompt.classList.remove('turning');
  if(portrait.matches){hold();return}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(id!==revision||!horizontal())return;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
   prompt.classList.add('turning');
   setTimeout(()=>{if(id===revision)finish()},160)
  }))
 }
 if(touch){
  prompt.oncancel=e=>e.preventDefault();
  const guard=e=>{
   if(!blocked)return;
   e.stopImmediatePropagation();
   if(e.cancelable)e.preventDefault()
  };
  for(const key of ['keydown','keyup','click','wheel','pointerdown','pointermove'])
   window.addEventListener(key,guard,{capture:true,passive:false});
  window.addEventListener('resize',check);
  window.addEventListener('pageshow',check);
  document.addEventListener('visibilitychange',check);
  portrait.addEventListener?.('change',check);
  check()
 }
 return {ready,get blocked(){return blocked},get change(){return String(change)},snapshots:()=>({decision,...records,current:read()})}
})();
