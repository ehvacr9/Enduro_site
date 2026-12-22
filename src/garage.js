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
  el.innerHTML='<img draggable="false" alt="" decoding="async" src="previews/'+i+'.webp"><small>'+spec.make.toUpperCase()+'</small><b>'+(i===12?'390 ADV':spec.name)+'</b>';
  if(i===12)el.title='KTM 390 Adventure SW · 2024';
  el.onclick=()=>choose(i);list.append(el)
 });
}
function garageBike(i){
 if(models[i])return models[i];
 const m=makeBike(i);
 makeRider(m,i);paintMud(m,i);
 m.rider.torso.visible=m.rider.limbs.visible=false;
 models[i]=m;
 return m
}
let cockpitView=false,inspectZoom=1;
const benchView=new T.PerspectiveCamera(40,1,.02,12);
function inspectBars(){
 if(wheelFocus)focusParts(0);
 cockpitView=!cockpitView;lastChoice=-1;spin=0;mouse=null;inspectZoom=1;
 $('cockpit').textContent=cockpitView?'看全車':'看座艙';
 $('cockpit').setAttribute('aria-pressed',String(cockpitView));
 $('menu').classList.toggle('inSeat',cockpitView);
 $('cockpit').title=(cockpitView?'返回整車預覽':'查看車把與儀表')+'（V）';
}
$('cockpit').onclick=inspectBars;
function benchMeter(m,rpm=0,gear='N',km=0,gas=0,cut=false){
 const d=m.instruments;
 dialFace(d,{rpm,gear,km,distance:0,seconds:0,night:!!wx.night,light:beamOn,cut,stand:m.pedals.stand.body?.rotation.x>-.85,signal:m.tail.active||0});
 moveControls(m,0,cut?1:0,gas,1);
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
 stopHornDemo();
 const old=models[selected];if(old){resetHardware(old);old.root.removeFromParent()}
 selected=(i+bikes.length)%bikes.length;b=bikes[selected];labelHorn();const m=garageBike(selected);
 m.root.position.set(0,0,0);m.root.rotation.set(0,0,0);
 if(mirrorOwner===m.instruments)mirrorOwner=null;setGlass(m.instruments,false);benchMeter(m);inspectZoom=1;
 m.optics.lens.color.set(0xfff3d0);illuminateAft(m.tail,false,false);m.headGlare.visible=m.tailGlare.visible=false;if(m.auxLamp)m.auxLamp.visible=false;
 $('wash').hidden=coats[selected]<.01;
 resetHardware(m);pose(m,0,0,0,0,0,0,0);
 garage.add(m.root);contact.forEach((s,j)=>s.position.z=(j?1:-1)*m.l);
 for(let [j,btn]of Array.from($('list').children).entries()){btn.classList.toggle('selected',j===selected);btn.setAttribute('aria-pressed',selected===j)}
 $('category').textContent=b.tag;$('counter').innerHTML=pad(selected+1)+' <span style="opacity:.48">/ '+bikes.length+'</span>';
 $('maker').innerHTML=b.make.toUpperCase()+'<span id="paint">'+b.paint.map(c=>'<i style="background:#'+C(c).getHexString()+'"></i>').join('')+'</span>';
 $('model').classList.toggle('long',b.name.length>9);$('model').classList.toggle('adv',selected===12);
 motorLabel()
 if(testTime>=0)startListening(listenFrom)
 const rack=$('list'),card=rack.children[selected];
 rack.scrollLeft+=card.getBoundingClientRect().left-rack.getBoundingClientRect().left-(rack.clientWidth-card.offsetWidth)/2;
 $('model').textContent=b.name;$('desc').textContent=b.desc;
 $('stats').innerHTML=b.stat.map((v,j)=>'<div class="stat"><span>'+['馬力','扭力','車重','避震','操控'][j]+'</span><div class="bar"><i style="width:'+(j===2?v/2.6:v)+'%"></i></div><b>'+v+(j===2?'<small> kg</small>':'')+'</b></div>').join('');
 azimuth=-2.102;spin=0;focusZoom=1;studioElevation=.179;
 if(wheelFocus)focusParts(wheelFocus,true)
}
let studioElevation=.179,dragY=0,focusZoom=1,previewW,previewH,previewX,previewY,pixel;
function resize(){
 let W=innerWidth,H=innerHeight;
 let drag=$('drag').getBoundingClientRect();
 if(mode==='garage'){
  previewW=drag.width;previewH=drag.height;
  previewX=previewW*.504;previewY=previewH*.523;
  backdrop(previewW,previewH)
 }
 pixel=min(devicePixelRatio,1.7,sqrt(2450000/(W*H)));
 const riding=mode==='ride'||mode==='pause'||mode==='loading'||mode==='countdown'||mode==='fly';
 const dpr=pixel*(riding?quality.scale:1);
 if(renderer.getPixelRatio()!==dpr||renderer.domElement.width!==floor(W*dpr)||renderer.domElement.height!==floor(H*dpr)){
  renderer.setDrawingBufferSize(W,H,dpr)
 }
 setRideViewport(riding);
 camera.aspect=W/H;camera.updateProjectionMatrix()
}
function displayGarage(dt){
 $('menu').classList.toggle('detail',focusZoom>1.45);
 if(!mouse){azimuth+=spin*dt;spin*=exp(-dt*4)}
 let W=innerWidth,H=innerHeight;
 if(cockpitView){showBars(W,H);return}
 if(wheelFocus){wheelStudio(W,H,dt);return}
 let scale=focusZoom*min(previewW*.369,previewH*.406),dist=H/(2*Math.tan(studio.fov*PI/360)*scale);
 studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX,H*.5-previewY,W,H);
 // 固定在兩輪之間的車身中心。滾輪只改變距離，拖曳只改變方位角。
 const el=studioElevation,centerY=.65,radius=dist*cos(el);
 studio.position.set(-sin(azimuth)*radius,centerY+dist*sin(el),cos(azimuth)*radius);
 studio.lookAt(0,centerY,0);
 applyCoat(models[selected],coats[selected]);renderer.render(garage,studio)
}
$('drag').addEventListener('wheel',e=>{
 if(mode!=='garage'||!$('modal').hidden)return;
 e.preventDefault();if(wheelFocus){wheelZoom=clamp(wheelZoom*exp(-.0012*clamp(e.deltaY,-380,380)),.7,3);spin=0;lastChoice=-1;return}if(cockpitView){inspectZoom=clamp(inspectZoom*exp(-.00112*clamp(e.deltaY,-380,380)),.9,2.35);lastChoice=-1;return}focusZoom=clamp(focusZoom*exp(-.00112*clamp(e.deltaY,-380,380)),1,2.74);lastChoice=-1;spin=0
},{passive:false});
$('drag').onpointerdown=e=>{if(cockpitView)return;mouse=e.clientX;dragY=e.clientY;spin=0;e.target.setPointerCapture(e.pointerId)};
$('drag').onpointermove=e=>{if(mouse!==null){let a=(e.clientX-mouse)*.011;azimuth+=a;studioElevation=clamp(studioElevation+(e.clientY-dragY)*.006,-.085,.97);dragY=e.clientY;lastChoice=-1;spin=clamp(a*35,-3.8,3.8);mouse=e.clientX}};
$('drag').onlostpointercapture=$('drag').onpointercancel=$('drag').onpointerup=()=>mouse=null;
$('prev').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};
window.addEventListener('resize',resize);

