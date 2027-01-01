// A road station survives map changes without serialising transient suspension or physics state.
const titleScreen=(()=>{
 const dialog=$('journeyTitle'),go=$('journeyGo'),links=$('journeyLinks');
 const names={forest:'光華坑',coast:'水牛坑'};
 const shelf=()=>playerAccount.user()?.shelf||'local';
 const key=()=>'enduro/offroad/1/'+shelf();
 const read=id=>{try{return JSON.parse(localStorage.getItem(id))}catch{return null}};
 let pending=null,slot=null,ready=false,requested='',lastSave=0,savedKey;
 const direct=new URLSearchParams(location.search).has('map');
 function snapshot(){
  const data=read(key());
  if(data&&Object.hasOwn(names,data.area)&&Number.isInteger(data.bike)&&bikes[data.bike]&&
    Number.isFinite(data.s)&&Number.isFinite(data.heading))return data;
  return null
 }
 function save(force=false){
  if(!savedKey||!p||!['ride','atlas','pause'].includes(mode)||!plan.free||publicRoom.active||p.fall||p.air||p.recovery)return;
  const now=performance.now();
  if(!force&&now-lastSave<4000)return;
  lastSave=now;
  const area=plan.coastal?'coast':'forest';
  try{localStorage.setItem(savedKey,JSON.stringify({area,bike:selected,s:p.s,heading:p.heading}))}catch{}
 }
 window.addEventListener('pagehide',()=>save(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)});
 function start(){
  if(!ready||!requested)return;
  dialog.close();$('menu').inert=false;
  azimuth=-2.102;studioElevation=.179;focusZoom=1;resize();lastChoice=-1;
  if(requested==='map'){displayGarage(0);islandPicker.open(true);return}
  if(requested==='garage'){displayGarage(0);return}
  if(requested==='lesson'){switchRoute(garageRoutes.indexOf(lessonRoute));begin();return}
  pending=slot;
  const area=slot.area;
  switchRoute(area==='coast'?garageRoutes.indexOf(coastMap.load()):forestIndex);
  begin();
  $('loadTitle').textContent=$('journeyWhere').textContent;
  $('loadMeta').textContent=b.make+' '+b.name+'　·　'+weatherText(wx)
 }
 function request(action){
  if(requested)return;
  requested=action;
  resumeSound();links.hidden=true;go.disabled=true;go.textContent='準備中…';
  start()
 }
 function show(){
  if(direct)return;
  slot=snapshot();
  const i=slot?.bike??bikes.findIndex(v=>v.name==='CRF150L');
  choose(i);
  go.textContent=slot?'繼續騎乘':'選擇場地';
  links.hidden=false;
  $('journeyWhere').hidden=!slot;
  $('journeyWhere').textContent=slot?names[slot.area]:'自由越野探索';
  $('journeyBike').textContent=b.make+' '+b.name;
  go.onclick=()=>request(slot?'ride':'map');
  $('journeyMap').hidden=!slot;
  $('journeyMap').onclick=()=>request('map');
  $('journeyGarage').onclick=()=>request('garage');
  $('journeyPractice').onclick=()=>request('lesson');
  dialog.oncancel=e=>e.preventDefault();
  dialog.showModal();$('loader').hidden=true;
  resize();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let previous=-1;
  function animate(time){
   if(!dialog.open)return;
   if(!document.hidden&&!graphicsPaused&&(previous<0||!reduced.matches&&time-previous>(ready?42:280))){
    previous=time;azimuth=-1.96+.48*sin(time*.00024);studioElevation=.13+.045*cos(time*.00037);
    displayGarage(0);lastAz=azimuth;lastChoice=selected
   }
   $('journeyMeter').style.transform='scaleX('+loadedPercent/100+')';
   requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
 }
 function finish(){
  ready=true;
  if(direct){$('menu').inert=false;return}
  $('journeyMeter').hidden=true;start()
 }
 function spawn(fallback){
  const data=pending;pending=null;
  const s=data?.s;
  let valid=false;
  if(Number.isFinite(s)){
   if(plan.coastal){
    const line=plan.lines[floor(s/STRIDE)-60];
    valid=!!line&&s>=line[0].s&&s<=line.at(-1).s
   }else{
    const tr=tracks[floor(s/STRIDE)];
    valid=!!tr&&s>=tr.from&&s<=tr.to
   }
  }
  resetState(valid?s:fallback,true);
  if(valid)p.heading=data.heading;
  savedKey=plan.free&&!publicRoom.active?key():null
 }
 return {show,finish,spawn,save,get departing(){return requested==='ride'||requested==='lesson'}}
})();
