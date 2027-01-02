let fieldTask,tileSurfaces;
function prepareField(){
 if(worldBuilt)return Promise.resolve();
 if(fieldTask)return fieldTask;
 fieldTask=new Promise((resolve,reject)=>{
  let worker,url,timer;
  function stop(){
   document.removeEventListener('visibilitychange',watch);
   clearTimeout(timer);
   if(worker)worker.terminate();
   if(url)URL.revokeObjectURL(url)
  }
  function fail(reason){
   stop();reject(Error(reason))
  }
  // WebView 可能在記憶體壓力下終止 Worker 而沒有 error 事件。
  // 僅對長時間無進度的前景工作啟用原有的主執行緒備援。
  function watch(){
   clearTimeout(timer);
   if(!document.hidden)timer=setTimeout(()=>fail('Terrain worker stopped responding'),30000)
  }
  try{
   url=URL.createObjectURL(new Blob([workerCode()],{type:'text/javascript'}));
   worker=new Worker(url,{name:'enduro-field'});
   worker.onmessage=({data})=>{
    watch();
    if(data.progress!=null){
     if(mode==='loading')setLoading(round(data.progress*.3),'計算山稜與溪谷');
     return
    }
    if(data.row!=null){
     if(mode==='loading')setLoading(13+round(4*data.row/data.count),'計算地表色彩與樹蔭');
     return
    }
    stop();
    H=data.H;S=data.S;D=data.D;tileSurfaces=data.surfaces;worldBuilt=true;
    document.documentElement.dataset.field='worker';
    resolve()
   };
   worker.onerror=e=>{e.preventDefault();fail(e.message)};
   worker.onmessageerror=()=>fail('Cannot read terrain data');
   worker.postMessage({tracks,STRIDE,topo,towerXY,pinsByName,filmingRoads,southEdge,palette:surfacePalette()});
   document.addEventListener('visibilitychange',watch);
   watch()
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
// 彎道間保留連續地表。只在路網及周圍兩圈地塊建立林木與碰撞體。
function forestDetailTiles(){
 const detail=new Uint8Array(tileCount);
 for(const track of tracks)for(const {x,z} of track.list){
  const i=floor((x-X0)/side),j=floor((z-Z0)/side),key=j*cols+i;
  if(detail[key]===2)continue;
  detail[key]=2;
  for(let y=max(0,j-2);y<=min(rows-1,j+2);y++)
   for(let a=max(0,i-2);a<=min(cols-1,i+2);a++)detail[y*cols+a]||=1
 }
 return detail
}
const regionCount=tileCount+tracks.reduce((n,t)=>n+Math.ceil((t.to-t.from)/34),0);
let builtRegions=0;
async function buildAllRegions(){
 const makeTile=terrainTileBuilder(),saved=seed,detail=forestDetailTiles();
 let sliceStart=performance.now();
 async function progress(label){
  const percent=builtRegions<=tileCount?18+round(26*builtRegions/tileCount)
   :44+round(38*(builtRegions-tileCount)/(regionCount-tileCount));
  setLoading(percent,label+' '+builtRegions+' / '+regionCount);
  // 主動讓出主執行緒給輸入及進度條，不要求每一批都等到下一次垂直同步。
  // 圖形驅動忙於連結材質或瀏覽器降低更新率時，地形仍能繼續建置。
  if(window.scheduler?.yield)await window.scheduler.yield();
  else await new Promise(resolve=>setTimeout(resolve,0));
  sliceStart=performance.now()
 }
 try{
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   makeTile(i,j);
   if(detail[j*cols+i])foliageFloor(i,j);
   builtRegions++;
   if(performance.now()-sliceStart>40)await progress('建立全圖地表與林木')
  }
  tileSurfaces=null;
  for(const track of tracks)for(let s=track.from;s<track.to;s+=34){
   const end=min(track.to,s+34);
   regionSeed(34*48+builtRegions-tileCount);
   if(track.id<31){ground(s,end);forest(s,end)}
   builtRegions++;
   if(performance.now()-sliceStart>40)await progress('建立全線車轍與植被')
  }
  if(builtRegions!==regionCount)throw Error('場景數量不符');
  await progress('全圖建置完成')
 }finally{seed=saved}
}
