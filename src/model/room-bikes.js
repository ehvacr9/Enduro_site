// Capture the showroom bike in neutral pose before a rider, mud or first-person
// controls are added. No visitor gets another user's number plate or live display.
function captureMotorcycle(m){
 const frame=[],fork=[],front=[],rear=[];
 const {mirrors,tex,display}=m.instruments;
 function capturePanel(o,matrix){
  let {geometry,material}=o;
  // Local first-person mirrors later sample rearBuffer. A nearby bike of the
  // same model is itself drawn into that target, so isolate both UVs and map.
  if(mirrors.some(x=>x.glass===o||x.matl===material)){
   geometry=geometry.clone();material=material.clone();material.map=studioGlass()
  }else if(material.map&&(material.map===tex||material.map===display)){
   const src=material.map.image,face=canvas(192,max(1,round(192*src.height/src.width)));
   face.getContext('2d').drawImage(src,0,0,face.width,face.height);
   material=material.clone();material.map=texture(face)
  }
  const kind=showroom.family(o,material);
  return {geometry,material,matrix,kind,instances:o.isInstancedMesh?o.clone(false):null}
 }
 function visit(o,parent,list){
  if(!o.visible)return;
  if(o===m.steer||o===m.front)list=fork;
  if(o===m.fw)list=front;
  if(o===m.bw)list=rear;
  if(o.matrixAutoUpdate)o.updateMatrix();
  const matrix=new T.Matrix4().multiplyMatrices(parent,o.matrix);
  if(o.isMesh&&(!m.tail?.plate||o.material.map!==m.tail.plate)){
   list.push(capturePanel(o,matrix))
  }
  for(const c of o.children)visit(c,matrix,list)
 }
 const identity=new T.Matrix4();
 for(const child of m.lean.children)visit(child,identity,frame);
 // Capture per-model contact points before the local rider changes the controls.
 const grips=m.instruments.grips.map(g=>g.anchor.position.clone());
 const boot=new T.Object3D();
 const feet=[0,1].map(j=>[0,1].map(cover=>{
  const point=bootPivot(m,j,boot,{cover,rear:cover,stand:0,aim:0,slide:0});
  return {point,rotation:boot.quaternion.clone()}
 }));
 return {grips,feet,groups:[frame,fork,front,rear],axis:m.steer.position.clone(),front:m.front.position.clone(),back:m.back.position.clone()}
}

