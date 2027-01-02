// R 1250 GS，左側單搖臂、中空輪轂、上拉桿與 32:11 傘齒終傳。
// 外殼與內部傳動分群，單搖臂與平行拉桿跟隨後避震作動。
function paralever(m){
 const {swing,rear:{P,len},back,bw}=m,x=-.153;
 const arm=group(swing),shaft=group(swing,x,0,0),caseBody=group(back),cover=group(caseBody),
       crown=group(bw,-.124,0,0),pinion=group(caseBody,x,0,-.073),brace=group(m.lean),
       A=V(),B=V(),top=V(x,P.y+.104,P.z),eye=V(x,.104,0);
 arm.name='Paralever housing';cover.name='Final drive housing';shaft.name='Cardan shaft';crown.name='32T crown';pinion.name='11T pinion';
 const cast=0x40454a,edge=0x646a6f;
 shellBody(arm,cast,[[-.03,0,.041,.053,x],[.04,0,.05,.075,x],[.16,0,.05,.067,x],[len-.21,0,.038,.047,x],[len-.146,0,.042,.049,x]],12);
 rod(arm,edge,[x-.029,.045,.047],[x-.034,.029,len-.17],.01);
 rod(arm,cast,[x,0,.131],[0,0,.131],.046);
 const along=(o,c,z1,z2,r,r2=r)=>rod(o,c,[0,0,z1],[0,0,z2],r,r2,20);
 for(let c of [.029,len-.137]){
  for(let j=-3;j<=3;j++){
   let z=c+.009*j;
   rod(arm,dark,[x,0,z],[x,0,z+.004],.047,.053,20);
   rod(arm,0x27282b,[x,0,z+.004],[x,0,z+.009],.053,.047,20)
  }
  rod(arm,steel,[x,0,c-.03],[x,0,c-.025],.049,.049,20)
 }
 // 一對十字軸、滑動花鍵與叉頭
 along(shaft,0x868d90,.025,len-.155,.019);
 along(shaft,0x474e53,.083,len*.6,.027);
 for(let j=0;j<10;j++)rod(shaft,steel,[.019*cos(j*PI/5),.019*sin(j*PI/5),len*.61],[.019*cos(j*PI/5),.019*sin(j*PI/5),len*.68],.002);
 for(let c of [0,len-.132]){
  for(let s of [-1,1]){
   rod(shaft,0x85898d,[s*.022,0,c],[s*.013,0,c-.033],.009);
   rod(shaft,0x85898d,[0,s*.022,c],[0,s*.013,c+.033],.009)
  }
  axle(shaft,0xcda260,0,0,c,.01,.063);
  rod(shaft,0xcda260,[0,-.031,c],[0,.031,c],.01)
 }
 along(pinion,steel,-.067,.022,.015);along(pinion,0xb7b8ae,-.01,.011,.022,.016);
 for(let j=0;j<11;j++){
  let a=TAU*j/11;
  box(pinion,0xd4cbc0,.022*cos(a),.022*sin(a),0,.008,.008,.02).rotation.set(.16,-.24,a,'ZYX')
 }
 spun(crown,0x979b9c,[[-.004,.025],[-.005,.067],[.003,.083],[.012,.084],[.014,.052],[.032,.047],[.05,.045],[.05,.025],[-.004,.025]],48);
 for(let j=0;j<32;j++){
  const a=(j+.5)*TAU/32;box(crown,0xd0bc8c,-.006,.072*cos(a),.072*sin(a),.009,.02,.009,a,.1,.24)
 }
 // 兩面都能看到中空軸，後碟盤位於輪轂與傘齒輪箱之間
 spun(cover,cast,[[-.208,.024],[-.208,.052],[-.19,.083],[-.173,.099],[-.121,.101],[-.101,.092],[-.099,.036],[-.099,.024],[-.208,.024]],44);
 for(let [xx,r,c] of [[-.206,.048,edge],[-.21,.026,black],[-.187,.086,edge]])ring(cover,c,xx,0,0,r,.004,44);
 for(let j=0;j<8;j++){
  let a=j*TAU/8;axle(cover,edge,-.185,.088*cos(a),.088*sin(a),.012,.025);
  axle(cover,steel,-.199,.088*cos(a),.088*sin(a),.006,.008,6)
 }
 rod(cover,cast,[x,0,-.122],[x,0,-.046],.046,.06,20);
 rod(cover,cast,[x,.071,0],eye.toArray(),.027);
 for(let [o,y,z] of [[m.frame,top.y,top.z],[cover,.104,0]]){
  axle(o,cast,x,y,z,.024,.059);
  axle(o,chrome,x-.032,y,z,.012,.009,6)
 }
 rod(m.frame,cast,[x,P.y,P.z],top.toArray(),.024);
 rod(brace,0x282d31,[0,0,0],[0,1,0],.016,.014,10);
 for(let o of [arm,shaft,cover,pinion,crown,brace])compressParts(o);
 m.drive={joint:V(x,0,-.132),shaft,caseBody,arm,cover,pinion,crown,brace,A,B,top,eye}
}


