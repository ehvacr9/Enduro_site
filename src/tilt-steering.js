// 將重力投影到螢幕左右軸。裝置座標依手機的自然方向固定，左右橫放的符號相反。
// https://www.w3.org/TR/orientation-event/#worked-example
function screenTilt(beta,gamma,rotation){
 const rad=PI/180,b=beta*rad,g=gamma*rad,a=rotation*rad;
 return Math.asin(clamp(sin(g)*cos(b)*cos(a)+sin(b)*sin(a),-1,1))/rad
}
const tiltSteering=(()=>{
 let enabled=false,requesting=false,subscribed=false,waiting=true,revision=0,reason='';
 let rotation,center=null,angle=0,at=-Infinity,timeout,zeroTimer;
 let pitch=0,pitchZero=null,gravityPitch=0,pitchAt=-Infinity;
 let basePitch=null,leanSum=0,grip=null;
 // 只在穩定的握姿下平均取樣，避免把剛拿起手機時的過渡角當作中立。
 function pitchMoved(tilt){
  return (tilt==null)!==(basePitch==null)||tilt!=null&&abs(delta(tilt-basePitch))>.045
 }
 function sampleGrip(roll,tilt,reset){
  if(reset){first=roll;count=sum=leanSum=0;basePitch=tilt}
  sum+=roll;count++;
  if(tilt!=null)leanSum+=delta(tilt-basePitch)
 }
 function gripPitch(){return basePitch==null?null:basePitch+leanSum/count}
 // 左右以重力水平為預設。前後沒有固定握角，各螢幕方向只記第一次穩定的握姿。
 const pitchCenters=new Map(),initialPitch=new Map();
 function rememberPitch(){
  if(pitchZero===null||initialPitch.has(rotation))return;
  // 已親自試過接近平放的握姿時，換到反向橫拿仍允許這個角度，兩邊分開記錄。
  const opposite=pitchCenters.get((rotation+180)%360);
  if(abs(pitchZero)>=18*degree||verified&&opposite!=null&&abs(opposite)<18*degree)initialPitch.set(rotation,pitchZero)
 }
 // 平放的讀值只供左右試轉，尚未拿穩前不送出後傾，也不能冒充已完成前後測試。
 function waitingForGrip(){
  return pitchZero!==null&&abs(pitchZero)<18*degree&&!initialPitch.has(rotation)&&
   !trial?.manual&&!trial?.fixedLean
 }
 let sum=0,count=0,first=0,away=false,blurred=false,stale=false;
 let directionAt=-Infinity,lastDirection,gravitySign=0,gravityAngle,motionAt=-Infinity;
 let useGravity=false,disagreeAt=null,agreeAt=null,pendingAngle=false,pendingPitch;
 const gravityCenters=new Map();
 // 記住本次開啟時各螢幕方向的中立角。短暫失焦只捨棄讀值，不改握姿基準。
 const centers=new Map();
 const choice=$('steeringChoice');
 let chosen=false,finishChoice,setPadMode,trial,verified=false;
 const gainKey='ghk/tilt-gain',pitchKey='ghk/pitch-gain';
 function readGain(key){
  try{const v=Number(localStorage.getItem(key));if(v>=.7&&v<=1.3)return v}catch{}
  return 1
 }
 let gain=readGain(gainKey),pitchGain=readGain(pitchKey);
 const panel=$('tiltTrial'),track=$('trialTrack'),fore=$('pitchTrack'),ok=$('trialOK');
 const turnLock=$('lockTurn'),leanLock=$('lockLean');
 function syncLocks(){
  turnLock.checked=!!trial.fixedTurn;leanLock.checked=!!trial.fixedLean;
  turnLock.disabled=center===null||trial.measuring;
  leanLock.disabled=trial.measuring||center===null||pitchZero===null||waitingForGrip();
  $('tiltGain').disabled=turnLock.checked;$('pitchGain').disabled=leanLock.checked;
  const fixed=trial.leanStep?leanLock.checked:turnLock.checked;
  $('trialReset').disabled=$('trialDefaults').disabled=fixed
 }
 // 鎖定的是此螢幕方向的中心和靈敏度。保留已通過的試轉，未試過的方向仍要完成。
 function lockAxis(turn){
  if(!trial||!trial.preview)return;
  if(turn){
   trial.fixedTurn=turnLock.checked?{roll:center,gravity:trial.gravity}:null;
   if(turnLock.checked&&verified&&center===centers.get(rotation)&&gain===trial.oldGain)trial.left=trial.right=true
  }else{
   trial.fixedLean=leanLock.checked?{lean:pitchZero}:null;
   if(leanLock.checked&&verified&&pitchZero===pitchCenters.get(rotation)&&pitchGain===trial.oldPitchGain)trial.front=trial.back=true
  }
  trial.level=null;syncLocks();trialPointer(performance.now())
 }
 turnLock.onchange=()=>lockAxis(true);
 leanLock.onchange=()=>lockAxis(false);
 // 中立角只保留在本頁。手感確認前，先用暫時的基準和靈敏度試轉，不覆蓋原設定。
 function startTrial(editing){
  trial={editing,oldGain:gain,oldPitchGain:pitchGain,leanStep:false};
  $('steeringTitle').textContent='校正陀螺儀';
  choice.classList.add('testing');panel.hidden=false;
  if(!choice.open)choice.showModal();
  if(subscribed)listenAxis();else sync()
 }
 function endTrial(accept){
  if(!trial)return;
  const {editing,oldGain,oldPitchGain}=trial;
  if(accept){
   if(!trial.leanStep||!validTrial(performance.now()))return;
   centers.set(rotation,center);
   // 手動取中後通過四向試轉，也允許玩家明確選用接近平放的姿勢。
   if(pitchZero!==null&&!initialPitch.has(rotation))initialPitch.set(rotation,trial.originalPitch??pitchZero);
   if(pitchZero!==null)pitchCenters.set(rotation,pitchZero);else pitchCenters.delete(rotation);
   if(trial.gravity!=null)gravityCenters.set(rotation,trial.gravity);else gravityCenters.delete(rotation);
   try{
    localStorage.setItem(gainKey,String(gain));
    if(pitchZero!==null)localStorage.setItem(pitchKey,String(pitchGain))
   }catch{}
   verified=true
  }else{gain=oldGain;pitchGain=oldPitchGain}
  trial=null;panel.hidden=true;choice.classList.remove('testing');
  $('steeringTitle').textContent='要開啟陀螺儀轉向嗎？';
  // 首次進入時取消只返回轉向選擇，讓感測器無訊號的玩家也能退出校正。
  if(!accept&&finishChoice){stop();$('chooseTilt').focus();return}
  if(finishChoice)finishChoice();else choice.close();
  if(!accept&&!editing)stop();
  else if(!accept&&subscribed)listenAxis();
  else draw()
 }
 const nextStep=$('trialNext');
 function showStep(){
  const lean=trial.leanStep,missing=lean&&!trial.measuring&&pitchZero===null;
  $('steeringTitle').textContent=lean?'2 / 2　前後重心':'1 / 2　左右轉向';
  $('turnChecks').hidden=$('turnFeel').hidden=nextStep.hidden=lean;
  $('pitchChecks').hidden=$('pitchFeel').hidden=!lean||missing;
  $('pitchFallback').hidden=!missing;
  $('trialBack').hidden=ok.hidden=!lean;
  $('trialDefaults').title=lean?'還原最初的握姿和重心靈敏度':'還原水平轉向和轉向靈敏度';
  $('trialDefaults').hidden=missing;
  $('trialReset').textContent=missing?'重新偵測':'重新取中';
  syncGains();syncLocks()
 }
 function clearProgress(){
  trial.level=null;trial.turn=trial.lean=0;
  nextStep.disabled=ok.disabled=true;
  $('tryMiddle').classList.remove('done')
 }
 function resetTrial(){
  if(trial.leanStep)trial.front=trial.back=false;
  else trial.left=trial.right=false;
  clearProgress();
  for(const id of trial.leanStep?['tryFront','tryBack']:['tryLeft','tryRight'])$(id).classList.remove('done')
 }
 function trialStatus(text){
  const status=$('steeringStatus');
  if(status.textContent!==text)status.textContent=text
 }
 function validTrial(now){
  if(trial.measuring||center===null||!subscribed||blurred||away||document.hidden||stale||
   now-at>=300||rotation!==gameAxis()||trial.level===null||now-trial.level<220||
   abs(angle-center)>2.5||!trial.left||!trial.right)return false;
  return !trial.leanStep||pitchZero===null||now-pitchAt<300&&!waitingForGrip()&&trial.front&&trial.back&&abs(balance())<.02
 }
 // 只有目前這一步能取得新勾選。前後傾練習必須保持車把回正。
 function testAxis(now,axis,input,other,minus,plus){
  const sign=abs(input)>.2&&abs(other)<.18?Math.sign(input):0;
  if(trial[axis]!==sign){trial[axis]=sign;trial[axis+'At']=now}
  if(sign&&now-trial[axis+'At']>=110)trial[sign<0?minus:plus]=true
 }
 function trialPointer(now){
  if(trial.measuring)return;
  const lean=trial.leanStep;
  if(!subscribed||stale||now-at>=300||lean&&pitchZero!==null&&now-pitchAt>=300){
   clearProgress();
   trialStatus('等待感測訊號，請保持橫握或重新取中。');return
  }
  const steer=value(),weight=balance();
  if(lean){
   fore.style.setProperty('--testX',round(weight*460)/10+'%');
   if(pitchZero!==null&&!waitingForGrip())testAxis(now,'lean',weight,steer,'front','back')
  }else{
   track.style.setProperty('--testX',round(steer*460)/10+'%');
   testAxis(now,'turn',steer,0,'left','right')
  }
  const turns=trial.left&&trial.right,leans=pitchZero===null||trial.front&&trial.back;
  const level=turns&&abs(angle-center)<=2.5&&(!lean||leans&&abs(weight)<.02&&!waitingForGrip());
  trial.level=level?(trial.level??now):null;
  const ready=validTrial(now);
  nextStep.disabled=lean||!ready;ok.disabled=!lean||!ready;
  $('tryLeft').classList.toggle('done',!!trial.left);
  $('tryRight').classList.toggle('done',!!trial.right);
  $('tryFront').classList.toggle('done',!!trial.front);
  $('tryBack').classList.toggle('done',!!trial.back);
  $('tryMiddle').classList.toggle('done',ready);
  if(!lean){
   trialStatus(!turns?(trial.left?'放低手機右側，試試右轉。':trial.right?'放低手機左側，試試左轉。':'依序放低手機左側、右側，試試轉向。'):
    ready?'轉向已回正。按「下一步」校正前後重心。':'左右放平，讓指標停在中央。')
  }else trialStatus(waitingForGrip()?'請拿起手機，螢幕朝自己，橫握穩定後再試。':
   abs(angle-center)>2.5?'左右保持水平，讓車把回正。':
   pitchZero===null?'目前只有左右轉向訊號。可確認使用或重新偵測。':
   !leans?(!trial.front?'手機稍微放平，試試前傾。':'手機稍微立起，試試後傾。'):
   ready?'兩步都已完成。手感合適就按「確認使用」。':'回到原本的握姿，讓指標停在中央。')
 }
 // 分別量測。第二步的取樣不能更動左右中心，返回第一步也保留剛才的重心設定。
 function measureStep(){
  resetTrial();
  trial.measuring=true;count=sum=0;grip=null;
  const axis=trial.leanStep?fore:track;
  if(trial.leanStep){pitchZero=null;trial.leanReady=false}
  else center=null;
  axis.classList.remove('live');axis.style.setProperty('--steady','0');
  showStep();
  trialStatus(trial.leanStep?'校正重心，請用平常的角度橫握，左右放平。':'校正轉向，請將手機左右放平並握穩。');
  clearTimeout(timeout);
  timeout=setTimeout(()=>{if(trial?.measuring)trialStatus('尚未取得穩定訊號，請檢查權限或重新取中。')},5000)
 }
 function collectNeutral(next,tilt,now){
  const lean=trial.leanStep,axis=lean?fore:track;
  if(lean?abs(next-center)>6:abs(next)>32){
   count=0;axis.style.setProperty('--steady','0');trialStatus('請將手機左右放平，再握穩。');return
  }
  const reset=!count||now-trial.last>180||(lean?pitchMoved(tilt):abs(next-first)>1.7);
  if(reset)trial.begin=now;
  trial.last=now;sampleGrip(next,lean?tilt:null,reset);
  const progress=min(1,(now-trial.begin)/700,count/8);
  axis.style.setProperty('--steady',progress);
  if(progress<1)return;
  if(lean){
   pitchZero=gripPitch();
   if(pitchZero!==null){
    pitch=pitchZero;
    if(!trial.manual&&!waitingForGrip())trial.originalPitch??=pitchZero
   }
   trial.leanReady=true
  }else{
   center=sum/count;
   trial.gravity=now-motionAt<180?gravityAngle:null
  }
  previewStep()
 }
 function previewStep(){
  trial.measuring=false;
  clearProgress();
  trial.preview={rotation,roll:center,lean:pitchZero};
  const axis=trial.leanStep?fore:track;
  axis.style.setProperty('--steady','1');axis.classList.add('live');
  showStep();watchSignal();draw()
 }
 nextStep.onclick=()=>{
  if(!trial||trial.leanStep||!validTrial(performance.now()))return;
  trial.leanStep=true;
  if(trial.leanReady)previewStep();else measureStep()
 };
 $('trialBack').onclick=()=>{
  if(!trial?.leanStep)return;
  trial.leanStep=false;previewStep()
 };
 $('trialReset').onclick=()=>{
  if(!trial||!subscribed)return;
  if(trial.leanStep)trial.manual=pitchZero!==null;
  measureStep()
 };
 $('trialCancel').onclick=()=>endTrial(false);
 ok.onclick=()=>endTrial(true);
 function syncGains(){
  for(const [id,v] of [['tilt',gain],['pitch',pitchGain]]){
   $(id+'Gain').value=round(v*100);
   $(id+'Percent').textContent=$(id+'Gain').value+'%'
  }
 }
 // 手動調整靈敏度保留握姿，只重試改動過的軸，確認後才寫入本機。
 function setGains(turn,lean){
  if(!trial)return;
  if(turn!==gain){trial.left=trial.right=false;trial.turn=0}
  if(lean!==pitchGain){trial.front=trial.back=false;trial.lean=0}
  gain=turn;pitchGain=lean;syncGains();
  if(center!==null){trial.level=null;trialPointer(performance.now())}
 }
 $('tiltGain').oninput=e=>setGains(e.target.valueAsNumber/100,pitchGain);
 $('pitchGain').oninput=e=>setGains(gain,e.target.valueAsNumber/100);
 $('trialDefaults').onclick=()=>{
  if(!trial)return;
  resetTrial();
  if(trial.leanStep){
   pitchGain=1;trial.manual=false;
   pitchZero=initialPitch.get(rotation)??trial.originalPitch??null;
   if(pitchZero===null){measureStep();return}
   trial.leanReady=true
  }else{
   gain=1;center=0;trial.gravity=0;
   const now=performance.now();
   if(now-motionAt<180&&(useGravity||now-directionAt>=180))angle=gravityAngle
  }
  previewStep()
 };
 choice.oncancel=e=>{
  e.preventDefault();
  if(trial)endTrial(false);else $('chooseArrows').click()
 };
 function balance(){
  if(!subscribed||center===null||pitchZero===null||waitingForGrip()||stale||document.hidden||blurred||away||performance.now()-pitchAt>650)return 0;
  const d=delta(pitch-pitchZero)*180/PI;
  // 後拉可用的手腕行程較短。只縮短後傾的有效行程，保留中立區和個人倍率。
  return abs(d)<=6?0:Math.sign(d)*smooth(6,d>0?21:22,6+(abs(d)-6)*pitchGain)
 }
 function value(){
  if(!subscribed||center===null||stale||document.hidden||blurred||away||performance.now()-at>650)return 0;
  // 中心保留手震容差，約 27 度達到完整舵角。數值是目標行程，持續傾斜不會累加。
  const d=angle-center;
  // 在正中附近漸進施力，超過 6° 維持原本的舵角曲線。
  return abs(d)<=2.5?0:Math.sign(d)*clamp((abs(d)-2.5)*gain/24.5)*smooth(2.5,6,abs(d))
 }
 function draw(){
  setPadMode(enabled);
  if(trial){
   if(center!==null)trialPointer(performance.now());
  }else if(choice.open){
   const primary=$('chooseTilt');
   primary.disabled=requesting;
   primary.querySelector('b').hidden=requesting||!!reason;
   primary.querySelector('span').textContent=requesting?'等待授權':reason?'再試一次':'開啟陀螺儀';
   $('steeringStatus').textContent=reason||(requesting?'請允許動作與方向存取，或選用左右鍵。':'先試左右轉向，再試前傾與後傾。確認手感後出發。')
  }
  const toggle=$('tiltToggle');
  if(!toggle)return;
  toggle.setAttribute('aria-checked',String(enabled));
  toggle.disabled=requesting;
  $('tiltEdit').hidden=!enabled;
  $('tiltHint').textContent=reason||(requesting?'請允許動作與方向存取。':!enabled?'開啟後，左右轉向、前後調整重心。':
   center===null?'以騎乘姿勢握穩手機，正在校正…':stale?'等待動作訊號…':'左右傾斜轉向，前傾或後傾調整重心。點左側「站立」或「坐下」切換騎姿。');
  $('tiltHint').classList.toggle('error',!!reason);
  $('tiltState').textContent=requesting?'待授權':!enabled?'左右鍵':center===null?'校正中':stale?'等訊號':'已開啟';
  $('tiltMeter').hidden=!enabled;
  pointer()
 }
 function pointer(){
  if(trial&&center!==null){trialPointer(performance.now());return}
  if(mode==='pause'){
   const meter=$('tiltMeter');
   if(meter)meter.style.setProperty('--offset',value()*46+'%')
  }
 }
 function detach(){
  if(subscribed){
   window.removeEventListener('deviceorientation',sample);
   window.removeEventListener('devicemotion',motion)
  }
  subscribed=stale=false;center=null;at=motionAt=-Infinity;
  clearTimeout(timeout);clearTimeout(zeroTimer)
 }
 function stop(message=''){
  revision++;verified=enabled=requesting=false;reason=message;centers.clear();pitchCenters.clear();initialPitch.clear();gravityCenters.clear();gravitySign=0;
  detach();draw();
  if(message&&mode==='ride')tell(message,3.8)
 }
 function listenAxis(){
  clearTimeout(zeroTimer);clearTimeout(timeout);
  grip=null;
  const changed=rotation!==gameAxis();
  rotation=gameAxis();center=centers.get(rotation)??null;count=sum=0;
  pitchZero=pitchCenters.get(rotation)??null;pitchAt=-Infinity;
  at=directionAt=motionAt=-Infinity;lastDirection=undefined;
  pendingAngle=useGravity=false;disagreeAt=agreeAt=null;
  if(trial){
   stale=false;reason='';
   if(changed||!trial.preview){
    if(changed)trial={editing:trial.editing,oldGain:trial.oldGain,oldPitchGain:trial.oldPitchGain,leanStep:false};
    trial.leanReady=pitchZero!==null;
    trial.gravity=gravityCenters.get(rotation)??null;
    trial.originalPitch=initialPitch.get(rotation);
    resetTrial()
   }else{
    center=trial.preview.roll;pitchZero=trial.preview.lean
   }
   if(center===null||trial.measuring)measureStep();else previewStep();
   return
  }
  stale=center!==null;reason='';
  if(stale)timeout=setTimeout(watchSignal,650);
  else timeout=setTimeout(()=>stop(count?'請握穩手機後再開啟陀螺儀。':'未收到感測資料。請檢查動作權限，或用手機瀏覽器開啟。'),5000);
  draw()
 }
 function watchSignal(){
  clearTimeout(timeout);
  const remaining=650-(performance.now()-at);
  if(remaining>0){timeout=setTimeout(watchSignal,remaining+10);return}
  stale=true;reason='等待動作訊號。可在暫停視窗改用左右鍵。';draw()
 }
 function sample(e){
  if(!subscribed||!Number.isFinite(e.beta))return;
  if(rotation!==gameAxis())listenAxis();
  // In landscape only beta contributes. Some WebViews omit gamma entirely.
  if(!Number.isFinite(e.gamma)&&abs(rotation%180)!==90)return;
  const next=screenTilt(e.beta,e.gamma??0,rotation);
  if(!Number.isFinite(next))return;
  const now=performance.now();
  lastDirection=next;directionAt=now;pendingAngle=false;
  if(useGravity&&now-motionAt<180)return;
  const a=rotation*PI/180,b=e.beta*PI/180,g=(e.gamma??0)*PI/180;
  const up=sin(b)*cos(a)-sin(g)*cos(b)*sin(a);
  const tilt=Number.isFinite(e.gamma)?atan2(up,cos(g)*cos(b)):now-motionAt<180?gravityPitch:null;
  // 方向角突然跳動時先等下一筆重力資料印證，避免把單筆異常送到車把。
  if(center!==null&&now-motionAt<75&&abs(next-angle)>8){
   const reference=gravityAngle+center-((trial?trial.gravity:gravityCenters.get(rotation))??center);
   if(abs(next-reference)>6){pendingAngle=true;pendingPitch=tilt;return}
  }
  update(next,now,tilt)
 }
 function motion(e){
  if(!subscribed)return;
  const g=e.accelerationIncludingGravity;
  if(!g||!Number.isFinite(g.x)||!Number.isFinite(g.y)||!Number.isFinite(g.z))return;
  if(rotation!==gameAxis())listenAxis();
  const length=hypot(g.x,g.y,g.z),now=performance.now();
  // 過大的加速度不拿來推算轉向與重心。
  if(length<5||length>16)return;
  // Project the gravity vector onto the horizontal screen axis. Some devices
  // report the opposite polarity. Determine it once while the screen faces up.
  const a=rotation*PI/180,c=cos(a),s=sin(a);
  if(!gravitySign)gravitySign=Math.sign(abs(g.z)>length*.3?g.z:g.x*s+g.y*c);
  if(!gravitySign)return;
  // 扣掉可信的平移加速度，避免舉放、晃動和橫向移動帶走轉向中心。
  let x=g.x,y=g.y,z=g.z,n=length;
  const linear=e.acceleration;
  if(linear&&Number.isFinite(linear.x)&&Number.isFinite(linear.y)&&Number.isFinite(linear.z)){
   const norm=hypot(x-linear.x,y-linear.y,z-linear.z);
   if(abs(norm-9.81)<.65){x-=linear.x;y-=linear.y;z-=linear.z;n=norm}
  }
  const next=Math.asin(clamp(gravitySign*(y*s-x*c)/n,-1,1))*180/PI;
  gravityPitch=atan2(gravitySign*(x*s+y*c),gravitySign*z);
  gravityAngle=now-motionAt>300?next:mix(gravityAngle,next,1-exp(-(now-motionAt)/55));
  motionAt=now;
  const neutral=(trial?trial.gravity:gravityCenters.get(rotation))??center;
  const adjusted=gravityAngle+(center===null?0:center-neutral);
  // 有些瀏覽器方向角會慢慢偏移，或只剩小數點在跳動。兩組訊號持續不一致
  // 才交給重力，重新吻合後再交還。長時間壓彎也不會把彎中握姿當作正中。
  if(now-directionAt<180){
   const diff=abs(lastDirection-adjusted);
   if(!useGravity){
    const stable=abs(n-9.81)<.6&&abs(gravityAngle-next)<1.8;
    if(center===null||diff<2||!stable)disagreeAt=null;
    else if(now-(disagreeAt??=now)>=(diff>6?80:160)){useGravity=true;agreeAt=null}
   }else if(diff>1)agreeAt=null;
   else if(now-(agreeAt??=now)>=180){useGravity=false;disagreeAt=null}
   if(!useGravity){
    // 真正的快速轉向會同時出現在兩組資料。用本次原始方向核對，不等平滑值追上。
    if(pendingAngle&&now-directionAt<75&&abs(lastDirection-(next+center-neutral))<5){
     pendingAngle=false;update(lastDirection,now,pendingPitch)
    }
    return
   }
  }else disagreeAt=agreeAt=null;
  update(adjusted,now,gravityPitch)
 }
 // 初次設定時若手機先平放，拿到正常觀看角度並握穩後才確立重心。
 // 左右已試轉也能取得前後基準。手動取中、確認或開始騎乘後都不再漂移。
 function checkGrip(next,tilt,now){
  if(!waitingForGrip())return;
  if(tilt==null||abs(next-center)>6||abs(tilt)<18*degree||abs(tilt)>85*degree){
   grip=null;return
  }
  const g=grip;
  if(!g||now-g.last>180||abs(delta(tilt-g.base))>.045){
   grip={base:tilt,start:now,last:now,total:tilt,n:1};return
  }
  g.last=now;g.total+=tilt;g.n++;
  if(now-g.start<500||g.n<8)return;
  pitch=pitchZero=g.total/g.n;
  if(trial){
   trial.originalPitch??=pitchZero;
   trial.preview.lean=pitchZero;
   trial.front=trial.back=false;trial.lean=0;trial.level=null;
   syncLocks()
  }else{initialPitch.set(rotation,pitchZero);pitchCenters.set(rotation,pitchZero)}
 }
 function update(next,now,tilt){
  if(trial&&now-at>180){trial.level=null;trial.turn=trial.lean=0}
  angle=next;at=now;
  if(tilt!=null&&abs(next)<65){
   pitch=now-pitchAt>300?tilt:pitch+delta(tilt-pitch)*(1-exp(-(now-pitchAt)/65));
   pitchAt=now;
   if(!trial&&center!==null&&pitchZero===null){
    // 前後軸稍晚才有讀值時，重新量穩定握姿，避免把轉動中的角度當成基準。
    // 不覆蓋已確認的左右中心。補到的前後軸也需先握穩。
    const reset=!count||pitchMoved(tilt);
    sampleGrip(next,tilt,reset);
    if(reset){
     clearTimeout(zeroTimer);
     zeroTimer=setTimeout(()=>{
      if(performance.now()-pitchAt>180){count=0;return}
      pitchZero=gripPitch();rememberPitch();pitchCenters.set(rotation,pitchZero);draw()
     },320)
    }
   }
  }
  if(trial){
   if(trial.leanStep&&!trial.measuring&&pitchZero===null&&tilt!=null)measureStep();
   if(trial.measuring){collectNeutral(next,tilt,now);return}
  }
  if(center!==null){
   if(!trial||trial.leanStep)checkGrip(next,tilt,now);
   if(stale){stale=false;reason='';watchSignal();draw()}
   else pointer();
   return
  }
  // 螢幕翻轉或拿起手機時重新等一小段穩定區間，避免把轉動中的角度當成正中。
  const reset=!count||abs(first-angle)>3||pitchMoved(tilt);
  sampleGrip(angle,tilt,reset);
  if(reset){
   clearTimeout(zeroTimer);
   zeroTimer=setTimeout(()=>{
    if(abs(sum/count)>40){stop('請把手機左右放平，再開啟傾斜轉向。');return}
    center=sum/count;centers.set(rotation,center);
    if(performance.now()-motionAt<180)gravityCenters.set(rotation,gravityAngle);
    pitchZero=gripPitch();
    if(pitchZero!==null){rememberPitch();pitchCenters.set(rotation,pitchZero)}
    watchSignal();draw();
    if(mode==='ride')tell('左右轉向，前後調整重心',2)
   },320)
  }
 }
 function sync(){
  if(!enabled||waiting||away||document.hidden||blurred){detach();return}
  if(subscribed)return;
  subscribed=true;
  window.addEventListener('deviceorientation',sample,{passive:true});
  window.addEventListener('devicemotion',motion,{passive:true});
  listenAxis()
 }
 async function toggle(){
  if(enabled){stop();if(mode==='ride')tell('已切回左右鍵轉向',1.6);return}
  if(requesting)return;
  const sensors=[window.DeviceOrientationEvent,window.DeviceMotionEvent];
  const sensor=sensors.find(s=>typeof s?.requestPermission==='function')||sensors.find(Boolean);
  if(!sensor||!window.isSecureContext){stop('瀏覽器不支援傾斜轉向，請使用左右鍵。');return}
  const id=++revision;
  requesting=true;reason='';draw();
  try{
   // iOS 只能在玩家實際點擊時要求權限，無需方位角或磁力計。
   const result=sensor.requestPermission?await sensor.requestPermission():'granted';
   if(id!==revision)return;
   if(result!=='granted'){stop('未允許動作感測，仍可用左右鍵轉向。');return}
   // The system prompt can blur the WebView without a matching focus event.
   if(!away&&!document.hidden)blurred=false;
   requesting=false;enabled=true;
   // 第一次啟用或手動關閉後重開，都要先確認握姿。進入任何路線都共用這個入口。
   startTrial(false)
  }catch{
   if(id===revision)stop('無法取得動作感測權限，請改用左右鍵。')
  }
 }
 // Ask once per page, after the scene is ready and before the countdown.
 // The permission request must run inside the actual tap, not after loading.
 function enterRide(){
  parked(false);
  if(chosen)return;
  return new Promise(resolve=>{
   finishChoice=()=>{
    chosen=true;
    choice.close();
    finishChoice=null;
    resolve()
   };
   const useButtons=()=>{
    finishChoice();
    stop()
   };
   $('chooseTilt').onclick=toggle;
   $('chooseArrows').onclick=useButtons;
   choice.showModal()
  })
 }
 function bindPad(onChange){
  setPadMode=onChange;
  draw()
 }
 function mount(){
  $('runSummary').insertAdjacentHTML('afterend',
   '<section id="tiltConfig"><div><strong id="tiltLabel">陀螺儀轉向</strong><small id="tiltState"></small>'+
   '<button id="tiltEdit" type="button" hidden>重新校正</button><button id="tiltToggle" role="switch" aria-labelledby="tiltLabel" aria-describedby="tiltHint"></button></div>'+
   '<div id="tiltMeter" aria-hidden="true"><i></i></div><p id="tiltHint" role="status"></p></section>');
  $('tiltToggle').onclick=toggle;
  $('tiltEdit').onclick=()=>startTrial(true);
  draw()
 }
 if(touchRide){
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)blurred=false;sync()});
  window.addEventListener('pagehide',()=>{away=true;sync()});
  window.addEventListener('pageshow',()=>{away=blurred=false;sync()});
  window.addEventListener('blur',()=>{blurred=true;sync()});
  const focus=()=>{if(blurred){blurred=false;sync()}};
  window.addEventListener('focus',focus);
  window.addEventListener('pointerdown',focus,{capture:true,passive:true});
  const rotate=()=>{if(subscribed&&rotation!==gameAxis())listenAxis()};
  screen.orientation?.addEventListener?.('change',rotate);
  window.addEventListener('orientationchange',rotate)
 }
 // 回到車庫後釋放感測器，保留本頁的偏好與中立角。
 function parked(flag){
  waiting=flag;
  if(flag&&requesting)stop();
  sync()
 }
 return {bindPad,mount,value,balance,parked,enterRide,
  get hasPitch(){return subscribed&&pitchZero!==null&&performance.now()-pitchAt<650},
  get enabled(){return enabled},get active(){return enabled&&subscribed&&center!==null&&!stale}}
})();