// 車庫專用近看模式。平時的滾輪仍鎖定整車幾何中心。
let wheelFocus=0,demoPlaying=true,treadView=false,showInternals=false,demoAngle=0,wheelZoom=1,wholeBikeView;
function focusParts(part,changingBike=false){
 if(part&&cockpitView)inspectBars();
 if(!wheelFocus||changingBike)wholeBikeView=[azimuth,studioElevation,focusZoom];
 spin=0;mouse=null;lastChoice=-1;
 const old=wheelFocus;wheelFocus=part;
 $('menu').classList.toggle('wheelMode',!!part);
 $('wheelBar').hidden=!part||part>=4;
 $('chassisBar').hidden=part<4;$('wheelInfo').hidden=!part;
 resetHardware(models[selected]);
 if(!part){
  treadView=showInternals=false;
  [azimuth,studioElevation,focusZoom]=wholeBikeView;
  pose(models[selected],0,0,0,0,0,0,0);return
 }
 if(!old){demoAngle=0;demoPlaying=true}
 if(!changingBike){showInternals=false;treadView=false}
 if(part>=4){setupHardware(part,changingBike);return}
 wheelZoom=1;azimuth=treadView?(part===1?PI-.28:-.28):part===2&&selected!==5?-1.43:part===1?1.95:1.46;studioElevation=.084;
 wheelCaption()
}
function wheelCaption(){
 const drive=wheelFocus===3,F=wheelFocus===1,k=wheelKit[selected],gs=selected===5;
 const title=drive?(gs?'Paralever　32 : 11':k.chain+' 鏈條　'+k.n+'T / '+k.N+'T'):(F?'前輪　':'後輪　')+(F?k.ft:k.rt);
 const sub=drive?(gs?'萬向接頭・傳動軸・傘齒輪':'後輪一圈　前齒盤 '+(k.N/k.n).toFixed(2)+' 圈'):(F?k.f:k.r)+' 吋輪框　'+(bikes[selected].drum?'機械鼓煞':(gs&&F?'雙碟':'單碟')+' Ø'+(F?k.fd:k.rd)+' mm');
 $('wheelInfo').innerHTML='<b>'+title+'</b>'+sub+'<small>拖曳旋轉　滾輪縮放</small>';
 ['seeFront','seeRear','seeDrive'].forEach((id,j)=>$(id).setAttribute('aria-pressed',j===wheelFocus-1));
 $('stripWheel').textContent=!drive?(treadView?'裝回車身':'看胎面'):showInternals?'裝回車身':gs?'拆外殼':'單看傳動';
 $('stripWheel').setAttribute('aria-pressed',drive?showInternals:treadView);
 $('turnWheel').textContent=demoPlaying?'暫停':'慢轉';lastChoice=-1
}
$('wheelBar').onpointerdown=e=>e.stopPropagation();
$('wheelOpen').onclick=()=>focusParts(1);
['seeFront','seeRear','seeDrive'].forEach((id,j)=>$(id).onclick=()=>focusParts(j+1));
$('exitWheels').onclick=()=>focusParts(0);
$('turnWheel').onclick=()=>{demoPlaying=!demoPlaying;wheelCaption()};
$('stripWheel').onclick=()=>{
 if(wheelFocus===3){showInternals=!showInternals;wheelCaption();return}
 treadView=!treadView;spin=0;
 azimuth=treadView?(wheelFocus===1?PI-.28:-.28):wheelFocus===2&&selected!==5?-1.43:1.95;
 studioElevation=treadView?.23:.084;wheelZoom=treadView?1.24:1;wheelCaption()
};
function wheelStudio(W,H,dt){
 if(wheelFocus>=4){showHardware(W,H,dt);return}
 const m=models[selected],d=m.drive,F=wheelFocus===1,drive=wheelFocus===3,cut=drive&&showInternals;
 if(demoPlaying)demoAngle+=min(dt,.08)*.69;
 pose(m,0,0,0,0,0,0,demoAngle);
 const scale=wheelZoom*min(previewW*(drive?.85:1.05),previewH*(drive?1.1:.987)),
  dist=H/(2*Math.tan(studio.fov*PI/360)*scale),el=studioElevation,radius=dist*cos(el),
  target=F?m.front.position:m.back.position,z=target.z-(drive?.222:0),y=target.y+(drive?.033:0),x=drive?(d.shaft?-.139:-.092):0;
 studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX,H*.5-previewH*(drive?.454:.49),W,H);
 studio.position.set(x-sin(azimuth)*radius,y+dist*sin(el),z+cos(azimuth)*radius);
 studio.lookAt(x,y,z);
 const hidden=[],hide=o=>{if(o&&o.visible){hidden.push(o);o.visible=false}};
 if(treadView){
  const hub=F?m.front:m.back,rim=F?m.fw:m.bw;
  for(let o of m.lean.children)if(o!==hub)hide(o);
  for(let o of hub.children)if(o!==rim)hide(o);
  hide(d.crown)
 }
 if(cut){
  for(let o of m.lean.children)if(o!==m.back&&o!==d.counter&&o!==(d.shaft?m.swing:null)&&!d.pieces?.includes(o))hide(o);
  hide(m.back.userData.caliper);hide(d.cover);
  if(d.shaft)for(let o of m.swing.children)if(o!==d.shaft)hide(o)
 }
 hide(gShadow);
 try{applyCoat(m,cut?0:coats[selected]);renderer.render(garage,studio)}
 finally{for(const o of hidden)o.visible=true}
}


