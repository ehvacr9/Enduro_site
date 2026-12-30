// 僅將目前同步碼的資料交給私人端點。
const librarySync=(()=>{
 let busy=false,repeat=false,message='';
 function status(s){
  message=s;
  for(const el of document.querySelectorAll('[data-library]'))el.textContent=s
 }
 function configOf(slot,shelf){
  return {bike:slot>>4,route:slot>>2&3,weather:slot&3,shelf}
 }
 function encode(data){
  const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
  let s='';
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s)
 }
 async function download(id,slot){
  const user=playerAccount.user();
  if(!user||rideKey(configOf(slot,user.shelf))!==id)throw Error('identity');
  const {best,path}=await playerAccount.privateData('journey',{slot},user);
  const bytes=Uint8Array.from(atob(path),c=>c.charCodeAt(0));
  if(!bytes.length||bytes.length%20)throw Error('trace');
  await rideHistory.merge([{id,slot,best,path:new Int16Array(bytes.buffer)}])
 }
 async function sync(){
  if(!playerAccount.online)return;
  if(busy){repeat=true;return}
  const user=playerAccount.user();
  if(!user)return;
  busy=true;
  try{
   status('同步收藏與最佳紀錄中…');
   if(!user.uid){
    await playerAccount.refresh(user);
    if(!playerAccount.user()?.uid)throw Error('identity');
    repeat=true;return
   }
   const name='ghk/library-device';
   let device=localStorage.getItem(name);
   if(!device){
    device=crypto.randomUUID().replaceAll('-','');
    localStorage.setItem(name,device)
   }
   await rideHistory.load();
   if(rideHistory.temporary)throw Error('storage');
   const entries=[];
   for(let slot=0;slot<bikes.length*16;slot++){
    const config=configOf(slot,user.shelf),id=rideKey(config),card=rideHistory.get(id);
    const first=globes.first(config);
    if(first)entries.push([slot,first,card?.here??card?.count??0])
   }
   const data=await playerAccount.privateData('collection',{device,entries},user);
   const rows=data.entries.filter(row=>Number.isInteger(row.slot)&&row.slot>=0&&row.slot<bikes.length*16).map(row=>({...row,id:rideKey(configOf(row.slot,user.shelf))}));
   await rideHistory.merge(rows);
   $('shelves')?.dispatchEvent(new Event('library'));
   let uploads=0;
   for(const {slot,id,best} of rows){
    const local=rideHistory.get(id)?.best;
    if(!local||best&&best.time<=local.time)continue;
    const run=await rideHistory.entry(id);
    if(!run?.path||run.card.remote)throw Error('trace');
    // 大量舊收藏分批傳送，不佔滿同步 API 的速率限制。
    if(++uploads%50===0)await new Promise(resolve=>setTimeout(resolve,61000));
    const result=await playerAccount.privateData('record',{slot,best:run.card.best,path:encode(run.path)},user);
    await rideHistory.merge([{slot,id,best:result.best,path:result.accepted?run.path:null}])
   }
   $('shelves')?.dispatchEvent(new Event('library'));
   status('已同步 '+rows.length+' 顆水晶球與最佳紀錄')
  }catch{
   status('尚未同步，請檢查網路或瀏覽器儲存權限後重試。')
  }finally{
   busy=false;
   if(repeat){repeat=false;sync()}
  }
 }
 function init(){
  if(!playerAccount.online)return;
  window.addEventListener('online',sync);
  const user=playerAccount.user();
  // 跨裝置改名後，進站時更新玩家名稱，房間別名維持獨立。
  if(user?.uid)playerAccount.refresh(user).catch(()=>{});
  if(user)sync()
 }
 return {init,sync,download,get message(){return message}}
})();
