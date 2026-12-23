// 里程沿各條計時路線推進，不以玩家進度傳送車輛。離開可視範圍時只更新行進資料。
const trailTraffic=(()=>{
 const colors=[[0xe94720,0x243340],[0x368bd7,0xe5e4cf],[0xffb71e,0x2a444d],
  [0xe3dfd1,0x982f21],[0x57b354,0x303b45],[0x193d79,0xf68b38]];
 const riders=[],pool=[];
 let clock=0,lotTurn,exitMetres;
 function clear(){
  for(const rig of pool){rig.owner=null;rig.root.visible=false}
  riders.length=0
 }
 function routePoint(route,d){
  if(d>=route.len){
   const u=clamp((d-route.len)/lotTurn.getLength()),v=lotTurn.getPointAt(u),f=lotTurn.getTangentAt(u);
   return {x:v.x,z:v.z,y:getHeight(v.x,v.z),fx:f.x,fz:f.z,heading:atan2(f.x,-f.z),s:start}
  }
  for(const t of route.stages)if(d<t.end)return directedAt(t.a+(d-t.begin)*t.dir,t.dir);
  return at(finish)
 }
 function startRide(){
  clear();clock=0;
  if(!pool.length){
   for(const [paint,suit] of colors)pool.push(makeTrailRider(paint,suit));
   // 回程繞過停車列，沿土坪另一側掉頭，重新接入出發車轍。
   const end=at(finish),out=at(start+8);
   lotTurn=new T.CatmullRomCurve3([[end.x,end.z],[-1.9,12.2],[-3.05,9],[-2.73,5.7],[-1.4,1.4],
    [.44,-1.25],[1.83,-.34],[1.35,2.33],[out.x,out.z]].map(([x,z])=>V(x,0,z)),false);
   exitMetres=launchS-tracks[31].from+start+8
  }
  const route=plan.free?trails[0]:plan;
  function add(course,d,wait=0,side=0){
   const i=riders.length,q=routePoint(course,d);
   riders.push({i,course,d,point:q,speed:wait?0:3.2,pace:.78+.09*(i*7%5),wait,side,
    x:q.x,z:q.z,lean:0,stand:0,brake:!!wait,wheel:i,rough:0,rig:null,lag:0,hold:0})
  }
  add(route,11,1.4,1.31);add(route,22,.32,-.62);add(route,route.len-19);
  for(let i=1;i<16;i++)add(route,route.len*(i+.17*sin(i*8))/16);
  // 自由探索時另有竹林、溪床與捷徑騎士。
  if(plan.free)for(const [index,id] of [[2,1],[2,2],[3,3],[1,8]]){
   const course=trails[index],t=course.stages.find(t=>roadID(t.a)===id);
   if(t)add(course,mix(t.begin,t.end,.36))
  }
  update(0)
 }
 function advance(r,h){
  const q=r.point,course=r.course,lot=r.d>=course.len;
  const sector=sectionAt(q.s),look=routePoint(course,r.d+clamp(r.speed*1.14,3,7));
  const turn=delta(look.heading-q.heading),slope=lot?0:(look.y-q.y)/max(3,r.speed);
  const metreWidth=lot?2:width(q.s),apron=lot||r.d<exitMetres||r.d>course.len-6;
  const pace=(sector.low*.29+sector.high*.71)*r.pace*paceScale(sector,wx)/3.6;
  let desired=(apron?2.52:pace)/(1+.74*abs(turn)+.72*abs(slope));
  let side=apron?0:.15*sin(r.d*.22+r.i);
  const dx=p.x-r.x,dz=p.z-r.z,ahead=dx*q.fx+dz*q.fz,lateral=-dx*q.fz+dz*q.fx;
  const room=min(1.28,max(0,metreWidth-.58));
  if(!lot&&abs(lateral)<1.9&&ahead>-11&&ahead<10){
   // 窄轍跟車，寬處讓出行車線。擦身時不推擠玩家，也不接管玩家的轉向。
   if(room>.63)side=(lateral>.16?-1:1)*room;
   if(ahead>0&&abs(lateral-r.side)<1.02)desired=min(desired,max(0,(ahead-3.6)*.77));
   if(ahead<0&&p.v>r.speed+.6&&room>.63)desired*=.73
  }
  for(const other of riders){
   if(other===r||abs(other.x-r.x)>12||abs(other.z-r.z)>12)continue;
   const x=other.x-r.x,z=other.z-r.z,gap=x*q.fx+z*q.fz;
   if(gap>.1&&abs(x*q.fz-z*q.fx)<1.12&&cos(other.point.heading-q.heading)>.48)
    desired=min(desired,max(0,(gap-3.4)*.78))
  }
  // 先後出發。到達集結區留一下，再繞回林道。
  if(clock<r.wait){desired=0;side=r.side}
  if(r.hold>0){r.hold=max(0,r.hold-h);desired=0}
  if(!lot&&r.d>course.len-10)desired=min(desired,1.96);
  r.speed+=clamp(desired-r.speed,-3.7*h,1.72*h);
  r.brake=desired<r.speed-.22||r.speed<.25;
  r.side=approach(r.side,side,2.1,h);
  r.lean=approach(r.lean,clamp(turn*r.speed*.077,-.48,.48),5,h);
  r.rough=apron?0:sector.roughness;
  const raised=clamp(.67*r.rough+abs(slope)*1.83+((!lot&&course.len-r.d<17) ? .59 : 0));
  r.stand=approach(r.stand,raised*smooth(.44,1.73,r.speed),6,h);
  const travel=r.speed*h;
  r.wheel=(r.wheel+travel/.34)%TAU;
  r.d+=travel;
  if(!lot&&r.d>=course.len)r.hold=1.2+.21*(r.i%4);
  if(r.d>=course.len+lotTurn.getLength())r.d=exitMetres+r.d-course.len-lotTurn.getLength();
  r.point=routePoint(course,r.d);
  const offsetM=clamp(r.side,-room,room);
  r.x=r.point.x-r.point.fz*offsetM;r.z=r.point.z+r.point.fx*offsetM
 }
 function update(h){
  clock+=h;
  for(const r of riders){
   r.lag+=h;
   const range=(r.x-p.x)**2+(r.z-p.z)**2;
   if(!r.rig&&range>88*88&&r.lag<.23)continue;
   advance(r,r.lag);r.lag=0;
   if(range>78*78){
    if(r.rig){r.rig.root.visible=false;r.rig.owner=r.rig=null}
    continue
   }
   if(!r.rig){
    r.rig=pool.find(o=>!o.owner);
    if(!r.rig)continue;
    r.rig.owner=r
   }
   const opacity=smooth(1.25,2.32,sqrt(range))*(1-smooth(57,78,sqrt(range)));
   r.rig.root.visible=opacity>.01;
   if(r.rig.root.visible)r.rig.pose(r,opacity)
  }
 }
 return {startRide,clear,update}
})();
