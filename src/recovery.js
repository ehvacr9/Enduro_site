// 120 Hz 倒車。低速由重力接手，前輪滑脫向彎外走，後輪先滑則車尾外甩。
// 力臂、滑動摩擦與回彈為遊戲參數，速度沿用前一步的地面速度。
function tipOver(message,direction,kind='impact',grip=.72){
 if(p.finishShot||p.crash||p.recovery)return;
 const side=Math.sign(direction)||1,front=kind==='front',rear=kind==='rear';
 const speed=min(p.v,hypot(p.vx,p.vz)),angle=p.heading-p.slip;
 const rearSlip=clamp(p.spinLoss+.72*abs(p.slip)),load=clamp(.75*p.brakeSlip+.55*p.braking);
 service.damage('fall',.04+speed*.008);
 p.crash={kind,side,age:0,down:0,grip,leg:p.leg,load,rearSlip,
  omega:clamp(p.rollRate*side,-.2,2)+(kind==='tip'?.38:rear?.63:front?1.56+load*.37:1.36),
  yaw:side*(rear?1.72+.64*rearSlip:front?-.64-.21*load:0)*smooth(1,7,speed),grounded:false};
 // 倒車、吊運優先於 pilotStep，保留當下的路線及里程供自動救援使用。
 p.fall=1;p.leg=p.throttle=p.impulse=p.pitchRate=p.lift=0;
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
 const front=kind==='front',rear=kind==='rear',tip=kind==='tip';
 // 後輪橫滑時前輪尚有側向力，帶出短暫反打。前輪先滑時則沿原切線向彎外走。
 const counter=rear?smooth(.075,.21,c.age)*(1-smooth(.23,.46,c.age)):0;
 const dab=tip?smooth(.015,.15,c.age)*(1-smooth(.23,.41,c.age)):0;
 if(p.v>.025){
  p.vx-=gx*normal*h;p.vz-=gz*normal*h;
  if(!c.grounded&&p.v>.6&&(front||rear)){
   const force=(front?-.095*(1-c.grip*.4):.15*counter)*normal*side;
   p.vx+=cos(p.heading)*force*h;p.vz+=sin(p.heading)*force*h
  }
  const speed=hypot(p.vx,p.vz);
  const mu=clamp(.11*dab+(c.grounded?.41:.19)+.4*c.grip-.14*wx.mire+.085*p.brush,.25,1.1);
  const fade=max(0,1-(mu*normal+.013*speed*speed)*h/max(speed,.001));
  p.vx*=fade;p.vz*=fade;
  p.x+=p.vx*h;p.z+=p.vz*h
 }else p.vx=p.vz=0;
 p.heading=delta(p.heading+h*c.yaw);
 c.yaw*=exp(-h*(c.grounded?4.1:rear?1.2+3.6*counter:1.65));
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
 const support=1-.89*dab-.57*counter;
 c.omega+=h*(normal/arm*sin(clamp(roll+bank,.18,1.56))*support-(.83+6.8*dab+counter)*c.omega);
 roll+=h*c.omega;
 if(roll>=stop){
  roll=stop;
  if(!c.grounded){
   c.grounded=true;
   if(!p.pilot){p.stalled=true;p.rpm=0}
   p.kick=clamp(c.omega*.127+.025*p.v,.28,1);
   p.vf+=kind==='front'?1.7:.72;p.vr+=kind==='rear'?1.5:.72;
   hit('fall',p.kick*1.25);p.spray+=min(14,p.v*1.1)
  }
  c.omega=c.omega>.6?-.19*c.omega:0
 }
 p.lean=side*roll;
 p.stand=approach(p.stand,0,front?9:5,h);p.weight=approach(p.weight,front?-.54:rear?.32*counter:.05,8,h);
 p.forkTurn=approach(p.forkTurn,side*(front?.58:rear?-.12-.46*counter:.22+.13*dab),front?14:9,h);
 p.spinSpeed*=exp(-h*5);p.spin+=(p.v+p.spinSpeed)*h/model.rearR;
 p.frontSpin+=p.v*h/model.frontR*(kind==='front'?.18:.82);
 p.rpm=p.stalled?0:approach(p.rpm,b.idle,7,h);p.kickYaw*=exp(-h*8);
 const dive=front?(.036+.023*c.load)*(1-smooth(.08,.27,c.age)):0;
 advanceSuspension(p,b.frontAxis,c.grounded?-.012:dive,h);
 advanceSuspension(p,b.rearAxis,c.grounded?-.012:.026*counter-.3*dive,h);
 if(c.grounded){
  c.down+=h;
  p.surface=surfaceAt(p.s,p.d,p.distance,p.x,p.z);
  p.spray+=h*p.v*4;
  while(p.spray>=1){p.spray--;spray(p.surface===0&&wx.mire>.5?6:p.surface)}
  if(c.down>.64&&(p.v<.11||c.down>1.9)){
   if(plan.free&&!p.pilot)beginHandling(true);else rescue(true)
  }
 }
}
// 手腳動作與頭部共用物理時鐘。手動伸腿仍決定能否救回，失衡後才播放反射動作。
function fallPose(p,roll){
 const r=p.recovery,c=p.crash||r?.from.crash;
 if(!c)return null;
 const fade=r?1-smooth(.28,2.24,r.age):1;
 const {kind,age,side,down}=c,tip=kind==='tip',rear=kind==='rear',front=kind==='front';
 const low=smooth(.42,1.32,abs(roll));
 const loss=smooth(0,tip?.23:rear?.32:.145,age)*fade;
 const settle=smooth(.04,.52,down),impact=down?.5*sin(PI*clamp(down/.23)):0;
 const support=tip?smooth(.01,.17,age)*(1-smooth(.34,.73,age)):0;
 const catchBar=rear?smooth(.03,.18,age)*(1-smooth(.22,.53,age)):0;
 // 後輪滑移時肩膀先朝行進方向回正，前輪滑脫時身體隨突然縮短的前叉俯下。
 const spin=clamp(c.rearSlip||0),brake=clamp(c.load||0);
 const twist=side*((.39+.25*spin)*catchBar+.18*low-.12*support)*loss;
 const dive=((front?.22+.14*brake:rear?.09:.035)*(1-.6*settle)+.13*impact)*loss;
 // 身體落地後手肘收回，不再把手腕鎖在遠處的地面。視線追隨肩膀稍晚。
 const reach=(tip?.88:front?.72:.46)*smooth(.54,1.28,abs(roll))*loss*(1-.44*settle);
 return {side,tip,front,rear,low,loss,twist,dive,reach,
  brace:(.32+.31*support+.13*catchBar+.085*settle)*loss,
  plant:(support+(1-support)*low*.69)*loss,
  tuck:(rear?.97:front?.83:.52)*low*loss,
  shift:(.094*catchBar+.062*support-.052*low)*loss,
  yaw:side*(.14*support-(.14+.13*spin)*catchBar-.095*low)*loss*smooth(.025,.19,age),
  dip:(.24*support+.48*dive-.083*settle*low+.17*impact)*loss,
  horizon:((tip?.58:rear?.76:.87)-.105*settle)*loss}
}
const recoverySeconds=7;
function rescue(automatic=false){
 if(p.ignitionPending||p.cranking){tell(p.cranking?'引擎發動中':'先按 E 發動引擎',1.2);return}
 if(p.recovery||(!automatic&&!p.hand&&(p.fall||p.backTime)))return;
 const duration=plan.free&&!p.pilot?clamp(7+(b.mass-139)*.012+abs(sin(p.roadPitch))*3,6,11):recoverySeconds;
 const from=p,route=from.pilot?.course||plan;
 let node;
 if(route.free)node=nearest(p.x,p.z);
 else{
  // 自駕沿原路線回退，避免在交會處換線。計時路線仍須停在下一關之前。
  const progress=from.pilot?.d??(p.lastOnLine||p.nav||closestRoute(p.x,p.z)).metres;
  const limit=plan.free?progress:min(progress,(plan.targets[check]?.metres??plan.len)-5);
  for(let i=route.nodes.length-1;i>=0;i--){
   const q=route.nodes[i];if(q.metres>max(0,limit))continue;
   node=q;
   if(!logs.some(o=>o.type===2&&abs(q.s-o.s)<2.7))break
  }
 }
 const facing=route.free?p.heading:node.heading;
 let safe=node.s;
 if(route.free)for(const o of logs)if(o.type===2&&abs(safe-o.s)<2.4)safe=o.s+(cos(facing-spawnAt(safe).heading)<0?3.5:-3.5);
 clearKeys();clearSpray();rescues++;started=true;
 const reset=camReset;
 resetState(safe);
 // 8 字繞行時路面里程 s 可能相同，救援必須回到所選弧線，不能吸回道路中線。
 if(node.eight){
  p.x=node.x;p.z=node.z;p.heading=facing;
  p.nav=p.lastOnLine={metres:node.metres,dist:0,s:node.s,heading:facing};
  contactRide(0,true)
 }
 // 吊運只重設車身位置與速度。保留傳動檔位，落地後可以先拉離合降檔，再熱車發動。
 if(!from.pilot){
  p.neutral=from.neutral;p.gear=from.gear;
  p.stalled=automatic||from.stalled||!from.neutral;
  if(p.stalled)p.rpm=0
 }
 if(cos(facing-p.heading)<0){p.heading=delta(p.heading+PI);contactRide(0,true)}
 camReset=reset;
 // 以落地點與靜止車速重建自駕，吊運期間由 recoveryStep 控制車身。
 if(from.pilot)p.pilot=trailTraffic.driverAt(route,node.metres);
 p.recovery={duration,age:0,x:p.x,z:p.z,heading:p.heading,front:p.front,rear:p.rear,base:p.height,pitch:p.pitch,
  from:{crash:from.crash,x:from.x,z:from.z,heading:from.heading,height:from.height,front:from.front,rear:from.rear,
   lean:from.downed?1.32:from.lean,pitch:from.downed?2.55:from.pitch+from.lift,
   stand:from.stand,steer:from.forkTurn,look:from.walk.look}};
 recoveryStep(0);tell(automatic?'自動救援':'呼叫救援',.82)
}
function recoveryStep(h){
 const r=p.recovery,a=r.from,t=r.age+=h*recoverySeconds/r.duration;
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
  if(service.emergency()){tell('救援完成 · 已補充 0.5 L 應急油',5)}
  else if(p.pilot){p.neutral=false;tell('救援完成　繼續自動駕駛',2)}
  else if(p.stalled){
   // 教學上方已常駐顯示下一步，避免救援訊息遮住同一組操作。
   if(plan.lesson)tell('救援完成　引擎已熄火',2.4);
   else tell(()=>'救援完成　'+restartHint(),5)
  }
  else tell(launchHint,2)
 }
}
