// Version 1 uses catalog order (append only), two base-36 digits per item.
// Only the nine saved choices travel over the wire. Never accept foreign assets or RGB.
function packOutfit(items,finishes){
 return '1'+items.map((id,i)=>{
  const model=kitModels[i].findIndex(m=>m.id===id);
  const tone=kitFinishes[i][id].findIndex(p=>p.id===finishes[i][id]);
  return model.toString(36)+max(0,tone).toString(36)
 }).join('')
}
function unpackOutfit(code){
 if(typeof code!=='string'||!/^1(?:[0-7][0-9a-z]){9}$/.test(code))return null;
 const items=[],colors=[],palette=new Float32Array(18*3);
 for(let i=0;i<9;i++){
  const id=kitModels[i][+code[2*i+1]]?.id;
  const tone=kitFinishes[i][id]?.[parseInt(code[2*i+2],36)];
  if(!tone)return null;
  items.push(id);colors.push(tone.main,tone.accent);
  C(tone.main).toArray(palette,6*i);C(tone.accent).toArray(palette,6*i+3)
 }
 return {code,items,colors,palette}
}

// The simplified rider uses one small zone attribute, independent of the bike's livery.
// Parts 0–3 are the two wheels, frame and lever. Leg and forearm joints repeat per side.
function zoneRider(g,paint,jersey){
 const {color,riderPart}=g.attributes,zones=new Uint8Array(color.count);
 const c=new T.Color();
 for(let i=0;i<zones.length;i++){
  const joint=riderPart.getX(i);
  if(joint<4)continue;
  c.fromBufferAttribute(color,i);
  const rgb=c.getHex();
  let zone=-1;
  if(joint===4)zone=rgb===jersey?4:rgb===0x303639||rgb===0x4c5250?12:rgb===0xe8e6d9?13:6;
  if(joint===5)zone=rgb===paint?1:rgb===0x269ec2?2:0;
  if(joint===6)zone=rgb===0x20252b?16:rgb===jersey?4:5;
  if(joint>=7){
   const segment=(joint-7)%3;
   zone=segment===0?(rgb===0x343b41?10:4):segment===1?6:rgb===0xe8e6d9?9:rgb===0x343b41?14:8
  }
  zones[i]=zone+1
 }
 g.setAttribute('outfitZone',new T.BufferAttribute(zones,1))
}

