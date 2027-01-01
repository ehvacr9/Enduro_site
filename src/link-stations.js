// OSM amenity=fuel ways 1266493880 and 1266493879, WGS84 longitude first.
// A short forecourt connects each mapped site to the simplified carriageway.
const linkStations=(()=>{
 const sites=[
  ['台亞林口二交北站',121.355080457,25.058013371,'忠義路二段 718 號'],
  ['台亞林口二交南站',121.354095543,25.062443557,'忠義路三段 167 號']
 ];
 const stops=[];
 let scenery;
 function prepare(route,X,Z){
  for(const [name,lon,lat,address] of sites){
   const map=linkouGeo.project(lon,lat),x=map.x-X,z=map.z-Z;
   const q=route.nodes.reduce((a,n)=>hypot(n.x-x,n.z-z)<hypot(a.x-x,a.z-z)?n:a);
   const distance=hypot(x-q.x,z-q.z),fx=(x-q.x)/distance,fz=(z-q.z)/distance;
   stops.push({name,address,entryX:x-11*fx,entryZ:z-11*fz,x,z,y:q.y,s:q.s,fx,fz,heading:atan2(fx,-fz),q,distance,gas:true});
   route.roads.moveTo(q.x,q.z);route.roads.lineTo(x,z)
  }
 }
 function apron(x,z){
  for(const a of stops){
   const u=x-a.q.x,v=z-a.q.z;
   if(abs(u)>92||abs(v)>92)continue;
   const along=u*a.fx+v*a.fz,side=v*a.fx-u*a.fz;
   const edge=max(abs(side)-10,-along,along-a.distance-10);
   if(edge>19)continue;
   return {a,along,side,edge,y:a.y+a.q.rise*(u*a.q.fx+v*a.q.fz)*(1-smooth(4,17,along))}
  }
 }
 function surface(x,z,main){
  const k=apron(x,z);
  if(!k||k.edge>0||k.along<4&&main)return main;
  const {a,side,along,y}=k;
  return {s:a.s,d:side,dist:0,head:a.heading,y,x,z,gas:true}
 }
 function sign(parent,x,y,z,heading,text,color='#12564e'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,128);
  g.strokeStyle=g.fillStyle='#fff7da';g.lineWidth=6;g.strokeRect(6,6,500,116);
  g.font='bold 55px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,66,474);
  const obj=group(parent,x,y,z);obj.rotation.y=-heading;
  const face=new T.MeshBasicMaterial({map:texture(canvas)});
  for(const dir of [-1,1]){
   const panel=put(obj,new T.Mesh(new T.PlaneGeometry(4.8,1.2),face),0,3.8,dir*.045);
   if(dir<0)panel.rotation.y=PI
  }
  for(const d of [-2,2])box(obj,0xa1a9a4,d,1.4,0,.11,3.7,.11);
  return obj
 }
 function show(active){
  if(active&&!scenery){
   scenery=group(world);
   for(const a of stops){
    const {q,distance,heading}=a;
    const pos=[],idx=[];
    for(let i=0;i<=32;i++){
     const d=4+(distance+6)*i/32;
     for(const side of [-10,10]){
      const x=q.x+a.fx*d-a.fz*side,z=q.z+a.fz*d+a.fx*side;
      pos.push(x,apron(x,z).y+.017,z)
     }
     const n=2*i;if(i)idx.push(n-2,n-1,n,n,n-1,n+1)
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    put(scenery,new T.Mesh(geo,mat(0x928f82))).receiveShadow=true;
    const yard=group(scenery,a.x,a.y,a.z);yard.rotation.y=-heading;
    box(yard,0xf3eee3,0,4.35,0,16,.55,12);
    box(yard,0xe55529,0,4.58,0,16.1,.26,12.1);
    for(const d of [-5,5]){
     box(yard,0xf7efdf,d,2,0,.55,4.25,.6);
     for(const z of [-2,2]){
      box(yard,0xe75527,d,.85,z,.85,1.7,1);
      box(yard,0x163933,d,1.24,z,.93,.53,1.04)
     }
    }
    sign(scenery,q.x+a.fx*8-q.fx*7,q.y,q.z+a.fz*8-q.fz*7,q.heading,'加油站 · '+(q.fx*a.fz-q.fz*a.fx>0?'右轉':'左轉'),'#aa391e');
    sign(scenery,a.x+a.fx*4,a.y,a.z+a.fz*4,heading,a.name,'#aa391e')
   }
   scenery.updateMatrixWorld(true)
  }
  if(scenery)scenery.visible=active
 }
 return {prepare,stops,apron,surface,show,sign}
})();
