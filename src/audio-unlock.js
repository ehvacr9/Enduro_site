// 在下載 3D 程式時就建立音訊節點。尚未傳入車款，合成器只輸出靜音。
const takePreparedAudio=(()=>{
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return ()=>null;
 // @initialMotor
 let output;
 function prepare(){
  if(output)return output;
  let context;
  try{
   context=new Audio({latencyHint:'interactive'});
   output=createMotorOutput(context);
   return output
  }catch{
   // 部分 WebView 要等到首次觸控才允許建立輸出。
   context?.close().catch(()=>{})
  }
 }
 // If autoplay is permitted, start the output clock while loading. The master stays at zero.
 prepare()?.wake();
 const events=['touchstart','pointerdown','pointerup','touchend','click','keydown'];
 function allow(){
  if(!document.hidden)prepare()?.wake(true)
 }
 for(const type of events)window.addEventListener(type,allow,{capture:true,passive:true});
 return ()=>{
  for(const type of events)window.removeEventListener(type,allow,true);
  const prepared=output;
  output=null;
  return prepared
 }
})();
