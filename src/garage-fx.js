// 車庫與騎乘共用一個粒子批次，換車、洗車或轉場時捨棄上一段尾氣。
const washPass={value:-1},washSteps=['預沖水','覆蓋泡沫','沖水洗淨','吹乾'],washDuration=3.2;
let washClock=-1,garageFxTime=0,nextGarageFx=0;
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
    float alpha=tint.y<.5?soft*soft:1.-smoothstep(.27,1.,r);
    gl_FragColor=vec4(c,tint.x*alpha);
   }`
 });
 const cloud=new T.Points(geometry,material);
 cloud.frustumCulled=false;cloud.visible=false;cloud.renderOrder=8;garage.add(cloud);
 // 水槍與風槍都朝著這一幀的車身碰撞點。
 const wand=group(garage);
 rod(wand,0x282e33,[0,0,0],[0,0,.13],.027,.046,14);
 rod(wand,0xf8732d,[0,0,.089],[0,0,.115],.046,.047,14);
 rod(wand,steel,[0,0,.13],[0,0,.92],.018,.018,12);
 box(wand,0x223038,0,0,.96,.095,.11,.32);
 box(wand,0xf87828,0,.028,.96,.1,.048,.24);
 rod(wand,0x20272c,[0,0,1.03],[0,-.22,1.08],.055,.042);
 rod(wand,0xf87828,[0,-.035,.94],[0,-.11,.96],.013);
 for(let j=0;j<9;j++){
  const hose=t=>[.026*t,-.22-.34*t+.013*t*t,1.08+.058*t*t];
  rod(wand,0x252935,hose(j),hose(j+1),.019,.019,7)
 }
 rod(wand,0x20272c,[0,0,.34],[0,0,.58],.038,.035,12);
 bake(wand);wand.visible=false;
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
 function sprayWater(t){
  const phase=floor(t),u=t-phase,foam=phase===1,dry=phase===3;
  const {z,y:target,manual}=washBay.spray;
  const source=1,amp=manual?1:smooth(0,.065,u)*(1-smooth(.94,1,u));
  wand.position.set(1.03,target+.45,z-.48);
  wand.lookAt(2.12,target+.97,z-1.05);
  for(let j=0;j<660;j++){
   const age=(garageFxTime*(dry?3.8:foam?1.85:3.5)+j*.618034)%1;
   const spread=sin(j*13.15),side=cos(j*2.46),hit=z+.21*spread;
   const x=source*(.155+.10*side),y=max(.02,target+.29*sin(j*1.87+.9*t));
   if(j<420&&!dry){
    // 扇形水柱收束到車身，靠近前後輪時瞄準較低的輪胎。
    const height=y;
    put(mix(wand.position.x,x,age),mix(wand.position.y,height,age)+.18*age*(1-age),
     mix(wand.position.z,hit,age),foam?.023+.023*age:.011+.012*age,amp*(.25+.5*age),foam?2:1)
   }else{
    const fall=dry?.51:1.8,drop=y+age*(.21+.42*side)-fall*age*age;
    put(x+age*source*(dry?.92:.37)*side,max(.015,drop),
     hit+age*(dry?-.82:.32*spread),foam?.039:.008+.012*age,amp*(1-age)*.76,foam?2:1.35)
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
  wand.visible=washClock>=0&&washBay.spraying;
  n=0;
  if(washClock>=0){owner=null;if(washBay.spraying)sprayWater(washPass.value)}
  else exhaust(m,garageFxTime,null);
  show(garage,studio)
 },ride(h,drive){
  if(firstView||p.stalled||p.recovery||p.fall||p.backTime){clear();return}
  n=0;rideTime+=h;
  exhaust(model,rideTime,drive);show(world,camera)
 }}
})();
function washLabel(phase){
 const el=$('wash'),active=phase>=0;
 const label=active?washSteps[phase]+' · 停止':'去洗車';
 el.querySelector('span').textContent=label;
 el.title=active?label+' · 按一下停止':label;
 el.setAttribute('aria-label',el.title);el.setAttribute('aria-pressed',String(active))
}
function endWash(complete=false){
 if(washClock<0)return;
 if(complete){coats[selected]=0;record.coat=0;dirtAmount.value=0}
 washBay.reset();washPass.value=washClock=-1;washLabel(-1);lastChoice=-1
}
$('wash').onclick=()=>{
 if(washClock>=0){endWash();return}
 leaveGaragePreview();
 if(cockpitView)inspectBars();
 spin=0;washClock=washPass.value=0;washBay.start();washLabel(0);lastChoice=-1
};
function garageFxStep(h,time){
 if(document.hidden||!$('modal').hidden)return false;
 garageFxTime+=h;
 if(washClock>=0){
  washBay.step(h);
  return true
 }
 // 全車預覽以每秒至多 20 幀更新背景怠速特效。操作和車庫展演仍按原畫格繪製。
 if(cockpitView||time<nextGarageFx)return false;
 nextGarageFx=time+50;
 return true
}
