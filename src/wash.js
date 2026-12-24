// 洗車間只有一個固定場景。遮罩四個通道分別記錄沖濕、上泡、沖淨、吹乾的覆蓋位置。
const washBay=(()=>{
 const W=36,H=20,coverage=new Uint8Array(W*H*4);
 const mask=new T.DataTexture(coverage,W,H,T.RGBAFormat);
 mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
 const bay=group(garage),matte=0x334c52;
 const spray={z:0,y:.6,manual:false,pressed:false};
 let entry=0,exit=0,original,stepIndex=0;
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
 function start(){
  if(!bay.children.length)build();
  original={azimuth,studioElevation,focusZoom};spin=0;mouse=null;
  coverage.fill(0);mask.needsUpdate=true;
  entry=exit=stepIndex=0;spray.manual=spray.pressed=false;
  bay.visible=true;$('menu').classList.add('washing');
  $('washPanel').hidden=false;$('washAuto').disabled=false;
  $('washAuto').textContent='自行沖洗';$('washStatus').textContent='駛入洗車間';
  $('washProgress').value=0
 }
 function reset(){
  const m=models[selected];
  if(original)({azimuth,studioElevation,focusZoom}=original);
  m.root.position.z=gShadow.position.z=m.bw.rotation.x=m.fw.rotation.x=0;
  original=null;spray.pressed=bay.visible=false;
  $('menu').classList.remove('washing');$('washPanel').hidden=true
 }
 function mode(manual){
  spray.manual=manual;spray.pressed=false;
  $('washAuto').textContent=manual?'自動完成':'自行沖洗'
 }
 $('washAuto').onclick=()=>mode(!spray.manual);
 function aim(e){
  const v=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(studio);
  v.sub(studio.position);
  v.multiplyScalar((.13-studio.position.x)/v.x).add(studio.position);
  spray.z=clamp(v.z,-1.23,1.23);spray.y=clamp(v.y,.02,1.48)
 }
 function down(e){
  if(!e.isPrimary||entry<1||exit||e.button!==0)return;
  mode(true);spray.pressed=true;aim(e);$('drag').setPointerCapture(e.pointerId)
 }
 function step(h){
  const m=models[selected];
  if(entry<1){
   entry=clamp(entry+h/1.42);
   const u=smooth(0,1,entry);
   const distance=2.7*(1-u);
   bay.position.z=-distance*.75;
   m.root.position.z=gShadow.position.z=distance;
   m.fw.rotation.x=distance/m.frontR;m.bw.rotation.x=distance/m.rearR;
   azimuth=-PI/2-.27*(1-u);studioElevation=.16+.07*(1-u);focusZoom=.82+.15*u;
   if(entry<1)return
  }
  if(exit){
   exit+=h;
   if(exit>.94)endWash(true);
   return
  }
  const phase=stepIndex,auto=!spray.manual;
  const u=clamp(washClock/washDuration-phase);
  if(auto){
   spray.z=(phase%2?1-u:u)*2.9-1.45;
   spray.y=.74-.36*smooth(.58,1.15,abs(spray.z))+.26*sin(11*PI*u);
   washClock+=h
  }
  let total=0,done=0;
  for(let i=0;i<W*H;i++){
   const z=((i%W+.5)/W-.5)*2.5,y=(floor(i/W)+.5)*1.52/H,k=4*i+phase;
   const front=phase%2?z-spray.z:spray.z-z;
   const dist=hypot((z-spray.z)/.36,(y-spray.y)/.44);
   if(auto)coverage[k]=max(coverage[k],round(255*smooth(-.13,.13,front)));
   else if(spray.pressed&&dist<1)coverage[k]=min(255,coverage[k]+Math.ceil(h*1570*(1-dist*dist)));
   if(y<1.05||z<-.25&&y<1.36){total++;done+=coverage[k]/255}
  }
  mask.needsUpdate=true;
  const fraction=done/total;
  if(spray.manual)washClock=(phase+fraction*.98)*washDuration;
  const pass=auto?min(.999,u):fraction*.98;
  washPass.value=phase+pass;
  $('washProgress').value=pass;
  const label=(phase+1)+'/4　'+washSteps[phase]+'　'+round(pass*100)+'%';
  $('washStatus').textContent=label+(auto?'　拖曳接手':'　按住拖曳掃過全車');
  if(auto?washClock>=(phase+1)*washDuration:fraction>.84){
   for(let i=phase;i<coverage.length;i+=4)coverage[i]=255;
   washClock=++stepIndex*washDuration;
   if(stepIndex===4){
    exit=.001;washPass.value=3.999;$('washProgress').value=1;
    $('washAuto').disabled=true;$('washStatus').textContent='清洗完成　返回車庫'
   }else washLabel(stepIndex)
  }
 }
 return {mask,spray,start,reset,step,down,aim,get spraying(){return entry>=1&&!exit&&(!spray.manual||spray.pressed)}}
})();