// 車庫的分解展示只切換當幀可見性，使用與騎乘完全相同的懸吊與騎士姿勢解算。
let benchCycle=0,isolated=true,bootsShown=true,frontLamps=false;
const benchControls=['showShock','showShifter','showStopper','showStand','showTail'];
const benchWalk={drop:0,phase:0,look:0};
function resetHardware(m){
 illuminateAft(m.tail,false,false);m.optics.lens.color.set(0xfff3d0);
 m.rider.torso.visible=m.rider.limbs.visible=false;
 setSupport(m.pedals.stand,0);pedalMotion(m,0,0,0)
}
function setupHardware(part,swap){
 const mx=models[selected].pedals.stand.mx;
 if(!swap){benchCycle=0;demoPlaying=true;isolated=true;bootsShown=true}
 $('showStand').textContent=mx?'停車架':'側柱';
 wheelZoom=1;
 if(!swap||!models[selected].tail.kit.kind)frontLamps=false;
 azimuth=[-1.31,1.96,-2,1.27,frontLamps?PI+.36:mx?-1.08:-.54][part-4];studioElevation=[.092,.225,.148,.144,mx?.31:.176][part-4];
 benchControls.forEach((id,j)=>$(id).setAttribute('aria-pressed',j+4===part));
 const name=[rearKits[selected][0],'左腳打檔桿','右腳後煞車',mx?'可拆式停車架':'左側駐車柱',aftKits[selected].title][part-4];
 const msg=[(models[selected].rear.link?'連桿式':'直連式')+'　後輪行程 '+bikes[selected].rTravel+' mm','上勾升檔　下踩退檔',b.drum?'踏板・拉桿・鼓煞凸輪':'踏板・推桿・後煞總泵',mx?'從後輪軸插入，騎乘時拆下':'樞軸・回位彈簧・接地板',
  mx?'後土除・內襯・後輪行程':selected===8?'高位紅色燈罩・白色後土除':'尾燈・煞車燈・左右方向燈'][part-4];
 $('wheelInfo').innerHTML='<b>'+name+'</b>'+msg+'<small>拖曳旋轉　滾輪縮放</small>';
 benchCaption()
}
function benchCaption(){
 $('motionPlay').textContent=demoPlaying?'暫停':'播放';
 $('motionCut').hidden=wheelFocus===7||(wheelFocus===8&&!models[selected].tail.kit.kind);
 $('motionCut').textContent=wheelFocus===4?(isolated?'裝回車身':'看連桿'):(bootsShown?'隱藏騎士':'顯示騎士');
 if(wheelFocus===8)$('motionCut').textContent=frontLamps?'看車尾':'看前燈';
 if(wheelFocus===4&&!isolated&&!models[selected].rear.link)$('motionCut').textContent='看避震';
 lastChoice=-1
}
$('chassisOpen').onclick=()=>focusParts(4);
$('chassisBar').onpointerdown=e=>e.stopPropagation();
benchControls.forEach((id,j)=>$(id).onclick=()=>focusParts(j+4));
$('motionExit').onclick=()=>focusParts(0);
$('motionCut').onclick=()=>{if(wheelFocus===8){
  frontLamps=!frontLamps;wheelZoom=1;spin=0;
  azimuth=frontLamps?PI+.36:-.54;studioElevation=.176
 }else if(wheelFocus===4)isolated=!isolated;else bootsShown=!bootsShown;benchCaption()};
