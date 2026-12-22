// The worker keeps the field for mesh generation. Use exactly the same
// deterministic builders for the synchronous fallback and the worker.
function regionWorkerCode(){
 const builders=[rand,cellKey,litterField,geoData,Batch,terrainTileBuilder,foliageFloor,
  softMesh,ground,clearRoad,forest].map(fn=>fn.toString()).join('\n');
 return loadThree.toString()+'\nloadThree();\n'+workerCode().replace('/* region builders */',()=>builders)
}
let regionWorker=null,epoch=0;
const pending=new Set(),ready=new Map();
function stopStreaming(error){
 console.warn('Region worker unavailable',error);
 regionWorker?.terminate();regionWorker=null;
 pending.clear();ready.clear()
}
function receiveRegion({data}){
 if(data.epoch!==epoch)return;
 const region=regions[data.id];
 pending.delete(region);
 if(!resident.has(region)&&region.distance<132)ready.set(region,data)
}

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
   url=URL.createObjectURL(new Blob([regionWorkerCode()],{type:'text/javascript'}));
   worker=new Worker(url,{name:'enduro-field'});
   worker.onmessage=({data})=>{
    if(data.progress!=null){
     if(mode==='loading')$('loadBar').style.width=data.progress+'%';
     return
    }
    URL.revokeObjectURL(url);
    regionWorker=worker;
    worker.onmessage=receiveRegion;
    worker.onerror=e=>{e.preventDefault();stopStreaming(e.message)};
    H=data.H;S=data.S;D=data.D;worldBuilt=true;
    document.documentElement.dataset.field='worker';
    resolve()
   };
   worker.onerror=e=>{e.preventDefault();stop();reject(Error(e.message))};
   worker.postMessage({tracks,STRIDE,topo,towerXY,pinsByName,filmingRoads,twinLines,terrainSeeds,mainForestSeeds})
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
 function region(x,z,radius,job,build){
  regions.push({x,z,radius,job,build,id:regions.length})
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  region(X0+(i+.5)*side,Z0+(j+.5)*side,23,{i,j},()=>{
   makeTile(i,j);foliageFloor(i,j)
  })
 }
 for(const track of tracks)for(let s=track.from;s<track.to;s+=34){
  const end=min(track.to,s+34),center=at((s+end)/2);
  region(center.x,center.z,38,{s,end},()=>{ground(s,end);forest(s,end)})
 }
}
function attachRegion(data){
 const materials={flat,canopyMaterial,brushMaterial,trailMat,trackMat};
 for(const item of data.meshes){
  const g=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(item.attributes)){
   g.setAttribute(name,new T.BufferAttribute(attr.array,attr.itemSize,attr.normalized))
  }
  if(item.index)g.setIndex(new T.BufferAttribute(item.index,1));
  g.boundingSphere=new T.Sphere(V(...item.center),item.radius);
  const o=mesh(world,g,materials[item.material]);
  o.userData.bed=item.bed;
  o.castShadow=item.cast;o.receiveShadow=item.receive;
  chunks.push(o)
 }
 for(const args of data.trunks)trunk(...args);
 for(const args of data.brushes)registerBrush(...args)
}
function buildRegion(region,data){
 const saved=seed,first=chunks.length,stemStart=stems.length;
 activeRegion=region;region.cells=[];
 seed=(695+Math.imul(region.id,2654435761))>>>0;
 try{if(data)attachRegion(data);else region.build()}finally{seed=saved;activeRegion=null}
 region.local=!data;ready.delete(region);
 region.meshes=chunks.slice(first);
 region.stems=stems.slice(stemStart);
 for(const mesh of region.meshes){
  if(mesh.material===trailMat&&mesh.geometry.attributes.position.count===65*65)mesh.userData.fullIndex=mesh.geometry.index;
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
   if(mesh.material===trailMat){
    if(region.local)mesh.geometry.setIndex(null);
    else if(mesh.userData.fullIndex)mesh.geometry.setIndex(mesh.userData.fullIndex)
   }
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
 epoch++;pending.clear();ready.clear();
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
 for(const r of ready.keys())if(r.distance>=132)ready.delete(r);
 unloadRegions(expired);
 queue.sort((a,b)=>b.distance-a.distance)
}
function streamRegions(position){
 planRegions(position);
 // Bound the message backlog during flight. Finish at most one non-urgent
 // upload per frame, and never wait on a worker for the collision area.
 if(regionWorker){
  for(let i=queue.length-1;i>=0&&pending.size<3;i--){
   const r=queue[i];
   if(pending.has(r)||ready.has(r)||(mode!=='fly'&&r.distance<12))continue;
   pending.add(r);
   regionWorker.postMessage({epoch,id:r.id,...r.job})
  }
 }
 let changed=false;
 while(queue.length){
  const r=queue.at(-1),data=ready.get(r);
  if((mode==='fly'||r.distance>=12)&&(changed||(regionWorker&&!data)))break;
  queue.pop();buildRegion(r,data);changed=true
 }
 return changed
}
async function warmRegions(position){
 planRegions(position);
 const count=queue.length;
 let lastPaint=performance.now();
 while(queue.length){
  const r=queue.pop();buildRegion(r,ready.get(r));
  if(performance.now()-lastPaint>40){
   await paintLoading(94+round(4*(1-queue.length/count)),'載入起點周圍林道');
   lastPaint=performance.now()
  }
 }
}
