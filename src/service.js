// 遊戲平衡用油箱容量（L），按車款代碼索引，油耗採四倍遊戲時間。
const tankLitres={CRF:7.8,YZ:6.2,EXC:9,'DR-Z':10,KLX:7.5,GS:20,'150':7.2,XG:9,XR:9.3,SEROW:9.3,VR:8,YZ125:7,'390':14.5,DT125:10,XR650L:10.6,EC300:8.5,TE300:8.5,RALLY:33,SE300:10.4};
function fuelRate(bike,rpm,throttle,slope,speed){
 const rev=clamp(rpm/bike.rev);
 const load=clamp(throttle)*(1+.85*max(0,slope)+.22*clamp(speed/30));
 return 4*(.22+bike.cc*.00055+rev*rev*(.65+load*(3.8+.009*bike.cc)))/3600
}
const service=(()=>{
 const fallback=new Map();
 let active=null,stats=null,saveTime=0,impactDelay=0;
 function load(){
  const id='enduro/service-v1/'+(playerAccount.user()?.shelf||'local')+'/'+b.code;
  const tank=tankLitres[b.code];
  let data=fallback.get(id);
  if(!data)try{data=JSON.parse(localStorage.getItem(id))}catch{}
  const read=(name,value)=>Number.isFinite(data?.[name])?clamp(data[name],0,value):value;
  return {id,tank,fuel:read('fuel',tank),engine:read('engine',1),tires:read('tires',1)}
 }
 function store(v=active){
  if(!v)return;
  try{localStorage.setItem(v.id,JSON.stringify(v));fallback.delete(v.id)}
  catch{fallback.set(v.id,v)}
 }
 function start(){
  active=plan.free?load():null;
  stats=active?{used:0,litres:0,repairs:0,falls:0,impacts:0,climb:0}:null;
  saveTime=impactDelay=0
 }
 function end(){store();active=stats=null}
 function stations(route){
  if(route.lesson)return [];
  if(route.city)return [route.spawn];
  if(route.corridor)return linkStations.stops;
  if(route.coastal)return [{...route.spots[0],name:'停車區'}];
  return [{...launchPoint(),name:'停車場'},landSigns.find(q=>q.name==='竹林休息區'),landSigns.find(q=>q.name==='電塔底')]
 }
 function closest(){
  return stations(plan).map(q=>({...q,distance:hypot(p.x-q.x,p.z-q.z)})).sort((a,b)=>a.distance-b.distance)[0]
 }
 function empty(){return active&&active.fuel<=0}
 function tick(dt){
  if(!active)return;
  impactDelay=max(0,impactDelay-dt);
  if((saveTime+=dt)>=12){store();saveTime=0}
  if(p.recovery||p.fall)return;
  if(!p.air&&!p.hand&&p.v>0){
   stats.climb+=max(0,sin(p.roadPitch))*p.v*dt;
   active.tires=max(0,active.tires-dt*(p.v*(1+wx.mire)+p.spinSpeed*3)/350000)
  }
  if(p.stalled||p.cranking||p.ignitionPending||!p.rpm)return;
  const old=active.fuel;
  const amount=min(old,dt*fuelRate(b,p.rpm,p.throttle,sin(p.roadPitch),p.v));
  stats.used+=amount;active.fuel-=amount;
  if(empty()){
   if(p.pilot)togglePilot();
   killMotor();store();tell('燃油耗盡 · 停車補給或呼叫救援',6)
  }else if(old>active.tank*.15&&active.fuel<=active.tank*.15)tell('低油量 · 地圖可查看補給點',5)
 }
 function damage(kind,force){
  if(!active||p.recovery||p.hand)return;
  if(kind==='fall')stats.falls++;
  if(impactDelay>0)return;
  const loss=clamp(force,.025,.25);
  active.engine=max(0,active.engine-loss*(kind==='land'?.25:1));
  active.tires=max(0,active.tires-loss*(kind==='land'?1:.45));
  stats.impacts++;impactDelay=1.2;store()
 }
 function topUp(v,litres){
  const amount=min(v.tank-v.fuel,litres);
  v.fuel+=amount;if(stats)stats.litres+=amount;store(v)
 }
 function emergency(){
  if(!empty())return false;
  topUp(active,.5);return true
 }
 // Use the same four-times clock and tire wear as live riding.
 function estimate(parts){
  let used=0,tires=0,engine=0,metres=0,seconds=0,climb=0;
  for(const {distance,grade,dirt} of parts){
   const speed=(dirt?5:12)*(1-.22*wx.mire)/(1+2*abs(grade));
   const dt=distance/speed;
   const load=clamp((dirt?.49:.32)+max(0,grade)*1.5+.15*wx.mire);
   const rpm=b.rev*clamp((dirt?.5:.38)+load*.17,.3,.83);
   used+=dt*fuelRate(b,rpm,load,grade,speed);
   tires+=distance*(1+wx.mire+(dirt?.25:0))/350000;
   engine+=distance*(1+load+max(0,grade))/2200000;
   metres+=distance;seconds+=dt;climb+=max(0,grade)*distance
  }
  const fuel=active.fuel-used,health=min(active.engine-engine,active.tires-tires);
  return {used,tires,engine,metres,seconds,climb,fuel,health,low:fuel<active.tank*.15,worn:health<.65,blocked:fuel<=0||health<.25}
 }
 function travel(parts){
  const q=estimate(parts);
  if(q.blocked)return false;
  active.fuel=q.fuel;active.engine-=q.engine;active.tires-=q.tires;
  stats.used+=q.used;stats.climb+=q.climb;store();
  return q
 }
 function paint(){
  hudHidden('fuelRead',!active);
  if(!active)return;
  const percent=Math.ceil(100*active.fuel/active.tank);
  hudText('fuelRead','油'+percent+'% 車'+round(min(active.tires,active.engine)*100)+'%');
  $('fuelRead').classList.toggle('warn',percent<=15||min(active.tires,active.engine)<.65)
 }
 function open(){
  const garage=mode==='garage';
  if(!garage&&(!active||!['ride','pause'].includes(mode)))return;
  if(garage)leaveGaragePreview();else if(mode==='ride')pauseRide();
  const v=garage?load():active,q=garage?null:closest();
  const near=garage||q.distance<=(q.gas?12:25);
  const stable=garage||(!p.fall&&!p.recovery&&!p.backTime&&!p.air&&!p.cranking&&!p.pilot&&p.v<.1&&!p.walk.speed);
  const ready=near&&stable;
  showBox(garage?'車庫整備':'途中補給','<section id="servicePanel"><div class="svcBike"><strong></strong><span></span></div><div id="svcMeters"></div><p id="svcInfo"></p><div class="svcActions"><button id="refuel">加滿油</button><button id="repairBike">維修車輛</button></div><small id="svcMessage" role="status"></small></section>',garage?'回到車庫':'繼續騎乘',hideBox);
  $('servicePanel').querySelector('strong').textContent=b.make+' '+b.name;
  $('servicePanel').querySelector('span').textContent=garage?'行前檢查':q.name+' · '+round(q.distance)+' m';
  function draw(message=''){
   $('svcMeters').replaceChildren();
   for(const [name,ratio,value] of [['燃油',v.fuel/v.tank,v.fuel.toFixed(2)+' / '+v.tank+' L'],['引擎',v.engine,round(v.engine*100)+'%'],['輪胎',v.tires,round(v.tires*100)+'%']]){
    const line=document.createElement('div');
    line.innerHTML='<span>'+name+'</span><meter min="0" max="1" low=".25" high=".65" optimum="1" value="'+ratio+'" aria-label="'+name+'"></meter><b>'+value+'</b>';
    $('svcMeters').append(line)
   }
   hudText('svcInfo',garage?'車況和油量依車款儲存，兩張地圖共用。教學場不消耗油料或車況。':!near?'請到'+(q.gas?'加油站 12':'補給點 25')+' m 內停車。油盡時可呼叫救援取得 0.5 L 應急油。':!stable?'請先停穩、扶正車輛並關閉自動駕駛。':'已在補給區。整備時會自動熄火，完成後請重新發動。');
   $('refuel').disabled=!ready||v.fuel>=v.tank;
   $('repairBike').disabled=!ready||v.engine>=1&&v.tires>=1;
   hudText('svcMessage',fallback.has(v.id)?'無法寫入裝置，車況暫存於本頁。':message||'引擎受損會降低動力，輪胎磨耗會降低抓地力。')
  }
  $('refuel').onclick=()=>{
   if(!garage)killMotor();
   const amount=v.tank-v.fuel;topUp(v,amount);draw('已補充 '+amount.toFixed(3)+' L 燃油')
  };
  $('repairBike').onclick=()=>{
   if(!garage)killMotor();
   v.engine=v.tires=1;if(stats)stats.repairs++;store(v);draw('引擎及輪胎已修復')
  };
  draw()
 }
 window.addEventListener('pagehide',()=>store());
 $('garageService').onclick=$('fuelRead').onclick=open;
 return {start,end,estimate,travel,open,paint,tick,empty,damage,emergency,stations,get stats(){return stats},
  get power(){return active?.engine==null?1:.62+.38*active.engine},
  get grip(){return active?.tires==null?1:.72+.28*active.tires}}
})();