// 車架、後搖臂各有一個固定軸。下列是配合遊戲車架的幾何尺寸（mm），非維修圖。
// 名稱、彈簧色、彈簧外半徑、圈數、筒身色、氣瓶方向、上座高度差/前後位置、搖臂軸點 Y/Z、固定端 Y/Z、三角臂、拉桿、避震眼 Y/Z、搖臂端作拉桿。
const rearKits=[
 ['Pro-Link',0xe63126,43,7.7,0xb4afa0,0,89,139,-34,153,-102,-5,63,134,-35,37],
 ['KYB Monocross',0xbbc1c3,46,6.6,0xbda171,1,98,151,-19,151,-81,7,72,109,75,-64,1],
 ['WP XPLOR PDS',0xf9f4e7,46,7.1,0x968676,1,86,115,38,189],
 ['漸進式連桿',0xf4bd28,45,7.1,0xc8b894,1,105,143,-26,146,-78,5,73,104,74,-58,1],
 ['Uni-Trak',0x31363b,41,7.5,0x9b9a94,0,112,161,-18,135,-71,8,62,98,65,-52,1],
 ['Paralever',0xf0f0e9,50,6.8,0x45494d,2,91,188,51,195],
 ['Pro-Link',0xe43025,40,7.3,0x363b3d,0,101,152,-31,136,-87,-3,59,118,-31,30],
 ['底部連桿 Monocross',0xdc3222,39,7.1,0x45494b,0,139,175,-19,128,-66,7,57,94,58,-48,1],
 ['Showa Pro-Link',0xf0bc35,46,7.3,0xb2976d,-1,90,147,-35,151,-104,-6,63,132,-37,39],
 ['底部連桿 Monocross',0xd9dbd9,39,7.2,0xb5b6b2,0,132,176,-18,137,-68,7,62,99,62,-48,1],
 ['多連桿單槍',0xd22f27,40,8,0xa1a4a1,0,119,155,-30,137,-87,3,57,113,-34,29],
 ['KYB Monocross',0x354cc6,45,6.7,0xb79973,1,106,141,-24,149,-79,8,74,104,75,-58,1],
 ['WP APEX',0xf5f3ef,44,7.6,0x282b2e,0,98,114,43,201],
 ['Monocross',0x27282a,39,7.1,0x797e80,0,115,-50,92,166],
 ['Showa Pro-Link',0xb3292a,47,7.9,0xb59a62,-1,94,142,-34,151,-101,-6,63,131,-37,39],
 ['WP XACT',0xecece6,46,7.25,0xaf987a,1,94,146,-20,151,-81,7,72,109,75,-64,1],
 ['WP XACT',0xf1f2ea,46,7.25,0xae987a,1,94,146,-20,151,-81,7,72,109,75,-64,1],
 ['WP XACT PRO 7750',0xf56819,51,7.5,0x938779,1,96,154,-24,159,-83,8,75,114,78,-67,1],
 ['KYB',0x2655b9,48,7.5,0xaca698,1,93,149,-17,155,-80,7,74,111,74,-66,1]
];
const hardwareRefs=[["https://hondanews.eu/eu/en/motorcycles/media/pressreleases/430364/23ym-honda-crf300l-8","https://gearjunkie.com/motors/2024-honda-crf300l-review","https://www.checkraka.com/motorcycle/honda/crf/1460913/","https://lings.com/products/6611-honda-crf300l?srsltid=AfmBOorzHjxVd-1qhnUEybGBtt9zUi73YxymUIlOiZDLu_8Tq17Cn1a5","https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF300L/2023/CRF300_13K1TP01_1.pdf#page=116"],["https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ250F/Factsheets/2024-YZ250F_en.pdf#page=3","https://www.ebay.com/itm/186666643467","https://mxlocker.com/product/2024-oem-yamaha-yz250f-yz450f-shift-lever-fits-2020-2024-fQ2IQ","https://www.andardemoto.pt/moto-news/67487-yamaha-yz250f-com-versao-requintada-para-2024/","https://mxlocker.com/product/new-2009-2025-yamaha-yz250f-yz450f-yz-250f-450f-oem-triangle-ehZc5"],["https://press.ktm.com/news-challenge-accepted-the-2024-ktm-exc-range-is-here-to-redefine-limits?id=179901&l=uk&menueid=5904","https://enduro21.com/en/bikes/latest/first-look-mani-lettenbichler-s-2024-hard-enduro-world-championship-ktm-300-exc","https://www.ktmonlineparts.com.au/partFinder/fiche/ktm/2024/300-exc-eu/frame","https://www.ktm.com/en-si/models/enduro/2-stroke/ktm-300-exc-erzbergrodeo2023.html","https://www.ktm.com/es-mx/models/enduro/2-tiempos/2024-ktm-300-exc/especificaciones-tecnicas.html"],["https://suzukicycles.com/DualSport/2024/DR-Z400S","https://www.ebay.com/itm/144926584090","https://embarrados.com/enduro/viewtopic.php?t=33670","https://www.motoscout24.ch/fr/s/mo-dr-z-400/mk-suzuki","https://jaxeadv.com/wp-content/uploads/2022/01/DRZ400S-parts-list.pdf#page=92"],["https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2020-KLX230-ABS?cm_re=VDP-_-2020-KLX230-ABS%3ASPECS-_-DOWNLOADSPECSHEET#page=1","https://www.bikewale.com/kawasaki-bikes/klx230-2024/images/klx-rear-suspension-spring-preload-setting-640975/","https://www.off1.jp/_ct/17582010","https://www.dirtfreak.co.jp/custom-machine/detail/37/","https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/243980?modelcode=KLX230BLF&modelyear=2020#page=1"],["https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=249","https://www.press.bmwgroup.com/global/photo/detail/P90322878/bmw-r-1250-gs-hp-09/2018","https://www.globalintltd.com/stock/detail/T120643","https://collectingcars.com/for-sale/2018-bmw-r-1250-gs-adventure","https://www.bmwmotorcycle.com/wp-content/uploads/2019/08/EMAIL_R_1250_GS_Accessory_Overview.pdf#page=10"],["https://imagewebsite.astra-honda.com/uploads/download/fa-honda-flyer-crf150-a4-bk-01-1-28072025-064859.pdf#page=2","https://www.oto.com/en/motor-baru/honda/crf-150l/gambar","https://offroadvietnam.com/motorcycle-rentals/dirt-bikes/honda-crf150l","https://www.gridoto.com/read/221009230/biaya-upgrade-mesin-crf150l-totalnya-sekitar-5-juta","https://imgcdn.oto.com/brochures/73/1263/honda-crf-150l-488631.pdf#page=1"],["https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html","https://imp.webike.net/diary/148859/","https://irl.grandado.com/products/xg250-shift-lever-shifter-rod-for-yamaha-tricker-xg-250?variant=UHJvZHVjdFZhcmlhbnQ6MTE5MDUxNDcy","https://response.jp/article/img/2018/08/28/313411/1333137.html","https://global.yamaha-motor.com/jp/stories/history/products/img/mc/AP000014376.pdf#page=2"],["https://www.partzilla.com/catalog/honda/motorcycle/1998/xr400r-a/rear-shock-absorber","https://www.ebay.com/itm/276503489167","https://www.beforward.jp/honda/xr400r/mc0109/id/619392","https://www.mecum.com/lots/1106106/1997-honda-xr400r/","https://davestestsandarticles.weebly.com/uploads/4/8/4/5/4845046/_dbikenov99xr400r.pdf#page=6"],["https://global.yamaha-motor.com/jp/stories/history/products/img/mc/AP000191551.pdf#page=5","https://ameblo.jp/ricoland-kashiwa-restore/entry-12711866762.html","https://www.bikekan.jp/buy/detail/293010","https://www.off1.jp/_ct/17371467/p3","https://global.yamaha-motor.com/jp/news/2005/0317/serow.html"],["https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85937fbe","https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85922547","https://www.mobile01.com/topicdetail.php?f=655&t=700872","https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-8590dd61"],["https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ125LC/Factsheets/2024-YZ125LC_en-GB.pdf#page=4","https://www.motopark.cz/yamaha-yz125-2024-v-edici-k-50-vyroci-p698631/","https://www.getor.de/Palanca-de-cambio-original-para-Yamaha-YZ-125-96-03-YZ-250-2T-96-4SS-18110-00","https://www.youngpowersportsxl.com/New-Inventory-2025-Yamaha-Motorcycle-Scooter-YZ125-Team-Yamaha-Blue-Powersports-XL-16489341","https://www.bike-parts-yam.com/yamaha-motorcycle/125-MOTO/2024/YZ/YZ125/STAND--FOOTREST/2020_81568-81568/34/0/87309"],["https://www.dirtrider.com/ktm/390-adventure-sw/","https://www.ktm.com/en-ph/models/adventure/ktm-390-adventure2021.html","https://www.autocarindia.com/bike-reviews/ktm-390-adventure-review-test-ride-415767","https://www.bikewale.com/ktm-bikes/390-adventure-2024/images/390-adventure-battery-compartment-512933/","https://www.motorcyclistonline.com/story/reviews/2020-ktm-390-adventure-review-first-ride/"],
 ["https://global.yamaha-motor.com/business/omdo/products/dt/","https://global.yamaha-motor.com/business/omdo/products/dt/feature.html"],["https://powersports.honda.com/motorcycle/dual-sport/xr650l/2025/xr650l","https://www.dirtrider.com/dirt-bikes/honda-xr650l-technical-information/"],["https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html","https://www.cyclenews.com/2023/08/article/2024-gasgas-ec-300-review/"],
 ...bikes.slice(16).map(b=>b.refs)
];
function eyeBolt(node,x,y,z,r,w,body=0x666d70){
 axle(node,body,x,y,z,r,w,16);
 for(let s of [-1,1]){
  axle(node,0x42474b,x+s*(w/2+.001),y,z,r*.81,.004,12);
  axle(node,chrome,x+s*(w/2+.004),y,z,r*.52,.006,6)
 }
}
// 以每一截鋼線的中心移動量改變螺距，保持線徑、彈簧座和外筒的實際大小。
function variableCoil(node,r,wire,turns,tint){
 const n=round(turns*19),sides=7,vert=[],idx=[],base=[],factor=[];
 for(let j=0;j<=n;j++){
  let t=j/n,a=TAU*turns*t,f;
  if(t<.25)f=t*.84;else if(t>.75)f=1-(1-t)*.84;else f=.21+1.16*(t-.25);
  for(let l=0;l<sides;l++){
   let phi=TAU*l/sides,R=r-wire+wire*cos(phi),y=wire*sin(phi);
   vert.push(R*cos(a),y+f*.25,R*sin(a));base.push(y);factor.push(f);
   if(j){
    let k=(j-1)*sides+l,u=(j-1)*sides+(l+1)%sides;
    idx.push(k,u,k+sides,u,u+sides,k+sides)
   }
  }
 }
 const g=geoData(vert,null,null,true);g.setIndex(idx);g.computeVertexNormals();
 g.attributes.position.setUsage(T.DynamicDrawUsage);
 const o=mesh(node,g,new T.MeshPhongMaterial({color:tint,shininess:49,specular:0x4d4d4d}));
 o.name='Coil';o.frustumCulled=false;g.boundingSphere=new T.Sphere(V(0,.2,0),.35);
 return {o,wire,base:new Float32Array(base),factor:new Float32Array(factor),a:g.attributes.position}
}
function changePitch(coil,len){
 if(abs((coil.len||0)-len)<.00001)return;
 const {a,base,factor}=coil;
 for(let j=0;j<base.length;j++)a.array[3*j+1]=base[j]+len*factor[j];
 a.needsUpdate=true;coil.len=len
}
function rearShock(lean,i,nominal){
 const [name,tint,radius,turns,metal,can]=rearKits[i],radiusM=radius*.001,wire=i===5?.007:.0058;
 const root=group(lean),head=group(root),foot=group(root),r=radiusM,chromeRod=i===12?0xbf9270:chrome;
 root.name=name+' / damper';
 const tube=(o,c,y,h,r1,r2=r1,n=20)=>rod(o,c,[0,y,0],[0,y+h,0],r1,r2,n);
 const top=min(.102,nominal*.211),bottom=min(.078,nominal*.18),sleeve=nominal*.58;
 eyeBolt(head,0,0,0,.021,.065);
 tube(head,metal,-sleeve,sleeve-.017,r*.6,r*.63);
 tube(head,0x32393e,-sleeve,.018,r*.64);
 tube(head,chrome,-sleeve+.012,.004,r*.646);
 tube(head,metal,-top-.012,.065,r*.726);
 for(let j=0;j<7;j++)tube(head,steel,-top+.006+j*.004,.0013,r*.75);
 for(let j=0;j<2;j++){
  const y=-top+j*.012;
  tube(head,j===0?0x373c42:0x939899,y,.01,r*1.025);
  for(let l=0;l<9;l++){let a=l*TAU/9;box(head,0x51585a,r*cos(a),y+.005,r*sin(a),.005,.01,.009,0,-a)}
 }
 if(can){
  const x=(can===2?.046:.053*can),z=can===2?.025:.043;
  rod(head,metal,[0,-.038,0],[x,-.048,z],.021,.023,14);
  const bottle=group(head,x,-.046,z);
  bottle.rotation.x=can===2?-.19:-.34;
  tube(bottle,can===2?0x252a30:metal,-.112,.119,.0235,.0245);
  tube(bottle,0x373c43,-.115,.011,.024);
  tube(bottle,steel,-.023,.006,.025);
  tube(bottle,0x353737,.006,.008,.016);
  tube(bottle,i===2?0xdd4512:i===5?dark:0xab832f,.013,.007,.01,.01,8);
  if(can===2){
   tube(head,0x33393b,-top+.013,.058,r*.97);
   bendPipe(head,0x26272c,[[x,-.032,z],[x+.022,.023,z],[.024,.041,0],[0,.02,-.015]],.004,9)
  }
  compressParts(bottle)
 }
 const forked=!!rearKits[i][12]||i===12;
 eyeBolt(foot,0,0,0,.018,forked?.061:.05,metal);
 if(forked){
  for(let s of [-1,1])rod(foot,metal,[s*.023,0,0],[s*.015,bottom-.014,0],.011,.015,9)
 }else tube(foot,metal,.003,bottom,.014,.022);
 tube(foot,dark,bottom-.023,.022,.023,r*.91);
 tube(foot,metal,bottom-.005,.007,r*1.027);
 tube(foot,chromeRod,bottom-.009,nominal*.42,.0097);
 tube(foot,0xd4954c,bottom+.007,.033,.017,.014);
 for(let j=0;j<3;j++)tube(foot,0xa56a36,bottom+.013+.009*j,.002,.0165-.0006*j);
 const coil=variableCoil(root,r,wire,turns,tint);coil.o.position.y=bottom+wire+.002;
 compressParts(head);compressParts(foot);
 return {root,head,foot,top,bottom,coil,nominal,sleeve}
}
function followShock(unit,lo,hi){
 const L=lo.distanceTo(hi);
 unit.root.position.copy(lo);unit.root.rotation.x=atan2(hi.z-lo.z,hi.y-lo.y);
 unit.head.position.y=L;
 changePitch(unit.coil,L-unit.top-unit.bottom-2*unit.coil.wire-.002);
 unit.length=L
}
function suspensionRig(lean,frame,swing,P,i,b,len){
 const [name,,,,,,height,z,sy,sz,fy,fz,rad,arm,ey,ez,inverted]=rearKits[i],
 x=i===2?.042:0, mount=V(x,b.seat-height*.001,z*.001),lower=V(x,sy*.001,sz*.001),
 pin=rad?P.clone().add(V(0,fy*.001,fz*.001)):null;
 const r={mount,lower,pin,arm:arm*.001||0,rad:rad*.001||0,inverted:!!inverted,eye:rad?V(0,ey*.001,ez*.001):null,
   link:rad?group(lean):null,rocker:rad?group(lean):null,fixtures:group(frame),carrier:group(swing)};
 const {link,rocker,fixtures,carrier}=r;
 r.brackets=group(fixtures);r.bosses=group(carrier);
 eyeBolt(fixtures,mount.x,mount.y,mount.z,.021,.164);
 for(let s of [-1,1]){
  rod(r.brackets,iron30,[s*.078,mount.y,mount.z],[s*.107,mount.y-.087,mount.z-.049],.012,.015);
  if(rad)rod(r.brackets,iron30,[s*.049,pin.y,pin.z],[s*.086,P.y,P.z],.012,.023)
 }
 if(rad){
  eyeBolt(fixtures,0,pin.y,pin.z,.018,.11);
  link.name=name+' / tie rods';rocker.name=name+' / bell crank';
  for(let s of [-1,1]){
   let X=s*.037,A=r.arm;
   fair(link,0xabb2b3,[[-.012,-.004],[-.014,.008],[-.009,A*.45],[-.014,A-.005],[-.012,A+.008],[.011,A+.008],[.014,A-.005],[.009,A*.57],[.014,.008],[.012,-.004]],.009,X,.002);
   rod(link,0x717a7c,[X+s*.006,.017,0],[X+s*.006,A-.017,0],.004,.004,7);
   let u=-r.eye.z,v=r.eye.y;
   const triangle=[[0,0],[0,r.rad],[u,v]];
   for(let j=0;j<3;j++){
    let a=triangle[j],c=triangle[(j+1)%3];
    rod(rocker,0x90999e,[s*.016,a[1],-a[0]],[s*.016,c[1],-c[0]],.011,.013,8)
   }
   fair(rocker,0x9fa7a8,triangle,.011,s*.015,.003);
   fair(rocker,0x677175,triangle.map(([z,y])=>[z*.46+u*.18,y*.46+(r.rad+v)*.18]),.001,s*.023,.001)
  }
  eyeBolt(rocker,0,r.rad,0,.017,.094);
  eyeBolt(rocker,0,0,0,.018,.058);
  eyeBolt(rocker,0,r.eye.y,r.eye.z,.016,.04);
  if(i===14){
   r.greasePort=V(-.044,-.014,0);
   rod(rocker,steel,[-.025,0,0],r.greasePort.toArray(),.006,.004,6);
   blob(rocker,chrome,...r.greasePort.toArray(),.005,.005,.005)
  }
  for(let o of [rocker,link])compressParts(o)
 }
 eyeBolt(carrier,lower.x,lower.y,lower.z,.019,i===5?.092:.114);
 for(let s of [-1,1]){
  let X=i===5?-.146:s*(i===12?.142:.122);
  rod(r.bosses,0x747b80,[X,0,sz*.001-.048],[lower.x+s*.046,lower.y,lower.z],.025,.017,9);
  if(i!==5)rod(r.bosses,iron30,[s*.1,0,.045],[s*.071,lower.y,lower.z],.023,.018,9)
 }
 compressParts(r.brackets);compressParts(r.bosses);compressParts(fixtures);compressParts(carrier);
 // 先用零行程車架求上下座眼距。實際遊戲與檢視模式共用下方的幾何解。
 const temp=new T.Group();temp.position.copy(P);temp.rotation.x=Math.asin((P.y-b.back)/len);
 const low=shockAnchor(r,frame,temp,V(),V());
 r.spring=rearShock(lean,i,low.distanceTo(mount));return r
}
function shockAnchor(r,frame,swing,B,C){
 framePoint(B,swing,r.lower);
 if(!r.link)return B;
 framePoint(C,frame,r.pin);
 // 以兩圓交點求第三個軸。依設計切換三角搖架的固定端，不縮放連桿。
 const A=r.inverted?C:B,D=r.inverted?B:C;
 const dy=D.y-A.y,dz=D.z-A.z,L=hypot(dy,dz),a=(L*L+r.rad*r.rad-r.arm*r.arm)/(2*L),
 b=sqrt(max(0,r.rad*r.rad-a*a))*(r.inverted?-1:1),y=(dy*a+dz*b)/L,z=(dz*a-dy*b)/L;
 r.rocker.position.copy(A);r.rocker.rotation.x=atan2(z,y);
 r.link.position.copy(D);r.link.rotation.x=atan2(z-dz,y-dy);
 return framePoint(B,r.rocker,r.eye)
}


