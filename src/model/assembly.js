// 匯出預覽圖與首次進站可同步建車，其餘車款在載入期間逐段推進同一份組裝流程。
function finishAssembly(work){
 let part;
 do{part=work.next()}while(!part.done);
 return part.value
}
function makeBike(i){return finishAssembly(assembleBike(i))}
// Frame stations are relative to the seat. The two Hondas share wheel and fork hardware with existing singles.
function hondaTrailBody(frame,b){
 const o=group(frame,0,b.seat,0),red=0xc42a20,black=0x202125,cream=0xf6f3e8;
 if(b.code==='XLR'){
  shellBody(o,cream,[[-.43,-.03,.064,.06],[-.36,-.03,.144,.125],[-.21,-.054,.15,.144],[-.06,-.081,.093,.066],[.14,-.1,.089,.044]],16);
  rod(o,black,[0,.071,-.316],[0,.117,-.316],.049,.045,16);
  for(const side of [-1,1]){
   fair(o,cream,[[-.09,-.03],[-.49,-.002],[-.53,-.09],[-.24,-.21],[-.12,-.19]],.036,.11*side,.008);
   for(let j=0;j<3;j++){
    const z=-.32+j*.053;
    box(o,j===2?0x254599:red,side*.151,-.041,z,.007,.138,.045,-.58)
   }
   box(o,red,side*.131,-.083,.298,.008,.031,.302,.21);
   box(o,0x234285,side*.131,-.12,.264,.008,.019,.22,.21)
  }
 }else{
  // Pressed step-through spine, short solo seat, twin shocks and tubular carrier.
  shellBody(o,red,[[-.48,.07,.063,.059],[-.39,-.055,.087,.105],[-.24,-.183,.095,.08],[-.08,-.16,.1,.091],[.061,-.118,.13,.119],[.25,-.136,.118,.105],[.36,-.142,.06,.052]],14);
  shellBody(o,black,[[-.086,-.052,.071,.025],[-.055,-.041,.114,.044],[.12,-.048,.148,.057],[.23,-.047,.138,.054],[.264,-.05,.105,.041]],16);
  for(const s of [-1,1]){
   const x=s*.16;
   rod(o,black,[x,-.35,.565],[x,-.09,.33],.032,.032,12);
   rod(o,steel,[x,-.463,.657],[x,-.34,.555],.017);
   rod(o,red,[x,-.19,.225],[x,-.022,.53],.014);
   rod(o,red,[x,-.022,.302],[x,-.022,.755],.016);
   box(o,cream,s*.132,-.148,.135,.009,.046,.16);
   rod(o,cream,[s*.094,-.059,-.398],[s*.094,-.187,-.222],.009)
  }
  for(let k=0;k<8;k++)rod(o,red,[-.16,-.022,.302+k*.064],[.16,-.022,.302+k*.064],.013);
  box(o,steel,.198,-.16,.47,.036,.105,.43,-.12);
  for(let k=0;k<7;k++)box(o,black,.218,-.18+.006*k,.305+k*.055,.004,.042,.023,.19);
  box(o,black,-.163,-.11,.475,.085,.114,.31)
 }
}
function* assembleBike(index){
 const spec=bikes[index],i=spec.modelIndex??index,{base,seat,front:frontR,back:rearR}=spec,l=base/2,fat=i===5;
 const root=new T.Group(),lean=group(root),frame=group(lean),y=seat-.89;
 const front=group(lean,0,frontR,-l),back=group(lean,0,rearR,l),steer=group(frame,0,max(1.03+y,2*frontR+(fat?.368:.313)),-l+.216);
 const barSet=group(steer);
 const fw=yield* wheel(front,index,true,frontR);yield;
 const bw=yield* wheel(back,index,false,rearR);yield;
 // Record material families before merging frame/steering parts. Detached
 // components keep their own class when a later assembly stage bakes them.
 function stage(part,fn){
  const parents=[frame,steer,front],start=parents.map(o=>o.children.length);
  const result=fn();
  for(const [i,node] of parents.entries())for(const child of node.children.slice(start[i]))
   child.traverse(o=>{if(o.isMesh)finishGroups.set(o,part)});
  return result
 }
 const fork=stage(3,()=>installFork(frame,steer,front,index));yield;
 const rear=rearAssembly(lean,frame,i,l),swing=rear.swing;yield;
 stage(6,()=>runningGear(frame,i,spec,fork,rear));yield;
 stage(5,()=>powerplant(frame,i,spec));yield;
 const vents=stage(4,()=>exhaustSystem(frame,i,spec));yield;
 stage(2,()=>spec.modelIndex==null?dressedBody(frame,i,spec):hondaTrailBody(frame,spec));yield;
 if(spec.code!=='CT')stage(7,()=>saddle(frame,i,spec));yield;
 const tail=rearTrim(frame,i,spec);yield;
 const carrier=fat?group(frame,0,steer.position.y,steer.position.z):steer;
 const guards=installGuards(carrier,front,i);yield;
 const optics=lampCluster(frame,steer,carrier,i,tail);yield;
 bake(barSet);bake(steer);bake(front);bake(back);
 if(fat)bake(carrier);
 bake(frame);yield;
 let model={vents,optics,fork,rear,carrier,barSet,guards,tail,root,frame,lean,front,back,steer,fw,bw,swing,l,frontR,rearR,seat};
 installDrive(model,i);yield;
 rearPedalSet(model,i);yield;
 yield* makeCockpit(model,i);
 model.semiAuto=!!spec.semiAuto;
 if(spec.semiAuto)for(const {s,lever} of model.instruments.levers)if(s<0)lever.visible=false;
 yield;
 installKickStart(model,spec.code);
 pose(model,0,0,0,0,0,0,0);
 return model
}
function pose(m,pitch,roll,rise,cf,cr,turn,spin){
 m.lean.rotation.set(pitch,0,-roll,'XYZ');
 m.frame.position.y=rise-(cf+cr)*.5;
 m.frame.rotation.x=(cr-cf)/(2*m.l);
 m.frame.position.z=-.52*sin(m.frame.rotation.x);
 poseChassis(m,turn);
 m.fw.rotation.x=-spin*m.rearR/m.frontR;m.bw.rotation.x=-spin;updateDrive(m)
}
function makeRider(m,i){
 const dye=riderDyes(i),items=kitSelection(),[hat,goggles,jersey,pants,boots]=items;
 const torso=group(m.frame),chest=garment(torso,'chest',jersey),armor=garment(torso,'armor',items[6]);
 const helm=group(torso,0,.61,-.069);
 gearMesh(helm,helmetShape(hat,goggles));
 const limbs=group(m.frame),arms=[],legs=[];
 for(const s of [-1,1]){
  const a=garment(limbs,'upper',jersey,s),c=garment(limbs,'sleeve',jersey,s);
  const wrist=rod(limbs,0x232931,[0,0,0],[0,1,0],.037,.032,10);
  arms.push({a,c,wrist,el:garment(limbs,'elbow',items[8],s),tricep:garment(limbs,'tricep',items[8],s),
   glove:blob(limbs,dye.glove,0,0,0,.059,.064,.072),s});
  const thigh=garment(limbs,'thigh',pants,s);
  const shin=rod(limbs,dye.pants,[0,0,0],[0,1,0],.069,.048,9);
  const knee=group(limbs),boot=group(limbs),shaft=group(limbs);
  garment(knee,'knee',items[7],s);garment(boot,'boot',boots,s);garment(shaft,'shaft',boots,s);
  legs.push({s,thigh,shin,knee,boot,shaft})
 }
 m.rider={torso,limbs,arms,legs,helm,hat,goggles,chest,armor,items};
 installCockpit(m,dye);wardrobe.equip(m)
}
// 求兩節腿的膝蓋位置。腳背先抬離腳踏，再向後探出、踏實、推地和收回。
function positionFeet(m,move,p,fall=null){
 let w=p.walk,drop=smooth(0,1,w.drop),r=m.rider;
 const action=footAction(m,p,drop);
 let inverse=drop||p.leg||fall?m.frame.getWorldQuaternion(new T.Quaternion()).invert():null;
 let fx=sin(p.heading),fz=-cos(p.heading);
 for(let [index,leg] of r.legs.entries()){
  let {s,thigh,shin,knee,boot,shaft}=leg;
  const clearPipe=s>0&&m.pedals.offset>0;
  let hip=V(s*(m.pedals.offset?.139:.123),.02,.015).add(r.torso.position);
  let ankle=bootPivot(m,index,boot,action);
  const inside=fall&&s===fall.side;
  const recoverLeg=fall?max(s*(p.crash?.leg||0)*(1-smooth(0,.17,p.crash?.age||0)),inside?fall.plant:0):0;
  const out=smooth(0,1,max(s*p.leg,recoverLeg))*(1-drop);
  const dab=!fall&&p.dab?.side===s?p.dab:null;
  const touch=dab?smooth(0,1,dab.reach):0;
  const plant=out&&!p.air&&!p.activeLift?max(touch,1-smooth(.2,3.8,p.v)):0;
  const fullLength=clamp((m.seat+.038)*.5,.416,.5);
  const legLength=mix(.40,fullLength,plant*out);
  if(out>0&&!fall){
   // 先抬靴繞開腳踏，再向前送。慢到接近停車才把腳收近身體、落地。
   const swing=sin(PI*out),bank=clamp(s*p.lean,0,.55);
   const side=s*((selected===5?.405:.34)+.12*bank+.045*(1-plant));
   const ahead=mix(.44,mix(.055,.14,touch),plant);
   // 接地時靴底短暫停在世界座標，車身向前越過靴子再提起。
   let x=p.x+fx*ahead-fz*side,z=p.z+fz*ahead+fx*side;
   const pin=dab?.pin;
   if(pin){x=mix(x,pin.x,touch);z=mix(z,pin.z,touch)}
   const heel=footprint(x-fx*.07,z-fz*.07,.04).y,toe=footprint(x+fx*.18,z+fz*.18,.04).y;
   const slope=clamp(atan2(toe-heel,.25),-.48,.48);
   const y=max(footprint(x,z,.04).y,mix(heel,toe,.28),p.air?p.height:-Infinity)+.084+.122*(1-plant)
     +(dab?.release?.043*sin(PI*touch):0);
   const target=m.frame.worldToLocal(V(x,y,z));
   target.x=s*max(s*target.x,.29-.062*touch);
   // 髖到踝的距離留出屈膝空間，坡面落差大時不把腿拉直。
   const span=target.sub(hip);
   if(clearPipe){
    // 展腿時先朝旁邊繞開膨脹室，不能只把腳往前送。接地時仍用世界座標鎖定的支點。
    const dx=mix(.404-hip.x,span.x,smooth(.72,1,plant));
    const limit=2*legLength-.018-.044*(1-plant);
    span.x=0;
    span.clampLength(0,sqrt(max(0,limit*limit-dx*dx)));span.x=dx
   }else span.clampLength(0,2*legLength-.018);
   ankle.lerp(span.add(hip),out);
   ankle.x+=s*(clearPipe?.106:.052)*swing;ankle.y+=(clearPipe?.12:.073)*swing;
   const heading=pin?p.heading+touch*delta(pin.heading-p.heading):p.heading;
   const q=new T.Quaternion().setFromEuler(new T.Euler(slope+.20*(1-plant)+.10*swing,-heading-s*.09,0,'YXZ'));
   boot.quaternion.slerp(q.premultiply(inverse),out)
  }else if(out>0){
   // 倒車時向側邊撐地，與主動伸腿分開。
   const reach=smooth(0,4.5,p.v),side=s*((selected===5?.41:.35)+.13*reach+(fall?.low||0)*.62);
   const ahead=.055+.29*reach+(fall?.tip?.14:0),x=p.x+fx*ahead-fz*side,z=p.z+fz*ahead+fx*side;
   const y=footprint(x,z,.04).y+.088+.19*reach;
   const target=m.frame.worldToLocal(V(x,y,z));
   const span=target.sub(hip).clampLength(0,clamp(m.seat+.018,.84,.96));
   ankle.lerp(span.add(hip),out);ankle.y+=.09*sin(PI*out);
   const q=new T.Quaternion().setFromEuler(new T.Euler(.19*reach,-p.heading-s*.14,0,'YXZ'));
   boot.quaternion.slerp(q.premultiply(inverse),out)
  }
  if(drop>0){
   let cycle=w.phase+index*.5,f=cycle%1,swing=clamp((f-.565)/.435);
   let contact=floor(cycle),back=.339-.756*min(.565,f)+.42714*smooth(0,1,swing);
   let side=(selected===5?.392:.333)*s+sin(PI*swing)*s*.044;
   let x=p.x-fx*back-fz*side,z=p.z-fz*back+fx*side;
   if(swing===0&&w.active){
    let pin=w.pins[index];
    if(!pin||pin.contact!==contact)pin=w.pins[index]={x,z,contact};
    x=pin.x;z=pin.z
   }else w.pins[index]=null;
   const floorAt=(dx,dz)=>footprint(x-fz*dx+fx*dz,z+fx*dx+fz*dz,.026).y;
   let toe=floorAt(0,.168),heel=floorAt(0,-.065),mid=floorAt(0,0);
   let slope=clamp(atan2(toe-heel,.233),-.68,.68),roll=clamp(atan2(floorAt(.052,0)-floorAt(-.052,0),.104),-.48,.48);
   let y=max(mid,mix(heel,toe,.279))+.081+.128*sin(PI*swing);
   let target=m.frame.worldToLocal(V(x,y,z));
   ankle.lerp(target,drop);ankle.x+=s*.053*sin(drop*PI);
   let q=new T.Quaternion().setFromEuler(new T.Euler(slope+.11*sin(PI*swing),-p.heading-s*.093,roll,'YXZ'));
   boot.quaternion.slerp(q.premultiply(inverse),drop);
  }
  if(fall&&!inside){
   // 外側靴子抬離腳踏，膝蓋屈曲，不與內側腳同時穿過車架。
   ankle.x+=s*.16*fall.tuck;ankle.y+=.115*fall.tuck;
   ankle.z+=.24*fall.tuck;boot.rotateX(-.39*fall.tuck)
  }
  const kick=s>0&&m.kicker&&m.startPose;
  if(kick)kickBoot(m,ankle,boot);
  boot.position.copy(ankle);
  let line=ankle.clone().sub(hip),d=max(.001,line.length());line.divideScalar(d);
  // 保持屈膝，避免把踩發誤當成伸腿撐地而將護膝抬進手把。
  const extended=max(drop,out)*(1-(kick?.foot||0));
  let front=V(s*(.308+.36*extended),0,-1);
  front.addScaledVector(line,-line.dot(front)).normalize();
  const len=fall||drop?mix(.38,fullLength,extended):kick?mix(legLength,.38,kick.brace):legLength;
  let reach=sqrt(max(.0028,len*len-d*d*.25));
  knee.position.copy(hip).lerp(ankle,.5);
  // 膝蓋繞髖踝連線轉出車架，腳踏與骨段長度都保持固定。前傾時給回錐多留一些空間。
  if(clearPipe&&line.y<-.12){
   const side=V(1,0,0).addScaledVector(line,-line.x).normalize();
   const tucked=.253+.023*(1-smooth(-.14,.07,knee.position.z+front.z*reach));
   const margin=kick?mix(tucked,.402,kick.release*smooth(.48,1,kick.foot)):mix(tucked,.391,smooth(.15,.83,out));
   const spread=clamp((margin-knee.position.x)/max(.001,side.x*reach),0,.92);
   if(front.dot(side)<spread){
    front.set(0,-line.z,line.y).normalize().multiplyScalar(sqrt(1-spread*spread)).addScaledVector(side,spread)
   }
  }
  knee.position.addScaledVector(front,reach);
  const toeOut=-s*(.16+.19*extended);
  knee.rotation.set(0,toeOut,0);
  move(thigh,hip,knee.position);move(shin,knee.position,ankle);
  // 筒身由腳踝朝膝蓋，靴底則仍跟隨腳踏、踩發桿與地面。
  shaft.position.copy(ankle);
  shaft.quaternion.setFromUnitVectors(V(0,1,0),front.subVectors(knee.position,ankle).normalize());
  shaft.rotateY(toeOut*.65);
  // 伸腿時護膝下緣隨小腿向前翻起，避免靴筒頂穿膝片。每幀從固定軸求姿勢，收腿時不累積旋轉。
  if(extended>0)knee.quaternion.slerp(shaft.quaternion,smooth(0,.84,extended));
  shaft.scale.y=min(1,shin.scale.y/.37)
 }
}
function riderPose(m,weight,roll,drop,stunt=0,state=p,fall=null,shoulderTurn=0,manualYaw=0){
 const pView=state;
 let {torso,limbs,arms}=m.rider;
 torso.visible=limbs.visible=true;
 const rise=pView.stand||0;
 // 坐骨以腳踏為基準。起身時髖部稍後收、膝蓋留行程，上身從髖關節前傾。
 const peg=m.pedals.k,lift=clamp(.76-m.seat+peg.y,.13,.205);
 // 站立往後移時稍微沉髖，讓腳掌向前踩煞車後膝蓋仍保留彎曲。
 const crouch=m.pedals.offset?.018*rise*smooth(.45,1,weight):0;
 const seatZ=peg.z+.012+.034*rise+(.105+.035*rise)*weight-.032*stunt-.035*abs(roll);
 torso.position.set(0,m.seat+.031-drop*(1+.84*rise)+.046*stunt+lift*rise-crouch,seatZ);
 let walk=smooth(0,1,pView.walk.drop),stride=pView.walk.phase*TAU,look=pView.walk.look;
 const support=insideSupport(pView);
 const braceLeg=fall||!pView.dab?0:smooth(0,1,pView.dab.reach)*abs(pView.leg);
 // 外側腳踏承重，臀部向外、向前，肩膀比車架更接近直立。
 torso.position.x=.043*walk*sin(stride)-.034*look-.042*Math.sign(pView.leg)*support;torso.position.y-=walk*(.027+.014*cos(2*stride));
 torso.position.z+=.046*walk-.04*support;
 torso.position.y-=.031*braceLeg;
 torso.position.x+=.023*braceLeg*Math.sign(pView.leg);
 torso.rotation.set(-.24-.26*rise+.29*weight-.31*stunt+walk*(.164+.052*cos(2*stride)),.075*walk*sin(stride)+.544*look,-roll*(.49+.27*rise-1.12*support)-.042*walk*sin(stride)+.102*look,'YXZ');
 // 視線先尋找彎道出口，手仍固定在握把上。
 torso.rotation.y-=.095*support*Math.sign(pView.leg);
 const free=1-max(walk,fall?.loss||0,stunt);
 const outside=(pView.counterBody||0)*(1-support)*free;
 const gaze=(pView.lookTurn||0)*(1-.6*support)*free;
 const compress=(pView.kneeFlex||0)*free;
 torso.position.x-=.038*outside;
 torso.position.y-=compress;
 torso.position.z+=.32*compress;
 torso.rotation.z+=.145*outside;
 torso.rotation.y-=.095*gaze+.66*shoulderTurn;
 torso.position.x+=.036*shoulderTurn;
 torso.rotation.z-=.043*shoulderTurn;
 torso.rotation.x-=1.28*compress;
 // 側碰時髖部與肩膀循序回穩。站姿留給膝蓋較多行程，手腳仍由原有關節解算。
 if(!fall&&(pView.coneBrace||pView.coneCounter)){
  const absorb=pView.coneBrace*free,correct=pView.coneCounter*free;
  torso.position.x-=.036*correct;torso.rotation.z+=.124*correct;
  torso.position.y-=absorb*(.012+.032*rise);
  torso.position.z+=absorb*.017;torso.rotation.x-=absorb*(.095-.046*rise)
 }
 if(m.kicker&&m.startPose){
  const {brace,push}=m.startPose,load=brace*(1-.63*push),height=m.kicker.hip;
  torso.position.y+=height*load;
  torso.position.x-=.032*brace;
  torso.position.z-=(.012+height*.19)*brace;
  torso.rotation.x-=(.074+height*1.34)*load;
  torso.rotation.z-=.052*brace
 }
 if(pView.fall||pView.recovery||pView.backTime){
  const brace=fall?fall.loss:smooth(.32,1.26,abs(roll));
  torso.rotation.z=mix(torso.rotation.z,roll*(fall?.brace??.29),brace);
  torso.rotation.y+=fall?.twist||0;torso.rotation.x-=fall?.dive||0;
  torso.position.z-=.084*brace;
  torso.position.x-=Math.sign(roll)*(.055*brace+(fall?.shift||0))
 }
 m.rider.helm.rotation.set(.14*rise-.26*stunt-.108*abs(look)+(fall?.dive||0)*.48,
  1.549*look-(fall?.yaw||0)-.17*support*Math.sign(pView.leg),.067*sin(PI*look)+roll*(fall?.brace||0)*.32,'YXZ');
 m.rider.helm.rotation.y-=.23*gaze+clamp(manualYaw-.66*shoulderTurn,-1.22,1.22);
 m.rider.helm.rotation.x+=compress;
 function move(o,a,b){let v=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=v.length();alignFabric(o,v.normalize())}
 positionFeet(m,move,pView,fall);
 for(let {a,c,el,glove,wrist,tricep,s} of arms){
  let shoulder=V(s*.19,.34,0).applyQuaternion(torso.quaternion).add(torso.position);
  glove.position.copy(m.instruments.grips[s<0?0:1].anchor.position).applyQuaternion(m.steer.quaternion).add(m.steer.position);
  if(fall&&fall.side===s&&fall.reach>0){
   // 靠地側手臂鬆開把手，手肘吸收位移；限制肩腕距離，依坡面高度找落點。
   const target=m.frame.localToWorld(shoulder.clone().add(V(s*.27,.23,-.24)));
   target.y=getHeight(target.x,target.z)+.076;
   const hand=m.frame.worldToLocal(target).sub(shoulder).clampLength(0,.67).add(shoulder);
   glove.position.lerp(hand,fall.reach)
  }
  // 肩與握把決定肘彎角度，彎曲平面朝外，站姿稍微抬肘。
  const axis=glove.position.clone().sub(shoulder),span=max(.001,axis.length());
  axis.divideScalar(span);
  const elbow=s>0?m.startPose?.brace||0:0;
  const pole=V(s,-.34+.19*rise+.35*elbow+compress-.09*s*outside,.34-.06*elbow);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const upper=.303,forearm=.349,along=.5*(span+(upper**2-forearm**2)/span);
  el.position.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,sqrt(max(.004,upper**2-along**2)));
  if(fall){
   const arm=glove.position.clone().sub(shoulder),len=max(.001,arm.length());
   arm.divideScalar(len);
   const hinge=V(s*(.86+.54*fall.brace),-1,.36);
   hinge.addScaledVector(arm,-hinge.dot(arm)).normalize();
   const elbow=shoulder.clone().lerp(glove.position,.5).addScaledVector(hinge,sqrt(max(.002,.345**2-len*len*.25)));
   el.position.lerp(elbow,fall.loss)
  }
  move(a,shoulder,el.position);move(c,el.position,glove.position);
  fitCuff(c,wrist,el,glove,a,tricep)
 }
}
