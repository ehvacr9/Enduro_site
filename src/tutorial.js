// 教學與探索共用實際道路，不把練習放進可排名、收藏的路線清單。
function openLesson(){
 if(mode!=='garage')return;
 leaveGaragePreview();
 showBox('新手教學',`<div id="lessonIntro">
  <div class="lessonOverview"><div class="lessonRoute"><strong>停車場外環</strong><b>${kmText(lessonRoute)}</b></div>
  <svg viewBox="0 0 420 188" role="img" aria-label="從停車場往北，沿圍牆順時針繞行，經頂湖路與 76 巷返回">
   <path d="M93 157 L96 38 Q96 23 112 23 L247 25 L267 17 L303 87 L252 112 L239 148 L207 160 L93 157" fill="none" stroke="#68918a" stroke-width="12" stroke-linejoin="round"/>
   <path d="M93 157 L96 38 Q96 23 112 23 L247 25 L267 17 L303 87 L252 112 L239 148 L207 160 L93 157" fill="none" stroke="#e0f9cd" stroke-width="2" stroke-dasharray="5 6"/>
   <path d="M94 76l-8 14h16zM182 24l-14-8v16zM287 55l-13-9 15-7zM154 159l14-8v16z" fill="#ffb76c"/>
   <circle cx="93" cy="157" r="7" fill="#ff932e"/><g fill="#fbf4e4" font-size="14" font-weight="700">
   <text x="16" y="162">停車場</text><text x="307" y="55">頂湖路</text><text x="260" y="146">76 巷</text>
   <text x="128" y="90" fill="#b2cdc4">沿著綠色箭頭騎</text></g>
  </svg></div>
  <div class="lessonNotes">
  <p>沿柏油環線騎一圈，分成 12 項練習。先看示範，按「開始練習」就能接手。完成動作後沿箭頭騎過分段門，再進入下一項。</p>
  <p>跟著綠色箭頭練習。錯過錐門或到達出口仍未完成，可重試或先練下一項。${touchRide?'點「關卡說明」':'按 <kbd>I</kbd>'}能重看示範或重新練習。沒有車流，不計時、不排名，也不影響水晶球。</p>
  <small>道路參考 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 貢獻者</a></small></div></div>`,'開始騎乘',()=>{
   $('modal').hidden=true;begin()
  });
 bindTurnedScroll($('lessonIntro').querySelector('.lessonNotes'))
}
// 脫困提示跟著車身，離開接觸點或救援重置後解除。正常停車、等發動和拉離合器不算受困。
function lessonObstacle(reason,rear=false){
 const mark=p.lessonBlock;
 if(mark&&mark.reason===reason&&mark.rear===rear){mark.x=p.x;mark.z=p.z;return}
 p.lessonBlock={reason,rear,x:p.x,z:p.z}
}
function lessonAssist(h){
 const mark=p.lessonBlock;
 if(mark&&hypot(p.x-mark.x,p.z-mark.z)>1.45)p.lessonBlock=null;
 if(p.walk.blocked)lessonObstacle('後輪受阻',true);
 // 按下鍵盤離合器時立即取消偵測，滑桿在半離合區間也不當作卡住。
 const drive=keys.ArrowUp&&!keys.ArrowDown&&!keys.Space&&p.pressure===1&&!p.neutral&&!p.stalled&&!p.cranking&&!p.shift&&!p.air;
 if(!drive)p.lessonProbe=null;
 else{
  const probe=p.lessonProbe??={x:p.x,z:p.z,age:0};
  if(hypot(p.x-probe.x,p.z-probe.z)>.65){
   probe.x=p.x;probe.z=p.z;probe.age=0
  }else if((probe.age+=h)>1.25&&!p.lessonBlock)lessonObstacle('車輛卡住')
 }
 // 頂湖路可通行範圍比教學路線寬。依導航線判斷，短暫切彎不打斷提示。
 const angle=abs(delta(p.heading-p.nav.heading)),dist=p.nav.dist;
 if(dist>6||angle>2.12){
  p.offTime=(p.offTime||0)+h;
  if(p.offTime>=.35)p.lessonOff=true
 }else{
  p.offTime=0;
  if(dist<4.8&&angle<1.72)p.lessonOff=false
 }
}
function lessonWarning(){
 if(p.recovery||p.fall||p.backTime||p.stalled||p.cranking)return '';
 if(p.lessonOff)return '偏離路線　跟著箭頭回到路線，或按 R 救援';
 const mark=p.lessonBlock;
 if(!mark)return '';
 if(mark?.rear)return mark.reason+'　放開 ↓，向前騎離或按 R 救援';
 if(p.walk.active)return '倒車中　退開後放開 ↓，仍受困可按 R 救援';
 return mark.reason+'　'+(p.v>.6?'先煞停，':'')+'按住空白鍵＋↓ 倒車，或按 R 救援'
}
// 只在彎內腳實際幫助平衡時記錄。可以預先按住，也可以進彎後才伸腿，
// 不要求踩地或撐到車身快倒。收回腳踏後才完成這項練習。
function lessonLeg(h,balance,contact){
 const skills=record.practice;
 if(!skills||skills.leg||record.station?.result)return;
 const side=Number(!!keys.KeyD)-Number(!!keys.KeyA);
 const turn=legTurnSide();
 // 換邊時先解除上一側的成果待定狀態，反打過程車把與車身不同向時不判外腳。
 if(legUnavailable(p)||p.pilot||p.stalled||keys.KeyA&&keys.KeyD||
    side*p.practiceLeg<0||turn*p.practiceLeg<0&&side){
  p.practiceLeg=p.balanceTime=0;return
 }
 // 取本步轉向和輪胎計算後的結果。短暫點地可直接採計，純重心轉移須濾除單幀手震。
 const ready=side*p.leg>=.72&&p.v>=.42&&p.v<=5.5;
 p.balanceTime=ready&&turn===side&&balance>balanceThreshold?(p.balanceTime||0)+h:0;
 if(ready&&(contact>0||p.balanceTime>=.04))p.practiceLeg=side;
 if(p.practiceLeg&&!side&&!p.leg){
  skills.leg=true;p.practiceLeg=0;
  tell('彎內腳幫助平衡，雙腳已回到腳踏',1.5)
 }
}
function legPracticeHint(){
 const held=Number(!!keys.KeyD)-Number(!!keys.KeyA);
 const name=side=>touchRide?(side<0?'[左腿]':'[右腿]'):(side<0?' A ':' D ');
 const gyro=touchRide&&tiltSteering.enabled;
 const turn=legTurnSide();
 if(keys.KeyA&&keys.KeyD)return '只按住彎內側的腿，另一腳留在腳踏';
 if(p.practiceLeg){
  if(!held)return '收腿中，讓腳回到腳踏';
  if(abs(p.steer)>.12&&turn===p.practiceLeg){
   const cue=p.dabFlash?'已點地穩車':'內腳幫助平衡';
   return cue+(gyro?'，手機轉回正中':'，讓車把回正')
  }
  return '放開'+name(p.practiceLeg)+'，收回腳踏'
 }
 if(p.v>5.5)return touchRide?'鬆開[油門]，慢下來再轉彎':'放開 ↑，慢下來再轉彎';
 if(legUnavailable(p))return '等車身穩定後再試';
 if(held&&held*p.leg<0)return '換腳中，保持按住';
 if(!turn&&p.steer*p.lean<0&&abs(p.lean)>.012)return '正在換邊，先讓車身回正';
 if(!held){
  if(p.leg)return '等腳回到腳踏，再試一次';
  if(p.skidFoot)return '後輪打滑，按住'+name(turn)+'準備撐地';
  const direction=turn||(abs(p.steer)>.12?Math.sign(p.steer):abs(p.lean)>.025?Math.sign(p.lean):1);
  return '按住'+name(direction)+'，伸出彎內腳幫助平衡'
 }
 if(turn&&turn!==held)return '放開'+name(held)+(turn<0?'，換左腿':'，換右腿');
 const direction=held<0?'左':'右';
 if(turn===held){
  if(gyro&&!p.skidFoot&&held*p.leg>=.9&&legBalance()<=balanceThreshold)return '保持伸腿，手機再向'+direction+'傾斜一些';
  return '保持伸腿，讓車身穩定'
 }
 const steer=touchRide?(gyro?'手機向'+direction+'傾斜':'輕點['+direction+'轉]'):'輕按 '+(held<0?'←':'→');
 return '保持伸腿，'+steer+'，用內腳穩住車身'
}
// 練習進度隨本趟保留。尚未落輪的嘗試只屬於當前車身，救援後重新判定。
// 在起步前也取樣。方向需維持片刻並回正，按鍵接管或訊號中斷時不記為感測練習。
function practiceAxis(state,input,response,h){
 if(state.done)return true;
 const side=input<-.26?-1:input>.26?1:0;
 const held=side&&response*side>.09;
 if(held){
  state.hold=side===state.side?state.hold+h:h;
  state.side=side;
  if(state.hold>=.10)state[side]=true
 }else state.hold=0;
 if(state[-1]&&state[1]&&abs(input)<.07&&abs(response)<.12)state.done=true;
 return !!state.done
}
function lessonMotion(h){
 const s=record.practice;
 if(!s||check!==0||p.pilot||p.fall||p.recovery||p.backTime||record.station?.result)return;
 const turn=keys.ArrowLeft||keys.ArrowRight?Number(!!keys.ArrowRight)-Number(!!keys.ArrowLeft):keys.tilt||0;
 if(!s.steering)s.steering=practiceAxis(s.turns??={},turn,p.steer,h);
 if(!s.balance)s.balance=practiceAxis(s.leans??={},p.bal,p.weight,h)
}
function motionHint(s){
 if(check!==0)return '';
 const gyro=touchRide&&tiltSteering.enabled;
 if(!s.steering){
  if(!gyro){
   if(!s.turns?.[-1])return '按住 ← 左轉，看看車把';
   if(!s.turns[1])return '按住 → 右轉，看看車把';
   return '放開方向鍵，車把回正'
  }
  if(!s.turns?.[-1])return '手機向左傾斜，看看車把';
  if(!s.turns[1])return '手機向右傾斜，看看車把';
  return '左右轉向　把手機轉回正中'
 }
 if(!s.balance){
  if(!gyro||!tiltSteering.hasPitch){
   if(!s.leans?.[-1])return '按住 W，重心前移';
   if(!s.leans[1])return '按住 S，重心後移';
   return '放開前後傾，重心回正'
  }
  if(!s.leans?.[-1])return '重心前移　把手機上緣往前推';
  if(!s.leans[1])return '重心後移　把手機上緣往自己拉';
  return '前後重心　回到原來的握姿'
 }
 return ''
}
function seatHint(){return '再按 C 回到坐姿'}
function lessonPractice(h){
 const skills=record.practice;
 if(!skills||check===plan.targets.length||record.station?.result)return;
 lessonAssist(h);
 const riding=p.v>1.2&&!p.air&&!p.walk.hold&&!p.stalled&&!p.neutral&&!p.fall;
 if(check===0&&skills.steering&&skills.balance&&riding&&p.gear===1&&!p.cranking&&p.pressure===1&&p.nav.metres>=8)skills.launch=true;
 if(check===10&&p.slowed&&!keys.ArrowDown&&p.braking<.08&&!p.fall&&!p.stalled)skills.brake=true;
 // 第八段先傳遞部分動力，再完整接合。鍵盤沒有類比行程，改練拉桿卸力後接油。
 if(check===7&&!skills.control){
  const valid=riding&&!p.cranking&&!p.shift&&!p.recovery&&!keys.ArrowDown&&p.v<7;
  if(!valid){p.featherTime=0;p.feathered=false}
  const working=touchRide?p.pressure>.01&&p.pressure<.99&&keys.ArrowUp&&p.throttle>.04&&p.throttle<.65:keys.Space;
  p.featherTime=valid&&working?(p.featherTime||0)+h:0;
  if(p.featherTime>=.22)p.feathered=true;
  if(p.feathered&&!keys.Space&&p.pressure===1&&keys.ArrowUp&&p.throttle>.04){
   skills.control=true;tell('動力接回　低速控車完成',1.4)
  }
 }
 if(check===10&&!p.slowed){
  // 低速開始煞車也要追蹤到放開，不能在車速降到步行速度時清除進度。
  if((riding||p.slowFrom!=null)&&!p.stalled&&!p.fall&&!p.recovery&&!p.air&&keys.ArrowDown&&!keys.ArrowUp){
   p.slowFrom??=p.v;
   if(p.slowFrom-p.v>=min(.8,p.slowFrom*.25)){p.slowed=true;tell('車速已降低，放開煞車',1.2)}
  }else p.slowFrom=null
 }
 // 終段要先騎行、拉離合煞停，再用一檔起步。蹬退、救援或滑行不算起步。
 if(check===11&&!skills.restart){
  if(p.air||p.stalled||p.neutral||p.recovery||p.walk.active||p.fall)p.rolled=p.stopped=false;
  else{
   if(riding)p.rolled=true;
   if(p.rolled&&p.v===0&&keys.ArrowDown&&keys.Space&&!p.pressure)p.stopped=true;
   if(p.stopped&&riding&&p.gear===1&&p.pressure===1&&!p.shift&&keys.ArrowUp&&!keys.ArrowDown){
    skills.restart=true;tell('停穩再起步完成',1.5)
   }
  }
 }
 // 完成選檔且到達該車的接合點就算完成。放手回彈與手動推回都不限制速度。
 if(p.lessonShift){
  if(p.neutral||p.stalled||p.fall||p.recovery||p.walk.hold)p.lessonShift=null;
  else if(!keys.Space&&!p.padShift&&p.pressure===1&&!p.shift){
   if(riding&&(!record.station||check===3)&&p.lessonShift==='upshift'&&p.gear===3&&!skills.third){
    skills.third=true;tell('升檔完成　已接合三檔',1.35)
   }
   const target=check===1&&p.gear===2?'upshift':check===4?'downshift':null;
   if(riding&&(!record.station||p.lessonShift===target)&&p.lessonShift!=='return'&&!skills[p.lessonShift]){
    skills[p.lessonShift]=true;
    tell((p.lessonShift==='upshift'?'升檔':'降檔')+'完成　離合器已接合',1.35)
   }
   p.lessonShift=null
  }
 }
 // 坡度也會改變視覺重心。逐段核對玩家輸入及實際身體回應，不能靠路面代勞。
 if(check===5&&!skills.transfer){
  const phase=p.transferPhase||0,side=[-1,1,0][phase];
  const matches=side?p.bal*side>.28&&p.shiftBody*side>.2:abs(p.bal)<.12&&abs(p.shiftBody)<.16;
  const stable=riding&&!p.activeLift&&!p.walk.drop&&!p.recovery&&!p.pilot;
  p.transferTime=stable&&matches?(p.transferTime||0)+h:0;
  if(p.transferTime>=.14){
   p.transferTime=0;p.transferPhase=phase+1;
   if(!side){skills.transfer=true;tell('重心回正，前後移動完成',1.4)}
  }
 }
 // 出腿、跌倒也會壓低站姿，只有玩家主動切回坐姿並坐穩才算完成。
 if(check===6&&!skills.stand&&!p.practiceLift&&!p.activeLift){
  const upright=riding&&p.standing&&p.stand>.8&&!p.backTime&&!p.recovery;
  p.standTime=upright?(p.standTime||0)+h:0;
  if(p.fall||p.backTime||p.recovery)p.awaitSeat=false;
  const bands=record.station?.bands;
  if(upright&&bands&&p.onBand)p.absorbed=true;
  if(!p.awaitSeat&&p.standTime>=1&&(!bands||p.absorbed&&p.nav.metres>bands.at(-1).m+1.5)){
   p.awaitSeat=true;p.requestSeat=false;tell(touchRide?'已通過緩衝帶　點 [坐下] 回到坐姿':'已通過緩衝帶　再按 C 回到坐姿',2)
  }
  // 站立必須在騎乘中完成。收油至停車時，主動切回坐姿並坐穩也應記錄。
  if(p.awaitSeat&&p.requestSeat&&!p.standing&&p.stand<.08&&!p.air&&!p.walk.drop&&abs(p.leg)<.05){
   skills.stand=true;p.awaitSeat=false;tell('站立騎乘完成　已回到坐姿',1.5)
  }
 }
 if(check!==9||skills.lift)return;
 if(!riding||p.recovery||p.backTime||p.pilot||p.stun){p.practiceLift='';return}
 if(p.activeLift&&p.lift>liftAngle&&liftMethods.includes(p.liftKind))p.practiceLift=p.liftKind;
 if(p.practiceLift&&!p.activeLift){
  if(!p.lift&&p.liftCool>0&&p.practiceLift===p.liftKind){
   skills.lift=p.practiceLift;tell(skills.lift+'完成　前輪已落地',1.6)
  }
  p.practiceLift=''
 }
}
// 柏油路一檔模擬測試的提示偏好，不限制車輛起輪、動作辨識或玩家選擇。
const popFirst=new Set(['GS','150','VR']);
const standFirst=new Set(['KLX','XG','SEROW','390','DT125']);
function liftChoice(){
 return record.station?.method??(popFirst.has(b.code)?2:1)
}
function liftNote(){
 if(liftChoice()!==2&&popFirst.has(b.code))return '這款車較難抬輪，建議改用彈離合器。';
 if(liftChoice()===0&&standFirst.has(b.code))return '這款車坐姿較難抬輪，可試站孤。';
 return '任一方式抬輪再平穩落地即可。'
}
// 長一檔齒比的車在練習開始時多留一點滑行速度，讓雙指有時間操作。
function liftEntrySpeed(){return clamp(.31*b.road[0],3,4.4)}
function bodyCue(back){
 if(!touchRide)return back?'按 S 後移':'按 W 前移';
 if(tiltSteering.enabled&&tiltSteering.hasPitch)return back?'手機上緣後拉':'手機上緣前推';
 return back?'按住[後傾]':'按住[前傾]'
}
function centerCue(){
 return touchRide?(tiltSteering.enabled&&tiltSteering.hasPitch?'回到原來的握姿':'放開前後傾'):'放開 W、S'
}
function liftHint(){
 const gas=keys.ArrowUp,method=liftChoice();
 const cue=(mobile,key)=>touchRide?mobile:key;
 const ease=cue('鬆開[油門]','放開 ↑');
 if(p.activeLift){
  if(p.lift<=liftAngle&&!p.practiceLift&&p.pitchRate>0)return '前輪離地，準備收油';
  return gas?ease+'，讓前輪回落':bodyCue(false)+'，平穩落輪'
 }
 if(p.liftCool)return '前輪已落地，回正再試';
 if(p.gear>1)return cue('拉住[離合器]，降到一檔','拉住空白鍵按左 Ctrl，降到一檔');
 if(abs(p.leg)>.1)return '雙腳收回腳踏';
 if(abs(p.lean)>.17||abs(p.steer)>.22)return '回正車身，保持直線';
 if(keys.ArrowDown||p.v>8)return keys.ArrowDown&&p.v<5?cue('放開[煞車]','放開 ↓'):gas?ease+'，先減速':cue('下滑[煞車]減速','輕按 ↓ 減速');
 if(p.shift||p.shiftClutch)return '等離合器接合';
 if(p.impulse>.11&&p.clutch>0)return '動力接回中，保持後移';
 const pop=method===2||keys.Space;
 if(p.v<(pop?1:1.8)&&!keys.Space)return cue('輕推[油門]，先讓車前進','輕按 ↑，先讓車前進');
 if(!keys.Space&&p.pressure<1)return cue('放開[離合器]，接回動力','放開空白鍵，接回動力');
 if(!keys.Space&&method===0&&p.standing)return cue('點[坐下]，準備動力孤輪','按 C 坐下，準備動力孤輪');
 if(!keys.Space&&method!==0&&!p.standing)return cue('點[站立]，保持直行','按 C 站立，保持直行');
 if(p.standing&&p.stand<.8)return '站穩，保持直線';
 const extra=pop&&popFirst.has(b.code);
 if(p.shiftBody<(extra?.92:.55)||p.standing&&p.shiftBody*p.stand<=standThreshold)return bodyCue(true)+'，重心後移';
 if(pop){
  if(!keys.Space)return cue('按住[離合器]底部','按住空白鍵，拉離合器');
  if(!gas||gas<.7)return cue('保持拉住，上推[油門]補油','保持拉住，按 ↑ 補油');
  const charge=clutchCharge();
  if(charge<(b.code==='GS'?.87:.55)){
   if(p.throttle<.94)return cue('再推高[油門]，保持後移','按住 ↑，保持後移');
   if(p.rpm>b.rev*.965)return ease+'，減速後再試';
   return '保持補油，等轉速升高'
  }
  return cue('放開[離合器]回彈，油門先穩住','放開空白鍵，保持油門')
 }
 if(gas&&p.throttle>.93&&p.v>5.5)return ease+'，試試彈離合器';
 return cue('上推[油門]，抬輪就收油','短按 ↑，抬輪就收油')
}
function postureHint(){
 if(check===5){
  if(p.transferPhase===2)return centerCue()+'，回到中間';
  return p.transferPhase===1?bodyCue(true)+'，重心移向後輪':bodyCue(false)+'，讓前輪受力'
 }
 if(p.awaitSeat)return p.standing?(touchRide?'點[坐下]，回到坐姿':seatHint()):'正在坐穩';
 if(abs(p.leg)>.1)return '收腿，雙腳回到腳踏';
 if(record.station?.bands&&p.nav.metres>record.station.bands.at(-1).m+2&&!p.absorbed)return '錯過緩衝帶，點說明重練本項';
 if(!p.standing)return touchRide?'點[站立]，雙膝留出吸震空間':'按 C 站立，雙膝留出吸震空間';
 return '屈膝吸收起伏，站穩通過緩衝帶'
}
// 這幾段的路線由箭頭指引，操作提示優先留給油門和離合器。
function controlHint(){
 const s=record.practice,gas=keys.ArrowUp,brake=keys.ArrowDown;
 const hint=(pad,keyboard)=>touchRide?pad:keyboard;
 const pull=hint('按住[離合器]底部快速分離','按住空白鍵拉離合器');
 const release=hint('放開[離合器]，讓動力接回','放開空白鍵，輕點 ↑ 接回動力');
 const ease=hint('鬆開[油門]，讓車速降低','放開 ↑ 收油減速');
 const slow=hint('輕下滑[煞車]，逐漸加深','按 ↓ 煞車，車速降下來就放開');
 const coast=hint('放開[煞車]，保持低速','放開 ↓，保持低速');
 const fuel=hint('上滑一點[油門]，穩住車速','輕點 ↑，控制車速');
 if(check===5&&!s.transfer||check===6&&!s.stand)return postureHint();
 if(check===9&&!s.lift)return liftHint();
 if(check===2){
  if(record.station?.gates&&p.nav.metres<record.station.gates[0].m-30)return '跟著箭頭過彎，前往錐門';
  const n=record.station?.passed||0;
  if(n===3)return '已通過全部錐門';
  if(p.v<2&&!gas)return fuel;
  const side=n===1?'右':'左';
  const turn=touchRide?(tiltSteering.enabled?'手機向'+side+'傾斜':'輕點['+side+'轉]'):'輕點 '+(n===1?'→':'←');
  return '錐門 '+(n+1)+' / 3　'+turn+'，穿過'+side+'側錐門'
 }
 if(check===7){
  if(s.control)return '低速控車完成，保持平穩';
  if(p.v>=7)return gas?ease:slow;
  if(brake)return coast;
  if(p.feathered)return p.pressure<1?release:fuel;
  if(!touchRide)return keys.Space?'保持分離片刻，再放開空白鍵補油':pull;
  if(gas>.6)return '稍微收一點[油門]';
  if(p.pressure>=.99)return '從[離合器]頂端下拉到橘色帶';
  if(!gas)return '輕推[油門]，保持小開度';
  return p.pressure<=.01?'上推[離合器]到橘色帶中間':'穩住[離合器]和小油門片刻'
 }
 if(check===10){
  if(p.slowed||p.v<2){
   if(brake)return coast;
   if(p.v>4.5)return gas?ease:'保持收油，準備停車';
   return p.v<2?fuel:'保持低速，準備停車'
  }
  return gas?ease:slow
 }
 if(check===11){
  if(s.restart)return '保持低速，沿箭頭通過終點';
  if(p.stopped){
   if(brake)return hint('停穩了，放開[煞車]','停穩了，放開 ↓');
   if(p.gear>1)return keys.Space?hint('點[降檔]回一檔','按左 Ctrl 降到一檔'):pull;
   if(p.v===0&&p.pressure===1&&!gas)return pull;
   if(!gas)return fuel;
   return p.pressure<1?hint('上推[離合器]穿過橘色帶起步','放開空白鍵起步'):'穩住車身，平順起步'
  }
  if(!p.rolled&&p.v<.6)return '';
  if(gas)return ease;
  if(p.v>4.5)return slow;
  if(!keys.Space)return pull;
  return hint('保持分離，下滑[煞車]至停穩','保持拉桿，按 ↓ 煞停後放開 ↓')
 }
 return ''
}
// 教學卡與行進中的提示共用同一個狀態。每次只指出下一個動作，
// 換檔、起步和收腿都等車身實際回應，不能靠播放時間猜玩家的進度。
function touchLessonStep(warning){
 const s=record.practice,m=p.nav.metres,gas=keys.ArrowUp,brake=keys.ArrowDown;
 const pull='按住[離合器]底部快速分離';
 const release='放開[離合器]，保持入檔';
 const shift=up=>{
  if(gas&&(up||!keys.Space))return '鬆開[油門]，準備'+(up?'升':'降')+'檔';
  if(!up&&p.v>b.road[p.gear-2]*.975)return '先下滑[煞車]減速';
  if(!keys.Space)return pull;
  return up?'保持分離，點[升檔]入'+(p.gear===1?'二':'三')+'檔':'保持分離，點[降檔]降一檔'
 };
 if(p.fall||p.backTime||p.recovery)return '等待救援完成，再繼續練習';
 if(warning)return p.lessonOff?'沿箭頭回到路線，或點[救援]':p.walk.active?'退開後鬆開[煞車]':p.lessonBlock.reason+'，點[救援]回到路線';
 if(!check&&(p.ignitionPending||!p.stalled)&&(!s.steering||!s.balance))return motionHint(s);
 if(p.ignitionPending)return '點[發動]啟動引擎';
 if(p.cranking)return '發動中，等轉速穩定';
 if(p.stalled)return !p.neutral&&!keys.Space?p.gear+' 檔　按住[離合器]底部再發動':'點[發動]重新啟動';
 if(check===8&&!s.leg&&p.practiceLeg)return legPracticeHint();
 if(p.neutral)return keys.Space?'保持分離，點[升檔]入一檔':pull;
 if(p.lessonShift&&!p.walk.hold){
  // 手指已離開時讓滑桿自行回彈，取消高亮，避免引導玩家再去按一次。
  if(!keys.Space&&(ridePad.pull===null||p.pressure===1))return '離合器接合中…';
  if(p.lessonShift==='return')return '回到原檔，放開[離合器]';
  return p.lessonShift==='upshift'?'放開[離合器]回彈，順勢補油':'可輕補油，平順放開[離合器]'
 }
 if(p.awaitSeat&&!s.stand)return p.standing?'點[坐下]回到坐姿':'保持直行，等坐穩';
 if(check===11&&(p.stopped||p.rolled))return controlHint();
 if(p.v<.6||!check&&m<10&&p.pressure<1){
  if(brake)return '鬆開[煞車]準備起步';
  if(!gas&&p.v<.6&&p.pressure===1)return pull;
  if(!gas)return '上滑[油門]輕補油';
  if(!p.pressure)return '上推[離合器]到橘色帶';
  if(p.v<.1&&p.pressure<1)return '再上推一點[離合器]，讓車動起來';
  return p.pressure<1?'車動後放開[離合器]，讓拉桿回彈':'保持輕補油，沿箭頭直行'
 }
 const controls=controlHint();
 if(controls)return controls;
 if(check===8&&!s.leg)return legPracticeHint();
 if(check===0&&p.gear>1)return shift(false);
 if(check===1&&!s.upshift)return shift(p.gear===1);
 if(check===3&&p.gear>=3&&!s.third)return shift(false);
 if(check===3&&p.gear<3){
  // 收油後會稍微減速，留出餘裕讓左手拉至分離區，避免提示反覆跳回加油。
  if(p.v>=6)p.readyThird=true;
  if(p.v<4.5)p.readyThird=false;
  return p.gear===2&&!p.readyThird&&p.pressure===1&&!keys.Space?'上滑[油門]直線加速':shift(true)
 }
 if(check===4&&!s.downshift)return shift(p.gear<=1);
 if(!gas&&p.v<5)return '上滑[油門]輕補油，沿箭頭前進';
 return '穩住方向，沿綠色箭頭前進'
}
function lessonHint(warning=lessonWarning()){
 if(touchRide)return touchLessonStep(warning);
 if(warning)return warning;
 if(p.recovery)return '等待救援完成，再繼續練習';
 if(p.stalled&&!p.ignitionPending&&!p.fall&&!p.backTime)return restartHint();
 const skills=record.practice;
 if(check===8&&!skills.leg&&p.practiceLeg)return legPracticeHint();
 if(!check&&(!skills.steering||!skills.balance))return motionHint(skills);
 if(p.ignitionPending)return '目前在 N 檔　按 E 發動引擎';
 if(p.cranking)return voiceFor(b).ignition.crank?'啟動馬達帶轉中…':'踩發踏桿帶轉中…';
 if(p.neutral)return keys.Space?'按左 Shift 入一檔':'按住空白鍵拉離合器，再按左 Shift 入一檔';
 if(p.lessonShift&&!p.walk.hold){
  const up=p.lessonShift==='upshift';
  if(!keys.Space)return '離合器接合中…';
  if(p.lessonShift==='return')return '回到原檔，放開空白鍵';
  return up?'升檔　放開空白鍵，順勢按 ↑ 補油':'降檔　放開空白鍵平順接合，保持收油'
 }
 if(p.awaitSeat&&p.standing&&check===6)return seatHint();
 if(check===11&&(p.stopped||p.rolled))return controlHint();
 if(p.v<.6){
  if(keys.ArrowDown)return '放開 ↓，按住空白鍵準備起步';
  if(!keys.Space&&!keys.ArrowUp)return '按住空白鍵，再按 ↑ 補油起步';
  return keys.ArrowUp?'保持 ↑，放開空白鍵起步':'按住 ↑ 補油，放開空白鍵起步'
 }
 const controls=controlHint();
 if(controls)return controls;
 const down=p.gear>1&&p.v>b.road[p.gear-2]*.975?'先按 ↓ 減速，車速降低後再降檔':
  keys.Space?'保持拉住，按左 Ctrl 降一檔':'收油，按住空白鍵按左 Ctrl 降一檔';
 if(check===8&&!skills.leg)return legPracticeHint();
 if(check===1&&!skills.upshift){
  if(p.gear!==1)return down;
  return keys.Space?'按左 Shift 入二檔':plan.instructions[1]
 }
 if(check===3){
  if(p.gear===1)return plan.instructions[1];
  if(p.gear===2){
   if(keys.Space)return '直線升三檔　按左 Shift 升檔';
   return p.v<6?'穩住方向，按 ↑ 加速再升三檔':plan.instructions[3]
  }
  return down
 }
 if(check===4&&!skills.downshift)return p.gear>1?down:plan.instructions[1];
 if(check===0)return p.gear>1?down:plan.instructions[0];
 return '沿綠色箭頭前進　點按 ← 或 → 修正方向'
}
let lessonReadAt=0;
function lessonHUD(){
 const skills=record.practice,done=check===plan.targets.length;
 const warning=lessonWarning();
 $('coach').classList.toggle('caution',!!warning);
 const tasks=practiceList();
 const task=tasks.find(([key,,i])=>i===check&&!skills[key]);
 const earned=tasks.find(([key,,i])=>i===check&&skills[key]);
 const badge=earned&&!task?'　✓ 完成':'';
 const title=done?'教學完成':pad(check+1)+' / '+plan.targets.length+'　'+lessonNames[check]+badge;
 const changed=$('lessonTitle').textContent!==title;
 hudText('lessonTitle',title);
 const complete=skills[lessonItems[check]?.[1]];
 const travel=(!record.drill||record.station?.shiftRun)&&complete&&!p.stalled&&!p.neutral&&!p.recovery&&!p.fall&&!warning;
 const titleDone=check===9?skills.lift:lessonNames[check];
 const hint=done?(record.drill?'本項練習結束，查看練習成果':orientationGuide.inCore?'完成試跑，接著認識騎乘介面':'教學已完成，可回到車庫'):
  travel?'✓ '+titleDone+'完成，沿箭頭騎過分段門':!warning&&record.drill&&complete?'✓ '+titleDone+'完成':lessonHint(warning);
 // 保留純文字供讀屏，僅提示改變時才產生鍵帽。
 const label=$('lessonText'),now=performance.now();
 // 新關卡、危險提示及停車時保留標題。穩定行進後只留下操作與方向。
 if(changed||label.dataset.hint!==hint)lessonReadAt=now;
 $('coach').classList.toggle('compact',!done&&!warning&&abs(p.v)>1.5&&now-lessonReadAt>3000);
 if(label.dataset.hint!==hint){
  label.dataset.hint=hint;
  if(touchRide){
   label.innerHTML=touchLessonMarkup(hint);
   cueLessonControls(label);
   return
  }
  label.replaceChildren();
  for(const part of hint.split(/(左 Shift|左 Ctrl|空白鍵|[↑↓←→]|\b[ACDEQRSVWXZ]\b)/g)){
   if(!part)continue;
   if(/^(左 Shift|左 Ctrl|空白鍵|[↑↓←→ACDEQRSVWXZ])$/.test(part)){
    const key=document.createElement('kbd');key.textContent=part;label.append(key)
   }else label.append(part)
  }
 }
}
// 完整教學逐段覆蓋一圈。結算後的單項重練可直接從該段的動作區開始。
const lessonItems=[
 // 名稱、成果、入場檔位、車速 m/s、距上個路段終點、練習長度
 ['發動與起步','launch',0,0,0,48],
 ['直線升二檔','upshift',1,5,0],
 ['繞錐轉向','gates',1,4,66,84],
 ['直線升三檔','third',2,7,0],
 ['降檔接合','downshift',3,7,0],
 ['重心轉移','transfer',2,6,4,75],
 ['站姿吸震','stand',1,4.5,74,49],
 ['低速控車','control',1,4,3,55],
 ['彎內腳平衡','leg',1,3,99,55],
 ['孤輪','lift',1,3,4,114],
 ['漸進煞車','brake',1,5.5,0,33],
 ['停穩再起步','restart',1,4,0,32]
];
const lessonNames=lessonItems.map(item=>item[0]);
const lessonSkills=lessonItems.map(([name,key],i)=>[key,name,i]);
let practiceMarkers;
function clearPracticeArea(){
 if(practiceMarkers)practiceMarkers.visible=false;
 record.station=null
}
// 共用一組實體錐筒與反光白帶，只在教學內定位。穿越用車身路徑判斷，
// 擦到軟錐只讓錐筒傾倒，不會把新手彈出路面或寫進場景的永久碰撞表。
function createPracticeMarkers(){
 const root=group(world),cone=new T.Group();
 box(cone,0x252e2d,0,.035,0,.39,.07,.39);
 for(const [bottom,top,color] of [[.06,.22,0xff5310],[.22,.30,0xfff9e7],[.30,.41,0xff5310],[.41,.48,0xfff9e7],[.48,.56,0xff5310]]){
  const radius=y=>.17-.24*y;
  mesh(cone,new T.CylinderGeometry(radius(top),radius(bottom),12),color,0,(top+bottom)/2,0)
 }
 bake(cone);
 const piece=cone.children[0],cones=new T.InstancedMesh(piece.geometry,piece.material,10);
 cones.castShadow=cones.receiveShadow=true;cones.frustumCulled=false;
 root.add(cones);
 const strips=new T.InstancedMesh(new T.BoxGeometry(1,.022,.19),mat(0x73fdd6),5);
 strips.frustumCulled=false;root.add(strips);
 return Object.assign(root,{cones,strips})
}
function setPracticeArea(i){
 const [,,,,offsetM,length]=lessonItems[i],shiftRun=i===1||i===3||i===4;
 const previous=plan.targets[i-1]?.metres||0;
 const from=record.drill?previous+offsetM:previous;
 const metres=record.drill&&!shiftRun?min(plan.targets[i].metres,from+length):plan.targets[i].metres;
 const end={...along(metres),metres};
 const area=record.station={from,end,shiftRun,props:[],passed:0};
 const root=practiceMarkers??=createPracticeMarkers();
 root.visible=true;
 const {cones,strips}=root;
 cones.count=strips.count=0;
 function gate(m,side,half){
  const a=along(m),pose=new T.Object3D();
  const place=d=>{
   const [x,z]=offset(a,d);
   pose.position.set(x,getHeight(x,z)+.035,z);
   pose.rotation.y=-a.heading;pose.updateMatrix()
  };
  for(const sign of [-1,1]){
   place(side+sign*half);
   area.props.push(pose.clone());
   cones.setMatrixAt(cones.count++,pose.matrix)
  }
  place(side);pose.scale.x=half*2;
  if(i===6&&m!==metres){pose.scale.y=2;pose.scale.z=4.2;pose.position.y-=.017}
  pose.rotation.z=Math.atan2(getHeight(...offset(a,side+half))-getHeight(...offset(a,side-half)),half*2);
  pose.updateMatrix();strips.setMatrixAt(strips.count++,pose.matrix);
  return {m,side,half,a}
 }
 if(i===2){
  const conesAt=previous+offsetM;
  area.gates=[gate(conesAt+18,-1.32,1.18),gate(conesAt+43,1.32,1.18),gate(conesAt+68,-1.32,1.18)]
 }
 else if(i===6){
  area.bands=[16,23,30].map(d=>gate(from+d,0,2.18));
 }
 else gate(from+min(12,(metres-from)*.26),0,min(1.52,width(along(from+8).s)-.18));
 gate(metres,0,min(1.62,width(end.s)-.2));
 cones.instanceMatrix.needsUpdate=strips.instanceMatrix.needsUpdate=true;
 previousFlag=-1;shadowMoved=true
}
function coneLine(m){
 const q=along(m);
 let shift=0;
 for(const {m:at,side} of record.station.gates)shift+=side*(1-smooth(2,20,abs(m-at)));
 const [x,z]=offset(q,shift);
 return {...q,x,z,d:shift}
}
function practiceCones(area,h){
 const cones=practiceMarkers.cones;
 for(let i=0;i<area.props.length;i++){
  const o=area.props[i];
  if(!o.falling&&(p.x-o.position.x)**2+(p.z-o.position.z)**2<.39**2){
   o.falling=true;
   if(i<6&&area.gates)area.hit=true
  }
  if(o.falling&&o.rotation.x> -1.38){
   o.rotation.order='YXZ';o.rotation.x=max(-1.38,o.rotation.x-h*6);
   o.position.y+=h*.38;o.updateMatrix();cones.setMatrixAt(i,o.matrix);
   cones.instanceMatrix.needsUpdate=true
  }
 }
 if(!area.gates||area.hit)return;
 const gate=area.gates[area.passed];
 if(!gate)return;
 const {a,half,side}=gate;
 const dx=p.x-a.x,dz=p.z-a.z,forward=dx*a.fx+dz*a.fz;
 if(forward>=0&&forward<.8&&cos(p.heading-a.heading)>.5&&p.v>0&&!p.air){
  if(abs(-dx*a.fz+dz*a.fx-side)>half-.22)area.hit=true;
  else if(++area.passed===area.gates.length)record.practice.gates=true;
  else chime()
 }
 if(p.nav.metres>gate.m+2&&gate===area.gates[area.passed])area.hit=true
}
function lessonStep(h){
 const area=record.station;
 if(!area||area.result||p.recovery||p.fall||p.backTime||p.finishShot)return;
 practiceCones(area,h);
 if(area.hit){
  area.missAge=(area.missAge||0)+h;
  if(area.missAge>.32)area.result='retry';
  return
 }
 const done=record.practice[lessonItems[check][1]];
 const exit=area.end;
 const atExit=p.nav.metres>=exit.metres-1&&p.nav.dist<max(2.5,width(exit.s))&&
   cos(p.heading-exit.heading)>.1&&(p.x-exit.x)*exit.fx+(p.z-exit.z)*exit.fz>=0;
 if(done&&!p.air&&!p.lessonShift&&!p.activeLift){
  area.settled=(area.settled||0)+h;
  if(record.drill&&!area.shiftRun&&area.settled>=.65||atExit)area.result='complete'
 }else if(atExit)area.result='retry';
 if(area.result==='complete'&&(record.drill||check===plan.targets.length-1)){
  check=plan.targets.length;area.result=null;chime(true);startFinishShot()
 }
}
// 轉場在物理迴圈外進行。上一段的油門、換檔佇列與未完成動作不能跨段。
function advancePractice(){
 const passed=record.station.result==='complete';
 if(passed)chime();
 pauseRide();
 startPractice(check+Number(passed),passed?'passed':'missed')
}
function startPractice(index,entry){
 $('modal').hidden=true;clearKeys();clearSpray();hideBoundary();plume.clear();rideLook.center(true);
 check=index;accum=hudTimer=notice=0;started=index>0;
 if(!index)for(const id of ['turns','leans','steering','balance','launch'])delete record.practice[id];
 $('toast').hidden=true;
 if(!index)firstView=true;
 setPracticeArea(index);
 const area=record.station;
 area.entry=entry;
 const q=along(area.from);
 resetState(q.s,!index);
 if(index){
  const [,,gear,speed]=lessonItems[index];
  p.heading=q.heading;p.neutral=false;p.gear=gear;p.v=min(index===9?liftEntrySpeed():speed,b.road[gear-1]*.8);
  p.vx=sin(q.heading)*p.v;p.vz=-cos(q.heading)*p.v;
  p.rpm=max(b.idle,p.v*b.rev/b.road[gear-1]);
  contactRide(0,true)
 }
 recordTrip();view(.01);hud(0);updateGuide(performance.now());updateMini(performance.now());renderer.render(world,camera);
 orientationGuide.briefing()
}
function retryLesson(index){
 if(!plan.lesson||mode!=='pause'||check!==plan.targets.length||!lessonItems[index])return;
 record.drill={saved:record.practice,index};
 record.practice={};
 startPractice(index,'retry')
}
function skipMissedPractice(){
 if(record.station?.entry!=='missed')return;
 if(record.drill||check===plan.targets.length-1){
  check=plan.targets.length;finishLesson()
 }else startPractice(check+1,'next')
}
const motionSkills=[['steering','左右轉向',0],['balance','前後重心',0],...lessonSkills];
function practiceList(){return motionSkills}
// 手機在同一塊區域切換成果與路段，避免系統選單在模擬橫向時轉回直向。
function touchLessonReport(list,first,note){
 const skills=record.practice,done=list.filter(([key])=>skills[key]).length;
 const name=i=>pad(i+1)+'　'+lessonNames[i];
 const items=list.map(([key,title,i])=>{
  const earned=!!skills[key];
  return '<button data-stage="'+i+'" class="'+(earned?'earned':'')+'" aria-label="'+title+'，'+
   (earned?'已練會':'可再練習')+'，選擇第 '+(i+1)+' 段"><span aria-hidden="true">'+(earned?'✓':'')+'</span>'+title+'</button>'
 }).join('');
 const stages=lessonNames.map((title,i)=>'<button data-stage="'+i+'"><b>'+pad(i+1)+'</b>'+title+'</button>').join('');
 const summary=note||'點選動作可重練該項目';
 const title=record.drill?'單段練習結束':'新手教學已完成';
 showBox(title,`<div id="lessonReport" class="touchResults">
   <div class="lessonTally"><strong>已練會　${done} / ${list.length}</strong><span>${summary}</span></div>
   <div id="skillGrid" class="lessonGrid" role="group" aria-label="練習成果" style="--columns:${list.length>9?4:3}">${items}</div>
   <div id="stageGrid" class="lessonGrid" role="group" aria-label="選擇練習項目" hidden>${stages}</div>
  </div>
  <div id="lessonAgain">
   <button id="lessonFrom" aria-expanded="false" aria-controls="stageGrid"><span></span>${icon('down')}</button>
   <button id="retryLesson">${icon('play')}單段練習</button>
  </div>`,'回到車庫',garageMode);
 const meta=document.createElement('span');
 meta.textContent=record.drill?name(record.drill.index):'練習 '+check+' / '+plan.targets.length;
 $('heading').append(meta);
 const report=$('lessonReport'),picker=$('lessonFrom'),retry=$('retryLesson');
 const grid=$('stageGrid'),cards=$('skillGrid'),caption=report.querySelector('.lessonTally span');
 function showStages(open){
  grid.hidden=!open;cards.hidden=open;
  picker.setAttribute('aria-expanded',open);
  caption.textContent=open?'選擇練習項目，已練會的動作會保留':summary;
  if(open)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 function select(index,skill){
  picker.value=index;
  picker.firstElementChild.textContent=name(index);
  picker.setAttribute('aria-label','選擇練習項目，'+name(index));
  // 陀螺儀動作與起步共用第一項，只標出點選或第一個尚未練會的動作。
  const match='[data-stage="'+index+'"]';
  const active=skill||cards.querySelector(match+':not(.earned)')||cards.querySelector(match);
  for(const card of cards.children)card.setAttribute('aria-pressed',card===active);
  for(const stage of grid.children)stage.setAttribute('aria-pressed',Number(stage.dataset.stage)===index);
  retry.setAttribute('aria-label','單段練習，'+name(index))
 }
 select(first);
 picker.onclick=()=>showStages(grid.hidden);
 report.onclick=e=>{
  const button=e.target.closest('[data-stage]');
  if(!button)return;
  select(Number(button.dataset.stage),grid.hidden?button:null);
  if(!grid.hidden){showStages(false);picker.focus({preventScroll:true})}
 };
 const escape=e=>{
  if(e.key==='Escape'&&!grid.hidden){
   e.stopPropagation();e.preventDefault();showStages(false);picker.focus({preventScroll:true})
  }
 };
 report.onkeydown=$('lessonAgain').onkeydown=escape;
 bindTurnedScroll(cards);bindTurnedScroll(grid)
}
function finishLesson(){
 pauseRide();
 if(!orientationGuide.afterRide())showLessonReport()
}
function showLessonReport(){
 const skills=record.practice;
 const list=practiceList();
 let feedback='';
 if(record.drill){
  const {saved,index}=record.drill;
  const tasks=list.filter(([, ,i])=>i===index);
  const missing=tasks.filter(([id])=>!skills[id]).map(([,name])=>name);
  feedback=missing.length?'可以再試試'+missing.join('、'):'完成本段練習';
  for(const [id] of motionSkills)if(saved[id]&&!skills[id])skills[id]=saved[id]
 }
 const first=list.find(([id])=>!skills[id])?.[2]??0;
 if(touchRide)touchLessonReport(list,first,feedback);
 else desktopLessonReport(list,first,feedback);
 if(orientationGuide.returning)$('accept').textContent='回車庫繼續導覽';
 $('retryLesson').onclick=()=>retryLesson(Number($('lessonFrom').value));
 $('close').onclick=garageMode
}
function desktopLessonReport(list,first,feedback){
 const skills=record.practice;
 if(record.drill)feedback='<p class="lastAttempt">'+lessonNames[record.drill.index]+'　·　'+feedback+'</p>';
 const results=list.map(([id,title])=>{
  return '<li class="'+(skills[id]?'earned':'')+'">'+(skills[id]?'✓ ':'○ ')+title+'</li>'
 }).join('');
 const options=lessonNames.map((title,i)=>'<option value="'+i+'"'+(first===i?' selected':'')+'>'+pad(i+1)+'　'+title+'</option>').join('');
 showBox(record.drill?'單段練習結束':'新手教學已完成','<div id="lessonReport">'+feedback+
  '<div class="row">停車場外環<span>練習 '+check+' / '+plan.targets.length+'</span></div>'+
  '<p>✓ 已練會　○ 可再練習</p><ul>'+results+'</ul>'+
  '<label for="lessonFrom">選一段再練，通過該段就回到這裡。已完成的項目會保留。</label>'+
  '<div><select id="lessonFrom">'+options+'</select><button id="retryLesson">單段練習</button></div></div>',
  '回到車庫',garageMode);
}
// 教學外環允許車身中心稍微越過路肩，保留停車場入口往林道的封線。
const lessonShoulder=.55;
// 車轍只描出轉彎所走的那一線。兩個路口之間另依完整幹道和東側巷口取界。
// 外推到標線、人行道與路側建物結束處，仍沿用其他路段原有的路肩。
function dinghuMargin(x,z){
 const d=dinghu.lateral(x,z),t=dinghu.along(x,z);
 let dd=d-clamp(d,-10.72,10.72),dt=t-clamp(t,-30,268);
 const lane=d-clamp(d,-56,0),end=t-clamp(t,-3.25,3.25);
 if(lane*lane+end*end<dd*dd+dt*dt){dd=lane;dt=end}
 return {x:dt*dinghu.fx-dd*dinghu.fz,z:dt*dinghu.fz+dd*dinghu.fx,dist:hypot(dd,dt)}
}
function lessonFence(ex){
 const q=nearest(p.x,p.z);
 const mouth=p.z>-6&&abs(p.x-3)<12;
 // 頂湖路右轉 76 巷，給出彎多一點走線空間，往巷內平順收回原路肩。
 const turn=tracks[33].pins[17];
 const apron=roadID(q.s)===33?1.6*smooth(turn-15,turn-3,q.s)*(1-smooth(turn+14,turn+38,q.s)):0;
 // 沿牆直路末段至北側右彎，跨關仍使用同一段路肩，出彎後逐漸收回。
 const pins=tracks[33].pins;
 const bend=roadID(q.s)===33?2*smooth(pins[3]-60,pins[3]-20,q.s)*(1-smooth(pins[7]+16,pins[8]-6,q.s)):0;
 let d=mouth?p.z+6:q.dist-width(q.s)-lessonShoulder-apron-bend;
 if(d<=0)return;
 const a=at(q.s);
 let nx=mouth?0:(p.x-a.x)/q.dist,nz=mouth?1:(p.z-a.z)/q.dist;
 if(p.x>334&&p.z<-120){
  const edge=dinghuMargin(p.x,p.z);
  if(!edge.dist)return;
  if(edge.dist<d){d=edge.dist;nx=edge.x/d;nz=edge.z/d}
 }
 p.x-=nx*d;p.z-=nz*d;
 const impact=max(0,p.vx*nx+p.vz*nz);
 ex.angle=atan2(nx,nz);
 const rear=p.walk.speed>0;
 edgeContact(ex,p.x+nx*.56,p.z+nz*.56,impact);
 lessonObstacle('碰到空氣牆',rear);
 p.vx-=nx*impact;p.vz-=nz*impact;p.v=min(p.v,hypot(p.vx,p.vz));
 if(p.v<.45||p.walk.speed){p.walk.atEdge=rear;p.walk.speed=p.v=p.vx=p.vz=0}
 else p.heading=atan2(p.vx,-p.vz)
}
