// 教學卡、行進提示與短訊息使用同一套觸控名稱，桌面仍顯示原來的鍵帽。
const touchNames={'左 Shift':'升檔','左 Ctrl':'降檔','空白鍵':'離合器','↑':'油門','↓':'煞車','←':'左轉','→':'右轉',
 E:'發動',R:'救援',V:'視角',C:'站立／坐下',Q:'喇叭',A:'左腿',D:'右腿',S:'後傾',W:'前傾',Z:'左燈',X:'右燈'};
function touchInstruction(text){
 if(tiltSteering.enabled)text=text.replace(/按\s*\[?(←|→)\]?\s*(?:左轉|右轉)?/g,(_,a)=>a==='←'?'向左傾斜':'向右傾斜');
 return text.replace(/\[(左 Shift|左 Ctrl|空白鍵|[↑↓←→ACDEQRSVWXZ])\]|左 Shift|左 Ctrl|空白鍵|[↑↓←→]|\b[ACDEQRSVWXZ]\b/g,
  (name,key)=>'['+touchNames[key||name]+']')
  .replace(/\[離合器\] *拉離合器/g,'[離合器]')
  .replace(/\[發動\] *(?:重新)?發動(?:引擎)?/g,'[發動]')
  .replace(/\[(油門|煞車|救援|左轉|右轉|後傾|前傾)\] *\1/g,'[$1]')
  .replace(/方向鍵/g,'轉向鍵')
}
const ridePad=(()=>{
 const touches=new Map(),bounds=new Map(),actions=new Map(),pad=$('ridePad'),moreButton=$('padMore'),stand=$('padStand'),starter=$('padStart');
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
  touches.clear();bounds.clear();actions.clear()
 }
 function more(open){
  moreButton.setAttribute('aria-expanded',String(open));
  if(!open)for(const [id,button] of touches)if(button.closest('.padExtra'))end(id,performance.now());
  $('padLeft').hidden=$('padRight').hidden=!open
 }
 const legs=pad.querySelectorAll('[data-control="KeyA"],[data-control="KeyD"]');
 const arrows=pad.querySelectorAll('.drive.turn'),readout=$('tiltReadout');
 function setTilt(on){
  if(arrows[0].hidden===on)return;
  // Release only held turn buttons. Keep the throttle and clutch captured.
  if(on)for(const [id,button] of touches)if(button.classList.contains('turn')){
   bounds.delete(id);end(id,performance.now())
  }
  for(const button of arrows)button.hidden=on;
  readout.hidden=!on;
  delete $('lessonText').dataset.hint;
  lastTilt=undefined
 }
 let lastTilt;
 function refresh(){
  const tilt=tiltSteering.active&&!p.pilot&&!keys.ArrowLeft&&!keys.ArrowRight?round(tiltSteering.value()*100):0;
  if(!readout.hidden&&tilt!==lastTilt){
   lastTilt=tilt;
   readout.style.setProperty('--offset',tilt*.45+'%')
  }
  const seated=!p.standing;
  const cameraButton=$('pov');
  if(cameraButton.getAttribute('aria-pressed')!==String(!firstView))cameraButton.setAttribute('aria-pressed',String(!firstView));
  if(stand.getAttribute('aria-pressed')!==String(!seated)){
   stand.setAttribute('aria-pressed',String(!seated));
   stand.lastChild.textContent=seated?'站立':'坐下';
   stand.setAttribute('aria-label',seated?'站立騎乘':'坐下騎乘')
  }
  const label=p.stalled?'發動':p.cranking?'發動中':'運轉中';
  if(starter.textContent!==label)starter.textContent=label;
  const disabled=!p.stalled;
  if(starter.disabled!==disabled)starter.disabled=disabled;
  const running=disabled&&!p.cranking;
  if(starter.hidden!==running){starter.hidden=running;$('padCare').hidden=!running}
  const skills=plan.lesson&&record.practice;
  cue($('pov'),skills&&!check&&!skills.view);
  cue(stand,skills&&check===1&&!skills.stand);
  cue(hornButton,skills&&check===2&&!skills.horn);
  const legLesson=skills&&check===8&&!skills.leg&&!p.practiceLeg;
  cue(moreButton,legLesson&&$('padRight').hidden);
  for(const button of legs)cue(button,legLesson&&!$('padRight').hidden)
 }
 function cue(button,active){
  if(button.classList.contains('cue')!==!!active)button.classList.toggle('cue',!!active)
 }
 if(touchRide){
  $('hud').classList.add('touch');
  $('pilot').textContent='自動駕駛';
  tiltSteering.bindQuick(setTilt);
  // 鳴笛沿用原按鈕的聲音、拇指動作和教學判定。救援遠離升檔，以放開確認。
  hornButton.before($('padRescue'));
  const cameraButton=$('pov'),modes=$('padModes');
  cameraButton.append('視角');
  cameraButton.title='切換視角，拖曳環顧，輕點兩下回正';
  modes.prepend(cameraButton);
  modes.append(hornButton);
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
  $('rideKeys').before($('miniAxis'));
  pad.hidden=false;
  moreButton.onclick=()=>more($('padLeft').hidden);
  pad.oncontextmenu=e=>e.preventDefault();
  // 瀏覽器通常只替第一根手指送出 click。第二指仍可按視角、展開動作或開燈。
  // 抬指時必須仍在原鍵內，並攔下部分瀏覽器隨後補送的原生 click。
  for(const button of [cameraButton,moreButton,$('beam'),$('padWipe'),$('miniAxis'),$('miniOpen'),$('pause'),$('tiltQuick')]){
   let secondary=false;
   button.addEventListener('pointerdown',e=>{
    secondary=e.pointerType==='touch'&&!e.isPrimary&&e.button===0;
    if(!secondary)return;
    e.preventDefault();
    actions.set(e.pointerId,button);
    button.setPointerCapture(e.pointerId)
   });
   button.addEventListener('click',e=>{
    if(secondary&&e.isTrusted&&e.detail)e.stopImmediatePropagation()
   },true)
  }
  // 每根手指只認起始按鍵。容許拇指微滑，滑出太遠則釋放，不把輸入移到鄰鍵。
  function release(e){
   const action=actions.get(e.pointerId);
   if(action){
    actions.delete(e.pointerId);
    if(e.type==='pointerup'&&mode==='ride'&&action.contains(document.elementFromPoint(e.clientX,e.clientY)))action.click()
   }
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
