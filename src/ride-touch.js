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
 const touches=new Map(),pad=$('ridePad'),moreButton=$('padMore'),stand=$('padStand'),starter=$('padStart');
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
  touches.clear()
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
  if(starter.disabled!==disabled)starter.disabled=disabled
 }
 if(touchRide){
  $('hud').classList.add('touch');
  $('pilot').textContent='自動駕駛';
  $('rideKeys').before($('pov'));
  pad.hidden=false;
  moreButton.onclick=()=>more($('padLeft').hidden);
  pad.oncontextmenu=e=>e.preventDefault();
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
   button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>end(e.pointerId,e.timeStamp);
   button.onclick=e=>{
    if(!e.pointerType&&!e.detail&&down(e.timeStamp))rideButtonUp({code,timeStamp:e.timeStamp})
   }
  }
 }
 return {clear,more,refresh}
})();
