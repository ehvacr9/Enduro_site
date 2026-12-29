// 教學與探索共用實際道路，不把練習放進可排名、收藏的路線清單。
function openLesson(){
 if(mode!=='garage')return;
 leaveGaragePreview();
 showBox('新手教學',`<div id="lessonIntro">
  <div class="lessonOverview"><div class="lessonRoute"><strong>停車場外環</strong><b>${kmText(lessonRoute)}</b></div>
  <svg viewBox="0 0 420 188" role="img" aria-label="從停車場往北，沿圍牆順時針繞行，經頂湖路與 76 巷左轉回停車場">
   <path d="M93 157 L96 38 Q96 23 112 23 L247 25 L267 17 L303 87 L252 112 L239 148 L207 160 L101 157 Q93 157 93 165 L93 173" fill="none" stroke="#68918a" stroke-width="12" stroke-linejoin="round"/>
   <path d="M93 157 L96 38 Q96 23 112 23 L247 25 L267 17 L303 87 L252 112 L239 148 L207 160 L101 157 Q93 157 93 165 L93 173" fill="none" stroke="#e0f9cd" stroke-width="2" stroke-dasharray="5 6"/>
   <path d="M94 76l-8 14h16zM182 24l-14-8v16zM287 55l-13-9 15-7zM154 159l14-8v16z" fill="#ffb76c"/>
   <circle cx="93" cy="173" r="6" fill="#ff932e"/><g fill="#fbf4e4" font-size="14" font-weight="700">
   <text x="16" y="162">停車場</text><text x="307" y="55">頂湖路</text><text x="260" y="146">76 巷</text>
   <text x="128" y="90" fill="#b2cdc4">沿著綠色箭頭騎</text></g>
  </svg></div>
  <div class="lessonNotes">
  <p>跟著綠色箭頭沿柏油環線騎一圈，途中會依序提示 12 項練習。碰到安全錐或漏做動作都可以繼續騎。</p>
  <p>${touchRide?'點「關卡說明」':'按 <kbd>I</kbd>'}可查看目前的動作示範。繞完一圈可自由挑選想再練的動作。沒有車流，不計時、不排名，也不影響水晶球。</p>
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
 const drive=keys.ArrowUp&&!keys.ArrowDown&&!keys.Space&&p.pressure===1&&!p.neutral&&!p.stalled&&!p.cranking&&!p.shift&&!p.air&&!p.logStop;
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
// 只在遠端右迴轉與近端左迴轉練習。交叉口、進場和退出直線不要求伸腳。
function eightSide(loop,m,lead=0){
 return m>=loop.first-lead&&m<loop.right?1:m>=loop.second-lead&&m<loop.left?-1:0
}
// 只在彎內腳實際幫助平衡時記錄。可以預先按住，也可以進彎後才伸腿，
// 不要求踩地或撐到車身快倒。收回腳踏後才完成這項練習。
function lessonLeg(h,balance,contact){
 const skills=record.practice;
 if(!skills||skills.leg)return;
 const side=Number(!!keys.KeyD)-Number(!!keys.KeyA);
 const turn=legTurnSide();
 // 換邊時先解除上一側的成果待定狀態，反打過程車把與車身不同向時不判外腳。
 if(legUnavailable(p)||p.pilot||p.stalled||keys.KeyA&&keys.KeyD||
    side*p.practiceLeg<0||turn*p.practiceLeg<0&&side){
  p.practiceLeg=p.balanceTime=0;return
 }
 // 取本步轉向和輪胎計算後的結果。短暫點地可直接採計，純重心轉移須濾除單幀手震。
 const loop=record.station?.eight;
 const inside=!loop||p.nav.dist<3.5&&side===eightSide(loop,p.nav.metres)&&turn===side;
 const ready=inside&&side*p.leg>=.72&&p.v>=.42&&p.v<=5.5;
 p.balanceTime=ready&&turn===side&&balance>balanceThreshold?(p.balanceTime||0)+h:0;
 if(ready&&(contact>0||p.balanceTime>=.04))p.practiceLeg=side;
 if(p.practiceLeg&&!side&&!p.leg){
  if(loop){
   if(p.practiceLeg>0)skills.rightLeg=true;else skills.leftLeg=true;
   if(skills.rightLeg&&skills.leftLeg)skills.leg=true
  }else skills.leg=true;
  p.practiceLeg=0
 }
}
function legPracticeHint(){
 const held=Number(!!keys.KeyD)-Number(!!keys.KeyA);
 const name=side=>touchRide?(side<0?'[左腿]':'[右腿]'):(side<0?' A ':' D ');
 const gyro=touchRide&&tiltSteering.enabled;
 const turn=legTurnSide();
 if(keys.KeyA&&keys.KeyD)return '只長按彎內側的腿，另一腳留在腳踏';
 const loop=record.station?.eight,m=p.nav.metres;
 const side=loop&&eightSide(loop,m,1.8);
 if(p.practiceLeg){
  if(!held)return '收腿中，讓腳回到腳踏';
  if(loop){
   const end=p.practiceLeg>0?loop.right:loop.left;
   if(m>=end-2||p.practiceLeg!==side)return '放開'+name(p.practiceLeg)+(p.practiceLeg>0?'，回正穿過交叉點':'，回正離開 8 字');
   return (p.dabFlash?'已點地穩車':'內腳穩住')+'，沿箭頭繞過錐筒'
  }
  if(abs(p.steer)>.12&&turn===p.practiceLeg){
   const cue=p.dabFlash?'已點地穩車':'內腳幫助平衡';
   return cue+(gyro?'，手機轉回正中':'，讓車把回正')
  }
  return '放開'+name(p.practiceLeg)+'，收回腳踏'
 }
 if(loop&&m>=loop.left&&!held)return '沿箭頭離開 8 字，前往 76 巷';
 if(p.v>5.5)return touchRide?'鬆開[油門]，慢下來再轉彎':'放開 ↑，慢下來再轉彎';
 if(legUnavailable(p))return '等車身穩定後再試';
 if(loop){
  if(held&&held!==side)return '放開'+name(held)+'，收回腳踏';
  if(!side){
   if(m<loop.first)return '沿錐筒間的箭頭慢騎，先到遠端右迴轉';
   return '回正穿過中央，準備左迴轉'
  }
  if(!held){
   const dir=side>0?'右':'左';
   if(side>0?record.practice.rightLeg:record.practice.leftLeg)return '沿箭頭完成'+dir+'迴轉';
   return dir+'迴轉，長按'+name(side)+'幫助平衡'
  }
 }
 if(held&&held*p.leg<0)return '換腳中，保持按住';
 if(!turn&&p.steer*p.lean<0&&abs(p.lean)>.012)return '正在換邊，先讓車身回正';
 if(!held){
  if(p.leg)return '等腳回到腳踏，再試一次';
  if(p.skidFoot&&turn)return '後輪打滑，長按'+name(turn)+'準備撐地';
  const bend=delta(along(min(plan.targets[legLesson].metres,p.nav.metres+9)).heading-p.nav.heading);
  const direction=turn||(abs(p.steer)>.12?Math.sign(p.steer):abs(p.lean)>.025?Math.sign(p.lean):abs(bend)>.055?Math.sign(bend):0);
  if(!direction)return touchRide?'左彎長按[左腿]，右彎長按[右腿]':'左彎長按 A，右彎長按 D';
  return '長按'+name(direction)+'，伸出彎內腳穩住'+(direction<0?'左':'右')+'彎'
 }
 if(turn&&turn!==held)return '放開'+name(held)+(turn<0?'，換左腿':'，換右腿');
 const direction=held<0?'左':'右';
 if(held*p.leg<.72)return '保持長按，讓'+direction+'腿向前伸';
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
 if(!s||check!==0||p.pilot||p.fall||p.recovery||p.backTime)return;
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
  if(!s.leans?.[-1])return '手機稍微放平，練習前傾';
  if(!s.leans[1])return '手機稍微立起，練習後傾';
  return '回到原來的握姿，重心回正'
 }
 return ''
}
function seatHint(){return '再按 C 回到坐姿'}
function lessonPractice(h){
 const skills=record.practice;
 if(!skills||check===plan.targets.length)return;
 lessonAssist(h);
 const riding=p.v>1.2&&!p.air&&!p.walk.hold&&!p.stalled&&!p.neutral&&!p.fall;
 if(check===0&&riding&&p.gear===1&&!p.cranking&&p.pressure===1&&p.nav.metres>=8)skills.launch=true;
 if(check===10&&p.slowed&&!keys.ArrowDown&&p.braking<.08&&!p.fall&&!p.stalled)skills.brake=true;
 // 第八段先傳遞部分動力，再完整接合。鍵盤沒有類比行程，改練拉桿卸力後接油。
 if(check===7&&!skills.control){
  const valid=riding&&!p.cranking&&!p.shift&&!p.recovery&&!keys.ArrowDown&&p.v<7;
  if(!valid){p.featherTime=0;p.feathered=false}
  const working=touchRide?p.pressure>.01&&p.pressure<.99&&keys.ArrowUp&&p.throttle>.04&&p.throttle<.65:keys.Space;
  p.featherTime=valid&&working?(p.featherTime||0)+h:0;
  if(p.featherTime>=.22)p.feathered=true;
  if(p.feathered&&!keys.Space&&p.pressure===1&&keys.ArrowUp&&p.throttle>.04){
   skills.control=true;
  }
 }
 if(check===10&&!p.slowed){
  // 低速開始煞車也要追蹤到放開，不能在車速降到步行速度時清除進度。
  if((riding||p.slowFrom!=null)&&!p.stalled&&!p.fall&&!p.recovery&&!p.air&&keys.ArrowDown&&!keys.ArrowUp){
   p.slowFrom??=p.v;
   if(p.slowFrom-p.v>=min(.8,p.slowFrom*.25)){p.slowed=true;tell('車速已降低，放開煞車',1.2)}
  }else p.slowFrom=null
 }
 // 最後兩段連續減速。保留剛才的煞車輸入，允許手指先鬆開、車輪才停穩。
 // 停穩後可經過空檔或重新發動。救援定位、蹬退和空檔滑行本身不算起步。
 if(check>=10&&!skills.restart){
  if(p.fall||p.recovery||p.backTime||p.air){
   p.rolled=p.stopped=false;p.stopBrake=0
  }else{
   if(p.v>.45&&!p.walk.hold&&!p.stalled&&!p.neutral)p.rolled=true;
   if(p.rolled&&!p.stopped){
    p.stopBrake=keys.ArrowDown ? .55 : max(0,(p.stopBrake||0)-h);
    if(check===11&&p.stopBrake&&p.v<.12&&!p.walk.active&&!keys.ArrowUp&&
       (p.neutral||p.stalled||keys.Space||p.pressure<.02)){
     p.stopped=true;p.waitBrakeRelease=!!keys.ArrowDown
    }
   }
   if(check===11&&p.stopped&&p.v>.65&&!p.walk.hold&&!p.stalled&&!p.cranking&&
      !p.neutral&&p.gear===1&&p.pressure===1&&!p.shift&&keys.ArrowUp&&!keys.ArrowDown){
    skills.restart=true;
   }
  }
 }
 // 完成選檔且到達該車的接合點就算完成。放手回彈與手動推回都不限制速度。
 if(p.lessonShift){
  if(p.neutral||p.stalled||p.fall||p.recovery||p.walk.hold)p.lessonShift=null;
  else if(!keys.Space&&!p.padShift&&p.pressure===1&&!p.shift){
   if(riding&&(!record.station||check===3)&&p.lessonShift==='upshift'&&p.gear===3&&!skills.third){
    skills.third=true;
   }
   const target=check===1&&p.gear===2?'upshift':check===4?'downshift':null;
   if(riding&&(!record.station||p.lessonShift===target)&&p.lessonShift!=='return'&&!skills[p.lessonShift]){
    skills[p.lessonShift]=true;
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
   if(!side){skills.transfer=true;}
  }
 }
 // 出腿、跌倒也會壓低站姿，只有玩家主動切回坐姿並坐穩才算完成。
 if(check===standLesson&&!skills.stand&&!p.practiceLift&&!p.activeLift){
  const upright=riding&&p.standing&&p.stand>.8&&!p.backTime&&!p.recovery;
  p.standTime=upright?(p.standTime||0)+h:0;
  if(p.fall||p.backTime||p.recovery)p.awaitSeat=false;
  const bands=record.station?.bands;
  if(upright&&bands&&p.onBand)p.absorbed=true;
  if(!p.awaitSeat&&p.standTime>=1&&(!bands||p.nav.metres>bands.at(-1).m+1.5)){
   p.awaitSeat=true;p.requestSeat=false
  }
  // 站立必須在騎乘中完成。收油至停車時，主動切回坐姿並坐穩也應記錄。
  if(p.awaitSeat&&p.requestSeat&&!p.standing&&p.stand<.08&&!p.air&&!p.walk.drop&&abs(p.leg)<.05){
   p.awaitSeat=false;
   if(!bands||p.absorbed){skills.stand=true;}
  }
 }
 if(check!==9)return;
 // 後輪滾過橫木可能短暫騰空。等待觸地才計分，不能把跳過障礙認成孤輪。
 if(p.air&&p.overLog&&p.practiceLift&&!p.fall&&!p.backTime&&!p.recovery)return;
 if(p.air||p.walk.hold||p.stalled||p.neutral||p.fall||p.recovery||p.backTime||p.pilot||p.stun){
  p.practiceLift='';p.overLog=false;return
 }
 if(p.activeLift&&p.lift>liftAngle&&liftMethods.includes(p.liftKind)&&(p.liftKind!==liftMethods[2]||p.liftFromStop))p.practiceLift=p.liftKind;
 if(p.practiceLift&&!p.activeLift){
  if(!skills.lift&&!p.lift&&p.liftCool>0&&p.practiceLift===p.liftKind){
   if(!record.station?.logs||p.overLog){
    skills.lift=p.practiceLift;
   }else tell('前輪已抬起，試著越過下一根橫木',1.6)
  }
  p.practiceLift='';p.overLog=false
 }
}
// 柏油路一檔模擬測試的提示偏好，不限制車輛起輪、動作辨識或玩家選擇。
const popFirst=new Set(['GS','150','VR','KLX']);
const standFirst=new Set(['XG','SEROW','390','DT125']);
function liftChoice(){
 return record.station?.method??(popFirst.has(b.code)?2:standFirst.has(b.code)?1:0)
}
function liftNote(){
 if(b.code==='GS')return '這款車較難抬輪。可以從橫木兩側繞過，繼續騎完這一圈。';
 if(liftChoice()!==2&&popFirst.has(b.code))return '這台車較難抬起前輪，試試「彈離合器孤輪」。';
 if(liftChoice()===0&&standFirst.has(b.code))return '這款車坐姿較難抬輪，可試站孤。';
 return ['坐姿靠油門抬起前輪，越過橫木後落地。','站姿把重心移到後輪，再補油越過橫木。','先在橫木前停穩，補油後快速放開離合器。'][liftChoice()]
}
// 長一檔齒比的車在練習開始時多留一點滑行速度，讓雙指有時間操作。
function liftEntrySpeed(){return clamp(.31*b.road[0],3,4.4)}
function bodyCue(back){
 if(!touchRide)return back?'按 S 後移':'按 W 前移';
 if(tiltSteering.enabled&&tiltSteering.hasPitch)return back?'將手機後傾':'將手機前傾';
 return back?'按住[後傾]':'按住[前傾]'
}
function centerCue(){
 return touchRide?(tiltSteering.enabled&&tiltSteering.hasPitch?'回到原來的握姿':'放開前後傾'):'放開 W、S'
}
// 第九關約 32 公尺後開始入彎。保留站起的空間，五座減速丘集中在前段直線。
const humpOffsets=[12,17,22,27,32];
// 橫木距離以公尺計。讓補油較晚才卸載前輪的車多一點準備距離。
const logOffsets=[37,72,107];
function liftRunUp(){
 const slow=b.code==='390'||b.code==='DR-Z'||b.code==='XR650L'||b.code==='RALLY'||b.code==='YZ125';
 return (slow?4.1:3.1)+clamp(p.v*.29,.55,1.45)
}
function approachingPracticeLog(){
 return !p.overLog&&p.lift<.44&&record.station?.logs?.some(o=>o.m>p.nav.metres&&o.m-p.nav.metres<liftRunUp()+model.l+.45)
}
// 使用與橫木碰撞相同的輪心投影。退車期間多留一段距離才提示放手，避免來回閃爍。
function logRetreatHint(){
 if(check!==9||p.v>.5||p.air||p.activeLift||p.fall||p.recovery||p.backTime||p.cranking)return '';
 for(const {a,half} of record.station?.logs||[]){
  const dx=p.x-a.x,dz=p.z-a.z,yaw=delta(p.heading-a.heading);
  if(abs(yaw)>1.2||abs(dz*a.fx-dx*a.fz+model.l*sin(yaw))>half+.05)continue;
  const gap=-dx*a.fx-dz*a.fz-model.l*cos(yaw);
  // 動力孤輪和站孤要先有滾動速度，不能像靜止彈離合只退開一小步。
  const rolling=liftChoice()!==2,target=rolling?6.2:.67;
  if(gap<0||gap>(p.walk.active?target+1.35:rolling?3.6:.52))continue;
  if(gap>target)return touchRide?'已退開，放開[煞車]':'已退開，放開 ↓';
  if(p.waitBrakeRelease)return touchRide?'前輪太近，先鬆開[煞車]再後退':'前輪太近，先放開 ↓ 再後退';
  if(!keys.Space&&!p.neutral)return touchRide?'前輪太近，按住[離合器]底部準備後退':'前輪太近，按住空白鍵準備後退';
  if(rolling)return touchRide?'下拉[煞車]，後退留出助跑距離':'按住 ↓ 後退，留出助跑距離';
  return touchRide?'下拉[煞車]，往後退一點':'按住 ↓，往後退一點'
 }
 return ''
}
function liftHint(){
 const gas=keys.ArrowUp,method=liftChoice();
 const cue=(mobile,key)=>touchRide?mobile:key;
 const ease=cue('鬆開[油門]','放開 ↑');
 if(p.activeLift){
  if(approachingPracticeLog())return '前輪越過橫木後再收油';
  if(p.lift<=liftAngle&&!p.practiceLift&&p.pitchRate>0)return '前輪離地，準備收油';
  return gas?ease+'，讓前輪回落':bodyCue(false)+'，讓前輪落地'
 }
 if(p.liftCool)return '前輪已落地，重心回正';
 if(b.code==='GS'&&p.logStop)return '前輪受阻，先後退再從橫木兩側繞行';
 if(b.code==='GS'&&!record.drill&&!keys.Space)return '這款車較難抬輪，可以從橫木兩側繞行';
 if(p.gear>1)return shiftHint(false);
 if(abs(p.leg)>.1)return '雙腳收回腳踏';
 if(abs(p.lean)>.17||abs(p.steer)>.22)return '回正車身，保持直線';
 const wood=record.station?.logs?.find(o=>o.m>p.nav.metres+.5);
 const gap=wood?(p.x-wood.a.x)*-wood.a.fx-(p.z-wood.a.z)*wood.a.fz-model.l:0;
 const pop=method===2||keys.Space&&p.v<=.06&&p.standing;
 if(p.impulse>.11&&p.clutch>0)return '穩住油門，等前輪抬起';
 if(pop&&wood&&gap>=max(4,p.v*.9))return '一檔慢騎接近橫木，預留停車距離';
 if(pop&&p.v>.06){
  if(gas)return ease+'，準備停車';
  if(!keys.Space)return cue('按住[離合器]底部，準備停車','按住空白鍵，準備停車');
  return cue('下滑[煞車]，在橫木前停穩','按 ↓，在橫木前停穩')
 }
 if(keys.ArrowDown||p.v>8)return keys.ArrowDown&&p.v<(!pop&&wood?3.25:5)?cue('放開[煞車]','放開 ↓'):gas?ease+'，先減速':cue('下滑[煞車]減速','輕按 ↓ 減速');
 if(p.shift||p.shiftClutch)return '等離合器接合';
 if(pop&&p.v<=.06&&!keys.Space)return cue('停穩後按住[離合器]底部','停穩後按住空白鍵');
 if(!pop&&p.v<1.8&&!keys.Space)return cue('輕推[油門]，先讓車前進','輕按 ↑，先讓車前進');
 if(!keys.Space&&p.pressure<1)return cue('放開[離合器]，接回動力','放開空白鍵，接回動力');
 if(!pop&&method===0&&p.standing)return cue('點[坐下]，準備動力孤輪','按 C 坐下，準備動力孤輪');
 if((pop||method!==0)&&!p.standing)return cue('點[站立]，保持直行','按 C 站立，保持直行');
 if(p.standing&&p.stand<.8)return '站穩，保持直線';
 // 先收回過快的進場速度。開始補油後不因車速上升反覆要求減速。
 const runUp=liftRunUp();
 if(wood&&!pop&&gap>runUp&&p.v>3.6)return gas?ease+'，一檔慢慢接近':cue('輕下滑[煞車]，放慢再抬輪','輕按 ↓，放慢再抬輪');
 if(wood&&!pop&&gap<runUp+max(2.3,p.v*.72)){
  if(p.shiftBody<.55)return bodyCue(true)+'，讓重心移向後輪';
  if(gap>runUp)return '保持後傾，準備補油'
 }
 if(wood&&gap>runUp&&p.v>.06){
  if(p.v<2.6&&!gas)return cue('輕推[油門]靠近橫木','輕按 ↑ 靠近橫木');
  return pop?'慢騎靠近橫木，準備停車':'對準橫木，靠近再抬前輪'
 }
 const extra=pop&&popFirst.has(b.code);
 if(p.shiftBody<(extra?.92:.55)||p.standing&&p.shiftBody*p.stand<=standThreshold)return bodyCue(true)+'，讓重心移向後輪';
 if(pop){
  if(!keys.Space)return cue('按住[離合器]底部','按住空白鍵，拉離合器');
  if(!gas||gas<.7)return cue('離合器按住不放，上推[油門]','按住空白鍵，按 ↑ 補油');
  const charge=clutchCharge();
  if(charge<.95){
   if(p.throttle<.96)return cue('保持後傾，再上推[油門]','按住 ↑，保持後移');
   return '穩住油門，等轉速升高'
  }
  return cue('放開[離合器]，油門保持不動','放開空白鍵，保持油門')
 }
 if(gas&&p.throttle>.93&&p.v>5.5&&!wood)return ease+'，試試彈離合器';
 if(wood)return cue('現在上推[油門]到底，越過橫木再收油','現在按住 ↑ 抬輪，越過橫木再收油');
 return cue('上推[油門]，前輪抬起就鬆手','短按 ↑，抬輪就收油')
}
function postureHint(){
 if(check===5){
  if(p.transferPhase===2)return centerCue()+'，回到中間';
  return p.transferPhase===1?bodyCue(true)+'，重心移向後輪':bodyCue(false)+'，讓前輪受力'
 }
 if(p.awaitSeat)return p.standing?(touchRide?'點[坐下]，回到坐姿':seatHint()):'正在坐穩';
 if(abs(p.leg)>.1)return '收腿，雙腳回到腳踏';
 if(!p.standing&&record.station?.bands&&p.nav.metres>record.station.bands.at(-1).m+2)return '沿綠色箭頭繼續騎乘';
 if(!p.standing)return touchRide?'點[站立]，雙膝留出吸震空間':'按 C 站立，雙膝留出吸震空間';
 return record.station?.bands&&p.nav.metres>record.station.bands.at(-1).m?'保持站立，讓車身穩定':'膝蓋微彎，站著通過黑黃減速丘'
}
// 這幾段的路線由箭頭指引，操作提示優先留給油門和離合器。
function controlHint(){
 const s=record.practice,gas=keys.ArrowUp,brake=keys.ArrowDown;
 const hint=(pad,keyboard)=>touchRide?pad:keyboard;
 const pull=hint('按住[離合器]底部','按住空白鍵拉離合器');
 const release=hint('放開[離合器]，讓動力接回','放開空白鍵，接回動力');
 const ease=hint('鬆開[油門]，讓車速降低','放開 ↑ 收油減速');
 const slow=hint('輕下滑[煞車]，逐漸加深','輕按 ↓ 減速');
 const coast=hint('放開[煞車]，保持低速','放開 ↓，保持低速');
 const fuel=hint('上滑一點[油門]，穩住車速','輕點 ↑，控制車速');
 if(check===5&&!s.transfer||check===standLesson&&!s.stand)return postureHint();
 if(check===9&&!s.lift)return liftHint();
 if(check===2){
  if(record.station?.gates&&p.nav.metres<record.station.gates[0].m-30)return '跟著箭頭過彎，前往安全錐';
  const n=record.station?.passed||0;
  if(n===3)return '回正車身，沿箭頭前進';
  if(p.v<2&&!gas)return fuel;
  const side=n===1?'右':'左';
  const turn=touchRide?(tiltSteering.enabled?'手機向'+side+'傾斜':'輕點['+side+'轉]'):'輕點 '+(n===1?'→':'←');
  return '繞錐 '+(n+1)+' / 3　'+turn+'，從'+side+'側繞過'
 }
 if(check===7){
  if(s.control)return '低速控車完成，保持平穩';
  if(p.v>=7)return gas?ease:slow;
  if(brake)return coast;
  if(p.feathered)return p.pressure<1?release:fuel;
  if(!touchRide)return keys.Space?'保持分離片刻':pull;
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
  if(s.restart)return parkingHint();
  if(p.stopped){
   if(brake)return hint('停穩了，放開[煞車]','停穩了，放開 ↓');
   if(p.gear>1)return keys.Space?hint('點[降檔]回一檔','按左 Ctrl 降到一檔'):pull;
   if(p.v<.1&&!keys.Space&&p.pressure===1&&!gas)return pull;
   if(!gas)return fuel;
   return p.pressure<1?hint('上推[離合器]穿過橘色帶起步','放開空白鍵起步'):'穩住車身，平順起步'
  }
  if(!p.rolled&&p.v<.6)return '';
  if(gas)return ease;
  if(p.v>4.5)return slow;
  if(!keys.Space&&p.pressure>.01)return pull;
  return hint('下滑[煞車]至停穩','按 ↓ 煞停')
 }
 return ''
}
// 教學卡與行進中的提示共用同一個狀態。每次只指出下一個動作，
// 換檔、起步和收腿都等車身實際回應，不能靠播放時間猜玩家的進度。
function shiftHint(up){
 const cue=(pad,key)=>touchRide?pad:key;
 if(keys.ArrowUp&&(up||!keys.Space))return cue('鬆開[油門]','放開 ↑')+'，準備'+(up?'升':'降')+'檔';
 if(!up&&p.v>b.road[p.gear-2]*.975)return cue('先下滑[煞車]減速','先按 ↓ 減速');
 if(!keys.Space)return cue('按住[離合器]底部','按住空白鍵拉離合器');
 if(!up)return cue('點[降檔]降一檔','按左 Ctrl 降一檔');
 return cue('點[升檔]','按左 Shift')+'入'+(p.gear===1?'二':'三')+'檔'
}
function touchLessonStep(warning){
 const s=record.practice,m=p.nav.metres,gas=keys.ArrowUp,brake=keys.ArrowDown;
 const pull='按住[離合器]底部';
 if(p.fall||p.backTime||p.recovery)return '等待救援完成，再繼續練習';
 if(warning)return p.lessonOff?'沿箭頭回到路線，或點[救援]':p.walk.active?'退開後鬆開[煞車]':p.lessonBlock.reason+'，點[救援]回到路線';
 if(!check&&p.ignitionPending&&(!s.steering||!s.balance))return motionHint(s);
 if(p.ignitionPending)return '點[發動]啟動引擎';
 if(p.cranking)return '發動中，等轉速穩定';
 if(p.stalled)return !p.neutral&&!keys.Space?p.gear+' 檔　按住[離合器]底部再發動':'點[發動]重新啟動';
 if(check===legLesson&&!s.leg&&p.practiceLeg)return legPracticeHint();
 if(p.neutral)return keys.Space?'繼續按住，點[升檔]入一檔':pull;
 if(p.lessonShift&&!p.walk.hold){
  // 手指已離開時讓滑桿自行回彈，取消高亮，避免引導玩家再去按一次。
  if(!keys.Space&&(ridePad.pull===null||p.pressure===1))return '離合器接合中…';
  if(p.lessonShift==='return')return '回到原檔，放開[離合器]';
  return p.lessonShift==='upshift'?'放開[離合器]，再輕補油':'可輕補油，平順放開[離合器]'
 }
 if(check===standLesson&&p.awaitSeat&&!s.stand)return p.standing?'點[坐下]回到坐姿':'保持直行，等坐穩';
 if(check===9&&(p.logStop||!s.lift&&(liftChoice()===2||p.activeLift||p.impulse>.11)))return liftHint();
 if(check===11&&(p.stopped||p.rolled))return controlHint();
 if(p.v<.6||!check&&m<10&&p.pressure<1){
  if(brake)return '鬆開[煞車]準備起步';
  if(!gas&&p.v<.6&&p.pressure===1)return pull;
  if(!gas)return '上滑[油門]輕補油';
  if(!p.pressure)return '上推[離合器]到橘色帶';
  if(p.v<.1&&p.pressure<1)return '再上推一點[離合器]，讓車動起來';
  return p.pressure<1?'車子動了，放開[離合器]':'保持輕補油，沿箭頭直行'
 }
 const controls=controlHint();
 if(controls)return controls;
 if(check===legLesson&&!s.leg)return legPracticeHint();
 if(check===0&&p.gear>1)return shiftHint(false);
 if(check===1&&!s.upshift&&p.gear<2)return shiftHint(true);
 if(check===3&&p.gear<3){
  // 收油後會稍微減速，留出餘裕讓左手拉至分離區，避免提示反覆跳回加油。
  if(p.v>=6)p.readyThird=true;
  if(p.v<4.5)p.readyThird=false;
  return p.gear===2&&!p.readyThird&&p.pressure===1&&!keys.Space?'上滑[油門]直線加速':shiftHint(true)
 }
 if(check===4&&!s.downshift&&p.gear>1)return shiftHint(false);
 if(!gas&&p.v<5)return '上滑[油門]輕補油，沿箭頭前進';
 return '穩住方向，沿綠色箭頭前進'
}
function lessonHint(warning=lessonWarning()){
 if(!warning&&check===9){
  const retreat=logRetreatHint();
  if(retreat)return retreat
 }
 if(!warning&&!p.fall&&!p.recovery&&!p.cranking&&!p.backTime){
  if(p.walk.locked>=pushDelay)return touchRide?'按住[離合器]底部，讓後輪能轉動':'按住空白鍵，讓後輪能轉動';
  if(p.walk.hold)return touchRide?'退開後，鬆開[煞車]停止':'退開後，放開 ↓ 停止'
 }
 if(touchRide)return touchLessonStep(warning);
 if(warning)return warning;
 if(p.recovery)return '等待救援完成，再繼續練習';
 if(p.stalled&&!p.ignitionPending&&!p.fall&&!p.backTime)return restartHint();
 const skills=record.practice;
 if(check===legLesson&&!skills.leg&&p.practiceLeg)return legPracticeHint();
 if(!check&&p.ignitionPending&&(!skills.steering||!skills.balance))return motionHint(skills);
 if(p.ignitionPending)return '目前在 N 檔　按 E 發動引擎';
 if(p.cranking)return voiceFor(b).ignition.crank?'啟動馬達帶轉中…':'踩發踏桿帶轉中…';
 if(p.neutral)return keys.Space?'按左 Shift 入一檔':'按住空白鍵拉離合器';
 if(p.lessonShift&&!p.walk.hold){
  const up=p.lessonShift==='upshift';
  if(!keys.Space)return '離合器接合中…';
  if(p.lessonShift==='return')return '回到原檔，放開空白鍵';
  return up?'升檔　放開空白鍵接回動力':'降檔　放開空白鍵平順接合'
 }
 if(p.awaitSeat&&p.standing&&check===standLesson)return seatHint();
 if(check===9&&(p.logStop||!skills.lift&&(liftChoice()===2||p.activeLift||p.impulse>.11)))return liftHint();
 if(check===11&&(p.stopped||p.rolled))return controlHint();
 if(p.v<.6){
  if(keys.ArrowDown)return '放開 ↓，準備起步';
  if(!keys.Space&&!keys.ArrowUp)return '按住空白鍵拉離合器';
  return !keys.ArrowUp?'按住 ↑ 輕補油':keys.Space?'放開空白鍵起步':'沿箭頭前進'
 }
 const controls=controlHint();
 if(controls)return controls;
 if(check===legLesson&&!skills.leg)return legPracticeHint();
 if(check===1&&!skills.upshift&&p.gear<2)return shiftHint(true);
 if(check===3&&!skills.third&&p.gear<3){
  if(p.gear===2&&p.v<6&&!keys.Space)return '按 ↑ 直線加速';
  return shiftHint(true)
 }
 if(check===4&&!skills.downshift&&p.gear>1)return shiftHint(false);
 if(check===0)return p.gear>1?shiftHint(false):'直行練習　沿箭頭前進';
 return '沿綠色箭頭繼續騎乘'
}
let lessonReadAt=0;
// 只讀取已由物理判定的成果，重看說明、重繪或重試不重播舊成果。
const lessonPraise={
 steering:'左右轉向完成',balance:'前後重心完成',launch:'一檔起步成功',upshift:'二檔已接合',
 gates:'繞錐完成',third:'三檔已接合',downshift:'降檔已接合',transfer:'重心已回正',
 stand:'吸震完成，已坐回',control:'半離合控車完成',leg:'左右迴轉完成，已收腳',
 lift:'前輪平穩落地',brake:'減速完成',restart:'停穩再起步成功'
};
let praisedRun,praisedMask=0,praiseUntil=0;
function lessonPraiseHUD(tasks,skills,hide,now){
 const message=$('lessonEarned');
 let mask=0,latest='';
 for(let i=0;i<tasks.length;i++){
  const key=tasks[i][0];
  if(!skills[key])continue;
  mask|=1<<i;
  if(!(praisedMask&(1<<i)))latest=key
 }
 if(praisedRun!==skills||hide)praiseUntil=0;
 else if(latest){
  message.textContent='✓ '+lessonPraise[latest];
  praiseUntil=now+1500
 }
 praisedMask=mask;praisedRun=skills;
 hudHidden('lessonEarned',now>=praiseUntil);
 hudHidden('lessonTitle',now<praiseUntil)
}
function parkingHint(){
 const toTurn=plan.stages[2].end-p.nav.metres;
 return toTurn>22?'沿箭頭慢騎，準備左轉':toTurn> -3?'左轉進停車場，沿箭頭通過入口':'直行進入停車場'
}
function lessonHUD(){
 const skills=record.practice,done=check===plan.targets.length;
 const warning=lessonWarning();
 $('coach').classList.toggle('caution',!!warning);
 const tasks=practiceList();
 const task=tasks.find(([key,,i])=>i===check&&!skills[key]);
 const earned=tasks.find(([key,,i])=>i===check&&skills[key]);
 const badge=earned&&!task?'　✓ 完成':'';
 const counter=orientationGuide.inCore?'':pad(check+1)+' / '+plan.targets.length+'　';
 // 第一人稱也能分辨伸腿、實際支撐與收腳，沿用物理引擎判定。
 const foot=check===legLesson&&!skills.leg&&!p.fall&&!p.recovery&&!p.stalled;
 const support=foot&&p.practiceLeg;
 const legState=support?(!keys.KeyA&&!keys.KeyD?'收腳中':p.dabFlash?'點地撐住':'內腳穩住'):
  foot&&abs(p.leg)>.05?(p.leg<0?'左腿':'右腿')+(keys.KeyA||keys.KeyD?'伸出':'收回'):'';
 $('coach').classList.toggle('supported',!!support);
 const legs=foot&&record.station?.eight&&!legState?(skills.rightLeg?'右腳 ✓':skills.leftLeg?'左腳 ✓':''):'';
 const title=done?'教學完成':counter+lessonNames[check]+(legState||legs?' · '+(legState||legs):badge);
 const changed=$('lessonTitle').textContent!==title;
 hudText('lessonTitle',title);
 const complete=skills[lessonItems[check]?.[1]];
 const travel=complete&&!p.logStop&&!p.stalled&&!p.neutral&&!p.recovery&&!p.fall&&!warning&&p.v>=.6&&!p.lessonShift;
 const hint=done?(record.drill?'本項練習結束，查看練習成果':'教學已完成，可回到車庫'):
  !warning&&check===11&&p.v>.6&&!p.stalled&&p.nav.metres>plan.stages[2].end-20?parkingHint():
  travel?(check===11?parkingHint():check===9&&record.station?.logs?.some(o=>o.m>p.nav.metres)?'下一根可再抬輪，或從兩側繞過':'沿綠色箭頭繼續騎乘'):lessonHint(warning);
 // 保留純文字供讀屏，僅提示改變時才產生鍵帽。
 const label=$('lessonText'),now=performance.now();
 lessonPraiseHUD(tasks,skills,done||warning||p.fall||p.recovery,now);
 // 新關卡、危險提示及停車時保留標題。穩定行進後只留下操作與方向。
 if(changed||label.dataset.hint!==hint)lessonReadAt=now;
 $('coach').classList.toggle('compact',!done&&!legState&&!warning&&now>=praiseUntil&&abs(p.v)>1.5&&now-lessonReadAt>3000);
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
// 完整環線與單段練習共用同一組地標、路段與通過條件。
const lessonItems=[
 // 名稱、成果、入場檔位、車速 m/s
 ['發動與起步','launch',0,0],
 ['直線升二檔','upshift',1,5],
 ['繞錐轉向','gates',1,4],
 ['直線升三檔','third',2,7],
 ['降檔接合','downshift',3,7],
 ['重心轉移','transfer',2,6],
 ['8 字迴轉與出腿','leg',1,3],
 ['低速控車','control',1,4],
 ['站姿吸震','stand',1,4.5],
 ['孤輪','lift',1,3],
 ['漸進煞車','brake',1,5.5],
 ['停穩再起步','restart',1,4]
];
const legLesson=lessonItems.findIndex(item=>item[1]==='leg'),standLesson=lessonItems.findIndex(item=>item[1]==='stand');
const lessonNames=lessonItems.map(item=>item[0]);
const lessonSkills=lessonItems.map(([name,key],i)=>[key,name,i]);
let practiceMarkers;
function clearPracticeArea(){
 if(practiceMarkers)practiceMarkers.visible=false;
 record.station=null
}
// 低矮、寬底的反光安全錐交錯擺在路邊。整圈共用一批實例，換提示時不搬動路標。
function practiceStrip(log){
 const pieces=new T.Group();
 if(log){
  // 實際直徑 18 cm，兩端的紅白識別帶讓騎士能從車頭看出橫木寬度。
  const wrap=(x,w,r,c)=>rod(pieces,c,[x-w/2,.09,0],[x+w/2,.09,0],r,r,16);
  wrap(0,2.8,.09,0x93512a);
  for(const side of [-1,1]){
   wrap(1.4*side,.014,.082,0xedb67b);
   wrap(1.19*side,.28,.094,0xfff5cf);
   wrap(1.19*side,.13,.097,0xf05014);
   box(pieces,0x342b23,1.29*side,.026,0,.26,.052,.34)
  }
 }else{
  // 用輪胎取樣的同一條曲線做橡膠模組，黑黃分段、中央固定螺絲與端蓋一起合批。
  const block=4.36/11;
  for(let i=-5;i<=5;i++){
   const color=i%2?0x191c1c:0xffc515;
   for(let j=-4;j<4;j++){
    const a=humpHeight(j*.14),b=humpHeight((j+1)*.14);
    box(pieces,color,i*block,(a+b)/2-.007,(j+.5)*.14,block-.003,.016,hypot(.14,b-a)+.002,-atan2(b-a,.14))
   }
   for(const s of [-1,1])rod(pieces,0x393d3e,[i*block-.12*s,.043,0],[i*block-.12*s,.048,0],.018,.018,6)
  }
 }
 bake(pieces);
 const part=pieces.children[0],batch=new T.InstancedMesh(part.geometry,part.material,log?logOffsets.length:humpOffsets.length);
 batch.frustumCulled=false;batch.receiveShadow=batch.castShadow=true;
 return batch
}
function placePracticeStrips(batch,from,distances,half){
 const pose=new T.Object3D();
 const sites=distances.map((d,id)=>{
  const m=from+d,a=along(m);
  pose.position.set(a.x,getHeight(a.x,a.z)+.009,a.z);
  const slope=atan2(getHeight(...offset(a,half))-getHeight(...offset(a,-half)),half*2);
  const pitch=atan2(getHeight(a.x+a.fx,a.z+a.fz)-getHeight(a.x-a.fx,a.z-a.fz),2);
  pose.rotation.set(pitch,-a.heading,slope,'YXZ');pose.updateMatrix();batch.setMatrixAt(id,pose.matrix);
  return {m,a,half}
 });
 batch.instanceMatrix.needsUpdate=true;shadowMoved=true;
 return sites
}
function practiceCone(pose){
 return {pose,origin:pose.position.clone(),yaw:pose.rotation.y,fallen:false,touched:false,moving:false,contacts:0,angle:0,squeeze:0}
}
// 內圈擋住切彎路徑，外圈勾出兩段髮夾彎。逐點避開進場、交叉和共用的出場線。
function figureEightCones(loop){
 const markers=[];
 function add(d,t){
  const [x,z]=dinghu.point(d,t);
  if(loop.points.some(q=>(q.x-x)**2+(q.z-z)**2<1.92**2))return;
  const pose=new T.Object3D();
  pose.position.set(x,getHeight(x,z)+.018,z);
  pose.rotation.y=-atan2(dinghu.fx,-dinghu.fz);
  markers.push(practiceCone(pose))
 }
 for(const sign of [-1,1]){
  const center=sign<0?loop.near:loop.far;
  add(0,center);
  for(let i=-2;i<=3;i++){
   const a=i*PI/3,r=loop.radius-2.2;
   add(r*sin(a),center+sign*r*cos(a))
  }
  for(let i=-4;i<=4;i++){
   const a=i*PI/6,r=loop.radius+2.2;
   add(r*sin(a),center+sign*r*cos(a))
  }
  add(sign*3.5,(loop.near+loop.far)/2)
 }
 return markers
}
function createPracticeMarkers(){
 const root=group(world),cone=new T.Group(),props=[];
 box(cone,0x202626,0,.029,0,.47,.058,.47);
 box(cone,0xfc5912,0,.065,0,.425,.027,.425);
 for(const [lo,hi,color] of [[.078,.20,0xff5e10],[.20,.28,0xfff9e7],[.28,.36,0xff5e10],[.36,.43,0xfff9e7],[.43,.50,0xff5e10]]){
  const radius=y=>.216-.366*y;
  // 第三個參數是高度，第四個才是圓周分段數。相鄰色帶共用邊緣。
  mesh(cone,new T.CylinderGeometry(radius(hi),radius(lo),hi-lo,12,1,hi<.50),color,0,(lo+hi)/2,0)
 }
 bake(cone);
 function addCone(m,d){
  const a=along(m),[x,z]=offset(a,d),pose=new T.Object3D();
  pose.position.set(x,getHeight(x,z)+.018,z);
  pose.rotation.order='YXZ';pose.rotation.y=-a.heading;
  pose.updateMatrix();
  const item=practiceCone(pose);
  props.push(item);
  return item
 }
 const slalom=plan.targets[1].metres+66;
 const turns=[18,43,68].map((d,i)=>{
  const m=slalom+d;
  return {m,cone:addCone(m,0),a:along(m),side:i===1?1.32:-1.32}
 });
 // 路側交錯排錐，繞錐區只留中央三個，讓下一個轉向清楚可見。
 for(let m=10,side=1;m<plan.len-6;m+=19,side=-side){
  if(m>turns[0].m-10&&m<turns[2].m+10||m>plan.eight.begin-2&&m<plan.eight.end+2)continue;
  addCone(m,side*min(2.55,width(along(m).s)-.32))
 }
 props.push(...figureEightCones(plan.eight));
 const piece=cone.children[0],cones=new T.InstancedMesh(piece.geometry,piece.material,props.length);
 cones.castShadow=cones.receiveShadow=true;cones.frustumCulled=false;
 const strips=practiceStrip(false),logs=practiceStrip(true);
 root.add(cones,strips,logs);
 return Object.assign(root,{cones,strips,logs,props,turns})
}
function setPracticeArea(i,resetCones=false){
 p.logStop=null;p.overLog=false;p.practiceLift='';
 const from=plan.targets[i-1]?.metres||0,metres=plan.targets[i].metres;
 const end={...along(metres),metres};
 const area=record.station={from,end};
 const root=practiceMarkers??=createPracticeMarkers();
 const {cones,strips,logs,props,turns}=root;
 if(!root.visible||!i||resetCones){
  root.visible=true;
  props.forEach(resetPracticeCone);
  cones.instanceMatrix.needsUpdate=true;shadowMoved=true
 }
 if(i===2)Object.assign(area,{gates:turns,passed:0,cleared:0});
 strips.visible=i===standLesson;logs.visible=i===9;
 if(i===legLesson)area.eight=plan.eight;
 if(i===standLesson)area.bands=placePracticeStrips(strips,from,humpOffsets,2.18);
 if(i===9)area.logs=placePracticeStrips(logs,from,logOffsets,1.4)
}
function coneLine(m){
 const q=along(m);
 let shift=0;
 for(const {m:at,side} of record.station.gates)shift+=side*(1-smooth(2,20,abs(m-at)));
 const [x,z]=offset(q,shift);
 return {...q,x,z,d:shift}
}
// 輪心越過橫木時驗證淨空。從側邊繞行可以繼續整圈，但不會取得孤輪成果。
function practiceLogContact(x,z,heading,previousLift){
 const logs=record.station.logs,previous=p.logStop;
 p.logStop=null;
 for(const log of logs){
  const {a,half}=log,dx=p.x-a.x,dz=p.z-a.z;
  if(abs(dx)>3||abs(dz)>3)continue;
  const yaw=delta(p.heading-a.heading);
  if(abs(yaw)>1.2||p.walk.speed)continue;
  const reach=model.l*(2*cos(p.lift)-1);
  const side=dz*a.fx-dx*a.fz+reach*sin(yaw);
  if(abs(side)>half+.05)continue;
  const front=dx*a.fx+dz*a.fz+reach*cos(yaw);
  const before=(x-a.x)*a.fx+(z-a.z)*a.fz+model.l*(2*cos(previousLift)-1)*cos(heading-a.heading);
  if(front<-.48001||before>0)continue;
  const clear=p.activeLift&&p.lift>liftAngle&&2*model.l*sin(p.lift)>.19;
  if(clear){
   if(front>=0&&before<=0&&!p.air&&p.v>0)p.overLog=true;
   continue
  }
  // 留出前叉卸載和接合的行程。沒有足夠離地高度時，輪胎抵住橫木。
  if((p.impulse>.11||p.activeLift)&&front<-.11)continue;
  p.logStop=log;
  if(!previous&&p.v>.35){hit('wood',.45);p.kick=max(p.kick,.08)}
  const advance=max(0,-.48-before);
  p.x=x+a.fx*advance;p.z=z+a.fz*advance;p.heading=heading;p.v=p.vx=p.vz=p.spinSpeed=0;
  if(!previous&&keys.ArrowDown)p.waitBrakeRelease=true
 }
}
function resetPracticeCone(item,id){
 const {pose,origin,yaw}=item;
 item.fallen=item.touched=item.moving=false;
 item.contacts=item.squeeze=item.angle=0;
 pose.position.copy(origin);pose.rotation.set(0,yaw,0,'YXZ');
 pose.updateMatrix();practiceMarkers.cones.setMatrixAt(id,pose.matrix)
}
// 軟錐碰撞分成碰到外殼與輪胎壓上底座。只有輪跡真的重疊才會有第二輪的反應。
function coneImpulse(front,speed,side,direct,rolling){
 const mass=clamp(214/b.movingMass,.54,1.28);
 const severity=speed/(speed+4)*mass*(.22+.78*direct);
 const loss=(rolling?.017:.046)*severity;
 const keep=1-loss;
 p.v*=keep;p.vx*=keep;p.vz*=keep;p.walk.speed*=keep;
 const feedback=severity*(rolling?1:.68);
 p.kick=max(p.kick,.23*feedback*(1-.36*p.stand));
 if(!p.walk.speed){
  const sideways=feedback*clamp(side*1.8,-1,1);
  // 前輪側碰帶開車頭，後輪側移則繞質心向另一邊偏航。收斂交給原有回正阻尼。
  // 與較強的牆面撞擊同時發生時，軟錐不能抵消原有的偏航或輪胎打滑。
  const limit=max(.86,abs(p.kickYaw));
  p.kickYaw=clamp(p.kickYaw-(front?.32:-.19)*sideways,-limit,limit);
  p.rollRate+=sideways*(front?.93:.65);
  if(!front){
   const maxSlip=max(.43,abs(p.slip));
   p.slip=clamp(p.slip+.055*sideways,-maxSlip,maxSlip)
  }
  const brace=(1-.38*p.stand)*(1-.48*insideSupport());
  p.coneHeave=max(p.coneHeave,feedback);
  p.coneSide=clamp(p.coneSide+sideways*brace,-1,1);
  const unstable=clamp(abs(p.lean)*1.5+.32*p.braking+.32*abs(p.steer)+.45*abs(p.slip));
  p.risk=clamp(p.risk+brace*feedback*unstable*(rolling?.21:.13))
 }
 hit(rolling?'coneRoll':'cone',.06+.85*severity)
}
// 以輪軸的實際運動方向計算正向撞擊和切向滑動。抬起的前輪仍可能掃到細端。
function strikeCone(item,front,ox,oz,fx,fz,speed,lift){
 const dx=item.pose.position.x-ox,dz=item.pose.position.z-oz;
 const r=front?model.frontR:model.rearR;
 const across=dz*fx-dx*fz,along=dx*fx+dz*fz;
 // 錐身以輪弧與斜面切點估算，底座則依入射角投影。轉彎時不能用車頭朝向代替輪跡。
 const half=front?.052:.072;
 const rise=min(.50,lift+.656*r);
 const body=.216-.366*rise;
 const rim=sqrt(max(0,r*r-(r+lift-rise)**2));
 const bodyHit=(along/(rim+body))**2+(across/(half+body))**2<1;
 const incidence=atan2(-fx,-fz)-item.yaw;
 const base=.235*(abs(cos(incidence))+abs(sin(incidence)));
 const toe=sqrt(max(0,2*r*(.058-lift)-(.058-lift)**2));
 const baseHit=lift<.058&&(along/(toe+base))**2+(across/(half+base))**2<1;
 if(speed<.025||along<-.05||!bodyHit&&!baseHit)return;
 const lateral=clamp(across/(half+(lift<.058?base:body)),-1,1);
 const direct=1-abs(lateral);
 const speedFactor=speed/(speed+5);
 // 擦到方形底座外緣，可能只是晃動。中央則彎折在輪下，不再強制橫移到車外。
 const tip=direct*(.64+.63*speedFactor)>.155||lift>.07;
 const fold=tip?(1-smooth(.14,.74,abs(lateral)))*(1-smooth(.06,.28,lift)):0;
 const yaw=atan2(-fx,-fz)-atan2(lateral*1.32,1);
 const slide=min(2.15,speed*(.046+.078*direct)*(1-.58*fold));
 item.touched=item.moving=true;item.fallen=tip;
 item.age=0;item.startX=item.pose.position.x;item.startZ=item.pose.position.z;
 item.fx=-sin(yaw);item.fz=-cos(yaw);item.slide=slide;
 item.duration=.53+.51*speedFactor;item.tipTime=clamp((r+.16)/speed,.046,.32);
 // 斜倒時方座以角落接地，錐尖與底座一同落地。
 const axis=yaw-item.yaw;
 const support=.235*(abs(cos(axis))+abs(sin(axis)));
 item.amplitude=tip?PI/2+atan2(support-.033,.5):.08+.38*speedFactor;
 item.fold=fold;item.yawAtHit=yaw;
 coneImpulse(front,speed,lateral,direct,false)
}
function moveCone(item,h){
 const t=item.age+=h,progress=min(1,t/item.duration);
 const travel=item.slide*(1-(1-progress)**2);
 item.pose.position.x=item.startX+item.fx*travel;
 item.pose.position.z=item.startZ+item.fz*travel;
 if(item.fallen){
  const fraction=min(1,t/item.tipTime),bounce=clamp((t-item.tipTime)/.19);
  item.angle=item.amplitude*fraction-.23*(1-.75*item.fold)*sin(PI*bounce)*(1-bounce)
 }else item.angle=item.amplitude*sin(TAU*progress)*(1-progress)**2;
 item.moving=progress<1
}
// 倒錐底座較厚，錐身愈靠尖端愈薄。輪胎包覆接觸面，避免把整個錐高當成台階。
function coneWheel(item,front,ox,oz,fx,fz,speed,lift){
 const dx=ox-item.pose.position.x,dz=oz-item.pose.position.z;
 const bit=front?1:2;
 if(dx*dx+dz*dz>1.21){item.contacts&=~bit;return 0}
 if(lift>.055||p.air)return 0;
 const u=dx*item.fx+dz*item.fz,v=abs(dz*item.fx-dx*item.fz);
 const half=front?.052:.072,r=front?model.frontR:model.rearR;
 const base=1-smooth(.042,.042+sqrt(2*r*.034),abs(u));
 const edge=1-smooth(.235-half,.235+half,v);
 const taper=clamp(u/.50),shell=.186-.153*taper;
 const tube=item.fallen?smooth(-.12,.095,u)*(1-smooth(.46,.61,u))*
  (1-smooth(shell-half,shell+half,v))*(1-.6*taper):0;
 const height=max(.034*base*edge,.024*tube)*(1-smooth(.008,.055,lift));
 const hub=front?p.fHub:p.rHub;
 if(hub.gap>height+.004)return 0;
 if(height>.005&&!(item.contacts&bit)&&speed>.025){
  item.contacts|=bit;
  const side=clamp((dx*fz-dz*fx)/.29,-1,1);
  const direct=max(edge*(1-smooth(.15,.26,abs(u))),tube);
  coneImpulse(front,speed,side,direct,true)
 }
 return height
}
function drawCone(item,id){
 const {pose,angle,squeeze}=item,o=pose.position;
 // 保留底座朝向，依碰撞軸旋倒。以世界垂直方向壓扁，不複製幾何或材質。
 const scale=1-.91*squeeze;
 pose.rotation.set(-angle,item.yawAtHit,0,'YXZ');
 pose.rotateY(item.yaw-item.yawAtHit);
 pose.updateMatrix();
 const e=pose.matrix.elements;
 e[1]*=scale;e[5]*=scale;e[9]*=scale;
 e[13]=o.y=getHeight(o.x,o.z)+.018+.235*(abs(e[1])+abs(e[9]));
 practiceMarkers.cones.setMatrixAt(id,pose.matrix)
}
// 不用計時器安排後輪碰撞。過彎時輪軸的運動方向不同，後輪也可能完全錯開。
function coneTrack(hub,x,z,dx,dz,speed,h){
 const vx=x-hub.lastX,vz=z-hub.lastZ,d=sqrt(vx*vx+vz*vz);
 const moving=d>1e-7&&d<h*(speed+4);
 hub.tx=moving?vx/d:dx;hub.tz=moving?vz/d:dz;
 hub.travel=moving?d/h:speed;
 hub.lastX=x;hub.lastZ=z
}
function advancePracticeCones(h,dx,dz){
 const {props,cones}=practiceMarkers;
 const travel=p.v-p.walk.speed,speed=abs(travel),dir=travel<0?-1:1;
 const frontX=p.x+dx,frontZ=p.z+dz,rearX=p.x-dx,rearZ=p.z-dz;
 const lift=max(0,2*model.l*sin(p.lift));
 coneTrack(p.fHub,frontX,frontZ,dx*dir/model.l,dz*dir/model.l,speed,h);
 coneTrack(p.rHub,rearX,rearZ,dx*dir/model.l,dz*dir/model.l,speed,h);
 let dirty=false;
 p.coneFront=p.coneRear=0;
 for(let i=0;i<props.length;i++){
  const item=props[i],o=item.pose.position;
  if(!item.moving&&!item.squeeze&&!item.contacts&&(abs(o.x-p.x)>2.2||abs(o.z-p.z)>2.2))continue;
  if(!item.touched&&!p.air&&speed>.025){
   const frontClear=max(lift,p.fHub.gap);
   if(frontClear<.5)strikeCone(item,true,frontX,frontZ,p.fHub.tx,p.fHub.tz,p.fHub.travel,frontClear);
   if(!item.touched&&p.rHub.gap<.5)strikeCone(item,false,rearX,rearZ,p.rHub.tx,p.rHub.tz,p.rHub.travel,p.rHub.gap)
  }
  if(!item.touched)continue;
  const moving=item.moving;
  if(moving)moveCone(item,h);
  const a=coneWheel(item,true,frontX,frontZ,p.fHub.tx,p.fHub.tz,speed,lift);
  const z=coneWheel(item,false,rearX,rearZ,p.rHub.tx,p.rHub.tz,speed,0);
  p.coneFront=max(p.coneFront,a);p.coneRear=max(p.coneRear,z);
  // 輪胎卸載後逐漸回復。仍在引擎下方時，只能回彈到車底留出的空間。
  const under=abs((o.x-p.x)*dz-(o.z-p.z)*dx)/model.l;
  const belly=item.fallen&&!p.air&&abs((o.x-p.x)*dx+(o.z-p.z)*dz)<model.l**2?
   .62*(1-smooth(.15,.36,under)):0;
  const load=item.fallen?max(belly,smooth(0,.017,max(a,z))):0;
  const old=item.squeeze;
  item.squeeze=load>old?load:max(load,old-h*4.6);
  if(moving||old!==item.squeeze){drawCone(item,i);dirty=true}
  if(!item.fallen&&!moving&&!item.contacts&&!item.squeeze&&hypot(o.x-p.x,o.z-p.z)>2)item.touched=false
 }
 if(dirty){cones.instanceMatrix.needsUpdate=true;shadowMoved=true}
 p.coneBrace=approach(p.coneBrace,p.coneHeave,19,h);
 p.coneCounter=approach(p.coneCounter,p.coneSide,14,h);
 p.coneHeave*=exp(-11*h);p.coneSide*=exp(-9*h)
}
function practiceCones(area){
 const m=p.nav.metres;
 const target=area.gates?.[area.passed];
 if(!target||m<target.m-1)return;
 const {a,side}=target,dx=p.x-a.x,dz=p.z-a.z;
 if(m<=target.m+2&&dx*a.fx+dz*a.fz<0)return;
 area.passed++;
 const lateral=-dx*a.fz+dz*a.fx;
 if(!target.cone.touched&&m<=target.m+2&&lateral*Math.sign(side)>.42&&abs(lateral)<width(a.s)&&cos(p.heading-a.heading)>.5&&p.v>0&&!p.air){
  if(++area.cleared===area.gates.length)record.practice.gates=true;
  chime()
 }
}
function lessonStep(h){
 const area=record.station;
 if(!area||p.recovery||p.fall||p.backTime||p.finishShot||check>=plan.targets.length)return;
 practiceCones(area);
 const exit=area.end,dx=p.x-exit.x,dz=p.z-exit.z;
 // 里程取樣間隔約 1.3 m，終點以後里程會封頂。用路寬及實際過線判斷，
 // 允許切彎後回到路面，首尾重疊處仍需依序往前通過。
 const crossed=p.nav.metres>=exit.metres-1&&p.nav.dist<=width(exit.s)+1&&
   cos(p.heading-exit.heading)>0&&(dx*exit.fx+dz*exit.fz>=-.05||p.nav.metres>exit.metres+2);
 // 成果只用來提供回饋。整圈不暫停、不換車況，也不因漏做或碰錐而倒退。
 if(!crossed)return;
 if(record.drill||check===plan.targets.length-1){
  check=plan.targets.length;chime(true);startFinishShot();return
 }
 p.awaitSeat=p.requestSeat=false;
 p.practiceLeg=p.balanceTime=0;
 setPracticeArea(++check);
 hudTimer=0;
 if(record.practice[lessonItems[check-1][1]])chime()
}
// 只有結算後主動選擇單項練習才會定位並給定起始車況。
function startPractice(index){
 $('modal').hidden=true;clearKeys();clearSpray();hideBoundary();plume.clear();rideLook.center(true);
 check=index;accum=hudTimer=notice=0;started=index>0;
 if(!index)for(const id of ['turns','leans','steering','balance','launch'])delete record.practice[id];
 $('toast').hidden=true;
 if(!index)firstView=true;
 setPracticeArea(index,true);
 const area=record.station;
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
 startPractice(index)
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
   (earned?'已完成':'可再練習')+'，選擇第 '+(i+1)+' 段"><span aria-hidden="true">'+(earned?'✓':'')+'</span>'+title+'</button>'
 }).join('');
 const stages=lessonNames.map((title,i)=>'<button data-stage="'+i+'"><b>'+pad(i+1)+'</b>'+title+'</button>').join('');
 const summary=note||'點選想再練的動作';
 const title=record.drill?'單段練習結束':'新手教學已完成';
 showBox(title,`<div id="lessonReport" class="touchResults">
   <div class="lessonTally"><strong>已完成　${done} / ${list.length}</strong><span>${summary}</span></div>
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
  caption.textContent=open?'選擇練習項目，已完成的動作會保留':summary;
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
 if(record.drill)return showLessonReport();
 orientationGuide.afterRide();
 showBox('新手教學已完成','<div id="lapWelcome"><p tabindex="-1">'+icon('flag')+
  '<span>你已騎完柏油環線。<br>回車庫挑戰林道，或選一段再練習。</span></p>'+
  '<button id="viewPractice">查看練習成果 '+icon('right')+'</button></div>','回到車庫',garageMode);
 $('viewPractice').onclick=showLessonReport;
 $('close').onclick=garageMode;
 // 將焦點交給完成說明，避免仍按著離合器或略過動畫的按鍵直接觸發回車庫。
 $('lapWelcome').firstElementChild.focus({preventScroll:true})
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
  '<p>✓ 已完成　○ 可再練習</p><ul>'+results+'</ul>'+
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
 const edgeZ=check>=11?5:-6,mouth=p.z>edgeZ&&abs(p.x-3)<12;
 // 頂湖路右轉 76 巷，給出彎多一點走線空間，往巷內平順收回原路肩。
 const turn=tracks[33].pins[17];
 const apron=roadID(q.s)===33?1.6*smooth(turn-15,turn-3,q.s)*(1-smooth(turn+14,turn+38,q.s)):0;
 // 沿牆直路末段至北側右彎，跨關仍使用同一段路肩，出彎後逐漸收回。
 const pins=tracks[33].pins;
 const bend=roadID(q.s)===33?2*smooth(pins[3]-60,pins[3]-20,q.s)*(1-smooth(pins[7]+16,pins[8]-6,q.s)):0;
 let d=mouth?p.z-edgeZ:q.dist-width(q.s)-lessonShoulder-apron-bend;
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
