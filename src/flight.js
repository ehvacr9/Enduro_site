
// 飛行與騎乘共用高度場。空中視角的地形與林冠在出發前固定，不隨相機距離移動。
const airCam=new T.PerspectiveCamera(59,1,.22,5250);
const flight={walls:[{age:Infinity,quiet:Infinity},{age:Infinity,quiet:Infinity}],lines:true,lookX:0,lookY:0,targetVel:V(),zoomAxis:V(),tiles:[],nearTiles:[],lastTile:V(),drag:new Map(),from:'garage',index:0,dirty:true,yaw:0,pitch:0,vel:V(),vYaw:0,vPitch:0,lift:0,home:null,top:false,labels:[],held:new Map()};
const flyCanvas=$('airLook');
// 在按 F 或點擊的同一個事件裡請求鎖定，不等候地形載入完成。
// 瀏覽器有時會自行攔下 Esc，故解除鎖定以 pointerlockchange 為準。
const airMouse={state:'free',serial:0};
function mouseMode(state){
 airMouse.state=state;
 const hint=$('mouseHint');
 hint.dataset.state=state;
 hint.querySelector('span').textContent={
  locked:'移動滑鼠轉向',free:'點一下場景鎖定滑鼠',pending:'正在鎖定滑鼠',window:'按住滑鼠左鍵拖曳轉向'
 }[state];
 hint.querySelector('b').hidden=state==='free';
 flyCanvas.style.cursor=state==='window'?'crosshair':'default';
}
function releaseAirMouse(){
 ++airMouse.serial;
 mouseMode('free');
 if(document.pointerLockElement===flyCanvas)document.exitPointerLock();
}
function requestAirMouse(){
 if(airMouse.state==='locked'||airMouse.state==='pending'||document.hidden)return;
 const seq=++airMouse.serial;
 mouseMode('pending');
 function fallback(){
  if(seq===airMouse.serial&&airMouse.state==='pending'&&document.pointerLockElement!==flyCanvas)mouseMode('window')
 }
 if(typeof flyCanvas.requestPointerLock!=='function'){fallback();return}
 try{
  const request=flyCanvas.requestPointerLock();
  if(request&&typeof request.catch==='function')request.catch(fallback)
 }catch{fallback()}
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===flyCanvas){
  if($('air').hidden||!['pending','locked','window'].includes(airMouse.state)){
   document.exitPointerLock();return
  }
  airMouse.first=true;mouseMode('locked')
 }else if(airMouse.state==='locked'){
  ++airMouse.serial;mouseMode('free');if(mode==='fly')stopFlightMotion()
 }
});
document.addEventListener('pointerlockerror',()=>{
 if(airMouse.state==='pending'&&document.pointerLockElement!==flyCanvas)mouseMode('window')
});
function turnFlight(dx,dy,gain){
 if((!dx&&!dy)||!Number.isFinite(dx+dy)||$('airAtlas').open||document.hidden)return;
 // 鎖定、拖曳及觸控共用同一個跳點過濾器。每幀只消化一批事件，不留轉向餘量。
 const n=hypot(dx,dy);
 if(n>max(200,min(innerWidth,innerHeight)*.39))return;
 const a=flight,step=gain*min(1,76/n);
 a.lookX+=dx*step;a.lookY+=dy*step;a.dirty=true
}
document.addEventListener('mousemove',e=>{
 if(mode!=='fly')return;
 const locked=airMouse.state==='locked'&&document.pointerLockElement===flyCanvas;
 if(!locked||document.hidden)return;
 // 指標鎖定與螢幕切換時，瀏覽器可能送出一次游標回中的位移。
 if(airMouse.first){airMouse.first=false;return}
 turnFlight(turnedScreen?e.movementY:e.movementX,turnedScreen?-e.movementX:e.movementY,.00265)
});
window.addEventListener('pagehide',releaseAirMouse);
function airFloor(x,z){
 return x<-2000&&garageRoutes[flight.index]?.coastal?getHeight(x,z):forestFloor(x,z)
}
function forestFloor(x,z){
 if(x>2000)return 0;
 const X=clamp(x,X0,X0+landWidth),Z=clamp(z,Z0,Z0+landDepth),r=hypot(X-x,Z-z);
 let k=smooth(0,230,r);
 return mix(getHeight(X,Z),-30+24*sin(x*.014)*cos(z*.01)+19*cos(z*.023+x*.008)+13*sin(z*.035-x*.033)+smooth(120,1120,r)*95,k)
}
// 騎乘範圍內直接沿用原始場景。只在外圈補足飛行可抵達的遠山和樹林。
function makeHills(){
 if(flight.land)return;
 const far=flight.land=group(world);far.visible=false;
 let source=722311;const rand=()=>((source=(1664525*source+1013904223)>>>0)/4294967296);
 // 固定林木座標，每區分開繪製樹冠與近處樹幹。
 const groves=new Map();flight.trunks=[];
 function crown(x,z,h,r){
  const key=floor(x/192)+','+floor(z/192);
  if(!groves.has(key))groves.set(key,[]);
  groves.get(key).push({x,z,y:forestFloor(x,z),h,r})
 }
 // 補上騎乘範圍以外的近郊疏林。
 for(let z=Z0-320;z<Z0+landDepth+320;z+=11)for(let x=X0-320;x<X0+landWidth+320;x+=11){
  const X=x+rand()*10,Z=z+rand()*10,d=max(X0-X,X-X0-landWidth,Z0-Z,Z-Z0-landDepth);
  if(d>0&&rand()>=smooth(72,310,d+36*sin(X*.037)+42*cos(Z*.027))*.98)crown(X,Z,7+rand()*9,4+rand()*4.4)
 }
 const canopy=new T.IcosahedronGeometry(1,0),trunks=new T.CylinderGeometry(.095,.19,1,4,1,true);
 const leaf=new T.MeshLambertMaterial({flatShading:true}),bark=new T.MeshLambertMaterial({color:0x615141});
 const dummy=new T.Object3D(),tone=C(0x6f963e);
 for(const trees of groves.values()){
  const cover=new T.InstancedMesh(canopy,leaf,trees.length),wood=new T.InstancedMesh(trunks,bark,trees.length);
  trees.forEach(({x,y,z,h,r},i)=>{
   dummy.position.set(x,y+h*.38-.46,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,h*.88,1);dummy.updateMatrix();wood.setMatrixAt(i,dummy.matrix);
   dummy.position.set(x,y+h*.75,z);dummy.rotation.set(.37*rand(),6.28*rand(),.48*rand());dummy.scale.set(r,h*(.31+.1*rand()),r*(.77+.35*rand()));dummy.updateMatrix();cover.setMatrixAt(i,dummy.matrix);
   const tint=sin(x*.047+z*.011)*.5+.5*cos(z*.031-x*.024);
   tone.setHSL(.208+.044*tint+.048*rand(),.26+rand()*.27,.227+.13*rand()+.032*tint,T.SRGBColorSpace);
   cover.setColorAt(i,tone)
  });
  cover.computeBoundingSphere();wood.computeBoundingSphere();far.add(cover,wood);flight.trunks.push(wood)
 }
 // 外圈遠山獨立鋪設，不與林道網格重疊。
 const hill=canvas(512,512),ctx=hill.getContext('2d');
 ctx.fillStyle='#536b3a';ctx.fillRect(0,0,512,512);
 for(let i=0;i<29000;i++){
  let x=rand()*512,y=rand()*512,r=(i<300?25:i<2800?6:1.2)*(.35+rand());
  ctx.fillStyle=['#8c9f5655','#48583265','#354e3577','#a3aa6066','#5a6d3177'][floor(rand()*5)];
  for(let u of x<r?[0,512]:x>512-r?[0,-512]:[0])for(let v of y<r?[0,512]:y>512-r?[0,-512]:[0]){
   ctx.beginPath();ctx.arc(x+u,y+v,r,0,TAU);ctx.fill()
  }
 }
 const edgeTex=new T.CanvasTexture(hill);edgeTex.colorSpace=T.SRGBColorSpace;edgeTex.wrapS=edgeTex.wrapT=T.RepeatWrapping;
 const positions=[],uv=[],color=[],indices=[];
 function vertex(x,z){
  const l=.74+.086*sin(x*.045+z*.019)+.06*cos(x*.063-z*.08)+rand()*.09+.045*sin(z*.025);
  positions.push(x,forestFloor(x,z),z);uv.push((x-X0)/256,(z-Z0)/256);
  color.push(l,l+.035,l-.028);
  return positions.length/3-1
 }
 // 從原圖的 2 m 邊緣向外逐圈放寬格距。每圈共用轉角，按兩邊的相對進度接三角形。
 let prev;
 for(let i=0;i<=72;i++){
  const d=min(i,30)*10+max(i-30,0)*49,spacing=i===0?2:i<3?6:i<9?10:i<=33?15:48;
  const left=X0-d,right=X0+landWidth+d,top=Z0-d,bottom=Z0+landDepth+d;
  const corners=[[left,top],[right,top],[right,bottom],[left,bottom]];
  const ring=corners.map(([x,z],k)=>{
   const [u,v]=corners[(k+1)%4],n=Math.ceil((abs(u-x)+abs(v-z))/spacing);
   const line=[];
   for(let j=0;j<n;j++)line.push(vertex(mix(x,u,j/n),mix(z,v,j/n)));
   return line
  });
  const ends=ring.map(line=>line[0]);
  for(let k=0;k<4;k++){
   const b=ring[k];b.push(ends[(k+1)%4]);
   if(!prev)continue;
   const a=prev[k],m=a.length-1,n=b.length-1;
   let u=0,v=0;
   while(u<m||v<n){
    if(v===n||u<m&&(u+1)*n<=(v+1)*m){indices.push(a[u],a[u+1],b[v]);u++}
    else{indices.push(a[u],b[v+1],b[v]);v++}
   }
  }
  prev=ring
 }
 let geo=geoData(positions,color,uv,true);geo.setIndex(indices);geo.computeVertexNormals();
 flight.hills=new T.Mesh(geo,new T.MeshLambertMaterial({map:edgeTex,vertexColors:true,side:T.DoubleSide}));
 far.add(flight.hills);
 far.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
}
// Riding is paused while scouting. Capture the player's distant silhouette
// once with their actual palette, pose and wheel position. The original
// frozen bike (and all its materials) comes back before a close pass.
let parkedSilhouette;
function parkForFlight(){
 if(flight.from!=='ride'||!publicRoom.active||!model.root.visible||p.fall||p.backTime||p.recovery)return;
 const rig=parkedSilhouette??=makeTrailRider(0xe94720,0x243340);
 rig.pose({remote:true,range:Infinity,point:{heading:p.heading},bearing:0,x:p.x,z:p.z,
  bike:bikes[selected],person:['','',1,1],wheel:p.spin,speed:p.v,lean:p.lean,stand:p.stand,
  kit:unpackOutfit(wardrobe.outfit()),weight:p.weight,foot:p.leg,yaw:p.steer,lift:p.lift,
  bump:0,nod:0,rough:0,pedal:0,brake:p.braking},1);
 rig.root.position.copy(model.root.position);
 rig.contacts[0].visible=false;
 rig.root.updateMatrixWorld(true);
 flight.parked=model.root
}
function parkedDetail(eye){
 const bike=flight.parked;
 if(!bike)return;
 const distant=eye&&bike.position.distanceToSquared(eye)>(bike.visible?30:24)**2;
 parkedSilhouette.root.visible=!!distant;bike.visible=!distant;
 if(!eye)flight.parked=null
}
function setAirScene(active){
 // 飛行時不沿著鏡頭到玩家之間的連線挖空樹冠、草葉和圍牆。
 chaseCut.value=!active;
 flight.land.visible=active&&!garageRoutes[flight.index]?.coastal&&!garageRoutes[flight.index]?.lesson;lastCull.x=Infinity;
 if(!active){
  parkedDetail(null);
  restoreFlightDetail();
  return
 }
 // 還原被騎乘鏡頭剔除的樹冠、草叢、落葉、路緣與地標，地形固定為原始索引。
 kidsHill.overhead();
 for(const {node} of cells.values()){
  node.visible=true;
  for(const m of node.children){
   m.visible=true;
   if(m.userData.fullIndex&&m.geometry.index!==m.userData.fullIndex)m.geometry.setIndex(m.userData.fullIndex)
  }
 }
 for(const o of sections)o.visible=true
}
// 中距離的碎石和草葉仍沿用原頂點，只篩掉面積小又短的三角形。
function prepareAirDetails(){
 const small=[];
 for(const m of chunks){
  if(m.material!==brushMaterial&&!m.userData.bed)continue;
  const full=m.geometry.index;
  if(!full)continue;
  const faces=full.array,xyz=m.geometry.attributes.position.array,keep=[];
  for(let j=0;j<faces.length;j+=3){
   const a=faces[j]*3,b=faces[j+1]*3,c=faces[j+2]*3;
   const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2];
   const u=xyz[c]-xyz[a],v=xyz[c+1]-xyz[a+1],w=xyz[c+2]-xyz[a+2];
   if(max(x*x+y*y+z*z,u*u+v*v+w*w,(x-u)**2+(y-v)**2+(z-w)**2)<.64&&
      (y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2<.01)continue;
   keep.push(faces[j],faces[j+1],faces[j+2])
  }
  if(keep.length>=faces.length*.9)continue;
  const far=new T.BufferAttribute(new faces.constructor(keep),1);
  small.push({geo:m.geometry,full,far})
 }
 flight.details=small
}
async function prepareFlight(){
 await paintLoading(87,'建立外圍山景');
 makeHills();
 flight.tiles=chunks.filter(m=>m.userData.fullIndex);
 prepareAirDetails();
 prepareAirBlocks();packFoliage();
}
// 飛行用的幾何仍保留在記憶體。只在第一次開啟飛行時上傳整座山，
// 不讓後續起點材質的編譯排在三次全圖繪製後面。
let airUploaded=false;
renderer.domElement.addEventListener('webglcontextrestored',()=>{airUploaded=false});
async function uploadFlightTerrain(){
 // 手機由騎乘與飛行各自的鏡頭挑選可見區塊，不在起點一次上傳整座林道。
 if(handheld||airUploaded)return;
 await paintLoading(88,'預載飛行地景');
 // 在載入畫面下先畫一張涵蓋全圖的小圖，連同區塊頂點、貼圖及車模一起送至 GPU。
 const viewport=renderer.getViewport(new T.Vector4()),shadow=renderer.shadowMap;
 const {enabled,type,needsUpdate}=shadow;
 const warm=airCam.clone();warm.aspect=1;warm.updateProjectionMatrix();
 warm.position.set(X0+landWidth/2,3000,Z0+landDepth/2);warm.rotation.x=-PI/2;
 try{
  setAirScene(true);renderer.shadowMap.enabled=false;
  // Full rooms also need 19 bikes, close garments and the flight atlas.
  // Keep the complete CPU scene but upload detailed terrain around spawn first.
  // setAirScene(false) restores every cell before normal view culling takes over.
  if(publicRoom.active){
   const start=launchPoint();
   for(const {node,x,z,r} of cells.values())node.visible=(x-start.x)**2+(z-start.z)**2<(240+r)**2
  }
  renderer.setViewport(0,0,8,8);
  await renderer.compileAsync(world,warm);
  renderer.render(world,warm);
  // 遠林、稀疏地面和兩組地形索引在第一次飛行前就送至 GPU。
  for(const block of flight.blocks)useAirBlock(block,true);
  for(const {geo,far} of flight.details)geo.setIndex(far);
  for(const m of flight.tiles)m.geometry.setIndex(farIndex);
  renderer.render(world,warm);
  for(const b of flight.blocks)if(b.woods)b.view.geometry=flight.highCrown;
  // 地形索引由所有密集地塊共用。順便預熱從車庫直接低飛時需要的陰影材質。
  flight.tiles[0].geometry.setIndex(distantIndex);
  shadow.enabled=shadow.needsUpdate=true;shadow.type=T.PCFSoftShadowMap;
  await renderer.compileAsync(world,warm);
  // 起點空地不一定有雙面樹冠投影。把既有的陰影預繪對準林地，避免上路才連結深度材質。
  const sun=worldSun.position.clone(),target=worldSun.target.position.clone();
  const woods=chunks.find(m=>m.material===canopyMaterial&&m.castShadow),visible=woods?.visible;
  try{
   if(woods){
    woods.visible=true;
    worldSun.target.position.copy(tileBounds(woods.geometry).center);
    worldSun.position.copy(worldSun.target.position).add(sunOffset)
   }
   renderer.render(world,warm)
  }finally{
   if(woods)woods.visible=visible;
   worldSun.position.copy(sun);worldSun.target.position.copy(target)
  }
  airUploaded=true
 }finally{
  renderer.setViewport(viewport);Object.assign(shadow,{enabled,type,needsUpdate});
  setAirScene(false)
 }
}
function flightSpots(q,kind){
 const a=flight;
 let aspect=innerWidth/max(innerHeight,1),portrait=aspect<1.04;
 let z=kind==='world'?(portrait?clamp(820/aspect,1100,1540):clamp(1180/aspect,750,1100)):kind==='wide'?245:kind==='rider'?45:kind==='cp'?47:95;
 const yaw=kind==='world'?(portrait?0:1.43):kind==='rider'?p.heading:kind==='cp'?q.heading:0;
 const pitch=kind==='world'?(portrait?1.26:.98):kind==='wide'?1.06:.85;
 const dist=z/Math.tan(pitch);
 return {x:q.x-sin(yaw)*dist,y:airFloor(q.x,q.z)+z,z:q.z+cos(yaw)*dist,yaw,pitch,focus:q}
}
function placeFlight(spot){
 stopFlightMotion();
 const a=flight;a.yaw=spot.yaw;a.pitch=spot.pitch;a.top=false;
 const v=airCam.position.set(spot.x,spot.y,spot.z);
 for(const edge of a.walls)edge.age=edge.quiet=Infinity;
 hideBoundary();clipFlight(0);
 // 全圖或跳點時鏡頭可能原在界外，退到界內後仍朝向原地標。
 if(spot.focus&&(v.x!==spot.x||v.z!==spot.z)){
  const q=spot.focus,dx=q.x-v.x,dz=q.z-v.z;
  a.yaw=atan2(dx,-dz);a.pitch=atan2(v.y-airFloor(q.x,q.z),hypot(dx,dz))
 }
 $('airTop').setAttribute('aria-pressed','false');a.dirty=true
}
const flightBounds={left:rideBounds.left-400,right:rideBounds.right+400,top:rideBounds.top-400,bottom:rideBounds.bottom+400};
function flightLimits(){return garageRoutes[flight.index]?.coastal?coastMap.bounds:garageRoutes[flight.index]?.lesson?academy.bounds:flightBounds}
function clipFlight(h){
 const v=airCam.position,a=flight,pad=1.45;
 const x=clamp(v.x,flightLimits().left+pad,flightLimits().right-pad);
 const z=clamp(v.z,flightLimits().top+pad,flightLimits().bottom-pad);
 const dx=v.x-x,dz=v.z-z;
 v.set(x,clamp(v.y,airFloor(x,z)+1.85,1650),z);
 if(!h)return;
 for(const edge of a.walls){edge.quiet+=h;edge.age+=h}
 if(dx){
  edgeContact(a.walls[0],x+Math.sign(dx)*pad,z,abs(dx)/h,v.y);
  if(a.vel.x*dx>0)a.vel.x=0
 }
 if(dz){
  edgeContact(a.walls[1],x,z+Math.sign(dz)*pad,abs(dz)/h,v.y);
  if(a.vel.z*dz>0)a.vel.z=0
 }
}
// 俯視或背向牆面時仍看到撞擊方位。與立面共用碰撞時鐘，不改動暫停中的騎乘狀態。
function airImpact(g,w,h){
 const a=flight;
 for(let i=0;i<2;i++){
  const e=a.walls[i];if(e.quiet>=1.12)continue;
  const normal=i?(abs(e.z-flightLimits().top)<.01?0:PI):(abs(e.x-flightLimits().left)<.01?-PI/2:PI/2);
  const d=normal-a.yaw;
  const r=clamp(min(w,h)*.14,46,115);
  g.save();g.translate(w/2,h/2);g.globalAlpha=1-smooth(.32,1.12,e.quiet);
  g.strokeStyle='#ffab56';g.lineWidth=3;g.beginPath();
  g.arc(0,0,r,d-PI/2-.5,d-PI/2+.5);g.stroke();
  if(e.age<.61){
   g.globalAlpha*=1-e.age/.61;g.lineWidth=6;g.beginPath();
   g.arc(0,0,r*(1+.7*e.age),d-PI/2-.62,d-PI/2+.62);g.stroke()
  }
  g.restore()
 }
}
function sizeFlight(){
 airCam.aspect=innerWidth/max(1,innerHeight);airCam.updateProjectionMatrix();
 flight.dirty=true;flight.nextInfo=0;flight.lastTile.x=Infinity;
 const busy=publicRoom.active&&flight.beacons.length>=12;
 flight.scale=busy||frameRate.fast?min(rideScale,quality.scale-.08):quality.scale;flight.spent=flight.frames=flight.stable=0;
 flight.overlayDpr=busy?1.5:2;
 setRideViewport(true,flight.scale);
 if($('airAtlas').open)restoreAirChart()
}

