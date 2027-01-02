function yardScenery(){
 // 只保留入口折牆附近的場坪與樹列。
 const strips=new Batch();
 function paving(x1,z1,x2,z2,color){
  const u=[x1,getHeight(x1,z1)+.09,z1],v=[x2,getHeight(x2,z1)+.09,z1],
   a=[x1,getHeight(x1,z2)+.09,z2],b=[x2,getHeight(x2,z2)+.09,z2];
  strips.tri(u,a,v,color);strips.tri(a,b,v,color)
 }
 for(let z=-64;z<-32;z+=4)paving(23,z,29,z+4,0xb4ad98);
 for(let x=18;x<59;x+=4)for(let z=-43;z<-24;z+=4)paving(x,z,x+4,z+4,0xab6c49);
 strips.finish().name='Yard aprons';
 const green=new Batch();
 function verge(x,z,k,i){
  const y=getHeight(x,z);
  green.log([x,y-.45,z],[x,y+k*.94,z],.23,.14,0x605143,5);
  green.rock([x,y+k,z],k*.62,k*.69,k*.73,i%3?0x425e37:0x698040,i*1.2);
  green.rock([x+1.6,y+k*.74,z-.89],k*.56,k*.53,k*.45,0x567039,i)
 }
 for(let i=0;i<12;i++){
  if(i%7>1)verge(74+i*6.2,-27-3*sin(i*.4),3.6+1.2*cos(i),i);
 }
 green.finish(canopyMaterial).name='Yard green belts';
 // 牆背的低植栽留出轉角混凝土挑梁，避免在車道中央生樹。
 const edge=new Batch();
 for(let i=0;i<39;i++){
  const x=12+i*3.5,z=southWall(x)-3.7;
  if(i%9<6)edge.rock([x,getHeight(x,z)+1.46,z],2.8,1.83+.78*sin(i),2.36,i%2?0x506239:0x687546,i);
  const a=4+.24*i,b=-44-6.8*i;
  if(b>Z0+5)edge.rock([a,getHeight(a,b)+1.9,b],2.8,2.3+.89*sin(i*2),3.9,i%3?0x516b42:0x38553c,i)
 }
 edge.finish(canopyMaterial).userData.parking=true
}
