// 兒童坡桌機示範區。只讀取 art/kids-hill 匯出的靜態 glTF 2.0 子集。
// Blender 已套用所有變換，內含獨立的連續 attribute、UV、頂點 AO 和 WebP 材質頁。
const kidsHill=(()=>{
 let kit,pending;
 const lots=new Map(),stands=[],contacts=[],crowns=[],clearing=[],bays=[];
 let inLot=false;
 const zone=(x,z)=>((x-62)/36)**2+((z-52)/20)**2<1;
 const apron=(x,z)=>x>-15&&x<21&&z>=-16&&z<33;
 const inside=(x,z)=>!!kit&&(zone(x,z)||apron(x,z));
 const distance=(x,z)=>((x-62)/22)**2+((z-52)/13)**2;
 function readBundle(){
  return new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   function finish(){
    clearTimeout(timer);tag.remove();tag.onload=tag.onerror=null;
    if(tag.hill)resolve(tag.hill);else reject(Error('兒童坡素材未載入'))
   }
   const timer=setTimeout(finish,8000);
   tag.onload=tag.onerror=finish;tag.src='children.js?v={{HILL_ID}}';document.head.append(tag)
  })
 }
 async function decode(){
  const data=Uint8Array.from(atob(await readBundle()),c=>c.charCodeAt(0));
  const bytes=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view=new DataView(bytes),length=view.getUint32(12,true),base=28+length;
  if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)throw Error('GLB header');
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  if(doc.extras?.version!==1)throw Error('GLB layout');
  const meshes={},maps={};
  function attr(id){
   const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
   const Storage={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType];
   if(!Storage||!n||v.byteStride||a.sparse)throw Error('GLB attribute');
   const buffer=new Storage(bytes,base+(v.byteOffset||0)+(a.byteOffset||0),a.count*n);
   // Do not retain the compressed images through a view into the source container.
   return new T.BufferAttribute(buffer.slice(),n,!!a.normalized)
  }
  for(const node of doc.nodes){
   const [m]=doc.meshes[node.mesh].primitives,a=m.attributes,g=new T.BufferGeometry();
   if(node.matrix||node.translation||node.rotation||node.scale||m.mode!=null&&m.mode!==4)throw Error('GLB transform');
   g.setAttribute('position',attr(a.POSITION));g.setAttribute('normal',attr(a.NORMAL));
   g.setAttribute('uv',attr(a.TEXCOORD_0));g.setIndex(attr(m.indices));
   if(a.COLOR_0!=null)g.setAttribute('color',attr(a.COLOR_0));
   meshes[node.name]=g
  }
  for(const name of ['Stem','Root','Twig','Crown','Scrub','Shield','Tuft','Runner','Litter','Fern0','Fern1','Fern0Far','Fern1Far','Rock0','Rock1'])if(!meshes[name])throw Error(name);
  await Promise.all(Object.entries(doc.extras.hillPages).map(async([name,id])=>{
   const v=doc.bufferViews[id],blob=new Blob([new Uint8Array(bytes,base+v.byteOffset,v.byteLength)],{type:'image/webp'});
   const image=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
   const tex=maps[name]=new T.Texture(image);tex.flipY=false;
   if(!name.endsWith('NR'))tex.colorSpace=T.SRGBColorSpace;
   if(!['fern','fernNR','spray','shield'].includes(name))tex.wrapS=tex.wrapT=T.RepeatWrapping;
   tex.anisotropy=name==='soil'||name==='floor'?4:2;tex.needsUpdate=true
  }));
  return {maps,meshes}
 }
 function load(){
  if(handheld||!renderer.capabilities.isWebGL2||!window.DecompressionStream||!window.createImageBitmap||renderer.capabilities.maxTextures<12)return;
  return pending??=decode().then(result=>{kit=result}).catch(e=>console.warn('兒童坡沿用基本林相',e))
 }
 // The original deterministic forest pass owns every collision and footprint.
 // The art pass never draws from its random stream.
 let state=42951;
 function roll(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const pose=new T.Object3D(),axis=V(0,1,0),delta=V();
 function place(name,p,w,h,d,turn,tint=1,twist=0){
  const [x,,z]=p;
  if(inLot&&['Shield','Scrub','Fern0','Fern1','Tuft'].includes(name)){
   for(const bay of bays){
    const dx=x-bay.x,dz=z-bay.z;
    if(abs(dx*bay.c-dz*bay.s)<.92+w*.55&&abs(dx*bay.s+dz*bay.c)<2.47+d*.49)return
   }
  }
  const key=name+(inLot?'lot':floor((x-2)/24));
  if(!lots.has(key))lots.set(key,{name,items:[],parking:inLot});
  pose.position.set(...p);pose.scale.set(w,h,d);
  if(typeof turn==='number')pose.rotation.set(0,turn,0);
  else {pose.quaternion.setFromUnitVectors(axis,turn);if(twist)pose.rotateY(twist)}
  pose.updateMatrix();lots.get(key).items.push({matrix:pose.matrix.clone(),tint,x,z,y:p[1]})
 }
 function limb(a,b,r,t){
  const [x,y,z]=a,ground=getHeight(x,z);
  // Short joints high up are branches, never roots reaching all the way to the ground.
  const root=y<ground+.85&&b[1]<y+.06,stem=!root&&r>.115&&b[1]-y>1.5;
  if(root){
   a=[x,min(y,getHeight(x,z)+r*1.18),z];
   b=[b[0],getHeight(b[0],b[2])+(t>.05?.032:-.041),b[2]]
  }
  delta.set(b[0]-x,b[1]-a[1],b[2]-z);
  const length=delta.length();
  if(length<.005)return;
  const name=root?'Root':stem?'Stem':'Twig';
  const radius=(r+t)/(1+(root?.24:stem?.61:.46));
  place(name,a,radius,length,radius,delta.normalize(),(root?.59:.72)+roll()*.46,roll()*6.28);
  if(stem&&y<ground+.1){
   contacts.push([x,z,r*3.8,.78]);
   // Epiphytes follow one side of the lower stem. Vary the height of the clumps.
   if(roll()<.47){
    const h=min(1.22,length*.35),a=roll()*6.28;
    place('Runner',[x+r*.64*cos(a),ground-.05,z+r*.64*sin(a)],.39,h,.39,a,.88);
   }
   // Secondary forks and leafy tips keep the middle storey connected to the crown.
   if(length>2.6&&r>.15){
    const start=roll()*6.28;
    for(let i=0;i<2;i++){
     const f=.72+i*.12,phi=start+2.36*i;
     const q=[mix(x,b[0],f),mix(y,b[1],f),mix(z,b[2],f)];
     const tip=[q[0]+cos(phi)*(1.1+roll()),q[1]+.58+roll()*1.1,q[2]+sin(phi)*(1.1+roll())];
     if(tip[1]-getHeight(tip[0],tip[2])<3.2&&!clearRoad(tip[0],tip[2],1.12))continue;
     delta.set(tip[0]-q[0],tip[1]-q[1],tip[2]-q[2]);
     place('Twig',q,.049,delta.length(),.049,delta.normalize(),.72,phi);
     place('Crown',tip,1.18,.86,1.26,phi,.79+roll()*.48)
    }
   }
   // Exposed roots follow the sampled bank rather than bridging across the rut.
   for(let i=0;i<3;i++){
    const a=i*2.4+x,reach=r*(1.74+roll()*2.32),u=x+cos(a)*reach,v=z+sin(a)*reach;
    if(!clearRoad(u,v,.10))continue;
    const p=[x,getHeight(x,z)+r*.63,z],q=[u,getHeight(u,v)-r*.32,v];
    if(p[1]<=q[1])continue;
    delta.set(q[0]-x,q[1]-p[1],q[2]-z);
    place('Root',p,r*.43,delta.length(),r*.43,delta.normalize(),.61)
   }
  }
 }
 function woods(){
  const batch=new ForestBatch();
  if(kit){
   batch.log=(a,b,r,t,...rest)=>{
    if(apron(a[0],a[2]))clearing.push(()=>limb(a,b,r,t));
    else if(zone(a[0],a[2]))limb(a,b,r,t);
    else ForestBatch.prototype.log.call(batch,a,b,r,t,...rest)
   };
   batch.rock=(p,w,h,d,tone,rot=0)=>{
    // Continue the canopy behind the near patch. Avoid a skyline of angular crowns.
    if(p[0]>-31&&p[0]<25&&p[2]>-17&&p[2]<33){
     clearing.push(()=>{
      crowns.push([p,w,h,d]);place('Crown',p,w*1.18,h,d*1.18,-rot,.84+roll()*.39)
     })
    }else if(((p[0]-62)/45)**2+((p[2]-52)/34)**2<1){
     crowns.push([p,w,h,d]);
     place('Crown',p,w*1.16,h,d*1.16,-rot+roll()*2.4,.77+roll()*.65)
    }else if(((p[0]-28)/19)**2+((p[2]-55)/22)**2<1){
     // At the west-facing crest the next ridge is visible through the gap.
     // Retain its existing trunks and use the same silhouette as the near grove.
     place('Crown',p,w*1.12,h,d*1.12,-rot,.92)
    }else ForestBatch.prototype.rock.call(batch,p,w,h,d,tone,rot)
   }
  }
  return batch
 }
 function plant(type,x,y,z,h,facing=0){
  if(!inside(x,z))return false;
  if(apron(x,z)&&!inLot){clearing.push(()=>plant(type,x,y,z,h,facing));return true}
  let name=type;
  if(type==='Fern')name=distance(x,z)<.74&&roll()<.32?'Fern1':'Fern0';
  if(type==='Scrub'&&h>.7&&roll()<.14)name='Shield';
  if(type==='Scrub'&&h<.4)name='Tuft';
  place(name,[x,y-.025,z],h,h*(.8+roll()*.34),h*(.78+roll()*.22),facing+roll()*6.28,.7+roll()*.79);
  if(h>.23)contacts.push([x,z,h*.61,.40]);
  return true
 }
 function stone(p,r,h,d,tone,turn=0){
  const [x,y,z]=p;
  if(!inside(x,z))return false;
  if(apron(x,z)&&!inLot){clearing.push(()=>stone(p,r,h,d,tone,turn));return true}
  if(r<.049||r<.1&&roll()<.65)return true;
  place(roll()<.5?'Rock0':'Rock1',[x,y-h*.18,z],r*1.24,h*1.85,d*1.13,turn,.78+roll()*.46);
  if(r>.095)contacts.push([x,z,r*1.34,.74]);
  return true
 }
 function material(name,geometry){
  const page={Crown:'spray',Scrub:'spray',Shield:'shield',Tuft:'shield',Runner:'shield',Litter:'shield',Fern:'fern',Rock:'stone'}[name.replace(/\d.*/,'')]||'bark';
  const foliage=page!=='stone'&&page!=='bark',cut=page==='fern'||page==='spray';
  const settings={map:kit.maps[page],normalMap:kit.maps[page+'NR']||null,vertexColors:!!geometry.attributes.color,side:foliage?T.DoubleSide:T.FrontSide,alphaTest:cut?.41:0};
  const mat=foliage?new T.MeshLambertMaterial(settings):new T.MeshStandardMaterial({...settings,roughness:.87});
  if(page==='bark')mat.color.setRGB(.86,.97,1.11);
  if(page==='shield')mat.color.setRGB(.81,.93,1.12);
  if(name==='Tuft')mat.color.setRGB(1.68,1.22,.91);
  if(name==='Litter')mat.color.setRGB(2.16,.51,.57);
  mat.customProgramCacheKey=()=>page+(name==='Crown'?'high':name==='Litter'?'dry':'low');
  mat.onBeforeCompile=s=>{
   const nr=kit.maps[page+'NR'];
   s.uniforms.hillTicks=ripple;s.uniforms.hillWet=weatherUniform.wet;
   s.uniforms.hillWheel={value:brushPath};
   s.vertexShader='uniform float hillTicks;uniform vec3 hillWheel[6];varying vec3 hillWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>',
    'hillWorld=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;',
    page==='bark'?'vMapUv+=fract(instanceMatrix[3].xz*.457); vNormalMapUv=vMapUv;':'',
    foliage?'vColor.rgb*=mix(vec3(.71,.91,1.15),vec3(1.36,1.05,.76),.5+.5*sin(dot(instanceMatrix[3].xz,vec2(4.32,6.14))));':'',
    foliage&&name!=='Litter'?'transformed.x+=sin(hillTicks*1.24+hillWorld.z*.85+hillWorld.x*.49)*max(0.,position.y)*.021;':'',
    foliage&&name!=='Crown'?[
     'vec2 gap=hillWorld.xz-hillWheel[0].xy;',
     'if(dot(gap,gap)<10.){float pressure=0.;',
     'for(int j=0;j<6;j++)pressure=max(pressure,hillWheel[j].z*(1.-smoothstep(.24,1.15,distance(hillWorld.xz,hillWheel[j].xy))));',
     'transformed.y*=1.-.75*pressure;}'
    ].join('\n'):''
   ].join('\n'));
   s.fragmentShader='uniform float hillWet;varying vec3 hillWorld;\n'+s.fragmentShader;
   if(nr){
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',[
     'vec3 pageNR=texture2D(normalMap,vNormalMapUv).rgb;',
     'vec2 bump=(pageNR.rg*2.-1.)*.72;',
     'normal=normalize(tbn*vec3(bump,sqrt(max(.02,1.-dot(bump,bump)))));',
     !foliage?'roughnessFactor=clamp(pageNR.b*(1.-hillWet*.43),.22,.96);':''
    ].join('\n'))
   }
   clipTrailCamera(s,'hillWorld');
   hillLightShader(s,kit.maps,page==='spray');
   if(page==='bark'){
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float foot=trunkHeight(hillWorld);
     vec3 flecks=texture2D(map,vMapUv*1.73+.34).rgb;
     float damp=1.-smoothstep(.03,1.93,foot-(flecks.g-.12)*3.);
     float moss=damp*smoothstep(.06,.195,flecks.r*.65+diffuseColor.g*.42);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.37,.78,.33),moss);
     diffuseColor.rgb*=1.-damp*.21;`)
   }
   forestLight.shade(s,(foliage&&name!=='Litter'?[
    'float forwardLeaf=pow(max(0.,dot(normalize(hillWorld-cameraPosition),forestSun)),4.);',
    'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);',
    'outgoingLight+=diffuseColor.rgb*sunColor*vec3(1.46,1.33,.61)*(.14+.97*forwardLeaf+.19*rim);'
   ].join('\n'):'')+'\noutgoingLight=woodland(hillWorld,outgoingLight,length(vViewPosition),'+(foliage?'1.':'0.')+')*(1.-hillWet*.19);')
  };
  return mat
 }
 function undergrowth(){
  // Short, uneven bands of terrestrial ferns along shaded cuts, not on the tread.
  for(let i=0;i<1510;i++){
   const x=32+roll()*60,z=35+roll()*34;
   if(!zone(x,z)||towerPad(x,z)>.07)continue;
   const {s,dist}=nearest(x,z,true),gap=dist-width(s);
   if(gap<.12)continue;
   const grove=sin(x*.57+z*.31)+cos(z*.88-x*.14)+.66*sin(x*.84-z*.52);
   const y=getHeight(x,z),h=min(gap+.04,.48+roll()*.81);
   if(gap>2.1&&i%3===0){
    // Cluster young trees well off the tread. Leave the crest opening clear.
    const size=1.6+roll()*1.8;
    if(x<51&&x>43&&abs(z-52)<4.1)continue;
    plant('Scrub',x,y,z,min(gap*.76,size));
    if(grove>-.35)place('Crown',[x,y+size*.66,z],size*.71,size*.53,size*.7,roll()*6.28,.68+roll()*.67)
   }else if(grove>-.55&&gap>.5&&i%2){
    plant('Scrub',x,y,z,h);
    if(grove>.72&&gap<3.7)plant('Fern',x+.15,getHeight(x+.15,z),z,h*.72)
   }else if(gap<3.4&&grove>-.84){
    plant('Tuft',x,y,z,min(gap,.26+roll()*.57));
    if(gap>1.2&&grove>.14)plant('Runner',x,y,z,h*.65)
   }
  }
  // Follow the bank normal so leaf clusters sit on the cut, even in the steep fork.
  for(let i=0;i<680;i++){
   const s=roll()<.34?span(26,roll()):mix(marks[115]-16,marks[117]+11,roll());
   const side=roll()<.5?-1:1;
   const [x,,z]=xyz(s,side*(width(s)-.13+roll()**2*1.83));
   if(!inside(x,z)||!clearRoad(x,z,-.17))continue;
   const size=.14+roll()*.24,y=getHeight(x,z);
   delta.set(getHeight(x-.13,z)-getHeight(x+.13,z),.26,getHeight(x,z-.13)-getHeight(x,z+.13));
   place('Litter',[x,y+.009,z],size,size,size,delta.normalize(),.38+roll()*1.02,roll()*6.28);
   if(i%4===0&&clearRoad(x,z,.23))plant('Tuft',x,y,z,.16+roll()*.43)
  }
 }
 // Keep the same trunk positions, root paths and collision shapes. Delay the
 // art pass so these new instances don't consume the hill's random sequence.
 function parkingWoods(){
  const b=new Batch();
  if(!kit)return b;
  const local=([x,,z])=>apron(x,z);
  b.log=(a,q,r,t,...rest)=>{
   if(local(a)&&r>.022)clearing.push(()=>limb(a,q,r,t));
   else Batch.prototype.log.call(b,a,q,r,t,...rest)
  };
  b.rock=(p,w,h,d,color,rot=0)=>{
   if(!local(p))return Batch.prototype.rock.call(b,p,w,h,d,color,rot);
   const [x,y,z]=p;
   if(y-getHeight(x,z)<2.65){
    if(color===0xb64776||color===0xce668f||color===0x933f65)return;
    clearing.push(()=>place('Scrub',[x,getHeight(x,z),z],w*1.52,h*1.92,d*1.45,rot,.82+roll()*.55));
   }else clearing.push(()=>{
    crowns.push([p,w,h,d]);
    place('Crown',p,w*1.04,h*1.07,d*1.02,rot+roll()*3,.88+roll()*.57)
   })
  };
  return b
 }
 function clearingFloor(){
  inLot=true;
  for(const render of clearing)render();
  clearing.length=0;
  // A loose second storey behind the cars. No new colliders near the apron.
  for(let i=0;i<135;i++){
   const z=roll()*38-11,x=(i%2?1:-1)*(9+roll()*8)-.18*z;
   if(nearest(x,z,true).dist<3.2)continue;
   const size=.63+roll()*1.65,y=getHeight(x,z);
   place('Scrub',[x,y-.056,z],size,size*.87,size,roll()*TAU,.68+roll()*.62)
  }
  // Leaf mats retreat to the edges of the unloading area. Leave the two
  // single tracks, the turnaround and the line under the gate clear.
  for(let i=0;i<780;i++){
   const z=roll()*31-9,x=(roll()<.5?1:-1)*(1.1+4.9*Math.sqrt(roll()))-.224*z;
   const size=.088+roll()*.17;
   const along=getHeight(x+.1,z)-getHeight(x-.1,z),across=getHeight(x,z+.1)-getHeight(x,z-.1);
   place('Litter',[x,getHeight(x,z)+.008,z],size,size*.48,size,delta.set(-along,.2,-across).normalize(),.69+roll()*.93,roll()*TAU)
  }
  for(let i=0;i<332;i++){
   const z=roll()*33-9,x=(roll()<.5?1:-1)*(5.55+roll()*5)-.224*min(14,z);
   if(x<-7.9&&z>12||nearest(x,z,true).dist<2.08)continue;
   const size=.16+roll()**2*.92;
   place(i%4===0?'Shield':i%3===0?'Tuft':'Fern0',[x,getHeight(x,z)-.024,z],size,size*.85,size,roll()*TAU,.77+roll()*.63);
   contacts.push([x,z,size*.68,.44])
  }
  inLot=false;bays.length=0
 }
 function finish(){
  if(!kit)return;
  undergrowth();
  clearingFloor();
  const mats={};
  for(const name of ['Root','Twig','Stem']){
   const g=kit.meshes[name],p=g.attributes.position,ratio=name==='Root'?.24:name==='Stem'?.61:.46;
   for(let i=0;i<p.count;i++){
    const f=mix(1,ratio,p.getY(i));p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)
   }
  }
  kit.maps.cut=hillSoilMask(contacts);
  kit.maps.canopy=hillLightField(crowns);
  function batch(name,items,near,far,parking){
   const geo=kit.meshes[name],mat=mats[name]??=material(name,geo);
   const mesh=new T.InstancedMesh(geo,mat,items.length),tint=new T.Color();
   for(let i=0;i<items.length;i++){
    mesh.setMatrixAt(i,items[i].matrix);mesh.setColorAt(i,tint.setScalar(items[i].tint))
   }
   mesh.name=(parking?'集結區 ':'兒童坡 ')+name;mesh.matrixAutoUpdate=false;
   mesh.receiveShadow=name!=='Crown';mesh.castShadow=['Stem','Root','Twig','Shield','Rock0','Rock1'].includes(name);
   mesh.computeBoundingSphere();
   if(far<100)mesh.layers.set(1);
   const bounds=items.map(o=>geo.boundingSphere.clone().applyMatrix4(o.matrix));
   const order=Int16Array.from(items,(_,i)=>i);
   world.add(mesh);
   // r160 在主鏡頭收集物件後才遞增 frame，陰影寫入的 instance 緩衝
   // 會被視為下一幀已上傳。讓含鏡外投影物的清單和一般視角各自快取，
   // 避免新 count 讀到上一幀的矩陣。兩者共用幾何、材質，每次只畫一份。
   const sun={mesh,order},view=mesh.castShadow?{mesh:mesh.clone(),order:order.slice()}:sun;
   if(view!==sun){
    view.mesh.visible=false;view.mesh.castShadow=false;
    world.add(view.mesh)
   }
   stands.push({sun,view,items,bounds,near,far})
  }
  const reach={Crown:280,Stem:280,Twig:280,Root:31,Rock0:17,Rock1:17,Tuft:19,Runner:21,Litter:11};
  for(const {name,items,parking} of lots.values()){
   if(name.startsWith('Fern')){
    const split=parking?5.5:9;
    batch(name,items,0,split,parking);batch(name+'Far',items,split,parking?22:29,parking)
   }else batch(name,items,0,reach[name]??30,parking)
  }
  lots.clear();contacts.length=crowns.length=0
 }
 // Each camera (including the rear-view mirrors) has a different frustum.
 // Select instances for the pass without changing full bounds or physics.
 function cull(eye,frustum,shadow){
  for(const {sun,view,items,bounds,near,far} of stands){
   const {mesh,order}=shadow?sun:view;
   if(sun!==view)(shadow?view:sun).mesh.visible=false;
   const cast=shadow&&mesh.castShadow;
   const sphere=mesh.boundingSphere;
   mesh.visible=sphere.distanceToPoint(eye)<far+2&&(cast||frustum.intersectsSphere(sphere));
   if(!mesh.visible)continue;
   let n=0,dirty=false;
   for(let i=0;i<items.length;i++){
    const o=items[i],d=(eye.x-o.x)**2+(eye.y-o.y)**2+(eye.z-o.z)**2;
    if(d<near*near||d>=far*far)continue;
    // Include off-camera casters in the 44 m sun camera even on a hairpin.
    const b=bounds[i];
    if(!frustum.intersectsSphere(b)&&(!cast||b.distanceToPoint(shadowLight.target.position)>33))continue;
    if(order[n]!==i){
     order[n]=i;dirty=true;
     mesh.setMatrixAt(n,o.matrix);mesh.instanceColor.setXYZ(n,o.tint,o.tint,o.tint)
    }
    n++
   }
   if(dirty)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
   mesh.count=n;mesh.visible=n>0
  }
 }
 function overhead(){
  // Restore full crowns after the previous riding view compacted the buffers.
  for(const {sun,view,items,far} of stands)if(far>=100){
   const {mesh,order}=sun;
   view.mesh.visible=false;
   for(let i=0;i<items.length;i++)if(order[i]!==i){
    order[i]=i;
    mesh.setMatrixAt(i,items[i].matrix);
    const c=items[i].tint;mesh.instanceColor.setXYZ(i,c,c,c)
   }
   mesh.count=items.length;mesh.visible=mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {load,woods,plant,stone,inside,finish,cull,overhead,parkingWoods,
  verge(x,y,z,h,tall){
   clearing.push(()=>place(tall?'Shield':'Fern0',[x,y-.03,z],h,h,h,roll()*TAU,.81+roll()*.59))
  },
  contact(x,z,r,value){contacts.push([x,z,r,value])},
  bay(x,z,yaw){bays.push({x,z,s:sin(yaw),c:cos(yaw)})},
  detailed:()=>!!kit,light:s=>hillLightShader(s,kit.maps),
  shade(s){if(kit)hillSoilShader(s,kit.maps)}}
})();
