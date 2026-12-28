// Browser installation stays optional. LINE and the external browser have separate entry steps.
function offerHomeScreen(){
 if(!handheld||!/^https?:$/.test(location.protocol)||rideDisplay.launched())return;
 const line=/\bLine\//i.test(navigator.userAgent);
 const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel';
 const key='ghk/open-guide/'+(line?'line':'web');
 try{if(sessionStorage.getItem(key)==='later')return}catch{}
 const page=new URL('./',location.href),external=new URL(page);
 external.searchParams.set('openExternalBrowser','1');
 const dialog=document.createElement('dialog');
 dialog.id='homeGuide';dialog.setAttribute('aria-labelledby','homeHeading');
 const steps=line?['點右上角的選單，選「在瀏覽器開啟」。','開啟後，再將遊戲加入主畫面。']:
  apple?['點瀏覽器的「分享」，找到「加入主畫面」。','若看到「打開為網頁 App」，請開啟並點「加入」。']:
  ['點瀏覽器選單，選「加入主畫面」或「安裝應用程式」。','確認安裝後，從主畫面的遊戲圖示開啟。'];
 dialog.innerHTML=`<header><img src="${$('appIcon').href}" alt="" width="44" height="44">
  <div><small>GUANGHUA ENDURO</small><h2 id="homeHeading">${line?'先用外部瀏覽器開啟':'加入主畫面，滿版騎乘'}</h2></div></header>
  <ol><li>${steps[0]}</li><li>${steps[1]}</li></ol>
  <p id="homeNote" role="status">${line?'如果仍停在 LINE，可複製網址貼到瀏覽器。':'下次直接點遊戲圖示，騎乘時留更多空間給路面。'}</p>
  <footer>${line?'<a id="homeExternal" target="_blank" rel="noopener noreferrer">在外部瀏覽器開啟</a><button id="homeCopy">複製網址</button>':'<button id="homeInstall" hidden>安裝遊戲</button>'}
  <button id="homeLater">${line?'留在 LINE 遊玩':'先用瀏覽器遊玩'}</button></footer>`;
 document.body.append(dialog);
 return new Promise(resolve=>{
  function done(){
   if(!dialog.isConnected)return;
   try{sessionStorage.setItem(key,'later')}catch{}
   window.removeEventListener('beforeinstallprompt',ready);
   window.removeEventListener('appinstalled',done);
   dialog.close();dialog.remove();resolve()
  }
  function ready(){
   if(!line)$('homeInstall').hidden=!window.gameInstallPrompt
  }
  $('homeLater').onclick=done;dialog.oncancel=done;
  window.addEventListener('appinstalled',done);
  if(line){
   $('homeExternal').href=external.href;
   $('homeCopy').onclick=async()=>{
    const note=$('homeNote');
    try{
     await navigator.clipboard.writeText(page.href);
     note.textContent='已複製，請貼到手機瀏覽器開啟。'
    }catch{
     const input=document.createElement('input');
     input.readOnly=true;input.value=page.href;input.setAttribute('aria-label','遊戲網址');
     note.replaceChildren(input);input.select()
    }
   }
  }else{
   window.addEventListener('beforeinstallprompt',ready);ready();
   $('homeInstall').onclick=async()=>{
    const prompt=window.gameInstallPrompt;
    if(!prompt)return;
    window.gameInstallPrompt=null;ready();
    try{
     await prompt.prompt();
     if((await prompt.userChoice).outcome==='accepted')done()
    }catch{/* 手動加入的步驟仍留在畫面上。 */}
   }
  }
  dialog.showModal()
 })
}
