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
 // 完整環線結算後銜接車庫導覽。單段重練保留原有的返回狀態。
 let phase='';
 const tips=[
  ['list','rotate','挑一台喜歡的車',touchRide?'左右滑動下方車列，點一下就能換車。':'點下方的車款，或按 [←] [→] 換車。'],
  ['cockpit','camera','換個角度看看',touchRide?'點「看儀表」坐上車，再點「看全車」回來。':'點「看儀表」或按 [V] 切換全車與儀表視角。'],
 ];
 // 完騎後先讓玩家體驗換車與視角，再與操作說明共用後續的實景導覽。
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
  ['routeSelect','map','選擇騎乘路線','點「路線鎖定」進入地圖，看看有哪些路線。'],
  ['launch','flag','選好路線就出發','自己騎，或加入線上房間。']
 ];
 // 第 13 步在同一頁內導入地圖、介紹選路，再由玩家按原按鈕離開。
 const routeVisit=[
  ['routeScroll','map','左側選路線，右側看路線走向',''],
  ['lockRoute','map','點「確認路線」回車庫，保留原選擇','']
 ];
 const inPlanner=id=>id==='routeScroll'||id==='lockRoute';
 const previewSteps=new Set(['routeScroll','kitRack','kitPanel','washFlow','washOil','washRust']);
 const inWash=id=>id==='washFlow'||id==='washOil'||id==='washRust'||id==='washExit';
 const inFitting=id=>id==='kitRack'||id==='kitPanel'||id==='kitBack';
 const insideRoom=id=>inFitting(id)||inWash(id)||inPlanner(id);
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
 function pages(){return phase==='tips'?tips:lobby}
 function step(i,visit){
  index=i;
  const rows=pages(),[id,...content]=visit??rows[i];
  // 試穿間、洗車間和選路地圖只有進出時能點擊指定按鈕，其餘步驟只開放導覽翻頁。
  const guided=id==='routeSelect'||id==='kitOpen'||id==='wash'||insideRoom(id);
  if(dialog.open&&guided!==!!task)dialog.close();
  setTask(guided?id:null);
  if(phase==='tips'){
   // 只開放這一頁介紹的車列或儀表。觸碰背景與瀏海邊緣都不會結束提示。
   const target=$(id);
   for(let node=target;node.parentElement!==document.body;node=node.parentElement){
    for(const other of node.parentElement.children)if(other!==node)lock(other)
   }
  }
  if(!guided)return display(...content,phase==='tips'?lobby.length:rows.length);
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
  if(id!==task)return;
  if(id==='routeSelect')step(index,routeVisit[0]);else step(index+1)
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
 function dock(local,safe,focus){
  const spec=local($('spec')),launch=local($('launch')),tools=local($('tools'));
  const x1=max(safe.left,spec.left,spec.right-400),x2=min(safe.right,spec.right);
  const y1=max(safe.top,tools.bottom+8),y2=min(safe.bottom,launch.top-8);
  const w=x2-x1,h=y2-y1;
  if(w<184||h<90||x1<focus.right&&x2>focus.left&&y1<focus.bottom&&y2>focus.top)return false;
  card.dataset.dock='garage';
  card.classList.toggle('compact',h<255||w<330||touchRide);
  card.classList.toggle('short',h<191);
  card.style.cssText='width:'+w+'px;left:'+x1+'px;--room:'+h+'px;max-height:var(--room)';
  card.style.top=(y1+max(0,(h-card.offsetHeight)/2))+'px';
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
   const w=min(safe.width,424);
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
  const whole=id==='list'||id==='kitPanel'||id==='routeScroll';
  const visible=(targets.length&&!whole?targets:[$(id)]).map(local).filter(r=>r.width&&r.height);
  const W=dialog.clientWidth,H=dialog.clientHeight;
  const left=max(2,min(...visible.map(r=>r.left))-4),top=max(2,min(...visible.map(r=>r.top))-4);
  const right=min(W-2,max(...visible.map(r=>r.right))+4),bottom=min(H-2,max(...visible.map(r=>r.bottom))+4);
  spot.hidden=!visible.length;
  if(visible.length)Object.assign(spot.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
  if(insideRoom(task)){
   const stage=local($(inPlanner(task)?'boardMap':inWash(task)?'drag':'kitStage')),x=max(safe.left,stage.left+6);
   delete card.dataset.side;
   card.style.cssText='top:'+safe.top+'px;left:'+x+'px;width:'+(min(stage.right-6,safe.right)-x)+'px';
   return
  }
  delete card.dataset.side;
  if(visible.length&&dock(local,safe,{left,top,right,bottom}))return;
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
  const quick=phase==='tips';
  $('introLabel').textContent=welcome?'光華坑林道　／　柏油環線':lesson?(reviewing?'動作示範':'開始練習'):quick?'回到車庫':'車庫導覽';
  $('introNumber').textContent=welcome||quick||phase==='core'?'':pad(index+1)+' / '+pad(total);
  $('introSteps').innerHTML=Array.from({length:phase==='core'?0:total},(_,i)=>'<i class="'+(i===index?'now':i<index?'past':'')+'"></i>').join('');
  $('introIcon').innerHTML=icon(symbol);
  $('introTitle').textContent=lesson&&index===9?liftMethods[liftChoice()]:title;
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
  const reminder=lesson&&(!reviewing||index===9)?(index===legLesson?'沿 8 字箭頭先右後左，長按彎內腳，回正收腿。':
   index===9?liftNote():
   index===standLesson?'讓腿吸收顛簸，減少上身晃動。':
   index?lessonItems[index][2]+' 檔行進中接手':'沿箭頭騎一圈，動作可以邊騎邊試。'):'';
  note.textContent=reminder;
  note.hidden=!reminder;
  $('introBack').hidden=lesson||!!task||!index;
  $('introBack').textContent='上一步';
  const finalStep=!quick&&index===total-1;
  $('introSkip').hidden=!welcome;
  $('introDismiss').hidden=!quick;
  $('introPreference').hidden=!(quick||phase==='lobby')||!finalStep;
  $('introNotice').hidden=true;
  next.hidden=!!task&&!previewSteps.has(task);
  next.innerHTML=(welcome?'開始騎乘':lesson?(reviewing?'繼續練習':'開始練習'):
   !finalStep?'下一步':'完成導覽')+icon('right');
  dialog.classList.toggle('briefing',lesson);
  dialog.classList.toggle('padGuide',lesson&&touchRide);
  $('lessonKeys').innerHTML=lesson&&!touchRide?keyboardMap():'';
  spots.replaceChildren();
  card.classList.remove('narrow');
  if(lesson||welcome){card.style.cssText='';delete card.dataset.side;spot.hidden=true}
  if(!dialog.open){
   if(quick)dialog.show();
   else dialog.showModal()
  }
  if(lesson)stopDemo=showPracticeDemo(index,position,lessonLine);
  position();card.scrollTop=copy.scrollTop=0;if(!task)next.focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('introCopy').animate([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:160})
  }
 }
 function openGarage(tour=false){
  if(mode!=='garage'||washBay.active||dialog.open)return;
  leaveGaragePreview();lesson=false;index=0;
  optOut.checked=hiddenOnEntry();
  phase=tour?'lobby':'welcome';
  if(tour)return step(0);
  display('flag','一起騎一圈吧','跟著綠色箭頭走，慢慢熟悉油門和轉向。',0)
 }
 function onEntry(){
  if(!hiddenOnEntry())openGarage()
 }
 function afterRide(){
  if(phase!=='core'){
   if(!record.drill&&!hiddenOnEntry())phase='report';
   return false
  }
  phase='report';lesson=false;
  showBox('完成一圈了！','<div id="lapWelcome"><p>回車庫看看，挑一台下次想騎的車。</p>'+
   '<button id="viewPractice">查看練習成果 '+icon('right')+'</button></div>','回到車庫',garageMode);
  $('viewPractice').onclick=showLessonReport;
  $('close').onclick=garageMode;
  return true
 }
 function onGarage(){
  const finished=phase==='report';
  phase='';lesson=false;
  if(finished){
   phase='tips';step(0)
  }
 }
 function close(resume=true){
  stopDemo?.();stopDemo=null;
  dialog.close();
  setTask(null);
  // 某些瀏覽器要到下一幀才移出焦點，避免快速連按時下一鍵仍送到已關閉的按鈕。
  if(dialog.contains(document.activeElement))document.activeElement.blur();
  if(lesson&&resume)resumeFromPause(false)
 }
 function forward(){
  if(phase==='welcome'){
   close();phase='core';
   switchRoute(garageRoutes.indexOf(lessonRoute));
   begin();return
  }
  if(task&&!previewSteps.has(task))return;
  if(lesson)return close();
  if(task==='routeScroll')return step(index,routeVisit[1]);
  if(index<pages().length-1)return step(index+1);
  if(phase==='tips'){
   close(false);leaveGaragePreview();
   phase='lobby';return step(lobby.findIndex(([id])=>id==='kitOpen'))
  }
  close();phase=''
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
 function replay(tour=false){
  if(mode==='garage'){hideBox();openGarage(tour)}
  else if(mode==='pause'&&plan.lesson){
   $('modal').hidden=true;briefing(true)
  }
 }
 function dismiss(){
  if(phase!=='welcome'&&phase!=='tips')return;
  close();phase=''
 }
 $('introSkip').onclick=$('introDismiss').onclick=dismiss;
 // 只有明確的關閉、完成或 Escape 能結束車庫提示。
 window.addEventListener('keydown',e=>{
  if(phase!=='tips'||!dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss();return}
  if(index===0&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
   e.preventDefault();choose(selected+(['ArrowLeft','KeyA'].includes(e.code)?-1:1))
  }else if(index===1&&e.code==='KeyV'&&!e.repeat){
   e.preventDefault();inspectBars()
  }
 },true);
 $('introBack').onclick=()=>{
  if($('introBack').hidden||lesson)return;
  // 回看時先回到該房間入口，避免在車庫指向房間內的按鈕。
  let previous=index-1;
  while(previous>0&&insideRoom(pages()[previous][0]))previous--;
  step(previous)
 };
 next.onclick=forward;
 dialog.oncancel=e=>{
  e.preventDefault();
  if(lesson)close();
  else dismiss()
 };
 dialog.onkeydown=e=>{
  if(!dialog.open)return;
  e.stopPropagation();
  if(phase==='tips'&&e.key==='Escape'){e.preventDefault();dismiss();return}
  if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault();
  if(lesson&&e.code==='KeyI'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();close()}
  if(!lesson&&phase==='lobby'&&!e.repeat&&!e.altKey&&!e.metaKey){
   if(e.key==='ArrowRight'){e.preventDefault();forward()}
   if(e.key==='ArrowLeft'&&index){e.preventDefault();$('introBack').click()}
  }
 };
 window.addEventListener('resize',position);
 $('kitPanel').addEventListener('scroll',()=>{if(task==='kitBack')position()});
 const layout=new ResizeObserver(position);
 layout.observe(bounds);
 // Safari 工具列和安全區可能晚於 resize 更新，追蹤當前按鈕的最終尺寸。
 for(const id of ['list','cockpit','routeSelect','routeScroll','lockRoute','boardMap','prepTools','kitStage','kitPanel','kitRack','washStation','washFlow','washExit','launch','spec','tools'])layout.observe($(id));
 return {onEntry,briefing,replay,review,did,afterRide,onGarage,
  get inCore(){return phase==='core'},get previewRoute(){return inPlanner(task)}}
})();
