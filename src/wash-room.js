// 四面固定牆體。相機走到外側時只隱藏相機穿越的那面牆。
function makeWashRoom(){
 const bay=group(garage),walls=[],racks=[],ray=new T.Raycaster();
 const colors=[0x3398ce,0x25ac7e,0x7ed0de,0xeb9942],names=['高壓水槍','泡沫槍','低壓水槍','高壓風槍'];
 box(bay,0x526566,0,-.06,0,9,.09,9);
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
  box(wall,0x314c52,-3,1.65,0,.12,4.5,6.14);
  for(let col=-5;col<=5;col++){
   box(wall,i%2?0x456268:0x627a79,-2.92,1.82,col*.54,.03,3.68,.532)
  }
  for(let j=1;j<=13;j++)box(wall,0x385259,-2.9,j*.27,0,.012,.009,6);
  box(wall,0x253e44,-2.88,.28,0,.08,.56,6);
  box(wall,0xf18a48,-2.86,.6,0,.09,.052,6);
  if(i%2){
   box(wall,0x1a343a,-2.84,1.4,0,.09,2.8,2.97);
   for(let j=0;j<18;j++)box(wall,i===1?0x768b89:0x52696e,-2.77,.07+j*.142,0,.06,.133,2.65);
   for(let s of [-1,1]){
    box(wall,0x19343b,-2.73,1.34,s*.72,.05,.48,1);
    box(wall,0x9ecbc6,-2.69,1.34,s*.72,.05,.38,.91)
   }
   label(wall,i===1?'入口   IN':'出口   OUT','#e2ffef',-2.69,2.12,0,.86,.26,1,0,'#263f43','bold 80px Arial')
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
 return {bay,display(camera,active){
  walls.forEach(w=>{w.visible=camera.position.x*cos(w.rotation.y)-camera.position.z*sin(w.rotation.y)>-2.25});
  racks.forEach(({edge},i)=>edge.visible=i===active)
 },hit(camera,x,y,id){
  if(!walls[0].visible||!racks[id])return false;
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
  return ray.intersectObject(racks[id].hit,false).length>0
 }}
}
