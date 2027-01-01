// A road station survives map changes without serialising transient suspension or physics state.
const titleScreen=(()=>{
 const dialog=$('journeyTitle'),go=$('journeyGo'),links=$('journeyLinks');
 const names={studio:'台北・萬華',metro:'北部公路',forest:'光華坑',coast:'水牛坑',link:'林口聯絡道'};
 const shelf=()=>playerAccount.user()?.shelf||'local';
 const key=()=>'enduro/journey/1/'+shelf();
 const read=id=>{try{return JSON.parse(localStorage.getItem(id))}catch{return null}};
 let pending=null,slot=null,ready=false,requested='',lastSave=0,savedKey;
 const direct=new URLSearchParams(location.search).has('map');
 function snapshot(){
  const data=read(key());
  if(data&&Object.hasOwn(names,data.area)&&Number.isInteger(data.bike)&&bikes[data.bike]&&
    Number.isFinite(data.s)&&Number.isFinite(data.heading))return data;
  const rides=read('enduro/exploration/'+shelf());
  const old=Array.isArray(rides)&&rides.find(v=>Number.isInteger(v?.bike)&&bikes[v.bike]);
  return old?{area:'forest',bike:old.bike}:null
 }
 function save(force=false){
  if(!savedKey||!p||!['ride','atlas','pause'].includes(mode)||!plan.free||publicRoom.active||p.fall||p.air||p.recovery)return;
  const now=performance.now();
  if(!force&&now-lastSave<4000)return;
  lastSave=now;
  const area=plan.city?(metro.is(p.s)?'metro':'studio'):plan.corridor?'link':plan.coastal?'coast':'forest';
  try{localStorage.setItem(savedKey,JSON.stringify({area,bike:selected,s:p.s,heading:p.heading,...(area==='metro'?{x:p.x,z:p.z,network:2}:{})}))}catch{}
 }
 window.addEventListener('pagehide',()=>save(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)});
 function start(){
  if(!ready||!requested)return;
  dialog.close();$('menu').inert=false;
  azimuth=-2.102;studioElevation=.179;focusZoom=1;resize();lastChoice=-1;
  if(requested==='garage'){displayGarage(0);return}
  if(requested==='lesson'){switchRoute(garageRoutes.indexOf(lessonRoute));begin();return}
  pending=slot;
  const area=slot?.area||'studio';
  switchRoute(area==='coast'?garageRoutes.indexOf(coastMap.load()):forestIndex);
  journey.chooseHome(area==='metro'||area==='studio');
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
  go.textContent=slot?'繼續旅程':'開始旅程';
  links.hidden=false;
  $('journeyWhere').textContent=names[slot?.area||'studio'];
  $('journeyBike').textContent=b.make+' '+b.name;
  go.onclick=()=>request('ride');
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
 function locate(){
  if(pending?.area==='link'){corridor.enter();plan=corridor.route}
 }
 function spawn(fallback){
  const data=pending;pending=null;
  let s=data?.s;
  if(plan.city&&data?.area==='metro'){
   if(data.network!==2)s=fallback;
   else if(Number.isFinite(data.x)&&Number.isFinite(data.z)&&!metro.valid(s))s=cityRoad.project(data.x,data.z)?.s
  }
  let valid=false;
  if(Number.isFinite(s)){
   if(plan.city&&metro.is(s))valid=metro.valid(s);
   else if(plan.corridor)valid=s>=plan.spawn.s&&s<=plan.nodes.at(-1).s;
   else if(plan.coastal){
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
 return {show,finish,locate,spawn,save,get departing(){return requested==='ride'||requested==='lesson'}}
})();
