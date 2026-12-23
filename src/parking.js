// 入口朝南，左側是回程線。座標與街景、車友影像的對照見 docs/trail.md。
// 僅建置一次。合併靜態車輛，樹幹與車身共用林道的近距離碰撞索引。
function parkingArea(){
 const saved=seed;seed=82419;
 const grove=new Batch(),leaves=new Batch();
 const bark=[0x665845,0x75644c,0x574d3e],green=[0x456432,0x6a803d,0x4f743a,0x36532d];
 for(const side of [-1,1]){
  for(const z of [-7.4,-1.5,3.3,10.9,15.7,20.8]){
   const x=-.224*z+side*(5.35-.069*max(0,z-8)),y=getHeight(x,z),tone=pick(bark);
   const foot=[x,y-.22,z],fork=[x-.24*side,y+range(1.55,2.21),z+.14];
   grove.log(foot,fork,.44,.30,tone,10);trunk(foot,fork,.44,.3);
   for(let i=0;i<7;i++){
    const a=i*TAU/7,dx=cos(a),dz=sin(a),u=x+1.2*dx,v=z+1.2*dz;
    const root=[x+.32*dx,y+.22,z+.32*dz];
    grove.log(root,[u,getHeight(u,v)-.07,v],.14,.035,tone,6);
    grove.log(root,[fork[0]+.27*dx,fork[1],fork[2]+.27*dz],.134,.091,pick(bark),6);
    // 低位分叉，中央保持淨高，較細的末枝才跨過通道。
    const mid=[x-.44*side+dx*1.42,y+range(3.05,4.3),z+dz*1.47];
    grove.log(fork,mid,.22,.11,tone,7);
    for(let k of [-1,1]){
     const tip=[x-side*1.76+dx*3.85+k*dz,y+range(5.14,7.38),z+3.53*dz-k*dx];
     grove.log(mid,tip,.114,.025,tone,5);
     grove.rock(tip,range(1.45,2.48),range(.86,1.52),1.89,pick(green),a)
    }
   }
  }
 }
 grove.finish().castShadow=true;
 for(let j=0;j<1450;j++){
  const z=range(-9,21),d=(rand()>.5?1:-1)*(5.36-5.24*rand()**2.7);
  const x=d-.224*z,y=getHeight(x,z)+.014,a=range(0,PI),u=cos(a)*.086,v=sin(a)*.086;
  leaves.tri([x-u,y,z-v],[x+v*.39,y+.017,z-u*.39],[x+u,y,z+v],pick([0x977753,0xc89f65,0xb28b57,0x765743,0x66492e]))
 }
 leaves.finish().userData.bed=true;
 // 頂湖六街東側圍牆轉向東，路口保留一片無門架的土坪。
 const wall=group(world,-2,getHeight(-2,-22),-22);sections.push(wall);
 function panel(x,z,along,part){
  const y=getHeight(x,z),tilt=along?PI/2:0;
  const piece=group(wall,x+2,y-wall.position.y,z+22);piece.rotation.y=tilt;
  const concrete=part===3||part===4?0xb8b9b1:pick([0x8d9089,0x979993,0xa6a79e]);
  box(piece,concrete,0,1.31,0,3.04,3.26,.24);
  box(piece,0x656961,0,.25,.02,3.04,.91,.26);
  box(piece,0x99998e,-1.46,1.39,0,.22,3.31,.38);
  box(piece,0xc5c6bc,0,2.98,0,3.06,.14,.38);
  for(const a of [-.128,.128]){
   for(let j=0;j<4;j++)box(piece,0x777a74,0,.95+.52*j,a,3,.014,.007);
   for(let j=0;j<6;j++)box(piece,0x494f47,-1.13+.41*j,.38,a*1.22,.09,.077,.013)
  }
  for(const dx of [-1.25,-.625,0,.625,1.25]){
   const a=x+(along?0:dx),b=z+(along?dx:0);
   trunk([a,y-.3,b],[a,y+3.06,b],.23,.23,5)
  }
 }
 for(let i=0;i<20;i++)panel(-2,-23.5-i*3,true,i);
 for(let i=0;i<9;i++)panel(-.5+i*3,-22,false,i);
 // 牆基排水溝和分段格柵，低於路緣，主通道保留雙向淨寬。
 for(let i=0;i<60;i++){
  const z=-22.5-i,x=-2.54,y=getHeight(x,z)-wall.position.y;
  box(wall,0x464a47,x+2,y+.019,z+22,.48,.045,1.02);
  box(wall,0x999d92,x+1.73,y+.037,z+22,.104,.109,1.02);
  if(i%5===0)for(let n=0;n<8;n++)box(wall,0x848984,x+2,y+.058,z+21.56+n*.124,.5,.037,.054)
 }
 bake(wall);
 const bank=new Batch();
 for(let i=0;i<54;i++){
  const z=-22-i*1.11,x=range(-10.5,-9.55),y=getHeight(x,z);
  for(let j=0;j<4;j++)bank.rock([x-rand(),y+range(.18,.67),z+rand()],range(.38,.99),range(.41,.84),.67,pick(green),rand()*PI);
  if(i%3===0){
   const foot=[x-1.48,y-.4,z],tip=[x-1.12,y+range(4.2,7.9),z+.63];
   bank.log(foot,tip,.26,.12,pick(bark),8);trunk(foot,tip,.26,.12);
   for(let n=0;n<4;n++)bank.rock([tip[0]+range(-1.8,1.8),tip[1]+rand(),z+range(-2,2)],2.7,1.8,2.5,pick(green),rand()*PI)
  }
 }
 bank.finish().castShadow=true;
 function park(d,z,yaw,van){
  const x=d-.224*z,l=van?1.36:.71,dx=sin(yaw),dz=cos(yaw);
  const level=t=>getHeight(x+t*dx,z+t*dz),y=(level(-l)+level(l))*.5;
  const m=group(world,x,y,z);sections.push(m);
  m.rotation.set(Math.atan((level(-l)-level(l))/(2*l)),yaw,van?0:.13,'YXZ');
  const r=van?.93:.34;
  for(let i=-2;i<=2;i++){
   const t=i*l*.53,a=x+dx*t,b=z+dz*t;
   trunk([a,level(t)-.2,b],[a,level(t)+(van?1.95:1.08),b],r,r,4)
  }
  shadow(m,0,0,van?3.1:1.12,van?5.86:2.67,.66).position.y=.034;
  return m
 }
 const van=park(-3.51,7,.21,true),pane=0x293943,paint=0xeae9e0;
 box(van,paint,0,.79,0,1.83,.93,4.49);
 box(van,pane,0,1.49,.096,1.77,.64,4.16);
 box(van,paint,0,1.89,.1,1.82,.18,4.24);
 box(van,pane,0,1.43,-2.039,1.73,.7,.08,-.28);
 for(let s of [-1,1]){
  box(van,dark,0,.41,s*2.27,1.87,.175,.12);
  box(van,dark,0,.73,s*2.256,.45,.17,.028);
  box(van,0xf9f1d1,s*.63,.88,-2.26,.46,.2,.04);
  box(van,0xb42818,s*.799,.99,2.26,.17,.44,.04);
  box(van,dark,s*.99,1.31,-1.76,.21,.18,.17);
  box(van,0x465051,s*.924,.61,0,.018,.07,4.42);
  for(const z of [-1.94,-.81,.59,1.97])box(van,paint,s*.888,1.49,z,.06,.68,.123);
  for(const z of [-.98,.41])box(van,dark,s*.931,1.08,z,.038,.043,.26);
  for(const z of [-1.36,1.36]){
   axle(van,black,s*.868,.327,z,.34,.181);
   axle(van,steel,s*.974,.327,z,.2,.042);
   axle(van,dark,s*1.001,.327,z,.081,.017)
  }
 }
 bake(van);
 for(const [d,z,yaw,col] of [[3.62,5.5,1.07,0xff681c],[3.75,7.05,.97,0xcc3523],[3.6,8.62,1.16,0xe2e1d0],[-3.47,13.52,-1.13,0x325db8]]){
  const m=park(d,z,yaw,false);
  for(const t of [-.71,.71]){
   ring(m,0x241f19,0,.333,t,.282,.061,22);
   ring(m,steel,0,.333,t,.237,.016,20);
   for(let i=0;i<8;i++)rod(m,steel,[0,.333,t],[0,.333+.24*cos(i*PI/4),t+.24*sin(i*PI/4)],.008);
   axle(m,0x677171,0,.333,t,.078,.13)
  }
  for(const s of [-1,1]){
   rod(m,steel,[s*.089,.33,-.71],[s*.089,1.11,-.37],.032);
   rod(m,steel,[s*.08,.33,.71],[s*.08,.44,.08],.036);
   rod(m,dark,[0,1.04,-.36],[s*.41,1.12,-.25],.022);
   box(m,col,s*.152,.72,-.17,.055,.21,.39,-.36)
  }
  box(m,0x3d4142,0,.5,0,.31,.38,.37);
  box(m,col,0,.793,-.13,.293,.265,.52,.21);
  box(m,black,0,.886,.268,.233,.106,.717,-.12);
  box(m,col,0,.934,.681,.183,.067,.435,-.139);
  box(m,col,0,.769,-.735,.185,.059,.578);
  box(m,white,0,.939,-.537,.226,.226,.116,-.32);
  rod(m,steel,[.17,.76,.23],[.17,.89,.72],.061);
  rod(m,dark,[-.09,.39,.07],[-.39,-.04,.17],.02);
  bake(m)
 }
 seed=saved
}
