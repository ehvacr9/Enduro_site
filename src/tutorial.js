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
  <p>騎乘 ${b.name} 練習入檔、起步、轉彎與煞停。這趟沒有車流，不計時、不排名，也不影響水晶球。</p>
  <p>按住 <kbd>空白鍵</kbd> 拉離合器，按 <kbd>左 Shift</kbd> 入一檔。按住 <kbd>↑</kbd>，再放開空白鍵起步。卡住時按 <kbd>R</kbd> 回到路線。</p>
  <small>道路參考 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 貢獻者</a></small></div>`,'開始練習',()=>{
   $('modal').hidden=true;plan=lessonRoute;begin()
  })
}
$('tutorial').onclick=openLesson;
function lessonHUD(){
 const last=check===plan.targets.length-1,cp=plan.targets[check];
 let text;
 if(p.recovery)text='落地後重新入一檔，繼續練習';
 else if(p.stalled)text='熄火了。按住空白鍵再按 E 發動';
 else if(last&&cp&&hypot(p.x-cp.x,p.z-cp.z)<5)text='已到停車場　按住空白鍵，再按 ↓ 煞停';
 else if(last&&p.z<-15)text='停車場在左側　減速按 ← 轉進入口';
 else if(p.neutral)text=keys.Space?'按左 Shift 入一檔':'按住空白鍵拉離合器，再按左 Shift 入一檔';
 else if(p.v<.6)text='按住 ↑ 補油，放開空白鍵起步';
 else if(p.nav&&abs(delta(p.heading-p.nav.heading))>2.12)text='方向相反　按 R 回到路線，跟隨綠色箭頭';
 else if(p.v>10)text='速度稍快，放開 ↑ 並輕按 ↓ 減速';
 else if(!model.tail.kit.kind&&check===4)text='前方右轉上頂湖路　減速後按 →';
 else if(!model.tail.kit.kind&&check===5)text='沿頂湖路直行，放開 ↑ 試試引擎煞車';
 else if(!model.tail.kit.kind&&check===10)text='收油減速，準備左轉返回停車場';
 else text=plan.instructions[check];
 hudText('lessonTitle','新手教學　'+pad(check+1)+' / '+pad(plan.targets.length));
 hudText('lessonText',text)
}
function lessonStep(cp,dist){
 const last=check===plan.targets.length-1;
 if(dist>(last?5:6.5)||last&&(p.v>.32||p.walk.speed>.32||p.stalled||!keys.ArrowDown))return;
 check++;chime(last);
 if(!last){p.nav=closestRoute(p.x,p.z);return}
 pauseRide();
 showBox('完成新手教學','<div class="row">停車場外環<span>'+kmText(plan)+'</span></div>'+
  '<p>已繞行頂湖路並返回停車場。回到車庫即可挑選林道路線。</p>','回到車庫',garageMode);
 $('close').onclick=garageMode
}
// 以最近的柏油路中心線限制橫向活動，入口只開放到停車格前。
function lessonFence(ex){
 const q=nearest(p.x,p.z,true);
 const over=q.dist-width(q.s)-.15;
 if(p.z<=-6&&over<=0)return;
 const a=at(q.s),nx=p.z>-6?0:(p.x-a.x)/q.dist,nz=p.z>-6?1:(p.z-a.z)/q.dist;
 const d=p.z>-6?p.z+6:over;
 p.x-=nx*d;p.z-=nz*d;
 const impact=max(0,p.vx*nx+p.vz*nz);
 ex.angle=atan2(nx,nz);
 if(edgeContact(ex,p.x+nx*.56,p.z+nz*.56,impact))tell('練習區邊界　沿箭頭前進，或按 R 回到路線',1.6);
 p.vx-=nx*impact;p.vz-=nz*impact;p.v=min(p.v,hypot(p.vx,p.vz));
 if(p.v<.45||p.walk.speed){p.walk.atEdge=true;p.walk.speed=p.v=p.vx=p.vz=0}
 else p.heading=atan2(p.vx,-p.vz)
}