// 池水、車模與燈光要等選定天氣和出發配置後才就緒。這時才有完整的螢幕著色器組合。
// 低空陰影和中空無陰影的版本都先編譯，避免第一次旋轉或升降時同步連結。
async function warmLighting(){
 const shadow=renderer.shadowMap,enabled=shadow.enabled;
 try{
  for(const cast of [true,false]){
   shadow.enabled=cast;
   await renderer.compileAsync(world,airCam)
  }
  await readyRoomPrograms()
 }finally{shadow.enabled=enabled}
}
function restoreFlightPractice(){
 if(!practiceMarkers||!garageRoutes[flight.index]?.lesson)return;
 if(flight.from==='ride')showPracticeMarkers(check);
 else practiceMarkers.visible=false
}
async function enterFlight(withMouse=true){
 if(mode==="ride"&&plan.corridor){openAtlas();fitAtlas();return}
 if(!['plan','ride','garage'].includes(mode)||!$('modal').hidden)return;
 if(mode!=='ride')rideDisplay.start();
 const a=flight;a.from=mode;a.index=mode==='plan'?scout.index:forestGuide.active?trails.indexOf(forestGuide.active):garageRouteIndex();
 a.restoreMap=atlasState.open;a.point=null;cancelPlanInput();settlePlanTurn();closeAtlas();leaveGaragePreview();clearKeys();spin=0;mouse=null;
 plume.clear();hideBoundary();mode='loading';soundSet();startLoading(true);
 try{
  $('air').classList.toggle('inRoom',publicRoom.active);
  // Keep the frequently cleared 2D glow paths off the WebGL command queue.
  // The context attributes must be chosen before the first surveyCanvas call.
  flyCanvas.getContext('2d',{willReadFrequently:true});
  $('air').hidden=false;
  if(withMouse&&!touchRide)requestAirMouse();else mouseMode('free');
  await prepare();
  if(!garageRoutes[a.index].coastal&&!garageRoutes[a.index].lesson)await uploadFlightTerrain();
  if(a.from!=='ride')changeSky();
  const r=garageRoutes[a.index];surveyPaths(r);coastMap.show(r.coastal);
  if(r.lesson)showPracticeMarkers(null,a.from!=='ride');
  const peerKey=$('beaconKey').lastElementChild;
  peerKey.hidden=!!r.lesson&&!publicRoom.active;
  peerKey.textContent=publicRoom.active?'◆ 線上車友':'◆ 虛擬騎士';
  a.beacons=a.from==='ride'?(publicRoom.active?publicRoom.actors:trailTraffic.riders):r.lesson?[]:trailTraffic.lineup(r);
  a.initial= a.from==='ride'?flightSpots(p,'rider'):
    a.from==='garage'&&r.coastal?flightSpots(r.spawn,'cp'):
    a.from==='garage'&&r.lesson?flightSpots(r.nodes[0],'cp'):
    a.from==='plan'&&(!scout.full||r.lesson||r.coastal)?
     flightSpots(scout.target||scout,scout.target?.heading!=null?'cp':scout.scale<.8?'wide':'point'):
     flightSpots(innerWidth<innerHeight*1.04?{x:-150,z:730}:{x:-216,z:665},'world');
  a.initialPoint=a.from==='plan'&&scout.target?{...scout.target,y:scout.target.y??airFloor(scout.target.x,scout.target.z),name:scout.target.name||'俯瞰位置'}:null;
  a.saved={sky:sky.scale.x,fog:world.fog.density,shadow:renderer.shadowMap.enabled,shadowAuto:renderer.shadowMap.autoUpdate,shadowType:renderer.shadowMap.type,
   show:sky.children.map(c=>c.visible),guide:guideGroup.visible,trace:wetTrace.visible,rain:streams.visible,
   sun:worldSun.position.clone(),target:worldSun.target.position.clone(),mirror:reflectFactor.value,code:firstView};
  if(a.from==='ride'&&firstView){firstView=false;camReset=true;view(.01)}
  setAirScene(true);
  trailTraffic.update(airCam.position,a.beacons);
  if(a.beacons.length)trafficDetails??=riderDetails(trailTraffic.pool);
  renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
  streams.visible=false;
  wetTrace.visible=a.from==='ride'&&a.saved.trace;reflectFactor.value=0;
  sky.scale.setScalar(21);for(let obj of sky.children)obj.visible=false;
  worldSun.target.position.set(0,0,0);worldSun.position.copy(sunOffset);
  await paintLoading(96,'準備高空地景');
  if(!r.lesson&&!r.coastal)await aerial.prepare();
  parkForFlight();
  await paintLoading(98,'預備近地光影');
  const release=publicRoom.active?warmRoomModels():null;
  try{await warmLighting()}finally{release?.()}
  checkDrawingContext();
  world.updateMatrixWorld(true);
  for(let id of ['menu','hud','back','planner'])$(id).hidden=true;
  $('airRoute').textContent=r.short+(a.from==='ride'?'　·　已暫停':'　·　'+kmText(r));
  $('airBack').querySelector('span').textContent=a.from==='ride'?'返回騎乘':a.from==='plan'?'返回選路':'返回車庫';
  fillSpots('airSpot',r,'飛往地標');$('airReset').title=a.from==='ride'?'回到車輛 (R)':'初始飛行位置 (R)';
  a.lines=true;$('airLines').setAttribute('aria-pressed',true);
  mode='fly';a.preview=a.index;forestGuide.render();if(publicRoom.active)soundSet();resize();sizeFlight();airHome();last=performance.now();a.lastDraw=0;flyFrame(0,last);
  $('airHelp').hidden=!touchRide;
  if(touchRide)$('airBack').setAttribute('aria-label',$('airBack').querySelector('span').textContent);
  setLoading(100,'飛行視角就緒');$('loader').hidden=true
 }catch(err){
  restoreFlightPractice();
  parkedDetail(null);
  if(a.from!=='ride')rideDisplay.park();
  // 在載入階段丟失 context 時，不可回到看不見路面的騎乘狀態。
  if(renderer.getContext().isContextLost()){
   mode='loading';releaseAirMouse();publicRoom.leave();soundSet();
   loadFailed('飛行視角載入失敗',err);return
  }
  console.error(err);$('loader').hidden=true;
  if(mode==='fly')leaveFlight();else{releaseAirMouse();$('air').hidden=true;mode=a.from;soundSet()}
  if(mode==='ride')tell('飛行視角載入失敗，請返回主畫面重試');
  else{if(mode==='plan')leavePlan();showBox('無法開啟飛行視角','<p>請重新整理網頁，再試一次。</p>','返回',hideBox)}
 }
}
function stopFlightMotion(){
 flightStick.release();airMapTap=null;
 flight.vel.set(0,0,0);flight.lookX=flight.lookY=flight.lift=flight.vYaw=flight.vPitch=0;flight.held.clear();flight.drag.clear();clearKeys();
 for(let e of document.querySelectorAll('[data-fly]'))e.classList.remove('down')
}
function leaveFlight(){
 if(mode!=='fly')return;
 restoreFlightPractice();
 if(flight.from!=='ride')rideDisplay.park();
 releaseAirMouse();stopFlightMotion();$('airHelp').hidden=true;hideBoundary();
 const a=flight,r=a.saved;
 if(a.from!=='ride')coastMap.show(false);
 setAirScene(false);airCam.far=5250;airCam.updateProjectionMatrix();sky.scale.setScalar(r.sky);sky.children.forEach((c,i)=>c.visible=r.show[i]);
 world.fog.density=r.fog;worldSun.position.copy(r.sun);worldSun.target.position.copy(r.target);
 renderer.shadowMap.enabled=r.shadow;renderer.shadowMap.autoUpdate=r.shadowAuto;renderer.shadowMap.type=r.shadowType;
 guideGroup.visible=r.guide;wetTrace.visible=r.trace;streams.visible=r.rain;reflectFactor.value=r.mirror;
 $('air').hidden=true;mode=a.from;firstView=r.code;lastChoice=-1;
 if(mode==='ride'){
  setRideViewport(true);
  if(publicRoom.active)publicRoom.frame(performance.now());else trailTraffic.update()
 }else trailTraffic.clear();
 a.beacons=[];
 if(mode==='ride'){
  $('hud').hidden=false;camReset=true;hudTimer=0;view(.01);hud(0);showBoundary();
  if(a.restoreMap)openAtlas()
 }else if(mode==='plan'){
  $('planner').hidden=false;if(scout.index!==a.index)selectPlan(a.index,false);else resizePlan()
 }else{$('menu').hidden=$('back').hidden=false;resize()}
 soundSet();last=performance.now()
}
// 空中資訊圖層。標示沿實際三維節點投影，畫面後方及地平線以外的點不繪製。
// Retain the projected strokes, never the screen position of a rider.
// Reuse storage while the camera turns; keep the compass and beacons at RAF rate.
const beaconLines=new Float32Array(49*4),overlayPoint=V(),overlayClip=new T.Matrix4();
const beaconPoint=V(),badgeSlots=new Float32Array(56*3),badgeOffsets=[-29,32,-52,0,0,58,-75];
const badgeTextWidth=new Map();
function airOverlay(time){
 const a=flight,cam=airCam,r=garageRoutes[a.index],v=cam.position,w=innerWidth,h=innerHeight;
 const g=surveyCanvas(flyCanvas,w,h,a.overlayDpr),height=v.y-airFloor(v.x,v.z);
 const vector=overlayPoint,mat=overlayClip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 const reach=max(365,height*5+90);
 function inView(q,dy){
  if(abs(v.x-q.x)+abs(v.z-q.z)>reach)return false;
  vector.set(q.x,q.y+dy,q.z).applyMatrix4(mat);
  return vector.z<1&&vector.z>=0&&abs(vector.x)<=1.28&&abs(vector.y)<=1.3
 }
 function project(q,dy=0){
  if(!inView(q,dy))return null;
  return [(.5+.5*vector.x)*w,(.5-.5*vector.y)*h]
 }
 function trace(nodes,inc){
  let on=false;
  for(let i=0;i<nodes.length;i+=inc){
   if(!inView(nodes[i],.25)){on=false;continue}
   const x=(.5+.5*vector.x)*w,y=(.5-.5*vector.y)*h;
   if(on)g.lineTo(x,y);else g.moveTo(x,y);
   on=true
  }
 }
 let used=0;
 function overlap(x,y,u){
  for(let i=0;i<used;i+=3){
   if(abs(badgeSlots[i]-x)<u+badgeSlots[i+2]+6&&abs(badgeSlots[i+1]-y)<26)return true
  }
  return false
 }
 function badge(q,text,c='#f1ffe7',preferred=0,force=false){
  const b=project(q,.65);if(!b)return;
  const [x,y]=b;g.font='bold '+(w<660?11:13)+'px "Microsoft JhengHei"';
  if(x<0||x>w||y<0||y>h)return;
  const key=(w<660?11:13)+text;
  let u=badgeTextWidth.get(key);
  if(u===undefined){
   if(badgeTextWidth.size>=200)badgeTextWidth.clear();
   u=g.measureText(text).width*.5+9;badgeTextWidth.set(key,u)
  }
  for(let i=0;i<badgeOffsets.length;i++){
   const sy=badgeOffsets[i],sx=i===2?0:i===3?u+15:i===4?-u-15:preferred;
   const X=clamp(x+sx,u+8,w-u-8),Y=clamp(y+sy,80,h-62);
   if(!force&&((X<223&&Y<146)||(X<220&&Y>h-260)||abs(X-w*.5)<140&&Y<88||overlap(X,Y,u)))continue;
   badgeSlots[used++]=X;badgeSlots[used++]=Y;badgeSlots[used++]=u;
   g.strokeStyle=c;g.lineWidth=1.15;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
   g.fillStyle=c;g.beginPath();g.arc(x,y,3.5,0,TAU);g.fill();
   g.fillStyle='#081c1fe6';g.beginPath();g.roundRect(X-u,Y-11.5,u*2,23,5);g.fill();
   g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(text,X,Y);break
  }
 }
 if(a.lines){
  g.save();g.lineCap=g.lineJoin='round';
  g.globalAlpha=.32+.68*smooth(7,54,height);
  if(r.free){
   g.beginPath();for(let line of r.lines||tracks.map(t=>t.list))trace(line,height>240?12:5);
   g.lineWidth=2;g.strokeStyle='#76ffd0cc';g.stroke()
  }else{
   g.beginPath();trace(r.nodes,height>380?4:height>105?2:1);
   g.strokeStyle='#0a2826ba';g.lineWidth=6;g.stroke();g.strokeStyle='#57ffcd';g.lineWidth=3.25;g.stroke();
   for(let i=0;i<r.targets.length-1;i++){
    let b=project(r.targets[i],.32);if(!b)continue;
    g.beginPath();g.arc(...b,3.7,0,TAU);g.fillStyle='#fff4ca';g.fill();g.lineWidth=1.6;g.strokeStyle='#142b26';g.stroke()
   }
  }
  g.restore();
  if(a.point)badge(a.point,a.point.name,'#ffcc77',0,true);
  if(height>12){
   badge(r.coastal?r.spawn:r.lesson?r.nodes[0]:at(launchS),'起點','#75ffce',-47);if(!r.free)badge(r.lesson?r.nodes.at(-1):at(finish),'終點','#ffbf71',48);
   for(const q of service.stations(r))badge(q,'補給 · '+q.name,'#ffca72',44);
   if(!r.lesson)for(let q of r.spots||landSigns.slice(0,height>310?12:50))if(hypot(q.x-v.x,q.z-v.z)<max(126,height*2.8)&&!a.point?.name?.includes(q.name))badge(q,q.name)
  }
 }
 // 信標投影與路線圖分開。垂直俯視時保留底部光環，避免光柱縮成一個點。
 let strokes=0;
 function beacon(vehicle,mine){
  const {x,z}=vehicle;
  // 接近時把信標底端抬到安全帽上方，保留騎士輪廓。
  const distance=hypot(x-v.x,z-v.z,height);
  const near=!mine&&vehicle.rig?1-smooth(7,21,distance):0;
  const q=beaconPoint.set(x,(vehicle.floorY??getHeight(x,z))+.65+near*1.24,z);
  if(!inView(q,0))return;
  const bx=(.5+.5*vector.x)*w,by=(.5-.5*vector.y)*h;
  const dy=clamp(distance*.14,3.8,93),tip=inView(q,dy)||inView(q,dy*.38);
  const tx=tip?(.5+.5*vector.x)*w:bx,ty=tip?(.5-.5*vector.y)*h:by;
  if(!mine&&publicRoom.active){
   beaconLines[strokes++]=bx;beaconLines[strokes++]=by;
   beaconLines[strokes++]=tx;beaconLines[strokes++]=ty;return
  }
  const base=[bx,by],top=[tx,ty];
  const color=mine?'#ff964b':'#58e9ff',radius=mine?6:3.8;
  g.save();g.lineCap='round';
  for(const [size,alpha] of [[radius*3,.12],[radius*1.6,.32],[radius*.72,.95],[1.25,1]]){
   g.strokeStyle=size===1.25?'#ffffff':color;
   g.globalAlpha=alpha;g.lineWidth=size;
   g.beginPath();g.moveTo(...base);g.lineTo(...top);g.stroke()
  }
  g.lineWidth=2;g.strokeStyle=color;g.fillStyle='#0a222bd9';
  g.beginPath();g.arc(...base,radius,0,TAU);g.fill();g.stroke();
  g.translate(...top);g.rotate(PI/4);g.fillStyle=color;
  g.fillRect(-radius*.6,-radius*.6,radius*1.2,radius*1.2);g.restore();
  if(mine)badge(q,'我的車','#ffbd8b',-43,true)
 }
 for(const rider of a.beacons)beacon(rider,false);
 // One path per glow layer. Overlapping beacons stay legible above a crowded entrance.
 if(strokes){
  g.save();g.lineCap='round';g.strokeStyle=g.fillStyle='#58e9ff';
  g.beginPath();
  for(let i=0;i<strokes;i+=4){
   g.moveTo(beaconLines[i],beaconLines[i+1]);g.lineTo(beaconLines[i+2],beaconLines[i+3])
  }
  for(const [width,alpha] of [[11.4,.12],[6,.32],[2.7,.95],[1.25,1]]){
   if(width===1.25)g.strokeStyle='#ffffff';
   g.lineWidth=width;g.globalAlpha=alpha;g.stroke()
  }
  g.beginPath();
  for(let i=0;i<strokes;i+=4){
   const x=beaconLines[i],y=beaconLines[i+1];g.moveTo(x+3.8,y);g.arc(x,y,3.8,0,TAU)
  }
  g.lineWidth=2;g.strokeStyle='#58e9ff';g.stroke();
  g.beginPath();
  for(let i=2;i<strokes;i+=4){
   const u=beaconLines[i],v=beaconLines[i+1];
   g.moveTo(u,v-3.2);g.lineTo(u+3.2,v);g.lineTo(u,v+3.2);g.lineTo(u-3.2,v);g.closePath()
  }
  g.fill();g.restore()
 }
 beacon(a.from==='ride'?p:garageRoutes[a.index].coastal?garageRoutes[a.index].spawn:garageRoutes[a.index].lesson?lessonRoute.nodes[0]:launchPoint(),true);
 airImpact(g,w,h);
 const dir=(round(a.yaw*180/PI)%360+360)%360;
 const compact=touchRide||w<730;
 g.save();g.translate(w*.5,touchRide?(w<750?78:32):w<730?82:44);
 let width=compact?102:242;
 g.fillStyle='#0f2124cc';g.beginPath();g.roundRect(-width/2,-16,width,32,7);g.fill();
 g.font='bold 14px Consolas, "Microsoft JhengHei"';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff9eb';
 g.fillText(['北','東北','東','東南','南','西南','西','西北'][round(dir/45)%8]+' '+String(dir).padStart(3,'0')+'°',0,.5);
 if(width>180)for(let d=0;d<360;d+=5){
  let x=delta(d*PI/180-a.yaw)*126;if(abs(x)<47||abs(x)>width/2-9)continue;
  g.fillStyle=d===0?'#ff8759':'#dce6e1';if(d%45===0)g.fillText(['N','NE','E','SE','S','SW','W','NW'][d/45],x,0);else g.fillRect(x,-3,1.35,d%15?5:10)
 }
 g.restore();
 g.lineWidth=1.4;g.strokeStyle='#081d21c9';g.fillStyle='#ffffffee';g.beginPath();g.arc(w/2,h/2,2.65,0,TAU);g.fill();g.stroke();
 // 光柱與羅盤跟隨每一幀。縮圖與地名在連續移動時另行更新。
 if(publicRoom.active&&a.beacons.length>=8){
  // Offset the minimap upload from shadows and reflections, without starving it.
  if(time<a.nextInfo||time<a.nextInfo+48&&(shadowStamp===time||waterStamp===time))return
 }
 a.nextInfo=time+66;
 drawAirMap();
 const origin=lookPoint(),q=nearest(origin.x,origin.z,true);
 hudText('airPlace',a.point&&hypot(a.point.x-origin.x,a.point.z-origin.z)<8?a.point.name:q.dist<10.4?fieldName(q.s):r.coastal?'林口海岸':'龜山丘陵');
 hudText('airHigh','離地 '+round(height)+' m　海拔 '+round(v.y+(r.coastal?0:247))+' m')
}
// 飛行地圖以相機為準，車庫與行前地圖也可使用，不借用騎乘中的定位或進度。
const airChart={x:0,z:0,zoom:1,pan:null,base:canvas(1,1),views:new Map()};
function airMapScale(w,h,pad){
 if(garageRoutes[flight.index]?.coastal)return min((w-pad)/390,(h-pad)/350);
 if(garageRoutes[flight.index]?.lesson)return min((w-pad)/600,(h-pad)/450);
 return min((w-pad)/landWidth,(h-pad)/landDepth)
}
function drawAirMap(big=false){
 const u=airChart,a=flight,r=garageRoutes[a.index],v=airCam.position;
 const c=$(big?'airChart':'airMini'),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 const g=surveyCanvas(c,w,h),pad=big?48:12;
 const s=airMapScale(w,h,pad)*(big?u.zoom:1);
 const f=mapFrame(w,h,big?u.x:r.coastal?-4000:r.lesson?3275:X0+landWidth/2,big?u.z:r.coastal?-48:r.lesson?200:Z0+landDepth/2,s,0);
 if(big)u.frame=f;else a.miniFrame=f;
 // 小圖地形和道路只在切換路線或調整畫布尺寸後重畫。
 if(big||u.route!==r||u.base.width!==c.width||u.base.height!==c.height||u.w!==w||u.h!==h){
  const m=big?g:surveyCanvas(u.base,w,h);
  m.fillStyle='#102528';m.fillRect(0,0,w,h);
  m.save();f.apply(m);if(r.coastal)r.relief(m);else m.drawImage(topoTile(),X0,Z0,landWidth,landDepth);
  m.lineJoin=m.lineCap='round';
  m.strokeStyle=r.free?'#71edce':'#adc9b685';m.lineWidth=(big?2.4:1.45)/s;m.stroke(r.roads||scout.roads);
  if(!r.free)geoStroke(m,r.previewInk,s,'#102525',big?4:2,'#5dffce',2);
  m.restore();
  if(!big){u.route=r;u.w=w;u.h=h}
 }
 if(!big)g.drawImage(u.base,0,0,w,h);
 function dot(q,rad,tint){
  const [x,y]=f.xy(q);
  g.beginPath();g.arc(x,y,rad,0,TAU);g.fillStyle=tint;g.fill();g.lineWidth=1.5;g.strokeStyle='#102225';g.stroke()
 }
 if(big){
  if(!r.free)for(const q of r.targets)dot(q,4,'#ffefb8');
  if(publicRoom.active){
   const [x,y]=f.xy(p),[cx,cy]=f.xy(v);
   publicRoom.chart(g,f.xy,w,h,[[x-9,y-9,x+9,y+9],[cx-15,cy-15,cx+15,cy+15],[0,h-43,150,h],[0,0,36,38]]);
   u.network=publicRoom.version;u.lastDraw=performance.now()
  }else for(const rider of a.beacons)dot(rider,3.3,'#7acaff')
 }
 dot(a.from==='ride'?p:r.coastal?r.spawn:r.lesson?r.nodes[0]:launchPoint(),big?6:3.5,'#fff');
 const [cx,cy]=f.xy(v),height=v.y-airFloor(v.x,v.z);
 g.save();g.translate(clamp(cx,9,w-9),clamp(cy,9,h-9));g.rotate(a.yaw);
 g.fillStyle='#ffb26355';g.beginPath();g.moveTo(0,0);g.arc(0,0,clamp(height*s*.71+18,22,big?180:95),-2.24,-.9);g.closePath();g.fill();
 if(big)g.scale(1.55,1.55);
 g.beginPath();g.moveTo(0,-9);g.lineTo(6,6);g.lineTo(0,4);g.lineTo(-6,6);g.closePath();g.strokeStyle='#161e1c';g.lineWidth=3;g.stroke();g.fillStyle='#ff9a55';g.fill();g.restore();
 g.fillStyle='#efffea';g.font=big?'bold 15px Arial':'bold 11px Arial';g.fillText('N',big?15:7,big?26:15);
 if(big){
  const unit=[500,200,100,50,20,10,5].find(n=>n*s<=122)||5;
  g.fillRect(14,h-16,unit*s,2);g.fillText(unit+' m',14,h-23)
 }
}
// 每條路線在本頁各自記住取景。手動平移或縮放後，重開地圖不再自動拉回。
function setAirChartView(kind){
 const u=airChart;
 u.views.set(flight.index,{kind,x:u.x,z:u.z,zoom:u.zoom});
 $('airFit').setAttribute('aria-pressed',String(kind==='all'));
 $('airFitRoute').setAttribute('aria-pressed',String(kind==='route'));
 drawAirMap(true)
}
function fitAirChart(routeOnly=false){
 const u=airChart,v=airCam.position,route=garageRoutes[flight.index];
 const c=$('airChart'),w=c.clientWidth,h=c.clientHeight;
 if(w<=48||h<=48)return;
 const local=route.coastal||route.lesson||routeOnly&&!route.free;
 let l=v.x,r=l,t=v.z,b=t;
 function include(q){l=min(l,q.x);r=max(r,q.x);t=min(t,q.z);b=max(b,q.z)}
 if(local){
  for(const q of route.network||route.nodes)include(q);
  for(const q of route.targets)include(q);
  include(flight.from==='ride'?p:route.coastal?route.spawn:route.lesson?route.nodes[0]:launchPoint())
 }else{
  include({x:X0,z:Z0});include({x:X0+landWidth,z:Z0+landDepth})
 }
 u.pan=null;u.x=(l+r)/2;u.z=(t+b)/2;
 const scale=min((w-48)/max(1,r-l),(h-48)/max(1,b-t));
 u.zoom=clamp(scale/airMapScale(w,h,48),.5,24);
 setAirChartView(local&&!route.free?'route':'all')
}
function restoreAirChart(){
 const u=airChart,saved=u.views.get(flight.index);
 $('airFitRoute').hidden=!!garageRoutes[flight.index].free;
 if(saved?.kind!=='manual'){fitAirChart(saved?saved.kind==='route':touchRide);return}
 u.pan=null;u.x=saved.x;u.z=saved.z;u.zoom=saved.zoom;
 setAirChartView('manual')
}
function showAirMap(open){
 const el=$('airAtlas');
 if(open===el.open)return;
 stopFlightMotion();releaseAirMouse();airChart.pan=null;
 if(open){
  $('airChartTitle').textContent=garageRoutes[flight.index].short+'　/　飛行地圖';
  el.showModal();restoreAirChart()
 }else{el.close();flight.dirty=true;last=performance.now()}
 if(publicRoom.active)soundSet();
}
function zoomAirChart(mult,x,y){
 const u=airChart,f=u.frame;u.pan=null;
 const k=clamp(u.zoom*mult,.5,24);
 u.x+=(x??0)/f.s*(1-u.zoom/k);u.z+=(y??0)/f.s*(1-u.zoom/k);
 u.zoom=k;setAirChartView('manual')
}
$('airMap').onclick=()=>showAirMap(true);
$('airChartBack').onclick=()=>showAirMap(false);
$('airAtlas').oncancel=e=>{e.preventDefault();showAirMap(false)};
$('airFit').onclick=()=>fitAirChart();
$('airFitRoute').onclick=()=>fitAirChart(true);
$('airPlus').onclick=()=>zoomAirChart(1.5);
$('airMinus').onclick=()=>zoomAirChart(1/1.5);
$('airChart').onwheel=e=>{
 e.preventDefault();const f=airChart.frame,q=pointerUV(e,e.currentTarget);
 zoomAirChart(exp(clamp(-e.deltaY*(e.deltaMode?.08:.002),-.6,.6)),q.x-f.w/2,q.y-f.h/2)
};
bindChartGestures($('airChart'),airChart,()=>airChart.frame,()=>[.5,24],(zoom,x,z)=>{
 airChart.zoom=zoom;
 airChart.x=clamp(x,flightLimits().left,flightLimits().right);
 airChart.z=clamp(z,flightLimits().top,flightLimits().bottom);
 setAirChartView('manual')
});

