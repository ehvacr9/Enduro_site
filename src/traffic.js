// 里程沿各條計時路線推進，不以玩家進度傳送車輛。離開可視範圍時只更新行進資料。
const trailTraffic=(()=>{
 const colors=[[0xe94720,0x243340],[0x368bd7,0xe5e4cf],[0xffb71e,0x2a444d],
  [0xe3dfd1,0x982f21],[0x57b354,0x303b45],[0x193d79,0xf68b38]];
 const riders=[],pool=[],visible=[],fleet=[2,1,0,11,6,4];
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
  riders.push(...lineup(plan));
  move(0);update()
 }
 function rider(i,course,d,wait=0,side=0){
   const q=routePoint(course,d),bike=bikes[fleet[i%fleet.length]];
   return {i,course,d,point:q,speed:wait?0:3.2,pace:.78+.09*(i*7%5),wait,side,
    weight:0,slope:0,bump:0,obstacle:0,pedal:0,yielding:0,stopped:0,bike,gear:1,rpm:bike.idle,throttle:0,cut:0,waitGear:0,foot:0,yaw:0,load:0,nod:0,shove:0,hit:0,
    x:q.x,z:q.z,lean:0,stand:0,brake:!!wait,wheel:i,rough:0,rig:null,lag:0,hold:0}
 }
 function lineup(path){
  const route=path.free?trails[0]:path,grid=[];
  function add(...args){grid.push(rider(grid.length,...args))}
  add(route,11,1.4,1.31);add(route,22,.32,-.62);add(route,route.len-19);
  for(let i=1;i<16;i++)add(route,route.len*(i+.17*sin(i*8))/16);
  // 自由探索時另有竹林、溪床與捷徑騎士。
  if(path.free)for(const [index,id] of [[2,1],[2,2],[3,3],[1,8]]){
   const course=trails[index],t=course.stages.find(t=>roadID(t.a)===id);
   if(t)add(course,mix(t.begin,t.end,.36))
  }
  return grid
 }
 function driver(){
  let route=plan,node;
  if(plan.free){
   // 自由探索取最近的完整環線，同距離時優先新手主線。
   let best=Infinity;
   for(const line of trails)for(const n of line.nodes){
    const d=(n.x-p.x)**2+(n.z-p.z)**2;
    if(d<best){best=d;route=line;node=n}
   }
  }else node=closestRoute(p.x,p.z);
  const q=routePoint(route,node.metres);
  if(hypot(q.x-p.x,q.z-p.z)>max(5,width(q.s)+1.2))return null;
  const r=rider(0,route,node.metres);
  return Object.assign(r,{pilot:true,bike:b,gear:p.gear,rpm:max(b.idle,p.rpm),pace:1,
   x:p.x,z:p.z,speed:p.v,throttle:p.throttle,stand:p.stand,lean:p.lean,
   side:-(p.x-q.x)*q.fz+(p.z-q.z)*q.fx})
 }
 // 距離取樣沿著行駛方向，反向路段也先看到前輪將跨過的根階。
 function readLine(r){
  const q=r.point,course=r.course,lot=r.d>=course.len;
  const span=clamp(2.3+r.speed*.77,3,8);
  const look=routePoint(course,r.d+span),near=routePoint(course,r.d+1.65);
  const turn=delta(look.heading-q.heading)*smooth(0,1.5,r.d);
  const slope=lot?0:.58*(near.y-q.y)/1.65+.42*(look.y-q.y)/span;
  const sector=sectionAt(q.s),apron=lot||r.d<exitMetres||r.d>course.len-6;
  let obstacle=0,bump=0,avoid=0;
  if(!apron){
   const reach=clamp(1.6+r.speed*.53,2.3,5);
   const path=arrowPoint(q);
   avoid=(q.reversePath?-1:1)*(path.d||0);
   for(const piece of nearby(woodGrid,q.x,q.z)){
    const run=piece.run,d=(run.s-q.s)*(q.reversePath?-1:1);
    if(d< -1.35||d>reach)continue;
    const size=run.type===2?1:run.type===1?.87:.62;
    obstacle=max(obstacle,size*(1-smooth(reach*.44,reach,d))*smooth(-1.35,-.4,d));
    bump=max(bump,size*(1-smooth(.06,.57,abs(d-.69))))
   }
   // 石床無需每次掃描網格，近車以輪胎接觸包絡補足獨立石塊。
   if(r.rig||r.pilot){
    const a=footprint(near.x,near.z,.34);
    obstacle=max(obstacle,clamp((a.stone+a.penetration)*9))
   }
  }
  const pace=(sector.low*.29+sector.high*.71)*r.pace*paceScale(sector,wx)/3.6;
  const target=(apron?2.52:pace)/(1+.82*abs(turn)+.96*abs(slope)+.58*obstacle);
  return {turn,slope,apron,sector,lot,obstacle,bump,avoid,target}
 }
 function yieldToHorn(){
  let count=0;
  const fx=sin(p.heading),fz=-cos(p.heading);
  for(const r of riders){
   const x=r.x-p.x,z=r.z-p.z,gap=x*fx+z*fz;
   if(gap<-.5||gap>27||abs(x*fz-z*fx)>2.55+gap*.19||abs(r.point.y-p.height)>6)continue;
   if(!r.yielding){
    const side=-x*r.point.fz+z*r.point.fx;
    r.edge=abs(r.side)>.32?Math.sign(r.side):abs(side)>.26?Math.sign(side):1;
    r.yielding=.01;r.stopped=0;r.requestHeading=p.heading
   }
   count++
  }
  return count
 }
 // 先看路肩有沒有樹幹、落差或另一台等候車，找不到時沿著原轍慢行。
 function openShoulder(r,q,side){
  const [x,z]=offset(q,side),y=getHeight(x,z);
  if(abs(y-getHeight(q.x,q.z))>.48)return false;
  for(const tree of nearby(forestGrid,x,z)){
   if(tree.y>y+1.8||tree.y+tree.dy<y)continue;
   const u=clamp((y+.8-tree.y)/max(.01,tree.dy));
   const dx=tree.x+tree.dx*u-x,dz=tree.z+tree.dz*u-z;
   const d=clamp(dx*q.fx+dz*q.fz,-.72,.72);
   if(hypot(dx-d*q.fx,dz-d*q.fz)<.44+mix(tree.r,tree.end,u))return false
  }
  return !riders.some(o=>o!==r&&hypot(o.x-x,o.z-z)<2.25)
 }
 function pullOver(r,h,q,metreWidth,obstacle,desired,side){
  r.yielding+=h;
  const dx=p.x-r.x,dz=p.z-r.z;
  const passed=dx*sin(r.requestHeading)-dz*cos(r.requestHeading)>3.5;
  if(r.stopped>.85&&(passed||hypot(dx,dz)>31||r.stopped>7.5)||r.yielding>12){
   r.yielding=0;r.stopped=0;return {desired,side}
  }
  if(r.stopped){r.stopped+=h;return {desired:0,side:r.side}}
  // 窄轍先尋找寬處，再試探貼邊的停車點。對向來車也等到玩家越過再起步。
  const space=min(1.46,max(.62,metreWidth-.24));
  if(obstacle>.36||space<.82&&r.yielding<2.3)return {desired:min(desired,2.2),side};
  if(!openShoulder(r,q,space*r.edge)){
   if(!openShoulder(r,q,-space*r.edge))return {desired:min(desired,1.8),side};
   r.edge*=-1
  }
  side=space*r.edge;
  desired=min(desired,abs(r.side-side)>.16?1.24:0);
  if(r.speed<.2&&abs(r.side-side)<.21){r.stopped=h;r.speed=desired=0}
  return {desired,side}
 }
 function advance(r,h){
  const q=r.point,course=r.course;
  const {turn,slope,apron,sector,lot,obstacle,bump,avoid,target}=readLine(r);
  const metreWidth=lot?2:width(q.s);
  let desired=target,side=apron?0:avoid+.15*sin(r.d*.22+r.i);
  const dx=p.x-r.x,dz=p.z-r.z,ahead=dx*q.fx+dz*q.fz,lateral=-dx*q.fz+dz*q.fx;
  const room=min(1.28,max(0,metreWidth-.58));
  if(!r.pilot&&abs(lateral)<1.9&&ahead>-11&&ahead<10){
   // 窄轍跟車，寬處讓出行車線。有側向空間才繞過等候的玩家。
   if(room>.63)side=(lateral+r.side>.16?-1:1)*room;
   if(ahead>0&&abs(lateral)<1.1)desired=min(desired,max(0,(ahead-3.6)*.77));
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
  if(r.yielding)({desired,side}=pullOver(r,h,q,metreWidth,obstacle,desired,side));
  if(!lot&&r.d>course.len-10)desired=min(desired,1.96);
  r.hit=max(0,r.hit-h);
  if(r.hit>.24)desired=0;
  // 進彎先收油，出彎再加速。跟車和坡度影響油門，煞車時上身往前。
  const acc=clamp((desired-r.speed)*2.2,-3.9,1.84);
  r.speed=max(0,r.speed+acc*h);
  r.slope=slope;r.bump=bump;r.obstacle=obstacle;
  r.rough=apron?0:sector.roughness;
  // 坡前移身，根階前短暫卸載，通過前輪後再回到爬坡姿勢。
  const shift=clamp(2.7*slope+.11*acc-.53*obstacle+.72*bump,-1,1);
  r.weight=approach(r.weight,shift,7,h);
  r.nod=approach(r.nod,clamp(-acc*.18-.48*bump,-.68,1),9,h);
  r.yaw=approach(r.yaw,clamp(turn,-.64,.64),6,h);
  const pulse=.5+.5*sin(clock*(4.2+.18*r.i)+r.i);
  r.load=clamp(.23+.39*acc+1.48*slope+.08*r.rough+obstacle*(.12+.33*pulse));
  motor(r,h);
  r.brake=desired<r.speed-.22||r.speed<.25;
  const swerve=clamp((side-r.side)*(r.yielding?2.85:2.1),-1.4,1.4);
  r.side+=swerve*h*min(1,.15+r.speed*.68);
  r.yaw=clamp(r.yaw+.035*swerve*h,-.64,.64);
  r.lean=approach(r.lean,clamp(turn*(.133+.074*r.speed),-.53,.53)*smooth(.17,1.18,r.speed),5,h);
  const inner=Math.sign(turn)*smooth(.24,.78,abs(turn))*(1-smooth(2.8,4.7,r.speed));
  const dab=r.speed<1.15?-1:obstacle>.49&&r.speed<2.2?(turn>0?1:-1):inner;
  r.foot=approach(r.foot,r.pedal&&dab<0?0:dab,10,h);
  const raised=clamp(.47*r.rough+abs(slope)*2.35+.94*obstacle+((!lot&&course.len-r.d<17)?.59:0));
  r.stand=approach(r.stand,raised*smooth(.44,1.73,r.speed)*(1-abs(r.foot))*(1-.61*abs(inner)),7,h);
  const travel=r.speed*h;
  r.wheel=(r.wheel+travel/.34)%TAU;
  r.d+=travel;
  if(r.pilot&&!plan.free)r.d=min(course.len,r.d);
  if(!lot&&r.d>=course.len)r.hold=1.2+.21*(r.i%4);
  if(r.d>=course.len+lotTurn.getLength())r.d=exitMetres+r.d-course.len-lotTurn.getLength();
  r.point=routePoint(course,r.d);
  r.shove*=exp(-h*2.7);
  const limit=r.yielding?1.46:room+.2;
  const offsetM=clamp(r.side,-limit,limit)+r.shove;
  r.x=r.point.x-r.point.fz*offsetM;r.z=r.point.z+r.point.fx*offsetM
 }
 function motor(r,h){
  const bike=r.bike;
  r.pedal=Math.sign(r.pedal)*max(0,abs(r.pedal)-h*3.7);
  r.cut=max(0,r.cut-h);r.waitGear=max(0,r.waitGear-h);
  const rpm=g=>r.speed*bike.rev/bike.road[g-1];
  if(!r.waitGear){
   const cruise=smooth(8500,12800,bike.rev)*(1-r.load);
   const up=bike.shiftAt*(.56-.114*cruise+.22*r.load+.08*r.obstacle+.09*clamp(-r.slope*4));
   const dir=r.gear<bike.count&&rpm(r.gear)>up?1:r.gear>1&&rpm(r.gear-1)<up*.74?-1:0;
   if(dir){r.pedal=dir;r.gear+=dir;r.cut=dir>0?bike.cut*.001:.074;r.waitGear=.44}
  }
  const blip=r.pedal<0&&r.speed>1?.47*smooth(.48,.91,-r.pedal):0;
  const idle=r.speed<.15&&(r.load<.35||r.stopped>0);
  const opening=blip||(r.cut||idle?0:r.load);
  r.throttle=approach(r.throttle,opening,opening>r.throttle?6:16,h);
  r.rpm=approach(r.rpm,clamp(max(rpm(r.gear)*(1+.24*blip),mix(bike.idle,bike.clutch*(1+.47*r.obstacle),r.throttle)),bike.idle,bike.rev),r.cut?27:10,h)
 }
 // 前後輪與車身分別取圓，在每個物理子步解算，避免低幀率穿車。
 function contact(h){
  p.contactDelay=max(0,p.contactDelay-h);
  if(p.fall||p.backTime)return;
  for(const rig of pool){
   const r=rig.owner;
   if(!r||abs(p.x-r.x)>2.9||abs(p.z-r.z)>2.9||abs(p.height-getHeight(r.x,r.z))>1.65)continue;
   const q=r.point,fx=sin(p.heading),fz=-cos(p.heading);
   let overlap=0,nx=0,nz=0;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const dx=p.x+fx*i*model.l-r.x-q.fx*j*.71,dz=p.z+fz*i*model.l-r.z-q.fz*j*.71;
    const dist=hypot(dx,dz),depth=(i?.34:.47)+(j?.34:.47)-dist;
    if(depth<=overlap)continue;
    overlap=depth;nx=dist>.001?dx/dist:-fx;nz=dist>.001?dz/dist:-fz
   }
   if(!overlap)continue;
   const normal=nx*fx+nz*fz,other=nx*q.fx+nz*q.fz,lateral=-nx*q.fz+nz*q.fx;
   const impact=max(0,r.speed*other-p.vx*nx-p.vz*nz);
   // 推開交疊部分，側擦保留切向速度，迎面或追撞則卸掉較多動能。
   const shove=min(max(0,.55-abs(r.shove)),overlap*.46*abs(lateral));
   r.shove-=Math.sign(lateral)*shove;r.x+=q.fz*Math.sign(lateral)*shove;r.z-=q.fx*Math.sign(lateral)*shove;
   p.x+=nx*(overlap-shove*abs(lateral)+.002);p.z+=nz*(overlap-shove*abs(lateral)+.002);
   if(normal<0)p.v=max(0,p.v+impact*normal*.89);
   if(normal>0&&p.walk.speed){p.walk.blocked=.3;p.walk.speed=0}
   if(other>0)r.speed=max(0,r.speed-impact*other);
   if(impact<.34||p.contactDelay>0)continue;
   p.contactDelay=.42;r.hit=.63;r.brake=true;
   p.kick=max(p.kick,clamp(.16+.082*impact));p.kickYaw+=clamp(impact*.14,0,1.18)*(-nx*fz+nz*fx);
   if(impact>6.9){tipOver('碰撞倒車　正在扶正',nx*fz-nz*fx);return}
   hit('trunk',clamp(.12+.064*impact));p.stun=max(p.stun,min(.34,impact*.044));
   tell(impact>2.7?'車輛碰撞　減速':'擦碰車輛',.86)
  }
 }
 function move(h){
  clock+=h;
  for(const r of riders){
   r.lag+=h;
   if(h&&r.lag<(r.rig?1/60:.225))continue;
   advance(r,r.lag);r.lag=0
  }
 }
 // 優先配置最近的車輛。碰撞與音源只對應實際顯示的車。
 function update(){
  visible.length=0;
  for(const r of riders){
   r.range=(r.x-p.x)**2+(r.z-p.z)**2;
   if(r.range<78*78)visible.push(r)
  }
  visible.sort((a,b)=>a.range-b.range);
  if(visible.length>pool.length)visible.length=pool.length;
  for(const rig of pool)if(rig.owner&&!visible.includes(rig.owner)){
   rig.root.visible=false;rig.owner.rig=null;rig.owner=null
  }
  for(const r of visible){
   if(!r.rig){
    r.rig=pool.find(o=>!o.owner);r.rig.owner=r
   }
   r.rig.root.visible=true;
   r.rig.pose(r,1-smooth(57,78,sqrt(r.range)))
  }
 }
 return {startRide,clear,move,update,contact,advance,driver,lineup,pool,riders,yieldToHorn,routePoint,readLine,motor}
})();
