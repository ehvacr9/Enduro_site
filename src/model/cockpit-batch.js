// 玩家雙手、護具和車把都有許多獨立的活動零件。只合併不透明的同材質網格。
// 車庫仍用原件，騎乘時原節點繼續做動作，主畫面和影子使用相同的關節矩陣。
function cockpitBatch(root,parts){
 const kit=parts.some(o=>o.geometry.attributes.kitMaterial);
 const original=kit?mudMats.get(kitFinish):parts[0].material,surface=original.clone(),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 surface.vertexColors=true;surface.color.set(0xffffff);
 const body=mesh(root,riderShape(parts),surface);
 const metal=original===mudMats.get(solid)&&parts.some(o=>o.geometry.attributes.studioTag);
 if(metal){
  const cuts=new Uint8Array(body.geometry.attributes.position.count);
  let base=0;
  for(const o of parts){
   const a=o.geometry.attributes;
   if(a.studioTag)cuts.set(a.studioTag.array,base);
   base+=a.position.count
  }
  body.geometry.setAttribute('studioTag',new T.BufferAttribute(cuts,1))
 }
 const finish=metal?showroom.trailPaint(original,'machine'):original;
 if(kit){
  const tag=new Uint8Array(body.geometry.attributes.position.count*4);
  const stamps=new Uint8Array(tag.length);
  let start=0;
  for(const o of parts){
   const a=o.geometry.attributes;
   if(a.kitMaterial)tag.set(a.kitMaterial.array,start*4);
   if(a.kitStamp)stamps.set(a.kitStamp.array,start*4);
   start+=a.position.count
  }
  body.geometry.setAttribute('kitStamp',new T.BufferAttribute(stamps,4));
  body.geometry.setAttribute('kitMaterial',new T.BufferAttribute(tag,4))
 }
 delete surface.userData.dye;
 let offset=0;
 for(const part of parts){
  mapDyes(body.geometry,part,offset);
  offset+=part.geometry.attributes.position.count
 }
 body.customDepthMaterial=depth;
 body.castShadow=body.receiveShadow=true;
 const inv=new T.Matrix4(),joint=new T.Matrix4(),pose=new Float32Array(16*parts.length);
 const masks=parts.map(o=>o.layers.mask);
 function update(){
  inv.copy(body.matrixWorld).invert();
  for(let i=0;i<parts.length;i++){
   const o=parts[i];
   let n=o;
   while(n!==root&&n.visible)n=n.parent;
   if(n!==root)pose.fill(0,16*i,16*i+16);
   else joint.multiplyMatrices(inv,o.matrixWorld).toArray(pose,i*16)
  }
 }
 body.onBeforeRender=body.onBeforeShadow=update;
 for(const mat of [surface,depth]){
  const family=mat===depth?'depth':kit?'kit':metal?'machined':original===mudMats.get(solid)?'finish':'plain';
  mat.customProgramCacheKey=()=>'cockpit-'+parts.length+'-'+family;
  mat.onBeforeCompile=(s,renderer)=>{
   if(mat===surface)finish.onBeforeCompile(s,renderer);
   s.uniforms.riderPose={value:pose};
   s.vertexShader='attribute float riderPart; uniform mat4 riderPose['+parts.length+'];\n'+s.vertexShader
    .replace('#include <begin_vertex>','vec3 transformed=(riderPose[int(riderPart)]*vec4(position,1.)).xyz;')
    .replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     mat3 basis=mat3(riderPose[int(riderPart)]);
     vec3 length2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
     objectNormal=basis*(objectNormal/max(length2,vec3(.0000001)));`)
  }
 }
 const toggle=enabled=>{
  body.visible=enabled;
  for(let i=0;i<parts.length;i++)parts[i].layers.mask=enabled?0:masks[i]
 };
 toggle.dispose=()=>{
  toggle(false);body.removeFromParent();
  body.geometry.dispose();surface.dispose();depth.dispose()
 };
 return toggle
}
function discardRideParts(m){
 if(!m.rideParts)return;
 for(const toggle of m.rideParts)toggle.dispose();
 m.rideParts=null
}
// 只有最近騎乘的車需要保留動畫合批。換線可直接沿用，換車才歸還舊的 GPU 緩衝。
let lastRideBatch;
function rideParts(m,enabled){
 if(enabled&&lastRideBatch!==m){
  if(lastRideBatch)discardRideParts(lastRideBatch);
  lastRideBatch=m
 }
 if(!m.rideParts&&enabled){
  m.rideParts=[];
  for(const root of [m.rider.limbs,m.barSet]){
   // Keep panel reflections off the gloves. Never select an entire group's
   // shading model just because a single joint carries a garment atlas.
   const baked=[],garments=[],plain=[];
   root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh)return;
    const mat=o.material;
    if(mat===mudMats.get(solid))baked.push(o);
    else if(mat===mudMats.get(kitFinish))garments.push(o);
    else if(root===m.rider.limbs&&mat.isMeshPhongMaterial&&!mat.transparent&&!mat.map&&!mat.vertexColors)plain.push(o)
   });
   for(const list of [baked,garments,plain]){
    for(let j=0;j<list.length;j+=28)m.rideParts.push(cockpitBatch(root,list.slice(j,j+28)))
   }
  }
 }
 if(m.rideParts)for(const toggle of m.rideParts)toggle(enabled)
 showroom.ride(m,enabled)
}
