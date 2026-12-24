// 頂湖圍牆內遠景。依道路內緣和航照概括場地形狀，和可騎乘的道路分開。
// 按南北位置估算東西界。北側保留原有廠房與巷口，南側貼合既有折牆。
function insideYard(x,z){
 if(z<=-355||z>=-10||x<=0||x>=453)return false;
 const west=z<-310?mix(24,10,(z+355)/45):max(0,(-z-85)*.043);
 const east=z<-212?mix(390,453,(z+355)/143):
  z<-145?mix(453,342,(z+212)/67):z<-40?mix(342,310,(z+145)/105):
  mix(310,250,(z+40)/30);
 return x>west&&x<east&&(x>148?z<mix(-15,-10,clamp((x-148)/102)):z<southWall(x)-.8)
}
const yardRows=[[-294,44,5],[-251,42,10],[-204,42,10],[-151,43,10],[-100,40,9],[-57,30,8]];
// 灰褐色碎石坪之間留出淺色鋪面，靠牆轉成土坡與不連續的草帶。
function yardGravel(x,z,c,dirt,stone,asphalt,grass){
 const patch=sin(.078*x+.051*z)*cos(.19*z)+.51*sin(.17*x-.24*z);
 const edge=min(x-11+z*.028,-z-19,z+346,355-x+.27*(z+218));
 const green=1-smooth(-3,13,edge+6*patch);
 c.copy(dirt).lerp(asphalt,.37+.1*patch).lerp(grass,.71*green);
 for(const [line,left,n] of yardRows){
  const d=z-line,u=x-left;
  if(d< -14||d>26||u< -4||u>28*n+4)continue;
  const track=abs(d-22)<2.7||abs(u-28*round(u/28))<1.75;
  if(track)c.lerp(stone,.35);
  else{
   c.lerp(asphalt,.22+.18*cos(u*.63)*sin(d*.45)+.1*patch);
   if(abs(d-8)<5&&abs(u%28-14)<10)c.multiplyScalar(.64)
  }
  break
 }
}
function yardScenery(){
 // 遠景共用靜態批次，每列可獨立剔除。沒有碰撞體或額外通行路線。
 const cement=0xb1ada0,alloy=0x909493,shadowSteel=0x646b6c;
 for(const [x,z,w,d,h] of [[259,-319,53,28,9.8],[304,-311,19,20,6.5],[355,-266,18,34,7.3]]){
  const block=new T.Group();
  box(block,0xbeb9aa,0,h*.5-1,0,w,h+2,d);
  box(block,0x89877f,0,h,0,w+.72,.55,d+.72);
  box(block,0x524f4b,0,h+.31,0,w-1.4,.14,d-1.4);
  box(block,0xa6a69c,w*.26,h+1.16,d*.25,7,2.1,5);
  for(let s of [-1,1]){
   box(block,0x696e6b,0,h*.74,s*d*.5,w-.64,1.58,.12);
   for(let i=-w*.5+1;i<w*.5;i+=4.4)box(block,cement,i,h*.5,s*d*.5,.46,h,.49);
   box(block,0xd3cfc1,s*w*.5,h-.49,0,.24,.45,d)
  }
  bake(block);
  const building=block.children[0];
  building.name='Yard roof';building.userData.parking=true;building.castShadow=building.receiveShadow=true;
  building.geometry.translate(x,getHeight(x,z),z);building.geometry.computeBoundingSphere();
  world.add(building);chunks.push(building)
 }
 // 灰色構架與淺色基座，只保留牆上方辨認得到的輪廓。
 for(const [z,x0,bays] of yardRows){
  const row=new Batch(),top=getHeight(x0+30,z)+(z<-200?12:10.5);
  for(let j=0;j<=bays;j++){
   const x=x0+j*28,y=getHeight(x,z),base=[x,y-1,z];
   row.log(base,[x,y+1.1,z],1.45,1.36,cement,4);
   for(const s of [-1,1]){
    row.log([x+s*.81,y,z],[x+s*.49,top,z],.21,.15,alloy,4);
    for(let k=0;k<3;k++){
     const h=top-3*k;
     row.log([x+s*.59,h,z],[x-s*.63,h-3,z],.083,.083,shadowSteel,4)
    }
   }
   if(j===bays)continue;
   for(let k=0;k<=1;k++)row.log([x,top-k,z],[x+28,top-k,z],.14,.14,alloy,4);
   for(let k=0;k<12;k++){
    const p=x+k*28/12;
    row.log([p,top-k%2,z],[p+28/12,top-1+k%2,z],.073,.073,shadowSteel,3)
   }
   // 深色底座和橫向剪影，讓俯瞰時仍能辨識列與列之間的空地。
   const floorY=getHeight(x+14,z+8),cap=floorY+(j%3===1?2.25:1.2);
   const corners=[[x+5,z+5],[x+23,z+5],[x+23,z+11],[x+5,z+11]];
   const low=corners.map(([a,b])=>[a,floorY-1,b]),high=corners.map(([a,b])=>[a,cap,b]);
   for(let k=0;k<4;k++){
    const next=(k+1)%4;
    row.tri(low[k],high[k],low[next],shadowSteel);
    row.tri(high[k],high[next],low[next],shadowSteel)
   }
   row.tri(high[0],high[2],high[1],alloy);row.tri(high[2],high[0],high[3],alloy);
   row.log([x+5,cap+2.3,z+8],[x+23,cap+2.3,z+8],.19,.19,shadowSteel,4);
   for(let i=0;i<3;i++){
    const a=x+6+8*i,b=z+8,foot=getHeight(a,b),h=cap+2.36;
    row.log([a,foot-.72,b],[a,h,b],.54,.44,cement,5);
    row.log([a,h,b],[a,h+1.44,b],.27,.21,shadowSteel,6);
    row.log([a,h+1.44,b],[a,h+1.72,b],.4,.4,cement,5)
   }
  }
  row.finish().name='Yard skyline'
 }
 // 牆背的低植栽留出轉角混凝土挑梁，避免在車道中央生樹。
 const edge=new Batch();
 for(let i=0;i<39;i++){
  const x=12+i*3.5,z=southWall(x)-3.7;
  if(i%9<6)edge.rock([x,getHeight(x,z)+1.46,z],2.8,1.83+.78*sin(i),2.36,i%2?0x506239:0x687546,i);
  const a=4+.24*i,b=-44-6.8*i;
  edge.rock([a,getHeight(a,b)+1.9,b],2.8,2.3+.89*sin(i*2),3.9,i%3?0x516b42:0x38553c,i)
 }
 edge.finish(canopyMaterial).userData.parking=true
}
