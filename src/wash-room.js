// 洗車間為單向動線。入口在 +Z、出口在 -Z。門片在門框後方滑行，升起時由上方牆體遮住。
function rollUpDoor(wall,entrance){
 const top=2.62,wide=2.78;
 // 切開牆體，僅保留左右立牆與門楣。門檻外是一段有燈光和地面標線的車道。
 for(const s of [-1,1]){
  box(wall,0x456268,-2.94,1.9,s*2.24,.12,3.8,1.64);
  for(let j=1;j<=13;j++)box(wall,0x385259,-2.87,j*.27,s*2.24,.012,.009,1.6);
  box(wall,0x253e44,-2.85,.28,s*2.24,.08,.56,1.6);
  box(wall,0xf18a48,-2.84,.6,s*2.24,.09,.052,1.6);
  box(wall,0x132a31,-2.91,1.34,s*1.395,.24,2.68,.115);
  box(wall,0x9caeb0,-2.782,1.34,s*1.395,.026,2.68,.045);
  box(wall,0x39545b,-5.85,1.55,s*1.7,5.76,3.1,.12);
  box(wall,0xc17f40,-5.85,.61,s*1.627,5.76,.072,.025);
  box(wall,0xe0aa5b,-5.74,-.003,s*1.17,5.72,.013,.05);
  for(let j=0;j<3;j++){
   const x=-3.9-j*1.9;
   box(wall,0x243a42,x,1.5,s*1.59,.16,3,.1);
   box(wall,0xe4fff8,x,1.52,s*1.526,.063,1.8,.032)
  }
 }
 box(wall,0x304649,-5.81,-.062,0,5.78,.094,3.41);
 box(wall,0x20363b,-5.84,3.04,0,5.72,.11,3.41);
 for(let j=0;j<3;j++){
  box(wall,0xe7fef4,-3.97-j*1.9,2.969,0,.22,.04,2.48);
  box(wall,0x24383c,-4.5-j*1.47,-.011,0,.02,.004,3.2)
 }
 box(wall,0x48646a,-8.7,1.53,0,.16,3.1,3.5);
 label(wall,'GARAGE','#d4f4ee',-8.58,1.56,0,1.14,.28,1,0,'#243c40','bold 76px Arial');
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
 return fraction=>{
  curtain.position.y=fraction*(top+.03);
  curtain.visible=fraction<1;
  signal.material.color.setHex(fraction>=1?0x72f6ae:fraction<=0?0x71888a:0xffac49)
 }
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
   for(let k=0;k<2;k++)ring(rack,0x1a2328,.098+.036*k,-.62,0,.234,.024);
   rod(rack,steel,[.13,.04,.19],[.13,-.08,-.065],.018);
   rod(rack,c,[.13,.04,.19],[.13,.065,.234],j===2?.04:.024);
   box(rack,c,.13,-.085,-.074,.083,.097,.19,.34);
   rod(rack,0x161e23,[.13,-.1,-.12],[.13,-.31,-.09],.034);
   if(j===1)rod(rack,0xefffea,[.13,-.04,.1],[.13,-.25,.1],.049,.075);
   bake(rack);
   const edge=box(rack,new T.MeshBasicMaterial({color:0xff862d}),.11,-.5,0,.028,.05,.5);
   const hit=box(rack,new T.MeshBasicMaterial({visible:false}),.15,-.13,0,.18,1.08,.56);
   racks.push({edge,hit})
  }
  if(i===2){
   label(wall,'GH   /   01','#d3e3da',-2.87,1.75,-1.62,1.08,.35);
   for(let j=0;j<5;j++)box(wall,0xfa883f,-2.86,1.29,-1.9+j*.14,.04,.3,.069,-.4)
  }
  bake(wall)
 }
 return {bay,setDoors(entry,exit){doors[0](entry);doors[1](exit)},display(camera,active){
  walls.forEach(w=>{w.visible=camera.position.x*cos(w.rotation.y)-camera.position.z*sin(w.rotation.y)>-2.25});
  racks.forEach(({edge},i)=>edge.visible=i===active)
 },hit(camera,x,y,id){
  if(!walls[0].visible||!racks[id])return false;
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
  return ray.intersectObject(racks[id].hit,false).length>0
 }}
}
