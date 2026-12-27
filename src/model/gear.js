// 款式 ID 進入存檔。選擇與調色分開，編號沿用 kitParts；考證來源見 docs/kit-models.md。
const kitModels=[mxHelmets,...[
 [['racecraft','100%','Racecraft'],['armega','100%','Armega'],['airbrake','Oakley','Airbrake MX'],['velocity','Leatt','Velocity 6.5'],
  ['prospect','SCOTT','Prospect 2.0'],['foundation','SPY+','Foundation'],['vue','FOX','Vue'],['strata','100%','Strata 2']],
 [['180','FOX','180'],['flexair','FOX','Flexair'],['techstar','Alpinestars','Techstar'],['ultraweld','Leatt','UltraWeld'],
  ['360','FOX','360'],['fluid','Alpinestars','Fluid'],['element',"O’NEAL",'Element'],['sepro','TLD','SE Pro']],
 [['180','FOX','180'],['flexair','FOX','Flexair'],['techstar','Alpinestars','Techstar'],['iks','Leatt','5.5 I.K.S'],
  ['360','FOX','360'],['fluid','Alpinestars','Fluid'],['element',"O’NEAL",'Element'],['sepro','TLD','SE Pro']],
 [['tech8','Alpinestars','Tech 8'],['tech10','Alpinestars','Tech 10'],['instinct','FOX','Instinct'],['flexlock','Leatt','5.5 FlexLock'],
  ['sg12','Gaerne','SG12'],['crossfire','Sidi','Crossfire 3'],['tech7','Alpinestars','Tech 7'],['comp','FOX','Comp']],
 [['dirtpaw','FOX','Dirtpaw'],['flexair','FOX','Flexair'],['fullbore','Alpinestars','Full Bore V2'],['lite','Leatt','4.5 Lite'],
  ['bomber','FOX','Bomber'],['radar','Alpinestars','Radar'],['element',"O’NEAL",'Element'],['air','TLD','Air']],
 [['raceframe','FOX','Raceframe'],['r3','FOX','R3'],['impact','FOX','Raceframe Impact'],['a1','Alpinestars','A-1'],
  ['bionic','Alpinestars','Bionic Action'],['leatt35','Leatt','3.5'],['pro35','Leatt','3.5 Pro'],['pro55','Leatt','5.5 Pro Evo']],
 [['titan-race','FOX','Titan Race'],['titan-sport','FOX','Titan Sport'],['titan-pro','FOX','Titan Pro D3O'],['bionic-plus','Alpinestars','Bionic Plus'],
  ['sx1','Alpinestars','SX-1 Plasma'],['dual','Leatt','Dual Axis'],['dual-pro','Leatt','Dual Axis Pro'],['3df','Leatt','3DF 5.0 Evo EXT']],
 [['el-race','FOX','Titan Race'],['el-sport','FOX','Titan Sport'],['el-pro','FOX','Titan Pro D3O'],['el-plus','Alpinestars','Bionic Plus'],
  ['el-flex','Alpinestars','Bionic Flex'],['el-iii','O’NEAL','Pro III'],['contour','Leatt','Contour'],['el-60','Leatt','3DF 6.0']]
].map(list=>list.map(([id,brand,name])=>({id,brand,name})))];
function kitSelection(ids){
 return kitModels.map((list,i)=>list.find(item=>item.id===ids?.[i])?.id??list[0].id)
}

