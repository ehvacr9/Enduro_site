function seatSurface(){
 if(vinylHeight)return vinylHeight;
 let tex=canvas(96,96),ctx=tex.getContext('2d');
 ctx.fillStyle='#3d3d3d';ctx.fillRect(0,0,96,96);
 for(let j=0;j<12;j++)for(let k=0;k<12;k++){
  let x=k*8+(j%2)*4,y=j*8;
  ctx.fillStyle='#929292';ctx.fillRect(x,y,6,5);
  ctx.fillStyle='#aaa';ctx.fillRect(x+1,y+1,4,3)
 }
 vinylHeight=new T.CanvasTexture(tex);
 vinylHeight.wrapS=vinylHeight.wrapT=T.RepeatWrapping;vinylHeight.anisotropy=4;
 return vinylHeight
}
function saddle(frame,i,b){
 const [surface,skirt,profile]=seatCuts[i],piece=group(frame,0,b.seat,0);
 piece.name=b.code+' / saddle';
 function foam(knots,top,side,rear=false){
  let rows=[];
  // 插值抑制段間振盪，保留指定坐點高度。
  for(let j=0;j<knots.length-1;j++)for(let n=0;n<5;n++){
   const a=knots[max(0,j-1)],p=knots[j],q=knots[j+1],b=knots[min(j+2,knots.length-1)],t=n/5;
   rows.push(p.map((v,k)=>{
    const tangent=(x,y)=>x*y<=0?0:2*x*y/(x+y);
    return mix(v,q[k],t*t*(3-2*t))+t*(1-t)*((1-t)*tangent(v-a[k],q[k]-v)-t*tangent(q[k]-v,b[k]-q[k]))
   }))
  }
  rows.push(knots[knots.length-1]);
  const P=[],Tints=[],UV=[],tri=[],outline=[[],[]],layers=24;
  const signPow=(a,k)=>Math.sign(a)*pow(abs(a),k);
  for(let j=0;j<rows.length;j++){
   let [z,y,w,h]=rows[j].map(a=>a/1000);
   for(let q=0;q<layers;q++){
    const theta=TAU*q/layers,s=signPow(sin(theta),.63),v=signPow(cos(theta),.67);
    const tint=C(s>=.54?top:side).multiplyScalar(.94+.1*s);
    const pt=[w*v*(1-.085*max(0,-s)),y+h*(s-1)*.5,z];
    UV.push(pt[0]*30,z*30);P.push(...pt);Tints.push(tint.r,tint.g,tint.b);
    if(q===2||q===10)outline[q===2?0:1].push(pt);
    if(j){
     let a=(j-1)*layers+q,B=(j-1)*layers+(q+1)%layers;
     tri.push(a,B,a+layers,B,B+layers,a+layers)
    }
   }
  }
  let end=(rows.length-1)*layers;
  for(let j=1;j<layers-1;j++)tri.push(0,j+1,j,end,end+j,end+j+1);
  const g=geoData(P,Tints,UV,true);g.setIndex(tri);g.computeVertexNormals();
  // 布縫沿著實際皮革曲面包邊，避免窄座前端縫線浮空。
  const seam=new Float32Array(P.length/3);
  for(let j=0;j<seam.length;j++)seam[j]=Math.sin((j%layers)*TAU/layers)-.5;
  g.setAttribute('seamOffset',new T.BufferAttribute(seam,1));
  mesh(piece,g,new T.MeshStandardMaterial({roughness:.79,vertexColors:true,bumpMap:seatSurface(),bumpScale:.00019}));
  // 沿側面複用座墊的頂點與對角線，字樣跟著包邊彎曲。
  const name=({0:'HONDA',3:'SUZUKI',6:'HONDA',8:b.code==='XLR'?'XLR 250':'400R',9:'YAMAHA',13:'YAMAHA',14:'HONDA'})[i];
  if(name&&!rear){
   const cn=canvas(512,128),ctx=decalContext(cn);
   ctx.font='italic 900 94px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle=i===8?'#1d1a23':i===9?'#363a3d':'#fff';
   ctx.translate(256,69);ctx.scale(440/max(1,ctx.measureText(name).width),1);ctx.fillText(name,0,0);
   const vinyl=new T.MeshBasicMaterial({map:texture(cn),side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   const first=i===8?21:23,last=i===8?29:28;
   for(let side of [-1,1]){
    let pos=[],uv=[],index=[];
    for(let j=first;j<=last;j++)for(let n=0;n<5;n++){
     const q=side>0?(26-n)%24:10+n,at=3*(j*layers+q),u=(rows[j][0]-rows[first][0])/(rows[last][0]-rows[first][0]);
     pos.push(P[at]+side*.00085,P[at+1],P[at+2]);
     uv.push(side>0?1-u:u,.5+.94*(signPow(sin(q*TAU/24),.63)-.192));
     if(j>first&&n>0){
      const k=(j-first)*5+n;
      if(side<0)index.push(k-6,k-5,k-1,k-5,k,k-1);
      else index.push(k-5,k-6,k,k-6,k-1,k)
     }
    }
    const decal=geoData(pos,null,uv,true);decal.setIndex(index);decal.computeVertexNormals();
    mesh(piece,decal,vinyl)
   }
  }
  for(let pts of outline)bendPipe(piece,side,pts,.0027,34);
  if(!rear&&[0,3,4,6,7,9,10,13,14].includes(i)){
   let [z,y,w,h]=rows[22].map(n=>n/1000);
   for(let dz of [-.006,0,.006])bendPipe(piece,0x1b1c1d,[[-w,-h*.69+y,z+dz],[-w,y-h*.29,z+dz],[-.74*w,y+.001,z+dz],[0,y+.003,z+dz],[.74*w,y+.001,z+dz],[w,y-h*.29,z+dz],[w,y-h*.69,z+dz]],.004,22)
  }
 }
 foam(profile,surface,skirt);
 if(rearPads[i])foam(rearPads[i],surface,skirt,true);
 bake(piece);
}
const tailSizes=[
 // 尾長、寬度、尾端高差、末端寬度、塗裝
 [989,120,118,64,0xed1f24],[957,113,141,34,0x1742e7],[1018,110,145,37,0xfe590b],
 [993,125,104,73,0xffd31a],[929,111,109,56,0x71da16],[944,153,103,102,0x292e36],
 [931,107,114,61,0xe52126],[797,91,77,52,0x262729],[1007,127,124,75,0xfff6e8],
 [1004,118,94,65,0xf9f9ed],[948,113,107,65,0xfaf9f4],[945,107,139,39,0x153ddc],[955,146,113,91,0x24262a],
 [1027,102,62,64,0xf7f7f4],[1045,121,88,84,0xf9f9f1],[941,102,96,44,0xe51324],
 [957,103,102,47,0xf3f4ee],[1012,110,66,49,0xf7f7f7],[967,102,104,44,0x1246c7]
];
function rearTrim(frame,i,b){
 const [z,W,H,E,coat]=tailSizes[i],L=z*.001,h=H*.001,w=W*.001,e=E*.001,
  mx=i===1||i===11,
  p=group(frame,0,b.seat,0);
 p.name=b.code+' / tail';
 let rows=cubicSections([
  [L,h,e,.012],[L-.039,h+.001,e*1.24,.023],[L-.134,h-.009,w*.91,.036],[L-.225,h-.021,w,.042],
  [L-.35,h-.039,w*1.13,.057],[.445,.023,w*1.14,.053],[.255,-.079,w*.91,.022]
 ],[16,15]);
 // 尾殼由座墊下方插入，離開泡棉後才展寬。
 if([0,3,6,8,9,13,14].includes(i)){
  const join=seatCuts[i][2][7][0]*.001;
  for(let row of rows){
   const t=clamp((join+.05-row[0])/.13);
   row[2]*=1-.31*t;
   row[1]-=.027*t
  }
 }
 // 競賽薄殼的兩側向下折，中央升起肋脊，兩台 YZ 使用各自的收尾寬度。
 if(mx||i===2||i>=15)for(const row of rows){
  const q=clamp((L-row[0])/.29);
  row[2]*=mix(i===11?.82:i===2||i>=15?.94:1.15,1,smooth(0,.78,q));
  row[3]*=mix(.84,1.17,sin(q*PI))
 }
 const surface=guardLoft(p,'Tail / '+b.code,rows,coat,coat,mx?.007:.011,[3,7,8,9,13,14].includes(i)?.76:.18,.4);
 if(mx||i===2||i>=15){
  const g=surface.geometry,{cols,rows:n}=surface.userData,attr=g.attributes.position;
  for(let j=0;j<2*n*cols;j++){
   const x=abs(attr.getX(j)),z=attr.getZ(j),k=smooth(L-.32,L-.23,z)*(1-smooth(L-.057,L,z));
   const ridge=(i===11?.008:.005)*exp(-pow(x/.02,2))-.0037*exp(-pow((x-.038)/.01,2));
   attr.setY(j,attr.getY(j)+k*ridge)
  }
  g.computeVertexNormals();g.computeBoundingSphere()
 }
 shellBody(p,0x24272b,[[.129,-.136,.086,.038],[.283,-.111,.099,.057],[.443,-.058,w,.058],[L-.313,.006,w*.89,.047],[L-.119,h-.056,e*.91,.017]],12);
 return tailHardware(p,b.code==="XLR"?bikes.indexOf(b):i,b,L,h,surface)
}


// 車尾依各車的版型建立，尺寸為配合遊戲車架建模的 mm 值，並非原廠量測值。
// 半側燈罩輪廓由上緣向下排序。燈型、方向燈寬與牌架角度分別設定。
const aftKits=[
 {title:'CRF300L　折角尾燈',note:'紅色後土除下收進黑色尾座，中央尾燈下另設牌照燈。長柄方向燈以橡膠座支撐。',cut:[[0,25],[48,23],[67,12],[58,-16],[30,-25],[0,-26]],span:181,kind:'blade',drop:198,tilt:27,dy:49},
 {title:'YZ250F　四行程 MX',note:'藍色高翹尾殼從座尾向後收尖，底面有補強筋與防泥襯板。競賽配置省去道路燈具及牌架。',race:true},
 {title:'300 EXC　耐力尾組',note:'依歐規道路燈組配置。橘色窄尾殼下嵌入扁尾燈，牌照照明與左右方向燈固定在黑色延伸座上。',cut:[[0,14],[38,14],[51,9],[41,-8],[21,-14],[0,-15]],span:151,kind:'sport',drop:165,tilt:34,dy:37,led:7},
 {title:'DR-Z400S　工具包',note:'黃色後土除上設黑色隨車工具包，尾端是寬面紅燈和橡膠柄方向燈。包邊、拉鍊與固定帶依車尾可用空間配置。',cut:[[0,28],[52,28],[64,20],[65,-15],[57,-26],[0,-28]],span:192,kind:'block',drop:195,tilt:21,dy:57},
 {title:'KLX230　黑色延伸尾座',note:'綠色尾殼下接較深的黑色燈座，紅色燈罩兩側向內斜收，搭配外伸的琥珀色方向燈。',cut:[[0,23],[53,21],[61,11],[57,-15],[42,-23],[0,-26]],span:173,kind:'amber',drop:191,tilt:28,dy:53},
 {title:'R 1250 GS　LED 尾燈',note:'後座兩側的銀色扶手連到開孔載物平台。尾燈採分層發光排列，後輪外另有隨單搖臂運動的防濺板。',cut:[[0,25],[48,30],[90,22],[96,14],[84,-9],[48,-25],[0,-28]],span:206,kind:'blade',drop:195,tilt:30,dy:54,led:11},
 {title:'CRF150L　小型尾座',note:'短紅尾搭配窄版燈罩、獨立牌照燈與透明方向燈。中央燈泡在煞車時切換至較亮的發光狀態。',cut:[[0,22],[43,21],[58,12],[43,-14],[16,-22],[0,-24]],span:163,kind:'clear',drop:172,tilt:29,dy:47},
 {title:'Tricker　短尾扶手',note:'短黑尾殼配弧形燈面與緊湊牌架。後座兩側保留銀色提把，方向燈收在短支架上。',cut:[[0,23],[29,20],[45,11],[50,0],[46,-13],[28,-22],[0,-24]],span:147,kind:'round',drop:151,tilt:32,dy:49},
 {title:'XR400R　背負式尾燈',note:'白色後土除上方裝設凸起紅燈與黑色底座，保留外露螺絲與舊式燈罩刻紋。採林道配置，無牌架和方向燈。',cut:[[0,24],[35,23],[48,15],[50,-14],[42,-22],[0,-23]],dy:-22},
 {title:'Serow 250　長尾 LED',note:'依 2018 年式延長後土除，窄長 LED 燈組收在白色尾端下方。左右扶手對應後座兩側。',cut:[[0,15],[45,16],[60,10],[53,-8],[29,-15],[0,-17]],span:171,kind:'amber',drop:185,tilt:26,dy:38,led:9},
 {title:'VR150　鋼管貨架',note:'依越野高版保留黑色管架與橫桿。架下是傳統寬尾燈、外伸式方向燈和獨立反光片。',cut:[[0,29],[46,29],[58,23],[62,12],[61,-17],[49,-26],[0,-27]],span:181,kind:'block',drop:186,tilt:24,dy:55},
 {title:'YZ125　二行程 MX',note:'比四行程車更窄的座尾與藍色後土除，底面分出雙側導泥筋，右側可見細長消音管。競賽配置省去尾燈和牌架。',race:true},
 {title:'390 ADV　雙側扶手',note:'階梯座墊後端以黑色扶手銜接行李平台。尾燈採折角排列，長牌架上分開安裝方向燈和牌照燈。',cut:[[0,20],[48,28],[83,24],[76,7],[55,-13],[20,-22],[0,-22]],span:186,kind:'sport',drop:208,tilt:32,dy:53,led:9},
 {title:'DT125　平面鋼管貨架',note:'黑色貨架以兩道斜撐固定，搭配寬紅色尾燈、獨立燈座及橘色方向燈。',cut:[[0,27],[51,27],[65,17],[65,-16],[55,-25],[0,-25]],span:185,kind:'block',drop:166,tilt:24,dy:47},
 {title:'XR650L　寬面尾燈',note:'白色後土除上有工具包與架高的黑色燈座，燈罩內有直條刻紋，兩側各有一支琥珀色方向燈。',cut:[[0,32],[54,32],[68,24],[70,-20],[61,-31],[0,-32]],span:201,kind:'round',drop:189,tilt:22,dy:55},
 {title:'EC 300　窄尾殼',note:'紅色窄尾殼下採短燈座與小型 LED 燈列。遊戲採加裝道路燈組的配置，含前後方向燈與牌架。',cut:[[0,13],[34,13],[48,6],[39,-9],[24,-13],[0,-15]],span:152,kind:'sport',drop:124,tilt:35,dy:33,led:9},
 {title:'TE 300　輕量窄尾',note:'白色後土除下收進短 LED 尾燈，搭配林道道路燈組。',cut:[[0,13],[32,12],[46,4],[36,-10],[21,-14],[0,-15]],span:150,kind:'sport',drop:122,tilt:34,dy:32,led:9},
 {title:'450 Rally　後油箱',note:'雙前油箱以外，座墊下方另有 15.8 L 白色後油箱，右後側可見加油口。尾端採短燈座與競賽用窄尾。',cut:[[0,16],[38,16],[53,7],[43,-10],[25,-16],[0,-16]],span:163,kind:'sport',drop:137,tilt:30,dy:36,led:11},
 {title:'300 SE　藍色窄尾',note:'短 LED 尾燈配道路方向燈，牌架隨後土除上揚。',cut:[[0,12],[31,11],[47,7],[37,-8],[24,-12],[0,-13]],span:151,kind:'amber',drop:132,tilt:36,dy:32,led:9}
];
aftKits.push(
 {...aftKits[8],title:'XLR250R',kind:'block',span:165,drop:164,tilt:28},
 {...aftKits[7],title:'CT125',kind:'block',span:160,drop:172,tilt:27,dy:44,led:8});
const aftReferences=[
 "https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF300L/2023/CRF300_13K1TP01_1.pdf#page=121",
 "https://www.yamaha-parts.ca/yamaha-motorcycle/250-MOTO/2024/YZF/YZ250F/FENDER/2020_81666-81666/23/0/87318",
 "https://www.ktmshop.se/bike-manuals/F7403X7_EN.pdf#page=29",
 "https://suzukicycles.com/DualSport/2024/DR-Z400S",
 "https://www.kawasaki.com/en-us/owner-center/parts/243997/2020/klx230blf",
 "https://www.realoem.com/bmw/en/partgrp?id=0M01-EUR-11-2019-K50-BMW-R_1250_GS_21_0M01%2C_0M03_&mg=63",
 "https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF150L/2022/CRF150L_13K84H01_0.pdf#page=78",
 "https://yoshiparts.com/parts/yamaha-5XT847100000",
 "https://www.partzilla.com/catalog/honda/motorcycle/1998/xr400r-a/taillight",
 "https://www.yamaha-motor.co.jp/mc/yamaha-motor-life/2018/07/20180725-001.html",
 "https://www.hartfordbuy.com.tw/zh-TW/part/part-assy-list?id=13",
 "https://www.partzilla.com/product/yamaha/B4X-21610-01-00",
 "https://mobil.ktmshop.se/bike-manuals/F5303X9_EN.pdf#page=30",
 "https://global.yamaha-motor.com/business/omdo/products/dt/feature.html","https://www.dirtrider.com/dirt-bikes/honda-xr650l-technical-information/","https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html",
 "https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html","https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual","https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86"
];
aftReferences.push(...bikes.slice(19,21).map(b=>b.refs[0]));
function aftPanel(i){
 const c=aftKits[i],e=equipment[bikes[i].code];
 return '<details id="aftDetail"><summary>車尾、燈具與載物結構</summary><p>'+c.note+'</p><p>'+e.light+'</p><div class="testLinks"><a href="'+e.ref.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">燈具與車型資料 ↗</a><a href="'+aftReferences[i].replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">車尾參考資料 ↗</a></div><small>比例、燈面紋理與固定件依車模估算，部分圖例來自其他市場或年式。有牌架的車款可在個人設定更改車牌號。</small></details>'
}
function tailSignalPair(p,t,front,x,y,z){
 const {kind}=t.kit;
 if(!kind)return;
 const slim=kind==='sport'||kind==='blade',round=kind==='round',block=kind==='block';
 const cut=slim?[[-34,7],[-24,12],[25,11],[36,7],[29,-5],[-18,-12],[-33,-6]]:
  round?Array.from({length:16},(_,j)=>[24*cos(j*PI/8),22*sin(j*PI/8)]):
  block?[[-33,14],[-27,21],[25,21],[35,13],[35,-14],[28,-21],[-27,-21],[-33,-14]]:
  [[-30,8],[-20,16],[17,18],[31,12],[35,1],[29,-12],[12,-17],[-24,-14],[-31,-7]];
 for(let s of [-1,1]){
  const base=front?.089:.04,cx=s*x;
  rod(p,0x25282b,[s*base,y+.006,z],[s*(x-.012),y,z],.0125,.009,10);
  for(let j=0;j<4;j++)axle(p,0x121619,s*(base+.011+j*.006),y+.005,z,.014,.0035,10);
  const head=group(p,cx,y,z);
  t.housings.push({head,s,front});
  head.rotation.y=(front?PI:0)+s*(front?-1:1)*.13;
  const shape=cut.map(([u,v])=>[u*s*(front?-1:1),v]);
  fascia(head,0x22262b,shape,-.024,.025,.004);
  fascia(head,0x494f51,shape,.002,.002,.0016);
  const inner=shape.map(([u,v])=>[u*.94,v*.91]);
  const face=fascia(head,t.signals[s>0?1:0],inner,.005,.009,.0023);
  face.name=(front?'Front ':'Rear ')+(s<0?'L':'R');
  for(let j=-2;j<=2;j++){
   const m=slim?0xff9632:block||round||kind==='amber'?0xd77319:0xffbb67;
   const X=.008*j;
   box(head,m,X,.001,.0168,.004,slim?.006:.015,.001)
  }
  rod(head,steel,[0,-.006,-.025],[0,-.006,-.029],.003,.003,6);
  bake(head)
 }
}
function illuminateAft(t,night,brake){
 if(!t.lens)return;
 const state=brake?2:night?1:0;
 if(t.level!==state){
  t.level=state;
  t.lens.material.color.set([0x741018,0xe11718,0xff4730][state]);
  t.core.color.set([0xb42122,0xff6142,0xffede2][state]);
 }
 if(t.plateLight&&t.night!==night){
  t.night=night;t.plateLight.color.set(night?0xfff9d7:0xb6bdaf)
 }
}
function setTurnLamps(t,active){
 if(t.active!==active){
  t.active=active;
  for(const {glow,s} of t.housings)if(glow)glow.visible=active===s;
  t.signals.forEach((m,j)=>m.color.set(active===(j?1:-1)?0xffbd31:t.unlit))
 }
}
// 牌號只在本機後牌面使用，不進入公開房間或身分同步資料。
const roadPlate=(()=>{
 const key='ghk/rear-plate/1',color='#152524',font='900 92px Arial';
 const valid=s=>s===''||s.length<=8&&/^[A-Z0-9]+(?:-[A-Z0-9]+)?$/.test(s);
 let number='';
 try{const stored=localStorage.getItem(key);if(stored&&valid(stored))number=stored}catch{}
 const text=i=>number||'GHK-'+pad(i+1);
 function mount(strut,t,y,w,h){
  const decal=label(strut,text(t.i),color,0,y,.0215,w,h,0,0,'',font,1.75);
  t.plate=decal.material.map
 }
 function save(value){
  if(!valid(value))return false;
  try{
   if(value)localStorage.setItem(key,value);else localStorage.removeItem(key)
  }catch{return false}
  number=value;
  for(const m of models){
   const t=m?.tail;
   if(!t?.plate)continue;
   drawLabel(t.plate.image,text(t.i),color,'',font,1.75);t.plate.needsUpdate=true
  }
  return true
 }
 return {mount,save,valid,read:()=>number}
})();
// 牌架與後擋水板分開建模。牌面朝後，螺絲、照明窗和反光片沿支架共用同一傾角。
function rearHanger(p,t,L,h){
 const c=t.kit,i=t.i,d=c.drop*.001,z=L-.03;
 const y=h-c.dy*.001-.015;
 const strut=group(p,0,y,z);
 strut.rotation.x=-c.tilt*PI/180;
 const W=i===2||i===7||i>=15?.076:i===5||i===12?.103:.091;
 const outline=[[47,31],[64,8],[53,-47],[W*920,-d*530],[W*910,-d*794],[41,-d*975],[0,-d*1000]];
 const sym=outline.concat(outline.slice(0,-1).reverse().map(([x,y])=>[-x,y]));
 fascia(strut,0x23272a,sym,-.02,.024,.003);
 for(let s of [-1,1]){
  rod(strut,0x14191e,[s*.043,.005,-.022],[s*.029,-d*.88,-.021],.008,.005);
  rod(p,dark,[s*.038,y+.019,z-.112],[s*.041,y-.028,z+.003],.014,.009);
  rod(strut,steel,[s*.031,-.022,.005],[s*.031,-.022,.011],.0045,.0045,6)
 }
 t.plateLight=new T.MeshBasicMaterial({color:0xb6bdaf});
 box(strut,0x171b1f,0,-d*.276,.017,.075,.026,.04,-.1);
 box(strut,t.plateLight,0,-d*.337,.024,.052,.006,.023);
 const center=-d*.616,H=d*.461;
 box(strut,0x111519,0,center,.009,2*W+.007,H+.009,.012);
 box(strut,0xa4a9ab,0,center,.017,2*W,H,.004);
 box(strut,0xf5f3dd,0,center,.0197,2*W-.006,H-.006,.002);
 roadPlate.mount(strut,t,center-.003,W*1.84,H*.74);
 for(let s of [-1,1])rod(strut,0x505557,[s*W*.735,center+H*.364,.02],[s*W*.735,center+H*.364,.025],.004,.004,6);
 box(strut,black,0,-d*.927,.009,.089,.022,.009);
 box(strut,0xae1513,0,-d*.927,.015,.081,.015,.008);
 for(let k=-5;k<=5;k++)box(strut,0xf53420,k*.0066,-d*.927,.0196,.003,.011,.001,0,0,-.32);
 bake(strut);
 const baseZ=z+.009;
 box(p,0x24272a,0,y-.014,baseZ,.105,.031,.046);
 tailSignalPair(p,t,false,c.span/1000,y-.014,baseZ)
}
function stopAssembly(p,t,L,h){
 const {kit:c,i}=t,raised=i===19||i===8||i===14,Y=h+(i===14?.046:-c.dy*.001),Z=L+(i===14?-.003:raised?-.04:.008);
 const mount=group(p,0,Y,Z),W=max(...c.cut.map(v=>v[0]))*.001;
 const profile=c.cut.concat(c.cut.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
 // 燈殼內分成底座、密封邊、紅色折射面與發光芯。
 const scale=(a,b)=>profile.map(([x,y])=>[a*x,b*y]);
 const roof=raised?h-.027:h-.061;
 if(i===14){
  shellBody(p,0x28292a,[[Z-.148,h-.015,.04,.021],[Z-.08,h+.012,.057,.036],[Z-.015,h+.006,.063,.018]],10);
 }
 shellBody(p,0x242528,[[Z-.169,roof,W*.9,.027],[Z-.073,raised?Y:min(h-.052,Y),W*1.045,raised?.039:.03],[Z-.025,Y,W,.025]],12);
 fascia(mount,0x171b1f,scale(1.10,1.19),-.052,.046,.005);
 fascia(mount,0x39383a,scale(1.05,1.09),-.008,.006,.0026);
 fascia(mount,0x690912,profile,0,.01,.003);
 const lens=t.lens=fascia(mount,new T.MeshBasicMaterial({color:0x741018}),scale(.948,.871),.011,.006,.002);
 lens.name=bikes[i].code+' / rear lens';
 t.anchor=[0,bikes[i].seat+Y,Z+.034];
 t.core=new T.MeshBasicMaterial({color:0xb42122});
 // 反光稜格置於透明外鏡之下。上緣的高光跟著燈罩形狀轉折。
 const clear=new T.MeshPhongMaterial({color:0xff7474,transparent:true,opacity:.13,depthWrite:false,specular:0xffdfd4,shininess:68});
 fascia(mount,clear,scale(.965,.93),.017,.006,.002);
 const band=scale(.89,.76);
 for(let j=0;j<band.length;j++){
  const a=band[j],b=band[(j+1)%band.length];
  rod(mount,a[1]>8?0xf96c5a:0x5c1112,[a[0]*.001,a[1]*.001,.02],[b[0]*.001,b[1]*.001,.02],.00083,.00083,5)
 }
 if(c.led){
  const rows=i===5||i===12?2:1;
  // 兩側向上收束的導光列。
  const dots=[];
  for(let j=0;j<c.led;j++){
   const u=2*j/(c.led-1)-1;
   for(let l=0;l<rows;l++){
    const X=u*W*.74,Y=(i===12?.012:i===5?.007:.002)*abs(u)+(l-(rows-1)*.5)*.012;
    box(mount,0x941121,X,Y,.0189,.012,.009,.002);
    dots.push([X,Y])
   }
  }
  const pts=[];
  for(const [x,y] of dots)for(let j=0;j<8;j++){
   const a=j*PI/4,b=a+PI/4;
   pts.push(x,y,.0209,x+.0049*cos(a),y+.0035*sin(a),.0209,x+.0049*cos(b),y+.0035*sin(b),.0209)
  }
  mesh(mount,geoData(pts),t.core)
 }else{
  const middle=rod(mount,t.core,[0,0,.018],[0,0,.021],.012,.011,20);middle.scale.x*=1.27;
  for(let j=-2;j<=2;j++){
   box(mount,0xe54a2b,j*.0043,0,.0213,.0007,.017-.002*abs(j),.0006);
  }
  for(let y of [-1,1])for(let j=0;j<11;j++){
   const x=(j-5)*W*.105;
   box(mount,0xb6231c,x,y*.014,.019,.0024,.002,.002)
  }
  for(let s of [-1,1]){
   for(let j=0;j<5;j++){
    const x=s*W*(.34+.082*j);
    box(mount,j%2?0xb31a21:0x99101b,x,0,.019,.002,.028-j*.0018,.002)
   }
   const x=W*.825*s;
   rod(mount,0x41161a,[x,0,.017],[x,0,.026],.0045);
   rod(mount,0x87878b,[x,0,.026],[x,0,.027],.0027,.0027,6)
  }
 }
 bake(mount);
 if(c.kind)rearHanger(p,t,L,h)
}
function tailHardware(p,i,b,L,h,surface){
 const c=aftKits[i],t={i,kit:c,lens:null,anchor:[0,b.seat+h,L],level:-1,active:0,signals:[],housings:[]};
 t.night=false;
 t.unlit=['block','amber','round'].includes(c.kind)?0xe07714:0xbac3c3;
 if(c.kind)t.signals=[-1,1].map(()=>new T.MeshBasicMaterial({color:t.unlit}));
 if(!surface){stopAssembly(p,t,L,h);bake(p);return t}
 // 依尾殼網格取鎖點。套筒止於內側，螺帽露在表面。
 const skin=surface.geometry.attributes.position;
 function onSkin(X,Z){
  let minD=Infinity,k=0;
  for(let n=0;n<surface.userData.rows*surface.userData.cols;n++){
   const d=abs(skin.getX(n)-X)+abs(skin.getZ(n)-Z);
   if(d<minD){minD=d;k=n}
  }
  return [skin.getX(k),skin.getY(k),skin.getZ(k)]
 }
 for(let s of [-1,1]){
  const [x,y,z]=onSkin(s*(c.race?.049:.042),L-(c.race?.174:i===3?.057:.119));
  rod(p,0x353940,[x,y-.014,z],[x,y+.002,z],.009,.009,12);
  rod(p,steel,[x,y+.002,z],[x,y+.005,z],.006,.006,6);
  rod(p,dark,[x,y+.005,z],[x,y+.0057,z],.0028,.0028,6);
  if(c.race||i===2||(i>=15&&i<=18)){
   const line=[];
   for(let j=0;j<13;j++){
    const [a,b,c]=onSkin(s*(.02+j*.003),L-.03-j*.019);
    line.push([a,b-.014,c])
   }
   bendPipe(p,0x18212b,line,.0055,15)
  }
 }
 if(!c.race)stopAssembly(p,t,L,h);
 if(i===13){
  // 平臺與後座同高，橫管與兩側斜撐共用鎖點。
  const rack=group(p);rack.name='DT125 / cargo rack';
  const y=h+.028,back=L-.064;
  bendPipe(rack,0x24282d,[[-.126,y,.593],[-.133,y,.755],[-.123,y,back-.023],[-.097,y,back],[.097,y,back],[.123,y,back-.023],[.133,y,.755],[.126,y,.593]],.011,36);
  for(let z of [.667,.749,.827,.911])rod(rack,0x262a2d,[-.13,y,z],[.13,y,z],.0085);
  for(let s of [-1,1]){
   bendPipe(rack,0x20252a,[[s*.12,-.049,.438],[s*.146,.014,.52],[s*.126,y,.594]],.012,9);
   rod(rack,0x1e2328,[s*.124,-.041,.526],[s*.126,y,.846],.009);
   for(let z of [.525,.719]){
    rod(rack,dark,[s*.134,.014,z],[s*.082,-.019,z],.01);
    axle(rack,steel,s*.142,.016,z,.009,.017,6)
   }
  }
  bake(rack)
 }
 if(i===3||i===14){
  // 防水工具包，帶拉鍊、壓帶與兩側固定扣。
  const zBag=i===14?.784:L-.147,bag=group(p,0,i===14?onSkin(0,zBag)[1]+.031:h+.007,zBag);
  if(i===14){bag.name='XR650L / tool pouch';bag.scale.set(1.13,1.18,1.06);bag.rotation.x=-.115}
  box(bag,0x191d22,0,-.024,-.01,.123,.019,.135);
  for(let n=-8;n<=8;n++)box(bag,0x677074,n*.007,.018,.084,.003,.002,.004);
  rod(bag,steel,[.055,.018,.085],[.06,.006,.089],.0025);
  const cut=[[-78,9],[-69,23],[-55,28],[54,28],[71,22],[78,5],[77,-19],[-77,-19]];
  fascia(bag,0x25292c,cut,-.082,.152,.009);
  fascia(bag,0x10151a,cut.map(([x,y])=>[x*.98,y*.43+11]),-.088,.164,.004);
  for(let s of [-1,1]){
   const x=s*.047;
   box(bag,0x3b4046,x,.037,0,.018,.005,.175);
   box(bag,0x3b4046,x,0,.081,.018,.058,.004);
   box(bag,0x656c70,x,.008,.085,.023,.016,.006);
   box(bag,dark,x,.008,.089,.014,.008,.005)
  }
  if(i===3)label(bag,'SUZUKI','#d5d6d2',0,-.002,.083,.064,.013,0);
  bake(bag)
 }
 if(i===5||i===12){
  const GS=i===5,Y=GS?.148:.179,tint=GS?0x9fa4aa:0x292d33;
  for(let s of [-1,1]){
   const X=s*(GS?.182:.163);
   bendPipe(p,tint,[[s*.134,.032,.396],[X,.121,.478],[X*1.075,Y,.679],[X*.91,Y,L-.067],[X*.7,Y,L-.016]],GS?.018:.016,18);
   rod(p,tint,[s*.118,.003,.512],[X*.92,Y-.01,L-.092],.015);
   rod(p,tint,[s*.094,h-.031,L-.082],[s*.102,Y,L-.082],.012,.016);
   box(p,tint,s*.109,Y,L-.098,.034,.018,.194);
   for(let d of [.051,.145]){
    rod(p,dark,[s*.109,Y+.007,L-d],[s*.109,Y+.013,L-d],.009);
    rod(p,steel,[s*.109,Y+.013,L-d],[s*.109,Y+.016,L-d],.005,.005,6)
   }
   rod(p,tint,[X*.84,Y,L-.05],[X*.67,Y,L-.182],.011);
   if(GS){
    rod(p,tint,[s*.121,-.246,.241],[s*.148,.034,.583],.019);
    rod(p,tint,[s*.13,.032,.375],[s*.145,-.159,.331],.019)
   }
  }
  for(let j=0;j<4;j++)box(p,tint,0,Y,L-.019-j*.054,.284+(GS?.018:0)+j*.014,.019,j===0?.035:.026);
  box(p,0x30353b,0,Y+.01,L-.024,.122,.007,.029)
 }
 bake(p);return t
}
