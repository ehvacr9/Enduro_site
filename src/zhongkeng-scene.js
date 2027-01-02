// Mesh and wheel samples share the same diagonal and heights. Batch stationary props per grove.
function buildZhongkengScene(root,{route,height,terrain,origin,x0,z0,nx,nz,teaRow,yard,creek,stream,index}){
 let seed=198408;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=list=>list[floor(random()*list.length)],Y=(x,z)=>height(origin+x,z),margin=route.margin;
 const chunks=[],shade=new Uint8Array(terrain.length),groves=new Map();
 const clay=new T.Color(0xaf633b),loam=new T.Color(0x704129),floorColor=new T.Color(0x4e552e),
  grass=new T.Color(0x809246),stone=new T.Color(0x958272),wet=new T.Color(0x534539),tone=new T.Color();
 const detail=canvas(256,256),ctx=detail.getContext('2d');
 ctx.fillStyle='#dcdad2';ctx.fillRect(0,0,256,256);
 for(let i=0;i<11000;i++){
  const r=random()**6*2.7+.36;
  ctx.fillStyle=pick(['#654c3359','#80613d59','#ffffffa8','#f5f0d48c']);
  ctx.fillRect(random()*256,random()*256,r,r*.76)
 }
 const map=new T.CanvasTexture(detail);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=2;
 const groundMat=new T.MeshLambertMaterial({vertexColors:true,map}),matte=new T.MeshLambertMaterial();
 const cube=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,0),pole=new T.CylinderGeometry(.61,1,1,6),
  blade=new T.ConeGeometry(1,1,4),object=new T.Object3D(),up=V(0,1,0),v=V();
 function put(geo,c,x,y,z,w,h,d,yaw=0,tilt=0,near=false,align=false){
  const gx=floor(x/128),gz=floor(z/128),key=gx*100+gz;
  let cell=groves.get(key);
  if(!cell){
   cell={x:gx*128+64,z:gz*128+64,batches:new Map()};groves.set(key,cell)
  }
  const id=geo.id*2+Number(near);
  let batch=cell.batches.get(id);
  if(!batch){batch={geo,near,items:[]};cell.batches.set(id,batch)}
  object.position.set(origin+x,y,z);object.scale.set(w,h,d);
  if(align)object.quaternion.setFromUnitVectors(up,v.normalize());
  else object.rotation.set(0,yaw,tilt,'YXZ');
  object.updateMatrix();batch.items.push([object.matrix.clone(),c])
 }
 function beam(c,a,b,r,geo=pole){
  v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  put(geo,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length(),r,0,0,false,true)
 }
 function shadow(x,z,r){
  for(let i=round(x-r);i<=x+r;i++)for(let j=round(z-r);j<=z+r;j++){
   const k=index(i,j);shade[k]=max(shade[k],round(130*max(0,1-((x-i)**2+(z-j)**2)/r**2)))
  }
 }
 const foliage=[0x365126,0x4f682a,0x5a7433,0x263f24,0x3c582a,0x67823c];
 for(let z=-120;z<1400;z+=5)for(let x=-443;x<315;x+=5){
  const a=x+random()*5,b=z+random()*5,m=margin[index(a,b)];
  if(m<1.8||yard(a,b)||teaRow(a,b)||b<55&&a> -98&&a<30||b>75&&b<165&&a> -41&&a<18)continue;
  const y=Y(a,b),h=6+random()*8,r=h*.29,t=random()*TAU;
  put(pole,0x564434,a,y+h*.36-.55,b,.22,h*.78,.22);
  put(crown,pick(foliage),a,y+h*.76,b,r,h*.31,r*1.16,t,.19);
  if(m<6){
   const depth=1+random()*2;
   put(crown,pick(foliage),a+cos(t)*.67,y+depth*.46,b+sin(t)*.67,1.32,depth*.66,1.44,t,.13,true);
   if(random()<.48){
    for(let j=0;j<5;j++){
     const u=a+random()-.5,w=b+random()-.5;
     beam(0x677942,[u,y-.4,w],[u+cos(t+j)*1.5,y+4+random()*3,w+sin(t+j)*1.2],.056);
    }
   }
   put(crown,pick(foliage),a+cos(t)*r*.7,y+h*.64,b+sin(t)*r*.7,r*.9,r*.63,r*.8,t);
   beam(0x584736,[a,y+2,b],[a+cos(t)*2.5,y+h*.65,b+sin(t)*2.5],.14);
   if(random()<.32)for(let n=0;n<5;n++)put(blade,pick(foliage),a+random()-.5,y+1,b+random()-.5,.18,3,.31,t+n,.54,true)
  }
  if(a>-350&&a<200&&b>-55&&b<1330)trunk([a+origin,y-.5,b],[a+origin,y+4,b],.22,.16);
  shadow(a-1,b-.7,r+1)
 }
 // Tea rows follow the fingers of cleared land, leaving the farm track open.
 for(let z=20;z<630;z+=3.2)for(let x=-125;x<135;x+=2.45){
  const a=x+sin(z*.018)*3;
  if(!teaRow(a,z)||margin[index(a,z)]<1.45)continue;
  put(crown,pick([0x567325,0x698827,0x82972b]),a,Y(a,z)+.34,z,1.12,.85,2.36,.056);
  registerBrush(origin+a,z,1,.89,.66)
 }
 for(const line of route.lines)for(const q of line){
  const x=q.u,z=q.z;
  if(yard(x,z)||z<25)continue;
  for(const side of [-1,1]){
   const d=(q.width+.4+random()*1.5)*side,a=x-q.fz*d,b=z+q.fx*d;
   if(margin[index(a,b)]<.25||yard(a,b))continue;
   const h=.26+random()**2*.89,y=Y(a,b);
   if(random()<.4)registerBrush(origin+a,b,.42,h,.36);
   for(let n=0;n<3;n++)put(blade,pick([0x768433,0xa1a448,0x445521,0x8b8a33]),a,y+h*.31,b,.075,h,.105,n*2+.3,.30+random()*.67,true);
   if(random()<.3)put(crown,pick(foliage),a,y+.22,b,.61,.51,.57,random()*6,.3,true)
  }
  if(random()<.19||creek(x,z)){
   const d=(random()-.5)*q.width*2.2,a=x-q.fz*d+q.fx*random()*.6,b=z+q.fx*d+q.fz*random()*.6,y=Y(a,b),r=.06+random()*.16;
   put(crown,pick([0x856c55,0x646252,0xbb9773]),a,y,b,r,r*.63,r,random()*6,.1,true);
   indexArea(cobbleGrid,{x:origin+a,z:b,r,top:y+r*.58},origin+a,b,r+.55)
  }
 }
 // Follow the sampled bed instead of placing a horizontal water plane through the slopes.
 const flow=[],faces=[];
 for(let j=0;j<=384;j++){
  const z=996+j/4,s=stream(z);
  for(let i=0;i<=12;i++){
   const x=s+(i-6)*.24,k=flow.length/3;
   flow.push(origin+x,Y(x,z)+zhongkengMap.depth(origin+x,z),z);
   if(i&&j)faces.push(k-14,k-1,k-13,k-13,k-1,k)
  }
  if(j%2===0){
   const a=s+(random()<.5?-1:1)*(.75+random()*1.53),r=.08+random()**2*.38,y=Y(a,z);
   put(crown,pick([0x554f49,0x786b5d,0x979486,0x454743]),a,y,z,r,r*.75,r*1.12,random()*6,.16,true);
   indexArea(cobbleGrid,{x:origin+a,z,r,top:y+r*.69},origin+a,z,r+.55)
  }
 }
 const water=new T.BufferGeometry();
 water.setAttribute('position',new T.Float32BufferAttribute(flow,3));water.setIndex(faces);water.computeVertexNormals();
 const streamMesh=new T.Mesh(water,new T.MeshPhongMaterial({color:0x68827b,specular:0xccc5a0,shininess:22,transparent:true,opacity:.66,depthWrite:false}));
 streamMesh.receiveShadow=true;root.add(streamMesh);
 // Lightly pressed tyre marks. Chunks follow trail distance, not the entire map.
 const tracks=canvas(64,256),ink=tracks.getContext('2d'),fade=ink.createLinearGradient(0,0,64,0);
 fade.addColorStop(0,'#30150600');fade.addColorStop(.45,'#30150664');fade.addColorStop(1,'#30150600');
 ink.fillStyle=fade;ink.fillRect(0,0,64,256);
 ink.fillStyle='#230f0555';
 for(let j=0;j<256;j+=8)for(let i=16;i<=40;i+=8)ink.fillRect(i,j+(i%16?3:0),6,3);
 const tread=new T.CanvasTexture(tracks);tread.wrapT=T.RepeatWrapping;
 const rutMat=new T.MeshBasicMaterial({map:tread,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const line of route.lines)for(let start=0;start<line.length-1;start+=48){
  const pts=[],uv=[],ix=[],stop=min(line.length-1,start+48);
  for(let i=start;i<stop;i++){
   const a=line[i],b=line[i+1];
   for(let j=0;j<(i===stop-1?6:5);j++){
    const t=j/5,m=mix(a.metres,b.metres,t);
    for(const sign of [-1,1]){
     const k=pts.length/3;
     for(let edge=0;edge<2;edge++){
      const d=sign*.43+(edge-.5)*.43+.08*sin(m*.69)+.12*cos(m*.3);
      const x=mix(a.u,b.u,t)-d*mix(a.fz,b.fz,t),z=mix(a.z,b.z,t)+d*mix(a.fx,b.fx,t);
      pts.push(origin+x,Y(x,z)+.009,z);uv.push(edge,m*.23)
     }
     if(i>start||j)ix.push(k-4,k-3,k,k-3,k+1,k)
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const m=new T.Mesh(g,rutMat),mid=line[floor((start+stop)/2)];
  root.add(m);chunks.push({m,x:mid.u,z:mid.z,near:true,r:35})
 }
 // Shared collision envelope for the practice logs, concrete culvert and exposed roots.
 const logGeo=new T.CylinderGeometry(1,1,1,12),pipe=new T.CylinderGeometry(1,1,1,20,1,true);
 function obstacle(x,z,r,half,type,pipeRun=false){
  const end=u=>({x:origin+u,y:Y(u,z)+r*(pipeRun?.74:.39),z,r}),a=end(x-half),b=end(x+half);
  const run={type,sign:1,s:zhongkengMap.project(origin+x,z).s,pipe:pipeRun};
  if(pipeRun){run.avoid=0;logs.push(run)}
  indexArea(woodGrid,{a,b,dx:2*half,dz:0,len:2*half,run},origin+x,z,half+1.1);
  const start=[x-half,a.y,z],finish=[x+half,b.y,z];
  beam(pipeRun?0xb9b8a8:0x63402b,start,finish,r,pipeRun?pipe:logGeo);
  if(pipeRun)beam(0x43413a,start,finish,r*.82,logGeo);
  else for(const sign of [-1,1])put(logGeo,0xc68e53,x+half*sign,sign<0?a.y:b.y,z,r*.82,.018,r*.82,0,PI/2);
  shadow(x,z,half)
 }
 obstacle(-24,112,.105,2.1,1);obstacle(-24,119,.15,2.1,1);obstacle(-24,133,.4,2.15,2,true);
 for(const [i,d] of [[0,.90],[0,.93],[3,.38],[9,.53]]){
  const q=route.lines[i][floor(route.lines[i].length*d)];obstacle(q.u,q.z,.07,.81,0)
 }
 const tire=new T.TorusGeometry(.33,.12,5,12);
 for(const x of [-29,-19,-9])for(let z=103;z<=143;z+=5){
  const y=Y(x,z);
  put(tire,0x25282a,x,y+.08,z,1,1,1,PI/2);
  put(pole,0xf2b252,x,y+.54,z,.046,1.07,.046);
  if(z<143)beam(0xe5c179,[x,y+.92,z],[x,Y(x,z+5)+.92,z+5],.029,cube)
 }
 // Field shelter, open gate and the long pale factory roof by the entrance.
 for(const x of [-33,-30])for(const z of [87,93]){
  const y=Y(x,z);put(cube,0xdad5bc,x,y+1.4,z,.08,2.8,.08);
  trunk([origin+x,y,z],[origin+x,y+2.8,z],.06,.06)
 }
 for(let i=-1;i<=1;i+=2)put(cube,0x287285,-31.5+i*.98,251,90,2.25,.12,7,0,-i*.29);
 put(cube,0x917254,-31.5,248.75,90,.84,.12,4);
 for(const x of [-1,14]){
  const y=Y(x,12);put(cube,0x818c84,x,y+1.7,12,.27,3.4,.27);
  for(let j=0;j<4;j++)put(cube,0x486457,x,y+.52+j*.44,14,.09,.096,4);
  trunk([origin+x,y,12],[origin+x,y+3.4,12],.15,.15)
 }
 put(cube,0xaaa999,-53,250,-4,55,13,101,-.54);
 put(cube,0xe5e3d4,-53,257,-4,57,1.3,104,-.54);
 // Collision segments follow the rotated building shell. Avoid registering a single long wall in thousands of grid cells.
 function wall(x,z,w,d,angle){
  const corner=(i,j)=>[origin+x+i*cos(angle)+j*sin(angle),250,z-i*sin(angle)+j*cos(angle)];
  const corners=[corner(-w,-d),corner(w,-d),corner(w,d),corner(-w,d)];
  for(let n=0;n<4;n++){
   const a=corners[n],b=corners[(n+1)%4],count=Math.ceil(hypot(b[0]-a[0],b[2]-a[2])/6);
   const pt=t=>{
    const x=mix(a[0],b[0],t),z=mix(a[2],b[2],t);
    return [x,height(x,z)+.8,z]
   };
   for(let i=0;i<count;i++)trunk(pt(i/count),pt((i+1)/count),.24,.24,5)
  }
 }
 wall(-53,-4,27.5,50.5,-.54);
 for(const [x,z] of [[-194,600],[-205,710],[67,689]]){
  const y=Y(x,z);
  for(const a of [-1,1])for(const b of [-1,1]){
   const leg=(h,s)=>[x+s*(4-.105*h),y+h,z+b*(4-.105*h)];
   const start=leg(0,a);start[1]=Y(start[0],start[2])-1;
   beam(0x747c75,start,leg(31,a),.28,cube);
   trunk([origin+start[0],start[1],start[2]],[origin+start[0],start[1]+6,start[2]],.21,.2);
   for(let h=0;h<28;h+=5)beam(0x7d8781,leg(h,a),leg(h+5,-a),.16,cube)
  }
  for(const h of [21,26,31])put(cube,0x8c938c,x,y+h,z,1.2,.54,14);
 }
 for(const [x,z,c] of [[-19,99,0xff9629],[13,95,0xff9629],[0,218,0xffe593],[-82,626,0xe99429],[-183,574,0xff9827],[-180,708,0xffe593],[-194,1145,0xff9827]]){
  const y=Y(x,z);put(pole,0x815739,x,y+.88,z,.07,1.9,.07);
  put(cube,c,x,y+1.61,z,1.01,.44,.1);
  for(const s of [-1,1])put(cube,0x272922,x,y+1.61+.078*s,z,.28,.075,.125,0,.62*s)
 }
 for(const cell of groves.values()){
  for(const batch of cell.batches.values()){
   const m=new T.InstancedMesh(batch.geo,matte,batch.items.length);
   batch.items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tone.setHex(c))});
   m.computeBoundingSphere();root.add(m);m.receiveShadow=true;
   chunks.push({m,x:cell.x,z:cell.z,near:batch.near,r:95});
   batch.items=null
  }
 }
 // Share index buffers across tiles and use coarser patches away from the player.
 const indices=new Map(),rim=[];
 // A downturned rim hides gaps against coarser neighbours during flight.
 for(let i=0;i<64;i++)rim.push(i);
 for(let i=0;i<64;i++)rim.push(i*65+64);
 for(let i=0;i<64;i++)rim.push(65*65-1-i);
 for(let i=0;i<64;i++)rim.push((64-i)*65);
 function patch(x,z,step){
  const n=64/step+1,count=n*n+(step===1?rim.length:0),pos=new Float32Array(count*3),uv=new Float32Array(count*2),rgb=new Uint8Array(count*3);
  if(!indices.has(n)){
   const ids=[];
   for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
    const a=j*n+i;ids.push(a,a+n,a+1,a+1,a+n,a+n+1)
   }
   if(step===1)for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length,a=n*n+i,b=n*n+j;
    ids.push(rim[i],rim[j],a,rim[j],b,a)
   }
   indices.set(n,new T.Uint16BufferAttribute(ids,1))
  }
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
   const a=x+i*step,b=z+j*step,t=index(a,b),m=margin[t],y=terrain[t];
   pos[k*3]=origin+a;pos[k*3+1]=y;pos[k*3+2]=b;
   uv[2*k]=a/6;uv[2*k+1]=b/6;
   const near=yard(a,b)||m<.1;
   tone.copy(teaRow(a,b)?grass:floorColor);
   if(near||m<1.4){
    const soil=creek(a,b)?wet:b>680&&b<747||b>970&&a>-120?stone:b<160||a> -65&&b<630?clay:loam;
    tone.lerp(soil,yard(a,b)?1:1-smooth(-.63,1.25,m));
   }
   tone.multiplyScalar((1-shade[t]/255)*(.81+.32*((t*16807%101)/101))*(near?1:1.08));
   rgb[3*k]=min(255,255*tone.r);rgb[3*k+1]=min(255,255*tone.g);rgb[3*k+2]=min(255,255*tone.b)
  }
  if(step===1)for(let i=0;i<rim.length;i++){
   const k=n*n+i,r=rim[i];
   for(let j=0;j<3;j++){
    pos[3*k+j]=pos[3*r+j]-(j===1?1.65:0);
    rgb[3*k+j]=rgb[3*r+j]
   }
   uv[k*2]=uv[r*2];uv[k*2+1]=uv[r*2+1]
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));geo.setIndex(indices.get(n));geo.computeVertexNormals();
  const m=new T.Mesh(geo,groundMat);m.receiveShadow=true;root.add(m);m.updateMatrixWorld(true);
  return m
 }
 const ground=[];
 for(let z=z0;z<z0+nz-1;z+=64)for(let x=x0;x<x0+nx-1;x+=64){
  ground.push({x,z,far:patch(x,z,4)})
 }
 let lastX=Infinity,lastZ=Infinity,lastRange=0;
 return cam=>{
  const x=cam.position.x-origin,z=cam.position.z,air=cam===airCam;
  const reach=air?cam.far:clamp(2.6/world.fog.density,105,cam.far);
  if(abs(lastX-x)+abs(lastZ-z)<3&&abs(lastRange-reach)<5)return;
  lastX=x;lastZ=z;lastRange=reach;
  for(const c of chunks){
   const d=(c.x-x)**2+(c.z-z)**2;
   c.m.visible=d<(c.r+(c.near?58:reach))**2;
   c.m.castShadow=!air&&d<123**2&&!c.near
  }
  for(const t of ground){
   const d=(t.x+32-x)**2+(t.z+32-z)**2,close=d<154**2;
   if(close&&!t.full)t.full=patch(t.x,t.z,1);
   if(t.full)t.full.visible=close;
   t.far.visible=!close&&d<(reach+48)**2
  }
 }
}
