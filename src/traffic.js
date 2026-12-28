// 里程沿各條計時路線推進，不以玩家進度傳送車輛。離開可視範圍時只更新行進資料。
const trailTraffic=(()=>{
 const colors=[[0xe94720,0x243340],[0x368bd7,0xe5e4cf],[0xffb71e,0x2a444d],
  [0xe3dfd1,0x982f21],[0x57b354,0x303b45],[0x193d79,0xf68b38],[0x7157ae,0xf1cd72],[0x11b4ac,0xeeeeee]];
 const riders=[],pool=[],fleet=[2,1,0,11,6,4];
 let clock=0,farPhase=0,lotTurn,exitMetres;
 // 車友身形和說話風格在整趟騎乘中保持一致。
 const people=[
  ['小敏','女',.91,1.01],['阿哲','男',1.18,1.05],['可欣','女',1.08,.96],['阿豪','男',.91,1.08],
  ['大樹','男',1.22,1.03],['嘉玲','女',.98,1.05],['老杜','男',1.07,.97],['小葵','女',.86,.92],
  ['子安','男',.94,1],['雅文','女',1.1,1.02],['山貓','男',1,.95],['阿珍','女',.91,.98]
 ];
 const names=[
  '阿信','雨晴','小凱','阿杰','若涵','小游','小琦','阿翔','胖虎','小雲','佳玲','阿仁',
  '大勇','阿彬','阿良','阿誠','藍莓','阿昌','小英','阿瑋','志明','阿芬','阿星','青蛙',
  '小萱','阿倫','小雨','小安','大熊','阿蓉','阿凱','米粒','阿傑','小悠'
 ];
 const chatter=[
  {style:'熱情',request:['前面的車友，借過一下，謝啦！','車友，方便讓個路嗎？感謝！','借個空檔讓我們過一下吧！'],pass:['很順耶，山下見！','漂亮！等我一下啊！','下一段一起騎！'],horn:['聽到啦，你先過！','收到！我找地方靠邊。']},
  {style:'謹慎',request:['後面有車，找個寬處讓一下好嗎？','安全再靠邊，我們等你。','借過一下，小心路肩。'],pass:['過彎留點距離喔。','慢慢來，平安下山。'],horn:['等我停穩再過喔。','有聽見，等前面寬一點。']},
  {style:'愛說笑',request:['這裡不是停車格啦，借過～','隊伍快排到山下了，讓一下啦！','前面是收費站嗎？借過一下！'],pass:['我的午餐都快被你追上了！','幫我跟前面的泥巴打個招呼！'],horn:['叭叭！我有帶耳朵啦。','好啦，借過借過！']},
  {style:'寡言',request:['借過。','麻煩讓一下。','後面有車，借過。'],pass:['嗯，山下見。','順喔。','走吧。'],horn:['收到。','好，你先。']}
 ];
 let speech=null,nextTalk=0,nextRequest=0,collisionTime=0;
 function speak(r,event){
  const request=event==='request';
  if(!r||event!=='horn'&&(clock<nextTalk||clock<(r.chatAt??0)||request&&clock<nextRequest))return;
  if(event==='horn'&&speech?.horn&&clock<speech.until-.65)return;
  const lines=event==='rest'?['我在這裡喝口水。','這裡有樹蔭，要不要休息？','你先走，待會追上！']:r.personality[event];
  let index=floor(Math.random()*lines.length);
  if(lines[index]===r.lastLine)index=(index+1)%lines.length;
  r.lastLine=lines[index];r.chatAt=clock+12;nextTalk=clock+3.8;
  if(request){nextRequest=clock+16;r.chatAt=clock+24}
  speech={r,text:r.lastLine,horn:event==='horn',request,start:clock,until:clock+(request?3:2.55)}
 }
 const crown=new T.Vector3();
 function talkHUD(){
  const bubble=$('riderTalk'),rig=speech?.r.rig;
  if(!speech||clock>=speech.until||p.fall||p.recovery||!rig?.root.visible||rig.owner!==speech.r){
   if(!bubble.hidden)bubble.hidden=true;
   return
  }
  // 站姿、坐姿及席地休息共用安全帽中心，沿世界垂直方向留出帽頂高度。
  camera.updateMatrixWorld();
  rig.head.localToWorld(crown.set(0,.087,-.009));crown.y+=.21;
  crown.project(camera);
  const outside=abs(crown.x)>1||abs(crown.y)>1||abs(crown.z)>1;
  if(outside&&!speech.request){bubble.hidden=true;return}
  const {r,text,start,until}=speech;
  const x=(1+crown.x)*innerWidth/2,y=(1-crown.y)*innerHeight/2-10;
  // 文字不換行、視窗尺寸未變時，移動氣泡不讀取版面，也不重設 hidden。
  // 第一人稱看不到後車時，改在畫面下緣顯示短訊，不要求玩家轉頭看。
  const dock=!!speech.request&&(outside||y<65);
  if(bubble.hidden||speech.width!==innerWidth||speech.height!==innerHeight||!speech.w||speech.dock!==dock){
   speech.dock=dock;bubble.classList.toggle('requestDock',dock);
   hudText('riderName',(dock&&r.ahead<0?'後方 · ':'')+r.person[0]);hudText('riderWords',text);
   if(bubble.hidden)bubble.hidden=false;
   speech.width=innerWidth;speech.height=innerHeight;
   speech.w=bubble.offsetWidth;speech.h=bubble.offsetHeight
  }
  const w=speech.w,left=clamp(x-w/2,6,innerWidth-w-6);
  if(dock)bubble.style.transform='translateX(-50%)';
  else{
   if(y<speech.h+3){bubble.hidden=true;return}
   bubble.style.transform='translate3d('+left+'px,'+y+'px,0) translateY(-100%)'
  }
  const tail=round(clamp(x-left,12,w-12));
  if(speech.tail!==tail){speech.tail=tail;bubble.style.setProperty('--tail',tail+'px')}
  bubble.style.opacity=smooth(0,.24,clock-start)*smooth(0,.43,until-clock)
 }
 function encounters(){
  let best,range=Infinity,waiting,queueGap=Infinity;
  for(const r of riders){
   const dx=r.x-p.x,dz=r.z-p.z,d=dx*dx+dz*dz;
   if(d>12*12){r.ahead=null;continue}
   const gap=dx*sin(p.heading)-dz*cos(p.heading);
   const closing=r.ahead==null?gap<4:r.ahead>gap&&r.ahead>0;
   if(p.v>1&&d<(r.rest?9:7.5)**2&&d<range&&gap>0&&(r.rest||closing)&&clock>=(r.chatAt??0)){
    best=r;range=d
   }
   r.ahead=gap;
   if(r.blockedTime>=2.8&&!r.rest&&!r.arc&&!r.yielding&&d<queueGap){
    waiting=r;queueGap=d
   }
  }
  if(speech?.request&&speech.r!==waiting)speech=null;
  if(waiting)speak(waiting,'request');
  else if(best)speak(best,best.rest?'rest':'pass')
 }
 function releaseRigs(rigs){
  for(const rig of rigs){
   const r=rig.owner;
   rig.removeKit();
   if(r){
    r.rig=null;
    if(!r.remote&&r.motor){r.motor.dispose();r.motor=null}
   }
   rig.owner=null;rig.root.visible=false
  }
 }
 function clear(){
  releaseRigs(pool);riders.length=0;
  roomGarments.clear();clearMotorcycles()
  speech=null;nextTalk=nextRequest=collisionTime=0
 }
 // 停車場出入口共用弧長，切換車轍時保留剩餘行程。預看點越過出口也會落在下一段路。
 function rawPoint(route,d){
  if(d>=route.len){
   const length=lotTurn.getLength(),s=d-route.len;
   if(s>=length)d=exitMetres+s-length;
   else{
    const u=s/length,v=lotTurn.getPointAt(u),f=lotTurn.getTangentAt(u);
    return {x:v.x,z:v.z,y:getHeight(v.x,v.z),fx:f.x,fz:f.z,heading:atan2(f.x,-f.z),s:start}
   }
  }
  for(const t of route.stages)if(d<t.end)return directedAt(t.a+(d-t.begin)*t.dir,t.dir);
  return at(finish)
 }
 function routePoint(route,d){
  const q=rawPoint(route,d);
  // 前後輪跨接縫時以軸距取車身方向，消除分段切線造成的橫向跳動。
  if(d>route.len-9||abs(d-exitMetres)<6){
   const sample=t=>rawPoint(route,d>route.len-9||d<exitMetres||t>=exitMetres?t:route.len+lotTurn.getLength()+t-exitMetres);
   const a=sample(d-.71),b=sample(d+.71);
   const heading=atan2(b.x-a.x,a.z-b.z);
   const weight=d>route.len-9?smooth(route.len-9,route.len-6,d):1-smooth(3,6,abs(d-exitMetres));
   q.heading+=weight*delta(heading-q.heading);q.fx=sin(q.heading);q.fz=-cos(q.heading)
  }
  return q
 }
 function preparePool(){
  if(!lotTurn){
   const end=at(finish),out=at(start+8);
   lotTurn=new T.CatmullRomCurve3([[end.x,end.z],[end.x+end.fx*1.25,end.z+end.fz*1.25],
    [-2.55,10.3],[-3.28,6.4],[-2.48,2.21],[-1.14,-.61],[.66,-1.55],[2.31,-.46],[2.21,1.62],
    [out.x-out.fx*2,out.z-out.fz*2],[out.x,out.z]].map(([x,z])=>V(x,0,z)),false);
   exitMetres=launchS-tracks[31].from+out.s-marks[0];
   lotTurn.updateArcLengths()
  }
 }
 function startRide(humanOnly=false){
  clear();clock=farPhase=0;preparePool();
  if(humanOnly)return;
  riders.push(...lineup(plan));
  move(0);update()
 }
 function rider(i,course,d,wait=0,side=0){
   const q=routePoint(course,d),bike=bikes[fleet[i%fleet.length]];
   const person=people[i%people.length].slice();
   if(i>=people.length)person[0]=names[i-people.length];
   return {i,person,bikeIndex:fleet[i%fleet.length],personality:chatter[(i+floor(i/people.length))%chatter.length],course,d,point:q,speed:wait?0:3.2,pace:.78+.09*(i*7%5),wait,side,
    gaze:0,weight:0,slope:0,bump:0,obstacle:0,pedal:0,yielding:0,stopped:0,bike,gear:1,rpm:bike.idle,throttle:0,cut:0,waitGear:0,foot:0,yaw:0,load:0,nod:0,shove:0,hit:0,
    x:q.x-q.fz*side,z:q.z+q.fx*side,bay:0,bearing:0,lateralSpeed:0,lean:0,stand:0,brake:!!wait,wheel:i,rough:0,rig:null,lag:0,hold:0}
 }
 function addRestStops(grid){
  // 以實騎影像中的空地為中心找平緩的路肩。各路線共用停車方向與坐姿。
  const course=trails[0];
  const stops=[
   {site:'入口土坪',s:start+17,angle:.31,yaw:1.91,pose:'visor',legs:[.76,.42]},
   {site:'電塔底',s:tracks[11].pins[18],angle:.22,yaw:2.23,pose:'recline',legs:[.79,.69]},
   {site:'竹林坡底',s:tracks[12].from,angle:.43,yaw:1.82,pose:'gloves',legs:[.56,.36]},
   {site:'入口土坪',s:start+17,angle:.41,yaw:2.2,pose:'gloves',legs:[.63,.47]},
   {site:'電塔底',s:tracks[11].pins[18],angle:.33,yaw:1.92,pose:'visor',legs:[.71,.52]},
   {site:'竹林坡底',s:tracks[12].from,angle:.27,yaw:2.15,pose:'recline',legs:[.73,.65]}
  ];
  for(const {site,s,angle,yaw,pose,legs} of stops){
   const stage=course.stages.find(t=>s>=min(t.a,t.b)&&s<=max(t.a,t.b));
   const marker=stage.begin+abs(s-stage.a);
   let best,score=Infinity;
   for(let k=0;k<41;k++){
    const deltaD=Math.ceil(k/2)*.8;
    if(deltaD*.09>=score)break;
    const d=marker+(k%2?deltaD:-deltaD),q=routePoint(course,d);
    // 入口保留土坪內的迴轉道，停在白板開口前的樹蔭側。
    if(d<course.stages[2].begin+14||abs(q.y-routePoint(course,d+2).y)>.34)continue;
    const edge=max(2.35,width(q.s)+.32);
    for(const side of new Set([edge,-edge,edge-.65,.65-edge,edge-1.3,1.3-edge,2.35,-2.35])){
     if(abs(side)<2.35)continue;
     const sign=Math.sign(side);
     if(!openShoulder(null,q,side,true)||!openShoulder(null,q,side+sign*.9,true))continue;
     const [x,z]=offset(q,side);
     const u=x-q.fx*1.48-q.fz*sign*.24,v=z-q.fz*1.48+q.fx*sign*.24;
     // 同一空地可以停兩車，保留座位、伸腿及進出側柱所需的空間。
     if(grid.some(r=>r.rest&&(hypot(x-r.x,z-r.z)<2.65||hypot(u-r.seatU,v-r.seatV)<1.95||
      hypot(u-r.x,v-r.z)<1.95||hypot(x-r.seatU,z-r.seatV)<1.95)))continue;
     const y=getHeight(x,z),seat=getHeight(u,v);
     if(typeof sections!=='undefined'&&sections.some(o=>hypot(o.position.x-u,o.position.z-v)<3.6))continue;
     const trees=nearby(forestGrid,x,z);
     if(trees.some(o=>hypot(o.x-u,o.z-v)<1.16+o.r||hypot(o.x-x,o.z-z)<1.4+o.r))continue;
     if(abs(y-seat)>.22||nearest(x,z).dist<1.67||nearest(u,v).dist<1.65)continue;
     // 前輪斜向出口。兩輪與靴子各自取樣，避開相鄰車轍與高低差。
     const heading=q.heading-sign*angle,fx=sin(heading),fz=-cos(heading);
     const front=getHeight(x+fx*.71,z+fz*.71),rear=getHeight(x-fx*.71,z-fz*.71);
     if(abs(front-rear)>.26||nearest(x+fx*.71,z+fz*.71).dist<1.55||nearest(x-fx*.71,z-fz*.71).dist<1.55)continue;
     const seatYaw=sign*yaw-q.heading,feet=[];
     for(const leg of [-1,1]){
      const dx=leg*(leg===sign?.21:.27),dz=-legs[leg===sign?0:1];
      const footX=u+dx*cos(seatYaw)+dz*sin(seatYaw),footZ=v-dx*sin(seatYaw)+dz*cos(seatYaw);
      const height=getHeight(footX,footZ)-seat;
      if(abs(height)>.13||nearest(footX,footZ).dist<1.35)break;
      feet.push({dx,dz,height})
     }
     if(feet.length<2)continue;
     const cost=deltaD*.09+(edge-abs(side))*.18+abs(front-rear)+abs(y-seat)+abs(feet[0].height)+abs(feet[1].height);
     if(cost>=score)continue;
     const palmHeight=getHeight(u+sign*.29*cos(seatYaw)+.235*sin(seatYaw),v-sign*.29*sin(seatYaw)+.235*cos(seatYaw))-seat;
     if(pose==='recline'&&abs(palmHeight)>.08)continue;
     score=cost;
     best={site,d,side,point:{...q,heading,fx,fz},yaw:-.55,rest:true,speed:0,brake:false,lean:-.15,
      seatHeight:seat,seatYaw,palmHeight,feet,seatU:u,seatV:v,pose,restTime:0,look:0,greetAt:-Infinity}
    }
   }
   if(best)grid.push(Object.assign(rider(grid.length,course,best.d,0,best.side),best,{stop:best}))
  }
 }
 // 只有位在本車前進方向的空地可停靠。以實際行進秒數累計，等待和禮讓不算。
 function planBreaks(grid){
  const slots=grid.filter(r=>r.rest).map((r,i)=>{
   const slot={...r.stop,x:r.x,z:r.z};
   r.stop=slot;r.offBike=1;r.restAge=0;r.drink=0;
   r.stay=15+17*i+(i%2)*11;
   return slot
  });
  const plans=new Map();
  for(const r of grid){
   if(!plans.has(r.course)){
    const list=[];
    for(const stop of slots){
     const s=stop.point.s;
     const leg=r.course.stages.find(t=>t.dir===1&&s>=t.a&&s<=t.b);
     if(leg)list.push({stop,at:leg.begin+s-leg.a})
    }
    plans.set(r.course,list)
   }
   r.places=plans.get(r.course);
   r.budget=480+(r.i*73)%301;
   // 開局時車隊已分布在全線，回程車也可能已完成一段長騎。
   r.effort=r.rest?0:r.budget*clamp(r.d/r.course.len+(r.i%5-2)*.08);
   r.breaks=0
  }
 }
 function gapFree(r,x,z,margin){
  return hypot(p.x-x,p.z-z)>margin&&!riders.some(o=>o!==r&&hypot(o.x-x,o.z-z)<margin)
 }
 function parkingArc(r,stop,d,leaving){
  const end=leaving?routePoint(r.course,d):stop.point;
  const x=leaving?end.x:stop.x,z=leaving?end.z:stop.z;
  const f=r.point.heading+r.bearing,k=clamp(hypot(x-r.x,z-r.z)*.33,1.1,3.7);
  const curve=new T.CubicBezierCurve3(V(r.x,0,r.z),V(r.x+k*sin(f),0,r.z-k*cos(f)),
   V(x-k*end.fx,0,z-k*end.fz),V(x,0,z));
  curve.arcLengthDivisions=40;
  const length=curve.getLength();
  // 進出路徑也要容得下車寬，不從樹後或另一個座位切過來。
  for(let i=1;i<12;i++){
   const v=curve.getPointAt(i/12),t=curve.getTangentAt(i/12);
   const q={x:v.x,z:v.z,fx:t.x,fz:t.z};
   if(!gapFree(r,v.x,v.z,2.1)||!openShoulder(r,q,0,true)||r.places.some(({stop:o})=>o!==stop&&
    (hypot(o.x-v.x,o.z-v.z)<1.25||hypot(o.seatU-v.x,o.seatV-v.z)<1.15)))return null
  }
  return {leaving,curve,length,progress:0,from:r.d,to:d}
 }
 function seekBreak(r,h){
  if(r.speed>.6)r.effort+=h*(1+.7*abs(r.slope)+.27*r.rough+.46*r.obstacle);
  if(r.effort<r.budget||r.hit||r.yielding||r.hold||r.speed<.6||r.d>=r.course.len)return;
  for(const {stop,at} of r.places){
   const gap=at-r.d;
   if(gap<4.4||gap>8.4||riders.some(o=>o.stop===stop)||!gapFree(r,stop.x,stop.z,2.45))continue;
   if(r.retry>clock)return;
   r.retry=clock+.27;
   const arc=parkingArc(r,stop,at,false);
   if(!arc)continue;
   r.stop=stop;r.site=stop.site;r.arc=arc;r.side=r.shove=r.bearing=r.lateralSpeed=0;
   return
  }
 }
 function rollToBay(r,h){
  const a=r.arc,left=a.length-a.progress;
  const next=a.curve.getPointAt(min(1,(a.progress+1.22)/a.length));
  const clear=gapFree(r,next.x,next.z,1.17);
  const launch=smooth(0,1.45,a.progress);
  const target=clear?(a.leaving?1.03+1.12*launch:min(2.24,sqrt(2.64*left),.19+1.72*left)):0;
  const change=clamp(target-r.speed,-(clear?2.62:3.8)*h,(a.leaving?.9+.54*launch:1.3)*h);
  r.speed=max(0,r.speed+change);
  const travel=min(left,r.speed*h);
  a.progress+=travel;
  const t=clamp(a.progress/a.length),v=a.curve.getPointAt(t),u=a.curve.getTangentAt(t);
  const heading=atan2(u.x,-u.z),turn=delta(heading-r.point.heading);
  r.d=mix(a.from,a.to,t);r.x=v.x;r.z=v.z;
  r.point={...routePoint(r.course,r.d),x:v.x,z:v.z,fx:u.x,fz:u.z,heading};
  r.wheel=(r.wheel+travel/.34)%TAU;
  r.load=change>0?.31:.05;r.brake=change<0||!clear;
  r.yaw=approach(r.yaw,clamp(turn*1.4/max(.01,travel),-.68,.68),6,h);
  r.lean=approach(r.lean,r.yaw*.16*smooth(.22,1.5,r.speed),6,h);
  const planted=(1-smooth(.36,1.48,r.speed))*Math.sign(r.stop.side);
  r.foot=approach(r.foot,planted,9,h);
  const ahead=a.curve.getTangentAt(min(1,t+1.55/a.length));
  r.gaze=approach(r.gaze,clamp(-delta(atan2(ahead.x,-ahead.z)-heading),-.62,.62),6,h);
  r.stand=approach(r.stand,0,7,h);r.nod=approach(r.nod,r.brake?.19*smooth(.06,1.8,r.speed):0,7,h);
  r.weight=approach(r.weight,0,5,h);r.bump=r.obstacle=r.slope=r.rough=0;
  motor(r,h);
  if(left-travel>1e-5)return;
  r.arc=null;
  if(a.leaving){
   r.stop=null;r.site=null;r.effort=0;r.breaks++;r.retry=0;
   r.point=routePoint(r.course,r.d)
  }else{
   Object.assign(r,r.stop,{d:a.to,lean:r.lean,yaw:r.yaw,restAge:0,restTime:clock,offBike:0,drink:0,throttle:0,
    stay:60+(r.i*29+r.breaks*17)%61,gear:1,rpm:r.bike.idle,pedal:0,foot:Math.sign(r.stop.side)})
  }
 }
 function takeBreak(r,h){
  r.restTime=clock;
  r.restAge+=h;
  const leaving=r.restAge>=r.stay;
  const depart=max(0,r.restAge-r.stay),sign=Math.sign(r.side);
  // 停車後先撐穩，再下側柱。重回車上先扶正、看後方，再等路口空出來。
  const duration=4.95+.16*(r.i%4);
  if(!leaving){
   if(r.restAge>.56)r.offBike=min(1,r.offBike+h/duration)
  }else r.offBike=max(0,r.offBike-h/duration);
  const planted=smooth(.04,.21,r.offBike);
  r.lean=approach(r.lean,-.15*planted,12,h);
  r.yaw=approach(r.yaw,-.55*planted,7,h);
  r.nod=approach(r.nod,0,8,h);
  r.brake=!leaving&&r.restAge<.55||leaving&&r.offBike<.18;
  const x=p.x-r.seatU,z=p.z-r.seatV,focus=1-smooth(4,11,hypot(x,z));
  const turn=focus?clamp(delta(atan2(-x,z)-r.seatYaw),-.95,.95):0;
  r.look=approach(r.look,focus*turn,3.2,h);
  const sip=(r.restAge+r.i%3*.9)%(28+3*(r.i%5));
  const drinking=smooth(7,8.4,sip)*(1-smooth(10.5,11.8,sip))*
   smooth(2,2.5,clock-r.greetAt)*(1-smooth(r.stay-1.5,r.stay,r.restAge));
  r.drink+=clamp(drinking-r.drink,-1.6*h,1.6*h);
  const check=leaving?(1-smooth(.06,.23,r.offBike))*(1-smooth(duration+.28,duration+.97,depart)):0;
  r.gaze=approach(r.gaze,sign*check,8,h);
  if(!leaving||r.offBike>0||depart<duration+1.04)return;
  // 起身收腳架，觀察來車。車道未清空就繼續等待，不把車放到玩家前面。
  if(r.retry>clock)return;
  r.retry=clock+.45;
  for(const span of [6.8,5.2,8.5,4.3]){
   const q=routePoint(r.course,r.d+span);
   if(!gapFree(r,q.x,q.z,3.4))continue;
   const arc=parkingArc(r,r.stop,r.d+span,true);
   if(!arc)continue;
   const mid=arc.curve.getPointAt(.55);
   if(!gapFree(r,mid.x,mid.z,2.45))continue;
   if(riders.some(o=>o!==r&&!o.rest&&o.course===r.course&&o.d<r.d+span&&o.d>r.d-3-o.speed*2.4))return;
   r.arc=arc;r.rest=false;r.foot=sign;r.side=0;r.lean=0;r.restAge=0;r.brake=true;
   return
  }
 }
 function lineup(path){
  preparePool();
  if(path.lesson)return [];
  const route=path.free?trails[0]:path,grid=[];
  function add(...args){grid.push(rider(grid.length,...args))}
  add(route,11,1.4,1.31);add(route,22,.32,-.62);add(route,route.len-19);
  for(let i=1;i<34;i++)add(route,route.len*(i+.17*sin(i*8))/34);
  // 自由探索時另有竹林、溪床與捷徑騎士。
  if(path.free)for(const [index,id] of [[2,1],[2,2],[3,3],[1,8]]){
   const course=trails[index],t=course.stages.find(t=>roadID(t.a)===id);
   if(t)add(course,mix(t.begin,t.end,.36))
  }
  addRestStops(grid);planBreaks(grid);
  return grid
 }
 function driver(){
  let route=plan,node;
  if(plan.free){
   // 自由探索取最近的完整環線，同距離時優先新手主線。
   let best=Infinity;
   for(const line of trails)for(const n of line.nodes){
    const d=(n.x-p.x)**2+(n.z-p.z)**2;
    if(d<best){best=d;route=line;node=n}
   }
  }else node=closestRoute(p.x,p.z);
  const r=driverAt(route,node.metres),q=r.point;
  return hypot(q.x-p.x,q.z-p.z)>max(5,width(q.s)+1.2)?null:r
 }
 function driverAt(route,metres){
  const r=rider(0,route,metres),q=r.point;
  return Object.assign(r,{pilot:true,bike:b,gear:p.gear,rpm:max(b.idle,p.rpm),pace:1,
   x:p.x,z:p.z,speed:p.v,throttle:p.throttle,stand:p.stand,lean:p.lean,
   side:-(p.x-q.x)*q.fz+(p.z-q.z)*q.fx})
 }
 // 距離取樣沿著行駛方向，反向路段也先看到前輪將跨過的根階。
 function readLine(r){
  const q=r.point,course=r.course,lot=r.d>=course.len;
  const span=clamp(2.3+r.speed*.77,3,8);
  const look=routePoint(course,r.d+span),near=routePoint(course,r.d+1.65);
  const turn=delta((lot?near:look).heading-q.heading)*smooth(0,1.5,r.d);
  const slope=lot?0:.58*(near.y-q.y)/1.65+.42*(look.y-q.y)/span;
  const sector=sectionAt(q.s),apron=lot||r.d<exitMetres||r.d>course.len-6;
  let obstacle=0,bump=0,avoid=0;
  if(!apron){
   const reach=clamp(1.6+r.speed*.53,2.3,5);
   const path=arrowPoint(q);
   avoid=(q.reversePath?-1:1)*(path.d||0);
   for(const piece of nearby(woodGrid,q.x,q.z)){
    const run=piece.run,d=(run.s-q.s)*(q.reversePath?-1:1);
    if(d< -1.35||d>reach)continue;
    const size=run.type===2?1:run.type===1?.87:.62;
    obstacle=max(obstacle,size*(1-smooth(reach*.44,reach,d))*smooth(-1.35,-.4,d));
    bump=max(bump,size*(1-smooth(.06,.57,abs(d-.69))))
   }
   // 石床無需每次掃描網格，近車以輪胎接觸包絡補足獨立石塊。
   if(r.rig||r.pilot){
    const a=footprint(near.x,near.z,.34);
    obstacle=max(obstacle,clamp((a.stone+a.penetration)*9))
   }
  }
  const pace=(sector.low*.29+sector.high*.71)*r.pace*paceScale(sector,wx)/3.6;
  const caution=.82*abs(turn)+.96*abs(slope)+.58*obstacle;
  // 開闊路段也讓慢速領騎者稍微提速，避免整列車受限。保留原有跟車距離與煞停判斷。
  const extra=r.pilot?.16:max(0,.96-r.pace)*.58;
  const open=extra&&!apron&&!puddle(q.s,q.reversePath?-r.side:r.side)?1-smooth(.06,.58,caution):0;
  const boost=open*clamp(sector.high/3.6-pace,0,extra*pace);
  const target=(apron?2.52:pace+boost)/(1+caution);
  return {turn,slope,apron,sector,lot,obstacle,bump,avoid,target,open}
 }
 function yieldToHorn(){
  let count=0,reply,resting,closest=Infinity,seatRange=Infinity;
  const fx=sin(p.heading),fz=-cos(p.heading);
  for(const r of riders){
   const x=r.x-p.x,z=r.z-p.z,gap=x*fx+z*fz;
   if(gap<-.5||gap>27||abs(r.point.y-p.height)>6)continue;
   if(r.arc)continue;
   if(r.rest){
    if(x*x+z*z<144){
     if(clock-r.greetAt>3)r.greetAt=clock;
     if(x*x+z*z<seatRange){seatRange=x*x+z*z;resting=r}
    }
    continue
   }
   if(abs(x*fz-z*fx)>2.55+gap*.19)continue;
   if(gap<closest){closest=gap;reply=r}
   if(!r.yielding){
    const side=-x*r.point.fz+z*r.point.fx;
    r.edge=abs(r.side)>.32?Math.sign(r.side):abs(side)>.26?Math.sign(side):1;
    r.yielding=.01;r.stopped=0;r.requestHeading=p.heading
   }
   count++
  }
  if(reply)speak(reply,'horn');else if(resting)speak(resting,'rest');
  return count
 }
 // 先看路肩有沒有樹幹、落差或另一台等候車，找不到時沿著原轍慢行。
 function openShoulder(r,q,side,passing=false){
  const [x,z]=offset(q,side),y=getHeight(x,z);
  if(abs(y-getHeight(q.x,q.z))>.48)return false;
  for(const tree of nearby(forestGrid,x,z)){
   if(tree.y>y+1.8||tree.y+tree.dy<y)continue;
   const u=tree.wall?clamp(((x-tree.x)*tree.dx+(z-tree.z)*tree.dz)/tree.wall):clamp((y+.8-tree.y)/max(.01,tree.dy));
   const dx=tree.x+tree.dx*u-x,dz=tree.z+tree.dz*u-z;
   const d=clamp(dx*q.fx+dz*q.fz,-.72,.72);
   if(hypot(dx-d*q.fx,dz-d*q.fz)<.44+mix(tree.r,tree.end,u))return false
  }
  return passing||!riders.some(o=>o!==r&&hypot(o.x-x,o.z-z)<2.25)
 }
 // 先反應、收油，再沿著路肩帶弧線煞停。選好一側後不因一格地形起伏就換邊。
 function pullOver(r,h,q,metreWidth,obstacle,desired,side){
  r.yielding+=h;
  const dx=p.x-r.x,dz=p.z-r.z;
  const passed=dx*sin(r.requestHeading)-dz*cos(r.requestHeading)>3.5;
  if(r.stopped>.85&&(passed||hypot(dx,dz)>31||r.stopped>7.5)||r.yielding>12){
   r.yielding=0;r.stopped=0;r.bay=0;
   return {desired,side}
  }
  if(r.stopped){r.stopped+=h;return {desired:0,side:r.side}}
  if(r.yielding<.28+.055*(r.i%4))return {desired,side:r.side};
  const space=clamp(metreWidth-.16,.72,1.46);
  if(!r.bay){
   const seek={desired:min(desired,2.05),side:r.side};
   if(obstacle>.36||space<.97&&r.yielding<2.3)return seek;
   // 先確認煞停距離內沒有樹幹或別的騎士。
   const ahead=routePoint(r.course,r.d+clamp(.8+r.speed*r.speed/7,1.55,6));
   const usable=s=>openShoulder(r,q,s)&&openShoulder(r,ahead,s);
   if(!usable(space*r.edge)){
    if(!usable(-space*r.edge))return seek;
    r.edge*=-1
   }
   r.bay=space*r.edge
  }
  side=r.bay;
  if(!openShoulder(r,q,side)){
   r.bay=0;
   return {desired:min(desired,1.55),side:r.side}
  }
  const remaining=abs(side-r.side);
  desired=min(desired,remaining<.085?0:.7+1.1*smooth(.08,.96,remaining));
  if(r.speed<.15&&remaining<.11){r.stopped=h;r.speed=desired=0;r.lateralSpeed=0}
  return {desired,side}
 }
 // 同線用里程辨識彎道，支線匯入時把讓路車投影到自己的預定輪跡。
 function passLine(r,other,room,ahead){
  if(!other.yielding&&!other.rest)return null;
  const same=other.course===r.course&&abs(other.d-r.d)<16;
  const gap=same?other.d-r.d:ahead;
  if(gap< -3.8||gap>12)return null;
  const q=same?other.point:routePoint(r.course,max(0,r.d+gap));
  const edge=(other.z-q.z)*q.fx-(other.x-q.x)*q.fz;
  const sign=Math.sign(edge);
  if(abs(edge)<.54||abs(edge)>2.2)return null;
  const away=clamp(1.3-abs(edge),0,min(.8,room+.22));
  const line=-sign*away;
  // 兩車含騎士的最大碰撞寬度合計 .94 m。預留餘裕，車身未離線仍須跟停。
  if(abs(edge-line)<1.08||!openShoulder(r,q,line,true)||!openShoulder(r,r.point,line,true))return null;
  if(gap>3&&!openShoulder(r,routePoint(r.course,r.d+gap*.5),line,true))return null;
  const clearance=sign*(edge-r.side-r.shove);
  // 已停在跟車距離內時也要能重新起步，給騎士約一個車長，加上改線所需的距離。
  const leadIn=2.18+max(0,1.1-clearance)/.54;
  return {side:line,distance:abs(gap),speed:clearance>1.07||gap< -2.25?2.75:gap>leadIn?1.55:0}
 }
 // 以雙方前進方向的角平分線估計交會處的側距。重疊車轍各靠右，
 // 已分岔的兩條車轍則往外側讓，否則兩人靠右反而同時切進對方路徑。
 function meetingSide(r,q,room,other){
  const b=other.point,fx=q.fx-b.fx,fz=q.fz-b.fz;
  const offset=(b.z-q.z)*fx-(b.x-q.x)*fz;
  const edge=clamp(room+.19,.61,.83)*(offset>.4*hypot(fx,fz)?-1:1);
  return openShoulder(r,q,edge,true)&&openShoulder(r,routePoint(r.course,r.d+1.8),edge,true)?edge:0
 }
 // 車頭過近無法再靠前進取得轉向角時，容許低速以腳撐地挪出起步空間。
 function changeLine(r,h,side,paddle){
  const error=side-r.side,rate=clamp(r.speed*.65,paddle?.48:0,1.16);
  const target=clamp(error*2.45,-rate,rate);
  r.lateralSpeed+=clamp(target-r.lateralSpeed,-2.15*h,2.15*h);
  if(!r.speed&&!paddle)r.lateralSpeed=0;
  r.side+=r.lateralSpeed*h;
  const steer=atan2(r.lateralSpeed,max(.84,r.speed));
  r.bearing=approach(r.bearing,steer,6.8,h);
  return steer
 }
 function advance(r,h){
  const q=r.point,course=r.course;
  const {turn,slope,apron,sector,lot,obstacle,bump,avoid,target,open}=readLine(r);
  const metreWidth=lot?2:width(q.s);
  let desired=target,side=apron?0:avoid+.15*sin(r.d*.22+r.i);
  const dx=p.x-r.x,dz=p.z-r.z,ahead=dx*q.fx+dz*q.fz,lateral=-dx*q.fz+dz*q.fx;
  const room=lot?.68:min(1.28,max(0,metreWidth-.58));
  let blocked=false,paddle=false,meeting=null;
  // 停車場的單向迴轉弧兩邊車頭相反，已各有車道，不要為了「會車」切進另一道。
  if(!lot&&!r.pilot&&p.pilot&&p.pilot.d<p.pilot.course.len&&ahead>-2.6&&ahead<10&&abs(lateral)<2.2&&cos(p.heading-q.heading)<-.68){
   meeting=p.pilot
  }else if(!r.pilot&&abs(lateral)<1.9&&ahead>-11&&ahead<10){
   // 窄轍跟車，寬處讓出行車線。有側向空間才繞過等候的玩家。
   if(room>.63)side=(lateral+r.side>.16?-1:1)*room;
   if(ahead>0&&abs(lateral)<1.1){
    const follow=max(0,(ahead-3.6)*.77);
    blocked=follow<.4&&follow<desired;
    desired=min(desired,follow)
   }
   if(ahead<0&&p.v>r.speed+.6&&room>.63)desired*=.73
  }
  let nearestPass=Infinity;
  for(const other of riders){
   if(other===r||abs(other.x-r.x)>12||abs(other.z-r.z)>12||abs(other.point.y-q.y)>1.8)continue;
   const x=other.x-r.x,z=other.z-r.z,gap=x*q.fx+z*q.fz;
   const across=z*q.fx-x*q.fz,axis=other.point;
   const alignment=axis.fx*q.fx+axis.fz*q.fz;
   // 讓已開始進出車位的騎士先完成轉彎。提早在彎道外停下，不佔住他下一個車身的位置。
   if(other.arc){
    const a=other.arc,next=a.curve.getPointAt(min(1,(a.progress+1.22)/a.length));
    const dx=next.x-r.x,dz=next.z-r.z,forward=dx*q.fx+dz*q.fz;
    if(forward>0&&abs(dz*q.fx-dx*q.fz)<1.4)desired=min(desired,max(0,(forward-2.4)*.85))
   }
   // 急彎外側的停車位可能落在車頭切線上，沿實際路徑仍相隔整條車道。
   if(other.rest&&other.course===course&&abs(other.d-r.d)<16&&abs(other.side)>2.2)continue;
   if(!r.yielding&&(other.yielding||other.rest)){
    const pass=passLine(r,other,room,gap);
    if(pass){
     if(pass.distance<nearestPass){side=pass.side;nearestPass=pass.distance}
     desired=min(desired,pass.speed);
     if(!pass.speed)paddle=true;
     continue
    }
   }
   if(!lot&&other.d<other.course.len&&!other.rest&&!other.arc&&alignment<-.68&&gap>-2.6&&gap<10&&abs(across)<2.2){
    if(!meeting||x*x+z*z<(meeting.x-r.x)**2+(meeting.z-r.z)**2)meeting=other;
    continue
   }
   // 岔路先到者先行。只比較兩條前進射線都會經過的交點，避免平行車流互等。
   if(!other.rest&&!other.arc&&abs(alignment)<.68&&other.speed>.2&&
      (course!==other.course||abs(other.d-r.d)>9)){
    const cross=q.fx*axis.fz-q.fz*axis.fx;
    const mine=(x*axis.fz-z*axis.fx)/cross,theirs=-across/cross;
    if(mine>0&&mine<9&&theirs>-.9&&theirs<7&&
       (mine>theirs+.15||abs(mine-theirs)<=.15&&!r.pilot&&r.i>other.i)){
     desired=min(desired,max(0,(mine-2.6)*.82))
    }
   }
   if(gap>.1&&abs(across)<1.12&&(alignment>.48||other.rest||other.yielding)){
    if(gap<ahead)blocked=false;
    desired=min(desired,max(0,(gap-3.4)*.78))
   }
  }
  if(meeting&&!r.yielding&&nearestPass===Infinity){
   side=meetingSide(r,q,room,meeting);paddle=!!side;
   desired=min(desired,side?1.82:.65);
   if(paddle&&abs(side-r.side)>.25&&(meeting.x-r.x)**2+(meeting.z-r.z)**2<2.6**2)desired=0;
  }
  // 先後出發。到達集結區留一下，再繞回林道。
  if(clock<r.wait){desired=0;side=r.side}
  // 只有直接受玩家阻擋的車友能催促。排隊、等候出發、鳴笛停讓及救援均不計。
  if(!r.pilot)r.blockedTime=blocked&&started&&!publicRoom.active&&!p.pilot&&!p.recovery&&!p.fall&&!p.backTime&&
   p.v<.16&&!p.walk.speed&&r.speed<.45&&!r.hit&&!r.hold&&!r.yielding&&clock>=r.wait?(r.blockedTime||0)+h:0;
  if(r.hold>0){r.hold=max(0,r.hold-h);desired=0}
  if(r.yielding)({desired,side}=pullOver(r,h,q,metreWidth,obstacle,desired,side));
  if(!r.yielding)side=clamp(side,-room-.2,room+.2);
  if(!lot&&r.d>course.len-10)desired=min(desired,1.96);
  if(lot){
   // 入彎前看出口，彎心保留一點動力，回正後再加速。
   const ahead=routePoint(course,r.d+2.9),bend=abs(delta(ahead.heading-q.heading));
   desired=min(desired,2.16-.82*smooth(.25,1.31,bend));
   r.gaze=approach(r.gaze,clamp(-.63*delta(ahead.heading-q.heading),-.86,.86),5.6,h)
  }else r.gaze=approach(r.gaze,0,6,h);
  r.hit=max(0,r.hit-h);
  if(r.hit>.24)desired=0;
  // 進彎先收油，出彎再加速。跟車和坡度影響油門，煞車時上身往前。
  const acc=clamp((desired-r.speed)*2.2,-3.9,1.84+(r.pilot?.22*open:0));
  r.speed=max(0,r.speed+acc*h);
  r.slope=slope;r.bump=bump;r.obstacle=obstacle;
  r.rough=apron?0:sector.roughness;
  // 坡前移身，根階前短暫卸載，通過前輪後再回到爬坡姿勢。
  const shift=clamp(2.7*slope+.11*acc-.53*obstacle+.72*bump,-1,1);
  r.weight=approach(r.weight,shift,7,h);
  r.nod=approach(r.nod,clamp(-acc*.18-.48*bump,-.68,1),9,h);
  const steer=changeLine(r,h,side,paddle&&!r.hold&&clock>=r.wait&&!r.yielding);
  r.yaw=approach(r.yaw,clamp(turn+steer*.86,-.64,.64),6,h);
  const pulse=.5+.5*sin(clock*(4.2+.18*r.i)+r.i);
  r.load=clamp(.23+.39*acc+1.48*slope+.08*r.rough+obstacle*(.12+.33*pulse));
  motor(r,h);
  r.brake=desired<r.speed-.22||r.speed<.25;
  const lean=lot?clamp(atan2(turn*r.speed*r.speed,1.65*9.81)+steer*.26,-.29,.29):clamp(turn*(.133+.074*r.speed)+steer*.42,-.53,.53);
  r.lean=approach(r.lean,lean*smooth(.17,1.18,r.speed)+(r.stopped?-.094:0),5,h);
  const inner=Math.sign(turn)*smooth(.24,.78,abs(turn))*(1-smooth(2.8,4.7,r.speed));
  const dab=r.speed<1.15&&(!r.yielding||r.speed<.54)?-1:obstacle>.49&&r.speed<2.2?(turn>0?1:-1):inner;
  const aim=r.pedal&&dab<0?0:lot&&r.speed>.85?inner:dab;
  // 先把上一彎的腳收回腳踏。換邊時不讓膝蓋和鞋尖直接跨越車身。
  const swap=r.foot*aim<0;
  r.foot=approach(r.foot,swap?0:aim,swap?17:lot?6:10,h);
  if(abs(r.foot)<.035&&(swap||!aim))r.foot=0;
  const raised=clamp(.47*r.rough+abs(slope)*2.35+.94*obstacle+((!lot&&course.len-r.d<17)?.59:0));
  r.stand=approach(r.stand,raised*smooth(.44,1.73,r.speed)*(1-abs(r.foot))*(1-.61*abs(inner)),7,h);
  const travel=r.speed*h;
  r.wheel=(r.wheel+h*hypot(r.speed,r.lateralSpeed)/.34)%TAU;
  r.d+=travel;
  if(r.pilot&&!plan.free)r.d=min(course.len,r.d);
  if(!lot&&r.d>=course.len)r.hold=1.2+.21*(r.i%4);
  if(lot&&r.d>=course.len+lotTurn.getLength())r.d=exitMetres+(r.d-course.len-lotTurn.getLength());
  r.point=routePoint(course,r.d);
  r.shove*=exp(-h*2.7);
  const offsetM=r.side+r.shove;
  r.x=r.point.x-r.point.fz*offsetM;r.z=r.point.z+r.point.fx*offsetM
 }
 function motor(r,h){
  const bike=r.bike;
  r.pedal=Math.sign(r.pedal)*max(0,abs(r.pedal)-h*3.7);
  r.cut=max(0,r.cut-h);r.waitGear=max(0,r.waitGear-h);
  const rpm=g=>r.speed*bike.rev/bike.road[g-1];
  if(!r.waitGear){
   const cruise=smooth(8500,12800,bike.rev)*(1-r.load);
   const up=bike.shiftAt*(.56-.114*cruise+.22*r.load+.08*r.obstacle+.09*clamp(-r.slope*4));
   const dir=r.gear<bike.count&&rpm(r.gear)>up?1:r.gear>1&&rpm(r.gear-1)<up*.74?-1:0;
   if(dir){r.pedal=dir;r.gear+=dir;r.cut=dir>0?bike.cut*.001:.074;r.waitGear=.44}
  }
  const blip=r.pedal<0&&r.speed>1?.47*smooth(.48,.91,-r.pedal):0;
  const idle=r.speed<.15&&(r.load<.35||r.stopped>0);
  const opening=blip||(r.cut||idle?0:r.load);
  r.throttle=approach(r.throttle,opening,opening>r.throttle?6:16,h);
  r.rpm=approach(r.rpm,clamp(max(rpm(r.gear)*(1+.24*blip),mix(bike.idle,bike.clutch*(1+.47*r.obstacle),r.throttle)),bike.idle,bike.rev),r.cut?27:10,h)
 }
 // 前後輪與車身分別取圓，在每個物理子步解算，避免低幀率穿車。
 function contact(h){
  p.contactDelay=max(0,p.contactDelay-h);
  if(p.fall||p.backTime)return;
  for(const rig of pool){
   const r=rig.owner;
   if(!r||r.remote||abs(p.x-r.x)>2.9||abs(p.z-r.z)>2.9||abs(p.height-getHeight(r.x,r.z))>1.65)continue;
   const q=r.point,fx=sin(p.heading),fz=-cos(p.heading);
   let overlap=0,nx=0,nz=0;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const dx=p.x+fx*i*model.l-r.x-q.fx*j*.71,dz=p.z+fz*i*model.l-r.z-q.fz*j*.71;
    const dist=hypot(dx,dz),depth=(i?.34:.47)+(j?.34:.47)-dist;
    if(depth<=overlap)continue;
    overlap=depth;nx=dist>.001?dx/dist:-fx;nz=dist>.001?dz/dist:-fz
   }
   if(r.rest){
    const step=smooth(.16,.76,r.offBike),u=mix(r.x,r.seatU,step),v=mix(r.z,r.seatV,step);
    const along=clamp((u-p.x)*fx+(v-p.z)*fz,-model.l,model.l);
    const x=p.x+fx*along-u,z=p.z+fz*along-v,d=hypot(x,z);
    if(.79-d>overlap){
     overlap=.79-d;nx=d>.001?x/d:-fx;nz=d>.001?z/d:-fz
    }
   }
   if(!overlap)continue;
   const normal=nx*fx+nz*fz,other=nx*q.fx+nz*q.fz,lateral=-nx*q.fz+nz*q.fx;
   const impact=max(0,r.speed*other-p.vx*nx-p.vz*nz);
   // 推開交疊部分，側擦保留切向速度，迎面或追撞則卸掉較多動能。
   const shove=r.rest||r.arc?0:min(max(0,.55-abs(r.shove)),overlap*.46*abs(lateral));
   r.shove-=Math.sign(lateral)*shove;r.x+=q.fz*Math.sign(lateral)*shove;r.z-=q.fx*Math.sign(lateral)*shove;
   p.x+=nx*(overlap-shove*abs(lateral)+.002);p.z+=nz*(overlap-shove*abs(lateral)+.002);
   if(normal<0)p.v=max(0,p.v+impact*normal*.89);
   if(normal>0&&p.walk.speed){p.walk.blocked=.3;p.walk.speed=0}
   if(other>0)r.speed=max(0,r.speed-impact*other);
   if(impact<.34||p.contactDelay>0)continue;
   p.contactDelay=.42;r.hit=.63;r.brake=true;
   p.kick=max(p.kick,clamp(.16+.082*impact));p.kickYaw+=clamp(impact*.14,0,1.18)*(-nx*fz+nz*fx);
   if(impact>6.9){tipOver('碰撞倒車',nx*fz-nz*fx);return}
   hit('trunk',clamp(.12+.064*impact));p.stun=max(p.stun,min(.34,impact*.044));
   tell(impact>2.7?'車輛碰撞　減速':'擦碰車輛',.86)
  }
 }
 // 先用包圍盒篩選，再用前輪、車身、後輪三個接觸區求法向衝量。
 function separate(a,b){
  if((a.rest||a.arc)&&(b.rest||b.arc)||abs(a.x-b.x)>2.35||abs(a.z-b.z)>2.35||abs(a.point.y-b.point.y)>1.8)return;
  const A=a.point,B=b.point;
  let nx=0,nz=0,depth=0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const x=a.x-b.x+.71*(i*A.fx-j*B.fx),z=a.z-b.z+.71*(i*A.fz-j*B.fz);
   const d2=x*x+z*z,reach=(i?.34:.47)+(j?.34:.47);
   if(d2>=reach*reach)continue;
   const d=sqrt(d2);
   if(reach-d<=depth)continue;
   depth=reach-d;nx=d>.0001?x/d:-A.fz;nz=d>.0001?z/d:A.fx
  }
  if(depth<=0)return;
  const ma=a.rest||a.arc?0:1/(a.bike.stat[2]+75*a.person[2]),mb=b.rest||b.arc?0:1/(b.bike.stat[2]+75*b.person[2]);
  const va=(A.fx*a.speed-A.fz*a.lateralSpeed)*nx+(A.fz*a.speed+A.fx*a.lateralSpeed)*nz;
  const vb=(B.fx*b.speed-B.fz*b.lateralSpeed)*nx+(B.fz*b.speed+B.fx*b.lateralSpeed)*nz;
  const closing=max(0,vb-va);
  function push(r,sign,share){
   if(!share)return;
   const q=r.point,along=sign*(q.fx*nx+q.fz*nz),side=sign*(q.fx*nz-q.fz*nx);
   const move=(depth+.002)*share,impulse=closing*share*1.09;
   r.d=clamp(r.d+move*along,0,r.course.len+lotTurn.getLength()-.001);
   r.side+=move*side;r.speed=max(0,r.speed+impulse*along);
   r.lateralSpeed=clamp(r.lateralSpeed+impulse*side,-1.8,1.8);
   if(closing>.32){
    r.hit=max(r.hit,clamp(.21+closing*.07,.22,.72));r.brake=true;
    r.lean=clamp(r.lean-side*impulse*.065,-.58,.58);
    r.nod=clamp(r.nod-along*impulse*.09,-.65,.92)
   }
   r.point=routePoint(r.course,r.d);
   r.x=r.point.x-r.point.fz*(r.side+r.shove);r.z=r.point.z+r.point.fx*(r.side+r.shove)
  }
  push(a,1,ma/(ma+mb));push(b,-1,mb/(ma+mb))
 }
 function resolveRiders(){
  // 先排除不可能接觸的遠車。依原順序讀取最新位置，避免漏掉前一對推擠造成的接觸。
  for(let i=0;i<riders.length;i++){
   const a=riders[i];
   for(let j=i+1;j<riders.length;j++){
    const b=riders[j];
    if(abs(a.x-b.x)<=2.35&&abs(a.z-b.z)<=2.35)separate(a,b)
   }
  }
 }
 function move(h){
  if(!riders.length)return;
  clock+=h;
  // 遠車原本每 11 個物理步一起探路。依編號錯開，仍按實際累積時間前進。
  if(h)farPhase=(farPhase+1)%11;
  for(const r of riders){
   if(r.rest){takeBreak(r,h);continue}
   r.lag+=h;
   if(h&&!r.yielding&&(r.rig?r.lag<1/60:r.i%11!==farPhase&&r.lag<.085))continue;
   if(!r.arc)seekBreak(r,r.lag);
   if(r.arc)rollToBay(r,r.lag);else advance(r,r.lag);
   r.lag=0
  }
  collisionTime+=h;
  if(collisionTime>=1/60){collisionTime=0;resolveRiders();encounters()}
 }
 // 騎乘、休息與飛行固定使用同一位車友的模型，不因距離排序把另一輛車換到眼前。
 // Local companions use six engine profiles. Prepare just those six models.
 async function prepareFleet(){
  let start=performance.now();
  for(const _ of prepareMotorcycles(fleet)){
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
 }
 function soloDetail(r,d2){
  const near=d2<(r.motor?6.6:5.4)**2;
  if(near===!!r.motor||!models[r.bikeIndex]?.roomBike.ready)return false;
  if(near)r.motor=nearMotorcycle(r.bikeIndex);
  else{r.rig?.removeKit();r.motor.dispose();r.motor=null}
  return true
 }
 async function prepareRoom(){
  // Keep mesh creation out of the first full snapshot, particularly on mobile.
  let start=performance.now();
  prepareRoomAudio();
  for(const _ of prepareMotorcycles()){
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
  // Mirror pieces may not have been visited in the fitting room.
  for(const [key,index] of [['upper',2],['sleeve',2],['thigh',3],['boot',4],['kickGrip',5],['knee',7],['elbow',8],['tricep',8]]){
   for(const item of kitModels[index])for(const side of [-1,1]){
    gearShape(key,item.id,side);
    if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
   }
  }
  for(const [key,index] of [['chest',2],['armor',6]])for(const item of kitModels[index]){
   gearShape(key,item.id);
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
  while(pool.length<49){
   const rig=makeTrailRider(...colors[pool.length%colors.length]);
   rig.root.visible=false;pool.push(rig);
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
 }
 const remoteView=new T.Frustum(),clipMatrix=new T.Matrix4(),bounds=new T.Sphere(V(),2.35);
 function update(eye=p,actors=riders,high=false){
  const flying=eye!==p,online=actors!==riders&&actors[0]?.remote;
  if(online&&!high){
   const cam=flying?airCam:camera;
   remoteView.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  const mirror=online&&!flying&&mirrorDue(last);
  let retired=false,builtBike=false,nextKit,nextBike,nextDistance=10**2,bikeDistance=8**2;
  const view=flying?eye:camera.position;
  for(let i=0;i<max(actors.length,pool.length);i++){
   const r=actors[i],rig=pool[i]??=makeTrailRider(...colors[i%colors.length]);
   if(r)r.range=(r.x-eye.x)**2+(r.z-eye.z)**2;
   if(r&&!r.remote){
    const planar=(view.x-r.x)**2+(view.z-r.z)**2;
    if(r.motor||planar<49||!flying&&r.range<49){
     const d2=planar+(view.y-(getHeight(r.x,r.z)+.9))**2;
     soloDetail(r,flying?d2:min(r.range,d2))
    }
   }
   if(r?.remote){
    // Share one terrain sample between distance, culling and the animated rig.
    r.floorY=high?undefined:getHeight(r.x,r.z);
    const floorY=high?0:r.floorY+1;
    bounds.center.set(r.x,floorY,r.z);
    if(high)r.range=Infinity;
    else if(flying)r.range+=(eye.y-floorY)**2;
    // Wider retention band and one retirement per frame avoid many GL deletions on ascent.
    const d2=high?Infinity:flying?r.range:min(r.range,(view.x-r.x)**2+(view.z-r.z)**2+(view.y-floorY)**2);
    if(r.closeKit&&(r.kit!==r.closeKit.kit||!retired&&d2>12**2)){
     r.rig?.removeKit();r.closeKit.dispose();r.closeKit=null;retired=true
    }
    if(r.fullBike&&d2>13**2){r.rig?.removeKit();r.fullBike.dispose();r.fullBike=null}
    const close=d2<(r.motor?6.6:5.4)**2;
    if(close&&!r.fullBike&&!builtBike&&models[r.bikeIndex]?.roomBike.ready){
     r.fullBike=nearMotorcycle(r.bikeIndex);builtBike=true
    }else if(!r.fullBike&&d2<bikeDistance&&models[r.bikeIndex]?.roomBike.ready){
     nextBike=r;bikeDistance=d2
    }
    r.motor=close?r.fullBike:null;
    const near=r.kit&&d2<(r.detail?8:6.5)**2;
    if(r.kit&&!r.closeKit?.ready&&d2<10**2){
     // Finish a pending outfit before another one at a similar range.
     const score=d2*(r.closeKit ? .55 : 1);
     if(score<nextDistance){nextKit=r;nextDistance=score}
    }
    r.detail=near&&r.closeKit?.ready?r.closeKit:null
   }
   // 車友離房時後方索引會往前移，保留已經重新指派的模型。
   if(rig.owner?.rig===rig&&rig.owner!==r)rig.owner.rig=null;
   if(!r||!flying&&r.range>=78**2){
    if(r)r.rig=null;
    rig.owner=null;rig.root.visible=false;continue
   }
   rig.owner=r;r.rig=rig;
   // Names, map pins, beacons and audio follow the interpolated position even off screen.
   if(online&&(high||r.range>200**2||(!mirror||r.range>12**2)&&!remoteView.intersectsSphere(bounds))){
    rig.root.visible=false;continue
   }
   rig.root.visible=true;
   rig.pose(r,flying?1:1-smooth(57,78,sqrt(r.range)))
  }
  // Build ahead of the 6.5 m switch; finish atomically, even in a mirror.
  if(nextKit){
   const until=performance.now()+(handheld?1.25:1.65);
   nextKit.closeKit??=closeRider(nextKit.kit,true);
   nextKit.closeKit.prepare(until)
  }else if(nextBike&&!builtBike&&!retired)nextBike.fullBike=nearMotorcycle(nextBike.bikeIndex)
 }
 return {startRide,prepareRoom,prepareFleet,soloDetail,warmFleet:()=>warmRoomModels(fleet),clear,move,update,contact,separate,talkHUD,get speech(){return speech},advance,driver,driverAt,lineup,pool,riders,yieldToHorn,routePoint,readLine,motor}
})();
