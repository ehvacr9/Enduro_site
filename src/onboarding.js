// 新手導覽只在玩家明確勾選時停用。關卡提示的進度只屬於當趟教學。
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
 // 只有從入口選擇開始才會串起三階段。單獨選新手路線仍可自由練習。
 let phase='';
 const assistance=[
  ['pov','camera','切換視角',touchRide?'相機鍵切換視角。第一人稱放手回正，第三人稱可繞車、雙指縮放。':'[V] 切換視角。第一人稱拖曳後放開回正，第三人稱可繞車、滾輪縮放。'],
  [touchRide?'miniOpen':'mapbox','map','小地圖',touchRide?'點小地圖會暫停騎乘並展開地圖。單指拖曳，雙指縮放。':'[M] 展開地圖並暫停騎乘。滾輪縮放，[H] 切換朝向。'],
  ['rideFly','fly','3D 飛行',touchRide?'紙飛機鍵讓你從空中找路。返回時，車仍停在原地。':'[F] 從空中探路，再按一次就能回到原處接著騎。'],
  ['rideKeys','keys','操作說明',touchRide?'鍵盤圖示會打開操作說明。可分頁查找換檔、平衡與救援。':'[K] 打開操作說明。選取鍵盤上的彩色按鍵，就能查看用法。'],
  ['pause','pause','暫停選單',touchRide?'想調整轉向手感？暫停後可重新校正陀螺儀、調整靈敏度。':'[Esc] 暫停騎乘。可查看個人設定，準備好再繼續。']
 ];
 const lobby=[
  ['list','rotate','選擇車款',touchRide?'點下方換車。單指旋轉，雙指縮放。':'點選車款或按 [←] [→] 換車。拖曳旋轉，滾輪縮放。'],
  ['soundTools','play','看儀表、聽聲浪','查看儀表、避震和燈號，也能試聽引擎聲與喇叭。'],
  ['kitOpen','outfit','穿裝備','點「穿裝備」進去看看。導覽結束後就能自由試穿。'],
  ['kitRack','outfit','下方九個裝備部位可以分別搭配',''],
  ['kitPanel','outfit','右側可選款式與配色，儲存後套用',''],
  ['kitBack','outfit','點「去越野」回車庫繼續導覽',''],
  ['wash','wash','去洗車','點「去洗車」參觀洗車間。導覽會保留車況與進度。'],
  ['washFlow','wash','清洗流程會隨髒污程度調整',''],
  ['washOil','wash','上油潤滑，看車上的「＋」位置',''],
  ['washRust','wash','防鏽保養，保護外露金屬',''],
  ['washExit','wash','點「去越野」回車庫繼續導覽',''],
  ['tools','keys','車庫工具列','選天氣、看收藏和排名。到「個人設定」改名或同步紀錄。'],
  ['launch','flag','選好路線就出發','自己騎，或加入線上房間。']
 ];
 const preparation=[
  ['routeSelect','map','選擇練習路線','點橘框裡的路線縮圖。'],
  ['lessonRoute','map','點「新手教學」','沿停車場外的柏油環線練習。'],
  ['lockRoute','lock','鎖定柏油環線','點下方「確認路線」回車庫。'],
  ['start','flag','開始第一關','點「開始騎乘」，先看起步示範。']
 ];
 const previewSteps=new Set(['kitRack','kitPanel','washFlow','washOil','washRust']);
 const inWash=id=>id==='washFlow'||id==='washOil'||id==='washRust'||id==='washExit';
 const inFitting=id=>id==='kitRack'||id==='kitPanel'||id==='kitBack';
 const insideRoom=id=>inFitting(id)||inWash(id);
 let index=0,lesson=false,reviewing=false,stopDemo,task;
 const locked=[];
 function setTask(id){
  for(const el of locked)el.inert=false;
  locked.length=0;
  // 試穿間淡入前預留提示列，直到離場都保持同一個人偶視角。
  const fitting=inFitting(id),reserve=fitting||id==='kitOpen';
  dialog.classList.toggle('roomGuide',insideRoom(id));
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
 function pages(){return phase==='prepare'?preparation:phase==='assist'?assistance:lobby}
 function step(i){
  index=i;
  const rows=pages(),[id,...content]=rows[i];
  // 試穿間和洗車間只有進出時能點擊指定按鈕，其餘步驟只開放導覽翻頁。
  const guided=phase==='prepare'||id==='kitOpen'||id==='wash'||insideRoom(id);
  if(dialog.open&&guided!==!!task)dialog.close();
  setTask(guided?id:null);
  if(!guided)return display(...content,rows.length);
  if(inWash(id))washBay.preview(id);
  const target=$(id);
  for(let node=target;node.parentElement!==document.body;node=node.parentElement){
   for(const sibling of node.parentElement.children)if(sibling!==node)lock(sibling)
  }
  const preview=previewSteps.has(id);
  if(preview)lock(target);
  if(!dialog.open)dialog.show();
  display(...content,rows.length);
  (preview?next:target).focus({preventScroll:true})
 }
 function did(id){
  if(task!==id)return;
  if(id==='start'){
   close();phase='core';$('home').hidden=true
  }
  else step(index+1)
 }
 // inert 限制鍵盤焦點和觸控。再檢查合成 click，避免連點或捷徑啟動別的功能。
 window.addEventListener('click',e=>{
  if(!task||card.contains(e.target))return;
  if(!$(task).contains(e.target)||e.target.closest('[inert]')){
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true);
 const keysIn=text=>text.replace(/\[([^\]]+)\]/g,'<kbd>$1</kbd>');
 // 使用與觸控相同的遊戲座標，直握強制橫向時也能避開瀏海與手勢區。
 const bounds=$('introBounds'),copy=$('introCopy'),spots=$('lessonSpots');
 bindTurnedScroll(copy);
 // 先找場景旁可留給導覽的區域。用實際面板邊界，避免卡片跨入道路、車身或地圖。
 function dock(local,safe,id,focus){
  const gap=8;
  let x1,x2,y1,y2,area;
  if(phase==='assist'){
   const bar=local($('timebox')),pov=local($('pov'));
   area='ride';
   x2=min(safe.right,bar.right);
   x1=max(safe.left,x2-clamp(safe.width*.32,202,354));
   y1=max(safe.top,bar.bottom+gap);
   y2=touchRide?safe.bottom:min(safe.bottom,pov.top-gap)
  }else if(id==='lessonRoute'||id==='lockRoute'){
   const choice=local($('lessonRoute')),confirm=local($('lockRoute'));
   area='route';
   x1=max(safe.left,confirm.left);x2=min(safe.right,confirm.right);
   y1=max(safe.top,choice.bottom+gap+4);y2=min(safe.bottom,confirm.top-gap-4)
  }else{
   const spec=local($('spec')),launch=local($('launch')),tools=local($('tools'));
   area='garage';
   x1=max(safe.left,spec.left,spec.right-400);x2=min(safe.right,spec.right);
   y1=max(safe.top,tools.bottom+gap);
   y2=min(safe.bottom,launch.top-gap)
  }
  const w=x2-x1,h=y2-y1;
  if(w<184||h<90||x1<focus.right&&x2>focus.left&&y1<focus.bottom&&y2>focus.top)return false;
  card.dataset.dock=area;
  card.classList.toggle('compact',h<255||w<330||touchRide);
  card.classList.toggle('short',h<191);
  card.style.cssText='width:'+w+'px;left:'+x1+'px;--room:'+h+'px;max-height:var(--room)';
  // 騎乘提示靠工具列對齊，車庫提示在規格欄置中。翻頁時維持按鈕高度。
  card.style.top=(area==='ride'?y1:y1+max(0,(h-card.offsetHeight)/2))+'px';
  return true
 }
 function position(){
  if(!dialog.open)return;
  delete card.dataset.dock;
  card.classList.remove('compact','short');
  const origin=gameRect(dialog);
  function local(el){
   const r=gameRect(el);
   return {left:r.left-origin.left,right:r.right-origin.left,top:r.top-origin.top,bottom:r.bottom-origin.top,width:r.width,height:r.height}
  }
  const safe=local(bounds);
  if(phase==='welcome'){
   const w=min(safe.width,482);
   card.style.cssText='width:'+w+'px;max-height:'+safe.height+'px';
   card.style.left=safe.left+(safe.width-w)/2+'px';
   card.style.top=safe.top+(safe.height-card.offsetHeight)/2+'px';
   return
  }
  if(lesson){
   if(touchRide)placeLesson(safe);
   else{
    const keys=new Set([...copy.querySelectorAll('.demoNow kbd')].map(el=>keyCode(el.textContent)));
    for(const key of $('lessonKeys').querySelectorAll('[data-key]'))key.classList.toggle('lit',keys.has(key.dataset.key))
   }
   return
  }
  if(task==='kitBack')$('kitPanel').scrollTop=$('kitPanel').scrollHeight;
  const id=task||pages()[index][0],targets=[...$(id).querySelectorAll('button')];
  // 電腦版的 M 鍵提示定位在地圖按鈕外，連同上方的朝向按鈕一起標示。
  const whole=id==='list'||id==='mapbox'||id==='kitPanel';
  const visible=(targets.length&&!whole?targets:[$(id)]).map(local).filter(r=>r.width&&r.height);
  const W=dialog.clientWidth,H=dialog.clientHeight;
  const left=max(2,min(...visible.map(r=>r.left))-4),top=max(2,min(...visible.map(r=>r.top))-4);
  const right=min(W-2,max(...visible.map(r=>r.right))+4),bottom=min(H-2,max(...visible.map(r=>r.bottom))+4);
  spot.hidden=!visible.length;
  if(visible.length)Object.assign(spot.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
  if(insideRoom(task)){
   const stage=local($(inWash(task)?'drag':'kitStage')),x=max(safe.left,stage.left+6);
   delete card.dataset.side;
   card.style.cssText='top:'+safe.top+'px;left:'+x+'px;width:'+(min(stage.right-6,safe.right)-x)+'px';
   return
  }
  delete card.dataset.side;
  if(visible.length&&dock(local,safe,id,{left,top,right,bottom}))return;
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
  const welcome=phase==='welcome';
  dialog.dataset.phase=phase;
  const missed=lesson&&!reviewing&&record.station.entry==='missed';
  const stage=phase==='assist'?'02　輔助與視角':phase==='lobby'?'03　周邊系統':'01　核心騎乘';
  $('introLabel').textContent=welcome?'光華坑林道　／　新手導覽':!lesson?stage:reviewing?'重看示範':missed?(index===2?'錯過錐門 · 再試一次':'未完成 · 再試一次'):
   phase==='core'?stage:record.station.entry==='passed'?'✓ 上一項完成　·　動作示範':'動作示範';
  $('introNumber').textContent=welcome?'':pad(index+1)+' / '+pad(total);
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
  $('introBack').hidden=lesson?!reviewing&&(!missed||phase==='core'):!!task||!index;
  $('introBack').textContent=!lesson?'上一步':reviewing?'重練本項':record.drill||index===total-1?'查看成果':'下一項';
  const finalStep=index===total-1;
  $('introSkip').hidden=!welcome;
  $('introPreference').hidden=phase!=='lobby'||!finalStep;
  $('introNotice').hidden=true;
  next.hidden=!!task&&!previewSteps.has(task);
  next.innerHTML=(welcome?'開始導覽':lesson?(reviewing?'繼續練習':missed?'再試一次':'開始練習'):
   !finalStep?'下一步':phase==='assist'?'查看成果':'完成導覽')+icon('right');
  dialog.classList.toggle('briefing',lesson);
  dialog.classList.toggle('padGuide',lesson&&touchRide);
  $('lessonKeys').innerHTML=lesson&&!touchRide?keyboardMap():'';
  spots.replaceChildren();
  card.classList.remove('narrow');
  if(lesson||welcome){card.style.cssText='';delete card.dataset.side;spot.hidden=true}
  if(!dialog.open)dialog.showModal();
  if(lesson)stopDemo=showPracticeDemo(index,position);
  position();card.scrollTop=copy.scrollTop=0;if(!task)next.focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('introCopy').animate([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:160})
  }
 }
 function openGarage(){
  if(mode!=='garage'||washBay.active||dialog.open)return;
  leaveGaragePreview();lesson=false;phase='welcome';index=0;
  optOut.checked=hiddenOnEntry();
  display('flag','要開始新手導覽嗎？',
   '<ol><li><b>核心騎乘</b>選擇新手教學，完成柏油環線 12 關</li>'+
   '<li><b>輔助與視角</b>看圖認識視角、地圖與飛行</li>'+
   '<li><b>周邊系統</b>回車庫看車、認識穿裝備與洗車</li></ol>'+
   '<p>開始後可暫停或重練，無法中途略過。</p>',0)
 }
 function onEntry(){
  if(!hiddenOnEntry())openGarage()
 }
 function afterRide(){
  if(phase!=='core')return false;
  phase='assist';lesson=false;$('home').hidden=false;
  step(0);
  return true
 }
 function onGarage(){
  if(phase!=='report')return;
  phase='lobby';lesson=false;step(0)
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
  if(phase==='welcome'){
   close();phase='prepare';step(0);return
  }
  if(task&&!previewSteps.has(task))return;
  if(lesson)return close();
  if(index<pages().length-1)return step(index+1);
  close();
  if(phase==='assist'){
   phase='report';showLessonReport()
  }else phase=''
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
 function skipWelcome(){
  if(phase==='welcome'){close();phase=''}
 }
 $('introSkip').onclick=skipWelcome;
 $('introBack').onclick=()=>{
  if($('introBack').hidden)return;
  if(!lesson){
   // 回看時先回到該房間入口，避免在車庫指向房間內的按鈕。
   let previous=index-1;
   while(previous>0&&insideRoom(pages()[previous][0]))previous--;
   return step(previous)
  }
  close(false);
  if(reviewing){
   delete record.practice[lessonItems[index][1]];
   startPractice(index,'retry')
  }else skipMissedPractice()
 };
 next.onclick=forward;
 dialog.oncancel=e=>{
  e.preventDefault();
  if(lesson&&!phase)close();
  else skipWelcome()
 };
 dialog.onkeydown=e=>{
  if(!dialog.open)return;
  e.stopPropagation();
  if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault();
  if(lesson&&e.code==='KeyI'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();close()}
  if(!lesson&&(phase==='assist'||phase==='lobby')&&!e.repeat&&!e.altKey&&!e.metaKey){
   if(e.key==='ArrowRight'){e.preventDefault();forward()}
   if(e.key==='ArrowLeft'&&index){e.preventDefault();$('introBack').click()}
  }
 };
 window.addEventListener('resize',position);
 $('routeScroll').addEventListener('scroll',()=>{if(task==='lessonRoute')position()});
 $('kitPanel').addEventListener('scroll',()=>{if(task==='kitBack')position()});
 const layout=new ResizeObserver(position);
 layout.observe(bounds);
 // Safari 工具列和安全區可能晚於 resize 更新，追蹤當前按鈕的最終尺寸。
 for(const id of ['routeSelect','routePane','kitStage','kitPanel','kitRack','washStation','washFlow','washExit','start','spec','tools','timebox','pov','mapbox'])layout.observe($(id));
 return {onEntry,briefing,replay,review,did,afterRide,onGarage,
  get inCore(){return phase==='core'},get returning(){return phase==='report'}}
})();
