// 試穿沿用車庫的 WebGL 場景與騎乘關節。只有「儲存並套用」會更換目前使用的穿搭。
const wardrobe=(()=>{
 const key='ghk/rider-kit/1',panel=$('wardrobe'),stage=$('kitStage'),rack=$('kitRack');
 const zones=[...$('kitZones').children],slots=[...$('kitSlots').children];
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
   const data=JSON.parse(localStorage.getItem(key));
   if(Array.isArray(data?.looks)&&data.looks.length===slots.length&&data.looks.every(a=>a===null||valid(a))&&
    Number.isInteger(data.worn)&&valid(data.looks[data.worn]))return data
  }catch{}
  return {looks:slots.map(()=>null),worn:0}
 }
 let saved=read(),slot,part,zone,draft,baseline,busy=false;
 // 0.11 的 12 色陣列不變；舊紀錄與未知帽型均使用原來的頭盔。
 const findHat=id=>mxHelmets.find(h=>h.id===id)||mxHelmets[0];
 saved.hats=slots.map((_,i)=>findHat(saved.hats?.[i]).id);
 let hat,baseHat,drawThumb;
 const picker=$('helmetPicker'),hatButtons=[],pending=[];
 const active=()=>!panel.hidden,model=()=>models[selected],current=()=>saved.looks[saved.worn];
 const dirty=()=>hat!==baseHat||draft.some((v,i)=>v!==baseline[i]);
 function dress(m,id,colors){fitHelmet(m,id);paintRider(m,colors)}
 function equip(m){if(current())dress(m,saved.hats[saved.worn],current())}
 function pressed(button,value){button.setAttribute('aria-pressed',String(value))}
 function showPicker(show){
  picker.hidden=!show;$('kitEdit').hidden=show;
  $('kitPanel').scrollTop=0;pending.length=0;
  if(!show)return;
  const signature=draft.slice(0,4).join('.');
  hatButtons.forEach((button,i)=>{
   pressed(button,mxHelmets[i].id===hat);
   const art=button.firstElementChild;
   if(art.dataset.paint!==signature){
    art.style.visibility='hidden';pending.push({art,id:mxHelmets[i].id,signature})
   }
  });
  picker.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 function chooseHat(h){
  const fromPicker=!picker.hidden;
  hat=h.id;showPicker(false);refresh();
  if(fromPicker)$('helmetChoose').focus({preventScroll:true})
 }
 for(const h of mxHelmets){
  const button=document.createElement('button');
  button.dataset.helmet=h.id;
  button.innerHTML='<canvas width="168" height="126" aria-hidden="true"></canvas><b>'+h.brand+'</b><span>'+h.name+'</span>';
  button.onclick=()=>chooseHat(h);
  $('helmetGrid').append(button);hatButtons.push(button)
 }
 function cycleHat(n){
  const i=mxHelmets.findIndex(h=>h.id===hat);
  chooseHat(mxHelmets[(i+n+mxHelmets.length)%mxHelmets.length])
 }
 $('helmetPrev').onclick=()=>cycleHat(-1);$('helmetNext').onclick=()=>cycleHat(1);
 $('helmetChoose').onclick=()=>showPicker(true);
 $('helmetClose').onclick=()=>{showPicker(false);$('helmetChoose').focus({preventScroll:true})};
 // 縮圖用兩塊即時色版，不另開 WebGL 或在手機上回讀六張畫面。
 const art=[
  '<path fill="var(--a)" d="M9 32Q8 7 34 5l17 4 11 10-15 5-1 9 19 8-6 11-37-2-12-9z"/><path fill="var(--b)" d="m10 22 19-12 16 3-20 7 17 4-20 7-13-2zM34 7l15 2 11 6 12 2-5 4-26-1zM29 33l24 6 14 1-5 11-21-1z"/><path fill="#242c32" d="m42 21 24 1-7 4-6 10-15-4zM10 36l20 4 8 10-16-1-11-8zM52 43h11l-3 5h-6z"/><path fill="#ea9c47" d="m43 24 16 1-5 8-13-3z"/><circle cx="35" cy="21" r="4" fill="#242c32"/><circle cx="35" cy="21" r="1.6" fill="#eee"/><path fill="#ffffff59" d="M16 15Q26 3 42 8L22 14z"/>',
  '<path fill="var(--b)" d="M4 20Q27 0 61 13l10 12-5 12-19-14-32 13-11-2z"/><path fill="#111920" d="m8 18 6-2 4 20-8 1zM15 16q27-7 52 0l5 7-4 18-15 5-10-8-9 8-17-4-6-22z"/><path fill="var(--a)" d="M17 20q23-7 51 0l-4 18-10 3-8-7h-6l-8 7-12-3z"/><path fill="#ffffff80" d="m19 21 16-3-11 17-3-1zM41 18h5l-8 11h-5z"/><path fill="#11151d44" d="m44 31 23-9-3 16-10 3z"/><path fill="#adb8b8" d="M5 23h5v6H5zM66 24h5v5h-5z"/>',
  '<path fill="var(--a)" d="M26 6l11 3 12-3 13 7 10 26-9 5-12-17 3 25H21l2-25-11 17-9-5 10-26z"/><path fill="var(--b)" d="m12 13 15-7-6 13-14 9zM48 6l14 7 5 15-14-9zM23 22l14 7 16-7-1 8-15 6-15-6z"/><path fill="#182027" d="m25 6 5-2 8 3 8-3 4 3-12 10zM2 40l10 4-3 5-8-5zM62 44l10-5 3 5-10 5z"/><path fill="#0003" d="m23 19 5 17-1 15h-6zM49 18l-5 32 10 2-3-26z"/>',
  '<path fill="var(--a)" d="M23 4h31l4 19 4 27-13 3-11-28-11 28-13-3 4-27z"/><path fill="#192127" d="M22 5h33v6H22zM15 46l13 3-1 5-13-3zM48 49l13-3 1 5-13 3z"/><path fill="var(--b)" d="M19 28l14 3-4 12-13-3zM44 31l14-3 3 12-13 3zM21 14l10 2-13 9zM55 14l-10 2 13 9z"/><path fill="#0004" d="m30 12 8 9-12 28-3-2zM43 12l5 27-10-18z"/><path fill="#fff9ea" d="M36 6h6v4h-6z"/>',
  '<path fill="var(--a)" d="M17 4h27l-3 22 8 11 17 5 2 9-31 2-6-4-17 2 3-15 4-6z"/><path fill="#1a2027" d="m14 45 16-1 8 4 30-2v6l-33 2-5-4-16 2zM17 4h27v5H17z"/><path fill="var(--b)" d="m30 9 15 1-4 18-10-2zM21 13l12 2v4l-12-2zM21 21l13 3v4l-13-3zM38 34l6-4 8 9-4 3zM54 39l12 3 1 4H52z"/><circle cx="28" cy="35" r="7" fill="#20262b"/><circle cx="28" cy="35" r="4" fill="var(--b)"/><path fill="#a9b8bb" d="M21 13h5v6h-5zM21 22h5v6h-5z"/>',
  '<g transform="rotate(21 38 27)"><path fill="var(--a)" d="M23 50 20 37 9 24l4-5 10 6V8l6-1 2 13V3h7l1 17 1-18 7 1v18l3-14 6 2-1 23-7 19z"/><path fill="var(--b)" d="m22 20 7-1 1 7-7 2zM32 18h6v8h-6zM40 18h7v8h-7zM49 20h6v8h-6zM23 30l17 6 12-6-3 7-10 4z"/><path fill="#161d24" d="m22 44 28 1-1 9-26-1z"/><path fill="var(--b)" d="M27 46h13v4H27z"/></g>'
 ];
 const tabs=kitParts.map(([label],i)=>{
  const button=document.createElement('button');
  button.innerHTML='<svg viewBox="0 0 76 56" aria-hidden="true">'+art[i]+'</svg><b>'+label+'</b>';
  button.onclick=()=>{
   if(!picker.hidden)showPicker(false);
   if(i!==part&&zoom>1&&!reduced.matches){
    fromFocus.copy(focalPoint);moveUntil=performance.now()+230
   }
   part=i;zone=0;refresh()
  };
  rack.append(button);return button
 });
 const swatches=palette.map(([color,name])=>{
  const button=document.createElement('button');
  button.style.backgroundColor=hex(color);button.title=name;button.setAttribute('aria-label',name);
  button.onclick=()=>change(color);$('kitColors').append(button);return button
 });
 zones.forEach((button,i)=>button.onclick=()=>{zone=i;refresh()});
 $('kitMatch').onclick=()=>change(b.paint[0]);
 $('kitCustom').oninput=e=>change(parseInt(e.target.value.slice(1),16));
 $('kitUndo').onclick=()=>{draft=baseline;hat=baseHat;refresh()};
 function change(color){
  draft=draft.slice();draft[part*2+zone]=color;refresh()
 }
 function refresh(){
  const color=draft[part*2+zone],changed=dirty(),worn=slot===saved.worn&&!!current();
  $('kitError').hidden=true;
  $('kitPart').textContent=kitParts[part][0];
  $('kitCount').textContent=pad(part+1)+'  /  '+pad(kitParts.length);
  $('kitStatus').textContent=changed?'試穿中':worn?'已裝備':saved.looks[slot]?'已儲存':'新穿搭';
  $('helmetRow').hidden=part!==0;
  const item=findHat(hat);
  $('helmetChoose').querySelector('b').textContent=item.brand;
  $('helmetChoose').querySelector('span span').textContent=item.name;
  $('helmetChoose').setAttribute('aria-label','選擇帽型，目前為 '+item.brand+' '+item.name);
  tabs.forEach((button,i)=>{
   pressed(button,i===part);
   button.style.setProperty('--a',hex(draft[2*i]));button.style.setProperty('--b',hex(draft[2*i+1]));
   button.classList.toggle('edited',i===0&&hat!==baseHat||draft[2*i]!==baseline[2*i]||draft[2*i+1]!==baseline[2*i+1])
  });
  zones.forEach((button,i)=>{
   button.textContent=kitParts[part][i+1];pressed(button,i===zone);
   button.style.setProperty('--tone',hex(draft[part*2+i]))
  });
  swatches.forEach((button,i)=>pressed(button,color===palette[i][0]));
  $('kitTone').textContent=palette.find(([n])=>n===color)?.[1]||hex(color).toUpperCase();
  $('kitCustom').value=hex(color);
  $('kitMatch').style.setProperty('--tone',hex(b.paint[0]));
  slots.forEach((button,i)=>{
   pressed(button,i===slot);
   const look=saved.looks[i],equipped=look&&saved.worn===i;
   button.classList.toggle('worn',!!equipped);
   const savedHat=findHat(saved.hats[i]);
   button.title='穿搭 '+(i+1)+(equipped?' 已裝備':look?' 已儲存':' 空位')+(look?' · '+savedHat.brand+' '+savedHat.name:'');
   button.setAttribute('aria-label',button.title);
   const colors=i===slot&&changed?draft:look;
   button.innerHTML='<b>'+pad(i+1)+'</b>'+(colors?'<span>'+[0,2,4,6,8,10].map(j=>'<i style="background:'+hex(colors[j])+'"></i>').join('')+'</span>':'＋')
  });
  $('kitUndo').disabled=!changed;
  $('kitApply').firstChild.nodeValue=changed||!saved.looks[slot]?'儲存並套用 ':'套用裝備 ';
  dress(model(),hat,draft);lastChoice=-1
 }
 function select(i){
  slot=i;draft=baseline=saved.looks[i]||current()||originalKit(selected);
  hat=baseHat=saved.hats[saved.looks[i]?i:saved.worn];refresh()
 }
 function discard(){
  return confirmAction('放棄這次試穿？','尚未儲存的帽型與配色將會清除。','放棄變更')
 }
 slots.forEach((button,i)=>button.onclick=async()=>{
  if(slot===i||busy)return;
  // 選空位可直接另存試穿結果，原欄位不會被覆寫。
  if(!saved.looks[i]){slot=i;baseline=current()||originalKit(selected);baseHat=saved.hats[saved.worn];refresh();return}
  if(dirty()&&!(await discard()))return;
  select(i)
 });
 $('kitApply').onclick=()=>{
  if(busy)return;
  const looks=saved.looks.slice();looks[slot]=draft;
  const hats=saved.hats.slice();hats[slot]=hat;
  const next={worn:slot,looks,hats};
  try{localStorage.setItem(key,JSON.stringify(next))}
  catch{
   $('kitError').textContent='無法儲存穿搭，請確認瀏覽器允許網站儲存資料。';
   $('kitError').hidden=false;
   $('kitPanel').scrollTop=$('kitPanel').scrollHeight;return
  }
  saved=next;transition(false)
 };
 $('kitBack').onclick=async()=>{
  if(!busy&&(!dirty()||await discard()))transition(false)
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
    part=zone=moveUntil=0;yaw=-2.03;elevation=.14;zoom=1;
    resetHardware(model());pose(model(),0,0,0,0,0,0,0);benchMeter(model());
    riderPose(model(),0,0,0,0,startSeated);placeHands(model(),0,true);
    showPicker(false);select(saved.worn);scaleBy(1)
   }else{
    showPicker(false);resetHardware(model());dress(model(),saved.hats[saved.worn],current()||originalKit(selected));
    if(previous)inspectBars()
   }
   panel.hidden=!enter;menu.classList.toggle('dressing',enter);
   if(enter)$('kitPanel').scrollTop=0;
   resize();displayGarage(0);lastChoice=-1;
   if(animate)await wipe(0,dir*105,'ease-out')
  }finally{
   curtain.hidden=true;menu.inert=false;busy=false;
   $(active()?'kitBack':'kitOpen').focus({preventScroll:true})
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
  if(e.altKey||e.ctrlKey||e.metaKey||e.target===$('kitCustom')&&e.code!=='Escape')return;
  switch(e.code){
   case 'Escape':if(!e.repeat)$(picker.hidden?'kitBack':'helmetClose').click();break;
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
   drawThumb??=helmetThumbnails();
   drawThumb(art,bike.rider,id,draft);
   art.dataset.paint=signature;art.style.visibility=''
  }
  // 全身構圖固定；只有手動放大時，縮放中心才移向目前選取的部品。
  const center=V(0,.87,0),r=bike.rider;
  const target=[r.helm,r.helm,r.torso,r.legs[1].knee,r.legs[1].shaft,r.arms[1].knuckles][part];
  const focus=target.getWorldPosition(V());
  if(part===2)focus.y+=.24;
  if(part===4)focus.y+=.12;
  if(part>=3)focus.x*=clamp(-sin(yaw)*4,-1,1);
  // 在放大狀態從帽子換到靴子時，平滑移動視線，保留倍率與方位。
  const remaining=moveUntil-performance.now();
  focalPoint.copy(focus);
  if(remaining>0)focalPoint.lerp(fromFocus,smooth(0,230,remaining));
  else moveUntil=0;
  center.lerp(focalPoint,smooth(1,2.15,zoom));
  const scale=zoom*min(previewW*.36,previewH*.396);
  const dist=H/(2*Math.tan(studio.fov*PI/360)*scale),radius=dist*cos(elevation);
  studio.aspect=W/H;studio.setViewOffset(W,H,W*.5-previewX,H*.5-previewY,W,H);
  studio.position.set(-sin(yaw)*radius,dist*sin(elevation),cos(yaw)*radius).add(center);
  studio.lookAt(center);plume.draw(bike);applyCoat(bike,0);renderer.render(garage,studio)
 }
 return {get active(){return active()},get moving(){return active()&&(moveUntil>0||pending.length>0)},equip,draw,keydown}
})();
