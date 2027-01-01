// 教學卡、行進提示與短訊息使用同一套觸控名稱，桌面仍顯示原來的鍵帽。
const touchNames={'左 Shift':'升檔','左 Ctrl':'降檔','空白鍵':'離合器','↑':'油門','↓':'煞車','←':'左轉','→':'右轉',
 E:'發動',R:'救援',V:'視角',C:'站立／坐下',Q:'喇叭',A:'左腿',D:'右腿',S:'後傾',W:'前傾',Z:'左燈',X:'右燈'};
const lessonButtons={
 '視角':'pov','喇叭':'horn','救援':'padRescue','油門':'padGas','煞車':'padGas',
 '站立':'padStand','坐下':'padStand','站立／坐下':'padStand'
};
function lessonControl(name){
 if(lessonButtons[name])return $(lessonButtons[name]);
 const key=Object.keys(touchNames).find(k=>touchNames[k]===name);
 if(!key)return null;
 const code={'左 Shift':'ShiftLeft','左 Ctrl':'ControlLeft','空白鍵':'Space','←':'ArrowLeft','→':'ArrowRight'}[key]||'Key'+key;
 return $('ridePad').querySelector('[data-control="'+code+'"]')
}
function cueLessonControls(label){
 const name=label.querySelector('kbd')?.textContent,button=lessonControl(name);
 for(const old of $('hud').querySelectorAll('.lessonCue')){
  old.classList.remove('lessonCue','quickCue','railCue');delete old.dataset.hint
 }
 if(button){
  button.dataset.hint=name;
  button.classList.add('lessonCue')
  // 直路預告同時標出兩側，進彎後只保留對應的內腳。
  if(name==='左腿'&&label.querySelector('kbd + kbd')?.textContent==='右腿'){
   const right=lessonControl('右腿');
   right.classList.add('lessonCue');right.dataset.hint='右腿'
  }
  if(name==='離合器'){
   if(label.textContent.includes('底部'))button.classList.add('quickCue');
   else if(label.textContent.includes('頂端'))button.classList.add('railCue')
  }
 }
}
function touchLessonMarkup(line){
 const text=touchInstruction(line).replace(/\[([^\]]+)\]/g,'<kbd>$1</kbd>');
 if(!tiltSteering.enabled)return text;
 return text.replace(/<kbd>[^<]+<\/kbd>|向[左右]傾斜|[前後]傾|轉回正中|回到原來的握姿/g,gesture=>{
  if(gesture.startsWith('<'))return gesture;
  const side=gesture.includes('向右')?'right':gesture.includes('向左')?'left':'pitch';
  return '<mark class="tiltCue '+side+'">'+gesture+'</mark>'
 })
}
function touchInstruction(text){
 if(tiltSteering.enabled)text=text.replace(/按\s*\[?(←|→)\]?\s*(?:左轉|右轉)?/g,(_,a)=>a==='←'?'向左傾斜':'向右傾斜');
 return text.replace(/\[(左 Shift|左 Ctrl|空白鍵|[↑↓←→ACDEQRSVWXZ])\]|左 Shift|左 Ctrl|空白鍵|[↑↓←→]|\b[ACDEQRSVWXZ]\b/g,
  (name,key)=>'['+touchNames[key||name]+']')
  .replace(/\[離合器\] *拉離合器/g,'[離合器]')
  .replace(/按住\s*\[離合器\](?!底部)/g,'按住[離合器]底部')
  .replace(/\[發動\] *(?:重新)?發動(?:引擎)?/g,'[發動]')
  .replace(/\[(油門|煞車|救援|左轉|右轉|後傾|前傾)\] *\1/g,'[$1]')
  .replace(/按住?\s*\[油門\]/g,'上滑[油門]').replace(/放開\s*\[油門\]/g,'鬆開[油門]')
  .replace(/按住?\s*\[煞車\]/g,'下滑[煞車]')
  .replace(/方向鍵/g,'轉向鍵')
}
const ridePad=(()=>{
 const touches=new Map(),bounds=new Map(),actions=new Map(),pad=$('ridePad'),stand=$('padStand'),starter=$('padStart');
 const throttle=$('padGas'),clutch=$('padClutch'),press=clutch.querySelector('.clutchPress');
 const clutchLabel=press.querySelector('span'),gearLamp=$('gear');
 const sampled={gas:0,pull:null};
 let clutchTrack=null,pull=0,profile,shownPull,shownState,lastBuzz=-Infinity;
 // 底部是快拉鍵。上方滑軌從實際拉桿位置接手，額外分配 35% 指程給該車的摩擦區。
 function beginClutch(e){
  const r=gameRect(clutch),y=gameY(e),quick=y>=gameRect(press).top;
  const {bite,lock}=b.friction;
  const travel=quick?0:1-p.clutch;
  clutchTrack={r,y,bite,lock,span:min(106,r.height*.56,quick?Infinity:r.bottom-y-4),
   offset:.65*travel+.35*clamp((travel-bite)/(lock-bite)),moving:false,canPop:quick};
  setPull(1-travel,e.timeStamp)
 }
 function setPull(next,timeStamp,cancelPop=false){
  recordPadAxis('pull',clutchTrack?next:null,timeStamp,cancelPop);
  const separated=v=>clutchPressure(b,1-v)===0;
  if(separated(next)!==separated(pull))recordSteering({code:'Space',fromPad:true,timeStamp},separated(next));
  pull=next
 }
 function slideClutch(e){
  const t=clutchTrack,y=gameY(e);
  let dy=t.y-y;
  if(!t.moving){
   if(abs(dy)<=4)return;
   dy-=Math.sign(dy)*4;t.moving=true
  }
  const {bite,lock}=t,lo=.65*bite,hi=.65*lock+.35;
  t.y=y;t.offset=clamp(t.offset+dy/t.span);
  const travel=t.offset<lo?t.offset/.65:t.offset>hi?(t.offset-.35)/.65:mix(bite,lock,(t.offset-lo)/(hi-lo));
  // 有意上推就視為手控接合。重新拉回底部才可再次蓄力。
  if(t.offset>.07)t.canPop=false;
  else if(t.offset===0)t.canPop=true;
  const next=1-travel;
  if(next!==pull)setPull(next,e.timeStamp)
 }
 function resetClutch(timeStamp,event){
  const {r,canPop}=clutchTrack;
  const deliberate=canPop&&event?.type==='pointerup'&&gameX(event)>=r.left-6&&gameX(event)<=r.right+6&&
   gameY(event)>=r.top&&gameY(event)<=r.bottom+6;
  clutchTrack=null;setPull(0,timeStamp,!deliberate)
 }
 // 每幀只讀一次實際拉桿，包含換檔回彈。手指遮住拉桿時仍能看檔位旁的指示燈。
 const shiftUp=document.querySelector('#ridePad [data-control="ShiftLeft"]');
 const shiftDown=document.querySelector('#ridePad [data-control="ControlLeft"]');
 function paintClutch(){
  const semi=!!b.semiAuto;
  if(rideHUD.classList.contains('semiAuto')!==semi){
   rideHUD.classList.toggle('semiAuto',semi);
   $('padModes').setAttribute('aria-label',semi?'騎姿':'離合器與騎姿');
   shownPull=shownState=undefined
  }
  const rotate=semi&&!p.neutral&&canRotateNeutral();
  const up=rotate&&p.gear===4?'4→N':'升檔',down=rotate&&p.gear===1?'1→N':'降檔';
  if(shiftUp.lastChild.textContent!==up)shiftUp.lastChild.textContent=up;
  if(shiftDown.lastChild.textContent!==down)shiftDown.lastChild.textContent=down;
  if(semi){
   const state=!p.pressure?'open':p.pressure===1?'closed':'friction';
   if(gearLamp.dataset.clutch!==state)gearLamp.dataset.clutch=state;
   return
  }
  if(profile!==b.friction){
   profile=b.friction;shownPull=undefined;
   clutch.style.setProperty('--bite',profile.bite);
   clutch.style.setProperty('--lock',profile.lock)
  }
  if(shownPull===p.clutch)return;
  shownPull=p.clutch;
  const amount=round(100*(1-shownPull));
  const pressure=clutchPressure(b,1-shownPull);
  const state=pressure===0?'open':pressure===1?'closed':'friction';
  clutch.style.setProperty('--pull',shownPull);
  clutch.setAttribute('aria-valuenow',amount);
  clutch.setAttribute('aria-valuetext',state==='open'?'完全分離':state==='friction'?'半離合，行程 '+amount+'%':'完全接合');
  if(state===shownState)return;
  shownState=state;
  clutch.classList.toggle('friction',state==='friction');
  clutch.classList.toggle('separated',state==='open');
  gearLamp.dataset.clutch=state;
  clutchLabel.textContent=state==='open'?'已分離':state==='friction'?'半離合':'離合器';
  if(state==='friction'&&clutchTrack?.moving&&navigator.vibrate&&performance.now()-lastBuzz>400){
   lastBuzz=performance.now();
   try{navigator.vibrate(8)}catch{} // 部分內嵌瀏覽器提供此介面但禁止震動。
  }
 }
 let highlighted=null;
 let gas=0,track,shownGas;
 const speedLabel=throttle.querySelector('span'),stopLabel=throttle.querySelector('em');
 function slide(y,timeStamp){
  // A small centre detent avoids braking while feathering the throttle.
  const d=track?(track.top+track.height*.5-y):0;
  const percent=track?Math.sign(d)*round(100*clamp((abs(d)-6)/max(1,track.height*.5-20))):0;
  if(gas===percent/100)return;
  gas=percent/100;
  recordPadAxis('gas',gas,timeStamp);
  paintGas()
 }
 // 顯示值獨立於手指輸入。自駕收油時仍有殘餘轉速，制動優先顯示。
 function paintGas(){
  const value=p.pilot?(p.pilot.brake||p.braking>.04?-p.braking:p.throttle):gas;
  const percent=round(clamp(value,-1,1)*100);
  if(percent===shownGas)return;
  shownGas=percent;
  throttle.style.setProperty('--open',percent/100);
  throttle.classList.toggle('brake',percent<0);
  throttle.style.setProperty('--amount',abs(percent)/100);
  throttle.setAttribute('aria-valuenow',percent);
  const text=abs(percent)+'%';
  throttle.setAttribute('aria-valuetext',percent?(percent>0?'油門 ':'煞車 ')+text:'收油');
  speedLabel.textContent=percent<0?text:'油門';
  stopLabel.textContent=percent>0?text:'煞車'
 }
 function resetGas(timeStamp){track=null;slide(0,timeStamp)}
 function end(id,timeStamp,event){
  const button=touches.get(id);
  if(!button)return;
  touches.delete(id);
  button.classList.remove('down');
  if(button===throttle){resetGas(timeStamp);return}
  if(button===clutch){resetClutch(timeStamp,event);return}
  const code=button.dataset.control;
  rideButtonUp({code,timeStamp,cancelLeg:(code==='KeyA'||code==='KeyD')&&event?.type!=='pointerup'})
 }
 const legs=$('padLegs').querySelectorAll('button');
 let suggestedSide=0;
 function suggestLeg(side){
  if(suggestedSide===side)return;
  suggestedSide=side;
  legs[0].classList.toggle('supportCue',side<0);
  legs[1].classList.toggle('supportCue',side>0)
 }
 function clear(){
  suggestLeg(0);
  // clearKeys 也會清空待處理的物理事件，這裡只解除指標與按下狀態。
  for(const button of touches.values())button.classList.remove('down');
  touches.clear();bounds.clear();actions.clear();resetGas();if(clutchTrack)resetClutch();
  sampled.gas=0;sampled.pull=null
 }
 const arrows=pad.querySelectorAll('.drive.turn'),lean=$('padLean');
 let motionMode;
 function setTilt(on){
  // 暫時失焦或方向切換時沿用原布局，避免按鍵在拇指下方跳動。
  if(on&&motionMode&&!tiltSteering.active)return;
  const hideLean=on&&tiltSteering.hasPitch;
  if(motionMode===on&&lean.hidden===hideLean)return;
  // 切換時放開即將隱藏的按鍵，油門和離合器仍由原本的手指控制。
  for(const [id,button] of touches)if(on&&button.classList.contains('turn')||
     hideLean&&lean.contains(button)){
   bounds.delete(id);end(id,performance.now())
  }
  if(motionMode!==on){
   motionMode=on;pad.classList.toggle('motion',on);
   for(const button of arrows)button.hidden=on
  }
  lean.hidden=hideLean;
  delete $('lessonText').dataset.hint
 }
 const rideHUD=$('hud'),foldButton=$('hudFold'),foldKey='ghk/mobile-hud-folded';
 let folded=false;
 function setFolded(value){
  folded=value;
  rideHUD.classList.toggle('folded',folded);
  const action=folded?'展開':'收起';
  foldButton.querySelector('span').textContent=action;
  foldButton.setAttribute('aria-expanded',String(!folded));
  foldButton.setAttribute('aria-label',action+'上方資訊');
  $('miniOpen').setAttribute('aria-label',folded?'暫停並開啟地圖':'暫停並開啟地圖，雙指縮放小地圖')
 }
 let showAuxUntil=0,cruising=false;
 if(touchRide)rideHUD.addEventListener('pointerdown',event=>{
  if(!event.target.closest('#padAux,#padStand,#padCare,#actions'))return;
  showAuxUntil=performance.now()+1200;
  rideHUD.classList.remove('cruising')
 },true);
 function refresh(){
  cruising=mode==='ride'&&!p.stalled&&!p.recovery&&!p.fall&&p.v>(cruising?1.4:2.2);
  rideHUD.classList.toggle('cruising',cruising&&performance.now()>=showAuxUntil);
  paintClutch();paintGas();
  suggestLeg(mode==='ride'?legPromptSide(suggestedSide):0);
  if(tiltSteering.active)setTilt(true);
  const seated=!p.standing;
  const cameraButton=$('pov');
  if(cameraButton.getAttribute('aria-pressed')!==String(!firstView))cameraButton.setAttribute('aria-pressed',String(!firstView));
  if(stand.getAttribute('aria-pressed')!==String(!seated)){
   stand.setAttribute('aria-pressed',String(!seated));
   stand.lastChild.textContent=seated?'站立':'坐下';
   stand.setAttribute('aria-label',seated?'站立騎乘':'坐下騎乘')
  }
  const label=p.stalled?'發動':p.cranking?'發動中':'運轉中';
  if(starter.lastChild.textContent!==label)starter.lastChild.textContent=label;
  const disabled=!p.stalled;
  if(starter.disabled!==disabled)starter.disabled=disabled;
  const running=disabled&&!p.cranking;
  if(starter.hidden!==running){starter.hidden=running;$('padCare').hidden=!running}
  // 入檔時先拉離合；所有檔位都可直接重新發動。
  const restart=p.stalled&&!p.ignitionPending&&!p.recovery&&!p.fall&&!p.backTime;
  const next=b.semiAuto?(restart?(p.neutral?starter:p.gear===4?shiftUp:shiftDown):null):p.walk.locked>=pushDelay?clutch:
   restart&&!p.walk.hold?(!p.neutral&&!keys.Space?clutch:starter):null;
  if(next!==highlighted){
   highlighted?.classList.remove('nextStep');
   next?.classList.add('nextStep');
   highlighted=next
  }
 }
 if(touchRide){
  rideHUD.classList.add('touch');
  $('timebox').append(foldButton);foldButton.hidden=false;
  try{folded=localStorage.getItem(foldKey)==='1'}catch{}
  setFolded(folded);
  $('pilot').textContent='自動駕駛';
  tiltSteering.bindPad(setTilt);
  // 鳴笛沿用原按鈕的聲音與拇指動作。救援遠離升檔，以放開確認。
  hornButton.before($('padRescue'));
  const cameraButton=$('pov');
  const flightButtons=new Set(['airBack','airMap','airChartBack','airLines','airTop','airReset','airMinus','airPlus','airFit','airFitRoute'].map(id=>$(id)));
  // 移進工具列後沿用同列按鍵的底色和點按回饋。
  cameraButton.classList.remove('glass');
  cameraButton.append('視角');
  cameraButton.title='切換視角，第三人稱拖曳環繞，連點兩下重設';
  $('rideKeys').before(cameraButton);
  $('padAux').prepend(hornButton);
  hornButton.lastChild.textContent='喇叭';
  $('padCare').prepend($('beam'));
  $('padRescue').onclick=()=>{
   if(mode==='ride'&&!p.finishShot&&$('modal').hidden)rideButtonDown({code:plan.free&&!p.pilot?'KeyJ':'KeyR'})
  };
  $('rideKeys').before($('miniAxis'));
  pad.hidden=false;
  pad.oncontextmenu=e=>e.preventDefault();
  // 返回鍵在 pointerup 就會收起飛行介面。阻止同一指的相容 click
  // 重新命中下層騎乘工具列，下一次獨立點按仍可立刻暫停。
  for(const button of flightButtons)button.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
  // 拖曳鏡頭後的下一次點按，以及第二根手指的操作，都可能收不到 click。
  // 抬指時必須仍在原鍵內，並攔下部分瀏覽器隨後補送的原生 click。
  for(const button of [cameraButton,foldButton,...flightButtons,$('beam'),$('miniAxis'),$('miniOpen'),$('pause')]){
   let captured=false;
   button.addEventListener('pointerdown',e=>{
    captured=e.pointerType==='touch'&&(!e.isPrimary||button===cameraButton||button===foldButton||flightButtons.has(button))&&e.button===0;
    if(!captured)return;
    e.preventDefault();
    actions.set(e.pointerId,button);
    button.setPointerCapture(e.pointerId)
   });
   button.addEventListener('click',e=>{
    if(captured&&e.isTrusted&&e.detail)e.stopImmediatePropagation()
   },true)
  }
  // 只換顯示，不清除另一指正控制的油門或離合器。
  foldButton.onclick=()=>{
   if(mode!=='ride'||p.finishShot||!$('modal').hidden)return;
   setFolded(!folded);
   if(!folded)updateMini(performance.now(),true);
   try{localStorage.setItem(foldKey,folded?'1':'0')}catch{}
  };
  // 每根手指只認起始按鍵。容許拇指微滑，滑出太遠則釋放，不把輸入移到鄰鍵。
  function release(e){
   const button=touches.get(e.pointerId);
   if(button&&(e.type==='pointercancel'||e.type==='lostpointercapture')&&
      (button===clutch||button.dataset.control==='ShiftLeft'||button.dataset.control==='ControlLeft')){
    p.pedalKey=p.padShift=p.lessonShift=null;
    for(let i=steeringEvents.length-1;i>=0;i--){
     const item=steeringEvents[i];
     if(item.fromPad&&(item.code==='ShiftLeft'||item.code==='ControlLeft'))steeringEvents.splice(i,1)
    }
   }
   const action=actions.get(e.pointerId);
   if(action){
    if(e.type==='lostpointercapture'&&action.hasPointerCapture(e.pointerId))return;
    actions.delete(e.pointerId);
    if(e.type==='pointerup'&&mode===(flightButtons.has(action)?'fly':'ride')&&action.contains(document.elementFromPoint(e.clientX,e.clientY)))action.click()
   }
   bounds.delete(e.pointerId);
   end(e.pointerId,e.timeStamp,e);
   if(hornInputs.has(e.pointerId))stopHorn(e.pointerId)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release,true);
  pad.addEventListener('pointerdown',e=>{
   const button=e.target.closest('button');
   if(button&&(button===hornButton||button.dataset.control))bounds.set(e.pointerId,button.getBoundingClientRect())
  },true);
  pad.addEventListener('pointermove',e=>{
   if(touches.get(e.pointerId)===throttle){slide(gameY(e),e.timeStamp);return}
   if(touches.get(e.pointerId)===clutch){slideClutch(e);return}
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
    if(button===clutch){
     if(p.pilot)togglePilot();
     return true
    }
    return rideButtonDown({code,timeStamp,fromPad:true})
   }
   button.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();
    if(!down(e.timeStamp))return;
    touches.set(e.pointerId,button);
    if(button===throttle){track=gameRect(button);slide(gameY(e),e.timeStamp)}
    if(button===clutch)beginClutch(e);
    button.setPointerCapture(e.pointerId);
    button.classList.add('down')
   };
   button.onclick=e=>{
    if(!e.pointerType&&!e.detail&&down(e.timeStamp))rideButtonUp({code,timeStamp:e.timeStamp})
   }
  }
 }
 return {clear,refresh,paintClutch,paintGas,get folded(){return folded},sample(axis,value){sampled[axis]=value},
  get gas(){return max(0,sampled.gas)},get brake(){return max(0,-sampled.gas)},get pull(){return sampled.pull}}
})();
