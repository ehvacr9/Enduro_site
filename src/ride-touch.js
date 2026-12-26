// 教學卡、行進提示與短訊息使用同一套觸控名稱，桌面仍顯示原來的鍵帽。
const touchNames={'左 Shift':'升檔','左 Ctrl':'降檔','空白鍵':'離合器','↑':'油門','↓':'煞車','←':'左轉','→':'右轉',
 E:'發動',R:'救援',V:'視角',C:'站立／坐下',Q:'喇叭',A:'左腿',D:'右腿',S:'後傾',W:'前傾',Z:'左燈',X:'右燈'};
function touchInstruction(text){
 return text.replace(/\[(左 Shift|左 Ctrl|空白鍵|[↑↓←→ACDEQRSVWXZ])\]|左 Shift|左 Ctrl|空白鍵|[↑↓←→]|\b[ACDEQRSVWXZ]\b/g,
  (name,key)=>'['+touchNames[key||name]+']')
  .replace(/\[離合器\] *拉離合器/g,'[離合器]')
  .replace(/\[發動\] *(?:重新)?發動(?:引擎)?/g,'[發動]')
  .replace(/\[(油門|煞車|救援|左轉|右轉|後傾|前傾)\] *\1/g,'[$1]')
  .replace(/方向鍵/g,'轉向鍵')
}
const ridePad=(()=>{
 const touches=new Map(),bounds=new Map(),pad=$('ridePad'),moreButton=$('padMore'),stand=$('padStand'),starter=$('padStart');
 function end(id,timeStamp){
  const button=touches.get(id);
  if(!button)return;
  touches.delete(id);
  button.classList.remove('down');
  rideButtonUp({code:button.dataset.control,timeStamp})
 }
 function clear(){
  // clearKeys 也會清空待處理的物理事件，這裡只解除指標與按下狀態。
  for(const button of touches.values())button.classList.remove('down');
  touches.clear();bounds.clear()
 }
 function more(open){
  moreButton.setAttribute('aria-expanded',String(open));
  if(!open)for(const [id,button] of touches)if(button.closest('.padExtra'))end(id,performance.now());
  $('padLeft').hidden=$('padRight').hidden=!open
 }
 function refresh(){
  const seated=!p.standing;
  if(stand.getAttribute('aria-pressed')!==String(!seated)){
   stand.setAttribute('aria-pressed',String(!seated));
   stand.textContent=seated?'站立':'坐下'
  }
  const label=p.stalled?'發動':p.cranking?'發動中':'運轉中';
  if(starter.textContent!==label)starter.textContent=label;
  const disabled=!p.stalled;
  if(starter.disabled!==disabled)starter.disabled=disabled;
  const running=disabled&&!p.cranking;
  if(starter.hidden!==running){starter.hidden=running;$('padCare').hidden=!running}
  const cue=!!(plan.lesson&&check===2&&!record.practice?.horn);
  if(hornButton.classList.contains('cue')!==cue)hornButton.classList.toggle('cue',cue)
 }
 if(touchRide){
  $('hud').classList.add('touch');
  $('pilot').textContent='自動駕駛';
  // 鳴笛沿用原按鈕的聲音、拇指動作和教學判定。救援遠離升檔，以放開確認。
  hornButton.before($('padRescue'));
  moreButton.before(hornButton);
  hornButton.lastChild.textContent='喇叭';
  $('padCare').after(moreButton);
  $('padCare').prepend($('beam'));
  $('padWipe').onclick=()=>{
   if(mode!=='ride'||p.finishShot)return;
   if(!helmetActive()){tell('切回第一人稱即可擦拭',1);return}
   wipeLens();tell('已擦拭風鏡',.8)
  };
  $('padRescue').onclick=()=>{
   if(mode==='ride'&&!p.finishShot&&$('modal').hidden)rideButtonDown({code:'KeyR'})
  };
  $('rideKeys').before($('pov'));
  pad.hidden=false;
  moreButton.onclick=()=>more($('padLeft').hidden);
  pad.oncontextmenu=e=>e.preventDefault();
  // 每根手指只認起始按鍵。容許拇指微滑，滑出太遠則釋放，不把輸入移到鄰鍵。
  function release(e){
   bounds.delete(e.pointerId);
   end(e.pointerId,e.timeStamp);
   if(hornInputs.has(e.pointerId))stopHorn(e.pointerId)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release,true);
  pad.addEventListener('pointerdown',e=>{
   const button=e.target.closest('button');
   if(button&&(button===hornButton||button.dataset.control))bounds.set(e.pointerId,button.getBoundingClientRect())
  },true);
  pad.addEventListener('pointermove',e=>{
   const r=bounds.get(e.pointerId);
   if(!r)return;
   const margin=22;
   if(e.clientX<r.left-margin||e.clientX>r.right+margin||e.clientY<r.top-margin||e.clientY>r.bottom+margin)release(e)
  },{passive:true});
  for(const button of pad.querySelectorAll('[data-control]')){
   const code=button.dataset.control;
   function down(timeStamp){
    if(mode!=='ride'||p.finishShot||p.recovery||p.backTime||p.fall||!$('modal').hidden||$('introGuide').open)return false;
    for(const active of touches.values())if(active===button)return false;
    return rideButtonDown({code,timeStamp,fromPad:true})
   }
   button.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();
    if(!down(e.timeStamp))return;
    touches.set(e.pointerId,button);
    button.setPointerCapture(e.pointerId);
    button.classList.add('down')
   };
   button.onclick=e=>{
    if(!e.pointerType&&!e.detail&&down(e.timeStamp))rideButtonUp({code,timeStamp:e.timeStamp})
   }
  }
 }
 return {clear,more,refresh}
})();
