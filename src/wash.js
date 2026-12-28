// 音檔只解碼一次，換面、靜音與離開時淡出同一個音源。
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
 async function play(i,pressure=1){
  if(muted||document.hidden)return;
  if(request===i){
   if(i===3&&voice&&abs(voice.pressure-pressure)>.035){
    voice.pressure=pressure;
    voice.gain.gain.setTargetAtTime(1.25*pressure,audio.currentTime,.038)
   }
   return
  }
  stop();prepare();if(!buffers)return;
  request=i;
  const clip=await buffers[[0,1,0,2,3,4][i]];
  if(!clip||muted||document.hidden||request!==i||voice)return;
  const source=audio.createBufferSource(),gain=audio.createGain();
  source.buffer=clip;source.loop=true;
  if(i===2)source.playbackRate.value=.81;
  gain.gain.value=0;source.connect(gain).connect(master);
  gain.gain.setTargetAtTime([1.65,1.9,1.04,2.5*pressure,6,2.1][i]*.5,audio.currentTime,.015);
  source.onended=()=>{source.disconnect();gain.disconnect()};
  voice={source,gain,pressure,started:audio.currentTime};source.start()
 }
 return {prepare,play,stop,get playing(){return !!voice}}
})();
const washTime={value:0};
// 乾淨或僅有薄塵的車輕沖即可。回到洗車間續用當次車況，下一次出發才重新評估。
function washPlan(dirt){
 const rinse=dirt<.15?[2]:[2,1,0];
 return [...rinse,3,4,5]
}
// 每面清洗或每個保養點所需秒數。固定採入場泥量，清洗中或續洗時進度不會跳動。
const washTimes=[[2.45,4.35],[2.15,3.8],[1.7,4.4],[2.55,4.1],[1.55,2.4],[1.45,2.25]];
function washSeconds(id,dirt,method){
 const [light,heavy]=washTimes[id],seconds=mix(light,heavy,clamp(dirt));
 return seconds*(method==='grease'?1.18:method==='dry'?.9:1)
}
// 4.48 m 的出場走廊使用車庫實際尺寸，輪速按一檔總減速比換算，不套用林道距離縮尺。
function washLaunch(s,t,duration){
 const u=clamp(t/duration),roll=u*u*(2-u);
 const speed=4.48*u*(4-3*u)/duration;
 const wheel=speed*60*s.ratios[0]/(TAU*s.back);
 // 入檔後輕補油，離合器到接合點時轉速稍沉，接著隨輪速爬升。出門後收油。
 const blip=smooth(-.17,.035,t)*(1-smooth(.035,.31,t));
 const pull=smooth(-.045,.27,t)*(1-smooth(.64,.94,u));
 const bite=smooth(-.035,.37,t),out=smooth(.78,1,u);
 const lift=clamp((s.launchRpm??s.clutch)-s.idle,850,.26*s.rev);
 const target=s.idle+lift*(.64*blip+(.27+.32*u)*pull);
 const rpm=mix(max(target,wheel),s.idle,out);
 const grip=.26*blip+.19*pull;
 const throttle=meteredThrottle(s,grip,rpm);
 const load=.06*throttle+bite*pull*(.51-.22*u);
 const coast=.28*smooth(.66,.84,u)*(1-out);
 const clutch=1-bite*(.49+.51*smooth(.62,1,wheel/rpm))*(1-out);
 return {roll,speed,rpm,throttle,load,coast,grip,clutch}
}
const washBay=(()=>{
 const stages=[
  ['高壓水槍','沖淨泡沫','用寬扇形水流沖掉泡沫與殘泥'],
  ['泡沫槍','覆蓋泡沫','以泡沫軟化附著的泥污'],
  ['低壓水槍','預沖鬆泥','先潤濕車身，帶走鬆散的泥沙'],
  ['高壓風槍','吹乾水珠','沿燈殼、座墊與輪圈斜吹接縫積水'],
  ['上油潤滑','上油潤滑'],['防鏽保養','防鏽保養']
 ];
 const faces=['washRight','washRear','washLeft','washFront'],quarter=PI/2;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const W=36,H=20,size=W*H*4,shown=new Uint8Array(size*4);
 const mask=new T.DataTexture(shown,W,H*4,T.RGBAFormat);
 mask.magFilter=mask.minFilter=T.LinearFilter;mask.needsUpdate=true;
 const spray={force:0,pressed:false,hit:-1,gun:0,angle:0,z:0,y:0,tipZ:0,tipY:0};
 const jobs=[],icons=$('washIcons').content.querySelectorAll('svg');
 let workFaces,room,job,original,entry=0,exit,turn,drag,manual=false,run=null,targets,points=[],az=0;
 const entryTime=3.22,entranceAt=t=>1-smooth(.46,.84,t);
 let motorOff=false,returnAt=0,lift=0,tour='';
 const active=()=>tour==='washOil'?4:tour==='washRust'?5:job.order[job.index]??-1;
 // 厚泥延長預沖。薄塵可在低壓步驟完成全部清潔。
 const secondsFor=(id,pt)=>washSeconds(id,job.initial,pt?.method);
 const lightRinse=id=>id===2&&job.initial<.15;
 const action=id=>lightRinse(id)?'輕沖浮塵':stages[id][1];
 const pct=v=>floor(clamp(v)*100+.00001)+'%';
 const sideNow=()=>((round(az/quarter)%4)+4)%4;
 const moving=()=>entry<1||!!exit;
 // 縮放和四面繞行各自保留。位移用預覽區比例表示，改變視窗大小仍對準同一處。
 const lens={zoom:1,x:0,y:0,target:1,tx:0,ty:0};
 function centerLens(){
  lens.target=1;lens.tx=lens.ty=0;lastChoice=-1
 }
 function wheel(e){
  if(!room?.bay.visible||mode!=='garage'||!$('modal').hidden||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  if(tour||moving()||!e.deltaY)return;
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?previewH:1);
  const was=lens.target,next=clamp(was*exp(-.00135*clamp(pixels,-320,320)),.76,2.6);
  if(was===next)return;
  // 放大時保持滑鼠指向的零件不動，縮回全車時同步消除偏移。
  function offset(pos,size,old){
   if(next<=1)return 0;
   if(next<was)return old*(next-1)/(was-1);
   const k=next/max(1,was),edge=.44*(next-1);
   return clamp(old*k+pos/size*(1-k),-edge,edge)
  }
  lens.tx=offset(gameX(e)-previewX,previewW,lens.tx);
  lens.ty=offset(gameY(e)-previewY,previewH,lens.ty);
  lens.target=next;lastChoice=-1
 }
 const lensAxes=[['zoom','target'],['x','tx'],['y','ty']];
 function setLens(h){
  let changed=false;
  for(const [key,goal] of lensAxes){
   if(lens[key]===lens[goal])continue;
   changed=true;
   const value=approach(lens[key],lens[goal],19,h);
   lens[key]=reduced.matches||abs(value-lens[goal])<.00025?lens[goal]:value
  }
  return changed
 }
 $('carePoints').addEventListener('wheel',wheel,{passive:false});
 $('drag').addEventListener('dblclick',()=>{
  if(room?.bay.visible&&!moving())centerLens()
 });

 const finished=()=>active()<0;
 function progress(){
  const id=active();
  if(id<0)return 1;
  if(id<4)return job.t/(4*secondsFor(id));
  return (job.done.length+(run?.progress||0))/points.length
 }
 function readout(){
  const n=progress(),id=active();
  const left=id<0?'':id>=4?job.done.length+' / '+points.length+' 處':Math.ceil(max(0,4*secondsFor(id)-job.t))+' 秒';
  hudText('washLeftTime',left);
  washPass.value=4*(job.index+n*(finished()?0:1))/job.order.length;
  $('washProgress').value=n*100;
  hudText('washPercent',pct(n));
  hudText('washDirt','髒污 '+round(job.remaining*100)+'%');
  $('washDirt').classList.toggle('clean',job.remaining<.005)
 }
 function buildFlow(){
  $('washFlow').replaceChildren(...job.order.map((id,i)=>{
   const row=document.createElement('li'),btn=document.createElement('button');
   btn.innerHTML='<i></i><b>'+stages[id][0]+'</b><small></small>';
   btn.children[0].after(icons[id].cloneNode(true));
   btn.dataset.tool=id;
   if(id>=4)btn.id=id===4?'washOil':'washRust';
   btn.onclick=()=>{if(i===job.index)confirm()};
   row.append(btn);return row
  }))
 }
 function refresh(){
  const id=active(),care=id>=4,ready=!tour&&!moving()&&!run;
  Array.from($('washFlow').children).forEach((row,i)=>{
   const btn=row.firstChild,here=tour?care&&job.order[i]===id:i===job.index,done=i<job.index;
   row.classList.toggle('done',done);
   if(here)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
   btn.disabled=!here||!ready||care;
   btn.firstChild.textContent=done?'✓':i+1;
   btn.lastChild.textContent=done?'完成':here&&run?'作業中':job.order[i]>=4?targets[job.order[i]-4].length+' 處':action(job.order[i]).slice(0,2)
  });
  for(const name of faces)$(name).disabled=!!tour||moving();
  $('washExit').disabled=!!exit||!!tour&&tour!=='washExit';
  $('washConfirm').hidden=finished();$('washConfirm').disabled=!ready;
  hudText('washConfirm',run?'作業中…':job.t>0?'繼續作業':'確認');
  hudText('washStep',finished()?'保養完成':action(id));
  const hint=exit?'正在開啟出口…':entry<1?'正在駛入洗車間…':finished()?'車身已乾燥，保養完成。可以去越野了！':
   care?(run?points[run.index].hint:points.some((p,i)=>p.side===0&&!job.done.includes(i))?
    '右側也有保養點，可繞車點 ＋ 或按確認依序處理':'按確認依序保養，或點車上的 ＋ 單獨處理'):
   run?'自動作業中，可拖曳繞車、滾輪縮放':lightRinse(id)?'用低壓水流帶走表面的浮塵':stages[id][2];
  hudText('washStatus',hint);
  $('carePoints').hidden=!care||moving();
  for(const [i,target] of Array.from($('carePoints').children).entries()){
   const done=job.done.includes(i);
   target.disabled=!ready||done;
   target.classList.toggle('done',done);
   target.classList.toggle('busy',run?.index===i)
  }
  readout();lastChoice=-1
 }
 function prepareStep(){
  const id=active();
  points=id>=4?targets[id-4]:[];
  // 左側各示範一個實際保養點。軸傳動車以側柱代替鏈條。
  if(tour&&points.length)points=[points[id===4?1:0]];
  $('carePoints').classList.toggle('protect',id===5);
  $('carePoints').replaceChildren();
  points.forEach((pt,i)=>{
   const marker=document.createElement('button');
   marker.className='target';marker.innerHTML='<i></i><span>'+pt.name+'</span>';
   marker.setAttribute('aria-label',(pt.side===0?'右側':'左側')+pt.name);
   marker.onclick=()=>maintain(i);
   $('carePoints').append(marker)
  });
  if(id>=4&&!tour)face(points[nextPoint()].side);
  refresh()
 }
 function preview(page){
  if(!tour||moving())return;
  tour=page;prepareStep();
  const light=lightRinse(active());
  if(page==='washFlow'){
   hudText('washStep','清洗與吹乾');
   hudText('washStatus',light?'輕污只需低壓沖洗、吹乾。泥多時會加上泡沫和高壓沖洗。':'先低壓預沖，再覆蓋泡沫、高壓沖淨，最後吹乾。')
  }else if(page==='washOil'){
   hudText('washStatus','洗淨吹乾後可點「＋」單獨潤滑，或按「確認」依序處理。')
  }else if(page==='washRust'){
   hudText('washStatus','依車款標示防鏽位置，例如'+points[0].name+'。')
  }else{
   hudText('washStep','參觀結束');
   hudText('washStatus','車況與進度都會保留。導覽結束後可再來洗車。')
  }
 }
 function start(guided=false){
  room??=makeWashRoom();room.weather(wx);
  centerLens();lens.zoom=1;lens.x=lens.y=0;
  original={azimuth,studioElevation,focusZoom,fov:studio.fov};spin=0;mouse=null;
  const initial=coats[selected];
  // 導覽只讀目前泥量，保留續洗中的遮罩、已完成的保養點與作業時間。
  tour=guided?'wash':'';
  job=guided?null:jobs[selected];
  if(!job||abs(job.remaining-initial)>.00001){
   job={initial,remaining:initial,order:washPlan(initial),index:0,t:0,done:[],layer:new Uint8Array(shown.length)};
   if(!guided)jobs[selected]=job
  }
  shown.set(job.layer);mask.needsUpdate=true;
  entry=washTime.value=az=0;turn=exit=drag=run=null;manual=false;
  clearStarterDemo(models[selected]);
  room.bay.visible=true;returnAt=0;motorOff=false;room.setDoors(1,0);
  moveBike(models[selected],reduced.matches?0:4.42);
  $('menu').classList.add('washing');
  $('menu').classList.toggle('guidedWash',guided);
  $('washStation').scrollTop=0;
  targets=bikeCare(models[selected],bikes[selected].code);
  buildFlow();prepareStep();resize();washAudio.prepare();syncGarageIdle()
 }
 function stopSpray(){
  spray.pressed=false;spray.hit=-1;spray.force=0;washAudio.stop()
 }
 function leave(){
  if(!room?.bay.visible||exit||returnAt||tour&&tour!=='washExit')return;
  // 車子仍在門口時先走完進場路徑。熄火鈕已按下則等斷電後才重新起動。
  if(entry<.525){
   returnAt=entry<.5?.5:.525;
   $('washExit').disabled=true;
   return
  }
  departBay()
 }
 function departBay(){
  stopSpray();run=turn=drag=null;
  const still=reduced.matches,crankAt=still?.82:1.55;
  const cycle=motorOff?starterCycle(b,false):null;
  const wait=cycle?cycle.end:0;
  const gearAt=max(still?.21:1.93,crankAt+wait),rollAt=gearAt+.26;
  exit={t:0,angle:az,zoom:focusZoom,elevation:studioElevation,meterAt:0,
   reduced:still,lift,cycle,crankAt,gearAt,rollAt,duration:rollAt+1.5};
  refresh()
 }
 function reset(){
  const m=models[selected];
  ({azimuth,studioElevation,focusZoom}=original);
  studio.fov=original.fov;
  if(exit){
   // 離場時沿用同一顆引擎。回車庫要撤掉最後一筆油門，不能因切場而重新發動。
   if(exit.drove&&engineNode)sendEngine({rpm:b.idle,throttle:0,load:0,coast:0});
   clearStarterDemo(m);pedalMotion(m,0,0,0);
   m.instruments.clutch=0;benchMeter(m)
  }
  moveBike(m,0);
  if(!tour){
   job.layer.set(shown);
   coats[selected]=record.coat=dirtAmount.value=job.remaining
  }
  tour='';
  stopSpray();garageCues.stop();exit=turn=original=null;room.bay.visible=false;washPass.value=-1;
  motorOff=false;lift=0;room.setDoors(1,0);
  $('bayCurtain').style.opacity=0;
  $('carePoints').hidden=true;
  $('menu').classList.remove('washing','guidedWash');resize();syncGarageIdle()
 }
 function face(to){
  if(tour||!room?.bay.visible||moving())return;
  if(run?.care&&run.progress===0)return;
  manual=true;
  const arc=delta(to*quarter-az);
  if(abs(arc)<.001||reduced.matches){turn=null;az+=arc;lastChoice=-1;return}
  turn={start:az,arc,t:0,duration:.32+.29*abs(arc)}
 }
 faces.forEach((name,i)=>$(name).onclick=()=>face(i));
 $('washExit').onclick=leave;
 $('washConfirm').onclick=confirm;
 function down(e){
  if(tour||!e.isPrimary||e.button!==0||moving()||run?.care&&run.progress===0)return;
  drag={x:gameX(e),y:gameY(e),az,id:e.pointerId,moved:false};
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function aim(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=gameX(e)-drag.x,dy=gameY(e)-drag.y;
  if(!drag.moved&&hypot(dx,dy)<5)return;
  drag.moved=manual=true;turn=null;az=drag.az+dx*.008;lastChoice=-1
 }
 function release(e){
  if(!drag||e&&e.pointerId!==drag.id)return;
  const tap=!drag.moved&&e?.type==='pointerup';
  drag=null;
  if(tap&&!run&&room.hit(studio,gameX(e),gameY(e),active()))confirm()
 }
 // 跨面時提早起步、過彎後再放慢。續洗從當前視角走到作業面。
 function walkAngle(phase){
  let side=job.first;
  for(let n=1;n<=3;n++)side+=smooth(n-.4,n+.4,phase);
  return quarter*side
 }
 function confirm(){
  const id=active();
  if(tour||moving()||run||id<0)return;
  if(id>=4)return maintainNext();
  washAudio.prepare();
  if(!job.t)job.first=sideNow();
  if(id===2||id===3){
   const sample=id===2?rinseFace:dryFace;
   workFaces=faces.map((_,side)=>sample(models[selected],side,W,H))
  }
  manual=reduced.matches;turn=null;
  run={care:false,offset:delta(az-walkAngle(job.t/secondsFor(id))),time:0};
  refresh()
 }
 function nextPoint(){
  return points.findIndex((_,i)=>!job.done.includes(i))
 }
 function maintainNext(){
  const next=nextPoint();
  if(next>=0)maintain(next,true)
 }
 function maintain(index,auto=false){
  if(tour||moving()||run||active()<4||job.done.includes(index))return;
  washAudio.prepare();
  face(points[index].side);drag=null;
  run={care:true,index,auto,time:0,progress:0,seconds:secondsFor(active(),points[index])};
  refresh()
 }
 function finishStep(){
  stopSpray();run=null;job.index++;job.t=0;job.done=[];
  prepareStep()
 }
 // 每一格以噴頭走過的時間計算覆蓋，避免幀率影響作業結果。
 // 正側與前後端分別用車身 Z、X 取樣，與 weather.js 的車身局部座標一致。
 const sweeps=Array.from({length:4},(_,side)=>{
  const end=side%2,sign=side===1||side===2?-1:1;
  return Float32Array.from({length:W*H},(_,i)=>{
   const z=((i%W+.5)/W-.5)*2.5*sign,y=(floor(i/W)+.5)*1.52/H;
   const row=clamp(floor((1.38-y)/.45),0,2),u=clamp(.5+z/(end?.73:2.18));
   return .055+.89*(row+(row===1?1-u:u))/3
  })
 });
 // 全車讀數和各面遮罩用同樣的去泥比例。低壓預沖只清掉鬆泥，泡沫留在車上等高壓沖淨。
 function rinsed(id,u){
  const pre=job.initial>=.45?.36:.24;
  if(id===2)return lightRinse(id)?u:pre*u;
  if(id===1)return pre;
  return id===0?mix(pre,1,u):1
 }
 function coatFace(id,side,t){
  const face=id===2||id===3?workFaces[side]:null,a=face?face.sweep:sweeps[side],start=side*size;
  for(let i=0;i<a.length;i++){
   const k=start+i*4,u=smooth(a[i]-.055,a[i]+.055,t);
   shown[k]=round(255*(id===3?1-u:id===2?u:1));
   shown[k+1]=round(255*(id===1?u:id===0?1-u:0));
   shown[k+2]=round(255*rinsed(id,u));
   shown[k+3]=id===3?face.direction[i]:0
  }
  mask.needsUpdate=true
 }
 function flow(id,force){
  spray.gun=id;spray.force=force;spray.pressed=force>.02;
  // 乾擦不播噴罐聲。防護劑只在開始時短暫施於布面。
  const audible=id!==5||(spray.method!=='dry'&&run.time<.35);
  if(spray.pressed&&audible)washAudio.play(id,force);else washAudio.stop()
 }
 function automate(h){
  const id=active(),seconds=secondsFor(id),before=job.t;
  run.time+=h;job.t=min(seconds*4,job.t+h);
  const seq=min(3,floor(job.t/seconds)),side=(job.first+seq)%4;
  if(seq>floor(before/seconds))coatFace(id,(side+3)%4,1);
  const u=job.t/seconds-seq,t=clamp((u-.076)/.848),arc=smooth(.9,1,u);
  const angle=quarter*(job.first+seq+arc);
  if(!manual)az=walkAngle(job.t/seconds)+run.offset*(1-smooth(0,1.15,run.time));
  coatFace(id,side,t);
  if(id===2||id===3){
   const face=workFaces[side];
   washTarget(face.path,t,spray);
   Object.assign(spray,{angle:quarter*side,hit:-1,drops:face.drops,passTime:(u-.076)/.848,passSeconds:seconds*.848,mud:job.remaining})
  }else{
   // 每面從上往下來回三趟。到轉角收槍，讓水柱不會穿過整台車。
   const end=!!(side%2),row=min(2,floor(3*t)),z=(2*(3*t-row)-1)*(row===1?-1:1)*(end?.36:1.08);
   const height=end?.94:.97+.16*smooth(.25,.67,-z);
   const y=mix(height,.29,.5*(smooth(.26,.4,t)+smooth(.59,.73,t)));
   Object.assign(spray,{angle,end,y,z,tipZ:z,tipY:y,hit:-1,mud:job.remaining});
  }
  const fraction=job.t/(4*seconds);
  job.remaining=job.initial*(1-rinsed(id,fraction));
  const pressure=id===3?.77+.23*abs(spray.slant):1;
  flow(id,pressure*smooth(0,.085,u)*(1-smooth(.91,1,u))*smooth(0,.18,run.time));
  readout();
  if(fraction>=1)finishStep()
 }
 function service(h){
  if(turn&&!run.progress)return;
  const id=active(),i=run.index,pt=points[i];
  run.time+=h;
  run.progress=clamp(run.time/run.seconds);
  const u=run.progress,v=pt.node.localToWorld(pt.world.copy(pt.local));
  // 工具從零件所在側接近。擦拭只在目標表面移動，絕不向輪組噴霧。
  const wipe=id===5,stroke=wipe?.043*sin(u*TAU*3):0;
  const sign=pt.side===2?-1:1,z=sign*v.z+stroke,y=v.y+(wipe?.016*cos(u*TAU*3):0);
  Object.assign(spray,{angle:pt.side*quarter,depth:sign*v.x,hit:i,method:pt.method,z,y,tipZ:z,tipY:y});
  flow(id,smooth(0,.15,u)*(1-smooth(.85,1,u)));
  readout();
  if(u>=1){
   const auto=run.auto;
   job.done.push(i);run=null;stopSpray();
   if(job.done.length===points.length)finishStep();
   else if(auto)maintainNext();
   else{
    if(!points.some((p,j)=>p.side===pt.side&&!job.done.includes(j)))face(points[nextPoint()].side);
    refresh()
   }
  }
 }
 function positionCare(camera){
  if($('carePoints').hidden)return;
  const screen=V();
  points.forEach((pt,i)=>{
   const el=$('carePoints').children[i],busy=run?.index===i;
   screen.copy(pt.local).applyMatrix4(pt.node.matrixWorld).project(camera);
   const x=(1+screen.x)*innerWidth/2,y=(1-screen.y)*innerHeight/2;
   const left=tour?previewX-previewW/2:0,top=tour?previewTop:0;
   el.hidden=abs(delta(az-pt.side*quarter))>1.16||x<left+18||x>left+previewW-18||y<top+24||y>top+previewH-19;
   if(el.hidden)return;
   el.style.left=x+'px';el.style.top=y+'px';
   // 讓側柱／腳踏、輻條的名稱位於上方，為旁邊的鏈條標記留空間。
   el.classList.toggle('above',y>previewH-78||y>78&&(pt.method==='dry'||i!==1&&y>previewH*.5));
   el.style.setProperty('--pct',pct(job.done.includes(i)?1:busy?run.progress:0))
  })
 }
 function moveBike(m,distance){
  m.root.position.z=gShadow.position.z=distance;
  m.fw.rotation.x=distance/m.frontR;m.bw.rotation.x=distance/m.rearR;updateDrive(m)
 }
 function launch(m,e,drive,was){
  const change=e.t-e.gearAt,engaged=change>=0;
  // 洗車間只展示車輛，啟動機構與打檔桿獨立動作，不載入試聽用的騎士姿勢。
  if(e.cycle){
   const age=e.clock!=null&&!muted&&audio?.state==='running'?audio.currentTime-e.clock:e.t-e.start;
   setStarter(m,startPose(e.cycle,age))
  }
  if(change<-.14)return;
  const {speed,rpm,throttle,load,coast,grip,clutch}=drive;
  const first=engaged&&was<e.gearAt;
  if(first)hudText('washStatus','入一檔，準備駛出…');
  if(engaged&&engineNode&&audio?.state==='running'&&!muted&&!document.hidden){
   sendEngine({rpm,throttle,load,coast,selectFirst:first});
   e.drove=true
  }
  if(first||e.t>=e.meterAt){
   benchMeter(m,round(rpm),engaged?1:'N',round(speed*3.6),grip);
   e.meterAt=e.t+.06
  }
  moveControls(m,0,clutch*smooth(-.14,-.035,change),grip,1);
  // 踏桿最低點對準 N 入一檔的齒響。
  footAction(m,{toeAge:max(0,change+.09),toeDir:-1},0)
 }
 function step(h){
  const m=models[selected];
  if(exit){
   const e=exit,was=e.t;
   e.t=min(e.duration,e.t+h);
   if(e.reduced?was===0:was<.68&&e.t>=.68)garageCues.shutter(true);
   const orient=smooth(0,.85,e.t),open=e.reduced?1:smooth(.68,1.93,e.t);
   const drive=washLaunch(b,e.t-e.rollAt,e.duration-e.rollAt);
   const roll=open===1?drive.roll:0;
   if(!e.reduced){
    az=e.angle+delta(1.02-e.angle)*orient;azimuth=az-quarter;
    studioElevation=mix(e.elevation,.245,orient);
    lift=mix(e.lift,.44,orient);focusZoom=mix(e.zoom,.69,orient);
    if(roll>0)moveBike(m,-4.48*roll)
   }
   room.setDoors(e.reduced?0:entranceAt(entry+e.t/entryTime),open,h);
   if(motorOff&&e.t>=e.crankAt){
    e.start=e.t;motorOff=false;syncGarageIdle('leave');
    if(audio?.state==='running'&&!muted)e.clock=audio.currentTime;
    hudText('washStatus','引擎發動中…')
   }
   if(e.start!=null||!e.cycle)launch(m,e,drive,was);
   if(roll>0)hudText('washStatus','正在返回車庫…');
   const shade=$('bayCurtain');shade.style.opacity=e.reduced?0:smooth(.77,1,roll);
   if(e.t===e.duration){
    const guided=!!tour;
    garageFade(endWash,true).then(()=>{if(guided)orientationGuide.did('washExit')})
   }
   return true
  }
  if(entry<1){
   const before=entry,still=reduced.matches;
   entry=clamp(entry+h/(still?1.75:entryTime));
   // 整車已經在門內才放下門片。視角先對向入口，門關好後回到車側。
   const approach=still?1:smooth(0,.5,entry),side=still?1:smooth(.73,1,entry);
   moveBike(m,4.42*(1-approach));
   room.setDoors(still?0:entranceAt(entry),0,h);
   if(still?before<.1&&entry>=.1:before<.46&&entry>=.46)garageCues.shutter(false);
   az=mix(-1.04,tour?-PI:0,side);azimuth=az-quarter;
   lift=.44*(1-side);studioElevation=.23+.015*(1-side);focusZoom=.69+.21*side;
   if(returnAt===.5&&entry>=.5){departBay();return true}
   if(before<.5&&entry>=.5)garageCues.stopSwitch();
   if(!motorOff&&entry>=.525){
    motorOff=true;syncGarageIdle('park');hudText('washStatus','已停妥，正在關閉入口…')
   }
   if(returnAt&&entry>=returnAt){departBay();return true}
   if(entry===1){
    if(tour)orientationGuide.did('wash');
    else prepareStep()
   }
   return true
  }
  let changed=setLens(h)||!!turn||!!run||azimuth!==az-quarter;
  if(turn){
   turn.t=clamp(turn.t+h/turn.duration);
   az=turn.start+turn.arc*smooth(0,1,turn.t);
   if(turn.t>=1)turn=null
  }
  if(run){
   if(run.care)service(h);else automate(h)
  }
  azimuth=az-quarter;
  studioElevation=.23+.017*sin(az*2)+.006*sin(az*9);
  focusZoom=(.9+.098*sin(az)**2)*lens.zoom;
  if((active()===1&&job.t>0)||active()===0){
   const prev=floor(washTime.value*20);washTime.value+=h;
   if(floor(washTime.value*20)!==prev)changed=true
  }
  return changed
 }
 function frame(camera){
  const amount=exit&&!exit.reduced?1-smooth(0,.85,exit.t):1;
  if(amount&&(lens.x||lens.y)){
   camera.view.offsetX-=amount*lens.x*previewW;
   camera.view.offsetY-=amount*lens.y*previewH;
   camera.updateProjectionMatrix()
  }
  room.display(camera,!moving()&&!run?active():-1,run?active():-1);
  const side=sideNow();
  faces.forEach((id,i)=>{
   const value=String(side===i);
   if($(id).getAttribute('aria-pressed')!==value)$(id).setAttribute('aria-pressed',value)
  })
 }
 return {mask,spray,start,reset,leave,step,down,aim,release,wheel,frame,positionCare,preview,get guided(){return !!tour},depart(){jobs[selected]=null},
  get initial(){return job.initial},get lift(){return lift},get parked(){return motorOff},get active(){return !!room?.bay.visible}}
})();
