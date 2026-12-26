// 載入畫面與遊戲共用同一條排氣音色、限幅及音量路徑。
function createMotorOutput(audio){
 const master=audio.createGain();master.gain.value=0;
 let limit=audio.createDynamicsCompressor();limit.threshold.value=-13;limit.ratio.value=4.6;limit.attack.value=.006;limit.release.value=.135;
 master.connect(limit).connect(audio.destination);
 let drive=audio.createWaveShaper(),curve=new Float32Array(4096);
 for(let i=0;i<curve.length;i++){let x=2*i/(curve.length-1)-1;curve[i]=Math.tanh((x+.064*x*x)*1.49)*.89}
 drive.curve=curve;drive.oversample='2x';
 let lowcut=audio.createBiquadFilter();lowcut.type='highpass';lowcut.frequency.value=29;
 let pipe=audio.createBiquadFilter();pipe.type='peaking';pipe.frequency.value=208;pipe.Q.value=.91;pipe.gain.value=1.15;
 let body=audio.createBiquadFilter();body.type='lowpass';body.frequency.value=7200;
 const engineIn=audio.createGain();engineIn.connect(lowcut).connect(drive).connect(pipe).connect(body).connect(master);
 return {audio,master,ready:connectMotor(audio,engineIn)}
}
async function connectMotor(audio,engineIn){
 let engineNode,processor;
 if(audio.audioWorklet&&window.AudioWorkletNode){
  let uri;
  try{
   const source='const mix=(a,b,t)=>a+(b-a)*t;\n'+engineNm.toString()+'\n'+PressureMotor.toString()+'\nclass MotorWork extends AudioWorkletProcessor{constructor(){super();this.synth=new PressureMotor(sampleRate);this.port.onmessage=e=>e.data.s?this.synth.setup(e.data):this.synth.update(e.data)}process(ins,outs){this.synth.render(outs[0][0],outs[0][1]);return true}}registerProcessor("gh-engine",MotorWork)';
   // 直接開啟 dist/index.html 時，Chrome 無法載入 file: 頁面的 Blob 模組。
   // 將同一份合成器嵌入網址，避免離線試玩時退回主執行緒合成。
   if(location.protocol==='file:')uri='data:text/javascript;charset=utf-8,'+encodeURIComponent(source);
   else uri=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   await audio.audioWorklet.addModule(uri);
   engineNode=new AudioWorkletNode(audio,'gh-engine',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});
   engineNode.connect(engineIn);return {engineNode,processor}
  }catch(err){console.info('使用本機音訊緩衝器',err.message)}finally{if(uri?.startsWith('blob:'))URL.revokeObjectURL(uri)}
 }
 processor=new PressureMotor(audio.sampleRate);
 engineNode=audio.createScriptProcessor(1024,0,2);
 engineNode.onaudioprocess=e=>processor.render(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1));
 engineNode.connect(engineIn);return {engineNode,processor}
}
