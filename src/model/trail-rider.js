// 同一配色共用原始頂點和索引。每個頂點只跟一個關節，保持車輪和護具的硬邊。
const riderShapes=new Map();
function riderShape(parts,lastJoint=parts.length-1){
 const g=new T.BufferGeometry();
 let count=0;
 for(const o of parts)count+=o.geometry.attributes.position.count;
 const ids=new Uint8Array(count),indices=[];
 for(const name of ['position','normal','color']){
  const data=new Float32Array(3*count);
  let offset=0;
  for(const o of parts){
   if(name==='color'&&!o.material.vertexColors){
    const end=offset+3*o.geometry.attributes.position.count;
    for(;offset<end;offset+=3)o.material.color.toArray(data,offset)
   }else{
    const a=o.geometry.attributes[name];
    if(a.normalized){
     for(let i=0;i<a.count;i++){
      data[offset++]=a.getX(i);data[offset++]=a.getY(i);data[offset++]=a.getZ(i)
     }
    }else{data.set(a.array,offset);offset+=a.array.length}
   }
  }
  g.setAttribute(name,new T.BufferAttribute(data,3))
 }
 let base=0;
 const tags=parts.some(o=>o.geometry.attributes.finishTag)?new Uint8Array(count):null;
 for(const [i,{geometry}] of parts.entries()){
  if(geometry.attributes.finishTag)tags.set(geometry.attributes.finishTag.array,base);
  const n=geometry.attributes.position.count,index=geometry.index;
  ids.fill(i===parts.length-1?lastJoint:i,base,base+n);
  if(index)for(const j of index.array)indices.push(base+j);
  else for(let j=0;j<n;j++)indices.push(base+j);
  base+=n
 }
 g.setAttribute('riderPart',new T.BufferAttribute(ids,1));g.setIndex(indices);
 if(tags)g.setAttribute('finishTag',new T.BufferAttribute(tags,1));
 // 包含下車後坐在車旁的騎士，不依尚未套用姿勢的頂點剔除。
 g.boundingSphere=new T.Sphere(V(0,1,0),4.5);
 return g
}
// The distant mesh uses the same joint indices. Keep steering, limbs, wheel spin and livery,
// replacing sub-pixel spokes, tread blocks and helmet vents with a lighter silhouette.
function trailHelmet(paint){
 const helmet=new T.Group();
 blob(helmet,0xe8e6d9,0,.02,.015,.19,.195,.193);
 box(helmet,0x252d32,0,.01,-.003,.378,.067,.222);
 box(helmet,paint,0,.12,-.19,.31,.027,.25,.08);
 box(helmet,0x269ec2,0,.007,-.166,.31,.084,.086);
 box(helmet,paint,0,-.108,-.148,.232,.076,.207);
 for(const s of [-1,1])box(helmet,paint,s*.126,-.086,-.097,.05,.079,.175,.22,-s*.33);
 bake(helmet);
 return helmet.children[0]
}
function distantRiderShape(parts,gear,wheels,helmet){
 const wheel=new T.Group();
 mesh(wheel,new T.TorusGeometry(.283,.062,4,12),0x262321).rotation.y=PI/2;
 axle(wheel,0x55504a,0,0,0,.075,.158,6);
 for(let i=0;i<3;i++)box(wheel,0xaaa9a1,0,0,0,.018,.46,.018,i*PI/3);
 bake(wheel);
 return riderShape(parts.map(part=>part.parent===gear?helmet:
  wheels.includes(part.parent)?wheel.children[0]:part))
}
// 只在第一次出現該配色時建立車體與服裝。之後只需可獨立做動的關節。
function batchRider(root,paint,jersey,shell,gear,wheels,riding,extras){
 const key=paint+':'+jersey,nodes=riding.concat(extras);
 if(!riderShapes.has(key)){
  const parts=nodes.map(node=>node.children.find(o=>o.material===solid));
  const helmet=trailHelmet(paint),joint=nodes.indexOf(gear);
  const full=riderShape([...parts,helmet],joint),near=new T.BufferGeometry();
  const mounted=parts.slice(0,riding.length);
  // 公開房間沒有下車休息的姿勢。共用同一份頂點，只提交騎乘所需的索引範圍。
  for(const [k,a] of Object.entries(full.attributes))near.setAttribute(k,a);
  near.setIndex(full.index);near.boundingSphere=full.boundingSphere;
  near.setDrawRange(0,mounted.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count),0));
  // 單人騎乘、休息與飛行共用輕量帽。只替換帽子的索引，沿用頭部骨架與其餘車身頂點。
  // 線上近景保留原始索引和玩家的自選穿搭。
  const indices=full.index.array,ids=full.attributes.riderPart.array;
  const start=ids.length-helmet.geometry.attributes.position.count;
  full.setIndex(new T.BufferAttribute(indices.filter(id=>ids[id]!==joint||id>=start),1));
  const far=distantRiderShape(mounted,gear,wheels,helmet);
  zoneRider(near,paint,jersey);zoneRider(far,paint,jersey);
  full.setAttribute('outfitZone',near.attributes.outfitZone);
  riderShapes.set(key,{full,near,far});
  for(const o of parts)o.removeFromParent()
 }
 const joints=nodes.map(node=>{
  const path=[];
  for(;node!==root;node=node.parent)path.push(node);
  return path
 });
 const {full,near,far}=riderShapes.get(key);
 const body=mesh(root,full,shell);
 const basePaint=C(paint),bikePaint=basePaint.clone();
 const palette=new Float32Array(16*joints.length),inverse=new T.Matrix4(),local=new T.Matrix4();
 const tones=new Float32Array(54),useKit={value:0};
 shell.customProgramCacheKey=()=>'rider-'+joints.length;
 shell.onBeforeCompile=s=>{
  s.uniforms.riderPose={value:palette};
  s.uniforms.kitTones={value:tones};s.uniforms.useKit=useKit;
  s.uniforms.basePaint={value:basePaint};s.uniforms.bikePaint={value:bikePaint};
  s.vertexShader='attribute float outfitZone; uniform float useKit; uniform vec3 kitTones[18]; uniform vec3 basePaint,bikePaint; attribute float riderPart; uniform mat4 riderPose['+joints.length+'];\n'+s.vertexShader
   .replace('#include <color_vertex>','#include <color_vertex>\n if(useKit>.5&&outfitZone>.5)vColor.rgb=kitTones[int(outfitZone)-1]; else if(distance(color.rgb,basePaint)<.001)vColor.rgb=bikePaint;')
   .replace('#include <begin_vertex>','vec3 transformed = (riderPose[int(riderPart)] * vec4(position,1.)).xyz;')
 };
 // 平面著色以變換後的位置計算法線。每次姿勢變更，只在第一次進入鏡頭時更新矩陣。
 let dirty=true;
 body.onBeforeRender=()=>{
  if(!dirty)return;
  dirty=false;inverse.copy(root.matrixWorld).invert();
  const mounted=body.geometry!==full;
  for(let i=0;i<(mounted?riding.length:joints.length);i++){
   const path=joints[i];
   if((i>=4?details:motor)||(!mounted&&path.some(node=>!node.visible)))palette.fill(0,16*i,16*i+16);
   else local.multiplyMatrices(inverse,path[0].matrixWorld).toArray(palette,16*i)
  }
 };
 let details=false,motor=false,lastKit;
 function update(r,close){
  details=!!close;motor=!!r.motor;
  body.visible=!(motor&&details);
  if(r.kit!==lastKit){
   lastKit=r.kit;useKit.value=lastKit?1:0;
   if(lastKit)tones.set(lastKit.palette)
  }
  dirty=true;bikePaint.setHex(r.remote?r.bike.paint[0]:paint);
  // In a full room avoid drawing spokes, tread and vents on every bike in the pack.
  const edge=r.remote&&publicRoom.actors.length>=24?13:19;
  body.geometry=!r.remote?full:r.range>(body.geometry===far?edge-3:edge)**2?far:near
 }
 return {update,body,riding,near,far,basePaint,bikePaint,shirt:C(jersey),get motor(){return motor},get details(){return details},get kit(){return lastKit}}
}