$('motionPlay').onclick=()=>{demoPlaying=!demoPlaying;benchCaption()};
$('motionTime').oninput=e=>{demoPlaying=false;benchCycle=e.target.valueAsNumber/1000;benchCaption()};
function showHardware(W,H,dt){
 const m=models[selected],r=m.rear,F=m.pedals,kind=wheelFocus,stand=kind===7,shock=kind===4,shift=kind===5,mx=F.stand.mx;
 if(demoPlaying)benchCycle=(benchCycle+min(dt,.09)/[3.3,4.8,2.8,3.6,mx?3.3:selected===8?3.5:7][kind-4])%1;
 const t=benchCycle,f=.5-.5*cos(TAU*t),press=smooth(.06,.4,t)*(1-smooth(.57,.92,t)),
  cr=shock||kind===8&&mx?b.rTravel*.001*mix(-.247,.335,f):0,cf=shock?cr*.16:0;
 pose(m,0,0,0,cf,cr,0,0);
 const hidden=[],hide=o=>{if(o&&o.visible){hidden.push(o);o.visible=false}};
 let x=0,y=.55,z=.22,vsize=.68,hsize=.94,label='',value='';
 hide(gShadow);
 if(kind===8){
  const c=m.tail.kit;
  const high=selected===8,brake=c.kind?t>=.2&&t<.4:t>.4&&t<.82;
  const signal=!c.kind||t<.4?0:t<.7?-1:1;
  const flash=signal&&((t-(signal<0?.4:.7))*7%.7)<.35;
  illuminateAft(m.tail,true,brake,signal,flash);
  if(mx){
   label=t<.5?'壓縮':'回彈';value='後輪行程 '+b.rTravel+' mm';
   y=b.seat-.086;z=.733;vsize=.678;hsize=.89
  }else{
   label=signal?(signal<0?'左方向燈':'右方向燈'):brake?'煞車燈':'尾燈';
   value=signal?(flash?'亮起':'熄滅'):brake?'煞車加亮':c.led?'LED 燈組':'燈泡式燈組';
   y=b.seat+(high?.06:-.007);z=tailSizes[selected][0]*.001-.071;
   vsize=high?.481:selected===5||selected===12?.588:.518;hsize=.81;
   if(frontLamps){
    z=-m.l+.044;y=m.steer.position.y;
    hsize=.94;vsize=.637;
    if(!signal){label='頭燈';value='前方向燈待機'}
   }
  }
 }else if(shock){
  let A=r.spring.root.position,B=framePoint(V(),m.frame,r.mount);
  y=.5*(A.y+B.y)-.05;z=.5*(A.z+B.z)+.033;
  vsize=max(.645,r.spring.nominal+.244);hsize=.84;
  if(isolated){
   hide(r.brackets);
   if(!m.drive.shaft)hide(r.bosses);
   else{z+=.096;vsize+=.09;hsize+=.21}
   for(let o of m.lean.children)if(![m.frame,m.swing,r.spring.root,r.rocker,r.link,m.back,m.drive.brace].includes(o))hide(o);
   for(let o of m.frame.children)if(o!==r.fixtures)hide(o);
   // 讓懸吊中心不受外側搖臂及傳動蓋遮擋
   for(let o of m.swing.children)if(o!==r.carrier&&o!==m.drive.arm)hide(o);
   if(!m.drive.shaft)hide(m.back);
   else{hide(m.bw);hide(m.back.userData.caliper)}
  }
  label=t<.5?'壓縮':'回彈';
  value='避震眼距 '+round(r.spring.length*1000)+' mm'
 }else if(stand){
  let deploy=smooth(.045,.36,t)*(1-smooth(.61,.96,t));
  setSupport(F.stand,deploy);if(m.instruments.i===14)benchMeter(m);
  label=mx?(deploy>.99?'已架起':deploy<=.02?'已拆下':t<.5?'裝入':'拆下'):(deploy>.997?'已放下':deploy<.003?'已收起':t<.5?'放下':'收起');
  value=mx?'後輪軸支撐':'展開 '+round(deploy*100)+'%';
  x=mx?-.216:-.195;z=mx?m.back.position.z-.08:F.stand.node.position.z+.13;y=mx?.247:F.k.y*.68;
  vsize=.736;hsize=1.06;
  gShadow.visible=true
 }else{
  const j=shift?0:1,A=F.arms[j].axis;
  const state={walk:benchWalk,heading:0,braking:shift?0:press,toeDir:shift?(t<.5?1:-1):0,toeAge:shift?(2*t%1)*.19:1};
  riderPose(m,0,0,0,0,state);
  if(!bootsShown){hide(m.rider.limbs);hide(m.rider.torso)}
  else for(let arm of m.rider.arms){
   hide(arm.knuckles);
   for(let finger of arm.fingers){hide(finger.upper);hide(finger.tip)}
  }
  if(!shift)illuminateAft(m.tail,true,press>.18);
  label=shift?(t<.5?'升檔':'退檔'):(t<.4?'踩下後煞':t<.57?'保持':'鬆開後煞');
  const lift=round((F.arms[j].point.y-F.k.y-F.k.dy[j])*1000);
  value='踏點 '+(lift>0?'+':'')+lift+' mm';
  x=A.x;y=A.y+.065;z=A.z-.058;vsize=.397;hsize=.6
 }
 $('motionName').textContent=label;$('motionValue').textContent=value;
 $('motionTime').value=round(t*1000);$('motionTime').setAttribute('aria-valuetext',label+'，'+value);
 const scale=wheelZoom*min(previewW/hsize,previewH*.846/vsize),D=H/(2*Math.tan(studio.fov*PI/360)*scale),
 rr=D*cos(studioElevation);
 studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX,H*.5-previewH*.437,W,H);
 studio.position.set(x-sin(azimuth)*rr,y+D*sin(studioElevation),z+cos(azimuth)*rr);
 studio.lookAt(x,y,z);
 try{applyCoat(m,0);renderer.render(garage,studio)}
 finally{
  for(let o of hidden)o.visible=true;
  m.rider.limbs.visible=m.rider.torso.visible=false;
  setSupport(F.stand,0)
 }
}
