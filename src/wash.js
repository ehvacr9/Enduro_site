// 遮罩的上下兩半各存一側，RGBA 分別記錄預沖、泡沫、沖淨、吹乾。
const washBay=(()=>{
 const W=36,H=20,coverage=new Uint8Array(W*H*2*4);
 const mask=new T.DataTexture(coverage,W,H*2,T.RGBAFormat);
 mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
 const bay=group(garage),matte=0x334c52;
 const spray={z:0,y:.6,pressed:false};
 const guns=[$('waterGun'),$('foamGun'),$('airGun')],steps=[guns[0],guns[1],guns[0],guns[2]];
 const progress=[0,0];
 let entry=0,original,phase=0,side=0,equipped=false,pointer=null,turn=null;
 const cells=Array.from({length:W*H},(_,i)=>{
  const z=((i%W+.5)/W-.5)*2.5,y=(floor(i/W)+.5)*1.52/H;
  const wheel=(abs(z)-.73)**2+(y-.34)**2<.355**2;
  const body=wheel||(abs(z)<.54&&y>.26&&y<.98)||(abs(z)<1.03&&y>.76&&y<.97)||(z<-.25&&z>-.7&&y>.58&&y<1.25);
  return {z,y,body}
 });
 const bodyCount=cells.filter(c=>c.body).length;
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
 function showProgress(){
  const total=floor(100*washPass.value/steps.length);
  hudText('washPercent',total+'%');
  if($('washProgress').value!==total)$('washProgress').value=total;
  hudText('washRight','右側 '+floor(progress[0]*100)+'%');
  hudText('washLeft','左側 '+floor(progress[1]*100)+'%')
 }
 function update(){
  const complete=phase===steps.length,need=steps[phase];
  const rotate=!complete&&progress[side]===1;
  showProgress();
  for(const [i,el] of [...$('washSteps').children].entries()){
   el.classList.toggle('current',i===phase);el.classList.toggle('done',i<phase)
  }
  for(const gun of guns){
   gun.disabled=gun!==need;
   gun.setAttribute('aria-pressed',String(equipped&&gun===need))
  }
  $('washRight').classList.toggle('current',side===0);
  $('washLeft').classList.toggle('current',side===1);
  $('turnRight').disabled=$('turnLeft').disabled=entry<1||!!turn;
  $('washTurn').classList.toggle('ready',rotate&&!turn);
  const next=complete?'清洗完成，準備去越野！':
   rotate?'這面完成了，請旋轉車身':
   !equipped?'請拿取'+need.textContent.trim():
   '按住拖曳'+need.textContent.trim()+'，'+['沖濕車身','噴上泡沫','沖掉泡沫','吹乾車身'][phase];
  hudText('washStatus',turn?'正在旋轉車身':next)
 }
 function start(){
  if(!bay.children.length)build();
  original={azimuth,studioElevation,focusZoom};spin=0;mouse=null;
  coverage.fill(0);mask.needsUpdate=true;
  entry=phase=side=washPass.value=0;progress.fill(0);equipped=false;
  bay.visible=true;$('menu').classList.add('washing');
  update();resize()
 }
 function reset(){
  const m=models[selected];
  ({azimuth,studioElevation,focusZoom}=original);
  m.root.position.z=gShadow.position.z=m.bw.rotation.x=m.fw.rotation.x=0;
  m.root.rotation.y=gShadow.rotation.y=0;
  release();turn=original=null;bay.visible=false;washPass.value=-1;
  $('menu').classList.remove('washing');resize()
 }
 function rotate(dir){
  if(!bay.visible||turn||entry<1)return;
  release();turn={dir,t:0};update()
 }
 $('turnLeft').onclick=()=>rotate(-1);
 $('turnRight').onclick=()=>rotate(1);
 $('washExit').onclick=()=>endWash();
 function release(e){
  if(e&&e.pointerId!==pointer)return;
  pointer=null;spray.pressed=false;lastChoice=-1
 }
 function equip(gun){
  if(!bay.visible||steps[phase]!==gun)return;
  equipped=true;update()
 }
 // 可點選後在車上拖曳，也可從工具架直接拖到車上。
 for(const gun of guns){
  gun.onclick=()=>equip(gun);
  gun.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||gun.disabled)return;
   equip(gun);down(e)
  };
  gun.onpointermove=aim;
  gun.onlostpointercapture=gun.onpointercancel=gun.onpointerup=release
 }
 function down(e){
  if(!e.isPrimary||e.button!==0||pointer!==null||!equipped||turn||progress[side]===1)return;
  pointer=e.pointerId;e.currentTarget.setPointerCapture(pointer);aim(e)
 }
 function aim(e){
  if(e.pointerId!==pointer||entry<1)return;
  const v=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(studio);
  v.sub(studio.position);
  v.multiplyScalar((.13-studio.position.x)/v.x).add(studio.position);
  if(abs(v.z)>1.63||v.y<-.36||v.y>1.91){spray.pressed=false;lastChoice=-1;return}
  const z=clamp(v.z,-1.32,1.32),y=clamp(v.y,0,1.52);
  const prevZ=spray.pressed?spray.z:z,prevY=spray.pressed?spray.y:y;
  spray.pressed=true;spray.z=z;spray.y=y;
  paint(prevZ,prevY)
 }
 // 在車身座標中沿兩次指標事件間的線段掃過，快速拖曳也不會漏掉中間一截。
 function paint(prevZ,prevY){
  const flip=side?-1:1,z0=flip*prevZ,y0=prevY;
  const dz=flip*spray.z-z0,dy=spray.y-y0,length2=dz*dz+dy*dy;
  const offset=4*side*W*H+phase;
  let sum=0;
  for(let i=0;i<cells.length;i++){
   const {z,y,body}=cells[i],k=offset+4*i;
   const f=length2?clamp(((z-z0)*dz+(y-y0)*dy)/length2):0;
   const d2=(z-z0-dz*f)**2+(y-y0-dy*f)**2;
   if(d2<.22)coverage[k]=max(coverage[k],round(255*(1-smooth(.055,.22,d2))));
   if(body)sum+=coverage[k]
  }
  mask.needsUpdate=true;
  // 輪胎和車體覆蓋足夠便補齊邊緣，無須在空隙來回尋找最後幾個像素。
  const fraction=clamp(sum/(255*bodyCount*.84));
  if(fraction===progress[side])return;
  progress[side]=fraction;
  if(fraction===1){
   for(let i=0;i<cells.length;i++)coverage[offset+4*i]=255;
   release();
   if(progress[1-side]===1){
    equipped=false;phase++;
    if(phase===steps.length)coats[selected]=record.coat=dirtAmount.value=0;
    else progress.fill(0)
   }
  }
  washPass.value=phase===steps.length?phase:phase+(progress[0]+progress[1])/2;
  if(fraction===1)update();else showProgress()
 }
 function step(h){
  const m=models[selected];
  if(entry<1){
   entry=clamp(entry+h/1.42);
   const u=smooth(0,1,entry),distance=2.7*(1-u);
   bay.position.z=-distance*.75;
   m.root.position.z=gShadow.position.z=distance;
   m.fw.rotation.x=distance/m.frontR;m.bw.rotation.x=distance/m.rearR;
   azimuth=-PI/2-.27*(1-u);studioElevation=.16+.07*(1-u);focusZoom=.82+.15*u;
   if(entry===1)update();
   return true
  }
  if(turn){
   turn.t=clamp(turn.t+h/.64);
   m.root.rotation.y=gShadow.rotation.y=PI*(side+turn.dir*smooth(0,1,turn.t));
   if(turn.t===1){
    side=1-side;turn=null;
    m.root.rotation.y=gShadow.rotation.y=PI*side;update()
   }
   return true
  }
  return spray.pressed
 }
 return {mask,spray,start,reset,step,down,aim,release,rotate,get active(){return bay.visible}}
})();