function lookPoint(){
 const a=flight,v=airCam.position,d=airCam.getWorldDirection(V());
 if(d.y>=-.1)return v.clone();
 let dist=clamp((v.y-airFloor(v.x,v.z))/-d.y,0,3000);
 for(let i=0;i<3;i++)dist=clamp((v.y-airFloor(v.x+dist*d.x,v.z+dist*d.z))/-d.y,0,3000);
 return v.clone().addScaledVector(d,dist)
}
// 依連續移動的畫格調整 3D 視口。人多時等待幾段穩定畫格再回升，避免反覆縮放。
let flightFPSAt=0,flightCount=0;
function updateFlightFPS(now){
 if(!flightFPSAt||now-flightFPSAt>1400){flightFPSAt=now;flightCount=0;return}
 flightCount++;
 if(now-flightFPSAt>=500){
  frameRate.lastFPS=round(1000*flightCount/(now-flightFPSAt));
  flightFPSAt=now;flightCount=0
 }
}
function flightViewport(time,height){
 const a=flight,dt=time-a.lastDraw;a.lastDraw=time;
 if(dt<=0||dt>300){a.spent=a.frames=0;return}
 a.spent+=dt;a.frames++;
 if(a.spent<540)return;
 const ms=a.spent/a.frames;
 const busy=publicRoom.active&&a.beacons.length>=12;
 const stable=ms<frameRate.budget*1.08&&frameRate.work<frameRate.budget*.8;
 a.stable=stable?a.stable+1:0;
 const uneven=ms>frameRate.budget*(frameRate.fast?1.12:busy?1.14:1.44);
 frameRate.feedback(time,uneven,stable,a.scale<=minSceneScale()+.001);
 const lighten=adjustScenery(airBudget,busy&&height<88,uneven,stable);
 const step=uneven?(lighten&&ms<26?0:-.08):a.stable>=(busy?5:1)?.04:0;
 // Hold pixel headroom while orbiting a crowded clearing. Preserve near models
 // and let the high-altitude panorama return to the full viewport.
 const ceiling=quality.scale-(busy?.08*(1-smooth(36,88,height)):0);
 const next=clamp(a.scale+step,minSceneScale(),max(ceiling,a.scale-.04));
 if(step)a.stable=0;
 if(next!==a.scale){a.scale=next;setRideViewport(true,next)}
 a.spent=a.frames=0
}
function flyFrame(h,time,draw=true,sceneDelta=h){
 if($('airAtlas').open){
  if(publicRoom.active&&airChart.network!==publicRoom.version&&time-airChart.lastDraw>=90)drawAirMap(true);
  return
 }
 const a=flight,cam=airCam,v=cam.position;
 if(publicRoom.active&&publicRoom.actors.length)flight.dirty=true;
 h=min(.05,h);
 const held=k=>keys[k]||a.held.has(k)?1:0;
 let x=held('KeyD')-held('KeyA')+flightStick.x,z=held('KeyW')-held('KeyS')+flightStick.z;
 let y=max(held('Space'),held('KeyE'))-held('KeyQ');
 let ang=held('ArrowRight')-held('ArrowLeft'),tilt=held('ArrowDown')-held('ArrowUp');
 let height=v.y-airFloor(v.x,v.z),base=clamp(8.4+.33*height,9,145),m=(held('ShiftLeft')||held('ShiftRight')?2.85:1)*base/max(1,hypot(x,z));
 if(ang||tilt||x||z||y)a.dirty=true;
 if(!a.dirty&&wx.rain<=.005&&a.walls.every(e=>e.quiet>=1.12)&&a.vel.lengthSq()<.0001&&abs(a.vPitch)+abs(a.vYaw)<.0001&&abs(a.lift)<.001)return;
 if(a.top&&(tilt||ang||a.lookX||a.lookY))setBird(false);
 if((x||z)&&a.point){a.point=null;$('airSpot').value='-1'}
 // 鍵盤轉動與手勢同幀套用。慢幀也不追補轉向，避免滑鼠移動突然跳過目標。
 a.vYaw=ang?approach(a.vYaw,ang*1.39,13,h):0;
 a.vPitch=tilt?approach(a.vPitch,tilt,13,h):0;
 const limit=clamp(h*8,.095,.28),gain=min(1,limit/max(.0001,hypot(a.lookX,a.lookY)));
 if(a.vYaw||a.lookX)a.yaw=delta(a.yaw+a.vYaw*h+a.lookX*gain);
 if(a.vPitch||a.lookY)a.pitch=clamp(a.pitch+a.vPitch*h+a.lookY*gain,-1.32,PI*.5-.0001);
 a.lookX=a.lookY=0;
 // 保留起步加速，鬆開移動鍵即停止該方向。旋轉時速度隨機頭轉向，避免高速側滑。
 const speed=m*flightStick.boost;
 const target=a.targetVel.set(speed*(x*cos(a.yaw)+z*sin(a.yaw)),y*m*.86,speed*(x*sin(a.yaw)-z*cos(a.yaw)));
 const damp=12,k=1-exp(-damp*h);
 if(!x&&!z){a.vel.x=0;a.vel.z=0}
 else{
  const forward=max(0,a.vel.x*target.x+a.vel.z*target.z)/(target.x**2+target.z**2);
  a.vel.x=target.x*forward;a.vel.z=target.z*forward
 }
 if(a.vel.y*y<=0)a.vel.y=0;
 v.addScaledVector(a.vel,k/damp).addScaledVector(target,h-k/damp);
 a.vel.lerp(target,k);
 if(a.vel.lengthSq()<.0001)a.vel.set(0,0,0);
 // 滾輪縮放固定沿觸發當下的方向，接近水平時限制水平位移。
 const lift=a.lift*(1-exp(-16*h));a.lift-=lift;
 if(lift){
  v.addScaledVector(a.zoomAxis,lift);
  if(v.y>=1650||v.y<=airFloor(v.x,v.z)+1.85||abs(a.lift)<.002)a.lift=0
 }
 clipFlight(h);
 if(!draw)return;
 h=min(.1,sceneDelta);showBoundary(a.walls);
 cam.rotation.set(-a.pitch,-a.yaw,0,'YXZ');cam.updateMatrixWorld();
 height=v.y-airFloor(v.x,v.z);
 const high=smooth(5,85,height);
 sky.position.copy(v);
 world.fog.density=mix(a.saved.fog,(wx.night?.00145:wx.sunset?.00123:.00099+wx.rain*.00045)/(1+height*.00175),high);
 // 低空時在指數平方霧已遮蔽超過 99.6% 顏色處裁切。
 const training=garageRoutes[a.index].lesson||garageRoutes[a.index].coastal;
 if(garageRoutes[a.index].coastal)coastMap.frame(h,cam);
 airCam.far=min(training?2250:5250,2.38/world.fog.density);airCam.updateProjectionMatrix();
 // Forest aerial tiles do not cover the isolated training ground.
 const wasHigh=aerial.active,useAtlas=aerial.select(training?0:height),near=training?cam:aerial.nearView(cam,height);
 parkedDetail(v);
 if(publicRoom.active){publicRoom.frame(time,v,useAtlas);mixTraffic()}
 forestFx.frame(h,cam,height);
 sky.scale.setScalar(min(21,near.far/210));
 guideGroup.visible=a.from==='ride'&&a.saved.guide&&a.lines;
 rainFrame(h,v.x,v.y,v.z,0,0);
 if(!renderer.shadowMap.enabled&&height<41)shadowMoved=true;
 renderer.shadowMap.enabled=height<(renderer.shadowMap.enabled?51:41);
 if(renderer.shadowMap.enabled)followSun(cam,a.yaw);
 if(!useAtlas||!wasHigh)flightDetail(v,near.far);
 flightViewport(time,height);
 if(useAtlas){reflectFactor.value=0;aerial.draw(cam)}
 else{
  // 固定地形、天空和線上車友的矩陣供水面與主畫面共用。
  const auto=world.matrixWorldAutoUpdate;
  world.matrixWorldAutoUpdate=false;
  try{
   sky.updateMatrixWorld();worldSun.updateMatrixWorld();
   for(const panel of boundaryPanels)if(panel.visible)panel.updateMatrixWorld();
   trafficDetails?.gather();
   // A water reflection is another scene render. Never let its camera consume
   // the main shadow update. Defer a busy frame but bound shadow age.
   const age=time-shadowStamp,busy=publicRoom.active&&a.beacons.length>=12;
   if(height<28)reflectTrail(time,false,cam,busy||frameRate.fast?1.3:1);else reflectFactor.value=0;
   const defer=waterStamp===time||(busy||frameRate.fast)&&performance.now()-time>frameRate.budget*.6;
   if(renderer.shadowMap.enabled&&(age>240||!defer&&(shadowMoved&&(!frameRate.fast||age>80)||age>160))){
    chooseSunMap();renderer.shadowMap.needsUpdate=true;shadowStamp=time;shadowMoved=false
   }
   aerial.renderNear(near,near!==cam)
  }finally{trafficDetails?.restore();world.matrixWorldAutoUpdate=auto}
  if(near!==cam)aerial.draw(cam,true)
 }
 airOverlay(time);a.dirty=false;return true
}
function setBird(on){
 flight.top=on;$('airTop').setAttribute('aria-pressed',on)
}
function bird(){
 const a=flight,point=lookPoint();
 if(!a.top){
  a.pastPitch=a.pitch;a.pastYaw=a.yaw;a.pastHeight=airCam.position.y;
  let alt=clamp(airCam.position.y-airFloor(point.x,point.z),36,1600);a.raised=alt>540&&alt<1400;if(a.raised)alt=1400;
  placeFlight({x:point.x,z:point.z,y:point.y+alt,yaw:0,pitch:PI/2-.0001});setBird(true)
 }else{
  const pitch=clamp(a.pastPitch,.34,1.39),yaw=a.pastYaw,Y=a.raised&&abs(airCam.position.y-point.y-1400)<.9?max(point.y+12,a.pastHeight):airCam.position.y,dist=(Y-point.y)/Math.tan(pitch);
  placeFlight({x:point.x-dist*sin(yaw),y:Y,z:point.z+dist*cos(yaw),yaw,pitch})
 }
}
function airHome(){
 flight.point=flight.initialPoint;$('airSpot').value=flight.point?String(scout.points.findIndex(q=>q.s===flight.point.s)):'-1';placeFlight(flight.initial)
}
function flyZoom(delta){
 if(!Number.isFinite(delta)||!delta||mode!=='fly'||$('airAtlas').open||document.hidden)return;
 const a=flight,v=airCam.position,reach=clamp(cos(a.pitch)/max(.4,sin(a.pitch)),0,1.6);
 const x=-sin(a.yaw)*reach,z=cos(a.yaw)*reach;
 // 反向滾輪或轉頭再縮放時，不把上一次的剩餘距離套到新的方向。
 if(delta*a.lift<0||hypot(x-a.zoomAxis.x,z-a.zoomAxis.z)>.12)a.lift=0;
 const base=max(5,v.y-airFloor(v.x,v.z)+a.lift);
 a.zoomAxis.set(x,1,z);
 const cap=min(95,.55*base);
 a.lift=clamp(a.lift+base*(exp(clamp(delta,-.28,.28))-1),-min(cap,max(0,v.y-airFloor(v.x,v.z)-1.85)),min(cap,1650-v.y));a.dirty=true
}
function flightMark(q){
 flight.point=q;placeFlight(flightSpots(q,'cp'))
}
$('airLines').onclick=()=>{$('airLines').setAttribute('aria-pressed',flight.lines=!flight.lines);flight.dirty=true};
$('airSpot').onchange=e=>{let t=scout.points[Number(e.target.value)];if(t)flightMark(t);else airHome();e.target.blur()};
$('airTop').onclick=bird;$('airReset').onclick=airHome;$('airBack').onclick=leaveFlight;
let airMapTap=null;
const airMini=$('airMini');
// 縮圖只接受短點。滑動、第二根手指或取消觸控都不應把鏡頭送到遠處。
airMini.onpointerdown=e=>{
 if(mode!=='fly'||e.button!==0)return;
 if(airMapTap){airMapTap=null;return}
 airMini.setPointerCapture(e.pointerId);
 airMapTap={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}
};
airMini.onpointermove=e=>{
 if(airMapTap?.id===e.pointerId&&hypot(e.clientX-airMapTap.x,e.clientY-airMapTap.y)>9)airMapTap=null
};
airMini.onlostpointercapture=airMini.onpointercancel=e=>{
 if(airMapTap?.id===e.pointerId)airMapTap=null
};
airMini.onpointerup=e=>{
 if(airMapTap?.id!==e.pointerId)return;
 const tap=airMapTap;airMapTap=null;
 if(mode!=='fly'||e.timeStamp-tap.time>550||hypot(e.clientX-tap.x,e.clientY-tap.y)>9)return;
 const c=e.currentTarget,t=pointerUV(e,c),a=flight;
 const f=a.miniFrame;if(!f)return;
 let x=f.x+(t.x-f.w/2)/f.s,z=f.z+(t.y-f.h/2)/f.s;
 const school=garageRoutes[flight.index].lesson;
 const bounds=garageRoutes[flight.index].coastal?coastMap.bounds:school?academy.bounds:{left:X0,right:X0+landWidth,top:Z0,bottom:Z0+landDepth};
 if(x<bounds.left||x>bounds.right||z<bounds.top||z>bounds.bottom)return;
 const v=airCam.position;
 let alt=clamp(v.y-airFloor(v.x,v.z),48,180);

 const top=a.top;a.point=null;$('airSpot').value='-1';let pitch=max(.66,a.pitch),gap=alt/Math.tan(pitch);
 placeFlight({x:x-gap*sin(a.yaw),y:airFloor(x,z)+alt,z:z+gap*cos(a.yaw),yaw:a.yaw,pitch});if(top)setBird(true)
};
flyCanvas.addEventListener('wheel',e=>{e.preventDefault();flyZoom(e.deltaY*(e.deltaMode?.075:.0021))},{passive:false});
flyCanvas.onpointerdown=e=>{
 if(mode!=='fly'||e.button!==0||flight.drag.size>=2)return;
 if(e.pointerType==='mouse'&&airMouse.state!=='window'){
  if(airMouse.state!=='locked'){
   if(document.activeElement?.tagName==='SELECT')document.activeElement.blur();
   requestAirMouse()
  }
  return
 }
 flyCanvas.setPointerCapture(e.pointerId);flight.drag.set(e.pointerId,pointerUV(e,flyCanvas))
};
flyCanvas.onpointermove=e=>{
 const a=flight,t=a.drag.get(e.pointerId);if(!t)return;
 if(e.pointerType==='mouse'&&!(e.buttons&1)){a.drag.delete(e.pointerId);return}
 const q=pointerUV(e,flyCanvas),before=pairTouch(a.drag);
 a.drag.set(e.pointerId,q);const after=pairTouch(a.drag);
 if(before&&after){if(min(before.gap,after.gap)>6&&max(before.gap,after.gap)<1.6*min(before.gap,after.gap))flyZoom(Math.log(before.gap/after.gap));return}
 turnFlight(q.x-t.x,q.y-t.y,e.pointerType==='touch'?clamp(2.12/innerHeight,.0046,.0067):.0046)
};
flyCanvas.onpointerup=flyCanvas.onpointercancel=flyCanvas.onlostpointercapture=e=>flight.drag.delete(e.pointerId);
// 左指固定基座，超出外圈仍由同一根手指持有。方向、視角與升降互不搶觸點。
const flightStick=(()=>{
 const pad=$('airTouch'),knob=$('airKnob'),label=pad.querySelector('span');
 const input={x:0,z:0,boost:1,release};
 let owner=null,cx,cy,radius;
 if(touchRide){
  $('air').classList.add('touchFlight');
  $('airBack').before($('airReset'));
  $('airBack').setAttribute('aria-label','返回');
  $('airLines').setAttribute('aria-label','切換路線與地標');
  flyCanvas.setAttribute('aria-label','滑動畫面環顧，雙指縮放。左側搖桿移動，右側按住上升或下降。')
 }
 function update(e){
  if(owner!==e.pointerId)return;
  const dx=gameX(e)-cx,dy=gameY(e)-cy,d=hypot(dx,dy);
  // 中央留死區，低速用較細的行程。往外繼續推才進入加速段。
  const reach=d/radius,u=clamp((reach-.15)/.85),speed=u*(.42+.58*u);
  input.x=d?dx*speed/d:0;input.z=d?-dy*speed/d:0;
  input.boost=1+1.2*smooth(1.18,1.85,reach);
  const k=d?min(1,radius/d):0;
  knob.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
  const fast=input.boost>1.03;
  if(pad.classList.contains('fast')!==fast){
   pad.classList.toggle('fast',fast);label.textContent=fast?'加速':'移動'
  }
 }
 function release(e){
  if(owner===null||e&&e.pointerId!==owner)return;
  owner=null;input.x=input.z=0;input.boost=1;
  knob.style.transform='';pad.classList.remove('down','fast');label.textContent='移動'
 }
 pad.onpointerdown=e=>{
  if(mode!=='fly'||owner!==null||e.button!==0)return;
  e.preventDefault();pad.setPointerCapture(e.pointerId);owner=e.pointerId;
  const r=gameRect(pad);
  cx=r.left+r.width/2;cy=r.top+r.height/2;radius=r.width*.32;
  pad.classList.add('down');update(e)
 };
 pad.onpointermove=e=>{
  if(e.pointerType==='mouse'&&!(e.buttons&1))release(e);else update(e)
 };
 pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=release;
 return input
})();
for(const btn of $('airPad').querySelectorAll('[data-fly]')){
 const code=btn.dataset.fly;
 btn.onpointerdown=e=>{
  if(mode!=='fly'||e.button!==0||flight.held.has(code))return;
  e.preventDefault();btn.setPointerCapture(e.pointerId);
  flight.held.set(code,e.pointerId);btn.classList.add('down')
 };
 btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=e=>{
  if(flight.held.get(code)!==e.pointerId)return;
  flight.held.delete(code);btn.classList.remove('down')
 }
}
// 翻面後舊的指尖中心及視角差量已經失效，不能換算成新方向的移動。
function resetFlightTouches(){
 if(mode==='fly'&&touchRide)stopFlightMotion()
}
window.addEventListener('orientationchange',resetFlightTouches);
screen.orientation?.addEventListener?.('change',resetFlightTouches);
window.addEventListener('resize',resetFlightTouches);
$('airHelp').onanimationend=()=>{$('airHelp').hidden=true};
function surveyKey(e){
 const k=e.code;
 if(e.metaKey||e.altKey||e.ctrlKey)return;
 if(mode==='fly'&&(k==='KeyM'||$('airAtlas').open)){
  if(k==='Tab'||k==='Enter'||k==='Space')return;
  e.preventDefault();if(e.repeat)return;
  if(k==='KeyM'||k==='Escape')showAirMap(!$('airAtlas').open);
  else if(k==='Digit0')fitAirChart();
  else if(k==='Equal'||k==='NumpadAdd')zoomAirChart(1.5);
  else if(k==='Minus'||k==='NumpadSubtract')zoomAirChart(1/1.5);
  return
 }
 if(k==='Escape'||k==='KeyF'){
  e.preventDefault();if(e.repeat)return;
  if(mode==='fly'){
   if(k==='Escape'){releaseAirMouse();stopFlightMotion()}else leaveFlight()
  }
  else if(k==='KeyF')enterFlight();
  else if($('planner').classList.contains('expand'))setExpand(false);
  else leavePlan();
  return
 }
 if(e.target.tagName==='SELECT'&&['ArrowUp','ArrowDown','Enter','Space'].includes(k))return;
 if(mode==='plan'){
  if(['KeyQ','KeyE','KeyN'].includes(k)){
   e.preventDefault();
   if(!e.repeat)turnPlan(k==='KeyN'?0:k==='KeyQ'?-1:1);
   return
  }
  if(!['KeyM','Enter','Digit0','Equal','Minus','NumpadAdd','NumpadSubtract','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(k))return;
  if(e.target.tagName==='BUTTON'&&k==='Enter')return;
  e.preventDefault();if(e.repeat&&['KeyM','Enter'].includes(k))return;
  if(k==='KeyM')$('planExpand').click();
  else if(k==='Enter')leavePlan(true);
  else if(k==='Digit0')fitPlan();
  else if(k.startsWith('Arrow')){
   let [x,z]=planOffset(38*((k==='ArrowRight')-(k==='ArrowLeft')),38*((k==='ArrowDown')-(k==='ArrowUp')));
   movePlanCenter(scout.x+x,scout.z+z);scout.full=false;scout.target=null;$('planSpot').value='-1';drawPlan()
  }else planZoom(['Equal','NumpadAdd'].includes(k)?1.42:1/1.42)
 }else{
  if(!['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyR','KeyT','KeyG','Space','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Equal','Minus','NumpadAdd','NumpadSubtract'].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='KeyR')airHome();
  else if(k==='KeyG')$('airLines').click();
  else if(k==='KeyT')bird();
  else if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(k))flyZoom(k==='Equal'||k==='NumpadAdd'?-.29:.29);
  else keys[k]=true
 }
}
