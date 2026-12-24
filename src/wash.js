// 音檔只解碼一次，放開扳機、換面、靜音與離開時淡出同一個音源。
const washAudio=(()=>{
 let buffers,voice=null,request=-1;
 function prepare(){
  if(!muted)startAudio();
  if(!audio||buffers)return;
  buffers=washSounds.map(data=>audio.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer).catch(()=>null))
 }
 function stop(){
  request=-1;
  if(!voice)return;
  const {source,gain,started}=voice,t=max(audio.currentTime,started+.065);voice=null;
  gain.gain.setTargetAtTime(0,t,.032);source.stop(t+.18)
 }
 async function play(i){
  if(muted||document.hidden||request===i)return;
  stop();prepare();if(!buffers)return;
  request=i;
  const clip=await buffers[i];
  if(!clip||muted||document.hidden||request!==i||voice)return;
  const source=audio.createBufferSource(),gain=audio.createGain();
  source.buffer=clip;source.loop=true;
  gain.gain.value=0;source.connect(gain).connect(master);
  gain.gain.setTargetAtTime([1.65,1.9,2.5,6,2.1][i],audio.currentTime,.015);
  source.onended=()=>{source.disconnect();gain.disconnect()};
  voice={source,gain,started:audio.currentTime};source.start()
 }
 return {prepare,play,stop,get playing(){return !!voice}}
})();
const washTime={value:0};
const washBay=(()=>{
 // 四面各存一張浮點遮罩，RGBA 依序為水分、泡沫、洗淨量及泡沫浸潤度。
 const W=36,H=20,coverage=new Float32Array(W*H*4*4),shown=new Uint8Array(coverage.length);
 const mask=new T.DataTexture(shown,W,H*4,T.RGBAFormat);
 mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
 const bay=group(garage),matte=0x334c52;
 const spray={hit:-1,depth:.14,z:0,y:.6,tipZ:0,tipY:.6,force:0,pulse:0,gun:0,end:false,pressed:false,mud:0,soap:0};
 const guns=[$('waterGun'),$('foamGun'),$('airGun')],service=[$('lube'),$('rust')];
 const serviced=new Uint8Array(bikes.length),doses=new Float32Array(4);
 const equipment=[...guns,...service],cursor={};
 const states=Array.from({length:4},()=>({}));
 const coarse=matchMedia('(pointer: coarse)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let entry=0,exit=null,original,side=0,tool=-1,pointer=null,turn=null,prevZ,prevY,pending=false,nextDrop=0;
 let baseCoat=0,dirt=0,points=[],care=0,nextRead=0;
 const cells=Array.from({length:W*H},(_,i)=>{
  const z=((i%W+.5)/W-.5)*2.5,y=(floor(i/W)+.5)*1.52/H;
  const wheel=(abs(z)-.73)**2+(y-.34)**2<.355**2;
  const body=wheel||(abs(z)<.54&&y>.26&&y<.98)||(abs(z)<1.03&&y>.76&&y<.97)||(z<-.25&&z>-.7&&y>.58&&y<1.25);
  const end=abs(z)<(y<.64?.14:y<1.05?.265:.39)&&y<1.29;
  return {z,y,body,end}
 });
 const counts=['body','end'].map(key=>cells.filter(c=>c[key]).length);
 bay.visible=false;
 function build(){
  // 排水柵、止滑地坪、牆磚、燈條與捲管。
  box(bay,0x526566,0,-.06,0,12,.09,18);
  for(let d=-6;d<=6;d+=.48){
   box(bay,0x354b50,0,-.011,d,10,.009,.009);
   box(bay,0x354b50,d,-.011,0,.009,.009,12)
  }
  for(const side of [-1,1]){
   box(bay,0x243135,side*.73,-.006,0,.27,.01,5);
   for(let j=-36;j<=36;j++)box(bay,0x768c8a,side*.73,0,j*.068,.24,.012,.034);
   box(bay,0xe8ab46,side*1.03,-.003,0,.05,.012,6)
  }
  box(bay,matte,-1.86,2,0,.12,4.5,20);
  for(let i=-10;i<=10;i++){
   box(bay,0x607879,-1.796,1.7,i*.52,.02,3.4,.51);
   if(i%4===0){
    box(bay,0x162b33,-1.72,1.5,i*.52,.16,3.2,.18);
    box(bay,0xb7fcff,-1.625,1.7,i*.52,.03,1.95,.055)
   }
  }
  for(let j=0;j<=14;j++)box(bay,matte,-1.777,j*.26,0,.012,.009,12);
  box(bay,0x263f46,-1.75,.28,0,.08,.56,14);
  box(bay,0xf18a48,-1.735,.6,0,.09,.06,14);
  for(const side of [-1,1]){
   const z=side*1.67;
   box(bay,0x243440,-1.61,1.29,z,.23,.72,.47);
   box(bay,0x90d9d7,-1.483,1.48,z,.03,.17,.29);
   for(let j=0;j<3;j++)box(bay,j===0?0xf78145:0x68b1c3,-1.483,1.29,z-.1+j*.1,.05,.056,.06);
   let prev;
   for(let j=0;j<=32;j++){
    const a=PI*2*j/32;
    const pt=[-1.4,.83+.36*cos(a),z+sin(a)*.15];
    if(prev)rod(bay,0x202d34,prev,pt,.018,.018,6);
    prev=pt
   }
  }
  bake(bay)
 }
 const faces=[['washRight','右側'],['washRear','車尾'],['washLeft','左側'],['washFront','車頭']];
 const cursors=equipment.map(gun=>{
  const svg=gun.querySelector('svg').cloneNode(true);
  svg.setAttribute('width',72);svg.setAttribute('height',48);
  svg.setAttribute('style','stroke:#fff;stroke-width:2;stroke-linejoin:round;stroke-linecap:round;fill:none;filter:drop-shadow(0 1px 2px #102629)');
  const data=encodeURIComponent(new XMLSerializer().serializeToString(svg));
  return 'url("data:image/svg+xml,'+data+'") 4 16, crosshair'
 });
 const pct=v=>floor(v*100+.0001)+'%';
 const action=['沖洗','覆上泡沫','吹乾'];
 function update(){
  const moving=entry<1||!!turn||!!exit;
  let clean=0,wet=0,soap=0,progress=0;
  faces.forEach(([id,label],i)=>{
   const f=states[i],btn=$(id);
   clean+=f.clean/4;wet+=f.wet/4;soap+=f.soap/4;progress+=f.progress/4;
   hudText(id,label+' '+pct(f.progress));
   btn.setAttribute('aria-pressed',String(i===(turn?.to??side)));
   btn.classList.toggle('done',f.progress===1);
   btn.disabled=moving
  });
  dirt=baseCoat*(1-clean);
  washPass.value=progress*4;
  hudText('washDirt','髒污 '+round(dirt*100)+'%');
  hudText('washPercent',pct(progress));
  hudText('washSoap','泡沫 '+round(soap*100)+'%');
  hudText('washWet','水分 '+round(wet*100)+'%');
  $('washProgress').value=floor(100*progress+.0001);
  const f=states[side],mud=baseCoat*(1-f.clean);
  // 建議只取決於當前車面的狀況。清水也能洗淨泥土，先用泡沫可加快清洗。
  let need=0,hint='水槍沖洗';
  if(progress===1){need=-1;hint='清洗完成，可選保養或去越野'}
  else if(f.progress===1){need=-1;hint='這面完成了，請選另一面'}
  else if(tool===1&&f.soap>0&&f.soap<.58){need=1;hint='泡沫槍均勻覆蓋'}
  else if(f.soap>0){hint='水槍沖掉泡沫'}
  else if(f.clean===1){need=2;hint='空氣槍吹乾水珠'}
  else if(mud>.32&&f.wet>.29&&f.soak<.24){need=1;hint='泡沫槍軟化泥污'}
  else if(mud>.32)hint='水槍預沖泥污';
  if(need>=0)hint='建議用'+hint;
  if(tool>=0&&tool===need)hint=(coarse.matches?'拖曳':'按住左鍵拖曳')+action[tool];
  if(tool>=3)hint=points.every((_,i)=>care&bit(i))?['上油潤滑','防鏽'][tool-3]+'完成':
   '對準＋標記，按住'+(coarse.matches?'':'左鍵')+'噴灑';
  $('washTurn').classList.toggle('ready',f.progress===1&&progress<1&&!moving);
  guns.forEach((gun,i)=>{
   gun.disabled=!!exit;
   gun.classList.toggle('suggest',i===need&&tool<3);
   gun.setAttribute('aria-pressed',String(i===tool))
  });
  service.forEach((btn,i)=>{
   btn.disabled=entry<1||!!exit||!!turn&&tool!==3+i;
   btn.setAttribute('aria-pressed',String(tool===3+i));
   const count=((care>>(i*2))&1)+((care>>(i*2+1))&1);
   btn.classList.toggle('done',count===2);
   btn.querySelector('small').textContent=count+'/2'
  });
  $('rewash').disabled=moving;$('washExit').disabled=!!exit;
  $('carePoints').hidden=moving||tool<3;
  $('drag').style.setProperty('--gun',!moving&&cursors[tool]||'default');
  const label=exit?'正在返回車庫…':turn?'轉向'+faces[turn.to][1]:entry<1?'車輛進場中…':hint;
  if($('washStatus').textContent!==label){
   hudText('washStatus',label);
   if(!reduced.matches)$('washStatus').animate([{opacity:.35,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:170})
  }
 }
 function stopSpray(){
  release();spray.force=spray.pulse=0
 }
 function rewash(){
  stopSpray();doses.fill(0);tool=-1;care=serviced[selected];nextRead=0;
  coverage.fill(0);shown.fill(0);mask.needsUpdate=true;
  for(const f of states)Object.assign(f,{clean:0,soap:0,wet:0,soak:0,progress:0});
  pending=false;nextDrop=washTime.value=0;
  update()
 }
 function start(){
  if(!bay.children.length)build();
  original={azimuth,studioElevation,focusZoom};spin=0;mouse=null;
  baseCoat=coats[selected];entry=side=0;
  bay.visible=true;$('menu').classList.add('washing');
  rewash();resize();washAudio.prepare();syncGarageIdle()
 }
 function leave(){
  if(!bay.visible||exit)return;
  stopSpray();turn=null;
  exit={t:0,angle:delta(models[selected].root.rotation.y),z:models[selected].root.position.z,zoom:focusZoom};
  update()
 }
 function reset(){
  const m=models[selected];
  ({azimuth,studioElevation,focusZoom}=original);
  m.root.position.z=gShadow.position.z=m.bw.rotation.x=m.fw.rotation.x=bay.position.z=0;
  m.root.rotation.y=gShadow.rotation.y=0;
  dirt=baseCoat*(1-states.reduce((v,f)=>v+f.clean/4,0));
  coats[selected]=record.coat=dirtAmount.value=dirt;
  serviced[selected]=care;
  stopSpray();exit=turn=original=null;bay.visible=false;washPass.value=-1;
  $('bayCurtain').style.opacity=0;
  $('carePoints').hidden=true;$('drag').style.removeProperty('--gun');
  $('menu').classList.remove('washing');resize();syncGarageIdle()
 }
 function face(to){
  if(!bay.visible||turn||entry<1||exit||to===side)return;
  stopSpray();
  turn={dir:(to-side+5)%4-1,t:0,to};update()
 }
 faces.forEach(([id],to)=>$(id).onclick=()=>{
  if(tool>=3)equip(-1);
  face(to)
 });
 $('rewash').onclick=rewash;
 $('washExit').onclick=leave;
 function release(e){
  if(e&&e.pointerId!==pointer)return;
  pointer=null;spray.hit=-1;spray.pressed=false;washAudio.stop();lastChoice=-1
 }
 function equip(i){
  if(!bay.visible||exit||i===tool)return;
  stopSpray();tool=i;
  if(i>=3){prepareCare(i);face(i===3?2:0)}
  update();lastChoice=-1
 }
 // 可點選後在車上拖曳，也可從工具架直接拖到車上。
 equipment.forEach((gun,i)=>{
  gun.onclick=()=>equip(i);
  gun.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||gun.disabled)return;
   equip(i);down(e)
  };
  gun.onpointermove=aim;
  gun.onlostpointercapture=gun.onpointercancel=gun.onpointerup=release
 });
 function down(e){
  if(!e.isPrimary||e.button!==0||pointer!==null||exit||tool<0||turn&&tool<3)return;
  pointer=e.pointerId;e.currentTarget.setPointerCapture(pointer);aim(e)
 }
 function aim(e){
  if(e.pointerId!==pointer||entry<1)return;
  if(e!==cursor){cursor.pointerId=pointer;cursor.clientX=e.clientX;cursor.clientY=e.clientY}
  if(turn)return;
  if(e.clientX>previewW||e.clientY>previewH||e.clientX<0||e.clientY<0){
   spray.hit=-1;spray.pressed=false;washAudio.stop();lastChoice=-1;return
  }
  const v=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(studio);
  v.sub(studio.position);
  const end=side%2===1;
  const radius=coarse.matches?34:25;
  spray.hit=tool<3?-1:points.findIndex(pt=>hypot(e.clientX-pt.x,e.clientY-pt.y)<=radius);
  spray.depth=spray.hit>=0?points[spray.hit].depth:end?.83:.13;
  v.multiplyScalar((spray.depth-studio.position.x)/v.x).add(studio.position);
  if(abs(v.z)>(end?.92:1.63)||v.y<-.36||v.y>1.91){spray.pressed=false;washAudio.stop();lastChoice=-1;return}
  const z=clamp(v.z,-1.32,1.32),y=clamp(v.y,0,1.52);
  if(!spray.pressed){
   prevZ=z;prevY=y;spray.pulse=.075;spray.gun=tool;spray.end=end;
   if(!spray.force){spray.tipZ=z-.16;spray.tipY=y+.1}
   washAudio.play(tool)
  }
  spray.pressed=true;spray.z=z;spray.y=y
 }
 // 用實際噴灑秒數累積每格的作用量。快速劃過一整面會攤薄水量。
 function paint(h){
  const flip=side===1||side===2?-1:1,z0=flip*prevZ,y0=prevY;
  const dz=flip*spray.z-z0,dy=spray.y-y0,length2=dz*dz+dy*dy;
  const offset=4*side*W*H,gun=spray.gun,f=states[side];
  const dose=h/(1+sqrt(length2)/.57);
  prevZ=spray.z;prevY=spray.y;
  let clean=0,wet=0,foam=0,soak=0;
  spray.mud=baseCoat*(1-f.clean);spray.soap=f.soap;
  for(let i=0;i<cells.length;i++){
   const {z,y,body,end}=cells[i],k=offset+4*i;
   const along=length2?clamp(((z-z0)*dz+(y-y0)*dy)/length2):0;
   const d2=(z-z0-dz*along)**2+(y-y0-dy*along)**2;
   if(d2<.204){
    const dt=dose*(1-smooth(.035,.204,d2));
    if(gun===0){
     coverage[k]=min(1,coverage[k]+dt*2.65);
     coverage[k+1]=max(0,coverage[k+1]-dt*1.12);
     coverage[k+2]=min(1,coverage[k+2]+dt*(.61-.32*baseCoat+.9*coverage[k+3]));
     coverage[k+3]=max(0,coverage[k+3]-dt*.38)
    }else if(gun===1){
     coverage[k]=min(1,coverage[k]+dt*1.7);
     coverage[k+1]=min(1,coverage[k+1]+dt*1.32);
     coverage[k+3]=min(1,coverage[k+3]+dt*(.86+.44*coverage[k]))
    }else coverage[k]=max(0,coverage[k]-dt*1.06)
   }
   if(side%2?end:body){
    wet+=coverage[k];foam+=coverage[k+1];clean+=coverage[k+2];soak+=coverage[k+3]
   }
  }
  const count=counts[side%2];
  // 輪圈、輻條間有空隙，足夠覆蓋後補齊細小死角。
  const rinsed=gun===0&&clean/count>=.90&&foam/count<.05;
  const dry=gun===2&&wet/count<.065;
  if(rinsed||dry)for(let k=offset;k<offset+4*cells.length;k+=4){
   if(rinsed){coverage[k+1]=coverage[k+3]=0;coverage[k+2]=1}
   if(dry)coverage[k]=0
  }
  f.clean=rinsed?1:clean/count;f.soak=rinsed?0:soak/count;
  f.wet=dry?0:wet/count;f.soap=rinsed?0:foam/count;
  f.progress=f.clean*(1-.25*f.wet)*(1-.35*f.soap);
  pending=true;nextRead-=h;
  if(nextRead<=0||!spray.pressed){nextRead=.075;update()}
 }
 // 保養位置取自實車結構對應的模型節點。固定件只保護外露頭部，詳見 docs/care.md。
 const pivots={CRF:'clutch',YZ:'peg',EXC:'peg','DR-Z':'clutch',KLX:'stand',GS:'clutch',
  150:'stand',XG:'stand',XR:'clutch',SEROW:'stand',VR:'clutch',YZ125:'peg',
  390:'stand',DT125:'clutch',XR650L:'stand',EC300:'peg'};
 function careTargets(m,code,protect){
  const {stand,k,pegX}=m.pedals;
  if(protect){
   const {x,y,z}=m.fork.bolt;
   return [
    [y>0?'上三角台螺栓':'下三角台螺栓',m.steer,x,y,z,1.75],
    ['腳踏座螺栓',m.frame,pegX+.012,k.y+.015,mix(m.rear.P.z,k.z,.5),1.75]
   ]
  }
  const support=['側柱樞軸',stand.body,0,0,0,1.45];
  const pivot=pivots[code]==='stand'?support:pivots[code]==='peg'?
   ['左腳踏樞軸',m.frame,-pegX,k.y-.014,k.z,1.45]:
   ['離合器拉桿樞軸',m.instruments.levers.find(l=>l.s<0).lever,0,0,0,1.45];
  if(m.drive.shaft)return [pivot,support];
  // 找實際下鏈段靠近後齒盤的鏈節，跟隨各車的軸距、齒盤和鏈條下垂量。
  const {points:a,X}=m.drive,B=m.back.position;
  let j=0,best=Infinity;
  for(let n=0;n<a.length;n+=2){
   const d=abs(a[n+1]-(B.z-.19));
   if(a[n]<B.y&&d<best){best=d;j=n}
  }
  return [pivot,[code==='XR'?'鏈條內側・齒輪油':'傳動鏈條內側',m.lean,X,a[j],a[j+1],2.1]]
 }
 function bit(i){return 1<<((tool-3)*2+i)}
 function prepareCare(i){
  points=careTargets(models[selected],bikes[selected].code,i===4);
  $('carePoints').classList.toggle('protect',i===4);
  $('carePoints').replaceChildren(...points.map(()=>{
   const el=document.createElement('div');
   el.className='target';el.innerHTML='<i></i><span></span>';return el
  }))
 }
 function positionCare(camera){
  if($('carePoints').hidden)return;
  points.forEach((pt,i)=>{
   const node=$('carePoints').children[i];
   const v=V(pt[2],pt[3],pt[4]).applyMatrix4(pt[1].matrixWorld);
   pt.depth=v.x;v.project(camera);
   pt.x=(1+v.x)*innerWidth/2;pt.y=(1-v.y)*innerHeight/2;
   node.style.left=pt.x+'px';node.style.top=pt.y+'px';
   const done=!!(care&bit(i)),busy=spray.pressed&&spray.hit===i&&!done;
   const amount=done?1:doses[(tool-3)*2+i];
   node.classList.toggle('busy',busy);node.classList.toggle('done',done);
   const label=pt[0]+(done?' ✓':' '+pct(amount));
   if(node.lastChild.textContent!==label){
    node.style.setProperty('--pct',pct(amount));
    node.lastChild.textContent=label
   }
  });
  // 拖著噴罐轉到作業面或更改視窗尺寸後，以更新過的投影重新判斷命中。
  if(pointer!==null)aim(cursor)
 }
 function applyCare(h){
  const i=spray.hit;
  if(i<0||care&bit(i))return;
  const j=(tool-3)*2+i;
  doses[j]=clamp(doses[j]+h/points[i][5]);
  if(doses[j]>=1){care|=bit(i);update()}
 }
 function moveBike(m,distance){
  m.root.position.z=gShadow.position.z=distance;
  m.fw.rotation.x=distance/m.frontR;m.bw.rotation.x=distance/m.rearR
 }
 function step(h){
  const m=models[selected];
  if(exit){
   exit.t=clamp(exit.t+h/(reduced.matches?.26:1.42));
   const u=exit.t,roll=smooth(.26,1,u);
   m.root.rotation.y=gShadow.rotation.y=exit.angle*(1-smooth(0,.57,u));
   if(!reduced.matches){
    moveBike(m,mix(exit.z,-2.85,roll));
    focusZoom=mix(exit.zoom,.78,roll)
   }
   const shade=$('bayCurtain');
   shade.style.opacity=smooth(.58,.98,u);
   if(u===1){
    endWash();
    if(!reduced.matches)shade.animate([{opacity:1},{opacity:0}],{duration:510,easing:'ease-out'})
   }
   return true
  }
  if(entry<1){
   entry=clamp(entry+h/(reduced.matches?.12:1.42));
   const u=smooth(0,1,entry),distance=2.7*(1-u);
   bay.position.z=-distance*.75;
   moveBike(m,distance);
   azimuth=-PI/2-.27*(1-u);studioElevation=.16+.07*(1-u);focusZoom=.82+.15*u;
   if(entry===1)update();
   return true
  }
  let changed=false;
  if(turn){
   turn.t=reduced.matches?1:clamp(turn.t+h/(abs(turn.dir)===2?.96:.66));
   const u=smooth(0,1,turn.t);
   m.root.rotation.y=gShadow.rotation.y=PI*.5*(side+turn.dir*u);
   focusZoom=.97+.11*sin(m.root.rotation.y)**2;
   if(turn.t===1){
    side=turn.to;turn=null;
    m.root.rotation.y=gShadow.rotation.y=PI*.5*side;update()
   }
   changed=true
  }
  const flow=spray.pressed||spray.pulse>0;
  if(!flow&&nextRead>0){nextRead=0;update()}
  if(flow&&tool<3)paint(spray.pressed?h:min(h,spray.pulse));
  if(spray.pressed&&tool>=3)applyCare(h);
  spray.pulse=max(0,spray.pulse-h);
  if(spray.pressed&&!washAudio.playing)washAudio.play(spray.gun);
  if(flow||spray.force>0){
   spray.force=approach(spray.force,flow?1:0,flow?23:12,h);
   if(!flow&&spray.force<.008)spray.force=0;
   spray.tipZ=approach(spray.tipZ,spray.z,24,h);spray.tipY=approach(spray.tipY,spray.y,24,h);
   changed=true
  }
  // 計分用的目標遮罩與實際渲染分開。泥水先鬆動、泡沫稍慢堆起，收槍仍有短暫尾流。
  if(pending){
   pending=false;
   const rate=1-exp(-h*11);
   for(let i=0;i<coverage.length;i++){
    const gap=round(coverage[i]*255)-shown[i];
    if(!gap)continue;
    const jump=Math.ceil(abs(gap)*rate);
    shown[i]+=Math.sign(gap)*jump;
    if(jump<abs(gap))pending=true
   }
   mask.needsUpdate=true;changed=true
  }
  if(states.some(f=>f.wet>0||f.soap>0)){
   washTime.value+=h;
   if(washTime.value>=nextDrop){nextDrop=washTime.value+.05;changed=true}
  }
  return changed
 }
 return {mask,spray,start,reset,leave,step,down,aim,release,positionCare,depart(){serviced[selected]=0},get active(){return bay.visible}}
})();
