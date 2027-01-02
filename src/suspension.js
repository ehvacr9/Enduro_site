// 車庫和林道都以靜態下沉後的位置為零。軸位移用公尺，速度用公尺／秒。
function suspensionAxis(spec,mass,front){
 const cfg=rideTuning.suspension,end=front?cfg.front:cfg.rear;
 const tune=suspensionTuning[spec.code],a=front?tune.front:tune.rear;
 const span=(front?spec.fTravel:spec.rTravel)*.001;
 // 雙叉並聯；後簧隨運動比的平方換算到輪端。8.2 N/mm、217 kg 為遊戲正規化基準。
 const wheelRate=a.rate&&(front?a.rate*(a.count??2):a.rate*a.motionRatio**2);
 const k=a.support??clamp(wheelRate/cfg.referenceRate*sqrt(cfg.referenceMass/mass),cfg.minSupport,cfg.maxSupport);
 const stiff=end.stiff*k,frequency=sqrt(stiff);
 // 以騎乘下沉點為原點。簧下質量與輪胎靜態變形為概算，不冒充原廠實測。
 const droop=span*end.sag,limit=span-droop;
 const corner=mass*end.share,unsprung=end.unsprung*sqrt(mass/cfg.referenceMass);
 const ratio=(corner-unsprung)/unsprung,rest=rideTuning.gravity*(1+ratio);
 const sag=end.tyreSag,tyre=rest/sag;
 return {
  front,u:front?'cf':'cr',v:front?'vf':'vr',k,stiff,limit,droop,ratio,rest,sag,tyre,
  bump:cfg.bumpDamping*(1+cfg.shortBoost*(1-smooth(.075,cfg.shortTravel,span))),
  tyreDamp:cfg.tyreDamping*sqrt(tyre),
  low:frequency*cfg.compression*a.low,high:frequency*cfg.compression*a.high,rebound:frequency*cfg.rebound*a.rebound,
  transition:limit*(a.transition??1),extra:a.second?a.second/a.rate-1:0,
  progressStart:a.progressStart??.58
 }
}

// 前、後各一組簧上支點與簧下輪組。輪心高度扣掉輪胎半徑，車架高度由輪心減去壓縮量。
// 兩個支點的平均與差值分別表達升沉、俯仰。向上為正，vf / vr 延用向下為正的衝擊慣例。
function wheelSupport(road){
 return {road,y:road,speed:0,load:1,gap:0,detached:false,impact:0,stop:0}
}
function advanceWheel(state,axis,wheel,road,target,h,external=0){
 const {u,v,limit,droop,ratio,tyre,sag,tyreDamp,rest,stiff}=axis;
 // 120 Hz 物理步再分三段，沿輪跡內插，避免高速過石時把高度差當成瞬間外力。
 const cfg=rideTuning.suspension;
 const count=Math.max(1,Math.ceil(h*rideTuning.hz*cfg.substeps)),dt=h/count;
 const rise=(road-wheel.road)/count,rate=clamp(rise/dt,-cfg.maxRoadSpeed,cfg.maxRoadSpeed);
 let x=state[u],up=-state[v],y=wheel.y,speed=wheel.speed,load=0;
 wheel.impact=0;wheel.stop=0;
 for(let n=1;n<=count;n++){
  const floorY=wheel.road+rise*n;
  const compression=sag+floorY-y;
  const force=compression>0?max(0,tyre*compression+tyreDamp*(rate-speed)):0;
  // 不能同一子步同時要求「仍有間隙」與「已受力」。跨越接觸面才取一次碰撞速度。
  if(compression< -cfg.clearance)wheel.detached=true;
  if(wheel.detached&&force>0){
   wheel.impact=max(wheel.impact,rate-speed);wheel.detached=false
  }
  load+=force/rest;
  // 靜止時彈簧承擔簧上重量，輪胎承擔全部重量。離地後地面不產生拉力。
  const closing=speed-up;
  // The hydraulic stop only dissipates compression energy. It cannot push on rebound.
  const bump=closing>0&&x>cfg.bumpStart*limit?axis.bump*smooth(cfg.bumpStart,1,x/limit)*closing:0;
  const body=stiff*(springDeflection(axis,x)-target)+dampingForce(axis,closing)+bump;
  // Brake torque acts on the chassis, not on both sides of an internal spring.
  up+=(body+external*(1+1/ratio))*dt;
  speed+=(force-rest-ratio*body)*dt;
  const previous=y;
  y+=speed*dt;
  // 輪胎不能無限壓縮。遇到陡峭台階保留幾何接觸，限制數值穿透。
  if(y<floorY-cfg.penetration){y=floorY-cfg.penetration;speed=max(speed,min(cfg.maxExit,rate))}
  x+=y-previous-up*dt;
  const relative=speed-up;
  if(x>limit||x< -droop){
   if(x>limit)wheel.stop=max(wheel.stop,relative);
   if(x>limit&&relative>0||x< -droop&&relative<0){
    // 觸底與伸張極限的非彈性限位，保留簧上、簧下總動量。
    speed=up=(ratio*up+speed)/(1+ratio)
   }
   x=clamp(x,-droop,limit)
  }
  wheel.gap=max(0,y-floorY-sag)
 }
 wheel.y=y;wheel.speed=speed;wheel.road=road;
 wheel.load=approach(wheel.load,clamp(load/count,0,cfg.loadLimit),load<count?cfg.unloadHz:cfg.loadHz,h);
 state[u]=x;state[v]=-up;
 if(wheel.stop>.34)state.kick=max(state.kick,clamp(.12+.15*wheel.stop,0,.52))
}

// 壓縮的低、高速指軸作動速度。分段斜率保持力連續，回彈使用獨立阻尼。
function dampingForce(axis,velocity){
 if(velocity<0)return axis.rebound*velocity;
 const slow=min(velocity,rideTuning.suspension.knee);
 return axis.low*slow+axis.high*(velocity-slow)
}
function springDeflection(axis,x){
 const second=max(0,x-axis.transition)*axis.extra;
 const cushion=axis.limit*rideTuning.suspension.cushion*smooth(axis.progressStart,1,x/axis.limit);
 return x+second+cushion
}
function advanceSuspension(state,axis,target,h){
 const {u,v,limit,droop,stiff}=axis;
 const accel=stiff*(target-springDeflection(axis,state[u]))-dampingForce(axis,state[v]);
 state[v]+=accel*h;
 state[u]+=state[v]*h;
 if(state[u]<-droop){state[u]=-droop;state[v]=max(0,state[v])}
 if(state[u]>limit){
  if(state[v]>.34)state.kick=max(state.kick,clamp(.12+.15*state[v],0,.52));
  state[u]=limit;state[v]=min(0,state[v])
 }
}
