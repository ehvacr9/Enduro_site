// Transfer the height, nearest-road and distance fields without copying buffers.
let fieldTask;
function prepareField(){
 if(worldBuilt)return Promise.resolve();
 if(fieldTask)return fieldTask;
 fieldTask=new Promise((resolve,reject)=>{
  let worker,url;
  function stop(){
   if(worker)worker.terminate();
   if(url)URL.revokeObjectURL(url)
  }
  try{
   url=URL.createObjectURL(new Blob([workerCode()],{type:'text/javascript'}));
   worker=new Worker(url,{name:'enduro-field'});
   worker.onmessage=({data})=>{
    if(data.progress!=null){
     if(mode==='loading')$('loadBar').style.width=data.progress+'%';
     return
    }
    stop();
    H=data.H;S=data.S;D=data.D;worldBuilt=true;
    document.documentElement.dataset.field='worker';
    resolve()
   };
   worker.onerror=e=>{e.preventDefault();stop();reject(Error(e.message))};
   worker.postMessage({tracks,STRIDE,topo,towerXY,pinsByName,filmingRoads})
  }catch(error){stop();reject(error)}
 }).catch(error=>{
  console.warn('Terrain worker unavailable',error);
  document.documentElement.dataset.field='main';
  buildField()
 });
 return fieldTask
}

// 32 m surface tiles and short road sections have separate spatial bounds.
const regions=[],resident=new Set();
let activeRegion=null,queue=[],originX=Infinity,originZ=Infinity;
function initRegions(){
 const makeTile=terrainTileBuilder();
 function region(x,z,radius,build){
  regions.push({x,z,radius,build,id:regions.length})
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  region(X0+(i+.5)*side,Z0+(j+.5)*side,23,()=>{
   makeTile(i,j);foliageFloor(i,j)
  })
 }
 for(const track of tracks)for(let s=track.from;s<track.to;s+=34){
  const end=min(track.to,s+34),center=at((s+end)/2);
  region(center.x,center.z,38,()=>{ground(s,end);forest(s,end)})
 }
}
function buildRegion(region){
 const saved=seed,first=chunks.length,stemStart=stems.length;
 activeRegion=region;region.cells=[];
 seed=(695+Math.imul(region.id,2654435761))>>>0;
 try{region.build()}finally{seed=saved;activeRegion=null}
 region.meshes=chunks.slice(first);
 region.stems=stems.slice(stemStart);
 for(const mesh of region.meshes){
  mesh.updateMatrix();mesh.matrixAutoUpdate=false
 }
 resident.add(region)
}
function unloadRegions(expired){
 if(!expired.length)return;
 const removed=new Set(),trees=new Set();
 for(const region of expired){
  for(const mesh of region.meshes){
   world.remove(mesh);
   // The index buffer is shared by other tiles of the same resolution.
   if(mesh.material===trailMat)mesh.geometry.setIndex(null);
   mesh.geometry.dispose();removed.add(mesh)
  }
  for(const [map,key,item] of region.cells){
   const cell=map.get(key),i=cell.indexOf(item);
   if(i>=0)cell.splice(i,1);
   if(!cell.length)map.delete(key)
  }
  for(const tree of region.stems)trees.add(tree);
  region.cells=region.meshes=region.stems=null;
  resident.delete(region)
 }
 chunks=chunks.filter(mesh=>!removed.has(mesh));
 let keep=0;
 for(const tree of stems)if(!trees.has(tree))stems[keep++]=tree;
 stems.length=keep
}
function clearRegions(){
 unloadRegions([...resident]);queue=[];originX=Infinity
}
function planRegions({x,z}){
 if((x-originX)**2+(z-originZ)**2<64)return;
 originX=x;originZ=z;queue=[];
 const expired=[];
 for(const region of regions){
  region.distance=hypot(x-region.x,z-region.z)-region.radius;
  if(resident.has(region)){
   const pinned=mode==='fly'&&flight.from==='ride'&&hypot(p.x-region.x,p.z-region.z)<120+region.radius;
   if(!pinned&&region.distance>184)expired.push(region)
  }else if(region.distance<132)queue.push(region)
 }
 unloadRegions(expired);
 queue.sort((a,b)=>b.distance-a.distance)
}
function streamRegions(position){
 planRegions(position);
 const until=performance.now()+3;
 let changed=false;
 while(queue.length&&(performance.now()<until||queue.at(-1).distance<12)){
  buildRegion(queue.pop());changed=true
 }
 return changed
}
async function warmRegions(position){
 planRegions(position);
 const count=queue.length;
 let lastPaint=performance.now();
 while(queue.length&&queue.at(-1).distance<101){
  buildRegion(queue.pop());
  if(performance.now()-lastPaint>40){
   await paintLoading(94+round(4*(1-queue.length/count)),'載入起點周圍林道');
   lastPaint=performance.now()
  }
 }
}
