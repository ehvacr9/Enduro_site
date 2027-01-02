function jScale(i){return [1,1,.964,1.05,.932,1,.897,.932,1.06,.919,.916,.921,1.055,.883,1.104,.981,.986,1.032,.985][i]}
function stackBolt(p,r,t,y){
 rod(p,chrome,[r*cos(t),y-.01,r*sin(t)],[r*cos(t),y+.008,r*sin(t)],.006,.006,6)
}


// 正面燈具輪廓 [x,y] 使用 mm，負 Z 為燈光出口。
function fascia(p,c,ring,z,depth=.007,bevel=.002){
 const path=new T.Shape();
 ring.forEach(([x,y],i)=>i?path.lineTo(x*.001,y*.001):path.moveTo(x*.001,y*.001));path.closePath();
 return mesh(p,new T.ExtrudeGeometry(path,{depth,bevelEnabled:!!bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1}),c,0,0,z)
}
const headGlass=new T.MeshPhongMaterial({color:0xe0f4ff,specular:0xe5f7ff,shininess:88,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});
const pearl=new T.MeshBasicMaterial({color:0xe3f5ff});
function reflector(p,outline,y,z,light,reduction=1){
 const shape=outline.map(([x,h])=>[x*reduction,y+(h-y)*reduction]);
 const inner=shape.map(([x,h])=>[x*.91,y+(h-y)*.91]);
 fascia(p,0x252a2c,shape,z+.003,.022,.004);
 fascia(p,0x788388,inner,z,.006,.001);
 const pts=[],tints=[],silvers=[0x919b9d,0xd4e1e2,0xf9fbf5,0xb5bec4,0x82878b];
 const push=(x,y,z,j)=>{pts.push(.001*x,.001*y,z);let clr=C(silvers[j%5]);tints.push(clr.r,clr.g,clr.b)};
 for(let j=0;j<shape.length;j++)for(let k=0;k<3;k++){
  let a=inner[j],b=inner[(j+1)%inner.length],n=j*3+k;
  for(let t of [k/3,(k+1)/3])push(mix(a[0],b[0],t),mix(a[1],b[1],t),z-.01,n);
  push(0,y,z-.001,n+2)
 }
 mesh(p,geoData(pts,tints),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 lamp(p,0,y*.001,z-.005,.022*reduction,.008,0x657077);
 lamp(p,0,y*.001,z-.013,.014*reduction,.003,light);
 fascia(p,headGlass,inner,z-.017,.001,.001)
}
function discLamp(p,x,y,z,r,light){
 lamp(p,x,y,z+.076,r+.008,.07,0x25292d);
 lamp(p,x,y,z+.011,r+.006,.017,steel);
 lamp(p,x,y,z,r,.008,0x636d73);
 lamp(p,x,y,z-.008,r*.88,.004,chrome);
 for(let j=-4;j<=4;j++){
  let t=j*.172,l=r*sqrt(.76-t*t);
  rod(p,j%2?0x9fa9ad:0xe7e5dc,[x+r*t,y-l,z-.012],[x+r*t,y+l,z-.012],r*.049,r*.033,5)
 }
 lamp(p,x,y,z-.011,r*.25,.006,light);
 lamp(p,x,y,z-.019,r*.91,.003,headGlass)
}
function clearScreen(p,levels){
 const pts=[],idx=[];
 for(let [j,[h,w,z]] of levels.entries())for(let k=-4;k<=4;k++){
  let u=k/4;
  pts.push(w*u,h-.021*u*u,z+.062*u*u);
  const a=j*9+k+4;
  if(j&&k>-4)idx.push(a-10,a-1,a,a-10,a,a-9)
 }
 const g=geoData(pts,null,null,true);g.setIndex(idx);g.computeVertexNormals();
 mesh(p,g,new T.MeshPhongMaterial({color:0x95b8c9,specular:0xdce8fb,shininess:68,side:T.DoubleSide,transparent:true,opacity:.37,depthWrite:false}));
 for(let s of [-1,1]){
  const pos=levels.map(([h,w,z])=>[s*w,h-.021,z+.062]);
  pipe(p,0x536571,pos,.003);
  rod(p,0x3a4044,[s*.082,.079,-.031],[s*.085,.247,levels[1][2]+.048],.011);
  for(let j of [1,2]){
   let [h,w,z]=levels[j];lamp(p,s*.083,h-.008,z+.041,.009,.027,steel)
  }
 }
}
function maskSkin(p,outline,coat,thickness,sport=false){
 // 正面中央留給鏡片，外緣後掠。後側向叉管收窄。
 const wrap=fascia(p,coat,outline,-.01,thickness,.005);
 const pos=wrap.geometry.attributes.position;
 for(let k=0;k<pos.count;k++){
  let x=pos.getX(k),h=pos.getY(k),z=pos.getZ(k),t=clamp(z/thickness);
  pos.setXYZ(k,x*(1-.245*t),h*(1-.18*t),z+(.015+.019*t)*pow(abs(x)/.125,2)+.1*max(0,h-.065))
 }
 wrap.geometry.computeVertexNormals();
 for(let s of [-1,1]){
  const x=s*.091;
  rod(p,dark,[x,.023,.145],[s*.084,.033,thickness*.75],.011);
  rod(p,dark,[s*.09,-.081,.12],[s*.077,-.078,thickness*.72],.01);
  if(!sport)boltRib(p,s,coat)
 }
}
function boltRib(p,s,coat){
 rod(p,coat,[s*.082,-.07,.013],[s*.096,.014,.025],.01,.014,6)
}
function lampCluster(frame,steer,carrier,i,tail,code){
 const mx=i===1||i===11,gs=i===5,adv=i===12,rally=i===17,red=bikes[i].paint[0],
  lens=new T.MeshBasicMaterial({color:0xfff3d0}),owner=gs?carrier:adv||rally?frame:steer;
 const shell=group(owner,0,rally?1.21:adv?1.054:gs?.003:0,rally?-.514:adv?-.736:gs?-.251:-.165);
 shell.name=bikes[i].code+' / front';
 shell.rotation.x=rally?0:gs||adv?.05:.176;
 if(code==='CT'){
  shell.position.y=-.069;shell.rotation.x=.04;
  for(const s of [-1,1]){
   const x=s*.096;
   bendPipe(shell,cubRed,[[x,.033,.112],[x,.024,-.003],[x,-.064,.066],[x,.033,.112]],.013);
   axle(shell,steel,x,.024,0,.012,.012)
  }
 }
 const bolt=(x,y,z,r=.006)=>lamp(shell,x,y,z,r,.004,steel);
 const sym=pts=>[...pts,...pts.slice().reverse().map(([x,y])=>[-x,y])];
 if(rally){
  // 固定式碳纖導航塔。兩側保持鏤空，風鏡下段向後包住燈座。
  const carbon=0x22252a;
  fascia(shell,carbon,sym([[48,86],[58,49],[54,-87],[34,-109]]),-.101,.05);
  for(let y of [.028,-.051])discLamp(shell,0,y,-.103,.034,lens);
  box(shell,pearl,0,.076,-.105,.071,.005,.005);
  for(let s of [-1,1]){
   const base=[s*.061,-.16,.19],upper=[s*.105,.223,.02],lampEnd=[s*.05,-.076,-.069];
   rod(shell,carbon,base,lampEnd,.016);
   rod(shell,carbon,base,upper,.011);
   rod(shell,carbon,lampEnd,upper,.012);
   rod(shell,carbon,[s*.052,.069,-.068],[s*.077,.105,.074],.009);
   rod(shell,carbon,[s*.095,.193,.005],[s*.095,.193,.049],.009);
   for(let h of [-.078,.052])bolt(s*.046,h,-.106)
  }
  rod(shell,carbon,[-.112,.223,.02],[.112,.223,.02],.01);
  const surface=[],tri=[],rim=[[],[]];
  const sections=[[-183,141,-152,98],[-157,175,-154,111],[-67,153,-152,103],
   [44,134,-142,94],[157,118,-97,72],[249,111,-62,66],[266,103,-55,62]];
  for(const [row,[y,w,z,curve]] of sections.entries())for(let k=0;k<=12;k++){
   const u=k/6-1,pt=[u*w*.001,y*.001,(z+curve*u*u)*.001],a=surface.length/3;
   surface.push(...pt);
   if(k===0||k===12)rim[k/12].push(pt);
   if(k&&row)tri.push(a-14,a-1,a,a-14,a,a-13);
   if(row===sections.length-1&&k)rod(shell,0xa6b5bf,surface.slice(-6,-3),pt,.0015)
  }
  for(const side of rim)bendPipe(shell,0x909da5,side,.0017,6);
  const glass=geoData(surface,null,null,true);
  glass.setIndex(tri);glass.computeVertexNormals();
  mesh(shell,glass,headGlass,0,0,0);
  for(let s of [-1,1])for(let [h,z] of [[-.085,-.135],[.056,-.119]]){
   rod(shell,carbon,[s*.062,h,z],[s*.045,h,-.081],.005);
   bolt(s*.062,h,z-.003,.006)
  }
 }else if(mx){
  const plate=sym(i===1?[[67,146],[129,115],[123,29],[101,-97],[63,-127]]:[[89,143],[124,106],[111,6],[98,-106],[76,-121]]);
  maskSkin(shell,plate,red,.025,true);
  fascia(shell,0x2249d8,plate.map(([x,y])=>[x*.81,y*.951]),-.021,.008);
  for(let s of [-1,1]){
   fascia(shell,0x1232a8,[[s*92,111],[s*118,92],[s*95,-59],[s*81,-77]],-.023);
   bolt(s*.099,.071,-.027)
  }
  bolt(0,.123,-.026);
  bendPipe(shell,dark,[[.071,-.102,-.042],[.033,-.016,-.055],[-.013,.12,-.054],[-.042,.18,.056],[-.089,.12,.166]],.006,14)
 }else if(gs){
  // 2019 不對稱燈組。雙層主反射碗與另一側的橫向導光條。
  shellBody(shell,0x23262b,[[-.092,-.011,.165,.088],[-.04,.001,.201,.125],[.06,.018,.199,.116],[.17,.036,.116,.063]]);
  fascia(shell,dark,[[-171,54],[-119,83],[14,85],[90,111],[175,66],[168,-28],[109,-87],[-96,-78],[-163,-43]],-.098,.055,.009);
  for(let s of [-1,1]){
   const y=s*.041+.008;
   const unit=group(shell,.077,y,-.107);
   reflector(unit,sym([[36,35],[57,21],[53,-20],[34,-31]]),0,-.004,lens,.96);
   bolt(.145,y,-.112)
  }
  for(let x of [-.049,-.108])discLamp(shell,x,.002,-.107,.026,lens);
  const band=[[-.003,.048,-.133],[-.105,.048,-.133],[-.145,.024,-.132],[-.145,-.02,-.132],[-.104,-.043,-.133],[-.003,-.043,-.133]];
  pipe(shell,pearl,band,.008);
  for(let j=0;j<3;j++)box(shell,0x393e40,0,-.095-j*.014,-.078,.165-j*.018,.007,.062);
  clearScreen(shell,[[.072,.141,-.08],[.151,.154,-.065],[.264,.166,-.03],[.394,.154,.028],[.426,.117,.043]]);
  for(let s of [-1,1])rod(shell,steel,[s*.105,.037,.019],[s*.085,.139,.029],.018)
 }else if(adv){
  shellBody(shell,0x25282b,[[-.113,-.01,.101,.099],[-.051,.011,.153,.151],[.031,.018,.157,.147],[.155,.045,.094,.076]],8);
  fascia(shell,dark,sym([[29,121],[121,73],[130,31],[79,-93],[25,-144]]),-.125,.045,.006);
  for(let s of [-1,1]){
   const glass=[[s*18,81],[s*98,50],[s*62,-78],[s*19,-116]];
   fascia(shell,0x8b98a3,glass,-.134);
   const ring=glass.map(([x,y])=>[x/1000,y/1000,-.141]);
   pipe(shell,pearl,[...ring,ring[0]],.006);
   for(let j=0;j<5;j++){
    const y=.037-.029*j,span=.083-.009*j;
    rod(shell,j%2?chrome:lens,[s*.027,y,-.143],[s*span,y+.013,-.143],.009,.008,7)
   }
   fascia(shell,0x313538,[[s*14,93],[s*128,57],[s*137,73],[s*16,128]],-.135);
   rod(shell,0x1b2026,[s*.12,.079,-.149],[s*.028,.11,-.149],.006);
   const lug=[s*.107,-.043,.201];
   rod(shell,dark,[s*.07,.029,.109],lug,.019);
   rod(shell,0x34373b,[s*.105,-.071,.046],lug,.013);
   rod(shell,dark,lug,[s*.061,-.062,.296],.016);
   axle(shell,steel,s*.123,-.043,.201,.009,.008,6)
  }
  box(shell,0x15191f,0,-.004,-.148,.022,.279,.027);
  clearScreen(shell,[[.102,.137,-.116],[.172,.144,-.081],[.253,.127,-.044],[.347,.111,.009]])
 }else if(i===7||i===9){
  const ser=i===9;
  if(ser){
   fascia(shell,0xf9faf6,sym([[92,114],[122,81],[121,12],[91,-77],[61,-106]]),-.009,.074,.008);
   fascia(shell,0x196349,[[-85,99],[64,66],[84,49],[-34,66]],-.02);
   for(let s of [-1,1]){
    bendPipe(shell,0x252b2e,[[s*.107,.023,.034],[s*.138,-.026,-.063],[s*.121,-.084,-.102],[s*.062,-.102,-.101],[0,-.102,-.101]],.011,11);
    bolt(s*.096,.046,-.017)
   }
  }else{
   if(code!=='CT')rod(shell,0x212429,[0,.045,.03],[0,.101,.032],.075,.067,14);
   for(let s of [-1,1])rod(shell,dark,[s*.096,.022,.142],[s*.084,.005,-.016],.01)
  }
  discLamp(shell,0,ser?-.016:.004,-.06,ser?.069:code==='CT'?.087:.074,lens);
  if(code==='CT')box(shell,dark,0,.004,-.078,.154,.009,.006);
 }else if(i>=13){
  const ec=i>=15,dt=i===13;
  const outline=sym(ec?[[84,132],[117,83],[109,27],[81,-88],[59,-122]]:dt?[[98,113],[121,80],[118,-64],[90,-109],[61,-112]]:[[114,134],[135,91],[131,-53],[96,-113],[72,-128]]);
  maskSkin(shell,outline,dt?0xf6f6f4:red,.065);
  const aperture=ec?[[71,41],[67,-6],[43,-75],[23,-98]]:dt?[[68,32],[77,23],[77,-58],[65,-66]]:[[77,39],[87,29],[87,-59],[76,-72]];
  fascia(shell,0x171c21,sym(aperture.map(([x,y])=>[x+6,y*1.12])),-.027,.014);
  reflector(shell,sym(aperture),ec?-22:-14,-.049,lens);
  if(ec){
   for(let s of [-1,1]){
    rod(shell,pearl,[s*.058,.029,-.075],[s*.029,-.062,-.075],.004);
    fascia(shell,i===16?0x142852:i===18?0xe4fa16:0x9e0e20,[[s*81,69],[s*113,82],[s*89,-33]],-.023)
   }
   for(let y of [.013,-.012,-.035])rod(shell,pearl,[-.028,y,-.074],[.028,y,-.074],.006)
  }else{
   for(let j=-4;j<=4;j++)rod(shell,0x9da7ab,[.015*j,-.058,-.066],[.015*j,.024,-.066],.00096);
   for(let s of [-1,1])rod(shell,0x343638,[s*.096,-.086,.044],[s*.092,.042,.139],.013)
  }
  if(dt){
   fascia(shell,0x142862,[[-94,92],[59,76],[93,58],[-61,74]],-.031,.005);
   fascia(shell,0xe52232,[[-75,70],[79,55],[61,46],[-56,58]],-.031,.005);
   for(let n=-1;n<=1;n++)for(let y of [-.081,-.095]){
    box(shell,0x21272b,n*.048,y,-.032,.041,.008,.006);
    box(shell,0xcececa,n*.048,y+.004,-.036,.043,.002,.006)
   }
  }else label(shell,ec?bikes[i].make.toUpperCase():'HONDA',i===18?'#fff':ec?'#201e1f':'#131721',0,ec?.086:.078,-.036,ec?.121:.106,.023,2);
  for(let s of [-1,1])bolt(s*.096,.066,-.03)
 }else if(i===10){
  fascia(shell,0xe5251c,sym([[89,127],[133,62],[135,-22],[104,-113],[70,-126]]),-.026,.103,.009);
  fascia(shell,0x1b2129,sym([[72,156],[104,123],[94,64],[51,39]]),-.046,.023,.004);
  for(let s of [-1,1]){
   discLamp(shell,s*.061,-.021,-.046,.046,lens);
   bolt(s*.088,.082,-.053)
  }
  fascia(shell,pearl,sym([[21,67],[32,49],[22,31]]),-.057);
  for(let j=-2;j<=2;j++)box(shell,dark,j*.027,-.093,-.038,.018,.01,.006);
  label(shell,'VR  150','#f5f3ef',0,.106,-.052,.122,.04,2)
 }else{
  const isXR=i===8,DR=i===3,EX=i===2,kl=i===4,cr=i===6;
  const mask=sym(isXR?[[101,147],[137,118],[127,9],[92,-96],[71,-122]]:
   DR?[[106,127],[126,81],[108,-63],[85,-111],[48,-123]]:
   kl?[[99,142],[145,68],[133,-12],[105,-92],[49,-135]]:
   EX?[[85,132],[114,79],[103,3],[72,-99],[52,-128]]:
   cr?[[79,129],[139,47],[97,-35],[61,-115],[28,-133]]:
   [[100,132],[133,79],[109,-44],[76,-105],[39,-127]]);
  const outline=isXR?sym([[56,-9],[68,-25],[68,-75],[56,-88]]):
   DR?sym([[62,33],[72,23],[72,-57],[59,-72]]):
   kl?sym([[87,52],[82,-19],[68,-76],[24,-98]]):
   EX?sym([[78,39],[68,-13],[33,-93],[22,-112]]):
   cr?[[0,22],[60,37],[85,3],[56,-87],[0,-116],[-56,-87],[-85,3],[-60,37]]:
   sym([[81,18],[72,-48],[46,-82],[12,-95]]);
  const shade=kl||isXR?0xf7f8f3:red;
  maskSkin(shell,mask,shade,.054);
  if(code==='XLR')fascia(shell,trailBlue,sym([[92,137],[118,112],[108,23],[94,15]]),-.027,.006);
  if(i===0||cr){
   fascia(shell,0xfcfcf5,cr?sym([[82,119],[125,48],[92,-5],[71,24],[43,19]]):sym([[95,117],[113,82],[98,36],[22,17]]),-.019,.009);
   fascia(shell,0x163990,sym([[81,126],[97,105],[36,103]]),-.024);
   if(cr)fascia(shell,red,[[12,126],[-12,126],[0,79]],-.03);
   for(let s of [-1,1])fascia(shell,0x93221a,[[s*83,47],[s*109,54],[s*93,24]],-.024)
  }
  if(EX)for(let s of [-1,1]){
   fascia(shell,0x29272a,[[s*69,59],[s*104,81],[s*84,47]],-.023);
   fascia(shell,0xff7821,[[s*93,24],[s*91,-21],[s*54,-84]],-.026)
  }
  if(isXR||DR||kl)for(let s of [-1,1]){
   fascia(shell,kl?0xd9dee0:shade,[[s*96,68],[s*121,75],[s*105,-29],[s*81,-79]],-.015);
   if(isXR||kl)fascia(shell,0x3b4142,[[s*114,10],[s*102,-33],[s*93,-38],[s*96,-14]],-.025)
  }
  reflector(shell,outline,isXR?-49:DR?-19:kl?-20:-32,-.029,lens);
  if(EX)for(let s of [-1,1])rod(shell,pearl,[s*.063,.023,-.05],[s*.026,-.083,-.05],.004);
  const name=EX?'KTM':kl?'Kawasaki':DR?'SUZUKI':'HONDA';
  label(shell,name,EX?'#431e0c':'#151b22',0,isXR?.019:DR?.069:kl?.082:EX?.097:cr?.062:.055,-.032,.097,.024,2);
  for(let s of [-1,1])bolt(s*.091,.083,-.023)
 }
 tailSignalPair(shell,tail,true,gs||adv?.231:i===10?.19:i===2||i>=15?.158:i===14?.208:.176,gs?-.024:i===7?.029:.011,.032);
 bake(shell);
 return {shell,lens,exit:V(0,i===8?-.049:gs?.003:-.017,rally?-.154:adv?-.163:gs?-.149:-.083)}
}