// 腳踏頂面、外緣、踏面深度、打檔及後煞踏點距離與高度（mm），按車架與參考照片配置。
// 踏面類型 0 窄齒，1 寬齒，2 橡膠。側柱為 null 表示可拆式後軸停車架。
const footKits=[
 [368,169,225,47,150,26,163,0,0,0x54585c,0x181d21],
 [412,188,226,57,151,27,162,1,1,0x92999e,null],
 [409,181,222,58,155,27,165,-2,1,0x94989a,0xc5c6bf],
 [389,166,225,44,153,24,167,-4,0,0x686a6c,0x46494b],
 [351,155,216,43,146,23,156,0,0,0x676b6c,0x25292b],
 [318,173,274,54,157,23,171,-4,2,0xbec2c1,0x252527],
 [353,159,213,43,148,24,155,0,0,0x696e70,0x1f2226],
 [326,158,213,40,145,23,151,-3,0,0x80888b,0x232629],
 [392,173,220,46,152,27,161,-2,0,0x838789,0x9c9d98],
 [339,152,215,45,147,25,153,1,0,0x464b4e,0x222527],
 [343,165,218,41,149,24,155,-3,0,0x646668,0x262728],
 [421,184,219,55,151,26,163,1,1,0x888f93,null],
 [340,148,250,52,156,22,165,-5,2,0x525859,0x282b2d],
 [334,147,208,41,142,22,154,0,0,0x444747,0x23282d],
 [389,171,233,47,152,26,169,-2,0,0x83878a,0x202224],
 [401,181,225,58,154,26,162,-2,1,0x8a9092,0xb8bcbb],
 [404,183,228,59,156,26,162,-3,1,0x8f9496,0xbfc1c3],
 [412,190,242,58,159,29,170,-4,1,0x888e94,0xadadae],
 [401,185,226,57,151,25,165,-3,1,0x92979c,0xb9b9b9]
].map(([y,z,x,w,a,b,c,d,kind,cast,stand])=>({y:y/1000,z:z/1000,x:x/1000,w:w/1000,dist:[a/1000,c/1000],dy:[b/1000,d/1000],kind,cast,stand}));
function platformPeg(g,k,i,s,inner){
 const {x,y,z,w,kind,cast}=k,L=x-inner;
 const peg=group(g,s*inner,y,z);peg.scale.x=s;
 const darkPad=kind===2,metal=i===2||i===1||i===11?0x969da0:cast;
 // 不對稱 D 形外框，內部留通泥孔，兩排鋸齒與獨立止滑肋。
 for(let a of [-1,1]){
  rod(peg,metal,[0,-.012,a*w/2],[L-.011,-.012,a*w/2],.0075,.0075,6);
  rod(peg,metal,[L-.011,-.012,a*w/2],[L,-.012,a*(w/2-.01)],.007,.007,6);
  if(!darkPad)for(let n=0;n<7;n++){
   const t=.009+(L-.019)*n/6;
   fair(peg,n%2?steel:metal,[[.005,-.009],[.003,0],[-.003,0],[-.005,-.009]],.006,t,.0006).position.z+=a*w*.5
  }
 }
 box(peg,metal,L,-.012,0,.011,.014,w-.014);
 for(let f of [.04,.42,.75])box(peg,metal,L*f,-.013,0,.006,.011,w);
 if(darkPad){
  box(peg,0x1d2024,L*.52,-.011,0,L-.01,.014,w-.003);
  for(let a of [-1,1])for(let j=0;j<5;j++)box(peg,0x353637,.014+.0143*j,-.004,a*w*.212,.011,.008,w*.36,0,a*.079)
 }
 rod(peg,0x494c4f,[0,-.014,-w*.68],[0,-.014,w*.68],.01,.01,10);
 rod(peg,chrome,[0,-.014,-w*.74],[0,-.014,w*.74],.005,.005,8);
 for(let j=-2;j<=2;j++)mesh(peg,new T.TorusGeometry(.0108,.0016,5,12),steel,0,-.014,j*.0034);
 rod(peg,metal,[-.004,-.019,0],[.034,-.014,0],.011,.008);
 compressParts(peg)
}
function rearPedalSet(m,i){
 const k=footKits[i],{x,y,z,w,kind,cast}=k,P=m.rear.P,assembly=group(m.frame),footing=group(assembly),arms=[],gs=i===5,adv=i===12;
 // 右腳作動區。二行程與 XR 的靴心靠腳踏外半部，讓內側貼近引擎蓋。
 const offset=bikes[i].oil||i===8?(i===8?.032:i===13?.027:.022):0;
 const clevis=offset?-.054:0;
 assembly.name='Foot controls';const centre=x-(kind===2?.039:.032),pegX=x-(kind===1?.086:kind===2?.087:.074);
 for(let s of [-1,1]){
  const left=s<0,j=left?0:1,px=pegX*s;
  platformPeg(assembly,k,i,s,pegX);
  const col=gs?0xbfc4c9:adv||i===6?0x393e43:0x909799;
  fair(footing,col,[[-P.z+.024,P.y],[-P.z-.018,P.y+.008],[-z-.026,y-.018],[-z+.009,y-.029],[-z+.026,y+.01]],.018,px,.003);
  for(let Y of [P.y-.021,y+.015])axle(footing,chrome,px+s*.012,Y,mix(P.z,z,.5),.007,.011,6);
  axle(footing,col,(px+s*.093)*.5,P.y,P.z,.018,abs(px)-.068);
  let dy=k.dy[j],D=k.dist[j],pivotZ=z+(left?(gs?.017:adv?.014:-.049):.038),
      pivotY=y+(left?(gs?.022:.042):offset?-.032:.008),pivotX=s*(centre-.026)+(left?0:offset*.44),
      a=group(assembly,pivotX,pivotY,pivotZ),span=D+pivotZ-z,rise=y+dy-pivotY,
      color=left&&i===8?0x35393d:adv?0x474d4f:left?0xa9adb0:gs?0x979d9f:0xbabec1;
  a.name=left?'Shift lever':'Brake pedal';
  axle(footing,0x46494c,s*(abs(pivotX)-.029),pivotY,pivotZ,.013,.064);
  axle(a,color,0,0,0,.018,.018,16);axle(a,iron30,.009*s,0,0,.012,.006,12);axle(a,chrome,.014*s,0,0,.007,.007,6);
  const dip=left?(adv?.014:.021):.029;
  // 踏臂的弓形側剖面，避開引擎邊蓋；軸端加厚，外端留折疊銷。
  fair(a,color,[[-.007,.012],[.019,.011],[span*.5,rise*.55-dip+.01],[span-.016,rise+.008],[span+.004,rise+.008],[span+.003,rise-.009],[span-.014,rise-.009],[span*.48,rise*.51-dip-.008],[.009,-.013],[-.007,-.012]],.012,0,.002);
  const tip=group(a,0,rise,-span);
  if(left){
   rod(tip,steel,[0,-.012,0],[0,.013,0],.006,.006,8);
   axle(tip,kind===1?0xb8bbbe:0x1e2223,s*.031,0,0,.0105,.061,12);
   for(let n=0;n<8;n++)axle(tip,kind===1?steel:0x393a3b,s*(.007+.007*n),0,0,.012,.003,10);
   axle(tip,steel,s*.06,0,0,.011,.004,12);axle(tip,chrome,s*.063,0,0,.006,.004,6);
   if(gs||adv)rod(a,color,[0,0,0],[0,.046,.008],.011,.008)
  }else{
   box(tip,kind===1?0x666a6b:color,s*.029,-.003,0,.064,.01,.028);
   for(let side of [-1,1])for(let j=0;j<7;j++)box(tip,steel,s*(.005+j*.0087),.004,side*.013,.005,.009,.006);
   for(let j=0;j<3;j++)box(tip,dark,s*(.014+j*.015),.0024,0,.007,.001,.017);
   rod(a,color,[0,0,0],[clevis,.011,.044],.013,.008);
   axle(a,steel,clevis,.011,.044,.009,.023)
  }
  compressParts(tip);compressParts(a);
  arms.push({a,tip,end:V(s*.026,rise,-span),point:V(),axis:V(s*centre+(left?0:offset),y,z),theta:0})
 }
 const master=group(assembly),press=group(assembly),br=arms[1].a.position,
 cap=V(br.x+clevis,br.y+.095,br.z+.044),axis=V(clevis,.011,.044);
 if(bikes[i].drum){
  axis.set(0,-.049,0);rod(arms[1].a,steel,[0,0,0],axis.toArray(),.009);
  axle(arms[1].a,chrome,0,-.049,0,.008,.028,6)
 }else{
 rod(master,0x8f9595,cap.toArray(),[cap.x,cap.y+.081,cap.z-.019],.013,.017,14);
 for(let j of [0,1]){
  let h=cap.y+.019+j*.045;
  axle(master,steel,cap.x-.013,h,cap.z-j*.01,.009,.04);
  axle(master,chrome,cap.x+.009,h,cap.z-j*.01,.006,.009,6);
  rod(master,iron30,[cap.x-.027,h,cap.z-.009],[.121,P.y+.037*j,P.z],.009)
 }
 for(let j=0;j<4;j++)rod(master,0x24292d,[cap.x,cap.y-j*.004,cap.z],[cap.x,cap.y-.003-j*.004,cap.z],.012,.01,9);
 const tank=V(cap.x-.022,cap.y+.104,cap.z+.027);
 bendPipe(master,0x292a2c,[[cap.x,cap.y+.077,cap.z-.016],[cap.x,cap.y+.105,cap.z-.007],tank.toArray()],.004,10);
 rod(master,0xd2c6a8,tank.toArray(),[tank.x,tank.y+.035,tank.z],.017,.019,14);
 rod(master,dark,[tank.x,tank.y+.034,tank.z],[tank.x,tank.y+.044,tank.z],.02,.02,14);
 }
 rod(press,chrome,[0,0,0],[0,1,0],.004,.004,8);
 for(let o of [master,press,footing])compressParts(o);
 let gearRod=null;
 if(gs||adv){
  let from=V(0,.046,.008),to=V(arms[0].a.position.x,y+.086,z-.11);
  gearRod={node:group(assembly),from,to};
  rod(gearRod.node,chrome,[0,0,0],[0,1,0],.004);
  rod(gearRod.node,iron30,[0,.31,0],[0,.69,0],.007);
  axle(assembly,steel,to.x,to.y,to.z,.011,.024);
  rod(assembly,steel,to.toArray(),[to.x,y+.046,z-.1],.008);
  compressParts(gearRod.node)
 }
 const stand=makeSideSupport(m,i,k);
 m.pedals={assembly,k,pegX,offset,arms,master,press,cap,axis,gearRod,stand,tmp:V()};
 pedalMotion(m,0,0,0)
}
const axisDrum=V(1,0,0);
function pedalMotion(m,lift,dip,pressure){
 const {arms,press,cap,axis,gearRod,tmp}=m.pedals;
 for(let j=0;j<2;j++){
  const o=arms[j];
  o.a.rotation.x=o.theta=j?-pressure*.144:(lift-dip)*.024/(-o.end.z);
  framePoint(o.point,o.a,o.end)
 }
 const cam=m.back.userData.drumCam;
 if(cam){
  cam.rotation.x=.148*pressure;
  m.front.userData.drumCam.rotation.x=-.166*pressure;
  cap.set(0,-.064,.023).applyQuaternion(cam.quaternion).add(cam.position).applyQuaternion(cam.parent.quaternion).add(cam.parent.position).add(m.back.position);
  cap.sub(m.frame.position).applyAxisAngle(axisDrum,-m.frame.rotation.x)
 }
 telescope(press,framePoint(tmp,arms[1].a,axis),cap);
 if(gearRod)telescope(gearRod.node,framePoint(tmp,arms[0].a,gearRod.from),gearRod.to)
}
function makeSideSupport(m,i,k){
 const mx=k.stand===null,node=group(mx?m.back:m.frame),metal=k.stand??0x555b5e;
 node.name=mx?'Removable axle stand':'Side stand';
 if(mx){
  const h=m.rearR;
  axle(node,steel,-.169,0,0,.008,.098);
  for(let s of [-1,1])rod(node,metal,[-.212,0,0],[-.322,-h+.009,s*.145],.009);
  rod(node,metal,[-.322,-h+.009,-.155],[-.322,-h+.009,.155],.009);
  compressParts(node);node.visible=false;return {node,mx}
 }
 const body=group(node),tab=group(node),spring=group(node),gs=i===5;
 node.position.set(-(k.x-.042),k.y-.017,k.z+.066);
 const h=node.position.y-.009,span=gs?.128:.098,reach=h/Math.cos(.21);
 axle(tab,0x42454a,.017,0,0,.019,.068);
 axle(tab,steel,-.018,0,0,.011,.01,6);
 rod(tab,0x373c40,[.025,0,0],[.067,.046,-.048],.017);
 rod(body,metal,[0,-.005,0],[-span*.38,-reach*.39,0],.017,.012,12);
 rod(body,metal,[-span*.38,-reach*.39,0],[-span,-reach,0],.012,.01,12);
 box(body,metal,-span,-reach,0,gs?.076:.054,.016,gs?.084:.062,.21);
 rod(body,metal,[-span*.79,-reach*.79,0],[-span-.035,-reach*.84,.018],.006,.005);
 rod(body,metal,[-span-.035,-reach*.84,.018],[-span-.035,-reach*.84,.056],.006);
 const a=V(-.021,.031,-.019),b=V(-.05,-reach*.44,-.014);
 rod(tab,steel,[.014,.016,-.016],a.toArray(),.005);
 rod(body,steel,[-span*.42,-reach*.44,0],b.toArray(),.004);
 rod(spring,0x48494b,[0,0,0],[0,1,0],.0038,.0038,8);
 for(let n=0;n<19;n++)rod(spring,chrome,[0,.125+n*.039,0],[0,.152+n*.039,0],.006,.006,9);
 for(let o of [body,tab,spring])compressParts(o);
 const stand={node,body,tab,mx,spring,a,b,tip:V(-span,-reach,0),tmp:V()};setSupport(stand,0);return stand
}
function setSupport(s,f){
 if(s.mx){s.node.visible=f>.02;s.node.position.x=(f-1)*.15;return}
 s.body.rotation.x=mix(-1.84,-.21,f);
 telescope(s.spring,s.a,framePoint(s.tmp,s.body,s.b))
}

