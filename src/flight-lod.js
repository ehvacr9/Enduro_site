// 飛行遠景只在建場時生成。記下同一棵樹的樹冠，不重抽位置或顏色。
class ForestBatch extends Batch{
 crowns=[];
 crown(point,w,h,d,tone,rotation=0){
  this.crowns.push({point,w,h,d,tone,rotation})
 }
 rock(...args){
  this.crown(...args);super.rock(...args)
 }
 finish(material){
  const m=super.finish(material);
  if(m&&this.crowns.length)m.userData.crowns=this.crowns;
  return m
 }
}
// 每一片遠林共用一次繪製，近距離切回有樹幹、枝條及林下植被的原模型。
function distantCrowns(parts,shape,leaf){
 const count=parts.reduce((n,m)=>n+m.userData.crowns.length,0);
 const view=new T.InstancedMesh(shape,leaf,count),pose=new T.Object3D();
 let i=0;
 for(const m of parts){
  for(const {point,w,h,d,tone,rotation} of m.userData.crowns){
   pose.position.set(...point);pose.rotation.y=-rotation;
   pose.scale.set(w*1.08,h,d*1.08);pose.updateMatrix();
   view.setMatrixAt(i,pose.matrix);view.setColorAt(i++,batchColor(tone))
  }
  delete m.userData.crowns
 }
 view.computeBoundingSphere();
 return view
}
// Keep border vertices and material attributes exactly as indexed. A distant
// index alone still uploads the full vertex arrays for every unseen tile.
function groundLayout(index){
 const vertices=[...new Set(index)],offsets=new Map(vertices.map((id,i)=>[id,i]));
 return {vertices,faces:index.map(i=>offsets.get(i))}
}
function distantGround(parts,layout){
 const geo=new T.BufferGeometry(),stride=layout.vertices.length;
 for(const [name,attr] of Object.entries(parts[0].geometry.attributes)){
  const Type=name==='position'?Float32Array:attr.array.constructor;
  const n=attr.itemSize,values=new Type(parts.length*stride*n);
  let k=0;
  for(const m of parts){
   const src=m.geometry.attributes[name].array;
   if(name==='position'&&m.geometry.userData.worldSphere){
    const {x,y,z}=m.position,s=m.scale.x;
    for(const i of layout.vertices){
     values[k++]=src[i*3]*s+x;values[k++]=src[i*3+1]*s+y;values[k++]=src[i*3+2]*s+z
    }
    continue
   }
   for(const i of layout.vertices)for(let j=0;j<n;j++)values[k++]=src[i*n+j]
  }
  geo.setAttribute(name,new T.BufferAttribute(values,n,attr.normalized))
 }
 const Index=parts.length*stride>65535?Uint32Array:Uint16Array;
 const faces=new Index(parts.length*layout.faces.length);
 let k=0;
 for(let p=0;p<parts.length;p++)for(const i of layout.faces)faces[k++]=p*stride+i;
 geo.setIndex(new T.BufferAttribute(faces,1));geo.computeBoundingSphere();
 return new T.Mesh(geo,trailMat)
}
function prepareAirBlocks(){
 const groups=new Map(),a=flight;
 const leaf=new T.MeshLambertMaterial({flatShading:true});
 a.crown=new T.SphereGeometry(1,5,3);a.highCrown=new T.SphereGeometry(1,6,2);
 const layout=groundLayout(distantTileIndex(4,17).array);
 a.blocks=[];a.fine=[];
 for(const m of chunks){
  if(m.material===brushMaterial||m.userData.bed||m.material===trackMat)a.fine.push(m);
  const woods=!!m.userData.crowns;
  if(!woods&&(m.material!==trailMat||m.geometry.attributes.position.count!==17*17))continue;
  const q=m.geometry.boundingSphere,{x,z}=q.center;
  const key=[woods,floor(x/96),floor(z/96)].join(',');
  if(!groups.has(key))groups.set(key,{woods,parts:[],bounds:new T.Sphere()});
  const block=groups.get(key);
  block.parts.push(m);block.bounds.union(q)
 }
 for(const block of groups.values()){
  const view=block.woods?distantCrowns(block.parts,a.crown,leaf):distantGround(block.parts,layout);
  view.matrixAutoUpdate=false;view.visible=false;block.view=view;
  a.land.add(view);a.blocks.push(block)
 }
}
function useAirBlock(block,far){
 if(block.view.visible===far)return;
 block.view.visible=far;
 for(const m of block.parts)m.visible=!far
}
function restoreFlightDetail(){
 const a=flight;
 a.nearTiles.length=0;
 for(const b of a.blocks){
  useAirBlock(b,false);
  if(b.woods)b.view.geometry=a.crown
 }
 for(const m of a.trunks)m.visible=true;
 a.hills.visible=true;
 for(const r of a.beacons||[])if(r.rig)r.rig.root.visible=true;
 for(const {geo,full} of a.details)if(geo.index!==full)geo.setIndex(full);
 for(const m of a.tiles)if(m.geometry.index!==m.userData.fullIndex)m.geometry.setIndex(m.userData.fullIndex);
 for(const m of a.fine)m.visible=true;
 for(const {node} of cells.values())node.visible=true;
 a.lastTile.x=Infinity
}
// 依鏡頭至包圍球最近處的距離決定細節。進入和離開的門檻錯開，避免邊緣閃動。
function flightDetail(v,farPlane){
 const a=flight;
 // A stationary solo rider needs a new pose only at the detail boundary.
 // Evaluate before the 3 m terrain threshold, including slow close passes.
 if(!publicRoom.active)for(const r of a.beacons){
  const root=r.rig?.root;
  if(root&&trailTraffic.soloDetail(r,root.position.distanceToSquared(v))){
   r.rig.pose(r,1);root.updateMatrixWorld(true)
  }
 }
 if(a.lastTile.distanceToSquared(v)<9&&abs(a.lastFar-farPlane)<10)return;
 a.lastTile.copy(v);a.lastFar=farPlane;
 const crowded=publicRoom.active&&a.beacons.length>=12;
 const size=clamp(innerHeight*renderer.getPixelRatio()/612,1,1.8)*(crowded?.78:1)*(1-airBudget.tier*.085);
 // 遠山網格環繞整幅場景，當整個視錐都在林道範圍內時，略過這層外圈。
 const edge=min(v.x-X0,X0+landWidth-v.x,v.z-Z0,Z0+landDepth-v.z);
 const reach=farPlane*sqrt(1+(1+airCam.aspect**2)*Math.tan(airCam.fov*PI/360)**2)+24;
 a.hills.visible=edge<reach;
 // 整格都超出最遠視錐角才跳過。留出反射及兩次更新之間的移動距離。
 for(const {x,z,node,r} of cells.values())node.visible=(x-v.x)**2+(z-v.z)**2<(reach+r)**2;
 for(const m of a.trunks)m.visible=m.boundingSphere.distanceToPoint(v)<(m.visible?290:250)*size;
 // 信標獨立繪製，遠處保留車友位置和模型所有權，不必送出每個肢段。
 for(const r of a.beacons){
  if(r.remote)continue;
  const root=r.rig.root;
  root.visible=root.position.distanceToSquared(v)<((root.visible?240:210)*size)**2
 }
 for(const block of a.blocks){
  const {center,radius}=block.bounds;
  const limit=(block.woods?(crowded?70:125):190)*size+(block.view.visible?0:28);
  const d=center.distanceToSquared(v);
  useAirBlock(block,d>(radius+limit)**2);
  if(block.woods&&block.view.visible){
   const high=d>(radius+size*(block.view.geometry===a.highCrown?365:425))**2;
   block.view.geometry=high?a.highCrown:a.crown
  }
 }
 for(const m of a.fine){
  const {center,radius}=tileBounds(m.geometry);
  // In crowded low flight keep at least the riding radius for every near pass.
  // The track remains legible beyond the individual blades and gravel.
  const range=crowded?(m.material===trackMat?108:60):
   m.material===trackMat?185:m.material===brushMaterial?112:82;
  const limit=max(35,range*size)+(m.visible?12:0);
  m.visible=center.distanceToSquared(v)<(radius+limit)**2&&
    (!airBudget.tier||m.userData.rideBounds.box.distanceToPoint(v)<limit)
 }
 for(const {geo,full,far} of a.details){
  const {center,radius}=tileBounds(geo);
  const next=center.distanceToSquared(v)>(radius+max(36,size*(geo.index===full?62:52)))**2?far:full;
  if(geo.index!==next)geo.setIndex(next)
 }
 for(const m of a.tiles){
  const {center,radius}=tileBounds(m.geometry),index=m.geometry.index,full=m.userData.fullIndex;
  const gap=center.distanceTo(v)-radius;
  const next=gap>size*(index===farIndex?89:106)?farIndex:
   gap>max(35,size*(index===full?55:44))?distantIndex:full;
  if(next!==index)m.geometry.setIndex(next)
 }
 // 只在可見格或細節等級更新時重建候選清單。轉動鏡頭時沿用騎乘的包圍盒。
 a.nearTiles.length=0;
 for(const {node} of cells.values())if(node.visible){
  for(const m of node.children)if(m.visible&&m.userData.rideBounds)a.nearTiles.push(m)
 }
}
