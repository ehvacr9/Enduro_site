// 選線圖與騎乘大地圖共用旗標。引線指向真正的起跑線及終點計時線。
function trailPin(ctx,x,y,lx,ly,finishFlag,k=1){
 const color=finishFlag?'#ffc071':'#63f6cf';
 ctx.save();ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(lx,ly);
 ctx.strokeStyle='#112427';ctx.lineWidth=4*k;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=1.7*k;ctx.stroke();
 ctx.beginPath();ctx.arc(x,y,3.3*k,0,TAU);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1.3*k;ctx.strokeStyle='#0b2124';ctx.stroke();
 ctx.translate(lx,ly);ctx.scale(k,k);
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-25,-10.8,50,21.6,4);ctx.fill();ctx.stroke();
 ctx.fillStyle='#0c2222';
 if(finishFlag){
  ctx.fillRect(-19,-5,1.6,11);
  for(let u=0;u<4;u++)for(let v=0;v<3;v++)if(!((u+v)%2))ctx.fillRect(-17.5+2.5*u,-5+2.5*v,2.55,2.55)
 }else{
  ctx.beginPath();ctx.moveTo(-17,-6);ctx.lineTo(-7,0);ctx.lineTo(-17,6);ctx.closePath();ctx.fill()
 }
 ctx.font='900 13px "Microsoft JhengHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(finishFlag?'終點':'起點',7,.4);ctx.restore()
}
// 以固定物理步取車體中心座標。所有路線共用同一套軌跡，沒有把點吸附到道路上。
const trip={blocks:[],vehicle:null,run:null,metres:0,version:0};
const trailPink='#ff65bb';
function inkBlock(x,z){
 const path=new Path2D();path.moveTo(x,z);
 return {path,x,z,n:0,x0:x,x1:x,z0:z,z1:z}
}
function extendInk(block,x,z){
 block.path.lineTo(x,z);block.x=x;block.z=z;block.n++;
 block.x0=min(block.x0,x);block.z0=min(block.z0,z);
 block.x1=max(block.x1,x);block.z1=max(block.z1,z)
}
function putTrailPoint(x,z){
 let u=trip.run;
 if(!u||u.n>=128){
  u=trip.run=u?inkBlock(u.x,u.z):inkBlock(x,z);trip.blocks.push(u)
 }
 if(u.x!==x||u.z!==z)extendInk(u,x,z)
}
function recordTrip(){
 if(p.recovery)return;
 let t=trip;
 // resetState 每次都建立新車輛狀態，包括按 R、後翻、碰撞和超出邊界的自動救援。
 if(t.vehicle!==p){
  if(t.run)putTrailPoint(t.x,t.z);
  t.vehicle=p;t.x=p.x;t.z=p.z;t.run=null;t.version++;
  mapMotion.turn=mapMotion.hold=miniState.frame=null;alignMapHeading();
  if(atlasState.follow){atlasState.x=p.x;atlasState.z=p.z}
  return
 }
 if(t.x===p.x&&t.z===p.z)return;
 if(!t.run)putTrailPoint(t.x,t.z);
 const dx=p.x-t.x,dz=p.z-t.z,oldX=t.x-t.run.x,oldZ=t.z-t.run.z;
 t.metres+=hypot(dx,dz);t.version++;
 // 約半公尺一道線段，急轉或蹬地折返時保留轉折點。
 const corner=oldX*dx+oldZ*dz<0||abs(oldX*dz-oldZ*dx)>.085*hypot(dx,dz);
 if(corner)putTrailPoint(t.x,t.z);
 t.x=p.x;t.z=p.z;
 if((p.x-t.run.x)**2+(p.z-t.run.z)**2>=.25)putTrailPoint(p.x,p.z)
}
function resetTrip(){
 miniState.zoom=1;
 // 手機每趟以車頭朝上出發。途中切換仍跨暫停、救援與翻面保留。
 if(touchRide){headUp=true;showAxis()}
 trip.blocks.length=0;trip.vehicle=trip.run=null;trip.metres=0;
 atlasState.follow=true;atlasState.configured=false;atlasState.full=atlasState.route=false;atlasState.pan=null;
 recordTrip();
 // 將地形底圖和道路資料準備工作留在進場時，第一次按 M 不必中斷騎乘。
 if(!atlasState.roads){
  topoTile();atlasState.roads=tracks.flatMap(t=>roadInk(t.list));
  for(let r of [...trails,lessonRoute])r.ink=roadInk(r.nodes);
  const a=atlasState;a.spurs={};a.radius=1;
  for(let {id} of twinSpurs){
   let ink=a.spurs[id]=new Path2D();
   for(let block of roadInk(tracks[id].list))ink.addPath(block.path)
  }
  for(let track of tracks)for(let q of track.list)a.radius=max(a.radius,hypot(q.x+150,q.z-676))
 }
}
function roadInk(points){
 let blocks=[],part;
 for(let q of points){
  if(!part||part.n>=128){
   part=part?inkBlock(part.x,part.z):inkBlock(q.x,q.z);
   blocks.push(part)
  }
  if(part.x!==q.x||part.z!==q.z)extendInk(part,q.x,q.z)
 }
 return blocks
}
function visibleInk(parts,w,h,x,z,s){
 let dx=(w/2+12)/s,dz=(h/2+12)/s,x0=x-dx,x1=x+dx,z0=z-dz,z1=z+dz,ink=new Path2D();
 for(let u of parts)if(u.x1>=x0&&u.x0<=x1&&u.z1>=z0&&u.z0<=z1)ink.addPath(u.path);
 return ink
}
function geoStroke(g,path,s,border,width,color,outer){
 g.strokeStyle=border;g.lineWidth=(width+outer)/s;g.stroke(path);
 g.strokeStyle=color;g.lineWidth=width/s;g.stroke(path)
}
// 地圖採用 X 往東、Z 往南。車頭角是從北順時針量取，底圖需反向旋轉。
// 同一個旋轉與逆變換用於兩種尺寸、標記、軌跡、拖動和滑鼠定點縮放。
const mapAxisKey='gh-map-axis-1';
let headUp=true;
if(!touchRide)try{headUp=localStorage.getItem(mapAxisKey)!=='north'}catch{}
// 大小地圖共用同一個航向。按 120 Hz 跟隨車身，僅改變地圖，不回寫車輛或相機。
// 先抑制短促抖動。角差拉大時快速跟上，回到直行後平順收斂至真正的車頭方向。
const mapMotion={angle:0,input:0,last:0,quiet:0,turn:null,hold:null};
function alignMapHeading(){
 const m=mapMotion;m.angle=m.input=m.last=p.heading;m.quiet=0
}
function trackMapHeading(h){
 const m=mapMotion,t=p.heading,deg=PI/180;
 if(t===m.angle&&t===m.input){m.last=t;m.quiet=0;return}
 const rate=abs(delta(t-m.last))/h;
 m.last=t;m.quiet=rate<1.5*deg?min(.4,m.quiet+h):0;
 m.input=delta(m.input+delta(t-m.input)*(1-exp(-h/.043)));
 const gap=delta(m.input-m.angle),turn=smooth(1.5*deg,6*deg,abs(delta(t-m.angle)));
 const settle=smooth(.065,.255,m.quiet);
 const band=1.25*deg*(1-turn)*(1-settle);
 const follow=mix(4.6+4.4*settle,19,turn);
 const move=(gap-clamp(gap,-band,band))*(1-exp(-follow*h));
 if(move)m.angle=delta(m.angle+clamp(move,-180*deg*h,180*deg*h));
 if(m.quiet>=.32&&abs(delta(t-m.angle))<.025*deg)alignMapHeading()
}
// 切換朝向時，追蹤移動中的目標角差，跨過 ±π 時維持同一旋向。
function targetYaw(){return headUp?-mapMotion.angle:0}
function mapYaw(){return mapMotion.turn?.yaw??targetYaw()}
function mapLead(){return mapMotion.turn?.lead??Number(headUp)}
function easeMapHeading(h){
 trackMapHeading(h);
 const t=mapMotion.turn;
 if(!t){
  // 旋轉結束後，停車看圖時留在原地。車輛移動後平順恢復跟隨。
  const v=mapMotion.hold;
  if(v&&trip.metres-v.metres>.05){
   v.elapsed+=h;v.k=smooth(0,.32,v.elapsed);
   if(v.k>=1)mapMotion.hold=null
  }
  return
 }
 t.age+=h;
 if(t.age>=t.duration){mapMotion.turn=null;return}
 const aim=targetYaw();
 t.span+=delta(aim-t.last);t.last=aim;
 t.k=smooth(0,t.duration,t.age);
 t.yaw=delta(t.from+t.span*t.k);
 t.lead=mix(t.initial,Number(headUp),t.k)
}
function playerBearing(f){
 // 讓箭頭逐漸由真實航向轉到正前方，光束持續標示前輪實際方向。
 return delta(p.heading+f.yaw-mapLead()*delta(p.heading-mapMotion.angle))
}
// 以顯示中的地圖角度反算中心。車頭朝上時，騎士固定在 68% 高度，轉彎也不會橫移。
function followMapCenter(height,scale,pivot){
 const ahead=height*.18*mapLead()/scale,yaw=mapYaw();
 const x=p.x-sin(yaw)*ahead,z=p.z-cos(yaw)*ahead;
 if(!pivot)return [x,z];
 const k=mapMotion.hold.k;
 return [mix(pivot.x,x,k),mix(pivot.z,z,k)]
}
function miniFrame(w,h,s){
 const v=mapMotion.hold;
 if(v?.mini)s=mix(v.mini.s,s,v.k);
 return mapFrame(w,h,...followMapCenter(h,s,v?.mini),s)
}
function mapFrame(w,h,x,z,s,yaw=mapYaw()){
 const C=cos(yaw),S=sin(yaw);
 const bw=abs(C)*w+abs(S)*h,bh=abs(S)*w+abs(C)*h;
 return {w,h,x,z,s,yaw,
  xy(q){
   const u=(q.x-x)*s,v=(q.z-z)*s;
   return [w*.5+C*u-S*v,h*.5+S*u+C*v]
  },
  // 以中心為原點，將畫面像素距離轉回世界座標。
  inverse(u,v){return [(u*C+v*S)/s,(v*C-u*S)/s]},
  apply(g){g.translate(w/2,h/2);g.rotate(yaw);g.scale(s,s);g.translate(-x,-z)},
  ink(parts){return visibleInk(parts,bw,bh,x,z,s)},
  bw: bw/s,bh: bh/s
 }
}
// 兩張地圖共用滾輪手感。以畫面上的 CSS 像素取樣，忽略畫布內部的像素密度。
function beginMapWheel(view,f,canvas,e,value,lo,hi){
 const unit=e.deltaMode===1?32:e.deltaMode===2?f.h:1;
 const amount=clamp(-e.deltaY*unit*.002,-.60,.60);
 if(!amount||!Number.isFinite(amount))return false;
 const old=view.wheel;
 // 同方向連滾累加目標，反向立即從眼前的比例回轉。
 const base=old&&(old.to-value)*amount>0?old.to:value;
 const to=clamp(base*exp(amount),lo,hi);
 if(to===value){view.wheel=null;return false}
 const r=gameRect(canvas);
 const u=((gameX(e)-r.left)/r.width-.5)*f.w,v=((gameY(e)-r.top)/r.height-.5)*f.h;
 if(!Number.isFinite(u+v))return false;
 const [dx,dz]=f.inverse(u,v),x=f.x+dx,z=f.z+dz;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // 密集的觸控板事件沿用上一幀的時間，避免每次輸入都把動畫起點推到下一幀。
 const now=performance.now(),start=old?clamp(old.last,now-32,now):now;
 const span=Math.log(to/value);
 view.wheel={u,v,x,z,from:value,to,span,start,last:start,
  ms:reduced?80:210+min(100,90*abs(span)),
  onLand:x>2000||x>=X0&&x<=X0+landWidth&&z>=Z0&&z<=Z0+landDepth};
 return true
}
function stepMapWheel(view,f,time,value){
 const q=view.wheel,k=clamp((time-q.start)/q.ms);
 if(!k)return value;
 q.last=time;
 // 對數尺度插值。每幀用當下角度反推地圖中心，錨點不會隨連續縮放而漂移。
 const next=k===1?q.to:q.from*exp(q.span*(1-(1-k)**3));
 const [dx,dz]=f.inverse(q.u,q.v),ratio=value/next;
 let x=q.x-dx*ratio,z=q.z-dz*ratio;
 // 游標在外圍空白處時，限制中心避免把路網整張捲走。
 if(!q.onLand){
  x=clamp(x,min(X0,view.x),max(X0+landWidth,view.x));
  z=clamp(z,min(Z0,view.z),max(Z0+landDepth,view.z))
 }
 view.x=x;view.z=z;
 if(k===1)view.wheel=null;
 return next
}
function showAxis(){
 // 只在輔助技術提供目前模式，畫面上的按鈕僅呈現羅盤本身。
 for(const id of ['miniAxis','atlasAxis']){
  const el=$(id);
  el.setAttribute('aria-label','切換地圖朝向，目前'+(headUp?'車頭朝上':'北方朝上'));
  el.setAttribute('aria-pressed',String(headUp))
 }
}
function switchMapAxis(){
 if((mode!=='ride'&&mode!=='atlas')||!$('modal').hidden)return;
 const a=atlasState,from=mapYaw(),initial=mapLead();a.wheel=null;
 // 凍結當前視窗的世界座標中心。全圖和手動平移的地圖原本就不跟車。
 const mini=a.open?null:miniState.frame;
 mapMotion.hold={metres:trip.metres,elapsed:0,k:0,
  mini:mini?{x:mini.x,z:mini.z,s:mini.s}:null,
  atlas:a.open&&a.follow?{x:a.x,z:a.z}:null
 };
 headUp=!headUp;showAxis();
 const aim=targetYaw(),span=delta(aim-from);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 mapMotion.turn={from,yaw:from,span,last:aim,initial,lead:initial,k:0,age:0,duration:reduced?.1:.28+.15*abs(span)/PI};
 if(!touchRide)try{localStorage.setItem(mapAxisKey,headUp?'heading':'north')}catch{}
 a.pan=null;
 if(a.open)refreshAtlas();else updateMini(performance.now(),true)
}
$('miniAxis').onclick=$('atlasAxis').onclick=switchMapAxis;
showAxis();
// 橘色針與 N 用同一個角度。反向旋轉字母，保持字形直立。騎乘時直接套用已平滑的地圖角度。
function northDial(id,angle,unit='rad'){
 const rotor=$(id+'Needle');
 if(rotor._angle===angle)return;
 rotor._angle=angle;
 rotor.style.transform='rotate('+angle+unit+')';
 $(id+'NorthLetter').style.transform='rotate('+(-angle)+unit+')'
}
function drawTrip(g,f,mini=false){
 if(!trip.blocks.length)return;
 const ink=f.ink(trip.blocks),u=trip.run;
 if(u&&(u.x!==trip.x||u.z!==trip.z)){ink.moveTo(u.x,u.z);ink.lineTo(trip.x,trip.z)}
 geoStroke(g,ink,f.s,'#391730',mini?5.3:clamp(2.6+f.s*.45,2.8,4.6),trailPink,mini?2.4:1.6)
}
function parkingInk(g,s){
 if(s<.65)return;
 // 地圖以公尺繪製。路網中心線由同一份 tracks 投影，額外標示柏油路寬和牆角。
 g.save();
 g.fillStyle='#997b54aa';g.beginPath();g.ellipse(2,1,8.6,17,.18,0,TAU);g.fill();
 g.beginPath();
 // 教學的引導線走外側車道。底圖顯示兩側路幅和主線延伸，支路仍用原本的里程。
 const outer=tracks[33];
 g.fillStyle='#838c95';
 for(let i=0;i<outer.list.length;i+=6){
  const q=outer.list[i];g.lineTo(...offset(q,width(q.s)))
 }
 for(let i=outer.list.length-1;i>=0;i-=6){
  const q=outer.list[i];g.lineTo(...offset(q,-width(q.s)))
 }
 g.closePath();g.fill();g.beginPath();
 g.moveTo(...dinghu.point(0,-20));g.lineTo(...dinghu.point(0,dinghu.length+39));
 g.strokeStyle='#838c95';g.lineWidth=17;g.lineCap='butt';g.stroke();g.beginPath();
 g.moveTo(...dinghu.point(-36,0));g.lineTo(...dinghu.point(0,0));g.lineWidth=6.1;g.stroke();g.beginPath();
 const west=tracks[31];
 for(let i=west.list.length-1;i>=0&&west.list[i].s>=west.pins[2];i--){
  const q=west.list[i];g.lineTo(q.x,q.z)
 }
 for(const q of tracks[32].list)g.lineTo(q.x,q.z);
 g.strokeStyle='#838c95';g.lineWidth=width(span(31,.55))*2;g.stroke();
 g.strokeStyle='#ffda91';g.lineWidth=max(.4,1.2/s);
 g.beginPath();g.moveTo(-2,-82);g.lineTo(-2,-22);for(const [x,z] of southEdge)g.lineTo(x,z);
 g.stroke();
 g.beginPath();g.moveTo(-10.46,15.3);g.lineTo(-8.24,24.6);g.stroke();
 g.beginPath();g.moveTo(-1.2,24);g.lineTo(1.3,24);g.moveTo(3.8,24);g.lineTo(7,24);g.stroke();
 g.restore()
}
function roadBase(g,f,mini,branch){
 const {s}=f,a=atlasState;
 if(!plan.lesson)parkingInk(g,s);
 const weight=clamp(1.6+s*.84,1.75,5.3);
 if(plan.city)metro.ink(g,f);
 if(!plan.lesson)geoStroke(g,plan.roads||f.ink(a.roads),s,'#0a2023ce',mini?6.7:weight,mini?'#adbbb6':'#d7e7e6c9',2);
 const guided=plan;
 if(!guided.free){
  const route=f.ink(guided.ink);
  if(branch)route.addPath(a.spurs[branch.id]);
  geoStroke(g,route,s,'#092a2ce0',mini?(touchRide?11:9):weight+2.6,'#5affdf',mini?(touchRide?6.5:4.6):2.7)
 }
}
// 小地圖只在穩定比例下快取靜態道路。朝向、軌跡、箭頭與檢查點仍用本幀投影。
function miniRoads(g,f,branch){
 const m=miniState,{x,z,s}=f;
 const same=m.lastScale===s;m.lastScale=s;
 if(!same)return roadBase(g,f,true,branch);
 const image=m.base??=canvas(960,960);
 const diameter=768,span=diameter/s;
 // 以對角線留出旋轉餘量。岔路或地圖比例改變時不沿用舊圖。
 const margin=(diameter-hypot(f.w,f.h)-4)/(2*s);
 if(m.route!==(plan)||m.branch!==branch?.id||m.scale!==s||abs(x-m.x)>margin||abs(z-m.z)>margin){
  const context=image.getContext('2d',{willReadFrequently:true});
  context.clearRect(0,0,image.width,image.height);
  context.save();context.scale(image.width/diameter,image.height/diameter);
  const base=mapFrame(diameter,diameter,x,z,s,0);
  base.apply(context);context.lineJoin='round';context.lineCap='round';
  roadBase(context,base,true,branch);
  context.restore();
  m.route=plan;m.branch=branch?.id;m.scale=s;m.x=x;m.z=z
 }
 g.drawImage(image,m.x-span/2,m.z-span/2,span,span)
}
function drawRoads(g,f,mini,index){
 const a=atlasState,{s,x,z}=f;
 g.save();f.apply(g);g.lineJoin='round';g.lineCap='round';
 if(!mini){
  if(plan.coastal)plan.relief(g);
  else{g.globalAlpha=.29;g.drawImage(a.relief,X0,Z0,landWidth,landDepth);g.globalAlpha=1}
  const step=[10,20,50,100,250,500,1000,2000].find(k=>s*k>=68)||2000;
  const l=x-f.bw/2,r=x+f.bw/2,t=z-f.bh/2,b=z+f.bh/2;
  g.beginPath();
  for(let i=floor(l/step)*step;i<=r;i+=step){g.moveTo(i,t);g.lineTo(i,b)}
  for(let j=floor(t/step)*step;j<=b;j+=step){g.moveTo(l,j);g.lineTo(r,j)}
  g.strokeStyle='#ebffea23';g.lineWidth=1/s;g.stroke()
 }
 const branch=plan.free?null:chosenSpur(p);
 if(mini)miniRoads(g,f,branch);else roadBase(g,f,false,branch);
 drawTrip(g,f,mini);
 // 同一座岔路可從多處進入。用深色箭紋標記本次進度的下一小段，避免把折返誤認為去程。
 if(!plan.free&&p.nav&&s>.67){
  const here=p.nav.metres,weaving=weavingAt(plan.eight,here);
  const path=p.nav.rejoin?.path;
  if(path){
   g.beginPath();g.moveTo(p.x,p.z);
   for(let i=1;i<path.length;i++)g.lineTo(path[i].x,path[i].z);
   g.strokeStyle='#122e35';g.lineWidth=7/s;g.stroke();
   g.strokeStyle='#ffd07a';g.lineWidth=5/s;g.stroke()
  }
  const interval=weaving?clamp(24/s,3.5,8):clamp((mini?52:38)/s,12,65);
  for(let i=1;i<=(weaving?2:5);i++){
   const m=weaving?here+i*interval:(floor(here/interval)+i)*interval;
   if(m-here<(weaving?3:8)||m>plan.len-5||m>(plan.targets[index]?.metres??plan.len)+14)continue;
   if(!path&&(weaving?m>here+10.8:here<plan.eight?.begin&&m>plan.eight.begin+12))break;
   const q=path?path[i*3]:guidePoint(m,branch),r=(mini?5.3:4.8)/s;
   g.save();g.translate(q.x,q.z);g.rotate(q.heading);
   g.beginPath();g.moveTo(-r*.65,r*.5);g.lineTo(0,-r*.5);g.lineTo(r*.65,r*.5);
   g.strokeStyle='#004341';g.lineWidth=(mini?2.9:2.4)/s;g.stroke();g.restore()
  }
 }
 g.restore()
}
const miniState={last:-Infinity,zoom:1,width:210,labels:new Map()};
// 以實際顯示寬度調整標字及車手大小，不在繪製回呼中讀取版面。
if(window.ResizeObserver)new ResizeObserver(([entry])=>{
 const width=entry.contentRect.width;
 if(width&&width!==miniState.width){
  miniState.width=width;miniState.version=-1;miniState.last=-Infinity
 }
}).observe($('map'));
function scaleLabel(scale){
 const {labels}=miniState;
 if(!labels.has(scale)){
  const label=canvas(176,68),pen=label.getContext('2d');
  pen.font='bold 48px Arial';pen.fillStyle='#f8fffc';
  pen.fillText(scale+' m',0,50);labels.set(scale,label)
 }
 return labels.get(scale)
}
function updateMini(time,force=false){
 if(touchRide&&ridePad.folded)return;
 const m=miniState;
 if(!force&&time-m.last<1000/30-.5)return;
 const index=guideIndex();
 if(!force&&m.network===publicRoom.version&&m.version===trip.version&&m.heading===p.heading&&m.check===index&&m.up===headUp&&m.yaw===mapYaw()&&m.lead===mapLead()&&m.blend===mapMotion.hold?.k)return;
 const c=$('map'),w=c.width,h=c.height,old=m.frame;
 // 交叉點只有數公尺寬。進出練習場逐步拉近、還原，保留玩家的縮放倍率。
 const loop=plan.eight,progress=p.nav?.metres;
 const detail=loop&&p.nav?smooth(loop.begin-38,loop.begin-10,progress)*(1-smooth(loop.left+8,loop.end,progress)):0;
 const roadScale=mix(mix(1/317,1/104,spurDetail(p)),1/58,detail);
 const f=miniFrame(w,h,min(w,h)*m.zoom*roadScale),s=f.s;
 // 慢行時合併不到一個畫布像素的移動與微小轉向。縮放、過檢查點和切換方位仍立即重畫。
 if(!force&&old&&time-m.last<100&&m.check===index&&m.up===headUp&&m.lead===mapLead()&&
    old.s===s&&old.w===w&&old.h===h&&!mapMotion.hold&&!mapMotion.turn&&
    abs(delta(m.heading-p.heading))<.004&&abs(delta(old.yaw-f.yaw))*hypot(w,h)<2&&
    hypot(old.x-f.x,old.z-f.z)*s<1)return;
 m.frame=f;
 m.last=time;m.network=publicRoom.version;m.version=trip.version;m.heading=p.heading;m.check=index;m.up=headUp;m.yaw=mapYaw();m.lead=mapLead();m.blend=mapMotion.hold?.k;
 // 小地圖與底圖共用 CPU 畫布，避免繪製途中與 WebGL 來回等候。
 const g=c.getContext('2d',{willReadFrequently:true});
 northDial('mini',f.yaw);
 g.clearRect(0,0,w,h);drawRoads(g,f,true,index);
 if(plan.corridor&&!plan.city)for(const q of linkStations.stops){
  const pixel=w/m.width;
  const [u,v]=f.xy(q);
  if(u<10||v<10||u>w-10||v>h-10)continue;
  g.save();g.fillStyle='#ffba60';g.beginPath();g.arc(u,v,10*pixel,0,TAU);g.fill();
  g.fillStyle='#122e29';g.textAlign='center';g.textBaseline='middle';g.font='bold '+round(13*pixel)+'px sans-serif';g.fillText('油',u,v);g.restore()
 }
 if(!plan.free)plan.targets.forEach((v,i)=>{
  let [x,y]=f.xy(v);if(x< -10||y< -10||x>w+10||y>h+10)return;
  g.fillStyle=i===index?'#ffc455':i<index?'#fb742f':'#fdf8df';
  g.beginPath();g.arc(x,y,8,0,TAU);g.fill();g.strokeStyle='#112124';g.lineWidth=2.5;g.stroke()
 });
 const scale=s>2.45?20:50,pixel=w/m.width;
 const size=clamp(pixel*(touchRide?11:15)/24,1,2.35);
 const bar=scale*s;
 g.save();g.fillStyle='#0d2224cf';g.beginPath();g.roundRect(6,h-51*size,max(bar,72*size)+18,49*size,8);g.fill();
 g.drawImage(scaleLabel(scale),15,h-50*size,88*size,34*size);g.fillStyle='#f8fffc';
 g.fillRect(15,h-13*size,bar,4*size);
 if(publicRoom.active)publicRoom.markers(g,f.xy,4.5*pixel);
 // 箭頭在車頭朝上時保持直立，淡色光束仍提示真實前輪方向。
 g.translate(...f.xy(p));const bearingOnMap=playerBearing(f);g.rotate(bearingOnMap);
 g.save();g.rotate(delta(p.heading+f.yaw-bearingOnMap));
 const beam=g.createLinearGradient(0,-95,0,-6);beam.addColorStop(0,'#ffd97900');beam.addColorStop(1,'#ffcd6ca6');
 g.beginPath();g.moveTo(0,0);g.lineTo(-43,-95);g.lineTo(43,-95);g.fillStyle=beam;g.fill();g.restore();
 const marker=clamp(pixel*.38,1,1.65);
 g.scale(marker,marker);
 g.beginPath();g.moveTo(0,-25);g.lineTo(17,18);g.lineTo(0,11);g.lineTo(-17,18);g.closePath();g.lineJoin='round';
 g.fillStyle='#ff6128';g.strokeStyle='#142120';g.lineWidth=10;g.stroke();
 g.strokeStyle='#fff5dc';g.lineWidth=5;g.stroke();g.fill();g.restore()
}
const atlasState={open:false,wheel:null,x:-150,z:676,zoom:1,unit:1,w:1,h:1,follow:true,full:false,configured:false,pan:null,relief:null,roads:null,lastDraw:-Infinity};
const chartCanvas=$('trailChart');
function topoTile(){
 if(atlasState.relief)return atlasState.relief;
 const w=landWidth/2,h=landDepth/2,c=canvas(w,h),g=c.getContext('2d'),field=g.createImageData(w,h),pixels=field.data;
 // 同一份 20 公尺高程產生分層設色、坡向陰影和十公尺等高線。
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let x=i*2+X0,z=j*2+Z0,y=terrainDatum(x,z),s=terrainDatum(x-2,z-3),k=clamp((y+79)/92);
  let shade=clamp((y-s)*.42,-.55,.55),r=(y+247)/10;
  let contour=(1-smooth(.009,.038,abs(r-round(r))))*smooth(.06,.48,abs(y-s));
  let d=shade*28+contour*15,n=(j*w+i)*4;
  pixels[n]=14+24*k+d;pixels[n+1]=40+38*k+d;pixels[n+2]=43+25*k+d*.83;pixels[n+3]=round(255*smooth(0,52,min(i,j,w-i,h-j)))
 }
 g.putImageData(field,0,0);atlasState.relief=c;return c
}
// 全圖固定比例尺。用林道相對全圖中心的最大半徑，旋轉時所有支線都能留在圖內。
function chartUnits(){
 const a=atlasState;
 a.unit=plan.corridor?max(.003,(min(a.w,a.h)-100)/12500):max(.018,(min(a.w,a.h)-40)/(a.radius*2));
 a.limit=max(26,6/a.unit)
}
function sizeAtlas(){
 const a=atlasState;if(!a.open)return;
 const rect=gameRect(chartCanvas),dpr=min(2,window.devicePixelRatio||1);
 if(a.w!==max(1,rect.width)||a.h!==max(1,rect.height))a.wheel=null;
 a.w=max(1,rect.width);a.h=max(1,rect.height);
 chartCanvas.width=round(a.w*dpr);chartCanvas.height=round(a.h*dpr);
 chartUnits();
 if(!a.configured){a.configured=true;return followAtlas()}
 if(a.route)return fitRoute();
 if(a.full)return fitAtlas();
 a.zoom=clamp(a.zoom,1,a.limit);refreshAtlas()
}
function followAtlas(){
 const a=atlasState;
 if(mapMotion.hold)mapMotion.hold.atlas=null;
 a.wheel=a.pan=null;a.x=p.x;a.z=p.z;a.follow=true;a.route=a.full=false;
 a.zoom=clamp(min(a.w,a.h)/149/a.unit,1.1,a.limit);
 refreshAtlas()
}
function fitAtlas(){
 if(plan.lesson||plan.coastal)return fitRoute();
 const a=atlasState;
 a.zoom=1;a.x=-150;a.z=676;a.wheel=a.pan=null;a.follow=a.route=false;a.full=true;refreshAtlas()
}
// 以當下地圖朝向取路線外框，不改變玩家的北朝上／車頭朝上設定。
function routeBounds(){
 const a=atlasState,f=mapFrame(0,0,0,0,1);
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const point of plan.network||plan.nodes){
  const [x,y]=f.xy(point);
  x0=min(x,x0);x1=max(x,x1);y0=min(y,y0);y1=max(y,y1)
 }
 [a.x,a.z]=f.inverse((x0+x1)/2,(y0+y1)/2);
 const scale=min(max(1,a.w-104)/max(1,x1-x0),max(1,a.h-72)/max(1,y1-y0));
 a.zoom=clamp(scale/a.unit,1,a.limit)
}
function fitRoute(){
 const a=atlasState;
 if(plan.free&&!plan.coastal||!plan.nodes?.length)return;
 a.route=true;a.follow=a.full=false;
 if(mapMotion.hold)mapMotion.hold.atlas=null;
 a.pan=a.wheel=null;routeBounds();refreshAtlas()
}
function atlasFrame(yaw=mapYaw()){
 const a=atlasState;
 return mapFrame(a.w,a.h,a.x,a.z,a.unit*a.zoom,yaw)
}
function atlasOrigin(dx,dy,baseX,baseZ){
 const a=atlasState;
 if(plan.corridor){a.x=baseX+dx;a.z=baseZ+dy;return}
 if(plan.coastal){a.x=clamp(baseX+dx,-4300,-3700);a.z=clamp(baseZ+dy,-341,210);return}
 if(plan.lesson){a.x=clamp(baseX+dx,2890,3660);a.z=clamp(baseZ+dy,-110,510);return}
 a.x=clamp(baseX+dx,min(X0,baseX),max(X0+landWidth,baseX));
 a.z=clamp(baseZ+dy,min(Z0,baseZ),max(Z0+landDepth,baseZ))
}
function worldAvailable(){
 return mode==='atlas'&&plan.free&&!publicRoom.active
}
function zoomAtlas(mult,x=atlasState.w/2,y=atlasState.h/2){
 const a=atlasState,before=a.zoom;a.wheel=a.pan=null;
 if(before<=1&&mult<1&&worldAvailable())return regionalMap.open();
 a.zoom=clamp(before*mult,1,a.limit);
 if(a.zoom===1)return fitAtlas();
 const change=a.zoom/before-1;
 a.full=a.route=false;
 if(a.follow){a.x=p.x;a.z=p.z}
 else atlasOrigin(...atlasFrame().inverse((x-a.w/2)*change,(y-a.h/2)*change),a.x,a.z);
 refreshAtlas()
}
function paintAtlas(index){
 if(!atlasState.open)return;
 const a=atlasState,g=chartCanvas.getContext('2d'),w=a.w,h=a.h;
 const f=atlasFrame(),xy=f.xy,scale=f.s;
 northDial('atlas',f.yaw);
 const inside=(x,y,pad=0)=>x>=pad&&x<=w-pad&&y>=pad&&y<=h-pad;
 g.setTransform(chartCanvas.width/w,0,0,chartCanvas.height/h,0,0);
 g.clearRect(0,0,w,h);
 drawRoads(g,f,false,index);g.lineJoin='round';g.lineCap='round';
 function dot(x,y,r,tint,edge='#092123',lw=2){
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=tint;g.fill();g.strokeStyle=edge;g.lineWidth=lw;g.stroke()
 }
 let blocked=[[0,h-41,104,h],[w-94,h-41,w,h]];
 if(plan.free&&!plan.coastal)blocked.push([w/2-160,0,w/2+160,70]);
 const add=(x,y,u,v)=>blocked.push([x-u,y-v,x+u,y+v]);
 const ok=(x,y,u,v)=>inside(x-u,y-v,4)&&inside(x+u,y+v,4)&&!blocked.some(([l,t,r,b])=>x+u>l&&x-u<r&&y+v>t&&y-v<b);
 let [px,py]=xy(p);add(px,py,18,18);
 const next=plan.targets[index];
 for(let [i,q] of plan.targets.entries()){
  if(i===plan.targets.length-1&&i!==index)continue;
  let [x,y]=xy(q);if(!inside(x,y))continue;
  let active=i===index;
  if(active)dot(x,y,13,'#ffc55538','#ffcd76a8',1.2);
  dot(x,y,active?7:4.2,active?'#ffbf42':i<index?'#257568':'#f6f6dd',i<index?'#89e7bf':'#102323',active?2:1.6);
  add(x,y,6,6)
 }
 let startCard;
 const startPin=plan.coastal?plan.spawn:plan.lesson?plan.nodes[0]:at(launchS),endPin=plan.lesson?plan.nodes.at(-1):at(finish);
 const [startX,startY]=xy(startPin),[endX,endY]=xy(endPin);
 const flagSide=endX>=startX?1:-1;
 for(let flag of (plan.free?[false]:[false,true])){
  let [x,y]=xy(flag?endPin:startPin);
  if(!inside(x,y))continue;
  let dir=flag?flagSide:-flagSide,dx=dir*46,dy=y<48?34:y>h-48?-35:y>=py?35:-35;
  let tx=clamp(x+dx,32,w-32),ty=clamp(y+dy,17,h-17);
  if(ty>h-47&&(tx>w-121||tx<118))ty=h-55;
  if(abs(tx-px)<40&&abs(ty-py)<23)ty=clamp(py+(py>h*.5?-37:37),16,h-16);
  if(flag&&startCard&&abs(tx-startCard[0])<61&&abs(ty-startCard[1])<29)ty=clamp(startCard[1]+(startCard[1]<h*.5?34:-34),17,h-17);
  if(!flag)startCard=[tx,ty];
  trailPin(g,x,y,tx,ty,flag,.98);add(tx,ty,28,13)
 }
 const items=plan.coastal?plan.spots.map(q=>[q.s,q.name,1]):plan.lesson?lessonLandmarks:[[marks[14],'右線 XC-1',-1],[marks[31],'右線 XC-2',1],[span(1,.64),'竹林坡',-1],
  [marks[41],'萊爾富下坡',1],[marks[59],'萊爾富上坡',-1],[span(2,.55),'東側溪谷',-1],
  [span(3,.44),'鬼爪坡',-1],[span(4,.53),'逃生坡',1],[marks[83],'電塔林徑',1],[span(5,.54),'西稜',1],
  [marks[66],'溫室草徑',-1],[marks[62],'龜兔坡',1],[pin.low,'谷底',1],[span(10,.48),'右岸',-1],
  [span(9,.4),'下坡右線',-1],[span(11,.29),'下電塔',1],[tracks[11].pins[18],'電塔底',-1],[marks[54],'竹林休息區',1],
  [span(13,.24),'奶瓶下坡',-1],[span(13,.89),'阿華坡',1],[span(14,.68),'鬼爪 XC',1],[pin.east,'主線大電塔',1],
  [span(15,.36),'ADV 電塔',-1],[marks[115]+9,'兒童坡',1],[span(17,.54),'XC 西側線',1],[span(19,.55),'西稜外線',1],[span(20,.46),'山腰聯絡道',-1],[span(21,.59),'南溝折返',1],[span(22,.55),'鬼爪東支',-1],[span(23,.57),'東塔迴圈',1],[span(24,.5),'西稜內彎',1]];
 const stationLabels=new Set();
 function badge(x,y,text,dir,active=false){
  g.font='bold '+(active?14:w<550?12:13)+'px "Microsoft JhengHei",sans-serif';
  let u=g.measureText(text).width/2+7.5;
  for(let [dx,dy] of [[0,dir*(active?39:23)],[u+(active?25:13),0],[-u-13,0],[0,-dir*24],[u+11,dir*21],[-u-11,dir*21]]){
   let X=x+dx,Y=y+dy;if(!ok(X,Y,u+2,13))continue;
   add(X,Y,u+2,13);
   if(active){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle='#ffce75';g.lineWidth=1.5;g.stroke()}
   g.fillStyle=active?'#ffce75':'#0b2224dc';g.beginPath();g.roundRect(X-u,Y-11,u*2,22,5);g.fill();
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=active?'#0b2525':'#f0f6e9';g.fillText(text,X,Y);return true
  }
 }
 if(publicRoom.active)publicRoom.chart(g,xy,w,h,blocked);
 if(next&&(!plan.lesson||index<plan.targets.length-1))badge(...xy(next),plan.lesson?'第 '+pad(index+1)+' 段':'CP '+pad(index+1),1,true);
 if(plan.free&&!plan.coastal&&!publicRoom.active&&journey.east){const [u,v]=xy(journey.east);if(inside(u,v,5))badge(u,v,"往萬華",1)}
 const gate=journey.exitPin();
 if(gate){const [u,v]=xy(gate);if(inside(u,v,5)){dot(u,v,5,'#73ffcb');badge(u,v,gate.label,1)}}
 if(plan.free)for(const q of service.stations(plan)){
  const [x,y]=xy(q);
  if(inside(x,y,5)){
   dot(x,y,5,'#ffce75');if(badge(x,y,'補給 · '+q.name,-1,true))stationLabels.add(q.name)
  }
 }
 for(let [s,name,dir] of items){
  if(stationLabels.has(name))continue;
  let [x,y]=xy(at(s));if(inside(x,y,5)&&(a.zoom>1.36||w>760||!['右岸','谷底'].includes(name)))badge(x,y,name,dir)
 }
  // 以車身航向畫箭頭，不取相機視角或規劃路線。倒退回頭時也指向前輪。
 const onMap=inside(px,py,13);
 if(!onMap){
  let dx=px-w*.5,dy=py-h*.5,ratio=min((w*.5-17)/max(.001,abs(dx)),(h*.5-17)/max(.001,abs(dy)));
  px=w*.5+dx*ratio;py=h*.5+dy*ratio;
  g.save();g.translate(px,py);g.rotate(atan2(dy,dx));g.fillStyle='#ff984b';g.beginPath();
  g.moveTo(16,-5);g.lineTo(23,0);g.lineTo(16,5);g.closePath();g.fill();g.restore()
 }
 g.save();g.translate(px,py);const bearingOnMap=playerBearing(f);g.rotate(bearingOnMap);
 if(onMap){
  g.save();g.rotate(delta(p.heading+f.yaw-bearingOnMap));
  let beam=g.createLinearGradient(0,-53,0,-7);beam.addColorStop(0,'#ffda7700');beam.addColorStop(1,'#ffcd6cb8');
  g.fillStyle=beam;g.beginPath();g.moveTo(0,0);g.lineTo(-23,-53);g.lineTo(23,-53);g.closePath();g.fill();g.restore()
 }
 dot(0,0,15,'#351f18b5','#ffdbadbc',1.2);
 g.beginPath();g.moveTo(0,-14);g.lineTo(9.3,10.5);g.lineTo(0,6.1);g.lineTo(-9.3,10.5);g.closePath();
 g.strokeStyle='#fff5dc';g.lineWidth=2.6;g.stroke();g.fillStyle='#ff622c';g.fill();g.restore();
 g.textBaseline='middle';
 let metres=[500,250,100,50,25,10,5,2].find(v=>v*scale<min(98,w*.22))||1;
 g.fillStyle='#0d2224c9';g.beginPath();g.roundRect(9,h-34,max(50,metres*scale+17),26,5);g.fill();g.fillStyle='#f5fff5';g.textAlign='left';g.font='bold 11px Arial';g.fillText(metres+' m',17,h-25);g.fillRect(17,h-17,metres*scale,2);
 let bearing=round((p.heading*180/PI%360+360)%360)%360;
 let label=['北','東北','東','東南','南','西南','西','西北'][round(bearing/45)%8]+'  '+String(bearing).padStart(3,'0')+'°';
 g.fillStyle='#0d2224bc';g.beginPath();g.roundRect(w-89,h-34,80,26,5);g.fill();
 g.fillStyle='#f8fffa';g.textAlign='center';g.font='bold 12px "Microsoft JhengHei",sans-serif';g.fillText(label,w-49,h-21)
}
function mapText(id,value){let el=$(id);if(el.textContent!==value)el.textContent=value}
function updateAtlas(time,force=false){
 const a=atlasState;
 if(!a.open)return;
 if(!force&&time-a.lastDraw<1000/60-.5)return;
 const index=guideIndex();
 if(a.wheel){
  const first=a.zoom===1||a.zoom===a.limit;
  a.zoom=stepMapWheel(a,atlasFrame(),time,a.zoom);
  if(first||!a.wheel)atlasButtons()
 }else if(!force&&a.drawn===trip.version&&a.heading===p.heading&&a.check===index&&a.yaw===mapYaw()&&a.lead===mapLead()&&a.blend===mapMotion.hold?.k){
  if(!publicRoom.active||a.network===publicRoom.version||time-a.lastDraw<90)return
 }
 if(a.route&&a.yaw!==mapYaw())routeBounds();
 a.network=publicRoom.version;a.lastDraw=time;a.drawn=trip.version;a.heading=p.heading;a.check=index;a.yaw=mapYaw();
 const endHold=a.blend!=null&&!mapMotion.hold;
 a.blend=mapMotion.hold?.k;a.lead=mapLead();
 if(a.follow&&(headUp||mapMotion.turn||mapMotion.hold?.atlas||endHold)){
  [a.x,a.z]=followMapCenter(a.h,a.unit*a.zoom,mapMotion.hold?.atlas)
 }else if(a.follow){
  // 在視窗中央保留一些移動距離，轉向時地圖不會忽左忽右。
  let radius=1/(a.unit*a.zoom);
  a.x=clamp(a.x,p.x-a.w*.115*radius,p.x+a.w*.115*radius);
  a.z=clamp(a.z,p.z-a.h*.115*radius,p.z+a.h*.115*radius)
 }
 const cp=plan.targets[index];
 mapText('mapDistance','已騎 '+round(trip.metres)+' m');
 if(plan.lesson){
  const back=p.nav?.rejoin;
  mapText('mapTarget',cp?pad(index+1)+' / '+pad(plan.targets.length)+'　'+lessonRemaining(cp)+' m':'教學完成');
  mapText('mapPace',!cp?'':back?'接回'+back.target:pastLogs()?'定點煞停':lessonNames[index])
 }else{
  const sector=p.distance<=width(p.s)?sectionAt(p.s):null;
  mapText('mapPace',sector?sector.name+' · 模擬 '+trailPace(sector,b,wx):'');
  mapText('mapTarget',cp?'CP '+pad(check+1)+'　'+round(hypot(p.x-cp.x,p.z-cp.z))+' m':fieldName(p.s))
 }
 paintAtlas(index)
}
function atlasButtons(){
 const a=atlasState;
 $('mapIn').disabled=a.zoom>=a.limit;$('mapOut').disabled=a.zoom<=1&&!worldAvailable();
 $('mapOut').title=a.zoom<=1&&worldAvailable()?'全區路網':'縮小地圖';
 $('mapRoute').setAttribute('aria-pressed',!!a.route);
 $('mapHere').setAttribute('aria-pressed',a.follow);$('mapFit').setAttribute('aria-pressed',a.full)
}
function refreshAtlas(){
 atlasButtons();updateAtlas(performance.now(),true)
}
function openAtlas(){
 if(mode!=='ride'||!$('modal').hidden||atlasState.open)return;
 clearKeys();mode='atlas';soundSet();
 // 上次雙指平移、全圖或本路線的視窗只保留到關閉，不蓋掉手機的跟車預設。
 if(touchRide)atlasState.configured=false;
 atlasState.open=true;$('atlas').hidden=false;$('atlas').showModal();$('mapbox').hidden=true;
 $('miniOpen').setAttribute('aria-expanded','true');$('atlas').classList.toggle('roaming',!!plan.free);
 $('mapRoute').hidden=!!plan.free||!plan.nodes?.length;
 $('mapTitle').textContent=plan.city?'大台北・桃園':plan.short+'　'+kmText(plan);
 $('mapSupply').hidden=!plan.free;atlasState.supply=0;
 journey.menu();sizeAtlas();if(worldAvailable())regionalMap.open()
}
function closeAtlas(){
 if(!atlasState.open)return;
 atlasState.open=false;atlasState.wheel=atlasState.pan=null;
 $('mapbox').hidden=false;$('atlas').close();$('atlas').hidden=true;$('miniOpen').setAttribute('aria-expanded','false');hudTimer=0;
 if(mode==='atlas'){
  clearKeys();mode='ride';last=performance.now();soundSet();updateMini(last,true)
 }
}
$('atlas').oncancel=e=>{e.preventDefault();closeAtlas()};
$('atlasExit').onclick=closeAtlas;
$('mapSupply').onclick=()=>{
 const a=atlasState,spots=service.stations(plan);
 if(!spots.length)return;
 const q=spots[a.supply++%spots.length];
 a.pan=a.wheel=null;a.follow=a.route=a.full=false;
 a.x=q.x;a.z=q.z;a.zoom=clamp(min(a.w,a.h)/160/a.unit,1,a.limit);
 refreshAtlas()
};
// 小地圖跟著車身，不平移。雙指只改比例，兩指都離開後才接受下一次點按。
const miniOpen=$('miniOpen');
if(touchRide){
 const fingers=new Map();
 let pinched=false,start;
 miniOpen.addEventListener('pointerdown',e=>{
  if(!fingers.size)pinched=false;
  if(ridePad.folded||e.pointerType!=='touch'||fingers.size>=2)return;
  miniOpen.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,pointerUV(e,miniOpen));
  if(fingers.size===2){
   pinched=true;
   start={gap:pairTouch(fingers).gap,zoom:miniState.zoom}
  }
 });
 miniOpen.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,pointerUV(e,miniOpen));
  if(fingers.size!==2)return;
  miniState.zoom=clamp(start.zoom*pairTouch(fingers).gap/start.gap,.45,3.5);
  miniState.version=-1
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  miniOpen.addEventListener(type,e=>fingers.delete(e.pointerId))
 }
 window.addEventListener('blur',()=>fingers.clear());
 miniOpen.addEventListener('click',e=>{
  // 另一根手指放開時，觸控按鍵可能也會送出一次 click。
  if(pinched&&(e.detail||fingers.size))e.stopImmediatePropagation()
 },true)
}
miniOpen.onclick=openAtlas;
$('mapRoute').onclick=fitRoute;
$('mapFit').onclick=()=>worldAvailable()?regionalMap.open():fitAtlas();
$('mapHere').onclick=followAtlas;
$('mapIn').onclick=()=>zoomAtlas(1.52);$('mapOut').onclick=()=>zoomAtlas(1/1.52);
chartCanvas.addEventListener('wheel',e=>{
 e.preventDefault();
 const a=atlasState;
 if(!a.open||a.pan)return;
 if(e.deltaY>0&&a.zoom<=1&&worldAvailable())return regionalMap.open();
 // 跟拖曳一樣進入手動檢視，避免自動跟隨把游標下的目標拉回車身。
 if(beginMapWheel(a,atlasFrame(a.yaw),chartCanvas,e,a.zoom,1,a.limit)){
  a.route=a.follow=a.full=false;
  if(mapMotion.hold)mapMotion.hold.atlas=null;
  atlasButtons()
 }
},{passive:false});
// 選路、騎乘與飛行地圖都用畫面轉向後的 CSS 像素，不受裝置像素比影響。
function pointerUV(e,node){let rect=gameRect(node);return {x:gameX(e)-rect.left,y:gameY(e)-rect.top}}
function pairTouch(list){
 const [a,b]=list.values();if(!b)return null;
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:max(1,hypot(b.x-a.x,b.y-a.y))}
}
// 以兩指中心下方的地點為錨點。每次加指或收指都從當下的畫面重新取樣。
function bindChartGestures(canvas,view,frame,limits,apply){
 function point(pan){return pairTouch(pan.points)||pan.points.values().next().value}
 function anchor(pan){
  const q=point(pan),f=frame();
  const [dx,dz]=f.inverse(q.x-f.w/2,q.y-f.h/2);
  pan.origin=q;pan.x=f.x+dx;pan.z=f.z+dz;pan.zoom=view.zoom;pan.moved=false
 }
 function flush(pan){
  if(!pan.pending||pan!==view.pan)return;
  pan.pending=false;
  const q=point(pan),start=pan.origin;
  if(!q.gap&&!pan.moved&&hypot(q.x-start.x,q.y-start.y)<3)return;
  pan.moved=true;
  if(view===atlasState&&q.gap&&pan.zoom*q.gap/start.gap<.66&&worldAvailable()){
   view.pan=null;regionalMap.open();return
  }
  const f=frame(),zoom=q.gap?clamp(pan.zoom*q.gap/start.gap,...limits()):pan.zoom;
  const [dx,dz]=f.inverse(q.x-f.w/2,q.y-f.h/2),ratio=view.zoom/zoom;
  apply(zoom,pan.x-dx*ratio,pan.z-dz*ratio)
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||view.pan?.points.size>=2)return;
  const pan=view.pan??={points:new Map()};
  flush(pan);
  view.wheel=null;
  canvas.setPointerCapture(e.pointerId);
  pan.points.set(e.pointerId,pointerUV(e,canvas));
  anchor(pan)
 };
 canvas.onpointermove=e=>{
  const pan=view.pan;
  if(!pan?.points.has(e.pointerId))return;
  pan.points.set(e.pointerId,pointerUV(e,canvas));
  // 同一畫格的兩個 pointermove 合併重畫，避免中間位置造成抖動。
  if(!pan.pending){pan.pending=true;requestAnimationFrame(()=>flush(pan))}
 };
 function release(e){
  const pan=view.pan;
  if(!pan?.points.has(e.pointerId))return;
  flush(pan);
  pan.points.delete(e.pointerId);
  if(pan.points.size)anchor(pan);else view.pan=null
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
 const cancel=()=>{view.pan=null};
 window.addEventListener('blur',cancel);
 window.addEventListener('resize',cancel)
}
bindChartGestures(chartCanvas,atlasState,atlasFrame,()=>[1,atlasState.limit],(zoom,x,z)=>{
 const a=atlasState;
 a.route=a.follow=a.full=false;
 if(mapMotion.hold)mapMotion.hold.atlas=null;
 a.zoom=zoom;atlasOrigin(x-a.x,z-a.z,a.x,a.z);refreshAtlas()
});
window.addEventListener('resize',sizeAtlas);
