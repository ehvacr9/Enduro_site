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
 const errors={nickname:'限 1 到 14 字，至少一個文字或數字。可用空格、點、底線和短橫線。',taken:'玩家名稱已被使用。若是你的紀錄，請用同步碼取回。',code:'無法辨識同步碼，請檢查後重試。',busy:'請求過於頻繁，請稍後再試。',ticket:'本輪憑證已失效。',ride:'成績未通過時間與檢查點驗證。'};
 async function api(action,data){
  if(!online)throw Error(beta?'請到 Beta 網站使用測試排名。':'請到正式網站使用線上排名。');
  try{
   const response=await fetch(service+action,{credentials:'omit',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(10500),...(data?{method:'POST',body:JSON.stringify(data)}:{})});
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
 // 進站與個人設定共用身分和同一個私密同步碼。未選擇線上登錄時只保留暱稱。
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
   note:!record.offline&&record.ticket?'在「個人設定」啟用線上紀錄，即可登錄本輪。':'本輪未連線，成績未登錄。'};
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
   <div class="rankHeading"><b>TOP 10</b><span></span>
    <div class="rankPicker">
     <button id="rankRoute" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="rankOptions"><span></span>${icon('right')}</button>
     <div id="rankOptions" role="listbox" aria-label="排行榜路線" hidden></div>
    </div>
   </div>
   <div class="rankScroll" tabindex="0">
    <form id="rankForm" class="rankControls" role="search">
     <input id="rankQuery" aria-label="查詢玩家名稱" maxlength="28" placeholder="輸入玩家名稱" autocomplete="off">
     <button class="rankPrimary" id="rankLookup">查排名</button>
     <button type="button" id="rankMine">我的排名</button>
    </form>
    <div id="scoreState" role="status"></div>
    <div class="rankRules">同路線、天氣與雨量取個人最佳，同分先登錄者優先。日期採台灣時間。救援照常計時，自駕與自由探索不計排名。</div>
    <div class="rankRow rankLabels"><span>名次</span><span>玩家名稱</span><span>車款</span><span class="rankDay">完騎日期</span><span>時間</span></div>
    <div id="rankList" aria-live="polite"></div>
   </div>
   <footer><h3>我的排名 <small></small></h3><div id="rankNear"></div></footer>`;
  bindTurnedScroll(root.querySelector('.rankScroll'));
  const selector=$('rankRoute'),options=$('rankOptions'),input=$('rankQuery');
  const info=$('scoreState'),list=$('rankList'),near=$('rankNear');
  let focus=rider?.name||'',request=0;
  root.querySelector('.rankHeading span').textContent=wx.sunset?climateNames[0]:weatherText(wx);
  const routes=trails.map((t,id)=>({t,id})).filter(({t})=>!t.free);
  let selectedRoute=max(0,routes.findIndex(({t})=>t===plan));
  const choices=routes.map(({t,id},i)=>{
   const el=document.createElement('button');
   el.type='button';el.tabIndex=-1;el.dataset.routeId=id;el.setAttribute('role','option');
   el.textContent=t.short;
   el.onclick=()=>{
    dismiss(true);
    if(selectedRoute===i)return;
    selectedRoute=i;labelRoute();root.querySelector('.rankScroll').scrollTop=0;draw()
   };
   options.append(el);return el
  });
  function labelRoute(){
   const name=routes[selectedRoute].t.short;
   selector.firstElementChild.textContent=name;
   selector.setAttribute('aria-label','排行榜路線，'+name);
   choices.forEach((el,i)=>el.setAttribute('aria-selected',i===selectedRoute))
  }
  function dismiss(focus=false){
   options.hidden=true;selector.setAttribute('aria-expanded','false');
   if(focus)selector.focus({preventScroll:true})
  }
  function highlight(i){
   options.hidden=false;selector.setAttribute('aria-expanded','true');
   const target=choices[clamp(i,0,choices.length-1)];
   target.focus({preventScroll:true});
   const top=target.offsetTop;
   options.scrollTop=clamp(options.scrollTop,top+target.offsetHeight-options.clientHeight,top)
  }
  bindTurnedScroll(options);
  labelRoute();
  selector.onclick=()=>options.hidden?highlight(selectedRoute):dismiss(true);
  const picker=selector.parentNode;
  picker.onkeydown=e=>{
   if(e.key==='Escape'&&!options.hidden){
    e.preventDefault();e.stopPropagation();dismiss(true);return
   }
   const i=choices.indexOf(e.target);
   const dest={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:choices.length-1}[e.key];
   if(dest!==undefined){e.preventDefault();highlight(options.hidden&&e.key.startsWith('Arrow')?selectedRoute:dest)}
  };
  picker.onfocusout=e=>{if(!phoneLaunch.blocked&&e.relatedTarget&&!picker.contains(e.relatedTarget))dismiss()};
  root.onpointerdown=e=>{if(!options.hidden&&!picker.contains(e.target))dismiss()};
  const current=()=>root===$('board')&&!$('modal').hidden;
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
    info.textContent=!rider&&score.ticket?'本輪成績尚未登錄。':score.note;
    if(rider&&score.ticket&&!score.saving&&!score.saved){
     const retry=document.createElement('button');retry.textContent='重新登錄';retry.onclick=()=>{retry.disabled=true;send(score)};info.append(retry)
    }
   }
   const q=new URLSearchParams({route:routes[selectedRoute].id,weather:wx.id,rain:round(wx.rain*100),name:focus});
   try{
    const {rows}=await api('board?'+q);
    if(seq!==request||!current())return;
    const anchor=rows.find(r=>r.focus);
    if(!rows.length)empty(list,'還沒有人完騎，等你寫下第一筆成績。');
    else list.replaceChildren(...rows.filter(r=>r.place<=10).map(r=>row(r)));
    if(anchor)near.replaceChildren(...rows.filter(r=>abs(r.place-anchor.place)<=1).map(r=>row(r,anchor)));
    else empty(near,focus?'此玩家名稱在本組尚無成績':'尚無個人排名，可輸入玩家名稱查詢。')
   }catch(e){
    if(seq!==request||!current())return;
    empty(list,e.message);const again=document.createElement('button');again.textContent='重新整理';again.onclick=draw;list.firstChild.append(again)
   }
  }
  $('rankForm').onsubmit=e=>{
   e.preventDefault();
   const query=nickname(input.value);
   if(!query&&input.value.trim()){info.textContent='請輸入有效的玩家名稱（1 至 14 字）。';return}
   focus=query||rider?.name||'';draw()
  };
  $('rankMine').onclick=()=>{input.value='';focus=rider?.name||'';draw()};
  root.addEventListener('score',draw);
  draw()
 }
 return {start,cancel,finish,show,online,beta,send,refresh,privateData,get temporary(){return temporary},nickname,displayName,local,identifyPlayer,user:()=>rider}
})();
