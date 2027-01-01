// 自駕共用陪騎路線預讀、齒比、前後輪接觸與檢查點。資格存於本輪，救援不會清除。
function togglePilot(){
 if(p.hand)return;
 if(!p.pilot&&service.empty()){tell('燃油耗盡，請先補給',3);return}
 if(plan.lesson)return;
 if(mode!=='ride'||p.fall||p.backTime||p.recovery)return;
 if(p.pilot){
  p.pilot=null;p.standing=p.stand>.5;clearKeys();tell('已接手',1.8);return
 }
 if(p.air||p.activeLift||p.walk.hold){tell('車身穩定後再啟用自動駕駛',1.4);return}
 const guide=trailTraffic.driver();
 if(!guide){tell('請回到路線旁再啟用自駕，可按 R 救援',2);return}
 clearKeys();record.assisted=true;p.pilot=guide;p.dab=null;p.dabWait=p.pegTime=0;started=true;
 // 先取得有效路線再啟動。沿用手動的冷、熱車流程，接火前不移動領航點。
 if(p.stalled||p.cranking||p.neutral){
  p.clutch=1;
  if(p.stalled)restartMotor()
 }
 p.stallTime=p.spinLoss=p.spinSpeed=p.risk=p.slip=0;
 p.rearSliding=false;
 tell(p.cranking?'自動駕駛　發動中…':'自動駕駛　'+guide.course.short,2.1)
}
// 路線由直線小段構成。跨過接點時，前後輪共同決定車身朝向，避免儀表先跳、視線才追上。
function pilotHeading(r,h){
 const reach=clamp(model.l+.08*r.speed,.7,1.35);
 const rear=trailTraffic.routePoint(r.course,max(0,r.d-reach));
 const front=trailTraffic.routePoint(r.course,plan.free?r.d+reach:min(r.course.len,r.d+reach));
 const tangent=atan2(front.x-rear.x,rear.z-front.z);
 const angle=tangent+r.bearing+(!r.course.coastal&&r.d<2?delta(launchPoint().heading-tangent)*(1-smooth(0,2,r.d)):0);
 const rate=clamp(delta(angle-p.heading)*22,-3.2,3.2);
 r.turnRate=approach(r.turnRate??0,rate,37,h);
 return delta(p.heading+r.turnRate*h)
}
function pilotStep(h){
 if(plan.corridor)streets.tick(h);
 const r=p.pilot,old=p.v,gear=r.gear;
 if(p.neutral)shiftNeutral(true);
 trailTraffic.advance(r,h);
 if(r.gear!==gear)selectGear(r.gear>gear);
 p.toeAge+=h;p.shift=max(0,p.shift-h);
 p.throttle=r.throttle;p.rpm=r.rpm;p.contactLoad=r.load;
 p.clutch=approach(p.clutch,r.backing||r.speed<.34||r.cut?1:0,18,h);
 updateClutch();
 p.braking=approach(p.braking,r.brake?.71:0,12,h);
 p.bal=-r.weight;p.stand=r.stand;p.leg=r.foot;p.lean=approach(p.lean,r.lean,21,h);
 p.steer=approach(p.steer,r.yaw,18,h);p.forkTurn=approach(p.forkTurn,r.yaw*.45,18,h);
 p.heading=pilotHeading(r,h);
 // 接管當下、經過路口或碰撞後，限制每一步的追線距離。
 const dx=r.x-p.x,dz=r.z-p.z,gap=hypot(dx,dz);
 const t=min(1,h*(r.speed+1.65)/max(gap,.00001));
 p.vx=dx*t/h;p.vz=dz*t/h;p.x+=dx*t;p.z+=dz*t;
 p.v=r.speed;p.acc=approach(p.acc,(p.v-old)/h,12,h);
 p.s=r.point.s;p.d=r.side;p.distance=abs(r.side);
 p.surface=surfaceAt(p.s,p.d,p.distance,p.x,p.z);
 p.frontSpin+=h*(p.v-r.reverse)/model.frontR;p.spin+=h*(p.v-r.reverse)/model.rearR;
 p.kickYaw*=exp(-8*h);p.stun=max(0,p.stun-h);p.logLock=max(0,p.logLock-h);
 p.woodTime=max(0,p.woodTime-h);p.knock=max(0,p.knock-h);
 const soil=trailForces(h,p.v);
 if(r.backing||p.walk.drop||p.walk.locked){
  if(r.backing&&!p.walk.hold&&!p.stun)tell('前方交會　自動駕駛正在退讓',1.6);
  groundPush(h,r.backing,soil);
  pushStep(h,false)
 }
 contactRide(h);p.rearShare=rearShare();
 trailTraffic.contact(h);r.speed=min(r.speed,p.v);
 // 若前後都被堵住，不能繼續頂車或盲目往後退。普通排隊、已脫離和救援不交還操控。
 const c=r.contact;
 if(c&&!p.fall&&!p.backTime){
  if(hypot(p.x-c.x,p.z-c.z)>.85||hypot(p.x-c.other.x,p.z-c.other.z)>2.85)r.contact=null;
  else if((c.age+=h)>3.5+(c.grace||0)&&p.v<.18&&!p.walk.speed){
   togglePilot();
   tell(touchRide?'已交還操控　後方淨空再拉離合、下拉煞車後退，或點救援':'已交還操控　確認後方再按住空白鍵與 ↓ 後退，或按 R 救援',5)
  }
 }
 if(plan.corridor&&r.d>=plan.len-1){
  p.pilot=null;p.throttle=0;journey.arrive()
 }
 if(!p.fall)navigate(h)
}
