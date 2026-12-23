// 分段線性插值保持校正點，窄動力帶不會出現曲線超衝。
function engineNm(spec,rpm){
 const c=spec.curve;
 if(rpm<=c[0][0])return c[0][1];
 for(let j=1;j<c.length;j++)if(rpm<=c[j][0]){
  const a=c[j-1],z=c[j];return mix(a[1],z[1],(rpm-a[0])/(z[0]-a[0]))
 }
 return c[c.length-1][1]
}
// 油門初段的計量只改變部分開度，完整開度仍由扭力表決定。
function meteredThrottle(spec,t,rpm){
 return t*(1-(spec.meter||0)*(1-t)*(1-.67*smooth(.41,.8,rpm/spec.rev)))
}
// to 是升檔後的零起算檔位索引。相同輪速下，總減速比的比值就是轉速保留率。
function shiftLanding(spec,to,rpm=spec.shiftAt){
 return rpm*spec.ratios[to]/spec.ratios[to-1]
}
const riderMass=75,trailScale=.575;
function transmission(a,finalDrive=a.finalDrive){
 // 16 台車均使用分段齒比。BMW 的變速箱另有輸入與輸出齒輪。
 const wheelSpeed=a.rev*TAU/60*a.back;
 const ratios=a.gearSet.map(g=>a.primary*(a.inputRatio??1)*g*(a.outputRatio??1)*finalDrive);
 const gears=ratios.map(n=>wheelSpeed/n),count=ratios.length;
 const road=gears.map(v=>v*trailScale),top=road[count-1];
 return {finalDrive,ratios,road,count,top}
}
bikes.forEach((bike,i)=>{
 const a=calibrations.find(x=>x.code===bike.code);
 const base=a.wb*.001,seat=a.seatMM*.001,movingMass=a.mass+riderMass;
 const peakNm=max(...a.curve.map(pt=>pt[1])),kw=max(...a.curve.map(pt=>pt[0]*pt[1]/9550));
 const steeringLoad=clamp(pow(movingMass/217,.42)*pow(a.trail/109,.39)*pow(a.rake/27,.59)*pow(base/1.45,.52)*pow(a.front/.355,.62),.79,1.24);
 const frontAxis=suspensionAxis(a,movingMass,true),rearAxis=suspensionAxis(a,movingMass,false);
 const stat=[round(100*pow(kw/100,.46)),round(100*pow(peakNm/143,.41)),a.mass,round(clamp((a.fTravel+a.rTravel)/660*pow((frontAxis.k+rearAxis.k)*.5,.17))*100),round(clamp(.79*pow(a.turn/steeringLoad,.42)*pow(a.lockDeg/32,.37))*100)];
 Object.assign(bike,a,transmission(a),{base,seat,movingMass,frontAxis,rearAxis,steeringLoad,lock:a.lockDeg*PI/180,peakNm,kw,stat,family:groups[i]})
});
