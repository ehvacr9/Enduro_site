
// 飛行與騎乘共用高度場。空中視角的地形與林冠在出發前固定，不隨相機距離移動。
const airCam=new T.PerspectiveCamera(59,1,.22,5250);
const flight={walls:[{age:Infinity,quiet:Infinity},{age:Infinity,quiet:Infinity}],lines:true,drag:new Map(),from:'garage',index:0,dirty:true,yaw:0,pitch:0,vel:V(),vYaw:0,vPitch:0,lift:0,home:null,top:false,labels:[],held:new Map()};
const flyCanvas=$('airLook');
// 在按 F 或點擊的同一個事件裡請求鎖定，不等候地形載入完成。
// 瀏覽器有時會自行攔下 Esc，故解除鎖定以 pointerlockchange 為準。
const airMouse={state:'free',serial:0};
function mouseMode(state){
 airMouse.state=state;
 const hint=$('mouseHint');
 hint.dataset.state=state;
 hint.querySelector('span').textContent={
  locked:'移動滑鼠轉向',free:'點一下場景鎖定滑鼠',pending:'正在鎖定滑鼠',window:'視窗內移動滑鼠轉向'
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
  mouseMode('locked')
 }else if(airMouse.state==='locked'){
  ++airMouse.serial;mouseMode('free')
 }
});
document.addEventListener('pointerlockerror',()=>{
 if(airMouse.state==='pending'&&document.pointerLockElement!==flyCanvas)mouseMode('window')
});
function turnFlight(dx,dy,gain){
 if((!dx&&!dy)||!Number.isFinite(dx+dy))return;
 const a=flight;
 if(a.top)setBird(false);
 a.yaw=delta(a.yaw+dx*gain);
 a.pitch=clamp(a.pitch+dy*gain,-1.32,PI*.5-.0001);
 a.dirty=true
}
document.addEventListener('mousemove',e=>{
 if(mode!=='fly')return;
 const locked=airMouse.state==='locked'&&document.pointerLockElement===flyCanvas;
 const inWindow=airMouse.state==='window'&&e.target===flyCanvas&&!e.sourceCapabilities?.firesTouchEvents;
 if(locked||inWindow)turnFlight(e.movementX,e.movementY,.00265)
});
window.addEventListener('pagehide',releaseAirMouse);
function airFloor(x,z){
 const X=clamp(x,X0,X0+landWidth),Z=clamp(z,Z0,Z0+landDepth),r=hypot(X-x,Z-z);
 let k=smooth(0,230,r);
 return mix(getHeight(X,Z),-30+24*sin(x*.014)*cos(z*.01)+19*cos(z*.023+x*.008)+13*sin(z*.035-x*.033)+smooth(120,1120,r)*95,k)
}
// 每 128 m 合併一次地表。林道取樣 1 m，遠離路線用 4 m，保留原始邊界接縫。
function flightGround(far,tiles){
 // 兩種固定網格只排一次索引。稀疏區在交界仍保留每個 2 m 頂點。
 const sparse=distantTileIndex(2,17).array,dense=[];
 for(let k=0;k<33*33;k++)if(k>=33&&k%33)dense.push(k-34,k-1,k-33,k-33,k-1,k);
 for(let j=0;j<rows;j+=4)for(let i=0;i<cols;i+=4){
  const group=[];
  let size=0,faces=0;
  for(let z=j;z<min(rows,j+4);z++)for(let x=i;x<min(cols,i+4);x++){
   const a=tiles[z*cols+x].geometry.attributes;
   const n=a.position.count===65*65?33:17;
   const pattern=n===33?dense:sparse;
   group.push({a,n,pattern});size+=n*n;faces+=pattern.length
  }
  const xyz=new Float32Array(size*3),colors=new Uint8Array(size*3),uv=new Float32Array(size*2);
  const cover=new Uint8Array(size),index=new Uint16Array(faces);
  let k=0,t=0;
  for(const {a,n,pattern} of group){
   for(const node of pattern)index[t++]=k+node;
   const stride=n===33?2:1,line=n===33?65:17;
   for(let z=0;z<n;z++)for(let x=0;x<n;x++,k++){
    const src=(x+z*line)*stride;
    for(let c=0;c<3;c++){
     xyz[k*3+c]=a.position.array[src*3+c];colors[k*3+c]=a.color.array[src*3+c]
    }
    uv[k*2]=a.uv.array[src*2];uv[k*2+1]=a.uv.array[src*2+1];cover[k]=a.cover.array[src];
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.BufferAttribute(colors,3,true));
  g.setAttribute('cover',new T.BufferAttribute(cover,1,true));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals();g.computeBoundingSphere();
  far.add(new T.Mesh(g,trailMat))
 }
}
function makeHills(){
 if(flight.land)return;
 const far=flight.land=group(world);far.visible=false;
 flightGround(far,chunks.filter(o=>o.material===trailMat));
 let source=722311;const rand=()=>((source=(1664525*source+1013904223)>>>0)/4294967296);
 // 固定林木座標，每區共用兩組實例。轉向時只略過視野以外的區塊。
 const groves=new Map();
 function crown(x,z,h,r){
  const key=floor(x/192)+','+floor(z/192);
  if(!groves.has(key))groves.set(key,[]);
  groves.get(key).push({x,z,y:airFloor(x,z),h,r})
 }
 for(const t of stems){
  if(t.kind!==0||t.dy<2.45||t.y>getHeight(t.x,t.z)+.8||t.r<.095)continue;
  if(t.x>-19&&t.x<19&&t.z>-24&&t.z<25)continue;
  const q=nearest(t.x,t.z,true),gap=q.dist-width(q.s);
  if(gap>.38)crown(t.x,t.z,clamp(t.dy*1.38,5.4,10.4),clamp(gap+.86,1.3,3.25+rand()*1.35))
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
   tone.setHSL(.208+.044*tint+.048*rand(),.26+rand()*.27,.211+.12*rand()+.032*tint);
   cover.setColorAt(i,tone)
  });
  cover.computeBoundingSphere();wood.computeBoundingSphere();far.add(cover,wood)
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
 const positions=[],uv=[],color=[],indices=[],xs=[],zs=[];
 const extension=d=>Math.sign(d)*(min(abs(d),30)*10+max(0,abs(d)-30)*49);
 for(let i=-72;i<=landWidth/4+72;i++)xs.push(X0+clamp(i,0,landWidth/4)*4+extension(i-clamp(i,0,landWidth/4)));
 for(let j=-72;j<=landDepth/4+72;j++)zs.push(Z0+clamp(j,0,landDepth/4)*4+extension(j-clamp(j,0,landDepth/4)));
 // 遠山網格只建立外圈。邊緣補上場內地形每隔 2 m 的中點，避免山坡出現裂縫。
 function vertex(x,z){
  const l=.74+.086*sin(x*.045+z*.019)+.06*cos(x*.063-z*.08)+rand()*.09+.045*sin(z*.025);
  positions.push(x,airFloor(x,z),z);uv.push((x-X0)/256,(z-Z0)/256);
  color.push(l,l+.035,l-.028);
  return positions.length/3-1
 }
 const right=X0+landWidth,bottom=Z0+landDepth,prev=new Int32Array(xs.length);
 for(let j=0;j<zs.length;j++){
  const z=zs[j],z0=zs[j-1];
  let a,b;
  for(let i=0;i<xs.length;i++){
   const x=xs[i],x0=xs[i-1],d=prev[i];
   const c=x>X0&&x<right&&z>Z0&&z<bottom?-1:vertex(x,z);
   prev[i]=c;
   if(i&&j&&(x<=X0||x0>=right||z<=Z0||z0>=bottom)){
    const vertical=z0>=Z0&&z<=bottom,horizontal=x0>=X0&&x<=right;
    if(vertical&&x0===right){const m=vertex(x0,z-2);indices.push(a,m,d,m,b,d)}
    else if(horizontal&&z0===bottom){const m=vertex(x-2,z0);indices.push(a,b,m,m,b,d)}
    else indices.push(a,b,d);
    if(vertical&&x===X0){const m=vertex(x,z-2);indices.push(d,b,m,m,b,c)}
    else if(horizontal&&z===Z0){const m=vertex(x-2,z);indices.push(d,b,m,d,m,c)}
    else indices.push(d,b,c)
   }
   a=d;b=c
  }
 }
 let geo=geoData(positions,color,uv,true);geo.setIndex(indices);geo.computeVertexNormals();
 far.add(new T.Mesh(geo,new T.MeshLambertMaterial({map:edgeTex,vertexColors:true,side:T.DoubleSide})));
 // 停車場、地標、倒木和車轍沿用實景模型，林下細草、碎石留給騎乘鏡頭。
 for(const {node} of cells.values()){
  node.userData.air=node.children.filter(o=>!o.userData.bed&&(o.material===flat||o.material===trackMat||o.userData.mast||o.userData.parking))
 }
 far.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
}
function setAirScene(active){
 flight.land.visible=active;lastCull.x=Infinity;
 if(!active)return;
 for(const {node} of cells.values()){
  node.visible=node.userData.air.length>0;
  if(!node.visible)continue;
  for(const m of node.children)m.visible=false;
  for(const m of node.userData.air)m.visible=true
 }
 for(const o of sections)o.visible=true
}
async function prepareFlight(){
 await paintLoading(87,'建立飛行地形與林冠');
 makeHills();
 await paintLoading(88,'預載飛行材質與車隊');
 // 在載入畫面下先畫一張涵蓋全圖的小圖，連同區塊頂點、貼圖及車模一起送至 GPU。
 const viewport=renderer.getViewport(new T.Vector4()),shadows=renderer.shadowMap.enabled;
 const warm=airCam.clone();warm.aspect=1;warm.updateProjectionMatrix();
 warm.position.set(X0+landWidth/2,3000,Z0+landDepth/2);warm.rotation.x=-PI/2;
 try{
  setAirScene(true);renderer.shadowMap.enabled=false;
  trailTraffic.update(warm.position,trailTraffic.lineup(trails.find(t=>t.free)));
  renderer.setViewport(0,0,8,8);
  await renderer.compileAsync(world,warm);
  renderer.render(world,warm)
 }finally{
  renderer.setViewport(viewport);renderer.shadowMap.enabled=shadows;
  trailTraffic.clear();setAirScene(false)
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
function clipFlight(h){
 const v=airCam.position,a=flight,pad=1.45;
 const x=clamp(v.x,flightBounds.left+pad,flightBounds.right-pad);
 const z=clamp(v.z,flightBounds.top+pad,flightBounds.bottom-pad);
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
  const normal=i?(abs(e.z-flightBounds.top)<.01?0:PI):(abs(e.x-flightBounds.left)<.01?-PI/2:PI/2);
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
 flight.dirty=true;flight.nextInfo=0
}
async function enterFlight(withMouse=true){
 if(!['plan','ride','garage'].includes(mode)||!$('modal').hidden)return;
 const a=flight;a.from=mode;a.index=mode==='plan'?scout.index:garageRouteIndex();
 a.restoreMap=atlasState.open;a.point=null;cancelPlanInput();settlePlanTurn();closeAtlas();leaveGaragePreview();clearKeys();spin=0;mouse=null;
 plume.clear();hideBoundary();mode='loading';soundSet();startLoading(true);
 try{
  $('air').hidden=false;
  if(withMouse)requestAirMouse();else mouseMode('free');
  await prepare();
   if(a.from!=='ride')changeSky();
  const r=garageRoutes[a.index];surveyPaths(r);
  a.beacons=a.from==='ride'?trailTraffic.riders:r.lesson?[]:trailTraffic.lineup(r);
  a.initial= a.from==='ride'?flightSpots(p,'rider'):
    a.from==='plan'&&(scout.target||scout.scale>scout.fit*1.015||hypot(scout.x+150,scout.z-664)>10)?
     flightSpots(scout.target||scout,scout.target?.heading!=null?'cp':scout.scale<.8?'wide':'point'):
     flightSpots(innerWidth<innerHeight*1.04?{x:-150,z:730}:{x:-216,z:665},'world');
  a.initialPoint=a.from==='plan'&&scout.target?{...scout.target,y:scout.target.y??airFloor(scout.target.x,scout.target.z),name:scout.target.name||'俯瞰位置'}:null;
  a.saved={sky:sky.scale.x,fog:world.fog.density,shadow:renderer.shadowMap.enabled,
   show:sky.children.map(c=>c.visible),guide:guideGroup.visible,trace:wetTrace.visible,rain:streams.visible,
   sun:worldSun.position.clone(),target:worldSun.target.position.clone(),mirror:reflectFactor.value,code:firstView};
  if(a.from==='ride'&&firstView){firstView=false;camReset=true;view(.01)}
   setAirScene(true);
   trailTraffic.update(airCam.position,a.beacons);
  renderer.shadowMap.enabled=false;guideGroup.visible=false;streams.visible=false;
  wetTrace.visible=a.from==='ride'&&a.saved.trace;reflectFactor.value=0;
  sky.scale.setScalar(21);for(let obj of sky.children)obj.visible=false;
  worldSun.target.position.set(0,0,0);worldSun.position.set(15,24,11);
  for(let id of ['menu','hud','back','planner'])$(id).hidden=true;
  $('airRoute').textContent=r.short+(a.from==='ride'?'　·　已暫停':'　·　'+kmText(r));
  $('airBack').querySelector('span').textContent=a.from==='ride'?'返回騎乘':a.from==='plan'?'返回選路':'返回車庫';
  fillSpots('airSpot',r,'飛往地標');$('airReset').title=a.from==='ride'?'回到車輛 (R)':'初始飛行位置 (R)';
  a.lines=true;$('airLines').setAttribute('aria-pressed',true);
  mode='fly';resize();sizeFlight();airHome();last=performance.now();a.lastDraw=0;flyFrame(0,last);
  setLoading(100,'飛行視角就緒');$('loader').hidden=true
 }catch(err){
  console.error(err);$('loader').hidden=true;
  if(mode==='fly')leaveFlight();else{releaseAirMouse();$('air').hidden=true;mode=a.from;soundSet()}
  if(mode==='ride')tell('飛行視角載入失敗，請返回主畫面重試');
  else{if(mode==='plan')leavePlan();showBox('無法開啟飛行視角','<p>請重新整理網頁，再試一次。</p>','返回',hideBox)}
 }
}
function stopFlightMotion(){
 flight.vel.set(0,0,0);flight.lift=flight.vYaw=flight.vPitch=0;flight.held.clear();flight.drag.clear();clearKeys();
 for(let e of document.querySelectorAll('[data-fly]'))e.classList.remove('down')
}
function leaveFlight(){
 if(mode!=='fly')return;
 releaseAirMouse();stopFlightMotion();hideBoundary();
 const a=flight,r=a.saved;
 setAirScene(false);sky.scale.setScalar(r.sky);sky.children.forEach((c,i)=>c.visible=r.show[i]);
 world.fog.density=r.fog;worldSun.position.copy(r.sun);worldSun.target.position.copy(r.target);
 renderer.shadowMap.enabled=r.shadow;guideGroup.visible=r.guide;wetTrace.visible=r.trace;streams.visible=r.rain;reflectFactor.value=r.mirror;
 $('air').hidden=true;mode=a.from;firstView=r.code;lastChoice=-1;
 if(mode==='ride')trailTraffic.update();else trailTraffic.clear();
 a.beacons=[];
 if(mode==='ride'){
  $('hud').hidden=false;camReset=true;hudTimer=0;view(.01);hud(0);showBoundary();
  if(a.restoreMap)openAtlas()
 }else if(mode==='plan'){
  $('planner').hidden=false;resizePlan()
 }else{$('menu').hidden=$('back').hidden=false;resize()}
 soundSet();last=performance.now()
}
// 空中資訊圖層。標示沿實際三維節點投影，畫面後方及地平線以外的點不繪製。
function airOverlay(){
 const a=flight,cam=airCam,r=garageRoutes[a.index],v=cam.position,w=innerWidth,h=innerHeight;
 const g=surveyCanvas(flyCanvas,w,h),height=v.y-airFloor(v.x,v.z);
 const vector=V(),mat=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 function project(q,dy=0){
  if(abs(v.x-q.x)+abs(v.z-q.z)>max(365,height*5+90))return null;
  vector.set(q.x,q.y+dy,q.z).applyMatrix4(mat);
  if(vector.z>=1||vector.z<0||abs(vector.x)>1.28||abs(vector.y)>1.3)return null;
  return [(.5+.5*vector.x)*w,(.5-.5*vector.y)*h]
 }
 function trace(nodes,inc){
  let on=false;
  for(let i=0;i<nodes.length;i+=inc){
   let q=nodes[i],b=project(q,.25);
   if(!b){on=false;continue}
   if(on)g.lineTo(...b);else g.moveTo(...b);
   on=true
  }
 }
 let used=[];
 function badge(q,text,c='#f1ffe7',preferred=0,force=false){
  const b=project(q,.65);if(!b)return;
  const [x,y]=b;g.font='bold '+(w<660?11:13)+'px "Microsoft JhengHei"';
  const u=g.measureText(text).width*.5+9;
  if(x<0||x>w||y<0||y>h)return;
  for(let [sx,sy] of [[preferred,-29],[preferred,32],[0,-52],[u+15,0],[-u-15,0],[preferred,58],[preferred,-75]]){
   const X=clamp(x+sx,u+8,w-u-8),Y=clamp(y+sy,80,h-62);
   if(!force&&((X<223&&Y<146)||(X<220&&Y>h-260)||abs(X-w*.5)<140&&Y<88||used.some(l=>abs(l[0]-X)<u+l[2]+6&&abs(l[1]-Y)<26)))continue;
   used.push([X,Y,u]);g.strokeStyle=c;g.lineWidth=1.15;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
   g.fillStyle=c;g.beginPath();g.arc(x,y,3.5,0,TAU);g.fill();
   g.fillStyle='#081c1fe6';g.beginPath();g.roundRect(X-u,Y-11.5,u*2,23,5);g.fill();
   g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(text,X,Y);break
  }
 }
 if(a.lines){
  g.save();g.lineCap=g.lineJoin='round';
  g.globalAlpha=.32+.68*smooth(7,54,height);
  if(r.free){
   g.beginPath();for(let t of tracks)trace(t.list,height>240?12:5);
   g.lineWidth=2;g.strokeStyle='#76ffd0cc';g.stroke()
  }else{
   g.beginPath();trace(r.nodes,height>380?2:1);
   g.strokeStyle='#0a2826ba';g.lineWidth=6;g.stroke();g.strokeStyle='#57ffcd';g.lineWidth=3.25;g.stroke();
   for(let i=0;i<r.targets.length-1;i++){
    let b=project(r.targets[i],.32);if(!b)continue;
    g.beginPath();g.arc(...b,3.7,0,TAU);g.fillStyle='#fff4ca';g.fill();g.lineWidth=1.6;g.strokeStyle='#142b26';g.stroke()
   }
  }
  g.restore();
  if(a.point)badge(a.point,a.point.name,'#ffcc77',0,true);
  if(height>12){
   badge(r.lesson?r.nodes[0]:at(launchS),'起點','#75ffce',-47);if(!r.free)badge(r.lesson?r.nodes.at(-1):at(finish),'終點','#ffbf71',48);
   for(let q of landSigns.slice(0,height>310?12:50))if(hypot(q.x-v.x,q.z-v.z)<max(126,height*2.8)&&!a.point?.name?.includes(q.name))badge(q,q.name)
  }
 }
 // 信標投影與路線圖分開。垂直俯視時保留底部光環，避免光柱縮成一個點。
 function beacon(vehicle,mine){
  const {x,z}=vehicle;
  // 接近時把信標底端抬到安全帽上方，保留騎士輪廓。
  const near=!mine&&vehicle.rig?1-smooth(7,21,hypot(x-v.x,z-v.z,height)):0;
  const q={x,z,y:getHeight(x,z)+.65+near*1.24},base=project(q);
  if(!base)return;
  const dy=clamp(hypot(x-v.x,z-v.z,height)*.14,3.8,93);
  let top=project(q,dy);
  if(!top)top=project(q,dy*.38)||base;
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
 beacon(a.from==='ride'?p:launchPoint(),true);
 airImpact(g,w,h);
 const dir=(round(a.yaw*180/PI)%360+360)%360;
 g.save();g.translate(w*.5,w<730?82:44);
 let width=w<730?102:242;
 g.fillStyle='#0f2124cc';g.beginPath();g.roundRect(-width/2,-16,width,32,7);g.fill();
 g.font='bold 14px Consolas, "Microsoft JhengHei"';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff9eb';
 g.fillText(['北','東北','東','東南','南','西南','西','西北'][round(dir/45)%8]+' '+String(dir).padStart(3,'0')+'°',0,.5);
 if(width>180)for(let d=0;d<360;d+=5){
  let x=delta(d*PI/180-a.yaw)*126;if(abs(x)<47||abs(x)>width/2-9)continue;
  g.fillStyle=d===0?'#ff8759':'#dce6e1';if(d%45===0)g.fillText(['N','NE','E','SE','S','SW','W','NW'][d/45],x,0);else g.fillRect(x,-3,1.35,d%15?5:10)
 }
 g.restore();
 g.lineWidth=1.4;g.strokeStyle='#081d21c9';g.fillStyle='#ffffffee';g.beginPath();g.arc(w/2,h/2,2.65,0,TAU);g.fill();g.stroke();
 const mini=$('airMini'),W=mini.clientWidth,H=mini.clientHeight,m=surveyCanvas(mini,W,H),s=min((W-15)/1000,(H-16)/1460);
 a.miniScale=s;m.fillStyle='#132729';m.fillRect(0,0,W,H);
 m.save();m.translate(W/2,H/2);m.scale(s,s);m.translate(150,-664);
 m.drawImage(topoTile(),X0,Z0,landWidth,landDepth);m.strokeStyle=r.free?'#71edce':'#adc9b685';m.lineWidth=1.5/s;m.stroke(scout.roads);
 if(!r.free)geoStroke(m,r.previewInk,s,'#122323',2,'#5dffce',2);
 m.restore();
 if(a.from==='ride'){m.fillStyle='#fff';m.beginPath();m.arc(W*.5+(p.x+150)*s,H*.5+(p.z-664)*s,3.5,0,TAU);m.fill()}
 m.save();m.translate(clamp(W*.5+(v.x+150)*s,7,W-7),clamp(H*.5+(v.z-664)*s,7,H-7));m.rotate(a.yaw);
 m.fillStyle='#ffb26355';m.beginPath();m.moveTo(0,0);m.arc(0,0,clamp(height*s*.71+18,22,95),-2.24,-.9);m.closePath();m.fill();
 m.beginPath();m.moveTo(0,-9);m.lineTo(6,6);m.lineTo(0,4);m.lineTo(-6,6);m.closePath();m.strokeStyle='#161e1c';m.lineWidth=3;m.stroke();m.fillStyle='#ff9a55';m.fill();m.restore();
 m.fillStyle='#efffea';m.font='bold 11px Arial';m.fillText('N',7,15);
 const origin=lookPoint(),q=nearest(origin.x,origin.z,true);
 $('airPlace').textContent=a.point&&hypot(a.point.x-origin.x,a.point.z-origin.z)<8?a.point.name:q.dist<10.4?fieldName(q.s):'龜山丘陵';
 $('airHigh').textContent='離地 '+round(height)+' m　海拔 '+round(v.y+247)+' m'
}
function lookPoint(){
 const a=flight,v=airCam.position,d=airCam.getWorldDirection(V());
 if(d.y>=-.1)return v.clone();
 let dist=clamp((v.y-airFloor(v.x,v.z))/-d.y,0,3000);
 for(let i=0;i<3;i++)dist=clamp((v.y-airFloor(v.x+dist*d.x,v.z+dist*d.z))/-d.y,0,3000);
 return v.clone().addScaledVector(d,dist)
}
function flyFrame(h,time){
 const a=flight,cam=airCam,v=cam.position;
 h=min(.084,h);
 const held=k=>keys[k]||a.held.has(k)?1:0;
 let x=held('KeyD')-held('KeyA'),z=held('KeyW')-held('KeyS');
 let y=max(held('Space'),held('KeyE'))-held('KeyQ');
 let ang=held('ArrowRight')-held('ArrowLeft'),tilt=held('ArrowDown')-held('ArrowUp');
 let height=v.y-airFloor(v.x,v.z),base=clamp(8.4+.33*height,9,145),m=(held('ShiftLeft')||held('ShiftRight')?2.85:1)*base/max(1,hypot(x,z));
 if(ang||tilt||x||z||y)a.dirty=true;
 if(!a.dirty&&a.walls.every(e=>e.quiet>=1.12)&&a.vel.lengthSq()<.0001&&abs(a.vPitch)+abs(a.vYaw)<.0001&&abs(a.lift)<.001)return;
 if(tilt||ang)setBird(false);
 if((x||z)&&a.point){a.point=null;$('airSpot').value='-1'}
 a.vYaw=approach(a.vYaw,ang*1.39,12,h);a.vPitch=approach(a.vPitch,tilt,12,h);
 a.yaw=delta(a.yaw+a.vYaw*h);a.pitch=clamp(a.pitch+a.vPitch*h,-1.32,PI*.5-.0001);
 let velocity=V(m*(x*cos(a.yaw)+z*sin(a.yaw)),y*m*.86,m*(x*sin(a.yaw)-z*cos(a.yaw)));
 a.vel.lerp(velocity,1-exp(-10*h));v.addScaledVector(a.vel,h);
 // 滾輪沿視線靠近或遠離地形，空白鍵和 Q 才是垂直移動。
 const lift=a.lift*(1-exp(-12*h));a.lift-=lift;
 if(lift){
  let reach=lift*min(2.6,1/Math.tan(max(.01,a.pitch)));
  v.x-=sin(a.yaw)*reach;v.z+=cos(a.yaw)*reach;v.y+=lift;
  if(v.y>=1650||v.y<=airFloor(v.x,v.z)+1.85)a.lift=0
 }
 clipFlight(h);showBoundary(a.walls);
 cam.rotation.set(-a.pitch,-a.yaw,0,'YXZ');cam.updateMatrixWorld();
 sky.position.copy(v);world.fog.density=(wx.night?.00145:.00099+wx.rain*.00045)/(1+height*.00175);
 // 場景和車隊在進入飛行時就定位，移動期間不更換模型或地表索引。
 renderer.render(world,cam);airOverlay();a.dirty=false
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
 const a=flight,v=airCam.position,base=max(5,v.y-airFloor(v.x,v.z)+a.lift);
 a.lift=clamp(a.lift+base*(exp(clamp(delta,-.68,.68))-1),-max(3,v.y-airFloor(v.x,v.z)-1.85),1650-v.y);a.dirty=true
}
function flightMark(q){
 flight.point=q;placeFlight(flightSpots(q,'cp'))
}
$('airLines').onclick=()=>{$('airLines').setAttribute('aria-pressed',flight.lines=!flight.lines);flight.dirty=true};
$('airSpot').onchange=e=>{let t=scout.points[Number(e.target.value)];if(t)flightMark(t);else airHome();e.target.blur()};
$('airTop').onclick=bird;$('airReset').onclick=airHome;$('airBack').onclick=leaveFlight;
$('airMini').onpointerdown=e=>{
 const c=e.currentTarget,t=pointerUV(e,c),a=flight;
 let x=(t.x-c.clientWidth*.5)/a.miniScale-150,z=(t.y-c.clientHeight*.5)/a.miniScale+664;
 const v=airCam.position;
 let alt=clamp(v.y-airFloor(v.x,v.z),48,180);
 x=clamp(x,X0,X0+landWidth);z=clamp(z,Z0,Z0+landDepth);
 const top=a.top;a.point=null;$('airSpot').value='-1';let pitch=max(.66,a.pitch),gap=alt/Math.tan(pitch);
 placeFlight({x:x-gap*sin(a.yaw),y:airFloor(x,z)+alt,z:z+gap*cos(a.yaw),yaw:a.yaw,pitch});if(top)setBird(true)
};
flyCanvas.addEventListener('wheel',e=>{e.preventDefault();flyZoom(e.deltaY*(e.deltaMode?.075:.0021))},{passive:false});
flyCanvas.onpointerdown=e=>{
 if(mode!=='fly'||e.button!==0)return;
 if(e.pointerType==='mouse'){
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
 const q=pointerUV(e,flyCanvas),before=pairTouch(a.drag);
 a.drag.set(e.pointerId,q);const after=pairTouch(a.drag);
 if(before&&after){flyZoom(Math.log(before.gap/after.gap));return}
 turnFlight(q.x-t.x,q.y-t.y,.0046)
};
flyCanvas.onpointerup=flyCanvas.onpointercancel=flyCanvas.onlostpointercapture=e=>flight.drag.delete(e.pointerId);
for(let btn of document.querySelectorAll('[data-fly]')){
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);flight.held.set(btn.dataset.fly,e.pointerId);btn.classList.add('down')};
 btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>{flight.held.delete(btn.dataset.fly);btn.classList.remove('down')}
}
function surveyKey(e){
 const k=e.code;
 if(e.metaKey||e.altKey||e.ctrlKey)return;
 if(k==='Escape'||k==='KeyF'){
  e.preventDefault();if(e.repeat)return;
  if(mode==='fly'){
   if(k==='Escape')releaseAirMouse();else leaveFlight()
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
