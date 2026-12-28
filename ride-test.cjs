const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');

function observe(){
 window.readRide=()=>({
  mode,elapsed,check,rescues,assisted:record.assisted,auto:!!p.pilot,recovering:!!p.recovery,neutral:p.neutral,stalled:p.stalled,stand:p.stand,clutch:p.clutch,trip:trip.metres,x:p.x,z:p.z,v:p.v,gear:p.gear,leg:p.leg,
  signal:p.signal,signalAge:p.signalAge,view:firstView,brake:p.braking,
  bal:p.bal,steer:p.steer,lift:p.lift,rpm:p.rpm,traffic:trailTraffic.riders.map(r=>r.d),
  feet:model.rider.legs.map(l=>l.boot.position.toArray()),risk:p.risk
 });
 // 只預填已完成的分段。讓真實物理步越過最後的計時線，並在同幀留有多餘的模擬時間。
 const setFov=rideFov;
 let frames=[];
 rideFov=(base,tolerance)=>{
  setFov(base,tolerance);
  if(p.finishShot)frames.push({time:elapsed,clock:$('clock').textContent,widen:camera.fov-base,spin:model.fw.rotation.x})
 };
 window.crossFinish=()=>{
  clearKeys();frames=[];check=plan.targets.length-1;
  const gate=plan.targets[check],time=120042+runConfig.route;
  resetState(gate.s);
  p.x=gate.x-.53*gate.fx;p.z=gate.z-.53*gate.fz;p.heading=gate.heading;
  // 第三條路線以 86.4 km/h 衝線，第一個子步過線後里程就該封存。
  p.v=runConfig.route===2?24:8;p.neutral=false;started=true;accum=rescues=0;
  elapsed=time/100-step;recordTrip();
  record.splits=plan.targets.slice(0,check).map((_,i)=>floor(time*(i+1)/(check+1)));
  last=performance.now();advanceRide(.125,last);
  const saved=record.saved;
  complete(); // 重複通知不能再登錄或重啟動畫。
  return {mode,check,active:!!p.finishShot,modal:$('modal').hidden,clock:$('clock').textContent,
   elapsed,metres:trip.metres,split:record.splits.at(-1),saving:!!record.result?.saving,once:!!saved&&record.saved===saved}
 };
 window.finishAudit=async()=>{
  const {card}=await record.saved;
  const path=card.best&&await rideHistory.path(card.id);
  return {frames,mode,elapsed,metres:trip.metres,best:card.best,count:card.count,
   lastPoint:path&&((path.at(-8)&65535)+(path.at(-7)<<16)),locked:$('hud').inert||$('scene').inert}
 };
 window.lookAngles=()=>[rideLook.yaw,rideLook.pitch,camera.position.distanceTo(chasePivot),camera.fov];
 // 改變車速、航向和坡度後，視角仍在同一球面上。包含起點圍牆及林地。
 window.chaseCheck=()=>{
  const radius=rideLook.radius,fov=camera.fov;
  for(const s of [launchS,pools[0][0],pools[2][0]]){
   resetState(s);
   for(let i=0;i<20;i++){
    p.heading+=.31;p.v=i;p.slip=.18*sin(i);view(.06,p);
    const eye=camera.position;
    if(abs(eye.distanceTo(chasePivot)-radius)>.001||abs(fov-camera.fov)>.01||
     eye.y<getHeight(eye.x,eye.z)+.25)return false
   }
  }
  resetState(launchS);view(.01,p);return true
 };
 window.checkPosture=()=>bikes.flatMap((b,i)=>{
  const m=garageBike(i),{torso,arms,legs}=m.rider;
  const errors=[],roots=[m.barSet,m.rider.limbs];
  rideParts(m,true);
  const batches=roots.flatMap(root=>root.children.filter(o=>o.originalParts));
  if(!roots.every(root=>batches.some(o=>o.parent===root)))throw Error('Missing cockpit '+b.code);
  for(const stand of [0,1]){
   riderPose(m,0,0,0,0,{...p,stand});
   moveControls(m,stand,stand,stand,.2);
   for(const arm of arms)coverLever(m,arm);
   for(const body of batches){
    if(!body.visible||body.originalParts.some(o=>o.mesh.layers.mask))throw Error('Double render');
    checkPose(body.parent,body,body.originalParts)
   }
   const back=torso.position.z-m.pedals.k.z;
   if(!(back>=0&&back<.065&&torso.rotation.x<0))errors.push(b.code+' hip');
   for(const {el,s,glove,a,c} of arms){
    const grip=m.instruments.grips[s<0?0:1].anchor.position.clone().applyQuaternion(m.steer.quaternion).add(m.steer.position);
    if(!(glove.position.distanceTo(grip)<.001&&el.position.x*s>.38&&el.position.y>glove.position.y-.11&&
     a.scale.y<.36&&c.scale.y<.39))errors.push(b.code+' arm '+s+' '+stand)
   }
   for(const l of legs){
    if(!(l.knee.position.z<l.boot.position.z&&l.shin.scale.y<.41))errors.push(b.code+' knee');
    const axis=V(0,1,0).applyQuaternion(l.shaft.quaternion);
    if(!l.shaft.position.equals(l.boot.position)||axis.dot(V().subVectors(l.knee.position,l.boot.position).normalize())<.9999)errors.push(b.code+' boot shaft')
   }
  }
  // 在同一段平地量測各車伸腿的軌跡，避免車庫旋轉台的座標干擾。
  const saved=[m.root.position.clone(),m.root.quaternion.clone(),selected];
  const q=at(start),ground=footprint(q.x,q.z,.04).y;
  selected=i;m.root.position.set(q.x,ground,q.z);m.root.rotation.set(0,0,0);
  for(const s of [-1,1]){
   const roll=s*.27,inside=legs.find(l=>l.s===s),outer=legs.find(l=>l.s!==s);
   const state={...p,x:q.x,z:q.z,v:4.2,heading:0,stand:0,lean:roll,steer:s*.8,walk:footState(),leg:0,
    startMotion:null,air:false,fall:0,backTime:0,activeLift:false,lift:0,braking:0,toeAge:1};
   pose(m,0,roll,.014,0,0,s*.18,0);
   riderPose(m,0,roll,0,0,state);
   const peg=outer.boot.position.clone(),rest=inside.boot.position.clone();
   for(const u of [.25,.5,.75,1,.75,.5,.25,0]){
    state.leg=u*s;riderPose(m,0,roll,0,0,state);
    const foot=inside.boot.position;
    if(!peg.equals(outer.boot.position)||!Number.isFinite(foot.y)||(!u&&!rest.equals(foot)))errors.push(b.code+' peg '+s);
    if(u===1&&!(foot.z<rest.z-.30&&s*torso.position.x<0&&s*torso.rotation.z>0&&
      inside.shin.scale.y<.41&&inside.knee.position.y>foot.y&&inside.boot.getWorldPosition(V()).y>ground+.08))
     errors.push(b.code+' extension '+s)
   }
   // 車身往前移動 12 cm，支撐腳保持在原來的地面位置。
   const pin={x:q.x+s*(i===5?.45:.39),z:q.z-.14,heading:0};
   const y=footprint(pin.x,pin.z,.04).y;
   Object.assign(state,{v:2,leg:s,dab:{side:s,reach:1,pin}});
   for(const offset of [0,.06,.12]){
    m.root.position.z=state.z=q.z-offset;
    riderPose(m,0,roll,0,0,state);
    const foot=inside.boot.getWorldPosition(V());
    if(hypot(foot.x-pin.x,foot.z-pin.z)>.02||abs(foot.y-y-.084)>.025||!peg.equals(outer.boot.position))
     errors.push([b.code,s,offset,foot.x-pin.x,foot.z-pin.z,foot.y-y])
   }
   m.root.position.z=q.z
  }
  m.root.position.copy(saved[0]);m.root.quaternion.copy(saved[1]);selected=saved[2];
  rideParts(m,false);
  for(const body of batches){
   if(body.visible||body.originalParts.some(o=>o.mesh.layers.mask!==o.mask))throw Error('Garage layers')
  }
  if(m===model)rideParts(m,true);
  torso.visible=m.rider.limbs.visible=false;
  return errors
 });
 window.checkRemote=()=>{
  for(const i of [8,13,4]){
   const r=flight.beacons[i];
   placeFlight({x:r.x-r.point.fx*4,y:getHeight(r.x,r.z)+2.6,z:r.z-r.point.fz*4,yaw:r.point.heading,pitch:.33});
   flyFrame(.02,performance.now());
   if(!r.rig?.root.visible||r.rig.owner!==r||r.rig.root.position.distanceTo(airCam.position)>9)return false
  }
  return true
 };
 window.garageBeacons=async()=>{
  await enterFlight(false);const visible=checkRemote();leaveFlight();
  return visible&&mode==='garage'&&trailTraffic.pool.every(r=>!r.owner&&!r.root.visible)
 };
 window.beaconCheck=()=>flight.beacons===trailTraffic.riders&&flight.beacons.length===46;
 window.restSites=()=>trailTraffic.riders.filter(r=>r.rest).map(r=>r.site);
 // 與合併前各零件的位置、索引和可見狀態比對，包含坐下喝水時的手腕和軟管。
 function checkPose(root,body=root.children.find(o=>o.geometry?.attributes.riderPart),parts=root.originalParts){
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:''};
  body.material.onBeforeCompile(shader);
  root.updateMatrixWorld(true);body.onBeforeRender();
  const pose=shader.uniforms.riderPose.value,g=body.geometry;
  let base=0,index=0;
  if(body.customDepthMaterial){
   const shadow={uniforms:{},vertexShader:'#include <begin_vertex>'};
   body.customDepthMaterial.onBeforeCompile(shadow);
   if(shadow.uniforms.riderPose.value!==pose||body.onBeforeRender!==body.onBeforeShadow)throw Error('Shadow pose')
  }
  for(const [i,o] of parts.entries()){
   const {position}=o.mesh.geometry.attributes,a=o.mesh.geometry.index;
   const joint=o.joint??i,matrix=new T.Matrix4().fromArray(pose,joint*16);
   let visible=true;
   for(let node=o.parent;node!==root;node=node.parent)visible&&=node.visible;
   if(visible){
    const worldPose=root.matrixWorld.clone().multiply(matrix);
    if(worldPose.elements.some((v,j)=>!(abs(v-o.parent.matrixWorld.elements[j])<.0001)))throw Error('Incorrect joint '+i)
   }else if(matrix.elements.some(Boolean))throw Error('Hidden joint '+i);
   for(let j=0;j<position.count;j++){
    const color=o.mesh.material.vertexColors?V().fromBufferAttribute(o.mesh.geometry.attributes.color,j):V().fromArray(o.mesh.material.color.toArray());
    if(color.distanceTo(V().fromBufferAttribute(g.attributes.color,base+j))>1e-6)throw Error('Lost color');
    // 合批後的座標寫入 Float32Array，量化原件解碼後用相同精度逐點比對。
    const expected=V(Math.fround(position.getX(j)),Math.fround(position.getY(j)),Math.fround(position.getZ(j)));
    if(g.attributes.riderPart.getX(base+j)!==joint||
       !expected.equals(V().fromBufferAttribute(g.attributes.position,base+j)))throw Error('Lost rider vertex '+i+' / '+j)
   }
   if(!o.replaced)for(let j=0;j<(a?.count??position.count);j++)if(g.index.getX(index++)!==base+(a?a.getX(j):j))throw Error('Lost rider face');
   base+=position.count
  }
  if(base!==g.attributes.position.count||index!==g.index.count)throw Error('Unexpected geometry')
 }
 window.restMotion=()=>{
  const rig=trailTraffic.pool[0],owner=rig.owner;
  // 同一身形、同一席位、同一呼吸相位，檢查休息動作確實反映在骨架上。
  const seat=trailTraffic.riders.find(r=>r.rest),poses=new Set();
  for(const {habit} of trailTraffic.riders.slice(0,14)){
   rig.pose({...seat,habit,i:0,restTime:1.5/habit.tempo,greetAt:-Infinity,offBike:1,drink:0,look:0},1);
   checkPose(rig.root);
   const hand=rig.limbs.find(l=>l.side!==Math.sign(seat.side)).hand;
   poses.add([...hand.getWorldPosition(V()).toArray(),...rig.head.quaternion.toArray()].map(n=>n.toFixed(2)).join(','))
  }
  if(poses.size!==14)throw Error('Distinct seated poses: '+poses.size);
  const result=trailTraffic.riders.filter(r=>r.rest).every(r=>{
   const seated={...r,restTime:1,greetAt:-Infinity,drink:0,offBike:1};
   rig.pose({...seated,offBike:0,gaze:.84},1);
   if(rig.stand.visible||abs(rig.head.rotation.y)<.65)return false;
   const palmAtBar=rig.limbs.find(l=>l.side===Math.sign(r.side)).hand;
   const grip=palmAtBar.getWorldPosition(V());
   rig.pose({...seated,offBike:.21},1);
   if(!rig.stand.visible||grip.distanceTo(palmAtBar.getWorldPosition(V()))>.005)return false;
   rig.pose({...seated,drink:1},1);checkPose(rig.root);
   const handAtMouth=rig.limbs[1].hand.getWorldPosition(V());
   if(!rig.hose.visible||handAtMouth.distanceTo(rig.head.getWorldPosition(V()))>.23)return false;
   rig.pose({...seated,offBike:.51},1);
   const walking=rig.torso.getWorldPosition(V());
   if(rig.hose.visible||walking.y<r.seatHeight+.43)return false;
   rig.pose(seated,1);
   const hand=rig.limbs.find(l=>l.side!==Math.sign(r.side)).hand;
   const helmet=rig.head.quaternion.clone(),palm=hand.position.clone();
   const hip=rig.torso.getWorldPosition(V());
   rig.pose({...seated,restTime:2,look:.75,greetAt:1},1);
   const steady=hip.distanceTo(rig.torso.getWorldPosition(V()))<.001;
   const tilt=rig.head.quaternion.angleTo(helmet);
   return steady&&tilt>.2&&tilt<1.2&&hand.position.distanceTo(palm)>.17&&rig.stand.visible&&
    abs(hip.y-r.seatHeight-.093*r.person[3])<.002
  });
  rig.pose(trailTraffic.riders[0],1);checkPose(rig.root);
  const reset=!rig.stand.visible&&rig.head.quaternion.w===1;
  if(owner)rig.pose(owner,1);
  return result&&reset
 };
 // 停在騎乘線上，讓身後三公尺的車友自行判斷跟車、煞停與請求讓路。
 window.waitInLane=()=>{
  const q=trailTraffic.routePoint(plan,78);
  resetState(q.s);started=true;p.heading=q.heading;
  trailTraffic.startRide();
  const r=trailTraffic.riders[0],point=trailTraffic.routePoint(plan,75);
  Object.assign(r,{d:75,side:0,point,x:point.x,z:point.z,wait:0,speed:0});
  trailTraffic.update();
  return r.personality.request
 };
 window.bubbleAboveHelmet=()=>{
  const r=trailTraffic.speech?.r,bubble=$('riderTalk');
  if(!r?.rig||bubble.hidden||$('riderName').textContent!==r.person[0])return false;
  if(r.personality.name!==r.person[0]||!r.personality.horn.includes($('riderWords').textContent))return false;
  const helmet=r.rig.head.getWorldPosition(V()).project(camera);
  const box=bubble.getBoundingClientRect(),tip=box.left+parseFloat(bubble.style.getPropertyValue('--tail'));
  return abs(tip-(1+helmet.x)*innerWidth/2)<9&&box.bottom<(1-helmet.y)*innerHeight/2
 };
 window.waitingRiders=()=>trailTraffic.riders.filter(r=>r.yielding>0).length;
 // Compare the cached roads with vector drawing at different positions, headings and zoom.
 window.miniCheck=()=>{
  const w=420,h=360;
  const draw=(frame,cached)=>{
   const g=canvas(w,h).getContext('2d',{willReadFrequently:true});
   frame.apply(g);g.lineJoin='round';g.lineCap='round';
   if(cached)miniRoads(g,frame,null);else roadBase(g,frame,true,null);
   return g.getImageData(0,0,w,h).data
  };
  const results=[];
  for(const [dx,dz,s,yaw] of [[0,0,1.14,0],[12,8,1.14,.82],[-42,15,1.14,2.4],[6,8,3.4,-1.62],[8,3,3.4,.13]]){
   const f=mapFrame(w,h,p.x+dx,p.z+dz,s,yaw);
   const a=draw(f,false),b=draw(f,true);
   let error=0,ink=0;
   for(let i=3;i<a.length;i+=4){ink+=a[i];error+=abs(a[i]-b[i])}
   results.push(ink?error/ink:1)
  }
  return results
 };
 window.rescueTest=()=>{
  const start=elapsed;
  rescue();
  for(let i=0;i<840;i++){
   elapsed+=step;simulate(step);recordTrip();
   if(i===400&&(!p.air||p.height-p.support<.8||!helmetActive()))return false
  }
  return !p.recovery&&cos(p.heading-launchPoint().heading)>.99&&abs(elapsed-start-7)<.0001
 };
 window.crashTest=()=>{
  p.lean=.35;tipOver('失去抓地',1,'front',.53);
  for(let i=0;i<108;i++){
   elapsed+=step;simulate(step);
   if(i%6===0)view(.05,p)
  }
  const inside=p.fall&&helmetActive()&&!model.rider.torso.visible&&headRoll>.8&&camera.position.y>=getHeight(camera.position.x,camera.position.z)+.28;
  for(let i=0;i<1150&&(p.fall||p.recovery);i++){elapsed+=step;simulate(step);recordTrip()}
  view(.05,p);return [!!inside,helmetActive(),!p.recovery,p.neutral]
 };
 window.leanTest=angle=>{
  p.lean=angle*degree;p.v=angle?4:0;keys.KeyA=angle<0;keys.KeyD=angle>0;
  for(let j=0;j<56;j++)extendLeg(step,false,false);
  delete keys.KeyA;delete keys.KeyD;positionFeet(model,()=>{},p);
  return readRide()
 };
 window.freeClock=()=>[elapsed,dialSample().seconds,plan.free,$('clock').hidden,$('progress').hidden];
 window.parkingCheck=()=>{
  const report={vansAndBikes:stems.filter(t=>t.kind===4).length,rockBeds:rockBeds.length,roots:woodRuns.length-logs.length};
  const blocked=[];
   if(landSigns.some(item=>item.name.includes('頂湖六街')))blocked.push('extra street label');
   const end=at(span(32,.95));
   if(!sections.some(o=>o.children.length&&hypot(o.position.x-end.x,o.position.z-end.z)<24))blocked.push('missing wall at east end');
  for(const [from,to] of [[marks[0],start+36],[finish-32,finish+4],[span(31,0),span(31,1)],[span(32,0),span(32,1)]]){
   for(let s=from;s<=to;s+=.25){
    const {x,z}=at(s);
    for(const stem of nearby(forestGrid,x,z)){
     if(stem.kind===2)continue;
     if(hypot(x-stem.x,z-stem.z)<stem.r+.86)blocked.push([s,stem.kind])
    }
   }
  }
  for(let z=16;z<27;z+=.25){
   for(const stem of nearby(forestGrid,2.55,z)){
    if(stem.kind!==2&&hypot(2.55-stem.x,z-stem.z)<stem.r+.72)blocked.push([z,stem.kind])
   }
  }
  for(let d=0;d<=30;d+=.25){
   const {x,z}=trailTraffic.routePoint(plan,plan.len+d);
   for(const stem of nearby(forestGrid,x,z)){
    if(stem.kind!==2&&hypot(x-stem.x,z-stem.z)<stem.r+.52)blocked.push(['lot turn',d,stem.kind,x,z])
   }
  }
  return {...report,blocked}
 };
 window.atlasText=()=>{
  const g=chartCanvas.getContext('2d'),paint=g.fillText,labels=[];
  g.fillText=function(s,...args){labels.push(s);paint.call(this,s,...args)};
  try{paintAtlas()}finally{g.fillText=paint}
  return labels.join(' ')
 };
 window.flightWallTest=async()=>{
  const before=[p.x,p.z,p.kick,elapsed,...readRide().traffic];
  await enterFlight(false);
  if(mode!=='fly'||!beaconCheck()||!checkRemote())throw Error('Flight beacons unavailable');
  const {left,right,top,bottom}=flightBounds,v=airCam.position;
  placeFlight({x:rideBounds.left-300,z:rideBounds.top-300,y:200,yaw:0,pitch:.28});
  clipFlight(.08);
  if(v.x!==rideBounds.left-300||v.z!==rideBounds.top-300||flight.walls.some(w=>w.quiet===0))throw Error('inner barrier');
  if(left!==rideBounds.left-400||right!==rideBounds.right+400||top!==rideBounds.top-400||bottom!==rideBounds.bottom+400)throw Error('outer limits');
  placeFlight({x:right+20,z:top-30,y:200,yaw:0,pitch:.28});
  const placed=v.x<right&&v.z>top&&boundaryPanels.every(o=>!o.visible);
  keys.KeyW=keys.KeyD=true;flyFrame(.08,performance.now());
  const ne=v.x<right&&v.z>top&&flight.vel.lengthSq()===0&&boundaryPanels.every(o=>o.visible&&o.position.y===v.y);
  placeFlight({x:left,z:bottom,y:510,yaw:0,pitch:PI/2});
  keys.KeyS=keys.KeyA=true;flyFrame(.08,performance.now());
  const sw=v.x>left&&v.z<bottom&&flight.vel.lengthSq()===0&&boundaryPanels.every(o=>o.visible&&o.position.y===v.y);
  stopFlightMotion();clipFlight(1.2);showBoundary(flight.walls);
  const faded=boundaryPanels.every(o=>!o.visible);
  leaveFlight();
  const after=[p.x,p.z,p.kick,elapsed,...readRide().traffic];
  return [placed,ne,sw,faded,mode==='ride'&&before.every((n,i)=>n===after[i])]
 };
 window.wallTest=()=>{
  const tally=rescues;
  resetState(tracks[31].to);p.z=rideBounds.top+.5;p.v=9;p.vz=-9;p.heading=0;
  confineRide(step);contactRide(0,true);
  firstView=true;camReset=true;view(.01);
  showBoundary();plume.ride(.05,rideMotorFrame());renderer.render(world,camera);
  const hit=boundaryPanels[1],front=hit.visible&&hit.position.z===rideBounds.top&&!plume.cloud.visible;
  firstView=false;camReset=true;view(.01);plume.ride(.05,rideMotorFrame());renderer.render(world,camera);
  const rear=plume.cloud.visible&&plume.cloud.parent===world;
  const before=p.walls[1].quiet;
  confineRide(1.2);showBoundary();
  return [front,rear,!hit.visible,before,!p.fall&&p.v===0&&tally===rescues]
 };
 window.audible=()=>trailTraffic.pool.filter(r=>r.voice?.owner).length;
 window.mapSound=()=>audio?.state;
 window.cleanInput=()=>steeringEvents.length===0&&!heldAt.size&&!Object.keys(keys).length&&!hornInputs.size;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:720},reducedMotion:'no-preference'});
  page.setDefaultTimeout(150000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  // 真正的 Web Audio 混音節點，獨立離線輸出左右聲道以避免玩家引擎或風聲干擾。
  const mixTest=`window.measureTraffic=async(distance,yaw,rpm,gas,cut)=>{
    const audio=new OfflineAudioContext(2,16384,32000),master=audio.createGain(),soundOutput={traffic:master,blocked:false};
    master.connect(audio.destination);
    const r={bike:bikes[0],x:p.x+distance,z:p.z,point:{fx:0,fz:1},rpm,speed:0,throttle:gas,load:gas,brake:false,slope:0,pedal:cut?1:0,cut,range:distance**2};
    const trailTraffic={pool:[{owner:r}]},sightYaw=yaw;
    ${readFileSync('src/traffic-audio.js','utf8')}
    mixTraffic();
    const result=await audio.startRendering();
    const level=i=>Math.sqrt(result.getChannelData(i).slice(8192).reduce((s,x)=>s+x*x,0)/8192);
    return [level(0),level(1),trafficSound(r,yaw).hz]
  };`;
  const {createBoard}=await import('./leaderboard/fixture.mjs');
  const {db,send}=createBoard(),posted=[];
  for(let i=1;i<=14;i++){
   const id=Number(db.prepare('INSERT INTO players(digest,nickname,lookup) VALUES(?,?,?)').run('test'+i,'車手'+i,'車手'+i).lastInsertRowid);
   db.prepare('INSERT INTO best VALUES(?,?,?,?,?)').run('0/0/0',id,i,119000+i*100,1)
  }
  const testService='https://leaderboard.test/v1/';
  await page.route(testService+'**',async r=>{
   const req=r.request(),path=req.url().split('/v1/')[1];
   const body=JSON.parse(req.postData()||'null');
   if(path==='finish')posted.push(body);
   const response=await send(path,body);
   if(path==='start')db.exec('UPDATE runs SET started=started-1600000');
   await r.fulfill({status:response.status,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:await response.text()})
  });
  // Beta uses a relative service URL. Keep both builds on the same local fixture.
  const code=readFileSync('dist/game.js','utf8')
   .replace(/const service='[^']*\/v1\/'/,"const service='"+testService+"'")
   .replace(/location\.origin==='https:\/\/guanghua-enduro(?:-beta)?\.fairaura1\.chatgpt\.site'/,"true")
   .replace('body.customDepthMaterial=depth;',
    'body.originalParts=parts.map(mesh=>({mesh,parent:mesh,mask:mesh.layers.mask}));body.customDepthMaterial=depth;')
   // 同配色的模型共用幾何資料，每個騎士仍要用自己的關節檢查姿勢。
   // 單機簡化帽附在頂點尾端，沿用原帽關節，原帽僅保留共用頂點。
   .replace('const full=riderShape([...parts,helmet],joint),near=',
    'const full=riderShape([...parts,helmet],joint);full.originalParts=[...parts,helmet];full.helmetJoint=joint;const near=')
   .replace('const body=mesh(root,full,shell);',
    'root.originalParts=full.originalParts.map((mesh,i)=>{const joint=i===nodes.length?full.helmetJoint:i;return {mesh,joint,parent:nodes[joint],replaced:i===full.helmetJoint}});const body=mesh(root,full,shell);')
   .replace('thumbnails();choose(0);',
   'thumbnails();choose(0);'+mixTest+'('+observe.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.click('#routeSelect');await page.click('[data-route="0"]');await page.click('#lockRoute');
  await page.click('#info');
  assert.equal(await page.locator('#filmGuide .filmPace').count(),34);
  assert.equal(await page.locator('#branchGuide .filmLine').count(),8);
  assert.doesNotMatch(await page.textContent('#branchGuide'),/頂湖六街|沿牆柏油路/);
  assert.match(await page.textContent('#branchGuide'),/溪床圓石/);
  await page.selectOption('#cpPicker','13');
  assert.match(await page.innerText('#clipNow .filmPace'),/雙轍橫根/);
  assert.equal(await page.locator('#clipNow a[href*="Eu36-luZzT8"]').count(),1);
  await page.selectOption('#cpPicker','32');
  assert.match(await page.innerText('#clipNow .filmPace'),/km\/h/);
  assert.equal(await page.locator('#clipNow .slopeLinks > div').count(),6);
  await page.selectOption('#cpPicker','33');
  assert.equal(await page.locator('#clipNow a[href*="qC-eynA1sfY"][href*="2093s"]').count(),1);
  await page.click('#close');
  assert.ok(await page.evaluate(()=>garageBeacons()));
  await page.click('#start');await page.waitForSelector('#hud');
  await page.waitForSelector('#countdown',{state:'hidden'});
  assert.equal(await page.locator('#goggleRim,#peakShade,#rimCorner').count(),0);
  const differences=await page.evaluate(()=>miniCheck());
  console.log('Mini-map relative alpha error',differences);
  assert.ok(differences.every(x=>x<.12));
  const park=await page.evaluate(()=>parkingCheck());
  console.log(park);
  assert.ok(park.rockBeds>10&&park.roots>50&&park.vansAndBikes>=55);
  assert.deepEqual(park.blocked,[]);
  const state=()=>page.evaluate(()=>readRide()),k=page.keyboard;
  async function startEngine(){
   const initial=await state();
   assert.ok(initial.stalled&&initial.neutral&&initial.rpm===0&&!initial.elapsed);
   await k.press('e');await page.waitForFunction(()=>readRide().rpm>0)
  }
  const setHidden=hidden=>page.evaluate(value=>{
   if(value)Object.defineProperty(document,'hidden',{configurable:true,value:true});
   else delete document.hidden;
   document.dispatchEvent(new Event('visibilitychange'))
  },hidden);
  const still=await state();
  assert.ok(still.stalled&&still.neutral&&!still.rpm);
  await k.press('r');await k.press('ArrowDown');
  await page.waitForTimeout(150);
  const pending=await state();
  assert.ok(pending.stalled&&!pending.auto&&!pending.assisted&&!pending.recovering&&!pending.elapsed);
  // 自駕可從熄火起步。另開新的一趟測試手動發動與計時資格。
  await k.press('u');
  await page.waitForFunction(()=>readRide().auto&&readRide().rpm>0);
  assert.ok((await state()).assisted);
  await page.click('#home');await page.click('#confirmOK');await page.click('#start');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await startEngine();
  assert.deepEqual(await page.evaluate(()=>window.restSites()),['入口土坪','電塔底','竹林坡底','入口土坪','電塔底','竹林坡底']);
  assert.ok(await page.evaluate(()=>restMotion()));
  assert.ok(Math.abs(still.z+17.77)<.2&&still.traffic.length===42);
  const drag=async(x,y,x2,y2,hold=false)=>{
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x2,y2,{steps:4});
   if(!hold)await page.mouse.up()
  };
  const releaseLook=async()=>{
   await page.mouse.up();
   await page.waitForFunction(()=>lookAngles().slice(0,2).every(angle=>Math.abs(angle)<.01))
  };
  await drag(200,430,965,140,true);
  await page.waitForFunction(()=>lookAngles()[0]>2.25&&lookAngles()[1]>.76);
  const limits=await page.evaluate(()=>lookAngles());
  assert.ok(limits[0]<=132*Math.PI/180&&limits[1]<=Math.PI/4);
  await releaseLook();
  await drag(975,108,140,660,true);
  await page.waitForFunction(()=>lookAngles()[0]<-2.25&&lookAngles()[1]<-.81);
  await releaseLook();
  await k.press('v');await drag(210,400,800,400);
  assert.ok(await page.isHidden('#goggleRim'));
  await page.waitForFunction(()=>lookAngles()[0]>4.55);
  await drag(210,400,560,400);await page.waitForFunction(()=>lookAngles()[0]<1.4&&lookAngles()[0]>1);
  await page.waitForFunction(()=>Math.abs(lookAngles()[2]-6.95)<.001);
  const fov=await page.evaluate(()=>lookAngles()[3]);
  assert.ok(await page.evaluate(()=>chaseCheck()));
  await page.mouse.wheel(0,-240);
  await page.waitForFunction(()=>lookAngles()[2]<5.4);
  await page.mouse.wheel(0,320);
  await page.waitForFunction(()=>lookAngles()[2]>7.1);
  assert.equal(await page.evaluate(()=>lookAngles()[3]),fov);
  await page.mouse.dblclick(580,420);await page.waitForFunction(()=>Math.abs(lookAngles()[0])<.025);
  await page.waitForFunction(()=>Math.abs(lookAngles()[2]-6.95)<.01);
  await k.press('v');assert.ok((await state()).view);
  console.log('Passed garage beacons, neck limits, 360 orbit, zoom and recenter');
  assert.ok(await page.evaluate(()=>rescueTest()));
  assert.deepEqual(await page.evaluate(()=>crashTest()),[true,true,true,true]);
  assert.ok((await state()).stalled);
  await k.press('e');await page.waitForFunction(()=>readRide().rpm>0);
  assert.ok(await page.evaluate(()=>audible()>0));
  const [near,away,reverse,loud,cut]=await page.evaluate(()=>Promise.all([
   measureTraffic(3,0,3600,.15,0),measureTraffic(27,0,3600,.15,0),measureTraffic(3,Math.PI,3600,.15,0),
   measureTraffic(3,0,6500,1,0),measureTraffic(3,0,4200,1,.05)
  ]));
  console.log('Traffic stereo RMS / firing Hz',[near,away,reverse,loud,cut].map(f=>f.map(v=>+v.toFixed(4))));
  assert.ok(near[1]>.001&&near[1]>near[0]*3&&reverse[0]>reverse[1]*3&&near[1]>away[1]*3);
  assert.ok(loud[1]>near[1]&&loud[1]>cut[1]&&loud[2]>cut[2]);
  await k.down('ArrowUp');
  const beforeBlur=await state();
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.equal((await state()).mode,'ride');assert.ok(await page.evaluate(()=>cleanInput()));
  await k.up('ArrowUp');await page.waitForFunction(t=>readRide().elapsed>t,beforeBlur.elapsed);
  await page.click('#rideKeys');await page.waitForSelector('#keyGuide');
  assert.equal((await state()).mode,'pause');
  const paused=await state();assert.equal(await page.evaluate(()=>audible()),0);
  await setHidden(true);await setHidden(false);
  assert.equal(await page.locator('.keyCap').count(),104);
  for(const [key,label] of Object.entries({Z:'左燈',X:'右燈',G:'擦拭',ShiftLeft:'升檔',ControlLeft:'降檔',W:'前傾',S:'後傾',A:'左腿',D:'右腿','←':'左轉','→':'右轉','↑':'油門','↓':'煞車'})){
   assert.equal(await page.innerText('[data-key="'+key+'"] small'),label)
  }
  await page.click('[data-key="Space"]');
  assert.match(await page.innerText('#keyTip'),/離合/);
  await page.click('[data-page="3"]');assert.match(await page.innerText('#keyTip'),/400/);
  await page.click('[data-page="0"]');assert.deepEqual(await state(),paused);
  await k.press('Escape');assert.equal((await state()).mode,'ride');
  await k.press('k');await page.waitForSelector('#keyGuide');await k.press('k');
  assert.match(await page.innerText('#guide'),/左 Shift.*入一檔.*↑.*油門/);
  await k.press('ShiftLeft');assert.equal((await state()).neutral,true);
  await k.down('Space');await k.press('ShiftRight');assert.ok((await state()).neutral);
  await k.down('w');await page.waitForFunction(()=>readRide().bal===-1);await k.up('w');
  await k.down('s');await page.waitForFunction(()=>readRide().bal===1);await k.up('s');
  await k.down('ArrowLeft');await page.waitForFunction(()=>readRide().steer<-.15&&readRide().leg===0);await k.up('ArrowLeft');
  await k.down('ArrowRight');await page.waitForFunction(()=>readRide().steer>.15&&readRide().leg===0);await k.up('ArrowRight');
  assert.ok((await state()).neutral);
  await k.press('ShiftLeft');await page.waitForFunction(()=>!readRide().neutral);
  await k.up('Space');await page.waitForFunction(()=>readRide().stalled&&readRide().rpm===0);
  await k.press('e');assert.ok((await state()).stalled);
  await k.down('Space');await k.press('e');await page.waitForFunction(()=>!readRide().stalled);
  await k.down('ArrowUp');
  await page.waitForFunction(()=>readRide().rpm>2700);
  assert.equal((await state()).v,0);
  await k.press('ShiftLeft');await page.waitForFunction(()=>readRide().gear===2);
  await k.up('ArrowUp');await page.waitForFunction(()=>readRide().rpm<2100);
  await k.press('ControlRight');assert.equal((await state()).gear,2);
  await k.down('ControlLeft');await page.waitForFunction(()=>readRide().gear===1);
  await k.down('ArrowDown');await page.waitForFunction(()=>readRide().brake>.35);
  await k.up('ArrowDown');await k.up('ControlLeft');
  await k.down('ArrowDown');await page.waitForFunction(()=>readRide().brake>.35);
  assert.equal((await state()).neutral,false);await k.up('ArrowDown');
  await k.press('g');assert.equal((await state()).auto,false);
  await k.press('c');await page.waitForFunction(()=>readRide().stand>.9);
  await k.down('a');await page.waitForFunction(()=>readRide().leg<-.8&&readRide().stand<.1);
  await k.up('a');await page.waitForFunction(()=>readRide().stand>.9);
  await k.press('c');await page.waitForFunction(()=>readRide().stand<.01);
  console.log('Passed keyboard layout and freeze, manual shifts, clutch, leg and standing input');
  await k.press('z');assert.equal((await state()).leg,0);assert.equal((await state()).signal,-1);await k.press('z');
  const [left,right,returned]=await page.evaluate(()=>[-16,16,0].map(leanTest));
  assert.equal(left.leg,-1);assert.equal(right.leg,1);assert.equal(returned.leg,0);
  assert.ok(left.feet[0][0]<still.feet[0][0]-.05);
  assert.deepEqual(left.feet[1],still.feet[1]);
  assert.ok(right.feet[1][0]>still.feet[1][0]+.05);
  assert.deepEqual(right.feet[0],still.feet[0]);
  await k.press('z');await k.down('ArrowUp');await k.up('Space');
  await page.waitForFunction(()=>readRide().v>4.2,null,{timeout:15000});
  assert.equal((await state()).lift,0);
  await k.down('Shift');
  assert.equal((await state()).lift,0);
  await k.up('Shift');
  await k.press('m');
  const frozen=await state();
  const labels=await page.evaluate(()=>atlasText());
  assert.ok(labels.length>0);assert.doesNotMatch(labels,/頂湖六街|沿牆柏油路/);
  assert.ok(frozen.traffic[1]>still.traffic[1]);
  assert.equal(frozen.mode,'atlas');assert.ok(frozen.v>0&&frozen.elapsed>0);
  await k.up('ArrowUp');
  await page.waitForFunction(()=>mapSound()==='suspended');
  assert.match(await page.innerText('#mapPace'),/模擬 .*km\/h .*檔/);
  for(const key of ['v','r','f','x','q','z','g','w','d','s','Shift','h','0','=','-'])await k.press(key);
  for(const [width,height] of [[1200,720],[390,760],[740,360]]){
   await page.setViewportSize({width,height});
   const rect=await page.locator('#atlas').boundingBox();
   assert.ok(rect.width>=.89*width&&rect.height>=.88*height);
   assert.ok(Math.abs(rect.x*2+rect.width-width)<2&&Math.abs(rect.y*2+rect.height-height)<2);
   assert.ok((await page.locator('#trailChart').boundingBox()).height>height*.5);
   await page.click('#mapHere');await page.click('#mapFit');
   assert.equal(await page.locator('#mapFit').getAttribute('aria-pressed'),'true')
  }
  assert.deepEqual(await state(),frozen);
  assert.ok(await page.evaluate(()=>cleanInput()));
  await k.press('Escape');
  await page.waitForFunction(t=>readRide().elapsed>t&&mapSound()==='running',frozen.elapsed);
  assert.equal((await state()).mode,'ride');
  await page.click('#miniOpen');await page.click('#atlasExit');
  assert.equal((await state()).mode,'ride');
  await k.press('m');await k.press('m');
  assert.equal((await state()).mode,'ride');
  await page.setViewportSize({width:1200,height:720});
  await page.click('#rideRanks');
  assert.equal((await state()).mode,'pause');
  await page.waitForSelector('#rankList time',{timeout:10000});
  assert.equal(await page.locator('.rankScroll time:not(.rankDay)').count(),10);
  assert.equal(await page.locator('#board #syncPanel,#board #rankSave').count(),0);
  await page.fill('#rankQuery','車手7');await page.press('#rankQuery','Enter');
  await page.waitForSelector('#rankNear .mine');
  await k.press('Escape');await page.click('#pause');await page.click('#pauseProfile');
  await page.fill('#profileName','阿杰');await page.click('#profileRegister');await page.click('#confirmOK');
  await page.waitForFunction(()=>document.querySelector('#profileDisplay').textContent==='阿杰');
  await page.click('#profileSync');await page.click('#revealCode');
  assert.equal((await page.inputValue('#privateCode')).length,32);
  await k.press('Escape');
  await k.press('u');await page.waitForFunction(()=>readRide().auto);
  await page.waitForFunction(()=>readRide().trip>3);
  await k.press('q');assert.ok((await state()).auto);
  assert.equal(await page.innerText('#pilot'),'自動駕駛 U');
  await k.press('r');
  const lifting=await state();
  assert.ok(lifting.auto&&lifting.recovering&&lifting.assisted);
  await setHidden(true);
  await page.waitForFunction(()=>!readRide().recovering&&readRide().v>.5,null,{polling:100,timeout:20000});
  const resumed=await state();
  assert.ok(resumed.auto&&!resumed.neutral&&resumed.assisted&&resumed.elapsed>lifting.elapsed+6);
  assert.ok(resumed.trip>lifting.trip);assert.notDeepEqual(resumed.traffic,lifting.traffic);
  await setHidden(false);
  await page.waitForFunction(t=>readRide().elapsed>t,resumed.elapsed);
  assert.equal(await page.getAttribute('#pilot','aria-pressed'),'true');
  assert.doesNotMatch(await page.innerText('#course'),/自駕/);
  const beforeFall=await state();
  assert.deepEqual(await page.evaluate(()=>crashTest()),[true,true,true,false]);
  await page.waitForFunction(t=>readRide().auto&&readRide().trip>t+.4,beforeFall.trip,{timeout:12000});
  const recovered=await state();
  assert.ok(recovered.assisted&&recovered.rescues===beforeFall.rescues+1);
  assert.equal(await page.getAttribute('#pilot','aria-pressed'),'true');
  console.log('Passed window blur, explicit pause, background rescue and autopilot after a fall');
  await k.press('u');assert.ok(!(await state()).auto&&(await state()).assisted);
  await k.press('r');assert.ok((await state()).assisted&&!(await state()).auto);
  async function verifyFinish(id,assisted=false){
   const count=posted.length,cs=120042+id,clock='20:00.'+(42+id);
   const hit=await page.evaluate(()=>crossFinish());
   assert.deepEqual([hit.mode,hit.active,hit.modal,hit.once,hit.saving],['ride',true,true,true,!assisted]);
   assert.deepEqual([hit.check,hit.split,hit.elapsed,hit.clock],[[34,19,17,13][id],cs,cs/100,clock]);
   await page.waitForSelector('#modal .finishTime',{timeout:12000});
   const end=await page.evaluate(()=>finishAudit()),frames=end.frames;
   assert.deepEqual([end.mode,end.elapsed,end.metres,end.locked],['done',hit.elapsed,hit.metres,false]);
   assert.equal(await page.innerText('.finishTime strong'),clock);
   assert.ok(frames.length>=8&&frames.every(f=>f.time===hit.elapsed&&f.clock===clock));
   const peak=Math.max(...frames.map(f=>f.widen));
   assert.ok(peak>2.9&&frames.at(-1).widen===0&&Math.abs(frames.at(-1).spin-frames[0].spin)>.03);
   if(assisted){
    assert.equal(posted.length,count);assert.ok(!end.best);return
   }
   await page.waitForFunction(()=>document.querySelector('#rankResult').textContent.includes('已上榜'),null,{timeout:10000});
   assert.equal(posted.length,count+1);
   const run=posted.at(-1);
   const saved=db.prepare('SELECT score FROM runs WHERE ticket=?').get(run.ticket);
   assert.deepEqual([run.time,run.splits.at(-1),saved.score,end.best.time,end.lastPoint],Array(5).fill(cs));
   assert.deepEqual(run.splits,end.best.splits);
   assert.equal(end.best.metres,hit.metres);
   assert.equal(end.count,id?1:2);
   console.log('Finish',id,clock,'peak FOV increase',peak,'score and final trace sample',cs)
  }
  await verifyFinish(0,true);
  assert.match(await page.innerText('#rankResult'),/不列入排名/);
  assert.match(await page.innerText('#globePrize'),/新收藏/);
  await page.waitForFunction(()=>document.querySelector('#finishBest')?.innerText.includes('自動駕駛'));
  await page.click('#globePrize');
  assert.equal(await page.locator('#shelves .emptySocket').count(),15);
  assert.match(await page.innerText('#exhibit .noBest'),/累計完騎 1 次.*尚無個人最佳/);
  assert.equal(await page.locator('#shelves [aria-pressed=true] .plinth').count(),1);
  assert.equal(await page.locator('#useGlobe').count(),0);
  await k.press('Escape');
  await page.click('#finishRanks');await page.waitForSelector('#board .rankEmpty');
  await page.click('#close');await page.click('#return');
  await page.click('#start');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await startEngine();
  await k.press('q');await page.waitForFunction(()=>waitingRiders()>0&&bubbleAboveHelmet());
  assert.ok(!(await state()).assisted);
  const requests=await page.evaluate(()=>waitInLane());
  await page.waitForFunction(()=>{
   const bubble=document.getElementById('riderTalk');
   return !bubble.hidden&&bubble.classList.contains('requestDock')&&getComputedStyle(bubble).visibility==='visible'&&+bubble.style.opacity>.8
  },null,{timeout:12000});
  assert.equal(await page.innerText('#riderName'),'後方 · 柯P');
  assert.ok(requests.includes(await page.innerText('#riderWords')));
  console.log('Passed first-person stopped rider and request to make room');
  await verifyFinish(0);
  assert.match(await page.innerText('#globePrize'),/已收藏/);
  await page.waitForFunction(()=>document.querySelector('#finishBest')?.innerText.includes('首次個人最佳'));
  assert.equal(await page.innerText('#globePrize time'),'20:00.42');
  assert.match(await page.innerText('#finishBest'),/累計完騎 2 次/);
  await page.click('#globePrize');await page.click('#openPath');
  assert.equal(await page.innerText('#bestView .bestStats strong'),'20:00.42');
  await k.press('Escape');await k.press('Escape');
  await page.click('#finishRanks');
  await page.waitForSelector('#rankNear .mine',{timeout:10000});
  assert.equal(db.prepare('SELECT count(*) AS n FROM best').get().n,15);
  assert.equal(db.prepare('SELECT count(*) AS n FROM runs').get().n,1);
  assert.deepEqual(await page.locator('#board footer b').allTextContents(),['10','11','12']);
  assert.equal(await page.innerText('#board .mine b'),'11');
  assert.equal(await page.locator('#rankList .rankDay').count(),10);
  const dates=await page.locator('#rankNear .rankDay').allTextContents();
  assert.ok(dates.length===3&&dates.every(s=>/^\d{4}\/\d\d\/\d\d$/.test(s)));
  for(const [width,height] of [[1200,720],[390,760],[740,360]]){
   await page.setViewportSize({width,height});
   assert.ok(await page.evaluate(()=>{
    const f=document.querySelector('#board footer'),list=document.querySelector('.rankScroll');
    const y=f.getBoundingClientRect().bottom;list.scrollTop=list.scrollHeight;
    if(innerWidth===390&&list.scrollWidth>list.clientWidth)return false;
    const box=f.closest('.dialog').getBoundingClientRect();
    return Math.abs(box.top+box.bottom-innerHeight)<2&&Math.abs(box.left+box.right-innerWidth)<2&&Math.abs(y-box.bottom)<2&&f.getBoundingClientRect().bottom===y&&list.clientHeight>0
   }))
  }
  await page.setViewportSize({width:1200,height:720});
  await page.click('#close');await page.click('#return');
  console.log('Passed takeover, timed recovery, first-person fall, nickname, horn, result, top ten and pinned neighbours');
  for(const id of [1,2,3]){
   await page.click('#routeSelect');await page.click('[data-route="'+id+'"]');await page.click('#lockRoute');
   await page.click('#start');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
   await startEngine();
   if(id%2)await k.press('v');
   await verifyFinish(id);
   await page.click('#return')
  }
  await page.click('#routeSelect');await page.click('[data-route="4"]');await page.click('#lockRoute');
  await page.click('#start');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await startEngine();
  await k.down('Space');await k.press('ShiftLeft');await k.down('ArrowUp');await k.up('Space');await page.waitForFunction(()=>readRide().trip>2);
  await k.up('ArrowUp');await k.press('m');
  assert.deepEqual(await page.evaluate(()=>freeClock()),[0,null,true,true,true]);
  await k.press('Escape');assert.equal((await state()).mode,'ride');
  assert.equal((await state()).traffic.length,46);
  assert.deepEqual(await page.evaluate(()=>flightWallTest()),[true,true,true,true,true]);
  assert.deepEqual(await page.evaluate(()=>wallTest()),[true,true,true,0,true]);
  assert.deepEqual(await page.evaluate(()=>checkPosture()),[]);
  console.log('Passed cockpit batches, shadows and seated/standing and cornering rider geometry on all bikes');
  assert.deepEqual(errors,[]);
  console.log('Passed parking clearance, rescue, traffic, ride/flight walls, rider feet, map, input, sound and clock pause/resume')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
