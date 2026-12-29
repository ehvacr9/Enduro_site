// 載入畫面與遊戲共用同一條排氣音色、限幅及音量路徑。
function createMotorOutput(audio){
 const master=audio.createGain();master.gain.value=0;
 let limit=audio.createDynamicsCompressor();limit.threshold.value=-13;limit.ratio.value=4.6;limit.attack.value=.006;limit.release.value=.135;
 // 倒數與開關音刻意不經過引擎限幅器，仍須和主混音一起在離頁時靜音。
 const gate=audio.createGain();
 master.connect(limit).connect(gate);gate.connect(audio.destination);
 const traffic=audio.createGain();traffic.gain.value=0;traffic.connect(limit);
 const output={audio,master,traffic,gate,blocked:false,wake};
 // Keep the first real tap in the browser's activation task, even before the 3D script loads.
 // The one-frame source is silent and shares the page's mute gate.
 let primed=false;
 function wake(gesture=false){
  if(output.blocked||document.hidden||audio.state==='running'||audio.state==='closed')return;
  const pending=audio.resume().catch(()=>{});
  if(gesture&&!primed&&navigator.userActivation?.isActive!==false){
   const pulse=audio.createBufferSource();
   pulse.buffer=audio.createBuffer(1,1,audio.sampleRate);
   pulse.connect(gate);pulse.onended=()=>pulse.disconnect();pulse.start();primed=true
  }
  return pending
 }
 let away=false,frozen=false,blurred=false;
 function visibility(){
  const blocked=away||frozen||blurred||document.hidden||phoneLaunch.blocked;
  if(output.blocked===blocked)return;
  output.blocked=blocked;
  if(blocked){
   // 不等下一幀或 suspend 的 Promise。離頁後計時器可能立刻被凍結。
   gate.gain.value=0;
   audio.suspend().catch(()=>{});
   output.onhide?.()
  }else{
   if(output.onshow)output.onshow();
   else wake();
   gate.gain.value=1
  }
 }
 window.addEventListener('pagehide',()=>{away=true;visibility()});
 window.addEventListener('pageshow',()=>{away=blurred=frozen=false;visibility()});
 document.addEventListener('freeze',()=>{frozen=true;visibility()});
 document.addEventListener('resume',()=>{frozen=false;visibility()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)blurred=false;visibility()});
 document.addEventListener('phoneholdchange',visibility);
 // 有些手機內嵌瀏覽器收起視窗時只有 blur。桌面切換視窗仍沿用原來的操作。
 if(navigator.maxTouchPoints){
  window.addEventListener('blur',()=>{blurred=true;visibility()});
  const focus=()=>{blurred=false;visibility()};
  window.addEventListener('focus',focus);
  window.addEventListener('pointerdown',focus,{passive:true,capture:true})
 }
 audio.addEventListener('statechange',()=>{
  if(audio.state==='running')primed=false;
  if(output.blocked&&audio.state==='running')audio.suspend().catch(()=>{})
 });
 visibility();
 let drive=audio.createWaveShaper(),curve=new Float32Array(4096);
 for(let i=0;i<curve.length;i++){let x=2*i/(curve.length-1)-1;curve[i]=Math.tanh((x+.064*x*x)*1.49)*.89}
 drive.curve=curve;drive.oversample='2x';
 let lowcut=audio.createBiquadFilter();lowcut.type='highpass';lowcut.frequency.value=29;
 let pipe=audio.createBiquadFilter();pipe.type='peaking';pipe.frequency.value=208;pipe.Q.value=.91;pipe.gain.value=1.15;
 let body=audio.createBiquadFilter();body.type='lowpass';body.frequency.value=7200;
 // Keep the filters warm while the first idle pulses use the media path.
 const engineLevel=output.engineLevel=audio.createGain();
 lowcut.connect(drive).connect(pipe).connect(body).connect(engineLevel).connect(master);
 // A WebView may leave addModule pending. Start the deadline only once the
 // garage is visible and playback is allowed, never during downloads or a prompt.
 let fallbackTimer;
 output.demand=()=>{
  if(!fallbackTimer&&output.fallback&&audio.state==='running')fallbackTimer=setTimeout(output.fallback,180)
 };
 // A registered worklet can still fail at render time. Keep the original filters and gain path.
 output.buffered=()=>bufferedMotor(audio,lowcut);
 output.ready=connectMotor(audio,lowcut,output).finally(()=>{clearTimeout(fallbackTimer);output.fallback=null});
 return output
}
async function connectMotor(audio,engineIn,output){
 let engineNode;
 if(audio.audioWorklet&&window.AudioWorkletNode){
  let uri;
  try{
   const source='const mix=(a,b,t)=>a+(b-a)*t;\n'+engineNm.toString()+'\n'+PressureMotor.toString()+'\nclass MotorWork extends AudioWorkletProcessor{constructor(){super();this.synth=new PressureMotor(sampleRate);this.port.onmessage=e=>e.data.s?this.synth.setup(e.data):this.synth.update(e.data)}process(ins,outs){this.synth.render(outs[0][0],outs[0][1],currentTime);return true}}registerProcessor("gh-engine",MotorWork)';
   // 直接開啟 dist/index.html 時，Chrome 無法載入 file: 頁面的 Blob 模組。
   // 將同一份合成器嵌入網址，避免離線試玩時退回主執行緒合成。
   if(location.protocol==='file:')uri='data:text/javascript;charset=utf-8,'+encodeURIComponent(source);
   else uri=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   const stalled=new Promise((_,reject)=>{output.fallback=()=>reject(Error('AudioWorklet timeout'))});
   await Promise.race([audio.audioWorklet.addModule(uri),stalled]);
   engineNode=new AudioWorkletNode(audio,'gh-engine',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});
   engineNode.connect(engineIn);return {engineNode}
  }catch(err){console.info('使用本機音訊緩衝器',err.message)}finally{if(uri?.startsWith('blob:'))URL.revokeObjectURL(uri)}
 }
 return output.buffered()
}
function bufferedMotor(audio,engineIn){
 const processor=new PressureMotor(audio.sampleRate);
 const engineNode=audio.createScriptProcessor(1024,0,2);
 engineNode.onaudioprocess=e=>processor.render(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1),e.playbackTime);
 engineNode.connect(engineIn);return {engineNode,processor}
}
