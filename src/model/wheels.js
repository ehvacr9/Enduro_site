// 前、後胎規格、斷面寬 mm、輪圈口徑與圈寬 in、碟盤 mm、輪圈色、輪轂、卡鉗、胎紋、節距、齒數、鏈條規格
const wheelKit=[
 ['80/100-21','120/80-18',80,120,21,18,1.60,2.15,256,220,0x212327,0x41454b,0x32383a,'gp',46,14,40,520],
 ['80/100-21','110/90-19',80,110,21,19,1.60,2.15,270,240,0x1743be,0xbac2c5,0xaaa9a3,'mx',36,13,50,520],
 ['90/90-21','140/80-18',90,140,21,18,1.60,2.15,260,220,0x242528,0xa9afb1,0xada89d,'fim',38,14,45,520],
 ['80/100-21','120/90-18',80,120,21,18,1.60,2.15,250,220,0x25272a,0x8e959b,0x626868,'tw',42,15,44,520],
 ['2.75-21','4.10-18',74,108,21,18,1.60,2.15,265,220,0x242628,0x899095,0xb2b4ae,'gp',46,14,45,520],
 ['120/70 R19','170/60 R17',120,170,19,17,3,4.5,305,276,0xce983b,0x292d33,0xbd985c,'road',40,11,32,0],
 ['2.75-21','4.10-18',74,106,21,18,1.60,2.15,240,220,0x242529,0xb9bfc2,0x393e40,'gp',44,15,49,428],
 ['80/100-19','120/90-16',80,120,19,16,1.85,2.50,220,203,0xd95717,0x2d3035,0x38393a,'block',38,15,45,428],
 ['80/100-21','110/100-18',80,110,21,18,1.60,2.15,240,220,0xc7cbcd,0xabb0af,0x9c9c93,'cross',34,15,45,520],
 ['2.75-21','120/80-18',75,120,21,18,1.60,2.15,245,203,0xce9e49,0xa0a9ad,0x434950,'trail',48,15,48,428],
 ['3.00-21','110/80-18',78,110,21,18,1.60,2.15,240,220,0xc0c5c9,0xb4b8b9,0x383a3c,'dual',42,17,47,428],
 ['80/100-21','100/90-19',80,100,21,19,1.6,1.85,270,240,0x173ebd,0xb5babe,0xa0a39e,'scoop',38,13,49,520],
 ['100/90-19','130/80-17',100,130,19,17,2.5,3.5,320,230,0x22252a,0x313437,0x34383d,'adv',40,15,45,520],
 ['2.75-21','4.10-18',70,104,21,18,1.6,1.85,0,0,0xd1d5d7,0x424848,0x494f52,'gp',42,15,47,428],
 ['3.00-21','4.60-18',76,117,21,18,1.60,2.15,256,220,0x232528,0xb4b5b8,0x8b9095,'gp',44,15,45,520],
 ['90/90-21','140/80-18',90,140,21,18,1.6,2.15,260,220,0xcdd2d3,0xb8bcbe,0x858685,'fim',38,14,45,520],
 ['90/90-21','140/80-18',90,140,21,18,1.6,2.15,260,220,0x252629,0xbfc1c0,0x868989,'fim',38,14,45,520],
 ['90/90-21','140/80-18',90,140,21,18,1.6,2.15,300,240,0x191b20,0xb3b6b5,0x929295,'dual',40,14,51,520],
 ['90/90-21','140/80-18',90,140,21,18,1.6,2.15,260,220,0x182133,0x235ac3,0x8a8e90,'fim',38,13,48,520],
 ['3.00-21','4.60-18',76,117,21,18,1.6,2.15,240,220,0xc5c6cb,0x898c8f,0x424344,'dual',44,16,50,520],
 ['80/90-17','80/90-17',80,80,17,17,1.6,1.6,220,190,0x252629,0x373839,0x262629,'block',42,14,38,428]
].map(([ft,rt,fw,rw,f,r,fr,rr,fd,rd,rim,hub,cal,type,rows,n,N,chain],i)=>({ft,rt,fw,rw,f,r,fr,rr,fd,rd,rim,hub,cal,type,rows,n,N,chain,links:[106,114,118,112,108,0,130,124,108,128,128,112,112,116,110,118,118,122,118,108,108][i],p:chain===428?.0127:.015875,abs:[0,4,5,12].includes(i)}));
const wheelSources=[["https://hondanews.eu/eu/lv/motorcycles/media/pressreleases/430364/23ym-honda-crf300l-8","https://www.jtsprockets.com/catalogue/model/s1064/","https://www.doble.co.uk/new-bikes/adventure/crf-300l/2025","https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF300L/2023/CRF300_13K1TP01_1.pdf#page=114"],["https://www.yamahamotorsports.com/models/24-yz250f/specs","https://www.jtsprockets.com/catalogue/model/s3731/","https://www.alkhorayefshop.com/acc_eng/104810138-motorcycles-off-road-motocross-yamaha-model-yz250f-2024.html","https://asset.lemansnet.com/static/sites/mooseracing/pdf/moose_26_2_wheel.pdf#page=238"],["https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-155","https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-93","https://www.ktm.com/es-cr/models/enduro/2-tiempos/2024-ktm-300-exc.html","https://www.ktm-parts.ca/ktm-motorcycle/300_Moto/2024/EXC/300-EXC/REAR-WHEEL/4900/15/0/4900"],["https://suzukicycles.com/DualSport/2024/DR-Z400S","https://asset.lemansnet.com/static/sites/mooseracing/pdf/2019_moose_racing.pdf#page=177","https://www.j-jsales.com/Motorcycles-Suzuki-DR-Z400S-2024-Huron-OH-cd41fe7f-53d7-44f5-a327-b02a0054cad2"],["https://prtimes.jp/a/?f=d28066-20190731-4589.pdf#page=1","https://bikematrix.net/bikes/2020-Kawasaki-KLX230","https://response.jp/article/img/2023/10/25/376155/1947751.html","https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/244817?modelcode=KLX230AMFNL&modelyear=2021#page=2"],["https://motorcyclespecifications.com/bmw-r-1250gs-hp-2019-specs/","https://ownersmanuals2.com/bmw/r-1250-gs-2019-owners-manual-73645/page-227","https://www.motorcyclespecs.co.za/model/bmw/bmw-r1250gs-hp-19.html"],["https://imagewebsite.astra-honda.com/uploads/download/fa-honda-flyer-crf150-a4-bk-01-1-28072025-064859.pdf#page=2","https://2rom-prd-data.hondamotopub.com/om/HPI/CRF150L/2019/CRF150L_32K84A001_0.pdf#page=108","https://hondamotormakassar.com/detail/20318/crf-150l.html","https://www.hondacengkareng.com/produk/rantai-roda-crf-150l/"],["https://bikeswiki.com/Yamaha_XG250_Tricker","https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html","https://www.autoby.jp/_ct/17201307","https://www.xam-japan.co.jp/_TEST/cp-bin/wordpress/wp-content/uploads/2024/05/350d12323dbd720f5d6ef0c002e26e61.pdf#page=9"],["https://global.honda/jp/news/1997/2970703.html","https://www.cross-center.com/en/brake-discs-brake-pads/brake-discs/honda-brake-discs/xr-400-r/","https://www.ebay.com/itm/326294963232","https://d347awuzx0kdse.cloudfront.net/serco2/content-file/Serco_ProTaper_Catalogue_2018_CRC.pdf#page=21"],["https://bikez.com/motorcycles/yamaha_serow_250_2018.php","https://www.yamaha-motor.co.jp/mc/lineup/pdf/Catalog_touringserow_2018.pdf#page=2","https://www.autoby.jp/_ct/17205000","https://www.bikebros.co.jp/catalog/2/131_2/"],["https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858bc16f","https://www.hartfordbuy.com.tw/en-US/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-87768a33","https://www.mobile01.com/topicdetail.php?f=655&t=700872","https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85830b16"],["https://www.yamahamotorsports.com/models/24-yz125/specs","https://www.bike-parts-yam.com/yamaha-motorcycle/125-MOTO/2024/YZ/YZ125/REAR-WHEEL/2020_81568-81568/30/0/87309","https://www.teammoto.com.au/new-bikes/yamaha/yz125/","https://www.denniskirk.com/jt-sprockets/front-sprocket.p80950.prd/2024-yamaha-yz125"],["https://www.ktm.com/en-us/models/1001532742/2024-ktm-390-adventuresw/technical-specifications.html","https://www.ktmonline.fr/en/chain-and-sprocket-kits/5390-15-45-tooth-chain-kit-for-ktm-390-duke-adventure-3000119095017.html","https://paultan.org/2023/02/01/ktm-390-adventure-2023-dapat-versi-rim-spoked/","https://www.garagedex.com/moto/chain/ktm/390-adventure/"],
 ["https://global.yamaha-motor.com/business/omdo/products/dt/","https://yamaha-moto.cfaomobility-gambia.com/media/gamme/modeles/files/FP_228_DT125_CFAO_en_BD-1.pdf#page=1"],["https://powersports.honda.com/motorcycle/dual-sport/xr650l/2025/xr650l","https://www.dirtrider.com/dirt-bikes/honda-xr650l-technical-information/"],["https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html","https://www.cyclenews.com/2023/08/article/2024-gasgas-ec-300-review/"],
 ...bikes.slice(16).map(b=>b.refs)
];
const wheelFinish=new T.MeshPhongMaterial({flatShading:true,vertexColors:true,shininess:46,specular:0x383a3c});
const tireFinish=new T.MeshPhongMaterial({flatShading:true,vertexColors:true,shininess:7,specular:0x090a0c});
function compressParts(parent,finish=wheelFinish){
 const parts=parent.children.filter(o=>o.isMesh&&!o.material.vertexColors&&!o.material.map);
 return mergeRigidParts(parent,parts,finish,true)
}
function spun(p,color,section,n=64){
 const g=new T.LatheGeometry(section.map(([x,r])=>new T.Vector2(r,x)),n);
 const o=mesh(p,g,color);o.rotation.z=-PI/2;return o
}
// 相同尺寸與花紋的壓印共用貼圖；左右面仍由各自的 UV 決定閱讀方向。
const sidewalls=new Map();
function sidewallFinish(size,pattern){
 const key=size+'|'+pattern;
 if(sidewalls.has(key))return sidewalls.get(key);
 const tex=canvas(1024,48),g=decalContext(tex);
 g.font='italic 900 31px Arial';g.fillStyle='#555555';g.textBaseline='middle';g.textAlign='center';
 g.fillText(size,215,26);g.fillText(pattern,690,26);
 for(let j=0;j<6;j++){g.fillRect(420+9*j,13,4,20);g.fillRect(894+9*j,13,4,20)}
 const map=texture(tex);map.wrapS=T.RepeatWrapping;
 const material=new T.MeshPhongMaterial({map,alphaTest:.46,side:T.DoubleSide,shininess:4});
 sidewalls.set(key,material);
 return material
}
function* tireSurface(p,i,front,R,B,w,u){
 const k=wheelKit[i],kind=k.type,mx=['mx','cross','fim','scoop'].includes(kind),street=kind==='road',ad=kind==='adv',
 h=({road:.005,adv:.008,block:.009,gp:.011,tw:.009,dual:.010,trail:.012,mx:.017,fim:.014,cross:.016,scoop:.017})[kind]*(front?.88:1),
 drop=min(.58*w,(R-B-h)*.54),edge=R-h-drop,A=B+.009,rx=(edge+A)/2,
 N=k.rows+(front?4:0),step=TAU/N,verts=[],ind=[],cols=[],
 crown=t=>R-h-drop*(1-sqrt(max(0,1-t*t*.99)));
 let half=[[u-.004,B-.006],[u+.001,A],[w*.97,rx],[w,edge]];
 for(let j=11;j>=0;j--)half.push([w*j/12,crown(j/12)]);
 const rubber=group(p);
 spun(rubber,0x191a1e,half.map(([x,y])=>[-x,y]).concat(half.slice(0,-1).reverse()),72);
 for(let s of [-1,1]){
  for(let [x,r,t] of [[w*.972,rx,.0014],[w*.997,edge,.0009],[u+.002,A,.0015]])ring(rubber,0x27282b,s*x,0,0,r,t,64);
  const hh=min(.016,(edge-A)*.4),v=[],uv=[],ix=[];
  for(let j=0;j<=96;j++)for(let l of [-1,1]){
   let a=s*j*TAU/96,rad=rx+hh*(1+l)*.47;
   v.push(s*(w*.97+.0009+(rad-rx)/(edge-rx)*.03*w),rad*cos(a),-rad*sin(a));uv.push(j/48,(l+1)/2);
   let m=v.length/3-1;if(j&&l>0)ix.push(m-3,m-1,m,m-3,m,m-2)
  }
  let gg=geoData(v,null,uv,true);gg.setIndex(ix);gg.computeVertexNormals();
  mesh(p,gg,sidewallFinish(front?k.ft:k.rt,street?'RADIAL':mx?'NHS   •   OFF ROAD':ad?'M + S':'TRAIL'))
 }
 compressParts(rubber,tireFinish);yield;
 const shade=[0x26272a,0x2b2c2e,0x222326,0x303032].map(x=>new T.Color(x));
 // 每顆胎塊在弧形胎冠上取樣。底部較寬，外角有退縮，胎肩向外側翻折。
 function lug(j,x,t,dx,dt,angle,tint=0,notch=false,stepUp=false){
  let base=verts.length/3,c=shade[tint],corners=notch?[[-1,-1],[-.26,-1],[0,-.37],[.26,-1],[1,-1],[1,1],[-1,1]]:[[-1,-.79],[-.81,-1],[.83,-1],[1,-.77],[1,1],[-1,1]],cnt=corners.length;
  for(let top of [0,1])for(let [a,b] of corners){
   let f=top?1:1.08,xx=clamp(x+a*dx*.5*f,-.998,.998),an=step*(j+t+f*(b*dt*.5+angle*a)),rad=crown(xx)+(top?h:-.0025);
   verts.push((xx+(top?.064*xx*abs(xx):0))*w,rad*cos(an),rad*sin(an));let d=top?1:.37;cols.push(c.r*d,c.g*d,c.b*d)
  }
  // Battlecross 肩部的二階小方塊
  if(stepUp){
   const off=verts.length/3;
   for(let layer of [0,1])for(let [aa,bb] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    let xx=x+aa*dx*.246,an=step*(j+t+bb*dt*.207+angle*aa*.49),r=crown(xx)+h+(layer?.0022:-.0036);
    verts.push(w*(xx+.064*xx*abs(xx)),min(R,r)*cos(an),min(R,r)*sin(an));cols.push(.035,.036,.039)
   }
   for(let j=0;j<4;j++){const a=off+j,b=off+(j+1)%4;ind.push(a,a+4,b,b,a+4,b+4)}
   ind.push(off+4,off+6,off+5,off+4,off+7,off+6)
  }
  // x × z = -y
  for(let j=0;j<cnt;j++){let a=base+j,b=base+(j+1)%cnt;ind.push(a,a+cnt,b,b,a+cnt,b+cnt)}
  if(notch){for(let [a,b,d] of [[0,1,2],[0,2,6],[6,2,5],[2,4,5],[2,3,4]])ind.push(base+cnt+a,base+cnt+d,base+cnt+b)}
  else for(let j=2;j<cnt;j++)ind.push(base+cnt,base+cnt+j,base+cnt+j-1)
 }
 for(let j=0;j<N;j++){
  let alt=j%2,sg=alt?1:-1;
  if(street||ad){
   for(let s of [-1,1]){
    let sign=s*(front?-1:1),off=s<0?.5:0;
    lug(j,s*.236,off,.45,street?.88:.78,sign*(street?.19:.106),1);
    lug(j,s*.662,off+(front?-.31:.31),.34,street?.9:.72,sign*.115,0);
    lug(j,s*.914,off+(front?-.52:.52),.14,.81,sign*.067,2)
   }
  }else if(mx){
   if(alt&&kind!=='cross')lug(j,0,0,kind==='fim'?.55:.68,front?.36:.42,0,1,true);
   else for(let s of [-1,1])lug(j,s*.198,0,.34,kind==='scoop'?.32:.45,s*(kind==='scoop'?.086:.032),1,kind==='mx'&&!front);
   for(let s of [-1,1]){
    lug(j,s*(alt?.61:.535),.34,.29,kind==='cross'?.45:.38,s*.061,0,false,kind==='scoop');
    lug(j,s*.881,alt?.72:.63,.24,kind==='fim'?.54:.45,s*.061,alt?2:1,false,kind==='scoop')
   }
  }else if(kind==='gp'){
   if(alt)for(let s of [-1,1])lug(j,s*.204,0,.36,front?.65:.71,s*.033,1);
   else lug(j,0,0,front?.46:.43,.7,0,1);
   for(let s of [-1,1]){
    lug(j,s*(alt?.61:.46),.1,.32,front?.58:.68,s*(alt?-.044:.058),0);
    lug(j,s*.875,alt?.39:.05,.237,.6,s*.032,2)
   }
  }else if(kind==='tw'){
   for(let s of [-1,1]){
    const off=s===sg?.055:-.055;
    lug(j,s*.213,off,.38,.78,-s*.06,1);
    lug(j,s*.573,.46+off,.30,.73,s*.075,1);
    lug(j,s*.878,.16,.224,.73,s*.05,0)
   }
  }else{
   const block=kind==='block',dual=kind==='dual';
   if(block||dual||alt)lug(j,sg*(block?.15:dual?.12:0),0,block?.79:dual?.736:.71,block?.8:dual?.69:.64,sg*(block?.012:dual?.084:0),1,!dual&&!block);
   else for(let s of [-1,1])lug(j,s*.22,0,.37,.56,s*.074,1);
   for(let s of [-1,1]){
    lug(j,s*(s===sg?.676:.552),s===sg?.33:.55,block?.435:dual?.38:.31,block?.73:dual?.64:.54,s*.067,alt?1:0);
    if(!block||s!==sg)lug(j,s*.913,.03,.163,block?.72:.53,-s*.044,0)
   }
  }
 }
 const geo=geoData(verts,cols,null,true);geo.setIndex(ind);geo.computeVertexNormals();
 machined(mesh(p,geo,tireFinish),machining.tread).name='Tread / '+kind
}
function lacedRim(wh,i,front,B,u){
 const k=wheelKit[i],gs=i===5,tubeless=!front&&i===9,hubR=i===13?.067:gs?.057:front?.034:.046,hx=gs?.047:front?.039:.05,
 n=gs?40:36,dx=gs?u+.003:tubeless?.0035:.006,band=gs?.007:.004;
 const h=[[u-.003,B-.006],[u,B+.009],[u+.005,B+.01],[u+.006,B+.006],[u+.004,B-.006],[u-.005,B-.009],[u*.45,B-.009],[u*.31,B-.015],[0,B-.015]];
 spun(wh,k.rim,h.map(([x,y])=>[-x,y]).concat(h.slice(0,-1).reverse()),72);
 if(tubeless)spun(wh,k.rim,[[.004,B-.014],[.003,B-.029],[-.003,B-.029],[-.004,B-.014]]);
 for(let s of [-1,1]){
  ring(wh,k.rim,s*(u+.005),0,0,B+.007,.0018,64);
  if(gs)ring(wh,k.rim,s*(u+.002),0,0,B-.003,.007,64);
  if(!gs)axle(wh,k.hub,s*hx,0,0,hubR+.006,.009,32);
  else spun(wh,k.hub,[[s*hx-.006,hubR-.024],[s*hx-.006,hubR+.007],[s*hx+.006,hubR+.007],[s*hx+.006,hubR-.024],[s*hx-.006,hubR-.024]]);
 }
 if(gs&&!front)spun(wh,k.hub,[[-.09,.024],[-.09,.049],[.048,.049],[.059,.044],[.059,.024],[-.09,.024]],36);
 else{
  axle(wh,k.hub,0,0,0,hubR*.84,hx*2+.016,32);
  axle(wh,0x51575b,0,0,0,.021,front?.187:i===12?.289:.25,16)
 }
 for(let j=0;j<n;j++){
  const s=j%2?1:-1,dir=(j&2)?1:-1,a=TAU*j/n,theta=a+dir*(gs?.61:front?1.02:.91),
   A=V(s*(hx+dir*.004),hubR*cos(theta),hubR*sin(theta)),B1=V((gs?-s:s)*dx,(B-(gs?.004:tubeless?.021:.013))*cos(a),(B-(gs?.004:tubeless?.021:.013))*sin(a));
  if(j===(front?n-(gs?7:6):(gs?3:2)))wh.userData.spokeTip=B1.clone();
  let end=B1.clone().lerp(A,.053);
  machined(rod(wh,i===2||i===12?0x4f5256:0xb8bec2,A.toArray(),B1.toArray(),gs?.0025:.00205,gs?.00245:.00188,5),machining.spoke);
  rod(wh,gs?k.rim:steel,B1.toArray(),end.toArray(),band,band*.83,6);
  axle(wh,0x85888a,A.x,A.y,A.z,.0037,.009,6)
 }
 const a=PI/n;
 rod(wh,dark,[0,(B-.012)*cos(a),(B-.012)*sin(a)],[0,(B-.041)*cos(a),(B-.041)*sin(a)],.0043);
 rod(wh,chrome,[0,B-.026,B*sin(a)],[0,B-.018,B*sin(a)],.006,.006,6);
 if([1,2,8,11].includes(i))rod(wh,steel,[0,-B+.014,-.013],[0,-B+.034,-.013],.007,.005,6)
}
// 沿軸看，角度 0 位於正上方，正值往後。輪齒和鏈節共用這個座標系。
function wheelPlate(p,color,x,depth,N,radius,bore){
 const sh=new T.Shape();
 for(let j=0;j<N;j++){
  let a=j*TAU/N,r=typeof radius==='function'?radius(j,a):radius;
  if(j)sh.lineTo(-r*sin(a),r*cos(a));else sh.moveTo(0,r)
 }
 sh.closePath();
 function hole(y,z,r,n=8){
  const h=new T.Path();
  for(let j=0;j<n;j++){let a=j*TAU/n;h[j?'lineTo':'moveTo'](-z+r*sin(a),y+r*cos(a))}
  h.closePath();sh.holes.push(h)
 }
 if(bore)hole(0,0,bore,32);
 function slot(a,b,r,s,skew=0){
  const h=new T.Path();
  for(let j=0;j<=5;j++){
   let t=a+(b-a)*j/5;h[j?'lineTo':'moveTo'](-s*sin(t+skew),s*cos(t+skew))
  }
  for(let j=5;j>=0;j--){let t=a+(b-a)*(.08+.84*j/5);h.lineTo(-r*sin(t),r*cos(t))}
  h.closePath();sh.holes.push(h)
 }
 function make(){
  let plate=new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:false,curveSegments:3});
  let o=mesh(p,plate,color,x-depth/2,0,0);o.rotation.y=PI/2;return o
 }
 return {hole,slot,make}
}
function discX(i,front){return front?(i===5?.076:i===12?.065:forkTypes[i].span-.032):i===5?.088:i===12?.1:.084}
function makeDisc(wh,i,front,s){
 const k=wheelKit[i],gs=i===5,adv=i===12,R=(front?k.fd:k.rd)*.0005,x=s*discX(i,front),floating=(gs||adv)&&front,
  wave=(front?[0,1,2,4,6,11]:[0,1,2,6,11]).includes(i),n=gs?5:adv?6:[0,6,8,10].includes(i)?4:6,
  lobes=i===4?12:i===2?9:10,track=R-(floating?.035:.028),bore=gs?.036:.023,hub=gs?.052:front?.038:.043;
 if(gs&&!front){
  spun(wh,k.hub,[[-.092,.024],[-.092,.058],[-.071,.058],[-.071,.024],[-.092,.024]],36);
  for(let j=0;j<5;j++)axle(wh,steel,.057,.037*cos(TAU*j/5),.037*sin(TAU*j/5),.008,.016,6)
 }else axle(wh,k.hub,x*.78,0,0,hub+.006,abs(x)*.44,32);
 const blade=wheelPlate(wh,0xbfc2c2,x,floating?.005:.004,wave?lobes*12:80,(j,a)=>R-(wave?.0027*(1-cos(lobes*a)):0),floating?track:bore);
 let m=i===4?12:gs?20:18;
 for(let j=0;j<m;j++){
  const a=j*TAU/m;
  for(let l=0;l<(i===4?1:2);l++){
   let t=a+l*TAU/m*.42,r=R-(l?.0115:.0195);
   blade.hole(r*cos(t),r*sin(t),i===4?.0037:.003,7)
  }
 }
 const core=floating?wheelPlate(wh,0x313338,x,.004,64,track+.0001,bore):blade;
 for(let j=0;j<n;j++){
  let a=j*TAU/n,span=TAU/n;
  if(i===4&&front)core.slot(a+.22*span,a+.78*span,track-.012,track,.03);
  else core.slot(a+.093*span,a+.907*span,hub+.009,track-(floating?.008:.001),[7,9,1,11,12].includes(i)?.24:.094);
  axle(wh,0x4d5153,x+s*.003,hub*cos(a),hub*sin(a),.008,.004,12);
  axle(wh,chrome,x+s*.005,hub*cos(a),hub*sin(a),.005,.005,6);
  if(floating)for(let t of [a,a+span/2]){
   axle(wh,steel,x,track*cos(t),track*sin(t),.007,.009,10);
   axle(wh,dark,x,track*cos(t),track*sin(t),.0036,.01,8)
  }
 }
 blade.make();if(floating)core.make();
 if(k.abs&&(!gs||s<0)){
  const r=hub+.012,xx=x+s*.006;
  spun(wh,0x474c51,[[xx-.001,r-.008],[xx-.001,r+.008],[xx+.001,r+.008],[xx+.001,r-.008],[xx-.001,r-.008]]);
  for(let j=0;j<48;j++){
   let a=j*TAU/48;box(wh,0xb9bec1,xx+s*.0014,r*cos(a),r*sin(a),.001,.011,.0035,a)
  }
 }
}
function fixedBrake(parent,i,front,s){
 if(!front)parent=parent.userData.caliper=group(parent);
 const k=wheelKit[i],gs=i===5,wide=(gs||i===12)&&front,n=wide?2:front&&![7,9].includes(i)||gs?2:1,
  R=(front?k.fd:k.rd)*.0005,rot=front?(wide?1.15:1.105):gs?-.41:-.61,x=discX(i,front)*s,
  y=(R-.011)*cos(rot),z=(R-.011)*sin(rot),cl=group(parent,x,y,z),span=wide?.054:n===2?.043:.035;
 cl.rotation.x=rot;cl.name=front?'Fork caliper':'Rear caliper';
 let tone=gs&&front?k.cal:i===5?0x8f764b:k.cal;
 for(let v of [-1,1]){
  box(cl,0x383638,v*.005,-.003,0,.004,.024,span*1.46);
  let outside=v===s;
  fair(cl,outside?tone:0x53595a,[[-span,-.009],[-span*.69,-.022],[span*.56,-.022],[span,-.012],[span,.011],[span*.69,.021],[-span*.76,.021],[-span,.013]],outside?.022:.012,v*(outside?.021:.015),.003);
  if(outside||wide)for(let j=0;j<n;j++){
   const zz=(j-(n-1)*.5)*(wide?.038:.032);
   axle(cl,tone,v*.029,-.003,zz,wide?.019:.015,.015,12);
   axle(cl,wide?0x474749:0x686d70,v*.037,-.003,zz,.009,.002,12)
  }
 }
 for(let d of [-1,1]){
  box(cl,tone,0,.019,d*span*.54,.027,.012,.016);
  axle(cl,chrome,s*.033,.01,d*span*.76,.005,.01,6);
  let ax=front?s*forkTypes[i].span:gs?-.143:s*(i===12?.144:.125);
  rod(parent,0x686e71,[ax,front?(d>0?.022:.093):gs?.018:.031,front?(d>0?.023:.064):gs?-.071:-.066],[x+.018*s,y-d*span*.77*sin(rot),z+d*span*.77*cos(rot)],.009,.011,8)
 }
 rod(cl,steel,[s*.024,.008,-span*.76],[s*.024,.029,-span*.76],.004);
 if(!front)bendPipe(parent,0x24262b,[[x+s*.024,y+.02,z-.008],[x+s*.037,y+.017,z-.062],[gs?-.144:x+s*.039,.08,-.18]],.004,9);
 compressParts(cl);
 if(!front)compressParts(parent)
}
// 固定煞車底板與旋轉鼓分離，煞車凸輪固定在底板上。
function drumAssembly(parent,wh,front,s){
 const x=front?.051:.062,R=front?.075:.072;
 axle(wh,0x42494b,0,0,0,R,x*2,36);
 for(let l of [-1,1])for(let j of [0,1,2])ring(wh,0x777d7e,l*(x-.005-j*.009),0,0,R,.0025,40);
 const cover=group(parent,s*(x+.004),0,0);
 cover.name=front?'Front drum plate':'Rear drum plate';
 axle(cover,0x35393b,0,0,0,R-.004,.009,32);
 axle(cover,0x575d60,s*.006,0,0,R-.014,.006,32);
 for(let j=0;j<7;j++){
  let a=j*TAU/7;
  rod(cover,0x747979,[s*.01,.017*cos(a),.017*sin(a)],[s*.009,.059*cos(a),.059*sin(a)],.004,.0025,6)
 }
 axle(cover,chrome,s*.013,0,0,.017,.019,6);
 const lever=group(cover,s*.016,front?-.028:-.036,front?.032:-.029);
 lever.name='Drum cam arm';
 axle(lever,steel,0,0,0,.01,.026,12);
 const end=front?[0,.026,.073]:[0,-.064,.023];
 rod(lever,0xaeb4b7,[0,0,0],end,.009,.006,8);
 axle(lever,chrome,0,end[1],end[2],.009,.026,8);
 parent.userData.drumCam=lever;
 if(front){
  const pt=[s*(x+.02),-.002,.105];
  bendPipe(cover,0x202323,[[s*.02,.019,.044],[s*.021,.114,.114],[s*.028,.195,.158],[s*.039,.284,.179]],.004,12);
  rod(cover,chrome,[s*.021,.099,.1],[s*.016,-.002,pt[2]],.0024)
 }else parent.userData.caliper=cover;
 compressParts(lever);compressParts(cover)
}
function* wheel(parent,i,front,r){
 const wh=group(parent),k=wheelKit[i],rim=(front?k.f:k.r)*.0127,w=(front?k.fw:k.rw)*.0005,u=(front?k.fr:k.rr)*.0127;
 wh.name=front?'Front wheel':'Rear wheel';
 yield* tireSurface(wh,i,front,r,rim,w,u);yield;
 lacedRim(wh,i,front,rim,u);yield;
 for(let s of (front?(i===5?[-1,1]:[-1]):i===5?[-1]:[1])){
  if(bikes[i].drum)drumAssembly(parent,wh,front,s);
  else{makeDisc(wh,i,front,s);yield;fixedBrake(parent,i,front,s)}
  yield;
 }
 compressParts(wh);return wh
}


