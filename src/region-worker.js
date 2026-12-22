// Included inside the field worker's initialization scope by build.mjs.
// Geometry is generated here without a renderer or a WebGL context.
const T=self.THREE;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=c=>new T.Color(c);
const blobGeo=new T.DodecahedronGeometry(1,0);
const grid=new Map();
const range=(a,b)=>mix(a,b,rand()),pick=a=>a[floor(rand()*a.length)];
let seed=0;
const chunks=[],trunks=[],brushes=[];
const flat='flat',canopyMaterial='canopyMaterial',brushMaterial='brushMaterial',
 trailMat='trailMat',trackMat='trackMat',world=null;
function mesh(parent,geometry,material){return {geometry,material,userData:{}}}
function trunk(...args){trunks.push(args)}
function registerBrush(...args){brushes.push(args)}

buildField(progress=>self.postMessage({progress}));
self.postMessage({H,S,D});
for(const track of tracks)for(const q of track.list){
 if(!q.size)continue;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const key=cellKey(q.x+12*i,q.z+12*j);
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push(q)
 }
}
const makeTile=terrainTileBuilder();
self.onmessage=({data})=>{
 const {changes,id,epoch,i,j,s,end}=data;
 if(changes){
  for(let k=0;k<changes.length;k+=2)H[changes[k]]=changes[k+1];
  return
 }
 seed=(695+Math.imul(id,2654435761))>>>0;
 if(i!=null){makeTile(i,j);foliageFloor(i,j)}
 else{ground(s,end);forest(s,end)}
 const buffers=[];
 const meshes=chunks.map(o=>{
  const g=o.geometry,b=g.boundingSphere,attributes={};
  for(const [name,{array,itemSize,normalized}] of Object.entries(g.attributes)){
   attributes[name]={array,itemSize,normalized};
   buffers.push(array.buffer)
  }
  // Never detach the worker's shared tile index.
  const index=g.index?.array.slice();
  if(index)buffers.push(index.buffer);
  return {attributes,index,center:b.center.toArray(),radius:b.radius,material:o.material,
   bed:!!o.userData.bed,cast:!!o.castShadow,receive:!!o.receiveShadow}
 });
 self.postMessage({id,epoch,meshes,trunks,brushes},buffers);
 chunks.length=trunks.length=brushes.length=0
};
