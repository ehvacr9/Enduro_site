// 展示只改車模和按鈕，鏡頭、背景與全車檢視共用。
let tour=null;
function resetHardware(m){
 illuminateAft(m.tail,false,false);m.optics.lens.color.set(0xfff3d0);
 m.headGlare.visible=m.tailGlare.visible=false;
 if(m.auxLamp)m.auxLamp.visible=false;
 m.rider.torso.visible=m.rider.limbs.visible=false;
 setSupport(m.pedals.stand,0);pedalMotion(m,0,0,0)
}
function leaveGaragePreview(){
 if(testTime>=0)stopListening();
 stopTour()
}

// 試聽用同一條 120 Hz 音軌的檔位標記，跳播與換車都不需另排計時器。
function animateShifter(m,demo,frame){
 let movement=0;
 for(let stage=2;stage<=4;stage++){
  const age=(frame-demo.marks[stage])/120;
  if(age<-.12||age>.20)continue;
  // 斷油時踏點已到位，回位彈簧在接合後把踏點送回中央。
  const press=smooth(-.12,0,age)*(1-smooth(.055,.20,age));
  movement=stage===2?-press:press;
  break
 }
 pedalMotion(m,max(movement,0),max(-movement,0),0)
}

function tourSequence(m,type){
 if(type==='suspension')return [
  {part:'fork',name:'前避震',duration:5.2},
  {part:'shock',name:'後避震',duration:5.2}
 ];
 const steps=[{part:'head',name:'大燈',duration:2.45}];
 if(m.tail.lens)steps.push({part:'tail',name:'尾燈',duration:2.1},{part:'brake',name:'煞車燈',duration:2.45});
 if(m.tail.kit.kind)steps.push({part:'left',name:'左方向燈',dir:-1,duration:2.1},{part:'right',name:'右方向燈',dir:1,duration:2.1});
 return steps
}
const tourButtons={suspension:$('suspensionOpen'),lights:$('lightsOpen')};
function tourCaption(){
 const {button,steps,index,playing}=tour,step=steps[index];
 button.innerHTML=icon(playing?'pause':'play')+'<span>'+step.name+'</span>';
 const action=playing?'暫停':'繼續';
 button.title=action+'播放 · '+step.name+' '+(index+1)+' / '+steps.length;
 if(tour.type==='suspension'){
  const spec=suspensionSpecs[b.code],front=step.part==='fork';
  button.title+=' · '+(front?spec.front:spec.rear)+' '+(front?b.fTravel:b.rTravel)+' mm（'+(front?spec.frontBasis:spec.rearBasis)+'）'
 }
 button.setAttribute('aria-label',action+button.dataset.label.slice(1)+'展示，'+step.name);
 button.setAttribute('aria-pressed',String(playing))
}
function startTour(type){
 if(testTime>=0)stopListening();
 if(cockpitView)inspectBars();
 stopTour();
 const m=models[selected],button=tourButtons[type];
 tour={type,button,steps:tourSequence(m,type),index:0,time:0,playing:true};
 button.classList.add('active');
 $('tourExit').hidden=false;
 tourCaption();advanceTour(0);lastChoice=-1
}
function stopTour(){
 if(!tour)return;
 const {button}=tour,m=models[selected];
 button.classList.remove('active');
 button.innerHTML=icon('play')+button.dataset.label;
 button.title=button.dataset.hint;button.removeAttribute('aria-label');
 button.setAttribute('aria-pressed','false');
 $('tourExit').hidden=true;
 tour=null;resetHardware(m);pose(m,0,0,0,0,0,0,0);lastChoice=-1
}
for(const [type,button] of Object.entries(tourButtons)){
 button.dataset.label=button.textContent;
 button.dataset.hint=button.title;
 button.onclick=()=>{
  if(tour?.type!==type){startTour(type);return}
  tour.playing=!tour.playing;tourCaption()
 }
}
$('tourExit').onclick=stopTour;

// 每段按壓兩次。從靜止開始，回彈後留出停頓再切換軸，避免瞬間跳動。
function demoCompression(bike,front,fraction){
 const span=(front?bike.fTravel:bike.rTravel)*.001,k=front?bike.kF:bike.kR,d=front?bike.dF:bike.dR;
 const peak=compressionLimit(span)*min(1,.94/sqrt(k)),t=fraction*2%1;
 const release=.80+.10*(d-1);
 const press=smooth(.025,.44,t)*(1-smooth(.44,release,t));
 const rebound=smooth(release-.06,release+.035,t)*(1-smooth(release+.035,.99,t));
 return peak*(press-.05*rebound/d)
}

// 回傳車模是否有變化。燈光亮度不變時仍可更新進度條，不必每幀重畫 3D 場景。
function advanceTour(dt){
 const m=models[selected],{steps}=tour;
 tour.time+=dt;
 const duration=steps[tour.index].duration;
 if(tour.time>=duration){
  tour.time-=duration;tour.index=(tour.index+1)%steps.length;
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
 const on=dir?tour.time%.7<.35:tour.time>.32&&tour.time<step.duration-.23;
 if(tour.lastLamp===step&&tour.lampOn===on)return false;
 tour.lastLamp=step;tour.lampOn=on;
 const brake=step.part==='brake'&&on,tail=!head&&(step.part!=='tail'||on);
 m.optics.lens.color.set(head&&on?0xfffeef:0x687276);
 m.headGlare.visible=head&&on;m.headGlare.material.opacity=.78;
 if(m.auxLamp)m.auxLamp.visible=head&&on;
 illuminateAft(m.tail,tail,brake,dir,on);
 m.tailGlare.visible=tail;m.tailGlare.material.opacity=brake?.93:.24;
 pedalMotion(m,0,0,brake?1:0);
 return true
}
