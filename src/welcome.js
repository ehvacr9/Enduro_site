// 在第一趟網站騎乘前選定暱稱。離線單檔預覽仍可直接操作車庫。
function welcomeRider(){
 if(standings.displayName()||location.protocol==='file:')return;
 const dialog=document.createElement('dialog');
 dialog.id='riderEntry';dialog.setAttribute('aria-labelledby','welcomeTitle');
 dialog.innerHTML=`<form novalidate>
  <div class="entryRoad">${icon('mountain')} GUANGHUA ENDURO<button id="entrySound" type="button" class="sound" aria-label="聲音開關"></button></div>
  <h2 id="welcomeTitle">車友，怎麼稱呼你？</h2>
  <label id="welcomeField">玩家名稱
   <input id="entryName" maxlength="28" required autocomplete="nickname" spellcheck="false" placeholder="輸入玩家名稱" aria-describedby="welcomeNote welcomeError">
  </label>
  <label id="welcomeRestore" hidden>個人同步碼
   <input id="entryCode" type="password" autocomplete="off" spellcheck="false" placeholder="貼上原裝置的同步碼" aria-describedby="welcomeNote welcomeError">
  </label>
  <p id="welcomeNote">限 1 到 14 字。用於戰績與排行榜。房間顯示名稱可在個人設定修改。</p>
  <label id="entryOnline" ${standings.online?'':'hidden'}><input id="entryRegister" type="checkbox">啟用線上排名，同步收藏與最佳紀錄</label>
  <p id="welcomeError" role="alert" hidden></p>
  <div class="entryActions">
   <button type="button" id="entrySwitch" ${standings.online?'':'hidden'}>已有同步碼</button>
   <button id="entryGo" class="cta">進入車庫 ${icon('right')}</button>
  </div>
 </form>`;
 document.body.append(dialog);
 $('entrySound').onclick=toggleSound;
 const input=$('entryName'),code=$('entryCode'),error=$('welcomeError'),go=$('entryGo'),toggle=$('entrySwitch');
 const register=$('entryRegister'),note=$('welcomeNote');
 let restore=false,pending=false;
 const hint=note.textContent;
 toggle.onclick=()=>{
  restore=!restore;
  $('welcomeField').hidden=restore;$('welcomeRestore').hidden=!restore;
  $('entryOnline').hidden=restore;error.hidden=true;
  toggle.textContent=restore?'使用玩家名稱':'已有同步碼';
  note.textContent=restore?'請使用本站的同步碼。首次綁定會合併本機收藏。':hint;
  if(restore)code.focus();else editNickname(input)
 };
 dialog.oncancel=e=>e.preventDefault();
 // 只在等候輸入的空檔準備聲浪和方向燈取樣，不重建已載入的車模。
 function warm(i){
  if(!dialog.open||i>=bikes.length)return;
  // 主畫面啟動時，名稱視窗可能先於第一台車建立。只在有空檔時接續準備。
  if(!models[i]||document.hidden){setTimeout(()=>warm(i),150);return}
  buildDemo(bikes[i]);prepareSignalSounds(models[i].instruments.turn);
  if(window.requestIdleCallback)requestIdleCallback(()=>warm(i+1));
  else setTimeout(()=>warm(i+1),55)
 }
 return new Promise(resolve=>{
  const form=dialog.querySelector('form');
  const fail=message=>{error.textContent=message;error.hidden=false};
  form.onsubmit=async e=>{
   e.preventDefault();if(pending)return;
   const name=standings.nickname(input.value);
   if(!restore&&!name){fail('請輸入 1 到 14 字，至少含一個文字或數字，可用空格、點、底線和短橫線。');editNickname(input);return}
   if(restore&&!/^[a-f0-9]{32}$/i.test(code.value.trim())){fail('請貼上完整的 32 位同步碼。');code.focus();return}
   if(restore||register.checked){
    if(!await confirmIdentity(name,restore))return;
    pending=true;error.hidden=true;go.textContent='連線中…';
    for(const el of form.elements)el.disabled=true;
    try{await standings.identifyPlayer(name,restore?code.value:null)}
    catch(err){
     for(const el of form.elements)el.disabled=false;
     go.textContent='進入車庫';pending=false;
     fail(err.message+(restore?'':' 也可取消勾選，先用本機名稱進入。'));return
    }
   }else standings.local(name);
   code.value='';dialog.close();dialog.remove();resolve()
  };
  toggle.autofocus=false;go.autofocus=true;dialog.showModal();
  garageCues.prepare();warm(0);
  if(standings.online)rideHistory.load().catch(()=>{})
 })
}
