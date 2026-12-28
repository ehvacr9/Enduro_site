// 車庫與騎乘共用一個粒子批次，換車、洗車或轉場時捨棄上一段尾氣。
const washPass={value:-1};
let garageFxTime=0,nextGarageFx=0;
const plume=(()=>{
 const count=680,geometry=new T.BufferGeometry(),scale={value:1};
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
 const attr=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',pos);geometry.setAttribute('particle',attr);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{pixelScale:scale},
  vertexShader:`attribute vec3 particle;
   uniform float pixelScale; varying vec2 tint;
   void main(){
    vec4 q=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*q;
    gl_PointSize=clamp(particle.x*pixelScale/max(.1,-q.z),1.,200.);
    tint=particle.yz;
   }`,
  fragmentShader:`varying vec2 tint;
   void main(){
    vec2 d=gl_PointCoord*2.-1.;
    float r=dot(d,d);
    if(r>1.)discard;
    float soft=1.-smoothstep(.0,1.,r);
    vec3 c=tint.y<.5?mix(vec3(.84,.85,.85),vec3(.53,.65,.78),-tint.y)
                        :mix(vec3(.47,.83,1.),vec3(.99,1.,1.),tint.y-1.);
    if(tint.y>2.5)c=vec3(.39,.235,.12);
    if(tint.y>3.5)c=vec3(1.,.66,.16);
    if(tint.y>4.5)c=vec3(.74,1.,.93);
    float alpha=tint.y<.5?soft*soft:1.-smoothstep(.27,1.,r);
    gl_FragColor=vec4(c,tint.x*alpha);
   }`
 });
 const cloud=new T.Points(geometry,material);
 cloud.frustumCulled=false;cloud.visible=false;cloud.renderOrder=8;garage.add(cloud);
 // 水槍與風槍都朝著這一幀的車身碰撞點。
 const mount=group(garage),wand=group(mount),lance=group(wand);
 rod(lance,0x282e33,[0,0,0],[0,0,.13],.027,.046,14);
 rod(lance,0xf8732d,[0,0,.089],[0,0,.115],.046,.047,14);
 rod(lance,steel,[0,0,.13],[0,0,.92],.018,.018,12);
 box(lance,0x223038,0,0,.96,.095,.11,.32);
 box(lance,0xf87828,0,.028,.96,.1,.048,.24);
 rod(lance,0x20272c,[0,0,1.03],[0,-.22,1.08],.055,.042);
 rod(lance,0xf87828,[0,-.035,.94],[0,-.11,.96],.013);
 for(let j=0;j<9;j++){
  const hose=t=>[.026*t,-.22-.34*t+.013*t*t,1.08+.016*t*t];
  rod(lance,0x252935,hose(j),hose(j+1),.019,.019,7)
 }
 rod(lance,0x20272c,[0,0,.34],[0,0,.58],.038,.035,12);
 bake(lance);wand.visible=false;
 const pistol=airPistol(wand),airHose=washHose(mount);
 pistol.name='Air pistol';airHose.hose.name='Air hose';
 const bottle=group(wand);
 rod(bottle,0x299b78,[0,0,.19],[0,-.08,.19],.05,.045,12);
 rod(bottle,0xe8fff9,[0,-.08,.19],[0,-.13,.19],.05,.1,16);
 rod(bottle,0xe8fff9,[0,-.13,.19],[0,-.34,.19],.1,.1,16);
 rod(bottle,0x299b78,[0,-.18,.19],[0,-.26,.19],.102,.102,16);
 bake(bottle);
 const can=group(wand);
 rod(can,0xd94923,[0,0,0],[0,0,.20],.006);
 box(can,0x272f35,0,0,.20,.047,.044,.05);
 rod(can,steel,[0,-.02,.2],[0,-.05,.2],.04,.064,18);
 rod(can,0xe38326,[0,-.05,.2],[0,-.285,.2],.065,.065,20);
 for(const y of [-.057,-.23,-.28])rod(can,0xdee4db,[0,y,.2],[0,y-.012,.2],.067,.067,20);
 rod(can,0x283538,[0,-.105,.2],[0,-.185,.2],.066,.066,20);
 bake(can);
 const injector=group(wand);
 rod(injector,steel,[0,0,0],[0,0,.18],.009,.012);
 rod(injector,0xe57921,[0,0,.18],[0,0,.43],.036,.036,14);
 for(const z of [.18,.41])rod(injector,0x293a42,[0,0,z],[0,0,z+.03],.038);
 rod(injector,steel,[0,0,.43],[0,0,.54],.01);
 box(injector,0x222e34,0,0,.54,.084,.058,.016);bake(injector);
 const pad=group(wand);
 for(let j=0;j<5;j++)box(pad,j%2?0x3cae9f:0x84dfcd,0,-.016+j*.009,.02+j*.008,.137,.027,.117,0,.08*j,.07*j);
 bake(pad);
 const lowTip=rinsePistol(wand),lowHose=washHose(mount,0x239f99);
 const jet=rinseJet(mount,wand,pointTool,put);
 // 工具與粒子先在作業面的局部座標對齊，再一起繞固定車身轉到該面。
 const pose=new T.Matrix4(),handle=V();
 function pointTool(x,y,z){
  pose.lookAt(handle.set(x,y,z),wand.position,wand.up);
  wand.quaternion.setFromRotationMatrix(pose)
 }
 function sprayCare(s){
  const {depth,force,y,z,method}=s,grease=method==='grease',wipe=s.gun===5;
  wand.scale.setScalar(smooth(0,.5,force));
  const reach=(wipe?.042:grease?.015:.23)+.24*(1-force);
  wand.position.set(depth+reach,y+reach*.55,z-reach*.8);
  pointTool(depth+reach+.5,y+reach*.55+.275,z-reach*.8-.4);
  if(wipe){
   pad.rotation.set(.35*sin(garageFxTime*6),.48,.6);
   // 用布擦乾輻條頭。金屬保護膜只顯示局部反光。
   if(method==='dry')return;
   for(let j=0;j<12;j++)put(depth+.02,y+.024*cos(j*5),z+.021*sin(j*3),.018,force*.42,5);
   return
  }
  for(let j=0;j<86;j++){
   const t=(garageFxTime*2.7+j*.618034)%1;
   put(mix(wand.position.x,depth,t),mix(wand.position.y,y,t)+.046*t*(1-t),
    mix(wand.position.z,z,t),grease?.021:.012,force*.82,4)
  }
  for(let j=0;j<20;j++){
   const t=(garageFxTime*1.55+j*.382)%1,w=.025*sin(j*7.8);
   put(depth+.012+t*.02,y+w*cos(j)-(grease?0:.062)*t*t,z+w*sin(j),.017,.76*force*(1-t),4)
  }
 }
 let n,owner=null,rideTime=0;
 const trails=[exhaustTrail(put),exhaustTrail(put)];
 function put(x,y,z,size,opacity,kind){
  pos.setXYZ(n,x,y,z);attr.setXYZ(n++,size,opacity,kind)
 }
 function exhaust(m,t,drive){
  cloud.rotation.y=0;
  const next=drive?p:m;
  m.frame.updateWorldMatrix(true,false);
  for(let i=0;i<m.vents.length;i++)trails[i](m,m.vents[i],t,next!==owner,drive);
  owner=next
 }
 function blowAir(s){
  const {depth,z,y,slant,force,passTime,passSeconds}=s;
  const pull=1-force,dx=.24+.12*pull,dy=.12+.09*pull,dz=-.21*slant;
  wand.scale.setScalar(smooth(0,.32,force));
  wand.position.set(depth+dx,y+dy,z+dz);
  pointTool(depth+2*dx,y+2*dy,z+2*dz);
  airHose.follow(wand,garageFxTime);
  // 氣流不可見。僅繪出已從濕表面脫離的水珠，飛行中不再跟著槍口移動。
  for(const drop of s.drops){
   const age=(passTime-drop.t)*passSeconds;
   if(age<0)break;
   if(age>=drop.life)continue;
   const height=drop.y+drop.vy*age-4.905*age*age;
   if(height<.012)continue;
   const time=age/(1+age*3.6);
   put(drop.x+drop.vx*time,height,drop.z+drop.vz*time,drop.r,
    .9*force*(1-smooth(.46,1,age/drop.life)),1.66)
  }
 }
 function sprayWater(){
  const {z,y:target,tipZ,tipY,gun,force,end}=washBay.spray;
  const high=gun===0,foam=gun===1,depth=end?.79:.14;
  const lift=1-force;
  wand.scale.setScalar(smooth(0,.33,force)*(.65+force*.35)*(high?.76:1));
  wand.scale.z*=foam?.8:1;
  wand.position.set(depth+(high?.87:.69)+.24*lift,tipY+.29+.22*lift,tipZ-.34-.13*lift);
  pointTool(depth+1.78,tipY+.81+.22*lift,tipZ-.91-.13*lift);
  for(let j=0;j<660;j++){
   const age=(garageFxTime*(foam?1.85:3.5)+j*.618034)%1;
   const spread=sin(j*13.15),side=cos(j*2.46),hit=z+(high?.33:.21)*spread;
   const x=depth+.10*side,y=max(.02,target+(high&&j<420?.13:.32)*sin(j*1.87+garageFxTime*2.2));
   if(j<420){
    // 高壓槍從稍遠處以寬扇面帶走泡沫。
    const height=y;
    put(mix(wand.position.x,x,age),mix(wand.position.y,height,age)+.16*age*(1-age),
     mix(wand.position.z,hit,age),foam?.024+.028*age:.014+.012*age,force*(.25+.5*age),foam?2:1)
   }else{
    const dirt=high&&j%10<washBay.spray.mud*6;
    const suds=foam||high&&j%3===0;
    const fall=suds?1.1:dirt?2.5:1.8;
    const drop=y+age*(.21+.42*side)-fall*age*age;
    put(x+age*.37*side,max(.015,drop),
     hit+age*.32*spread,suds?.039:dirt?.026:.008+.012*age,force*(1-age)*.76,dirt?3:suds?2:1.35)
   }
  }
 }
 function show(scene,cam){
  if(cloud.parent!==scene)scene.add(cloud);
  geometry.setDrawRange(0,n);pos.needsUpdate=attr.needsUpdate=true;
  scale.value=renderer.domElement.height*.5*cam.projectionMatrix.elements[5];
  cloud.visible=true
 }
 function clear(){cloud.visible=wand.visible=lowHose.hose.visible=jet.stream.visible=airHose.hose.visible=false;owner=null}
 return {cloud,wand,clear,draw(m){
  wand.visible=washBay.active&&washBay.spray.force>0;
  n=0;lowHose.hose.visible=jet.stream.visible=airHose.hose.visible=false;
  if(washBay.active){
   owner=null;
   if(wand.visible){
    const s=washBay.spray;
    mount.rotation.y=cloud.rotation.y=-s.angle;
    pistol.visible=airHose.hose.visible=s.gun===3;
    lance.visible=s.gun<2;bottle.visible=s.gun===1;lowTip.visible=lowHose.hose.visible=s.gun===2;
    injector.visible=s.gun===4&&s.method==='grease';
    can.visible=s.gun===4&&!injector.visible;pad.visible=s.gun===5;
    if(s.gun===2){jet.draw(s,garageFxTime);lowHose.follow(wand,garageFxTime)}
    else if(s.gun===3)blowAir(s);else if(s.gun<2)sprayWater();else sprayCare(s)
   }
  }
  else exhaust(m,garageFxTime,null);
  show(garage,studio)
 },ride(h,drive){
  if(firstView||p.stalled||p.cranking||p.recovery||p.fall||p.backTime){clear();return}
  n=0;rideTime+=h;
  exhaust(model,rideTime,drive);show(world,camera)
 }}
})();
function endWash(){
 if(!washBay.active)return;
 washBay.reset();lastChoice=-1
}
// 純色遮幕蓋滿時才更換場景，保留洗車離場與車輪位置同步的淡出。
async function garageFade(swap,covered=false){
 const screen=$('bayCurtain'),menu=$('menu');
 const animate=screen.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(menu.inert&&!covered)return;
 menu.inert=true;
 async function fade(from,to,ms,easing){
  const fx=screen.animate([{opacity:from},{opacity:to}],{duration:ms,easing,fill:'both'});
  try{await fx.finished;screen.style.opacity=to}finally{fx.cancel()}
 }
 try{
  if(animate&&!covered)await fade(0,1,280,'ease-in-out');
  swap();
  if(animate){
   screen.style.opacity=1;
   // 給 WebGL 一幀建立新場景，避免首次進入時穿插舊車庫畫面。
   await new Promise(resolve=>requestAnimationFrame(resolve));
   await fade(1,0,510,'ease-out')
  }
 }finally{
  screen.style.opacity=0;menu.inert=false
 }
}
function beginWash(guided=false){
 leaveGaragePreview();
 if(cockpitView)inspectBars();
 washBay.start(guided);washBay.step(0);displayGarage(0)
}
$('wash').onclick=()=>{
 if(mode==='garage'&&!washBay.active&&!wardrobe.active){
  const guided=$('introGuide').dataset.task==='wash';
  garageFade(()=>beginWash(guided))
 }
};
function garageFxStep(h,time){
 if(document.hidden||!$('modal').hidden)return false;
 garageFxTime+=h;
 if(washBay.active)return washBay.step(h);
 // 全車預覽以每秒至多 20 幀更新背景怠速特效。操作和車庫展演仍按原畫格繪製。
 if(cockpitView||time<nextGarageFx)return false;
 nextGarageFx=time+50;
 return true
}
