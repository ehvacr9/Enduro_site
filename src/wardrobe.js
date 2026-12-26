// 流程順序與存檔中的配色索引分開，讓舊穿搭能沿用。參考 docs/rider-gear.md。
const wardrobe=(()=>{
 const key='ghk/rider-kit/2',panel=$('wardrobe'),stage=$('kitStage'),rack=$('kitRack');
 const zones=[...$('kitZones').children],grid=$('kitOptions');
 const steps=[
  [3,'調整褲腰，讓護膝對準膝蓋。'],
  [4,'整理褲管，扣好靴筒外側的扣帶。'],
  [2,'拉平衣襬，活動雙肩確認袖口位置。'],
  [0,'戴好安全帽，繫緊下巴扣帶。'],
  [5,'調整腕帶，試著握拳再放鬆。'],
  [1,'將鏡帶套在帽殼外，調整鏡框貼合度。']
 ];
 bindTurnedScroll($('kitPanel'),e=>e.target!==$('kitCustom'));
 const palette=[
  [white,'霜白'],[dark,'石墨黑'],[0x647482,'岩灰'],[0x995937,'赤土'],
  [0xf22523,'本田紅'],[0xff6923,'柿橙'],[0xffcf24,'日光黃'],[0x82d623,'草綠'],
  [0x25c7ab,'湖水綠'],[0x3375e2,'鈷藍'],[0x9f76dc,'紫藤'],[0xe95288,'桃紅']
 ];
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 const valid=a=>Array.isArray(a)&&a.length===kitParts.length*2&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=0xffffff);
 function read(){
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(valid(saved?.colors))return saved;
   // 讀取先前裝備中的那一套。保留舊檔供舊版使用。
   const old=JSON.parse(localStorage.getItem('ghk/rider-kit/1')),i=old?.worn;
   if(Number.isInteger(i)&&valid(old.looks?.[i]))return {colors:old.looks[i],hat:old.hats?.[i]}
  }catch{}
  return {colors:null}
 }
 const saved=read(),checked=new Set(),pending=[];
 const active=()=>!panel.hidden,model=()=>models[selected];
 saved.items=kitSelection([saved.hat,...(Array.isArray(saved.gear)?saved.gear:[])]);
 let items,draft,step,part,zone,mannequin,drawThumb,checking=0,busy=false;
 function equip(m){fitGear(m,saved.items,saved.colors||originalKit(selected))}
 function pressed(button,value){button.setAttribute('aria-pressed',String(value))}
 const options=kitModels.map((list,i)=>list.map(item=>{
  const button=document.createElement('button');
  button.dataset.model=item.id;
  button.innerHTML='<canvas width="168" height="126" aria-hidden="true"></canvas><b>'+item.brand+'</b><span>'+item.name+'</span>';
  button.onclick=()=>{
   if(items[i]===item.id)return;
   items=items.slice();items[i]=item.id;checked.delete(i);refresh()
  };
  return button
 }));
 function choices(){
  pending.length=0;
  if(grid.dataset.part!==String(part)){
   grid.dataset.part=part;grid.setAttribute('aria-label',kitParts[part][0]+'款式');
   grid.replaceChildren(...options[part])
  }
  // 改鏡片時帽型清單也要重畫。其餘款式僅受自身兩個色區影響。
  const signature=part===0?[items[1],...draft.slice(0,4)].join('.'):
   [part===1?items[0]:'',...draft.slice(2*part,2*part+2)].join('.');
  for(const button of options[part]){
   const art=button.firstElementChild,id=button.dataset.model;
   pressed(button,id===items[part]);
   if(art.dataset.paint!==signature)pending.push({art,id,signature})
  }
 }
 // 縮圖用兩塊即時色版，不另開 WebGL 或在手機上回讀六張畫面。
 const art=[
  '<path fill="var(--a)" d="M9 32Q8 7 34 5l17 4 11 10-15 5-1 9 19 8-6 11-37-2-12-9z"/><path fill="var(--b)" d="m10 22 19-12 16 3-20 7 17 4-20 7-13-2zM34 7l15 2 11 6 12 2-5 4-26-1zM29 33l24 6 14 1-5 11-21-1z"/><path fill="#242c32" d="m42 21 24 1-7 4-6 10-15-4zM10 36l20 4 8 10-16-1-11-8zM52 43h11l-3 5h-6z"/><path fill="#ea9c47" d="m43 24 16 1-5 8-13-3z"/><circle cx="35" cy="21" r="4" fill="#242c32"/><circle cx="35" cy="21" r="1.6" fill="#eee"/><path fill="#ffffff59" d="M16 15Q26 3 42 8L22 14z"/>',
  '<path fill="var(--b)" d="M4 20Q27 0 61 13l10 12-5 12-19-14-32 13-11-2z"/><path fill="#111920" d="m8 18 6-2 4 20-8 1zM15 16q27-7 52 0l5 7-4 18-15 5-10-8-9 8-17-4-6-22z"/><path fill="var(--a)" d="M17 20q23-7 51 0l-4 18-10 3-8-7h-6l-8 7-12-3z"/><path fill="#ffffff80" d="m19 21 16-3-11 17-3-1zM41 18h5l-8 11h-5z"/><path fill="#11151d44" d="m44 31 23-9-3 16-10 3z"/><path fill="#adb8b8" d="M5 23h5v6H5zM66 24h5v5h-5z"/>',
  '<path fill="var(--a)" d="M26 6l11 3 12-3 13 7 10 26-9 5-12-17 3 25H21l2-25-11 17-9-5 10-26z"/><path fill="var(--b)" d="m12 13 15-7-6 13-14 9zM48 6l14 7 5 15-14-9zM23 22l14 7 16-7-1 8-15 6-15-6z"/><path fill="#182027" d="m25 6 5-2 8 3 8-3 4 3-12 10zM2 40l10 4-3 5-8-5zM62 44l10-5 3 5-10 5z"/><path fill="#0003" d="m23 19 5 17-1 15h-6zM49 18l-5 32 10 2-3-26z"/>',
  '<path fill="var(--a)" d="M23 4h31l4 19 4 27-13 3-11-28-11 28-13-3 4-27z"/><path fill="#192127" d="M22 5h33v6H22zM15 46l13 3-1 5-13-3zM48 49l13-3 1 5-13 3z"/><path fill="var(--b)" d="M19 28l14 3-4 12-13-3zM44 31l14-3 3 12-13 3zM21 14l10 2-13 9zM55 14l-10 2 13 9z"/><path fill="#0004" d="m30 12 8 9-12 28-3-2zM43 12l5 27-10-18z"/><path fill="#fff9ea" d="M36 6h6v4h-6z"/>',
  '<path fill="var(--a)" d="M17 4h27l-3 22 8 11 17 5 2 9-31 2-6-4-17 2 3-15 4-6z"/><path fill="#1a2027" d="m14 45 16-1 8 4 30-2v6l-33 2-5-4-16 2zM17 4h27v5H17z"/><path fill="var(--b)" d="m30 9 15 1-4 18-10-2zM21 13l12 2v4l-12-2zM21 21l13 3v4l-13-3zM38 34l6-4 8 9-4 3zM54 39l12 3 1 4H52z"/><circle cx="28" cy="35" r="7" fill="#20262b"/><circle cx="28" cy="35" r="4" fill="var(--b)"/><path fill="#a9b8bb" d="M21 13h5v6h-5zM21 22h5v6h-5z"/>',
  '<g transform="rotate(21 38 27)"><path fill="var(--a)" d="M23 50 20 37 9 24l4-5 10 6V8l6-1 2 13V3h7l1 17 1-18 7 1v18l3-14 6 2-1 23-7 19z"/><path fill="var(--b)" d="m22 20 7-1 1 7-7 2zM32 18h6v8h-6zM40 18h7v8h-7zM49 20h6v8h-6zM23 30l17 6 12-6-3 7-10 4z"/><path fill="#161d24" d="m22 44 28 1-1 9-26-1z"/><path fill="var(--b)" d="M27 46h13v4H27z"/></g>'
 ];
 const bars=steps.map(()=>$('kitProgress').appendChild(document.createElement('i')));
 const tabs=steps.map(([i],j)=>{
  const button=document.createElement('button');
  button.innerHTML='<small>'+pad(j+1)+'</small><svg viewBox="0 0 76 56" aria-hidden="true">'+art[i]+'</svg><b>'+kitParts[i][0]+'</b>';
  button.onclick=()=>select(j);
  rack.append(button);return button
 });
 const swatches=palette.map(([color,name])=>{
  const button=document.createElement('button');
  button.style.backgroundColor=hex(color);button.title=name;button.setAttribute('aria-label',name);
  button.onclick=()=>change(color);$('kitColors').append(button);return button
 });
 zones.forEach((button,i)=>button.onclick=()=>{zone=i;refresh()});
 $('kitCustom').oninput=e=>change(parseInt(e.target.value.slice(1),16));
 function change(color){
  if(color===draft[part*2+zone])return;
  draft=draft.slice();draft[part*2+zone]=color;checked.delete(part);refresh()
 }
 function select(j){
  if(j!==step&&zoom>1&&!reduced.matches){
   fromFocus.copy(focalPoint);moveUntil=performance.now()+230
  }
  step=j;part=steps[j][0];zone=0;$('kitPanel').scrollTop=0;refresh()
 }
 function refresh(){
  const color=draft[part*2+zone],complete=checked.size===steps.length;
  $('kitError').hidden=true;
  $('kitPart').textContent=kitParts[part][0];
  $('kitCount').textContent=pad(step+1)+' / '+pad(steps.length);
  $('kitStatus').textContent=complete?'整裝完成':checked.has(part)?'已確認':kitModels[part].find(h=>h.id===items[part]).name;
  $('kitHint').textContent=complete?'裝備已就緒，按「去越野」回到車庫。':steps[step][1];
  $('kitApply').disabled=complete;
  choices();
  tabs.forEach((button,j)=>{
   const i=steps[j][0],done=checked.has(i);
   pressed(button,j===step);
   button.style.setProperty('--a',hex(draft[2*i]));button.style.setProperty('--b',hex(draft[2*i+1]));
   button.classList.toggle('done',done);
   button.firstChild.textContent=done?'✓':pad(j+1);
   button.setAttribute('aria-label',kitParts[i][0]+(done?' 已確認':''));
   bars[j].className=done?'done':j===step?'now':''
  });
  zones.forEach((button,i)=>{
   button.textContent=kitParts[part][i+1];pressed(button,i===zone);
   button.style.setProperty('--tone',hex(draft[part*2+i]))
  });
  swatches.forEach((button,i)=>pressed(button,color===palette[i][0]));
  $('kitTone').textContent=palette.find(([n])=>n===color)?.[1]||hex(color).toUpperCase();
  $('kitCustom').value=hex(color);
  fitGear(model(),items,draft);lastChoice=-1
 }
 function save(){
  if(saved.colors===draft&&items===saved.items)return true;
  try{localStorage.setItem(key,JSON.stringify({colors:draft,hat:items[0],gear:items.slice(1)}))}
  catch{
   $('kitError').textContent='無法儲存，請檢查瀏覽器的儲存權限。';
   $('kitError').hidden=false;
   $('kitPanel').scrollTop=$('kitPanel').scrollHeight;return false
  }
  saved.colors=draft;saved.items=items;return true
 }
 $('kitApply').onclick=async()=>{
  if(busy||!save())return;
  checked.add(part);refresh();
  if(!reduced.matches){
   busy=true;checking=performance.now();panel.inert=true;
   await new Promise(resolve=>setTimeout(resolve,740));
   panel.inert=false;checking=0;busy=false
  }
  for(let j=1;j<=steps.length;j++){
   const next=(step+j)%steps.length;
   if(!checked.has(steps[next][0])){select(next);break}
  }
  $(checked.size===steps.length?'kitBack':'kitApply').focus({preventScroll:true})
 };
 $('kitBack').onclick=async()=>{
  if(busy)return;
  if(!save()&&!await confirmAction('無法儲存裝備','返回車庫將放棄未儲存的變更。','放棄變更'))return;
  transition(false)
 };
 $('kitOpen').onclick=()=>{
  if(!busy&&mode==='garage'&&!washBay.active&&!active())transition(true)
 };
 const points=new Map(),focalPoint=V(),fromFocus=V();
 let moveUntil=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let yaw,elevation,zoom,previous;
 async function transition(enter){
  const menu=$('menu'),curtain=$('kitCurtain');
  busy=true;menu.inert=true;points.clear();mouse=null;spin=0;
  const animate=!reduced.matches&&curtain.animate;
  const at=x=>({transform:'translateX('+x+'%) skewX(-14deg)'}),dir=enter?1:-1;
  const wipe=async(a,b,easing)=>{
   const animation=curtain.animate([at(a),at(b)],{duration:260,easing,fill:'forwards'});
   try{await animation.finished}finally{curtain.style.transform=at(b).transform;animation.cancel()}
  };
  try{
   if(animate){curtain.hidden=false;await wipe(-dir*105,0,'ease-in')}
   if(enter){
    leaveGaragePreview();
    previous=cockpitView;
    if(previous)inspectBars();
    moveUntil=0;yaw=-2.83;elevation=.055;zoom=1;
    const m=model(),r=m.rider;
    resetHardware(m);
    mannequin??=fittingRoom();
    mannequin.room.add(r.torso,r.limbs);
    checked.clear();items=saved.items;draft=saved.colors||originalKit(selected);
    scaleBy(1);select(0)
   }else{
    pending.length=0;
    const m=model(),r=m.rider;
    m.frame.add(r.torso,r.limbs);
    equip(m);riderPose(m,0,0,0,0,startSeated);placeHands(m,0,true);resetHardware(m);
    if(previous)inspectBars()
   }
   panel.hidden=!enter;menu.classList.toggle('dressing',enter);
   if(enter)$('kitPanel').scrollTop=0;
   updateAudioMix(!enter);resize();displayGarage(0);lastChoice=-1;
   if(animate)await wipe(0,dir*105,'ease-out')
  }finally{
   curtain.hidden=true;menu.inert=false;busy=false;
   $(active()?'kitApply':'kitOpen').focus({preventScroll:true})
  }
 }
 function scaleBy(factor){
  zoom=clamp(zoom*factor,.78,3.4);
  $('kitHeading').classList.toggle('closeUp',zoom>1.45);
  $('kitScale').textContent=round(zoom*100)+'%';lastChoice=-1
 }
 function turn(amount){yaw+=amount;lastChoice=-1}
 for(const button of $('kitOrbit').querySelectorAll('[data-turn]'))button.onclick=()=>turn(Number(button.dataset.turn)*PI/8);
 for(const button of $('kitOrbit').querySelectorAll('[data-zoom]'))button.onclick=()=>scaleBy(1.2**Number(button.dataset.zoom));
 stage.onwheel=e=>{e.preventDefault();scaleBy(exp(-.0012*clamp(e.deltaY,-380,380)))};
 stage.onpointerdown=e=>{
  if(e.button||points.size>=2)return;
  stage.setPointerCapture(e.pointerId);points.set(e.pointerId,[gameX(e),gameY(e)])
 };
 stage.onpointermove=e=>{
  const before=points.get(e.pointerId);
  if(!before)return;
  const x=gameX(e),y=gameY(e);
  if(points.size===2){
   const [u,v]=[...points.values()].find(p=>p!==before);
   const distance=Math.hypot(before[0]-u,before[1]-v);
   if(distance>5)scaleBy(Math.hypot(x-u,y-v)/distance)
  }else{
   turn((x-before[0])*.011);
   elevation=clamp(elevation+(y-before[1])*.007,-.16,1.2)
  }
  points.set(e.pointerId,[x,y])
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>points.delete(e.pointerId);
 window.addEventListener('blur',()=>points.clear());
 function keydown(e){
  if(busy||e.altKey||e.ctrlKey||e.metaKey||e.target===$('kitCustom')&&e.code!=='Escape')return;
  switch(e.code){
   case 'Escape':if(!e.repeat)$('kitBack').click();break;
   case 'ArrowRight':turn(PI/18);break;
   case 'ArrowLeft':turn(-PI/18);break;
   case 'Equal':case 'NumpadAdd':scaleBy(1.12);break;
   case 'Minus':case 'NumpadSubtract':scaleBy(1/1.12);break;
   default:return
  }
  e.preventDefault()
 }
 function draw(){
  const bike=model(),W=innerWidth,H=innerHeight;
  if(pending.length){
   const {art,id,signature}=pending.shift();
   drawThumb??=gearThumbnails();
   drawThumb(art,part,id,items,draft);
   art.dataset.paint=signature;art.style.visibility=''
  }
  // 全身構圖固定；只有手動放大時，縮放中心才移向目前選取的部品。
  const center=V(0,.85,0),r=bike.rider,now=performance.now();
  const check=checking?sin(PI*clamp((now-checking)/740))**2:0;
  mannequin.stand(r,reduced.matches?0:now*.001,part,check);
  const target=[r.helm,r.helm,r.torso,r.legs[1].knee,r.legs[1].shaft,r.arms[1].knuckles][part];
  const focus=target.getWorldPosition(V());
  if(part===2)focus.y+=.24;
  if(part===3)focus.y+=.2;
  if(part===4)focus.y+=.12;
  if(part>=3)focus.x*=clamp(-sin(yaw)*4,-1,1);
  // 在放大狀態從帽子換到靴子時，平滑移動視線，保留倍率與方位。
  const remaining=moveUntil-performance.now();
  focalPoint.copy(focus);
  if(remaining>0)focalPoint.lerp(fromFocus,smooth(0,230,remaining));
  else moveUntil=0;
  center.lerp(focalPoint,smooth(1,2.15,zoom));
  const scale=zoom*min(previewW*.57,previewH*(previewH<345?.43:.455));
  const dist=H/(2*Math.tan(studio.fov*PI/360)*scale),radius=dist*cos(elevation);
  studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX,H*.5-previewY,W,H);
  studio.position.set(-sin(yaw)*radius,dist*sin(elevation),cos(yaw)*radius).add(center);
  studio.lookAt(center);applyCoat(bike,0);renderer.render(mannequin.room,studio)
 }
 return {get active(){return active()},get moving(){return active()&&(checking||moveUntil>0||pending.length>0)},equip,draw,keydown}
})();
