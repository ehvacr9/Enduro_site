// 同步碼只放在本機與 HTTPS 請求正文，不寫入網址。
const playerAccount=(()=>{
 const beta=/* beta */false;
 const service='https://guanghua-enduro-ranks.fairaura1.chatgpt.site/v1/';
 const online=typeof location!=='undefined'&&location.origin==='https://guanghua-enduro.fairaura1.chatgpt.site';
 const identityKey='ghk/rider-v1';
 let rider,temporary=false;
 try{
  const saved=JSON.parse(localStorage.getItem(identityKey));
  if(saved?.name&&/^[0-9a-f]{32}$/.test(saved.code))rider=saved
 }catch{}
 function remember(user){
  if(user.uid){
   // 第一組身分沿用 0.0.42 的本機收藏。切換同步碼時分開讀寫，避免把別人的騎乘併入。
   try{
    if(!localStorage.getItem('ghk/first-player'))localStorage.setItem('ghk/first-player',String(user.uid));
    user.shelf=localStorage.getItem('ghk/first-player')===String(user.uid)?'':'u'+user.uid+'/'
   }catch{user.shelf='u'+user.uid+'/'}
  }
  rider=user;
  try{localStorage.setItem(identityKey,JSON.stringify(user));temporary=false}catch{temporary=true}
 }
 const errors={nickname:'限 1 到 14 字，至少一個文字或數字。可用空格、點、底線和短橫線。',taken:'玩家名稱已被使用。若是你的紀錄，請用同步碼取回。',code:'無法辨識同步碼，請檢查後重試。',busy:'請求過於頻繁，請稍後再試。'};
 async function api(action,data){
  if(!online)throw Error(beta?'請到 Beta 網站使用同步功能。':'請到正式網站使用同步功能。');
  try{
   const response=await fetch(service+action,{credentials:'omit',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(10500),method:'POST',body:JSON.stringify(data)});
   const value=await response.json();
   if(response.ok)return value;
   throw {reason:errors[value.error]}
  }catch(e){throw Error(e.reason||'無法連上線上服務，請稍後再試。')}
 }
 async function refresh(user){
  const info=await api('restore',{code:user.code});
  if(rider===user&&(info.name!==user.name||info.uid!==user.uid))remember({...info,code:user.code})
 }
 async function privateData(action,data,user){
  if(user.code!==rider?.code||!user.uid||temporary)throw Error('identity');
  return api(action,{...data,code:user.code})
 }
 // 未取名可直接騎乘。個人設定另存本機名稱，線上身分沿用私密同步碼。
 const aliasKey='ghk/display-name';
 let localName='';
 function nickname(raw){
  const text=String(raw||'').normalize('NFKC').trim().replace(/ +/g,' ');
  return /^[\p{L}\p{N}_. -]{1,14}$/u.test(text)&&/[\p{L}\p{N}]/u.test(text)?text:''
 }
 try{localName=nickname(localStorage.getItem(aliasKey))}catch{}
 function displayName(){return rider?.name||localName}
 function local(name){
  localName=nickname(name);
  try{localStorage.setItem(aliasKey,localName);return true}catch{return false}
 }
 async function identifyPlayer(name,restoreCode=null){
  const restore=restoreCode!==null;
  const code=restore?restoreCode.trim().toLowerCase():rider?.code||crypto.randomUUID().replaceAll('-','');
  if(rider&&!rider.uid&&code!==rider.code)await refresh(rider);
  const player=await api(restore?'restore':'player',{code,name});
  remember({name:player.name,code,uid:player.uid});librarySync.sync()
 }
 return {online,beta,refresh,privateData,get temporary(){return temporary},nickname,displayName,local,identifyPlayer,user:()=>rider}
})();
