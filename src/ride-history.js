// 同一格只保留最佳那一趟的資料。
const rideKey=({bike,route,weather,shelf=playerAccount.user()?.shelf||''})=>'ghk/globes-v1/'+shelf+bikes[bike].code+'/'+route+'/'+weather;
const pointSize=10,segmentStart=16,fallPoint=32,rescuePoint=64;
const rideHistory=(()=>{
 const cards=new Map();
 let dbPromise,temporary=false;
 function database(){
  return dbPromise??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('ghk/ride-history',1);
   req.onupgradeneeded=()=>{
    req.result.createObjectStore('cards',{keyPath:'id'});
    req.result.createObjectStore('paths')
   };
   req.onerror=req.onblocked=()=>reject(Error('storage'));
   req.onsuccess=()=>{
    const db=req.result;
    db.onversionchange=()=>{db.close();dbPromise=null};
    resolve(db)
   }
  })
 }
 // 讀取地圖時一併取出統計，避免別的分頁剛破紀錄，顯示成舊時間配新路徑。
 async function read(id){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(id?['cards','paths']:'cards'),s=tx.objectStore('cards');
   const card=id?s.get(id):s.getAll(),path=id&&tx.objectStore('paths').get(id);
   tx.oncomplete=()=>resolve(id?{card:card.result,path:path.result}:card.result);
   tx.onabort=()=>reject(tx.error)
  })
 }
 async function load(){
  const before=new Map(cards);
  if(!temporary)try{
   for(const card of await read())cards.set(card.id,card)
  }catch{temporary=true}
  for(const [id,card] of cards){
   const old=before.get(id);
   if(old?.count!==card.count||old.best?.time!==card.best?.time)return true
  }
  return false
 }
 async function merge(rows){
  if(!rows.length)return;
  const db=await database(),changes=[];
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(['cards','paths'],'readwrite');
   const store=tx.objectStore('cards'),paths=tx.objectStore('paths');
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
   for(const row of rows){
    const {id,slot,best,path}=row,req=store.get(id);
    req.onsuccess=()=>{
     const old=req.result;
     if(!old&&!row.first)return;
     const card={...old,id,slot};
     if(row.first){
      card.first=min(row.first,old?.first??Infinity);
      card.here=max(old?.here??old?.count??0,row.own);
      card.count=card.here+row.total-row.own
     }
     if(best&&(!card.best||best.time<card.best.time||best.time===card.best.time&&
        (path||card.best.rev!==best.rev))){
      card.best=best;card.remote=!path;
      if(path)paths.put(path,id);else paths.delete(id)
     }
     if(old&&JSON.stringify(old)===JSON.stringify(card))return;
     store.put(card);changes.push(card)
    }
   }
  });
  for(const card of changes)cards.set(card.id,card)
 }
 async function path(id){
  try{
   let entry=await read(id);
   if(entry.card?.remote){
    await librarySync.download(id,entry.card.slot);
    entry=await read(id)
   }
   if(!entry.card?.best)return null;
   if(!temporary)cards.set(id,entry.card);
   return entry.path
  }catch{return null}
 }
 return {load,path,merge,entry:read,get:id=>cards.get(id),get temporary(){return temporary}}
})();