// 終傳。所有距離以公尺計，角度直接沿用後輪積分值，滑胎、停車、蹬地都走同一條路徑。
function pitchCircle(p,n){return p/(2*sin(PI/n))}
function chainSize(i){let k=wheelKit[i];return pitchCircle(k.p,k.N)}
function driveLine(i){return i===12?-.111:-.092}
function toothedDisc(p,i,front,R){
 const k=wheelKit[i],n=front?k.n:k.N,color=front?0x5d6164:i===2||i===4||i===12?0x404144:i===1||i===11?0xb8b299:0xa6abad;
 // 角度零是齒谷。相鄰兩個滾子的弦長等於一節鏈條的節距。
 const sh=wheelPlate(p,color,0,k.chain===428?.0058:.0062,n*8,j=>R+k.p*[-.33,-.294,-.17,.16,.21,.16,-.17,-.294][j%8],front?.011:.029);
 if(!front){
  const count=i===10||i===4?4:6,rr=R-.017;
  for(let j=0;j<count;j++){
   const a=j*TAU/count;
   sh.slot(a+.112*TAU/count,a+.888*TAU/count,.054,rr,i===2||i===1?.19:.04);
   const y=.041*cos(a),z=.041*sin(a);
   axle(p,0x474a4c,-.004,y,z,.008,.004,12);axle(p,chrome,-.008,y,z,.006,.006,6)
  }
  axle(p,k.hub,(-driveLine(i)-.046)*.5,0,0,.05,-driveLine(i)-.047,32);
  axle(p,0x656b70,-.003,0,0,.023,.015,20)
 }else{
  axle(p,0x838689,.012,0,0,.016,.05,18);
  axle(p,chrome,-.013,0,0,.012,.009,6)
 }
 sh.make();machined(compressParts(p),machining.sprocket)
}
const rollerModels=new Map();
function rollerLink(k,out,goldLink){
 let key=[k.chain,out,goldLink].join('/');
 if(rollerModels.has(key))return rollerModels.get(key);
 let node=new T.Group(),d=k.p,r=d*.365,c=out?(goldLink?0xc09a54:0xa4a196):0x565957;
 // 每節以第一顆滾子的軸心為原點。內、外片錯開，保留滾子與銷頭。
 for(let s of [-1,1]){
  let x=s*(out?.0079:.0055);
  for(let z of [0,d])axle(node,c,x,0,z,r,.00225,8);
  box(node,c,x,0,d/2,.0022,r*1.42,d);
  axle(node,0xcacac7,s*.0095,0,0,r*.43,.002,7)
 }
 axle(node,0x777672,0,0,0,d*.303,.0098,8);
 const geo=compressParts(node).geometry;rollerModels.set(key,geo);return geo
}
// 以建車時的後軸位置求鏈條切線。
function chainAnchor(k,X,P,B){
 const {p,n,N}=k,R=pitchCircle(p,N),r=pitchCircle(p,n),local=V(X,P.y+.012,P.z-.082);
 const arc=D=>{
  let a=Math.asin((R-r)/D);return (N+n)*.5+(N-n)*a/PI+2*sqrt(D*D-(R-r)**2)/p
 };
 const rest=hypot(B.z-local.z,local.y-B.y),links=k.links;
 let d=rest;
 for(let j=0;j<5;j++)d+=(links-.094-arc(d))*p*.5;
 local.z=B.z-sqrt(d*d-(local.y-B.y)**2);
 return {r,R,local}
}
function installDrive(m,i){
 const k=wheelKit[i];
 if(i===5){paralever(m);return}
 const {n,N,links}=k,X=driveLine(i);
 const {r,R,local}=chainAnchor(k,X,m.rear.P,m.back.position);
 const counter=group(m.lean),wheel=group(m.bw,X,0,0);
 counter.name='Countershaft '+n+'T';wheel.name='Rear sprocket '+N+'T';
 toothedDisc(wheel,i,false,R);toothedDisc(counter,i,true,r);
 const pieces=[0,1].map(index=>{
  let o=new T.InstancedMesh(rollerLink(k,index,[1,2,6,7,9,11,12].includes(i)),wheelFinish,links/2);
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;o.name=index?'Outer plates':'Inner plates';
  if(index){o.setColorAt(0,new T.Color(0xff8e24));o.instanceColor.array.fill(1,3)}
  m.lean.add(o);return o
 });
 m.drive={k,X,counter,wheel,pieces,links,R,r,local,matrix:new T.Matrix4(),points:new Float64Array(2*links)}
}