// 原型只建一次。每個肢段用相同的關節原點與方向，換款時保留動作、材質和泥點。
const gearShapes=new Map();
// 以下垂方向當作布料的初始軸，避免肢段接近垂直時側片突然翻到內側。
const clothDown=V(0,-1,0),clothFlip=new T.Quaternion(1,0,0,0);
function alignFabric(o,dir){
 o.quaternion.setFromUnitVectors(clothDown,dir).multiply(clothFlip)
}
// 讓硬質指節墊隨握把轉，袖口沿前臂收在腕骨後。彎腕露出的部分由窄彈性內袖銜接。
const cuffAxis=V();
function fitCuff(sleeve,wrist,el,glove,upper,tricep){
 const back=min(.082,sleeve.scale.y*.45);
 cuffAxis.subVectors(el.position,glove.position).normalize();
 sleeve.position.addScaledVector(cuffAxis,back*.5);sleeve.scale.y-=back;
 wrist.position.copy(glove.position).addScaledVector(cuffAxis,(back+.031)*.5);
 wrist.scale.y=back-.017;
 wrist.quaternion.copy(sleeve.quaternion);el.quaternion.copy(sleeve.quaternion);
 // 上臂束帶與肘杯共用樞點，跟著兩段手臂分別彎折，不跟著衣袖拉長。
 tricep.position.copy(el.position);tricep.quaternion.copy(upper.quaternion);
 el.scale.y=min(1,sleeve.scale.y/.194);tricep.scale.y=min(1,upper.scale.y/.29)
}
function gearShape(piece,id,s=1){
 const key=piece+'/'+id+'/'+s;
 if(gearShapes.has(key))return gearShapes.get(key);
 const d=riderDyes(0),root=new T.Group();
 if(piece==='chest'){
  riderGear.jersey(root,d.jersey,d.pad,id)
 }else if(piece==='armor'){
  riderGear.armor(root,d.shell,d.strap,id)
 }else if(piece==='upper'||piece==='sleeve'||piece==='thigh'){
  riderGear.fabric(root,piece,id,d,s)
 }else if(piece==='elbow'||piece==='tricep'){
  riderGear.elbow(root,s,d.elbow,d.cuff,id,piece==='tricep')
 }else if(piece==='knee'){
  riderGear.knee(root,s,d.cup,d.band,id)
 }else if(piece==='boot'||piece==='shaft'){
  const foot=new T.Group(),shaft=new T.Group();
  riderGear.boot(foot,shaft,s,d.boot,d.guard,id);
  for(const [name,o] of [['boot',foot],['shaft',shaft]])gearShapes.set(name+'/'+id+'/'+s,markGear(o.children[0].geometry,name,id,null,s));
  return gearShapes.get(key)
 }else if(piece==='flatGlove'){
  // 選單攤開手背，避免環握姿勢遮住指節。沿用相同的掌片與腕帶。
  riderGear.glove(root,s,d.glove,d.knuckle,id);
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.021,z=[-.085,-.094,-.089,-.074][j];
   rod(root,d.glove,[x,.024,-.021],[x*1.19,.018,z],.0105,.009,9);
   rod(root,0x252d35,[x*1.08,.021,-.053],[x*1.11,.021,-.059],.0105);
   blob(root,0x252d35,x*1.19,.018,z,.009,.009,.009);
   shield(root,d.knuckle,x*1.065,.03,-.044,.015,.005,.014,.09);
   shield(root,0x242629,x*1.15,.026,z+.01,.011,.003,.006,.05)
  }
  rod(root,d.glove,[-.031,.018,.027],[-.069,.01,-.005],.019,.015);
  rod(root,d.glove,[-.069,.01,-.005],[-.079,.013,-.038],.015,.011);
  blob(root,0x252d35,-.079,.013,-.038,.011,.011,.011)
 }else{
  riderGear.glove(root,s,d.glove,d.knuckle,id);
  // 固定的兩指環握握把；另外兩指仍由 coverLever 操作。
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.021;
   if(s*x>=0)rod(root,0x242629,[x,.028,-.021],[x,.001,-.041],.011);
   shield(root,0x202328,x,.022,-.029,.017,.011,.019,-.71);
   if(s*x>=0){
    rod(root,0x252d35,[x,.002,-.041],[x,-.017,-.034],.0105,.009);
    rod(root,0x363f48,[x,-.017,-.034],[x,-.023,-.017],.009,.007)
   }
  }
  if(piece==='kickGrip'){
   rod(root,0x353c44,[-.031,.002,.043],[-.05,-.024,.028],.017,.014);
   rod(root,dark,[-.05,-.024,.028],[-.038,-.027,-.009],.014,.012)
  }
 }
 bake(root);
 const shape=markGear(root.children[0].geometry,piece,id,null,s);
 gearShapes.set(key,shape);return shape
}
function garment(parent,piece,id,s){
 return mesh(parent,copyGear(gearShape(piece,id,s)),kitFinish)
}
function fitGear(m,items,colors){
 const r=m.rider;
 fitHelmet(m,items[0],items[1]);
 if(items.slice(2).some((id,i)=>r.items[i+2]!==id)){
  // 上次騎乘的合併網格有舊的頂點數與染色區，不能在下一趟重複使用。
  discardRideParts(m);
  function swap(o,piece,part,s){
   if(items[part]===r.items[part])return;
   o.geometry.dispose();o.geometry=copyGear(gearShape(piece,items[part],s))
  }
  swap(r.chest,'chest',2);swap(r.armor,'armor',6);
  for(const arm of r.arms){
   swap(arm.a,'upper',2,arm.s);swap(arm.c,'sleeve',2,arm.s);
   swap(arm.el,'elbow',8,arm.s);swap(arm.tricep,'tricep',8,arm.s);
   swap(arm.cover,arm.s>0&&!m.instruments.starter?'kickGrip':'grip',5,arm.s)
  }
  for(const leg of r.legs){
   swap(leg.thigh,'thigh',3,leg.s);swap(leg.knee.children[0],'knee',7,leg.s);
   swap(leg.boot.children[0],'boot',4,leg.s);swap(leg.shaft.children[0],'shaft',4,leg.s)
  }
  r.colors=null
 }
 r.items=items.slice();paintRider(m,colors)
}

