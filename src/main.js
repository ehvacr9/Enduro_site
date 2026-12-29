let hudTimer=0,guideMarkup='',shownGear,shownStall;
function hudText(id,value){
 const element=$(id),text=String(value);
 if(element.textContent!==text)element.textContent=text
}
function hudHidden(id,hidden){
 const item=$(id);
 if(item.hidden!==hidden)item.hidden=hidden
}
function hud(t){
 trailTraffic.talkHUD();
 if(notice>0){notice-=t;if(notice<=0)paintNotice('')}
 // 集中重繪儀表與地圖，讓瀏覽器在兩次讀值間沿用已畫好的面板。換檔立即顯示。
 const gear=p.neutral?'N':p.gear;
 hudTimer-=t;
 if(t&&hudTimer>0&&gear===shownGear&&p.stalled===shownStall)return;
 shownStall=p.stalled;
 const refresh=secondaryPeriod(50,3,80)*.001;
 hudTimer=(gear!==shownGear||!t) ? refresh :max(0,hudTimer+refresh);shownGear=gear;
 if(!plan.free&&!plan.lesson)hudText('clock',format(elapsed));
 if(!atlasState.open&&mode==='ride')updateMini(performance.now());
 const reading=dialSample();
 hudText('km',reading.km);hudText('gear',reading.gear);
 hudText('rpm',reading.rpm);$('rpmbar').style.transform='scaleX('+clamp(reading.rpm/b.rev)+')';
 if(touchRide)ridePad.refresh();
 if(notice>0&&noticeReader)paintNotice(noticeReader());
 const driving=!!p.pilot;
 if($('pilot').getAttribute('aria-pressed')!==String(driving))$('pilot').setAttribute('aria-pressed',String(driving));
 const pilotTitle=driving?'關閉自動駕駛 (U)':'自動駕駛 (U) · 本輪不列入排名';
 if($('pilot').title!==pilotTitle)$('pilot').title=pilotTitle;
 hudText('eligibility',plan.free||record.assisted||record.offline?'不計排名':'');
 const sector=p.surface===0?sectionAt(p.s):null;
 let s=segment(p.s),slope=round(Math.tan(p.roadPitch)*100),speed=reading.km;
 hudText('segment',p.distance>width(p.s)+.6?'林間草坡':fieldName(p.s));
 const gap=touchRide?'\u2002':'　';
 hudText('road',(p.woodTime>0?p.woodName:p.brush>.37?'草叢':sector?.name||surfaceData[p.surface][0])+gap+(slope>0?'+':'')+slope+'%'+gap+(p.recovery?'救援中':p.fall?'倒車':p.air?'騰空':p.ignitionPending?(p.clutch>.2?'離合器'+gap+'待發動':'待發動'):p.cranking?'發動中':p.stalled?'熄火':p.lift>.12?p.liftKind:p.bal<-.22?'前傾':p.bal>.22?'後傾':p.clutch>.2?'離合器':p.stand>.55?'站立':p.neutral?'空檔':''));
 let bend=plan.free||!p.nav||p.nav.rejoin||p.nav.dist>5?0:delta(along(p.nav.metres+clamp(abs(p.v)*1.8,12,31)).heading-along(p.nav.metres+4).heading);
 if(speed>29&&abs(bend)>.53&&notice<=0&&p.v>0)tell(bend>0?'右彎　收油減速  →':'←  左彎　收油減速',.8);
 modeHUD();navHUD();
 $('hud').classList.toggle('helmet',helmetActive());
 $('hud').classList.toggle('still',!started||p.stalled||p.neutral);
 $('hud').classList.toggle('fallen',!!p.fall||!!p.backTime);
 hudText('camLabel',helmetActive()?'第一人稱':'第三人稱');
 const w=p.walk,leg=abs(p.leg)>.08;
 const blockedPush=w.locked>=pushDelay;
 if(p.restartNotice){
  if(!p.stalled||p.recovery||p.fall||p.pilot)p.restartNotice=false;
  else if(!w.hold&&!w.locked&&!keys.ArrowDown){
   p.restartNotice=false;
   tell(stallHint,plan.lesson?1.6:3.5)
  }
 }
 // 退車時以當下的操作提示為主，避免舊的發動提示蓋住手機下方的腳步狀態。
 if(notice>0&&(blockedPush||w.hold)&&!w.blocked&&!w.atEdge&&!p.pilot&&!p.cranking){
  paintNotice('')
 }
 hudHidden('walkLab',!w.hold&&!leg&&!blockedPush);
 if(blockedPush){
  $('prints').className='';
  hudText('walkLabel',touchRide?'後退需按住離合器底部':'後退需按住空白鍵拉離合器')
 }else if(w.hold){
  $('prints').className=w.active&&!w.blocked&&!w.atEdge?(w.phase%1<.5?'left':'right'):'';
  hudText('walkLabel',w.atEdge?'林區邊界　向前騎離':w.blocked?(touchRide?'後輪受阻　點「救援」':'後輪受阻　R 救援'):w.active?(helmetActive()?'回看後方　蹬地後退':'蹬地後退　鬆開即停'):'雙腳落地　按住後退')
 }else if(leg){
  $('prints').className=p.leg<0?'left':'right';
  const side=p.leg<0?'左':'右',balance=legBalance();
  hudText('walkLabel',p.retractLeg?side+'腿收回':p.dab?.load>0?side+'腳撐地':p.dabFlash?side+'腳已點地':
   balance>balanceThreshold?side+'腿平衡':balance< -balanceThreshold&&!p.skidFoot?side+'腿在彎外，收腿':side+'腿前伸')
 }
 hudHidden('recovery',!p.recovery);
 if(p.recovery){
  const t=p.recovery.age;
  hudText('recoveryStage',t<2.44?'吊起車輛':t<5.05?'移回路線':t<6.38?'緩降中':'落地回穩');
  hudText('recoveryTime',(recoverySeconds-t).toFixed(1)+' s');
  $('recovery').style.setProperty('--progress',t/recoverySeconds)
 }
 if(started&&notice<=0&&!p.backTime&&!p.fall&&!p.recovery){
  warnLog();
  if(notice<=0&&p.risk>.34&&!p.fall){
   const side=legTurnSide();
   tell(!leg&&side&&p.v<6&&abs(p.lean)>.17?(side<0?'A 左腳支撐':'D 右腳支撐'):'車身失穩　收油、回正',.72)
  }
 }
 const guide=p.pilot?'自動駕駛　<kbd>U</kbd> 關閉':p.ignitionPending?'空檔　<kbd>E</kbd> 發動引擎':p.cranking?'發動中…':p.stalled?restartHint().replace(/空白鍵|左 Ctrl|\bE\b/g,key=>'<kbd>'+(key==='空白鍵'?'Space':key)+'</kbd>'):p.neutral?'空檔　<kbd>Space</kbd> + <kbd>左 Shift</kbd> 入一檔　<kbd>↑</kbd> 油門':'<kbd>Space</kbd> 離合器　<kbd>左 Shift</kbd> 升檔　<kbd>左 Ctrl</kbd> 降檔';
 if(guide!==guideMarkup){$('guide').innerHTML=guide;guideMarkup=guide}

}
// 所有連續騎乘動作都按事件時間在固定步讀入，選單、救援和視角按鍵仍立即生效。
const steeringKeys=new Set(['KeyA','KeyD','ArrowLeft','ArrowRight','KeyW','KeyS','ArrowUp','ArrowDown','ShiftLeft','ControlLeft','KeyE','Space']);
const steeringEvents=[],heldAt=new Map();
function inputTime(timeStamp){
 const now=performance.now();
 return Number.isFinite(timeStamp)&&abs(now-timeStamp)<3000?timeStamp:now
}
function recordPadAxis(axis,value,timeStamp,cancelPop=false){
 // 滑桿與檔鍵共用時間軸。低畫格補算多步時，不能把收油後的值套回補油的那幾步。
 let at=max(inputTime(timeStamp),last-accum*1000);
 for(let i=steeringEvents.length-1;i>=0;i--){
  const previous=steeringEvents[i];
  if(previous.axis!==axis)continue;
  at=max(at,previous.at+(axis==='gas'&&value===0&&previous.value?step*1000:0));
  break
 }
 queueSteering({axis,value,at,cancelPop})
}
function recordSteering(e,down){
 let at=inputTime(e.timeStamp);
 if(e.fromPad&&down){
  // iOS 可能在同一影格送來早已結束的短按。從下一個物理步開始，
  // 避免按下與放開被一起消耗，或上一次的延後放開蓋掉新按下。
  at=max(at,last-accum*1000);
  for(let i=steeringEvents.length-1;i>=0;i--){
   const previous=steeringEvents[i];
   if(previous.at<=at)break;
   if(previous.code===e.code){at=previous.at;break}
  }
 }
 if(down)heldAt.set(e.code,at);
 else{
  if(heldAt.has(e.code))at=max(at,heldAt.get(e.code)+step*1000);
  heldAt.delete(e.code)
 }
 queueSteering({at,code:e.code,down,fromPad:e.fromPad,cancelLeg:e.cancelLeg})
}
function queueSteering(e){
 const {at}=e;
 let i=steeringEvents.length;while(i>0&&steeringEvents[i-1].at>at)i--;
 // 同次觸控的指標順序由瀏覽器決定。時間相同時先拉離合，分開按仍依原本時序。
 if(e.fromPad&&e.down&&e.code==='Space'){
  while(i>0){
   const previous=steeringEvents[i-1];
   if(previous.at!==at||(!previous.down&&!previous.axis))break;
   i--
  }
 }
 steeringEvents.splice(i,0,e)
}
function readSteering(at){
 if(touchRide){keys.tilt=tiltSteering.value();keys.balance=tiltSteering.balance()}
 while(steeringEvents.length&&steeringEvents[0].at<=at+1e-6){
  const e=steeringEvents.shift();
  if(e.axis){
   // 按實際放手的時間取消蓄力，避免低幀率時先前的拉桿事件又把蓄力補回。
   if(e.cancelPop)p.heldClutch=p.impulse=0;
   ridePad.sample(e.axis,e.value);continue
  }
  if(e.code==='KeyE'){if(e.down)restartMotor();continue}
  if(e.code==='ShiftLeft'||e.code==='ControlLeft'){
   if(e.down){
    const up=e.code==='ShiftLeft';
    if(e.fromPad)requestPadShift(up);else manualShift(up)
   }
   continue
  }
  if(e.down){
   keys[e.code]=true;
   if(e.code==='Space'&&p.padShift)p.padShift.armed=true;
  }else{
   delete keys[e.code];
   // 依輸入時間取消待定成果，不能把觸控中斷或滑出按鍵當作主動放手。
   if(e.cancelLeg)p.balanceTime=p.practiceLeg=0
  }
 }
 // Physical ↑ is full throttle. Touch uses this step's slider sample.
 if(touchRide&&keys.ArrowUp!==true){
  if(ridePad.gas)keys.ArrowUp=ridePad.gas;else delete keys.ArrowUp
 }
 if(touchRide&&keys.ArrowDown!==true){
  if(ridePad.brake)keys.ArrowDown=ridePad.brake;else delete keys.ArrowDown
 }
}
function clearKeys(){ridePad.clear();rideLook.release();p.balanceTime=p.practiceLeg=p.dabFlash=p.impulse=p.heldClutch=0;p.padShift=p.lessonShift=p.signalKey=null;stopHorn();heldAt.clear();steeringEvents.length=0;for(let k in keys)delete keys[k]}
// 從起跑到完騎使用同一份設定，包含尚未催油、暫停與救援期間。
let runConfig=null;
let countNumber=0,nextBeat=0,resumingLesson=false;
function beginCountdown(resume=false){
 resumingLesson=resume;
 $('countdown').classList.toggle('lessonResume',resume);
 if(resume)$('hud').inert=$('scene').inert=true;
 countNumber=3;nextBeat=0;mode='countdown';soundSet()
}
function showBeat(number){
 const panel=$('countdown'),value=$('countValue');
 panel.hidden=false;
 panel.getAnimations().forEach(a=>a.cancel());
 panel.classList.toggle('go',number===0);
 value.textContent=number||'GO';
 $('startHint').textContent=resumingLesson
  ?(number?'準備繼續騎乘':'繼續騎乘')
  :plan.lesson?'準備開始新手教學':touchRide?(number?'倒數後點「發動」':'點「發動」起步'):(number?'倒數後按 E 發動引擎':'按 E 發動引擎');
 Array.from($('startLamps').children).forEach((lamp,i)=>lamp.classList.toggle('lit',i<4-number));
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  value.animate([{opacity:.35,transform:'translateY(-.12em) scale(1.14)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
  if(!number)panel.animate([{opacity:1,offset:.52},{opacity:0}],{duration:650,fill:'forwards'});
 }
 startCue(number===0)
}
function countStart(time){
 if(document.hidden||time<nextBeat)return;
 if(countNumber>0){
  showBeat(countNumber--);
  const shown=performance.now();
  nextBeat=nextBeat?max(shown+940,nextBeat+1000):shown+1000;
  return
 }
 mode='ride';
 if(publicRoom.active)publicRoom.ready();
 if(resumingLesson){
  $('hud').inert=$('scene').inert=false
 }else{
  if(!plan.lesson)standings.start();
  $('clock').hidden=!!(plan.free||plan.lesson);$('progress').hidden=!!plan.free;$('hud').hidden=false
 }
 soundSet();
 soundTick(rideMotorFrame());
 // 倒數中場景沒有移動，起點已預繪的陰影和後視鏡可以沿用第一個週期。
 if(mirrorOwner===model.instruments)mirrorStamp=time;
 shadowStamp=performance.now();
 hud(0);
 if(!plan.lesson)tell(()=>!p.ignitionPending||p.pilot?'':!touchRide?'按 E 發動引擎':
  ridePad.folded?'點「發動」啟動引擎':'點「發動」起步，或開啟自動駕駛',4);
 // 起點儀表和聲源初始化完成後才一起顯示 GO 和播放提示音。
 showBeat(0);resumingLesson=false;
 last=performance.now();nextBeat=last+650
}
let trafficDetails;
// 同車、同一批場景材質換線時，不再走訪整片林道做兩次編譯準備。
let ridePrograms;
renderer.domElement.addEventListener('webglcontextrestored',()=>{ridePrograms=null});
// 螢幕和線性離屏渲染各有一組材質。使用騎乘時的場景、光源與霧。
function compileRideViews(root){
 const shadow=renderer.shadowMap,{enabled,type}=shadow,target=renderer.getRenderTarget();
 try{
  shadow.enabled=true;shadow.type=T.PCFSoftShadowMap;
  renderer.compile(root,camera,world);
  renderer.setRenderTarget(reflection);
  renderer.compile(root,camera,world)
 }finally{
  renderer.setRenderTarget(target);shadow.enabled=enabled;shadow.type=type
 }
}
// r160 的 compileAsync 會反覆查看材質目前的 program，兩次編譯會覆蓋
// 同一指標。改為檢查實際提交的兩組 program，避免驅動的完成通知永不返回。
// 逾時只停止背景輪詢。真正的起點畫面、陰影和倒影仍需全部預繪。
async function waitForRideShaders(){
 const gl=renderer.getContext();
 if(!renderer.extensions.has('KHR_parallel_shader_compile'))return;
 const pending=new Set(renderer.info.programs);
 let changed=performance.now();
 while(pending.size){
  if(gl.isContextLost())throw Error('繪圖資源已中斷，請重新載入');
  const before=pending.size;
  for(const program of pending)if(!program.program||program.isReady())pending.delete(program);
  if(!pending.size)return;
  if(pending.size!==before)changed=performance.now();
  if(performance.now()-changed>4000)break;
  await new Promise(resolve=>setTimeout(resolve,16))
 }
}
// r160 compileAsync only checks program readiness. Its first uniform lookup
// still queries the driver synchronously. Resolve it behind the loader for
// both the on-screen and linear passes, including the less common bike kits.
async function readyRoomPrograms(){
 if(!publicRoom.active)return;
 const pending=new Set(renderer.info.programs);
 const deadline=performance.now()+1200;
 while(pending.size){
  const start=performance.now();
  for(const program of pending){
   if(!program.program){pending.delete(program);continue}
   if(!program.isReady())continue;
   program.getUniforms();program.getAttributes();
   pending.delete(program);
   if(performance.now()-start>=6)break
  }
  if(performance.now()>=deadline)break;
  if(pending.size)await new Promise(requestAnimationFrame)
 }
}
async function prepareRidePrograms(){
 if(ridePrograms?.bike===model&&ridePrograms.water===liquid&&ridePrograms.details===trafficDetails&&ridePrograms.room===publicRoom.active)return;
 compileRideViews(world);
 renderer.compile(lensWorld,lensCam);
 await waitForRideShaders();
 await readyRoomPrograms();
 ridePrograms={bike:model,water:liquid,details:trafficDetails,room:publicRoom.active}
}
// 在載入畫面送完起點的繪圖指令。只在下一次動畫回呼非阻塞地輪詢，不在騎乘中等待。
async function settleStartView(){
 const gl=renderer.getContext();
 if(!gl.fenceSync)return;
 const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 if(!sync)return;
 const deadline=performance.now()+750;
 try{
  gl.flush();
  do{
   await new Promise(requestAnimationFrame);
   if(gl.clientWaitSync(sync,0,0)!==gl.TIMEOUT_EXPIRED)break
  }while(performance.now()<deadline)
 }finally{gl.deleteSync(sync)}
}
function begin(){
 if(mode!=='garage'&&mode!=='done')return;
 rideDisplay.start();
 leaveGaragePreview();
 // 只在新的一趟重設，救援、暫停和飛行返回時保留 V 切換的視角。
 firstView=true;rideLook.center(true);camReset=true;plume.clear();hideBoundary();
 notice=0;hudHidden('toast',true);
 runConfig=Object.freeze({route:selectedTrail,title:plan.short,weather:wx.id,rainPercent:round(wx.rain*100),weatherText:weatherText(wx),bike:selected});
 mode='loading';rideScale=initialRideScale();mileage=0;previousFlag=-1;clearKeys();startAudio();$('modal').hidden=true;startLoading();
 requestAnimationFrame(()=>requestAnimationFrame(async()=>{
  try{
   model=models[selected];rideParts(model,true);
   await prepare(true);await paintLoading(89,'設定車轍與雨量');record={trace:plan.free||plan.lesson?null:new RideTrace(),assisted:false,splits:[],bestLift:0,bestTime:0,loops:0,coat:coats[selected]};
   treadMemory.clear();clearWeatherTrack();wipeLens();changeSky();renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;elapsed=check=rescues=accum=hudTimer=0;started=false;clearSpray();
   await paintLoading(94,'繪製起點');model.root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});world.add(model.root);resetState(plan.lesson?plan.nodes[0].s:launchS,true);
   if(publicRoom.active)publicRoom.spawn();
   resetTrip();
   $('hud').classList.toggle('training',!!plan.lesson);$('coach').hidden=!plan.lesson;
   if(plan.lesson){
    trailTraffic.clear();
    record.practice={};
    setPracticeArea(0)
   }
   else{
    trailTraffic.startRide(publicRoom.active);
    if(publicRoom.active)await trailTraffic.prepareRoom();
    trafficDetails??=riderDetails(trailTraffic.pool)
   }
   // Warm the actual start view (including shadow shaders) before accepting input.
   $('menu').hidden=$('back').hidden=true;
   resize();view(.01);forecastFrame(0);applyCoat(model,record.coat);
   world.updateMatrixWorld(true);
   await paintLoading(95,'準備光影材質');
   // 螢幕與離屏貼圖使用不同輸出色彩空間。先提交兩組編譯工作，再一起等待。
   if(!lensBuffer)prepareLens();
   // 預設第一人稱會隱藏背號，先上傳貼圖，避免第一次切換追尾視角才建立。
   model.rider.torso.traverse(o=>{if(o.material?.map)renderer.initTexture(o.material.map)});
   // Submit the room shaders for both the screen and offscreen targets.
   // Warming only the lens target can stall the first low flight or chase view.
   const releaseWarmup=publicRoom.active?warmRoomModels():null;
   try{
    await prepareRidePrograms();
    await paintLoading(96,'調整後視鏡與水面倒影');
    reflectTrail(performance.now(),true);reflectBars(performance.now());
    await paintLoading(98,'繪製起點與儀表');
    // A puddle can wet the lens even in clear weather.
    addDroplet();
    try{trafficDetails?.gather();renderRide(0)}
    finally{trafficDetails?.restore()}
   }finally{releaseWarmup?.()}
   if(!wx.rain){wipeLens();renderer.render(world,camera)}
   await settleStartView();
   await paintLoading(100,'起點就緒');
   checkDrawingContext();
   // Recover from browser suspension without blocking a silent start.
   clearTimeout(idleTimer);
   resumeSound();
   washBay.depart();
   $('loader').hidden=true;
   if(touchRide){
    await tiltSteering.enterRide();
    checkDrawingContext()
   }
   if(plan.lesson){
    $('countdown').hidden=$('clock').hidden=true;
    $('progress').hidden=$('hud').hidden=false;
    mode='pause';soundSet();hud(0);updateMini(performance.now());
    // 入口已確認出發，直接交給玩家。從路線清單開始時仍能先看起步示範。
    if(orientationGuide.inCore)resumeFromPause(false);
    else orientationGuide.briefing()
   }else beginCountdown()
  }catch(e){rideDisplay.park();clearPracticeArea();publicRoom.leave();if(model)rideParts(model,false);runConfig=null;soundSet();loadFailed('路線載入失敗',e)}
 }))
}
function garageMode(){
 clearPracticeArea();
 if(touchRide)tiltSteering.parked(true);
 rideDisplay.park();
 clearRideSounds();
 if(model)rideParts(model,false);
 record.trace=null;trailTraffic.clear();
 plume.clear();hideBoundary();closeAtlas();mode='garage';runConfig=null;renderer.shadowMap.enabled=false;clearKeys();soundSet();$('modal').hidden=$('hud').hidden=true;
 $('menu').hidden=$('back').hidden=false;
 $('hud').classList.remove('training');$('coach').hidden=true;
 check=0;accum=0;lastChoice=-1;mouse=null;
 publicRoom.leave();
 choose(selected);resize();displayGarage(0);
 orientationGuide.onGarage()
}
// 教學與計時路線共用完成鏡頭。過線即鎖住操作，結算視窗等視野復原再開啟。
function startFinishShot(){
 navHUD();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden)return endFinishShot();
 clearKeys();p.pilot=null;
 $('hud').inert=$('scene').inert=true;
 p.finishShot={age:0,clock:performance.now()*.001,widen:0}
}
// 鏡頭用畫面時間。物理、車輪和雨滴共用慢下來的時間，最後柔和停住。
function finishShotDelta(h){
 const shot=p.finishShot,from=shot.age;
 shot.age=min(1,from+h);
 const t=shot.age,dt=(t-from)*.28*(1-smooth(.62,1,(from+t)*.5));
 shot.clock+=dt;
 shot.widen=smooth(0,.15,t)*(1-smooth(.15,.94,t));
 return dt
}
function endFinishShot(){
 p.finishShot=null;
 $('hud').inert=$('scene').inert=false;
 if(plan.lesson)return finishLesson();
 mode='done';mixTraffic();clearKeys();
 showFinish();
 // 只在過線後進入結算的這一次揭曉。重開成績或同步收藏不播放。
 const reveal=record.collection==='新收藏'&&!document.hidden;
 if(audio)scheduleAudioIdle(reveal?2600:1100);
 if(reveal)crystalViewer.open(runConfig.bike,runConfig.route,runConfig.weather,true);
 if(!crystalViewer.active)offerFinishName()
}
function complete(){
 if(mode!=='ride'||!runConfig||!started||plan.lesson||plan.free||record.saved||check!==plan.targets.length||!Number.isFinite(elapsed)||elapsed<=0)return;
 // 在最後一個檢查點的物理步儲存軌跡、分段和成績。網路或本機寫入都不必等動畫。
 closeAtlas();hudTimer=0;hudText('clock',format(elapsed));
 if(audio)master.gain.setTargetAtTime(0,audio.currentTime+.62,.07);
 record.collection=globes.award(runConfig);
 const finished=record;
 finished.saved=rideHistory.finish(runConfig,globes.first(runConfig));
 finished.saved.then(result=>{
  finished.personal=result;librarySync.sync();
  if(record===finished&&mode==='done'&&$('finishBest'))finishBest()
 });
 finished.result=standings.finish();
 startFinishShot()
}
$('collect').onclick=globes.show;$('profileOpen').onclick=showProfile;
$('ranks').onclick=$('rideRanks').onclick=standings.show;$('pilot').onclick=togglePilot;
$('keys').onclick=$('rideKeys').onclick=showKeys;$('pause').onclick=controls;$('start').onclick=begin;$('info').onclick=info;$('home').onclick=confirmHome;
window.addEventListener('keydown',e=>{
 let k=e.code;
 if($('actionConfirm').open||$('menu').inert||$('namePad')?.open||crystalViewer.active||$('introGuide').open||$('steeringChoice').open)return;
 if(e.isComposing||e.keyCode===229)return;
 if(wardrobe.active){wardrobe.keydown(e);return}
 if(mode==='ride'&&p.finishShot){
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  e.preventDefault();
  if(!e.repeat&&(k==='Escape'||k==='Enter'))p.finishShot.age=1;
  if(!e.repeat&&k==='KeyB')document.querySelector('.sound').click();
  return
 }
 if(mode==='garage'&&washBay.active){
  if(!e.repeat){
   if(k==='Escape')washBay.leave();
   if(k==='KeyB')document.querySelector('.sound').click()
  }
  return
 }
 if(!$('modal').hidden&&($('roomPanel')||$('profilePanel'))){
  if(k==='Escape'){e.preventDefault();if(!e.repeat)$('close').click()}
  return
 }
 if(!$('modal').hidden&&$('collection')){
  if(k==='Escape'&&!e.defaultPrevented){e.preventDefault();if(!e.repeat)$('close').click()}
  return
 }
 if(!$('modal').hidden&&$('board')){
  if(k==='Escape'||(k==='KeyJ'&&!['INPUT','SELECT'].includes(e.target.tagName))){e.preventDefault();if(!e.repeat)$('close').click()}
  return
 }
 // 中途倒數只保留仍按住的連續操作。放開即清除，換檔、發動與救援不排隊。
 if(mode==='countdown'&&resumingLesson){
  if(e.metaKey||e.altKey)return;
  e.preventDefault();
  if(!e.repeat&&steeringKeys.has(k)&&k!=='KeyE'&&k!=='ShiftLeft'&&k!=='ControlLeft')keys[k]=true;
  return
 }
 // 倒數時可以先拉住離合器，起步後第一個物理步會讀到它。
 if(mode==='countdown'&&k==='Space'){
  e.preventDefault();if(!e.repeat)recordSteering(e,true);return
 }
 if(mode==='ride'&&plan.lesson&&k==='KeyI'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
  e.preventDefault();if(!e.repeat)orientationGuide.review();return
 }
 if(mode==='ride'&&plan.lesson&&['KeyU','KeyJ'].includes(k))return;
 if(mode==='fly'||mode==='plan'){surveyKey(e);return}
 if(mode==='atlas'){
  if(e.metaKey||e.ctrlKey||e.altKey||k==='Tab'||k==='Enter'||(k==='Space'&&e.target.tagName==='BUTTON'))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='Escape'||k==='KeyM')closeAtlas();
  else if(k==='KeyH')switchMapAxis();
  else if(k==='Digit0')fitAtlas();
  else if(k==='Equal'||k==='NumpadAdd')zoomAtlas(1.45);
  else if(k==='Minus'||k==='NumpadSubtract')zoomAtlas(1/1.45);
  return
 }
 if(!e.metaKey&&!e.altKey&&!e.ctrlKey&&$('modal').hidden&&(mode==='garage'||mode==='ride')){
  if(k==='KeyF'){e.preventDefault();if(!e.repeat)enterFlight();return}
  if(k==='KeyM'&&mode==='garage'){e.preventDefault();if(!e.repeat)openPlanner(true);return}
 }
 if(mode==='ride'&&$('modal').hidden&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&(k==='KeyZ'||k==='KeyX')){
  e.preventDefault();if(e.repeat)return;
  rideButtonDown(e);return
 }
 if(k==='Enter'&&mode==='ride'&&e.target.tagName==='BUTTON'&&$('mapbox').contains(e.target))return;
 if(!$('modal').hidden&&$('bikeReport')){
  if((k==='ArrowLeft'||k==='ArrowRight')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(!e.repeat)reportBike(k==='ArrowLeft'?-1:1);return}
  if(k==='Enter'&&e.target.tagName==='A')return
 }
 if(e.target.tagName==='SELECT')return;
 if(e.target.tagName==='INPUT'&&k!=='Escape'&&k!=='Enter')return;
 // 僅騎乘接收左側換檔鍵。按住左 Ctrl 降檔時仍可煞車、轉向與拉離合器。
 const riding=mode==='ride'&&$('modal').hidden&&steeringKeys.has(k);
 if(e.metaKey||e.altKey||e.ctrlKey&&!(riding&&(k==='ControlLeft'||heldAt.has('ControlLeft'))))return;
 if(!riding&&!['Space','KeyA','KeyD','KeyR','KeyM','KeyH','KeyQ','KeyB','KeyN','KeyT','KeyL','KeyV','KeyG','KeyC','KeyU','KeyJ','KeyK','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Escape'].includes(k))return;
 if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(k)&&mode!=='ride')return;
 e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyJ'&&$('modal').hidden&&(mode==='garage'||mode==='ride')){standings.show();return}
 if(!$('modal').hidden){if(k==='Escape'||(k==='KeyK'&&$('keyGuide'))){if(plan.lesson&&check===plan.targets.length)garageMode();else hideBox()}else if(k==='Enter')$('accept').click();return}
 if(k==='KeyK'&&(mode==='ride'||mode==='garage')){showKeys();return}
 if(k==='KeyT'||k==='KeyN'){
  if(mode==='garage'){if(k==='KeyT')weatherPanel();else routePanel()}
  else if(mode==='ride')tell('路線與天氣已鎖定，請回到主畫面調整',1.65);
  return
 }
 if(k==='KeyQ'){pressHorn(k);return}
 if(k==='KeyH'){if(mode==='ride')switchMapAxis();return}
 if(k==='KeyM'){if(mode==='ride')openAtlas();return}
 if(k==='KeyB'){document.querySelector('.sound').click();return}
 if(mode==='garage'){
  if(k==='Escape')leaveGaragePreview();
  if(k==='Enter')begin();
  if(k==='KeyV'&&!e.repeat)inspectBars();
  if(k==='ArrowRight'||k==='KeyD')choose(selected+1);
  if(k==='ArrowLeft'||k==='KeyA')choose(selected-1)
 }else if(mode==='ride'){
  if(rideButtonDown(e))return;
  keys[k]=true;
  if(k==='Escape')controls();
  if(k==='KeyL')lightToggle();
  if(k==='KeyV')changeView();
  if(k==='KeyG'&&helmetActive()){wipeLens();tell('已擦拭護目鏡',.8)}
 }
});
function setRidingStance(standing){
 if(p.standing===standing)return;
 p.standing=standing;
 if(plan.lesson)p.requestSeat=p.awaitSeat&&!standing;
 tell(standing?'站立騎乘':'坐姿騎乘',.9)
}
function rideButtonDown(e){
 const k=e.code;
 if(k==='KeyZ'||k==='KeyX'){
  if(!model.tail.kit.kind){tell('此車未配備方向燈',1);return true}
  const dir=k==='KeyZ'?-1:1;
  selectSignal(dir,k);
  tell(p.signal===0?'方向燈已關閉':dir<0?'←  左方向燈':'右方向燈  →',.95);return true
 }
 if(k==='KeyU'){togglePilot();return true}
 if(!steeringKeys.has(k)&&k!=='KeyC'&&k!=='KeyR')return false;
 if(p.fall||p.backTime||p.recovery)return true;
 if(k==='KeyR'){rescue();recordTrip();return true}
 if(p.pilot)togglePilot();
 if(e.fromPad&&k==='ArrowUp')return true;
 if(k==='KeyC')setRidingStance(!p.standing);
 else recordSteering(e,true);
 return true
}
function rideButtonUp(e){
 if(p.signalKey===e.code)p.signalKey=null;
 if(hornInputs.has(e.code))stopHorn(e.code);
 if((mode==='ride'&&steeringKeys.has(e.code))||(mode==='countdown'&&!resumingLesson&&e.code==='Space'))recordSteering(e,false);
 else delete keys[e.code]
}
window.addEventListener('keyup',rideButtonUp);
function loseFocus(){if(washBay.active)washBay.release();stopHornDemo();clearKeys();if(testTime>=0)stopListening();if(!$('air').hidden)releaseAirMouse();if(mode==='fly')stopFlightMotion()}
window.addEventListener('blur',loseFocus);
// A physical axis change invalidates captured sliders, even at the same size
// (landscape left ↔ right). Never resume, pause or change the run's clock here.
if(touchRide){
 let side=viewportAxis(),rotated=turnedScreen;
 function guardTouchAxis(){
  const next=viewportAxis();
  if(next===side&&rotated===turnedScreen)return;
  side=next;rotated=turnedScreen;
  if(mode==='ride'||mode==='countdown'){
   clearKeys()
  }else if(mode==='garage'&&washBay.active)washBay.release()
 }
 window.addEventListener('resize',guardTouchAxis);
 window.addEventListener('orientationchange',guardTouchAxis);
 screen.orientation?.addEventListener?.('change',guardTouchAxis)
}
let countHeldAt=null,rideTimer=null;
// A tab can be hidden and upright at the same time. Preserve the remaining
// fraction of a beat once, until both reasons for stopping have cleared.
function syncCountClock(){
 if(mode!=='countdown'||!nextBeat){countHeldAt=null;return}
 if(document.hidden||phoneLaunch.blocked)countHeldAt??=performance.now();
 else if(countHeldAt!==null){nextBeat+=performance.now()-countHeldAt;countHeldAt=null}
}
document.addEventListener('phoneholdchange',()=>{
 syncCountClock();
 // Do not replace mode: an open map, a manual pause and a riding lesson
 // all need to return to the exact screen that was interrupted.
 frameRate.reset();pendingRender=pendingScene=0;
 if(phoneLaunch.blocked){
  loseFocus();mouse=null;spin=0;cancelPlanInput();
 }else{
  last=performance.now();hudTimer=0;lastChoice=-1;
  if(mode==='fly')flight.dirty=true
 }
 if(publicRoom.active)publicRoom.transmit()
});
// 背景分頁可能停止繪圖。沿用同一個物理時鐘，限制休眠後單次補算的時間。
function backgroundRide(){
 if(mode==='ride'&&!graphicsPaused&&!phoneLaunch.blocked){
  const now=performance.now(),h=clamp((now-last)/1000,0,1.25);
  last=now;
  const dt=advanceRide(h,now);
  // 若在完成鏡頭中切到別的分頁，照常結束，避免引擎聲一直停在過線時的轉速。
  if(p.finishShot?.age>=1){
   view(dt,rideSample(accum/step));renderer.render(world,camera);endFinishShot()
  }else soundTick(rideMotorFrame())
 }
 if(!document.hidden||mode!=='ride'){
  clearInterval(rideTimer);rideTimer=null
 }
}
document.addEventListener('visibilitychange',()=>{
 syncCountClock();
 frameRate.reset();pendingRender=pendingScene=0;
 if(document.hidden){
  resetFrameRate();loseFocus();garageCues.stop();
  if(mode==='ride'&&rideTimer===null)rideTimer=setInterval(backgroundRide,250)
 }else if(rideTimer!==null){
  backgroundRide();camReset=true;hudTimer=0
 }
 if(mode==='garage'){
  if(audio)updateAudioMix();else wakeGarage()
 }
});
// 接手網站預先建立的無聲輸出，並行準備風聲、雨聲與路面聲。
startAudio();
$('routeSelect').onclick=routePanel;switchRoute(trails.length);
// 車款和地形並行準備，進入車庫不需要建立身分。
prepareField();
const launchScreen=phoneLaunch.ready?phoneLaunch.ready.then(offerHomeScreen):offerHomeScreen();
if(standings.online&&!standings.user())rideHistory.load().catch(()=>{});
thumbnails();choose(0);resize();
showInterruptedLoad();
$('loadBike').src='previews/0.webp';$('loadBike').hidden=false;
let last=performance.now(),lastAz=NaN,lastChoice=-1;
function advanceRide(h,time,draw=true){
 const finishing=p.finishShot;
 if(finishing)h=finishShotDelta(h);
 accum+=h;
 while(accum+1e-10>=step&&mode==='ride'){
  readSteering(time-(accum-step*.5)*1000);
  rememberRide();
  if(!finishing&&started&&!plan.free&&!plan.lesson)elapsed+=step;
  simulate(step);
  if(!finishing)recordTrip();
  easeMapHeading(step);accum-=step
  // 在命中終點的物理步切換，避免長幀用原速繼續跑完剩餘步數。
  if(!finishing&&p.finishShot){h=max(0,h-accum);accum=0;break}
 }
 if(!draw)return h;
 if(touchRide){ridePad.paintClutch();ridePad.paintGas()}
 if(publicRoom.active)publicRoom.frame(time);
 else trailTraffic.update();
 animateSpray(pendingScene+h);
 return h
}
// 共用同一幀的動態物件位置。地形、路牌和停車場等固定物件在載入時已定位。
function updateRideMatrices(){
 for(const root of world.children)if(root.visible&&root.matrixAutoUpdate)root.updateMatrixWorld()
}
function drawRideFrame(h,time,displayBusy=false,sceneDelta=h){
 const auto=world.matrixWorldAutoUpdate;
 world.matrixWorldAutoUpdate=false;
 try{
  forestFx.frame(sceneDelta,camera);
  updateRideMatrices();trafficDetails?.gather();
  // 回呼進場已晚或本幀模擬較久時，沿用既有的副視角延後上限。
  // 前一幀太久時仍優先利用沒有儀表上傳的空檔。若兩者都延後
  // 到相同的期限，連續塞車時反而常把陰影、後視鏡和儀表排回同一幀。
  const late=performance.now()-time>frameRate.budget*.54||wx.rain&&h*1000>frameRate.budget*1.32;
  const delay=displayBusy?1.5:late?1.15:1;
  reflectTrail(time,false,camera,delay);reflectBars(time,delay);
  renderRide(sceneDelta,waterStamp===time||mirrorStamp===time,delay)
 }finally{trafficDetails?.restore();world.matrixWorldAutoUpdate=auto}
}
let pendingRender=0,pendingScene=0,frameMode='';
function tick(time){
 if(graphicsPaused||phoneLaunch.blocked||rideTimer!==null){requestAnimationFrame(tick);return}
 if(!$('countdown').hidden&&mode!=='countdown'&&(mode!=='ride'||time>=nextBeat))$('countdown').hidden=true;
 const now=performance.now(),stage=crystalViewer.active?'crystal':mode;
 if(frameMode!==stage){
  frameMode=stage;pendingRender=pendingScene=0;resetFrameRate()
 }
 const draw=frameRate.pulse(time,stage);
 const deltaTime=clamp((time-last)/1000,0,.125);last=max(last,time);
 pendingRender+=deltaTime;
 if(!draw){
  if(mode==='ride'&&!crystalViewer.active)pendingScene+=advanceRide(deltaTime,time,false);
  else if(mode==='fly')flyFrame(deltaTime,time,false);
  requestAnimationFrame(tick);return
 }
 const h=pendingRender;pendingRender=0;
 if(crystalViewer.active){crystalViewer.frame(h,time);requestAnimationFrame(tick);return}
 if(mode==='countdown')countStart(time);
 else if(mode==='fly'){
  lastChoice=-1;
  gpuProbe?.begin();
  const rendered=flyFrame(deltaTime,time,true,h);
  gpuProbe?.end();
  if(rendered){frameRate.account(performance.now()-now);updateFlightFPS(now)}
 }
 else if(mode==='plan')animatePlanTurn(time);
 else if(mode==='atlas'){easeMapHeading(h);updateAtlas(time)}
 else if(mode==='garage'){
  auditionFrame();
  const changed=tour&&$('modal').hidden&&advanceTour(h);
  if(garageFxStep(h,time)||changed||wardrobe.moving||azimuth!==lastAz||lastChoice!==selected||abs(spin)>.0001||mouse!==null){
   displayGarage(h);lastAz=azimuth;lastChoice=selected
  }
 }else if(mode==='ride'){
  lastChoice=-1;
  const dt=pendingScene+advanceRide(deltaTime,time);pendingScene=0;
  if(mode!=='ride'){requestAnimationFrame(tick);return}
  gpuProbe?.begin();
  const hudDue=hudTimer<=h||(p.neutral?'N':p.gear)!==shownGear||p.stalled!==shownStall;
  const dial=model.instruments.tex?.version;
  view(dt,rideSample(accum/step));forecastFrame(dt);
  const motor=rideMotorFrame();
  plume.ride(dt,motor);showBoundary();soundTick(motor);applyCoat(model,record.coat);
  // 小地圖和文字不影響 3D 場景，同一回呼內先送出場景，最後更新介面。
  drawRideFrame(h,time,hudDue||dial!==model.instruments.tex?.version,dt);
  gpuProbe?.end();
  if(publicRoom.active)publicRoom.labels();
  hud(h);
  frameRate.account(performance.now()-now);updateFPS(now);
  if(p.finishShot?.age>=1)endFinishShot()
 }
 requestAnimationFrame(tick)
}
window.addEventListener('resize',()=>{
 lastChoice=-1;
 if(graphicsPaused)return;
 if(mode==='atlas')renderer.render(world,camera);
 // The steering dialog waits in loading mode after the starting scene is drawn.
 // A toolbar resize or rotation clears the drawing buffer during that wait.
 else if(mode==='pause'||mode==='countdown'||mode==='loading'&&$('steeringChoice').open){
  view(.01);renderer.render(world,camera)
 }
});
// 車庫和音訊各自準備，不等待音效載入或播放授權。
async function startGarageFrames(){
 try{
  await preloadGarage();
  rideDisplay.settleScreen();
  if(launchScreen)await launchScreen;
  // A browser toolbar or installed-app inset can settle while the loading artwork is visible.
  if(touchRide)rideDisplay.applyLayout();
  checkDrawingContext();
  last=performance.now();lastAz=azimuth;lastChoice=selected;
  $('loader').hidden=true;
  $('menu').inert=false;
  garageReady=true;
  if(audio)updateAudioMix();else startAudio();
  warmGarageSounds();
  last=performance.now();
  requestAnimationFrame(tick);
  orientationGuide.onEntry()
 }catch(error){
  loadFailed('車庫載入失敗',error)
 }
}
startGarageFrames();
librarySync.init();