// 升檔時先把靴頭滑入桿下，退檔則由上方踩入。腳掌繞腳踏接觸點轉，踝關節帶動小腿。
function footAction(m,state,drop){
 const u=clamp((state.toeAge??1)/.19),dir=state.toeDir||0,avail=1-smooth(.008,.32,drop);
 const shiftFoot=avail*(1-smooth(.05,.42,-(state.leg||0)));
 const press=smooth(.265,.451,u)*(1-smooth(.532,.79,u))*shiftFoot;
 const aim=smooth(0,.16,u)*(1-smooth(.865,1,u))*shiftFoot;
 const slide=smooth(.118,.30,u)*(1-smooth(.74,.887,u))*shiftFoot;
 // 鞋尖先覆上踏面才下壓。出腳、踩發和蹬地時不讓後煞踏板自行作動。
 const available=avail*(1-smooth(.05,.42,state.leg||0))*(1-smooth(0,.12,m.startPose?.foot||0));
 const brake=clamp(state.braking||0),cover=m.pedals.offset?clamp(state.brakeFoot??brake)*available:1;
 const rear=brake*available*smooth(.72,1,cover);
 pedalMotion(m,dir>0?press:0,dir<0?press:0,rear);
 return {aim:dir?aim:0,slide:dir?slide:0,up:dir>0,rear,cover,stand:state.stand||0}
}
function bootPivot(m,j,boot,a){
 const o=m.pedals.arms[j];
 if(j&&m.pedals.offset){
  // 靴底由前掌移到足弓。接觸時鞋底與踏面齒冠相切，保留靴尖的內收角度。
  const cover=smooth(0,.72,a.cover),yaw=.02+.04*cover;
  const d=(o.axis.z-o.point.z)*cos(yaw)+(o.axis.x-o.point.x)*sin(yaw);
  const y=o.point.y-o.axis.y,press=atan2(y,d)+Math.asin((.012+.004*(1-a.rear))/hypot(d,y));
  const angle=mix(.048+.042*a.stand,press,cover)+.094*sin(PI*cover);
  const z=mix(.087+.032*a.stand,.181-d*cos(angle)-y*sin(angle),cover);
  boot.rotation.set(angle,yaw,0,'YXZ');
  return V(0,.083,z).applyQuaternion(boot.quaternion).add(o.axis)
 }
 const yaw=(j?1:-1)*.135,d=(o.axis.z-o.point.z)*cos(yaw),y=o.point.y-o.axis.y;
 // 靴底到腳踝 80 mm，左鞋頭上緣到靴底 63 mm。將踏桿換到靴子的座標系解接觸角度。
 const H=j?-.009-.012*(1-a.rear):a.up?.075:-.012;
 const target=atan2(y,d)-Math.asin(clamp(H/hypot(d,y),-.85,.85));
 const angle=j?target:mix(.036,target,a.aim),slide=j?1:a.slide;
 const z=mix(.079,.173-d*cos(angle)-y*sin(angle),slide);
 boot.rotation.set(angle,yaw,0,'YXZ');
 return V(0,.08,z).applyQuaternion(boot.quaternion).add(o.axis)
}


