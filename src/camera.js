let terrainLift=0;
let sightYaw=0,prevHelmet=false,firstView=false,headPitch=0,headRoll=0,eyeY=0;
// 左右各 132° 為遊戲取景範圍。先轉頭，再帶動肩膀，保留眼球在帽內掃視的角度。
const rideLook=(()=>{
 const canvas=$('scene'),rad=PI/180,defaultRadius=6.95;
 let radius=defaultRadius,zoom=radius,shoulder=0;
 let id=null,x=0,y=0,yaw=0,pitch=0,aim=0,tilt=0;
 let touch=false,pinch=null,tap=null,previousTap=null;
 function release(){
  if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  if(pinch&&canvas.hasPointerCapture(pinch.id))canvas.releasePointerCapture(pinch.id);
  id=null;pinch=tap=null;canvas.classList.remove('looking');
  // 第一人稱放手看回前方。第三人稱保留拖曳目標，下一次滑動可接著繞車。
  if(firstView){aim=tilt=0}
 }
 function center(immediate=false){
  release();aim=firstView?0:Math.round(yaw/TAU)*TAU;tilt=0;
  previousTap=null;
  if(immediate)shoulder=aim=yaw=pitch=0
 }
 canvas.addEventListener('pointerdown',e=>{
  if(mode!=='ride'||e.button!==0)return;
  // 已有手指按住油門時，在場景上的第一根手指仍可環顧。
  if(id!==null){
   if(firstView||pinch||!touch||e.pointerType!=='touch')return;
   tap=previousTap=null;
   pinch={id:e.pointerId,x:gameX(e),y:gameY(e),span:max(10,hypot(x-gameX(e),y-gameY(e))),zoom};
   canvas.setPointerCapture(e.pointerId);return
  }
  touch=e.pointerType==='touch';
  if(!touch&&!e.isPrimary)return;
  tap=touch?{time:e.timeStamp,x:gameX(e),y:gameY(e)}:null;
  id=e.pointerId;x=gameX(e);y=gameY(e);canvas.setPointerCapture(id);canvas.classList.add('looking')
 });
 canvas.addEventListener('pointermove',e=>{
  if(mode!=='ride')return;
  if(pinch){
   if(pinch.id===e.pointerId){pinch.x=gameX(e);pinch.y=gameY(e)}
   else if(id===e.pointerId){x=gameX(e);y=gameY(e)}
   else return;
   zoom=clamp(pinch.zoom*pinch.span/max(10,hypot(pinch.x-x,pinch.y-y)),3.2,11.5);
   return
  }
  if(id!==e.pointerId)return;
  if(tap){
   // 點按時拇指的小幅位移不應改變視線。
   if(hypot(tap.x-gameX(e),tap.y-gameY(e))<=9)return;
   tap=null;previousTap=null
  }
  const dx=gameX(e)-x,dy=gameY(e)-y;x=gameX(e);y=gameY(e);
  if(firstView){
   const gain=touch?clamp(5.6/innerWidth,.0064,.011):.006;
   aim=clamp(aim+dx*gain,-132*rad,132*rad);
   tilt=clamp(tilt-dy*.0049,-48*rad,45*rad)
  }else{
   aim+=dx*.008;
   tilt=clamp(tilt+dy*.005,-.46,1.03)
  }
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
  if(id!==e.pointerId&&pinch?.id!==e.pointerId)return;
  if(name==='pointerup'&&tap&&e.timeStamp-tap.time<280){
   if(previousTap&&tap.time-previousTap.time<350&&hypot(tap.x-previousTap.x,tap.y-previousTap.y)<32){
    previousTap=null;center(true);if(!firstView)zoom=defaultRadius;return
   }
   previousTap=tap
  }else previousTap=null;
  release()
 });
 canvas.addEventListener('wheel',e=>{
  if(mode!=='ride'||firstView||e.ctrlKey||e.metaKey||!$('modal').hidden)return;
  e.preventDefault();
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
  zoom=clamp(zoom*exp(clamp(pixels*.0012,-.32,.32)),3.2,11.5)
 },{passive:false});
 // 觸控的雙點已由上方辨識，忽略瀏覽器在短距離連續拖曳後合成的雙擊。
 canvas.addEventListener('dblclick',()=>{if(mode==='ride'&&!touch){center();if(!firstView)zoom=defaultRadius}});
 if(touchRide){
  const restore=()=>{
   if(mode!=='ride'&&mode!=='pause'&&mode!=='countdown')return;
   // 視窗尺寸變化只中止當前手勢，重新置中畫布時不改變第三人稱的環繞角度。
   if(firstView)center(true);
   else{release();previousTap=null}
   camReset=true
  };
  window.addEventListener('pageshow',restore);
  window.addEventListener('resize',restore);
  window.addEventListener('orientationchange',restore);
  document.addEventListener('visibilitychange',restore)
 }
 function step(h){
  radius=approach(radius,zoom,12,h);
  yaw=approach(yaw,aim,18,h);pitch=approach(pitch,tilt,18,h);
  const turn=firstView?Math.sign(yaw)*smooth(.48,132*rad,abs(yaw)):0;
  shoulder=approach(shoulder,turn,12,h);
  if(!firstView&&abs(yaw)>TAU){const shift=Math.trunc(yaw/TAU)*TAU;aim-=shift;yaw-=shift}
 }
 return {step,center,release,get shoulder(){return shoulder},get radius(){return radius},get yaw(){return yaw},get pitch(){return pitch}}
})();
const reduceStartLook=matchMedia('(prefers-reduced-motion: reduce)');
function helmetActive(){return firstView}
function changeView(){
 if(mode!=='ride')return;
 firstView=!firstView;rideLook.center(true);camReset=true;hudTimer=0;
 tell(firstView?'第一人稱・越野帽':touchRide?'第三人稱・拖曳環繞，連點兩下回正':'第三人稱・滾輪縮放',1.12)
}
$('pov').onclick=changeView;
function installCockpit(m,dye){
 for(let arm of m.rider.arms){
  let hand=group(m.rider.limbs);arm.knuckles=hand;
  const coat=dye.glove;
  arm.glove.scale.set(.052,.041,.046);
  arm.fingers=[];
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.021;
   if(arm.s*x<0)arm.fingers.push({x,upper:riderGear.finger(m.rider.limbs,false),tip:riderGear.finger(m.rider.limbs,true)})
  }
  const piece=arm.s>0&&!m.instruments.starter?'kickGrip':'grip';
  arm.cover=garment(hand,piece,m.rider.items[5],arm.s);
  if(arm.s<0)installThumb(m.instruments.horn,hand,coat);
  else if(m.instruments.starter)installThumb(m.instruments.starter,hand,coat,true)
 }
}
// 指節長度固定，拇指隨握把轉向，與食指、中指的離合器動作分開。
function installThumb(horn,hand,coat,right=false){
 const root=group(hand),base=group(root,right?-.031:.026,.002,.043),tip=group(root);
 const a=right?.039:.035,b=right?.034:.03;
 rod(base,0x303840,[0,0,0],[0,a,0],.018,.014,9);
 rod(base,coat,[0,.016,0],[0,.024,0],.017,.016,9);
 blob(base,0x22282e,0,a,0,.014,.014,.014);
 rod(tip,0x474f55,[0,0,0],[0,b,0],.014,.012,9);
 rod(tip,0xc1c6c3,[0,.008,0],[0,.011,0],.0145,.014,9);
 blob(tip,0x1b2026,0,b,0,.012,.012,.012);
 bake(base);bake(tip);
 Object.assign(horn,{root,base,tip,a,b,right});
 if(right)poseThumb(horn,horn.contact,0,0);
 else poseHorn(horn,0)
}
function poseHorn(horn,phase){
 if(horn.phase===phase)return;
 horn.phase=phase;
 const {cap,restZ,contact}=horn;
 const reach=smooth(0,.78,phase),travel=.004*smooth(.78,1,phase);
 cap.position.z=restZ-travel;
 poseThumb(horn,contact,reach,travel)
}
const thumbEnd=V(),thumbAxis=V(),thumbBend=V(),thumbUp=V(0,1,0);
function poseThumb(horn,contact,reach,travel){
 const {base,tip,a,b,normal}=horn;
 const end=thumbEnd.set(horn.right?-.046:.046,-.025,.018).lerp(contact,reach).addScaledVector(normal,-travel);
 end.z+=.012*sin(PI*reach);
 const axis=thumbAxis.copy(end).sub(base.position),span=axis.length();
 axis.normalize();
 const along=(a*a-b*b+span*span)/(2*span);
 const bend=thumbBend.set(0,0,1).addScaledVector(axis,-axis.z).normalize();
 tip.position.copy(base.position).addScaledVector(axis,along).addScaledVector(bend,sqrt(max(0,a*a-along*along)));
 const up=thumbUp;
 base.quaternion.setFromUnitVectors(up,axis.copy(tip.position).sub(base.position).normalize());
 tip.quaternion.setFromUnitVectors(up,end.sub(tip.position).normalize())
}
function moveControls(m,brake,clutch,open,h){
 if(m.semiAuto)clutch=0;
 const d=m.instruments;
 d.brake=approach(d.brake,brake,24,h);d.clutch=touchRide&&mode==='ride'?clutch:approach(d.clutch,clutch,34,h);
 for(let a of d.levers)a.lever.rotation.y=-a.s*(a.s===1?d.brake:d.clutch)*.285;
 // 車頭在局部 -Z，開油時握把頂面應往騎士 (+Z) 捲回。
 for(let a of d.grips)a.tube.rotation.x=a.s>0?clamp(open)*.57:0;
}
// 食指與中指從指節延伸到拉桿，指尖跟著拉桿樞軸移動。
const fingerBase=V(),fingerTarget=V(),fingerHinge=V(),fingerEnd=V(),fingerAxis=V();
const leverUp=V(0,1,0);
function coverLever(m,arm){
 const side=arm.s>0?1:0,d=m.instruments,{lever,L}=d.levers[side],grip=d.grips[side].anchor;
 const q=m.steer.quaternion,up=leverUp;
 function link(o,u,v){
  const diff=fingerAxis.subVectors(v,u);o.position.copy(u).lerp(v,.5);o.scale.y=diff.length();
  o.quaternion.setFromUnitVectors(up,diff.normalize())
 }
 for(let f of arm.fingers){
  const base=fingerBase.set(f.x,.029,-.017).applyQuaternion(arm.knuckles.quaternion).add(arm.knuckles.position);
  const span=abs(grip.position.x)-abs(lever.position.x)-abs(f.x);
  const target=fingerTarget.set(arm.s*span,-.013,mix(-.017,-.002,clamp((span-.055)/(.79*L-.055))));
  target.applyQuaternion(lever.quaternion).add(lever.position);
  const hinge=fingerHinge.set(0,.021,.005).add(target).applyQuaternion(q).add(m.steer.position);
  const end=fingerEnd.set(0,-.003,-.012).add(target).applyQuaternion(q).add(m.steer.position);
  link(f.upper,base,hinge);link(f.tip,hinge,end)
 }
}
function dashboard(m,h){
 rideSignal(m,h);
 const snap=dialSample();snap.signal=m.tail.active||0;
 const squeeze=p.pilot?!p.fall&&p.pilot.brake:keys.ArrowDown;
 moveControls(m,squeeze&&!p.walk.active?1:0,!touchRide&&p.shift>0?1:p.clutch,p.throttle,h);
 placeHands(m,h);updateDials(m,snap,h)
}
function placeHands(m,h,garage=false){
 for(let a of m.rider.arms){
  const {anchor,tube}=m.instruments.grips[a.s<0?0:1];
  a.knuckles.position.copy(a.glove.position);
  a.knuckles.quaternion.copy(m.steer.quaternion).multiply(anchor.quaternion);
  a.knuckles.rotateX(a.s>0?tube.rotation.x*(.39/.57)-m.instruments.brake*.12:m.instruments.clutch*.13);
  if(a.s<0){
   const {horn,turn}=m.instruments;
   horn.root.rotation.x=-m.instruments.clutch*.13;
   // 同一隻拇指，鳴笛優先。鬆開後再回到方向開關或握把。
   if(garage)poseHorn(horn,0);
   else if(hornPhase||hornTap||hornInputs.size)animateHorn(horn,h);
   else if(turn?.reach){
    horn.phase=null;
    poseThumb(horn,switchContact(turn),turn.reach,0)
   }else poseHorn(horn,0)
  }else if(m.instruments.starter){
   m.instruments.starter.root.rotation.x=(m.instruments.brake*.12-tube.rotation.x*(.39/.57))*(m.startPose?.reach||0)
  }
  coverLever(m,a)
 }
}
function updateDials(m,snap,h){
 // 儀表要把整張畫布傳到 GPU。數字限頻，檔位和燈號立即反映，手部仍逐幀更新。
 const d=m.instruments,prev=d.reading;
 d.drawIn=(d.drawIn||0)-h;
 const immediate=camReset||!prev||prev.gear!==snap.gear||prev.signal!==snap.signal||
    prev.light!==snap.light||prev.cut!==snap.cut||prev.night!==snap.night;
 // 儀表貼圖和 HUD 同時到期時，只把一般讀數的上傳延後一幀。
 if(!immediate&&d.drawIn<=0&&mode==='ride'&&hudTimer<=h&&!d.deferred){
  d.deferred=true;return
 }
 if(immediate||d.drawIn<=0){
  d.deferred=false;
  dialFace(d,snap);d.reading=snap;d.drawIn=helmetActive()?secondaryPeriod(50,3,80)*.001:.15
 }
}
// 兩面鏡共用一張後視廣角畫面，分別反轉對應視野，避免重畫兩遍場景。
const previousSky=V();
let rearBuffer,rearCamera,mirrorStamp=-100,mirrorOwner=null;
function setGlass(d,live){
 for(let {s,w,h,glass,src,matl} of d.mirrors){
  let uv=glass.geometry.attributes.uv;
  for(let n=0;n<uv.count;n++){
   let a=src[n*2],b=src[n*2+1];
   uv.setXY(n,live?.5-s*.183-(a-.5)*.352:a,live?.5+(b-.5)*.824*h/w:b)
  }
  uv.needsUpdate=true;matl.map=live?rearBuffer.texture:studioGlass()
 }
}
// Called before posing the room. Only the frames which can actually refresh
// the mirror need close riders behind the player. Water / HUD may defer it further.
function mirrorInterval(){return !started?240:secondaryPeriod(rideScale<.75?150:115,6,230)}
function mirrorDue(now){
 const d=model.instruments;
 return helmetActive()&&d.mirrors.length&&abs(p.walk.look)<=.34&&
  (mode!=='ride'||mirrorOwner!==d||mirrorStamp<0||now-mirrorStamp>=mirrorInterval())
}
function reflectBars(now,delay=1){
 const d=model.instruments;
 if(!helmetActive()||!d.mirrors.length||abs(p.walk.look)>.34){mirrorStamp=-100;return}
 const interval=mirrorInterval();
 // 倒影和後視鏡分幀重繪。低幀率時最多延後一個更新週期。
 // 小地圖或儀表在上傳時只等到下一個空檔，不拖過半個更新週期。
 if(waterStamp===now)delay=2;
 if(mode==='ride'&&mirrorOwner===d&&mirrorStamp>=0&&
    now-mirrorStamp<interval*(restFrame?2:delay))return;
 if(!rearBuffer){
  rearBuffer=new T.WebGLRenderTarget(384,164,{depthBuffer:true});rearBuffer.texture.colorSpace=T.SRGBColorSpace;
  rearCamera=new T.PerspectiveCamera(39,384/164,.09,112)
 }
 const c=rearCamera,theta=p.heading+.39*p.forkTurn;
 c.position.copy(camera.position);
 c.position.y-=.21;
 const dy=-.1-p.pitch*.74;
 c.lookAt(c.position.x-sin(theta),c.position.y+dy,c.position.z+cos(theta));
 c.rotateZ(p.lean*.28);
 const prev=renderer.getRenderTarget(),stamp=renderer.shadowMap.autoUpdate,old=previousSky.copy(sky.position),vis=model.root.visible;
 try{
  model.root.visible=false;sky.position.copy(c.position);sky.updateMatrixWorld();renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(rearBuffer);drawMirror(c)
 }finally{
  renderer.setRenderTarget(prev);model.root.visible=vis;renderer.shadowMap.autoUpdate=stamp;sky.position.copy(old);sky.updateMatrixWorld()
 }
 if(mirrorOwner!==d){setGlass(d,true);mirrorOwner=d}
 mirrorStamp=now
}
// 樹冠和竹葉若橫跨追尾鏡頭，只淡化擋在鏡頭與騎士之間的部份。
const canopyMaterial=flat.clone(),chasePivot=V(),chaseCut={value:true};
canopyMaterial.onBeforeCompile=shader=>{
 surfaceFinish.grove(shader);
 clipTrailCamera(shader,'(modelMatrix*vec4(position,1.)).xyz')
};
function clipTrailCamera(shader,point){
 shader.uniforms.riderAnchor={value:chasePivot};
 shader.uniforms.chaseCut=chaseCut;
 shader.vertexShader='varying vec3 limbPoint;\n'+shader.vertexShader.replace('#include <project_vertex>','limbPoint='+point+';\n#include <project_vertex>');
 shader.fragmentShader='varying vec3 limbPoint;uniform vec3 riderAnchor;uniform bool chaseCut;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
  #include <clipping_planes_fragment>
  if(chaseCut){
   vec3 ray=riderAnchor-cameraPosition;
   vec3 pt=limbPoint-cameraPosition;
   float travel=dot(ray,pt)/max(.0001,dot(ray,ray));
   if(dot(ray,ray)>3. && dot(pt,pt)<1.82)discard;
   if(travel>=0.&&travel<.997){
    float d=length(pt-travel*ray);
    float width=mix(1.18,.83,travel);
    float bayer=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(d<width+.37*bayer||length(pt)<1.06)discard;
   }
  }
 `)
};
// 第一人稱轉頭、倒車時檢查頭部與地形、樹幹之間的空間。
const sightRay=V(),sightNeck=V(),sightAnchor=V(),sightPivot=V(),sightEye=V();
function clearSight(pivot,end){
 let ray=sightRay.subVectors(end,pivot),length=ray.length();
 if(length<.001)return length;
 let cnt=Math.ceil(length/.094);
 for(let i=1;i<=cnt;i++){
  let f=i/cnt,x=pivot.x+ray.x*f,y=pivot.y+ray.y*f,z=pivot.z+ray.z*f;
  let gap=min(.25,.13+length*f*.09);
  // 丁字路口牆內有橋墩與挑梁。
  if(x>-2.2&&x<8&&z<-20.4&&z>-31&&z<southWall(x)+.52)return max(0,length*(i-1)/cnt-.08);
  if(y<getHeight(x,z)+gap+.12)return max(0,length*(i-1)/cnt-.065);
  for(let t of nearby(forestGrid,x,z)){
   if(y<t.y-(t.wall?.8:.23)||y>t.y+t.dy+(t.wall?2.22:.23))continue;
   let q=obstacleFraction(t,x,y,z),r=mix(t.r,t.end,q)+gap;
   if((x-t.x-t.dx*q)**2+(z-t.z-t.dz*q)**2<r*r)return max(0,length*(i-1)/cnt-.05)
  }
 }
 return length
}
// 沿球面抬高越過地形，只平滑回落，避免跟車時切過圓弧、縮短鏡距。
function orbitHeight(pivot,fx,fz,radius,elevation,h){
 let floorAngle=-.12;
 const reach=radius*cos(elevation),steps=Math.ceil(reach/.28);
 for(let i=1;i<=steps;i++){
  const run=reach*i/steps;
  const y=getHeight(pivot.x-run*fx,pivot.z-run*fz)+.46;
  floorAngle=max(floorAngle,atan2(y-pivot.y,run))
 }
 terrainLift=camReset?floorAngle:max(floorAngle,approach(terrainLift,floorAngle,5,h));
 return max(terrainLift,elevation)
}
// 只為畫面內插姿態。計時、撞擊、車轍與檢查點始終讀取固定步的狀態。
const displayFields=['buzz','x','z','height','rear','front','spin','frontSpin','lift','pitch','lean','forkTurn','slip','cf','cr','weight','acc','kickYaw','v','braking','brakeFoot','leg','stand','clutch','lookTurn','counterBody','kneeFlex','coneBrace','coneCounter'];
let prevRide={},poseFrame=null,poseOwner=null;
function rememberRide(){
 if(poseOwner!==p){poseOwner=p;poseFrame=Object.create(p)}
 prevRide.heading=p.heading;
 for(let i=0;i<displayFields.length;i++){
  const k=displayFields[i];prevRide[k]=p[k]
 }
}
function rideSample(alpha=1){
 if(alpha>=1||poseOwner!==p||camReset||p.fall||p.backTime||p.stun)return p;
 const f=poseFrame;alpha=clamp(alpha);
 for(let i=0;i<displayFields.length;i++){
  const k=displayFields[i];f[k]=mix(prevRide[k],p[k],alpha)
 }
 f.heading=prevRide.heading+delta(p.heading-prevRide.heading)*alpha;
 return f
}
// 眼位相對上三角台，俯角與視野依各車坐姿、把距及錶罩高度設定。
const riderSight={
 DT125:{down:.402,fov:77,scan:.028,pitch:.66,bank:.31,settle:21,forward:.031,studio:.774},
 XR650L:{down:.39,fov:78.8,scan:.033,pitch:.59,bank:.241,settle:18,forward:.028,studio:.762},
 TE300:{down:.405,fov:78,scan:.034,pitch:.65,bank:.306,settle:22,forward:.041,studio:.814},
 RALLY:{down:.378,fov:79,scan:.029,pitch:.56,bank:.255,settle:19,forward:.035,studio:.79},
 SE300:{down:.416,fov:78.5,scan:.032,pitch:.64,bank:.31,settle:22,forward:.04,studio:.81},
 EC300:{down:.412,fov:78.5,scan:.032,pitch:.63,bank:.308,settle:22,forward:.042,studio:.81}
};
// 只在原本的視角上疊加一次短暫廣角，不改變第三人稱的縮放距離。
function rideFov(base,tolerance){
 const shot=p.finishShot;
 const fov=shot?base+shot.widen*(firstView?4.5:3.5):base;
 if(shot||abs(camera.fov-fov)>tolerance){camera.fov=fov;camera.updateProjectionMatrix()}
}
function view(h,p=rideSample()){
 plan.venue?.frame(h,camera);
 if(mode==='ride')rideLook.step(h);
 if(prevHelmet!==helmetActive()){camReset=true;prevHelmet=helmetActive()}
 const now=p.finishShot?.clock??performance.now()*.001;
 const m=model,shake=p.kick*(.42+.58*p.kick)+(p.buzz||0),flip=p.backTime?1-p.backTime/1.31:0,stunt=clamp(p.lift/.96);
 const roll=p.backTime?mix(p.lean,1.32,smooth(.24,.69,flip)):p.lean;
 let pitch=p.pitch+p.lift+.044*shake*cos(57*now),groundY=p.activeLift||p.fall||p.recovery||p.backTime?max(p.height,p.rear+sin(pitch)*m.l,p.front-sin(pitch)*m.l):p.height;
 let height=groundY+max(m.rearR,m.frontR)*(1-cos(roll)*cos(pitch));
 // 抬輪時固定後輪軸心。後翻先繞後輪旋轉，再以車尾和側面著地。
 let rearShift=stunt*(m.rearR*cos(roll)*sin(pitch)+m.l*(cos(pitch)-1));
 if(p.backTime){
  pitch=mix(p.pitch+p.turnOver,2.55,smooth(0,.59,flip))-.18*sin(23*flip)*smooth(.72,.51,flip);
  rearShift=m.rearR*cos(roll)*sin(pitch)+m.l*(cos(pitch)-1);
  height=p.rear+m.rearR*(1-cos(roll)*cos(pitch))+m.l*sin(pitch);
  height+=.15*max(0,sin((flip-.5)*PI*6))*smooth(.47,.6,flip)*(1-smooth(.65,.88,flip))
 }
 m.root.position.set(p.x+sin(p.heading)*rearShift,height,p.z-cos(p.heading)*rearShift);m.root.rotation.y=-p.heading;
 let steer=p.forkTurn+p.kickYaw*.038;
 pose(m,pitch,roll,.014,p.cf,p.cr,steer,p.spin);
 m.fw.rotation.x=-p.frontSpin;
 m.lean.position.y=0;
 const fall=fallPose(p,roll);
 const ignition=p.startMotion;
 const age=ignition?.clock!=null&&!muted&&audio?.state==='running'?audio.currentTime-ignition.clock:ignition?.age;
 setStarter(m,startPose(ignition,age));
 const manual=helmetActive()&&!p.recovery&&!p.backTime&&!p.fall?(1-abs(p.walk.look))*(1-.75*stunt):0;
 const shoulder=rideLook.shoulder*manual;
 riderPose(m,p.weight,roll,clamp((p.cf+p.cr)*.43,-.04,.054),stunt,p,fall,shoulder,manual*rideLook.yaw);
 dashboard(m,h);m.rider.torso.visible=!helmetActive();bendBrush();
 bikeShade.position.set(p.x,(p.front+p.rear)*.5+.048,p.z);
 const planted=p.air||p.backTime||p.fall||p.recovery?0:1;
 contactShade.value.set(m.l,planted*(1-smooth(.004,.09,p.lift))*(1-smooth(.005,.15,p.fHub.gap)),
  planted*(1-smooth(.005,.15,p.rHub.gap)));
 bikeShade.rotation.set(-PI/2+p.roadPitch,-p.heading,0,'YXZ');bikeShade.material.opacity=clamp(.79-(p.height-(p.front+p.rear)/2)*.39,.05,.79);
 const speed=p.v+p.walk.speed;
 const heading=p.heading-.24*p.slip;
 viewHeading=camReset?heading:viewHeading+delta(heading-viewHeading)*(1-exp(-h*(helmetActive()?27:10.5)));
 let fx=sin(viewHeading),fz=-cos(viewHeading);
 let ground=getHeight(p.x,p.z);
 let slope=clamp(Math.atan2(getHeight(p.x+fx*6,p.z+fz*6)-ground,6),-.49,.49);
 viewSlope=camReset?slope:approach(viewSlope,slope,6.4,h);
 if(helmetActive()){
  const w=p.walk,turnHead=w.look,look=abs(turnHead),stride=TAU*w.phase;
  const fallen=p.fall||p.backTime||p.recovery?smooth(.28,1.27,abs(roll)):0;
  // 與車頭方向分離。肩膀、頸部和眼睛往把手轉向的那側回望，保留車輛真實朝向。
  const sweep=sin(look*PI),sideSweep=sin(turnHead*PI),gaze=turnHead*(2.81+.009*w.drop*sin(stride));
  const neckMotion=(1-.79*look)*(1-.74*fallen);
  const glance=reduceStartLook.matches?0:(m.startPose?.brace||0)*(1-smooth(0,.43,abs(rideLook.yaw)+abs(rideLook.pitch)))*(1-smooth(0,2,abs(speed)));
  sightYaw=viewHeading+clamp(rideLook.yaw*neckMotion-gaze,-2.91,2.91)+(fall?.yaw||0)+.43*glance;
  const gx=sin(sightYaw),gz=-cos(sightYaw);
  const rise=clamp(p.lift,0,1.39),aspect=camera.aspect;
  // 以各車的上三角台為基準，統一視線至把手的淨距，避震、重心與壓車仍傳至頭部。
  const neck=m.frame.worldToLocal(m.rider.helm.localToWorld(sightNeck.set(0,0,0)));
  const sight=riderSight[bikes[selected].code],pace=smooth(2.4,16,speed);
  const profile=barLayout[bikes[selected].modelIndex??selected],baseEye=m.steer.position.y+profile[10]*.001;
  let anchor=sightAnchor.set(
   neck.x*.48-.204*turnHead-.064*sideSweep,
   baseEye+(sight?sight.forward*pace*(1-look)*.47:0)+clamp((neck.y-m.seat-.59)*.48,-.058,.038)-.064*look-.018*sweep,
   mix(m.steer.position.z+profile[11]*.001+.04+.055*p.stand-(sight?sight.forward*pace:0)+clamp(.048*p.weight,-.049,.043),.236,look)
  );
  // 視點繞向肩膀外側並輕微後移，避免直接在原地旋轉穿進肩部。
  anchor.x+=.135*shoulder;
  anchor.z+=.205*abs(shoulder);
  anchor.y+=.028*abs(shoulder);
  anchor.z-=.159*glance;
  anchor.x+=.039*glance;
  anchor.y+=.145*p.stand+.009*look*w.drop*sin(stride*2);
  let head=m.frame.localToWorld(anchor);
  head.y+=rise*(.374+.149*rise);
  head.x+=.117*rise*fx-.27*stunt*fz;
  head.z+=.117*rise*fz+.27*stunt*fx;
  let dx=head.x-p.x,dz=head.z-p.z;
  let fore=dx*fx+dz*fz,side=clamp((-fz*dx+fx*dz)*mix(.80,1,look),-.90,.90);
  // 肩膀滑到車身外側，避免倒地時眼位陷入油箱；仍由視線掃掠避開樹幹。
  side=mix(side,Math.sign(roll)*1.44,fallen);
  fore+=.14*fallen+(fall?.dive||0)*.49;
  if(fall)side-=fall.side*fall.shift;
  // 手機已隨手部轉動，削弱額外的高頻視線震動，保留車身、避震和摔車動作。
  const vibration=handheld ? .48 : 1;
  const jitter=(.0023*clamp(speed/21)+.0035*p.brush*clamp(speed/7))*vibration;
  let pivot=sightPivot.set(p.x,height+m.seat+.56,p.z);
  let eyeTarget=max(head.y-.085*fallen-(fall?.dive||0)*.25,getHeight(head.x,head.z)+.54-.14*fallen);
  eyeY=camReset?eyeTarget:clamp(approach(eyeY,eyeTarget,sight?.settle??24,h),eyeTarget-.060,eyeTarget+.060);
  let eye=sightEye.set(p.x+fx*fore-side*fz,eyeY+jitter*sin(67*now)+vibration*shake*.046*sin(58*now),p.z+fz*fore+side*fx);
  let l=clearSight(pivot,eye);
  camera.position.copy(eye).sub(pivot).clampLength(0,l).add(pivot);
  // 側看經過肩膀時略抬眼，轉到車尾再看向後方路面。俯仰不沿用反向的坡度。
  let behind=look>0?clamp(atan2(getHeight(p.x+gx*4.2,p.z+gz*4.2)-ground,4.2),-.44,.44):0;
  const sense=sight?.pitch??.67,down=sight?sight.down-sight.scan*pace:.449;
  // 眼位跟隨避震後的車架俯仰。站起時膝蓋再吸收部分高頻起伏。
  const chassis=pitch+m.frame.rotation.x;
  const follow=sense*(1-.29*p.stand);
  let forward=-.044*p.stand+viewSlope*(1-follow)+chassis*follow-down-.365*p.lift+clamp(p.acc*.0023,-.033,.024);
  let targetPitch=mix(forward,.62*behind-.412,look)+.132*sweep-.35*glance+.16*abs(shoulder);
  // 轉頭到側邊時可用的俯仰角略小。蹬退仍有獨立的轉肩回望。
  const nod=rideLook.pitch*neckMotion*(1-.27*smooth(.52,1.31,abs(rideLook.yaw)));
  // 頭部先跟隨車身，再貼近斜坡；落地後保留第一人稱與視線淨空。
  targetPitch=mix(targetPitch,viewSlope*.55-.23-.13*shake,fallen)-(fall?.dip||0);
  let targetRoll=mix((1-.33*p.stand)*p.lean*(sight?.bank??.28),roll*(fall?.horizon??.86),fallen)+.049*sideSweep+.019*turnHead+.038*shoulder;
  if(fallen)camera.position.y=max(camera.position.y,getHeight(camera.position.x,camera.position.z)+.29);
  headPitch=camReset?targetPitch:approach(headPitch,targetPitch,15.5,h);
  headRoll=camReset?targetRoll:approach(headRoll,targetRoll,fall?.tip?7:fall?.front?13:10,h);
  let tilt=clamp(headPitch+nod+.44*jitter*sin(81*now)+vibration*shake*.029*sin(60*now),-1.26,1.26);
  camera.lookAt(camera.position.x+gx*8,camera.position.y+8*Math.tan(tilt),camera.position.z+gz*8);
  camera.rotateZ(-headRoll+vibration*shake*.021*cos(45*now));chasePivot.copy(pivot);
  let fov=(sight?.fov??78.3)+min(4,speed*.165)+clamp((1.44-aspect)*29,0,32)-4*look;
  if(sight)fov=max(fov,min(112,360/PI*Math.atan(.866/aspect)));
  rideFov(fov,.025);
  updateGuide(now);camReset=false;cull();return
 }
 sightYaw=viewHeading+rideLook.yaw;
 fx=sin(sightYaw);fz=-cos(sightYaw);
 const orbit=smooth(.01,.65,abs(delta(rideLook.yaw))+abs(rideLook.pitch)*2);
 const pivot=chasePivot.set(p.x,mix(ground,height,.66)+1.16,p.z),radius=rideLook.radius;
 const tilt=clamp(.32+rideLook.pitch-viewSlope*.65*(1-orbit),-.12,1.36);
 const elevation=orbitHeight(pivot,fx,fz,radius,tilt,h),reach=radius*cos(elevation);
 camera.position.set(pivot.x-fx*reach,pivot.y+radius*sin(elevation),pivot.z-fz*reach);
 // 保留前方路面，不隨車速、轉頭角度或障礙物改變焦距。
 camera.lookAt(pivot);
 camera.rotateX(.046);
 camera.rotateZ(-p.lean*.029+shake*(handheld ? .008 : .016)*sin(53*now));
 rideFov(56+max(0,1.35-camera.aspect)*7.2,.05);
 updateGuide(now);camReset=false;cull()
}

riderSight.XLR={...riderSight.DT125,studio:.79};riderSight.CT={...riderSight.DT125,studio:.73};
