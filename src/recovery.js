// 120 Hz 倒車。低速由重力接手，前輪滑脫向彎外走，後輪先滑則車尾外甩。
// 力臂、滑動摩擦與回彈為遊戲參數，速度沿用前一步的地面速度。
function tipOver(message,direction,kind='impact',grip=.72){
 if(p.crash||p.recovery)return;
 const side=Math.sign(direction)||1,front=kind==='front',rear=kind==='rear';
 const speed=min(p.v,hypot(p.vx,p.vz)),angle=p.heading-p.slip;
 p.crash={kind,side,age:0,down:0,grip,omega:clamp(p.rollRate*side,-.2,2)+(kind==='tip'?.48:1.36),
  yaw:side*(rear?1.45:front?-.58:.13)*smooth(1,7,speed),grounded:false};
 p.fall=1;p.pilot=null;p.leg=p.throttle=p.impulse=p.pitchRate=p.lift=0;
 p.vx=sin(angle)*speed;p.vz=-cos(angle)*speed;p.v=speed;
 p.activeLift=p.rearSliding=p.standing=false;
 clearKeys();tell(message,1.4)
}
function crashStep(h){
 const c=p.crash,{side,kind}=c;
 c.age+=h;
 // 由接觸面梯度分解重力，滑動阻力只消耗速率，不會在零速反向加速。
 const gx=getHeight(p.x+.5,p.z)-getHeight(p.x-.5,p.z);
 const gz=getHeight(p.x,p.z+.5)-getHeight(p.x,p.z-.5);
 const normal=9.81/sqrt(1+gx*gx+gz*gz);
 if(p.v>.025){
  p.vx-=gx*normal*h;p.vz-=gz*normal*h;
  const speed=hypot(p.vx,p.vz);
  const mu=clamp((c.grounded?.41:.19)+.4*c.grip-.14*wx.mire+.085*p.brush,.25,1.1);
  const fade=max(0,1-(mu*normal+.013*speed*speed)*h/max(speed,.001));
  p.vx*=fade;p.vz*=fade;
  p.x+=p.vx*h;p.z+=p.vz*h
 }else p.vx=p.vz=0;
 p.heading=delta(p.heading+h*c.yaw);c.yaw*=exp(-h*(c.grounded?4.1:1.65));
 p.v=hypot(p.vx,p.vz);
 if(trunkPush())c.yaw*=.25;
 confineRide(h);
 p.slip=p.v>.01?delta(p.heading-atan2(p.vx,-p.vz)):0;
 const fx=sin(p.heading),fz=-cos(p.heading),dx=fx*model.l,dz=fz*model.l;
 p.front=footprint(p.x+dx,p.z+dz,model.frontR).y;
 p.rear=footprint(p.x-dx,p.z-dz,model.rearR).y;
 p.height=p.support=(p.front+p.rear)*.5;p.roadPitch=Math.atan2(p.front-p.rear,2*model.l);
 p.pitch=approach(p.pitch,p.roadPitch,15,h);
 const bank=clamp(Math.atan((-gx*fz+gz*fx)*side),-.16,.22);
 const stop=1.36-bank,arm=.54+.12*p.stand+.0005*b.mass;
 let roll=p.lean*side;
 c.omega+=h*(normal/arm*sin(clamp(roll+bank,.18,1.56))-.83*c.omega);
 roll+=h*c.omega;
 if(roll>=stop){
  roll=stop;
  if(!c.grounded){
   c.grounded=true;p.kick=clamp(c.omega*.127+.025*p.v,.28,1);
   p.vf+=kind==='front'?1.7:.72;p.vr+=kind==='rear'?1.5:.72;
   hit('fall',p.kick*1.25);p.spray+=min(14,p.v*1.1)
  }
  c.omega=c.omega>.6?-.19*c.omega:0
 }
 p.lean=side*roll;
 p.stand=approach(p.stand,0,6.4,h);p.weight=approach(p.weight,kind==='front'?-.48:.05,8,h);
 p.forkTurn=approach(p.forkTurn,side*(kind==='front'?.57:kind==='rear'?-.28:.22),8,h);
 p.spinSpeed*=exp(-h*5);p.spin+=(p.v+p.spinSpeed)*h/model.rearR;
 p.frontSpin+=p.v*h/model.frontR*(kind==='front'?.18:.82);
 p.rpm=approach(p.rpm,b.idle,7,h);p.kickYaw*=exp(-h*8);
 for(const axis of [b.frontAxis,b.rearAxis])advanceSuspension(p,axis,c.grounded?-.012:0,h);
 if(c.grounded){
  c.down+=h;
  p.surface=surfaceAt(p.s,p.d,p.distance,p.x,p.z);
  p.spray+=h*p.v*4;
  while(p.spray>=1){p.spray--;spray(p.surface===0&&wx.mire>.5?6:p.surface)}
  if(c.down>.64&&(p.v<.11||c.down>1.9))rescue(true)
 }
}
const recoverySeconds=7;
function rescue(automatic=false){
 if(p.recovery||(!automatic&&(p.fall||p.backTime)))return;
 const from=p;
 let node=plan.free?nearest(p.x,p.z):(p.lastOnLine||p.nav||closestRoute(p.x,p.z));
 // 不把滑行、離線或下一個未過的關卡當成前進捷徑。
 if(!plan.free){
  const limit=min(node.metres,(plan.targets[check]?.metres??plan.len)-5);
  for(let i=plan.nodes.length-1;i>=0;i--){
   const q=plan.nodes[i];if(q.metres>max(0,limit))continue;
   node=q;
   if(!logs.some(o=>o.type===2&&abs(q.s-o.s)<2.7))break
  }
 }
 const facing=plan.free?p.heading:node.heading;
 let safe=node.s;
 if(plan.free)for(const o of logs)if(o.type===2&&abs(safe-o.s)<2.4)safe=o.s+(cos(facing-spawnAt(safe).heading)<0?3.5:-3.5);
 clearKeys();clearSpray();rescues++;started=true;
 const reset=camReset;
 resetState(safe);
 if(cos(facing-p.heading)<0){p.heading=delta(p.heading+PI);contactRide(0,true)}
 camReset=reset;
 p.recovery={age:0,x:p.x,z:p.z,heading:p.heading,front:p.front,rear:p.rear,base:p.height,pitch:p.pitch,
  from:{x:from.x,z:from.z,heading:from.heading,height:from.height,front:from.front,rear:from.rear,
   lean:from.downed?1.32:from.lean,pitch:from.downed?2.55:from.pitch+from.lift,
   stand:from.stand,steer:from.forkTurn,look:from.walk.look}};
 recoveryStep(0);tell(automatic?'自動救援':'呼叫救援',.82)
}
function recoveryStep(h){
 const r=p.recovery,a=r.from,t=r.age+=h;
 const up=smooth(.28,2.44,t),travel=smooth(1.76,4.94,t),lower=smooth(5.05,6.38,t);
 const upright=smooth(.34,2.5,t),level=smooth(.65,4.85,t);
 p.x=mix(a.x,r.x,travel);p.z=mix(a.z,r.z,travel);
 p.heading=a.heading+delta(r.heading-a.heading)*level;
 p.lean=a.lean*(1-upright);p.pitch=mix(a.pitch,r.pitch,upright);
 p.forkTurn=a.steer*(1-upright);p.stand=a.stand*(1-upright);p.walk.look=a.look*(1-upright);
 const base=mix((a.front+a.rear)*.5,r.base,travel);
 const ground=max(base,getHeight(p.x,p.z))*up*(1-lower)+base*(1-up*(1-lower));
 p.front=ground+mix((a.front-a.rear)*.5,(r.front-r.rear)*.5,travel);
 p.rear=2*ground-p.front;
 p.height=ground+(a.height-(a.front+a.rear)*.5)*(1-up)+.94*up*(1-lower);
 p.roadPitch=Math.atan2(p.front-p.rear,model.l*2);
 p.air=t<6.38;
 if(!p.air){
  if(!r.landed){
   r.landed=true;p.vf=1.25;p.vr=1.08;p.kick=.19;hit('land',.57)
  }
  advanceSuspension(p,b.frontAxis,0,h);advanceSuspension(p,b.rearAxis,0,h)
 }
 if(t>=recoverySeconds-1e-8){
  p.recovery=null;contactRide(0,true);clearKeys();
  tell('救援完成　空白鍵 + ↑ 入一檔',2)
 }
}
