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
  <p>騎乘 ${b.name} 練習發動引擎、起步、升降檔與轉彎。這趟沒有車流，不計時、不排名，也不影響水晶球。</p>
  <p>倒數後按 <kbd>E</kbd> 發動引擎。按住 <kbd>空白鍵</kbd> 拉離合器，按 <kbd>左 Shift</kbd> 入一檔。按住 <kbd>↑</kbd>，再放開空白鍵起步。卡住時按 <kbd>R</kbd> 回到路線。</p>
  <small>道路參考 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 貢獻者</a></small></div>`,'開始騎乘',()=>{
   $('modal').hidden=true;begin()
  })
}
// 以道路里程預告彎道。檢查點在過彎之後，兩者不能共用同一組觸發距離。
const lessonTurns=[
 [4,1,'沿牆轉彎'],[13,1,'進頂湖路'],[17,1,'進 76 巷'],[19,-1,'沿 76 巷'],[20,1,'往南牆']
].map(([i,dir,name])=>({m:lessonRoute.stages[1].begin+tracks[33].pins[i]-tracks[33].from,dir,name}));
lessonTurns.push({m:lessonRoute.stages[3].begin,dir:-1,name:'進停車場'});
function lessonHint(){
 const last=check===plan.targets.length-1,nav=p.nav;
 const remaining=plan.len-nav.metres;
 if(p.recovery)return '等待救援完成，再繼續練習';
 if(p.ignitionPending)return '目前在 N 檔　按 E 發動引擎';
 if(p.stalled)return '熄火了　按住空白鍵，再按 E 發動';
 if(p.neutral)return keys.Space?'按左 Shift 入一檔':'按住空白鍵拉離合器，再按左 Shift 入一檔';
 if(nav.dist>6&&dinghuMargin(p.x,p.z).dist>0||abs(delta(p.heading-nav.heading))>2.12)return '偏離路線　按 R 返回，跟隨綠色箭頭';
 if(p.v<.6)return keys.ArrowDown?'放開 ↓，按住空白鍵準備起步':'按住 ↑ 補油，放開空白鍵起步';
 if(last&&remaining<12)return '沿箭頭進入停車場，抵達終點即可完成教學';
 const down=p.gear>1&&p.v>b.road[p.gear-2]*.975?'先按 ↓ 減速，再拉離合器按左 Ctrl 降檔':'試著按住空白鍵，按左 Ctrl 降一檔';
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
 if(check===3&&p.gear<=3){
  if(p.gear===1)return plan.instructions[1];
  if(p.gear===2)return p.v<6&&!keys.Space?'穩住方向，按 ↑ 加速到 22 km/h 再升三檔':plan.instructions[3];
  return '已入三檔　穩住方向，準備在彎前降檔'
 }
 if(check===6&&p.gear>1)return down;
 if(p.v>10&&p.gear<b.count&&p.v>b.road[p.gear-1]*.46)return '試著升檔　收油，按住空白鍵再按左 Shift';
 if(check===1&&p.gear===1)return plan.instructions[1];
 if(check===2)return '靠右直行　按 Q 試鳴喇叭，按 C 練習站立與坐下';
 if(check===8)return plan.instructions[check];
 if(check===5)return '沿頂湖路直行，放開 ↑ 試試引擎煞車';
 return check===0?plan.instructions[0]:'沿綠色箭頭前進　點按 ← 或 → 修正方向'
}
function lessonHUD(){
 hudText('lessonTitle','新手教學　已完成 '+check+' / '+plan.targets.length);
 hudText('lessonText',check===plan.targets.length?'教學已完成，可回到車庫':lessonHint())
}
function lessonStep(cp,dist){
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
 navHUD();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden)return finishLesson();
 clearKeys();
 $('hud').inert=$('scene').inert=true;
 p.lessonFinish={age:0,clock:performance.now()*.001,widen:0}
}
// 鏡頭用畫面時間。物理、車輪和雨滴共用慢下來的時間，最後柔和停住。
function lessonFinishDelta(h){
 const shot=p.lessonFinish,from=shot.age;
 shot.age=min(1,from+h);
 const t=shot.age,dt=(t-from)*.28*(1-smooth(.62,1,(from+t)*.5));
 shot.clock+=dt;
 shot.widen=smooth(0,.15,t)*(1-smooth(.15,.94,t));
 return dt
}
function finishLesson(){
 p.lessonFinish=null;
 $('hud').inert=$('scene').inert=false;
 pauseRide();
 showBox('新手教學已完成','<div class="row">停車場外環<span>'+check+' / '+plan.targets.length+'　'+kmText(plan)+'</span></div>'+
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
 if(edgeContact(ex,p.x+nx*.56,p.z+nz*.56,impact))tell('練習區邊界　沿箭頭前進，或按 R 回到路線',1.6);
 p.vx-=nx*impact;p.vz-=nz*impact;p.v=min(p.v,hypot(p.vx,p.vz));
 if(p.v<.45||p.walk.speed){p.walk.atEdge=true;p.walk.speed=p.v=p.vx=p.vz=0}
 else p.heading=atan2(p.vx,-p.vz)
}
