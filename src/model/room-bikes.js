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
  return {geometry,material,matrix,instances:o.isInstancedMesh?o.clone(false):null}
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
  if(p.instances||m.map||m.transparent||m.alphaMap||m.isShaderMaterial||m.wireframe||!m.color){
   keep.push(p);continue
  }
  merge.push(p);count+=g.attributes.position.count;length+=g.index?.count??g.attributes.position.count
 }
 const pos=new Int16Array(count*3),rgb=new Uint8Array(count*3);
 const indices=count>65535?new Uint32Array(length):new Uint16Array(length);
 const v=V(),tint=new T.Color();
 let n=0,k=0;
 for(const {geometry:g,material,matrix} of merge){
  const {position,color}=g.attributes,base=n;
  for(let j=0;j<position.count;j++,n++){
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
 g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingSphere();
 for(const p of keep)p.matrix.setPosition(v.setFromMatrixPosition(p.matrix).sub(origin));
 return {g,keep}
}
function* prepareMotorcycles(){
 for(const m of models){
  const data=m.roomBike;
  if(data.ready)continue;
  const origins=[V(),data.axis,data.front,data.back];
  for(let i=0;i<4;i++){
   data.groups[i]=packMotorcycle(data.groups[i],origins[i]);yield
  }
  data.ready=true
 }
}
// Use the actual start camera and lights, while the loading screen is up.
// Keep the entire set within a few pixels. This uploads decals, wheel buffers
// and the joint shader once without a second scene or a second full-size pass.
function warmRoomModels(){
 const parent=group(world),bikes=[],outfit=closeRider(unpackOutfit(wardrobe.outfit()));
 parent.scale.setScalar(.002);
 camera.getWorldDirection(parent.position).multiplyScalar(4).add(camera.position);
 parent.add(outfit.root);
 for(let i=0;i<models.length;i++){
  const bike=nearMotorcycle(i);
  bikes.push(bike);parent.add(bike.root)
 }
 parent.updateMatrixWorld(true);
 return ()=>{
  parent.removeFromParent();outfit.dispose();
  for(const bike of bikes)bike.dispose()
 }
}

// Keep at most one detached set of wheel / decal nodes per model. The geometry
// belongs to the showroom, only instanced attributes belong to this copy.
const spareMotorcycles=new Map();
function clearMotorcycles(){
 for(const bike of spareMotorcycles.values())bike.release();
 spareMotorcycles.clear()
}
function nearMotorcycle(index){
 const spare=spareMotorcycles.get(index);
 if(spare){spareMotorcycles.delete(index);return spare}
 const m=models[index],data=m.roomBike,root=new T.Group(),instanced=[];
 const steer=group(root),front=group(steer),rear=group(root);
 steer.position.copy(data.axis);front.position.subVectors(data.front,data.axis);rear.position.copy(data.back);
 for(const [i,parent] of [root,steer,front,rear].entries()){
  const {g,keep}=data.groups[i];
  mesh(parent,g,solid).scale.setScalar(32767/12000);
  for(const {geometry,material,matrix,instances} of keep){
   const o=instances?instances.clone(false):new T.Mesh(geometry,material);
   if(instances)instanced.push(o);
   o.matrixAutoUpdate=false;o.matrix.copy(matrix);parent.add(o)
  }
 }
 function move(r){
  steer.rotation.y=-.39*r.yaw;
  front.rotation.x=-r.wheel*.34/m.frontR;rear.rotation.x=-r.wheel*.34/m.rearR
 }
 function release(){for(const o of instanced)o.dispose()}
 function dispose(){
  root.removeFromParent();
  if(spareMotorcycles.has(index))release();
  else spareMotorcycles.set(index,bike)
 }
 const bike={index,root,move,dispose,release,steer,grips:data.grips,feet:data.feet};
 return bike
}