// One draw per close outfit. Keep garment-local coordinates for fabric, badges
// and the curved lens. Only the 21 rigid transforms change during animation.
// Recycle a bounded set of buffers across different outfits on repeated passes.
const roomGarments=(()=>{
 const spare=[],inverse=new T.Matrix4(),joint=new T.Matrix4();
 const fits=new WeakMap();
 function normalizedPositions(g){
  if(!fits.has(g)){
   const a=g.attributes.position.array;
   let ok=true;
   for(let j=0;j<a.length;j++)if(abs(a[j])>1){ok=false;break}
   fits.set(g,ok)
  }
  return fits.get(g)
 }
 let bytes=0;
 function allocate(n,m,count,compact){
  const g=new T.BufferGeometry(),material=kitFinish.clone(),palette=new Float32Array(count*16);
  const capacity=Math.ceil(n/4096)*4096,faces=Math.ceil(m/8192)*8192;
  const index=capacity<=65535?new Uint16Array(faces):new Uint32Array(faces);
  g.setIndex(new T.BufferAttribute(index,1).setUsage(T.DynamicDrawUsage));
  let size=index.byteLength;
  for(const [key,len,Type] of [['position',3,compact?Int16Array:Float32Array],['color',3,Uint16Array],
   ['kitMaterial',4,Uint8Array],['kitStamp',4,Uint8Array],['kitJoint',1,Uint8Array]]){
   const a=new Type(len*capacity);size+=a.byteLength;
   g.setAttribute(key,new T.BufferAttribute(a,len,key==='color'||key==='position'&&compact).setUsage(T.DynamicDrawUsage))
  }
  g.boundingSphere=new T.Sphere(V(0,1,0),1.65);
  material.customProgramCacheKey=()=>'room-kit-'+count;
  material.onBeforeCompile=s=>{
   kitShader(s);
   s.uniforms.kitPose={value:palette};
   s.vertexShader='attribute float kitJoint; uniform mat4 kitPose['+count+'];\n'+s.vertexShader
    .replace('#include <begin_vertex>','mat4 pose=kitPose[int(kitJoint)]; vec3 transformed=(pose*vec4(position,1.)).xyz;')
    .replace('lensNormal=normalMatrix*curved;', 'lensNormal=normalMatrix*mat3(pose)*curved;')
  };
  const body=new T.Mesh(g,material);
  body.renderOrder=-1;
  body.onBeforeRender=()=>{
   inverse.copy(body.matrixWorld).invert();
   for(let i=0;i<count;i++)joint.multiplyMatrices(inverse,body.joints[i].matrixWorld).toArray(palette,i*16)
  };
  return {body,count,capacity,faces,size,compact}
 }
 function destroy(slot){slot.body.geometry.dispose();slot.body.material.dispose()}
 function* fit(root,pieces,{colors,code}){
  // An orbit or switchback often brings the exact same outfit back. Keep
  // the uploaded buffers intact, but never reuse another rider's joints.
  const hit=code?spare.findIndex(o=>o.code===code):-1;
  if(hit>=0){
   const slot=spare.splice(hit,1)[0];
   bytes-=slot.size;
   for(const o of pieces)o.visible=false;
   slot.body.joints=pieces;root.add(slot.body);
   return slot
  }
  let n=0,m=0,compact=true;
  for(const {geometry:g} of pieces){
   if(!normalizedPositions(g))compact=false;
   n+=g.attributes.position.count;m+=g.index?.count??g.attributes.position.count
  }
  const i=spare.findIndex(o=>o.count===pieces.length&&o.capacity>=n&&o.faces>=m&&o.compact===compact);
  const slot=i<0?allocate(n,m,pieces.length,compact):spare.splice(i,1)[0];
  if(i>=0)bytes-=slot.size;
  const {body}=slot,g=body.geometry,a=g.attributes,indices=g.index.array;
  slot.code=null;
  let base=0,k=0,last=0;
  for(let j=0;j<pieces.length;j++){
   const o=pieces[j],source=o.geometry.attributes,count=source.position.count;
   // Paint straight into the destination. The immutable catalog shapes only
   // drive joints; no intermediate per-rider clone of color or stamp data.
   const xyz=source.position.array;
   if(compact){
    const dest=a.position.array;
    for(let t=0;t<xyz.length;t++)dest[3*base+t]=round(32767*xyz[t])
   }else a.position.array.set(xyz,base*3);
   const attributes={};
   for(const key of ['color','kitMaterial','kitStamp']){
    const length=a[key].itemSize,offset=base*length;
    const view=a[key].array.subarray(offset,offset+count*length);
    const from=source[key].array;
    if(key==='color'){
     for(let t=0;t<from.length;t++)view[t]=round(65535*clamp(from[t]))
    }else view.set(from);
    attributes[key]=new T.BufferAttribute(view,length,a[key].normalized)
   }
   paintDyeGeometry({attributes,userData:o.geometry.userData},colors);
   a.kitJoint.array.fill(j,base,base+count);
   const src=o.geometry.index?.array;
   if(src)for(let t=0;t<src.length;t++)indices[k++]=base+src[t];
   else for(let t=0;t<count;t++)indices[k++]=base+t;
   base+=count;o.visible=false
   // Yield only between complete pieces. No partial colour/brand buffer
   // is ever submitted, and cancellation cannot leave a slot in the pool.
   if(base-last>=2400&&j+1<pieces.length){last=base;yield slot}
  }
  for(const key in a){
   const attr=a[key];
   attr.clearUpdateRanges();attr.addUpdateRange(0,base*attr.itemSize);attr.needsUpdate=true
  }
  g.index.clearUpdateRanges();g.index.addUpdateRange(0,k);
  g.index.needsUpdate=true;g.setDrawRange(0,k);
  slot.code=code;body.joints=pieces;root.add(body);
  return slot
 }
 function release(slot){
  slot.body.removeFromParent();slot.body.joints=null;
  spare.push(slot);bytes+=slot.size;
  while(bytes>(handheld?4:9)*1024*1024||spare.length>6){
   const oldest=spare.shift();bytes-=oldest.size;destroy(oldest)
  }
 }
 function clear(){for(const slot of spare)destroy(slot);spare.length=bytes=0}
 return {fit,release,clear}
})();

