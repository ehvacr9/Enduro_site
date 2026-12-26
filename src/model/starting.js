// 右把按鈕中心高度、帽寬、行程（mm）是配合車模與手套的估值。
// 以握把為基準，將轉向、前煞車和油門造成的腕部轉動留給手部 IK。
const tbiStartKey=[-12,19,2.6,0x31383b];
const startKeys={
 CRF:[-15,23,3.3], YZ:[0,18,2.3], EXC:tbiStartKey,
 'DR-Z':[-14,24,3.8], KLX:[-13,22,3.1], GS:[-9,21,2.8,0xb42e23],
 '150':[-14,21,3.2], XG:[-13,23,3.4], SEROW:[-13,23,3.4],
 VR:[-15,23,3.7], '390':[-11,22,3.1], XR650L:[-15,24,3.9],
 TE300:tbiStartKey, RALLY:[-11,19,3,0x767d80], SE300:[12,19,2.5], EC300:tbiStartKey
};
function installStartSwitch(d,unit,grip,code){
 const [height,width,stroke,paint=0x41474a]=startKeys[code];
 const y=height*.001,w=width*.001,x=.003;
 if(height){
  const map=code==='SE300',otherY=map?-.012:.014;
  box(unit,map?0x253346:0xbb221f,0,otherY,.031,w,.019,.01);
  label(unit,map?'1 / 2':'×','#fff',0,otherY,.0365,map?.015:.01,map?.006:.01,0)
 }
 box(unit,0x101316,x,y,.029,w+.004,.02,.005);
 const cap=group(unit,x,y,.034);
 box(cap,paint,0,0,0,w,.016,.01);
 // 小型起動符號，與紅色停止鍵分開。
 for(let i=0;i<9;i++){
  const a=.52+i*.66;
  rod(cap,0xe6e9dc,[.004*cos(a),.004*sin(a),.005],[.004*cos(a+.66),.004*sin(a+.66),.005],.00063,.00063,5)
 }
 box(cap,0xe6e9dc,.004,.002,.005,.004,.0016,.001);
 bake(cap);
 const inv=grip.quaternion.clone().invert();
 const normal=V(0,0,1).applyQuaternion(unit.quaternion).applyQuaternion(inv);
 const contact=cap.position.clone().applyQuaternion(unit.quaternion).add(unit.position)
  .sub(grip.position).applyQuaternion(inv).addScaledVector(normal,.017);
 d.starter={cap,contact,normal,restZ:cap.position.z,travel:stroke*.001}
}

// 踏桿有效長、待踩角、行程終點、抬髖高度及腳踏前方的軸心位置。
const kickKits={
 XR:[.218,-.32,2.19,.111,.103], YZ125:[.185,-.26,2.04,.028,.079],
 DT125:[.197,-.29,2.11,.054,.089]
};
function installKickStart(m,code){
 if(!kickKits[code])return;
 const [length,top,bottom,hip,offset]=kickKits[code],peg=m.pedals.arms[1].axis;
 const pivot=group(m.frame,peg.x-.024,peg.y+.091,peg.z-offset);
 const toe=group(pivot,.04,length,0);
 axle(pivot,0x3b4049,-.033,0,0,.02,.096,14);
 axle(pivot,chrome,.016,0,0,.009,.009,8);
 bendPipe(pivot,0x646b75,[[0,0,0],[.018,.039,0],[.03,length-.045,0],[.04,length,0]],.014,10);
 bendPipe(pivot,chrome,[[.028,.039,0],[.038,length-.057,0],[.05,length-.02,0]],.0055,8);
 rod(pivot,steel,[.04,length-.012,0],[.04,length+.013,0],.014,.014,10);
 axle(toe,chrome,.042,0,0,.01,.084,12);
 for(let i=0;i<9;i++)axle(toe,code==='YZ125'?steel:0x2a2d31,.014+.008*i,0,0,.012,.005,10);
 axle(toe,steel,.084,0,0,.014,.005,12);
 bake(toe);bake(pivot);
 m.kicker={pivot,toe,top,bottom,hip};
 pivot.rotation.x=top;toe.rotation.y=-PI/2
}

