// 林道陪騎模型。車架、車輪、上身和各肢段分別合併。整場重用同一組物件。
function makeTrailRider(paint,jersey){
 const tire=0x262321,suit=0x20252b,ivory=0xe8e6d9,rim=0xaaa9a1,visor=0x162e3d;
 const root=group(world),chassis=group(root),frame=group(chassis);
 const ground=shadow(root,0,0,1.28,2.62,.6);
 const wheels=[];
 for(const sign of [-1,1]){
  const wheel=group(root,0,.34,sign*.71);
  ring(wheel,tire,0,0,0,.287,.057,24);
  ring(wheel,rim,0,0,0,.231,.014,22);
  axle(wheel,0x55504a,0,0,0,.07,.158);
  for(let i=0;i<20;i++){
   const a=i*PI/10;
   box(wheel,0x382f27,0,.34*cos(a),.34*sin(a),.118,.018,.044,a);
   if(!(i%2))rod(wheel,rim,[0,0,0],[0,.23*cos(a),.23*sin(a)],.007,.006,4)
  }
  bake(wheel);wheels.push(wheel);
  rod(frame,0xc59a5c,[sign*.094,.34,-.71],[sign*.094,1.092,-.39],.033,.031);
  rod(frame,rim,[sign*.094,.34,.71],[sign*.094,.45,.018],.032);
  rod(frame,0x3b4142,[sign*.115,.39,.09],[sign*.11,.92,-.34],.033);
  box(frame,paint,sign*.152,.78,-.25,.055,.26,.398,-.32);
  box(frame,ivory,sign*.123,.789,.427,.046,.18,.402,-.19);
  box(frame,paint,sign*.362,1.108,-.398,.174,.086,.072);
  box(frame,tire,sign*.41,1.11,-.32,.076,.046,.048)
 }
 axle(frame,0x585d5b,0,.531,.015,.175,.31);
 box(frame,0x4f5050,0,.641,-.136,.28,.241,.22,-.24);
 box(frame,paint,0,.845,-.16,.30,.195,.49,.11);
 box(frame,suit,0,.921,.21,.242,.092,.758,.035);
 box(frame,paint,0,.946,.695,.208,.061,.483,.095);
 box(frame,paint,0,.777,-.777,.185,.066,.558,-.015);
 box(frame,ivory,0,.937,-.518,.244,.235,.078,-.26);
 box(frame,0xfff2c4,0,.931,-.561,.15,.095,.012,-.26);
 box(frame,tire,0,.816,.821,.126,.17,.062,-.26);
 rod(frame,rim,[.139,.569,.118],[.167,.829,.762],.037,.067);
 rod(frame,tire,[.167,.829,.762],[.167,.84,.793],.046);
 axle(frame,suit,0,1.11,-.32,.022,.86);
 bake(frame);
 const tail=box(chassis,new T.MeshBasicMaterial({color:0xff3923}),0,.912,.917,.165,.049,.032);
 const lever=group(chassis,-.176,.342,.044);
 rod(lever,rim,[0,0,0],[0,.018,-.18],.014);
 axle(lever,tire,-.034,.018,-.18,.018,.086);bake(lever);
 const person=group(chassis),torso=group(person);
 // 以髖為原點，護甲、背包和安全帽隨站姿前移。護目鏡與下巴護具保留不同輪廓。
 box(torso,suit,0,.008,.015,.308,.173,.294,.04);
 blob(torso,jersey,0,.25,-.1,.213,.322,.154);
 box(torso,jersey,0,.35,-.132,.403,.226,.241,-.36);
 box(torso,0x303639,0,.251,.065,.30,.397,.129,-.34);
 box(torso,0x4c5250,0,.205,.155,.239,.195,.051,-.34);
 box(torso,ivory,0,.357,.097,.162,.025,.049,-.34);
 rod(torso,suit,[0,.39,-.16],[0,.557,-.204],.089);
 const head=group(torso,0,.55,-.204);
 blob(head,paint,0,.087,-.009,.164,.17,.19);
 box(head,ivory,0,.216,-.018,.08,.045,.218);
 box(head,visor,0,.085,-.149,.289,.102,.105,.12);
 box(head,paint,0,-.01,-.144,.209,.079,.166,.27);
 box(head,suit,0,.189,-.192,.312,.027,.221,.10);
 const sleeves=group(person),relaxed=group(person);
 for(const s of [-1,1]){
  box(head,suit,s*.147,.093,-.028,.028,.056,.212);
  rod(sleeves,jersey,[s*.17,.398,-.142],[s*.395,.321,-.062],.076,.055);
  rod(sleeves,ivory,[s*.29,.357,-.099],[s*.347,.337,-.079],.067,.062);
  blob(sleeves,suit,s*.395,.321,-.062,.062,.065,.068);
 }
 bake(torso);bake(head);bake(sleeves);
 const braid=group(torso);
 rod(braid,0x3a2921,[0,.57,-.048],[.045,.43,.061],.044,.032,7);
 rod(braid,0x422f24,[.045,.43,.061],[.083,.29,.14],.033,.016,7);
 rod(braid,jersey,[.04,.448,.053],[.046,.426,.068],.037,.039,7);
 bake(braid);
 const seatedRotation=new T.Quaternion(),seatShadow=shadow(person,0,-.21,.98,1.48,.57);
 const up=V(0,1,0),dir=V(),elbow=V();
 function limb(shade,r,t,boot=false,parent=person){
  const part=group(parent);
  rod(part,shade,[0,0,0],[0,1,0],r,t,6);
  if(parent===relaxed)blob(part,suit,0,.986,0,.061,.21,.061);
  if(boot){
   box(part,ivory,0,.49,-.032,.121,.52,.085);
   box(part,tire,0,.955,.053,.14,.22,.234);
   box(part,ivory,0,.927,.116,.136,.158,.119)
  }
  bake(part);
  return (x,y,z,u,v,w,size=1)=>{
   part.scale.x=part.scale.z=size;
   part.position.set(x,y,z);
   part.scale.y=dir.set(u-x,v-y,w-z).length();
   part.quaternion.setFromUnitVectors(up,dir.normalize())
  }
 }
 const limbs=[-1,1].map(side=>{
  const hand=group(relaxed);
  blob(hand,suit,0,0,0,.055,.038,.064);
  box(hand,jersey,0,.031,0,.071,.016,.074);
  for(let i=0;i<4;i++)box(hand,suit,(i-1.5)*.022,.002,-.065,.02,.038,.093-.015*abs(i-1));
  blob(hand,suit,-.052*side,0,-.018,.023,.028,.047);
  bake(hand);
  const contact=shadow(relaxed,0,0,.35,.4,.38);
  return {side,hand,contact,upper:limb(jersey,.078,.055,false,relaxed),arm:limb(jersey,.052,.039),thigh:limb(suit,.101,.068),boot:limb(tire,.077,.05,true)}
 });
 const stand=group(root);
 const brace=limb(rim,.016,.012,false,stand);
 const pad=group(stand);
 box(pad,tire,0,0,0,.085,.018,.068);bake(pad);
 const shell=solid.clone();
 shell.transparent=true;
 root.traverse(o=>{if(o.material===solid)o.material=shell});
 root.visible=false;
 // 手掌跟隨膝蓋、地面或護目鏡。把手肘往外帶，腕部移動時上臂和前臂一起彎曲。
 const shoulder=V(),wrist=V(),bend=V();
 function placeArm({side,arm,upper,hand},size,height){
  shoulder.set(side*.17,.398,-.142).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
  dir.subVectors(wrist,shoulder);
  const reach=dir.length();
  dir.normalize();
  bend.set(side*.62,-1,.58);
  bend.addScaledVector(dir,-bend.dot(dir)).normalize();
  elbow.lerpVectors(shoulder,wrist,.5).addScaledVector(bend,sqrt(max(0,(.274*height)**2-reach**2*.25)));
  upper(shoulder.x,shoulder.y,shoulder.z,elbow.x,elbow.y,elbow.z,size);
  arm(elbow.x,elbow.y,elbow.z,wrist.x,wrist.y,wrist.z,size);
  hand.position.copy(wrist);hand.scale.setScalar(size)
 }
 function sit(r,size,height,opacity){
  const s=Math.sign(r.side),y=.093*height,back=r.pose==='recline',gloves=r.pose==='gloves';
  const time=r.restTime,t=time+r.i*2.17,breath=sin(t*1.68),age=time-r.greetAt;
  const wave=smooth(.14,.61,age)*(1-smooth(1.48,2,age));
  const adjust=smooth(.64,.96,sin(t*.71))*(1-wave);
  const look=r.look+.15*sin(t*.74)+.06*sin(t*1.67);
  torso.position.set(0,y,.018);
  torso.rotation.set((back?.65:gloves?.035:.24)+.022*breath+.04*wave,.21*look,s*(back?.093:.025)*cos(.71*t),'YXZ');
  head.rotation.set((back?-.55:gloves?-.21:.015)+.044*breath+.13*wave+.064*sin(6*time)*wave,.78*look,-.06*sin(t),'YXZ');
  for(const link of limbs){
   const {side,thigh,boot}=link;
   const {dx,dz,height:groundY}=r.feet[side<0?0:1];
   const kneeX=side*(abs(dz)>.6?.18:.23),kneeZ=dz*.5;
   const kneeY=(y+groundY+.064)*.5+sqrt(max(.007,(.413*height)**2-(dz**2+(dx-side*.11*size)**2)*.25));
   // 依靴跟、靴底朝向求接地高度，伸直時支點落在腳跟。
   const shin=hypot(kneeX-dx,kneeY-groundY-.064,kneeZ-dz);
   const heel=(.064*abs(kneeZ)+.07*abs(kneeX-dx))*size/shin;
   const ankle=groundY+(heel+.065*(kneeY-groundY))/1.065;
   link.contact.position.set(dx,groundY+.026,dz);link.contact.material.opacity=.4*opacity;
   thigh(side*.11*size,y,0,kneeX,kneeY,kneeZ,size);
   boot(kneeX,kneeY,kneeZ,dx,ankle,dz,size);
   wrist.set(kneeX*.68,kneeY+.055,kneeZ-.13);
   if(back&&side===s)wrist.set(side*.29,.046+r.palmHeight,.235);
   if(gloves)wrist.set(side*.058+.018*sin(t*3),kneeY+.073+.047*adjust,kneeZ-.105);
   link.hand.rotation.x=side===s?0:1.5*wave;
   if(side!==s){
    if(r.pose==='visor'){
     // 觸碰鏡帶後放回膝上。
     bend.set(side*.161,.095,-.086).applyQuaternion(head.quaternion).add(head.position)
      .multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
     wrist.lerp(bend,adjust)
    }
    if(wave)wrist.lerp(bend.set(side*(.41+.077*sin(age*11)),.751+.032*cos(age*11),-.245),wave)
   }
   placeArm(link,size,height)
  }
 }
 function pose(r,opacity){
  const q=r.point,v=r.speed,lean=r.lean,heading=q.heading+r.bearing;
  const [,gender,size,height]=r.person;
  torso.scale.set(size,height,size);braid.visible=gender==='女';
  stand.visible=seatShadow.visible=relaxed.visible=!!r.rest;sleeves.visible=!r.rest;
  function alignArms(arms){
   arms.position.copy(torso.position);arms.quaternion.copy(torso.quaternion);arms.scale.copy(torso.scale)
  }
  const fx=sin(heading),fz=-cos(heading);
  const a=footprint(r.x+fx*.71,r.z+fz*.71,.34).y,b=footprint(r.x-fx*.71,r.z-fz*.71,.34).y;
  const pitch=atan2(a-b,1.42),rise=r.stand;
  root.position.set(r.x,(a+b)*.5+(r.rest?.007:.023),r.z);
  root.rotation.set(pitch,-heading,-lean,'YXZ');
  ground.position.y=.012;ground.rotation.set(-PI/2,0,lean,'ZXY');
  shell.opacity=opacity;ground.material.opacity=opacity*.62;tail.visible=opacity>.55;
  tail.material.color.setHex(!r.rest&&r.brake?0xff3c17:0x921c15);
  for(const w of wheels)w.rotation.x=-r.wheel;
  const toe=Math.sign(r.pedal)*sin(abs(r.pedal)*PI);
  lever.rotation.x=.28*toe;
  const travel=-.037*r.bump+.026*sin(r.wheel*1.6)*r.rough-.044*max(0,r.nod);
  chassis.rotation.x=-.046*r.nod;wheels[0].rotation.order='YXZ';wheels[0].rotation.y=-.39*r.yaw;
  chassis.position.y=travel;
  person.position.set(0,0,0);person.rotation.set(0,0,0);
  if(r.rest){
   // 先消去停車側傾和地形俯仰，讓臀部坐在旁邊的實際地面。
   pad.position.set(-.425,.04,.21).applyQuaternion(root.quaternion).add(root.position);
   pad.position.y=getHeight(pad.position.x,pad.position.z)+.01;
   pad.position.sub(root.position).applyQuaternion(seatedRotation.copy(root.quaternion).invert());
   brace(-.163,.345,.078,pad.position.x,pad.position.y,pad.position.z);
   seatShadow.material.opacity=opacity*.57;
   seatShadow.position.y=.032;
   seatShadow.rotation.x=-PI/2+atan2(r.feet[0].height+r.feet[1].height,-r.feet[0].dz-r.feet[1].dz);
   person.quaternion.copy(root.quaternion).invert();
   person.position.set(r.seatU,r.seatHeight,r.seatV).sub(root.position).applyQuaternion(person.quaternion);
   person.position.y-=travel;
   person.quaternion.multiply(seatedRotation.setFromAxisAngle(up,r.seatYaw));
   sit(r,size,height,opacity);
   return
  }
  head.rotation.set(0,0,0);
  const hip=.963+.156*rise-travel*rise*.68,z=.163+.036*rise-.044*r.nod-.103*r.weight;
  torso.position.set(-.115*lean,hip,z);
  torso.rotation.set(-.19*rise-.108*r.nod-.165*r.weight,-.33*r.yaw,.57*lean,'YXZ');alignArms(sleeves);
  for(const {side:s,arm,thigh,boot} of limbs){
   const foot=max(0,s*r.foot);
   const kneeZ=-.179-.059*r.weight+.092*rise+.104*foot,kneeY=.694+.044*rise-.143*foot,kneeX=s*(.21+.092*foot);
   thigh(.117*size*s-.115*lean,hip,z,kneeX,kneeY,kneeZ,size);
   boot(kneeX,kneeY,kneeZ,s*(.197+.21*foot),.356+(s<0?.057*toe:0)-foot*(.26-.116*smooth(.6,2.7,v)),.031-foot*(.102+.158*smooth(.6,2.7,v)),size);
   elbow.set(s*.395,.321,-.062).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
   arm(elbow.x,elbow.y,elbow.z,s*.362,1.11,-.32,size)
  }
 }
 return {root,pose,tail,torso,wheels,head,stand,limbs}
}
