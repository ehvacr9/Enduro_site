// Only a few narrow openings can be lit at once. World-space anchors follow
// the actual trail, not the camera. Cross-fade at the ends of each opening.
function shaftField(parent){
 const count=handheld?3:4,sites=[],slots=Array.from({length:count},()=>({site:null,fade:0}));
 const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(count*12),3);
 const shapes=new T.BufferAttribute(new Float32Array(count*12),3),indices=[];
 for(let i=0;i<count;i++){
  const b=4*i;indices.push(b,b+1,b+2,b+1,b+3,b+2)
 }
 geometry.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('shape',shapes.setUsage(T.DynamicDrawUsage));geometry.setIndex(indices);
 const material=new T.ShaderMaterial({
  uniforms:forestLight.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`attribute vec3 shape;varying vec3 beam;
   void main(){beam=shape;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sunColor;varying vec3 beam;
   void main(){
    float spread=1.-smoothstep(.08,1.,abs(beam.x));
    float taper=smoothstep(.0,.26,beam.y)*(1.-smoothstep(.62,1.,beam.y));
    float slits=.63+.27*sin(beam.x*11.+1.3)+.1*sin(beam.x*29.);
    gl_FragColor=vec4(sunColor,beam.z*spread*slits*taper);
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.layers.set(1);parent.add(mesh);
 const prev=V(Infinity,0,0),side=V(),end=V(),ray=V();
 let tick=0;
 function prepare(){
  for(const track of tracks){
   if(track.id>=31)continue;
   for(let s=track.from+9;s<track.to-5;s+=9+4*abs(sin(s*7))){
    if(trailCover(s)<.18||glassLane(s)>.5)continue;
    const [x,z]=offset(at(s),sin(s*8.13)*1.75);
    if(nearby(forestGrid,x,z).some(t=>!t.wall&&(t.x-x)**2+(t.z-z)**2<1))continue;
    sites.push({base:V(x,getHeight(x,z)-.36,z),height:6+2*sin(s*7),width:.9+.5*cos(s*5),weight:0})
   }
  }
 }
 function update(dt,eye){
  mesh.visible=false;
  if(wx.rain||wx.night||!sites.length)return;
  const sun=forestLight.sun,teleport=prev.distanceToSquared(eye)>50*50;
  tick-=dt;
  if(tick<=0||teleport||prev.distanceToSquared(eye)>3.24){
   tick=.14;prev.copy(eye);
   for(const site of sites){
    const d=site.base.distanceToSquared(eye);
    site.weight=d<37*37?smooth(9,105,d)*(1-smooth(315,1369,d)):0;
    site.busy=false
   }
   for(const o of slots){
    if(teleport||!o.site?.weight&&o.fade<.01){o.site=null;o.fade=0}
    if(o.site)o.site.busy=true
   }
   for(const o of slots)if(!o.site){
    let best=0;
    for(const site of sites)if(!site.busy&&site.weight>best){o.site=site;best=site.weight}
    if(o.site)o.site.busy=true
   }
  }
  let n=0;
  for(const o of slots){
   const a=o.site;if(!a)continue;
   o.fade=approach(o.fade,a.weight,5,dt);
   const strength=o.fade*smooth(2.2,6,a.base.distanceTo(eye));
   if(strength<.002)continue;
   ray.subVectors(a.base,eye).normalize();side.crossVectors(ray,sun);
   if(side.lengthSq()<.008)continue;
   side.normalize();end.copy(a.base).addScaledVector(sun,min(14,a.height/sun.y));
   const alpha=strength*(wx.sunset?.22:.135)*(.55+.45*max(0,ray.dot(sun)));
   for(let i=0;i<4;i++){
    const q=i>1?end:a.base,sign=(i&1)?1:-1,r=sign*a.width*(i>1?.49:1.31);
    positions.setXYZ(n,q.x+r*side.x,q.y+r*side.y,q.z+r*side.z);
    shapes.setXYZ(n++,sign,i>1?1:0,alpha)
   }
  }
  if(n){positions.needsUpdate=shapes.needsUpdate=true;geometry.setDrawRange(0,n*1.5);mesh.visible=true}
 }
 return {prepare,update}
}
