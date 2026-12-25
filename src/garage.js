// 車庫背景使用手繪幾何形狀與固定種子，所有圖像在本機生成。
function backdrop(w,h){
 let old=seed;seed=9224;
 let can=$('back'),r=min(devicePixelRatio,2);can.width=innerWidth*r;can.height=innerHeight*r;
 let g=can.getContext('2d');g.scale(r,r);
 let W=innerWidth,H=h,Y=H*.695;
 function poly(c,...a){g.fillStyle=c;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()}
 function line(c,k,...a){g.strokeStyle=c;g.lineWidth=k;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()}
 function grad(y,b,...colors){let t=g.createLinearGradient(0,y,0,b);colors.forEach((s,i)=>t.addColorStop(i/(colors.length-1),s));return t}
 g.fillStyle=grad(0,Y,'#94c7cc','#ffe7bc','#ffe1a5');g.fillRect(0,0,W,innerHeight);
 const sunX=w*.706,sunY=H*.314;
 let glow=g.createRadialGradient(sunX,sunY,1,sunX,sunY,.42*H);glow.addColorStop(0,'#fffaca');glow.addColorStop(1,'#fff1b100');
 g.fillStyle=glow;g.fillRect(0,0,W,H);
 g.fillStyle='#fffbd9';g.beginPath();g.arc(sunX,sunY,.109*H,0,TAU);g.fill();
 for(let i=0;i<30;i++){
  let x=range(0,W),y=range(.12,.43)*H,l=range(30,180);
  poly('#fff9dd68',x-l,y,x-.14*l,y-3,x+.36*l,y-7,x+l,y-8,x+.77*l,y-3,x+1.32*l,y-1,x+.4*l,y+2)
 }
 for(let i=0;i<6;i++){let x=range(.47,.624)*w,y=range(.12,.207)*H,k=range(4,10);line('#435752',1.3,x-k,y-2,x-k*.4,y-1,x,y+2,x+k*.6,y-3,x+k,y-3)}
 function ridge(y,amp,base,shade,freq,trees,phase){
  let points=[],last;
  for(let x=-80;x<=W+90;x+=range(21,63)){
   let u=x/W*freq+phase,v=y+amp*(.58*sin(u)+.34*sin(u*2.4)+range(-.25,.25));
   if(last){
    let [a,b]=last;
    poly(base,a-1,b,x+1,v,x+1,Y+60,a-1,Y+60);
    poly(shade,a,b,x,v,x+range(-110,85),v+range(33,149));
    if(trees)for(let j=0;j<12;j++){
     let t=rand(),X=mix(a,x,t),B=mix(b,v,t),k=range(.3,1.25)*trees;
     poly(base,X-k,B+4,X-k*.7,B-k*.82,X+.3*k,B-k,X+k,B,X+k*.5,B+4)
    }
   }
   last=[x,v];points.push(x,v)
  }
 }
 ridge(.406*H,.093*H,'#b2bba6','#9aaf9e',12,0,3);
 ridge(.48*H,.086*H,'#829e90','#738f86',13,3,4.5);
 g.fillStyle=grad(.34*H,Y,'#ffe1ad00','#ffdfb7cc');g.fillRect(0,.34*H,W,.355*H);
 ridge(.56*H,.103*H,'#56776d','#47695f',9,7,4.8);
 // 草地紅白輸電塔
 function tower(x,b,h){
  let wire='#594d43a6',a=h*.102;
  for(let level of [.7,.85,.99]){
   let y=b-level*h;
   for(let s of [-1,1]){
    let sx=x+s*a*1.59;
    g.strokeStyle=wire;g.lineWidth=.93;g.beginPath();g.moveTo(sx,y+6);
    g.quadraticCurveTo(x+W*.29,y+h*.36,W+100,y-h*.42);g.stroke();
    line('#94594b',2,x,y-.043*h,sx,y,x,y);line(wire,2,sx,y,sx,y+7)
   }
  }
  for(let j=0;j<10;j++){
   let t=j/10,n=t+.1,k=b-t*h,b1=b-n*h,p=a*(.27+.8*(1-t)**2),q=a*(.27+.8*(1-n)**2),c=(j===4||j===5||j===8)?'#ebd6ad':'#9b4c37';
   for(let s of [-1,1]){line(c,2.3,x+s*p,k,x+s*q,b1);line(c,1.35,x+s*p,k,x-s*q,b1,x+s*q,b1)}
  }
 }
 tower(w*.91,Y,.452*H);
 ridge(.657*H,.092*H,'#355849','#284b43',12,15,5);
 function tree(x,y,h,c1,c2){
  let k=h*.065;
  poly('#373e32',x-k,y,x+k*.66,y,x-k*.15,y-h*.65,x-k*.95,y-h*.78);
  for(let i=0;i<10;i++){
   let dx=range(-.35,.35)*h,dy=range(.58,1)*h,bx=x+dx,by=y-dy,t=range(.1,.24)*h;
   poly('#384538',x,y-h*.25,x-k*.48,y-h*.46,bx,by);
   poly(pick([c1,c2]),bx-t,by,bx-t*.64,by-t*.66,bx,by-t*.81,bx+t,by-t*.37,bx+t*.92,by+t*.24,bx,by+t*.44);
   poly(c2,bx-t,by,bx-t*.64,by-t*.66,bx+.4*t,by-.45*t,bx+t*.92,by+t*.24,bx,by+t*.44)
  }
 }
 tree(-.038*w,Y,.317*H,'#354f38','#213e34');
 tree(.035*w,Y,.283*H,'#527042','#334c33');tree(w*1.03,Y,.37*H,'#527042','#244635');
 for(let j=0;j<440;j++){
  let x=rand()*W,y=Y+range(0,13),k=range(4,36);
  poly(pick(['#797e36','#a1a547','#5a702e','#354d2e']),x-6,y,x+range(-27,27),y-k,x+5,y)
 }
 g.fillStyle=grad(Y,H,'#cc965f','#e8b577','#a7734b');g.fillRect(0,Y,W,innerHeight-Y);
 for(let j=0;j<450;j++){
  let x=rand()*W,y=range(Y,H),k=range(9,180),a=range(3,30);
  poly(pick(['#a6572a22','#fff0b925','#67271813']),x,y,x+k,y-a*.34,x-k*.38,y+a*.4)
 }
 for(let j=0;j<2000;j++){
  let x=rand()*W,y=range(Y,H),k=range(1,6);poly(pick(['#54291759','#ffe5a99a']),x,y,x+k,y-1,x+2*k,y+range(0,3))
 }
 for(let i=0;i<130;i++){
  let side=rand()<.45?-1:1,x=side<0?range(-.05,.128)*w:range(.882,1.14)*w,y=range(Y,H),k=range(3,24);
  if((side<0?x:w-x)/w<((y-Y)/H)*.38){
   poly('#47342855',x-k*2,y,x+k*.6,y-k*.4,x+k,y,x-k,y+3);
   poly('#66513f',x-k,y,x-k*.3,y-k*.45,x+k*.7,y-k*.33,x+k,y,x,y+.15*k);
   poly('#a4835b',x-k,y,x-k*.3,y-k*.45,x+k*.7,y-k*.33,x,y-.13*k);
   for(let j=0;j<5;j++)poly(pick(['#4a572c','#37472b','#717535']),x-2,y,x+range(-24,24),y-range(4,44),x+5,y)
  }
 }
 // 角落葉片與透光邊緣
 for(let k=0;k<3;k++){
  let a=W-range(-10,41),y=range(-61,-28);
  for(let j=0;j<13;j++){let x=a-range(0,130),b=y+range(3,75);poly('#1a372cc0',a,y,x,b,x+16,b-18)}
 }
 seed=old
}
let gShadow=group(garage);
shadow(gShadow,-.09,.07,1.08,2.8,.66);shadow(gShadow,-.35,.12,.95,2.5,.33);
let contact=[-1,1].map(s=>shadow(gShadow,0,.73*s,.34,.68,.98));
// Preview images are captured from the original garage camera.
function thumbnails(){
 const list=$('list');
 list.style.setProperty('--bike-count',bikes.length);
 bikes.forEach((spec,i)=>{
  const el=document.createElement('button');el.className='choice';
  el.innerHTML='<img draggable="false" alt="" decoding="async" src="previews/'+i+'.webp"><small>'+spec.make.toUpperCase()+'</small><b>'+(i===12?'390 ADV':i===18?'300 SE':spec.name)+'</b>';
  if(i>=16)el.title=spec.make+' '+spec.edition;
  if(i===12)el.title='KTM 390 Adventure SW · 2024';
  el.onclick=()=>bikeSwitch.request(i);
  el.onpointerenter=el.onfocus=()=>bikeSwitch.hover(i);
  el.onpointerleave=el.onblur=()=>bikeSwitch.hover(null);
  list.append(el)
 });
}
// 半成品留在自己的組裝流程。車模完成後才一起切換顯示、儀表和聲音。
const bikeJobs=new Map(),flatPaint=new WeakMap(),whiteVertices=new WeakSet();
// GS 等車款有不能併入車架的活動零件。給原本純色的網格白色頂點，
// 材質的原色與高光不變，又能共用已編譯的車架著色器。
function shareBikeShader(o){
 const mat=o.material;
 if(!o.isMesh||o.isInstancedMesh||!mat.isMeshPhongMaterial||!mat.flatShading||
    mat.vertexColors||mat.transparent||mat.map)return;
 const g=o.geometry;
 if(g.attributes.color&&!whiteVertices.has(g))return;
 if(!g.attributes.color){
  const white=new Uint8Array(g.attributes.position.count*3).fill(255);
  g.setAttribute('color',new T.BufferAttribute(white,3,true));whiteVertices.add(g)
 }
 if(!flatPaint.has(mat)){
  const paint=mat.clone();paint.vertexColors=true;flatPaint.set(mat,paint)
 }
 o.material=flatPaint.get(mat)
}
function* buildGarageBike(i){
 const m=yield* assembleBike(i);
 if(i!==0)m.root.traverse(shareBikeShader);
 yield;
 makeRider(m,i);yield;
 paintMud(m,i);
 m.rider.torso.visible=m.rider.limbs.visible=false;
 // 首台車沿用原本的繪製順序，後續車款分批完成可見貼圖上傳和包圍球計算。
 if(i!==0){
  const textures=new Set(),geometry=new Set();
  m.root.traverseVisible(o=>{
   if(o.isMesh&&!o.isInstancedMesh&&o.geometry&&!o.geometry.boundingSphere)geometry.add(o.geometry);
   const t=o.material?.map;
   if(t?.isCanvasTexture)textures.add(t)
  });
  yield;
  for(const g of geometry){
   g.computeBoundingSphere();
   if(g.attributes.position.count>4096)yield
  }
  yield;
  for(const t of textures){renderer.initTexture(t);yield}
 }
 bikeJobs.delete(i);
 return models[i]=m
}
function bikeJob(i){
 if(!bikeJobs.has(i))bikeJobs.set(i,buildGarageBike(i));
 return bikeJobs.get(i)
}
function garageBike(i){
 return models[i]||finishAssembly(bikeJob(i))
}
const bikeSwitch=(()=>{
 let pending=null,hover=null,direction=1,posting=false,idling=false;
 // 記憶體較小的裝置只預備前後各兩台，玩家指定的車款一律優先。
 const reach=navigator.deviceMemory<=4?2:Math.floor(bikes.length/2);
 const wrap=i=>(i+bikes.length)%bikes.length;
 function clear(){
  if(pending===null)return;
  $('list').children[pending].removeAttribute('aria-busy');
  pending=null
 }
 // 每段以一個完整零件為單位。回到事件迴圈讓瀏覽器處理輸入及繪圖。
 function work(i,budget){
  const job=bikeJob(i),until=performance.now()+budget;
  do{
   if(job.next().done)return true;
  }while(performance.now()<until);
  return false
 }
 // 每次只排一份工作。交回瀏覽器安排輸入與繪圖，連按時只繼續組裝最新目標。
 function post(){
  if(posting)return;
  posting=true;
  if(window.scheduler?.postTask)window.scheduler.postTask(advance);
  else setTimeout(advance,0)
 }
 function advance(){
  posting=false;
  if(pending===null)return;
  if(mode!=='garage'||washBay.active){clear();return}
  if(models[pending]||work(pending,8))choose(pending);
  else post()
 }
 function request(i){
  if(mode!=='garage'||washBay.active)return;
  i=wrap(i);
  if(pending===i)return;
  clear();
  if(i===selected)return;
  if(models[i]){choose(i);return}
  stopHornDemo();
  pending=i;
  $('list').children[i].setAttribute('aria-busy','true');
  post()
 }
 function step(dir){
  direction=dir;
  request((pending??selected)+dir)
 }
 // 點選車款後若立刻起跑、開規格或試聽，沿用同一份進度，確保操作的是選定車款。
 function commit(){
  if(pending!==null)choose(pending)
 }
 $('menu').addEventListener('click',e=>{
  if(pending!==null&&!$('rack').contains(e.target)&&e.target.closest('button'))commit()
 },true);
 function readyForIdle(){
  return pending===null&&mode==='garage'&&!document.hidden&&!washBay.active&&mouse===null&&
   !tour&&testTime<0&&$('modal').hidden&&(!audio||muted||engineNode)
 }
 function next(){
  if(hover!==null&&!models[hover])return hover;
  for(let j=1;j<=reach;j++){
   const forward=wrap(selected+direction*j),reverse=wrap(selected-direction*j);
   if(!models[forward])return forward;
   if(!models[reverse])return reverse
  }
 }
 function idle(deadline){
  idling=false;
  if(!readyForIdle())return;
  const budget=deadline?Math.min(4,deadline.timeRemaining()-1):3;
  if(budget<1)return;
  const i=next();
  if(i!==undefined)work(i,budget)
 }
 function warm(){
  if(idling||!readyForIdle()||next()===undefined)return;
  idling=true;
  if(window.requestIdleCallback)requestIdleCallback(idle);
  else setTimeout(idle,16)
 }
 return {request,step,clear,commit,warm,hover:i=>{hover=i},get busy(){return pending!==null}}
})();
let cockpitView=false,inspectZoom=1;
const benchView=new T.PerspectiveCamera(40,1,.02,12);
function inspectBars(){
 endWash();
 cockpitView=!cockpitView;lastChoice=-1;spin=0;mouse=null;
 $('cockpit').textContent=cockpitView?'看全車':'看座艙';
 $('cockpit').setAttribute('aria-pressed',String(cockpitView));
 $('menu').classList.toggle('inSeat',cockpitView);
 $('cockpit').title=(cockpitView?'返回整車預覽':'查看車把與儀表')+'（V）';
}
$('cockpit').onclick=inspectBars;
function benchMeter(m,rpm=b.idle,gear='N',km=0,gas=0,cut=false){
 const d=m.instruments,showing=tour?.type==='lights';
 dialFace(d,{rpm,gear,km,distance:0,seconds:0,night:!!wx.night,light:showing?m.headGlare.visible:beamOn,cut,stand:m.pedals.stand.body?.rotation.x>-.85,signal:m.tail.active||0});
 moveControls(m,showing&&m.tail.level===2?1:0,cut?1:0,gas,1);
}
function showBars(W,H){
 const m=models[selected],rec=barLayout[selected],c=benchView;
 let scale=inspectZoom*min(previewW*(selected===5||selected===12?.485:.541),previewH*.79);
 const sight=riderSight[bikes[selected].code];
 if(sight)scale*=selected===14?.958:selected===15?1.1:1.005;
 let el=sight?.studio??.813,eye=rec[10]*.001,dist=rec[11]*.001;
 c.position.set(0,m.steer.position.y+eye,m.steer.position.z+dist);
 c.rotation.set(-el,0,0);
 c.fov=360/PI*Math.atan(H/(scale*2));c.aspect=W/H;
 c.setViewOffset(W,H,W*.5-previewX,H*.5-previewY-26,W,H);
 gShadow.visible=false;applyCoat(m,coats[selected]);renderer.render(garage,c);gShadow.visible=true
}
function motorLabel(){
 const type=selected===5?'水平對臥雙缸':selected===2?'二行程單缸':selected===4?'氣冷單缸':b.family;
 $('motorType').textContent=type+'　/　'+b.count+' 速'
}
function choose(i){
 if(mode!=='garage')return;
 bikeSwitch.clear();
 if(startPreview)stopListening();
 stopHornDemo();
 endWash();
 const old=models[selected];if(old){resetHardware(old);old.root.removeFromParent()}
 selected=(i+bikes.length)%bikes.length;b=bikes[selected];labelHorn();const m=garageBike(selected);
 m.root.visible=true;m.root.position.set(0,0,0);m.root.rotation.set(0,0,0);
 if(mirrorOwner===m.instruments)mirrorOwner=null;setGlass(m.instruments,false);inspectZoom=1;
 resetHardware(m);pose(m,0,0,0,0,0,0,0);benchMeter(m);
 garage.add(m.root);
 for(let [j,btn]of Array.from($('list').children).entries()){btn.classList.toggle('selected',j===selected);btn.setAttribute('aria-pressed',selected===j)}
 $('category').textContent=b.tag;$('counter').innerHTML=pad(selected+1)+' <span style="opacity:.48">/ '+bikes.length+'</span>';
 $('maker').innerHTML=b.make.toUpperCase()+'<span id="paint">'+b.paint.map(c=>'<i style="background:#'+C(c).getHexString()+'"></i>').join('')+'</span>';
 $('model').classList.toggle('long',b.name.length>9);$('model').classList.toggle('adv',selected===12||selected===18);
 motorLabel()
 const rack=$('list'),card=rack.children[selected];
 rack.scrollLeft+=card.getBoundingClientRect().left-rack.getBoundingClientRect().left-(rack.clientWidth-card.offsetWidth)/2;
 $('model').textContent=b.name;$('desc').textContent=b.desc;
 $('stats').innerHTML=b.stat.map((v,j)=>'<div class="stat"><span>'+['馬力','扭力','車重','避震','操控'][j]+'</span><div class="bar"><i style="width:'+(j===2?v/2.6:v)+'%"></i></div><b>'+v+(j===2?'<small> kg</small>':'')+'</b></div>').join('');
 azimuth=-2.102;spin=0;focusZoom=1;studioElevation=.179;
 if(tour)startTour(tour.type);
 else if(testTime>=0)startListening(listenFrom);
 syncGarageIdle()
}
let studioElevation=.179,dragY=0,focusZoom=1,previewW,previewH,previewX,previewY,pixel;
function resize(){
 if(washBay.active)lastChoice=-1;
 let W=innerWidth,H=innerHeight;
 let drag=$('drag').getBoundingClientRect();
 if(mode==='garage'){
  previewW=drag.width;previewH=drag.height;
  previewX=previewW*.504;previewY=previewH*.523;
  backdrop(previewW,previewH)
 }
 pixel=min(devicePixelRatio,1.7,sqrt(2450000/(W*H)));
 const riding=mode==='ride'||mode==='atlas'||mode==='pause'||mode==='loading'||mode==='countdown'||mode==='fly';
 const dpr=pixel*(riding?quality.scale:1);
 if(renderer.getPixelRatio()!==dpr||renderer.domElement.width!==floor(W*dpr)||renderer.domElement.height!==floor(H*dpr)){
  renderer.setDrawingBufferSize(W,H,dpr)
 }
 setRideViewport(riding);
 camera.aspect=W/H;camera.updateProjectionMatrix()
}
function displayGarage(dt){
 $('menu').classList.toggle('detail',!washBay.active&&focusZoom>1.45);
 if(!mouse){azimuth+=spin*dt;spin*=exp(-dt*4)}
 let W=innerWidth,H=innerHeight;
 plume.cloud.visible=plume.wand.visible=false;
 if(startPreview)drawStarterDemo(models[selected]);
 if(cockpitView){showBars(W,H);return}
 const bike=models[selected];
 contact[0].position.z=bike.front.position.z;contact[1].position.z=bike.back.position.z;
 let scale=focusZoom*min(previewW*.369,previewH*.406),dist=H/(2*Math.tan(studio.fov*PI/360)*scale);
 if(washBay.active){
  // 保留車庫的取景比例，縮短觀察距離，沿固定半徑繞行，讓近處格柵與遠牆呈現視差。
  dist=3.55;
  studio.fov=2*Math.atan(H/(2*dist*scale))*180/PI
 }
 studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX,H*.5-previewY,W,H);
 // 固定在兩輪之間的車身中心。滾輪只改變距離，拖曳只改變方位角。
 const el=studioElevation,centerY=.65+washBay.lift,radius=dist*cos(el);
 studio.position.set(-sin(azimuth)*radius,centerY+dist*sin(el),cos(azimuth)*radius);
 studio.lookAt(0,centerY,0);
 if(washBay.active)washBay.frame(studio);
 plume.draw(bike);applyCoat(bike,washBay.active?washBay.initial:coats[selected]);renderer.render(garage,studio);
 if(washBay.active)washBay.positionCare(studio)
}
$('drag').addEventListener('wheel',e=>{
 if(mode!=='garage'||!$('modal').hidden)return;
 if(washBay.active)return washBay.wheel(e);
 e.preventDefault();if(cockpitView){inspectZoom=clamp(inspectZoom*exp(-.00112*clamp(e.deltaY,-380,380)),.9,2.35);lastChoice=-1;return}focusZoom=clamp(focusZoom*exp(-.00112*clamp(e.deltaY,-380,380)),1,2.74);lastChoice=-1;spin=0
},{passive:false});
$('drag').onpointerdown=e=>{if(washBay.active)return washBay.down(e);if(cockpitView)return;mouse=e.clientX;dragY=e.clientY;spin=0;e.target.setPointerCapture(e.pointerId)};
$('drag').onpointermove=e=>{if(washBay.active)return washBay.aim(e);if(mouse!==null){let a=(e.clientX-mouse)*.011;azimuth+=a;studioElevation=clamp(studioElevation+(e.clientY-dragY)*.006,-.085,.97);dragY=e.clientY;lastChoice=-1;spin=clamp(a*35,-3.8,3.8);mouse=e.clientX}};
$('drag').onlostpointercapture=$('drag').onpointercancel=$('drag').onpointerup=e=>{mouse=null;if(washBay.active)washBay.release(e)};
$('prev').onclick=()=>bikeSwitch.step(-1);$('next').onclick=()=>bikeSwitch.step(1);
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};
window.addEventListener('resize',resize);
