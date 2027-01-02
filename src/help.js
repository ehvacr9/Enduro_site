function format(t){
 const ticks=floor(t*100+1e-6);
 return String(floor(ticks/6000)).padStart(2,'0')+':'+pad(floor(ticks/100)%60)+'.'+pad(ticks%100)
}
// 短訊息可依當下操作更新。只在文字改變時重畫，不延長顯示時間。
let noticeReader=null,noticeText='';
function paintNotice(text){
 if(!text){notice=0;noticeReader=null;$('toast').hidden=true;return}
 if(text===noticeText&&!$('toast').hidden)return;
 noticeText=text;
 $('toast').textContent=touchRide?touchInstruction(text).replaceAll('[','「').replaceAll(']','」'):text;
 $('toast').hidden=false
}
function tell(message,d=2){
 notice=d;
 noticeReader=typeof message==='function'?message:null;
 paintNotice(noticeReader?noticeReader():message)
}
function showBox(title,body,action,go){
 stopHornDemo();
 if(testTime>=0&&!body.includes('id="bikeReport"'))stopListening()
 $('modal').hidden=false;document.querySelector('#modal .dialog').scrollTop=0;$('heading').textContent=title;$('details').innerHTML=body;$('accept').textContent=action;
 $('accept').onclick=go;$('close').onclick=hideBox
 if(mode==='pause')$('close').focus({preventScroll:true})
}
// Keep Tab inside the active pause panel.
$('modal').addEventListener('keydown',e=>{
 if(mode!=='pause'||e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
 const controls=[...$('modal').querySelectorAll('button,input,select,textarea,a[href],[tabindex]')]
  .filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length);
 const first=controls[0],last=controls.at(-1);
 if(first&&e.target===(e.shiftKey?first:last)){
  e.preventDefault();(e.shiftKey?last:first).focus()
 }
});
function resumeFromPause(countIn){
 if(mode!=='pause')return;
 if(countIn){beginCountdown(true);return}
 mode='ride';soundSet();last=performance.now()
}
function hideBox(){
 if($('inTransit'))return;
 const report=reportOpen();
 stopHornDemo();
 if(testTime>=0&&$('soundPanel'))stopListening();
 $('modal').hidden=true;
 if(report)updateAudioMix(true);
 if(mode==='pause')resumeFromPause(plan.lesson&&check<plan.targets.length)
 if(mode==='done')garageMode()
}
// 原視窗留在下層，取消確認時保留輸入、捲動與遊戲狀態。
function confirmAction(title,note,action,cancel='取消'){
 const dialog=$('actionConfirm');
 if(dialog.open)return Promise.resolve(false);
 $('confirmTitle').textContent=title;
 $('confirmNote').textContent=note;
 $('confirmCancel').textContent=cancel;
 $('confirmOK').textContent=action;
 dialog.onkeydown=e=>{e.stopPropagation();if(e.repeat)e.preventDefault()};
 return new Promise(resolve=>{
  const finish=accepted=>{dialog.close();resolve(accepted)};
  $('confirmOK').onclick=()=>finish(true);
  $('confirmCancel').onclick=()=>finish(false);
  dialog.oncancel=e=>{e.preventDefault();finish(false)};
  dialog.showModal()
 })
}
async function confirmHome(){
 if((mode!=='ride'&&mode!=='pause')||$('actionConfirm').open||p.finishShot)return;
 const riding=mode==='ride';
 if(riding)pauseRide();
 const note=plan.lesson?'本次教學將結束，之後可以從「選擇場地」重新開始。':
  plan.free?'將結束本次自由探索。':'本趟騎乘將結束，下次會從起點出發。';
 if(await confirmAction('回到主畫面？',note,'結束騎乘')){
  garageMode()
 }else if(riding)resumeFromPause(plan.lesson)
}
function pauseRide(){
 if(mode==='ride'){closeAtlas();mode='pause';clearKeys();soundSet()}
}
function controls(){
 if(mode!=='ride')return;
 pauseRide();
 showBox('已暫停','<div id="runSummary"><div><b>'+icon('lock')+runConfig.title+'</b><small>'+runConfig.weatherText+'　／　'+b.name+'</small></div><button id="pauseProfile" title="個人設定" aria-label="個人設定">'+icon('profile')+'</button><button id="pauseVideo" title="畫面與效能" aria-label="畫面與效能">'+icon('settings')+'</button><button id="pauseHome">'+icon('home')+'回到主畫面</button></div><button id="pauseKeys">'+icon('keys')+'操作說明</button>','繼續騎乘',hideBox);
 if(touchRide)tiltSteering.mount();
 $('pauseProfile').onclick=showProfile;$('pauseVideo').onclick=showVideoSettings;
 $('pauseHome').onclick=confirmHome;$('pauseKeys').onclick=showKeys
}
