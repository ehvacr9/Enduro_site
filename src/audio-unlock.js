// 手機可能在下載遊戲程式時就點了載入畫面。保留這次操作啟用的輸出，
// 正式混音器接手後使用同一個 AudioContext。
(()=>{
 if(!navigator.maxTouchPoints)return;
 const button=document.getElementById('soundUnlock');
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!button||!Audio)return;
 const events=['pointerdown','pointerup','touchend','click'];
 // @initialMotor
 let output;
 function visibility(){
  if(!output)return;
  if(document.hidden)output.audio.suspend().catch(()=>{});
  else output.audio.resume().catch(()=>{})
 }
 function warm(){
  if(document.hidden)return;
  try{
   if(!output){
    const audio=new Audio({latencyHint:'interactive'});
    output=createMotorOutput(audio);
    output.ready.then(({engineNode,processor})=>{
     const state={s:initial,rpm:initial.idle,reset:true,throttle:0,load:0,coast:0};
     if(processor)processor.setup(state);else engineNode.port.postMessage(state);
     output.idling=initial.code
    });
    output.master.gain.setTargetAtTime(.53,audio.currentTime,.008)
   }
   if(output.audio.state!=='running')output.audio.resume().catch(()=>{});
   button.hidden=true
  }catch{/* 仍可由車庫的音效按鈕啟用。 */}
 }
 button.hidden=false;
 for(const type of events)window.addEventListener(type,warm,{capture:true,passive:true});
 document.addEventListener('visibilitychange',visibility);
 button.takeOutput=()=>{
  for(const type of events)window.removeEventListener(type,warm,true);
  document.removeEventListener('visibilitychange',visibility);
  delete button.takeOutput;
  button.hidden=true;
  return output
 }
})();
