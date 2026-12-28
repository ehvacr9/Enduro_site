// 展示只改車模和按鈕，保留目前的視角和縮放。
let tour=null;
function resetHardware(m){
 setStarter(m,null);
 resetSignal(m);
 illuminateAft(m.tail,false,false);m.optics.lens.color.set(0xfff3d0);
 m.headGlare.visible=m.tailGlare.visible=false;
 if(m.auxLamp)m.auxLamp.visible=false;
 m.rider.torso.visible=m.rider.limbs.visible=false;
 setSupport(m.pedals.stand,0);pedalMotion(m,0,0,0)
}
function leaveGaragePreview(){
 endWash();
 stopHornDemo();
 if(testTime>=0)stopListening();
 stopTour()
}

// 試聽用同一條 120 Hz 音軌的檔位標記，跳播與換車都不需另排計時器。
function animateShifter(m,demo,frame){
 let movement=0;
 for(let stage=2;stage<demo.coast;stage++){
  const age=(frame-demo.marks[stage])/120;
  if(age<-.12||age>.20)continue;
  // 斷油時踏點已到位，回位彈簧在接合後把踏點送回中央。
  const press=smooth(-.12,0,age)*(1-smooth(.055,.20,age));
  movement=stage===2?-press:press;
  break
 }
 pedalMotion(m,max(movement,0),max(-movement,0),0)
}

const suspensionDuration=5.2;
function tourSequence(m,type){
 if(type==='suspension')return [
  {part:'fork',name:'前避震',duration:suspensionDuration},
  {part:'shock',name:'後避震',duration:suspensionDuration}
 ];
 const steps=[{part:'head',name:'大燈',duration:2.45}];
 if(m.tail.lens)steps.push({part:'tail',name:'尾燈',duration:2.1},{part:'brake',name:'煞車燈',duration:2.45});
 if(m.tail.kit.kind){
  const cancelAt=signalCancelTime(m.instruments.turn.spec),duration=cancelAt+.44;
  steps.push({part:'left',name:'左方向燈',dir:-1,cancelAt,duration},{part:'right',name:'右方向燈',dir:1,cancelAt,duration})
 }
 return steps
}
// 四個展示鍵共用播放與停止狀態。播放中保留目前段落，輔助名稱說明再次按下的作用。
for(const button of document.querySelectorAll('#soundTools .playback')){
 button.dataset.label=button.textContent;
 button.dataset.hint=button.title
}
function playback(button,active,caption){
 const {label,hint}=button.dataset;
 button.innerHTML=icon(active?'stop':'play')+(active?caption:label);
 button.title=active?'停止'+label.slice(1)+'播放（Esc）':hint;
 button.setAttribute('aria-pressed',String(active));
 if(active)button.setAttribute('aria-label',button.title);
 else{
  button.removeAttribute('aria-label');
  button.style.removeProperty('--progress')
 }
}
const tourButtons={suspension:$('suspensionOpen'),lights:$('lightsOpen')};
function tourCaption(){
 const {button,steps,index}=tour,step=steps[index];
 playback(button,true,'<span>'+step.name+'</span>');
 button.title+=' · '+step.name+' '+(index+1)+' / '+steps.length;
 if(tour.type==='suspension'){
  const spec=suspensionSpecs[b.code],front=step.part==='fork';
  button.title+=' · 緩壓 → 快壓 · '+(front?spec.front:spec.rear)+' '+(front?b.fTravel:b.rTravel)+' mm（'+(front?spec.frontBasis:spec.rearBasis)+'）'
  const axis=front?suspensionTuning[b.code].front:suspensionTuning[b.code].rear;
  if(axis.rate)button.title+=' · 參考簧率 '+axis.rate+(axis.second?' → '+axis.second:'')+' N/mm'+(front&&axis.count!==1?'（每支）':'')
 }else if(step.part==='head')button.title+=' · '+equipment[b.code].light;
 button.setAttribute('aria-label','停止'+button.dataset.label.slice(1)+'展示，'+step.name)
}
function startTour(type){
 leaveGaragePreview();
 const m=models[selected],button=tourButtons[type];
 tour={type,button,steps:tourSequence(m,type),index:0,time:0};
 if(type==='lights'&&m.instruments.turn&&!muted)startAudio();
 tourCaption();advanceTour(0);lastChoice=-1
}
function stopTour(){
 if(!tour)return;
 const m=models[selected];
 playback(tour.button,false);
 tour=null;resetHardware(m);pose(m,0,0,0,0,0,0,0);benchMeter(m);lastChoice=-1;
 updateAudioMix()
}
for(const [type,button] of Object.entries(tourButtons)){
 button.onclick=()=>tour?.type===type?stopTour():startTour(type)
}

