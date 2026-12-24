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
 const wand=group(garage),lance=group(wand);
 rod(lance,0x282e33,[0,0,0],[0,0,.13],.027,.046,14);
 rod(lance,0xf8732d,[0,0,.089],[0,0,.115],.046,.047,14);
 rod(lance,steel,[0,0,.13],[0,0,.92],.018,.018,12);
 box(lance,0x223038,0,0,.96,.095,.11,.32);
 box(lance,0xf87828,0,.028,.96,.1,.048,.24);
 rod(lance,0x20272c,[0,0,1.03],[0,-.22,1.08],.055,.042);
 rod(lance,0xf87828,[0,-.035,.94],[0,-.11,.96],.013);
 for(let j=0;j<9;j++){
  const hose=t=>[.026*t,-.22-.34*t+.013*t*t,1.08+.058*t*t];
  rod(lance,0x252935,hose(j),hose(j+1),.019,.019,7)
 }
 rod(lance,0x20272c,[0,0,.34],[0,0,.58],.038,.035,12);
 bake(lance);wand.visible=false;
 const bottle=group(wand);
 rod(bottle,0x299b78,[0,0,.19],[0,-.08,.19],.05,.045,12);
 rod(bottle,0xe8fff9,[0,-.08,.19],[0,-.13,.19],.05,.1,16);
 rod(bottle,0xe8fff9,[0,-.13,.19],[0,-.34,.19],.1,.1,16);
 rod(bottle,0x299b78,[0,-.18,.19],[0,-.26,.19],.102,.102,16);
 bake(bottle);
 const cans=[0xe38326,0x18897f].map((color,i)=>{
  const can=group(wand),z=i?.045:.20;
  rod(can,i?steel:0xe53820,[0,0,0],[0,0,z],i?.016:.006);
  box(can,0x272f35,0,0,z,.047,.044,.05);
  rod(can,steel,[0,-.02,z],[0,-.05,z],.04,.064,18);
  rod(can,color,[0,-.05,z],[0,-.285,z],.065,.065,20);
  for(const y of [-.057,-.23,-.28])rod(can,0xdee4db,[0,y,z],[0,y-.012,z],.067,.067,20);
  rod(can,0x283538,[0,-.105,z],[0,-.185,z],.066,.066,20);
  bake(can);return can
 });
 function sprayCare(s){
  const {gun,depth,force,hit,tipY,tipZ,y,z}=s,oil=gun===3;
  const reach=oil?.36:.53,lift=.17+.17*(1-force);
  wand.scale.setScalar(smooth(0,.38,force));
  wand.position.set(depth+reach,tipY+lift,tipZ-.31);
  wand.lookAt(depth+reach*2,tipY+lift*2,tipZ-.62);
  // 細管集中出油，防鏽噴頭則呈錐形散開，命中時在表面凝成油珠。
  const count=oil?96:224;
  for(let j=0;j<count;j++){
   const t=(garageFxTime*(oil?2.7:3.6)+j*.618034)%1;
   const w=(oil?.013:.092)*t*sin(j*31.6),a=j*2.4;
   put(mix(wand.position.x,depth,t),mix(wand.position.y,y,t)+w*cos(a)+(oil?.09:0)*t*(1-t),
    mix(wand.position.z,z,t)+w*sin(a),oil?.013:.018+.058*t,
    force*(oil?.82:.24*(1-t*.78)),oil?4:5)
  }
  if(hit<0)return;
  for(let j=0;j<36;j++){
   const t=(garageFxTime*1.55+j*.382)%1,w=(oil?.038:.082)*sin(j*7.8);
   put(depth+.03+t*.04,y+w*cos(j)-(oil?.13:.03)*t*t,z+w*sin(j),
    oil?.018:.041,.76*force*(1-t),oil?4:5)
  }
 }
 let n,owner=null,rideTime=0;
 const trails=[exhaustTrail(put),exhaustTrail(put)];
 function put(x,y,z,size,opacity,kind){
  pos.setXYZ(n,x,y,z);attr.setXYZ(n++,size,opacity,kind)
 }
 function exhaust(m,t,drive){
  const next=drive?p:m;
  m.frame.updateWorldMatrix(true,false);
  for(let i=0;i<m.vents.length;i++)trails[i](m,m.vents[i],t,next!==owner,drive);
  owner=next
 }
 function sprayWater(){
  const {z,y:target,tipZ,tipY,gun,force,end}=washBay.spray;
  const foam=gun===1,dry=gun===2,depth=end?.79:.14;
  const lift=1-force;
  wand.scale.setScalar(smooth(0,.33,force)*(.65+force*.35));wand.scale.z*=dry?.48:foam?.8:1;
  wand.position.set(depth+.83+.24*lift,tipY+.41+.22*lift,tipZ-.44-.13*lift);
  wand.lookAt(depth+1.92,tipY+.93+.22*lift,tipZ-1.01-.13*lift);
  for(let j=0;j<660;j++){
   const age=(garageFxTime*(dry?3.8:foam?1.85:3.5)+j*.618034)%1;
   const spread=sin(j*13.15),side=cos(j*2.46),hit=z+.21*spread;
   const x=depth+.10*side,y=max(.02,target+.32*sin(j*1.87+garageFxTime*2.2));
   if(j<420){
    // 扇形水柱收束到車身，靠近前後輪時瞄準較低的輪胎。
    const height=y;
    put(mix(wand.position.x,x,age),mix(wand.position.y,height,age)+(dry?0:.16)*age*(1-age),
     mix(wand.position.z,hit,age),foam?.024+.028*age:dry?.013:.011+.012*age,force*(dry?.115*age:.25+.5*age),foam?2:1)
   }else{
    const dirt=!gun&&j%10<washBay.spray.mud*6;
    const suds=foam||!gun&&washBay.spray.soap>.05&&j%4===0;
    const fall=dry?.51:suds?1.1:dirt?2.5:1.8;
    const drop=y+age*(.21+.42*side)-fall*age*age;
    put(x+age*(dry?.92:.37)*side,max(.015,drop),
     hit+age*(dry?-.82:.32*spread),suds?.039:dirt?.026:.008+.012*age,force*(1-age)*.76,dirt?3:suds?2:1.35)
   }
  }
 }
 function show(scene,cam){
  if(cloud.parent!==scene)scene.add(cloud);
  geometry.setDrawRange(0,n);pos.needsUpdate=attr.needsUpdate=true;
  scale.value=renderer.domElement.height*.5*cam.projectionMatrix.elements[5];
  cloud.visible=true
 }
 function clear(){cloud.visible=wand.visible=false;owner=null}
 return {cloud,wand,clear,draw(m){
  wand.visible=washBay.active&&washBay.spray.force>0;
  n=0;
  if(washBay.active){
   owner=null;
   if(wand.visible){
    const s=washBay.spray;
    lance.visible=s.gun<3;bottle.visible=s.gun===1;
    cans[0].visible=s.gun===3;cans[1].visible=s.gun===4;
    if(s.gun<3)sprayWater();else sprayCare(s)
   }
  }
  else exhaust(m,garageFxTime,null);
  show(garage,studio)
 },ride(h,drive){
  if(firstView||p.stalled||p.recovery||p.fall||p.backTime){clear();return}
  n=0;rideTime+=h;
  exhaust(model,rideTime,drive);show(world,camera)
 }}
})();
function endWash(){
 if(!washBay.active)return;
 washBay.reset();lastChoice=-1
}
$('wash').onclick=()=>{
 if(washBay.active)return;
 leaveGaragePreview();
 if(cockpitView)inspectBars();
 washBay.start()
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
