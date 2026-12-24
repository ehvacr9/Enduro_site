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
     if(mode==='loading')setLoading(round(data.progress*.4),'計算山稜與溪谷');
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

// Build the entire riding world once. A region ID also determines its
// random seed, so construction order must match the original region IDs.
const tileCount=rows*cols;
const regionCount=tileCount+tracks.reduce((n,t)=>n+Math.ceil((t.to-t.from)/34),0);
let builtRegions=0;
async function buildAllRegions(){
 const makeTile=terrainTileBuilder(),saved=seed;
 let lastPaint=performance.now();
 function regionSeed(id){
  seed=(695+Math.imul(id,2654435761))>>>0
 }
 async function progress(label){
  const percent=builtRegions<=tileCount?18+round(26*builtRegions/tileCount)
   :44+round(38*(builtRegions-tileCount)/(regionCount-tileCount));
  await paintLoading(percent,label+' '+builtRegions+' / '+regionCount);
  lastPaint=performance.now()
 }
 try{
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   // 舊地塊依原座標取種子，向北、向東擴圖不改變已存在的樹木與路面。
   const oldRow=j-1,original=i<34&&oldRow>=10;
   regionSeed(original?(oldRow-10)*34+i:oldRow>=0&&i<37?5000+oldRow*37+i:9000+builtRegions);
   makeTile(i,j);
   foliageFloor(i,j,!original&&(i<34||oldRow<15||i>=37));
   builtRegions++;
   if(performance.now()-lastPaint>72)await progress('建立全圖地表與林木')
  }
  for(const track of tracks)for(let s=track.from;s<track.to;s+=34){
   const end=min(track.to,s+34);
   regionSeed(34*48+builtRegions-tileCount);
   if(track.id<31){ground(s,end);forest(s,end)}
   builtRegions++;
   if(performance.now()-lastPaint>72)await progress('建立全線車轍與植被')
  }
  if(builtRegions!==regionCount)throw Error('場景數量不符');
  await progress('全圖建置完成')
 }finally{seed=saved}
}