// 沿用主畫布。進站多張縮圖合在一次回讀，改色時只畫待更新的那張。
function gearThumbnails(){
 const room=new T.Scene(),stand=group(room),eye=new T.OrthographicCamera(-1,1,.75,-.75,.01,6);
 lights(room,false);
 const viewport=new T.Vector4(),clip=new T.Vector4();
 const sheet=document.createElement('canvas');
 function draw(target,part,id,items,colors,left=0,top=0,batch=false){
  const add=(geo,x=0,y=0,z=0)=>{
   const g=copyGear(geo);paintDyeGeometry(g,colors);
   return mesh(stand,g,kitFinish,x,y,z)
  };
  const make=(piece,s,x=0,y=0,z=0)=>add(gearShape(piece,id,s),x,y,z);
  function view(width,height,azimuth,tilt){
   eye.zoom=2/width;eye.updateProjectionMatrix();
   eye.position.set(2*sin(azimuth),height+tilt,-2*cos(azimuth));eye.lookAt(0,height,0)
  }
  if(part===0){
   add(helmetShape(id,items[1])).rotation.x=-.24;view(.69,0,1.13,.44)
  }else if(part===1){
   const g=add(helmetShape(items[0],id));
   g.rotation.x=-.21;
   g.geometry.setDrawRange(g.geometry.userData.eyeStart,Infinity);
   view(.533,.01,.99,.31)
  }else if(part===2){
   make('chest',1);view(1.12,.09,.29,.29);
   for(const s of [-1,1]){
    const upper=make('upper',s,s*.298,.238);
    upper.scale.y=.31;alignFabric(upper,V(s*.45,-1,0).normalize());
    const sleeve=make('sleeve',s,s*.401,-.033,-.04);
    sleeve.scale.y=.285;alignFabric(sleeve,V(s*.25,-1,-.3).normalize())
   }
  }else if(part===3){
   view(.975,.223,.36,.19);
   for(const s of [-1,1]){
    const thigh=make('thigh',s,s*.137,.264);
    thigh.scale.y=.418;alignFabric(thigh,V(s*.15,-1,0).normalize())
   }
  }else if(part===4){
   view(.621,.114,.77,.35);make('boot',1);make('shaft',1)
  }else if(part===6){
   make('armor',1);view(.795,.25,.48,.27)
  }else if(part===8){
   for(const s of [-1,1]){
    const x=.123*s;
    const fore=make('elbow',s,x),top=make('tricep',s,x);
    top.rotation.set(PI-.18,s*1.19,s*.15,'YXZ');
    fore.rotation.set(PI+.34,s*1.19,s*.15,'YXZ')
   }
   view(.55,.007,.24,.24)
  }else if(part===7){
   for(const s of [-1,1])make('knee',s,.119*s,0,0).rotation.y=-s*.16;
   view(.535,0,.53,.39)
  }else{
   const hand=make('flatGlove',1);
   hand.rotation.set(-1.4,0,PI-.23,'ZXY');view(.265,.01,.22,.11)
  }
  const source=renderer.domElement,dpr=renderer.getPixelRatio(),w=target.width,h=target.height;
  const clipped=renderer.getScissorTest();
  renderer.getViewport(viewport);renderer.getScissor(clip);
  try{
   renderer.setViewport(left/dpr,top/dpr,w/dpr,h/dpr);renderer.setScissor(left/dpr,top/dpr,w/dpr,h/dpr);renderer.setScissorTest(true);
   renderer.render(room,eye);
   if(!batch)copy(target,source,0,source.height-h)
  }finally{
   renderer.setScissorTest(clipped);renderer.setScissor(clip);renderer.setViewport(viewport);
   for(const node of stand.children)node.geometry.dispose();
   stand.clear()
  }
 }
 function copy(target,source,x,y){
  const g=target.getContext('2d'),{width:w,height:h}=target;
  g.globalCompositeOperation='copy';g.drawImage(source,x,y,w,h,0,0,w,h)
 }
 draw.batch=queue=>{
  const source=renderer.domElement,{width:w,height:h}=queue[0].art;
  const cols=min(4,floor(source.width/w)),rows=min(2,floor(source.height/h));
  if(!cols||!rows)return false;
  const entries=queue.splice(0,cols*rows);
  if(sheet.width!==w*cols||sheet.height!==h*rows){sheet.width=w*cols;sheet.height=h*rows}
  entries.forEach(({art,part,id,items,colors},i)=>draw(art,part,id,items,colors,i%cols*w,floor(i/cols)*h,true));
  copy(sheet,source,0,source.height-sheet.height);
  entries.forEach(({art,signature},i)=>{
   copy(art,sheet,i%cols*w,sheet.height-(floor(i/cols)+1)*h);
   art.dataset.paint=signature;art.style.visibility=''
  });
  return true
 };
 return draw
}
