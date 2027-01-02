const step=1/rideTuning.hz;
const rideTimers=['stun','logLock','logCue','bumpLock','woodTime','knock','liftCool'];
// Scratch owned by the player's fixed step, never shared with traffic or retained by rendering.
const contactFront={hit:{}},contactRear={hit:{}},contactSoil={rut:{}},contactBrush=[0,0];
const contactNear={};
let p={},accum=0,model,viewHeading=0,viewSlope=0,camReset=true;
function spawnAt(s){return s===launchS?launchPoint():at(s)}
function resetState(s,ignitionPending=false){
 resetSignal(model);
 const a=spawnAt(s);
 p={clutch:0,stand:0,standing:false,contactDelay:0,walls:[{age:Infinity,quiet:Infinity},{age:Infinity,quiet:Infinity}],signal:0,signalAge:Infinity,walk:footState(),leg:0,practiceLeg:0,pegTime:0,dab:null,dabWait:0,risk:0,neutral:true,ignitionPending,cranking:0,stalled:ignitionPending,stallTime:0,launching:false,launchLoad:0,heldClutch:0,impulse:0,liftKind:"",toeAge:1,toeDir:0,brakeFoot:0,braking:0,brakeSlip:0,scrub:0,tireUse:0,splash:0,x:a.x,z:a.z,s,d:0,heading:a.heading,v:0,steer:0,steerTravel:0,forkTurn:0,turnRub:0,turnFlex:0,turnStroke:0,rollRate:0,slip:0,throttle:0,lean:0,bal:0,weight:0,activeLift:false,pitchRate:0,shiftBody:0,liftCool:0,backTime:0,runTime:0,runDist:0,oldDepth:0,depth:0,rut:0,traction:1,rpm:ignitionPending?0:b.idle,gear:1,shift:0,lift:0,rearShare:.52,spinSpeed:0,rearSliding:false,
    vx:0,vz:0,vy:0,height:a.y,roadPitch:0,pitch:0,acc:0,spin:0,front:0,rear:0,cf:0,cr:0,vf:0,vr:0,air:false,fall:0,
    surface:surfaceAt(s,0,0,a.x,a.z),spray:0,
    wakes:[1,-1].map(side=>({side,wet:false,drops:0,age:0,fan:side})),
    brush:0,leaves:0,rootGrip:1,spinLoss:0,frontSpin:0,kick:0,kickYaw:0,stun:0,bumpLock:0,pinned:0,releaseTime:0,woodTime:0,logLock:0,logCue:0,knock:0};
 p.coupling=p.pressure=b.semiAuto?0:1;
 p.rearShare=rearShare();p.nav=plan.free?null:closestRoute(p.x,p.z);p.distance=0;contactRide(0,true);camReset=true
}
function humpHeight(d){return .046*(1-smooth(0,.56,abs(d)))}
// 以輪緣前後兩點補足高程網格，輪胎越過短凹坑時仍可由坑緣承重。
function tyreTrack(surface,x,z,fx,fz,radius){
 const fraction=rideTuning.suspension.tyreReach,reach=radius*fraction,ox=fx*reach,oz=fz*reach;
 const rim=radius*(1-sqrt(1-fraction*fraction));
 return max(surface,getHeight(x+ox,z+oz)-rim,getHeight(x-ox,z-oz)-rim)
}
// Pitch torque acts on the two sprung masses. Equal and opposite impulses keep
// vertical COM velocity unchanged and persist into the first landing contact.
function riderMoment(h,l){
 const c=rideTuning.rider;
 if(p.air&&!p.activeLift&&!p.pilot){
  const rate=(p.vr-p.vf)/(2*l),pitch=p.pitch-p.roadPitch;
  const torque=c.airTorque*p.weight-c.airDamping*rate;
  const limit=clamp((c.airLimit-Math.sign(torque)*pitch)/.12);
  const dv=torque*l*h*(torque*rate<0?1:limit);
  p.vf-=dv;p.vr+=dv
 }
 // Front contact is the pivot. Forward weight and actual deceleration must
 // overcome gravity before the rear can unload. Never use brake input alone.
 if(p.air||p.activeLift||p.pilot||p.fall||p.walk.active||p.fHub.gap>rideTuning.suspension.clearance)return 0;
 const effort=p.braking*smooth(.28,.88,-p.weight)*smooth(c.brakeStart,c.brakeFull,p.v);
 if(!effort)return 0;
 const rider=(b.movingMass-b.mass)/b.movingMass;
 const arm=b.base*c.rearBias+rider*(c.offset+c.reach*p.weight);
 const height=b.seat*(c.seatHeight+c.massHeight*rider)+c.standingHeight*rider*p.stand;
 const g=rideTuning.gravity;
 const moment=height*(-p.acc-g*sin(p.roadPitch))-g*cos(p.roadPitch)*arm;
 const rise=max(0,p.roadPitch-p.pitch);
 const angular=(p.vf-p.vr)/b.base;
 const demand=c.brakeMoment*moment/b.base-c.brakeDamping*max(0,angular);
 return effort*clamp(demand,0,g)*(1-smooth(c.noseLimit*.55,c.noseLimit,rise))
}
function contactRide(h,init=false){
 const l=model.l,dx=sin(p.heading)*l,dz=-cos(p.heading)*l;
 const fw=footprint(p.x+dx,p.z+dz,model.frontR,contactFront),rw=footprint(p.x-dx,p.z-dz,model.rearR,contactRear);
 let a=tyreTrack(fw.y,p.x+dx,p.z+dz,dx/l,dz/l,model.frontR);
 let z=tyreTrack(rw.y,p.x-dx,p.z-dz,dx/l,dz/l,model.rearR);
 p.frontStone=fw.stone;p.rearStone=rw.stone;
 p.onBand=false;
 // 錐筒受壓後的有效高度送入原本的輪胎與避震器，兩軸各自取樣。
 if(init){
  p.buzz=p.preload=p.rearLift=p.whipRate=0;
  p.coneHeave=p.coneSide=p.coneBrace=p.coneCounter=0;
  p.coneFront=p.coneRear=0
 }else if(plan.lesson&&practiceMarkers&&record.station&&!p.finishShot){
  advancePracticeCones(h,dx,dz);
  a+=p.coneFront;z+=p.coneRear
 }
 // 站姿吸震與孤輪入口的減速丘共用輪胎取樣，後輪依軸距稍後壓過。
 if(plan.lesson&&record.station?.bands){
  for(const {a:q,half} of record.station.bands){
   const x=p.x-q.x,y=p.z-q.z,d=x*q.fx+y*q.fz;
   if(abs(d)>l+.6||abs(y*q.fx-x*q.fz)>half)continue;
   const axis=dx*q.fx+dz*q.fz;
   const front=humpHeight(d+axis),rear=humpHeight(d-axis);
   a+=front;z+=rear;
   if(max(front,rear)>.0115)p.onBand=true
  }
 }
 // 前輪越過後才讓後輪滾上橫木，避免接觸物本身把前輪彈起而過關。
 if(plan.lesson&&record.station?.logs){
  for(const {a:q,half} of record.station.logs){
   const x=p.x-dx-q.x,y=p.z-dz-q.z;
   if(abs(y*q.fx-x*q.fz)<half)z+=.18*(1-smooth(0,.41,abs(x*q.fx+y*q.fz)))
  }
 }
 // 抬輪時逐步放開前輪約束。前輪懸在木材上方時，不讓障礙物再次把整個車頭頂高。
 const noseLight=smooth(.012,.18,p.lift);
 const frontRoad=mix(a,z+b.base*Math.tan(clamp(p.roadPitch,-.65,.65)),noseLight);
 const angle=Math.atan((frontRoad-z)/(l*2)),base=(frontRoad+z)*.5;
 if(init){
  p.height=base;p.pitch=p.roadPitch=angle;p.front=a;p.rear=z;
  p.fHub=wheelSupport(frontRoad);p.rHub=wheelSupport(z);
  p.fHub.lastX=p.x+dx;p.fHub.lastZ=p.z+dz;p.rHub.lastX=p.x-dx;p.rHub.lastZ=p.z-dz;
  p.support=base;p.supportV=p.vy=0;p.air=false;
  p.touchdown=0;p.counterBody=p.lookTurn=p.kneeFlex=0;return
 }
 woodResponse(fw,rw,h);
 const wasAir=p.air,front=p.fHub,rear=p.rHub;
 const f=b.frontAxis,r=b.rearAxis;
 const c=rideTuning.rider,g=rideTuning.gravity;
 const load=clamp((p.acc+g*sin(p.roadPitch))*c.transfer,-.069,.05);
 const compression=p.stand*max(0,-p.bal)*smooth(2,6,p.v)*(1-p.braking);
 p.preload=approach(p.preload,p.air?0:compression,compression>p.preload?c.compressHz:c.releaseHz,h);
 const preload=p.air?0:p.preload*c.preload;
 const moment=riderMoment(h,l);
 // The rear support must first extend to its droop limit before the tyre lifts.
 const transfer=moment>0?moment+smooth(0,1.5,moment)*g:0;
 const frontTarget=mix((-load*b.dive-p.weight*c.travel+preload)/f.k,-f.droop*.8,noseLight);
 const rearTarget=(load+p.weight*c.travel+preload)/r.k+.023*noseLight;
 advanceWheel(p,f,front,frontRoad,frontTarget,h,-transfer);
 advanceWheel(p,r,rear,z,rearTarget,h,transfer);
 p.support=base;p.height=(front.y+rear.y)*.5;
 p.vy=(front.speed+rear.speed)*.5;
 p.supportV=approach(p.supportV,p.vy,46,h);
 p.front=a;p.rear=z;
 const clearance=rideTuning.suspension.clearance;
 p.air=(front.gap>clearance||noseLight>.95)&&rear.gap>clearance;
 p.rearLift=!p.air&&p.braking>.1&&p.weight<0?rear.gap:0;
 p.touchdown=max(0,p.touchdown-h);
 if(!p.air&&!p.touchdown){
  const impact=max(front.impact*(1-noseLight),rear.impact);
  if(impact>1.27&&(wasAir||impact>3.2)){
   p.kick=max(p.kick,clamp((impact-1.2)*.059,0,.53));
   p.touchdown=.132;hit('land',clamp((impact-.65)*.161,.12,1.28))
  }
 }
 if(!p.air)p.roadPitch=approach(p.roadPitch,angle,10.5,h);
 // 這裡是前後軸連線的角度。模型會再依兩端壓縮差算出車架角度。
 p.pitch=Math.asin(clamp((front.y-rear.y)/(2*l),-.72,.72));
 p.weight=approach(p.weight,clamp(p.bal-(p.pilot?0:p.roadPitch*c.slopeBias),-1,1),c.shiftHz,h);
 // 低速先轉頭，髖部向外側承重。站姿以膝吸收車架上移量，伸展略慢於壓縮。
 const grounded=p.air||p.walk.drop||p.activeLift?0:smooth(.4,1.8,p.v);
 const turn=grounded*clamp(.66*p.steer+1.35*p.lean,-1,1);
 p.lookTurn=approach(p.lookTurn,turn,11,h);
 p.counterBody=approach(p.counterBody,turn*(1-smooth(4,10,p.v)),6.6,h);
 const flex=p.stand*clamp(.014*max(0,p.supportV)+.31*max(0,p.cf+p.cr)+.003*max(0,-p.acc),0,.058);
 p.kneeFlex=approach(p.kneeFlex,flex,flex>p.kneeFlex?23:8,h)
}
// 手動轉向。以 1/120 秒步進，把按鍵行程、前輪舵角和車體傾角分開處理。
function steeringInput(h,key,speed,tilt=false){
 const fast=smooth(3,18,speed),rolling=smooth(2.6,4.2,speed);
 // 林道常用速度下，短軸距、大舵角的車對相同按鍵行程更靈敏。
 // 只拉長這段速度的輸入行程，保留慢速迴轉和高速直行的反應。
 const trail=rolling*(1-smooth(4.5,9,speed));
 const trim=clamp(2.8*(b.lock/b.base-.39)+.15*(1-fast),-.35,.85);
 const stretch=(.18+.31*(trim-.15))*trail;
 // 依輪胎所在路面的抓地力逐步調整，避免跨過車轍時舵角瞬間改變。
 const soft=1-smooth(.68,.91,p.traction);
 p.steerSoft=approach(p.steerSoft??soft,soft,15,h);
 const loose=trail*p.steerSoft;
 const hand=b.rollIn?mix(b.rollIn[0],b.rollIn[1],fast):1;
 const mass=mix(1,b.steeringLoad,.2);
 const travelTime=(1+stretch+.04*loose)*mix(.32,.505,fast)*mix(1,hand*b.steeringLoad,.2);
 let x=p.steerTravel,dt=h;
 // 放開時消除殘餘舵角，反打時先回正，剩餘時間才往另一側施力。
 if(tilt){
  // 傾斜量直接指定行程，繼續套用車款、速度、抓地與舵角曲線。
  // 反打或方向鍵交接時限制瞬間變化，避免由滿舵跳到另一邊。
  const limit=1.45*h/travelTime;
  x+=clamp((key-x)*(1-exp(-18*h/mass)),-limit,limit);
  dt=0
 }else if(x!==0&&x*key<=0){
  const preload=key ? .5 : .2,rate=(key?33:23+fast*2+4*trail+9*loose)/mass;
  const untilCenter=Math.log1p(abs(x)/preload)/rate;
  if(untilCenter<=dt){x=0;dt-=untilCenter}
  else{x=Math.sign(x)*max(0,(abs(x)+preload)*exp(-rate*dt)-preload);dt=0}
 }
 if(key&&!tilt){
  // 鬆軟路面減緩後段增幅，長按仍能用滿原有舵角。
  const boost=(1-rolling)*smooth(.35,.72,abs(x));
  const hold=(1.6*stretch-.32*loose)*smooth(.45,.8,abs(x));
  x=clamp(x+key*dt*(1+boost+hold)/travelTime,-1,1)
 }
 p.steerTravel=x;
 // 略提高中心斜率，保留輕點反應，減少多按一兩個物理步的角度落差。
 const u=abs(x),slope=mix(.365,.25,fast)+.29*trail+.13*loose;
 const mid=9*u**4+3*u*loose;
 p.steer=u===1?x:x*(slope+u*(3-2*slope+(slope-2)*u)-(trim+mid)*u*(1-u)**2);
 return fast
}
function wheelTurn(v,grip){
 // 低速半徑由軸距與舵角決定，逐漸過渡到轉向角速度和側向加速度的限制。
 const crawl=1-smooth(2.7,7.5,v);
 const travelLock=b.lock*mix(.754,1,crawl);
 const k=Math.tan(travelLock)/b.base;
 const rate=1.59*pow(b.turn,.81)/sqrt(b.steeringLoad),side=12.3*pow(b.turn,.37)/pow(b.steeringLoad,.29);
 const speedLimit=pow(1+pow(v*k/rate,4)+pow(v*v*k/side,4),-.25);
 const lock=Math.atan(b.base*k*speedLimit);
 p.forkTurn=lock*p.steer;
 const yaw=v*Math.tan(p.forkTurn)/b.base;
 return yaw*(.69+.31*grip)*(1-.41*clamp(p.lift))*(p.air?.19:1)
}
// 每步直接跟隨按住的那一側，放開即從目前姿勢收回，不補做剩餘行程。
function extendLeg(h){
 const held=Number(!!keys.KeyD)-Number(!!keys.KeyA);
 const busy=p.walk.drop||p.walk.hold||p.fall||p.backTime||p.recovery||p.startMotion&&model.kicker;
 const side=busy?0:held;
 // 連彎先讓原腳踏實，換腳時不會同時伸出雙腿。
 const returning=p.leg&&(!side||p.leg*side<0);
 p.retractLeg=!!returning;
 p.pegTime=max(0,p.pegTime-h);
 const target=!p.pegTime&&!returning?side:0;
 // 從站姿先屈膝回座，換腳時先收回原側。位移曲線由車模套用。
 const rate=abs(target)>abs(p.leg)?4.8*(1-.74*p.stand):side?6.25:5.5;
 p.leg+=clamp(target-p.leg,-h*rate,h*rate);
 if(returning&&!p.leg)p.pegTime=side?.033:.042;
 const rise=p.standing&&!side&&!busy;
 p.stand=approach(p.stand,rise?1-abs(p.leg):0,rise?8:14,h)
}
// 正值為內腳，負值為外腳。舵角與傾角不同向時不判斷內外側。
function legUnavailable(state){
 return state.air||state.walk.drop||state.walk.hold||state.lift>.06||state.activeLift||
    state.fall||state.backTime||state.startMotion||state.recovery||state.ignitionPending
}
function legBalance(state=p){
 const s=Math.sign(state.leg);
 if(!s||legUnavailable(state)||state.v>=7)return 0;
 // 慢速小迴轉的車身傾角較小，仍可由外側腳踏承重。
 const bank=mix(.065,.18,smooth(1.25,4,state.v));
 const dir=Math.sign(state.steer);
 const turn=smooth(.025,.32,abs(state.steer))*smooth(.012,bank,dir*state.lean);
 return s*dir*turn*smooth(.1,.94,abs(state.leg))*(1-smooth(4.5,7,state.v))*(1-state.stand)
}
function insideSupport(state=p){return max(0,legBalance(state))}
// 平衡是外腳踏承重與重心轉移，只有靴底確實受力才顯示撐地。
const balanceThreshold=.03;
function legTurnSide(){
 if(legUnavailable(p)||p.v<.42||p.v>=7)return 0;
 if(p.skidFoot)return p.skidFoot;
 const side=Math.sign(p.steer);
 return abs(p.steer)>.12&&side*p.lean>.012?side:0
}
// 極慢速時即使把手轉到底，傾角也只有幾度。沿用可撐地的小迴轉條件。
function tightTurn(s){
 return p.v<2.85&&s*p.steer>.57&&s*p.lean>.035
}
function legPromptSide(previous){
 if(p.pilot||p.finishShot||p.leg||keys.KeyA||keys.KeyD)return 0;
 const side=legTurnSide();
 if(!side)return 0;
 if(p.skidFoot)return side;
 if(p.v>=5/3.6)return 0;
 // 保留小幅回正餘裕，避免細微的感測器變動反覆啟動提示。
 if(previous===side&&side*p.steer>.48&&side*p.lean>.029)return side;
 return tightTurn(side)?side:0
}
// 由玩家決定伸哪一腿。抬靴、短暫接地、卸重離地共用物理時鐘，避免每幀重設落腳點。
function dabStep(h,soil){
 const s=Math.sign(p.leg),bank=s*p.lean,v=p.v;
 p.dabWait=max(0,p.dabWait-h);
 p.skidFoot=0;
 if(legUnavailable(p)||!s&&(v<.42||v>4.65||abs(p.lean)<=.06)){
  p.dab=null;return 0
 }
 const wet=clamp(soil.mud+.75*soil.sub+.48*(1-soil.traction));
 const skid=smooth(.045,.17,abs(p.slip))+.72*p.spinLoss+.5*p.brakeSlip;
 // 甩尾反打期間以實際車身傾向判斷支撐側，避免剛反打就叫玩家換腳。
 if(wet>.12&&(p.rearSliding||skid>.24)&&abs(p.lean)>.06&&v>=.42&&v<=4.65)p.skidFoot=Math.sign(p.lean);
 if(!s){p.dab=null;return 0}
 const slipping=p.skidFoot===s;
 const tight=tightTurn(s);
 let d=p.dab;
 if(!d){
  if(p.retractLeg||p.dabWait&&p.dabLast===s||v<.42||v>4.65||abs(p.leg)<.86||p.stand>.22||(!tight&&!slipping))return 0;
  d=p.dab={side:s,age:0,reach:0,load:0,pin:null,release:false}
 }
 if(d.side!==s){p.dab=null;return 0}
 d.age+=h;
 if(p.retractLeg||abs(p.leg)<.78||bank<.005||v<.42||v>4.9||d.age>.32||
    (!slipping&&s*p.steer<-.12))d.release=true;
 d.reach=clamp(d.reach+(d.release?-h/.115:h/.085));
 if(!d.reach){p.dab=null;p.dabLast=s;p.dabWait=.28;return 0}
 const fx=sin(p.heading),fz=-cos(p.heading);
 if(!d.pin&&d.reach===1){
  const lateral=s*((selected===5?.415:.35)+.14*bank);
  const x=p.x+.14*fx-fz*lateral,z=p.z+.14*fz+fx*lateral;
  const floor=footprint(x,z,.045);
  d.pin={x,z,y:floor.y,heading:p.heading};
  // 離地過高、深凹處和粗倒木不提供穩定支點。
  if(floor.wood||floor.stone>.09||floor.y-p.height>.16)d.release=true
 }
 if(!d.pin)return 0;
 const dx=d.pin.x-p.x,dz=d.pin.z-p.z,ahead=fx*dx+fz*dz,side=s*(fx*dz-fz*dx);
 const leg=clamp(b.seat+.038,.832,1);
 const drop=p.height-d.pin.y+b.seat*cos(bank)-.066;
 const length=hypot(drop,side-.12-b.seat*sin(bank),ahead+.13);
 if(ahead<-.085||side<.22||side>.6||length>leg+.015)d.release=true;
 // 泥土和積水會降低靴底支撐，快速滑動時也無法可靠承重。只抑制向內傾倒的角速度。
 const purchase=clamp(soil.traction*(1-.51*wet-.26*soil.sub)*(1-.35*clamp(skid)));
 // 靴底卸重後只延續抬腳動畫，不再用殘留力矩穩車。
 if(d.release){d.load=0;return 0}
 const force=purchase*(1-smooth(2.7,4.9,v))*(1-smooth(leg-.045,leg+.015,length));
 d.load=approach(d.load,force,30,h);
 const load=d.load*smooth(.65,1,d.reach);
 if(load&&s*p.rollRate>0)p.rollRate*=exp(-h*load*14);
 return load
}
// 持續推過前輪抓地極限、帶速斜切障礙才累積失穩。減速和回正留出救車時間。
function balanceStep(h,soil,tire){
 if(p.fall)return;
 const contact=dabStep(h,soil);
 const speed=smooth(3,10,p.v),fast=smooth(6.7,12,p.v);
 const corner=clamp((tire.side-.53)*1.6)+.75*clamp((abs(p.slip)-.115)*5);
 const overload=corner*(.43+.95*(1-tire.share)+.91*fast);
 const upset=(1-.29*p.stand)*soil.rough*fast*(.63+.61*p.scrub+.66*abs(p.steer));
 const slide=p.spinLoss*smooth(.07,.28,abs(p.slip))*(.8+abs(p.lean));
 const balance=legBalance(),gain=p.air?0:speed*(overload+upset+slide);
 // 短於 HUD 更新間隔的點地也值得提示。僅保留最近一次事件，物理仍只使用本步受力。
 if(contact>0)p.dabFlash=.16;
 else if(p.dabFlash)p.dabFlash=p.leg&&!p.retractLeg&&!legUnavailable(p)?max(0,p.dabFlash-h):0;
 // 低速大舵角時伸內腳減輕失衡，伸外腳失去外側腳踏支點。
 // 外腳只略放大既有失衡，不會直接改變抓地力、車頭方向或速度。
 const leverage=clamp(1.64*(1-b.mass/b.movingMass),.42,.72);
 const imbalance=p.air||p.walk.drop||p.lift>.06?0:
   smooth(.65,1.7,p.v)*(1-smooth(4.6,6.3,p.v))*smooth(.54,.93,abs(p.steer))*
   smooth(.18,.34,abs(p.lean))*(1-leverage*balance*(balance<0?.22:1))*(1-.56*contact);
 p.risk=clamp(p.risk+h*(gain+2.54*imbalance-.58-.9*(1-speed)));
 if(p.risk>=1){
  const kind=imbalance>.4?'tip':p.spinLoss+.5*abs(p.slip)>.2+p.brakeSlip?'rear':'front';
  tipOver(kind==='tip'?'低速失衡':kind==='rear'?'後輪側滑':'前輪失去抓地',p.lean||p.slip,kind,tire.grip)
 }
 if(plan.lesson&&check===legLesson)lessonLeg(h,balance,contact)
}
function leanResponse(h,yaw,terrainRoll,fast,turn){
 const c=rideTuning.lean;
 if(p.air){
  p.rollRate=(p.rollRate+c.airTorque*p.steer*h)*exp(-c.airDrag*h);
  p.lean=clamp(p.lean+p.rollRate*h,-c.airLimit,c.airLimit);
  return
 }
 // Exact critically damped PD step, with a slower response on loose surfaces.
 const aim=clamp(Math.atan(yaw*p.v*c.gravityScale/rideTuning.gravity)+terrainRoll,-c.max,c.max);
 const response=mix(c.looseResponse,1,clamp(p.traction??1));
 const w=response*(turn?mix(c.turnSlow,c.turnFast,fast):mix(c.returnSlow,c.returnFast,fast))/pow(b.steeringLoad,c.inertia);
 const error=p.lean-aim,q=p.rollRate+w*error,decay=exp(-w*h);
 p.lean=aim+(error+q*h)*decay;
 p.rollRate=(p.rollRate-w*q*h)*decay;
 if(!aim&&abs(p.lean)<.00008&&abs(p.rollRate)<.001)p.lean=p.rollRate=0
}
// 後退由鞋底和地面的接觸推動。p.v 永遠是向前的輪速，倒推另計。
function footState(){
 return {look:0,lookRate:0,shoulder:1,locked:0,hold:0,drop:0,phase:0,speed:0,active:false,blocked:0,pins:[null,null]}
}
// 正值看左肩，負值看右肩。把手回正時留在原側，反打時經過正前方再換肩。
function shoulderCheck(h,accelerating){
 const w=p.walk;
 if(!w.hold&&!w.look)w.shoulder=1;
 if(w.hold&&abs(p.forkTurn)>.055)w.shoulder=-Math.sign(p.forkTurn);
 const target=w.hold>=.134?w.shoulder:0;
 if(w.look===target&&!w.lookRate)return;
 const k=target?17:accelerating?22:19,limit=target?.248:accelerating?.245:.23;
 const dx=clamp(w.look-target,-limit,limit),f=w.lookRate+k*dx,damp=exp(-k*h);
 w.look=clamp(w.look-dx+(dx+f*h)*damp,-1,1);
 w.lookRate=(w.lookRate-k*f*h)*damp;
 if(abs(w.look-target)<.00048&&abs(w.lookRate)<.009){w.look=target;w.lookRate=0}
}
const pushDelay=.425-1e-9;
function pushHint(){
 const pull=!b.semiAuto&&!p.neutral&&!keys.Space;
 return touchRide?(pull?'按住離合器底部，下拉煞車後退':'下拉煞車後退'):
  (pull?'按住空白鍵與 ↓ 後退':'按住 ↓ 後退')
}
function groundPush(h,held,soil){
 const w=p.walk;
 const ready=held&&p.v===0&&!p.air&&!p.stun&&!p.activeLift&&!p.backTime&&!p.fall&&abs(p.lean)<.24;
 w.blocked=max(0,w.blocked-h);
 // 入檔須持續拉到分離區。熄火、換檔輔助或放手後的回彈空行程都不算。
 const free=p.neutral||p.pressure===0&&(b.semiAuto||!!p.pilot||!!keys.Space);
 w.locked=ready&&!free&&!p.pilot?max(w.hold,w.locked)+h:0;
 if(!ready||!free){
  w.hold=0;w.active=false;w.speed=0;
  w.drop=max(0,w.drop-h*3.45);
  if(!w.drop){w.phase=0;w.pins[0]=w.pins[1]=null}
  return
 }
 w.hold+=h;
 w.drop=min(1,w.drop+h*2.86);
 w.active=w.hold>=pushDelay;
 p.throttle=p.impulse=0;p.spinLoss=0;p.slip=0;
 if(!w.active){w.speed=0;return}
 // 單次蹬地有明顯的推、滑、換腳三段。前輪朝上坡時向後較容易。
 let mass=pow(139/b.mass,.41),grade=sin(p.roadPitch);
 let footing=clamp(.48+.52*soil.traction-.31*soil.sub-.11*soil.mud-.12*p.brush,.34,1);
 let effort=clamp(1+1.87*grade*(grade<0?b.mass/139:1),.15,1.19);
 let pulse=1-.32*cos(w.phase*TAU*2+.32);
 let goal=.865*mass*effort*footing*pulse;
 if(w.blocked>0)goal=0;
 w.speed=approach(w.speed,clamp(goal,0,1.22),10.4,h);
 let back=model.l+h*w.speed,ox=p.x-sin(p.heading)*back,oz=p.z+cos(p.heading)*back;
 let rear=footprint(ox,oz,model.rearR);
 if(rear.barrier&&rear.penetration>.025||rear.y-p.rear>.18){
  if(!w.blocked)tell('後輪受阻　按 R 返回林道',1.55);
  w.speed=0;w.blocked=.64
 }
}
function pushStep(h,blocked){
 let w=p.walk;
 if(!w.active)return;
 if(blocked){
  if(!w.blocked)tell('後方受阻　按 R 脫困',1.6);
  w.blocked=.55;w.speed=0;p.vx=p.vz=0;return
 }
 const old=floor(w.phase*2);
 w.phase+=h*w.speed/.756;
 if(floor(w.phase*2)!==old){
  hit(p.depth>.025?'water':'sole',.41+.18*w.speed);
  p.vr+=.045;
 }
}
// 模擬離合器在低速半聯動。換檔依地速決定，不因泥地空轉或騰空而誤升檔。
function windDrag(v){return .39*v*v/b.movingMass}
// 以一段時間的油門需求區分巡航與全力加速，鍵盤點放油門時保留換檔遲滯。
function shiftFactor(demand){
 return mix(.69,1,smooth(.43,.96,demand))
}
function trailPace(sector,bike,climate){
 const factor=paceScale(sector,climate);
 // 顯示輕油門、未受陡坡負載阻擋時的換檔區間。road 已含遊戲的傳動縮放。
 const speed=g=>bike.road[g]*3.6*bike.shiftAt/bike.rev*shiftFactor(.45);
 function gearAt(kmh){
  let g=0;
  while(g+1<bike.count&&kmh>=speed(g))g++;
  return g+1
 }
 const low=round(sector.low*factor),high=round(sector.high*factor);
 const a=gearAt(low),b=gearAt(high);
 return low+'–'+high+' km/h · '+a+(a===b?'':'–'+b)+' 檔'
}
function rollingLoad(v,mat,soil){
 const soft=p.surface===2;
 return mat[5]+windDrag(v)+soil.chatter+soil.viscous*v+
   v*(soft&&selected===5?1.04:mat[4])*(soft?1-.59*p.lift:1)+p.brush*(.42+.31*v)
}
// 由後輪接地點量到人車合成重心。依車重、座高、軸距估算，騎士質量沿用動力模型。
function rearShare(){
 const cg=rideTuning.rider;
 const rider=(b.movingMass-b.mass)/b.movingMass;
 const height=b.seatMM*.001*(cg.seatHeight+cg.massHeight*rider)+cg.standingHeight*rider*p.stand;
 const x=b.base*(1-cg.rearBias)-rider*(cg.offset+cg.reach*p.weight-cg.standOffset*p.stand-cg.leanOffset*abs(p.lean)-cg.footOffset*insideSupport()+cg.hip*p.stand*max(0,p.weight));
 const slope=p.roadPitch;
 const transfer=height*(p.acc+rideTuning.gravity*sin(slope))/(rideTuning.gravity*max(.52,cos(slope)));
 const fraction=clamp(1-(x-transfer)/b.base,.055,.98);
 return mix(fraction,1,smooth(.015,.13,p.lift))
}
function selectGear(up){
 p.gear+=up?1:-1;p.shift=up?b.cut*.001:.065;
 p.impulse=0;
 // 音效與打檔桿共用換檔事件。低畫格下保留到下一次音訊更新。
 p.toeDir=up?1:-1;p.toeAge=0;
 p.gearEvent={up,seconds:p.shift,from:p.rpm,gear:p.gear};
 hit('shift',up?.48:.38)
}
function shiftNeutral(up){
 p.neutral=!up;p.shift=.095;p.toeAge=0;p.toeDir=up?-1:1;
 p.impulse=0;hit('shift',.37)
}
// 落地和一般熄火共用提示。假設側柱已收，入檔拉離合器或空檔都能發動。
function restartHint(){
 if(p.neutral)return touchRide?'N 檔　點[發動]':'N 檔　按 E 重新發動';
 if(b.semiAuto)return (p.gear===4?'停穩升檔':'停穩逐檔降檔')+'回 N，再發動';
 const gear=p.gear+' 檔　';
 if(touchRide)return gear+(keys.Space?'別鬆手，點[發動]':'按住[離合器]底部再發動');
 return gear+(keys.Space?'繼續按住空白鍵，按 E 發動':'按住空白鍵，再按 E 發動')
}
function stallHint(){
 if(!p.stalled||p.recovery||p.pilot||p.fall||p.backTime)return '';
 // 教學上方已有逐步提示，下方只回報熄火。
 return plan.lesson?'引擎熄火':'熄火　'+restartHint()
}
function launchHint(){
 if(p.pilot||p.stalled||p.fall||p.recovery||p.backTime)return '';
 if(b.semiAuto)return p.neutral?(touchRide?'點[升檔]入一檔，再輕補油':'左 Shift 入一檔，再輕補油'):'輕補油，自動接合';
 if(p.neutral){
  if(touchRide)return keys.Space?'別鬆手，點[升檔]入一檔':'按住[離合器]底部，再點[升檔]';
  return keys.Space?'繼續按住空白鍵，按左 Shift 入一檔':'按住空白鍵，再按左 Shift 入一檔'
 }
 if(p.gear!==1||!keys.Space)return '';
 return touchRide?'上滑[油門]輕補油，放開[離合器]':'按 ↑ 輕補油，放開空白鍵'
}
// 只保留一次點按。兩指可差五個物理步，仍須進入該車的全分離區。
// 尚未完成前一次換檔時，等傳動恢復再核對目標檔與車速。
function requestPadShift(up){
 if(p.padShift||p.fall||p.backTime||p.recovery||p.pilot||p.finishShot)return;
 if(b.semiAuto)return manualShift(up);
 if(!p.shift&&(keys.Space||p.ignitionPending)){manualShift(up);return}
 if(p.shift&&(p.stalled||p.neutral||(!up&&p.gear===1)))return;
 p.padShift={up,armed:!!keys.Space,wait:5*step}
}
function servicePadShift(h){
 const pending=p.padShift;
 if(!pending)return;
 if(p.pilot||p.finishShot||p.recovery||p.fall||p.backTime){p.padShift=null;return}
 if(keys.Space)pending.armed=true;
 if(!pending.armed){
  pending.wait-=h;
  if(pending.wait<=1e-8){p.padShift=null;tell('按住離合器底部，再點升檔或降檔',1.2)}
 }else if(!p.shift){
  manualShift(pending.up);
  p.padShift=null
 }
}
function manualShift(up){
 if(p.fall||p.backTime||p.recovery||p.shift>0)return;
 if(p.ignitionPending){tell(touchRide?'先點[發動]啟動引擎':'先按 E 發動引擎',1.2);return}
 if(b.semiAuto){
  if(p.cranking||p.pedalKey)return;
  if(keys.ArrowUp){tell('先收油再踩檔',1.2);return}
  if(up&&!p.neutral&&p.gear===b.count){
   if(!canRotateNeutral()){tell('停穩後才能從四檔回 N',1.2);return}
   p.gear=1;shiftNeutral(false);p.lessonShift=null
  }else{
   if(!up&&!p.neutral&&p.gear===1&&!canRotateNeutral()){tell('請停穩再回 N',1);return}
   if(!shiftTransmission(up))return
  }
  p.toeDir=up?-1:1;
  p.pedalKey=up?'ShiftLeft':'ControlLeft';
  if(p.neutral&&p.stalled)tell(restartHint,2);
  return
 }
 if(!keys.Space&&!p.padShift?.armed){tell('按住空白鍵拉離合器，再按左 Shift 或左 Ctrl',1.45);return}
 shiftTransmission(up)
}
function canRotateNeutral(){return abs(p.v)<.05&&!p.air&&!p.walk.hold}
function shiftTransmission(up){
 if(p.neutral||(!up&&p.gear===1)){
  if(p.neutral&&!up){tell('已在空檔',.85);return}
  if(!p.neutral&&p.v>2){tell('請先減速再切入空檔',1);return}
  if(p.neutral&&p.v>b.road[0]*.975){tell('轉速過高，減速後再入檔',1.2);return}
  // 鍵盤按左 Shift 由 N 選一檔，實體踏桿則由空檔向下踩入一檔。
  p.lessonShift=null;p.shiftClutch=0;
  shiftNeutral(up);
  if(p.stalled&&!plan.lesson&&!b.semiAuto)tell(stallHint,3);
  return true
 }
 const gear=p.gear+(up?1:-1);
 if(gear>b.count){tell('已在最高檔',.85);return}
 if(!up&&p.v>b.road[gear-1]*.975){tell('轉速過高，減速後再降檔',1.2);return}
 const origin=p.lessonShift?p.lessonOrigin:p.gear;
 selectGear(up);
 const moving=p.v>1.2&&!p.stalled&&!p.cranking&&!p.walk.hold;
 if(!b.semiAuto&&touchRide&&moving){
  p.shiftClutch=up?1:-1;
  p.gearEvent.manualBlip=true
 }
 if(p.stalled&&!plan.lesson)tell(stallHint,3.5);
 if(plan.lesson){
  // 同一次拉桿只看接合前後的檔位差，來回踩回原檔不計入練習。
  p.lessonOrigin=origin;
  p.lessonShift=moving&&!p.air?(gear>origin?'upshift':gear<origin?'downshift':'return'):null
 }
 return true
}
function restartMotor(){
 if(!p.stalled||p.fall||p.backTime||p.recovery)return;
 if(!p.neutral&&(b.semiAuto||!keys.Space)&&!p.pilot){tell(stallHint,3);return}
 p.startEvent=p.ignitionPending?'cold':'warm';
 // 起點在接火前保持靜止。途中熄火時仍要能滑行、煞車和操控離合器。
 p.startMotion=starterCycle(b,p.ignitionPending);
 p.cranking=p.startMotion.spin;
 p.ignitionPending=false;p.stalled=false;p.stallTime=0;p.rpm=0;
 tell(voiceFor(b).ignition.crank?'按下啟動鈕':'踩發中',p.cranking)
}
// 從靜止接合才估算拖轉。高檔的輪上扭力較低，需要較多油門才能帶起車重。
function launchLoad(){
 if(p.v<.16)p.launching=true;
 const g=p.gear-1,idleSpeed=b.road[g]*b.idle/b.rev;
 if(p.v>=idleSpeed)p.launching=false;
 if(!p.launching||!g||p.neutral||p.stalled||p.cranking||p.air||!p.coupling||p.shift)return 0;
 const shortfall=1-b.ratios[g]/b.ratios[0];
 const demand=shortfall*1.65+clamp(9.81*sin(p.roadPitch),-.35,.5);
 const push=driveAccel(g,p.rpm)*meteredThrottle(b,p.throttle,p.rpm);
 const slip=1-smooth(.1,1,(p.v+p.spinSpeed)/idleSpeed);
 return p.coupling*slip*smooth(0,.38,demand-push)
}
function updateClutch(pressure=clutchPressure(b,1-p.clutch)){
 p.pressure=pressure;
 p.coupling=clutchCoupling(b,p.pressure,p.gear,p.rpm,p.throttle,p.v+p.spinSpeed,sin(p.roadPitch))
}
// 釋放前的轉速差和拉桿狀態同時供教學與傳動讀取。半聯動推回不會儲存衝量。
function clutchCharge(){
 if(p.heldClutch<=.095||p.shiftClutch||p.shift||p.neutral||p.stalled||p.air||p.stun||
    keys.ArrowDown||!keys.ArrowUp||p.pressure>0)return 0;
 const wheelRpm=(p.v+p.spinSpeed)*b.rev/b.road[p.gear-1];
 return smooth(.24,.74,(p.rpm-max(b.idle,wheelRpm))/b.rev)*p.throttle
}
function clutchStep(h,brake){
 if(b.semiAuto){
  // 車輪反拖仍能維持接合，低轉停車則放開。踩住踏板時切斷傳動。
  const open=p.neutral||p.stalled||p.cranking||p.shift>0||p.pedalKey||p.finishShot;
  const rpm=max(p.rpm,abs(p.v)*b.rev/b.road[p.gear-1]);
  const target=smooth(b.idle+260,b.clutch+400,rpm);
  p.clutch=p.heldClutch=p.impulse=p.launchLoad=p.stallTime=p.shiftClutch=0;
  updateClutch(open?0:clamp(target,p.pressure-h*14,p.pressure+h*8));
  return
 }
 if(p.padShift)servicePadShift(h);
 // 全分離才允許換檔和帶檔發動。手指仍在滑桿上時依行程接合，不把緩放算成彈離合。
 const pull=touchRide?ridePad.pull:null;
 if(keys.Space||p.padShift?.armed||p.finishShot){
  p.clutch=keys.Space&&pull!==null&&!p.finishShot?max(pull,1-b.friction.bite):1;
  p.heldClutch+=h;p.impulse=0
 }else if(pull!==null){
  p.clutch=pull;p.heldClutch=0;p.impulse=0
 }else{
  if(p.heldClutch){
   p.impulse=clutchCharge();
   p.stillPop=p.impulse>.11&&p.v<=.06&&!p.walk.speed
  }
  const spring=p.shiftClutch>0?9:p.shiftClutch<0?7.1:5.6;
  p.heldClutch=0;p.clutch=max(0,p.clutch-h*spring)
 }
 // 手指鬆開後須等拉桿回到接合點才開始傳力，避免在空行程就耗掉大半轉速差。
 p.impulse=max(0,p.impulse-h*(.42+2.33*p.pressure));
 if(brake||p.air||p.stun||p.neutral||p.stalled||!keys.ArrowUp)p.impulse=0;
 updateClutch();
 if(!p.shift&&p.pressure===1)p.shiftClutch=0;
 p.launchLoad=launchLoad();
 const locked=!p.neutral&&!p.stalled&&!p.cranking&&!p.air&&(p.v<.16||p.launchLoad>.48)&&p.pressure>.96&&!p.shift;
 p.stallTime=locked?p.stallTime+h:0;
 const uphill=clamp(sin(p.roadPitch),0,.55);
 const grace=plan.free?clamp(.42-uphill*(.24+.18*b.mass/145),.19,.42):.42;
 if(p.stallTime>grace){
  p.stalled=true;p.rpm=p.throttle=p.impulse=0;
  // 與歸零的轉速、發動鍵一起顯示。退車時先保留離合器提示。
  p.restartNotice=true
 }
}
function throttleStep(h,go,brake){
 const blipping=p.shiftClutch<0&&p.pressure<1;
 const open=b.response*(blipping?1.6:1),close=brake?36:blipping?32:14+.32*b.response;
 p.throttle=approach(p.throttle,go?Number(keys.ArrowUp):0,go?open:close,h)
}
function driveTrain(h,v){
 p.toeAge=min(1,p.toeAge+h);
 p.shift=max(0,p.shift-h);
 if(p.stalled||p.cranking){p.rpm=p.throttle=0;return}
 const g=p.gear-1;
 // VR150 大油門起步時模擬半離合，輪速隨新的 36/13 配齒接上引擎後即恢復全接合。
 // 小油門、跳躍和其他檔位維持原本的接合方式。傳到地面的推力仍由當下轉速和總減速比決定。
 const launch=b.launchRpm&&g===0&&!p.air&&!p.walk.hold?smooth(.55,1,p.throttle):0;
 const clutch=mix(b.idle,launch?mix(b.clutch,b.launchRpm,launch):b.clutch,p.throttle);
 const rolling=(v+p.spinSpeed)*b.rev/b.road[g]*(1-.36*p.brakeSlip);
 let goal=mix(max(clutch,rolling),mix(b.idle,b.rev*.985,p.throttle),p.neutral?1:1-p.coupling);
 if(b.semiAuto&&!p.neutral&&!p.shift&&!p.pedalKey&&!p.pilot){
  goal=max(rolling,b.idle+smooth(0,.32,p.throttle)*(b.clutch-b.idle+500)+p.throttle*500)
 }
 if(p.air)goal=mix(goal,mix(b.idle,b.rev,p.throttle),.56);
 // 分離時保留曲軸慣性，補油由實際滑桿帶轉，接合後逐漸跟隨新檔輪速。
 const follow=p.shiftClutch?mix(b.spool*(goal>p.rpm?1.35:.36),max(26,b.spool),p.coupling):p.shift?46:b.spool;
 p.rpm=approach(p.rpm,clamp(goal,b.idle,b.rev)*(1-.5*p.launchLoad),follow,h)
}
function driveAccel(g,rpm){
 return engineNm(b,rpm)*b.eff*b.ratios[g]/(b.back*b.movingMass)
}
// 輪胎可用抓地力隨溼度與負重改變。用同一個橢圓限制縱向加減速與側向轉彎，單位為 m/s²。
// The caller consumes these fields before the next substep.
function tyreSurface(type){
 const surfaces=rideTuning.surfaces;
 return type===1?surfaces.gravel:type===2?surfaces.mud:type>=3?surfaces.verge:surfaces.hard
}
const wheelForces={grip:0,yaw:0,side:0,share:0,thrust:0};
function resolveTires(h,go,brake,v,mat,soil,soft,loose){
 const slope=sin(p.roadPitch),normal=cos(p.roadPitch);
 p.rearShare=rearShare();
 const bite=clamp(1-(p.rearShare-.52)*.67,.68,1.14);
 const offroad=loose&&(selected===2||selected===9||selected===15||selected===16||selected===18);
 const cfg=rideTuning.tyre,surface=tyreSurface(p.surface),rock=rideTuning.surfaces.rock;
 const frontRock=smooth(cfg.rockMin,cfg.rockFull,p.frontStone||0);
 const rearRock=smooth(cfg.rockMin,cfg.rockFull,p.rearStone||0);
 const rearDrive=mix(surface.drive,rock.drive,rearRock);
 const frontBrake=mix(surface.brake,rock.brake,frontRock);
 const rearBrake=mix(surface.brake,rock.brake,rearRock);
 const rubber=b.grip*p.rootGrip*soil.traction;
 const grip=clamp(rubber*(soft&&selected===5?.46:mat[1])*(1-.21*p.lift),.12,1.22);
 const full=driveAccel(p.gear-1,p.rpm);
 const limiter=1-smooth(.973,1.013,v/b.road[p.gear-1]);
 const engage=p.shift>0?mix(.18,1,1-smooth(0,.042,p.shift)):1;
 const opening=meteredThrottle(b,p.throttle,p.rpm);
 let power=full*opening*engage*limiter*(1-.64*p.launchLoad);
 // 曲軸慣性等效的短暫扭矩，仍受輪胎抓地力和接合進度約束。
 power+=p.impulse*full*1.08*limiter;
 if(slope>0)power*=1-slope*max(-.42,p.weight*.98);
 const coupled=!p.neutral&&!p.stalled&&!p.cranking;
 const throttleForce=Number(coupled)*power*p.coupling*(offroad?.98:soft&&selected===5?.61:mat[3]);
 // 輪胎卸載只會減少可用摩擦力。加速及坡度的載重轉移已由 rearShare 計入。
 const frontGrip=p.fHub.gap>rideTuning.suspension.clearance?0:min(1,p.fHub.load);
 const rearGrip=p.rHub.gap>rideTuning.suspension.clearance?0:min(1,p.rHub.load);
 const driveCap=rideTuning.gravity*rearDrive*grip*p.rearShare*normal*rearGrip*(offroad?1.08:1)*(1-.14*p.spinLoss);
 const bias=mix(cfg.frontBias,1,smooth(.70,.94,1-p.rearShare));
 const brakeContact=bias*frontGrip*frontBrake+(1-bias)*rearGrip*rearBrake;
 const brakeCap=(b.drum?cfg.drum:cfg.brake)*mat[2]*soil.traction*p.rootGrip*normal*pow(b.grip,.42)*brakeContact*
   clamp(1+max(0,-slope)*p.weight*.56-.055*abs(p.lift),.81,1.13);
 const drive=min(throttleForce,driveCap);
 // 送到排氣模型的負載。懸空與空轉時，扭力傳至地面的比例較小。
 const xForce=brake?-brakeCap*(.23*Number(keys.ArrowDown)+.77*p.braking):drive;
 const manual=wheelTurn(p.walk.speed>0?-p.walk.speed:v,grip)*mix(frontGrip,1,smooth(.03,.15,p.lift));
 const frontSide=mix(surface.front,rock.front,frontRock)*mix(cfg.unloadedGrip,1,frontGrip);
 const rearSide=mix(surface.rear,rock.rear,rearRock)*mix(cfg.unloadedGrip,1,rearGrip);
 const sideCap=max(cfg.sideFloor,cfg.sideLimit*grip*normal*bite*mix(frontSide,rearSide,p.rearShare));
 const buzz=mix(surface.buzz,rock.buzz,max(frontRock,rearRock));
 const vibration=p.air||soil.asphalt?0:buzz*smooth(1.5,12,v)*(.34+.66*soil.rough)*(1-.38*p.stand);
 p.buzz=approach(p.buzz,vibration,cfg.feedbackHz,h);
 const side=abs(manual)*v/sideCap,alongTire=abs(xForce)/max(.1,brake?brakeCap:driveCap);
 const demand=sqrt(side*side+alongTire*alongTire);
 const share=1/max(1,demand);
 p.contactLoad=go&&!p.air?clamp((drive*share)/max(.1,throttleForce)):0;
 const driveSlip=clamp((throttleForce-drive*share)/max(2,throttleForce));
 // 車速接近步行時仍可控制離合器在陡坡起步，離開低速區後平滑交還輪胎與引擎。
 let resist=rollingLoad(v,mat,soil);
 if(coupled&&!go&&!brake){
  const ratio=clamp(p.rpm/b.rev);
  const coast=1-b.friction.slipper*smooth(.54,.92,ratio);
  // 降檔需由後輪帶高引擎轉速，輕補油配合得好可減少接合時的拖曳。
  const mismatch=p.shiftClutch<0?clamp(v/b.road[p.gear-1]-ratio,0,.5):0;
  resist+=coast*p.coupling*b.drag*(mix(.88,2.22,ratio)+4*mismatch)*(1-p.throttle)*smooth(.65,2,v)*pow(b.road[0]/b.road[p.gear-1],.24)
 }
 let accel=xForce*share-9.81*slope-resist;
 if(coupled&&go&&!p.stun){
  const crawl=rearGrip*(1-p.launchLoad)*p.coupling/p.gear*(1-smooth(1.25,3.4,v))*smooth(.04,.41,p.throttle);
  accel=mix(accel,max(accel,1.42*clamp(grip+.34,.58,1)),crawl)
 }
 if(brake)accel=min(accel,-1.96*Number(keys.ArrowDown)*brakeContact);
 if(p.air)accel=0;
 p.v=clamp(v+h*accel,0,b.top*1.07);
 if((brake&&p.v<.14)||(!go&&(v===0||p.v<.045)))p.v=0;
 p.acc=approach(p.acc,(p.v-v)/h,15,h);
 // 過量扭矩帶動後輪空轉。周速差以 m/s 積分，在收油或回復抓地後衰減。
 const driven=!brake&&!p.air&&!p.walk.hold&&go;
 const excess=driven?max(0,throttleForce-drive*share):0;
 const freeSpeed=max(0,b.road[p.gear-1]-p.v);
 const spinRate=excess>.06?6.5:mix(7,16,clamp(grip));
 p.spinSpeed=approach(p.spinSpeed,min(freeSpeed,excess*(.72+soil.slide)),spinRate,h);
 if(p.air||p.walk.active||p.spinSpeed<.006)p.spinSpeed=0;
 p.spinLoss=clamp(p.spinSpeed/max(1.4,p.v+p.spinSpeed));
 // 回復門檻低於開始打滑的門檻，避免 HUD 隨輪速小幅波動閃爍。
 p.rearSliding=p.spinLoss>(p.rearSliding?.085:.17)&&p.spinSpeed>.37;
 const usage=p.air||p.walk.active?0:clamp(sqrt(side*side+(brake?alongTire:throttleForce/max(.1,driveCap))**2))*smooth(.1,1.1,v);
 p.tireUse=approach(p.tireUse,usage,usage>p.tireUse?19:11,h);
 p.scrub=approach(p.scrub,p.air?0:clamp(1-share+.14*side+.21*driveSlip),14,h);
 p.brakeSlip=approach(p.brakeSlip,brake&&!p.air?clamp(p.braking*(.035+.41*(1-share)+.14*(1-grip)),0,.42):0,20,h);
 // 低速時以實際移動速度為準，蹬地倒退也沿前輪舵角行走。
 const yaw=manual*share*(v>.001?min(1,p.v/v):1);
 wheelForces.grip=grip;wheelForces.yaw=yaw;wheelForces.side=side;wheelForces.share=share;
 wheelForces.thrust=brake||p.air?0:drive*share;
 return wheelForces
}
function cornerStep(h,turn,fast,soil,tire){
 const v=p.v,travel=v-p.walk.speed,grip=tire.grip;
 const rutTug=clamp(v*.15)*(soil.rut.depth*sin(5.6*p.s+p.d)+soil.rut.wall*p.steer);
 const brushRoll=clamp(v*.23)*p.brush*(.27*sin(p.s*3)+.15*cos(p.s*6.2));
 let yaw=tire.yaw+p.kickYaw*clamp(v*1.5);
 p.kickYaw*=exp(-5*h);
 if(p.air){
  // 在空中偏轉車身時保留起跳的水平速度方向，著地才重新建立側向力。
  const c=rideTuning.rider;
  const input=p.steer*smooth(2,8,v);
  p.whipRate=approach(p.whipRate,input*c.whip,4,h);
  yaw=p.whipRate*(1-smooth(c.whipLimit*.65,c.whipLimit,Math.sign(p.whipRate)*p.slip));
  p.slip=delta(p.slip+yaw*h)
 }else if(!p.walk.speed){
  p.whipRate=0;
  const speed=smooth(.85,6.3,v);
  const side=clamp(tire.side,0,1.4);
  const drift=.029+.131*max(0,1-grip)+rideTuning.tyre.spinSlide*p.spinLoss+.148*(1-tire.share)+.081*p.brakeSlip;
  const target=clamp(speed*(Math.sign(p.steer)*side*drift+rutTug*(abs(p.steer)+p.spinLoss*.58)),-.43,.43);
  // 反打時前輪先恢復側向抓地。回正、收油會縮短甩尾，鬆軟地面仍需較長時間。
  const catching=turn*p.slip<0;
  const rate=((catching?17:turn?8.35:12.8)+2.7*(1-p.throttle))*(.39+.61*min(grip,1.1))+12*(1-speed);
  p.slip=approach(p.slip,target,rate,h);
  if(!target&&abs(p.slip)<.00005)p.slip=0
 }
 if(yaw)p.heading=delta(p.heading+yaw*h);
 leanResponse(h,yaw,brushRoll*.19+rutTug*.62,fast,turn);
 const actual=p.heading-p.slip;
 p.vx=travel*sin(actual);p.vz=-travel*cos(actual);
 p.x+=h*p.vx;p.z+=h*p.vz;
 return travel
}
// 邊界以兩輪外緣保留車長，轉向時不因車身投影改變而將車推來推去。
// x、z 各留一筆接觸，角落可以同時顯示兩面波紋。
function edgeContact(edge,x,z,speed,flightY){
 const fresh=edge.quiet>.26;
 if(fresh){
  edge.age=0;edge.strength=clamp(speed/9,.25,1);
  if(flightY==null)p.kick=max(p.kick,.25*edge.strength)
 }
 edge.x=x;edge.y=flightY??(p.height+1.12);edge.z=z;edge.quiet=0;
 return fresh
}
function confineRide(h){
 const ex=p.walls[0],ez=p.walls[1];
 ex.age+=h;ez.age+=h;ex.quiet+=h;ez.quiet+=h;
 if(plan.venue)return plan.venue.fence();
 if(plan.lesson){p.walk.atEdge=false;return lessonFence(ex)}
 const pad=model.l+max(model.frontR,model.rearR);
 const x=clamp(p.x,rideBounds.left+pad,rideBounds.right-pad);
 const z=clamp(p.z,rideBounds.top+pad,rideBounds.bottom-pad);
 const dx=p.x-x,dz=p.z-z;
 p.walk.atEdge=false;
 if(!dx&&!dz)return;
 p.x=x;p.z=z;
 const back=p.walk.speed>0;
 let fresh=false;
 if(dx){
  fresh=edgeContact(ex,x+Math.sign(dx)*pad,z,abs(p.vx));
  if(dx*p.vx>0)p.vx=0
 }
 if(dz){
  fresh=edgeContact(ez,x,z+Math.sign(dz)*pad,abs(p.vz))||fresh;
  if(dz*p.vz>0)p.vz=0
 }
 // 正撞停住，斜擦只消去法向分量。保留原朝向讓正撞後可以直接蹬退。
 const tangent=hypot(p.vx,p.vz);
 if(back||tangent<max(.06,p.v*.58)){
  p.v=p.vx=p.vz=p.slip=p.walk.speed=0;p.walk.atEdge=back;
  p.activeLift=false;p.lift=p.pitchRate=0;p.impulse=0;
  p.spinLoss=p.spinSpeed=0;p.rearSliding=false
 }else{
  p.v=tangent;
  const alongWall=atan2(p.vx,-p.vz);
  p.slip=clamp(delta(p.heading-alongWall)*.78,-.34,.34);
  p.heading=delta(alongWall+p.slip)
 }
 if(fresh)tell(back?'已到林區邊界　向前騎離':p.v?'林區邊界　沿邊減速':'已到林區邊界　'+pushHint(),1.55)
}
// 只供聲音使用。讓胎塊先扭曲再擦過地面，反向時先卸掉前一次的扭度。
function steeringContact(sweep,dt){
 const speed=abs(p.v)+p.walk.speed;
 if(speed>=1.65||p.air||p.fall||p.recovery||p.backTime||p.finishShot||p.lift>=.015||p.fHub.gap>=.005||p.fHub.load<=0){
  p.turnRub=p.turnFlex=p.turnStroke=0;
  return
 }
 const rate=abs(sweep)/dt;
 const limit=.018*clamp(sqrt(p.fHub.load*b.movingMass/214),.65,1.3);
 const twist=p.turnFlex*exp(-speed*dt*10)+(rate>.06?sweep:0);
 p.turnFlex=clamp(twist,-limit,limit);
 const slip=twist-p.turnFlex;
 // 避震負載變化不應自行觸發聲音。只計入當步實際轉過的角度。
 const slide=slip*sweep>0?min(abs(slip),abs(sweep)):0;
 const target=smooth(.06,.28,rate)*min(1,slide/(3*dt))*(1-smooth(.12,1.65,speed));
 if(target){
  if(p.turnStroke*sweep<0)p.turnStroke=p.turnRub=0;
  p.turnStroke+=Math.sign(sweep)*slide
 }
 p.turnRub=max(target,p.turnRub*exp(-dt*42));
 if(p.turnRub<.004)p.turnRub=p.turnStroke=0
}
function simulate(h){
 const count=max(1,Math.ceil((p.v+16*h)*h/.16));
 const finishing=p.finishShot;
 for(let i=0;i<count&&mode==='ride';i++){
  const before=p.forkTurn,dt=h/count;
  rideStep(dt);
  if(dt>0&&(p.turnFlex||p.turnRub||before!==p.forkTurn))steeringContact(p.forkTurn-before,dt);
  if(plan.lesson&&!check&&!finishing&&mode==='ride')lessonMotion(h/count);
  // 高速會拆成數個子步，過線後的移動留給下一幀慢動作。
  if(!finishing&&p.finishShot)break
 }
}
// 未發動、發動中或尚未起步時只更新車把和重心，不積分航向、位移或計時。
function stationaryControls(h,turn,tilt){
 steeringInput(h,turn,0,!!tilt);
 wheelTurn(0,1);
 p.weight=approach(p.weight,p.bal,8,h)
}
function rideStep(h){
 trailTraffic.move(h);
 if(p.startMotion){
  const motion=p.startMotion;
  motion.age+=h;
  if(p.stalled||p.recovery||p.fall||p.backTime||motion.age>motion.end+.18)p.startMotion=null
 }
 p.kick*=exp(-h*9);if(p.backTime){turnOverStep(h);return}
 if(p.recovery){recoveryStep(h);return}
 if(p.hand){handlingStep(h);return}
 if(p.fall){crashStep(h);return}
 const buttons=keys.ArrowRight||keys.ArrowLeft;
 const tilt=buttons?0:keys.tilt||0;
 const turn=tilt||Number(!!keys.ArrowRight)-Number(!!keys.ArrowLeft);
 if(!p.pilot){
  extendLeg(h);
  p.bal=keys.KeyS||keys.KeyW?Number(!!keys.KeyS)-Number(!!keys.KeyW):keys.balance||0;
 }
 if(p.ignitionPending){
  clutchStep(h,false);
  if(!p.pilot)stationaryControls(h,turn,tilt);
  return
 }
 if(p.cranking){
  p.cranking=max(0,p.cranking-h);
  if(p.cranking&&(p.startMotion?.cold||p.pilot)){
   if(!p.pilot){clutchStep(h,false);stationaryControls(h,turn,tilt)}
   return
  }
  if(!p.cranking){
   p.rpm=b.idle*.64;
   if(p.pilot)tell('自動駕駛　'+plan.short,2.1);
   else if(!p.neutral&&p.gear>1)tell(()=>!p.neutral&&p.gear>1&&p.v<1?'高檔起步較吃力，可先降檔':'',2.6);
   else tell(p.neutral&&!plan.lesson?launchHint:'引擎已發動',plan.lesson?.92:2.6)
  }
 }
 // 只平滑鞋底從腳踏移向煞車的動作，不延後輪胎制動。
 const cover=p.pilot?p.pilot.brake:keys.ArrowDown;
 p.brakeFoot=clamp(p.brakeFoot+(cover?9:-6)*h);
 if(p.pilot){pilotStep(h);return}
 const brake=!!keys.ArrowDown;
 clutchStep(h,brake);
 let go=!!keys.ArrowUp&&!brake&&!p.stalled&&!p.cranking;
 // 煞車隨時有效，停穩後才由 groundPush 檢查傳動是否分離。
 // 最後一項煞停後，讓玩家先鬆開煞車，再按才會蹬退。
 if(!brake)p.waitBrakeRelease=false;
 const requestPush=brake&&!p.waitBrakeRelease&&(!keys.ArrowUp||keys.Space);
 if((go&&!p.neutral&&p.coupling>0)||brake)started=true;
 if(!started){
  stationaryControls(h,turn,tilt);
  p.throttle=approach(p.throttle,go?Number(keys.ArrowUp):0,b.response,h);
  driveTrain(h,0);
  return
 }
 for(const timer of rideTimers)p[timer]=max(0,p[timer]-h);
 if(p.stun)go=false;
 p.rootGrip=approach(p.rootGrip,1,7,h);
 let v=abs(p.v),old=p.surface;p.surface=surfaceAt(p.s,p.d,p.distance,p.x,p.z);
 let off=p.surface>=3,soft=p.surface===2,loose=p.surface===1,mat=surfaceData[p.surface];
 const soil=trailForces(h,v,contactSoil);
 const brush=undergrowth(p.x,p.z,contactBrush),density=brush[0],leaves=brush[1];
 p.brush=approach(p.brush,density,14,h);p.leaves=approach(p.leaves,leaves,15,h);
 if(off&&old<3&&v>2)hit('grass',.52);
 const fast=steeringInput(h,turn,v,!!tilt);
 throttleStep(h,go,brake);
 p.braking=approach(p.braking,brake?Number(keys.ArrowDown):0,brake?(b.brakeRise??(b.drum?15:21)):37,h);
 driveTrain(h,v);
 const tire=resolveTires(h,go,brake,v,mat,soil,soft,loose);
 const previousLift=p.lift;
 onRearWheel(h,brake,v,tire);
 if(p.backTime)return;
 groundPush(h,requestPush,soil);shoulderCheck(h,go);
 if(!p.v)tire.yaw=p.walk.speed?wheelTurn(-p.walk.speed,tire.grip):0;
 const prevX=p.x,prevZ=p.z,prevHeading=p.heading;
 const travel=cornerStep(h,turn,fast,soil,tire);
 if(plan.lesson&&record.station?.logs)practiceLogContact(prevX,prevZ,prevHeading,previousLift);
 trailTraffic.contact(h);
 const blocked=travel!==0&&trunkPush();
 if(plan.lesson&&blocked){
  if(travel<0){
   // 蹬退受阻只取消這一步，避免車身與實牆重疊時被連續推向牆段兩側。
   p.x=prevX;p.z=prevZ;p.heading=prevHeading;p.vx=p.vz=0
  }else if(p.v<.45&&!p.fall)lessonObstacle('前方受阻')
 }
 confineRide(h);
 if(p.fall)return;
 pushStep(h,blocked);
 if(blocked&&p.releaseTime<=0){p.pinX=p.x;p.pinZ=p.z}
 p.releaseTime=blocked?.72:max(0,p.releaseTime-h);
 // 兩株樹幹夾住時也能脫困。放掉控制或已經移開便停止累計。
 if(!p.releaseTime||hypot(p.x-p.pinX,p.z-p.pinZ)>.98||!keys.ArrowUp){
  p.pinned=0;p.pinX=p.x;p.pinZ=p.z
 }else if((p.pinned+=h)>.76){
  if(plan.lesson){if(!p.lessonBlock)lessonObstacle('車輛卡住')}
  else tell(touchRide?'受困時點救援圖示，可側移脫困':'按 J 側移脫困，或按 R 救援',2.5);
  p.pinned=-1.9
 }
 let near=nearest(p.x,p.z,false,contactNear);
 p.s=near.s;p.d=near.d;
 p.distance=near.dist;
 p.frontSpin+=(p.v-p.walk.speed)*h/model.frontR*(1-.71*clamp(p.lift))*(1-p.brakeSlip);p.spin+=(p.v-p.walk.speed+p.spinSpeed)*h/model.rearR*(1-p.brakeSlip*1.29);
 contactRide(h);
 if(!p.finishShot){
  balanceStep(h,soil,tire);
  if(p.fall)return;
  navigate(h);if(mode!=='ride')return
 }
 if(!soft&&!p.wakes[1].wet&&!p.air&&p.rHub.gap<=rideTuning.suspension.clearance&&(v>2||p.rearSliding)&&(soil.sector!==branchSoil.road||off)){
  const cfg=rideTuning.tyre,stone=smooth(cfg.rockMin,cfg.rockFull,p.rearStone);
  const density=mix(tyreSurface(p.surface).spray,rideTuning.surfaces.rock.spray,stone);
  const rate=(v+p.spinSpeed)*(loose?3.7:off?3.4+7*p.spinLoss:1.28+abs(p.slip)*8+soil.mud*4.6+3.2*p.scrub);
  p.spray+=h*min(cfg.roostLimit,density*rate);
  while(p.spray>=1){p.spray--;spray(stone>.5?1:!off&&rand()<wx.mire*.83?6:p.surface)}
 }
}
const bikeShade=shadow(world,0,0,1.26,2.87,.74);
// Both tire contacts share the existing shadow. Fade them independently on lift-off.
const contactShade={value:V()},sprayBrown=C(0x976640);
bikeShade.material.onBeforeCompile=s=>{
 s.uniforms.contactShade=contactShade;
 s.fragmentShader='uniform vec3 contactShade;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec2 local=(vMapUv-.5)*vec2(1.26,2.87);
  vec2 gap=vec2(local.x*6.7,(abs(local.y)-contactShade.x)*3.4);
  float tire=(1.-smoothstep(.015,1.,dot(gap,gap)))*(local.y>0.?contactShade.y:contactShade.z);
  diffuseColor.a=mix(diffuseColor.a,.91,tire);`)
};
// 飛濺的泥水、落葉與塵土共用一次繪製。每個實例保留自己的顏色、透明度和運動。
const sprayLimit=115;
let particles,sprayTint,sprayCloud,ptr=0;
function prepareSpray(){
 particles=Array.from({length:sprayLimit},()=>({pose:new T.Object3D(),color:new T.Color(),life:0}));
 sprayTint=new T.InstancedBufferAttribute(new Float32Array(sprayLimit*4),4).setUsage(T.DynamicDrawUsage);
 sprayCloud=new T.InstancedMesh(blobGeo.clone().setAttribute('color',sprayTint),
  new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),sprayLimit);
 sprayCloud.instanceMatrix.setUsage(T.DynamicDrawUsage);
 sprayCloud.frustumCulled=false;sprayCloud.count=0;world.add(sprayCloud)
}
// 前輪破水、後輪拋水。以輪胎接地點判斷，手動與自駕都經過此處。
function wheelWater(h,v){
 const moving=!p.air&&v>.45;
 let nearPool=moving&&p.x<-6500&&p.z>985&&p.z<1123;
 if(moving)for(let i=0;i<pools.length;i++){
  const pool=pools[i];
  if(abs(p.s-pool[0])<pool[2]*1.28+model.l){nearPool=true;break}
 }
 if(!nearPool){
  for(const w of p.wakes)w.wet=false;
  return
 }
 const dx=sin(p.heading)*model.l,dz=-cos(p.heading)*model.l;
 for(const w of p.wakes){
  const x=p.x+w.side*dx,z=p.z+w.side*dz,near=nearest(x,z,true,contactNear);
  const depth=near.dist<4?puddle(near.s,near.d):0;
  if(depth<.004||(w.side>0?p.fHub.gap:p.rHub.gap)>depth||w.side>0&&p.lift>.06){w.wet=false;continue}
  const force=clamp(.13+.54*sqrt(depth/.293)+.33*min(1,(v+(w.side<0?p.spinSpeed:0))/9));
  if(!w.wet){
   if(w.side>0&&v>1)hit('water',min(1.3,v*.128));
   w.drops=2+4*force;w.age=0;w.wet=true
  }
  w.age-=h;
  if(w.age<=0){
   tyreRipples.value[rippleIndex].set(x,z,0,force);
   rippleIndex=(rippleIndex+1)%tyreRipples.value.length;
   if(w.side<0&&v>2)hit('water',.36*force);
   w.age=clamp(.95/v,.14,.26)
  }
  w.drops+=h*min(95,v*(w.side>0?13:17)*force);
  while(w.drops>=1){
   w.drops--;w.fan=-w.fan;
   spray(2,w.side,depth,force,w.fan)
  }
 }
}
const sprayTones=[
 null,[0x897968,0xaea799,0x645f51],[0xdcc098,0xa18b74,0x67462e,0xede0bf],
 [0x4d3728,0x7a5237],[0x486530,0x8fa437,0xa2bd39],[0xb4763c,0xda9c4f,0x876135],
 [0x392518,0x6a4025,0x895239,0x855736]
];
function spray(kind,side=-1,depth=p.depth,force=1,fan=1){
 const a=particles[ptr];
 ptr=(ptr+1)%sprayLimit;
 const dx=sin(p.heading),dz=-cos(p.heading),water=kind===2;
 const r=water?fan*range(1.6,5.9)*force:range(-2,2);
 const k=water?(side>0?-p.v*range(.18,.5):range(.8,4.3)*force):range(.38,3.24)*(1+.66*p.spinLoss);
 const offset=side*model.l;
 a.pose.position.set(p.x+dx*offset,(side>0?p.front:p.rear)+.09+(water?depth:0),p.z+dz*offset);
 a.vx=-k*dx-r*dz;a.vz=-k*dz+r*dx;
 a.vy=water?range(.95,side>0?3.9:5.15)*force:range(.63,kind===6?3.34:2.32);
 const tone=kind>=3&&kind!==6?(rand()<.29?3:kind===5?5:4):kind;
 a.kind=kind;a.color.set(tone?pick(sprayTones[tone]):0xdba570);
 if(wx.night)a.color.multiplyScalar(kind===2&&beamOn?.27:.091);
 else if(wx.sunset)a.color.multiply(forestLight.uniforms.sunColor.value);
 if(water)a.color.lerp(sprayBrown,.43*wx.mire*(wx.night?.12:1));
 if(kind===6)a.vy*=1+.52*p.spinLoss;
 a.life=a.full=range(.3,.74);a.size=range(.043,.11)*(water?.72:kind===1?.61:1)
}
function animateSpray(dt){
 for(const wave of tyreRipples.value)if(wave.z<1)wave.z+=dt;
 let count=0;
 // Thin only visual instances, never the shared random stream or water contacts.
 const stride=frameRate.fast&&frameRate.pressure>=1.5?(frameRate.pressure>=2.5?3:5):0;
 for(let index=0;index<particles.length;index++){
  const a=particles[index];if(a.life<=0)continue;
  const m=a.pose;a.life-=dt;
  if(a.life<=0)continue;
  m.position.x+=a.vx*dt;m.position.z+=a.vz*dt;m.position.y+=a.vy*dt;a.vy-=(a.kind?10:2.61)*dt;
  let k=a.life/a.full;m.scale.setScalar(a.size*(a.kind?1:1+(1-k)*2.67));
  if(a.kind>=3&&a.kind<6){m.scale.y*=.18;m.scale.z*=.54;m.rotation.z+=dt*8}
  if(a.kind===6)m.scale.y*=1.49;
  if(a.kind===2)m.scale.y*=1.12+min(.95,abs(a.vy)*.18);
  m.rotation.x+=dt*4;
  if(stride&&index%stride===0)continue;
  m.updateMatrix();
  sprayCloud.setMatrixAt(count,m.matrix);
  sprayTint.setXYZW(count++,a.color.r,a.color.g,a.color.b,a.kind?k:.41*k)
 }
 sprayCloud.count=count;
 if(count)sprayCloud.instanceMatrix.needsUpdate=sprayTint.needsUpdate=true
}
function clearSpray(){
 for(const wave of tyreRipples.value)wave.z=1;
 for(const a of particles)a.life=0;
 ptr=sprayCloud.count=0
}
