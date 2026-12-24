// 行前選路。暫選路線和鏡頭座標均與騎乘狀態分開，確認時才切換路線。
const scout={index:0,x:-150,z:671,scale:0,fit:0,w:0,h:0,facing:0,steps:0,angle:0,turn:null,wheel:null,full:true,pinch:null,points:[],target:null,pan:new Map(),raised:false};
const landSigns=[
 [marks[14],'右線 XC-1'],[marks[30],'右線 XC-2'],[marks[115]+7,'兒童坡'],[pin.drop,'萊爾富下坡'],
 [marks[59],'萊爾富上坡'],[span(4,.42),'逃生坡'],[marks[62],'龜兔坡'],[span(14,.55),'鬼爪 XC'],[span(2,.56),'東側溪谷'],
 [tracks[12].from,'竹林休息區'],[span(13,.32),'奶瓶下坡'],[tracks[11].pins[18],'電塔底'],[span(1,.58),'竹林坡'],
 [pin.east,'大電塔'],[tracks[15].pins[3],'ADV 電塔'],[span(11,.29),'下電塔'],[span(13,.94),'阿華坡'],
 [span(19,.63),'西稜'],[span(3,.53),'鬼爪坡'],[span(10,.54),'右岸'],[marks[66],'溫室草徑'],[pin.low,'谷底'],
 [span(5,.6),'西稜延伸'],[span(17,.45),'XC 西側線'],[span(23,.57),'東塔迴圈']
].map(([s,name])=>({...at(s),name}));
function surveyPaths(route){
 if(!scout.roads){
  scout.roads=new Path2D();
  const pathOf=nodes=>{let path=new Path2D();for(let i=0;i<nodes.length;i+=2)path.lineTo(nodes[i].x,nodes[i].z);let q=nodes.at(-1);path.lineTo(q.x,q.z);return path};
  scout.network=tracks.flatMap(t=>t.list);
  for(const r of tracks)scout.roads.addPath(pathOf(r.list));
  for(let r of garageRoutes)if(!r.free)r.previewInk=pathOf(r.nodes)
 }
 return route.previewInk
}
// 僅鎖定路線時重畫。依實際騎乘順序取樣，自由探索則保留各條獨立支線。
function drawTrackLayout(route){
 const lines=route.free?tracks.map(t=>t.list):[route.nodes];
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 for(const line of lines)for(const {x,z} of line){
  x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)
 }
 // 車庫縮圖與選路地圖共用北朝上的方位。
 const k=min(148/(x1-x0),96/(z1-z0));
 function point(q){
  const dx=(q.x-(x0+x1)/2)*k,dz=(q.z-(z0+z1)/2)*k;
  return [86+dx,60+dz]
 }
 const paths=lines.map(line=>{
  let path='',lastX=Infinity,lastY=Infinity;
  for(const q of line){
   const [x,y]=point(q);
   if(q!==line.at(-1)&&hypot(x-lastX,y-lastY)<1.1)continue;
   path+=(path?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);lastX=x;lastY=y
  }
  return path
 }).join('');
 const [x,y]=point(route.free?launchPoint():route.nodes[0]);
 let arrows='';
 if(!route.free)for(const f of [.19,.6]){
  const i=floor(route.nodes.length*f),[u,v]=point(route.nodes[i]);
  const [a,b]=point(route.nodes[i+8]);
  arrows+='<path transform="translate('+u+' '+v+') rotate('+atan2(b-v,a-u)*180/PI+')" d="M-5 -5L6 0L-5 5L-3 0Z" fill="#ff9b59" stroke="#182427" stroke-width="1"/>'
 }
 $('trackLayout').innerHTML='<svg viewBox="0 0 172 120" fill="none" stroke-linejoin="round" stroke-linecap="round">'+
  '<g class="trackNorth" fill="#c3ded4" transform="translate(155 26)"><text y="-9" text-anchor="middle" font-size="11" font-weight="700">N</text><path d="M0 -6L4 5L0 3L-4 5Z"/></g>'+
  '<path d="'+paths+'" stroke="#0c2326" stroke-width="'+(route.free?3.5:6.5)+'"/>'+
  '<path class="trackLine" d="'+paths+'" stroke="#fff9e7" stroke-width="'+(route.free?1.5:route.lesson?3.3:2.6)+'"/>'+arrows+
  '<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="#65ffcd" stroke="#103031" stroke-width="2"/></svg>'
}
function spotList(route){
 const t=[{...(route.lesson?route.nodes[0]:launchPoint()),name:'柏油路起點'}];
 if(route.free)t.push(...landSigns);
 else route.targets.forEach((q,i)=>t.push({...q,name:'CP '+pad(i+1)+'　'+(i===route.targets.length-1?'終點':route===trails[0]?cpClips[i][0]:fieldName(q.s))}));
 return t
}
function fillSpots(id,route,initial){
 scout.points=spotList(route);
 $(id).innerHTML='<option value="-1">'+initial+'</option>'+scout.points.map((q,i)=>'<option value="'+i+'">'+q.name+'</option>').join('')
}
function openPlanner(big=false){
 if(mode!=='garage')return;
 leaveGaragePreview();clearKeys();mode='plan';soundSet();mouse=null;spin=0;
 $('menu').hidden=$('back').hidden=true;$('planner').hidden=false;scout.index=garageRouteIndex();scout.facing=scout.steps=scout.angle=0;scout.turn=null;scout.travel=null;cancelPlanInput();
 $('routes').innerHTML=[lessonRoute,...trails].map(r=>'<button class="'+(r.lesson?'lesson':'')+'" data-route="'+garageRoutes.indexOf(r)+'"><b>'+r.title+'</b><span>'+kmText(r)+'</span></button>').join('');
 for(let item of $('routes').children)item.onclick=()=>selectPlan(Number(item.dataset.route));
 setExpand(big,false);selectPlan(garageRouteIndex())
}
function leavePlan(commit=false){
 if(mode!=='plan')return;
 mode='garage';soundSet();$('planner').hidden=true;$('menu').hidden=$('back').hidden=false;
 if(commit)switchRoute(scout.index);
 settlePlanTurn();cancelPlanInput();scout.travel=null;lastChoice=-1;resize();$('routeSelect').focus({preventScroll:true})
}
function selectPlan(i){
 const u=scout,animate=garageRoutes[i].lesson&&u.index!==i&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const from={x:u.x,z:u.z,scale:u.scale,angle:delta(u.angle),
  index:u.travel&&u.travel.blend<.5?u.travel.from.index:u.index};
 cancelPlanInput();u.turn=u.travel=null;u.steps=u.facing=u.angle=0;
 const r=garageRoutes[i];scout.index=i;scout.target=null;surveyPaths(r);
 for(const btn of $('routes').children)btn.setAttribute('aria-pressed',Number(btn.dataset.route)===i);
 $('routeNote').textContent=r.note;
 const heights=(r.free?tracks.flatMap(t=>t.list):r.nodes).map(q=>q.y+247);
 $('planNums').innerHTML='<span>'+(r.free?'全路網':r.targets.length+' 個檢查點')+'</span><span>海拔 '+round(min(...heights))+'–'+round(max(...heights))+' m</span>';
 $('planKey').textContent=r.short+'　'+kmText(r);fillSpots('planSpot',r,r.free?'定位地標':'定位檢查點');
 resizePlan(true);
 if(animate){
  const to={x:u.x,z:u.z,scale:u.scale};
  // 只有進入新手教學時，才從林道全圖移到柏油環線。
  const distance=hypot(from.x-to.x,from.z-to.z);
  const base=min(from.scale,to.scale);
  const wide=max(base*.82/(1+.26*distance*base/u.h),min(base,.45*u.h/landDepth));
  u.travel={from,to,wide,blend:0,start:performance.now(),ms:clamp(510+abs(Math.log(to.scale/from.scale))*90,510,850)};
  animatePlanTurn(u.travel.start)
 }
}
function setExpand(v,repaint=true){
 $('planner').classList.toggle('expand',v);$('planExpand').setAttribute('aria-pressed',v);
 $('planExpand').title=v?'返回選路 (M)':'展開地圖 (M)';$('planExpand').setAttribute('aria-label',v?'返回選路':'展開地圖');
 if(repaint)resizePlan()
}
function surveyCanvas(c,w,h){
 let k=min(2,devicePixelRatio||1);
 if(c.width!==round(w*k)||c.height!==round(h*k)){c.width=max(1,round(w*k));c.height=max(1,round(h*k))}
 let g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);return g
}
// 自動取景一律北朝上。Q / E 手動旋轉只影響當前檢視。
function planDial(){
 const u=scout;
 northDial('plan',u.angle);
 if(!u.turn)$('planNorth').setAttribute('aria-description','北方在地圖'+['上方','左側','下方','右側'][u.facing])
}
function resizePlan(reset=false){
 if(mode!=='plan')return;
 const u=scout,box=$('boardMap').getBoundingClientRect();
 if(reset||u.w!==box.width||u.h!==box.height)u.wheel=null;
 u.w=box.width;u.h=box.height;
 u.occlusion=['planCompass','planZoom'].map(id=>{
  const q=$(id).getBoundingClientRect();
  return [q.left-box.left-5,q.top-box.top-6,q.right-box.left+5,q.bottom-box.top+6]
 });
 const top=$('planSpot').getBoundingClientRect().bottom-box.top+10;
 const bottom=box.bottom-$('planBottom').getBoundingClientRect().top+9;
 u.minY=top+9;u.maxY=u.h-bottom-9;
 u.cy=u.h*.5;
 if(reset||u.full)return fitPlan();
 u.fit=routeView(u.angle).scale;
 u.scale=clamp(u.scale,planMinScale(),planMaxScale());drawPlan()
}
// 預設全圖是重置位置。手動縮放可以越過它，看見路網外圍或放大到局部。
function planMinScale(){
 const u=scout;
 return min(u.fit*.5,.85*min(u.w/landWidth,u.h/landDepth))
}
function planMaxScale(){return max(12,scout.fit*2)}
// 五條林道路線共用同一個滿幅範圍，切換時只換亮起的車轍。
function routeView(angle){
 const u=scout,C=cos(angle),S=sin(angle),route=garageRoutes[u.index];
 const nodes=route.lesson?route.nodes:u.network;
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const q of nodes){
  const x=C*q.x-S*q.z,y=S*q.x+C*q.z;
  x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
 }
 const cx=(x0+x1)/2,cy=(y0+y1)/2,bottom=u.maxY-4;
 let top=u.minY+4;
 let left=14,right=u.w-14;
 function fit(){
  const scale=clamp(min((right-left)/max(1,x1-x0),(bottom-top)/max(1,y1-y0)),.01,12);
  const x=cx+(u.w-left-right)*.5/scale,y=cy+(u.h-top-bottom)*.5/scale;
  return {x:x*C+y*S,z:y*C-x*S,scale}
 }
 // 羅盤、縮放鍵只佔用局部。先嘗試滿幅，確有車轍落在按鈕下才讓出那一側。
 let view=fit();
 for(const i of [1,0,1]){
  const [l,t,r,b]=u.occlusion[i];
  if(i===0?left>=r+5:right<=l-5)continue;
  if(nodes.some(q=>{
   const dx=q.x-view.x,dz=q.z-view.z;
   const x=u.w/2+(C*dx-S*dz)*view.scale,y=u.h/2+(S*dx+C*dz)*view.scale;
   return x>l-5&&x<r+5&&y>t-5&&y<b+5
  })){
   // 狹長橫向路線通常挪到羅盤下方，比空出整條左欄更大。
   if(i===1)right=l-6;
   else if((bottom-b-6)/(y1-y0)>(right-r-6)/(x1-x0))top=b+6;
   else left=r+6;
   view=fit()
  }
 }
 return view
}
function fitPlan(keepAngle=false){
 const u=scout;u.travel=null;
 if(keepAngle!==true){u.turn=null;u.facing=u.steps=u.angle=0}
 const view=routeView(u.angle);
 Object.assign(u,view,{fit:view.scale,target:null,full:true,wheel:null});$('planSpot').value='-1';drawPlan()
}
// 復用行車地圖的正逆變換，明確傳入選路角度以隔離車頭朝上設定。
function planFrame(){
 const u=scout;return mapFrame(u.w,u.cy*2,u.x,u.z,u.scale,u.angle)
}
function planOffset(x,y){return planFrame().inverse(x,y)}
function planPoint(x,y){
 const u=scout,[dx,dz]=planOffset(x-u.w/2,y-u.cy);
 return {x:u.x+dx,z:u.z+dz}
}
// 目標以 90° 為單位累加，畫面和指標讀取同一個連續角度。
function settlePlanTurn(){
 const u=scout;
 u.turn=null;u.steps%=4;u.angle=u.steps*PI/2
}
function turnPlan(step){
 if(mode!=='plan'||![-1,0,1].includes(step))return;
 const u=scout;
 if(u.travel)fitPlan();
 if(!step&&!u.turn&&!u.facing)return;
 cancelPlanInput();
 // 連按時由目前畫面接續旋轉。回北從目前的角度走最短弧。
 u.steps=step?u.steps+step:4*round(u.angle/TAU);
 u.facing=(4-u.steps%4)%4;
 const to=u.steps*PI/2,quarters=abs(to-u.angle)*2/PI;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 u.turn={from:u.angle,to,start:performance.now(),ms:reduced?110:clamp(380*sqrt(quarters),120,650)};
 if(quarters<1e-7)animatePlanTurn(u.turn.start+u.turn.ms+1)
}
function animatePlanTurn(time){
 const u=scout,t=u.turn;
 if(mode!=='plan')return;
 if(u.travel){
  const {from,to,wide,start,ms}=u.travel,k=clamp((time-start)/ms),a=smooth(0,1,k);
  u.travel.blend=smooth(.16,.78,k);
  u.x=mix(from.x,to.x,a);u.z=mix(from.z,to.z,a);u.angle=from.angle*(1-a);
  u.scale=k<.44?from.scale*pow(wide/from.scale,smooth(0,.44,k)):wide*pow(to.scale/wide,smooth(.44,1,k));
  if(k===1){Object.assign(u,to);u.travel=null}
  drawPlan();return
 }
 if(!t&&!u.wheel)return;
 if(t){
  const k=clamp((time-t.start)/t.ms);
  if(k>=1)settlePlanTurn();
  else u.angle=mix(t.from,t.to,smooth(0,1,k))
 }
 if(t&&u.full)return fitPlan(true);
 if(t&&!u.turn)u.fit=routeView(u.angle).scale;
 if(u.wheel)u.scale=stepMapWheel(u,planFrame(),time,u.scale);
 drawPlan()
}
function movePlanCenter(x,z){
 const u=scout;u.wheel=u.travel=null;
 u.x=clamp(x,min(X0,u.x),max(X0+landWidth,u.x));
 u.z=clamp(z,min(Z0,u.z),max(Z0+landDepth,u.z))
}
function planZoom(k,x=scout.w/2,y=scout.cy){
 const u=scout;if(u.travel)fitPlan();
 const q=planPoint(x,y);u.wheel=null;
 const next=clamp(u.scale*k,planMinScale(),planMaxScale());
 if(next===u.scale)return;
 u.scale=next;
 u.full=false;
 let v=planPoint(x,y);movePlanCenter(u.x+q.x-v.x,u.z+q.z-v.z);drawPlan()
}
function planLocate(q,zoom=true){
 if(scout.travel)fitPlan();
 if(!q)return fitPlan();
 scout.full=false;movePlanCenter(q.x,q.z);scout.target=q;
 if(zoom)scout.scale=max(scout.scale,2.65);
 drawPlan()
}
function drawPlan(){
 if(mode!=='plan')return;
 const u=scout,w=u.w,h=u.h,s=u.scale,r=garageRoutes[u.index],g=surveyCanvas($('netmap'),w,h);
 planDial();
 const frame=planFrame(),xy=frame.xy;
 const covered=(x,y,half)=>u.occlusion.some(([l,t,r,b])=>x+half>l&&x-half<r&&y+12>t&&y-12<b);
 g.lineJoin=g.lineCap='round';g.fillStyle='#102728';g.fillRect(0,0,w,h);
 g.save();frame.apply(g);
 g.drawImage(topoTile(),X0,Z0,landWidth,landDepth);
 let step=[2,5,10,20,50,100,250,500,1000,2000].find(n=>n*s>56)||2000;
 const left=u.x-frame.bw/2,right=u.x+frame.bw/2,top=u.z-frame.bh/2,bottom=u.z+frame.bh/2;
 g.beginPath();
 for(let x=floor(left/step)*step;x<=right;x+=step){g.moveTo(x,top);g.lineTo(x,bottom)}
 for(let z=floor(top/step)*step;z<=bottom;z+=step){g.moveTo(left,z);g.lineTo(right,z)}
 g.strokeStyle='#b6edd91a';g.lineWidth=1/s;g.stroke();
 parkingInk(g,s);
 let weight=clamp(1.72+s*.91,2,7);
 const blend=u.travel?.blend??1;
 geoStroke(g,u.roads,s,'#091b1cd9',weight,'#aec2b9a8',2.3);
 function highlight(route,alpha){
  if(!alpha)return;
  g.globalAlpha=alpha;
  if(route.free)geoStroke(g,u.roads,s,'#091b1cd9',weight+1,'#73efd0',2.3);
  else geoStroke(g,route.previewInk,s,'#0d2525',weight+2.5,'#5ff7d4',3.2)
 }
 if(u.travel)highlight(garageRoutes[u.travel.from.index],1-blend);
 highlight(r,blend);
 g.globalAlpha=blend;
 if(!r.free){
  let next=48/s;
  for(let q of r.nodes)if(q.metres>=next){
   next=q.metres+77/s;g.save();g.translate(q.x,q.z);g.rotate(q.heading);g.scale(1/s,1/s);
   g.beginPath();g.moveTo(-3.2,2);g.lineTo(0,-3);g.lineTo(3.2,2);g.lineWidth=2;g.strokeStyle='#125d50';g.stroke();g.restore()
  }
 }
 g.restore();
 g.globalAlpha=blend;
 const boxes=[],inMap=(x,y,m=0)=>x>=m&&x<=w-m&&y>=m&&y<=h-m;
 function tag(q,caption,selected=false){
  let [x,y]=xy(q);if(!inMap(x,y,0))return;
  g.font='700 '+(w<540?11:13)+'px "Microsoft JhengHei",sans-serif';
  let half=g.measureText(caption).width/2+7;
  for(let [dx,dy] of [[0,-21],[0,22],[half+12,0],[-half-12,0],[-half-11,22],[half+11,-21]]){
   let a=x+dx,b=y+dy;
   if(a<half+6||a>w-half-6||b<u.minY||b>u.maxY||covered(a,b,half)||boxes.some(t=>abs(a-t[0])<t[2]+half+4&&abs(b-t[1])<24))continue;
   boxes.push([a,b,half]);g.fillStyle=selected?'#ffc280':'#0a2022e3';g.beginPath();g.roundRect(a-half,b-10.5,2*half,21,5);g.fill();
   g.fillStyle=selected?'#132b28':'#ecf7ec';g.textAlign='center';g.textBaseline='middle';g.fillText(caption,a,b+.3);break
  }
 }
 for(let i=0;i<r.targets.length-1;i++){
  let q=r.targets[i],[x,y]=xy(q);if(!inMap(x,y))continue;
  g.fillStyle='#fff6d4';g.strokeStyle='#0e2926';g.lineWidth=1.8;g.beginPath();g.arc(x,y,s<.66?3.3:4.3,0,TAU);g.fill();g.stroke()
 }
 if(r.lesson)for(const [index,name] of [[2,'沿牆右彎'],[4,'頂湖路'],[6,'76 巷'],[9,'南牆']])tag(r.targets[index],name);
 const flags=r.free?[false]:[false,true],edgeTop=u.minY,edgeBottom=u.maxY;
 for(let end of flags){
  let [x,y]=xy(r.lesson?(end?r.nodes.at(-1):r.nodes[0]):at(end?finish:launchS));if(!inMap(x,y))continue;
  const direction=(end?1:-1)*(xy(at(finish))[0]>=xy(at(launchS))[0]?1:-1);
  let X,Y;
  for(let [dx,dy] of [[direction*43,23],[direction*43,-24],[direction*51,0],[0,direction*36],[0,-direction*36],[-direction*48,24],[-direction*48,-24],[-direction*49,0],[0,62],[direction*52,57],[-direction*52,57],[direction*52,-57],[-direction*52,-57],[0,-72],[0,90]]){
   X=clamp(x+dx,35,w-35);Y=clamp(y+dy,edgeTop,edgeBottom);
   if(!covered(X,Y,30)&&!boxes.some(t=>abs(X-t[0])<61&&abs(Y-t[1])<26))break
  }
  boxes.push([X,Y,29]);trailPin(g,x,y,X,Y,end,w<550?.92:1.08)
 }
 if(u.target){
  let [x,y]=xy(u.target);g.beginPath();g.arc(x,y,9.5,0,TAU);g.lineWidth=2.8;g.strokeStyle='#ffab63';g.stroke();
  tag(u.target,u.target.name||'俯瞰位置',true)
 }
 if(s>.85)r.targets.slice(0,-1).forEach((q,i)=>{if(!u.target||u.target.s!==q.s)tag(q,'CP '+pad(i+1))});
 for(let t of landSigns.slice(0,s>u.fit*1.25?99:w<540?8:13))tag(t,t.name);
 g.globalAlpha=1;
 $('planScale').textContent=step+' m';$('planScale').style.width=step*s+'px';$('zoomLess').disabled=s<=planMinScale();$('zoomMore').disabled=s>=planMaxScale();
}
const netmap=$('netmap');
function pointerUV(e,node){let rect=node.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
function pairTouch(list){
 let [a,b]=list.values();if(!b)return null;
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:max(1,hypot(b.x-a.x,b.y-a.y))}
}
$('boardMap').addEventListener('wheel',e=>{
 if(e.target.closest('select'))return;
 e.preventDefault();
 const u=scout;
 if(mode!=='plan'||u.pan.size)return;
 if(u.travel)fitPlan();
 if(beginMapWheel(u,planFrame(),netmap,e,u.scale,planMinScale(),planMaxScale()))u.full=false
},{passive:false});
netmap.onpointerdown=e=>{
 if(e.button!==0||scout.pan.size>=2)return;
 const u=scout;if(u.travel)fitPlan();
 const q=pointerUV(e,netmap);u.wheel=null;
 netmap.setPointerCapture(e.pointerId);
 u.pan.set(e.pointerId,q);u.tap=u.pan.size===1?q:null;
 if(u.pan.size===2){
  const pair=pairTouch(u.pan);
  u.pinch={gap:pair.gap,scale:u.scale,anchor:planPoint(pair.x,pair.y)}
 }
};
function movePlanPinch(pair){
 const u=scout,t=u.pinch;
 const ratio=pair.gap/t.gap;
 u.scale=clamp(t.scale*ratio,planMinScale(),planMaxScale());
 const [dx,dz]=planOffset(pair.x-u.w*.5,pair.y-u.cy);
 movePlanCenter(t.anchor.x-dx,t.anchor.z-dz);
 u.full=false;drawPlan()
}
netmap.onpointermove=e=>{
 const u=scout;
 let q=u.pan.get(e.pointerId);if(!q)return;
 const cur=pointerUV(e,netmap);
 u.pan.set(e.pointerId,cur);
 if(u.pinch)return movePlanPinch(pairTouch(u.pan));
 if(u.tap&&hypot(u.tap.x-cur.x,u.tap.y-cur.y)<3)return;
 if(u.tap)q=u.tap;u.tap=null;
 const [dx,dz]=planOffset(q.x-cur.x,q.y-cur.y);
 movePlanCenter(u.x+dx,u.z+dz);u.full=false;u.target=null;$('planSpot').value='-1';drawPlan()
};
function releasePlanPointer(e){
 const u=scout;
 if(!u.pan.delete(e.pointerId))return null;
 const tap=u.tap;u.pinch=u.tap=null;return tap
}
function cancelPlanInput(){
 scout.pan.clear();scout.wheel=scout.tap=scout.pinch=null
}
netmap.onpointerup=e=>{
 const u=scout,tap=releasePlanPointer(e);if(!tap)return;
 let q=planPoint(tap.x,tap.y),found=null,d=16;
 for(let t of [...u.points,...landSigns]){let k=hypot(t.x-q.x,t.z-q.z)*u.scale;if(k<d){found=t;d=k}}
 const i=u.points.indexOf(found);$('planSpot').value=String(i);planLocate(found||q,!!found)
};
netmap.onpointercancel=netmap.onlostpointercapture=releasePlanPointer;
window.addEventListener('blur',cancelPlanInput);
$('planLeft').onclick=()=>turnPlan(-1);
$('planRight').onclick=()=>turnPlan(1);
$('planNorth').onclick=()=>turnPlan(0);
netmap.ondblclick=()=>planZoom(1.95);
$('planSpot').onchange=e=>{planLocate(scout.points[Number(e.target.value)]);e.target.blur()};
$('zoomAll').onclick=()=>fitPlan();$('zoomLess').onclick=()=>planZoom(.64);$('zoomMore').onclick=()=>planZoom(1.6);
$('planExpand').onclick=()=>setExpand(!$('planner').classList.contains('expand'));
$('planCancel').onclick=()=>leavePlan(false);$('lockRoute').onclick=()=>leavePlan(true);
$('planFly').onclick=$('skyLaunch').onclick=$('rideFly').onclick=e=>enterFlight(e.pointerType!=='touch'&&e.pointerType!=='pen'&&!e.sourceCapabilities?.firesTouchEvents);
window.addEventListener('resize',()=>{if(mode==='plan')resizePlan();if(mode==='fly')sizeFlight()});
