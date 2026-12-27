// 車庫導覽只在玩家明確勾選時停用。關卡提示的進度只屬於當趟教學。
const orientationGuide=(()=>{
 const dialog=$('introGuide'),card=$('introCard'),spot=$('introSpot'),next=$('introNext');
 const storageKey='ghk/garage-tour',optOut=$('introHide');
 // 舊版的 done 只代表曾經看完或略過，不能當成主動停用。
 function hiddenOnEntry(){
  try{return localStorage.getItem(storageKey)==='hidden'}catch{return false}
 }
 optOut.onchange=()=>{
  try{
   if(optOut.checked)localStorage.setItem(storageKey,'hidden');
   else localStorage.removeItem(storageKey);
   $('introNotice').hidden=true
  }catch{
   optOut.checked=hiddenOnEntry();
   $('introNotice').hidden=false;position()
  }
 };
 const tour=[
  ['list','rotate','從選一台車開始',touchRide?'點選下方車款，再用手指拖曳車身，繞車查看。':'點選下方車款，或按 [←] [→] 換車。拖曳車身可以繞車查看，滾輪可以拉近細節。'],
  ['soundTools','play','看看車，也聽聽聲音','按「看儀表」切換視角。也可以看避震和燈號，或試聽喇叭與引擎聲浪。再按一次就能停止播放。'],
  ['kitOpen','outfit','穿裝備','在「穿裝備」自由試穿九類部品。旋轉、放大查看細節，按「儲存」才會套用到騎乘。'],
  ['wash','wash','去洗車','騎完回到車庫，按「去洗車」。依車況確認清洗與保養步驟，完成後按「去越野」返回車庫。'],
  ['routeSelect','map','選擇騎乘路線','按「路線鎖定」查看地圖。第一次建議選「新手教學」，沿柏油環線練習，全程不計時。'],
  ['tools','keys','出發前的工具',touchRide?'在這裡切換天氣、飛行勘景，或查看成就和排行榜。在「個人設定」改名或同步紀錄。':'在這裡設定天氣、飛到空中看路線，或查看成就和排行榜。在「個人設定」改名或同步紀錄。按 [K] 開啟操作說明，也能重看這份導覽。'],
  ['launch','flag','準備好就出發',touchRide?'點「開始騎乘」進入單人路線。出發前可選擇陀螺儀或左右鍵轉向。想一起騎，點「線上模式」查看公開房間。':'點「開始騎乘」進入單人路線。新手教學會逐關暫停，按 [I] 可重看說明。點「線上模式」查看人數，和其他車友一起探索。']
 ];
 let index=0,lesson=false;
 const keysIn=text=>text.replace(/\[([^\]]+)\]/g,'<kbd>$1</kbd>');
 function position(){
  if(!dialog.open||lesson)return;
  const width=dialog.clientWidth,height=dialog.clientHeight,gap=17;
  const id=tour[index][0],rects=[gameRect($(id))];
  if(id==='routeSelect')rects.push(gameRect($('trackLayout')));
  const visible=rects.filter(r=>r.width&&r.height);
  if(!visible.length){
   spot.hidden=true;card.style.cssText='left:50%;top:50%;transform:translate(-50%,-50%)';
   delete card.dataset.side;return
  }
  spot.hidden=false;card.style.transform='';
  const left=max(3,min(...visible.map(r=>r.left))-5),top=max(3,min(...visible.map(r=>r.top))-5);
  const right=min(width-3,max(...visible.map(r=>r.right))+5),bottom=min(height-3,max(...visible.map(r=>r.bottom))+5);
  Object.assign(spot.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
  // 優先沿上下邊放置。窄橫屏只有側面有空間時，改從側面指向目標。
  card.style.maxHeight='';
  const w=card.offsetWidth,h=card.offsetHeight;
  const above=top-gap-9,below=height-bottom-gap-9;
  let edge=above>=below?'above':'below';
  if(max(above,below)<h){
   if(left>w+gap+9)edge='left';
   else if(width-right>w+gap+9)edge='right';
   else card.style.maxHeight=max(90,max(above,below))+'px'
  }
  const H=card.offsetHeight,vertical=edge==='above'||edge==='below';
  const midX=(left+right)/2,midY=(top+bottom)/2;
  const x=vertical?clamp(id==='list'&&width>990?right-w:midX-w/2,10,width-w-10):edge==='left'?left-w-gap:right+gap;
  const y=vertical?(edge==='above'?top-H-gap:bottom+gap):clamp(midY-H/2,10,height-H-10);
  card.dataset.side=edge;card.style.left=x+'px';card.style.top=y+'px';
  card.style.setProperty('--pointer',clamp(vertical?midX-x:midY-y,25,(vertical?w:H)-25)+'px')
 }
 function display(symbol,title,text,total){
  $('introLabel').textContent=lesson?(record.drill?'單段練習':'新手教學')+'　/　'+lessonChapters[floor(index/3)]+'　·　已暫停':'車庫導覽';
  $('introNumber').textContent=pad(index+1)+' / '+pad(total);
  $('introSteps').innerHTML=Array.from({length:total},(_,i)=>'<i class="'+(i===index?'now':i<index?'past':'')+'"></i>').join('');
  $('introIcon').innerHTML=icon(symbol);
  $('introTitle').textContent=title;
  $('introText').innerHTML=lesson?'<ol>'+text.map(line=>'<li>'+keysIn(touchRide?touchInstruction(line):line)+'</li>').join('')+'</ol>':keysIn(text);
  $('lessonDiagram').hidden=!lesson;
  const note=$('lessonResumeNote');
  let reminder='';
  if(lesson){
   $('lessonDiagram').innerHTML=lessonDiagram(index);
   if(record.drill)reminder=(index?'倒數 3 秒後起騎':'從發動開始')+'，騎完本段即結束';
   else if(index||started)reminder='倒數 3 秒後繼續'
  }
  note.textContent=reminder;
  note.hidden=!reminder;
  $('introBack').hidden=lesson||!index;
  const finalStep=index===total-1;
  $('introSkip').hidden=lesson||finalStep;
  // 入場偏好只在車庫導覽第一步顯示。返回第一步時沿用玩家剛才的選擇。
  $('introPreference').hidden=lesson||index!==0;
  $('introNotice').hidden=true;
  next.innerHTML=(lesson?(index||started?'繼續騎乘':'開始練習'):finalStep?'完成導覽':'下一步')+icon('right');
  dialog.classList.toggle('briefing',lesson);
  if(lesson){card.style.cssText='';delete card.dataset.side}
  if(!dialog.open)dialog.showModal();
  position();card.scrollTop=0;next.focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('introCopy').animate([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:160})
  }
 }
 function step(i){
  index=i;display(...tour[i].slice(1),tour.length)
 }
 function openGarage(){
  if(mode!=='garage'||washBay.active||dialog.open)return;
  leaveGaragePreview();lesson=false;
  optOut.checked=hiddenOnEntry();
  step(0)
 }
 function onEntry(){
  if(!hiddenOnEntry())openGarage()
 }
 function close(){
  dialog.close();
  // 某些瀏覽器要到下一幀才移出焦點，避免快速連按時下一鍵仍送到已關閉的按鈕。
  if(dialog.contains(document.activeElement))document.activeElement.blur();
  if(lesson){
   // 第一張「開始練習」剛經過起跑倒數。其餘關卡與行進中重看提示都留時間回到鍵盤。
   resumeFromPause(index>0||started)
  }
 }
 function forward(){
  if(lesson||index===tour.length-1)close();else step(index+1)
 }
 function briefing(replay=false){
  if(!plan.lesson||dialog.open||check>=plan.targets.length||p.finishShot)return;
  if(!replay){
   if(mode!=='ride'||record.briefed===check||!$('countdown').hidden||
      p.fall||p.recovery||p.backTime||document.hidden)return;
   // 避免在放離合器或落輪前中斷操作。警示解除後再說明下一段。
   if(check&&(p.lessonShift||p.activeLift||p.practiceLift||lessonWarning()))return;
   // 讓剛點按的伸腿和收腿播完，避免過檢查點時清除這次練習。
   if(check&&!record.practice.leg&&(p.legTap||p.practiceLeg&&!keys.KeyA&&!keys.KeyD))return;
   pauseRide()
  }
  record.briefed=check;lesson=true;index=check;
  navHUD();
  display(index===plan.targets.length-1?'flag':index===0?'keys':'map',lessonNames[index],lessonBriefing(index),plan.targets.length)
 }
 function review(){
  if(!plan.lesson||mode!=='ride'||p.finishShot||p.fall||p.recovery||p.backTime||!$('countdown').hidden)return;
  pauseRide();briefing(true)
 }
 $('lessonReview').onclick=review;
 function replay(){
  if(mode==='garage'){hideBox();openGarage()}
  else if(mode==='pause'&&plan.lesson){
   $('modal').hidden=true;briefing(true)
  }
 }
 $('introSkip').onclick=close;
 $('introBack').onclick=()=>step(index-1);
 next.onclick=forward;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>{
  if(!dialog.open)return;
  e.stopPropagation();
  if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault();
  if(lesson&&e.code==='KeyI'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();close()}
  if(!lesson&&!e.repeat&&!e.altKey&&!e.metaKey){
   if(e.key==='ArrowRight'){e.preventDefault();forward()}
   if(e.key==='ArrowLeft'&&index){e.preventDefault();step(index-1)}
  }
 };
 window.addEventListener('resize',position);
 return {onEntry,briefing,replay,review}
})();
