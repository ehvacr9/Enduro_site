// 01～09 是部位編號。展架與存檔的索引分開，讓舊穿搭能沿用。
const wardrobe=(()=>{
 const key='ghk/rider-kit/2',panel=$('wardrobe'),stage=$('kitStage'),rack=$('kitRack');
 let labelTap=null;
 const grid=$('kitOptions'),labels=kitLabels((i,e)=>{
  if(busy||points.size||panel.classList.contains('guidedKit')||$('kitLabels').inert)return;
  if(e.detail&&labelTap!==e.currentTarget)return;
  labelTap=null;select(i)
 });
 // 護膝先於褲靴，硬殼護肘與胸甲採外穿。編號是參考順序，玩家仍可自由切換。
 const categories=[7,3,4,2,8,6,0,5,1];
 // 依 kitParts 的部位索引設定穿戴檢查動作、長度與兩段提示。
 const checks=[
  [2080,'扶穩帽體','檢查鬆動'],
  [1920,'理順鏡帶','檢查貼合'],
  [1760,'整理衣襬','抬肘前伸'],
  [1800,'調整腰頭','屈膝試蹲'],
  [1920,'左腳承重','右腳承重'],
  [2030,'調整腕口','試握拉桿'],
  [1960,'扣緊側帶','前伸檢查'],
  [2130,'屈膝就位','起身檢查'],
  [2160,'左臂彎伸','右臂彎伸']
 ];
 bindTurnedScroll($('kitPanel'),e=>!e.target.closest('#kitColors'));
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 const valid=a=>Array.isArray(a)&&(a.length===12||a.length===16||a.length===kitParts.length*2)&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=0xffffff);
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
 const saved=read(),pending=[];
 const active=()=>!panel.hidden,model=()=>models[selected];
 saved.items=kitSelection([saved.hat,...(Array.isArray(saved.gear)?saved.gear:[])]);
 saved.finishes=readKitFinishes(saved);
 saved.colors=kitColorsFor(saved.items,saved.finishes);
 let items,draft,finishes,part,mannequin,drawThumb,checking=0,busy=false;
 function equip(m){fitGear(m,saved.items,saved.colors)}
 function pressed(button,value){button.setAttribute('aria-pressed',String(value))}
 const options=kitModels.map((list,i)=>list.map(item=>{
  const button=document.createElement('button');
  button.dataset.model=item.id;
  button.innerHTML='<canvas width="168" height="126" aria-hidden="true"></canvas><b>'+item.brand+'</b><span>'+item.name+'</span>';
  button.onclick=()=>{
   if(items[i]===item.id)return;
   items=items.slice();items[i]=item.id;refresh()
  };
  return button
 }));
 function choices(){
  pending.length=0;
  if(grid.dataset.part!==String(part)){
   grid.dataset.part=part;grid.setAttribute('aria-label',kitParts[part][0]+'款式');
   grid.replaceChildren(...options[part])
  }
  queueArt(part,items,draft,finishes,true)
 }
 function queueArt(part,items,draft,finishes,visible){
  for(const button of options[part]){
   const art=button.firstElementChild,id=button.dataset.model;
   // 同款式的縮圖沿用自己的配色。頭部同時包含安全帽和風鏡。
   const paint=kitPaint(finishes,part,id),colors=draft.slice();
   colors[2*part]=paint.main;colors[2*part+1]=paint.accent;
   const signature=part<2?[items[1-part],...colors.slice(0,4)].join('.'):
    [paint.main,paint.accent].join('.');
   if(visible)pressed(button,id===items[part]);
   if(art.dataset.paint!==signature){
    art.style.visibility='hidden';pending.push({art,id,signature,colors,part,items})
   }else art.style.visibility=''

  }
 }
 function drawNext(){
  const {art,id,signature,colors,part,items}=pending.shift();
  drawThumb(art,part,id,items,colors);
  art.dataset.paint=signature;art.style.visibility=''
 }
 // 先建全部款式和目前穿搭的縮圖。其他帽鏡組合在試穿時由 helmetShape 按需快取。
 function* prepare(){
  mannequin=fittingRoom();drawThumb=gearThumbnails();
  for(const item of kitModels[4]){
   gearShape('boot',item.id,-1);yield
  }
  for(const item of kitModels[5]){
   gearShape('grip',item.id,-1);gearShape('grip',item.id,1);gearShape('kickGrip',item.id,1);yield
  }
  for(let part=0;part<options.length;part++){
   queueArt(part,saved.items,saved.colors,saved.finishes,false);
   while(pending.length){if(!drawThumb.batch(pending))drawNext();yield}
  }
 }
 // 分類圖示沿用即時主副色。
 const art=[
  '<path fill="var(--a)" d="M9 32Q8 7 34 5l17 4 11 10-15 5-1 9 19 8-6 11-37-2-12-9z"/><path fill="var(--visor)" d="m10 22 19-12 16 3-20 7 17 4-20 7-13-2zM34 7l15 2 11 6 12 2-5 4-26-1z"/><path fill="var(--b)" d="m31 42 31 3-2 5-20-1z"/><path fill="#242c32" d="m42 21 24 1-7 4-6 10-15-4zM10 36l20 4 8 10-16-1-11-8zM52 43h11l-3 5h-6z"/><path fill="var(--lens)" d="m43 24 16 1-5 8-13-3z"/><circle cx="35" cy="21" r="4" fill="#242c32"/><circle cx="35" cy="21" r="1.6" fill="#eee"/><path fill="#ffffff59" d="M16 15Q26 3 42 8L22 14z"/>',
  '<path fill="var(--b)" d="M4 20Q27 0 61 13l10 12-5 12-19-14-32 13-11-2z"/><path fill="#111920" d="m8 18 6-2 4 20-8 1zM15 16q27-7 52 0l5 7-4 18-15 5-10-8-9 8-17-4-6-22z"/><path fill="var(--a)" d="M17 20q23-7 51 0l-4 18-10 3-8-7h-6l-8 7-12-3z"/><path fill="#ffffff80" d="m19 21 16-3-11 17-3-1zM41 18h5l-8 11h-5z"/><path fill="#11151d44" d="m44 31 23-9-3 16-10 3z"/><path fill="#adb8b8" d="M5 23h5v6H5zM66 24h5v5h-5z"/>',
  '<path fill="var(--a)" d="M26 6l11 3 12-3 13 7 10 26-9 5-12-17 3 25H21l2-25-11 17-9-5 10-26z"/><path fill="var(--b)" d="m12 13 15-7-6 13-14 9zM48 6l14 7 5 15-14-9zM23 22l14 7 16-7-1 8-15 6-15-6z"/><path fill="#182027" d="m25 6 5-2 8 3 8-3 4 3-12 10zM2 40l10 4-3 5-8-5zM62 44l10-5 3 5-10 5z"/><path fill="#0003" d="m23 19 5 17-1 15h-6zM49 18l-5 32 10 2-3-26z"/>',
  '<path fill="var(--a)" d="M23 4h31l4 19 4 27-13 3-11-28-11 28-13-3 4-27z"/><path fill="#192127" d="M22 5h33v6H22zM15 46l13 3-1 5-13-3zM48 49l13-3 1 5-13 3z"/><path fill="var(--b)" d="M19 28l14 3-4 12-13-3zM44 31l14-3 3 12-13 3zM21 14l10 2-13 9zM55 14l-10 2 13 9z"/><path fill="#0004" d="m30 12 8 9-12 28-3-2zM43 12l5 27-10-18z"/><path fill="#fff9ea" d="M36 6h6v4h-6z"/>',
  '<path fill="var(--a)" d="M17 4h27l-3 22 8 11 17 5 2 9-31 2-6-4-17 2 3-15 4-6z"/><path fill="#1a2027" d="m14 45 16-1 8 4 30-2v6l-33 2-5-4-16 2zM17 4h27v5H17z"/><path fill="var(--b)" d="m30 9 15 1-4 18-10-2zM21 13l12 2v4l-12-2zM21 21l13 3v4l-13-3zM38 34l6-4 8 9-4 3zM54 39l12 3 1 4H52z"/><circle cx="28" cy="35" r="7" fill="#20262b"/><circle cx="28" cy="35" r="4" fill="var(--b)"/><path fill="#a9b8bb" d="M21 13h5v6h-5zM21 22h5v6h-5z"/>',
  '<g transform="rotate(21 38 27)"><path fill="var(--a)" d="M23 50 20 37 9 24l4-5 10 6V8l6-1 2 13V3h7l1 17 1-18 7 1v18l3-14 6 2-1 23-7 19z"/><path fill="var(--b)" d="m22 20 7-1 1 7-7 2zM32 18h6v8h-6zM40 18h7v8h-7zM49 20h6v8h-6zM23 30l17 6 12-6-3 7-10 4z"/><path fill="#161d24" d="m22 44 28 1-1 9-26-1z"/><path fill="var(--b)" d="M27 46h13v4H27z"/></g>',
  '<path fill="var(--b)" d="M11 15 25 5l6 2 7 7 8-7 6-2 14 11-4 11-6-1-2 23-16 4-17-4-2-23-5 2z"/><path fill="#172329" d="M21 8l10 12h14L55 8l5 10-5 22-17 7-17-7-5-22z"/><path fill="var(--a)" d="m19 14 12 6h14l12-6-3 16-16 7-16-7zM22 34l16 7 16-7v6l-16 7-16-7z"/><path fill="#fff" d="M28 24h20l-10 7z" opacity=".85"/>',
  '<g transform="rotate(12 38 28)"><path fill="var(--b)" d="M22 4h30l5 14-4 15-6 19H28l-6-20-4-15z"/><path fill="#152129" d="M25 7h24l7 12-4 10-14 7-14-7-5-11zM27 35l11 5 12-5-4 13H30z"/><path fill="var(--a)" d="M29 10h17l6 9-4 7-10 5-11-5-4-8z"/><path fill="#fff" opacity=".83" d="M28 14h19l-2 3H30zM33 22h10l-5 4z"/><circle fill="#bfcacb" cx="18" cy="21" r="3"/><circle fill="#bfcacb" cx="57" cy="21" r="3"/></g>',
  '<g transform="rotate(-24 38 28)"><path fill="var(--b)" d="M11 8l23-4 9 11 24 9-4 21-25 3-17-6z"/><path fill="#141e24" d="M18 11l14-3 6 9-12 7zM46 21l17 5-2 15-16-2z"/><path fill="var(--a)" d="M23 25l11-10 12 5 4 15-11 11-13-3z"/><path fill="#cbd3d2" d="M16 12l15-4 2 4-15 5zM53 23l5 2-2 14-5-1zM28 27h16l-8 7z"/><circle cx="35" cy="39" r="3" fill="#111820"/></g>'
 ];
 const tabs=categories.map((i,j)=>{
  const button=document.createElement('button');
  button.innerHTML='<svg viewBox="0 0 76 56" aria-hidden="true">'+art[i]+'</svg><span><small>'+pad(j+1)+'</small><b>'+kitParts[i][0]+'</b></span>';
  button.onclick=()=>select(i);
  rack.append(button);return button
 });
 const palette=$('kitColors'),tone=$('kitTone');
 let displayed,swatchDrag;
 function describe(paint){
  tone.textContent=paint.name;tone.title=paint.label
 }
 function restoreTone(){describe(kitPaint(finishes,part,items[part]))}
 function edges(){
  palette.classList.toggle('before',palette.scrollLeft>1);
  palette.classList.toggle('after',palette.scrollWidth-palette.clientWidth-palette.scrollLeft>1)
 }
 function reveal(button){
  if(!button)return;
  const x=button.offsetLeft,w=button.offsetWidth,end=x+w,view=palette.clientWidth;
  if(x<palette.scrollLeft+w*.4||end>palette.scrollLeft+view-w*.4)
   palette.scrollLeft=x-(view-w)/2;
  edges()
 }
 palette.onscroll=edges;
 new ResizeObserver(()=>reveal(palette.querySelector('[aria-pressed=true]'))).observe(palette);
 palette.onwheel=e=>{
  if(e.ctrlKey||palette.scrollWidth<=palette.clientWidth)return;
  const delta=abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY;
  if(!delta)return;
  e.preventDefault();e.stopPropagation();
  palette.scrollLeft+=delta*(e.deltaMode===1?16:e.deltaMode===2?palette.clientWidth:1)
 };
 // 在直拿手機的旋轉畫面使用遊戲座標，避免左右滑動同時捲動整個面板。
 palette.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  swatchDrag={id:e.pointerId,x:gameX(e),y:gameY(e),left:palette.scrollLeft,top:$('kitPanel').scrollTop}
 };
 palette.onpointermove=e=>{
  if(swatchDrag?.id!==e.pointerId)return;
  const dx=swatchDrag.x-gameX(e),dy=swatchDrag.y-gameY(e);
  if(!swatchDrag.axis){
   if(max(abs(dx),abs(dy))<6)return;
   swatchDrag.axis=abs(dx)>=abs(dy)?'x':'y';
   palette.setPointerCapture(e.pointerId);palette.classList.add('dragging');restoreTone()
  }
  if(swatchDrag.axis==='x')palette.scrollLeft=swatchDrag.left+dx;
  else $('kitPanel').scrollTop=swatchDrag.top+dy
 };
 palette.onpointerup=palette.onpointercancel=palette.onlostpointercapture=e=>{
  if(swatchDrag?.id===e.pointerId){swatchDrag=null;palette.classList.remove('dragging')}
 };
 palette.onpointerleave=restoreTone;
 palette.onfocusout=restoreTone;
 palette.onkeydown=e=>{
  const i=Array.prototype.indexOf.call(palette.children,e.target);
  const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:palette.children.length-1}[e.key];
  if(next===undefined)return;
  e.preventDefault();e.stopPropagation();
  palette.children[next]?.focus({preventScroll:true})
 };
 function showFinishes(item){
  const id=item.id,paints=kitFinishes[part][id],selected=kitPaint(finishes,part,id);
  const change=displayed!==paints;
  if(change){
   displayed=paints;
   palette.classList.toggle('overflow',paints.length>6);
   palette.setAttribute('aria-label',item.brand+' '+item.name+' 原廠配色');
   palette.replaceChildren(...paints.map(paint=>{
    const button=document.createElement('button');
    button.dataset.finish=paint.id;
    if(paint.print)button.classList.add('print');
    button.title=paint.name+' · '+paint.label;
    button.setAttribute('aria-label',button.title);
    button.style.setProperty('--main',hex(paint.main));
    button.style.setProperty('--accent',hex(paint.accent));
    if(paint.detail!==undefined)button.style.setProperty('--detail',hex(paint.detail));
    button.onpointerenter=e=>{if(e.pointerType!=='touch'&&!swatchDrag)describe(paint)};
    button.onpointerleave=restoreTone;
    button.onfocus=()=>{if(!swatchDrag){describe(paint);reveal(button)}};
    button.onclick=()=>{
     describe(paint);reveal(button);
     if(finishes[part][id]===paint.id)return;
     finishes=finishes.slice();
     finishes[part]={...finishes[part],[id]:paint.id};
     refresh()
    };
    return button
   }));
   palette.scrollLeft=0
  }
  describe(selected);
  paints.forEach((paint,i)=>pressed(palette.children[i],paint===selected));
  if(change)reveal(palette.children[paints.indexOf(selected)])
 }
 function select(i){
  if(i!==part&&zoom>1){
   followPart=true;fromPan.copy(pan);moveUntil=reduced.matches?0:performance.now()+230
  }
  part=i;$('kitPanel').scrollTop=0;refresh()
 }
 function refresh(){
  draft=kitColorsFor(items,finishes);
  $('kitApply').disabled=!hasChanges();
  $('kitError').hidden=true;
  $('kitNumber').textContent=pad(categories.indexOf(part)+1);
  $('kitPart').textContent=kitParts[part][0];
  const worn=kitModels.map((list,i)=>list.find(item=>item.id===items[i]));
  $('kitStatus').textContent=worn[part].brand+' '+worn[part].name;
  labels.update(worn,part);
  choices();
  tabs.forEach((button,j)=>{
   const i=categories[j];
   pressed(button,i===part);
   button.style.setProperty('--a',hex(draft[2*i]));button.style.setProperty('--b',hex(draft[2*i+1]));
   if(i===0){
    button.style.setProperty('--visor',hex(items[0]==='oneal-3'?draft[0]:draft[1]));
    button.style.setProperty('--lens',hex(draft[2]))
   }
  });
  showFinishes(worn[part]);
  fitGear(model(),items,draft);lastChoice=-1
 }
 function hasChanges(){
  // 比對實際款式與每款記住的色號，換回原樣就不用提醒。
  return items.some((id,i)=>id!==saved.items[i])||
   finishes.some((colors,i)=>colors!==saved.finishes[i]&&
    kitModels[i].some(({id})=>colors[id]!==saved.finishes[i][id]))
 }
 function save(){
  if(!hasChanges())return false;
  const solid=finishes[0]['oneal-3'];
  try{localStorage.setItem(key,JSON.stringify({colors:draft,hat:items[0],gear:items.slice(1),solid,finishes}))}
  catch{
   $('kitError').textContent='無法儲存，請檢查瀏覽器的儲存權限。';
   $('kitError').hidden=false;
   $('kitPanel').scrollTop=$('kitPanel').scrollHeight;return false
  }
  saved.colors=draft;saved.items=items;saved.finishes=finishes;return true
 }
 $('kitApply').onclick=async()=>{
  if(busy||!save())return;
  $('kitApply').disabled=true;
  $('kitError').hidden=true;
  if(reduced.matches){
   $('kitStatus').textContent='已儲存';
   $('kitBack').focus({preventScroll:true});
   return
  }
  busy=true;checking=performance.now();panel.inert=true;
  try{await new Promise(resolve=>setTimeout(resolve,checks[part][0]))}
  finally{
   panel.inert=false;checking=0;busy=false;refresh();
   $('kitBack').focus({preventScroll:true})
  }
 };
 $('kitBack').onclick=async()=>{
  if(busy)return;
  if(hasChanges()&&!await confirmAction('裝備尚未儲存','離開會沿用原本的裝備。想保留變更，請回到試穿畫面按「儲存」。','放棄並離開','繼續試穿'))return;
  transition(false)
 };
 $('kitOpen').onclick=()=>{
  if(!busy&&mode==='garage'&&!washBay.active&&!active())transition(true)
 };
 const points=new Map(),pan=new T.Vector2(),fromPan=new T.Vector2();
 let moveUntil=0,followPart=true,pinch=null,drag=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let yaw,elevation,zoom,previous;
 function restore(){
  items=saved.items;finishes=saved.finishes;resetZoom();displayed=null;
  // 導覽以已穿戴的越野帽展示色票，平常進入仍由第一個部位開始。
  select(panel.classList.contains('guidedKit')?0:categories[0])
 }
 async function transition(enter){
  const menu=$('menu');
  busy=true;clearGesture();mouse=null;spin=0;
  try{
   await garageFade(()=>{
    if(enter){
     leaveGaragePreview();
     previous=cockpitView;
     if(previous)inspectBars();
     yaw=-2.83;elevation=.055;
     const m=model(),r=m.rider;
     resetHardware(m);

     mannequin.room.add(r.torso,r.limbs);
     restore()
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
   })
  }finally{
   busy=false;
   $(active()?'kitBack':'kitOpen').focus({preventScroll:true})
  }
  orientationGuide.did(enter?'kitOpen':'kitBack')
 }
 function setZoom(value){
  zoom=clamp(value,.78,3.4);
  $('kitHeading').classList.toggle('closeUp',zoom>1.45);
  $('kitScale').textContent=round(zoom*100)+'%';lastChoice=-1
 }
 function resetZoom(){
  moveUntil=0;followPart=true;pan.set(0,0);setZoom(1)
 }
 // 位移用試穿區寬高的比例表示。限制空白邊緣，縮回原大時回到全身構圖。
 function limitPan(){
  const margin=abs(zoom-1)*.51,side=min(margin,.4);
  pan.set(clamp(pan.x,-side,side),clamp(pan.y,-margin,margin))
 }
 function anchor(x,y){
  return {x,y,zoom,px:pan.x,py:pan.y}
 }
 function zoomAt(start,factor,x=start.x,y=start.y){
  moveUntil=0;followPart=false;
  setZoom(start.zoom*factor);
  // 讓手勢開始時位於游標或雙指中點下的像素，跟著目前的中點移動。
  const ratio=zoom/start.zoom;
  pan.x=(x-previewX)/previewW+ratio*(start.px-(start.x-previewX)/previewW);
  pan.y=(y-previewY)/previewH+ratio*(start.py-(start.y-previewY)/previewH);
  limitPan()
 }
 function scaleBy(factor){
  if(zoom<=1||followPart){
   followPart=true;setZoom(zoom*factor);
   if(zoom<=1)pan.set(0,0)
  }else zoomAt(anchor(previewX,previewY),factor)
 }
 function turn(amount){yaw+=amount;lastChoice=-1}
 $('kitReset').onclick=resetZoom;
 for(const button of $('kitOrbit').querySelectorAll('[data-turn]'))button.onclick=()=>turn(Number(button.dataset.turn)*PI/8);
 for(const button of $('kitOrbit').querySelectorAll('[data-zoom]'))button.onclick=()=>scaleBy(1.2**Number(button.dataset.zoom));
 stage.onwheel=e=>{
  e.preventDefault();
  if(busy||points.size||!e.deltaY)return;
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?previewH:1);
  zoomAt(anchor(gameX(e),gameY(e)),exp(-.0012*clamp(pixels,-380,380)))
 };
 function fingers(){
  const [a,b]=points.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:max(32,hypot(a.x-b.x,a.y-b.y))}
 }
 // 兩根手指會分別送出 pointermove。繪製前只取一對位置，避免把平移的前半段當成捏合。
 function applyPinch(){
  if(!pinch?.pending)return;
  pinch.pending=false;
  const mid=fingers(),{start,prev}=pinch;
  const spanChange=abs(mid.span-start.span),travel=hypot(mid.x-start.x,mid.y-start.y);
  // 分開辨認變距與平移。初次動作幅度很小時漸進跟隨，跨過門檻後可直接反向操作。
  const stretch=pinch.stretch?1:smooth(7,24,spanChange);
  const slide=pinch.slide?1:smooth(2,10,travel);
  if(stretch===1)pinch.stretch=true;
  if(slide===1)pinch.slide=true;
  const x=mix(start.x,mid.x,slide),y=mix(start.y,mid.y,slide),span=mix(start.span,mid.span,stretch);
  if(x===prev.x&&y===prev.y&&span===prev.span)return;
  // 每次從當前畫面接續，碰到縮放或平移上限後不累積額外的手指行程。
  zoomAt(anchor(prev.x,prev.y),span/prev.span,x,y);
  pinch.prev={x,y,span}
 }
 function beginDrag(point,slop){
  drag={x:point.x,y:point.y,slop}
 }
 // 在看人偶時，另一根手指若落到工具列、裝備或儲存鍵，不讓它觸發按鈕。
 panel.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!points.size||stage.contains(e.target))return;
  e.preventDefault();e.stopPropagation();stage.setPointerCapture(e.pointerId)
 },true);
 panel.addEventListener('touchstart',e=>{
  if(e.touches.length>1&&e.cancelable)e.preventDefault()
 },{capture:true,passive:false});
 stage.onpointerdown=e=>{
  if(busy||e.button||points.size>=2)return;
  const point={x:gameX(e),y:gameY(e)};
  // 從標籤也能拖曳和雙指縮放。只有沒拖動的單指點按才會選部位。
  labelTap=points.size?null:e.target.closest('#kitLabels button');
  (labelTap||stage).setPointerCapture(e.pointerId);points.set(e.pointerId,point);
  if(points.size===2){
   const start=fingers();
   pinch={start,prev:start};drag=null;
   moveUntil=0;followPart=false
  }else beginDrag(point,e.pointerType==='touch'?5:labelTap?3:0)
 };
 stage.onpointermove=e=>{
  const point=points.get(e.pointerId);
  if(!point)return;
  point.x=gameX(e);point.y=gameY(e);
  if(pinch){pinch.pending=true;lastChoice=-1;return}
  const dx=point.x-drag.x,dy=point.y-drag.y,d=hypot(dx,dy);
  if(d<=drag.slop)return;
  labelTap=null;
  // 扣除起始抖動，避免接手的第一幀補轉整段距離。放大時降低單指旋轉靈敏度。
  const gain=(1-drag.slop/d)/(e.pointerType==='touch'?sqrt(max(1,zoom)):1);
  drag.x=point.x;drag.y=point.y;drag.slop=0;
  turn(dx*.011*gain);
  elevation=clamp(elevation+dy*.007*gain,-.16,1.2)
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
  if(!points.has(e.pointerId))return;
  if(e.type==='pointerup')applyPinch();
  points.delete(e.pointerId);pinch=null;drag=null;
  // 放開任一指皆以留下的手指重新起算，抬指微移不旋轉，繼續拖曳則可直接接手。
  if(points.size)beginDrag(points.values().next().value,8)
 };
 function clearGesture(){points.clear();pinch=null;drag=null;labelTap=null}
 window.addEventListener('blur',clearGesture);
 window.addEventListener('resize',clearGesture);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGesture()});
 function keydown(e){
  if(busy||e.altKey||e.ctrlKey||e.metaKey)return;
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
  applyPinch();
  const bike=model(),W=innerWidth,H=innerHeight;
  if(pending.length)drawNext();
  // 固定相機距離，縮放整個投影，避免帽簷和靴尖因景深不同而偏離游標。
  const center=V(0,.85,0),r=bike.rider,now=performance.now();
  const check=checking?clamp((now-checking)/checks[part][0]):0;
  if(checking)hudText('kitStatus',checks[part][check<.47?1:2]);
  mannequin.stand(r,reduced.matches?0:now*.001,part,check);
  // 極窄的橫向視窗留兩欄給完整型號，不改變縮放倍率或手勢定位。
  const scale=min(previewW*.57,previewH*(previewH<345?.43:.455),max(previewW*.29,(previewW-208)/.88));
  const dist=H/(2*Math.tan(studio.fov*PI/360)*scale),radius=dist*cos(elevation);
  studio.position.set(-sin(yaw)*radius,dist*sin(elevation),cos(yaw)*radius).add(center);
  studio.lookAt(center);
  if(followPart&&zoom>1){
   // 按加減鍵或切換部位時，才使用關節位置帶動視線。
   const target=[r.helm,r.helm,r.torso,r.legs[1].knee,r.legs[1].shaft,r.arms[1].knuckles,r.torso,r.legs[1].knee,r.arms[1].el][part];
   const focus=target.getWorldPosition(V());
   if(part===2||part===6)focus.y+=.24;
   if(part===3)focus.y+=.2;
   if(part===4)focus.y+=.12;
   if(part>=3)focus.x*=clamp(-sin(yaw)*4,-1,1);
   studio.updateMatrixWorld();
   focus.applyMatrix4(studio.matrixWorldInverse);
   const k=zoom*scale*dist/(-focus.z)*smooth(1,2.15,zoom);
   pan.set(-focus.x*k/previewW,focus.y*k/previewH);
   if(moveUntil>now)pan.lerp(fromPan,smooth(0,230,moveUntil-now));
   else moveUntil=0;
   limitPan()
  }else moveUntil=0;
  studio.setViewOffset(W*zoom,H*zoom,W*zoom*.5-previewX-pan.x*previewW,H*zoom*.5-previewY-pan.y*previewH,W,H);
  applyCoat(bike,0);renderer.render(mannequin.room,studio);
  labels.draw(r,scale,zoom,checking,pan.x)
 }
 function starterKit(ids){
  items=kitSelection(ids);finishes=saved.finishes;draft=kitColorsFor(items,finishes);
  return !hasChanges()||save()
 }
 return {tryStarter(m,ids){fitGear(m,ids,kitColorsFor(ids,saved.finishes))},starterKit,outfit:()=>packOutfit(saved.items,saved.finishes),get active(){return active()},get moving(){return active()&&(checking||moveUntil>0||pending.length>0)},equip,draw,keydown,prepare}
})();
