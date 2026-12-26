// 試穿借用目前騎士的關節與染色網格。獨立場景只含人、腰帶與靴底陰影。
function fittingRoom(){
 const room=new T.Scene(),hips=group(room),pants=mat(white).clone();
 lights(room,false);
 blob(hips,pants,0,0,0,.207,.146,.146);
 blob(hips,0x2e353e,0,.052,0,.216,.058,.155);
 box(hips,steel,0,.055,-.155,.08,.04,.012);
 shadow(room,0,0,1.25,.76,.63);
 const sole=[-1,1].map(s=>shadow(room,s*.19,s*.052-.052,.3,.52,.92));
 const up=V(0,1,0),axis=V();
 function link(o,a,b,shorten=0){
  axis.subVectors(b,a);
  o.scale.y=axis.length()-shorten;
  axis.normalize();
  o.position.copy(a).lerp(b,.5).addScaledVector(axis,-shorten*.5);
  o.quaternion.setFromUnitVectors(up,axis)
 }
 function stand(r,t,part,check){
  const {torso,limbs,helm}=r;
  const sway=sin(t*1.12),breath=sin(t*1.85),tilt=sin(t*.78+.3);
  const pantsCheck=part===3?check:0,bootCheck=part===4?check:0;
  const jacket=part===2?check:0,gloves=part===5?check:0;
  const helmet=part===0?check:0,goggles=part===1?check:0;
  const shift=.014*sway-.04*bootCheck,bend=.016*pantsCheck+.022*bootCheck;
  hips.position.set(shift,.93-bend,.02+.013*bootCheck);
  pants.color.copy(C(r.colors[6]));
  torso.position.copy(hips.position);torso.position.y+=.005*breath;
  torso.rotation.set(-.04+.013*breath-.085*bootCheck,.035*tilt+.12*jacket,.022*sway);
  helm.rotation.set(-.14-.014*breath-.19*(pantsCheck+gloves)-.32*bootCheck+.055*helmet,
   .105*tilt+.04*sin(2*t)+.19*helmet,.021*breath,'YXZ');
  torso.visible=limbs.visible=true;
  for(const [i,{boot,shaft,thigh,shin,knee}] of r.legs.entries()){
   const s=i*2-1,tap=i*bootCheck;
   const hip=V(shift+s*.108,hips.position.y,.022);
   const ankle=boot.position.set(s*.183,.083+.012*tap,s*.052);
   boot.rotation.set(.15*tap,-s*.155,0);
   sole[i].material.opacity=.92-.2*tap;
   const joint=knee.position.copy(hip).lerp(ankle,.51);
   joint.x+=s*(.015+.01*sway);joint.z-=.043+.05*bend/.022+.043*tap;
   knee.rotation.set(0,-s*.12,0);
   link(thigh,hip,joint);link(shin,joint,ankle);
   shaft.position.copy(ankle);
   shaft.quaternion.setFromUnitVectors(up,axis.subVectors(joint,ankle).normalize());
   shaft.rotateY(-s*.14);shaft.scale.y=1
  }
  for(const {s,a,c,el,glove,knuckles,fingers} of r.arms){
   const shoulder=V(s*.208,.356,0).applyQuaternion(torso.quaternion).add(torso.position);
   const hand=glove.position.set(s*(.302+.009*breath),.707+.01*s*tilt,-.097+.018*s*tilt);
   const high=goggles+(s>0?helmet:0);
   hand.lerp(V(shift+s*.119,.991,-.202),pantsCheck);
   hand.lerp(V(s*.158,1.07,-.218),jacket);
   hand.lerp(V(s*.044,1.137+.036*s,-.29),gloves);
   // 手腕繞過肩甲再貼到鏡帶，避免直接穿過肩膀。
   const temple=V(s*.186,.006,-.06).applyQuaternion(helm.quaternion).add(helm.position);
   hand.lerp(temple.applyQuaternion(torso.quaternion).add(torso.position),high);
   hand.z-=.23*sin(PI*high);
   const line=V().subVectors(hand,shoulder),length=line.length();line.normalize();
   const pole=V(s*.67,-.3,1-1.54*high);
   pole.addScaledVector(line,-line.dot(pole)).normalize();
   el.position.copy(shoulder).lerp(hand,.49).addScaledVector(pole,sqrt(max(.003,.318**2-length**2*.25)));
   link(a,shoulder,el.position);link(c,el.position,hand,.047);el.quaternion.copy(c.quaternion);
   knuckles.position.copy(hand);
   knuckles.rotation.set(-1.24+2.5*high+1.13*gloves,-s*(.24+.63*gloves),-s*1.34,'XZY');
   const palm=(x,y,z)=>V(x,y,z).applyQuaternion(knuckles.quaternion).add(hand);
   for(const f of fingers){
    const joint=palm(f.x,.012,-.051);
    link(f.upper,palm(f.x,.029,-.017),joint);
    link(f.tip,joint,palm(f.x,-.016,-.059))
   }
  }
 }
 return {room,stand}
}