// 以車架、輪軸、搖臂三個座標系描述懸吊。所有長度用公尺。
const forkTypes=[
 // 半叉距、外筒、護片/防塵套、上段長度
 [.096,0xe6af43,0xe62623,.338],
 [.101,0xab955f,0x1742d2,.375],
 [.101,0x36383c,0xff5712,.369],
 [.104,0xbec4c6,0x222427,.278],
 [.091,0x939b9f,0x17191a,.232],
 [.110,0x737b87,0x252931,.378],
 [.089,0xf3b331,0xe3241e,.312],
 [.087,0xa0a5a6,0x24272a,.246],
 [.099,0xb4b7b9,0x232326,.282],
 [.091,0xc6c8c4,0x202227,.236],
 [.091,0xb4bbbe,0x25292c,.234],
 [.098,0xaf996c,0x123db3,.365],
 [.096,0x343b41,0x222734,.329],
 [.089,0x9da6a8,0x24292d,.227],
 [.101,0xc3c7c8,0x22272a,.284],
 [.102,0xbec3c7,0xe81024,.361],
 [.103,0xc3c6c7,0xf3f4ef,.362],
 [.106,0xbfc2bf,0xf8f8f6,.374],
 [.102,0xb9ae94,0x1248cd,.36],
 [.096,0xcdcdce,0x153e9e,.282],[.084,0x23252a,0x202124,.213]
].map(([span,housing,boot,spanY],i)=>{
 const {kind,tube}=suspensionSpecs[bikes[i].code];
 return {kind,tube,span,housing,boot,spanY}
});
function installFork(frame,steer,front,i){
 const b=bikes[i],{kind,tube:d,span,housing,boot,spanY}=forkTypes[i],usd=kind==='usd',gs=kind==='tele',
 r=d/2000,k=Math.tan(b.rake*PI/180),lead=gs||i===12?0:i===7?.012:usd?.031:.026,
 axis=V(0,1,k).normalize(),h=steer.position.y-b.front,baseZ=-b.base/2+h*k+lead,
 sleeves=group(front),sleeveBottom=spanY+.01;
 steer.position.z=baseZ;
 let lock;
 if(i===2){
  lock=V(-.054,steer.position.y-.073,baseZ+.055-k*.073);
  axle(frame,steel,lock.x+.01,lock.y,lock.z,.014,.022);
  box(frame,0x17232a,lock.x-.002,lock.y,lock.z,.003,.014,.003)
 }
 const crown=i===17?0xf76410:gs?0x3f4347:i===2||i===14?0x282e35:i===13||i===15?0xb0b6b6:0x68737b;
 rod(frame,crown,[0,steer.position.y-.18,baseZ+.055-k*.18],[0,steer.position.y+.015,baseZ+.055+k*.015],.049,.042,12);
 
 for(let s of [-1,1]){
  let x=s*span,S=y=>[x,y,y*k],F=y=>[x,y,lead+y*k];
  const collar=(parent,f,c,y,len,r1,r2=r1,n=14)=>rod(parent,c,f(y),f(y+len),r1,r2,n);
  for(let y of gs?[.011]:[.011,-.117]){
   let size=usd?r+.018:r+.013;
   collar(steer,S,crown,y,.031,size);
   rod(steer,crown,[0,y+.016,.063+k*y],S(y+.016),.027,.022,10);
   for(let a of [.008,.024])axle(steer,chrome,x+s*size,y+a,(y+a)*k,.006,.009,6);
  }
  machined(collar(steer,S,usd?housing:chrome,usd?-spanY:-h+.09,usd?spanY+.055:h-.035,usd?r+.006:r),usd?machining.anodized:machining.slider);
  collar(steer,S,steel,.047,.015,r+.004);
  collar(steer,S,gs?steel:usd?0x354969:chrome,.062,.005,r*.76,r*.76,6);
  if(usd){
   collar(steer,S,housing,-spanY,.079,r+.009,r+.007);
   collar(steer,S,dark,-spanY-.009,.012,r+.007);
   collar(steer,S,steel,-spanY+.016,.004,r+.0095);
   machined(collar(front,F,chrome,.033,h-spanY+.09,r),machining.slider);
   if(i!==12){
    // 滑筒前方的半包式叉護片，上端可越過油封。
    const len=(b.fTravel*.0006)+.105;
    const shield=group(front,x,0,lead);
    shield.rotation.x=Math.atan(k);
    const sh=new T.CylinderGeometry(.042,.036,len,11,1,true,PI-.49*PI,.98*PI);
    mesh(shield,sh,new T.MeshStandardMaterial({color:boot,roughness:.41,side:T.DoubleSide}),0,len*.5+.014,-.006);
    for(let a of [-1,1])rod(shield,boot,[a*.032,.024,-.009],[a*.039,len+.013,-.008],.004);
    for(let a of [.04,.076])axle(shield,steel,s*.037,a,-.014,.006,.008,6);
    if(i===17)fair(shield,0x242528,[[.029,len*.92],[-.02,len*.78],[-.022,len*.6],[.03,len*.85]],.004,s*.036,.001);
    let stripe=i===17?0xff5c0a:i===0||i===6?white:i===2||i===15?dark:0xe9f1ff;
    fair(shield,stripe,[[.035,len*.9],[.032,len*.57],[.015,len*.31],[.018,len*.56]],.004,s*.035,.001);
    if(i===15){
     for(let n=0;n<2;n++)fair(shield,0x1b1d20,[[.028,len*(.91-.093*n)],[.006,len*(.83-.093*n)],[.006,len*(.79-.093*n)],[.03,len*(.85-.093*n)]],.003,s*.037,.0006);
    }
    bake(shield)
   }
  }else{
   collar(front,F,housing,.007,spanY,r+.008,r+.005);
   collar(front,F,housing,.007,.09,r+.012,r+.007);
   collar(front,F,dark,spanY-.012,.021,r+.008);
   collar(front,F,steel,spanY-.022,.009,r+.007);
   if(kind==='boot'){
    const n=round(b.fTravel/15),rad=r+.013;
    for(let j=0;j<n;j++){
     let low=j/n,mid=(j+.49)/n,hi=(j+1)/n;
     rod(sleeves,boot,[x,low,0],[x,mid,0],rad*.78,rad,12);
     rod(sleeves,boot,[x,mid,0],[x,hi,0],rad,rad*.78,12)
    }
    collar(steer,S,boot,-.145,.031,rad*.91);
    collar(steer,S,steel,-.14,.006,rad*.94);
    collar(front,F,boot,spanY,.015,rad*.95)
   }
  }
  axle(front,housing,x,0,lead*.42,.032,.055);
  axle(front,steel,x+s*.027,0,0,.019,.009,12);
  axle(front,chrome,x+s*.032,0,0,.012,.009,6);
  if(i===14){
   let y=.225;
   axle(front,0x333839,x+s*.031,y,lead+y*k,.033,.014,22);
   axle(front,0xe97719,x+s*.04,y,lead+y*k,.028,.005,22);
   axle(front,0xffac30,x+s*.043,y,lead+y*k,.023,.002,22)
  }
  if(i===13&&s<0){
   bendPipe(steer,black,[[x-.002,-h+.258,(.258-h)*k+.009],[x-.004,-.204,-.204*k+.016],[x,-.03,.012],[.065,.1,.008],[.196,.115,.069]],.0045,16)
  }
  if((s<0||gs)&&i!==13){
   const R=wheelKit[i].fd*.0005-.011,rot=gs||i===12?1.15:1.105;
   bendPipe(front,0x222325,[[s*(discX(i,true)+.023),R*cos(rot)+.03,R*sin(rot)-.016],[x+s*.033,.166,lead+.058],[x+s*.037,.285,lead+.285*k],[x-.009,.468,lead+.468*k-.04]],.005,12);
   bendPipe(steer,black,[[x-.009,-h+.379,(.379-h)*k-.04],[x-.009,-.19,-k*.19-.05],[x,-.03,-.093],[x,.137,-.074],[s*.198,.103,.061]],.005,18)
  }
 }
 if(gs){
  rod(front,0x4d5459,[-span,.314,.16],[span,.314,.16],.024);
  blob(front,steel,0,.314,.16,.042,.037,.044)
 }
 bake(sleeves);
 sleeves.position.set(0,sleeveBottom,lead+sleeveBottom*k);
 sleeves.rotation.x=Math.atan(k);
 return {axis,k,lead,lock,sleeves,sleeveBottom,h,kind,center:V(0,steer.position.y,baseZ),offset:max(0,b.front*k-lead-b.trail*.001)}
}
// 局部 +Y 軸連接兩端。連桿與彈簧可獨立更新，不重新建構網格。
function telescope(obj,A,B){
 obj.position.copy(A);obj.scale.y=max(.001,axisTmp.copy(B).sub(A).length());
 obj.quaternion.setFromUnitVectors(yAxis,axisTmp.normalize())
}
const axisTmp=V(),yAxis=V(0,1,0);
function damper(parent,r,color){
 let unit=group(parent),coil=group(unit),track=[];
 rod(unit,chrome,[0,.03,0],[0,.66,0],r*.29);
 rod(unit,0x2d3133,[0,.37,0],[0,.938,0],r*.72);
 for(let y of [.12,.84,.89])rod(unit,steel,[0,y,0],[0,y+.038,0],r*1.14,r*1.14,12);
 for(let j=0;j<=96;j++){let a=j*TAU/12;track.push([r*cos(a),(.157+.684*j/96)*.32,r*sin(a)])}
 bendPipe(coil,color,track,r*.15,88);coil.scale.y=1/.32;
 for(let y of [.014,.977])axle(unit,0x51565a,0,y,0,.025,r*1.45,10);
 bake(unit);bake(coil);return unit
}
function rearAssembly(lean,frame,i,l,spec=bikes[i]){
 const b=spec,cub=b.code==="CT",gs=i===5,adv=i===12,
 P=V(0,cub?.305:[.469,.487,.491,.473,.451,.463,.441,.42,.481,.439,.436,.484,.451,.422,.482,.49,.489,.486,.488][i],gs?.132:i===13?.143:cub?.2:i===7?.146:.164),
 len=hypot(l-P.z,P.y-b.back),swing=group(lean),width=adv?.144:.125;
 swing.name=gs?'Paralever':'Swingarm / '+b.code;
 axle(frame,steel,0,P.y,P.z,.038,width*2+.042);
 if(gs){
  let x=-.151;
  // BMW 單邊支撐的後輪擋泥板
  bendPipe(swing,0x292e34,[[x,0,len],[x,.062,len+.164],[-.119,.132,len+.303],[0,.131,len+.337]],.019,13);
  let rows=[];for(let n=0;n<=16;n++){let a=-1.68+.61*n/16;rows.push([a,b.back+.056,.102-.021*abs(n/8-1),.036])}
  guardLoft(group(swing,0,0,len),'GS / rear splash shield',rows,0x262a2f,black,.009,.6,.58,true)
 }else{
  const classic=[4,6,7,9,10,13,14].includes(i),race=[1,2,11,15].includes(i),
   color=cub?cubRed:adv?0x30353c:i===6?0x393e43:i===4?0x6d7478:race?0xbfc5c7:0xa3aaad;
  for(let s of [-1,1]){
   let x=width*s,D=len;
   if(classic){
    fair(swing,color,[[.012,.031],[-.125,.032],[-D-.036,.022],[-D-.036,-.026],[-.08,-.036],[.012,-.029]],.032,x,.004)
   }else{
    const deep=adv?.099:race?.08:.066;
    fair(swing,color,[[.018,.038],[-.104,deep],[-.202,deep*.83],[-D+.056,.033],[-D-.037,.021],[-D-.036,-.023],[-.17,-.041],[-.041,-.061],[.018,-.041]],.043,x,.007);
    let X=x+s*.031;
    fair(swing,adv?0x13181b:0x858e95,[[-.065,.024],[-.125,deep-.016],[-D+.105,.016],[-.19,-.019],[-.092,-.023]],.004,X,.001);
    if(adv)for(let j=0;j<4;j++){
     let z=.095+j*.09;
     rod(swing,color,[X,j%2?-.018:.062-j*.012,z],[X,j%2?.048-j*.011:-.018,z+.09],.008)
    }else rod(swing,0xc5cac9,[X,.023,.087],[X,.012,D-.126],.005)
   }
   axle(swing,color,x,0,0,.051,.073);
   axle(swing,0x42494d,x+s*.039,0,0,.03,.014);
   axle(swing,chrome,x+s*.046,0,0,.019,.011,6);
   const X=x+s*(classic?.023:.032);
   box(swing,0x343a3c,X,0,D-.023,.006,.036,.104);
   box(swing,steel,X+s*.005,0,D-.004,.008,.034,.051);
   axle(swing,chrome,X+s*.013,0,D,.016,.02,6);
   rod(swing,steel,[X,-.009,D-.105],[X,-.009,D+.045],.004);
   for(let j=0;j<4;j++)box(swing,chrome,X+s*.004,.012,D-.067+j*.007,.002,.008,.002);
   if(i===14&&s===1){
    const p=group(swing,X+.011,0,D);
    fair(p,0xf1f2ee,[[.208,-.014],[.12,.018],[.036,-.017],[.013,-.08],[-.073,-.113],[-.054,-.13],[.029,-.131],[.102,-.088]],.015,0,.004);
    for(let f of [.107,.158])axle(p,steel,.01,-.01,-f,.006,.007,6)
   }
   if(s>0){
    rod(swing,dark,[x,.015,.025],[x,.056,D-.074],.005);
    for(let z of [.13,D-.181])box(swing,dark,x,.044,z,.023,.021,.014);

   }
  }
  box(swing,color,0,0,.026,2*width,.056,.036);
  const X=driveLine(i),rr=chainSize(i);
  if(!race&&!adv)fair(swing,dark,[[.015,.072],[-.15,.097],[-len+.019,rr+.018],[-len+.073,rr+.036],[-.147,.114],[.02,.09]],.023,X,.002);
  if(race||i===8){
   fair(swing,dark,[[-len+.182,-.04],[-len+.079,-.088],[-len+.093,-rr-.018],[-len+.188,-rr-.014]],.016,X-.022,.003);
   for(let z of [len-.172,len-.115])axle(swing,chrome,X-.032,-.099,z,.006,.009,6)
  }
 }
 const rig=cub?{twins:[-1,1].map(s=>({unit:damper(lean,.032,0x141518),top:V(s*.139,.682,.513),foot:V(s*.139,0,len-.04)}))}:suspensionRig(lean,frame,swing,P,i,b,len);
 let tele=null;
 if(gs){
  let wish=group(lean);
  for(let s of [-1,1])rod(wish,0x737b83,[s*.165,0,0],[s*.022,1,0],.028,.024);
  bake(wish);
  tele={wish,shock:damper(lean,.046,0x2e3541)}
 }
 bake(swing);
 return {P,len,swing,...rig,tele}
}
function poseChassis(m,turn){
 const {fork:f,frame,front,steer,back,swing,rear:r}=m,
 A=axisA,B=axisB,C=axisC;
 steer.quaternion.setFromAxisAngle(f.axis,-turn);
 // 內管相對轉向軸的偏置，從前輪半徑、前傾角和拖曳距反推。
 steer.position.set(0,0,-f.offset).applyQuaternion(steer.quaternion).add(f.center);
 steer.position.z+=f.offset;
 front.quaternion.multiplyQuaternions(frame.quaternion,steer.quaternion);
 const pivot=framePoint(A,frame,steer.position);
 B.set(0,0,-f.lead).applyQuaternion(front.quaternion).add(pivot);
 C.set(0,-1,-f.k).applyQuaternion(front.quaternion);
 const drop=(m.frontR-B.y)/C.y;
 front.position.copy(B).addScaledVector(C,drop);
 f.sleeves.scale.y=max(.012,drop-f.sleeveBottom-.136)*hypot(1,f.k);
 framePoint(swing.position,frame,r.P);
 const dy=swing.position.y-m.rearR,dz=sqrt(max(.001,r.len*r.len-dy*dy));
 swing.rotation.x=atan2(dy,dz);
 back.position.z=swing.position.z+dz;
 if(r.twins){
  for(const {unit,top,foot} of r.twins)telescope(unit,framePoint(A,swing,foot),framePoint(B,frame,top))
 }else{
  framePoint(A,frame,r.mount);shockAnchor(r,frame,swing,B,C);
  followShock(r.spring,B,A)
 }
 if(r.tele){
  framePoint(A,frame,telePivot);framePoint(B,front,teleJoint);
  telescope(r.tele.wish,A,B); B.lerp(A,.35);telescope(r.tele.shock,B,framePoint(C,frame,teleTop))
 }
}
const axisA=V(),axisB=V(),axisC=V(),telePivot=V(0,.58,-.125),teleJoint=V(0,.314,.16),teleTop=V(0,.943,-.353);