// 林道陪騎模型。車架、車輪、上身和各肢段分別合併。整場重用同一組物件。
function makeTrailRider(paint,jersey){
 const tire=0x262321,suit=0x20252b,ivory=0xe8e6d9,rim=0xaaa9a1;
 const root=group(world),chassis=group(root),frame=group(chassis);
 const ground=shadow(root,0,0,1.28,2.62,.6);
 const wheels=[],riding=[],extras=[],build=!riderShapes.has(paint+':'+jersey);
 for(const sign of [-1,1]){
  const wheel=group(root,0,.34,sign*.71);
  riding.push(wheel);wheels.push(wheel);
  if(!build)continue;
  ring(wheel,tire,0,0,0,.287,.057,24);
  ring(wheel,rim,0,0,0,.231,.014,22);
  axle(wheel,0x55504a,0,0,0,.07,.158);
  for(let i=0;i<20;i++){
   const a=i*PI/10;
   box(wheel,0x382f27,0,.34*cos(a),.34*sin(a),.118,.018,.044,a);
   if(!(i%2))rod(wheel,rim,[0,0,0],[0,.23*cos(a),.23*sin(a)],.007,.006,4)
  }
  bake(wheel);
  rod(frame,0xc59a5c,[sign*.094,.34,-.71],[sign*.094,1.092,-.39],.033,.031);
  rod(frame,rim,[sign*.094,.34,.71],[sign*.094,.45,.018],.032);
  rod(frame,0x3b4142,[sign*.115,.39,.09],[sign*.11,.92,-.34],.033);
  box(frame,paint,sign*.152,.78,-.25,.055,.26,.398,-.32);
  box(frame,ivory,sign*.123,.789,.427,.046,.18,.402,-.19);
  box(frame,paint,sign*.362,1.108,-.398,.174,.086,.072);
  box(frame,tire,sign*.41,1.11,-.32,.076,.046,.048)
 }
 riding.push(frame);
 if(build){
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
 }
 const tail=box(chassis,new T.MeshBasicMaterial({color:0xff3923}),0,.912,.917,.165,.049,.032);
 const lever=group(chassis,-.176,.342,.044);
 riding.push(lever);
 if(build){
  rod(lever,rim,[0,0,0],[0,.018,-.18],.014);
  axle(lever,tire,-.034,.018,-.18,.018,.086);bake(lever);
 }
 const person=group(chassis),torso=group(person);
 // 以髖為原點，護甲、背包和安全帽隨站姿前移。護目鏡與下巴護具保留不同輪廓。
 riding.push(torso);
 if(build){
  box(torso,suit,0,.008,.015,.308,.173,.294,.04);
  blob(torso,jersey,0,.25,-.1,.213,.322,.154);
  box(torso,jersey,0,.35,-.132,.403,.226,.241,-.36);
  box(torso,0x303639,0,.251,.065,.30,.397,.129,-.34);
  box(torso,0x4c5250,0,.205,.155,.239,.195,.051,-.34);
  box(torso,ivory,0,.357,.097,.162,.025,.049,-.34);
  rod(torso,suit,[0,.39,-.16],[0,.557,-.204],.089);
  bake(torso);
 }
 const head=group(torso,0,.55,-.204);
 const gear=group(head,0,.087,-.009);
 gear.scale.set(.86,.83,.88);
 riding.push(gear);
 if(build)enduroHelmet(gear,ivory,paint,true);
 const sleeves=group(person),relaxed=group(person);
 riding.push(sleeves);
 if(build){
  for(const s of [-1,1]){
   rod(sleeves,jersey,[s*.17,.398,-.142],[s*.395,.321,-.062],.076,.055);
   rod(sleeves,ivory,[s*.29,.357,-.099],[s*.347,.337,-.079],.067,.062);
   blob(sleeves,suit,s*.395,.321,-.062,.062,.065,.068);
  }
  bake(sleeves);
 }
 const braid=group(torso);
 extras.push(braid);
 if(build){
  rod(braid,0x3a2921,[0,.57,-.048],[.045,.43,.061],.044,.032,7);
  rod(braid,0x422f24,[.045,.43,.061],[.083,.29,.14],.033,.016,7);
  rod(braid,jersey,[.04,.448,.053],[.046,.426,.068],.037,.039,7);
  bake(braid);
 }
 const seatedRotation=new T.Quaternion(),seatShadow=shadow(person,0,-.21,.98,1.48,.57);
 const up=V(0,1,0),dir=V(),elbow=V();
 function limb(shade,r,t,boot=false,parent=person){
  const part=group(parent);
  (parent===person?riding:extras).push(part);
  if(build){
   rod(part,shade,[0,0,0],[0,1,0],r,t,6);
   if(parent===person&&shade===jersey)box(part,0x343b41,0,.98,0,.113,.22,.116);
   if(parent===relaxed)blob(part,suit,0,.986,0,.061,.21,.061);
   if(boot){
    box(part,0x343b41,0,.062,-.038,.147,.245,.119);
    box(part,ivory,0,.49,-.032,.121,.52,.085);
    box(part,tire,0,.955,.053,.14,.22,.234);
    box(part,ivory,0,.927,.116,.136,.158,.119)
   }
   bake(part);
  }
  return (x,y,z,u,v,w,size=1)=>{
   part.scale.x=part.scale.z=size;
   part.position.set(x,y,z);
   part.scale.y=dir.set(u-x,v-y,w-z).length();
   part.quaternion.setFromUnitVectors(up,dir.normalize())
  }
 }
 const limbs=[-1,1].map(side=>{
  const hand=group(relaxed);
  extras.push(hand);
  if(build){
   blob(hand,suit,0,0,0,.055,.038,.064);
   box(hand,jersey,0,.031,0,.071,.016,.074);
   for(let i=0;i<4;i++)box(hand,suit,(i-1.5)*.022,.002,-.065,.02,.038,.093-.015*abs(i-1));
   blob(hand,suit,-.052*side,0,-.018,.023,.028,.047);
   bake(hand);
  }
  const contact=shadow(relaxed,0,0,.35,.4,.38);
  return {side,hand,contact,upper:limb(jersey,.078,.055,false,relaxed),arm:limb(jersey,.052,.039),thigh:limb(suit,.101,.068),boot:limb(tire,.077,.05,true)}
 });
 const stand=group(root);
 const brace=limb(rim,.016,.012,false,stand);
 const pad=group(stand);
 extras.push(pad);
 if(build){
  box(pad,tire,0,0,0,.085,.018,.068);bake(pad);
 }
 const shell=solid.clone();
 shell.transparent=true;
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
 // 水袋軟管從肩上拉到護顎下方。手腕、咬嘴和頭部共用喝水進度。
 const hose=group(torso),nozzle=group(torso),tube=[];
 for(let j=0;j<5;j++)tube.push(limb(0x48bbda,.011,.011,false,hose));
 rod(nozzle,suit,[0,0,0],[0,.04,-.018],.018,.013);bake(nozzle);
 const sipEnd=V(),anklePoint=V(),mountPose=new T.Quaternion();
 function hydration(r){
  const drink=r.drink||0;
  hose.visible=nozzle.visible=drink>0;
  if(!hose.visible)return;
  // 手先到胸前勾住吸嘴，再抬到護顎。喝水時咬嘴跟著頭，不穿過風鏡。
  sipEnd.set(.031,-.069,-.148).applyQuaternion(head.quaternion).add(head.position)
   .lerp(bend.set(.155,.277,-.269),1-smooth(.26,1,drink));
  sipEnd.x+=.042*sin(PI*drink);
  nozzle.position.copy(sipEnd);
  let a=[.144,.34,.06];
  for(let i=0;i<tube.length;i++){
   const t=(i+1)/tube.length;
   const b=[mix(.144,sipEnd.x,t)+.062*sin(PI*t),mix(.34,sipEnd.y,t)+.087*sin(TAU*t),
    mix(.06,sipEnd.z,t)-.115*sin(PI*t)];
   tube[i](...a,...b);a=b
  }
 }
 // 下車時先踩地跨出，再沿車側走到座位屈膝坐下。起身回到車上走相反順序。
 function walkBike(r,size,height,opacity){
  const u=r.offBike,s=Math.sign(r.side),step=smooth(.30,.76,u),cross=smooth(.085,.34,u);
  const down=smooth(.76,1,u),swing=sin(PI*cross);
  // 先用一腳撐穩，肩膀向把手靠，另一腿從後土除上方越過。腳落地才轉身。
  person.position.multiplyScalar(step);
  person.position.x+=s*(.54*cross+.043*sin(step*PI*4))*(1-step);
  person.quaternion.slerp(mountPose,1-smooth(.29,.73,u));
  if(u>=.76)return sit(r,size,height,opacity,down);
  const walk=sin(step*PI),phase=step*TAU*2;
  const hip=mix(.963,.835*height,cross)+.115*swing-.028*walk*cos(phase*2);
  torso.position.set(0,hip,mix(.163,.018,cross));
  torso.rotation.set(-.28*swing-.046*walk,s*(.18*swing-.063*walk*sin(phase)),.055*s*swing,'YXZ');
  head.rotation.set(.11*swing,(r.gaze||0)*(1-cross)+s*.38*sin(PI*smooth(.2,.61,u)),0,'YXZ');
  const inverse=seatedRotation.copy(person.quaternion).invert();
  for(const link of limbs){
   const {side,thigh,boot,hand}=link;
   const lateral=side===s,pass=lateral?0:swing;
   const gait=phase+(lateral?PI:0),lift=.091*walk*max(0,cos(gait));
   const plant=smooth(.02,.16,u),bootY=lateral?.096-.018*plant:.356;
   const x=side*(.19+(lateral?.217*(1-cross):0))-s*.137*pass;
   const z=.031+.172*walk*sin(gait)+.64*pass-(lateral?.102*(1-cross):0);
   const ground=anklePoint.set(x,0,z).applyQuaternion(person.quaternion).add(person.position)
    .applyQuaternion(root.quaternion).add(root.position);
   const rise=clamp(getHeight(ground.x,ground.z)-ground.y,-.19,.19);
   const y=mix(bootY,.073,cross)+rise*smooth(.11,.32,u)*(1-pass)+.994*pass+lift;
   const crouch=max(.01,(height*.417)**2-((hip-y)**2+z*z)*.25);
   const kx=side*(.21+.16*pass),ky=(hip+y)*.5-z*.28+.245*pass,kz=z*.5-sqrt(crouch)*(1-pass);
   thigh(side*.115,hip,torso.position.z,kx,ky,kz,size);
   boot(kx,ky,kz,x,y,z,size);
   // 掌心保留在把手的車身座標，跨完腿才依序鬆手。
   const release=smooth(lateral?.265:.175,lateral?.39:.312,u);
   wrist.set(side*.362,1.11,-.32).sub(person.position).applyQuaternion(inverse)
    .lerp(bend.set(side*.24,hip-.08+.025*walk,-.14*walk*sin(gait)),release);
   hand.rotation.x=0;placeArm(link,size,height);
   link.contact.position.set(x,rise+.018,z);
   link.contact.material.opacity=.31*opacity*smooth(.3,.41,u)*(1-smooth(.015,.085,lift))
  }
  seatShadow.material.opacity=0
 }
 function sit(r,size,height,opacity,down=1){
  const standing=.835*height,rise=sin(PI*down);
  seatShadow.material.opacity=opacity*.57*down;
  const s=Math.sign(r.side),y=.093*height,back=r.pose==='recline',gloves=r.pose==='gloves';
  const {gesture,tempo=1}=r.habit||{};
  const time=r.restTime,t=time*tempo+r.i*2.17,breath=sin(t*1.68),age=time-r.greetAt;
  const wave=smooth(.14,.61,age)*(1-smooth(1.48,2,age));
  const adjust=smooth(.64,.96,sin(t*.71))*(1-wave)*(1-(r.drink||0));
  // 空手做小動作，讓招呼、喝水與上下車優先。支撐手及靴跟繼續貼地。
  const drink=r.drink||0,action=smooth(-.18,.86,sin(t*1.08))*down*(1-wave)*(1-drink);
  const scan=gesture==='scan'?.63*sin(t*1.48):.15*sin(t*.74);
  const look=clamp(r.look+scan+.06*sin(t*1.67),-1.1,1.1)*(1-drink);
  torso.position.set(0,mix(standing,y,down),.018);
  torso.rotation.set((back?.65:gloves?.035:.24)+.022*breath+.04*wave,.21*look,s*(back?.093:.025)*cos(.71*t),'YXZ');
  head.rotation.set((back?-.55:gloves?-.21:.015)+.044*breath+.13*wave+.064*sin(6*time)*wave,.78*look,-.06*sin(t),'YXZ');
  if(gesture==='sky')head.rotation.x+=.46*action;
  if(gesture==='wrist'||gesture==='glove'||gesture==='low')head.rotation.x-=.32*action;
  if(gesture==='stretch')head.rotation.z+=s*.28*action;
  if(gesture==='guard')torso.rotation.y+=s*.22*action;
  head.rotation.x=mix(head.rotation.x,-.17+.028*sin(t*5.4),drink);
  torso.rotation.x+=.07*drink+.063*smooth(.44,.99,sin(t*.33))*(1-drink);
  hydration(r);
  if(down<1){
   torso.quaternion.slerp(mountPose,1-down);torso.rotation.x+=.25*rise;
   head.quaternion.slerp(mountPose,1-down);head.rotation.x-=.12*rise
  }
  for(const link of limbs){
   const {side,thigh,boot}=link;
   const {dx,dz,height:groundY}=r.feet[side<0?0:1];
   const kneeX=side*(abs(dz)>.6?.18:.23),kneeZ=dz*.5;
   const kneeY=(y+groundY+.064)*.5+sqrt(max(.007,(.413*height)**2-(dz**2+(dx-side*.11*size)**2)*.25));
   // 依靴跟、靴底朝向求接地高度，伸直時支點落在腳跟。
   const shin=hypot(kneeX-dx,kneeY-groundY-.064,kneeZ-dz);
   const heel=(.064*abs(kneeZ)+.07*abs(kneeX-dx))*size/shin;
   const ankle=groundY+(heel+.065*(kneeY-groundY))/1.065;
   link.contact.position.set(dx,groundY+.026,dz);link.contact.material.opacity=.4*opacity*down;
   // 由最後一步的落腳點屈膝，坐穩時兩腳跟和支撐手才完全貼地。
   const kx=mix(side*.21,kneeX,down),ky=mix((standing+.073)*.5-.031*.28,kneeY,down);
   const kz=mix(.0155-sqrt(max(.01,(height*.417)**2-((standing-.073)**2+.031**2)*.25)),kneeZ,down)-.18*rise;
   thigh(side*mix(.115,.11*size,down),torso.position.y,.018*(1-down),kx,ky,kz,size);
   boot(kx,ky,kz,mix(side*.19,dx,down),mix(.073,ankle,down),mix(.031,dz,down),size);
   wrist.set(kneeX*.68,kneeY+.055,kneeZ-.13);
   if(back&&side===s)wrist.set(side*.29,.046+r.palmHeight,.235);
   if(gloves)wrist.set(side*.058+.018*sin(t*3),kneeY+.073+.047*adjust,kneeZ-.105);
   link.hand.rotation.x=side===s?0:1.5*wave;
   if(side!==s){
    if(gesture==='visor'||!gesture&&r.pose==='visor'){
     // 觸碰鏡帶後放回膝上。
     bend.set(side*.161,.095,-.086).applyQuaternion(head.quaternion).add(head.position)
      .multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
     wrist.lerp(bend,gesture?action:adjust)
    }else if(action){
     const pulse=sin(t*5);
     switch(gesture){
      case 'wrist':bend.set(side*.06,.51,-.29);break;
      case 'point':bend.set(side*.22,.56,-.48);break;
      case 'sweep':bend.set(side*(.27+.23*pulse),.56,-.31);break;
      case 'palm':bend.set(side*.23,.67,-.36);break;
      case 'stretch':bend.set(side*.34,.94,-.05);break;
      case 'glove':bend.set(-side*.056,kneeY+.12+.02*pulse,kneeZ-.11);break;
      case 'sip':bend.set(side*.21,.49,-.18);break;
      case 'low':bend.set(-side*.08,.34,-.23);break;
      case 'guard':bend.set(side*.15,.59+.052*pulse,-.26);break;
      case 'sky':bend.set(side*.28,.87,-.33);break;
      case 'wide':bend.set(side*.59,.58,-.18);break;
      case 'beckon':bend.set(side*.29,.62+.06*pulse,-.35+.12*pulse);break;
      default:bend.copy(wrist)
     }
     wrist.lerp(bend,action);
     if(gesture==='palm'||gesture==='beckon')link.hand.rotation.x+=action*(1.27+.37*pulse)
    }
    if(wave)wrist.lerp(bend.set(side*(.41+.077*sin(age*11*tempo)),.751+.032*cos(age*11*tempo),-.245),wave)
   }
   if(side===1&&drink){
    bend.copy(sipEnd).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
    wrist.lerp(bend,smooth(0,.26,drink))
   }
   const brace=sin(PI*down);
   if(side===s)wrist.lerp(bend.set(side*.31,torso.position.y-.12,.115),.75*brace);
   wrist.lerp(bend.set(side*.24,standing-.08,0),1-down);
   wrist.y+=.12*rise;
   placeArm(link,size,height)
  }
 }
 const parts=batchRider(root,paint,jersey,shell,gear,wheels,riding,extras);
 // 停車喝水、等待出發或兩個物理步之間，車輪可能完全沒有移動。
 let lastX,lastZ,lastHeading,lastGroove,frontY,rearY;
 let fitted,vehicle;
 function removeKit(){
  if(fitted?.root.parent===person)fitted.root.removeFromParent();
  fitted=null;
  if(vehicle?.root.parent===chassis)vehicle.root.removeFromParent();
  vehicle=null
 }
 let remoteMode=false;
 function pose(r,opacity,skipLimbs=false){
  // The extra hand, hair and resting joints are absent from remote
  // geometry. Restore local matrix updates when returning a rig to a bot.
  if(remoteMode!==!!r.remote){
   remoteMode=!!r.remote;
   for(const node of extras)node.matrixAutoUpdate=!remoteMode
  }
  if(fitted!==(r.detail||null)){
   removeKit();
   if(r.detail){fitted=r.detail;person.add(fitted.root)}
  }
  if(vehicle!==(r.motor||null)){
   if(vehicle?.root.parent===chassis)vehicle.root.removeFromParent();
   vehicle=r.motor||null;
   if(vehicle)chassis.add(vehicle.root)
  }
  vehicle?.move(r);
  parts.update(r,fitted);
  const q=r.point,v=r.speed,lean=r.lean,heading=q.heading+r.bearing;
  const [,gender,size,height]=r.person;
  torso.scale.set(size,height,size);braid.visible=gender==='女';
  hose.visible=nozzle.visible=false;
  const deploy=r.rest?smooth(.018,.125,r.offBike):0;
  stand.visible=deploy>0;
  seatShadow.visible=relaxed.visible=!!r.rest;sleeves.visible=!r.rest;
  function alignArms(arms){
   arms.position.copy(torso.position);arms.quaternion.copy(torso.quaternion);arms.scale.copy(torso.scale)
  }
  if(lastX!==r.x||lastZ!==r.z||lastHeading!==heading||lastGroove!==wx.groove){
   const fx=sin(heading)*.71,fz=-cos(heading)*.71;
   if(r.remote&&r.range>32**2){
    frontY=getHeight(r.x+fx,r.z+fz);rearY=getHeight(r.x-fx,r.z-fz)
   }else{
    frontY=footprint(r.x+fx,r.z+fz,.34).y;rearY=footprint(r.x-fx,r.z-fz,.34).y
   }
   lastX=r.x;lastZ=r.z;lastHeading=heading;lastGroove=wx.groove
  }
  const pitch=atan2(frontY-rearY,1.42),rise=r.stand;
  root.position.set(r.x,(frontY+rearY)*.5+(r.rest?.007:.023),r.z);
  if(r.lift)root.position.y+=sin(r.lift)*.71;
  root.rotation.set(pitch+(r.lift||0),-heading,-lean,'YXZ');
  ground.position.y=.012;ground.rotation.set(-PI/2,0,lean,'ZXY');
  shell.opacity=opacity;ground.material.opacity=opacity*.62;tail.visible=opacity>.55&&(!vehicle||r.brake);
  tail.position.set(0,vehicle?r.bike.seat+.015:.912,vehicle?r.bike.base*.5+.24:.917);
  tail.material.color.setHex(r.brake?0xff3c17:0x921c15);
  if(skipLimbs)return;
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
   pad.position.lerp(anklePoint.set(-.205,.327,.501),1-deploy);
   pad.position.y-=.045*sin(PI*deploy);
   brace(-.163,.345,.078,pad.position.x,pad.position.y,pad.position.z);
   seatShadow.material.opacity=opacity*.57;
   seatShadow.position.y=.032;
   seatShadow.rotation.x=-PI/2+atan2(r.feet[0].height+r.feet[1].height,-r.feet[0].dz-r.feet[1].dz);
   person.quaternion.copy(root.quaternion).invert();
   person.position.set(r.seatU,r.seatHeight,r.seatV).sub(root.position).applyQuaternion(person.quaternion);
   person.position.y-=travel;
   person.quaternion.multiply(seatedRotation.setFromAxisAngle(up,r.seatYaw));
   walkBike(r,size,height,opacity);
   return
  }
  const glance=r.gaze||0;
  head.rotation.set(-.06*abs(glance),.78*glance,.39*lean*abs(glance),'YXZ');
  const hip=(vehicle?r.bike.seat+.071:.963)+.156*rise-travel*rise*.68,z=.163+.036*rise-.044*r.nod-.103*r.weight;
  torso.position.set(-(.115+.21*abs(glance))*lean,hip,z);
  torso.rotation.set(-.19*rise-.108*r.nod-.165*r.weight,-.33*r.yaw+.14*glance,(.57+.33*abs(glance))*lean,'YXZ');alignArms(sleeves);
  if(fitted){fitted.pose(torso,head,r);return}
  for(const {side:s,arm,thigh,boot} of limbs){
   const foot=smooth(.035,.97,s*r.foot),swing=sin(PI*foot),forward=smooth(.6,2.7,v);
   const kneeZ=-.179-.059*r.weight+.092*rise-.074*foot*forward,kneeY=.694+.044*rise-(.17-.086*forward)*foot+.032*swing,kneeX=s*(.21+.091*foot+.033*swing);
   thigh(.117*size*s-.115*lean,hip,z,kneeX,kneeY,kneeZ,size);
   boot(kneeX,kneeY,kneeZ,s*(.197+.18*foot+.036*swing),.356+(s<0?.057*toe:0)-foot*(.26-.12*forward)+.06*swing,.031-foot*(.10+.27*forward),size);
   elbow.set(s*.395,.321,-.062).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
   arm(elbow.x,elbow.y,elbow.z,s*.362,1.11,-.32,size)
  }
 }
 const contacts=[ground,seatShadow,...limbs.map(l=>l.contact)];
 return {root,pose,removeKit,tail,torso,wheels,head,stand,limbs,hose,contacts,parts}
}

