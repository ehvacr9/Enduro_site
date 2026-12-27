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
  ['soundTools','play','看看車，也聽聽聲音',touchRide?'點「看儀表」切換視角。點播放鍵看避震、燈號或試聽聲音。':'按「看儀表」切換視角。也可以看避震和燈號，或試聽喇叭與引擎聲浪。再按一次就能停止播放。'],
  ['kitOpen','outfit','穿裝備','在「穿裝備」自由試穿九類部品。旋轉、放大查看細節，按「儲存」才會套用到騎乘。'],
  ['wash','wash','去洗車','騎完回到車庫，按「去洗車」。依車況確認清洗與保養步驟，完成後按「去越野」返回車庫。'],
  ['routeSelect','map','選擇騎乘路線','按「路線鎖定」查看地圖。第一次建議選「新手教學」，沿柏油環線練習，全程不計時。'],
  ['tools','keys','出發前的工具',touchRide?'在這裡切換天氣、飛行勘景，或查看成就和排行榜。在「個人設定」改名或同步紀錄。':'在這裡設定天氣、飛到空中看路線，或查看成就和排行榜。在「個人設定」改名或同步紀錄。按 [K] 開啟操作說明，也能重看這份導覽。'],
  ['launch','flag','準備好就出發',touchRide?'點「開始騎乘」單人練習，或進入「線上模式」與車友一起騎。':'點「開始騎乘」進入單人路線。新手教學會逐關暫停，按 [I] 可重看說明。點「線上模式」查看人數，和其他車友一起探索。']
 ];
 let index=0,lesson=false;
 const keysIn=text=>text.replace(/\[([^\]]+)\]/g,'<kbd>$1</kbd>');
 // 使用與觸控相同的遊戲座標，直握強制橫向時也能避開瀏海與手勢區。
 const bounds=$('introBounds'),copy=$('introCopy'),spots=$('lessonSpots');
 bindTurnedScroll(copy);
 function position(){
  if(!dialog.open)return;
  const safe=gameRect(bounds);
  if(lesson){
   if(touchRide)placeLesson(safe);
   return
  }
  const id=tour[index][0],targets=[...$(id).querySelectorAll('button')];
  const visible=(targets.length&&id!=='list'?targets:[$(id)]).map(gameRect).filter(r=>r.width&&r.height);
  if(id==='routeSelect'&&$('trackLayout').offsetWidth)visible.push(gameRect($('trackLayout')));
  const W=dialog.clientWidth,H=dialog.clientHeight;
  const left=max(2,min(...visible.map(r=>r.left))-4),top=max(2,min(...visible.map(r=>r.top))-4);
  const right=min(W-2,max(...visible.map(r=>r.right))+4),bottom=min(H-2,max(...visible.map(r=>r.bottom))+4);
  spot.hidden=!visible.length;
  if(visible.length)Object.assign(spot.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
  const gap=touchRide?9:15;
  // 量出每一側可容納的實際寬高。窄螢幕優先換邊或加寬，最後才讓說明文字捲動。
  const slots=[
   ['above',safe.left,safe.top,safe.right,top-gap],
   ['below',safe.left,bottom+gap,safe.right,safe.bottom],
   ['left',safe.left,safe.top,left-gap,safe.bottom],
   ['right',right+gap,safe.top,safe.right,safe.bottom]
  ];
  const midX=visible.length?(left+right)/2:W/2,midY=visible.length?(top+bottom)/2:H/2;
  if(!visible.length)slots.splice(0,4,['',safe.left,safe.top,safe.right,safe.bottom]);
  card.style.cssText='';
  let best;
  for(const [side,x1,y1,x2,y2] of slots){
   const width=x2-x1,height=y2-y1;
   if(width<232||height<110)continue;
   const vertical=side==='above'||side==='below';
   const w=min(width,touchRide&&vertical?466:392);
   card.style.width=w+'px';
   const needed=card.offsetHeight,h=min(height,needed),loss=max(0,needed-height);
   const cost=loss*1000+max(0,355-w)+(vertical?0:10);
   if(!best||cost<best.cost)best={side,w,h,cost,vertical,x1,y1,x2,y2}
  }
  if(!best)best={side:'',w:safe.width,h:safe.height,x1:safe.left,y1:safe.top,x2:safe.right,y2:safe.bottom};
  const {side,w,h,vertical,x1,y1,x2,y2}=best;
  const x=side==='left'?x2-w:side==='right'?x1:clamp(id==='list'&&W>990?right-w:midX-w/2,x1,x2-w);
  const y=side==='above'?y2-h:side==='below'?y1:clamp(midY-h/2,y1,y2-h);
  Object.assign(card.style,{left:x+'px',top:y+'px',width:w+'px',maxHeight:h+'px'});
  if(side)card.dataset.side=side;else delete card.dataset.side;
  card.style.setProperty('--pointer',clamp(vertical?midX-x:midY-y,25,(vertical?w:h)-25)+'px')
 }
 // 每個鍵帽直接指向目前顯示的操作元件。合併同一滑桿，數字對應第一次提到它的步驟。
 function placeLesson(safe){
  const targets=new Map(),width=dialog.clientWidth,height=dialog.clientHeight;
  for(const [i,line] of [...copy.querySelectorAll('li')].entries()){
   for(const key of line.querySelectorAll('kbd')){
    const button=lessonControl(key.textContent);
    if(button&&button.offsetWidth&&!targets.has(button))targets.set(button,i+1)
   }
  }
  let left=safe.left,right=safe.right,holes='',marks='';
  for(const [button,num] of targets){
   const r=gameRect(button);
   if(r.left+r.width/2<width/2)left=max(left,r.right+10);
   else right=min(right,r.left-10);
   const x=r.left-1,y=r.top-1,w=r.width+2,h=r.height+2;
   holes+='M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z';
   const badge=x+7;
   marks+='<rect data-target="'+(button.id||button.dataset.control)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="9"/>'+
    '<circle cx="'+badge+'" cy="'+y+'" r="8"/><text x="'+badge+'" y="'+(y+4)+'">'+num+'</text>'
  }
  spots.innerHTML='<path fill-rule="evenodd" d="M0 0H'+width+'V'+height+'H0Z'+holes+'"/>'+marks;
  const w=min(484,right-left);
  const x=clamp((width-w)/2,left,right-w);
  Object.assign(card.style,{left:x+'px',top:(safe.top+safe.height/2)+'px',width:w+'px',maxHeight:safe.height+'px'});
  card.classList.toggle('narrow',w<340)
 }
 function keyboardMap(){
  const aliases={'左 Shift':'ShiftLeft','左 Ctrl':'ControlLeft','空白鍵':'Space'};
  const keys=new Set([...copy.querySelectorAll('kbd')].map(el=>aliases[el.textContent]||el.textContent));
  // 取實際鍵盤的字母區與方向鍵區，略去本教學沒有用到的功能列及數字鍵盤。
  const group=row=>'<div>'+row.split(' ').map(k=>{
   const [name,size]=k.split(':');
   if(name.startsWith('_')||!name)return '<i></i>';
   const label={ShiftLeft:'Shift',ControlLeft:'Ctrl',Space:'空白鍵'}[name]||name;
   return '<b style="flex:'+ (size||1)+'" class="'+(keys.has(name)?'lit':'')+'">'+(keys.has(name)||name.length===1?label:'')+'</b>'
  }).join('')+'</div>';
  return keyLayout.slice(2).map(([letters,arrows])=>group(letters)+group(arrows)).join('')
 }
 function lessonLine(line){
  if(!touchRide)return keysIn(line);
  const text=keysIn(touchInstruction(line));
  if(!tiltSteering.enabled)return text;
  // 只有實體觸控鍵使用橘色編號框，感測器動作用手機圖示區分。
  return text.replace(/向左、向右傾斜|向[左右](?:傾斜|微傾)|上緣(?:前推|後拉)/g,gesture=>{
   const side=gesture.includes('向右')?'right':gesture.includes('向左')?'left':'pitch';
   return '<mark class="tiltCue '+side+'">'+gesture+'</mark>'
  })
 }
 function display(symbol,title,text,total){
  $('introLabel').textContent=lesson?(record.drill?'單段練習':'新手教學')+(touchRide?'':'　/　'+lessonChapters[floor(index/3)])+'　·　已暫停':'車庫導覽';
  $('introNumber').textContent=pad(index+1)+' / '+pad(total);
  $('introSteps').innerHTML=Array.from({length:total},(_,i)=>'<i class="'+(i===index?'now':i<index?'past':'')+'"></i>').join('');
  $('introIcon').innerHTML=icon(symbol);
  $('introTitle').textContent=title;
  $('introText').innerHTML=lesson?'<ol>'+text.map(line=>'<li>'+lessonLine(line)+'</li>').join('')+'</ol>':keysIn(text);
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
  $('introPreference').hidden=lesson||!finalStep;
  $('introNotice').hidden=true;
  next.innerHTML=(lesson?(index||started?'繼續騎乘':'開始練習'):finalStep?'完成導覽':'下一步')+icon('right');
  dialog.classList.toggle('briefing',lesson);
  dialog.classList.toggle('padGuide',lesson&&touchRide);
  $('lessonKeys').innerHTML=lesson&&!touchRide?keyboardMap():'';
  spots.replaceChildren();
  card.classList.remove('narrow');
  if(lesson){card.style.cssText='';delete card.dataset.side}
  if(!dialog.open)dialog.showModal();
  position();card.scrollTop=copy.scrollTop=0;next.focus({preventScroll:true});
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
 new ResizeObserver(position).observe(bounds);
 return {onEntry,briefing,replay,review}
})();
