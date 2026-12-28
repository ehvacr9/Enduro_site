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
  ['launch','flag','準備好就出發','「開始騎乘」可單人練習，「線上模式」可和車友一起騎。接下來跟著橘框選路線、穿裝備，進入新手教學。']
 ];
 // 車庫介紹後直接操作真正的按鈕。選線、試穿、儲存和發車沿用一般玩家的流程。
 const preparation=[
  ['routeSelect','map','打開路線鎖定','點橘框裡的路線縮圖，選擇練習場地。'],
  ['lessonRoute','map','選擇新手教學','點「新手教學」，在柏油環線分段練習。'],
  ['lockRoute','lock','確認路線','點「確認路線」回車庫，準備換裝。'],
  ['kitOpen','outfit','準備你的裝備','點「穿裝備」，替騎士搭配一套裝備。'],
  ['kitRack','outfit','點下方任一部位開始試穿',''],
  ['wardrobe','outfit','挑選款式和配色',''],
  ['kitBack','outfit','裝備就緒，點「去越野」',''],
  ['start','flag','出發練習','點「開始騎乘」，進入第一關。']
 ];
 const fittingSteps=new Set(['kitRack','wardrobe','kitBack']);
 let index=0,lesson=false,reviewing=false,stopDemo,task;
 const locked=[];
 function setTask(id){
  for(const el of locked)el.inert=false;
  locked.length=0;
  // 淡入前就預留提示列，切換部位、儲存、回車庫的過程不重新縮放人偶。
  const fitting=fittingSteps.has(id),reserve=fitting||id==='kitOpen';
  dialog.classList.toggle('kitGuide',fitting);
  if($('wardrobe').classList.contains('guidedKit')!==reserve){
   $('wardrobe').classList.toggle('guidedKit',reserve);
   if(!$('wardrobe').hidden){resize();lastChoice=-1}
  }
  task=id;
  if(id)dialog.dataset.task=id;else delete dialog.dataset.task
 }
 function lock(el){
  if(!el.inert){el.inert=true;locked.push(el)}
 }
 function guide(i){
  index=i;
  const [id,...content]=preparation[i];
  setTask(id);
  const target=$(id);
  // 只鎖定操作路徑外的兄弟節點。保留過場、試穿檢查本來的 inert 狀態。
  for(let node=target;node.parentElement!==document.body;node=node.parentElement){
   for(const sibling of node.parentElement.children)if(sibling!==node)lock(sibling)
  }
  if(id==='wardrobe')lock($('kitBack'));
  if(!dialog.open)dialog.show();
  display(...content,preparation.length);
  const focus=target.matches('button')?target:target.querySelector('button[aria-pressed=true]')||target.querySelector('button');
  focus?.focus({preventScroll:true})
 }
 function did(id){
  if(task!==id)return;
  if(index===preparation.length-1)close();
  else guide(index+1)
 }
 // inert 限制鍵盤焦點和觸控。再檢查合成 click，避免連點或捷徑啟動別的功能。
 window.addEventListener('click',e=>{
  if(!task||card.contains(e.target))return;
  if(!$(task).contains(e.target)||e.target.closest('[inert]')){
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true);
 function outfitChanged(){
  if(task!=='wardrobe')return;
  const checking=$('wardrobe').inert,dirty=!$('kitApply').disabled;
  next.hidden=checking||dirty;
  $('introTitle').textContent=checking?'已儲存，正在檢查裝備':dirty?'搭配完成後，點「儲存」':preparation[index][2]
 }
 $('kitRack').addEventListener('click',e=>{
  if(e.target.closest('button'))did('kitRack')
 });
 const keysIn=text=>text.replace(/\[([^\]]+)\]/g,'<kbd>$1</kbd>');
 // 使用與觸控相同的遊戲座標，直握強制橫向時也能避開瀏海與手勢區。
 const bounds=$('introBounds'),copy=$('introCopy'),spots=$('lessonSpots');
 bindTurnedScroll(copy);
 function position(){
  if(!dialog.open)return;
  const origin=gameRect(dialog);
  function local(el){
   const r=gameRect(el);
   return {left:r.left-origin.left,right:r.right-origin.left,top:r.top-origin.top,bottom:r.bottom-origin.top,width:r.width,height:r.height}
  }
  const safe=local(bounds);
  if(lesson){
   if(touchRide)placeLesson(safe);
   else{
    const keys=new Set([...copy.querySelectorAll('.demoNow kbd')].map(el=>keyCode(el.textContent)));
    for(const key of $('lessonKeys').querySelectorAll('[data-key]'))key.classList.toggle('lit',keys.has(key.dataset.key))
   }
   return
  }
  if(task==='kitBack')$('kitPanel').scrollTop=$('kitPanel').scrollHeight;
  const id=task||tour[index][0],targets=[...$(id).querySelectorAll('button')];
  const visible=task==='wardrobe'?[]:(targets.length&&id!=='list'?targets:[$(id)]).map(local).filter(r=>r.width&&r.height);
  if(!task&&id==='routeSelect'&&$('trackLayout').offsetWidth)visible.push(local($('trackLayout')));
  const W=dialog.clientWidth,H=dialog.clientHeight;
  const left=max(2,min(...visible.map(r=>r.left))-4),top=max(2,min(...visible.map(r=>r.top))-4);
  const right=min(W-2,max(...visible.map(r=>r.right))+4),bottom=min(H-2,max(...visible.map(r=>r.bottom))+4);
  spot.hidden=!visible.length;
  if(visible.length)Object.assign(spot.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
  if(fittingSteps.has(task)){
   const stage=local($('kitStage')),x=max(safe.left,stage.left+6);
   delete card.dataset.side;
   card.style.cssText='top:'+safe.top+'px;left:'+x+'px;width:'+(min(stage.right-6,safe.right)-x)+'px';
   return
  }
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
 // 使用遊戲座標，上方說明卡只占用儀表和工具列之間的空間。
 function placeLesson(safe){
  const name=copy.querySelector('.demoNow kbd')?.textContent,button=lessonControl(name);
  const width=dialog.clientWidth,height=dialog.clientHeight;
  dialog.classList.toggle('tightDemo',width<740||height<315);
  let hole='',mark='';
  if(button?.offsetWidth){
   const r=gameRect(button),x=r.left-1,y=r.top-1,w=r.width+2,h=r.height+2;
   hole='M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z';
   mark='<rect data-target="'+(button.id||button.dataset.control)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="9"/>'
  }
  spots.innerHTML='<path fill-rule="evenodd" d="M0 0H'+width+'V'+height+'H0Z'+hole+'"/>'+mark;
  let left=safe.left,right=safe.right;
  for(const key of $('hud').querySelectorAll('button,#dash')){
   if(!key.offsetWidth||$('course').contains(key)||getComputedStyle(key).visibility==='hidden')continue;
   const r=gameRect(key);
   if(r.top>=safe.top+263)continue;
   if(r.right<=width/2)left=max(left,r.right+7);
   else if(r.left>=width/2)right=min(right,r.left-7)
  }
  const w=min(494,right-left);
  card.classList.toggle('narrow',w<400||height<350);
  Object.assign(card.style,{left:clamp((width-w)/2,left,right-w)+'px',top:safe.top+'px',width:w+'px'})
 }
 const aliases={'左 Shift':'ShiftLeft','左 Ctrl':'ControlLeft','空白鍵':'Space'};
 function keyCode(name){return aliases[name]||name}
 function keyboardMap(){
  const keys=new Set([...copy.querySelectorAll('kbd')].map(el=>keyCode(el.textContent)));
  // 取實際鍵盤的字母區與方向鍵區，略去本教學沒有用到的功能列及數字鍵盤。
  const group=row=>'<div>'+row.split(' ').map(k=>{
   const [name,size]=k.split(':');
   if(name.startsWith('_')||!name)return '<i></i>';
   const label={ShiftLeft:'Shift',ControlLeft:'Ctrl',Space:'空白鍵'}[name]||name;
   return '<b style="flex:'+ (size||1)+'"'+(keys.has(name)?' data-key="'+name+'"':'')+'>'+(keys.has(name)||name.length===1?label:'')+'</b>'
  }).join('')+'</div>';
  return keyLayout.slice(2).map(([letters,arrows])=>group(letters)+group(arrows)).join('')
 }
 function lessonLine(line){
  return touchRide?touchLessonMarkup(line):keysIn(line)
 }
 function display(symbol,title,text,total){
  stopDemo?.();stopDemo=null;
  const missed=lesson&&!reviewing&&record.station.entry==='missed';
  $('introLabel').textContent=task?'新手出發準備':!lesson?'車庫導覽':reviewing?'重看示範':missed?(index===2?'錯過錐門 · 再試一次':'未完成 · 再試一次'):
   record.station.entry==='passed'?'✓ 上一項完成　·　動作示範':'動作示範';
  $('introNumber').textContent=pad(index+1)+' / '+pad(total);
  $('introSteps').innerHTML=Array.from({length:total},(_,i)=>'<i class="'+(i===index?'now':i<index?'past':'')+'"></i>').join('');
  $('introIcon').innerHTML=icon(symbol);
  $('introTitle').textContent=title;
  $('introText').innerHTML=!lesson?keysIn(text):'<ol>'+text.map(line=>'<li>'+lessonLine(line)+'</li>').join('')+'</ol>';
  $('lessonDiagram').hidden=!lesson;
  const note=$('lessonResumeNote');
  const choices=$('liftMethods');
  choices.hidden=!lesson||index!==9;
  if(!choices.hidden){
   choices.replaceChildren(...liftMethods.map((name,method)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=name;
    button.setAttribute('aria-pressed',String(method===liftChoice()));
    button.onclick=()=>{
     record.station.method=method;
     display(symbol,title,lessonBriefing(index),total)
    };
    return button
   }))
  }
  const reminder=lesson&&!reviewing?(index===8?'左彎換左腿。內腳能幫助平衡，無須等到撐地。':
   index===9?liftNote():
   index===6?'讓腿吸收顛簸，減少上身晃動。':
   index?lessonItems[index][2]+' 檔行進中接手':'從空檔熄火開始'):'';
  note.textContent=reminder;
  note.hidden=!reminder;
  $('introBack').hidden=task?true:lesson?!reviewing&&!missed:!index;
  $('introBack').textContent=!lesson?'上一步':reviewing?'重練本項':record.drill||index===total-1?'查看成果':'下一項';
  const finalStep=index===total-1;
  $('introSkip').hidden=lesson||!task&&finalStep;
  $('introSkip').textContent=task?'跳過':'略過導覽';
  $('introPreference').hidden=lesson||!!task||!finalStep;
  $('introNotice').hidden=true;
  next.hidden=!!task&&task!=='wardrobe';
  next.innerHTML=(task?'沿用這套':lesson?(reviewing?'繼續練習':missed?'再試一次':'開始練習'):finalStep?'帶我出發':'下一步')+icon('right');
  outfitChanged();
  dialog.classList.toggle('briefing',lesson);
  dialog.classList.toggle('padGuide',lesson&&touchRide);
  $('lessonKeys').innerHTML=lesson&&!touchRide?keyboardMap():'';
  spots.replaceChildren();
  card.classList.remove('narrow');
  if(lesson){card.style.cssText='';delete card.dataset.side}
  if(!dialog.open)dialog.showModal();
  if(lesson)stopDemo=showPracticeDemo(index,position);
  position();card.scrollTop=copy.scrollTop=0;if(!task)next.focus({preventScroll:true});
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
 function close(resume=true){
  stopDemo?.();stopDemo=null;
  dialog.close();
  setTask(null);
  // 某些瀏覽器要到下一幀才移出焦點，避免快速連按時下一鍵仍送到已關閉的按鈕。
  if(dialog.contains(document.activeElement))document.activeElement.blur();
  if(lesson&&resume){
   record.station.entry='riding';
   resumeFromPause(false)
  }
 }
 function forward(){
  if(task){
   if(task==='wardrobe'&&$('kitApply').disabled&&!$('wardrobe').inert)did(task);
   return
  }
  if(lesson)close();
  else if(index===tour.length-1){close();guide(0)}
  else step(index+1)
 }
 function briefing(replay=false){
  if(!plan.lesson||mode!=='pause'||dialog.open||check>=plan.targets.length||p.finishShot)return;
  reviewing=replay;lesson=true;index=check;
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
 $('introBack').onclick=()=>{
  if(!lesson)return step(index-1);
  close(false);
  if(reviewing){
   delete record.practice[lessonItems[index][1]];
   startPractice(index,'retry')
  }else skipMissedPractice()
 };
 next.onclick=forward;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>{
  if(!dialog.open)return;
  e.stopPropagation();
  if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault();
  if(lesson&&e.code==='KeyI'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();close()}
  if(!lesson&&!task&&!e.repeat&&!e.altKey&&!e.metaKey){
   if(e.key==='ArrowRight'){e.preventDefault();forward()}
   if(e.key==='ArrowLeft'&&index){e.preventDefault();step(index-1)}
  }
 };
 window.addEventListener('resize',position);
 $('routeScroll').addEventListener('scroll',()=>{if(task==='lessonRoute')position()});
 $('kitPanel').addEventListener('scroll',()=>{if(task==='kitBack')position()});
 const layout=new ResizeObserver(position);
 layout.observe(bounds);
 // Safari 工具列和安全區可能晚於 resize 更新，追蹤當前按鈕的最終尺寸。
 for(const id of ['routeSelect','routePane','kitStage','kitPanel','kitRack','start'])layout.observe($(id));
 return {onEntry,briefing,replay,review,did,outfitChanged}
})();