function updateDrive(m){
 const t=m.drive,angle=m.bw.rotation.x;
 m.back.userData.caliper.rotation.x=t.shaft?m.frame.rotation.x:m.swing.rotation.x;
 if(t.shaft){
  // 萬向接頭沿後搖臂軸線。終傳箱的上支點由平行桿約束，冠齒輪與後輪同軸。
  const {caseBody,shaft,pinion,brace,top,eye,A,B}=t;
  caseBody.rotation.x=m.frame.rotation.x;
  framePoint(A,caseBody,t.joint).add(m.back.position);
  const dz=A.z-m.swing.position.z,drop=m.swing.position.y-A.y;
  shaft.rotation.x=atan2(drop,dz)-m.swing.rotation.x;
  shaft.scale.z=hypot(dz,drop)/(m.rear.len-.132);
  shaft.rotation.z=pinion.rotation.z=(angle-caseBody.rotation.x)*32/11;
  framePoint(A,m.frame,top);framePoint(B,caseBody,eye).add(m.back.position);
  telescope(brace,A,B);return
 }
 const {k:{N,n,p},links,R,r,local,counter,pieces,points,matrix,X}=t;
 const F=framePoint(counter.position,m.frame,local),B=m.back.position;
 const dy=F.y-B.y,dz=B.z-F.z,D=hypot(dy,dz),a=Math.asin((R-r)/D),theta=atan2(dy,dz)-a,
       low=theta+PI+2*a,ra=N*(.5+a/PI),fa=n*(.5-a/PI),up=sqrt(D*D-(R-r)**2)/p,down=links-ra-fa-up,
       phase=(angle-theta)*N/TAU,slack=clamp(sqrt(max(0,(down-up)*up*.375))*p,.004,.039);
 // 每個齒谷對應整數節點。懸吊改變切點後仍以緊側的實際長度定位小齒盤。
 counter.rotation.x=theta+(phase+up)*TAU/n;
 const ay=B.y+R*cos(theta),az=B.z+R*sin(theta),by=B.y+R*cos(low),bz=B.z+R*sin(low),
       cy=F.y+r*cos(low),cz=F.z+r*sin(low),ey=F.y+r*cos(theta),ez=F.z+r*sin(theta);
 // 下垂量沿切線法向施加，並以弧長反求曲線參數，避免斜跨時鏈距忽長忽短。
 const uy=(cz-bz)/(p*up),uz=-(cy-by)/(p*up),slope2=(4*slack/(p*up))**2;
 const shift=phase-links*floor(phase/links);
 for(let j=0;j<links;j++){
  const s=j+shift>=links?j+shift-links:j+shift;
  let y,z;
  if(s<ra){const q=theta+s*TAU/N;y=B.y+R*cos(q);z=B.z+R*sin(q)}
  else if(s<ra+down){const f=(s-ra)/down,q=f-slope2*f*(1-f)*(1-2*f)/3,h=4*slack*q*(1-q);y=mix(by,cy,q)+uy*h;z=mix(bz,cz,q)+uz*h}
  else if(s<links-up){const q=low+(s-ra-down)*TAU/n;y=F.y+r*cos(q);z=F.z+r*sin(q)}
  else{const q=(links-s)/up;y=mix(ay,ey,q);z=mix(az,ez,q)}
  points[j*2]=y;points[j*2+1]=z
 }
 for(let j=0;j<links;j++){
  let l=(j+1)%links*2,y=points[j*2],z=points[j*2+1],Y=points[l]-y,Z=points[l+1]-z,L=hypot(Y,Z);
  matrix.set(1,0,0,X, 0,Z/L,Y/p,y, 0,-Y/L,Z/p,z, 0,0,0,1);
  pieces[j%2].setMatrixAt(j>>1,matrix)
 }
 for(const o of pieces)o.instanceMatrix.needsUpdate=true
}
