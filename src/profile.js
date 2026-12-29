// 房間別名只保存在這部裝置，跟著本機收藏的身分區隔。初次使用就保存預設代號，不代填玩家名稱。
const roomIdentity=(()=>{
 const memory=new Map();
 const key=()=>'ghk/room-alias-v1/'+(standings.user()?.shelf||'local');
 const same=name=>name.toLowerCase()===standings.nickname(standings.displayName()).toLowerCase();
 function read(){
  const k=key();
  let name=memory.get(k);
  if(!name)try{name=standings.nickname(localStorage.getItem(k))}catch{}
  if(!name){
   const n=Math.floor(Math.random()*9000);
   name='林道客'+(1000+n);
   if(same(name))name='林道客'+(1000+(n+1)%9000);
   save(name)
  }else memory.set(k,name);
  return name
 }
 function save(name){
  const k=key();memory.set(k,name);
  try{localStorage.setItem(k,name);return true}catch{return false}
 }
 return {read,save,same}
})();
function confirmIdentity(name,restore){
 const user=standings.user();
 if(restore)return confirmAction(user?'切換玩家身分？':'使用同步碼登入？',
  user?'這部裝置會改用另一位玩家的名稱與紀錄。請先保存目前的同步碼。':
  '這部裝置將使用同步碼對應的玩家名稱與紀錄。首次綁定會合併本機收藏與最佳紀錄。','確認登入');
 if(user)return confirmAction('更新玩家名稱？','「'+user.name+'」將改為「'+name+'」。會更新排行榜署名，保留歷史戰績與房間顯示名稱。','確認更新');
 return confirmAction('啟用線上紀錄？','將以「'+name+'」作為玩家名稱。排行榜會公開名稱、車款、日期與成績，收藏和軌跡會同步至此帳號。','確認啟用')
}
function viewportReport(){
 const {decision,...frames}=phoneLaunch.snapshots();
 const rows={host:'開啟方式',direction:'視窗方向',rotation:'版面旋轉',screen:'螢幕',window:'視窗',visual:'可視區',css:'CSS 視窗',canvas:'畫布',safe:'安全區（上右下左）'};
 const labels={boot:'啟動',before:'旋轉前',after:'旋轉後',current:'目前'};
 const panel=$('viewReport'),data=$('viewReadings'),status=$('viewNote');
 panel.dataset.change=phoneLaunch.change;
 const buttons=panel.querySelectorAll('[data-snapshot]');
 function show(key){
  const frame=frames[key];
  for(const b of buttons){
   b.disabled=!frames[b.dataset.snapshot];
   b.setAttribute('aria-pressed',String(b.dataset.snapshot===key))
  }
  data.replaceChildren();
  for(const [id,title] of Object.entries(rows)){
   const line=document.createElement('div'),value=document.createElement('b');
   value.textContent=frame[id];line.append(title,value);data.append(line)
  }
  status.textContent=frames.before?'本次開啟的紀錄，單位為 CSS 像素。':'轉動手機可比較前後尺寸。紀錄只留在本頁。'
 }
 for(const b of buttons)b.onclick=()=>show(b.dataset.snapshot);
 $('viewCopy').onclick=async()=>{
  const text=['光華坑林道 '+document.title.split(' ').pop()+' / '+decision];
  for(const [id,s] of Object.entries(frames)){
   text.push(labels[id]+' ('+s.time+' ms)',...Object.keys(rows).map(k=>rows[k]+' '+s[k]))
  }
  try{await navigator.clipboard.writeText(text.join('\n'));status.textContent='已複製尺寸紀錄，不含玩家資料。'}
  catch{status.textContent='瀏覽器無法複製，可截圖保存。'}
 };
 show('current')
}
// 只在第一次有資格上榜的結算邀請。重開成績、領取水晶球或切頁都不重複詢問。
let finishNameOffered=false;
async function offerFinishName(){
 const score=record.result,button=$('finishProfile'),key='ghk/finish-name-offered-v1';
 if(finishNameOffered||!standings.online||!score?.ticket||standings.displayName()||!button)return;
 if(!await score.ticket||finishNameOffered||record.result!==score||mode!=='done'||button!==$('finishProfile')||
   $('modal').hidden||$('actionConfirm').open||crystalViewer.active||standings.displayName())return;
 try{if(localStorage.getItem(key))return;localStorage.setItem(key,'1')}catch{}
 finishNameOffered=true;
 const accepted=await confirmAction('恭喜完騎！要替成績署名嗎？',
  '設定玩家名稱並確認後，就能將這趟 '+format(score.time/100)+' 登錄到排行榜。也可以先保留在本機。','設定玩家名稱','稍後再說');
 if(accepted&&record.result===score&&mode==='done'&&!standings.displayName())showProfile({forScore:true})
}
function showProfile({backToRoom,forScore=false}={}){
 const done=mode==='done',paused=mode==='pause',online=standings.online;
 if(mode!=='garage'&&!done&&!paused)return;
 const previous=standings.user(),score=done&&record.result;
 function close(){
  clearInterval(monitor);
  if(backToRoom){backToRoom();$('roomEdit').focus({preventScroll:true})}
  else if(done)showFinish();
  else{
   hideBox();root.remove();
   if(!paused)$('profileOpen').focus({preventScroll:true})
  }
 }
 showBox('個人設定',`<section id="profilePanel">
  <div class="riderBanner"><div class="riderEmblem">${icon('profile')}</div>
   <div><small id="profileKind"></small><h3 id="profileDisplay"></h3></div>
   <span>${standings.beta?'BETA':'ENDURO'}</span>
  </div>
  <nav aria-label="設定分類">
   <button id="profileEdit" aria-pressed="true">${icon('profile')}騎士資料</button>
   <button id="profileSync" aria-pressed="false">${icon('globe')}跨裝置同步</button>
   <button id="profileVideo" aria-pressed="false">${icon('speedometer')}畫面與效能</button>
  </nav>
  <section id="videoPanel" hidden aria-label="畫面與效能">
   <div class="videoHeading"><strong>畫面幀率</strong><button id="viewInspect" type="button">視窗診斷</button></div>
   <div id="fpsOptions" role="group" aria-label="目標幀率">
    <button data-rate="60" type="button"><b>60 <small>FPS</small></b><span>省電・穩定</span></button>
    <button data-rate="120" type="button"><b>120 <small>FPS</small></b><span>高幀率・流暢</span></button>
   </div>
   <div id="videoStatus"><span>瀏覽器更新率 <b id="screenRate"></b></span><span>最近遊玩 <b id="actualRate"></b></span></div>
   <p id="videoHint" role="status"></p>
  </section>
  <section id="viewReport" hidden aria-label="視窗診斷">
   <div class="videoHeading"><button id="viewReturn" type="button">‹ 畫面幀率</button><button id="viewCopy" type="button">複製紀錄</button></div>
   <div id="viewTabs" role="group" aria-label="尺寸紀錄">
    <button data-snapshot="boot">啟動</button><button data-snapshot="before">旋轉前</button>
    <button data-snapshot="after">旋轉後</button><button data-snapshot="current">目前</button>
   </div>
   <div id="viewReadings"></div><p id="viewNote" role="status"></p>
  </section>
  <section id="profileForm"><form id="playerForm" novalidate>
   <label for="profileName">玩家名稱</label>
   <div class="profileLine">
    <input id="profileName" autocomplete="off" maxlength="28" spellcheck="false" required aria-describedby="nameHint">
    <button id="profileSave" class="profileAction"></button>
   </div>
   <p id="nameHint">排行榜署名與歷史戰績歸戶使用。改名後保留原有成績。</p>
  </form>
  <form id="aliasForm" novalidate>
   <label for="profileAlias">公開顯示名稱</label>
   <div class="profileLine"><input id="profileAlias" maxlength="28" autocomplete="off" spellcheck="false" aria-describedby="aliasHint">
    <button id="aliasSave" class="profileAction">儲存顯示名稱</button>
   </div>
   <p id="aliasHint">用於房間名牌、地圖、大廳和聊天。儲存在此裝置。</p>
  </form>
  <form id="plateForm" novalidate>
   <label for="profilePlate">車牌號</label>
   <div class="profileLine">
    <input id="profilePlate" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例 ABC-1234" aria-describedby="plateHint">
    <button type="submit" class="profileAction" id="plateSave">儲存車牌號</button>
   </div>
   <p id="plateHint" role="status"></p>
  </form>
   <div class="profileNote"><strong id="privacyLabel"></strong><p id="profilePrivacy"></p>
    <button type="button" id="profileRegister">啟用線上紀錄與同步</button>
   </div>
  </section>
  <section id="syncPanel" hidden>
   <div id="myCode">
    <label for="privateCode">我的同步碼</label>
    <div class="profileLine"><input id="privateCode" type="password" readonly autocomplete="off">
     <button id="revealCode" aria-pressed="false">顯示</button><button id="copyCode">複製</button>
    </div>
    <div class="profileLine"><span id="syncState" role="status" data-library></span><button id="refreshRecords">立即同步</button></div>
   </div>
   <p id="syncGuide"></p>
   <form id="restoreForm" novalidate>
    <label for="restoreCode">使用另一部裝置的同步碼</label>
    <div class="profileLine">
     <input id="restoreCode" type="password" autocomplete="off" placeholder="貼上 32 位同步碼" required>
     <button class="profileAction">使用同步碼登入</button>
    </div>
   </form>
   <p>${standings.beta?'Beta 與正式站分開保存，請使用 Beta 同步碼。':''}持有同步碼的人可以修改玩家名稱、讀取軌跡與登錄成績，請勿分享。</p>
  </section>
  <p id="profileFeedback" role="status"></p>
 </section>`,backToRoom?'返回公開房間':done?'返回完騎紀錄':paused?'繼續騎乘':'返回車庫',close);
 $('close').onclick=close;
 const root=$('profilePanel'),input=$('profileName'),code=$('privateCode'),restore=$('restoreCode');
 const msg=$('profileFeedback'),edit=$('profileEdit'),sync=$('profileSync');
 const current=()=>root===$('profilePanel')&&!$('modal').hidden;
 let pending=false;
 const plate=$('profilePlate'),plateHint=$('plateHint');
 const plateInfo='本機有後牌架的車款共用，留空恢復預設。'+(aftKits[selected].kind?'':'目前車款沒有牌架。');
 plate.value=roadPlate.read();
 plateHint.textContent=plateInfo;
 plate.oninput=()=>{
  plate.removeAttribute('aria-invalid');plateHint.removeAttribute('data-error');plateHint.textContent=plateInfo
 };
 $('plateForm').onsubmit=e=>{
  e.preventDefault();
  if(pending)return;
  const value=plate.value.normalize('NFKC').trim().replace(/[a-z]/g,ch=>ch.toUpperCase());
  if(!roadPlate.valid(value)){
   plate.setAttribute('aria-invalid','true');plateHint.setAttribute('data-error','');
   plateHint.textContent='限 8 碼以內的英文字母和數字，中間可加一個短橫線。';editNickname(plate);return
  }
  if(!roadPlate.save(value)){
   plateHint.setAttribute('data-error','');plateHint.textContent='無法儲存車牌號，請檢查瀏覽器儲存權限。';return
  }
  plate.value=value;plateHint.removeAttribute('data-error');plate.removeAttribute('aria-invalid');
  plateHint.textContent=(value?'已儲存車牌號 '+value+'。':'已恢復各車預設號碼。')+(aftKits[selected].kind?'':'目前車款沒有牌架。')
 };
 function mask(){
  code.type='password';code.value='';
  $('revealCode').textContent='顯示';$('revealCode').setAttribute('aria-pressed','false')
 }
 function profile(){
  const user=standings.user(),name=standings.displayName();
  $('profileKind').textContent=user?'已啟用線上紀錄':'本機騎士';
  $('profileDisplay').textContent=name||'尚未取名';
  input.value=name;
  const alias=$('profileAlias');
  if(!alias.value||alias.value===alias.defaultValue)alias.value=alias.defaultValue=publicRoom.alias||roomIdentity.read();
  $('profileSave').textContent=user?'更新玩家名稱':forScore?'登錄成績':'儲存玩家名稱';
  if(forScore&&!user)$('nameHint').textContent='輸入玩家名稱（1 至 14 字）。確認啟用線上紀錄後，這趟成績就會送出。';
  $('privacyLabel').textContent=user?'已啟用跨裝置同步':'線上紀錄';
  $('profilePrivacy').textContent=user?'收藏與戰績已綁定同步碼。':'啟用後可同步收藏、最佳紀錄並登錄排行榜。';
  $('profileRegister').hidden=!!user||!online||forScore;
  $('myCode').hidden=!user;
  $('syncState').textContent=librarySync.message;
  $('restoreForm').hidden=!online||!!user&&(done||paused);
  $('syncGuide').textContent=!online?'請在遊戲網站使用跨裝置同步。':
   !user?'新玩家可到「騎士資料」啟用線上紀錄。已有同步碼可直接登入。':
   done||paused?'可在另一部裝置貼上這組同步碼。切換其他身分請先回車庫，以免影響這趟紀錄。':
   '先在原裝置完成同步，再到新裝置貼上同步碼。切換身分前請先保存自己的同步碼。';
  if(standings.temporary)msg.textContent='瀏覽器無法保存身分，請立即複製同步碼。'
 }
 const video=$('profileVideo'),panel=$('videoPanel');
 const diagnostics=$('viewReport');
 $('viewInspect').onclick=()=>{panel.hidden=true;diagnostics.hidden=false;viewportReport()};
 $('viewReturn').onclick=()=>page(false,true);
 const options=panel.querySelectorAll('[data-rate]');
 function rates(){
  const fps=frameRate.lastFPS,hz=frameRate.hz;
  for(const option of options)option.setAttribute('aria-pressed',String(Number(option.dataset.rate)===frameRate.preference));
  $('screenRate').textContent=hz?'約 '+hz+' Hz':'偵測中';
  $('actualRate').textContent=fps?fps+' FPS':'—';
  $('videoHint').textContent=frameRate.preference===60?'最高 60 FPS，減少耗電與發熱。':
   hz&&hz<117?'已保留 120 FPS 偏好。目前瀏覽器約 '+hz+' Hz，遊戲會自動配合。':
   frameRate.limited?'目前負載較高，暫時以 60 FPS 運行，稍後會自動重試。':
   '最高 120 FPS。遊戲會依顯示器與裝置效能自動調整畫質。'
 }
 for(const option of options)option.onclick=()=>{
  const saved=setFrameMode(Number(option.dataset.rate));
  msg.textContent=saved?'':'此瀏覽器無法儲存設定，僅在本次有效。';
  rates()
 };
 let monitor=0;
 function page(showSync,showVideo=false){
  mask();restore.value='';msg.textContent='';diagnostics.hidden=true;
  $('profileForm').hidden=showSync||showVideo;$('syncPanel').hidden=!showSync;
  panel.hidden=!showVideo;video.setAttribute('aria-pressed',String(showVideo));
  clearInterval(monitor);
  if(showVideo){
   rates();let seen=frameRate.hz;
   monitor=setInterval(()=>{
    if(!current()){clearInterval(monitor);return}
    if(!diagnostics.hidden&&diagnostics.dataset.change!==phoneLaunch.change){
     viewportReport()
    }
    if(seen!==frameRate.hz){seen=frameRate.hz;rates()}
   },700)
  }
  edit.setAttribute('aria-pressed',String(!showSync&&!showVideo));sync.setAttribute('aria-pressed',String(showSync));
  if(showSync&&standings.user())code.value=standings.user().code;
  profile()
 }
 async function save(action){
  if(pending)return;
  const name=standings.nickname(input.value),recover=action==='restore';
  if(recover&&!/^[a-f\d]{32}$/i.test(restore.value.trim())){msg.textContent='請貼上完整的 32 位同步碼。';restore.focus();return}
  if(!recover&&!name){msg.textContent='名稱限 1 至 14 字，至少需要一個文字或數字。';editNickname(input);return}
  const local=action==='save'&&!standings.user();
  if(!local&&(!await confirmIdentity(name,recover)||!current()))return;
  if(local){
   const saved=standings.local(name);profile();
   msg.textContent=saved?'已儲存玩家名稱。':'無法寫入瀏覽器，名稱僅保留至本次關閉。';return
  }
  pending=true;
  const controls=root.querySelectorAll('button,input');
  controls.forEach(el=>el.disabled=true);msg.textContent='連線中…';
  try{
   await standings.identifyPlayer(recover?null:name,recover?restore.value:null);
   if(score&&record.result===score&&!previous)standings.send(score);
   if(!current())return;
   if(forScore){close();return}
   page(recover);
   if(!standings.temporary)msg.textContent=(recover?'已取回':'已儲存')+'「'+standings.displayName()+'」'
  }catch(e){msg.textContent=e.message}
  finally{pending=false;controls.forEach(el=>el.disabled=false)}
 }
 edit.onclick=()=>page(false);sync.onclick=()=>page(true);video.onclick=()=>page(false,true);
 $('aliasForm').onsubmit=async e=>{
  e.preventDefault();
  if(pending)return;
  const field=$('profileAlias'),alias=standings.nickname(field.value);
  if(!alias){msg.textContent='限 1 至 14 字，可用文字、數字、空格、點、底線和短橫線。';editNickname(field);return}
  const hint=roomIdentity.same(alias)?'這與玩家名稱相同，車友可能認出你的排行榜身分。':'';
  if(!await confirmAction('儲存公開顯示名稱？',hint+'「'+alias+'」將用於'+(publicRoom.active?'目前與日後的房間。已送出的訊息仍保留舊署名。':'日後加入的房間。')+'不影響排行榜。','確認儲存')||!current())return;
  const stored=roomIdentity.save(alias);
  if(publicRoom.active)publicRoom.rename(alias);
  field.value=field.defaultValue=alias;
  msg.textContent=stored?'已儲存公開顯示名稱。':'無法寫入瀏覽器，顯示名稱僅在本次有效。'
 };
 $('playerForm').onsubmit=e=>{e.preventDefault();save(forScore?'register':'save')};
 $('profileRegister').onclick=()=>save('register');
 $('restoreForm').onsubmit=e=>{e.preventDefault();save('restore')};
 $('refreshRecords').onclick=librarySync.sync;
 $('revealCode').onclick=e=>{
  const show=code.type==='password';code.type=show?'text':'password';
  e.currentTarget.textContent=show?'隱藏':'顯示';e.currentTarget.setAttribute('aria-pressed',String(show))
 };
 $('copyCode').onclick=async()=>{
  try{await navigator.clipboard.writeText(code.value);msg.textContent='同步碼已複製，請妥善保存。'}
  catch{msg.textContent='請按「顯示」，再選取並複製同步碼。'}
 };
 page(false);
 if(previous&&online)standings.refresh(previous).then(()=>{
  if(current()&&!pending&&input.value===previous.name&&standings.user()?.code===previous.code)profile()
 }).catch(()=>{})
}
