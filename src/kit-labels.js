// 穿裝備的標註固定分列兩側。引線使用已繪製的關節位置，不額外更新三維場景。
function kitLabels(pick){
 const layer=$('kitLabels'),svg=layer.firstElementChild,point=V(),other=V();
 const offsets=[.11,.105,.044,.068,.062,.04,.056,.055,.069];
 const labels=[
  [1,.09],[-1,.22],[-1,.397],[1,.704],[-1,.767],[1,.55],[1,.241],[-1,.584],[1,.397]
 ].map(([side,y],i)=>{
  const label=document.createElement('div');
  label.className=side>0?'right':'left';label.setAttribute('role','listitem');
  label.style.top=y*100+'%';
  label.innerHTML='<button type="button" aria-controls="kitPanel"><small>'+kitParts[i][0]+'</small><strong></strong></button>';
  const button=label.firstElementChild;
  button.onclick=e=>pick(i,e);
  layer.append(label);
  const link=document.createElementNS(svg.namespaceURI,'g');
  link.innerHTML='<path/><circle r="3"/>';svg.append(link);
  return {side,y,label,button,link,path:link.firstElementChild,dot:link.lastElementChild}
 });
 function update(worn,part){
  labels.forEach(({label,button,link},i)=>{
   const brand=document.createElement('span');brand.textContent=worn[i].brand+' ';
   button.lastElementChild.replaceChildren(brand,worn[i].name);
   button.setAttribute('aria-pressed',String(part===i));
   button.title=kitParts[i][0]+' · '+worn[i].brand+' '+worn[i].name;
   label.classList.toggle('active',part===i);link.classList.toggle('active',part===i)
  })
 }
 let previousW,previousH,inset,width,startLeft;
 function draw(r,scale,zoom,checking){
  const visible=zoom<=1.18&&!checking;
  layer.classList.toggle('clear',!visible);
  if(layer.inert===visible)layer.inert=!visible;
  if(!visible)return;
  const w=previewW,h=previewH;
  if(w!==previousW||h!==previousH){
   previousW=w;previousH=h;
   width=round(min(194,w*.245,h<360?126:175));
   inset=round(max(4,min(.092*w,w*.48-width-min(.57*w,.455*h)*.46)));
   layer.style.setProperty('--tag-width',width+'px');
   layer.style.setProperty('--tag-inset',inset+'px');
   const left=labels[1].label;
   startLeft=left.offsetLeft+left.offsetWidth
  }
  function project(out,node,y,z){
   return out.set(0,y,z).applyMatrix4(node.matrixWorld).project(studio)
  }
  labels.forEach(({side,y,path,dot},i)=>{
   if(i<2)project(point,r.helm,i===0?.095:0,i===0?0:-.14);
   else if(i===6)project(point,r.torso,.306,-.181);
   else{
    // 旋轉到另一側後，改指向靠近標註的那隻手或腳。
    const limbs=i===2||i===5||i===8?r.arms:r.legs,part=i===2?'a':i===3?'thigh':i===4?'shaft':i===7?'knee':i===8?'el':'knuckles';
    const height=i===4?.14:i===2?-.18:0;
    project(point,limbs[0][part],height,0);
    project(other,limbs[1][part],height,0);
    if(side*other.x>side*point.x)point.copy(other)
   }
   const start=side<0?startLeft:w-inset-width;
   const x=round(clamp((point.x+1)*innerWidth*.5+side*scale*offsets[i],4,w-4));
   // 投影使用全畫面座標，標註線則從提示列下方的試穿區開始。
   const end=round(clamp((1-point.y)*innerHeight*.5-previewTop,5,h-5)),top=round(h*y);
   const d='M'+start+' '+top+' H'+round(mix(start,x,.55))+' L'+x+' '+end;
   if(d!==path.getAttribute('d')){
    path.setAttribute('d',d);dot.setAttribute('cx',x);dot.setAttribute('cy',end)
   }
  })
 }
 return {update,draw}
}
