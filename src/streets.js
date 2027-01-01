// Scenic geometry is owned by each live 400 m terrain tile. Only lamps change per frame.
const streets=(()=>{
 const lights=new Set(),urban=new Set(),palette=[0xb8b2a5,0xe1d5bd,0xbda293,0xc8cbcc,0x8d9d9b,0x98a4ad,0xc1ae98];
 const key=(i,j)=>i+'-'+j;
 for(const [id,items] of Object.entries(cityData.features))if(items.filter(r=>r[0]===0||r[0]===1).length>=6)urban.add(id);
 const built=(i,j)=>urban.has(key(i,j));
 let windowMat,time=0;
 const phaseAt=s=>floor(s/40)%24;
 function colorAt(phase){
  const t=(time+phase)%24;
  return t<10?0:t<22?2:1
 }
 function approachSpeed(r){
  let speed=Infinity;
  for(const light of lights){
   if(light.s===undefined||colorAt(light.phase)===2)continue;
   const gap=light.s-r.point.s-7;
   if(gap< -2||gap>38)continue;
   if(gap<0&&r.speed>2)continue;
   speed=min(speed,sqrt(max(0,4*(gap-.5))))
  }
  return speed
 }
 function facade(){
  if(windowMat)return windowMat;
  const c=canvas(256,256),g=c.getContext('2d');
  g.fillStyle='#e4dfd5';g.fillRect(0,0,256,256);
  g.fillStyle='#bab9ad';
  for(let n=0;n<256;n+=16){g.fillRect(n,0,1,256);g.fillRect(0,n,256,1)}
  g.fillStyle='#576264';g.fillRect(26,35,203,150);
  g.fillStyle='#293f48';g.fillRect(32,40,190,139);
  g.fillStyle='#7897a2';g.fillRect(33,42,187,59);
  g.fillStyle='#c7c9c0';for(let n=0;n<4;n++)g.fillRect(32+n*62,40,5,138);
  g.fillRect(30,99,194,5);g.fillStyle='#94998f';g.fillRect(0,235,256,21);
  g.fillStyle='#f1ede5';g.fillRect(0,230,256,7);g.fillRect(141,147,85,56);
  g.fillStyle='#7a8789';g.beginPath();g.arc(171,175,22,0,TAU);g.fill();
  for(let i=0;i<5;i++)g.fillRect(200,155+i*8,19,4);
  const map=texture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
  return windowMat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 }
 const plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 function batch(){
  const vertices=[],colors=[],indices=[],uv=[],color=new T.Color();
  function quad(a,b,c,d,tint,u=1,v=1){
   const n=vertices.length/3;
   vertices.push(...a,...b,...c,...d);indices.push(n,n+1,n+2,n,n+2,n+3);
   uv.push(0,0,u,0,u,v,0,v);color.set(tint);
   for(let j=0;j<4;j++)colors.push(color.r,color.g,color.b)
  }
  function block(x,y,z,w,h,d,angle,tint){
   const ux=cos(angle)*w/2,uz=sin(angle)*w/2,dx=-sin(angle)*d/2,dz=cos(angle)*d/2;
   const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([s,t])=>[x+s*ux+t*dx,y,z+s*uz+t*dz]);
   const top=corners.map(([x,y,z])=>[x,y+h,z]);
   quad(...top,tint);
   for(let k=0;k<4;k++)quad(corners[k],corners[(k+1)%4],top[(k+1)%4],top[k],tint)
  }
  function finish(parent,material=plain){
   if(!vertices.length)return;
   const geom=new T.BufferGeometry();
   for(const [name,arr,k] of [['position',vertices,3],['color',colors,3],['uv',uv,2]])geom.setAttribute(name,new T.Float32BufferAttribute(arr,k));
   geom.setIndex(indices);geom.computeVertexNormals();
   const m=put(parent,new T.Mesh(geom,material));m.receiveShadow=true
  }
  return {quad,block,finish}
 }
 function lettering(parent,text,x,y,z,angle,w,h,bg='#12524a',ink='#fff9dc'){
  const c=canvas(512,128),g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=g.strokeStyle=ink;
  g.lineWidth=4;g.strokeRect(6,6,500,116);g.font='bold 76px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,68,474);
  const m=put(parent,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c)})),x,y,z);
  m.rotation.y=-angle;m.userData.ownedMaterial=true
 }
 const available=/* block manifest */{},districts=new Map();
 function district(i,j){
  const id=floor(i/10)+'_'+floor(j/10);
  if(!Object.hasOwn(available,id))return Promise.resolve([]);
  if(!districts.has(id)){
   if(districts.size>=6)districts.delete(districts.keys().next().value);
   districts.set(id,new Promise(done=>{
    const script=document.createElement('script');
    script.src='blocks/'+available[id]+'.js';
    script.onload=()=>{done(script.tiles||{});script.remove()};
    script.onerror=()=>{districts.delete(id);done({});script.remove()};
    document.head.append(script)
   }))
  }
  return districts.get(id).then(data=>data[i+'_'+j]||[])
 }
 function tile(parent,i,j,X,Z,dem,project,city,primary){
  const id=key(i,j),items=cityData.features[id]||[],solid=batch(),windows=batch(),{block,quad}=solid;
  const route=city?cityRoad.route:corridor.route;
  const local=route.nodes.filter(q=>floor((q.x+X)/400)===i&&floor((q.z+Z)/400)===j);
  const lightsHere=[],junctions=[],footprints=[];
  const roadY=(x,z)=>{const r=project(x,z);return r&&r.dist<16?r.y:dem(x,z)};
  function obstructed(points){
   for(let k=0;k<points.length;k++){
    const [x,z]=points[k],[u,v]=points[(k+1)%points.length],steps=Math.ceil(hypot(x-u,z-v)/4);
    for(let n=0;n<steps;n++){
     const a=mix(x,u,n/steps),b=mix(z,v,n/steps);
     if(project(a,b)?.dist<8||city&&hypot(a-route.spawn.x,b-route.spawn.z)<33||!city&&linkStations.apron(a,b))return true
    }
   }
   return false
  }
  function building(points,floors,seed,y){
   const h=y+floors*3.3;
   const avg=points.reduce((a,b)=>[a[0]+b[0]/points.length,a[1]+b[1]/points.length],[0,0]);
   for(let k=0;k<points.length;k++){
    const [x,z]=points[k],[u,v]=points[(k+1)%points.length];
    const w=hypot(x-u,z-v);
    if(w<.1)continue;
    windows.quad([x,y-3.3,z],[u,y-3.3,v],[u,h,v],[x,h,z],palette[seed],max(1,round(w/3.6)),floors+1);
    quad([x,h,z],[u,h,v],[avg[0],h,avg[1]],[avg[0],h,avg[1]],0x778588)
   }
   footprints.push(avg);
   block(avg[0],h,avg[1],3,1.7,3,0,0xa1adaa)
  }
  for(const [type,a,b,c,d,w] of items){
   if(type===0){
    const pts=[];let skip=false;
    for(let n=0;n<c.length;n+=2){
     const x=c[n]-X,z=c[n+1]-Z;
     if(project(x,z)?.dist<7||city&&hypot(x-route.spawn.x,z-route.spawn.z)<35||!city&&linkStations.apron(x,z)){skip=true;break}
     pts.push([x,z])
    }
    if(!skip&&pts.length>2&&!obstructed(pts))building(pts,a,b,roadY(...pts[0]));
    continue
   }
   const x=a-X,z=b-Z,q=project(x,z);
   if(type===1){
    if(city)continue;
    const u=c-X,v=d-Z,l=hypot(u-x,v-z);if(l<1)continue;
    const dx=(z-v)*w/(2*l),dz=(u-x)*w/(2*l),y=roadY(x,z)-.035,h=roadY(u,v)-.035;
    quad([x-dx,y,z-dz],[x+dx,y,z+dz],[u+dx,h,v+dz],[u-dx,h,v-dz],0x555958);
    continue
   }
   if(!q||q.dist>13||q.s-route.spawn.s<18)continue;
   const loc={...q,name:c};
   if(type===2)lightsHere.push(loc);
   if(type===3&&!junctions.some(n=>abs(n.s-q.s)<23))junctions.push(loc)
  }
  const at=(q,side,forward=0)=>[q.x+side*cos(q.heading)+forward*q.fx,q.z+side*sin(q.heading)+forward*q.fz];
  const near=(q,list,r)=>list.some(n=>abs(n.s-q.s)<r);
  function palm(x,y,z){
   block(x,y,z,.48,6.3,.48,.25,0x8d7255);
   for(let n=0;n<15;n++){
    const a=n*2.4,u=cos(a),v=sin(a),l=2.3+n%3*.45,t=y+6.2;
    const L=[x+u*l*.56-v*.33,t+1+n%2*.4,z+v*l*.56+u*.33];
    const R=[L[0]+v*.66,L[1]-.16,L[2]-u*.66];
    quad([x,t,z],L,[x+u*l,t+.55-(n%3)*.72,z+v*l],R,[0x366439,0x688742,0x477854][n%3])
   }
  }
  let prev=-1e9,prevLight=-1e9,prevPalm=-1e9;
  for(const q of local){
   const urbanRoad=built(i,j)||city&&q.metres<2600;
   const river=q.name==='華江橋'||q.name==='新海橋';
   const intersection=near(q,junctions,10)||near(q,lightsHere,12);
   if(q.metres<30||!city&&linkStations.apron(q.x,q.z))continue;
   const boulevard=q.name.includes('文化北路');
   if(boulevard&&!intersection&&q.size){
    const [x,z]=at(q,-6.1,q.size/2);
    block(x,q.y,z,2.4,.38,q.size+.12,q.heading,0xb8b09e);
    block(x,q.y+.34,z,1.85,.53,q.size+.03,q.heading,0x4c743f);
    block(x,q.y+.8,z,.93,.16,q.size*.55,q.heading,floor(q.metres/9)%2?0xc4665a:0xe6e7cc);
    if(q.s-prevPalm>15){palm(x,q.y+.4,z);prevPalm=q.s}
    const [u,v]=at(q,-11,q.size/2);
    block(u,q.y-.13,v,7.4,.11,q.size+.15,q.heading,0x595b5a)
   }
   if(q.metres-prev>=26&&!intersection){
    prev=q.metres;
    const side=round(q.metres/26)%2?1:-1;
    const [x,z]=at(q,side*5.9),angle=q.heading;
    block(x,q.y-.3,z,.17,8.1,.17,angle,0x65706d);
    const [u,v]=at(q,side*4.8);
    block(u,q.y+7.65,v,2.5,.12,.12,angle,0x616c69);
    const [lx,lz]=at(q,side*3.5);
    block(lx,q.y+7.48,lz,.86,.17,.43,angle,0xffedc0);
    if(urbanRoad&&!river){
     for(const sign of (boulevard?[1]:[-1,1])){
      const [a,b]=at(q,sign*17);
      if(footprints.some(([x,z])=>hypot(x-a,z-b)<17)||project(a,b)?.dist<10)continue;
      const corners=[[11,-9],[23,-9],[23,9],[11,9]].map(([d,f])=>at(q,d*sign,f));
      if(obstructed(corners))continue;
      const floors=q.name.includes('文化北路')?13:3+floor(q.metres/29)%5;
      building(corners,floors,floor(q.metres/27)%7,q.y);
      const [ax,az]=at(q,sign*10);
      const store=floor(q.s/27)%5;
      const [sx,sz]=at(q,sign*9.35,-6);
      lettering(parent,['早餐','茶行','機車行','五金','麵店'][store],sx,q.y+3.35,sz,angle,2.3,.9,['#b74722','#2a6138','#204478','#ad3225','#9e6921'][store]);
      block(ax,q.y+3.25,az,2.6,.26,17,angle,[0x974339,0x306155,0x286080][floor(q.s/30)%3])
     }
    }
   }
   if(q.size&&!intersection&&(urbanRoad||river)){
    for(const side of (boulevard?[1]:[-1,1])){
     const [u,v]=at(q,side*(river?5:6.6),q.size/2);
     block(u,q.y-.18,v,river?.35:3,river?1.12:.32,q.size+.2,q.heading,river?0xa7ada6:0xb8afa0);
     const [x,z]=at(q,side*4.85,q.size/2);
     block(x,q.y,z,.12,.04,q.size+.04,q.heading,0xc54333)
    }
   }
   if(river&&q.metres%24<3)block(q.x,.1,q.z,230,.05,30,q.heading,0x438087);
   if(q.s-prevLight>30&&near(q,lightsHere,2)){
    prevLight=q.s;
    const [x,z]=at(q,5.1);block(x,q.y-.35,z,.19,6.7,.19,q.heading,0x48534f);
    const [ax,az]=at(q,2.8);block(ax,q.y+6.15,az,5,.16,.16,q.heading,0x48534f);
    const [bx,bz]=at(q,1);block(bx,q.y+5.35,bz,2.1,.83,.36,q.heading,0x1b2827);
    block(x,q.y+1.45,z,.55,1.64,.36,q.heading,0x233033);
    for(let k=0;k<3;k++){
     const [ux,uz]=at(q,5.1,-.22);
     const low=put(parent,new T.Mesh(new T.SphereGeometry(.18,7,4),new T.MeshBasicMaterial()),ux,q.y+2.82-k*.54,uz);
     low.userData.ownedMaterial=true;
     const second={m:low,k,phase:phaseAt(q.s)};lights.add(second);low.userData.lamp=second;
     const [x,z]=at(q,.37+k*.63,-.22);
     const m=put(parent,new T.Mesh(new T.SphereGeometry(.23,8,5),new T.MeshBasicMaterial()),x,q.y+5.75,z);
     m.userData.ownedMaterial=true;
     const lamp={m,k,phase:phaseAt(q.s),s:k===0?q.s:undefined};lights.add(lamp);m.userData.lamp=lamp
    }
   }
  }
  for(const spot of junctions){
   const q=city?cityRoad.point(spot.s):corridor.point(spot.s);
   for(let k=-4;k<=4;k++){
    const [x,z]=at(q,k*.83,-5);
    block(x,roadY(x,z)+.035,z,.46,.026,2.1,q.heading,0xeee9d3)
   }
   if(spot.name&&spot.name!==q.name){
    const [x,z]=at(q,-5.7,-6);
    block(x,q.y-.3,z,.12,4.2,.12,q.heading,0x717874);
    lettering(parent,spot.name,x,q.y+3.8,z,q.heading,3.3,.73)
   }
  }
  if(city&&local.includes(route.spawn))studio(parent,route.spawn,solid,windows,at);
  if(city)metro.draw(i,j,parent,solid,lettering,primary);
  solid.finish(parent);windows.finish(parent,facade());
  district(i,j).then(records=>{
   if(!parent.parent||parent.userData.retired||!records.length)return;
   const shell=batch(),glass=batch();
   const shops=city?[metro.location(1),metro.location(2)]:[];
   for(const [kind,a,b,c] of records){
    if(kind===0){
     const ring=[];
     let blocked=false;
     for(let k=0;k<c.length;k+=2){
      const x=c[k]-X,z=c[k+1]-Z;
      if(city&&hypot(x-route.spawn.x,z-route.spawn.z)<33||shops.some(q=>hypot(x-q.x,z-q.z)<24)||!city&&linkStations.apron(x,z)){blocked=true;break}
      ring.push([x,z])
     }
     if(blocked||!city&&!local.length)continue;
     const [x,z]=ring[0];
     if(footprints.some(([u,v])=>hypot(u-x,v-z)<8))continue;
     const y=dem(x,z);
     let cx=0,cz=0;
     for(const [u,v] of ring){cx+=u;cz+=v}
     cx/=ring.length;cz/=ring.length;
     if(footprints.some(([u,v])=>hypot(u-cx,v-cz)<3)||project(cx,cz,y)?.dist<3.3)continue;
     for(let n=0;n<ring.length;n++){
      const [u,v]=ring[n],[r,t]=ring[(n+1)%ring.length];
      const near=project((u+r)/2,(v+t)/2,y);
      if(near&&near.dist<2.9){blocked=true;break}
     }
     if(blocked)continue;
     const roof=y+a;
     for(let n=0;n<ring.length;n++){
      const [u,v]=ring[n],[r,t]=ring[(n+1)%ring.length],width=hypot(r-u,t-v);
      glass.quad([u,y-3,v],[r,y-3,t],[r,roof,t],[u,roof,v],palette[b],max(1,round(width/3.6)),max(2,round(a/3.3)+1));
      shell.quad([u,roof,v],[r,roof,t],[cx,roof,cz],[cx,roof,cz],0x878887)
     }
     if(a>9)shell.block(cx,roof,cz,2.4,1.6,2.4,0,0xc0bcb2);
     continue
    }
    const q=project(a-X,b-Z);
    if(!q||q.dist>13||!city||!metro.is(q.s))continue;
    const h=q.heading,[x,z]=at(q,q.d<0?-5.35:5.35),y=q.y;
    if(kind===2){
     for(let n=-4;n<=4;n++){
      const [u,v]=at(q,n*.82);
      shell.block(u,y+.03,v,.43,.025,2.4,h,0xf0eadb)
     }
    }else if(kind===4){
     shell.block(x,y-.5,z,.12,3.4,.12,h,0x727879);
     shell.block(x,y+2,z,.8,.85,.12,h,0x207482);
     shell.block(x,y+2.32,z,.84,.12,.14,h,0xefefdb)
    }else{
     shell.block(x,y-.4,z,.15,6.4,.15,h,0x707776);
     if(kind===3)shell.block(x,y+6,z,1.8,.19,.4,h,0xffefc6);
     else{
      shell.block(x,y+4,z,.65,1.92,.55,h,0x263636);
      for(let k=0;k<3;k++){
       const m=put(parent,new T.Mesh(new T.SphereGeometry(.21,6,4),new T.MeshBasicMaterial()),x-.24*sin(h),y+5.53-.56*k,z+.24*cos(h));
       m.userData.ownedMaterial=true;
       const lamp={m,k,phase:phaseAt(q.s)};lights.add(lamp);m.userData.lamp=lamp
      }
     }
    }
   }
   shell.finish(parent);glass.finish(parent,facade());parent.updateMatrixWorld(true)
  })
 }
 function studio(parent,q,solid,windows,at){
  const {block}=solid,h=q.heading;
  const piece=(r,f,y,w,d,t,color)=>{
   const [x,z]=at(q,r,f);block(x,q.y+y,z,w,t,d,h,color)
  };
  for(const side of [-1,1]){
   for(let n=0;n<5;n++){
    const f=-4+n*7;
    piece(side*7.65,f,-.35,9,6.98,16,palette[n]);
    for(let level=1;level<=4;level++){
     const y=level*3.1+.8;
     piece(side*3.12,f,y,.1,5.7,2,0x27424c);
     piece(side*2.83,f,y-.2,.76,6.5,.18,0xacae9f);
     for(let k=-3;k<=3;k++)piece(side*2.94,f+k*.87,y,.08,.065,2,0xc9c5af);
     piece(side*2.7,f+2,y+.17,.65,1,.65,0xe1e2d9)
    }
    piece(side*3.11,f,0,.13,6.2,3,0x566268);
    for(let k=0;k<18;k++)piece(side*3.03,f,k*.16,.06,6.2,.027,0x85908b);
    piece(side*2.75,f,3.05,1.1,6.65,.2,n%2?0x2d705b:0xb6503e)
   }
  }
  piece(2.98,10,.05,.18,6.2,3,0x132828);
  piece(2.85,10,2.75,.23,6.3,.08,0xffda85);
  piece(2.32,10,3.34,1.8,6.6,.15,0xea5b24);
  piece(2.48,13.1,0,.22,.22,3.45,0x28403d);
  piece(2.48,6.9,0,.22,.22,3.45,0x28403d);
  const label=(text,r,f,y,w,t,a,bg,ink)=>{const [x,z]=at(q,r,f);lettering(parent,text,x,q.y+y,z,a,w,t,bg,ink)};
  label('安',1.53,10,3.72,6.45,1.05,h+PI/2,'#132f2f');
  label('安',1.68,12.7,1.75,3.03,.89,h,'#162b2c','#ffb56b');
  label('康定路46巷 6號',1.72,12.69,1.06,2.5,.48,h);
  label('安',2.84,10,1.81,4,.68,h+PI/2,'#253838','#ff8d49');
  for(let i=0;i<5;i++){
   piece(-2.5,4+i*1.3,0,.56,.56,.53,0xa05d3d);
   for(let n=0;n<5;n++){
    const [x,z]=at(q,-2.48,4+i*1.3);
    const a=n*TAU/5,tip=[x+.47*cos(a),q.y+1.1+.23*(n%3),z+.47*sin(a)];
    solid.quad([x,q.y+.43,z],[x+.22*cos(a-1),q.y+.87,z+.22*sin(a-1)],tip,[x+.22*cos(a+1),q.y+.87,z+.22*sin(a+1)],n%2?0x4e8538:0x7d994c)
   }
  }
  // Utility leads, shutters and parked scooters in the alley.
  for(let n=0;n<3;n++)piece(-1.1+n*.3,8,6.4+n*.2,.032,31,.032,0x243638);
  for(const f of [8.3,10.5,16]){
   for(const wheel of [-.64,.64]){
    const [x,z]=at(q,2.35,f+wheel);
    const tire=put(parent,new T.Mesh(new T.TorusGeometry(.26,.076,6,14),mat(0x192121)),x,q.y+.32,z);
    tire.rotation.y=PI/2-h;
    piece(2.35,f+wheel,.24,.2,.18,.18,0xa0a9a6)
   }
   piece(2.35,f,.39,.49,1.33,.32,f<9?0xe77b38:0x4f777d);
   piece(2.35,f-.18,.72,.46,.98,.13,0x1e3034);
   piece(2.35,f+.57,.6,.18,.21,.52,0x31383a);
   piece(2.35,f+.57,1.08,.8,.1,.09,0x162c32);
   piece(2.35,f-.63,.53,.36,.1,.12,0xde4229)
  }
  for(const side of [-1,1]){
   piece(side*2.83,9,.01,.33,30,.07,0x9d9a90);
   piece(side*2.56,9,.015,.09,30,.015,0xca4734)
  }
 }
 function dispose(o){
  o.userData.retired=true;
  o.geometry?.dispose();
  if(o.userData.lamp)lights.delete(o.userData.lamp);
  if(o.userData.ownedMaterial){o.material.map?.dispose();o.material.dispose()}
 }
 function frame(){

  for(const {m,k,phase} of lights){

   m.material.color.setHex(colorAt(phase)===k?[0xff2424,0xffb824,0x27ff9c][k]:0x303a38)
  }
 }
 return {tile,frame,built,dispose,approachSpeed,tick(dt){time+=dt}}
})();
