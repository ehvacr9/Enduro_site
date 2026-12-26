// 只有個人設定與進站表單會變更身分。排行榜的查詢欄不會寫入暱稱。
function confirmIdentity(name,restore){
 const user=standings.user();
 if(restore)return confirmAction(user?'切換玩家身分？':'使用同步碼登入？',
  user?'這部裝置會改用另一位玩家的暱稱與紀錄。請先保存目前的同步碼。':
  '這部裝置將使用同步碼對應的玩家暱稱與紀錄。首次綁定會合併本機收藏與最佳紀錄。','確認登入');
 if(user)return confirmAction('更新玩家暱稱？','「'+user.name+'」將改為「'+name+'」。所有模式和已公開的排行榜成績會一併更新。','確認更新');
 return confirmAction('啟用線上紀錄？','將以「'+name+'」作為玩家暱稱。排行榜會公開暱稱、車款、日期與成績，收藏和軌跡會同步至此帳號。','確認啟用')
}
function showProfile(){
 const done=mode==='done',paused=mode==='pause',online=standings.online;
 if(mode!=='garage'&&!done&&!paused)return;
 const previous=standings.user(),score=done&&record.result;
 function close(){
  if(done)showFinish();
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
  </nav>
  <form id="profileForm" novalidate>
   <label for="profileName">玩家暱稱</label>
   <div class="profileLine">
    <input id="profileName" autocomplete="nickname" maxlength="28" spellcheck="false" required aria-describedby="nameHint">
    <button id="profileSave" class="profileAction"></button>
   </div>
   <p id="nameHint">1 到 14 字，至少包含一個文字或數字。可用空格、點、底線與短橫線。</p>
   <div class="profileNote"><strong id="privacyLabel"></strong><p id="profilePrivacy"></p>
    <button type="button" id="profileRegister">啟用線上紀錄與同步</button>
   </div>
  </form>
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
   <p>${standings.beta?'Beta 與正式站分開保存，請使用 Beta 同步碼。':''}持有同步碼的人可以修改暱稱、讀取軌跡與登錄成績，請勿分享。</p>
  </section>
  <p id="profileFeedback" role="status"></p>
 </section>`,done?'返回完騎紀錄':paused?'繼續騎乘':'返回車庫',close);
 $('close').onclick=close;
 const root=$('profilePanel'),input=$('profileName'),code=$('privateCode'),restore=$('restoreCode');
 const msg=$('profileFeedback'),edit=$('profileEdit'),sync=$('profileSync');
 const current=()=>root===$('profilePanel')&&!$('modal').hidden;
 let pending=false;
 function mask(){
  code.type='password';code.value='';
  $('revealCode').textContent='顯示';$('revealCode').setAttribute('aria-pressed','false')
 }
 function profile(){
  const user=standings.user(),name=standings.displayName();
  $('profileKind').textContent=user?'已啟用線上紀錄':'本機騎士';
  $('profileDisplay').textContent=name||'尚未取名';
  input.value=name;
  $('profileSave').textContent=user?'更新暱稱':'儲存暱稱';
  $('privacyLabel').textContent=user?'已啟用跨裝置同步':'線上紀錄';
  $('profilePrivacy').textContent='所有模式共用這個暱稱。'+(user?'改名會更新排行榜署名，保留收藏和最佳紀錄。':
   '加入公開房間時其他車友會看見你的暱稱。啟用線上紀錄後，可同步收藏並登錄排行榜。');
  $('profileRegister').hidden=!!user||!online;
  $('myCode').hidden=!user;
  $('syncState').textContent=librarySync.message;
  $('restoreForm').hidden=!online||!!user&&(done||paused);
  $('syncGuide').textContent=!online?'請在遊戲網站使用跨裝置同步。':
   !user?'新玩家可到「騎士資料」啟用線上紀錄。已有同步碼可直接登入。':
   done||paused?'可在另一部裝置貼上這組同步碼。切換其他身分請先回車庫，以免影響這趟紀錄。':
   '先在原裝置完成同步，再到新裝置貼上同步碼。切換身分前請先保存自己的同步碼。';
  if(standings.temporary)msg.textContent='瀏覽器無法保存身分，請立即複製同步碼。'
 }
 function page(showSync){
  mask();restore.value='';msg.textContent='';
  $('profileForm').hidden=showSync;$('syncPanel').hidden=!showSync;
  edit.setAttribute('aria-pressed',String(!showSync));sync.setAttribute('aria-pressed',String(showSync));
  if(showSync&&standings.user())code.value=standings.user().code;
  profile()
 }
 async function save(action){
  if(pending)return;
  const name=standings.nickname(input.value),recover=action==='restore';
  if(recover&&!/^[a-f\d]{32}$/i.test(restore.value.trim())){msg.textContent='請貼上完整的 32 位同步碼。';restore.focus();return}
  if(!recover&&!name){msg.textContent='請確認暱稱長度和字元，至少需要一個文字或數字。';editNickname(input);return}
  const local=action==='save'&&!standings.user();
  if(!local||publicRoom.active){
   const accepted=local?await confirmAction('更新玩家暱稱？','所有模式將改用「'+name+'」，房間內的車友也會立即看見新暱稱。','確認更新'):await confirmIdentity(name,recover);
   if(!accepted||!current())return
  }
  if(local){
   const saved=standings.local(name);profile();
   msg.textContent=saved?'已儲存玩家暱稱。':'無法寫入瀏覽器，暱稱僅保留至本次關閉。';return
  }
  pending=true;
  const controls=root.querySelectorAll('button,input');
  controls.forEach(el=>el.disabled=true);msg.textContent='連線中…';
  try{
   await standings.identifyPlayer(recover?null:name,recover?restore.value:null);
   if(score&&record.result===score&&!previous)standings.send(score);
   if(!current())return;
   page(recover);
   if(!standings.temporary)msg.textContent=(recover?'已取回':'已儲存')+'「'+standings.displayName()+'」'
  }catch(e){msg.textContent=e.message}
  finally{pending=false;controls.forEach(el=>el.disabled=false)}
 }
 edit.onclick=()=>page(false);sync.onclick=()=>page(true);
 $('profileForm').onsubmit=e=>{e.preventDefault();save('save')};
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
