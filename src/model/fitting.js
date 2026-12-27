// 試穿借用目前騎士的關節與染色網格。獨立場景只含人、腰帶與靴底陰影。
function fittingRoom(){
 const room=new T.Scene(),hips=group(room),pants=mat(white).clone();
 lights(room,false);
 shellBody(hips,pants,[[-.113,0,.128,.09],[-.067,0,.197,.128],[.008,0,.208,.143],[.051,0,.183,.127]],20).rotation.x=-PI/2;
 shadow(room,0,0,1.25,.76,.63);
 for(const s of [-1,1])shadow(room,s*.19,s*.052-.052,.3,.52,.92);
 const up=V(0,1,0),axis=V();
 function link(o,a,b){
  axis.subVectors(b,a);
  o.scale.y=axis.length();
  axis.normalize();
  o.position.copy(a).lerp(b,.5);
  alignFabric(o,axis)
 }
 // phase 是整段動作進度。靠近、施力、鬆開各自計時，手掌跟著帽殼與腰帶移動。
 function stand(r,t,part,phase){
  const {torso,limbs,helm}=r;
  const windowAt=(a,b,c,d)=>smooth(a,b,phase)*(1-smooth(c,d,phase));
  const on=(slot,a,b,c,d)=>part===slot?windowAt(a,b,c,d):0;
  const sway=sin(t*1.12),breath=sin(t*1.85),tilt=sin(t*.78+.3);
  const pantsCheck=on(3,0,.23,.53,.84),crouch=on(3,.35,.61,.7,.98)+on(7,.04,.34,.57,.97);
  const secure=on(6,0,.23,.47,.66),capTest=on(7,.13,.36,.51,.71);
  const jacket=on(2,0,.19,.29,.48),reach=on(2,.29,.56,.75,1)+on(6,.5,.76,.84,1);
  const helmet=on(0,0,.29,.7,1),goggles=on(1,0,.29,.71,1);
  const sideTest=on(0,.29,.39,.42,.52)-on(0,.42,.53,.55,.65);
  const liftTest=on(0,.52,.63,.66,.74);
  const strap=on(1,.29,.42,.5,.61),press=on(1,.48,.59,.67,.76);
  const wristTest=on(5,0,.25,.42,.65),grip=on(5,.43,.65,.8,1);
  const left=on(4,.02,.24,.31,.54),right=on(4,.43,.67,.76,.99);
  const flex=left+right;
  const elbows=on(8,0,.22,.76,1),bendTest=on(8,.2,.39,.42,.58)+on(8,.49,.67,.68,.82);
  const shift=.014*sway+.088*(right-left);
  const bend=.082*crouch+.04*flex+.013*pantsCheck+.01*reach;
  hips.position.set(shift,.93-bend,.02+.072*crouch-.029*flex);
  pants.color.copy(C(r.colors[6]));
  torso.position.copy(hips.position);torso.position.y+=.005*breath;
  torso.rotation.set(-.04+.013*breath-.22*flex-.31*crouch-.41*capTest-.088*reach-.09*pantsCheck,
   .035*tilt+.16*(right-left)+.1*jacket-.085*wristTest,.022*sway+.059*(left-right));
  helm.rotation.set(-.14-.014*breath-.26*pantsCheck-.24*wristTest-.16*flex+.095*crouch+.042*liftTest,
   .105*tilt+.04*sin(2*t)+.059*sideTest+.13*(right-left),.021*breath-.026*sideTest,'YXZ');
  torso.visible=limbs.visible=true;
  for(const [i,{boot,shaft,thigh,shin,knee}] of r.legs.entries()){
   const s=i*2-1,load=i?right:left;
   // 左右各壓一次靴舌，足底留在原地。髖後移時由兩段腿長反求膝蓋位置。
   const hip=V(shift+s*.108,hips.position.y,hips.position.z);
   const ankle=boot.position.set(s*.183,.083,s*.052);
   boot.rotation.set(0,-s*.155,0);
   const line=V().subVectors(ankle,hip),length=line.length();line.normalize();
   const pole=V(s*(.21+.15*crouch+.07*load),0,-1);
   pole.addScaledVector(line,-line.dot(pole)).normalize();
   const joint=knee.position.copy(hip).lerp(ankle,.51);
   joint.addScaledVector(pole,sqrt(max(.002,.429**2-length**2*.25)));
   knee.rotation.set(.1*crouch+.072*load,-s*(.12+.16*crouch),0);
   link(thigh,hip,joint);link(shin,joint,ankle);
   shaft.position.copy(ankle);
   shaft.quaternion.setFromUnitVectors(up,axis.subVectors(joint,ankle).normalize());
   shaft.rotateY(-s*.14);shaft.scale.y=1
  }
  for(const {s,a,c,el,glove,wrist,tricep,knuckles,fingers} of r.arms){
   const body=v=>v.applyQuaternion(torso.quaternion).add(torso.position);
   const head=v=>body(v.applyQuaternion(helm.quaternion).add(helm.position));
   const shoulder=body(V(s*.208,.356,0));
   const hand=glove.position.set(s*(.302+.009*breath)+shift,.707+.01*s*tilt-bend*.4,-.097+.018*s*tilt-.12*flex);
   const high=helmet+goggles;
   const tuck=on(2,.15,.25,.29,.42),tighten=on(3,.2,.31,.36,.49);
   // 讓掌背朝外，指尖指向施力方向。避免翻腕時繞過較長的角度。
   const pose=knuckles.quaternion;
   knuckles.rotation.set(-1.24,-s*.24,-s*1.34,'XZY');
   function aim(weight,point,tips,back){
    hand.lerp(point,weight);
    const z=tips.normalize().negate(),x=back.cross(z).normalize(),y=z.clone().cross(x);
    pose.slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)),weight)
   }
   if(secure)aim(secure,body(V(s*(.213-.036*on(6,.22,.31,.38,.46)),.194,-.254)),V(-s,-.6,0),V(.4*s,0,-1));
   if(capTest){
    const knee=r.legs[s===1?1:0].knee.position;
    aim(capTest,V(knee.x+s*.05,knee.y+.078,knee.z-.139),V(-s*.12,-1,.04),V(s*.23,0,-1))
   }
   if(pantsCheck)aim(pantsCheck,body(V(s*(.11+.054*tighten),.068+.022*tighten,-.244)),
    V(-s*.54,-1,0),V(s*.44,0,-1));
   if(jacket)aim(jacket,body(V(s*.16,.163-.057*tuck,-.224)),V(-s*.35,-1,0),V(s*.57,0,-1));
   if(reach)aim(reach,V(s*(.267+.043*reach),1.126+.036*reach,-.526),V(0,-.33,-1),V(0,1,-.32));
   if(elbows){
    // 向前抬手，先左後右屈肘，再伸直確認上臂束帶沒有滑動。
    const curl=s<0?on(8,.2,.39,.42,.58):on(8,.49,.67,.68,.82);
    aim(elbows,V(s*(.292-.068*curl),1.092+.27*curl,-.542+.185*curl),
     V(-.2*s,-.25+1.2*curl,-1+.48*curl),V(s,.23,0))
   }
   if(wristTest){
    // 右掌先伸出，左手從外側繞到右腕，壓緊腕帶後兩手分開試握。
    const snug=on(5,.22,.32,.36,.46);
    if(s>0)aim(wristTest,V(.065,1.13,-.372),V(-.44,.23,-1),V(.17,1,.13));
    else aim(wristTest,V(-.033+.052*snug,1.215,-.29),V(1,-.25,-.06),V(.2,1,0))
   }
   if(grip)aim(grip,V(s*.241,1.119,-.459),V(0,-.4,-1),V(0,1,-.4));
   if(high){
    const contact=helmet?V(s*(.232-.003*abs(sideTest)),.019*liftTest,.016):
     V(s*(.229+.007*strap-.014*press),-.006+.014*strap,-.117+.084*strap-.025*press);
    aim(high,head(contact),helmet?V(0,1,-.28):V(-s*.55,.34,-1),V(s,0,helmet?-.16:-.68));
    hand.z-=.277*sin(PI*high);
    hand.x+=s*.078*sin(PI*high)
   }
   hand.z-=.079*sin(PI*(jacket+pantsCheck+secure+capTest))+.058*sin(PI*wristTest);
   const line=V().subVectors(hand,shoulder),length=line.length();line.normalize();
   const pole=V(s*(.67+.56*(reach+grip+elbows)+.38*bendTest),-.3-.52*high,1-1.76*high-.66*(reach+grip+elbows));
   pole.addScaledVector(line,-line.dot(pole)).normalize();
   el.position.copy(shoulder).lerp(hand,.49).addScaledVector(pole,sqrt(max(.003,.318**2-length**2*.25)));
   link(a,shoulder,el.position);link(c,el.position,hand);
   if(high){
    // 前臂抬到近乎垂直時，用肩膀的橫軸固定袖縫，避免繞前臂急轉。
    const z=V(1,0,0).cross(axis).normalize(),x=axis.clone().cross(z);
    const raised=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,z));
    c.quaternion.slerp(raised,smooth(0,.45,high))
   }
   fitCuff(c,wrist,el,glove,a,tricep);
   knuckles.position.copy(hand);
   const palm=(x,y,z)=>V(x,y,z).applyQuaternion(pose).add(hand);
   for(const f of fingers){
    const curl=on(5,.61,.71,.74,.84);
    const extend=clamp(.73*high+.61*reach+.83*wristTest+grip-.93*curl);
    const joint=palm(f.x,.012+.011*extend,-.051-.004*extend);
    link(f.upper,palm(f.x,.029,-.017),joint);
    link(f.tip,joint,palm(f.x,-.016+.034*extend,-.059-.025*extend))
   }
  }
 }
 return {room,stand}
}
