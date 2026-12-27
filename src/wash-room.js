// 門外小景使用門框的局部座標。與騎乘共用天候設定，不在車庫建置整座林場。
function washYard(wall,entrance){
 const yard=group(wall),land=group(yard),road=group(yard),lights=group(yard),wet=group(yard);
 lights.name='Street lights';wet.name='Puddles';road.name='Asphalt';
 yard.name=entrance?'Wash entrance yard':'Wash exit yard';
 const sky=mesh(yard,new T.PlaneGeometry(76,25),new T.MeshBasicMaterial(),-27,9,0);
 sky.rotation.y=PI/2;
 const crown=new T.IcosahedronGeometry(1,0);
 let seed=entrance?738:249;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 function rock(parent,c,x,y,z,w,h,d){
  const obj=mesh(parent,crown,c,x,y,z);
  obj.scale.set(w,h,d);obj.rotation.y=rand()*PI
 }
 for(let j=-5;j<=5;j++){
  rock(land,0x709781,-21,0,j*4,4,4+rand()*2.4,7);
  rock(land,0x406f55,-16,0,j*3,3,1.8+rand()*2.2,4)
 }
 box(land,0x718844,-15,-.14,0,10,.27,40);
 for(let i=0;i<24;i++){
  const z=(i-12)*1.25+rand(),x=-11-rand()*3,h=2+rand()*2;
  rod(land,0x604d39,[x,0,z],[x+.22,h,z-.14],.14,.067,6);
  for(let j=0;j<3;j++)rock(land,[0x27543a,0x4d793d,0x84a74f][j],x+.35*j,h+j*.37-.5,z+rand()-.5,1.42,1.14,1.52);
  rock(land,i%2?0x72953f:0x3a6534,-10.8,.26,z,1,.46+rand()*.47,1.34)
 }
 box(road,0x7e827e,-6.53,-.061,0,7.25,.098,34);
 for(const s of [-1,1]){
  box(road,0xf3c056,-4.07,-.008,s*1.17,2.36,.012,.059);
  box(road,0xf1eedb,-7.65+s*2.02,-.009,0,.075,.012,32)
 }
 for(let i=-7;i<=7;i++){
  box(road,0xffc662,-7.7,-.008,i*2,.077,.01,1.08);
  box(land,0x75858b,-10.19,.32,i*2,.106,.65,.13);
  box(land,0xf8aa36,-10.03,.64,i*2,.055,.102,.14)
 }
 box(land,0xc4c9bc,-10.12,.53,0,.095,.19,32);
 box(land,0xe6e7c9,-10.07,.617,0,.06,.04,32);
 // 路燈和燈下的暖色反光留在室外，避免改變洗車間的工作燈。
 for(let i=-1;i<=1;i++){
  const z=i*7+(entrance?-3.16:3.16);
  box(land,0x47565d,-9.92,1.29,z,.12,2.58,.12);
  box(land,0x47565d,-9.28,2.55,z,1.36,.083,.11);
  box(land,0x253339,-8.66,2.51,z,.92,.12,.31);
  box(lights,0xffe5a5,-8.66,2.43,z,.84,.055,.27);
  for(let j=0;j<3;j++)box(land,j%2?0x20262b:0xffb944,-9.91,.55+j*.21,z,.14,.205,.14);
  for(let j=0;j<5;j++)rock(lights,0xffb960,-8.7+j*.86,-.002,z+(rand()-.5)*.4,.25,.007,(5-j)*.126)
 }
 for(let j=0;j<34;j++){
  const x=-3.62-rand()*5.9,z=(rand()-.5)*14;
  rock(wet,0x98bac6,x,-.006,z,.15+rand()*.54,.006,.18+rand()*.59);
  rock(wet,0xdfe8dc,x+.08,-.002,z,.03,.005,.12+rand()*.22)
 }
 for(const batch of [land,road,lights,wet]){
  bake(batch);
  const mesh=batch.children[0];
  mesh.material=new T.MeshBasicMaterial({vertexColors:true});
  if(batch===land){
   // 把迎光面及樹冠下方的明暗差烘焙成頂點色，不增加即時光源。
   const {normal,color}=mesh.geometry.attributes;
   for(let i=0;i<color.count;i++){
    const light=.54+.46*max(0,.37*normal.getX(i)+.84*normal.getY(i)-.39*normal.getZ(i));
    color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
   }
  }
 }
 const paint=batch=>batch.children[0].material;
 const count=460,geo=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array(count*6),3);
 geo.setAttribute('position',v.setUsage(T.DynamicDrawUsage));
 for(let i=0;i<count;i++)v.setXYZ(i*2,-3.28-rand()*7,rand()*4,rand()*13-6.5);
 const rain=put(yard,new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false})));
 rain.frustumCulled=false;
 function weather(w){
  const {night,rain:r,film}=w,mud=w.id===2;
  sky.material.color.set(w.sunset?0xffbd86:night?0x132342:mud?0xc6d6ce:0x87d3ff).lerp(C(night?0x0a1023:0x879ba9),r);
  paint(land).color.set(w.sunset?0xffc593:night?0x3d5288:mud?0xd1d9bf:0xffffff).lerp(C(night?0x243657:0x95abc4),r);
  paint(road).color.set(w.sunset?0xe3b1a2:night?0x475777:mud?0xc48d69:0xffffff).lerp(C(night?0x27384b:0x556780),r);
  wet.visible=film>0;
  paint(wet).color.set(night?0x42537a:mud?0xcca37a:0xa1b9ca);
  lights.visible=night;
  rain.visible=r>0;
  geo.setDrawRange(0,2*round(count*r));
  rain.material.color.set(night?0xb4d5fc:0xeffbff);
  rain.material.opacity=(night?.39:.48)+r*.23
 }
 function display(open,dt){
  yard.visible=open>0;
  if(!yard.visible||!rain.visible||!wall.visible||!dt)return;
  for(let i=0;i<geo.drawRange.count;i+=2){
   const y=(v.getY(i)+4-dt*(6+i%5))%4;
   v.setY(i,y);v.setXYZ(i+1,v.getX(i),y+.25,v.getZ(i)+.056)
  }
  v.needsUpdate=true
 }
 return {weather,display}
}
// 洗車間為單向動線。入口在 +Z、出口在 -Z。門片在門框後方滑行，升起時由上方牆體遮住。
function rollUpDoor(wall,entrance){
 const top=2.62,wide=2.78;
 const yard=washYard(wall,entrance);
 for(const s of [-1,1]){
  box(wall,0x456268,-2.94,1.9,s*2.24,.12,3.8,1.64);
  for(let j=1;j<=13;j++)box(wall,0x385259,-2.87,j*.27,s*2.24,.012,.009,1.6);
  box(wall,0x253e44,-2.85,.28,s*2.24,.08,.56,1.6);
  box(wall,0xf18a48,-2.84,.6,s*2.24,.09,.052,1.6);
  box(wall,0x132a31,-2.91,1.34,s*1.395,.24,2.68,.115);
  box(wall,0x9caeb0,-2.782,1.34,s*1.395,.026,2.68,.045);
 }
 box(wall,0x334d54,-2.85,4.12,0,.1,3,3.1);
 box(wall,0x162932,-2.81,2.8,0,.4,.36,3.14);
 box(wall,0x637779,-2.595,2.975,0,.04,.04,3.14);
 label(wall,entrance?'入口   IN':'出口   OUT','#f0fcf7',-2.594,2.8,0,.97,.23,1,0,'#162932','bold 81px Arial');
 const signal=box(wall,new T.MeshBasicMaterial({color:0xffb348}),-2.59,2.79,1.13,.025,.085,.22);
 const curtain=group(wall);
 curtain.name=entrance?'Wash entrance shutter':'Wash exit shutter';
 // 一體烘焙後整片平移，保持每片固定高度及下緣的防夾膠條。
 for(let j=0;j<20;j++){
  const y=(j+.5)*top/20;
  box(curtain,0x354b52,-3,y,0,.045,top/20+.001,wide);
  box(curtain,entrance?0x819494:0x62797e,-2.966,y,0,.032,.119,wide);
  box(curtain,0xabbaaf,-2.946,y+.046,0,.011,.012,wide);
  box(curtain,0x465e62,-2.946,y-.052,0,.011,.012,wide)
 }
 for(const s of [-1,1]){
  box(curtain,0x19343b,-2.925,1.37,s*.69,.05,.42,1);
  box(curtain,0x92b6bb,-2.894,1.37,s*.69,.017,.33,.91);
  box(curtain,0xc3d4cc,-2.883,1.501,s*.69,.014,.024,.91)
 }
 box(curtain,0x15272e,-2.95,.048,0,.125,.096,wide);
 box(curtain,0xf29446,-2.875,.16,0,.035,.115,wide);
 for(let j=-8;j<=8;j++)box(curtain,0x263b43,-2.851,.16,j*.158,.013,.131,.072,-.54);
 bake(curtain);
 return {weather:yard.weather,move(fraction,dt){
  yard.display(fraction,dt);
  curtain.position.y=fraction*(top+.03);
  curtain.visible=fraction<1;
  signal.material.color.setHex(fraction>=1?0x72f6ae:fraction<=0?0x71888a:0xffac49)
 }}
}
// 四面固定牆體。相機走到外側時只隱藏相機穿越的那面牆。
function makeWashRoom(){
 const bay=group(garage),walls=[],doors=[],racks=[],ray=new T.Raycaster();
 const colors=[0x3398ce,0x25ac7e,0x7ed0de,0xeb9942],names=['高壓水槍','泡沫槍','低壓水槍','高壓風槍'];
 box(bay,0x526566,0,-.06,0,9,.09,5.84);
 for(let j=-6;j<=6;j++){
  box(bay,0x354b50,0,-.011,j*.48,6,.009,.009);
  box(bay,0x354b50,j*.48,-.011,0,.009,.009,6)
 }
 for(const s of [-1,1]){
  box(bay,0x243135,s*.87,-.006,0,.26,.01,5.8);
  for(let j=-42;j<=42;j++)box(bay,0x768c8a,s*.87,0,j*.068,.23,.012,.034);
  box(bay,0xe8ab46,s*1.17,-.003,0,.05,.012,5.8)
 }
 bake(bay);
 for(let i=0;i<4;i++){
  const wall=group(bay);walls.push(wall);wall.rotation.y=i*PI/2;
  // 直式畫面會看到門箱上緣，四面用同高的上牆收邊。
  box(wall,0x263d46,-2.94,4.76,0,.12,2,6.1);
  box(wall,0x192d34,-2.81,3.72,0,.24,.17,5.98);
  box(wall,0xb5dbda,-2.68,3.7,0,.012,.029,4.85);
  if(i%2)doors.push(rollUpDoor(wall,i===1));
  else{
   box(wall,0x314c52,-3,1.65,0,.12,4.5,6.14);
   for(let col=-5;col<=5;col++){
    box(wall,0x627a79,-2.92,1.82,col*.54,.03,3.68,.532)
   }
   for(let j=1;j<=13;j++)box(wall,0x385259,-2.9,j*.27,0,.012,.009,6);
   box(wall,0x253e44,-2.88,.28,0,.08,.56,6);
   box(wall,0xf18a48,-2.86,.6,0,.09,.052,6);
  }
  for(let s of [-1,1]){
   const z=s*(i%2?1.53:2.56);
   box(wall,0x142d35,-2.83,1.57,z,.15,3.14,.17);
   box(wall,0xd4fff9,-2.74,1.7,z,.03,2.02,.062)
  }
  if(i===0)for(let j=0;j<4;j++){
   // 設備與命中區共用同一個固定座。色帶、瓶身和噴嘴對應流程圖示。
   const z=[2.09,1.48,-1.48,-2.09][j],c=colors[j],rack=group(wall,-2.75,1.38,z);
   box(rack,0x192e35,0,-.08,0,.17,.96,.54);
   box(rack,c,.091,.35,0,.016,.054,.51);
   label(rack,names[j],'#effffd',.095,.21,0,.44,.12,1,0,'#193237','bold 85px Arial');
   const tool=group(rack);tool.name='Rack tool '+j;
   for(let k=0;k<2;k++)ring(tool,j===3?0xd64426:j===2?0x239f99:0x1a2328,.098+.036*k,-.62,0,.234,.024);
   if(j===3||j===2){
    const gun=j===2?rinsePistol(tool):airPistol(tool);
    gun.position.set(.13,.03,-.16);gun.rotation.x=.32;
    pipe(tool,j===2?0x239f99:0xd64426,[[.13,-.22,.084],[.13,-.34,.13],[.13,-.42,.12]],.01)
   }else{
    rod(tool,steel,[.13,.04,.19],[.13,-.08,-.065],.018);
    rod(tool,c,[.13,.04,.19],[.13,.065,.234],.024);
    box(tool,c,.13,-.085,-.074,.083,.097,.19,.34);
    rod(tool,0x161e23,[.13,-.1,-.12],[.13,-.31,-.09],.034);
    if(j===1)rod(tool,0xefffea,[.13,-.04,.1],[.13,-.25,.1],.049,.075);
   }
   bake(tool);bake(rack);
   const edge=box(rack,new T.MeshBasicMaterial({color:0xff862d}),.11,-.5,0,.028,.05,.5);
   const hit=box(rack,new T.MeshBasicMaterial({visible:false}),.15,-.13,0,.18,1.08,.56);
   racks.push({edge,hit,tool})
  }
  if(i===2){
   label(wall,'GH   /   01','#d3e3da',-2.87,1.75,-1.62,1.08,.35);
   for(let j=0;j<5;j++)box(wall,0xfa883f,-2.86,1.29,-1.9+j*.14,.04,.3,.069,-.4)
  }
  bake(wall)
 }
 return {bay,weather(w){for(const door of doors)door.weather(w)},
  setDoors(entry,exit,dt=0){doors[0].move(entry,dt);doors[1].move(exit,dt)},display(camera,active,inUse){
  walls.forEach(w=>{w.visible=camera.position.x*cos(w.rotation.y)-camera.position.z*sin(w.rotation.y)>-2.25});
  racks.forEach(({edge,tool},i)=>{edge.visible=i===active;tool.visible=i!==inUse})
 },hit(camera,x,y,id){
  if(!walls[0].visible||!racks[id])return false;
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
  return ray.intersectObject(racks[id].hit,false).length>0
 }}
}
