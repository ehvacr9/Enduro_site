// 自駕共用陪騎路線預讀、齒比、前後輪接觸與檢查點。資格存於本輪，救援不會清除。
function togglePilot(){
 if(plan.lesson)return;
 if(mode!=='ride'||p.fall||p.backTime||p.recovery)return;
 if(p.pilot){
  p.pilot=null;p.standing=p.stand>.5;clearKeys();tell('已接手　本輪不列入排名',1.8);return
 }
 if(p.air||p.activeLift||p.walk.hold){tell('車身穩定後再啟用自動駕駛',1.4);return}
 const guide=trailTraffic.driver();
 if(!guide){tell('請回到路線旁再啟用自駕，可按 R 救援',2);return}
 clearKeys();record.assisted=true;record.trace=null;standings.cancel();p.pilot=guide;p.dab=null;p.dabWait=p.pegTime=0;started=true;
 // 先取得有效路線再啟動。沿用手動的冷、熱車流程，接火前不移動領航點。
 if(p.stalled||p.cranking||p.neutral){
  p.clutch=1;
  if(p.stalled)restartMotor()
 }
 p.stallTime=p.spinLoss=p.spinSpeed=p.risk=p.slip=0;
 p.rearSliding=false;
 tell(p.cranking?'自動駕駛　發動中…　不計排名':'自動駕駛　'+guide.course.short+'　不計排名',2.1)
}
function pilotStep(h){
 const r=p.pilot,old=p.v,gear=r.gear;
 if(p.neutral)shiftNeutral(true);
 trailTraffic.advance(r,h);
 if(r.gear!==gear)selectGear(r.gear>gear);
 p.toeAge+=h;p.shift=max(0,p.shift-h);
 p.throttle=r.throttle;p.rpm=r.rpm;p.contactLoad=r.load;
 p.clutch=approach(p.clutch,r.speed<.34||r.cut?1:0,18,h);
 updateClutch();
 p.braking=approach(p.braking,r.brake?.71:0,12,h);
 p.bal=-r.weight;p.stand=r.stand;p.leg=r.foot;p.lean=r.lean;
 p.steer=r.yaw;p.forkTurn=r.yaw*.45;
 const heading=r.point.heading+r.bearing+delta(launchPoint().heading-r.point.heading)*(1-smooth(0,2,r.d));
 p.heading=delta(p.heading+clamp(delta(heading-p.heading),-3.2*h,3.2*h));
 // 接管當下、經過路口或碰撞後，限制每一步的追線距離。
 const dx=r.x-p.x,dz=r.z-p.z,gap=hypot(dx,dz);
 const t=min(1,h*(r.speed+1.65)/max(gap,.00001));
 p.vx=dx*t/h;p.vz=dz*t/h;p.x+=dx*t;p.z+=dz*t;
 p.v=r.speed;p.acc=approach(p.acc,(p.v-old)/h,12,h);
 p.s=r.point.s;p.d=r.side;p.distance=abs(r.side);
 p.surface=surfaceAt(p.s,p.d,p.distance,p.x,p.z);
 p.frontSpin+=h*p.v/model.frontR;p.spin+=h*p.v/model.rearR;
 p.kickYaw*=exp(-8*h);p.stun=max(0,p.stun-h);p.logLock=max(0,p.logLock-h);
 p.woodTime=max(0,p.woodTime-h);p.knock=max(0,p.knock-h);
 trailForces(h,p.v);contactRide(h);p.rearShare=rearShare();
 trailTraffic.contact(h);r.speed=min(r.speed,p.v);
 if(!p.fall)navigate(h)
}
