// 外觀參考與模型限制見 docs/helmets.md。數值是騎士頭部座標中的美術比例，非實物量測。
// peak = 前伸、高度、尖端半寬、側翼下沉、開孔寬。chin = 前伸、下沿、前端半寬、下巴後掠。
// crown = 頂高、後深、圓角指數。tail = 擾流板伸出、高度、半寬。id 固定供舊穿搭讀取。
const mxHelmets=[
 {id:'oneal-3',brand:"O’NEAL",name:'3 Series',peak:[291,180,89,36,35],chin:[252,-158,48,12],crown:[168,171,1],tail:[0,99,70],grill:'diamond'},
 {id:'oneal-10',brand:"O’NEAL",name:'10SRS Carbon',peak:[323,111,107,19,14],chin:[267,-174,39,-4],crown:[164,188,.86],tail:[13,92,117],grill:'blade'},
 {id:'aviator-22',brand:'AIROH',name:'Aviator 2.2',peak:[294,130,94,36,27],chin:[233,-181,35,21],crown:[186,177,.97],tail:[13,99,93],grill:'twin'},
 {id:'aviator-3',brand:'AIROH',name:'Aviator 3',peak:[321,125,104,28,32],chin:[253,-188,32,20],crown:[178,186,.83],tail:[29,90,131],grill:'spear'},
 {id:'gpx-65',brand:'Leatt',name:'GPX 6.5',peak:[281,142,121,36,46],chin:[262,-156,56,5],crown:[165,169,.93],tail:[4,75,78],grill:'mesh'},
 {id:'moto-95',brand:'Leatt',name:'Moto 9.5',peak:[305,163,114,29,38],chin:[265,-137,60,-6],crown:[164,168,.79],tail:[0,116,77],grill:'split'},
 {id:'impact-3',brand:'ACERBIS',name:'Impact 3.0',peak:[302,118,108,43,16],chin:[234,-186,33,13],crown:[175,174,.99],tail:[6,78,88],grill:'triple'},
 {id:'xtrack',brand:'ACERBIS',name:'X-Track VTR',peak:[312,118,104,20,54],chin:[250,-170,44,12],crown:[182,183,.89],tail:[20,73,124],grill:'vtr'}
];
// 歐洲成人 3SRS SOLID 系列。色值是遊戲燈光下的近似色，分色依帽殼、飾件成對套用。
const onealSolids=[
 {id:'white',name:'白',label:'White',shell:0xf5f5f0,trim:0xe1e3e1},
 {id:'black',name:'黑',label:'Black',shell:0x202326,trim:0x191c1f},
 {id:'black-grey',name:'黑／灰',label:'Black / Grey',shell:0x212327,trim:0x6c7379},
 {id:'white-black',name:'白／黑',label:'White / Black',shell:0xf4f4ed,trim:0x17191d},
 {id:'black-cement',name:'黑／水泥灰',label:'Black / Cement',shell:0x1b1e23,trim:0xb9b8ac},
 {id:'blue-neon',name:'藍／螢光黃',label:'Blue / Neon',shell:0x1845ac,trim:0xe1fc17}
];
const mxHelmetShapes=new Map();
function helmetShape(id,goggles=kitModels[1][0].id){
 const key=id+'/'+goggles;
 if(!mxHelmetShapes.has(key))mxHelmetShapes.set(key,sculptHelmet(mxHelmets.find(h=>h.id===id),goggles));
 return mxHelmetShapes.get(key)
}
function fitHelmet(m,id,goggles=m.rider.goggles){
 const rider=m.rider;
 if(rider.hat===id&&rider.goggles===goggles)return;
 const shell=rider.helm.children[0];
 const next=copyGear(helmetShape(id,goggles));
 shell.geometry.dispose();shell.geometry=next;rider.hat=id;rider.goggles=goggles;rider.colors=null
}
function sculptHelmet({id,peak,chin,crown,tail,grill},goggles){
 const solidSeries=grill==='diamond';
 const [height,rear,roundness]=crown,[reach,rise,tipWidth,drop,opening]=peak;
 const [snout,low,half,rake]=chin;
 const shell=0,peakColor=1,lens=2,band=3,ink=0x10171b,carbon=0x273039,meshGrey=0x56616a,edge=0xe3e6db;
 // 以相連的四邊形建構弧面。每面保留獨立法線，和車身的平面著色一致。
 const xyz=[],colors=[],indices=[],dyes=[],shellInk=[];
 const top=[0,1,0],down=[0,-1,0],front=[0,0,-1],back=[0,0,1];
 function face(color,normal,points,shade=0){
  const start=xyz.length/3,end=start+points.length;
  const detail=color.detail,zone=detail?color.zone:color,paint=zone<=band;
  const c=C(paint?white:color);
  for(const [x,y,z] of points){xyz.push(x*.001,y*.001,z*.001);colors.push(c.r,c.g,c.b)}
  if(paint){
   const last=dyes[dyes.length-1];
   if(last&&last[2]===start&&last[0].zone===zone&&last[0].detail===detail&&last[0].shade===shade)last[2]=end;
   else dyes.push([{zone,shade,detail},start,end])
  }
  for(let i=1;i<points.length-1;i++){
   const a=points[0],b=points[i],c=points[i+1];
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
   const d=(y*w-z*v)*normal[0]+(z*u-x*w)*normal[1]+(x*v-y*u)*normal[2];
   if(d<0)indices.push(start,start+i+1,start+i);
   else indices.push(start,start+i,start+i+1)
  }
 }
 function row(color,normal,a,b,shade=0){
  for(let i=1;i<a.length;i++)face(color,normal,[a[i-1],a[i],b[i],b[i-1]],shade)
 }
 const samples=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
 const curve=x=>Math.sign(x)*pow(abs(x),roundness);
 const nape={diamond:26,blade:16,twin:14,spear:33,mesh:8,split:0,triple:24,vtr:12}[grill];
 // 各高度的帽體截面與風鏡帶共用外輪廓，避免鏡帶在方角帽殼上穿插。
 const sections=[[-119,110,82,128],[-86,142,118,rear-19],[-45,150,133,rear-3],
  [10,152,146,rear],[58,149,154,rear-6],[height*.58,137,143,rear-23],
  [height*.78,111,119,rear-48],[height*.934,74,77,rear-95],[height,34,27,44]];
 function dome(a,y,offset=0){
  const i=clamp(sections.findIndex(q=>q[0]>=y),1,sections.length-1);
  const lo=sections[i-1],hi=sections[i],k=clamp((y-lo[0])/(hi[0]-lo[0]));
  const axis=j=>mix(lo[j],hi[j],k)+offset;
  const lift=nape*smooth(44,119,-y)*(.72-.28*cos(a));
  return [axis(1)*curve(sin(a)),y+lift,-axis(cos(a)>0?2:3)*curve(cos(a))]
 }
 function belt(paint,a,b,lo,hi,n,offset=0,shade=0){
  const point=(u,v)=>dome(mix(a,b,u),mix(lo,hi,v),offset);
  for(let i=0;i<n;i++){
   const u=i/n,v=(i+1)/n,angle=mix(a,b,(i+.5)/n);
   face(paint,[sin(angle),0,-cos(angle)],[point(u,0),point(v,0),point(v,1),point(u,1)],shade)
  }
 }
 for(let j=1;j<sections.length;j++){
  const lo=sections[j-1][0],hi=sections[j][0];
  if(hi<=58){
   belt(j===1?carbon:shell,1.03,TAU-1.03,lo,hi,22);
   belt(ink,-1.03,1.03,lo,hi,10)
  }else belt(shell,0,TAU,lo,hi,32)
 }
 face(shell,top,samples(32,t=>dome(t*TAU,height)).slice(0,-1));
 face(ink,down,samples(32,t=>dome(t*TAU,-119)).slice(0,-1));
 belt(ink,1.18,TAU-1.18,-117,-101,22,3);
 // 護顎的上下緣分別收束，側面風道跟著折線，不將飾片浮在帽殼外。
 const mouthY=grill==='spear'||grill==='twin'?-46:-51;
 const jaw=[
  [-snout,0,mouthY,low],[-snout+9,half,mouthY-10,low+5],
  [-snout+38,half+34,-77,low+14],[-149,125,-75,low+27],
  [-86,151,-51,mix(low,-103,.65)],[-25,151,-36,-108+nape*.45],[61,143,-38,-97+nape*.52],[125,101,-48,-88+nape*.5]
 ];
 for(const s of [-1,1]){
  const side=[s,0,0],out=[s,.1,-.6];
  function jawPt(i,t,d=0){
   const [z,x,high,base]=jaw[i];
   return [s*(x*(1-.126*t)+d),mix(high,base,t),z+t*rake*max(0,1-i/4)]
  }
  const line=t=>jaw.map((_,i)=>jawPt(i,t));
  for(const [a,b,paint] of [[0,.10,ink],[.1,.21,carbon],[.21,.75,shell],[.75,.9,peakColor],[.9,1,ink]]){
   const upper=line(a),lower=line(b);
   for(let i=1;i<jaw.length;i++)face(paint,i===1?front:out,[upper[i-1],upper[i],lower[i],lower[i-1]])
  }
  const inner=(t)=>line(t).map(([x,y,z])=>[x*.82,y+9*t-4,z+19]);
  row(ink,top,line(0),inner(0));row(carbon,down,line(1),inner(1));
  row(ink,[-s,0,1],inner(0),inner(1));
  const slit=(a,b,c,d,paint=ink)=>{
   const at=(k,t)=>{
    const i=floor(k),v=jawPt(i,t,3),w=jawPt(i+1,t,3);
    return v.map((p,j)=>mix(p,w[j],k-i))
   };
   face(paint,out,[at(a,c),at(b,c+.04),at(b-.14,d-.08),at(a+.16,d)])
  };
  if(grill==='mesh'){
   slit(1.93,3.08,.21,.72);slit(2.26,2.84,.29,.62,meshGrey)
  }else if(grill==='split'){
   slit(1.45,2.32,.22,.74);slit(2.82,3.6,.25,.52)
  }else if(grill==='spear'||grill==='vtr'){
   slit(2.99,3.98,.32,.61);slit(1.13,1.94,.46,.73)
  }else if(grill==='blade')slit(1.57,2.91,.23,.67);
  else if(solidSeries){
   slit(2.18,3.44,.28,.69);slit(2.47,3.18,.36,.62,meshGrey)
  }
  else if(grill==='triple')slit(1.37,3.17,.27,.38,peakColor);
  else for(let k=0;k<3;k++)slit(1.55+k*.42,1.92+k*.42,.28,.69);
  // 帽簷由中肋、兩翼與前緣連成，開孔可透光，底面獨立深色收邊。
  function brim(t,u){
   const w=mix(151,tipWidth,t)+15*sin(PI*t);
   const z=mix(-43,-reach,t)+u*u*mix(32,21,t);
   const y=mix(126,rise,t)-drop*u*u+9*sin(t*PI)-13*u**6*(1-t)+max(0,1-u*4)*6;
   return [s*w*u,y,z]
  }
  const cuts=[0,.23,.33,.33+opening/140,.83,1],steps=[0,.29,.54,.76,.91,1];
  function rim(a,b,normal){
   const under=p=>[p[0],p[1]-7,p[2]];
   face(peakColor,normal,[a,b,under(b),under(a)])
  }
  for(let i=0;i<steps.length-1;i++)for(let j=0;j<cuts.length-1;j++){
   const a=steps[i],b=steps[i+1],c=cuts[j],d=cuts[j+1];
   const p=brim(a,c),q=brim(a,d),r=brim(b,d),v=brim(b,c);
   if(j===2&&i>=1&&i<=(opening>30?3:2)){
    rim(p,v,side);rim(q,r,[-s,0,0]);
    if(i===1)rim(p,q,front);
    if(i===(opening>30?3:2))rim(v,r,back);
    continue
   }
   face(j===0||solidSeries?shell:peakColor,top,[p,q,r,v]);
   face(ink,down,[p,q,r,v].map(([x,y,z])=>[x,y-7,z]));
   if(i===4)rim(v,r,front);
   if(j===4)rim(q,r,side);
   if(!i)rim(p,q,back)
  }
  // 帽簷雙層外緣、壓筋與遮光底面。沿原放樣節點做，避免蓋到透光孔。
  const ridge=(t,u,h)=>{const p=brim(t,u);p[1]+=h;return p};
  for(let i=1;i<steps.length;i++){
   const path=(u,h)=>[ridge(steps[i-1],u,h),ridge(steps[i],u,h)];
   row(peakColor,top,path(.237,2),path(.272,5),-.35);
   row({zone:peakColor,detail:id},top,path(.272,5),path(.316,2));
   row(shell,top,path(.867,2),path(.899,2));
   row(carbon,down,path(.86,-9),path(.91,-10));
   row(carbon,side,path(1.005,-4),path(1.005,-7))
  }
  // 帽簷固定臂、側面鎖點。
  const pivotY=grill==='spear'?29:48,pivotZ=grill==='mesh'?-6:-31;
  const lug=[[146,pivotY-9,pivotZ+17],[157,pivotY-12,pivotZ-14],[164,88,-143],[153,126-drop,-45],[145,104,12]];
  const panel=(paint,points)=>face(paint,side,points.map(([x,y,z])=>[s*x,y,z]));
  panel(solidSeries?shell:peakColor,lug);
  panel(shell,[[154,pivotY+5,pivotZ],[165,88,-141],[161,78,-85]]);
  row(carbon,down,[[s*157,pivotY-12,pivotZ-14],[s*164,88,-143]],[[s*139,pivotY-12,pivotZ-14],[s*150,88,-143]]);
  row(solidSeries?shell:peakColor,side,[brim(0,1),brim(.29,1),brim(.54,1)],[[s*145,104,12],[s*157,57,pivotZ-30],[s*164,88,-143]]);
  const hub=(x,radius,n)=>samples(n,t=>[s*x,pivotY+radius*sin(t*TAU),pivotZ+radius*cos(t*TAU)]);
  row(carbon,side,hub(155,18,16),hub(161,14,16));
  for(const [radius,x,paint,n] of [[14,161,ink,16],[11,162,steel,16],[8,163,carbon,12],[5,164,ink,6]]){
   face(paint,side,hub(x,radius,n).slice(0,-1))
  }
  for(let j=0;j<3;j++){
   const z=pivotZ-40-j*14,y=pivotY+19+j*8;
   panel(carbon,[[164,y,z],[164,y+11,z-9],[164,y+12,z-14],[164,y,z-5]])
  }
  // 護顎橡膠壓條沿上緣折線收邊，保留各型原本的側風道。
  for(let j=2;j<6;j++){
   face(carbon,out,[jawPt(j,.68,3),jawPt(j+1,.68,3),jawPt(j+1,.73,3),jawPt(j,.73,3)])
  }
 }
 // 正面濾網。不同系列的菱形、長梯形、橫向格柵及雙開口維持可辨識輪廓。
 function grille(paint,path,depth=0){
  face(paint,front,path.map(([x,v])=>[x,mix(mouthY,low,v),-snout+rake*v-3-depth+.09*abs(x)]))
 }
 function louver(y,w,h){grille(meshGrey,[[-w,y],[w,y],[w-2,y+h],[2-w,y+h]],2)}
 if(grill==='diamond'){
  grille(ink,[[0,.01],[42,.36],[19,.81],[0,.93],[-19,.81],[-42,.36]]);
  for(const s of [-1,1])grille(meshGrey,[[s*6,.14],[s*33,.38],[s*9,.73]],1)
 }else if(grill==='mesh'){
  grille(carbon,[[-51,.14],[51,.14],[32,.92],[-32,.92]]);
  grille(ink,[[-42,.19],[42,.19],[25,.87],[-25,.87]],1);
  for(let j=0;j<7;j++)louver(.24+j*.09,37-j*2,.024);
  for(let j=-2;j<=2;j++)grille(meshGrey,[[j*13-1,.22],[j*13+1,.22],[j*9+1,.83],[j*9-1,.83]],3)
 }else if(grill==='twin'||grill==='split'){
  for(const s of [-1,1]){
   const k=grill==='twin'?1:1.55;
   grille(ink,[[s*5,.24],[s*32*k,.18],[s*19*k,.72],[s*7,.84]]);
   grille(meshGrey,[[s*13*k,.29],[s*24*k,.27],[s*15*k,.62]],1)
  }
 }else if(grill==='triple'||grill==='vtr'){
  const count=grill==='vtr'?2:3;
  for(let j=0;j<count;j++){
   const w=27-j*6,t=.19+j*.2;grille(ink,[[-w,t],[w,t],[w-3,t+.135],[3-w,t+.135]])
  }
  if(count===2)grille(carbon,[[-18,.56],[18,.56],[0,.91]])
 }else{
  const w=grill==='spear'?32:26;
  grille(ink,[[-w,.09],[w,.09],[w-7,.72],[0,.95],[7-w,.72]]);
  for(let j=0;j<4;j++)louver(.26+j*.106,w-9-j,.04)
 }
 // 格柵內側的細網依每款濾罩邊緣收束。
 if(grill!=='mesh'){
  for(let j=0;j<6;j++){
   const y=.25+.072*j;
   const w=grill==='spear'?20:grill==='blade'?15:grill==='split'?31:grill==='triple'||grill==='vtr'?16:23;
   for(const side of [-1,1]){
    const x=side*w*(1.09-.61*y),inner=side*(grill==='twin'||grill==='split'?8:2);
    grille(j%2?carbon:meshGrey,[[inner,y],[x,y-.022],[x,y-.009],[inner,y+.013]],4)
   }
  }
 }
 // 後擾流、頭頂進氣與側殼抽氣口。
 const [length,y,width]=tail;
 for(const s of [-1,1]){
  const a=[0,y+23,rear-39],b=[s*width*.7,y+16,rear-56],c=[s*width,y-10,rear-72],
   d=[s*width*.88,y-17,rear-35],e=[s*width*.55,y-4,rear+length-17],f=[0,y,rear+length];
  const lower=p=>[p[0]*.96,p[1]-12,p[2]-7];
  if(length){
   face(peakColor,top,[a,b,e,f]);face(shell,top,[b,c,d,e]);
   row(ink,back,[f,e,d],[lower(f),lower(e),lower(d)]);
   face(carbon,down,[lower(f),lower(e),lower(d),c,[0,y-22,rear-44]]);
   face(peakColor,[s,0,1],[b,c,d,lower(d),lower(e),e])
  }
  // 脊線貼在弧面上。排氣口獨立於鏡帶，追車視角也能看見。
  const stripe=(color,u,v,y1,y2,lift=3)=>belt(color,PI+s*u,PI+s*v,y1,y2,5,lift);
  const vents=grill==='triple'?3:grill==='blade'?2:1;
  for(let j=0;j<vents;j++){
   const h=y-26-j*13;
   stripe(ink,.12,.58,h,h+7,5)
  }
  // 每一列指定高度和兩端方位角。將飾帶、排氣槽和側稜包覆在同一放樣曲面上。
  function sweep(paint,rows,lift=4){
   let previous=null,base=null;
   for(let i=1;i<rows.length;i++){
    const [y1,a,b]=rows[i-1],[y2,c,d]=rows[i];
    // 跨過帽體轉折時分段，避免較長的三角形穿進弧面。
    const steps=Math.ceil(max(abs(y2-y1)/12,abs(c-a)/.19,abs(d-b)/.19));
    for(let j=i===1?0:1;j<=steps;j++){
     const t=j/steps,h=mix(y1,y2,t),left=mix(a,c,t),right=mix(b,d,t),mid=(left+right)*.5;
     const span=offset=>samples(5,k=>dome(PI-s*mix(left,right,k),h,offset));
     const line=span(lift);
     if(previous)row(paint,[s*sin(mid),0,cos(mid)],previous,line);
     // 側冠高起的導流片向內收回帽殼，從前後斜看時不會看到懸空的邊。
     if(h>20){
      const inner=span(-2);
      if(previous&&base){
       for(const [edge,angle,dir] of [[0,left,-1],[5,right,1]]){
        face(paint,[s*dir*cos(angle),0,-dir*sin(angle)],
         [previous[edge],line[edge],inner[edge],base[edge]],-.32)
       }
      }else row(paint,down,line,inner,-.32);
      if(i===rows.length-1&&j===steps)row(paint,top,line,inner,-.18);
      base=inner
     }
     previous=line
    }
   }
  }
  const trimStart=xyz.length/3;
  if(solidSeries){
   // 素色款不畫舊款側殼的斜切圖案，讓帽簷、下緣與排氣口保留窄飾邊。
   stripe(peakColor,.08,1.38,-99,-91,4);
   stripe(ink,.08,.4,-86,-72,8)
  }else if(grill==='blade'){
   sweep(carbon,[[22,.76,.87],[60,.62,1.2],[93,.32,1.05],[124,.08,.63]]);
   sweep(peakColor,[[25,1.37,1.45],[60,.85,1.4],[88,1.19,1.61],[124,.88,1.37]],6);
   sweep(carbon,[[-96,.9,1.26],[-74,.58,1.12],[-48,.17,.95]]);
   stripe(ink,.94,1.26,78,95,8)
  }else if(grill==='twin'){
   sweep(peakColor,[[19,.04,.39],[58,.12,.56],[87,.07,.36],[124,.38,.85],[149,.06,.64]]);
   sweep(peakColor,[[22,1.28,1.56],[64,.84,1.16],[93,.98,1.04]]);
   sweep(carbon,[[-102,.24,1.6],[-75,.27,.54],[-46,.35,.4]]);
   stripe(ink,.04,.39,103,117,8)
  }else if(grill==='spear'){
   sweep(carbon,[[-108,0,1.68],[-87,0,1.24],[-58,.36,.88],[-43,.52,.67]],6);
   sweep(peakColor,[[-87,.36,.96],[-63,.52,.81],[-46,.57,.63]],9);
   sweep(ink,[[48,.75,1.16],[69,.62,1.36],[90,.54,1.14],[110,.53,.71]],7);
   sweep(peakColor,[[54,.94,1.17],[83,1.18,1.35],[107,1.6,1.67]])
  }else if(grill==='mesh'){
   sweep(peakColor,[[20,.42,.9],[67,.09,1.47],[99,.62,1.25],[130,1.3,1.39]]);
   sweep(ink,[[45,.8,1.24],[70,.52,1.34],[86,.68,1.21],[94,.98,1.04]],9);
   stripe(meshGrey,.77,1.15,68,75,12);
   stripe(ink,.16,.6,-89,-69,6)
  }else if(grill==='split'){
   sweep(peakColor,[[-105,.1,.89],[-78,.36,1.19],[-44,.56,1.28]]);
   sweep(peakColor,[[18,.6,.95],[55,.8,1.22],[84,1.05,1.19]]);
   stripe(ink,1.15,1.43,75,90,5);
   stripe(carbon,.32,.6,-85,-63,8)
  }else if(grill==='triple'){
   sweep(peakColor,[[19,.71,1.34],[45,.9,1.21],[113,1.44,1.52]]);
   sweep(peakColor,[[-114,0,1.6],[-88,.04,1.01],[-53,1.24,1.44]]);
   sweep(carbon,[[79,.89,1.35],[99,1.14,1.49],[121,1.53,1.56]])
  }else{
   sweep(peakColor,[[-101,0,.26],[-49,0,.18]]);
   sweep(peakColor,[[21,0,.17],[51,0,.28],[69,0,.04]]);
   sweep(carbon,[[36,1.02,1.55],[62,.76,1.55],[95,.49,1.15]]);
   sweep(ink,[[52,1.08,1.38],[67,.96,1.45],[82,.82,.98]],8);
   stripe(ink,.63,1.19,-84,-61,6)
  }
  // 帽側貼花跨越黑色圖帶，立體導風口與鎖點仍在貼花前方。
  shellInk.push([trimStart,xyz.length/3]);
  // 依帽型沿側冠添加抽氣口外框、內壁與分流片，和原有的後導流板分離。
  const anchor={diamond:1.33,blade:1.22,twin:1.51,spear:1.41,mesh:1.29,split:1.44,triple:1.37,vtr:1.26}[grill];
  const h=height*(grill==='spear'||grill==='twin'?.57:.52);
  const fin=(paint,offset,base,thickness,lift)=>{
   const a=anchor+offset;
   sweep(paint,[[base,a+.27,a+.35],[base+thickness*.52,a-.05,a+.29],[base+thickness,a-.125,a+.017]],lift)
  };
  fin(peakColor,0,h-7,49,5);
  fin(carbon,.026,h,32,8);
  fin(ink,.028,h+4,23,10);
  for(let i=0;i<3;i++){
   const a=anchor+.091*i,y0=h+19-5*i;
   sweep(meshGrey,[[y0-5,a+.014,a+.039],[y0+3,a-.03,a-.006]],12)
  }
  if(!solidSeries)sweep(peakColor,[[h+18,anchor-.73,anchor-.71],[h+36,anchor-.51,anchor+.013],
   [h+51,anchor-.25,anchor-.12],[height*.948,anchor+.27,anchor+.34]],4);
  // 從前額延伸到頭頂的成對導流槽，中央開口與兩側斜壁分開。
  const start={diamond:.83,blade:.72,twin:.67,spear:.76,mesh:.64,split:.79,triple:.83,vtr:.71}[grill];
  const span=grill==='twin'?.42:grill==='split'?.61:.31,wide=grill==='mesh'?.48:.29;
  const scoop=(t,u,h)=>{
   const p=dome(s*(span+u*wide+t*.21),height*mix(start,.98,t),3);
   p[1]+=h;return p
  };
  const inlet=[scoop(0,0,0),scoop(0,.21,12),scoop(0,.77,12),scoop(0,1,0)];
  face(ink,front,inlet);
  for(let i=0;i<3;i++){
   const fin=(u,h)=>{const p=scoop(0,u,h);p[2]-=2;return p};
   const u=.26+i*.19;
   face(meshGrey,front,[fin(u,1),fin(u+.058,1),fin(u+.119,11),fin(u+.061,11)])
  }
  const exit=grill==='split'||grill==='diamond'?-10:0;
  for(let j=0;j<3;j++){
   const h=31+exit+j*7;
   stripe(ink,.21+j*.035,.71-j*.045,h,h+4,8)
  }
  const mid=[scoop(.5,0,0),scoop(.5,.2,10),scoop(.5,.78,10),scoop(.5,1,0)];
  const end=[scoop(1,0,0),scoop(1,.2,2),scoop(1,.78,2),scoop(1,1,0)];
  for(let j=0;j<3;j++){
   const paint=j===1?(grill==='split'||grill==='spear'?carbon:peakColor):shell;
   row(paint,top,inlet.slice(j,j+2),mid.slice(j,j+2));
   row(paint,top,mid.slice(j,j+2),end.slice(j,j+2))
  }
 }
 // 風鏡隨帽殼截面放樣，前緣橋接到鏡帶座。座標沿用帽體的毫米比例。
 const eyeStart=indices.length;
 const race=goggles==='racecraft',mega=goggles==='armega',air=goggles==='airbrake';
 const speed=goggles==='velocity',prospect=goggles==='prospect',spy=goggles==='foundation',vue=goggles==='vue',strata=goggles==='strata';
 const [beltHalf,span,rim,bridge,lowEdge,upsweep,seat]={
  racecraft:[21,1.1,.086,24,-58,8,1.63],armega:[24,1.15,.047,20,-62,13,1.54],
  airbrake:[20,1.13,.064,19,-61,19,1.49],velocity:[25,1.055,.055,25,-56,17,1.44],
  prospect:[25,1.16,.058,21,-62,11,1.65],foundation:[23,1.125,.078,27,-58,9,1.53],
  vue:[22.5,1.145,.045,18,-60,18,1.6],strata:[20,1.04,.096,23,-55,8,1.39]
 }[goggles];
 // Aviator 3 的帽簷側鎖點較低，寬鏡帶須穿過鎖點下方。
 const baseY=grill==='spear'?-15:-8;
 belt(ink,.98,TAU-.98,baseY-beltHalf-3,baseY+beltHalf+3,44,6);
 belt(band,.98,TAU-.98,baseY-beltHalf,baseY+beltHalf,44,10);
 for(const sign of [-1,1]){
  const y=baseY+sign*(beltHalf-3);
  belt(band,1.04,TAU-1.04,y-1,y+1,44,12,.19)
 }
 if(race||air){
  for(const dy of air?[-15,13]:[-14])belt(race?{zone:band,detail:goggles}:edge,1.04,TAU-1.04,baseY+dy,baseY+dy+3,44,12)
 }
 for(const s of [-1,1]){
  const trim=(paint,start,end,lo,hi,off)=>belt(paint,PI-s*start,PI-s*end,lo+baseY,hi+baseY,6,off);
  if(mega)for(let j=0;j<3;j++)trim(ink,.34+j*.107,.392+j*.107,-22,22,13);
  if(speed){
   trim(ink,.34,.71,-4,2,13);trim(edge,.29,.37,-15,16,13)
  }
  if(prospect||strata)trim(prospect?{zone:band,detail:goggles}:edge,.32,.87,prospect?8:-3,prospect?14:3,13);
  if(spy||vue)for(let n=0;n<3;n++)trim(spy?edge:ink,.33+n*.13,.4+n*.13,spy?-14:-7,spy?15:7,13);
  // 以帽殼自身方位定義後調節扣，避免縮進較方的帽型。
  trim(carbon,.085,.29,-beltHalf-4,beltHalf+4,15);
  trim(band,.119,.251,-beltHalf+2,beltHalf-2,17);
  trim(ink,.157,.205,-beltHalf-2,beltHalf+2,19);
  trim(meshGrey,.169,.19,-beltHalf,beltHalf,20);
  for(let i=0;i<4;i++){
   const a=PI-s*(1.05+.102*i);
   const tab=(u,h)=>dome(a+s*u,baseY+h,15);
   face(band,[s,0,.25],[tab(.052,-9),tab(.099,-9),tab(.04,9),tab(-.008,9)],.17)
  }
 }
 function lensArc(t,v,offset){
  const k=(2*t-1),a=k*span,u=abs(k);
  const nose=bridge*(1-smooth(.018,air?.39:vue?.35:spy?.215:.285,u));
  const lower=lowEdge+nose+upsweep*smooth(.68,1,u);
  const upper=prospect?44-20*u**5:spy?40+6*smooth(.1,.4,u)-24*u**3:
   vue?43-18*u**2:strata?36-12*u**4:race?38+5*smooth(.16,.5,u)-14*smooth(.65,1,u):mega?45-18*u**4:
   air?44-16*u*u:41-24*u**3;
  return [(158+offset)*sin(a),mix(lower,upper,v),-(195+offset)*cos(a)]
 }
 // 貼臉泡棉與硬框轉角連成側壁，鏡帶座從側面搭接。
 for(const [v,normal] of [[-.09,down],[1.097,top]]){
  const arc=(k,dy)=>samples(32,t=>lensArc(t,v+dy,k));
  row(ink,normal,arc(-19,v<0?.039:-.039),arc(-9,0));
  row(meshGrey,normal,arc(-9,0),arc(-5,0));
  row(carbon,normal,arc(-5,0),arc(0,0))
 }
 // 下緣排水槽、鏡框厚度、視窗寬度及邊角弧度皆依款式改變。
 for(const [paint,lo,hi,k,shade] of [[ink,-.091,1.1,0],[air||spy||strata||race?band:edge,-.048,1.056,3],[carbon,0,1,6],
   [lens,rim,1-rim,8,0]]){
  const width=k<6?1:k===6?.979:1-rim;
  const line=y=>samples(32,t=>lensArc(.5+(t-.5)*width,y,k));
  const lower=line(lo),upper=line(hi);
  for(let i=0;i<32;i++){
   const a=(i-15.5)/16;
   // 紅藍鏡的外緣轉紅，透明版的邊緣仍用鏡片色。
   const glass=strata&&paint===lens&&abs(a)>.56?{zone:lens,detail:goggles}:paint;
   face(glass,[a,0,-1],[lower[i],lower[i+1],upper[i+1],upper[i]],shade)
  }
 }
 const pane=(paint,a,b,c,d,k)=>face(paint,[a+b-1,0,-1],[lensArc(a,c,k),lensArc(b,c,k),lensArc(b,d,k),lensArc(a,d,k)]);
 if(mega)for(const u of [.18,.5,.82]){
  pane(ink,u-.025,u+.025,.97,1.066,10);pane(ink,u-.025,u+.025,-.07,.033,10)
 }
 if(prospect)for(const u of [.13,.87]){
  pane(edge,u-.028,u+.028,.89,1.04,12);pane(edge,u-.028,u+.028,-.04,.1,12)
 }
 if(strata)for(const u of [.15,.32,.5,.68,.85])pane(ink,u-.018,u+.018,.92,1.04,11);
 if(spy||vue)for(let j=0;j<6;j++){
  const u=.23+.1*j;pane(ink,u-.026,u+.026,vue?-.07:.95,vue?.035:1.055,11)
 }
 if(speed)for(const u of [.19,.31,.69,.81])pane(ink,u-.05,u+.05,-.077,.045,11);
 for(const s of [-1,1]){
  const coord=t=>s<0?t:1-t;
  const panel=(paint,u,v,l,h,depth)=>{
   const rear=y=>dome(s*seat,y,depth+8);
   const point=(t,y)=>{
    const a=lensArc(coord(.032),(y+48)/80,depth),b=rear(y);
    return a.map((p,i)=>mix(p,b[i],t))
   };
   face(paint,[s,0,-.3],[point(u,l),point(v,l+3),point(v,h-3),point(u,h)])
  };
  panel(ink,0,1,-39,23,12);
  panel(race?band:air?edge:carbon,.06,.96,-32,17,15);
  if(mega)panel(band,.19,.75,-26,13,18);
  if(race)panel(carbon,.18,.59,-29,13,19);
  if(air)panel(ink,.28,.79,-25,10,19);
  if(!race&&!air&&!mega)panel(band,.24,.93,-18,6,18);
  if(prospect){
   panel(band,.07,.86,-29,19,20);panel(ink,.33,.54,-26,15,24);
   panel(edge,.35,.52,-12,0,26)
  }
  if(spy){panel(edge,.18,.78,-30,14,20);panel(ink,.24,.67,-24,7,23)}
  if(vue){panel(band,.12,.75,-25,16,20);panel(ink,.23,.47,-18,8,23);panel(edge,.27,.42,-9,-1,25)}
  if(strata)panel(band,.03,.74,-19,6,17);
  // 外側撕片定位釘。
  const u=coord(.083);
  for(const [r,k,paint] of [[.016,10,ink],[.012,12,meshGrey],[.007,14,edge]]){
   face(paint,[s,0,-1],samples(10,t=>lensArc(u+r*cos(t*TAU),.55+r*4.1*sin(t*TAU),k)).slice(0,-1))
  }
  const latch=prospect?.59:mega?.49:race?.23:spy?.78:vue?.57:.61;
  panel(carbon,latch,latch+.185,-16,9,24);
  for(let i=0;i<3;i++)panel(meshGrey,latch+.025,latch+.16,-13+i*6,-8+i*6,26);
  for(let j=0;j<(speed||strata?3:5);j++){
   const x=coord(.205+.047*j);
   pane(ink,x-.013,x+.013,1.014,1.08,7)
  }
 }
 if(race||air||prospect||vue){
  const h=race?-62:prospect?-60:vue?-49:-54;
  for(const s of [-1,1])face(ink,[s,0,-1],[[0,-34,-205],[s*33,-53,-201],[s*28,h,-210],[0,h-5,-219]])
 }

 const g=geoData(xyz,colors,null,true);g.setIndex(indices);g.userData.eyeStart=eyeStart;
 // 中立坐姿上身略前傾，還原帽簷相對地面的角度。
 g.rotateX(.21);g.computeVertexNormals();g.userData.dyes=dyes;g.userData.shellInk=shellInk;
 return markGear(g,'helmet',id,goggles)
}
