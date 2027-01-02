// 行前選路。暫選路線和鏡頭座標均與騎乘狀態分開，確認時才切換路線。
const scout={index:0,x:-150,z:671,scale:0,fit:0,w:0,h:0,facing:0,steps:0,angle:0,turn:null,refit:null,wheel:null,full:true,pinch:null,points:[],target:null,pan:new Map(),raised:false};
const landSigns=[
 [marks[14],'右線 XC-1'],[marks[30],'右線 XC-2'],[marks[115]+7,'兒童坡'],[pin.drop,'萊爾富下坡'],
 [marks[59],'萊爾富上坡'],[span(4,.42),'逃生坡'],[marks[62],'龜兔坡'],[span(14,.55),'鬼爪 XC'],[span(2,.56),'東側溪谷'],
 [tracks[12].from,'竹林休息區'],[span(13,.32),'奶瓶下坡'],[tracks[11].pins[18],'電塔底'],[span(1,.58),'竹林坡'],
 [pin.east,'大電塔'],[tracks[15].pins[3],'ADV 電塔'],[span(11,.29),'下電塔'],[span(13,.94),'阿華坡'],
 [span(19,.63),'西稜'],[span(3,.53),'鬼爪坡'],[span(10,.54),'右岸'],[marks[66],'溫室草徑'],[pin.low,'谷底'],
 [span(5,.6),'西稜延伸'],[span(17,.45),'XC 西側線'],[span(23,.57),'東塔迴圈']
].map(([s,name])=>({...at(s),name}));
// 保留固定物件，縮放、重開清單時仍能依同一個地標找到已選起點。
const forestRoute=garageRoutes[forestIndex];
forestRoute.spots=[{...launchPoint(),name:'柏油路起點'},...landSigns];
forestRoute.spawn=forestRoute.spots[0];
function fieldStart(route){
 if(route.lesson)return route.nodes[0];
 if(flight.from==='plan'&&mode==='fly'&&garageRoutes[scout.index]===route)return scout.spawn;
 return route.spawn||launchPoint()
}
function surveyPaths(route){
 if(!scout.roads){
  scout.roads=new Path2D();
  const pathOf=nodes=>{let path=new Path2D();for(let i=0;i<nodes.length;i+=2)path.lineTo(nodes[i].x,nodes[i].z);let q=nodes.at(-1);path.lineTo(q.x,q.z);return path};
  scout.network=tracks.flatMap(t=>t.list);

  for(const r of tracks)scout.roads.addPath(pathOf(r.list));
  for(let r of garageRoutes)if(!r.free)r.previewInk=pathOf(r.nodes)
 }
 scout.boundsNodes=route.venue?route.network:route.lesson?route.nodes:scout.network;
 return route.previewInk
}
// 僅鎖定路線時重畫。依實際騎乘順序取樣，自由探索則保留各條獨立支線。
function spotList(route){
 if(route.spots)return route.spots;
 const t=[{...(route.lesson?route.nodes[0]:launchPoint()),name:route.lesson?'訓練場起點':'柏油路起點'}];
 if(route.free)t.push(...landSigns);
 else route.targets.forEach((q,i)=>t.push({...q,name:'CP '+pad(i+1)+'　'+(i===route.targets.length-1?'終點':fieldName(q.s))}));
 return t
}
function fillSpots(id,route,initial){
 scout.points=spotList(route);
 $(id).innerHTML='<option value="-1">'+initial+'</option>'+scout.points.map((q,i)=>'<option value="'+i+'">'+q.name+'</option>').join('')
}
function openPlanner(big=false,index=garageRouteIndex()){
 if(mode!=='garage')return;
 leaveGaragePreview();clearKeys();mode='plan';soundSet();mouse=null;spin=0;
 $('menu').hidden=$('back').hidden=true;$('planner').hidden=false;scout.index=garageRouteIndex();cancelPlanInput();
 $('routes').innerHTML=[lessonRoute].map(r=>'<button class="'+(r.lesson?'lesson':'')+'" data-route="'+garageRoutes.indexOf(r)+'" aria-label="'+r.title+' '+kmText(r)+'"><b>'+r.title+'</b><b class="shortRoute">'+r.short+'</b><span>'+kmText(r)+'</span></button>').join('');
 for(let item of $('routes').children){
  if(item.classList.contains('lesson'))item.id='lessonRoute';
  const index=Number(item.dataset.route);
  item.onclick=()=>selectPlan(index)
 }
 // 從車庫開啟時以北朝上取景，選路期間保留玩家旋轉的方位。
 settlePlanTurn(0);
 setExpand(big,false);selectPlan(index,false);
}
function leavePlan(commit=false){
 if(mode!=='plan')return;
 const home=!$('planner').classList.contains('guidedRoute');
 mode='garage';soundSet();$('planner').hidden=true;$('menu').hidden=$('back').hidden=false;
 if(commit){
  const r=garageRoutes[scout.index];
  if(r.spots)r.spawn=scout.spawn;
  switchRoute(scout.index)
 }
 settlePlanTurn();cancelPlanInput();lastChoice=-1;resize();$('start').focus({preventScroll:true});
 orientationGuide.did('lockRoute');
 if(home)titleScreen.home(commit)
}
$('coastalTrial').onclick=()=>islandPicker.open();
function selectPlan(i,animate=true){
 if(!garageRoutes[i].lesson&&!garageRoutes[i].venue)i=forestIndex;
 cancelPlanInput();
 const r=garageRoutes[i];scout.index=i;scout.target=null;surveyPaths(r);
 $('planner').classList.toggle('fieldPlan',!r.lesson);
 const cancel=$('planner').classList.contains('guidedRoute')?'取消並返回車庫':'取消並返回主頁';
 $('planCancel').title=cancel+' (Esc)';$('planCancel').setAttribute('aria-label',cancel);
 $('routes').hidden=!r.lesson;
 $('areaTitle').textContent=r.venue?r.short:r.lesson?'訓練場':'光華坑';
 scout.spawn=r.spawn;
 for(const btn of $('routes').children)btn.setAttribute('aria-pressed',Number(btn.dataset.route)===i);
 $('routeNote').textContent=r.lesson||r.venue===zhongkengMap?r.note:'點選地圖上的地標，或從清單選擇出發位置。';
 $('routeNote').dataset.title=r.title;
 $('routeBrief').textContent=r.brief;
 $('routePeek').querySelector('span').textContent=r.brief;
 $('routeScroll').scrollTop=0;
 routeReading();
 const heights=(r.venue?r.network:r.free?tracks.flatMap(t=>t.list):r.nodes).map(q=>q.y+(r.venue?0:247));
 $('planNums').innerHTML='<b>'+r.short+' · '+kmText(r)+'</b><span>'+(r.venue?(r.coastal?'海岸沙地':'練功場與林道'):r.free?'林道溪谷':r.targets.length+' 個練習點')+'</span><span>'+(r.lesson?'虛擬訓練場':'海拔 '+round(min(...heights))+'–'+round(max(...heights))+' m')+'</span>';
 $('planKey').textContent=r.short+'　'+kmText(r);if(r.venue===zhongkengMap){
  const link=document.createElement('a');
  link.href='https://www.openstreetmap.org/copyright';link.target='_blank';link.rel='noopener';
  link.textContent='© OpenStreetMap';link.title='道路資料 © OpenStreetMap contributors · ODbL 1.0';
  $('planKey').append(link)
 }
 fillSpots('planSpot',r,r.spots?'選擇起點':'定位檢查點');
 $('planSpot').setAttribute('aria-label',r.spots?'選擇出發位置':'定位檢查點');
 if(r.spots)$('planSpot').value=String(r.spots.indexOf(r.spawn));
 resizePlan(true,animate);
}
function setExpand(v,repaint=true){
 $('planner').classList.toggle('expand',v);$('planExpand').setAttribute('aria-pressed',v);
 $('planExpand').title=v?'返回場地 (M)':'展開地圖 (M)';$('planExpand').setAttribute('aria-label',v?'返回場地':'展開地圖');
 if(repaint)resizePlan()
}
function surveyCanvas(c,w,h,limit=2){
 let k=min(limit,devicePixelRatio||1);
 if(c.width!==round(w*k)||c.height!==round(h*k)){c.width=max(1,round(w*k));c.height=max(1,round(h*k))}
 let g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);return g
}
// 選路和全圖沿用目前方位，只有 N 和羅盤主動回北。
function planDial(){
 const u=scout;
 northDial('plan',u.angle);
 if(!u.turn)$('planNorth').setAttribute('aria-description','北方在地圖'+['上方','左側','下方','右側'][u.facing])
}
function resizePlan(reset=false,animate=false){
 if(mode!=='plan')return;
 const u=scout,box=gameRect($('boardMap'));
 const wholeIsland=u.sitePin&&u.scale<=planMinScale();
 if(reset||u.w!==box.width||u.h!==box.height)u.wheel=null;
 u.w=box.width;u.h=box.height;
 u.occlusion=['planCompass','planZoom'].map(id=>{
  const q=gameRect($(id));
  return [q.left-box.left-5,q.top-box.top-6,q.right-box.left+5,q.bottom-box.top+6]
 });
 const top=gameRect($('planSpot')).bottom-box.top+10;
 const bottom=box.bottom-gameRect($('planBottom')).top+9;
 u.minY=top+9;u.maxY=u.h-bottom-9;
 u.cy=u.h*.5;
 if(reset||u.full||u.refit)return fitPlan(animate);
 u.fit=routeView(u.angle).scale;
 u.scale=wholeIsland?planMinScale():clamp(u.scale,planMinScale(),planMaxScale());drawPlan()
}
// 預設全圖是重置位置。手動縮放可以越過它，看見路網外圍或放大到局部。
const nationalThreshold=.045;
function planMinScale(){
 const u=scout;
 const c=abs(cos(u.angle)),d=abs(sin(u.angle));
 return .94*min(u.w/(288000*c+435000*d),max(90,u.maxY-u.minY)/(435000*c+288000*d))
}
function planMaxScale(){return max(12,scout.fit*2)}
// 練習場與林道分別取景。
function routeView(angle){
 const u=scout,C=cos(angle),S=sin(angle),nodes=u.boundsNodes;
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
function fitPlan(animate=false){
 const u=scout;
 u.wheel=u.target=u.refit=null;$('planSpot').value=String(u.points.indexOf(u.spawn));
 const glide=animate&&!u.full&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const to=routeView(glide&&u.turn?u.turn.to:u.angle);
 u.fit=to.scale;
 if(glide&&(abs(u.scale-to.scale)>.00001||hypot(u.x-to.x,u.z-to.z)*u.scale>.5)){
  const start=performance.now(),ms=max(360,u.turn?u.turn.start+u.turn.ms-start:0);
  u.refit={x:u.x,z:u.z,scale:u.scale,to,start,ms}
 }else Object.assign(u,to,{full:true});
 drawPlan()
}
function stepPlanFit(u,time){
 const a=u.refit,b=a.to,k=clamp((time-a.start)/a.ms);
 if(k>=1){Object.assign(u,b,{refit:null,full:true});return}
 // 依畫面上的距離移動中心，避免深度放大時先把整張地圖甩出畫面。
 const t=smooth(0,1,k),ratio=b.scale/a.scale,s=ratio**t;
 const w=abs(ratio-1)<1e-6?t:ratio*(1-s)/(s*(1-ratio));
 u.scale=a.scale*s;u.x=mix(a.x,b.x,w);u.z=mix(a.z,b.z,w)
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
function settlePlanTurn(steps=scout.steps){
 const u=scout;
 u.turn=null;u.steps=steps%4||0;u.angle=u.steps*PI/2;
 u.facing=(4-u.steps)%4
}
function turnPlan(step){
 if(mode!=='plan'||![-1,0,1].includes(step))return;
 const u=scout;
 if(!step&&!u.turn&&!u.facing)return;
 cancelPlanInput();
 // 連按時由目前畫面接續旋轉。回北從目前的角度走最短弧。
 u.steps=step?u.steps+step:4*round(u.angle/TAU);
 const to=u.steps*PI/2,quarters=abs(to-u.angle)*2/PI;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 u.turn={from:u.angle,to,start:performance.now(),ms:reduced?110:clamp(380*sqrt(quarters),120,650)};
 if(quarters<1e-7)animatePlanTurn(u.turn.start+u.turn.ms+1)
}
function animatePlanTurn(time){
 const u=scout,t=u.turn;
 const wholeIsland=t&&u.sitePin&&u.scale<=planMinScale();
 if(mode!=='plan')return;
 if(!t&&!u.wheel&&!u.refit)return;
 if(t){
  const k=clamp((time-t.start)/t.ms);
  if(k>=1)settlePlanTurn();
  else u.angle=mix(t.from,t.to,smooth(0,1,k))
 }
 if(t&&u.full)return fitPlan();
 if(t&&u.sitePin&&!u.refit)u.scale=wholeIsland?planMinScale():max(u.scale,planMinScale());
 if(u.refit)stepPlanFit(u,time);
 if(t&&!u.turn)u.fit=routeView(u.angle).scale;
 if(u.wheel){
  const {x,z,scale}=u;
  u.scale=stepMapWheel(u,planFrame(),time,scale);
  if(min(scale,u.scale)<nationalThreshold){u.x=x;u.z=z}
 }
 drawPlan()
}
function movePlanCenter(x,z){
 const u=scout;u.wheel=u.refit=null;
 if(garageRoutes[u.index].venue){
  const b=garageRoutes[u.index].venue.bounds;
  u.x=clamp(x,b.left-40,b.right+40);u.z=clamp(z,b.top-40,b.bottom+40);return
 }
 if(garageRoutes[u.index].lesson){u.x=clamp(x,2890,3660);u.z=clamp(z,-110,510);return}
 u.x=clamp(x,min(X0,u.x),max(X0+landWidth,u.x));
 u.z=clamp(z,min(Z0,u.z),max(Z0+landDepth,u.z))
}
function planZoom(k,x=scout.w/2,y=scout.cy){
 const u=scout;
 const q=planPoint(x,y);u.wheel=u.refit=null;
 const next=clamp(u.scale*k,planMinScale(),planMaxScale());
 if(next===u.scale)return;
 u.scale=next;
 u.full=false;
 if(next<nationalThreshold||u.sitePin)return drawPlan();
 let v=planPoint(x,y);movePlanCenter(u.x+q.x-v.x,u.z+q.z-v.z);drawPlan()
}
function planLocate(q,zoom=true){
 if(!q)return fitPlan();
 scout.full=false;movePlanCenter(q.x,q.z);scout.target=q;
 if(zoom)scout.scale=max(scout.scale,2.65);
 drawPlan()
}
const nationalMap=$('taiwanRelief');
nationalMap.addEventListener('load',()=>{if(mode==='plan')drawPlan()});
// The local plan keeps its own centre, so zooming back in restores the selected trail.
function drawNationalPlan(g,u,r){
 const s=u.scale,lo=planMinScale(),a=u.angle;
 const t=clamp(lo/s),blend=t*smooth(.015,.16,t);
 const site=r.venue?r.venue.center:r.lesson?{x:3300,z:200}:{x:0,z:0};
 const x=mix(site.x,-46000,blend),z=mix(site.z,167500,blend);
 const cy=mix(u.cy,(u.minY+u.maxY)/2,blend);
 const f=mapFrame(u.w,2*cy,x,z,s,a);
 g.save();f.apply(g);
 if(nationalMap.naturalWidth)g.drawImage(nationalMap,-190000,-50000,288000,435000);
 if(!r.lesson&&s>.005){
  g.globalAlpha=smooth(.005,.035,s);
  if(r.venue)r.relief(g);else drawForestRelief(g,s)
 }
 g.restore();
 const [px,py]=f.xy(site);
 u.sitePin=[px,py];
 g.fillStyle='#ff8747';g.strokeStyle='#fff3dc';g.lineWidth=2;
 g.beginPath();g.arc(px,py,5,0,TAU);g.fill();g.stroke();
 const label=$('areaTitle').textContent;
 g.font='bold 13px system-ui';g.textBaseline='middle';
 const width=g.measureText(label).width+18,left=px+width+14<u.w?px+11:px-width-11;
 g.fillStyle='#102728ed';g.beginPath();g.roundRect(left,py-12,width,24,5);g.fill();
 g.fillStyle='#fff3dc';g.textAlign='left';g.fillText(label,left+9,py);
 const km=[1,2,5,10,20,50,100,200,500].find(v=>v*s*1000>=45)||500;
 $('planScale').textContent=km+' km';$('planScale').style.width=km*s*1000+'px';
 $('zoomLess').disabled=s<=lo;$('zoomMore').disabled=false
}
const regionalMap=$('forestRelief');
regionalMap.addEventListener('load',()=>{if(mode==='plan')drawPlan()});
function drawForestRelief(g,scale=0){
 if(!regionalMap.naturalWidth){g.drawImage(topoTile(),X0,Z0,landWidth,landDepth);return}
 const span=regionalMap.naturalWidth*10;
 g.drawImage(regionalMap,-span/2,-span/2,span,span);
 // 放大時疊回騎乘區的 10 公尺等高線，避免在近距離只看到區域底圖的像素。
 if(scale>.45){
  g.save();g.globalAlpha=.6*smooth(.45,1.6,scale);
  g.drawImage(topoTile(),X0,Z0,landWidth,landDepth);g.restore()
 }
}
function drawPlan(){
 if(mode!=='plan')return;
 const u=scout,w=u.w,h=u.h,s=u.scale,r=garageRoutes[u.index],g=surveyCanvas($('netmap'),w,h);
 planDial();
 const frame=planFrame(),xy=frame.xy;
 const covered=(x,y,half)=>u.occlusion.some(([l,t,r,b])=>x+half>l&&x-half<r&&y+12>t&&y-12<b);
 g.lineJoin=g.lineCap='round';g.fillStyle='#102728';g.fillRect(0,0,w,h);
 u.sitePin=null;u.labels=[];
 if(s<nationalThreshold)return drawNationalPlan(g,u,r);
 g.save();frame.apply(g);
 if(r.venue)r.relief(g);
 else if(!r.lesson)drawForestRelief(g,s);
 let step=[2,5,10,20,50,100,250,500,1000,2000].find(n=>n*s>56)||2000;
 const left=u.x-frame.bw/2,right=u.x+frame.bw/2,top=u.z-frame.bh/2,bottom=u.z+frame.bh/2;
 g.beginPath();
 for(let x=floor(left/step)*step;x<=right;x+=step){g.moveTo(x,top);g.lineTo(x,bottom)}
 for(let z=floor(top/step)*step;z<=bottom;z+=step){g.moveTo(left,z);g.lineTo(right,z)}
 g.strokeStyle='#b6edd91a';g.lineWidth=1/s;g.stroke();
 if(!r.lesson&&!r.venue)parkingInk(g,s);
 let weight=clamp(1.72+s*.91,2,7);
 if(!r.lesson&&!r.venue)geoStroke(g,u.roads,s,'#091b1cd9',weight,'#aec2b9a8',2.3);
 if(r.free)geoStroke(g,r.roads||u.roads,s,'#091b1cd9',weight+1,'#73efd0',2.3);
 else geoStroke(g,r.previewInk,s,'#0d2525',weight+2.5,'#ff9856',3.7);
 if(!r.free){
  let next=48/s;
  for(let q of r.nodes)if(q.metres>=next){
   next=q.metres+77/s;g.save();g.translate(q.x,q.z);g.rotate(q.heading);g.scale(1/s,1/s);
   g.beginPath();g.moveTo(-3.2,2);g.lineTo(0,-3);g.lineTo(3.2,2);g.lineWidth=2;g.strokeStyle='#582400';g.stroke();g.restore()
  }
 }
 g.restore();
 const boxes=[],inMap=(x,y,m=0)=>x>=m&&x<=w-m&&y>=m&&y<=h-m;
 function tag(q,caption,selected=false){
  let [x,y]=xy(q);if(!inMap(x,y,0))return;
  g.font='700 '+(w<540?11:13)+'px "Microsoft JhengHei",sans-serif';
  let half=g.measureText(caption).width/2+7;
  // The narrow north–south ridge needs room between parallel trails and names.
  const offset=half+clamp(120*s,26,63),side=x<xy(r.venue?.center||q)[0]?-1:1;
  const outside=r.venue===zhongkengMap&&s<.9;
  const positions=outside?[[side*offset,0],[-side*offset,0],[side*offset,-19],[-side*offset,19]]:
   [[0,-21],[0,22],[half+12,0],[-half-12,0],[-half-11,22],[half+11,-21]];
  for(let [dx,dy] of positions){
   let a=x+dx,b=y+dy;
   if(a<half+6||a>w-half-6||b<u.minY||b>u.maxY||covered(a,b,half)||boxes.some(t=>abs(a-t[0])<t[2]+half+4&&abs(b-t[1])<24))continue;
   if(outside){
    g.beginPath();g.moveTo(x,y);g.lineTo(a-Math.sign(dx)*half,b);
    g.lineWidth=1;g.strokeStyle='#aedfccc7';g.stroke();
    g.beginPath();g.arc(x,y,2.5,0,TAU);g.fillStyle='#ffe6b5';g.fill()
   }
   if(r.venue===zhongkengMap&&r.spots.includes(q))u.labels.push({a,b,half,q});
   boxes.push([a,b,half]);g.fillStyle=selected?'#ffc280':'#0a2022e3';g.beginPath();g.roundRect(a-half,b-10.5,2*half,21,5);g.fill();
   g.fillStyle=selected?'#132b28':'#ecf7ec';g.textAlign='center';g.textBaseline='middle';g.fillText(caption,a,b+.3);break
  }
 }
 for(let i=0;i<r.targets.length-1;i++){
  let q=r.targets[i],[x,y]=xy(q);if(!inMap(x,y))continue;
  g.fillStyle='#fff6d4';g.strokeStyle='#0e2926';g.lineWidth=1.8;g.beginPath();g.arc(x,y,s<.66?3.3:4.3,0,TAU);g.fill();g.stroke()
 }
 if(r.venue)for(const q of r.spots)if(q!==u.target)tag(q,q.name);
 if(r.lesson)for(const [s,name] of lessonLandmarks)tag(at(s),name);
 const flags=r.free?[false]:[false,true],edgeTop=u.minY,edgeBottom=u.maxY;
 for(let end of flags){
  let [x,y]=xy(r.spots?u.spawn:r.lesson?(end?r.nodes.at(-1):r.nodes[0]):at(end?finish:launchS));if(!inMap(x,y))continue;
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
 if(!r.venue&&!r.lesson)for(const t of landSigns.slice(0,s>u.fit*1.25?99:w<540?8:13)){
  if(t!==u.target)tag(t,t.name)
 }
 g.globalAlpha=1;
 $('planScale').textContent=step+' m';$('planScale').style.width=step*s+'px';$('zoomLess').disabled=s<=planMinScale();$('zoomMore').disabled=s>=planMaxScale();
}
// 維持同一個捲動容器，觸控滑動、按摘要、旋轉手機都不影響地圖或鎖定鍵。
function routeReading(event){
 const peek=$('routePeek'),reading=$('routeScroll').scrollTop>1;
 if(event&&peek.classList.contains('reading')===reading)return;
 peek.classList.toggle('reading',reading);
 peek.setAttribute('aria-label',reading?'返回場地摘要':'查看場地說明，'+peek.textContent)
}
$('routeScroll').addEventListener('scroll',routeReading,{passive:true});
$('routePeek').onclick=()=>{
 const pane=$('routeScroll');
 pane.scrollTo({top:pane.scrollTop>1?0:pane.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
};
bindTurnedScroll($('routeScroll'));
const netmap=$('netmap');
$('boardMap').addEventListener('wheel',e=>{
 if(e.target.closest('select'))return;
 e.preventDefault();
 const u=scout;
 if(mode!=='plan'||u.pan.size)return;
 if(beginMapWheel(u,planFrame(),netmap,e,u.scale,planMinScale(),planMaxScale(),(u.wheel?.to??u.scale)<u.fit*.65?2.7:1)){
  if(min(u.scale,u.wheel.to)<nationalThreshold)Object.assign(u.wheel,{x:u.x,z:u.z,u:0,v:0});
  u.refit=null;u.full=false
 }
},{passive:false});
netmap.onpointerdown=e=>{
 if(e.button!==0||scout.pan.size>=2)return;
 const u=scout;
 const q=pointerUV(e,netmap);u.wheel=u.refit=null;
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
 if(min(t.scale,u.scale)>=nationalThreshold)movePlanCenter(t.anchor.x-dx,t.anchor.z-dz);
 u.full=false;drawPlan()
}
netmap.onpointermove=e=>{
 const u=scout;
 let q=u.pan.get(e.pointerId);if(!q)return;
 const cur=pointerUV(e,netmap);
 u.pan.set(e.pointerId,cur);
 if(u.pinch)return movePlanPinch(pairTouch(u.pan));
 if(u.sitePin){u.tap=null;return}
 if(u.tap&&hypot(u.tap.x-cur.x,u.tap.y-cur.y)<3)return;
 if(u.tap)q=u.tap;u.tap=null;
 const [dx,dz]=planOffset(q.x-cur.x,q.y-cur.y);
 movePlanCenter(u.x+dx,u.z+dz);u.full=false;u.target=null;$('planSpot').value=String(u.points.indexOf(u.spawn));drawPlan()
};
function releasePlanPointer(e){
 const u=scout;
 if(!u.pan.delete(e.pointerId))return null;
 const tap=u.tap;u.pinch=u.tap=null;return tap
}
function cancelPlanInput(){
 scout.pan.clear();scout.refit=scout.wheel=scout.tap=scout.pinch=null
}
netmap.onpointerup=e=>{
 const u=scout,tap=releasePlanPointer(e);if(!tap)return;
 if(u.sitePin){
  if(hypot(tap.x-u.sitePin[0],tap.y-u.sitePin[1])<25)fitPlan(true);
  return
 }
 const tag=u.labels?.find(t=>abs(tap.x-t.a)<=t.half&&abs(tap.y-t.b)<=11);
 let q=planPoint(tap.x,tap.y),found=tag?.q||null,d=found?0:16;
 for(let t of [...u.points,...landSigns]){let k=hypot(t.x-q.x,t.z-q.z)*u.scale;if(k<d){found=t;d=k}}
 const i=u.points.indexOf(found);if(i>=0&&garageRoutes[u.index].spots)u.spawn=found;
 $('planSpot').value=String(u.spawn?u.points.indexOf(u.spawn):i);planLocate(found||q,!!found)
};
netmap.onpointercancel=netmap.onlostpointercapture=releasePlanPointer;
window.addEventListener('blur',cancelPlanInput);
$('planLeft').onclick=()=>turnPlan(-1);
$('planRight').onclick=()=>turnPlan(1);
$('planNorth').onclick=()=>turnPlan(0);
netmap.ondblclick=()=>planZoom(1.95);
$('planSpot').onchange=e=>{
 const spot=scout.points[Number(e.target.value)];
 if(garageRoutes[scout.index].spots&&spot)scout.spawn=spot;
 planLocate(spot);e.target.blur()};
$('zoomAll').onclick=()=>fitPlan();$('zoomLess').onclick=()=>planZoom(.64);$('zoomMore').onclick=()=>planZoom(1.6);
$('planExpand').onclick=()=>setExpand(!$('planner').classList.contains('expand'));
$('planCancel').onclick=()=>leavePlan(false);$('lockRoute').onclick=()=>leavePlan(true);
$('planFly').onclick=$('rideFly').onclick=e=>enterFlight(e.pointerType!=='touch'&&e.pointerType!=='pen'&&!e.sourceCapabilities?.firesTouchEvents);
window.addEventListener('resize',()=>{if(mode==='plan')resizePlan();if(mode==='fly')sizeFlight()});
