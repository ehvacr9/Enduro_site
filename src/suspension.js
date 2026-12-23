// 車庫和林道都以靜態下沉後的位置為零。軸位移用公尺，速度用公尺／秒。
function suspensionAxis(spec,mass,front){
 const tune=suspensionTuning[spec.code],a=front?tune.front:tune.rear;
 const span=(front?spec.fTravel:spec.rTravel)*.001;
 // 雙叉並聯；後簧隨運動比的平方換算到輪端。8.2 N/mm、217 kg 為遊戲正規化基準。
 const wheelRate=a.rate&&(front?a.rate*(a.count??2):a.rate*a.motionRatio**2);
 const k=a.support??clamp(wheelRate/8.2*sqrt(217/mass),.72,1.45);
 const stiff=(front?154:169)*k,frequency=sqrt(stiff);
 const limit=min(.109,span*.35);
 return {
  front,u:front?'cf':'cr',v:front?'vf':'vr',k,stiff,limit,droop:min(.082,span*.26),
  low:frequency*1.12*a.low,high:frequency*1.12*a.high,rebound:frequency*1.55*a.rebound,
  transition:limit*(a.transition??1),extra:a.second?a.second/a.rate-1:0,
  progressStart:a.progressStart??.58
 }
}

// 壓縮的低、高速指軸作動速度。分段斜率保持力連續，回彈使用獨立阻尼。
function dampingForce(axis,velocity){
 if(velocity<0)return axis.rebound*velocity;
 const slow=min(velocity,.24);
 return axis.low*slow+axis.high*(velocity-slow)
}
function springDeflection(axis,x){
 const second=max(0,x-axis.transition)*axis.extra;
 const cushion=axis.limit*.82*smooth(axis.progressStart,1,x/axis.limit);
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