// Full detail attaches to the very same hips, controls and foot contact points.
// The reference meshes provide transforms; the packed batch owns the only paint buffers.
function closeRider(kit,defer=false){
 const root=new T.Group(),torso=group(root),pieces=[],{items}=kit;
 function wear(parent,key,index,s){
  const o=gearMesh(parent,key==='helmet'?helmetShape(items[0],items[1]):gearShape(key,items[index],s));
  pieces.push(o);return o
 }
 wear(torso,'chest',2);wear(torso,'armor',6);
 const helmet=wear(torso,'helmet',0);
 helmet.position.set(0,.61,-.069);
 const links=[-1,1].map(s=>({
  s,a:wear(root,'upper',2,s),c:wear(root,'sleeve',2,s),el:wear(root,'elbow',8,s),
  tricep:wear(root,'tricep',8,s),wrist:rod(root,0x232931,[0,0,0],[0,1,0],.037,.032,8),
  glove:wear(root,'kickGrip',5,s),thigh:wear(root,'thigh',3,s),knee:wear(root,'knee',7,s),
  shaft:wear(root,'shaft',4,s),boot:wear(root,'boot',4,s)
 }));
 const work=roomGarments.fit(root,pieces,kit);
 let batch,ready=false;
 function prepare(until){
  while(!ready){
   const step=work.next();
   batch=step.value;ready=step.done;
   if(!ready&&performance.now()>=until)break
  }
 }
 if(!defer)prepare(Infinity);
 const start=V(),axis=V(),up=V(0,1,0);
 function connect(o,a,b){
  o.position.copy(a).lerp(b,.5);o.scale.y=axis.subVectors(b,a).length();
  alignFabric(o,axis.normalize())
 }
 function pose(hip,head,r){
  torso.position.copy(hip.position);torso.rotation.copy(hip.rotation);
  torso.rotateX(-.27);
  helmet.rotation.copy(head.rotation);helmet.rotation.x+=.11*r.stand;
  for(const {s,a,c,el,tricep,wrist,glove,thigh,knee,shaft,boot} of links){
   const foot=smooth(.035,.97,s*r.foot),swing=sin(PI*foot),forward=smooth(.6,2.7,r.speed);
   const ankle=boot.position.set(s*(.197+.18*foot+.036*swing),
    .393-foot*(.26-.12*forward)+.06*swing,.035-foot*(.10+.27*forward));
   boot.rotation.set(-.12*foot,-s*(.16+.19*foot),0);
   const bike=r.motor,j=s<0?0:1;
   if(bike){
    const [rest,press]=bike.feet[j],down=j?clamp(r.brake):0;
    ankle.lerp(axis.copy(rest.point).lerp(press.point,down),1-foot);
    boot.quaternion.slerp(rest.rotation,1-foot).slerp(press.rotation,down*(1-foot))
   }
   knee.position.set(s*(.215+.091*foot+.033*swing),.694+.044*r.stand-(.17-.086*forward)*foot+.032*swing,
    -.179-.059*r.weight+.092*r.stand-.074*foot*forward);
   connect(thigh,start.set(.11*s,0,0).add(torso.position),knee.position);
   shaft.position.copy(ankle);
   const len=axis.subVectors(knee.position,ankle).length();
   shaft.quaternion.setFromUnitVectors(up,axis.normalize());shaft.rotateY(-s*.105);
   shaft.scale.y=min(1,len/.37);
   knee.rotation.set(0,-s*.16,0);knee.quaternion.slerp(shaft.quaternion,foot);
   start.set(s*.19,.34,0).applyQuaternion(torso.quaternion).add(torso.position);
   if(bike)glove.position.copy(bike.grips[j]).applyQuaternion(bike.steer.quaternion).add(bike.steer.position);
   else glove.position.set(s*.362,1.11,-.32);
   glove.rotation.set(-.14,bike?.steer.rotation.y||0,0);
   el.position.copy(start).lerp(glove.position,.48);
   el.position.x+=s*.126;el.position.y+=.031+.029*r.stand;el.position.z+=.112;
   connect(a,start,el.position);connect(c,el.position,glove.position);
   fitCuff(c,wrist,el,glove,a,tricep)
  }
 }
 function dispose(){
  root.removeFromParent();
  if(batch){roomGarments.release(batch);batch=null}
 }
 return {root,pose,dispose,kit,prepare,get ready(){return ready}}
}
