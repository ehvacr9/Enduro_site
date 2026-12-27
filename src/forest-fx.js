// Camera-local pooled atmosphere and tire effects.
const forestFx=(()=>{
 const group=new T.Group(),beams=shaftField(group),limit=handheld?96:168;
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(3*limit),3);
 const info=new T.BufferAttribute(new Float32Array(4*limit),4);
 g.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));g.setAttribute('state',info.setUsage(T.DynamicDrawUsage));
 const material=new T.ShaderMaterial({
  uniforms:{...forestLight.uniforms,pixelSpan:{value:500},lightLevel:{value:1}},
  transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 state;uniform float pixelSpan;
   uniform vec3 sunColor,forestSun;uniform float lightLevel;
   varying vec4 ink;varying vec3 shape;
   void main(){
    vec4 mv=viewMatrix*vec4(position,1.);
    float dist=-mv.z;
    float back=max(0.,dot(normalize(position-cameraPosition),forestSun));
    float k=state.x,t=state.y;
    vec3 tint=k<.5?vec3(.93,.76,.47)+sunColor*back*back:
     k<1.5?vec3(.49,.245,.042):k<2.5?vec3(.62,.75,.72):k<3.5?vec3(.145,.066,.021):vec3(.67,.435,.24);
    float alpha=smoothstep(.0,.13,t)*(1.-smoothstep(.47,1.,t))*smoothstep(.58,2.1,dist)*(1.-smoothstep(14.,30.,dist));
    ink=vec4(tint*lightLevel,alpha*(k<.5?.19+.59*back:k>3.5?.24:.82));
    shape=vec3(k,cos(state.w),sin(state.w));
    gl_PointSize=clamp(pixelSpan*state.z/max(.5,dist),1.,25.);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`varying vec4 ink;varying vec3 shape;
   void main(){
    vec2 q=2.*gl_PointCoord-1.;
    float k=shape.x;
    if(k>.5&&k<1.5)q=vec2(dot(q,shape.yz),dot(q,vec2(-shape.z,shape.y))*(1.8+abs(shape.z)));
    if(k>1.5&&k<2.5)q.x*=1.7;
    gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(k<.5||k>3.5?.0:.42,1.,dot(q,q))));
    #include <colorspace_fragment>
   }`
 });
 const flecks=new T.Points(g,material);flecks.frustumCulled=false;flecks.layers.set(1);group.add(flecks);
 group.visible=false;world.add(group);
 const pool=Array.from({length:limit},()=>({life:0})),prev=V(Infinity,0,0);
 let cursor=0,ambient=0,source=0,state=891517,credit=0;
 // Separate random sequence. Neither the physical trail nor spray simulation
 // depends on how many frames were rendered or how many peers were nearby.
 function rnd(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 function emit(kind,x,y,z,dx,dy,dz,life,size){
  const a=pool[cursor];cursor=(cursor+1)%limit;
  a.x=x;a.y=y;a.z=z;a.dx=dx;a.dy=dy;a.dz=dz;
  a.full=a.life=life;a.kind=kind;a.size=size;a.roll=rnd()*TAU
 }
 // Fixed emission budget, served round-robin. Avoid rebuilding road samples
 // for every network actor or emitting dust on the car park asphalt.
 function roost(dt,eye){
  const peers=publicRoom.actors,n=peers.length;
  if(!publicRoom.active||!n)return;
  credit=min(3,credit+dt*(handheld?52:86));
  for(let i=0;i<min(n,8)&&credit>=1;i++){
   const r=peers[source++%n],speed=abs(r.speed);
   if(!r.rig?.root.visible||speed<1.8)continue;
   const d=(eye.x-r.x)**2+(eye.z-r.z)**2;
   if(d>26*26||rnd()>(1-smooth(49,676,d))*min(1,speed*.097))continue;
   const {fx,fz}=r.point,x=r.x-.72*fx,z=r.z-.72*fz,near=nearest(x,z,true);
   if(near.dist>3||roadID(near.s)>=31||near.s<marks[3]||near.s>marks[118]&&near.s<total)continue;
   const depth=puddle(near.s,near.d),water=depth>.014,wet=water||wx.mire>.1;
   const side=(rnd()-.5)*(water?5:1.8),kick=min(speed*.35,3);
   emit(water?2:wet?3:4,x,getHeight(x,z)+.12+depth,z,-fz*side-fx*kick,
    wet?1.2+rnd()*1.9:.49+rnd()*.65,fx*side-fz*kick,wet?.48:.65,wet?.042+rnd()*.038:.16);
   credit--
  }
 }
 function reset(){
  group.visible=false;prev.x=Infinity;ambient=credit=0;
  for(const a of pool)a.life=0
 }
 function frame(h,cam,height=0){
  if(height>33){if(group.visible)reset();return}
  const eye=cam.position,dt=min(.06,h);
  if(eye.distanceToSquared(prev)>900)reset();
  prev.copy(eye);group.visible=true;
  beams.update(dt,eye);
  if(!wx.night){
   ambient+=dt*(wx.rain?1.9:wx.sunset?15:10);
   while(ambient>=1){
    ambient--;
    const x=eye.x+22*rnd()-11,z=eye.z+22*rnd()-11;
    const trees=nearby(forestGrid,x,z);
    if(!trees.length||trees[0].wall)continue;
    const leaf=wx.rain||rnd()<.13;
    emit(leaf?1:0,x,getHeight(x,z)+.6+rnd()*3,z,.19+rnd()*.4,leaf?-.89:.046,.21,leaf?2.13:2.85,leaf?.094:.019)
   }
  }
  roost(dt,eye);
  let count=0;
  for(const a of pool){
   if(a.life<=0||(a.life-=dt)<=0)continue;
   const t=1-a.life/a.full,k=a.kind;
   a.roll+=dt*(k===1?5:1.7);
   if(k===2||k===3)a.dy-=dt*9.81;
   a.x+=dt*(a.dx+(k<2?.33*sin(a.roll):0));a.y+=dt*a.dy;a.z+=dt*a.dz;
   pos.setXYZ(count,a.x,a.y,a.z);
   info.setXYZW(count++,k,t,k===4?a.size*(1+2*t):a.size,a.roll)
  }
  flecks.visible=!!count;
  if(count){
   material.uniforms.pixelSpan.value=renderer.domElement.height*.5*cam.projectionMatrix.elements[5];
   material.uniforms.lightLevel.value=wx.night?.09:1-.38*wx.rain;
   pos.needsUpdate=info.needsUpdate=true;g.setDrawRange(0,count)
  }
  if(cam===airCam)group.updateMatrixWorld()
 }
 return {group,frame,reset,prepare:beams.prepare}
})();
