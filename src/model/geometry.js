function mat(c){
 if(c.isMaterial)return c;
 if(!materials.has(c))materials.set(c,new T.MeshPhongMaterial({color:c,flatShading:true,shininess:32,specular:[steel,chrome,gold].includes(c)?0x777777:0x161616}));
 return materials.get(c)
}
function put(p,obj,x=0,y=0,z=0){p.add(obj);obj.position.set(x,y,z);return obj}
function group(p,x,y,z){return put(p,new T.Group(),x,y,z)}
function mesh(p,g,c,x,y,z){return put(p,new T.Mesh(g,mat(c)),x,y,z)}
function box(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 let o=mesh(p,boxGeo,c,x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);return o
}
function blob(p,c,x,y,z,w,h,d){let o=mesh(p,blobGeo,c,x,y,z);o.scale.set(w,h,d);return o}
function cylGeo(n,t=1){let id=n+':'+t;if(!geos.has(id))geos.set(id,new T.CylinderGeometry(t,1,1,n));return geos.get(id)}
function rod(p,c,a,b,r,r2=r,n=8){
 const v=V(...b).sub(V(...a)),o=mesh(p,cylGeo(n,r2/r),c);
 o.position.copy(v).multiplyScalar(.5).add(V(...a));o.scale.set(r,v.length(),r);o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
function pipe(p,c,points,r,n=8){for(let i=1;i<points.length;i++)rod(p,c,points[i-1],points[i],r,r,n)}
function ring(p,c,x,y,z,r,t,n=32){
 let id='t'+[r,t,n];if(!geos.has(id))geos.set(id,new T.TorusGeometry(r,t,8,n));
 let o=mesh(p,geos.get(id),c,x,y,z);o.rotation.y=PI/2;return o
}
function axle(p,c,x,y,z,r,w,n=16){return rod(p,c,[x-w/2,y,z],[x+w/2,y,z],r,r,n)}
function texture(c){let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
// 車身貼紙和胎壁只繪製一次。使用可直接讀取的畫布，減少 WebGL 上傳時等待繪圖完成。
function decalContext(c){return c.getContext('2d',{willReadFrequently:true})}
function drawLabel(cn,text,color,bg,font,limit=Infinity){
 const g=decalContext(cn);
 g.save();g.clearRect(0,0,512,128);
 if(bg){g.fillStyle=bg;g.fillRect(0,0,512,128)}
 g.font=font;g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
 g.translate(256,60);g.scale(min(limit,462/g.measureText(text).width),1.15);g.fillText(text,0,0);g.restore()
}
function label(p,text,color,x,y,z,w,h,side=1,tilt=0,bg='',font='italic 900 85px Arial',limit){
 const cn=canvas(512,128);drawLabel(cn,text,color,bg,font,limit);
 let o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(cn),transparent:true,depthWrite:false,side:T.DoubleSide}),x,y,z);
 // A flat decal cannot overlap itself. Draw both faces in a single pass.
 o.material.forceSinglePass=true;
 o.rotation.order='YXZ';o.rotation.y=side*PI/2;o.rotation.z=tilt;return o
}
// 以車側剖面擠出整流罩，橫向為 X，向前為 -Z
function fair(p,c,pts,w,center=0,bevel=.012){
 let sh=new T.Shape();pts.forEach(([f,y],i)=>i?sh.lineTo(f,y):sh.moveTo(f,y));sh.closePath();
 let geo=new T.ExtrudeGeometry(sh,{depth:w,bevelEnabled:!!bevel,bevelSegments:1,steps:1,bevelSize:bevel,bevelThickness:bevel});
 let o=mesh(p,geo,c,center-w/2,0,0);o.rotation.y=PI/2;return o
}
// 把沒有相對運動的幾何合併，保留輪組和懸吊的獨立節點
const solid=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,specular:0x202020,shininess:38});
const rigidGeometry=new WeakSet(),finishGroups=new WeakMap();
// 車庫用的局部處理。在合併前標記加工面，避免把整組引擎、前叉當成同一種金屬。
const machining={fastener:1,cut:2,seam:3,fin:4,header:5,can:6,tread:7,link:8,slider:9,anodized:10,cover:11,spoke:12,sprocket:13,mould:14};
function machined(o,kind){o.userData.machining=kind;return o}
// Three bits for the finish, five for local occlusion. Project inward
// from the axle / crankcase so cavities remain dark under diffuse light.
function bakeFinish(o,frame){
 if(!o.isMesh)return;
 const g=o.geometry,mat=o.material;
 if(g.attributes.finishTag||!mat.vertexColors||mat.map||mat.transparent)return;
 const part=mat===tireFinish?1:mat===wheelFinish?6:finishGroups.get(o);
 if(!part&&mat!==solid)return;
 const {position:a,color:c}=g.attributes,tags=new Uint8Array(a.count);
 const shop=g.userData.machiningRanges||new Uint8Array(a.count);
 const family=o.userData.machining||(o.isInstancedMesh?machining.link:0);
 const local=new T.Matrix4().copy(frame.matrixWorld).invert().multiply(o.matrixWorld),v=V();
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).applyMatrix4(local);
  const x=abs(v.x),cradle=(1-smooth(.067,.202,x))*(1-smooth(.14,.398,abs(v.z)))*(1-smooth(.115,.33,abs(v.y-.49)));
  const group=g.userData.surfaceRanges?.[i]||part||0;
  const peak=max(c.getX(i),c.getY(i),c.getZ(i));
  const type=group===1?1:peak<.034&&group!==2?7:group||((peak-min(c.getX(i),c.getY(i),c.getZ(i)))>.14?2:6);
  const hub=(mat===wheelFinish)?(1-smooth(.028,.12,x))*(1-smooth(.05,.22,abs(v.y-.34))):0;
  tags[i]=32*type+round(31*max(cradle,.67*hub));
  // 不動騎乘、多人合批的 finishTag。高四位保留零件類別，低四位烘焙凹陷深度。
  const cut=shop[i]||family;
  let shade=0;
  if(cut===machining.tread)shade=peak<.009?.75:.04;
  else if(cut===machining.link)shade=abs(a.getX(i))<.006?.76:.18;
  else if(cut===machining.sprocket)shade=1-smooth(.02**2,.088**2,a.getY(i)**2+a.getZ(i)**2);
  else if(cut===machining.fastener)shade=.14;
  else if(cut===machining.seam)shade=.23;
  else if(type===5){
   const inset=1-smooth(.064,.154,x);
   shade=.34*inset+.26*(1-smooth(.48,.83,v.y))*inset;
   if(cut===machining.fin)shade=max(shade,.55)
  }else if((type===6||type===7)&&x<.145&&v.y>.34&&abs(v.z)<.78){
   shade=(1-smooth(.062,.145,x))*smooth(.34,.71,v.y)*(1-smooth(.45,.78,abs(v.z)))*.65
  }
  shop[i]=16*cut+round(15*max(shade,hub*.72))
 }
 delete g.userData.surfaceRanges;
 delete g.userData.machiningRanges;
 g.setAttribute('studioTag',new T.BufferAttribute(shareRigidBuffer(shop),1));
 g.setAttribute('finishTag',new T.BufferAttribute(shareRigidBuffer(tags),1))
}
// Only immutable, merged showroom parts. A dye, decal or animated attribute must
// keep its own storage. Normalized attributes also work in depth / mirror passes.
const rigidBuffers=new Map();
function shareRigidBuffer(data){
 // Sample only for lookup. Share a buffer only after an exact comparison.
 let key=data.constructor.name+':'+data.length;
 for(let i=0;i<data.length;i+=1+(data.length>>3))key+=':'+data[i];
 const previous=rigidBuffers.get(key);
 if(!previous){rigidBuffers.set(key,data);return data}
 for(let j=0;j<data.length;j++)if(previous[j]!==data[j])return data;
 return previous
}
function packGaragePart(o){
 const g=o.geometry;
 if(!rigidGeometry.delete(g)||g.userData.dyes)return;
 function pack(name,Type,k){
  const a=g.attributes[name].array,b=new Type(a.length);
  for(let i=0;i<a.length;i++){
   if(abs(a[i])>1||name==='color'&&a[i]<0)return;
   b[i]=round(a[i]*k)
  }
  g.setAttribute(name,new T.BufferAttribute(shareRigidBuffer(b),3,true))
 }
 pack('position',Int16Array,32767);
 pack('normal',Int8Array,127);
 // The palette is linear. Keep dark paint at 16 bits if a byte would
 // introduce visible banding, especially in the black tires and seat.
 const rgb=g.attributes.color.array;
 let byte=true;
 for(let i=0;i<rgb.length;i++){
  if(rgb[i]<.08&&abs(rgb[i]-round(rgb[i]*255)/255)>.00045){byte=false;break}
 }
 pack('color',byte?Uint8Array:Uint16Array,byte?255:65535);
 if(g.index)g.index.array=shareRigidBuffer(g.index.array)
}
// Only for the contiguous xyz arrays produced below. Accumulate area-weighted
// normals directly, before quantization. Keep Three's path for unindexed parts.
function rigidNormals(p,indices){
 const n=new Float32Array(p.length);
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3;
  const u=p[c]-p[b],v=p[c+1]-p[b+1],w=p[c+2]-p[b+2];
  const r=p[a]-p[b],s=p[a+1]-p[b+1],t=p[a+2]-p[b+2];
  const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r;
  n[a]+=x;n[a+1]+=y;n[a+2]+=z;
  n[b]+=x;n[b+1]+=y;n[b+2]+=z;
  n[c]+=x;n[c+1]+=y;n[c+2]+=z
 }
 for(let j=0;j<n.length;j+=3){
  const x=n[j],y=n[j+1],z=n[j+2],k=1/(sqrt(x*x+y*y+z*z)||1);
  n[j]*=k;n[j+1]*=k;n[j+2]*=k
 }
 return n
}
// 車架、輪框和鏈條共用一次配置。直接寫入最後的頂點與索引緩衝，避免換車時複製大型暫存陣列。
function mergeRigidParts(parent,parts,finish,indexed){
 if(!parts.length)return;
 let vertices=0,indices=0;
 for(const {geometry:g} of parts){
  vertices+=g.attributes.position.count;
  indices+=g.index?g.index.count:g.attributes.position.count;
  if(g.index)indexed=true
 }
 const pos=new Float32Array(vertices*3),col=new Float32Array(vertices*3);
 const faces=indexed?(vertices>=65535?new Uint32Array(indices):new Uint16Array(indices)):null;
 let offset=0,f=0;
 const v=V(),g=new T.BufferGeometry();
 for(const o of parts){
  o.updateMatrix();
  const {index,attributes}=o.geometry,a=attributes.position,c=o.material.color,base=offset/3;
  const group=finishGroups.get(o);
  if(group)(g.userData.surfaceRanges??=new Uint8Array(vertices)).fill(group,base,base+a.count);
  const stamp=o.userData.machining||(o.geometry.type==='CylinderGeometry'&&o.scale.x<=.011&&
   o.scale.y<.036&&o.material===materials.get(chrome)?machining.fastener:0);
  if(stamp)(g.userData.machiningRanges??=new Uint8Array(vertices)).fill(stamp,base,base+a.count);
  if(o.material.userData.dye)mapDyes(g,o,base);
  for(let j=0;j<a.count;j++){
   v.fromBufferAttribute(a,j).applyMatrix4(o.matrix).toArray(pos,offset);
   c.toArray(col,offset);offset+=3
  }
  if(index)for(let j=0;j<index.count;j++)faces[f++]=base+index.getX(j);
  else if(indexed)for(let j=0;j<a.count;j++)faces[f++]=base+j
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));
 g.setAttribute('color',new T.BufferAttribute(col,3));
 if(faces){
  g.setIndex(new T.BufferAttribute(faces,1));
  g.setAttribute('normal',new T.BufferAttribute(rigidNormals(pos,faces),3))
 }else g.computeVertexNormals();
 rigidGeometry.add(g);
 parent.remove(...parts);
 return mesh(parent,g,finish)
}
function bake(parent){
 const parts=parent.children.filter(o=>o.isMesh&&o.material.type==='MeshPhongMaterial'&&!o.material.map&&!o.material.vertexColors&&!o.material.transparent);
 mergeRigidParts(parent,parts,solid,false)
}
function geoData(xyz,color,uv,deferNormals=false){
 let geo=new T.BufferGeometry();
 for(let [id,values,size] of [['position',xyz,3],['color',color,3],['uv',uv,2]])if(values)geo.setAttribute(id,new T.Float32BufferAttribute(values,size));
 if(!deferNormals)geo.computeVertexNormals();return geo
}
function shadowTex(){
 let c=canvas(128,128),g=c.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64);
 f.addColorStop(0,'#090b0df0');f.addColorStop(.58,'#090b0d9a');f.addColorStop(1,'#090b0d00');g.fillStyle=f;g.fillRect(0,0,128,128);return texture(c)
}
const shadeTexture=shadowTex();
function shadow(p,x,z,w,d,alpha){
 let m=new T.MeshBasicMaterial({map:shadeTexture,transparent:true,opacity:alpha,depthWrite:false});
 let o=mesh(p,new T.PlaneGeometry(w,d),m,x,.003,z);o.rotation.x=-PI/2;return o
}
