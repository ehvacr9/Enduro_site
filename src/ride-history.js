// 個人紀錄與線上排行榜分開。同一格只保留最佳那一趟的資料。
const rideKey=({bike,route,weather,shelf=standings.user()?.shelf||''})=>'ghk/globes-v1/'+shelf+bikes[bike].code+'/'+route+'/'+weather;
const pointSize=10,segmentStart=16,fallPoint=32,rescuePoint=64;
// 定距取樣，轉折、倒車及救援保留點。每點 20 bytes，沒有逐幀的物件配置或磁碟操作。
class RideTrace{
 constructor(){
  this.data=new Int16Array(pointSize*2048);this.n=0;
  this.spacing=.6;this.peak=0;this.falls=0
 }
 compact(){
  // 極長的繞路逐次降低直線解析度，不截斷終點或連接救援前後的兩段。
  const a=this.data;
  let kept=0;
  for(let i=0;i<this.n;i+=pointSize){
   if(i%(pointSize*2)&&!(a[i+5]&(segmentStart|fallPoint|rescuePoint)))continue;
   a.copyWithin(kept,i,i+pointSize);kept+=pointSize
  }
  this.n=kept;this.spacing*=2
 }
 sample(q,t,flags=0,corner=false){
  const speed=max(q.v,q.walk.speed)*3.6;
  this.peak=max(this.peak,speed);
  if(flags&fallPoint)this.falls++;
  if(!flags&&!corner&&(q.x-this.x)**2+(q.z-this.z)**2<this.spacing**2)return;
  if(this.n===this.data.length&&this.n>=32768*pointSize)this.compact();
  if(this.n===this.data.length){
   const next=new Int16Array(this.n*2);next.set(this.data);this.data=next
  }
  const a=this.data,i=this.n,cs=floor(t*100+1e-6);
  this.x=q.x;this.z=q.z;
  a[i]=round(q.x*10);a[i+1]=round(q.z*10);
  a[i+2]=cs&65535;a[i+3]=cs>>>16;a[i+4]=round(speed*10);
  a[i+5]=(q.neutral?0:q.gear)|flags|(q.stand>.5?128:0);
  a[i+6]=round(q.heading*1000);a[i+7]=round(q.lean*1000);
  a[i+8]=round((q.pitch+q.lift)*1000);a[i+9]=round(q.height*10);
  this.n+=pointSize
 }
 pack(){return this.data.slice(0,this.n)}
}
const rideHistory=(()=>{
 const cards=new Map(),volatile=new Map();
 let dbPromise,temporary=false,pending=Promise.resolve();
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
  await pending;
  if(!temporary)try{
   for(const card of await read())cards.set(card.id,card)
  }catch{temporary=true}
  for(const [id,card] of cards){
   const old=before.get(id);
   if(old?.count!==card.count||old.best?.time!==card.best?.time)return true
  }
  return false
 }
 function update(id,old,run){
  const previous=old?.best;
  const improved=!!run.best&&(!previous||run.best.time<previous.time);
  const card={...old,id,first:old?.first||run.first,count:(old?.count||0)+1,here:(old?.here??old?.count??0)+1,best:improved?run.best:previous};
  if(improved)card.remote=false;
  return {card,improved,previous:previous?.time}
 }
 async function save(id,run){
  let result;
  if(!temporary)try{
   const db=await database();
   // 同一讀寫交易比較、加計完騎和更換軌跡，避免不同分頁以慢成績覆蓋快成績。
   await new Promise((resolve,reject)=>{
    const tx=db.transaction(['cards','paths'],'readwrite'),store=tx.objectStore('cards'),req=store.get(id);
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    req.onsuccess=()=>{
     result=update(id,req.result,run);
     store.put(result.card);
     if(result.improved)tx.objectStore('paths').put(run.path,id)
    }
   })
  }catch{temporary=true}
  if(temporary){
   result??=update(id,cards.get(id),run);
   if(result.improved)volatile.set(id,run.path)
  }
  cards.set(id,result.card);
  return {...result,temporary}
 }
 function finish(config,first){
  const id=rideKey(config),run={first};
  if(!record.assisted){
   // 最後一個檢查點在物理步內觸發，比一般的 recordTrip() 早一步。
   recordTrip();
   const trace=record.trace;
   trace.sample(p,elapsed,0,true);
   run.path=trace.pack();
   run.best={time:floor(elapsed*100+1e-6),date:Date.now(),metres:trip.metres,
    peak:trace.peak,falls:trace.falls,rescues,rain:config.rainPercent,splits:record.splits.slice()}
  }
  record.trace=null;
  pending=pending.then(()=>save(id,run));
  return pending
 }
 // 交易內重新讀取本機值，避免同步途中剛完騎的紀錄被舊回應蓋過。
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
  if(volatile.has(id))return volatile.get(id);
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
 return {finish,load,path,merge,entry:read,get:id=>cards.get(id),get temporary(){return temporary}}
})();
