// 教學與探索共用實際道路，不把練習放進可排名、收藏的路線清單。
function openLesson(){
 if(mode!=='garage')return;
 leaveGaragePreview();
 showBox('新手教學',`<div id="lessonIntro">
  <div class="lessonRoute"><strong>停車場外環</strong><b>${kmText(lessonRoute)}</b></div>
  <svg viewBox="0 0 420 188" role="img" aria-label="從停車場往北，沿圍牆順時針繞行，經頂湖路與 76 巷返回">
   <path d="M93 157 L96 38 Q96 23 112 23 L247 25 L267 17 L303 87 L252 112 L239 148 L207 160 L93 157" fill="none" stroke="#68918a" stroke-width="12" stroke-linejoin="round"/>
   <path d="M93 157 L96 38 Q96 23 112 23 L247 25 L267 17 L303 87 L252 112 L239 148 L207 160 L93 157" fill="none" stroke="#e0f9cd" stroke-width="2" stroke-dasharray="5 6"/>
   <path d="M94 76l-8 14h16zM182 24l-14-8v16zM287 55l-13-9 15-7zM154 159l14-8v16z" fill="#ffb76c"/>
   <circle cx="93" cy="157" r="7" fill="#ff932e"/><g fill="#fbf4e4" font-size="14" font-weight="700">
   <text x="16" y="162">停車場</text><text x="307" y="55">頂湖路</text><text x="260" y="146">76 巷</text>
   <text x="128" y="90" fill="#b2cdc4">沿著綠色箭頭騎</text></g>
  </svg>
  <p>騎乘 ${b.name} 練習切換視角、發動引擎、起步、升降檔、站立騎乘與孤輪。這趟沒有車流，不計時、不排名，也不影響水晶球。</p>
  <p>倒數後按 <kbd>E</kbd> 發動引擎。按住 <kbd>空白鍵</kbd> 拉離合器，按 <kbd>左 Shift</kbd> 入一檔。按住 <kbd>↑</kbd>，再放開空白鍵起步。卡住時先停穩，按住空白鍵和 <kbd>↓</kbd> 倒車，或按 <kbd>R</kbd> 救援。</p>
  <small>道路參考 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 貢獻者</a></small></div>`,'開始騎乘',()=>{
   $('modal').hidden=true;begin()
  })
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
 const drive=keys.ArrowUp&&!keys.ArrowDown&&!keys.Space&&!p.neutral&&!p.stalled&&!p.cranking&&!p.shift&&!p.air;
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
 if(p.recovery||p.fall||p.backTime||p.ignitionPending||p.cranking)return '';
 const mark=p.lessonBlock;
 if(!mark&&!p.lessonOff)return '';
 if(mark?.rear)return mark.reason+'　放開 ↓，向前騎離或按 R 救援';
 if(p.walk.active)return '倒車中　退開後放開 ↓，仍受困可按 R 救援';
 const reason=mark?.reason||'偏離路線';
 return reason+'　'+(p.v>.6?'先煞停，':'')+'按住空白鍵＋↓ 倒車，或按 R 救援'
}
// 練習進度隨本趟保留。尚未落輪的嘗試只屬於當前車身，救援後重新判定。
function lessonPractice(h){
 const skills=record.practice;
 if(!skills||check===plan.targets.length)return;
 lessonAssist(h);
 const riding=p.v>1.2&&!p.air&&!p.walk.hold&&!p.stalled&&!p.neutral&&!p.fall;
 // 換檔成功只代表已選檔。等玩家鬆開按鍵、離合器完全接合，才記錄這一次練習。
 if(p.lessonShift){
  if(p.neutral||p.stalled||p.fall||p.recovery||p.walk.hold)p.lessonShift=null;
  else if(!keys.Space&&!p.clutch&&!p.shift){
   if(riding&&!skills[p.lessonShift]){
    skills[p.lessonShift]=true;
    tell((p.lessonShift==='upshift'?'升檔':'降檔')+'完成　離合器已接合',1.35)
   }
   p.lessonShift=null
  }
 }
 p.standTime=riding&&p.stand>.8?(p.standTime||0)+h:0;
 if(!skills.stand&&p.standTime>=1){
  skills.stand=true;tell('站立騎乘完成　再按 C 回座',1.5)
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
 if(check===1&&m>plan.targets[0].metres+34&&m<plan.targets[1].metres-18){
  if(!skills.stand){
   if(abs(p.leg)>.1)return '站立騎乘　放開 A、D 收回雙腿';
   return p.standing?'站立騎乘　直線騎行，保持站姿 1 秒':'站立騎乘　按 C 站上腳踏，直行 1 秒'
  }
  if(p.standing)return '站立騎乘完成　再按 C 坐下，準備轉彎'
 }
 // 南牆回程經兩段道路，保留足夠的煞車距離再進停車場。
 if((check===8||check===9)&&m>plan.targets[8].metres-27&&m<plan.targets[9].metres-10){
  if(skills.lift)return '孤輪完成　穩住方向，沿箭頭回停車場';
  if(p.activeLift)return '孤輪　放開 ↑ 和 S，按 W 前傾讓前輪落地';
  if(p.v>8)return '孤輪選練　先收油、按 ↓ 減速到 28 km/h 以下';
  if(p.gear>1)return '孤輪選練　按 ↓ 減速，拉住空白鍵按左 Ctrl 降到一檔';
  if(abs(p.leg)>.1||abs(p.lean)>.17)return '孤輪選練　收腿、回正車身，保持直線';
  if(p.clutch>.3||keys.Space)return '孤輪選練　放開空白鍵，保持一檔直行';
  if(p.v<2)return '孤輪選練　先按 ↑ 讓車往前騎';
  return p.standing?'站孤　按住 S 後傾，短按 ↑。前輪抬起就收油':'孤輪選練　按 C 站立，按住 S 後傾，再短按 ↑'
 }
 return ''
}
function lessonHint(warning=lessonWarning()){
 if(warning)return warning;
 const last=check===plan.targets.length-1,nav=p.nav;
 const remaining=plan.len-nav.metres;
 if(p.recovery)return '等待救援完成，再繼續練習';
 if(p.ignitionPending)return '目前在 N 檔　按 E 發動引擎';
 if(p.cranking)return voiceFor(b).ignition.crank?'啟動馬達帶轉中…':'踩發踏桿帶轉中…';
 if(p.stalled)return '熄火了　按住空白鍵，再按 E 發動';
 if(p.neutral)return keys.Space?'按左 Shift 入一檔':'按住空白鍵拉離合器，再按左 Shift 入一檔';
 if(p.lessonShift&&!p.walk.hold){
  const up=p.lessonShift==='upshift';
  if(!keys.Space)return '離合器接合中…';
  return (up?'升檔':'降檔')+'　放開空白鍵接合離合器，'+(up?'再按 ↑ 補油':'保持收油')
 }
 if(p.v<.6)return keys.ArrowDown?'放開 ↓，按住空白鍵準備起步':'按住 ↑ 補油，放開空白鍵起步';
 if(last&&remaining<12)return '沿箭頭進入停車場，抵達終點即可完成教學';
 const down=p.gear>1&&p.v>b.road[p.gear-2]*.975?'先按 ↓ 減速，車速降低後再降檔':'收油，按住空白鍵按左 Ctrl 降一檔';
 const turn=lessonTurns.find(t=>t.m>nav.metres-4);
 if(turn&&turn.m-nav.metres<clamp(5*p.v,28,62)){
  const d=turn.m-nav.metres,right=turn.dir>0;
  const label=(right?'右轉':'左轉')+turn.name;
  if(d>12&&p.gear>=3)return '前方'+label+'　'+down;
  if(d>12&&model.tail.kit.kind&&p.signal!==turn.dir)return '前方'+label+'　按 '+(right?'X':'Z')+' 打方向燈';
  if(d>9||p.v>6.5)return '前方'+label+'　收油，輕按 ↓ 減速';
  return '跟著箭頭按 '+(right?'→':'←')+' '+label
 }
 if(p.signal&&model.tail.kit.kind)return '轉彎完成　再按 '+(p.signal>0?'X':'Z')+' 關閉方向燈';
 const skill=lessonSkillHint();
 if(skill)return skill;
 if(check===3&&p.gear<=3){
  if(p.gear===1)return plan.instructions[1];
  if(p.gear===2)return p.v<6&&!keys.Space?'穩住方向，按 ↑ 加速到 22 km/h 再升三檔':plan.instructions[3];
  return '已入三檔　穩住方向，準備在彎前降檔'
 }
 if(check===6&&p.gear>1)return down;
 if(p.v>10&&p.gear<b.count&&p.v>b.road[p.gear-1]*.46)return '試著升檔　收油，按住空白鍵再按左 Shift';
 if(!check&&!record.practice.view&&nav.metres>10)return '按 V 切換到第三人稱，再按 V 回到第一人稱';
 if(check===1&&p.gear===1)return plan.instructions[1];
 if(check===2)return '靠右直行　按 Q 試鳴喇叭';
 if(check===8)return plan.instructions[check];
 if(check===5)return '沿頂湖路直行，放開 ↑ 試試引擎煞車';
 return check===0?plan.instructions[0]:'沿綠色箭頭前進　點按 ← 或 → 修正方向'
}
function lessonBriefing(index){
 const signals=model.tail.kit.kind;
 const viewTip='按 [V] 切換第一人稱與第三人稱，再按一次就能切回。';
 if(!index&&!p.ignitionPending&&!p.stalled){
  return ['切換視角，沿箭頭起步',viewTip+'<br>'+(p.neutral?'按住 [空白鍵] 拉離合器，按 [左 Shift] 入一檔。按住 [↑] 補油，再放開空白鍵起步。':'沿綠色箭頭直行，[↑] 加速、[↓] 煞車，點按 [←] 或 [→] 修正方向。')]
 }
 return [
  ['切換視角，發動起步',viewTip+'<br>按 [E] 發動。按住 [空白鍵] 拉離合器，按 [左 Shift] 入一檔。按住 [↑] 補油，再放開空白鍵起步。'],
  ['升二檔，練習站立','直線加速後收油，按住 [空白鍵] 拉離合器，按 [左 Shift] 升二檔。放開 [空白鍵] 接合離合器，再按 [↑] 補油。<br>按 [C] 站立直行一秒，再按一次坐下。'],
  ['前方右彎','放開 [↑]，輕按 [↓] 減速，再按 [→] 沿箭頭右轉。回正後可以按 [Q] 試鳴喇叭。'],
  ['直線升三檔','用二檔加速到 22 km/h 左右。收油，按住 [空白鍵] 拉離合器，按 [左 Shift] 升三檔。放開 [空白鍵] 接合離合器，再按 [↑] 補油。'],
  ['右轉進入頂湖路',(signals?'按 [X] 打右方向燈。':'')+'彎前收油，按 [↓] 減速。按住 [空白鍵] 拉離合器，按 [左 Ctrl] 降一檔。放開 [空白鍵] 接合離合器，再按 [→] 轉彎。'],
  ['試試引擎煞車',(signals?'若右方向燈還亮著，再按 [X] 關閉。':'')+'沿頂湖路直行，放開 [↑]，保持入檔、不拉離合器，感受車速下降。'],
  ['右轉進入 76 巷','收油，按 [↓] 減速。若在二檔以上，按住 [空白鍵] 拉離合器，按 [左 Ctrl] 降一檔。放開 [空白鍵] 接合離合器，再按 [→] 右轉。'],
  ['沿 76 巷過左彎','看向彎道出口，入彎前先減速。點按 [←] 跟著綠色箭頭轉向，車身回正後再補油。'],
  ['低速伸腿平衡','慢速過彎時，按住 [A] 伸左腿或 [D] 伸右腿。車身回正後放開按鍵，把腳收回腳踏。'],
  ['沿牆直行，選練孤輪','一檔低速直行，按 [C] 站立，按住 [S] 後傾並短按 [↑]。前輪抬起就收油、放開 [S]，按 [W] 前傾落輪。也可以直接往前騎。'],
  ['準備左轉回停車場',(signals?'按 [Z] 打左方向燈。':'')+'放開 [↑]，按 [↓] 減速，保持直行到入口再轉彎。'],
  ['回到停車場','按 [←] 左轉進入停車場，回正後沿綠色箭頭騎到終點。通過終點就能查看練習成果。']
 ][index]
}
function lessonHUD(){
 const skills=record.practice;
 const done=(skills.view?'　✓ 視角':'')+(skills.stand?'　✓ 站立':'')+(skills.lift?'　✓ 孤輪':'');
 const warning=lessonWarning();
 $('coach').classList.toggle('caution',!!warning);
 hudText('lessonTitle','新手教學　已完成 '+check+' / '+plan.targets.length+done);
 hudText('lessonText',check===plan.targets.length?'教學已完成，可回到車庫':lessonHint(warning))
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
 check++;chime(last);
 if(!last){p.nav=closestRoute(p.x,p.z);return}
 startFinishShot()
}
function finishLesson(){
 pauseRide();
 showBox('新手教學已完成','<div class="row">停車場外環<span>'+check+' / '+plan.targets.length+'　'+kmText(plan)+'</span></div>'+
  '<div class="row">切換視角<span>'+(record.practice.view?'已完成':'可再練習')+'</span></div>'+
  '<div class="row">換檔練習<span>升檔'+(record.practice.upshift?'已完成':'可再練習')+'　降檔'+(record.practice.downshift?'已完成':'可再練習')+'</span></div>'+
  '<div class="row">站立騎乘<span>'+(record.practice.stand?'已完成':'可再練習')+'</span></div>'+
  '<div class="row">孤輪選練<span>'+(record.practice.lift||'可再練習')+'</span></div>'+
  '<p>已繞行頂湖路並返回停車場。現在可以回到車庫，挑選林道路線。</p>','回到車庫',garageMode);
 $('close').onclick=garageMode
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
 let d=mouth?p.z+6:q.dist-width(q.s)-lessonShoulder;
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
