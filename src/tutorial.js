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
  <p>練習油門與離合器配合、發動引擎、起步、升降檔、站立騎乘與孤輪。這趟沒有車流，不計時、不排名，也不影響水晶球。</p>
  ${touchRide?'<p>倒數後點「發動」，按住左側「離合器」底部，再點「升檔」。輕補油，左拇指上推到橘色帶，車動後放手。行進中可從滑軌下拉微調，換檔後直接放手回彈。開啟陀螺儀後，原地就能練習轉向及前後重心。點左側「站立」或「坐下」切換騎姿。偏離路線時跟著箭頭返回，或點右上角「救援」。</p>':'<p>倒數後按 <kbd>E</kbd> 發動引擎。按住 <kbd>空白鍵</kbd> 拉離合器，按 <kbd>左 Shift</kbd> 入一檔。按住 <kbd>↑</kbd>，再放開空白鍵起步。卡住時先停穩，按住空白鍵和 <kbd>↓</kbd> 倒車，或按 <kbd>R</kbd> 救援。</p>'}
  <small>道路參考 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 貢獻者</a></small></div></div>`,'開始騎乘',()=>{
   $('modal').hidden=true;begin()
  });
 bindTurnedScroll($('lessonIntro').querySelector('.lessonNotes'))
}
// 以道路里程預告彎道。檢查點在過彎之後，兩者不能共用同一組觸發距離。
const lessonTurns=[
 [4,1,'沿牆轉彎'],[13,1,'進頂湖路'],[17,1,'進 76 巷'],[19,-1,'沿 76 巷'],[20,1,'往南牆']
].map(([i,dir,name])=>({m:lessonRoute.stages[1].begin+tracks[33].pins[i]-tracks[33].from,dir,name}));
lessonTurns.push({m:lessonRoute.stages[3].begin,dir:-1,name:'進停車場'});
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
// 動作在原地、直行、彎中都能練，完成與否只看玩家伸出再收回。
function lessonLeg(side,interrupted){
 const skills=record.practice;
 if(!skills||skills.leg||check===plan.targets.length)return;
 if(interrupted){p.practiceLeg=0;return}
 if(side*p.leg>=.9)p.practiceLeg=side;
 if(p.practiceLeg&&!side&&!p.leg){
  skills.leg=true;p.practiceLeg=0;
  tell('伸腿練習完成　雙腳已收回',1.5)
 }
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
 if(!s||!tiltSteering.active||p.pilot||p.fall||p.recovery||p.backTime||check===plan.targets.length)return;
 if(!s.steering&&!keys.ArrowLeft&&!keys.ArrowRight){
  s.steering=practiceAxis(s.turns??={},keys.tilt,p.steer,h)
 }
 if(!s.balance&&tiltSteering.hasPitch&&!keys.KeyW&&!keys.KeyS){
  s.balance=practiceAxis(s.leans??={},keys.balance,p.weight,h)
 }
}
function motionHint(s){
 if(!touchRide||!tiltSteering.active||check!==0)return '';
 if(!s.steering){
  if(!s.turns?.[-1])return '手機向左傾斜，看看車把';
  if(!s.turns[1])return '手機向右傾斜，看看車把';
  return '左右轉向　把手機轉回正中'
 }
 if(tiltSteering.hasPitch&&!s.balance){
  if(!s.leans?.[-1])return '重心前移　把手機上緣往前推';
  if(!s.leans[1])return '重心後移　把手機上緣往自己拉';
  return '前後重心　回到原來的握姿'
 }
 return '原地練習完成　按 E 發動引擎'
}
function seatHint(){return '再按 C 回到坐姿，準備轉彎'}
function lessonPractice(h){
 const skills=record.practice;
 if(!skills||check===plan.targets.length)return;
 lessonAssist(h);
 const riding=p.v>1.2&&!p.air&&!p.walk.hold&&!p.stalled&&!p.neutral&&!p.fall;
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
   if(riding&&p.lessonShift==='upshift'&&p.gear===3&&!skills.third){
    skills.third=true;tell('升檔完成　已接合三檔',1.35)
   }
   if(riding&&p.lessonShift!=='return'&&!skills[p.lessonShift]){
    skills[p.lessonShift]=true;
    tell((p.lessonShift==='upshift'?'升檔':'降檔')+'完成　離合器已接合',1.35)
   }
   p.lessonShift=null
  }
 }
 // 用連續的車輛狀態判定，停車或單按按鍵不算完成。
 if(!skills.engineBrake){
  if(check===5&&riding&&!keys.ArrowUp&&!keys.ArrowDown&&!keys.Space&&p.pressure===1&&!p.shift&&p.throttle<.05&&p.braking<.05){
   p.coastStart??=p.v;p.coastTime=(p.coastTime||0)+h;
   if(p.coastTime>=.75&&p.coastStart-p.v>.1){
    skills.engineBrake=true;tell('引擎煞車完成　收油後車速降低',1.5)
   }
  }else{p.coastStart=null;p.coastTime=0}
 }
 // 出腿、跌倒也會壓低站姿，只有玩家主動切回坐姿並坐穩才算完成。
 if(!skills.stand&&!p.practiceLift&&!p.activeLift){
  const upright=riding&&p.standing&&p.stand>.8&&!p.backTime&&!p.recovery;
  p.standTime=upright?(p.standTime||0)+h:0;
  if(p.fall||p.backTime||p.recovery)p.awaitSeat=false;
  if(!p.awaitSeat&&p.standTime>=1){
   p.awaitSeat=true;p.requestSeat=false;tell(touchRide?'站姿已穩定　點 [坐下] 回到坐姿':'站姿已穩定　再按 C 回到坐姿',2)
  }
  // 站立必須在騎乘中完成。收油至停車時，主動切回坐姿並坐穩也應記錄。
  if(p.awaitSeat&&p.requestSeat&&!p.standing&&p.stand<.08&&!p.air&&!p.walk.drop&&abs(p.leg)<.05){
   skills.stand=true;p.awaitSeat=false;tell('站立騎乘完成　已回到坐姿',1.5)
  }
 }
 if(skills.lift)return;
 if(p.activeLift&&p.lift>9*degree&&riding)p.practiceLift=p.liftKind;
 if(p.practiceLift&&!p.activeLift){
  if(!p.lift&&p.liftCool>0&&riding){
   skills.lift=p.practiceLift;tell(skills.lift+'完成　前輪已落地',1.6)
  }
  p.practiceLift=''
 }
}
function lessonSkillHint(){
 const skills=record.practice;
 if(!skills)return '';
 const m=p.nav.metres;
 if(p.awaitSeat&&!skills.stand&&!p.activeLift)return p.standing?seatHint():'收回雙腿，坐穩後直行';
 if(check===1&&m>plan.targets[0].metres+34&&m<plan.targets[1].metres-18){
  if(!skills.stand){
   if(abs(p.leg)>.1)return '站立騎乘　放開 A、D 收回雙腿';
   return p.standing?'站立騎乘　直線騎行，保持站姿 1 秒':'站立騎乘　按 C 站上腳踏，直行 1 秒'
  }
 }
 // 南牆回程經兩段道路，保留足夠的煞車距離再進停車場。
 if((check===8||check===9)&&m>plan.targets[8].metres-27&&m<plan.targets[9].metres-10){
  if(skills.lift)return '孤輪完成　穩住方向，沿箭頭回停車場';
  if(p.activeLift)return '孤輪　放開 ↑ 和 S，按 W 前傾讓前輪落地';
  if(p.v>8)return '孤輪　先收油，輕按 ↓ 減速';
  if(p.gear>1)return '孤輪　按 ↓ 減速，拉住空白鍵按左 Ctrl 降到一檔';
  if(abs(p.leg)>.1||abs(p.lean)>.17)return '孤輪　收腿、回正車身，保持直線';
  if(p.clutch>.3||keys.Space)return '孤輪　放開空白鍵，保持一檔直行';
  if(p.v<2)return '孤輪　先按 ↑ 讓車往前騎';
  return p.standing?'站孤　按住 S 後傾，短按 ↑。前輪抬起就收油':'孤輪　按 C 站立，按住 S 後傾，再短按 ↑'
 }
 return ''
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
 if(check===2){
  if(p.nav.metres>lessonTurns[0].m+5&&!s.horn)return hint('車身回正後點[喇叭]','車身回正後按 Q 試鳴喇叭');
  if(p.pressure<1)return release;
  if(p.v>7||touchRide&&gas>.55)return ease;
  return gas?hint('穩住[油門]，保持順暢','點放 ↑，維持穩定車速'):fuel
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
  if(plan.len-p.nav.metres<13&&p.v>.6)return '保持低速，沿箭頭通過終點';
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
 const steer=right=>tiltSteering.enabled?(right?'手機向右傾斜':'手機向左傾斜'):(right?'按[右轉]':'按[左轉]');
 if(p.fall||p.backTime||p.recovery)return '等待救援完成，再繼續練習';
 if(warning)return p.lessonOff?'沿箭頭回到路線，或點[救援]':p.walk.active?'退開後鬆開[煞車]':p.lessonBlock.reason+'，點[救援]回到路線';
 if(p.ignitionPending)return motionHint(s)||'點[發動]啟動引擎';
 if(p.cranking)return '發動中，等轉速穩定';
 if(p.stalled)return !p.neutral&&!keys.Space?p.gear+' 檔　按住[離合器]底部再發動':'點[發動]重新啟動';
 if(!s.leg&&p.practiceLeg)return keys.KeyA||keys.KeyD?'放開'+(p.practiceLeg<0?'[左腿]':'[右腿]')+'收腿':'雙腳回到腳踏就完成';
 if(p.neutral)return keys.Space?'保持分離，點[升檔]入一檔':pull;
 if(p.lessonShift&&!p.walk.hold){
  // 手指已離開時讓滑桿自行回彈，取消高亮，避免引導玩家再去按一次。
  if(!keys.Space&&(ridePad.pull===null||p.pressure===1))return '離合器接合中…';
  if(p.lessonShift==='return')return '回到原檔，放開[離合器]';
  return p.lessonShift==='upshift'?'放開[離合器]回彈，順勢補油':'可輕補油，平順放開[離合器]'
 }
 if(p.awaitSeat&&!s.stand)return p.standing?'點[坐下]回到坐姿':'保持直行，等坐穩';
 if(check===11&&(p.stopped||p.rolled))return controlHint();
 if(check===8&&!s.leg)return '輕點[右腿]再放開，左腿也可以';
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
 const turn=lessonTurns.find(t=>t.m>m-4);
 if(turn){
  const d=turn.m-m,right=turn.dir>0,signal=right?'[右燈]':'[左燈]';
  if(d<clamp(5*p.v,28,62)){
   if(d>12&&p.gear>=3)return shift(false);
   if(d>12&&model.tail.kit.kind&&p.signal!==turn.dir)return '路口前點'+signal;
   if(p.v>6.5)return gas?'鬆開[油門]準備過彎':'下滑[煞車]減速';
   if(d>9)return brake?'鬆開[煞車]，看向彎道出口':'沿箭頭靠近'+(right?'右':'左')+'彎';
   return steer(right)+'，'+turn.name
  }
  if(p.signal&&model.tail.kit.kind&&!(p.signal===turn.dir&&d<125))return '再點'+(p.signal>0?'[右燈]':'[左燈]')+'關燈'
 }
 if(check===1){
  if(p.gear===1&&!s.upshift)return shift(true);
  if(!s.stand)return p.standing?'保持站姿直行 1 秒':'點[站立]後直行 1 秒'
 }
 if(check===3&&p.gear<3){
  // 收油後會稍微減速，留出餘裕讓左手拉至分離區，避免提示反覆跳回加油。
  if(p.v>=6)p.readyThird=true;
  if(p.v<4.5)p.readyThird=false;
  return p.gear===2&&!p.readyThird&&p.pressure===1&&!keys.Space?'上滑[油門]直線加速':shift(true)
 }
 if(check===4||check===6){
  if(p.gear>1&&(p.gear>=3||!s.downshift))return shift(false);
  if(model.tail.kit.kind&&p.signal!==1&&turn?.dir===1&&turn.m-m<95)return '準備右轉，點[右燈]'
 }
 if(check===5&&!s.engineBrake){
  if(p.pressure<1)return release;
  if(brake)return '鬆開[煞車]，保持入檔';
  if(p.v<3&&!p.coastTime)return '上滑[油門]加速';
  return gas?'鬆開[油門]讓引擎減速':'保持入檔滑行，觀察車速下降'
 }
 if(check===9&&!s.lift){
  if(p.activeLift)return gas?'鬆開[油門]讓前輪落地':tiltSteering.hasPitch?'手機上緣前推，讓前輪落地':'按[前傾]讓前輪落地';
  if(p.v>8)return gas?'鬆開[油門]降速':'下滑[煞車]輕輕減速';
  if(p.gear>1)return shift(false);
  if(abs(p.leg)>.1||abs(p.lean)>.17)return '收腿、回正車身，保持直線';
  if(p.pressure<1)return release;
  if(p.v<2)return '上滑[油門]低速直行';
  if(!p.standing)return '點[站立]，保持直行';
  if(p.weight<.24)return tiltSteering.hasPitch?'手機上緣後拉，重心後移':'按住[後傾]移動重心';
  return '短推[油門]，抬輪就收油'
 }
 if(!gas&&p.v<5)return '上滑[油門]輕補油，沿箭頭前進';
 return '穩住方向，沿綠色箭頭前進'
}
function lessonHint(warning=lessonWarning()){
 if(touchRide)return touchLessonStep(warning);
 if(warning)return warning;
 const nav=p.nav;
 if(p.recovery)return '等待救援完成，再繼續練習';
 if(p.stalled&&!p.ignitionPending&&!p.fall&&!p.backTime)return restartHint();
 const skills=record.practice;
 if(!skills.leg&&p.practiceLeg){
  if(!keys.KeyA&&!keys.KeyD)return '收腿中　雙腳回到腳踏就完成';
  return '已伸'+(p.practiceLeg<0?'左':'右')+'腿　放開 '+(p.practiceLeg<0?'A':'D')+' 收腿'
 }
 if(p.ignitionPending)return '目前在 N 檔　按 E 發動引擎';
 if(p.cranking)return voiceFor(b).ignition.crank?'啟動馬達帶轉中…':'踩發踏桿帶轉中…';
 if(p.neutral)return keys.Space?'按左 Shift 入一檔':'按住空白鍵拉離合器，再按左 Shift 入一檔';
 if(p.lessonShift&&!p.walk.hold){
  const up=p.lessonShift==='upshift';
  if(!keys.Space)return '離合器接合中…';
  if(p.lessonShift==='return')return '回到原檔，放開空白鍵';
  return up?'升檔　放開空白鍵，順勢按 ↑ 補油':'降檔　放開空白鍵平順接合，保持收油'
 }
 if(p.awaitSeat&&p.standing&&check===1)return seatHint();
 if(check===11&&(p.stopped||p.rolled))return controlHint();
 const legHint='輕按 A 或 D 一次，伸腿再收回';
 if(check===8&&!skills.leg&&p.v<.6&&!p.walk.hold)return legHint;
 if(p.v<.6){
  if(keys.ArrowDown)return '放開 ↓，按住空白鍵準備起步';
  if(!keys.Space&&!keys.ArrowUp)return '按住空白鍵，再按 ↑ 補油起步';
  return keys.ArrowUp?'保持 ↑，放開空白鍵起步':'按住 ↑ 補油，放開空白鍵起步'
 }
 const controls=controlHint();
 if(controls)return controls;
 const down=p.gear>1&&p.v>b.road[p.gear-2]*.975?'先按 ↓ 減速，車速降低後再降檔':
  keys.Space?'保持拉住，按左 Ctrl 降一檔':'收油，按住空白鍵按左 Ctrl 降一檔';
 const turn=lessonTurns.find(t=>t.m>nav.metres-4);
 if(turn){
  const d=turn.m-nav.metres,right=turn.dir>0,label=(right?'右轉':'左轉')+turn.name;
  const approach=d<clamp(5*p.v,28,62);
  const indicated=model.tail.kit.kind&&p.signal===turn.dir;
  if(approach){
   if(d>12&&p.gear>=3)return '前方'+label+'　'+down;
   if(d>12&&model.tail.kit.kind&&!indicated)return '前方'+label+'　按 '+(right?'X':'Z')+' 打方向燈';
   if(check===8&&!skills.leg&&right&&d<13)return '跟著箭頭按 → 右轉，出彎後也能練伸腿';
   if(d>9)return '前方'+label+'　收油，輕按 ↓ 減速';
   return (p.v>6.5?'按 ↓ 減速，':'跟著箭頭')+'按 '+(right?'→':'←')+' '+label
  }
  // 說明卡可能比轉彎預告提早數十公尺。已打對燈就保持到通過路口。
  if(p.signal&&model.tail.kit.kind&&!(indicated&&d<125))return '轉彎完成　再按 '+(p.signal>0?'X':'Z')+' 關閉方向燈'
 }
 if(check===8&&!skills.leg)return legHint;
 if(check===1&&p.gear===1&&!skills.upshift&&nav.metres<plan.targets[1].metres-65){
  return keys.Space?'按左 Shift 入二檔':plan.instructions[1]
 }
 const skill=lessonSkillHint();
 if(skill)return skill;
 if(check===3&&p.gear<=3){
  if(p.gear===1)return plan.instructions[1];
  if(p.gear===2){
   if(keys.Space)return '直線升三檔　按左 Shift 升檔';
   return p.v<6?'穩住方向，按 ↑ 加速再升三檔':plan.instructions[3]
  }
  return '已入三檔　穩住方向，準備在彎前降檔'
 }
 if(check===4||check===6){
  if(p.gear>1&&(p.gear>=3||!skills.downshift))return down;
  if(model.tail.kit.kind&&p.signal!==1&&turn?.dir===1&&turn.m-nav.metres<95)return '準備右轉　按 X 打右方向燈';
 }
 if(check===5){
  if(skills.engineBrake)return '引擎煞車完成　按 ↑ 補油，沿頂湖路直行';
  if(p.v<3)return '先按 ↑ 加速，再放開油門';
  if(keys.Space||keys.ArrowDown)return '放開空白鍵和 ↓，保持入檔滑行';
  return '引擎煞車　放開 ↑，觀察車速下降'
 }
 if(check===1&&p.gear===1)return plan.instructions[1];
 if(check===0)return plan.instructions[0];
 return '沿綠色箭頭前進　點按 ← 或 → 修正方向'
}
// 關卡沿用道路里程，卡片、行車提示和結算共用同一組名稱。
const lessonChapters=['起步與操控','換檔與減速','彎道與平衡','進階與返程'];
const lessonNames=['發動與起步','升二檔與站立','穩油與鳴笛','直線升三檔','降檔進頂湖路','引擎煞車','右轉進 76 巷','低速控車','伸腿與收腿','孤輪','漸進煞車','停穩再起步'];
function lessonBriefing(i){
 if(touchRide)return [lessonHint()];
 const signals=model.tail.kit.kind;
 const up=gear=>'收油，按住 [空白鍵] 拉離合器，按 [左 Shift] 升'+gear+'檔。';
 const release='放開 [空白鍵] 接合離合器，順勢按 [↑] 補油。';
 const down='二檔以上，按住 [空白鍵]，按 [左 Ctrl] 降一檔。';
 const signal=signals?'按 [X] 打右方向燈。':'';
 switch(i){
  case 0:
   return [
   p.ignitionPending?'按 [E] 發動，等轉速表開始跳動。':p.stalled?restartHint().replace(/空白鍵|左 Ctrl|\bE\b/g,'[$&]'):'引擎已啟動，跟著綠色箭頭前進。',
   ...(p.neutral?['按住 [空白鍵] 拉離合器，按 [左 Shift] 入一檔。','按住 [↑] 補油，再放開 [空白鍵] 起步。']:['按 [↑] 加速，按 [↓] 煞車。']),
   '輕點 [↑] 控制車速，穩住車身。'];
  case 1:return [up('二'),release,'按 [C] 站立直行 1 秒，再按 [C] 回到坐姿。'];
  case 2:return ['輕點 [↑]，保持穩定車速。','加速太多就放開 [↑] 滑行。','車身回正後按 [Q] 試鳴喇叭。'];
  case 3:return ['用二檔直行，按 [↑] 平穩加速。',up('三'),release];
  case 4:case 6:return [signal+'彎前收油，按 [↓] 減速。',down,'放開 [空白鍵] 平順接合離合器，再按 [→] 轉彎。'];
  case 5:return [(signals?'若右方向燈還亮著，按 [X] 關閉。':'')+'沿頂湖路直行。','放開 [↑]，保持入檔，暫時不踩煞車也不拉離合器。','觀察車速下降，再按 [↑] 繼續前進。'];
  case 7:
   return ['放開 [↑]，保持低速。','按住 [空白鍵] 片刻，感受後輪卸力。','放開 [空白鍵]，輕點 [↑] 接回動力。'];
  case 8:return [
   '輕按 [A] 伸左腿，或 [D] 伸右腿。',
   '長按可維持，放開收腿。任一側做完一次就完成。',
   '原地或直行都能練。前方右彎減速後，伸右腿可幫助平衡。'];
  case 9:return ['用一檔低速直行，收回雙腿並回正車身。','按 [C] 站立，按住 [S] 後傾，短按 [↑]。','前輪抬起就放開 [↑] 和 [S]，按 [W] 前傾落輪。'];
  case 10:return ['回正車身，放開 [↑] 收油。','按 [↓] 煞車，車速降低後放開。','保持低速，準備練習停車。'];
  case 11:return ['收油後按住 [空白鍵]，按 [↓] 煞停。','停穩就放開 [↓]，保持離合器分離。','用一檔輕補 [↑]，放開 [空白鍵] 起步。']
 }
}
// 用實際環線座標畫出本段，含短距離的停車場回頭彎。
function lessonDiagram(i){
 const pts=plan.nodes,from=plan.targets[i-1]?.metres||0,to=plan.targets[i].metres;
 const xs=pts.map(q=>q.x),zs=pts.map(q=>q.z);
 const left=min(...xs),top=min(...zs),w=max(...xs)-left,h=max(...zs)-top;
 const k=min(108/w,68/h);
 const xy=q=>[(60+(q.x-left-w/2)*k).toFixed(1),(40+(q.z-top-h/2)*k).toFixed(1)];
 const path=(a,b)=>{
  const line=[along(a)];let last=a;
  for(const q of pts)if(q.metres>a&&q.metres<b&&q.metres-last>5){line.push(q);last=q.metres}
  line.push(along(b));
  return 'M'+line.map(xy).join('L')
 };
 const [x,y]=xy(along(from)),[tx,ty]=xy(along(to));
 return '<svg viewBox="0 0 120 80" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">'+
  '<path d="'+path(0,plan.len)+'" stroke="#547676" stroke-width="3"/>'+
  '<path d="'+path(from,to)+'" stroke="#ff9651" stroke-width="5"/>'+
  '<circle cx="'+x+'" cy="'+y+'" r="4" stroke="#143532" stroke-width="1.5" fill="#91ffda"/>'+
  '<circle cx="'+tx+'" cy="'+ty+'" r="3" fill="#ff995e" stroke="#fff3df" stroke-width="1.5"/></svg>'+
  '<span>本段 '+round(to-from)+' m</span>'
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
 const hint=done?(record.drill?'本段練習結束，查看練習成果':'教學已完成，可回到車庫'):lessonHint(warning);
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
function lessonStep(cp,dist){
 if(p.lessonOff||p.lessonBlock||p.nav.dist>6)return;
 const last=check===plan.targets.length-1;
 if(last){
  // 最後一點在入口土坪。已依序通過前十一點，就用實際位置判定抵達。
  if(dist>5.8)return
 }else{
  // 檢查點涵蓋整個路幅。必須沿正向通過，轉彎切內線也能被偵測。
  if(p.nav.metres<cp.metres-3||(p.nav.dist>width(cp.s)+.8&&dinghuMargin(p.x,p.z).dist>0)||cos(p.heading-cp.heading)<-.15)return
 }
 // 單段重練只在完整跑過環線後開放，通過該段即可回到原本的結算畫面。
 if(record.drill){check=plan.targets.length;chime(true);startFinishShot();return}
 check++;chime(last);
 if(!last){p.nav=closestRoute(p.x,p.z);return}
 startFinishShot()
}
const lessonSkills=[
 ['upshift','升檔',1],['stand','站立',1],['horn','鳴笛',2],
 ['third','升三檔',3],['downshift','降檔',4],['engineBrake','引擎煞車',5],['control','低速控車',7],
 ['leg','伸腿收腿',8],['lift','孤輪',9],['restart','停穩起步',11]
];
const turnSkills=[['steering','左右轉向',0],...lessonSkills];
const motionSkills=[turnSkills[0],['balance','前後重心',0],...lessonSkills];
function practiceList(){
 if(!touchRide||!tiltSteering.enabled)return lessonSkills;
 return tiltSteering.hasPitch||record.practice.balance?motionSkills:turnSkills
}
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
 const summary=note||'點選動作可重練該路段';
 const title=record.drill?'單段練習結束':'新手教學已完成';
 showBox(title,`<div id="lessonReport" class="touchResults">
   <div class="lessonTally"><strong>已練會　${done} / ${list.length}</strong><span>${summary}</span></div>
   <div id="skillGrid" class="lessonGrid" role="group" aria-label="練習成果" style="--columns:${list.length>9?4:3}">${items}</div>
   <div id="stageGrid" class="lessonGrid" role="group" aria-label="選擇練習路段" hidden>${stages}</div>
  </div>
  <div id="lessonAgain">
   <button id="lessonFrom" aria-expanded="false" aria-controls="stageGrid"><span></span>${icon('down')}</button>
   <button id="retryLesson">${icon('play')}單段練習</button>
  </div>`,'回到車庫',garageMode);
 const meta=document.createElement('span');
 meta.textContent=record.drill?name(record.drill.index):'路段 '+check+' / '+plan.targets.length+'　'+kmText(plan);
 $('heading').append(meta);
 const report=$('lessonReport'),picker=$('lessonFrom'),retry=$('retryLesson');
 const grid=$('stageGrid'),cards=$('skillGrid'),caption=report.querySelector('.lessonTally span');
 function showStages(open){
  grid.hidden=!open;cards.hidden=open;
  picker.setAttribute('aria-expanded',open);
  caption.textContent=open?'選擇練習路段，已練會的動作會保留':summary;
  if(open)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 function select(index,skill){
  picker.value=index;
  picker.firstElementChild.textContent=name(index);
  picker.setAttribute('aria-label','選擇練習路段，'+name(index));
  // 例如第二段同時練升檔與站立，只標出點選的動作或本段第一個尚未練會的動作。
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
  '<div class="row">停車場外環<span>'+check+' / '+plan.targets.length+'　'+kmText(plan)+'</span></div>'+
  '<p>✓ 已練會　○ 可再練習</p><ul>'+results+'</ul>'+
  '<label for="lessonFrom">選一段再練，通過該段就回到這裡。已完成的項目會保留。</label>'+
  '<div><select id="lessonFrom">'+options+'</select><button id="retryLesson">單段練習</button></div></div>',
  '回到車庫',garageMode);
}
// 每段入口的檔位與速度（m/s）。第一段從熄火空檔開始。
const lessonStartsAt=[null,[1,5],[2,5],[2,6],[3,6],[2,6],[2,5],[2,5],[1,4],[1,3],[1,5.5],[1,4.2]];
// 只允許已跑完全程的教學重練。沿原路方向擺車，按該段所需檔位低速接續。
function retryLesson(index){
 if(!plan.lesson||mode!=='pause'||check!==plan.targets.length||!plan.targets[index])return;
 $('modal').hidden=true;clearKeys();clearSpray();hideBoundary();plume.clear();rideLook.center(true);
 record.drill={saved:record.practice,index};
 record.practice={};
 if(!index){firstView=true;camReset=true}
 check=index;accum=hudTimer=notice=0;previousFlag=-1;started=index>0;
 $('toast').hidden=true;
 const q=along(index?plan.targets[index-1].metres:0);
 resetState(q.s,!index);
 if(index){
  p.heading=q.heading;p.neutral=false;
  const [gear,speed]=lessonStartsAt[index];
  p.gear=gear;p.v=min(speed,b.road[gear-1]*.8);
  p.vx=sin(q.heading)*p.v;p.vz=-cos(q.heading)*p.v;
  p.rpm=max(b.idle,p.v*b.rev/b.road[p.gear-1]);
  contactRide(0,true)
 }
 recordTrip();view(.01);hud(0);updateGuide(performance.now());renderer.render(world,camera);
 orientationGuide.briefing(true)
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
 let d=mouth?p.z+6:q.dist-width(q.s)-lessonShoulder-apron;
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