// Merge solid panels by rigid joint. Preserve every triangle and original decals.
// Position quantization is below 0.1 mm. Each of the 19 models owns just one set.
function packMotorcycle(list,origin){
 const keep=[],merge=[];
 let count=0,length=0;
 for(const p of list){
  const {geometry:g,material:m}=p;
  if(p.instances||m.map||m.transparent||m.alphaMap||m.isShaderMaterial||m.wireframe||!m.color||p.kind==='tank'||p.kind==='vinyl'){
   p.material=showroom.trailPaint(m,p.kind,true);
   keep.push(p);continue
  }
  merge.push(p);count+=g.attributes.position.count;length+=g.index?.count??g.attributes.position.count
 }
 const pos=new Int16Array(count*3),rgb=new Uint8Array(count*3),tags=new Uint8Array(count);
 const indices=count>65535?new Uint32Array(length):new Uint16Array(length);
 // The low byte identifies tool marks and occlusion. The upper three bytes
 // carry the curved normal until the final welded buffer is available.
 const relief=new Uint32Array(count),basis=new T.Matrix3(),direction=V();
 const v=V(),tint=new T.Color();
 let n=0,k=0;
 for(const {geometry:g,material,matrix,kind} of merge){
  const {position,color,normal,studioTag}=g.attributes,base=n;
  basis.getNormalMatrix(matrix);
  // Untextured guards and fenders can share the frame draw. Keep the tank,
  // seat and printed panels intact for their material-specific UVs and seams.
  const mould=kind==='plastic';
  if(mould)tags.fill(64+round(31*material.roughness),base,base+position.count);
  else if(g.attributes.finishTag)tags.set(g.attributes.finishTag.array,base);
  for(let j=0;j<position.count;j++,n++){
   const cut=mould?machining.mould*16:studioTag?.array[j]||0;
   relief[n]=cut;
   if(normal&&(mould||studioTag)&&(cut>>4)!==machining.tread&&(cut>>4)!==machining.fastener){
    direction.fromBufferAttribute(normal,j).applyNormalMatrix(basis);
    relief[n]|=(round(direction.x*127)&255)<<8|(round(direction.y*127)&255)<<16|round(direction.z*127)<<24
   }
   v.fromBufferAttribute(position,j).applyMatrix4(matrix).sub(origin);
   const i=n*3;
   pos[i]=round(v.x*12000);pos[i+1]=round(v.y*12000);pos[i+2]=round(v.z*12000);
   if(material.vertexColors&&color)tint.fromBufferAttribute(color,j).multiply(material.color);
   else tint.copy(material.color);
   rgb[i]=round(255*clamp(tint.r));rgb[i+1]=round(255*clamp(tint.g));rgb[i+2]=round(255*clamp(tint.b))
  }
  if(g.index)for(const ix of g.index.array)indices[k++]=ix+base;
  else for(let j=base;j<n;j++)indices[k++]=j
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(pos,3,true));
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
 g.setAttribute('finishTag',new T.BufferAttribute(tags,1));
 g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingSphere();
 for(const p of keep)p.matrix.setPosition(v.setFromMatrixPosition(p.matrix).sub(origin));
 return {g,keep,relief}
}
// Weld by joint, position, colour, finish and machining. Don't split duplicate
// vertices just for the cap of a rod. metalNormal keeps the actual triangle
// normal wherever the curved normal diverges from the face at a hard edge.
function joinMotorcycle(groups){
 let count=0,faces=0;
 for(const {g} of groups){count+=g.attributes.position.count;faces+=g.index.count}
 const pos=new Int16Array(3*count),rgb=new Uint8Array(3*count),ids=new Uint8Array(count);
 const idx=new Uint32Array(faces),remap=new Uint32Array(count),tags=new Uint8Array(count);
 const relief=new Uint32Array(count);
 let n=0,k=0;
 for(let joint=0;joint<groups.length;joint++){
  const {g}=groups[joint],a=g.attributes.position.array,b=g.attributes.color.array;
  const bins=new Int32Array(1<<Math.ceil(Math.log2(max(2,a.length)))),mask=bins.length-1;
  for(let i=0;i<a.length;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2],r=b[i],green=b[i+1],blue=b[i+2];
   const stamp=groups[joint].relief[i/3];
   let slot=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^r^(green<<8)^(blue<<16)^(stamp&255))&mask;
   while(bins[slot]){
    const j=(bins[slot]-1)*3;
    if((relief[j/3]&255)!==(stamp&255)||tags[j/3]!==g.attributes.finishTag.array[i/3]){slot=(slot+1)&mask;continue}
    if(pos[j]===x&&pos[j+1]===y&&pos[j+2]===z&&rgb[j]===r&&rgb[j+1]===green&&rgb[j+2]===blue)break;
    slot=(slot+1)&mask
   }
   if(!bins[slot]){
    const j=n*3;
    pos[j]=x;pos[j+1]=y;pos[j+2]=z;rgb[j]=r;rgb[j+1]=green;rgb[j+2]=blue;
    relief[n]=stamp;tags[n]=g.attributes.finishTag.array[i/3];ids[n]=joint;bins[slot]=++n
   }
   remap[i/3]=bins[slot]-1
  }
  const index=g.index.array;
  for(let j=0;j<index.length;j++)idx[k++]=remap[index[j]];
  groups[joint].g=groups[joint].relief=null
 }
 const g=new T.BufferGeometry();
 const cuts=new Uint8Array(n),normals=new Int8Array(3*n);
 for(let i=0;i<n;i++){
  const r=relief[i];
  cuts[i]=r;normals[3*i]=r>>8;normals[3*i+1]=r>>16;normals[3*i+2]=r>>24
 }
 g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
 g.setAttribute('studioTag',new T.BufferAttribute(cuts,1));
 g.setAttribute('position',new T.BufferAttribute(pos.slice(0,3*n),3,true));
 g.setAttribute('color',new T.BufferAttribute(rgb.slice(0,3*n),3,true));
 g.setAttribute('bikeJoint',new T.BufferAttribute(ids.slice(0,n),1));
 g.setAttribute('finishTag',new T.BufferAttribute(tags.slice(0,n),1));
 g.setIndex(new T.BufferAttribute(n<=65535?new Uint16Array(idx):idx,1));
 g.boundingSphere=new T.Sphere(V(0,.78,0),1.8);
 return g
}
function motorcycleFinish(poses,index){
 const mat=solid.clone(),capacity=poses.length/48,center={value:models[index].shopCrank};
 mat.customProgramCacheKey=()=>'room-bike-'+capacity;
 mat.onBeforeCompile=s=>{
  showroom.packed(s,center);
  s.uniforms.turns={value:poses};
  const offset=capacity===1?'0':'gl_InstanceID*3';
  s.vertexShader='attribute float bikeJoint;uniform mat4 turns['+3*capacity+'];\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+
    'if(bikeJoint>0.5)objectNormal=mat3(turns['+offset+'+int(bikeJoint)-1])*objectNormal;')
   .replace('#include <begin_vertex>','vec3 transformed=position*(32767./12000.);\n'+
    'if(bikeJoint>0.5)transformed=(turns['+offset+'+int(bikeJoint)-1]*vec4(transformed,1.)).xyz;')
 };
 return mat
}
function* prepareMotorcycles(indices=bikes.keys()){
 for(const i of indices){
  const m=garageBike(i);
  const data=m.roomBike;
  if(data.ready)continue;
  const origins=[V(),data.axis,data.front,data.back];
  for(let i=0;i<4;i++){
   data.groups[i]=packMotorcycle(data.groups[i],origins[i]);yield
  }
  data.groups[0].g=joinMotorcycle(data.groups);
  data.ready=true;yield
 }
}
// Use the actual start camera and lights, while the loading screen is up.
// Keep the entire set within a few pixels. This uploads decals, wheel buffers
// and the joint shader once without a second scene or a second full-size pass.
function warmRoomModels(indices){
 const parent=group(world),warm=[],outfit=indices?null:closeRider(unpackOutfit(wardrobe.outfit()));
 parent.scale.setScalar(.002);
 camera.getWorldDirection(parent.position).multiplyScalar(4).add(camera.position);
 if(outfit)parent.add(outfit.root);
 for(const i of indices||models.keys()){
  const bike=nearMotorcycle(i);
  warm.push(bike);parent.add(bike.root)
 }
 parent.updateMatrixWorld(true);
 // Warm the instanced shader as well. The first real rendezvous should not
 // allocate a new program while the player is moving.
 if(renderer.capabilities.isWebGL2){
  for(const b of warm){
   const batch=motorBatches.get(b.index)||motorBatch(b);
   batch.add(b);
   for(const o of b.panels)o.visible=true
  }
 }
 return ()=>{
  for(const b of motorBatches.values())b.clear();
  parent.removeFromParent();outfit?.dispose();
  for(const bike of warm)bike.dispose()
 }
}

