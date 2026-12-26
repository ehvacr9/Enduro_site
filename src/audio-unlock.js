// 手機可能在下載遊戲程式時就點了載入畫面。保留這次操作啟用的輸出，
// 正式混音器接手後使用同一個 AudioContext。
(()=>{
 if(!navigator.maxTouchPoints)return;
 const button=document.getElementById('soundUnlock');
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!button||!Audio)return;
 const events=['pointerdown','pointerup','touchend','click'];
 let context;
 function warm(){
  if(document.hidden)return;
  try{
   context??=new Audio({latencyHint:'interactive'});
   if(context.state!=='running')context.resume().catch(()=>{});
   button.hidden=true
  }catch{/* 載入完成後仍可由遊戲中的音效按鈕啟用。 */}
 }
 button.hidden=false;
 for(const type of events)window.addEventListener(type,warm,{capture:true,passive:true});
 button.takeContext=()=>{
  for(const type of events)window.removeEventListener(type,warm,true);
  delete button.takeContext;
  button.hidden=true;
  return context
 }
})();