// 同場車友使用同一套騎姿關節與兩級幾何。近景由首列往下、遠景由末列往上，
// 每位一列世界矩陣與配色。獨立的姿勢、近景輪胎與頭盔造型維持原樣。
function roomBodies(first,capacity){
 if(!first||!renderer.capabilities.isWebGL2||!renderer.capabilities.vertexTextures)return;
 const {riding,near,far,basePaint,shirt}=first;
 const width=riding.length*4+20,values=new Float32Array(width*capacity*4);
 const poses=new T.DataTexture(values,width,capacity,T.RGBAFormat,T.FloatType);
 const rowKit=new Array(capacity);
 function batch(geometry,row){
  const material=solid.clone();
  material.customProgramCacheKey=()=>'room-riders-'+row;
  material.onBeforeCompile=s=>{
   s.uniforms.poses={value:poses};s.uniforms.basePaint={value:basePaint};s.uniforms.baseShirt={value:shirt};
   s.vertexShader=`uniform highp sampler2D poses;
    uniform vec3 basePaint,baseShirt;
    attribute float riderPart,outfitZone;
    vec4 poseTexel(int x){return texelFetch(poses,ivec2(x,${row}),0);}
   `+s.vertexShader
    .replace('#include <color_vertex>',`#include <color_vertex>
     vec4 paint=poseTexel(0);
     if(outfitZone>.5&&paint.a>.5)vColor.rgb=poseTexel(1+int(outfitZone)).rgb;
     else if(distance(color.rgb,basePaint)<.001)vColor.rgb=paint.rgb;
     else if(distance(color.rgb,baseShirt)<.001)vColor.rgb=poseTexel(1).rgb;`)
    .replace('#include <begin_vertex>',`int j=20+int(riderPart)*4;
     mat4 joint=mat4(poseTexel(j),poseTexel(j+1),poseTexel(j+2),poseTexel(j+3));
     vec3 transformed=(joint*vec4(position,1.)).xyz;`)
  };
  const m=new T.InstancedMesh(geometry,material,capacity);
  m.visible=m.frustumCulled=m.matrixAutoUpdate=false;
  m.count=0;world.add(m);return m
 }
 const close=batch(near,'gl_InstanceID'),distant=batch(far,(capacity-1)+'-gl_InstanceID');
 function add(parts){
  const row=parts.body.geometry===parts.far?capacity-1-distant.count++:close.count++;
  let k=row*width*4;
  parts.bikePaint.toArray(values,k);parts.shirt.toArray(values,k+4);
  const palette=parts.kit?.palette;
  values[k+3]=palette?1:0;k+=8;
  if(palette&&rowKit[row]!==palette){
   for(let i=0;i<54;i+=3,k+=4){
    values[k]=palette[i];values[k+1]=palette[i+1];values[k+2]=palette[i+2]
   }
   rowKit[row]=palette
  }else k+=72;
  for(let i=0;i<riding.length;i++,k+=16){
   if(i>=4?parts.details:parts.motor)values.fill(0,k,k+16);
   else parts.riding[i].matrixWorld.toArray(values,k)
  }
 }
 function show(){
  close.visible=close.count>0;distant.visible=distant.count>0;
  if(close.visible||distant.visible)poses.needsUpdate=true
 }
 function clear(){
  close.visible=distant.visible=false;
  close.count=distant.count=0
 }
 return {add,show,clear}
}

