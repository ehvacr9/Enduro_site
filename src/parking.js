// 入口朝南，左側是回程線。座標與街景、車友影像的對照見 docs/parking.md。
// 南牆的轉折點供地圖、牆片、路肩及植被共用。
const southEdge=geoNodes[32].filter(([x])=>x>=44).map(([x,z])=>[x,z-3.7]);
const eastEnd=southEdge.at(-1)[0];
function southWall(x){
 if(x<=southEdge[0][0])return southEdge[0][1];
 for(let i=1;i<southEdge.length;i++){
  const [to,b]=southEdge[i];
  if(x<=to){
   const [from,a]=southEdge[i-1];
   return mix(a,b,(x-from)/(to-from))
  }
 }
 return southEdge.at(-1)[1]
}
function parkingArea(){
 const saved=seed;seed=82419;
 const grove=new Batch(),leaves=new Batch();
 const bark=[0x665845,0x75644c,0x574d3e],green=[0x456432,0x6a803d,0x4f743a,0x36532d];
 for(const side of [-1,1]){
  for(const z of [-7.4,-1.5,3.3,10.9,15.7,20.8]){
   if(side<0&&z>15)continue;
   if(side===1&&z===15.7)continue;
   const x=side===1&&z>20?5.88:-.224*z+side*(5.35+(z===-1.5?1.78:0)-.069*max(0,z-8)),y=getHeight(x,z),tone=pick(bark);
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
 const groveMesh=grove.finish(canopyMaterial);groveMesh.castShadow=groveMesh.userData.parking=true;
 for(let j=0;j<1450;j++){
  const z=range(-9,21),d=(rand()>.5?1:-1)*(5.36-5.24*rand()**2.7);
  const x=d-.224*z,y=getHeight(x,z)+.014,a=range(0,PI),u=cos(a)*.086,v=sin(a)*.086;
  leaves.tri([x-u,y,z-v],[x+v*.39,y+.017,z-u*.39],[x+u,y,z+v],pick([0x977753,0xc89f65,0xb28b57,0x765743,0x66492e]))
 }
 leaves.finish().userData.bed=true;
 // 沿西、南兩面建立牆片，南側折點跟隨柏油路外緣。
 const wall=group(world,-2,getHeight(-2,-22),-22);
 const bank=new Batch();
 function panel(x,z,tilt,part){
  const y=getHeight(x,z),dx=cos(tilt),dz=-sin(tilt);
  const piece=group(wall,x+2,y-wall.position.y,z+22);piece.rotation.y=tilt;
  const concrete=part<4?0xbcbcb5:pick([0x92918c,0x82817e,0x979793]);
  box(piece,concrete,0,1.31,0,3.08,3.26,.24);
  box(piece,part<4?0x858480:0x514f4b,0,.44,.02,3.08,1.41,.26);
  box(piece,0x8d8c83,-1.46,1.39,0,.22,3.31,.38);
  box(piece,0xb5b4a9,0,2.98,0,3.08,.14,.38);
  for(let j=0;j<5;j++){
   box(piece,0x666561,0,1.21+.36*j,.126,3,.013,.009);
   for(let k=0;k<3;k++)box(piece,0x77756e,-1.12+.88*k+(j%2)*.44,1.39+.36*j,.126,.012,.352,.008)
  }
  // 牆面雨痕、防護網與牆腳排水邊溝。近路口的幾片牆較淺。
  for(let j=0;j<4;j++){
   const h=range(.1,.76);
   box(piece,part<4?0x9fa09b:0x74746d,range(-1.3,1.3),2.89-h/2,.13,range(.018,.072),h,.01)
  }
  box(piece,0x4c5050,-1.45,3.39,0,.033,.87,.033);
  for(let j=0;j<4;j++)box(piece,0x565953,0,3.18+.19*j,0,3.06,.011,.011);
  box(piece,0x4a4944,0,.005,.39,3.06,.048,.46);
  box(piece,0x929185,0,.029,.62,3.06,.14,.11);
  if(part%3===1)for(let n=0;n<7;n++)box(piece,0x85877d,-.38+n*.122,.052,.39,.05,.044,.47);
  for(const t of [-1.25,-.625,0,.625,1.25]){
   const a=x+dx*t,b=z+dz*t;
   trunk([a,y-.3,b],[a,y+3.06,b],.23,.23,5)
  }
 }
 for(let i=0;i<20;i++)panel(-2,-23.5-i*3,-PI/2,i);
 for(let i=0;-.5+i*3<eastEnd;i++){
  const x=-.5+i*3;
  panel(x,southWall(x),-Math.atan((southWall(x+1.5)-southWall(x-1.5))/3),i)
 }
 // 西側溝沿有分離的方形水泥護塊，轉角保留樹下開口。
 for(let i=0;i<34;i++){
  const x=-9.09,z=-23-i*1.7,y=getHeight(x,z);
  box(wall,0x77776b,x+2,y-wall.position.y+.18,z+22,.42,.56,.69);
  box(wall,0xaca997,x+2,y-wall.position.y+.45,z+22,.45,.055,.71);
  trunk([x,y-.15,z],[x,y+.48,z],.37,.37,5)
 }
 // 街景可見的混凝土支承和挑梁，位於轉角牆內，翼板跨過牆頂。
 const pier=group(wall,3.42,0,-3.48);
 rod(pier,0xbcbab0,[0,-1.1,0],[0,6.18,0],2.26,2.26,24);
 for(const h of [3.57,4.56,5.58]){
  rod(pier,0x9c9c93,[0,h,0],[0,h+.042,0],2.29,2.29,24);
  box(pier,0xb76f5b,0,h+.23,2.266,1.1,.19,.04);
  box(pier,0xb76f5b,-2.266,h+.23,0,.04,.19,1.1)
 }
 box(pier,0xb0afa6,0,6.36,0,10.6,1.06,9.66);
 for(let i=-2;i<=2;i++){
  box(pier,0xb5b2a6,0,5.96,i*1.88,12.4,.81,.5);
  box(pier,0xcecabd,0,6.81,i*1.88,12.45,.42,1.91)
 }
 box(wall,0x383735,-.27,2.6,-1.5,.16,.49,.44);
 box(wall,0xefe8cf,-.36,2.6,-1.5,.032,.37,.3);
 // 南側靠林的矮護塊，中段留兩輛車長的缺口。
 for(let i=0;14+1.8*i<eastEnd;i++){
  const x=14+1.8*i;if(x>40&&x<60)continue;
  const z=southWall(x)+6.98,y=getHeight(x,z);
  box(wall,0x827c69,x+2,y-wall.position.y+.19,z+22,.58,.55,.4);
  trunk([x,y-.1,z],[x,y+.46,z],.32,.32,5)
 }
 // 進入土坪前可見方形鑄鐵水蓋。
 const cover=group(wall,5.43,getHeight(3.43,-14.6)-wall.position.y+.025,7.4);
 cover.rotation.x=-.047;
 box(cover,0x4d4842,0,0,0,.71,.035,.74);
 for(let i=0;i<9;i++)box(cover,0x776e61,0,.019,-.3+.075*i,.61,.018,.034);
 // 由停車區西望的深色門墩、交叉伸縮門與門前檢修蓋。主線從門外繞行。
 const gate=group(world,-9.35,getHeight(-9.35,19.95),19.95);
 gate.rotation.y=PI/2+.23;
 sections.push(gate);
 const grille=0x858782,rail=0x50544e;
 for(const sign of [-1,1]){
  const mid=sign*3.5;
  box(gate,0x504b47,mid,.59,0,2.58,1.76,.28);
  box(gate,0x796f63,mid,1.48,0,2.6,.065,.35);
  box(gate,0x3c4140,sign*2.18,.72,0,.09,1.58,.15);
  for(let j=0;j<4;j++){
   box(gate,0x6a6c61,mid,1.61+.17*j,0,2.6,.013,.013);
   box(gate,rail,sign*(2.24+.82*j),1.82,0,.038,.83,.038)
  }
  // 兩側圍網退入樹列。
  for(let j=0;j<4;j++){
   box(gate,rail,sign*4.75,1,-.22-j*2.34,.047,2.68,.047);
   box(gate,rail,sign*4.75,.58,-1.31-j*2.34,.106,1.62,2.4)
  }
  for(let j=0;j<5;j++)box(gate,rail,sign*4.75,1.49+.18*j,-4.74,.014,.015,9.5);
  const post=sign*2.65;
  box(gate,0x383934,post,1.06,.16,.21,.25,.076);
  box(gate,0xcabf9f,post,1.06,.213,.16,.185,.032)
 }
 for(let j=0;j<=13;j++){
  const x=-2.145+j*.33;
  for(const k of [-1,1])rod(gate,grille,[x-.144*k,.064,.04],[x+.144*k,1.216,.04],.018,.018,5);
  rod(gate,0xb8b9ac,[x,.099,.066],[x,1.284,.066],.02,.02,5);
  if(j<13){
   rod(gate,grille,[x,1.267,.066],[x+.165,1.36,.066],.023,.023,5);
   rod(gate,grille,[x+.165,1.36,.066],[x+.33,1.267,.066],.023,.023,5);
   for(let k of [-1,1])rod(gate,rail,[x,.62+k*.42,.09],[x+.33,.62-k*.42,.09],.014,.014,4)
  }
 }
 box(gate,rail,0,.08,0,4.44,.072,.135);
 rod(gate,0x4f514d,[2.96,0,-.4],[2.96,4.48,-.4],.063,.049,7);
 rod(gate,rail,[2.96,4.34,-.4],[2.42,4.46,.15],.029,.029,6);
 box(gate,0x4b504b,2.36,4.446,.19,.34,.081,.17);
 for(let i=-11;i<=11;i++){
  const d=i*.425,x=-9.35-sin(.23)*d,z=19.95-cos(.23)*d;
  trunk([x,gate.position.y-.25,z],[x,gate.position.y+1.48,z],.23,.23,5)
 }
 bake(gate);
 // 鋪面與蓋板共用坡度，微幅抬高避免深度閃爍。
 for(let j=-1;j<=1;j++){
  const x=-5.46-.35*j,z=19.2-1.55*j;
  const plate=group(wall,x+2,getHeight(x,z)-wall.position.y+.016,z+22);
  plate.rotation.set(-.031,0,-.009);
  box(plate,0xa19989,0,0,0,.99,.022,1.03);
  if(!j){
   rod(plate,0x444843,[0,.012,0],[0,.023,0],.402,.402,24);
   rod(plate,0x72736c,[0,.022,0],[0,.027,0],.36,.36,24)
  }else box(plate,0x565b56,0,.018,0,.59,.014,.76);
  for(let k=-5;k<=5;k++){
   const length=j?.72:2*sqrt(.35**2-(.05*k)**2);
   box(plate,j?0x939488:0x4f534e,k*.05,.03,0,.016,.006,length);
   if(!j)box(plate,0x4f534e,0,.03,k*.05,length,.006,.016)
  }
 }
 for(let i=0;i<6;i++){
  const x=-13.3-i*2.2,z=14.8+i*.53,y=getHeight(x,z);
  bank.log([x,y-.1,z],[x,y+3.4,z],.15,.086,pick(bark),6);
  bank.rock([x,y+3.72,z],1.15,2.37,1.27,0x405a32,.05)
 }
 // 南向林道口。車友照片中的兩段鏽斑板牆、舊箭頭，右側另有通往林下的土線。
 for(const [a,b] of [[-1.2,1.3],[3.8,7]]){
  const y=getHeight((a+b)/2,24),w=b-a;
  const sheet=group(wall,2+(a+b)/2,y-wall.position.y,46);
  box(sheet,0xc7c8be,0,.87,0,w,2.47,.108);
  box(sheet,0x979686,0,1.25,-.064,w,.054,.042);
  for(let i=0;i<18;i++){
   const h=range(.11,1.06);
   box(sheet,pick([0xb2a699,0xab8a70,0x98806e]),range(-.45,.45)*w,1.25-h/2,-.06,range(.01,.062),h,.014)
  }
  for(let x=a+.2;x<b;x+=.4)trunk([x,y-.25,24],[x,y+2.1,24],.22,.22,5)
 }
 const arrow=group(wall,2.56,getHeight(.05,24)-wall.position.y+1.51,45.91);
 box(arrow,0x955843,0,0,0,.043,.84,.013);
 for(const k of [-1,1])box(arrow,0x955843,k*.17,.26,0,.045,.49,.016,0,0,k*.81);
 for(let i=0;i<65;i++){
  const x=range(-2.6,-.92),z=range(24,26),y=getHeight(x,z)+range(.3,2.42);
  bank.rock([x,y,z],.56,.5,.59,pick(green),x);
  bank.rock([x,y+.25,z-.41],.2,.16,.18,pick([0xb64776,0xce668f,0x933f65]),x)
 }
 // 依每個物件的世界位置分區後合併，遠端路段不再以入口當作可見性判斷中心。
 const pieces=[],strips=new Map();
 wall.updateMatrixWorld(true);
 wall.traverse(o=>{if(o.isMesh)pieces.push(o)});
 for(const part of pieces){
  const e=part.matrixWorld.elements,x=32*floor(e[12]/32)+16,z=32*floor(e[14]/32)+16;
  const key=x+','+z;
  if(!strips.has(key)){
   const strip=group(world,x,0,z);
   strips.set(key,strip);sections.push(strip)
  }
  strips.get(key).attach(part)
 }
 world.remove(wall);
 // 追尾鏡頭從牆外看向起點時，沿用樹幹的局部遮擋處理。
 const concrete=solid.clone();concrete.onBeforeCompile=canopyMaterial.onBeforeCompile;
 for(const strip of strips.values()){
  bake(strip);
  for(const o of strip.children)if(o.material===solid)o.material=concrete
 }
 // 沿南牆行駛時，非靠牆一側是樹蔭與可短暫停車的路肩。
 for(let i=0;8+i*1.41<eastEnd;i++){
  const x=8+i*1.41,z=southWall(x)+range(8.1,9.3),y=getHeight(x,z);
  for(let j=0;j<4;j++)bank.rock([x+rand(),y+range(.16,.66),z+rand()],.81,range(.39,1.05),.78,pick(green),rand()*PI);
  if(i%3)continue;
  const foot=[x,y-.43,z],fork=[x+.32,y+2.7,z-.47];
  bank.log(foot,fork,.31,.19,pick(bark),7);trunk(foot,fork,.31,.19);
  for(let k of [-1,1]){
   const tip=[x+k*1.8,y+range(4.7,7.4),z-range(1.8,4.6)];
   bank.log(fork,tip,.19,.095,pick(bark),6);
   bank.rock(tip,3.4,2.04,3.43,pick(green),k)
  }
 }
 // 停車場北口延伸的兩株樹與林側灌木，避開入口的水蓋和車道。
 for(const [x,z] of [[-1.6,-12.2],[8.15,-12.3]]){
  const y=getHeight(x,z),foot=[x,y-.27,z],fork=[x+.18,y+1.76,z];
  bank.log(foot,fork,.29,.205,pick(bark),8);trunk(foot,fork,.29,.205);
  for(let i=0;i<7;i++){
   const a=i*TAU/7,tip=[x+2.8*cos(a),y+range(4.67,6.23),z+2.67*sin(a)];
   bank.log(fork,tip,.178,.064,pick(bark),6);bank.rock(tip,2.2,1.36,2.28,pick(green),a)
  }
 }
 for(let j=0;j<36;j++){
  const x=range(-10,-4),z=range(-14.5,-9.8);
  bank.rock([x,getHeight(x,z)+.39,z],.81,.66,.66,pick(green),x)
 }
 for(let i=0;i<54;i++){
  const z=-22-i*1.11,x=range(-10.5,-9.55),y=getHeight(x,z);
  for(let j=0;j<4;j++)bank.rock([x-rand(),y+range(.18,.67),z+rand()],range(.38,.99),range(.41,.84),.67,pick(green),rand()*PI);
  if(i%3===0){
   const foot=[x-1.48,y-.4,z],tip=[x-1.12,y+range(4.2,7.9),z+.63];
   bank.log(foot,tip,.26,.12,pick(bark),8);trunk(foot,tip,.26,.12);
   for(let n=0;n<4;n++)bank.rock([tip[0]+range(-1.8,1.8),tip[1]+rand(),z+range(-2,2)],2.7,1.8,2.5,pick(green),rand()*PI)
  }
 }
 // 實拍的板牆下緣埋在草叢中。只沿兩邊長蕨叢，中央單轍和左側回程口均留空。
 const vergeSeed=seed;
 for(let i=0;i<100;i++){
  const side=i%2?1:-1,z=range(21.8,30.8);
  const x=2.55+side*range(1.46,3.56)-.18*max(0,z-26);
  const q=nearest(x,z,true);
  if(q.dist<1.26||x<-.9&&z<24)continue;
  const y=getHeight(x,z),h=range(.21,.57),tone=pick([0x537036,0x405e2a,0x688840,0x6a7837]);
  for(let j=0;j<6;j++){
   const a=i+j*2.4,ux=cos(a)*h,uz=sin(a)*h;
   const root=[x,y-.04,z],tip=[x+ux,y+h*(.36+.071*j),z+uz];
   const ridge=[x+ux*.49,y+h*(.69+.064*j),z+uz*.49];
   for(let k of [-1,1]){
    const rib=[ridge[0]+uz*.14*k,ridge[1]-.05,ridge[2]-ux*.14*k];
    bank.tri(root,ridge,rib,tone);bank.tri(rib,ridge,tip,tone)
   }
  }
 }
 // 回程窄線兩側有土肩與露根。林下樹枝朝土坪伸展，保持下坡的視線。
 for(const [x,z,dir] of [[11.65,29,-1],[17.5,23,1],[10.58,23.6,-1],[13.96,16.9,1],[6.28,17.7,-1],[8.6,12,1]]){
  const y=getHeight(x,z),root=[x,y-.23,z],fork=[x+dir*.18,y+1.69,z+.2];
  bank.log(root,fork,.29,.17,pick(bark),9);trunk(root,fork,.29,.17);
  for(let j=0;j<6;j++){
   const a=j*1.047+z*.7,u=x+cos(a),v=z+sin(a);
   bank.log([x,y+.26,z],[u,getHeight(u,v)-.05,v],.103,.023,pick(bark),5);
   const joint=[x+1.28*cos(a),y+3.7,z+1.51*sin(a)];
   const tip=[x+3.63*cos(a)-.62*dir,y+range(5.3,6.65),z+3.31*sin(a)];
   bank.log(fork,joint,.16,.094,pick(bark),7);bank.log(joint,tip,.096,.019,pick(bark),5);
   bank.rock(tip,1.91,1.09,2.37,pick(green),a)
  }
 }
 // 35:07–35:12，林口短坎。低矮地被逐漸轉成有葉脈的大葉叢，中央保留一條裸土轍。
 for(let i=0;i<128;i++){
  const left=range(5.7,25.3),q=at(finish-left),side=i%2?1:-1;
  const [x,z]=offset(q,side*range(1.03,2.32));
  const clear=nearest(x,z,true).dist;
  if(clear<.95)continue;
  const y=getHeight(x,z),tall=left<13&&i%3===1;
  const h=tall?min(range(.96,1.58),(clear-.6)/.77):range(.14,.53);
  const root=[x,y-.05,z];
  for(let j=0;j<4;j++){
   const a=i+j*2.4,ux=cos(a)*h,uz=sin(a)*h;
   const stalk=[x+ux*.24,y+h*(.72+j*.09),z+uz*.24];
   const spine=[x+ux*.48,stalk[1]+.056,z+uz*.48];
   const tip=[x+ux*.77,stalk[1]-.22*h,z+uz*.77];
   const tone=pick([0x3d693d,0x467c46,0x5a883c,0x366334,0x718d44]);
   if(tall)bank.log(root,stalk,.018,.011,0x718438,4);
   for(const k of [-1,1]){
    const edge=[spine[0]+uz*.21*k,spine[1]-.1*h,spine[2]-ux*.21*k];
    const lobe=[stalk[0]+uz*.17*k,stalk[1]-.06*h,stalk[2]-ux*.17*k];
    const base=tall?stalk:root;
    bank.tri(base,lobe,edge,tone);bank.tri(base,edge,spine,tone);bank.tri(spine,edge,tip,tone)
   }
   if(tall)bank.log(stalk,tip,.012,.003,0x91ab69,3)
  }
 }
 // 土坎右側大樹伸向車道，枝幹高過戴安全帽的站姿騎士。
 const fanY=getHeight(8.6,12);
 for(let i=0;i<8;i++){
  const a=[8.6,fanY+1.7,12.2],b=[7.4+.34*i,fanY+3.7+i*.12,14.2];
  const c=[4.7+.64*i,fanY+4.05+.32*(i%3),16.3+.4*i];
  bank.log(a,b,.16,.108,0x544331,7);bank.log(b,c,.105,.036,0x615039,6);
  bank.rock(c,1.8,.74,1.64,pick(green),i)
 }
 for(const left of [9.4,10.6,12.8]){
  const q=at(finish-left),w=left===10.6?1:-1;
  let last;
  for(let j=0;j<=7;j++){
   const [x,z]=offset(at(q.s+.05*j),w*(1.18-j*.156));
   const tip=[x,getHeight(x,z)+.012*sin(3*j),z];
   if(last)bank.log(last,tip,.047-j*.004,.043-j*.004,0x75563b,6);
   last=tip
  }
 }
 seed=vergeSeed;
 const bankMesh=bank.finish(canopyMaterial);bankMesh.castShadow=bankMesh.userData.parking=true;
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
 // 路肩車輛依沿南牆往西的街景排列，保留路中央通行空間。
 function hatch(x,z,yaw,paint){
  const m=park(x+.224*z,z,yaw,true);
  box(m,0x202327,0,.345,0,1.68,.24,3.78);
  box(m,0x333b40,0,.398,2.047,1.78,.157,.164);
  box(m,0xc9c8bc,0,.621,2.078,.462,.172,.028);
  box(m,0x1c2023,0,1.402,1.68,1.69,.067,.22);
  box(m,paint,0,.611,0,1.79,.69,4.13);
  box(m,0x223038,0,1.074,.26,1.63,.63,2.73);
  box(m,0x28373e,0,1.103,-1.18,1.61,.094,1.06,-.63);
  box(m,paint,0,1.426,.29,1.67,.125,2.72);
  box(m,0x2b2d2d,0,.49,-2.085,.97,.32,.065);
  for(const s of [-1,1]){
   box(m,0xffedd1,.63*s,.791,-2.08,.47,.137,.048);
   box(m,0xb53d32,.66*s,.79,2.083,.42,.19,.047);
   box(m,paint,.94*s,1.06,-.87,.195,.14,.21);
   for(const t of [-1.08,.26,1.57])box(m,paint,s*.821,1.14,t,.073,.53,.093);
   for(const t of [-1.3,1.28]){
    axle(m,black,s*.86,.307,t,.32,.167);axle(m,steel,s*.959,.307,t,.183,.028);
    axle(m,0x343a3c,s*.98,.307,t,.073,.034)
   }
  }
  bake(m)
 }
 hatch(54,southWall(54)+5.96,-1.68,0x345065);
 hatch(46,southWall(46)+5.96,-1.65,0x9b352b);
 hatch(-2.47,-4.51,-.23,0x404644);
 // 騎出林口時右前方是藍色廂型車，左側有淺色車輛，留出中間集結區。
 hatch(-6.6,17.9,-.16,0xe7e5da);
 // 集結區兩側留出橫向卸車空間。小貨車的開放貨斗、輪拱、尾板和綁帶分開建模。
 function flatbed(x,z,yaw){
  const m=park(x+.224*z,z,yaw,true),white=0xe2e2d5,glass=0x253942,rail=0x7d8985;
  box(m,dark,0,.39,0,1.39,.17,4.11);
  box(m,white,0,.839,-1.36,1.68,.91,1.59);
  box(m,glass,0,1.53,-1.29,1.64,.74,1.41);
  box(m,glass,0,1.53,-1.991,1.62,.723,.09,-.235);
  box(m,white,0,1.941,-1.25,1.7,.105,1.46);
  box(m,rail,0,.724,.807,1.72,.146,2.65);
  box(m,0x454e4c,0,.806,.807,1.64,.035,2.52);
  box(m,white,0,.972,2.121,1.748,.457,.066);
  box(m,dark,0,.905,-2.166,.82,.21,.036);
  for(let n=-3;n<=3;n++){
   box(m,rail,n*.197,.836,.807,.036,.035,2.51);
   box(m,white,n*.21,1.435,-.514,.027,.72,.034)
  }
  for(const s of [-1,1]){
   box(m,dark,0,.47,s*2.162,1.7,.164,.14);
   box(m,0xffedbe,s*.624,.945,-2.168,.32,.206,.03);
   box(m,0xcb3423,s*.655,.604,2.156,.335,.124,.026);
   box(m,white,s*.82,1.556,-1.964,.056,.775,.077,-.235);
   box(m,white,s*.81,1.56,-.63,.084,.8,.119);
   box(m,dark,s*.926,1.489,-1.904,.168,.188,.133);
   box(m,white,s*.84,.981,.807,.062,.448,2.63);
   box(m,rail,s*.874,1.207,.807,.054,.042,2.66);
   for(const t of [-.41,.28,1.38,2.05])box(m,rail,s*.874,.966,t,.038,.356,.055);
   for(const t of [-1.31,1.331]){
    axle(m,black,s*.792,.326,t,.335,.182);
    axle(m,steel,s*.89,.326,t,.19,.038);
    axle(m,dark,s*.917,.326,t,.085,.026)
   }
  }
  box(m,white,0,1.79,-.504,1.63,.052,.068);
  box(m,0xe3ab54,0,.53,-2.251,.368,.151,.02);
  box(m,white,0,.507,2.235,.39,.14,.018);
  box(m,0x30454a,-.28,1.035,.147,.718,.402,.719);
  for(const t of [-.51,-.09])box(m,0xe87324,t,1.239,.147,.043,.025,.763);
  bake(m)
 }
 flatbed(5.42,-.69,-.21);
 function boxVan(x,z,yaw,paint){
  const van=park(x+.224*z,z,yaw,true),pane=0x222f35;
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
 }
 boxVan(-5.078,7,.21,0x315467);
 boxVan(-4.18,1.04,-.12,0xbbbeb5);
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

// 外環景物依道路切線配置。每 60 公尺合批，沿用騎乘與飛行的區塊剔除。
function outerRoad(){
 const route=tracks[33],saved=seed;
 seed=419237;
 let last;
 for(let s=route.from;s<route.to;s+=60){
  const strip=new T.Group();
  for(let m=s;m<min(s+60,route.to);m+=3){
   const q=at(m),w=width(m),a=-q.heading,i=round((m-route.from)/3);
   // 國土測繪中心 PHOTO2：西林、北側廠房、東側幹道與 76 巷分開配置。
   const u=route.pins,avenue=m>=u[13]&&m<u[17],north=m>=u[6]&&m<u[13];
   const junction=min(abs(m-u[13]),abs(m-u[17]))<10;
   const place=(d,dy=0,shift=0)=>{
    const x=q.x-q.fz*d+q.fx*shift,z=q.z+q.fx*d+q.fz*shift;
    return [x,getHeight(x,z)+dy,z]
   };
   const panel=(d,y,c,w,h,l,shift=0)=>box(strip,c,...place(d,y,shift),w,h,l,0,a);
   if(avenue&&!junction){
    for(const d of [-.09,.09])panel(d,.028,0xf2be49,.09,.014,3.07);
    for(const d of [-1,1])panel(d*(w-.28),.028,0xeae8dc,.105,.013,3.05)
   }else if(!junction&&m<u[17]&&i%2===0)panel(-w+.17,.035,0xd5d3c6,.095,.012,2.6);
   // 右側的圍牆、護欄與排水蓋。
   const inside=w+1.18;
   // 路口留出橫向路幅及斑馬線，內側的牆退至路肩後。
   if(junction&&avenue&&abs(min(abs(m-u[13]),abs(m-u[17]))-8.5)<=1.5){
    for(let j=-3;j<=3;j++)panel(j*1.03,.045,0xf1ebd6,.5,.016,2.65);
   }
   if(junction&&abs(m-(m<u[15]?u[13]:u[17]))<1.5){
    const cross=at(m<u[15]?u[13]+13:u[17]-13);
    const dir=m<u[15]?-1:1;
    for(let j=0;j<13;j++){
     const x=cross.x+dir*cross.fx*(13+j*3),z=cross.z+dir*cross.fz*(13+j*3);
     const y=getHeight(x,z);
     // 延續幹道路面作遠景。教學轉彎範圍仍由可騎乘路網決定。
     if(j>2&&nearest(x,z).dist>6){
      box(strip,0x565854,x,y-.15,z,8.8,.34,3.15,0,-cross.heading);
      box(strip,0xeabe58,x,y+.037,z,.16,.02,3.1,0,-cross.heading)
     }
    }
   }
   if(m<route.to-3){
    panel(inside,1.13,0xaaa898,.22,3.26,3.28);
    panel(inside,2.8,0x80816f,.38,.16,3.32);
    panel(inside,1.19,0x858678,.38,3.4,.25,-1.45);
    if(i%3===0)panel(w-.03,.031,0x515551,.4,.03,.65);
    const left=place(inside,.72,-1.5),right=place(inside,.72,1.5);
    trunk(left,right,.22,.22,5)
   }
   if(i%10===0){
    const root=place(-w-1.16),top=place(-w-1.16,7.3),end=place(-w+.26,7.62);
    rod(strip,0x939387,root,top,.14,.085);trunk(root,top,.14,.085);
    rod(strip,0x535962,top,end,.045);panel(-w+.21,7.59,0xdbe2d4,.68,.13,.36);
    if(last)for(const side of [-.18,.18]){
     const sag=top.map((x,k)=>(x+last[k])*.5+(k===1?-.82:k===0?side:0));
     rod(strip,0x3b3c3a,last,sag,.017);rod(strip,0x3b3c3a,sag,top,.017)
    }
    last=top
   }
   if((!north&&!avenue&&i%2===1||north&&i%7===1||avenue&&i%10===6)&&!junction){
    const d=-w-range(5,10),root=place(d),crown=place(d,range(4.3,8.7));
    rod(strip,0x615340,root,crown,.22,.13,6);trunk(root,crown,.21,.14);
    blob(strip,pick([0x537340,0x486b39,0x304c31,0x577734]),...crown,4,3.3,4.3);
    blob(strip,0x405930,...place(-w-3,.47),1.22,.89,2.95)
   }
   if(north&&i%3===0&&!junction){
    // 北側廠房前的車列，保留路口視距。
    const d=-w-1.72;
    panel(d,.53,pick([0xeee9dd,0x67757a,0x444c51,0x926352]),1.78,.75,4.24);
    panel(d,1.07,0x516069,1.62,.49,2.61);
    panel(d,1.35,0xb4b8b2,1.64,.1,2.48)
   }
   if(i%12===2&&(north||avenue||m>u[18]&&m<u[20])&&!junction){
    const h=range(6,13),d=-w-21;
    panel(d,h*.46,0xb5b7ae,19,h+2,28);
    panel(d,h+1,north?0x657b89:0xcac6b9,19.6,.45,28.6);
    panel(d+9.55,1.95,0x737572,.13,4,5.2);
    for(let k=-11;k<=11;k+=2.5)panel(d,h+1.25,0x889899,19.7,.075,.1,k);
    panel(d+9.54,h*.7,0x546673,.1,1.7,26);
    for(let t=-12;t<=12;t+=4)panel(d+9.64,h*.65,0xc9cecb,.18,h*.6,.18,t)
   }
  }
  bake(strip);
  for(const mesh of strip.children){mesh.geometry.computeBoundingSphere();chunks.push(mesh)}
 }
 seed=saved
}
