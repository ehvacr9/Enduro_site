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
// 手機與鍵盤共用同一條拉桿曲線。下表是遊戲調校，非原廠行程或實測扭矩。
// 依序為摩擦區起點、終點（拉桿放回比例）、初段曲率、強反拖時的滑動減幅。
// 原廠結構及推估依據見 docs/clutch.md。
const clutchProfiles={
 CT:[.15,.74,.01,0],XLR:[.23,.8,.03,0],
 CRF:[.22,.79,.08,.32],YZ:[.31,.73,-.12,0],EXC:[.19,.81,.06,0],
 'DR-Z':[.26,.77,.03,0],KLX:[.20,.82,.03,0],GS:[.25,.82,-.08,.36],
 '150':[.22,.80,-.04,0],XG:[.19,.80,.04,0],XR:[.26,.78,.07,0],
 SEROW:[.18,.82,.06,0],VR:[.25,.81,-.09,0],YZ125:[.32,.75,-.16,0],
 '390':[.23,.77,.01,.3],DT125:[.26,.80,-.13,0],XR650L:[.27,.81,.05,0],
 EC300:[.20,.83,.04,0],TE300:[.19,.82,.06,0],RALLY:[.26,.76,.02,0],SE300:[.21,.79,.02,0]
};
// 拉桿放回比例 → 壓緊程度 → 當下可以傳遞的動力比例。保留兩端空行程。
function clutchPressure(spec,travel){
 const f=spec.friction;
 if(travel<=f.bite+1e-9)return 0;
 const u=smooth(f.bite,f.lock,travel);
 return u+f.bias*u*(1-u)
}
function clutchCoupling(spec,pressure,gear,rpm,opening,speed,grade){
 if(pressure<=0||pressure>=1)return pressure;
 const gearRatio=spec.ratios[gear-1],wheelRpm=speed*spec.rev/spec.road[gear-1];
 const mismatch=clamp(abs(rpm-wheelRpm)/spec.rev);
 // 坡度負載折算至曲軸端。用動力差與轉速差近似滑磨，避免低轉輕補油和大油門有同樣反應。
 const climb=9.81*spec.movingMass*max(0,grade)*spec.back/(spec.eff*gearRatio);
 const input=engineNm(spec,rpm)*meteredThrottle(spec,opening,rpm);
 const capacity=1.16*spec.peakNm*pressure;
 const demand=spec.peakNm*(.31+.46*mismatch)+input+climb;
 return capacity/(capacity+(1-pressure)*demand)
}
const riderMass=75,trailScale=.575;
function transmission(a,finalDrive=a.finalDrive){
 // 所有車款均使用分段齒比。BMW 的變速箱另有輸入與輸出齒輪。
 const wheelSpeed=a.rev*TAU/60*a.back;
 const ratios=a.gearSet.map(g=>a.primary*(a.inputRatio??1)*g*(a.outputRatio??1)*finalDrive);
 const gears=ratios.map(n=>wheelSpeed/n),count=ratios.length;
 const road=gears.map(v=>v*trailScale),top=road[count-1];
 return {finalDrive,ratios,road,count,top}
}
bikes.forEach((bike,i)=>{
 const a=calibrations.find(x=>x.code===bike.code);
 const [bite,lock,bias,slipper]=clutchProfiles[a.code];
 bike.friction={bite,lock,bias,slipper};
 const base=a.wb*.001,seat=a.seatMM*.001,movingMass=a.mass+riderMass;
 const peakNm=max(...a.curve.map(pt=>pt[1])),kw=max(...a.curve.map(pt=>pt[0]*pt[1]/9550));
 const steeringLoad=clamp(pow(movingMass/217,.42)*pow(a.trail/109,.39)*pow(a.rake/27,.59)*pow(base/1.45,.52)*pow(a.front/.355,.62),.79,1.24);
 const frontAxis=suspensionAxis(a,movingMass,true),rearAxis=suspensionAxis(a,movingMass,false);
 const stat=[round(100*pow(kw/100,.46)),round(100*pow(peakNm/143,.41)),a.mass,round(clamp((a.fTravel+a.rTravel)/660*pow((frontAxis.k+rearAxis.k)*.5,.17))*100),round(clamp(.79*pow(a.turn/steeringLoad,.42)*pow(a.lockDeg/32,.37))*100)];
 Object.assign(bike,a,transmission(a),{base,seat,movingMass,frontAxis,rearAxis,steeringLoad,lock:a.lockDeg*PI/180,peakNm,kw,stat,family:groups[i]})
});
