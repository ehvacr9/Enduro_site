(()=>{
  'use strict';
  const $=id=>document.getElementById(id),el=$('scene'),status=$('status');
  const fail=()=>{status.hidden=false;status.textContent='無法顯示 3D 地形，請確認瀏覽器已開啟 WebGL，再重新整理。'};
  window.addEventListener('error',fail);
  el.addEventListener('webglcontextlost',fail);
  const renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'});
  const camera=new T.PerspectiveCamera(52,1,.15,2300);
  const shade=new Uint8Array(field.H.length);
  const pasture=createPasture(),showPasture=addPasture(world,field,pasture);
  const landmarks=addLandmarks(world,field,shade,pasture);
  const landscape=buildLandscape(world,field,shade);
  const spray=addTrailSpray(world,field);
  const rig=makeTrailRider(0xf0491e,0xd65223);
  const drive=createTrailDrive(field,pasture),s=drive.state,sections=field.sectors;
  const input={},held=new Map(),pointers=new Map();
  let dirty=true,haze=1,parkedLook=0;
  let overview=true,choice=0,hasRide=false,resume=false,angle,tilt,zoom,previous=0,clock=0,remainder=0;
  const target=V(-50,26,216),at=V(),cameraGoal=V(),look=V();
  const segment=$('sector'),note=$('note'),hud=$('zone'),mini=$('mini').getContext('2d');
  const greeting=$('pastureLine');
  const greetingObstacles=['#hud','#mini','.ride .tools','.pad.left','.pad.right','.keys'].map(q=>document.querySelector(q));
  let dialogueLayout;
  const speakerSize=new ResizeObserver(()=>{dialogueLayout=null});
  for(const b of [...greetingObstacles,el,greeting])speakerSize.observe(b);
  // 橘線為環線，淺藍為可切入的車轍與山腰便道。全景與小地圖均由可騎路徑繪製。
  const line=group(world);
  const tracks=field.paths.map(({line:vertices,end,length},i)=>{
    const pts=i?[...vertices,end]:vertices;
    const loop=new T.CatmullRomCurve3(pts.map(q=>V(q.x,field.height(q.x,q.z)+.45,q.z)),!i);
    const tube=new T.Mesh(new T.TubeGeometry(loop,Math.ceil(length/1.8),i?.73:1.14,5,!i),
      new T.MeshBasicMaterial({color:i?0x99ffec:0xffb243,depthTest:false,depthWrite:false}));
    tube.renderOrder=i?3:4;line.add(tube);
    const path=new Path2D();
    for(const p of pts)path.lineTo(p.x,p.z);
    if(!i)path.closePath();
    return path;
  });
  const pins=sections.map((a,i)=>{
    const b=document.createElement('button');
    b.className='pin';b.setAttribute('aria-label','從'+a.name+'出發');b.title=a.name;
    b.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span>';
    b.onclick=()=>select(i);
    $('pins').appendChild(b);
    return b;
  });
  $('length').textContent=(field.length/1000).toFixed(2)+' km';
  const elev=field.route.map(q=>q.y);
  $('relief').textContent=round(max(...elev)-min(...elev))+' m';

  function select(index,keep=false){
    dirty=true;
    choice=(index+sections.length)%sections.length;
    if(!keep)resume=false;
    segment.innerHTML='<em>'+String(choice+1).padStart(2,'0')+'</em>'+sections[choice].name;
    $('ride').firstChild.nodeValue=resume?'繼續試騎 ':'開始試騎 ';
    pins.forEach((p,i)=>p.setAttribute('aria-pressed',String(choice===i)));
  }
  function resetMap(){angle=-.21;tilt=1.16;zoom=1;dirty=true}
  function resize(){
    dirty=true;
    const w=el.clientWidth,h=el.clientHeight;
    camera.aspect=w/h;
    renderer.setPixelRatio(min(devicePixelRatio,1.7,sqrt(2300000/(w*h))));
    renderer.setSize(w,h,false);
  }
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(el);
  // 安全區、系統字級更新不一定改變畫布尺寸。標籤必須等介面重排後再避讓。
  const invalidate=()=>{dirty=true};
  const overlaySize=new ResizeObserver(invalidate);
  const obstacles=[document.querySelector('header'),document.querySelector('.map .tools'),$('intro'),document.querySelector('.actions'),document.querySelector('.tips')];
  for(const b of obstacles)overlaySize.observe(b);
  new MutationObserver(invalidate).observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  function showMap(){
    clear();overview=true;resume=hasRide;
    spray(s,0,0);
    document.body.dataset.view='map';
    select(s.sector,true);line.visible=true;rig.root.visible=false;
  }
  function setAuto(enabled){
    s.auto=enabled;
    $('auto').textContent=enabled?'接手試騎':'自動巡航';
    $('auto').setAttribute('aria-pressed',String(enabled));
  }
  function start(auto){
    clear();
    if(!resume||auto){
      drive.place(sections[choice].d,sections[choice].path);
      parkedLook=auto?0:choice===0&&hypot(pasture.keeper.x-s.x,pasture.keeper.z-s.z)<17?-.245:choice===5?.225:0;
    }
    const garage=$('toGarage');
    if(garage)garage.href='./index.html?from=shuiniukeng&start='+choice;
    setAuto(auto);
    document.body.dataset.view='ride';
    overview=false;hasRide=true;line.visible=false;rig.root.visible=true;
    positionRide(0,true);
  }
  function rescue(auto=false){
    parkedLook=0;
    drive.recover();setAuto(auto);positionRide(0,true);
  }
  $('tour').onclick=()=>start(true);
  $('ride').onclick=()=>start(false);
  $('back').onclick=showMap;
  $('rescue').onclick=()=>rescue(s.auto);
  $('auto').onclick=()=>s.auto?setAuto(false):rescue(true);
  $('next').onclick=()=>select(choice+1);
  $('prev').onclick=()=>select(choice-1);
  $('reset').onclick=resetMap;
  const changeZoom=factor=>{zoom=clamp(zoom*factor,.7,2.45);dirty=true};
  $('more').onclick=()=>changeZoom(1.2);
  $('less').onclick=()=>changeZoom(1/1.2);
  el.addEventListener('wheel',e=>{e.preventDefault();if(overview)changeZoom(exp(-e.deltaY*.001))},{passive:false});
  el.onpointerdown=e=>{
    if(!overview)return;
    el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
  };
  el.onpointermove=e=>{
    const last=pointers.get(e.pointerId);if(!last)return;
    dirty=true;
    if(pointers.size===1){
      angle-=(e.clientX-last.clientX)*.006;
      tilt=clamp(tilt+(e.clientY-last.clientY)*.004,.24,1.43);
    }else if(pointers.size===2){
      const other=[...pointers.values()].find(p=>p!==last);
      const dif=q=>max(12,hypot(q.clientX-other.clientX,q.clientY-other.clientY));
      changeZoom(dif(e)/dif(last));
    }
    pointers.set(e.pointerId,e);
  };
  el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>pointers.delete(e.pointerId);
  const keys={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right'};
  const pads=[...document.querySelectorAll('[data-key]')];
  function hold(id,k){
    if(k){held.set(id,k);if(s.auto)setAuto(false)}
    else held.delete(id);
    for(const b of pads){
      const name=b.dataset.key;
      input[name]=[...held.values()].includes(name);
      b.classList.toggle('down',input[name]);
    }
  }
  function clear(){held.clear();hold(null);pointers.clear();previous=0;remainder=0}
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  for(const b of pads){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);hold(e.pointerId,b.dataset.key)};
    b.onpointercancel=b.onpointerup=b.onlostpointercapture=e=>hold(e.pointerId);
  }
  window.addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(e.code==='KeyM'||e.code==='Escape'&&!overview){overview?start(false):showMap();return}
    if(overview)return;
    if(e.code==='KeyR')rescue(s.auto);
    if(keys[e.code]){e.preventDefault();hold(e.code,keys[e.code])}
  });
  window.addEventListener('keyup',e=>hold(e.code));

  function positionMap(){
    if(!dirty)return;
    dirty=false;
    const w=el.clientWidth,h=el.clientHeight,short=h<=520&&w>h;
    const d=max(963,763/camera.aspect)/zoom;
    haze=clamp(341/d,.36,1);
    camera.fov=53;
    camera.position.set(d*cos(tilt)*sin(angle),d*sin(tilt),d*cos(tilt)*cos(angle)).add(target);
    const shiftUp=short?h*.093:w<h?clamp((790-h)*.52,0,111):h*.067;
    camera.setViewOffset(w,h,short?w*.096:0,shiftUp,w,h);
    camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const blocked=obstacles.map(b=>b.getBoundingClientRect());
    const displayed=[];
    // 觸控圈先在原地排版。窄螢幕碰到其他按鈕時，在相鄰空間顯示並連回真正的位置。
    for(let k=0;k<pins.length;k++){
      const i=(choice+k)%pins.length,a=sections[i],b=pins[i];
      at.set(a.x,a.y+2,a.z).project(camera);
      const x=round(w*(1+at.x)*.5),y=round(h*(1-at.y)*.5);
      b.style.display='none';
      if(abs(at.z)>1||x<0||x>w||y<0||y>h)continue;
      for(let r=0;r<=84&&b.style.display==='none';r+=6){
        for(let j=0;j<(r?12:1);j++){
          const u=round(x+r*sin(j*PI/6)),v=round(y-r*cos(j*PI/6));
          if(u<blocked[0].left+22||u>w-blocked[0].left-22||v<blocked[0].top+22||v>blocked[4].bottom-22)continue;
          if(blocked.some(rect=>u>rect.left-24&&u<rect.right+24&&v>rect.top-24&&v<rect.bottom+24))continue;
          if(displayed.some(p=>abs(u-p.x)<45&&abs(v-p.y)<45))continue;
          b.style.display='';b.style.left=u+'px';b.style.top=v+'px';
          b.style.setProperty('--arm',r+'px');
          b.style.setProperty('--turn',atan2(y-v,x-u)+'rad');
          displayed.push({x:u,y:v});break;
        }
      }
    }
  }
  function drawMap(){
    mini.clearRect(0,0,260,250);
    mini.save();
    const scale=.305;
    mini.translate(130,125);mini.scale(scale,scale);mini.translate(50,-216);
    mini.lineJoin='round';mini.lineCap='round';
    for(const outline of [true,false])for(let i=tracks.length-1;i>=0;i--){
      mini.strokeStyle=outline?'#112223':i?'#89ecd9':'#fff3cb';
      mini.lineWidth=(i?3.8:6)+(outline?4:0);
      mini.stroke(tracks[i]);
    }
    mini.translate(s.x,s.z);mini.rotate(s.point.heading);
    mini.beginPath();mini.moveTo(0,-21);mini.lineTo(-14,15);mini.lineTo(0,10);mini.lineTo(14,15);mini.closePath();
    mini.fillStyle='#ff692d';mini.fill();mini.strokeStyle='#101d1f';mini.lineWidth=4;mini.stroke();mini.restore();
  }
  // 對話只出現在場景裡。離開視野或回正到其他地方，不把上一句留在儀表上。
  function showGreeting(){
    const k=pasture.speaker;
    if(!pasture.message||note.textContent||hypot(k.x-s.x,k.z-s.z)>19){
      if(!greeting.hidden)greeting.hidden=true;
      return;
    }
    at.set(k.x,field.height(k.x,k.z)+(k===pasture.keeper?1.98:k.size*2.1),k.z).project(camera);
    if(abs(at.x)>.98||abs(at.y)>1||abs(at.z)>1){greeting.hidden=true;return}
    if(greeting.textContent!==pasture.message||!dialogueLayout){
      setText(greeting,pasture.message);
      greeting.hidden=false;
      const rects=greetingObstacles.map(item=>item.getBoundingClientRect());
      dialogueLayout={rects,margin:rects[0].left,width:el.clientWidth,height:el.clientHeight,
        w:greeting.offsetWidth,h:greeting.offsetHeight};
    }
    const {width,height,w,h,rects,margin}=dialogueLayout;
    const x=width*(1+at.x)*.5,y=height*(1-at.y)*.5-7;
    const left=clamp(x-w/2,margin,width-w-margin),top=y-h;
    if(x<left+8||x>left+w-8||top<0){greeting.hidden=true;return}
    for(const r of rects){
      if(r.width&&r.left<left+w+4&&r.right>left-4&&r.top<y+7&&r.bottom>top-4){greeting.hidden=true;return}
    }
    greeting.hidden=false;
    greeting.style.transform='translate3d('+round(left)+'px,'+round(top)+'px,0)';
    greeting.style.setProperty('--speaker',round(x-left)+'px');
    greeting.style.opacity=smooth(0,.26,pasture.fade);
  }
  function positionRide(dt,instant){
    if(instant){camera.clearViewOffset();haze=1}
    // 直拿停在西口或草徑起點時，把路旁的牧人或小牛留在畫內。起步就平滑回到車後。
    if(s.auto||abs(s.speed)>.05)parkedLook=0;
    const h=s.point.heading,view=h+parkedLook*smooth(.88,.47,camera.aspect);
    const tx=sin(view),tz=-cos(view);
    const y=field.height(s.x,s.z),back=5.7+abs(s.speed)*.058;
    cameraGoal.set(s.x-tx*back,y+2.75,s.z-tz*back);
    cameraGoal.y=max(cameraGoal.y,field.height(cameraGoal.x,cameraGoal.z)+1.85);
    // 倒車或手動橫切邊坡，抬高視線避開中間突起。
    for(let a=.25;a<1;a+=.25){
      const obstacle=field.height(s.x-tx*back*a,s.z-tz*back*a);
      cameraGoal.y=max(cameraGoal.y,y+1+(obstacle-y-.7)/a);
    }
    camera.position.lerp(cameraGoal,instant?1:1-exp(-11*dt));
    const x=s.x+tx*4,z=s.z+tz*4;
    at.set(x,y+1.01+clamp(field.height(x,z)-y,-1,1.3)*.75,z);
    look.lerp(at,instant?1:1-exp(-14*dt));
    camera.fov=camera.aspect<1?70:58;camera.updateProjectionMatrix();camera.lookAt(look);camera.updateMatrixWorld();
    rig.pose(s,1);
    spray(s,dt,el.height);
    setText(hud,s.wet?(s.path===field.grotto?'洞前淺灘':'谷底泥水'):s.path===field.steps?'雙階爬坡':sections[s.sector].name);
    setText($('speed'),(s.speed<-.05?'−':'')+round(abs(s.speed)*3.6));
    setText(note,s.blocked?'前方受阻，倒退或按回正':
      s.yielding?'留點距離，倒退或按回正':
      !s.auto&&s.x>-4&&s.x<25&&abs(s.z+12)<6&&sin(h)>.58?'直行三坡　右轉雙階坡':
      !s.wet&&s.away>7?'偏離車轍，按回正返回':'');
    showGreeting();
    drawMap();
  }
  function setText(element,value){if(element.textContent!==value)element.textContent=value}
  function frame(ms){
    if(overview&&!dirty&&ms-previous>0&&ms-previous<32){
      requestAnimationFrame(frame);return;
    }
    const dt=previous?clamp((ms-previous)/1000,0,.1):0;
    previous=ms;clock+=dt;
    if(overview)positionMap();
    else{
      remainder+=dt;
      while(remainder>=1/90){drive.step(1/90,input);remainder-=1/90}
      if(!s.auto&&$('auto').getAttribute('aria-pressed')==='true')setAuto(false);
      drive.locate();positionRide(dt,false);
    }
    showPasture(s,overview,camera);
    landmarks(dt);landscape(clock,camera,haze);
    renderer.render(world,camera);
    requestAnimationFrame(frame);
  }
  resetMap();resize();showMap();
  // Direct departures from the Atlas garage use the same spawn as the overview.
  const departure=new URLSearchParams(location.search).get('start');
  if(departure!==null&&/^\d+$/.test(departure)&&Number(departure)<sections.length){
    select(Number(departure));start(false)
  }
  frame(0);status.hidden=true;
})();
