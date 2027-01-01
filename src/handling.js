// 低速人力操作和救援共用 120 Hz 時鐘。坡度取車身前後及左右的局部高差。
function handSlope(){
 const x=cos(p.heading)*.5,z=sin(p.heading)*.5;
 return {rise:sin(p.roadPitch),bank:clamp(getHeight(p.x+x,p.z+z)-getHeight(p.x-x,p.z-z),-.85,.85)}
}
function liftSeconds(mass,rise,bank,side,mud){
 return clamp((.6+mass/100)*(1+.6*abs(rise)+max(0,-side*bank)+.36*mud),1.25,6.5)
}
function handSpeed(mass,grade,side,mud){
 const ratio=mass/139,load=1+max(0,grade)*ratio*5;
 return (side?.36:.94)*clamp(pow(1/ratio,.62),.58,1.3)*clamp(1-.48*mud,.4,1)/load
}
function beginHandling(down=false){
 clearKeys();paintNotice('');
 const {rise,bank}=handSlope();
 p.hand={held:new Set(),raised:0,roll:p.lean,seconds:liftSeconds(b.mass,rise,bank,p.crash?.side||1,wx.mire),blocked:false};
 p.walk=footState();p.kickYaw=p.slip=p.spinLoss=p.braking=p.brakeSlip=p.leg=p.stand=p.v=p.vx=p.vz=p.spinSpeed=p.throttle=p.impulse=p.stallTime=0;
 p.standing=p.activeLift=p.rearSliding=false;p.padShift=p.startMotion=null;
 p.clutch=1;updateClutch();started=true;
 if(down)killMotor();
 hudTimer=0
}
function toggleHandling(){
 if(!plan.free||p.pilot||p.recovery||p.finishShot||p.backTime)return;
 if(p.hand){
  if(p.fall)return;
  clearKeys();p.hand=null;p.walk=footState();p.forkTurn=0;p.waitBrakeRelease=true;hudTimer=0;
  if(p.stalled)tell(restartHint,3);
  return
 }
 if(p.fall||p.cranking||p.air||p.v>.12||p.lift>.02||p.walk.speed){
  tell('停穩後可牽車或呼叫救援',1.6);return
 }
 beginHandling()
}
function killMotor(){
 p.stalled=true;p.rpm=p.throttle=p.impulse=p.cranking=0;p.startMotion=null
}
function callTow(){
 if(!p.hand)return;
 p.ignitionPending=false;
 rescue();recordTrip();hudTimer=0
}
function handlingStep(h){
 const a=p.hand,w=p.walk;
 if(p.fall){
  const held=a.held.has('Space');
  a.raised=clamp(a.raised+(held?1:-.6)*h/a.seconds);
  p.lean=a.roll*(1-smooth(0,1,a.raised));
  if(a.raised>=1){
   p.fall=p.lean=p.rollRate=p.forkTurn=p.vf=p.vr=p.stun=p.lift=p.pitchRate=0;
   p.crash=null;p.downed=false;p.risk=p.kick=p.steer=0;contactRide(0,true);clearKeys()
  }
  return
 }
 if(!p.stalled)p.rpm=approach(p.rpm,b.idle,8,h);
 const dir=k=>Number(a.held.has('Arrow'+k));
 const forward=dir('Up')-dir('Down'),side=dir('Right')-dir('Left');
 const lateral=!forward&&side;
 const {rise,bank}=handSlope(),grade=forward?rise*forward:bank*side;
 const mud=clamp(wx.mire+.35*p.brush+.8*p.depth);
 const dist=handSpeed(b.mass,grade,lateral,mud)*h;
 const yaw=side*forward*dist*.49;
 const angle=p.heading+yaw*.5,fx=sin(angle),fz=-cos(angle);
 w.drop=min(1,w.drop+h*3);w.active=!!(forward||side);
 p.forkTurn=approach(p.forkTurn,forward?side*.44:0,8,h);
 a.blocked=false;
 if(!w.active)return;
 const {x,z,heading}=p;
 p.x+=dist*(fx*forward-fz*lateral);p.z+=dist*(fz*forward+fx*lateral);p.heading=delta(heading+yaw);
 const stepUp=(sign,r,y)=>{
  const q=footprint(p.x+sign*model.l*sin(p.heading),p.z-sign*model.l*cos(p.heading),r);
  return q.y-y>.13||q.barrier&&q.penetration>.025
 };
 const blocked=stepUp(1,model.frontR,p.front)||stepUp(-1,model.rearR,p.rear)||trunkPush();
 confineRide(h);
 if(blocked||hypot(p.x-x,p.z-z)<dist*.5){
  p.x=x;p.z=z;p.heading=heading;a.blocked=true;return
 }
 const near=nearest(p.x,p.z);
 p.s=near.s;p.d=near.d;p.distance=near.dist;
 p.surface=surfaceAt(p.s,p.d,p.distance,p.x,p.z);
 w.phase+=dist/.76;p.frontSpin+=dist*forward/model.frontR;p.spin+=dist*forward/model.rearR;
 contactRide(h,true);mileage+=dist
}
function handHUD(){
 const a=p.hand;
 hudHidden('handling',!a);
 if(!a)return;
 const down=!!p.fall;
 hudHidden('handLift',!down);hudHidden('handMoves',down);
 hudHidden('handKill',down||p.stalled);hudHidden('handExit',down);
 hudText('handTitle',down?'原地扶車':'牽車脫困');
 hudText('handLoad',b.mass+' kg　坡度 '+round(Math.tan(p.roadPitch)*100)+'%');
 hudText('handStatus',down?'引擎已熄火 · '+(touchRide?'按住下方按鈕':'按住空白鍵')+'約 '+a.seconds.toFixed(1)+' 秒':
  a.blocked?'受阻 · 改向側移或呼叫救援':(p.stalled?'已熄火':b.semiAuto?'自動分離':'已拉離合')+' · '+(touchRide?'按住移動，放開停止':'方向鍵移動，J 回車上'));
 if(down){
  $('handLift').style.setProperty('--raised',a.raised*100+'%');
  hudText('handLift','按住扶車　'+floor(a.raised*100)+'%')
 }
 for(const btn of $('handling').querySelectorAll('[data-move]'))btn.classList.toggle('held',a.held.has(btn.dataset.move))
}
for(const btn of $('handling').querySelectorAll('[data-move]')){
 btn.onpointerdown=e=>{
  if(!p.hand||mode!=='ride'||e.button!==0||!$('modal').hidden)return;
  e.preventDefault();btn.setPointerCapture(e.pointerId);p.hand.held.add(btn.dataset.move)
 };
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>p.hand?.held.delete(btn.dataset.move)
}
$('handExit').onclick=toggleHandling;
$('handRescue').onclick=callTow;
$('handKill').onclick=killMotor;
