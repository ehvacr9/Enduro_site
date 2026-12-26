// 匯出預覽圖與首次進站可同步建車，其餘車款在載入期間逐段推進同一份組裝流程。
function finishAssembly(work){
 let part;
 do{part=work.next()}while(!part.done);
 return part.value
}
function makeBike(i){return finishAssembly(assembleBike(i))}
function* assembleBike(i){
 const spec=bikes[i],{base,seat,front:frontR,back:rearR}=spec,l=base/2,fat=i===5;
 const root=new T.Group(),lean=group(root),frame=group(lean),y=seat-.89;
 const front=group(lean,0,frontR,-l),back=group(lean,0,rearR,l),steer=group(frame,0,max(1.03+y,2*frontR+(fat?.368:.313)),-l+.216);
 const barSet=group(steer);
 const fw=yield* wheel(front,i,true,frontR);yield;
 const bw=yield* wheel(back,i,false,rearR);yield;
 const fork=installFork(frame,steer,front,i);yield;
 const rear=rearAssembly(lean,frame,i,l),swing=rear.swing;yield;
 runningGear(frame,i,spec,fork,rear);yield;
 powerplant(frame,i,spec);yield;
 const vents=exhaustSystem(frame,i,spec);yield;
 dressedBody(frame,i,spec);yield;
 saddle(frame,i,spec);yield;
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
 yield* makeCockpit(model,i);yield;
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
 let torso=group(m.frame),suit=i===9?0x166043:bikes[i].paint[0],accent=i===5?0x2855af:white;
 let h=m.seat;
 blob(torso,dark,0,.17,0,.235,.306,.159);
 box(torso,suit,0,.315,0,.395,.241,.226);
 box(torso,0x24292c,0,.241,.12,.322,.376,.077,.06);
 box(torso,0x343b40,0,.256,.168,.235,.25,.024,.03);
 label(torso,'69','#fff9ec',0,.27,.186,.18,.155,0);
 for(let s of [-1,1])box(torso,accent,.142*s,.223,.157,.027,.232,.031,.1);
 shellBody(torso,0x393e43,[[-.166,.344,.094,.086],[-.106,.327,.194,.145],[.074,.291,.178,.12]]);
 for(let s of [-1,1]){
  blob(torso,accent,s*.187,.371,.009,.102,.072,.097);
  rod(torso,0x25292a,[s*.168,.33,.154],[s*.158,.437,.049],.024);
  for(let j=0;j<3;j++)box(torso,steel,s*.118,.129+j*.045,.17,.019,.024,.009)
 }
 blob(torso,dark,0,.451,0,.111,.109,.104);
 let helm=group(torso,0,.61,-.069);
 enduroHelmet(helm,white,suit);bake(torso);
 let limbs=group(m.frame),arms=[],legs=[];
 for(let s of [-1,1]){
  let a=rod(limbs,suit,[0,0,0],[0,1,0],.085,.072),c=rod(limbs,dark,[0,0,0],[0,1,0],.066,.051);
  arms.push({a,c,el:blob(limbs,accent,0,0,0,.078,.084,.074),glove:blob(limbs,dark,0,0,0,.059,.064,.072),s});
  // 髖、膝與靴子各自有活動節點，鞋底在踩地段固定於世界座標。
  let thigh=rod(limbs,dark,[0,0,0],[0,1,0],.106,.082,9);
  let shin=rod(limbs,white,[0,0,0],[0,1,0],.078,.058,9);
  let knee=group(limbs),boot=group(limbs);
  blob(knee,suit,0,0,0,.094,.1,.093);
  blob(knee,0x373e45,s*.01,-.01,-.052,.078,.086,.06);
  box(knee,accent,s*.059,-.025,-.064,.041,.038,.058,.1);
  bake(knee);
  shellBody(boot,0x272b30,[[-.205,-.047,.037,.016],[-.18,-.04,.045,.023],[-.15,-.039,.049,.022],[-.077,-.016,.058,.044],[-.03,.001,.056,.058],[.059,0,.052,.058],[.081,-.018,.046,.037]],10);
  shellBody(boot,0x15191c,[[-.2,-.068,.041,.011],[-.156,-.068,.051,.011],[-.097,-.068,.057,.011],[.062,-.068,.055,.011],[.082,-.068,.044,.011]],12);
  for(let q=0;q<11;q++)box(boot,0x252728,0,-.078,-.185+q*.025,q<3?.089+q*.004:.104,.004,.016);
  box(boot,suit,0,.034,.036,.106,.044,.081,-.24);
  box(boot,steel,0,-.046,-.198,.087,.016,.016);
  for(let q=0;q<3;q++)box(boot,dark,0,-.023,-.166+.012*q,.084,.009,.007);
  axle(boot,iron30,s*.052,.002,0,.032,.012,10);
  axle(boot,accent,s*.059,.002,0,.022,.006,8);
  box(boot,white,s*.052,-.02,-.084,.009,.019,.074,.224);
  bake(boot);
  let buckles=[.52,.725].map(()=>rod(limbs,0x383b3d,[0,0,0],[0,1,0],.078,.075,9));
  legs.push({s,thigh,shin,knee,boot,buckles})
 }
 m.rider={torso,limbs,arms,legs,helm};installCockpit(m,i)
}
// 求兩節腿的膝蓋位置。腳背先抬離腳踏，再向後探出、踏實、推地和收回。
function positionFeet(m,move,p,fall=null){
 let w=p.walk,drop=smooth(0,1,w.drop),r=m.rider;
 const action=footAction(m,p,drop);
 let inverse=drop||p.leg||fall?m.frame.getWorldQuaternion(new T.Quaternion()).invert():null;
 let fx=sin(p.heading),fz=-cos(p.heading);
 for(let [index,leg] of r.legs.entries()){
  let {s,thigh,shin,knee,boot,buckles}=leg;
  let hip=V(s*.123,.02,.015).add(r.torso.position);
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
   const span=target.sub(hip).clampLength(0,2*legLength-.018);
   ankle.lerp(span.add(hip),out);
   ankle.x+=s*.052*swing;ankle.y+=.073*swing;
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
  const len=fall||drop||kick?mix(.38,fullLength,extended):legLength;
  let reach=sqrt(max(.0028,len*len-d*d*.25));
  knee.position.copy(hip).lerp(ankle,.5).addScaledVector(front,reach);
  knee.rotation.y=-s*(.16+.19*extended);
  move(thigh,hip,knee.position);move(shin,knee.position,ankle);
  buckles.forEach((o,k)=>{
   o.position.copy(knee.position).lerp(ankle,.51+k*.225);
   o.quaternion.copy(shin.quaternion);o.scale.y=.026
  })
 }
}
function riderPose(m,weight,roll,drop,stunt=0,state=p,fall=null){
 const pView=state;
 let {torso,limbs,arms}=m.rider;
 torso.visible=limbs.visible=true;
 const rise=pView.stand||0;
 // 坐骨以腳踏為基準。起身時髖部稍後收、膝蓋留行程，上身從髖關節前傾。
 const peg=m.pedals.k,lift=clamp(.76-m.seat+peg.y,.13,.205);
 const seatZ=peg.z+.012+.034*rise+(.105+.035*rise)*weight-.032*stunt-.035*abs(roll);
 torso.position.set(0,m.seat+.031-drop*(1+.84*rise)+.046*stunt+lift*rise,seatZ);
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
 m.rider.helm.rotation.set(.14*rise-.26*stunt-.108*look+(fall?.dive||0)*.48,
  1.549*look-(fall?.yaw||0)-.17*support*Math.sign(pView.leg),.067*sin(PI*look)+roll*(fall?.brace||0)*.32,'YXZ');
 function move(o,a,b){let v=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=v.length();o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())}
 positionFeet(m,move,pView,fall);
 for(let {a,c,el,glove,s} of arms){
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
  const pole=V(s,-.34+.19*rise+.35*elbow,.34-.06*elbow);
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
  move(a,shoulder,el.position);move(c,el.position,glove.position)
 }
}