// 每端先緩壓、再快速加載。用騎乘的固定步長預先計算並快取。
const suspensionDemos=new WeakMap();
function demoCompression(bike,front,fraction){
 const axis=front?bike.frontAxis:bike.rearAxis;
 let samples=suspensionDemos.get(axis);
 if(!samples){
  const state={cf:0,cr:0,vf:0,vr:0,kick:0},half=suspensionDuration/2;
  const n=round(suspensionDuration/step);
  samples=new Float32Array(n+1);
  for(let i=1;i<=n;i++){
   if(i===n/2||i===n){state[axis.u]=state[axis.v]=0;continue}
   const time=i*step,t=time%half;
   const press=time<half?smooth(.10,1.04,t):smooth(.96,1.04,t);
   const load=press*(1-smooth(1.25,1.35,t));
   // 車庫以人力下壓示範，不能把林道可用到的完整落地行程當成展示負載。
   const displayTravel=min(.109,(axis.limit+axis.droop)*.35);
   advanceSuspension(state,axis,.78*displayTravel*load/axis.k,step);
   // 回位後消除肉眼不可見的數值殘量，讓切換與重播從靜止開始。
   samples[i]=state[axis.u]*(1-smooth(half-.15,half-.03,t))
  }
  suspensionDemos.set(axis,samples)
 }
 const at=clamp(fraction)*(samples.length-1),i=min(floor(at),samples.length-2);
 return mix(samples[i],samples[i+1],at-i)
}

// 回傳車模是否有變化。燈光亮度不變時仍可更新進度條，不必每幀重畫 3D 場景。
function advanceTour(dt){
 const m=models[selected],{steps}=tour;
 tour.time+=dt;
 while(tour.time>=steps[tour.index].duration){
  tour.time-=steps[tour.index].duration;
  if(++tour.index===steps.length){stopTour();return true}
  tourCaption()
 }
 const step=steps[tour.index],fraction=tour.time/step.duration;
 tour.button.style.setProperty('--progress',(tour.index+fraction)/steps.length);
 if(tour.type==='suspension'){
  const front=step.part==='fork',compression=demoCompression(b,front,fraction);
  pose(m,0,0,0,front?compression:0,front?0:compression,0,0);
  return true
 }
 const head=step.part==='head',dir=step.dir||0;
 // 第三次熄燈時，示範按入或撥回中央。開關與燈號使用同一條時間軸。
 const cancelAt=step.cancelAt;
 const moved=dir&&tour.time>=cancelAt?driveSignal(m,0,tour.time-cancelAt):driveSignal(m,dir,dir?tour.time:Infinity);
 const on=dir?!!m.tail.active:tour.time>.32&&tour.time<step.duration-.23;
 if(tour.lastLamp===step&&tour.lampOn===on)return moved;
 tour.lastLamp=step;tour.lampOn=on;
 const brake=step.part==='brake'&&on,tail=!head&&(step.part!=='tail'||on);
 m.optics.lens.color.set(head&&on?m.beam.lens:0x687276);
 m.headGlare.visible=head&&on;m.headGlare.material.opacity=.78;
 if(m.auxLamp)m.auxLamp.visible=head&&on;
 illuminateAft(m.tail,tail,brake);
 benchMeter(m);
 m.tailGlare.visible=tail;m.tailGlare.material.opacity=brake?.93:.24;
 pedalMotion(m,0,0,brake?1:0);
 return true
}