// 同一幀的車友共用一批尾燈和一批接地影。車身、四肢、接觸點和煞車顏色仍取自各自的姿勢。
// 只在騎乘的繪製區間啟用，與後視鏡、水面共用，交還飛行和暫停畫面前恢復原件。
function riderDetails(pool){
 const capacity=max(50,pool.length),plane=new T.PlaneGeometry(1,1);
 const alpha=new T.InstancedBufferAttribute(new Float32Array(capacity*4*3),3).setUsage(T.DynamicDrawUsage);
 plane.setAttribute('strength',alpha);
 const shade=new T.MeshBasicMaterial({map:shadeTexture,transparent:true,depthWrite:false});
 shade.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 strength; varying vec3 weight;\n'+s.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n weight=strength;');
  s.fragmentShader='varying vec3 weight;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(weight.y>0.){
     vec2 xy=(vMapUv-.5)*vec2(1.28,2.62);
     vec2 gap=vec2(xy.x*6.7,(abs(xy.y)-weight.y)*3.4);
     float planted=xy.y>0.?weight.z:1.;
     diffuseColor.a+=.82*(1.-smoothstep(.015,1.,dot(gap,gap)))*planted;
    }
    diffuseColor.a*=weight.x;`)
 };
 const lamps=new T.InstancedMesh(boxGeo,new T.MeshBasicMaterial(),capacity);
 const shadows=new T.InstancedMesh(plane,shade,alpha.count);
 lamps.setColorAt(0,lamps.material.color);lamps.instanceColor.setUsage(T.DynamicDrawUsage);
 for(const m of [lamps,shadows]){
  m.visible=m.frustumCulled=m.matrixAutoUpdate=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(m)
 }
 const bodies=roomBodies(pool[0]?.parts,capacity);
 const hidden=[],matrix=new T.Matrix4(),size=V();
 const firstBike=[],grouped=[],used=[];
 function collectBike(b){
  const i=b.index,first=firstBike[i];
  if(!first){firstBike[i]=b;return}
  if(first!==true){
   const batch=motorBatches.get(i)||motorBatch(b);
   used.push(batch);batch.add(first);grouped.push(first);
   firstBike[i]=true
  }
  motorBatches.get(i).add(b);grouped.push(b)
 }
 function hide(o){hidden.push(o);o.visible=false}
 function gather(){
  if(pool.length>capacity)return;
  lamps.count=shadows.count=0;
  const group=bodies&&publicRoom.actors.length>=8;
  for(const {root,owner,tail,contacts,parts} of pool){
   if(!owner||!root.visible)continue;
   if(owner.motor?.root.parent&&renderer.capabilities.isWebGL2)collectBike(owner.motor);
   // 進入 57～78 公尺淡出帶的車友仍需各自的透明度。
   if(group&&owner.remote&&parts.body.visible&&parts.body.material.opacity===1){
    bodies.add(parts);hide(parts.body)
   }
   if(tail.visible){
    lamps.setMatrixAt(lamps.count,tail.matrixWorld);
    lamps.setColorAt(lamps.count++,tail.material.color);hide(tail)
   }
   // 只有席地休息、上下車時，坐姿下方與雙腳的影子才會顯示。
   for(const o of contacts){
    if(!o.visible||!o.parent.visible)continue;
    const {width,height}=o.geometry.parameters;
    if(o.material.opacity>0){
     matrix.copy(o.matrixWorld).scale(size.set(width,height,1));
     shadows.setMatrixAt(shadows.count,matrix);
     // Only wheels get contact patches, never boots or seated riders.
     const gap=o===contacts[0]&&owner.motor?owner.bike.base*.5:0;
     alpha.setXYZ(shadows.count++,o.material.opacity,gap,gap?1-smooth(.01,.12,owner.lift||0):0)
    }
    hide(o)
   }
  }
  if(group)bodies.show();
  if(lamps.count)lamps.visible=lamps.instanceMatrix.needsUpdate=lamps.instanceColor.needsUpdate=true;
  if(shadows.count)shadows.visible=shadows.instanceMatrix.needsUpdate=alpha.needsUpdate=true
 }
 function restore(){
  firstBike.length=0;
  for(const bike of grouped)for(const part of bike.panels)part.visible=true;
  for(const batch of used)batch.clear();
  used.length=grouped.length=0;
  bodies?.clear();lamps.visible=shadows.visible=false;
  for(const o of hidden)o.visible=true;
  hidden.length=0
 }
 return {gather,restore}
}
