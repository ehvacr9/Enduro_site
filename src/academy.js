// The practice world shares riding physics and lighting, but has no forest roads or traffic.
function buildAcademy(root){
 const {start,end,stop,stations,point}=academy;
 const ground=mesh(root,new T.PlaneGeometry(4600,4600),0x749553,3275,-.045,200);
 ground.rotation.x=-PI/2;ground.receiveShadow=true;
 // Sample the same varying width that constrains the bike. No seams at either bend.
 function ribbon(l,r,y,color){
  const v=[],indices=[];
  for(let i=-6;i<=Math.ceil(end)+6;i++){
   const q=point(start+i),w=width(q.s),j=v.length/3;
   for(const d of [l(w),r(w)]){
    const [x,z]=offset(q,d);
    v.push(x+q.fx*(i-clamp(i,0,end)),y,z)
   }
   if(j)indices.push(j-2,j-1,j,j,j-1,j+1)
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const strip=mesh(root,geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
  strip.receiveShadow=true
 }
 ribbon(w=>-w-.65,w=>w+.65,0,0x52585b);
 for(const side of [-1,1]){
  ribbon(w=>side*w-.09,w=>side*w+.09,.009,0xfff5d2);
  ribbon(w=>side*(w+.22)-.1,w=>side*(w+.22)+.1,.01,0x85e1ca)
 }
 const batches=new Map(),pose=new T.Object3D();
 function place(geometry,color,x,y,z,w,h,d,yaw=0){
  pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);pose.scale.set(w,h,d);pose.updateMatrix();
  if(!batches.has(geometry))batches.set(geometry,[]);
  batches.get(geometry).push([pose.matrix.clone(),new T.Color(color)])
 }
 function block(m,d,y,l,w,h,color){
  const q=point(start+m),[x,z]=offset(q,d);
  place(boxGeo,color,x,y,z,w,h,l,-q.heading)
 }
 for(let m=6;m<end;m+=6){
  const w=width(start+m);
  for(const side of [-1,1]){
   block(m,side*(w+.48),.02,2.9,.32,.04,0xf48542);
   if(m%18===0)block(m,side*(w+1.8),.48,.18,.18,.96,0xfff6df)
  }
 }
 for(const m of [0,end-1])for(let row=0;row<3;row++)for(let i=0;i<20;i++)
  block(m+.5*row,i*.5-4.75,.012,.5,.5,.015,(row+i)%2?0x202731:0xfbf6ee);
 for(const side of [-1,1]){
  block(stop,side*3,.013,14,.24,.018,0xff802c);
  block(stop+7*side,0,.013,.35,6.24,.018,0xff802c)
 }
 for(let d=12;d<50;d+=7)block(stop-d,0,.012,.22,5.8,.016,0xffcc75);
 // Numbered overhead gates and a dedicated braking box.
 const labels=[[0,'起步'],...stations.slice(1,-1),[stop,'停穩再起步'],[end,'終點']];
 for(const [i,[m,label]] of labels.entries()){
  const q=point(start+m),w=width(q.s)+1.35;
  for(const side of [-1,1]){
   block(m,w*side,2.65,.36,.36,5.3,0x153b3a);
   block(m,w*side,1.1,.39,.39,1.55,0xff8936)
  }
  block(m,0,5.1,.35,2*w+.4,.42,0x163b3b);
  const c=canvas(768,144),g=c.getContext('2d');
  g.fillStyle='#103332';g.fillRect(0,0,768,144);
  g.fillStyle=m>=stop?'#ffa255':'#70ebc6';g.fillRect(0,132,768,12);
  g.font='bold 76px Microsoft JhengHei, sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(label,384,69);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sign=mesh(root,new T.PlaneGeometry(7.2,1.35),new T.MeshBasicMaterial({map:tex}),q.x-.21*q.fx,5.15,q.z-.21*q.fz);
  sign.rotation.y=-q.heading
 }
 const tree=new T.ConeGeometry(1,1,8),hillGeo=new T.IcosahedronGeometry(1,1);
 for(let i=0;i<110;i++){
  const a=i*2.4,r=570+70*sin(7*a);
  place(hillGeo,i%2?0x658754:0x527763,3275+r*cos(a),-16,200+r*sin(a),107,60+32*cos(i),114,a)
 }
 for(let i=0;i<380;i++){
  const x=3275+370*sin(i*32.61),z=200+285*cos(i*1.81);
  if(academy.project(x,z).dist<21)continue;
  const h=5+3*sin(i*5.1);
  place(boxGeo,0x725237,x,h*.25,z,.38,h*.5,.38);
  place(tree,i%2?0x285d49:0x416f43,x,h*.68,z,h*.32,h,h*.32,i)
 }
 for(const [geometry,items] of batches){
  const batch=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),items.length);
  items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
  batch.receiveShadow=true;batch.castShadow=geometry!==hillGeo;root.add(batch)
 }
}
