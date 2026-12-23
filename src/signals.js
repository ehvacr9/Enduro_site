// 展示與騎乘共用 350 ms 亮、350 ms 暗的節拍。開關只在選邊或取消時動一次。
const signalHalfPeriod=.35;
function resetSignal(m){
 const {turn,horn}=m.instruments;
 if(!turn)return;
 setTurnLamps(m.tail,0);
 turn.reach=turn.slider.position.x=0;turn.slider.position.z=turn.restZ;
 poseHorn(horn,0)
}
function driveSignal(m,dir,time){
 const turn=m.instruments.turn;
 if(!turn)return false;
 const active=dir&&floor(time/signalHalfPeriod)%2===0?dir:0;
 if(active!==m.tail.active){
  setTurnLamps(m.tail,active);
  signalClick(!!active)
 }else if(!dir&&time===0)signalClick(false); // 暗拍時按下取消鍵
 const reach=smooth(0,.085,time)*(1-smooth(.25,.43,time));
 const push=smooth(.075,.15,time)*(1-smooth(.235,.385,time));
 const x=dir*.009*push,z=turn.restZ-(dir?0:.004*push);
 const pos=turn.slider.position,changed=x!==pos.x||z!==pos.z;
 turn.reach=reach;pos.x=x;pos.z=z;
 return changed
}
function rideSignal(m,h){
 if(mode!=='ride'||p.signalAge===Infinity)return;
 driveSignal(m,p.signal,p.signalAge);
 p.signalAge+=h;
 if(!p.signal&&p.signalAge>.43){
  driveSignal(m,0,Infinity);p.signalAge=Infinity
 }
}

// 短促的繼電器吸合 / 釋放聲，兩種音色各產生一次。只在燈態改變時播放，不另設循環計時器。
const relaySounds=[];
function relaySample(ctx,on){
 const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,round(rate*.052),rate);
 const data=buffer.getChannelData(0),hz=on?1350:920;
 for(let i=0;i<data.length;i++){
  const t=i/rate;
  const impact=(Math.random()*2-1)*exp(-620*t);
  const metal=(sin(TAU*hz*t)+.56*sin(TAU*hz*2.29*t))*exp(-132*t);
  const shell=sin(TAU*hz*.42*t)*exp(-86*t);
  data[i]=(.21*impact+.13*metal+.06*shell)*min(1,t*7000)*min(1,(.052-t)*500)
 }
 return buffer
}
function signalClick(on){
 if(muted||!audio||document.hidden||!$('modal').hidden)return;
 if(mode!=='ride'&&!(mode==='garage'&&tour?.playing))return;
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 const source=audio.createBufferSource();
 source.buffer=relaySounds[+on]??=relaySample(audio,on);
 source.connect(audio.destination);
 source.onended=()=>source.disconnect();
 source.start();
 // 閃爍期間保留音訊時鐘，避免每一拍都要重新喚醒。
 if(audioIdle())scheduleAudioIdle(650)
}
