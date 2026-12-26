// 公開榜只讀取線上成績。同步碼只放在本機與 HTTPS 請求正文，不寫入網址。
const standings=(()=>{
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
 const errors={nickname:'限 1 到 14 字，至少一個文字或數字。可用空格、點、底線和短橫線。',taken:'暱稱已被使用。若是你的紀錄，請用同步碼取回。',code:'無法辨識同步碼，請檢查後重試。',busy:'請求過於頻繁，請稍後再試。',ticket:'本輪憑證已失效。',ride:'成績未通過時間與檢查點驗證。'};
 async function api(action,data){
  if(!online)throw Error(beta?'請到 Beta 網站使用測試排名。':'請到正式網站使用線上排名。');
  try{
   const response=await fetch(service+action,{credentials:'omit',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(10500),...(data?{method:'POST',body:JSON.stringify(data)}:{})});
   const value=await response.json();
   if(response.ok)return value;
   throw {reason:errors[value.error]}
  }catch(e){throw Error(e.reason||'無法連上排行榜，請稍後再試。')}
 }
 async function refresh(user){
  const info=await api('restore',{code:user.code});
  if(rider===user)remember({...info,code:user.code})
 }
 async function privateData(action,data,user){
  if(user.code!==rider?.code||!user.uid||temporary)throw Error('identity');
  return api(action,{...data,code:user.code})
 }
 // 進站與排行榜共用身分和同一個私密同步碼。未選擇線上登錄時只保留暱稱。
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
  try{localStorage.setItem(aliasKey,localName)}catch{}
 }
 async function identifyPlayer(name,restoreCode=null){
  const restore=restoreCode!==null;
  const code=restore?restoreCode.trim().toLowerCase():rider?.code||crypto.randomUUID().replaceAll('-','');
  if(rider&&!rider.uid&&code!==rider.code)await refresh(rider);
  const player=await api(restore?'restore':'player',{code,name});
  remember({name:player.name,code,uid:player.uid});librarySync.sync()
 }
 function start(){
  if(plan.free)return;
  if(!online){record.offline=true;return}
  const {route,weather,rainPercent:rain,bike}=runConfig;
  const run=record;
  run.ticket=api('start',{route,weather,rain,bike}).then(r=>r.ticket,()=>{
   if(record===run&&!run.assisted){
    run.offline=true;
    if(mode==='ride')tell('排行榜未連線，本輪不排名',3)
   }
   return null
  })
 }
 function cancel(){
  record.ticket?.then(ticket=>ticket&&api('cancel',{ticket})).catch(()=>{});
  record.ticket=null
 }
 const stamp=t=>String(floor(t/6000)).padStart(2,'0')+':'+pad(floor(t/100)%60)+'.'+pad(t%100);
 function report(r){
  if(record.result!==r)return;
  if($('rankResult'))$('rankResult').textContent=r.note;
  if(!$('modal').hidden)$('board')?.dispatchEvent(new Event('score'))
 }
 async function send(r){
  if(!rider||r.saving||r.saved||!r.ticket)return;
  const code=rider.code;
  r.note='正在登錄成績…';r.saving=true;
  try{
   const ticket=await r.ticket;
   if(!ticket){r.note='出發時未連上排行榜，本輪沒有計時憑證。';r.ticket=null;return}
   const result=await api('finish',{...r.ride,ticket,code});
   r.saved=true;r.note=result.improved?'已上榜　個人最佳':'已登錄　保留較快的成績';
   if(rider?.code===code)remember({...rider,code,name:result.name})
  }catch(e){r.note=e.message}
  finally{r.saving=false;report(r)}
 }
 function finish(){
  if(plan.free||record.assisted||check!==plan.targets.length||!Number.isFinite(elapsed)||elapsed<=0)return;
  const time=floor(elapsed*100+1e-6);
  const result={time,ticket:record.offline?null:record.ticket,ride:{time,rescues,splits:record.splits.slice(),assisted:false},
   note:!record.offline&&record.ticket?'開啟排行榜設定暱稱，即可登錄本輪。':'本輪未連線，成績未登錄。'};
  send(result);return result
 }
 function show(){
  const done=mode==='done',score=done&&record.result;
  if(mode==='ride')pauseRide();
  const close=()=>{if(done)showFinish();else{hideBox();root.remove()}};
  showBox('線上排行榜','<section id="board"></section>','返回',close);
  $('close').onclick=close;
  const root=$('board');
  root.innerHTML=`
   <div class="rankHeading"><b>TOP 10</b><span></span><select aria-label="排行榜路線"></select></div>
   <div class="rankScroll" tabindex="0">
    <form id="rankForm">
     <div class="rankControls"><input id="rankName" aria-label="公開暱稱" maxlength="28" placeholder="輸入公開暱稱" autocomplete="off" required>
      <button class="rankPrimary" id="rankSave">設定暱稱</button><button type="button" id="rankLookup">查排名</button>
      <button type="button" id="rankSync" aria-expanded="false">跨裝置</button></div>
     <div id="rankFeedback" role="status"></div>
    </form>
    <div id="syncPanel" hidden>
     <p>先在原裝置完成同步，再到新裝置貼上同步碼。首次綁定會合併本機收藏。持有者可讀取私人軌跡、改名和登錄成績，請妥善保管。</p>
     <div class="rankControls" id="myCode"><input aria-label="我的同步碼" type="password" readonly autocomplete="off">
      <button id="revealCode">顯示</button><button id="copyCode">複製同步碼</button><button id="refreshRecords">立即同步</button></div>
     <form class="rankControls" id="restoreForm"><input id="rankCode" type="password" required autocomplete="off" placeholder="貼上另一裝置的同步碼" aria-label="貼上同步碼">
      <button class="rankPrimary">同步紀錄</button></form>
    </div>
    <div id="syncState" role="status" data-library></div>
    <div id="scoreState" role="status"></div>
    <div class="rankRules">同路線、天氣與雨量取個人最佳，同分先登錄者優先。日期採台灣時間。救援照常計時，自駕與自由探索不計排名。</div>
    <div class="rankRow rankLabels"><span>名次</span><span>暱稱</span><span>車款</span><span class="rankDay">完騎日期</span><span>時間</span></div>
    <div id="rankList" aria-live="polite"></div>
   </div>
   <footer><h3>我的排名 <small></small></h3><div id="rankNear"></div></footer>`;
  const selector=root.querySelector('select'),input=$('rankName'),msg=$('rankFeedback');
  const info=$('scoreState'),list=$('rankList'),near=$('rankNear');
  const codeBox=$('myCode').querySelector('input');
  let focus='',request=0;
  root.querySelector('.rankHeading span').textContent=weatherText(wx);
  trails.forEach((t,i)=>{if(!t.free)selector.add(new Option(t.short,i,false,t===plan))});
  const current=()=>root===$('board')&&!$('modal').hidden;
  function profile(){
   focus=input.value=displayName();
   $('rankSave').textContent=rider?'更新暱稱':'設定暱稱';
   $('myCode').hidden=!rider;
   codeBox.type='password';codeBox.value='';$('revealCode').textContent='顯示';
   msg.textContent=temporary?'瀏覽器無法保存身分，請立即複製同步碼。':rider?'目前使用「'+rider.name+'」':beta?'Beta 排名與收藏獨立保存，請勿輸入正式站同步碼。':'公開暱稱、車款、完騎日期與成績。收藏與最佳軌跡僅供自己同步。'
  }
  function row(r,anchor){
   const line=document.createElement('div');line.className='rankRow'+(r.focus?' mine':'');
   const put=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;line.append(el);return el};
   put('b',String(r.place).padStart(2,'0'));put('strong',r.name);put('span',bikes[r.bike]?.name??'其他車款');
   const date=put('time',r.date?.replaceAll('-','/')||'—');
   date.className='rankDay';
   if(r.date){date.dateTime=r.date;date.title='完騎日期（台灣時間）'}
   put('time',stamp(r.time));
   if(anchor){
    const gap=(r.time-anchor.time)/100;
    put('small',r.focus?'個人最佳':(gap>0?'+':'')+gap.toFixed(2)+' s')
   }
   return line
  }
  function empty(target,label){
   const el=document.createElement('div');el.className='rankEmpty';el.textContent=label;target.replaceChildren(el)
  }
  async function draw(){
   const seq=++request;
   const own=!focus||focus===rider?.name;
   root.querySelector('h3').firstChild.textContent=own?'我的排名':'查詢排名';
   root.querySelector('h3 small').textContent=focus;
   empty(list,'正在讀取成績…');near.replaceChildren();
   info.replaceChildren();
   if(score){
    info.textContent=score.note;
    if(rider&&score.ticket&&!score.saving&&!score.saved){
     const retry=document.createElement('button');retry.textContent='重新登錄';retry.onclick=()=>{retry.disabled=true;send(score)};info.append(retry)
    }
   }
   const q=new URLSearchParams({route:selector.value,weather:wx.id,rain:round(wx.rain*100),name:focus});
   try{
    const {rows}=await api('board?'+q);
    if(seq!==request||!current())return;
    const anchor=rows.find(r=>r.focus);
    if(!rows.length)empty(list,'還沒有人完騎，等你寫下第一筆成績。');
    else list.replaceChildren(...rows.filter(r=>r.place<=10).map(r=>row(r)));
    if(anchor)near.replaceChildren(...rows.filter(r=>abs(r.place-anchor.place)<=1).map(r=>row(r,anchor)));
    else empty(near,focus?'這個暱稱在本組尚無成績':'設定暱稱或使用同步碼後，在這裡查看名次。')
   }catch(e){
    if(seq!==request||!current())return;
    empty(list,e.message);const again=document.createElement('button');again.textContent='重新整理';again.onclick=draw;list.firstChild.append(again)
   }
  }
  async function identify(e){
   e.preventDefault();
   const restore=e.target.id==='restoreForm';
   const controls=root.querySelectorAll('form button');controls.forEach(el=>el.disabled=true);
   try{
    await identifyPlayer(input.value,restore?$('rankCode').value:null);
    if(!current())return;
    $('rankCode').value='';$('syncPanel').hidden=true;$('rankSync').setAttribute('aria-expanded','false');
    profile();if(score)send(score);draw()
   }catch(e){msg.textContent=e.message}
   finally{controls.forEach(el=>el.disabled=false)}
  }
  $('rankForm').onsubmit=$('restoreForm').onsubmit=identify;
  $('refreshRecords').onclick=librarySync.sync;
  $('syncState').textContent=librarySync.message;
  $('rankLookup').onclick=()=>{focus=input.value.trim()||rider?.name||'';draw()};
  $('rankSync').onclick=e=>{
   const panel=$('syncPanel');panel.hidden=!panel.hidden;e.target.setAttribute('aria-expanded',String(!panel.hidden));
   codeBox.value=panel.hidden?'':rider?.code||'';codeBox.type='password';$('revealCode').textContent='顯示'
  };
  $('revealCode').onclick=e=>{
   const show=codeBox.type==='password';codeBox.type=show?'text':'password';e.target.textContent=show?'隱藏':'顯示'
  };
  $('copyCode').onclick=async()=>{
   try{await navigator.clipboard.writeText(rider.code);msg.textContent='同步碼已複製，請妥善保存。'}
   catch{msg.textContent='請按顯示，再選取並複製同步碼。'}
  };
  root.addEventListener('score',()=>{if(score.saved)profile();draw()});
  selector.onchange=draw;profile();draw();
  // 在另一部裝置改名後，刷新原裝置上的公開名稱，不覆蓋正在輸入的查詢。
  if(rider){
   const initial=rider;
   api('restore',{code:initial.code}).then(({name,uid})=>{
    if(initial!==rider||initial.name===name)return;
    remember({name,uid,code:initial.code});
    if(current()&&input.value===initial.name&&$('syncPanel').hidden){profile();draw()}
   }).catch(()=>{})
  }
 }
 return {start,cancel,finish,show,online,refresh,privateData,nickname,displayName,local,identifyPlayer,user:()=>rider}
})();