// t=0 是按鍵觸點或靴底接觸。接火、按鍵放開及踏桿止擋沿用合成器時鐘。
function starterCycle(b,cold){
 const spec=voiceFor(b).ignition,c=spec.control;
 const prepare=c.prepareMs*.001,stroke=PressureMotor.spinSeconds(spec,cold);
 const spin=prepare+stroke,back=(c.upMs||c.returnMs)*.001;
 return {cold,prepare,stroke,spin,back,free:c.free,end:spin+back+(spec.crank?.135:.34),age:0}
}
function startPose(cycle,age){
 if(!cycle||age>=cycle.end)return null;
 const {prepare,spin,stroke,back,free}=cycle,t=age-prepare,after=age-spin;
 if(!free){
  const release=smooth(back-.016,back+.016,after);
  return {reach:smooth(0,prepare-.026,age)*(1-smooth(back+.01,back+.135,after)),
   press:smooth(-.026,0,t)*(1-release)}
 }
 const touch=stroke*free;
 const push=.075*smooth(0,touch,t)+.925*smooth(touch,.89*stroke,t);
 const returnAt=clamp(after/back),rest=after-back;
 const down=push*(1-smooth(0,1,returnAt))+.019*sin(PI*clamp(rest/.065));
 const foot=smooth(0,prepare,age)*(1-smooth(.025,.34,rest));
 return {down,push,foot,release:smooth(-.10*stroke,back*.44,after),
  fold:smooth(0,prepare*.59,age)*(1-smooth(.065,.27,rest)),
  brace:smooth(0,.82*prepare,age)*(1-smooth(.026,.32,rest))}
}
function setStarter(m,pose){
 const key=m.instruments.starter,k=m.kicker;
 if(!pose&&!m.startPose)return;
 m.startPose=pose;
 if(key){
  const travel=key.travel*(pose?.press||0);
  key.cap.position.z=key.restZ-travel;
  poseThumb(key,key.contact,pose?.reach||0,travel)
 }else if(k){
  k.pivot.rotation.x=mix(k.top,k.bottom,pose?.down||0);
  k.toe.rotation.y=-PI/2*(1-(pose?.fold||0))
 }
}
function kickBoot(m,ankle,boot){
 const {top,bottom,pivot,toe}=m.kicker,{foot,push,release}=m.startPose;
 // 靴底以踏面中點為支點。卸力後先向外抽腳，彈簧回程不把腿一起彈起。
 const target=toe.position.clone().applyAxisAngle(V(1,0,0),mix(top,bottom,push)).add(pivot.position);
 const arc=sin(PI*foot);
 target.x+=.046+.091*release+.055*arc;
 target.y+=.012+.044*release+.046*arc;
 const q=new T.Quaternion().setFromEuler(new T.Euler(.18-.46*push,.095,0,'YXZ'));
 boot.quaternion.slerp(q,foot);
 ankle.lerp(target.add(V(0,.08,.079).applyQuaternion(q)),foot)
}

// 車庫發動試聽使用騎乘中的關節及接觸點，不依賴地形或上一輪的操作狀態。
const startSeated={walk:{phase:0,drop:0,look:0},leg:0,stand:0,heading:0};
function poseStarterDemo(m,cycle,age){
 setStarter(m,startPose(cycle,age));
 riderPose(m,0,0,0,0,startSeated);
 placeHands(m,0,true)
}
function clearStarterDemo(m){
 setStarter(m,null);
 m.rider.torso.visible=m.rider.limbs.visible=false
}
// 只在發動試聽區取一個小畫幅。沿用同一個 WebGL context，不改全車或座艙相機。
let startCamera;
function drawStarterDemo(m){
 const panel=$('startView');
 if(!panel||$('modal').hidden||(!startPreview&&panel.dataset.ready))return;
 // 先畫啟動前的姿勢。待機時保留這張畫布，不重繪第二次視角。
 const c=startCamera??=new T.PerspectiveCamera(32,panel.width/panel.height,.01,16);
 const key=m.instruments.starter;
 const focus=key?key.cap.parent.localToWorld(V(.005,0,.034)):m.kicker.pivot.localToWorld(V());
 if(!key){focus.y+=.113;focus.z+=.067}
 // 近拍放在安全帽與開關之間，避免矮把車型的帽簷擋住拇指。踩發留足整段踏桿行程。
 const offset=key?V(-.056,.104,.156):V(1.04,-.048,-.35);
 c.position.copy(focus).add(offset.applyQuaternion(m.root.quaternion));
 c.lookAt(focus);
 const src=renderer.domElement,ratio=renderer.getPixelRatio();
 const scale=min(1,src.width/panel.width,src.height/panel.height);
 const w=floor(panel.width*scale),h=floor(panel.height*scale);
 const viewport=renderer.getViewport(new T.Vector4());
 renderer.setViewport(0,0,w/ratio,h/ratio);
 renderer.setScissor(0,0,w/ratio,h/ratio);renderer.setScissorTest(true);
 try{
  // 縮圖與車庫共用車體。只在這次繪製內顯示手腳，避免音訊事件或關窗留下騎士。
  poseStarterDemo(m,startPreview||starterCycle(b,true),startPreview?testTime:0);
  m.rider.torso.visible=false;
  renderer.render(garage,c);
  const ctx=panel.getContext('2d');
  ctx.globalCompositeOperation='copy';
  ctx.drawImage(src,0,src.height-h,w,h,0,0,panel.width,panel.height);
  if(!startPreview)panel.dataset.ready='true'
 }finally{
  renderer.setScissorTest(false);renderer.setViewport(viewport);
  clearStarterDemo(m)
 }
}
