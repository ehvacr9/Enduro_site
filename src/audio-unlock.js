// 在下載 3D 程式時就建立音訊節點。尚未傳入車款，合成器只輸出靜音。
const takePreparedAudio=(()=>{
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return ()=>null;
 // @initialMotor
 let output,context;
 try{
  context=new Audio({latencyHint:'interactive'});
  output=createMotorOutput(context)
 }catch{
  context?.close().catch(()=>{});
  return ()=>null
 }
 // 載入期間遇到自然操作可先取得播放授權，不在這裡改音量或發動引擎。
 const events=['pointerdown','pointerup','touchend','click','keydown'];
 function allow(){
  if(document.hidden||output.blocked||context.state==='running')return;
  context.resume().catch(()=>{})
 }
 for(const type of events)window.addEventListener(type,allow,{capture:true,passive:true});
 return ()=>{
  for(const type of events)window.removeEventListener(type,allow,true);
  const prepared=output;
  output=context=null;
  return prepared
 }
})();
