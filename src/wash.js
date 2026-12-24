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
  gain.gain.setTargetAtTime([1.65,1.9,2.5][i],audio.currentTime,.015);
  source.onended=()=>{source.disconnect();gain.disconnect()};
  voice={source,gain,started:audio.currentTime};source.start()
 }
 return {prepare,play,stop,get playing(){return !!voice}}
})();
const washTime={value:0};
// 右、尾、左、頭四張遮罩共享一個紋理，每面 RGBA 分別記錄四步。
const washBay=(()=>{
 const W=36,H=20,coverage=new Uint8Array(W*H*4*4),shown=new Uint8Array(coverage.length);
 const mask=new T.DataTexture(shown,W,H*4,T.RGBAFormat);
 mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
 const bay=group(garage),matte=0x334c52;
 const spray={z:0,y:.6,tipZ:0,tipY:.6,force:0,pulse:0,gun:0,end:false,pressed:false};
 let pending=false,finishing=false,nextDrop=0;
 const guns=[$('waterGun'),$('foamGun'),$('airGun')],steps=[guns[0],guns[1],guns[0],guns[2]];
 const progress=[0,0,0,0];
 let entry=0,original,phase=0,side=0,equipped=false,pointer=null,turn=null;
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
 const cursors=guns.map(gun=>{
  const svg=gun.querySelector('svg').cloneNode(true);
  svg.setAttribute('width',72);svg.setAttribute('height',48);
  svg.setAttribute('style','stroke:#fff;stroke-width:2;stroke-linejoin:round;stroke-linecap:round;fill:none;filter:drop-shadow(0 1px 2px #102629)');
  const data=encodeURIComponent(new XMLSerializer().serializeToString(svg));
  return 'url("data:image/svg+xml,'+data+'") 4 16, crosshair'
 });
 function showProgress(){
  const total=phase===steps.length?100:min(99,floor(100*washPass.value/steps.length));
  hudText('washPercent',total+'%');
  if($('washProgress').value!==total)$('washProgress').value=total;
  faces.forEach(([id,label],i)=>hudText(id,label+' '+floor(progress[i]*100)+'%'))
 }
 function update(){
  const complete=phase===steps.length,need=steps[phase],done=!complete&&progress[side]===1;
  showProgress();
  for(const [i,el] of [...$('washSteps').children].entries()){
   el.classList.toggle('current',i===phase);el.classList.toggle('done',i<phase)
  }
  for(const gun of guns){
   gun.disabled=finishing||gun!==need;
   gun.setAttribute('aria-pressed',String(equipped&&gun===need))
  }
  $('drag').style.setProperty('--gun',equipped&&!done&&!turn?cursors[guns.indexOf(need)]:'default');
  faces.forEach(([id],i)=>{
   const btn=$(id);
   btn.setAttribute('aria-pressed',String(i===(turn?.to??side)));
   btn.classList.toggle('done',progress[i]===1);
   btn.disabled=entry<1||!!turn||finishing
  });
  $('washTurn').classList.toggle('ready',done&&!finishing&&!turn);
  const next=complete?'清洗完成，準備去越野！':
   finishing?'四面已完成，正在收槍…':
   done?'這面完成了，請點選下一面':
   !equipped?'請拿取'+need.textContent.trim()+'，完成四面再換槍':
   (matchMedia('(pointer: coarse)').matches?'用手指拖曳，':'按住左鍵拖曳，')+['沖濕車身','噴上泡沫','沖掉泡沫','吹乾車身'][phase];
  const label=turn?'轉向'+faces[turn.to][1]:next;
  if($('washStatus').textContent!==label){
   hudText('washStatus',label);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('washStatus').animate([{opacity:.18,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:270})
  }
 }
 function start(){
  if(!bay.children.length)build();
  original={azimuth,studioElevation,focusZoom};spin=0;mouse=null;
  coverage.fill(0);shown.fill(0);mask.needsUpdate=true;
  nextDrop=washTime.value=spray.force=spray.pulse=0;pending=finishing=false;washAudio.prepare();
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
  $('drag').style.removeProperty('--gun');
  $('menu').classList.remove('washing');resize()
 }
 faces.forEach(([id],to)=>{
  $(id).onclick=()=>{
   if(!bay.visible||turn||entry<1||finishing||to===side)return;
   release();
   const dir=(to-side+5)%4-1;
   turn={dir,t:0,to};update()
  }
 });
 $('washExit').onclick=()=>endWash();
 function release(e){
  if(e&&e.pointerId!==pointer)return;
  pointer=null;spray.pressed=false;washAudio.stop();lastChoice=-1
 }
 function equip(gun){
  if(!bay.visible||finishing||steps[phase]!==gun)return;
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
  if(!e.isPrimary||e.button!==0||pointer!==null||finishing||!equipped||turn||progress[side]===1)return;
  pointer=e.pointerId;e.currentTarget.setPointerCapture(pointer);aim(e)
 }
 function aim(e){
  if(e.pointerId!==pointer||entry<1)return;
  const v=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(studio);
  v.sub(studio.position);
  const end=side%2===1;
  v.multiplyScalar(((end?.83:.13)-studio.position.x)/v.x).add(studio.position);
  if(abs(v.z)>(end?.92:1.63)||v.y<-.36||v.y>1.91){spray.pressed=false;washAudio.stop();lastChoice=-1;return}
  const z=clamp(v.z,-1.32,1.32),y=clamp(v.y,0,1.52);
  const prevZ=spray.pressed?spray.z:z,prevY=spray.pressed?spray.y:y;
  if(!spray.pressed){
   // 按下、放開都落在兩幀之間時，也能看見一小段噴流。
   spray.pulse=.075;spray.gun=guns.indexOf(steps[phase]);spray.end=end;
   if(!spray.force){spray.tipZ=z-.16;spray.tipY=y+.1}
   washAudio.play(spray.gun)
  }
  spray.pressed=true;spray.z=z;spray.y=y;
  paint(prevZ,prevY)
 }
 // 在車身座標中沿兩次指標事件間的線段掃過，快速拖曳也不會漏掉中間一截。
 function paint(prevZ,prevY){
  const flip=side===1||side===2?-1:1,z0=flip*prevZ,y0=prevY;
  const dz=flip*spray.z-z0,dy=spray.y-y0,length2=dz*dz+dy*dy;
  const offset=4*side*W*H+phase;
  let sum=0;
  for(let i=0;i<cells.length;i++){
   const {z,y,body,end}=cells[i],k=offset+4*i;
   const f=length2?clamp(((z-z0)*dz+(y-y0)*dy)/length2):0;
   const d2=(z-z0-dz*f)**2+(y-y0-dy*f)**2;
   if(d2<.22)coverage[k]=max(coverage[k],round(255*(1-smooth(.055,.22,d2))));
   if(side%2?end:body)sum+=coverage[k]
  }
  pending=true;
  // 輪胎和車體覆蓋足夠便補齊邊緣，無須在空隙來回尋找最後幾個像素。
  const fraction=clamp(sum/(255*counts[side%2]*.81));
  if(fraction===progress[side])return;
  progress[side]=fraction;
  if(fraction===1){
   for(let i=0;i<cells.length;i++)coverage[offset+4*i]=255;
   release();
   if(progress.every(v=>v===1)){equipped=false;finishing=true}
  }
  washPass.value=phase+progress.reduce((a,b)=>a+b,0)/progress.length;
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
  let changed=false;
  if(turn){
   turn.t=clamp(turn.t+h/(abs(turn.dir)===2?.96:.66));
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
    const gap=coverage[i]-shown[i];
    if(gap<=0)continue;
    shown[i]+=Math.ceil(gap*rate);
    if(shown[i]!==coverage[i])pending=true
   }
   mask.needsUpdate=true;changed=true
  }
  // 四面的遮罩都已畫完、噴流也消退後，才開放下一步的設備。
  if(finishing&&!pending&&!flow&&!spray.force){
   finishing=false;phase++;
   if(phase===steps.length)coats[selected]=record.coat=dirtAmount.value=0;
   else progress.fill(0);
   update();changed=true
  }
  if(phase<steps.length&&washPass.value>0&&washPass.value<4){
   washTime.value+=h;
   if(washTime.value>=nextDrop){nextDrop=washTime.value+.05;changed=true}
  }
  return changed
 }
 return {mask,spray,start,reset,step,down,aim,release,get active(){return bay.visible}}
})();
