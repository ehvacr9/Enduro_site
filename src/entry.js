// A road station survives map changes without serialising transient suspension or physics state.
const titleScreen=(()=>{
 const dialog=$('journeyTitle'),go=$('journeyGo'),links=$('journeyLinks');
 const names={forest:'光華坑',coast:'水牛坑',zhongkeng:'龜山中坑'};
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
  const area=plan.coastal?'coast':plan.venue?'zhongkeng':'forest';
  try{localStorage.setItem(savedKey,JSON.stringify({area,bike:selected,s:p.s,heading:p.heading}))}catch{}
 }
 window.addEventListener('pagehide',()=>save(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)});
 function start(){
  if(!ready||!requested)return;
  dialog.close();$('menu').inert=false;
  azimuth=-2.102;studioElevation=.179;focusZoom=1;resize();lastChoice=-1;
  if(requested==='map'){displayGarage(0);islandPicker.open();return}
  if(requested==='garage'){displayGarage(0);return}
  pending=slot;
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
  if(slot)switchRoute(slot.area==='zhongkeng'?garageRoutes.indexOf(zhongkengMap.load()):slot.area==='coast'?garageRoutes.indexOf(coastMap.load()):forestIndex);
  renderHome()
 }
 function home(confirmed=false){
  if(dialog.open||mode!=='garage')return;
  leaveGaragePreview();
  if(cockpitView)inspectBars();
  garageOrbit.clear();focusZoom=1;spin=0;mouse=null;
  if(confirmed||slot?.bike!==selected||slot?.area!==(plan.coastal?'coast':plan.venue?'zhongkeng':'forest')||plan.lesson)slot=null;
  renderHome()
 }
 function validStation(s){
  if(!Number.isFinite(s))return false;
  if(plan.venue){
   const line=plan.lines[floor((s-plan.venue.base)/STRIDE)];
   return !!line&&s>=line[0].s&&s<=line.at(-1).s
  }
  const tr=tracks[floor(s/STRIDE)];
  return !!tr&&s>=tr.from&&s<=tr.to
 }
 function renderHome(){
  if(slot&&!validStation(slot.s))slot=null;
  const point=slot?(plan.spots.find(q=>q.s===slot.s)?.name||fieldName(slot.s)):
   plan.lesson?'訓練場起點':plan.spawn.name;
  $('journeyPoint').textContent=point;
  $('journeyStart').setAttribute('aria-label',(slot?'續騎位置':'出發位置')+'，'+point);
  $('journeyWeather').innerHTML=icon(weatherLabel(wx.id))+weatherText(wx);
  requested='';go.disabled=false;$('menu').inert=true;
  go.textContent=slot?'繼續騎乘':plan.lesson?'開始教學':'開始騎乘';
  links.hidden=false;
  $('journeyWhere').textContent=plan.lesson?'虛擬訓練場':plan.venue?plan.short:names.forest;
  $('journeyBike').textContent=b.make+' '+b.name;
  go.onclick=()=>request('ride');
  $('journeyMap').hidden=false;
  $('journeyMap').onclick=()=>request('map');
  $('journeyGarage').onclick=()=>request('garage');
  dialog.oncancel=e=>e.preventDefault();
  dialog.onkeydown=e=>{
   if(e.key==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON'){
    e.preventDefault();e.stopPropagation();go.click()
   }
  };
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
  const valid=validStation(s);
  resetState(valid?s:fallback,true);
  if(valid)p.heading=data.heading;
  savedKey=plan.free&&!publicRoom.active?key():null
 }
 return {show,home,finish,spawn,save,get departing(){return requested==='ride'}}
})();
