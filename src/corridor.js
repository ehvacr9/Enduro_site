// Local rendering coordinates keep the corridor outside the two legacy terrain grids.
function makeCorridor(source,city=false){
 const base=(city?80:70)*STRIDE,regional=city&&typeof metro!=='undefined',X=city?90000:36000,Z=16000,grid=new Map(),cache=new Map(),live=new Map();
 const route={free:true,coastal:true,corridor:true,title:'林口台地聯絡道',short:'林口聯絡道',targets:[],cp:[],note:'沿黃線往返光華坑與水牛坑，經過出口會直接進入場地。',relief(){}};
 if(city)Object.assign(route,{city,title:'大台北・桃園',short:'北部路網',note:'從萬華出發，沿北部路網自由探索。'});
 let root,nodes=[],length=0,lastKey='';
 const key=(x,z)=>floor(x/40)+':'+floor(z/40);
 function tile(i,j){
  const id=i+'-'+j;
  if(!cache.has(id)){
   const data=source.tiles[id];
   if(!data)return null;
   if(cache.size>=32)cache.delete(cache.keys().next().value);
   cache.set(id,new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer))
  }
  return cache.get(id)
 }
 function dem(x,z){
  const u=(x+X)/400,v=(z+Z)/400,i=floor(u),j=floor(v),a=tile(i,j);
  if(!a)return regional?metro.elevation(x,z):0;
  const r=20*(u-i),t=20*(v-j),k=floor(t)*21+floor(r);
  return mix(mix(a[k],a[k+1],r%1),mix(a[k+21],a[k+22],r%1),t%1)/10
 }
 function build(){
  if(nodes.length)return;
  const raw=source.points;
  const labels={service:'便道',track:'水牛坑土路',unclassified:'頂湖聯絡道',residential:'社區道路'};
  for(let i=0;i<raw.length-1;i++){
   const [x,z,name]=raw[i],[u,v]=raw[i+1],n=Math.ceil(hypot(u-x,v-z)/3);
   for(let k=0;k<n;k++)nodes.push({x:mix(x,u,k/n)-X,z:mix(z,v,k/n)-Z,name:labels[name]||name})
  }
  nodes.push({x:raw.at(-1)[0]-X,z:raw.at(-1)[1]-Z,name:city?'光華坑':'水牛坑西口'});
  const near=i=>nodes[clamp(i,0,nodes.length-1)];
  for(let pass=0;pass<5;pass++){
   const smooth=nodes.map((q,i)=>i&&i<nodes.length-1?{...q,x:(near(i-1).x+2*q.x+near(i+1).x)/4,z:(near(i-1).z+2*q.z+near(i+1).z)/4}:q);
   nodes=smooth
  }
  for(const q of nodes)q.y=dem(q.x,q.z);
  // A terrain model contains the river bed, not the elevated bridge deck.
  if(city)for(let i=0;i<nodes.length;i++){
   if(!['華江橋','新海橋'].includes(nodes[i].name))continue;
   let j=i;while(j<nodes.length-1&&nodes[j].name===nodes[i].name)j++;
   const y=near(i-1).y,h=near(j).y;
   for(let k=i;k<j;k++)nodes[k].y=mix(y,h,(k-i)/(j-i))+4*sin(PI*(k-i)/(j-i));
   i=j
  }
  for(let pass=0;pass<12;pass++){
   const h=nodes.map((q,i)=>(near(i-2).y+near(i-1).y+2*q.y+near(i+1).y+near(i+2).y)/6);
   nodes.forEach((q,i)=>q.y=h[i])
  }
  route.roads=new Path2D();
  nodes.forEach((q,i)=>{
   const a=near(i-1),b=near(i+1);
   if(i)length+=a.size;
   q.metres=length;q.s=base+length;q.size=hypot(b.x-q.x,b.z-q.z);
   q.heading=atan2(b.x-a.x,a.z-b.z);q.fx=sin(q.heading);q.fz=-cos(q.heading);
   route.roads.lineTo(q.x,q.z);
   if(!q.size)return;
   q.dx=(b.x-q.x)/q.size;q.dz=(b.z-q.z)/q.size;q.rise=(b.y-q.y)/q.size;
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const id=key(q.x+40*u,q.z+40*v);
    if(!grid.has(id))grid.set(id,[]);
    grid.get(id).push(q)
   }
  });
  if(regional)metro.build(mainRoad);
  if(!city)linkStations.prepare({nodes,roads:route.roads},X,Z);
  const spawn=nodes[0],end=nodes.at(-1);
  Object.assign(route,{spawn,nodes,network:nodes,lines:[nodes],len:length,distance:length,
   spots:[{...spawn,name:city?'安':'光華坑'},{...end,name:city?'光華坑':'水牛坑西口'}],stages:[{a:base,b:end.s,dir:1,begin:0,end:length}]})
 }
 function point(s){
  if(regional&&metro.is(s))return metro.point(s);
  let i=0,j=nodes.length-1;
  while(i+1<j){const k=(i+j)>>1;if(nodes[k].s<=s)i=k;else j=k}
  const q=nodes[i],d=clamp(s-q.s,0,q.size);
  return {...q,x:q.x+d*q.dx,z:q.z+d*q.dz,y:q.y+d*q.rise,s,metres:s-base}
 }
 function project(x,z,y){return regional?metro.project(x,z,mainRoad(x,z),y):city?mainRoad(x,z):linkStations.surface(x,z,mainRoad(x,z))}
 function mainRoad(x,z){
  let best=Infinity,hit;
  for(const q of grid.get(key(x,z))||[]){
   const u=x-q.x,v=z-q.z,t=clamp(u*q.dx+v*q.dz,0,q.size);
   const r=(u-t*q.dx)**2+(v-t*q.dz)**2;
   if(r>=best)continue;
   best=r;hit={s:q.s+t,d:v*q.dx-u*q.dz,head:q.heading,y:q.y+t*q.rise,dist:sqrt(r),x:q.x+t*q.dx,z:q.z+t*q.dz}
  }
  return hit
 }
 function ride(x,z){
  const y=regional&&typeof p!=='undefined'&&metro.valid(p.s)&&hypot(x-p.x,z-p.z)<9?metro.point(p.s).y:null;
  return project(x,z,y)||project(x,z)
 }
 function height(x,z){
  const a=ride(x,z);
  return a&&a.dist<22?mix(a.y,dem(x,z),smooth(6,22,a.dist)):dem(x,z)
 }
 function mesh(parent,pos,idx,color){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=put(parent,new T.Mesh(g,mat(color)));m.receiveShadow=true;
  return m
 }
 function terrain(i,j){
  const pos=[],idx=[];
  for(let v=0;v<=40;v++)for(let u=0;u<=40;u++){
   const x=i*400+u*10-X,z=j*400+v*10-Z;
   let a=project(x,z);
   if(regional&&a?.layer>0)a=project(x,z,dem(x,z));
   const y=a&&a.dist<32?mix(a.y-1.8,dem(x,z),smooth(14,32,a.dist)):dem(x,z);
   const bay=linkStations.apron(x,z);
   pos.push(x,bay?min(y,bay.y-1.6):y,z);
   const n=v*41+u;if(v&&u)idx.push(n-42,n-1,n,n-42,n,n-41)
  }
  const land=mesh(root,pos,idx,0x638651);
  // Seed the vegetation per tile so that it stays put on backtracking.
  let seed=(i*73856093^j*19349663)>>>0;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const trees=[],faces=[];
  for(let n=0;n<540;n++){
   const x=i*400+rand()*400-X,z=j*400+rand()*400-Z;
   if(streets.built(i,j)||linkStations.apron(x,z)||(project(x,z)?.dist??100)<16)continue;
   const y=dem(x,z),r=2+rand()*3,h=r*(1.6+rand()),k=trees.length/3;
   if(y<1||city&&hypot(x-nodes[0].x,z-nodes[0].z)<65)continue;
   trees.push(x,y+h,z,x,y-3,z);
   for(let a=0;a<5;a++){
    const u=k+2+a,v=k+2+(a+1)%5;
    trees.push(x+r*cos(a*TAU/5),y+h*.35,z+r*sin(a*TAU/5));
    faces.push(k,v,u,k+1,u,v)
   }
  }
  if(trees.length)mesh(land,trees,faces,0x315f40);
  streets.tile(land,i,j,X,Z,dem,regional?project:mainRoad,city,mainRoad);
  return land
 }
 function stream(center=p){
  const i=floor((center.x+X)/400),j=floor((center.z+Z)/400),id=i+'-'+j;
  if(lastKey===id)return;
  lastKey=id;
  const wanted=new Set();
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const k=u+'-'+v;wanted.add(k);
   if(!live.has(k))live.set(k,terrain(u,v))
  }
  for(const [k,m] of live)if(!wanted.has(k)){root.remove(m);m.traverse(streets.dispose);live.delete(k)}
  root.updateMatrixWorld(true)
 }
 function road(){
  root=group(world);
  // Close both ends beneath the wheels and add short reflective posts on curves.
  for(const q of [nodes[0],nodes.at(-1)]){
   const pad=put(root,new T.Mesh(new T.BoxGeometry(16,.12,16),mat(0x514f49)),q.x,q.y-.08,q.z);
   pad.rotation.y=-q.heading
  }
  const posts=[],stripes=[],faces=[];
  for(let d=10;d<length;d+=22){
   const q=point(base+d);
   if(city&&d<35||streets.built(floor((q.x+X)/400),floor((q.z+Z)/400)))continue;
   for(const side of [-4.65,4.65]){
    const x=q.x-q.fz*side,z=q.z+q.fx*side,k=posts.length/3;
    for(let a=0;a<4;a++){
     const u=x+.13*cos(a*PI/2),v=z+.13*sin(a*PI/2);
     posts.push(u,q.y-.16,v,u,q.y+.89,v);
     stripes.push(u,q.y+.89,v,u,q.y+1.1,v);
     const m=k+2*a,n=k+2*((a+1)%4);
     faces.push(m,m+1,n,n,m+1,n+1)
    }
   }
  }
  mesh(root,posts,faces,0xf4f2e4);mesh(root,stripes,faces,0xff6324);
  for(let start=0;start<nodes.length-1;start+=100){
   for(const [lo,hi,h,c] of [[-8,8,-.04,0x9e8969],[-4,4,0,0x484c50],[-.075,.075,.025,0xffbd45],[-3.7,-3.58,.022,0xeeeade],[3.58,3.7,.022,0xeeeade]]){
    const pos=[],idx=[];
    for(let i=start;i<=min(nodes.length-1,start+100);i++){
     const q=nodes[i],n=pos.length/3;
     for(const limit of [lo,hi]){
      const d=limit*(city?mix(.58,1,smooth(18,30,q.metres)):1);
      pos.push(q.x-q.fz*d,q.y+h,q.z+q.fx*d)
     }
     if(n&&!(city&&q.metres<22&&h>0))idx.push(n-2,n-1,n,n,n-1,n+1)
    }
    mesh(root,pos,idx,c)
   }
  }
 }
 function fence(){
  const a=ride(p.x,p.z);
  if(a&&a.dist<(city&&a.s-base<21?2.2:a.minor?3.2:a.layer?4.3:6.5)){p.lastBay=a.gas?{x:p.x,z:p.z}:null;return}
  if(p.lastBay){p.x=p.lastBay.x;p.z=p.lastBay.z;p.v=p.vx=p.vz=0;return}
  const q=a||point(p.s);
  p.x=q.x;p.z=q.z;p.v=p.vx=p.vz=p.walk.speed=0;
 }
 function stop(){
  if(!city)linkStations.show(false);
  if(root){root.traverse(streets.dispose);world.remove(root);root=null}
  live.clear();cache.clear();lastKey='';
  if(plan===route){plan=trails[forestIndex];$('routeLabel').textContent=plan.short;$('routeDist').textContent=kmText(plan)}
 }
 function warm(back,target){
  if(root)return;
  build();road();root.visible=false;stream(target||(back?nodes.at(-1):nodes[0]))
 }
 function enter(){
  build();if(!root)road();root.visible=true;if(!city)linkStations.show(true)
 }
 return {route,build,point,project,ride,height,stream,fence,stop,enter,warm,get count(){return live.size},get visible(){return !!root?.visible}}
}
const corridor=makeCorridor(corridorData),wanhuaRoad=makeCorridor(cityData,true);
let cityRoad=wanhuaRoad;
