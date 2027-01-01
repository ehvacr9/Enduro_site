// A gate maps the incoming tangent into the next local coordinate frame.
const journey=(()=>{
 const road=corridor.route,forest=()=>trails[forestIndex],coast=()=>coastMap.load();
 let home=false,east,eastSign;
 function chooseHome(on){
  home=on;
  if(on){$('routeLabel').textContent='萬華・安';$('routeDist').textContent='台北・萬華'}
 }
 function studioStart(){
  if(!home||publicRoom.active||plan.lesson)return false;
  cityRoad.enter();plan=cityRoad.route;return true
 }
 let forestSign,coastSign,lastStation,gate,prepared=false;
 const along=(q,x=p.x,z=p.z)=>(x-q.x)*q.fx+(z-q.z)*q.fz;
 const lateral=(q,x=p.x,z=p.z)=>(z-q.z)*q.fx-(x-q.x)*q.fz;
 function ready(){
  if(!plan.free||publicRoom.active)return;
  east=at(tracks[32].pins[8]);
  if(!eastSign)eastSign=linkStations.sign(world,east.x,east.y,east.z+4,east.heading,'↑ 萬華・安');
  eastSign.visible=!plan.coastal;eastSign.updateMatrixWorld(true);
  gate=at(tracks[31].pins[6]);
  if(!forestSign)forestSign=linkStations.sign(world,gate.x-4,gate.y,gate.z,gate.heading,'↑ 水牛坑 16 km');
  forestSign.visible=!plan.coastal;
  if(plan.coastal&&!plan.corridor){
   const q=plan.spots[0];
   if(!coastSign)coastSign=linkStations.sign(world,q.x+q.fz*5,q.y,q.z-q.fx*5,q.heading,'光華坑 · 16 km');
   coastSign.visible=true
  }
  if(coastSign)coastSign.visible=plan===coastMap.route;
  if(!plan.corridor){
   const current=plan;
   const warm=()=>{
    if(current===plan&&!publicRoom.active&&mode==='ride')corridor.warm(current.coastal)
   };
   if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:1800});
   else setTimeout(warm,600)
  }
  forestSign.updateMatrixWorld(true);coastSign?.updateMatrixWorld(true)
 }
 function park(){
  if(eastSign)eastSign.visible=false;
  cityRoad.stop();cityRoad=wanhuaRoad;
  if(forestSign)forestSign.visible=false;
  if(coastSign)coastSign.visible=false;
  lastStation=null
 }
 function place(next,target,incoming,reverse=false,quick=false,offset=0){
  const q=target,heading=q.heading+(reverse?PI:0);
  const turn=heading-incoming,side=quick?0:clamp(offset,-2,2);
  if(plan!==next&&plan.corridor)(plan.city?cityRoad:corridor).stop();
  if(next.corridor)(next.city?cityRoad:corridor).enter();
  plan=next;coastMap.show(plan===coastMap.route);
  if(quick){
   resetState(q.s,true);
  }else{
   const vx=p.vx,vz=p.vz;
   p.vx=vx*cos(turn)-vz*sin(turn);p.vz=vx*sin(turn)+vz*cos(turn);
   p.pilot=null;p.heading=delta(p.heading+turn)
  }
  p.x=(q.entryX??q.x)+side*cos(heading);p.z=(q.entryZ??q.z)+side*sin(heading);
  p.safeX=p.x;p.safeZ=p.z;p.lastBay=null;
  const hit=nearest(p.x,p.z);p.s=hit.s;p.d=hit.d;p.distance=hit.dist;
  p.surface=surfaceAt(hit.s,hit.d,hit.dist,p.x,p.z);
  if(quick)p.heading=heading;
  contactRide(0,true);camReset=true;clearSpray();rememberRide();
  if(next.corridor)(next.city?cityRoad:corridor).stream();
  lastStation=q.gas?q:null;ready();
  $('routeLabel').textContent=plan.short;$('routeDist').textContent=kmText(plan);
  atlasState.follow=true;atlasState.configured=false;trip.vehicle=null;recordTrip();
  tell(target.gas?target.name+' · 點油量加油':plan.title,3)
 }
 function arrive(){
  if(plan.city){
   const q=plan.nodes.at(-1);place(forest(),east,q.heading,true,false,lateral(q));return
  }
  const next=coast();
  place(next,next.spots[0],road.nodes.at(-1).heading,false,false,lateral(road.nodes.at(-1)))
 }
 function cross(){
  if(!plan.free||publicRoom.active||p.fall||p.recovery||p.hand||!gate)return;
  if(plan.city){
   const end=plan.nodes.at(-1);
   if(abs(end.s-p.s)<2&&along(end)>=0)return arrive();
   if(metro.is(p.s)){
    corridor.build();
    const link=corridor.project(p.x+54000,p.z);
    if(link&&link.dist<4&&linkStations.stops.some(stop=>abs(stop.s-link.s)<85)){
     const target=corridor.point(link.s);
     return place(road,target,target.heading,false,false,link.d)
    }
    const west=metro.location(4);
    if(hypot(p.x-west.x,p.z-west.z)<6)return place(coast(),coast().spots[0],west.heading,false,false);
    if(hypot(p.x-end.x,p.z-end.z)<5)return arrive()
   }
   return
  }
  if(plan===road){
   const end=road.nodes.at(-1),m=p.s-road.spawn.s;
   if(!p.pilot&&abs(p.d)>4&&m>20&&road.len-m>20&&!linkStations.stops.some(stop=>abs(stop.s-p.s)<100)){
    cityRoad.build();
    const q=metro.project(p.x-54000,p.z,null);
    if(q&&q.dist<3&&abs(cos(q.heading-p.heading))>.65)return place(cityRoad.route,q,q.heading,false,false,q.d)
   }
   if(!prepared&&road.len-m<300){
    coast();coastMap.show(true);coastMap.show(false);prepared=true
   }
   if(m>road.len-2&&along(end)>=0)return arrive();
   if(m<2&&along(road.spawn)<0)return place(forest(),gate,road.spawn.heading+PI,true,false,-lateral(road.spawn));
   const station=linkStations.stops.find(a=>abs(a.s-p.s)<95);
   if(station!==lastStation){
    if(station)tell(station.name+' · 駛入站區後點油量補給',5);
    lastStation=station
   }
   return
  }
  if(p.pilot||p.walk.speed||p.v<.1)return;
  if(!plan.coastal&&abs(lateral(gate))<5&&along(gate)>-26&&along(gate)<-22&&cos(p.heading-gate.heading)>.5&&!p.gateNotice){
   p.gateNotice=true;tell('前方直行 · 林口聯絡道往水牛坑',3)
  }
  if(!plan.coastal&&abs(lateral(east))<4&&along(east)>=0&&along(east)<2&&cos(p.heading-east.heading)>.5){
   cityRoad.build();place(cityRoad.route,cityRoad.point(cityRoad.route.nodes.at(-1).s-2),east.heading,true,false,lateral(east));return
  }
  if(plan.coastal){
   const q=plan.spots[0];
   if(abs(lateral(q))<4&&along(q)<-1&&along(q)>-4&&cos(p.heading-q.heading)<-.4){
    corridor.build();place(road,corridor.point(road.spawn.s+road.len-3),q.heading+PI,true,false,-lateral(q))
   }
  }else if(abs(lateral(gate))<3.8&&along(gate)>=0&&along(gate)<2&&cos(p.heading-gate.heading)>.5){
   corridor.build();place(road,corridor.point(road.spawn.s+2),gate.heading,false,false,lateral(gate))
  }
 }
 // Estimate access to the gate on the local trail network. Sample every 3 m,
 // connect adjacent branches at shared junctions, and cache distances to the gate.
 const access=new Map();
 function local(origin){
  if(hypot(origin.x-p.x,origin.z-p.z)<4)return hypot(origin.x-p.x,origin.z-p.z);
  if(!access.has(plan)){
   const cells=new Map(),nodes=[];
   const join=(a,b)=>{if(a&&b){a.links.push(b);b.links.push(a)}};
   for(const line of plan.coastal?plan.lines:tracks.map(t=>t.list)){
    let prev;
    for(const q of line){
     if(prev&&hypot(prev.x-q.x,prev.z-q.z)<3&&q!==line.at(-1))continue;
     const n={x:q.x,z:q.z,links:[],d:Infinity},i=floor(q.x/5),j=floor(q.z/5);
     join(n,prev);prev=n;
     for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
      for(const b of cells.get(u+':'+v)||[])if(hypot(b.x-n.x,b.z-n.z)<4)join(n,b);
     const k=i+':'+j;if(!cells.has(k))cells.set(k,[]);
     cells.get(k).push(n);nodes.push(n)
    }
   }
   const dist=n=>hypot(n.x-origin.x,n.z-origin.z);
   const first=nodes.reduce((a,b)=>dist(a)<dist(b)?a:b),queue=[first];first.d=dist(first);
   for(let i=0;i<queue.length;i++){
    const a=queue[i];a.pending=false;
    for(const b of a.links){
     const d=a.d+hypot(b.x-a.x,b.z-a.z);
     if(d+.001>=b.d)continue;
     b.d=d;if(!b.pending){queue.push(b);b.pending=true}
    }
   }
   access.set(plan,nodes.filter(n=>Number.isFinite(n.d)))
  }
  const distance=n=>hypot(n.x-p.x,n.z-p.z);
  const n=access.get(plan).reduce((a,b)=>distance(a)<distance(b)?a:b);
  return n.d+distance(n)
 }
 function legs(dest){
  const parts=[];
  if(dest.city||plan.city){
   const city=cityRoad.route;
   if((plan.city&&metro.is(p.s))||dest.poi!=null){
    const end=city.nodes.at(-1);
    parts.push(...metro.legs(plan.city?p:end,dest.city?(dest.poi!=null?dest:city.spawn):end))
   }else{
   let a=cityRoad.point(plan.city?p.s:city.nodes.at(-1).s);
   const end=dest.city?city.spawn.s:city.nodes.at(-1).s;
   while(abs(end-a.s)>.001){
    const distance=min(40,abs(end-a.s)),b=cityRoad.point(a.s+distance*Math.sign(end-a.s));
    parts.push({distance,grade:(b.y-a.y)/distance,dirt:false});a=b
   }
   }
   if(plan.city&&dest.city)return parts;
   if(dest.city&&plan===forest()){
    parts.push({distance:hypot(east.x-p.x,east.z-p.z),grade:0});return parts
   }
   if(!dest.city&&dest.s===road.spawn.s)return parts;
   parts.push({distance:tracks[32].to-tracks[32].from+36,grade:0})
  }
  const start=plan===road?p.s:plan.coastal&&!plan.city?road.spawn.s+road.len:road.spawn.s;
  if(!plan.corridor){
   const origin=plan.coastal?plan.spots[0]:gate;
   const distance=local(origin);
   if(distance)parts.push({distance,grade:clamp((getHeight(origin.x,origin.z)-p.height)/distance,-.3,.3),dirt:true})
  }else if(plan===road){
   const q=corridor.point(start);
   parts.push({distance:hypot(p.x-q.x,p.z-q.z),grade:0})
  }
  const finish=dest.city?road.spawn.s:dest.s;
  const dir=Math.sign(finish-start);
  let a=corridor.point(start);
  while(abs(finish-a.s)>.001){
   const distance=min(40,abs(finish-a.s)),b=corridor.point(a.s+distance*dir);
   parts.push({distance,grade:(b.y-a.y)/distance,dirt:a.name==='水牛坑土路'});a=b
  }
  if(dest.gas){
   const bay=linkStations.apron(p.x,p.z);
   if(bay?.a===dest&&bay.along>=4&&bay.edge<=0)return [{distance:hypot(dest.entryX-p.x,dest.entryZ-p.z),grade:0}];
   parts.push({distance:dest.distance-11,grade:0})
  }
  return parts
 }
 function itinerary(dest,metres){
  const from=plan.city?cityRoad.point(p.s).name.replaceAll('&','&amp;').replaceAll('<','&lt;'):plan===road?'林口聯絡道':plan.coastal?'水牛坑':'光華坑';
  return '<div class="itinerary"><span>'+from+'</span><div><b>'+(metres/1000).toFixed(2)+' km</b><i></i></div><span>'+dest.name+'</span></div>'
 }
 async function transfer(dest,parts,truck,metres){
  const start=performance.now();
  showBox('前往中','<section id="inTransit" role="status"><small>TAIWAN ENDURO　 /　'+(truck?'貨車載運':'自行騎乘')+'</small><h2>前往中</h2>'+itinerary(dest,metres)+'</section>','',()=>{});
  const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  try{
   await paint();
   const next=dest.city?cityRoad.route:dest.gas?road:dest.s===road.spawn.s?forest():coast();
   const target=dest.city?(dest.poi!=null?dest:next.spawn):dest.gas?dest:next.coastal?next.spots[0]:gate;
   if(next.corridor){
    const area=next.city?cityRoad:corridor;
    area.warm(false,target);area.stream(target)
   }else if(next.coastal)coastMap.show(true);
   else{surveyPaths(next);topoTile()}
   await paint();
   await new Promise(resolve=>setTimeout(resolve,max(0,1350-(performance.now()-start))));
   if(!truck){
    const cost=service.travel(parts);
    if(!cost)throw Error('fuel');
    trip.metres+=cost.metres;mileage+=cost.metres;rideLog.tick(cost.seconds)
   }
   place(next,target,0,next===forest(),true);
   await paint();
   $('details').replaceChildren();hideBox()
  }catch(error){
   console.error(error);coastMap.show(plan===coastMap.route);
   if(plan.corridor)(plan.city?cityRoad:corridor).stream();
   showBox('無法前往','請確認車況與油量後再試。','返回',hideBox)
  }
 }
 function open(destination){
  closeAtlas();pauseRide();corridor.build();
  cityRoad.build();
  const places=[{name:'光華坑入口',s:road.spawn.s},...linkStations.stops,{name:'水牛坑西口',s:road.spawn.s+road.len},{city:true,name:'萬華・安',s:road.spawn.s},metro.location(1),metro.location(2)];
  showBox('快速前往','<section id="quickTrip"><select aria-label="目的地" id="tripTarget"></select><div id="tripPreview"></div><div id="tripCost"></div><div id="tripAdvice" role="status"></div><div class="svcActions"><button id="tripRide">自行騎往</button><button id="tripTruck">貨車載往</button></div></section>','取消',hideBox);
  const select=$('tripTarget');
  places.forEach((q,i)=>select.add(new Option(q.name,i)));
  select.value=String(({studio:4,zhonghe:5,ankeng:6,forest:0,coast:3,gas1:1,gas2:2})[destination]??(plan.coastal&&!plan.corridor?0:3));
  function draw(){
   const dest=places[+select.value],parts=legs(dest),q=service.estimate(parts);
   const busy=p.v>.25||p.pilot||p.recovery||p.hand||p.fall||p.air||p.cranking||p.walk.speed;
   $('tripPreview').innerHTML=itinerary(dest,q.metres);
   $('tripCost').textContent='預估耗油 '+q.used.toFixed(2)+' L · 輪胎磨耗 '+(100*q.tires).toFixed(2)+'% · 引擎磨耗 '+(q.engine*100).toFixed(2)+'%';
   const warning=[q.low?(q.fuel<=0?'途中會沒油，建議先加油':'預計低油量，建議先加油'):'',q.worn?'磨耗過高，建議先維修':''].filter(Boolean);
   $('tripAdvice').textContent=busy?'請先停穩並關閉自動駕駛。':warning.length?warning.join('。')+'，或用貨車載往。':'抵達後剩 '+q.fuel.toFixed(2)+' L · 車況 '+round(q.health*100)+'%　貨車不耗油、不磨損。';
   $('tripRide').disabled=!!busy||q.blocked||q.metres<1;
   $('tripTruck').disabled=!!busy||q.metres<1;
   function depart(truck){
    if(mode!=='pause'||busy)return;
    transfer(dest,parts,truck,q.metres)
   }
   $('tripRide').onclick=()=>depart(false);$('tripTruck').onclick=()=>depart(true)
  }
  select.onchange=draw;draw()
 }
 function menu(){
  const btn=$('linkRide');btn.hidden=!plan.free||publicRoom.active;btn.onclick=open
 }
 function exitPin(){
  if(!plan.free||plan.corridor||publicRoom.active||!gate)return null;
  return plan.coastal?{...plan.spots[0],label:'往光華坑'}:{...gate,label:'往水牛坑'}
 }
 return {ready,park,menu,open,cross,arrive,legs,exitPin,chooseHome,studioStart,get home(){return home},get east(){return east}}
})();