// Keep at most one detached set of wheel / decal nodes per model. The geometry
// belongs to the showroom, only instanced attributes belong to this copy.
const spareMotorcycles=new Map();
function clearMotorcycles(){
 for(const bike of spareMotorcycles.values())bike.release();
 spareMotorcycles.clear();
 for(const batch of motorBatches.values())batch.dispose();
 motorBatches.clear()
}
function nearMotorcycle(index){
 const spare=spareMotorcycles.get(index);
 if(spare){spareMotorcycles.delete(index);return spare}
 const m=models[index],data=m.roomBike,root=new T.Group(),instanced=[];
 const steer=group(root),front=group(steer),rear=group(root);
 steer.position.copy(data.axis);front.position.subVectors(data.front,data.axis);rear.position.copy(data.back);
 const poses=new Float32Array(48),rotor=new T.Matrix4();
 const frame=mesh(root,data.groups[0].g,motorcycleFinish(poses,index)),panels=[frame];
 frame.receiveShadow=true;
 // Let the opaque chassis populate depth before distant scenery. Decals,
 // instrument glass and other transparent surfaces keep their original order.
 frame.renderOrder=-1;
 steer.matrixAutoUpdate=front.matrixAutoUpdate=rear.matrixAutoUpdate=frame.matrixAutoUpdate=false;
 for(const [i,parent] of [root,steer,front,rear].entries()){
  const {keep}=data.groups[i];
  for(const {geometry,material,matrix,instances} of keep){
   const o=instances?instances.clone(false):new T.Mesh(geometry,material);
   if(instances){o.material=material;instanced.push(o)}
   else if(!material.transparent&&matrix.determinant()>0)panels.push(o);
   o.receiveShadow=!material.transparent;
   o.matrixAutoUpdate=false;o.matrix.copy(matrix);parent.add(o)
  }
 }
 function updateTurns(){
  steer.updateMatrix();front.updateMatrix();rear.updateMatrix();
  steer.matrix.toArray(poses,0);
  rotor.multiplyMatrices(steer.matrix,front.matrix).toArray(poses,16);
  rear.matrix.toArray(poses,32)
 }
 updateTurns();
 function move(r){
  steer.rotation.y=-.39*r.yaw;
  front.rotation.x=-r.wheel*.34/m.frontR;rear.rotation.x=-r.wheel*.34/m.rearR;
  updateTurns()
 }
 function release(){frame.material.dispose();for(const o of instanced)o.dispose()}
 function dispose(){
  root.removeFromParent();
  if(spareMotorcycles.has(index))release();
  else spareMotorcycles.set(index,bike)
 }
 const bike={index,root,panels,poses,move,dispose,release,steer,grips:data.grips,feet:data.feet};
 return bike
}
// Reuse opaque decal and frame batches for identical nearby models. The
// transparent glass, chain instances and overflow bikes retain their own nodes.
const motorBatches=new Map();
function motorBatch(bike){
 const capacity=8,poses=new Float32Array(48*capacity);
 const panels=bike.panels.map((o,i)=>{
  const m=new T.InstancedMesh(o.geometry,i?o.material:motorcycleFinish(poses,bike.index),capacity);
  m.renderOrder=o.renderOrder;
  m.receiveShadow=o.receiveShadow;
  m.visible=m.frustumCulled=m.matrixAutoUpdate=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(m);
  return m
 });
 let count=0;
 function add(b){
  if(count>=capacity)return;
  poses.set(b.poses,48*count);
  for(let i=0;i<panels.length;i++){
   const part=b.panels[i],m=panels[i];
   m.setMatrixAt(count,part.matrixWorld);m.count=count+1;
   m.visible=m.instanceMatrix.needsUpdate=true;
   part.visible=false
  }
  count++
 }
 function clear(){count=0;for(const m of panels)m.visible=false}
 function dispose(){
  for(const m of panels){m.removeFromParent();m.dispose()}
  panels[0].material.dispose()
 }
 const batch={add,clear,dispose,panels};
 motorBatches.set(bike.index,batch);return batch
}
