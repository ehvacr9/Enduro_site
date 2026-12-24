// 靜態平面圖僅讀已儲存的最佳紀錄，不修改行前地圖、騎乘狀態或計時器。
function historyDate(stamp){return new Date(stamp).toLocaleDateString('zh-TW')}
function bestSummary({best,count}){
 const metrics=[
  ['實騎距離',(best.metres/1000).toFixed(2),'km'],
  ['累計完騎',count,'次'],
  ['平均速度',(best.metres*360/best.time).toFixed(1),'km/h'],
  ['最高速度',best.peak.toFixed(1),'km/h'],
  ['倒車',best.falls,'次'],['救援',best.rescues,'次']
 ];
 return '<section class="bestStats"><div class="bestStamp"><span>'+icon('cup')+'個人最佳</span>'+
  '<time>'+historyDate(best.date)+'</time></div><strong>'+format(best.time/100)+'</strong><dl>'+
  metrics.map(([name,value,unit])=>'<div><dt>'+name+'</dt><dd>'+value+' <small>'+unit+'</small></dd></div>').join('')+
  '</dl></section>'
}
function showRideChart(sheet,card,data,bike,r,w){
 const route=trails[r],best=card.best,last=data.length-pointSize;
 const point=k=>({x:data[k]/10,z:data[k+1]/10});
 const ticks=k=>(data[k+3]&65535)*65536+(data[k+2]&65535);
 const trace=new Path2D(),events=[];
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
 function include(x,z){west=min(west,x);east=max(east,x);north=min(north,z);south=max(south,z)}
 for(const q of route.nodes)include(q.x,q.z);
 for(let k=0;k<=last;k+=pointSize){
  const x=data[k]/10,z=data[k+1]/10,bits=data[k+5];
  include(x,z);
  if(!k||bits&segmentStart)trace.moveTo(x,z);else trace.lineTo(x,z);
  if(bits&(fallPoint|rescuePoint))events.push(k)
 }
 const stops=[{k:0,label:'起點'}];
 let k=0;
 for(let i=0;i<best.splits.length-1;i++){
  const t=best.splits[i];
  while(k<last&&ticks(k)<t)k+=pointSize;
  stops.push({k,label:'CP '+pad(i+1),t})
 }
 for(const k of events)stops.push({k,label:data[k+5]&fallPoint?'倒車':'救援'});
 stops.push({k:last,label:'終點'});stops.sort((a,b)=>a.k-b.k);
 sheet.innerHTML=`
  <div class="historyHead"><button id="backToShelf">${icon('left')}收藏架</button><strong>${route.short}</strong>
   <span>${icon(weatherLabel(w))} ${climateNames[w]}${best.rain?' '+best.rain+'%':''}</span></div>
  <div class="historyGrid">
   <div class="historyMap">
    <div class="historyPlot">
     <canvas id="bestMap" tabindex="0" aria-label="最佳騎乘軌跡。拖曳平移，滾輪縮放，點選軌跡查看當時車速。"></canvas>
     <div class="historyNorth">${icon('north')}N</div>
     <div class="historyZoom"><button id="pathPlus" aria-label="放大軌跡">+</button><button id="pathMinus" aria-label="縮小軌跡">−</button><button id="pathFit" aria-label="顯示完整軌跡">${icon('full')}</button></div>
    </div>
    <div class="pathLegend"><span>實騎軌跡</span><span>規劃路線</span><span>倒車</span><span>救援</span></div>
   </div>
   <div class="historyCard">
    <div class="historyBike">${globes.globe(bike,r,w)}<div><b>${bikes[bike].make} ${bikes[bike].name}</b><small>首次完騎　${historyDate(card.first)}</small></div></div>
    ${bestSummary(card)}
    <label for="pathStop">定位到檢查點或事件</label>
    <select id="pathStop" aria-label="定位到檢查點或事件"><option value="">全程</option><option value="picked" hidden>選取的軌跡位置</option>${stops.map(({k,label,t},j)=>'<option value="'+j+'">'+label+'　'+format((t??ticks(k))/100)+'</option>').join('')}</select>
    <div id="pointReading" aria-live="polite">點選軌跡，查看當時的時間、車速與檔位。</div>
   </div>
  </div>`;
 const c=$('bestMap'),stop=$('pathStop'),reading=$('pointReading');
 const planned=surveyPaths(route),cx=(west+east)/2,cz=(north+south)/2;
 let x=cx,z=cz,zoom=1,fit=1,frame,drag,chosen=-1,raf=0;
 function paint(){
  const w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  fit=min((w-58)/max(10,east-west),(h-72)/max(10,south-north));
  const s=fit*zoom,g=surveyCanvas(c,w,h);
  frame=mapFrame(w,h,x,z,s,0);
  g.lineJoin=g.lineCap='round';g.fillStyle='#102728';g.fillRect(0,0,w,h);
  g.save();frame.apply(g);
  g.drawImage(topoTile(),X0,Z0,landWidth,landDepth);
  parkingInk(g,s);
  g.strokeStyle='#bbd6bf55';g.lineWidth=1.5/s;g.stroke(scout.roads);
  geoStroke(g,planned,s,'#0a2528',4.5,'#74ddc4',2);
  geoStroke(g,trace,s,'#431c35',2.6,trailPink,1.1);
  g.restore();
  function dot(k,color,label,dx=0,dy=0){
   const [u,v]=frame.xy(point(k));
   if(u<-30||u>w+30||v<-30||v>h+30)return;
   g.fillStyle=color;g.strokeStyle='#0a1f20';g.lineWidth=2;
   g.beginPath();g.arc(u,v,5,0,TAU);g.fill();g.stroke();
   if(!label)return;
   g.font='bold 12px "Microsoft JhengHei",sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.lineWidth=3;g.strokeText(label,u+dx,v+dy);g.fillText(label,u+dx,v+dy)
  }
  dot(0,'#fff6d3','起',-14,-7);dot(last,'#ffca72','終',14,6);
  for(const i of events){
   if(data[i+5]&fallPoint)dot(i,'#ff9563','',0,0);
   else{
    const [u,v]=frame.xy(point(i));
    g.strokeStyle='#12262b';g.lineWidth=4;g.beginPath();g.moveTo(u-5,v);g.lineTo(u+5,v);g.moveTo(u,v-5);g.lineTo(u,v+5);g.stroke();
    g.strokeStyle='#fff5b9';g.lineWidth=2;g.stroke()
   }
  }
  if(chosen>=0){
   const [u,v]=frame.xy(point(chosen));
   g.beginPath();g.arc(u,v,10,0,TAU);g.strokeStyle='#142522';g.lineWidth=5;g.stroke();
   g.strokeStyle='#fff';g.lineWidth=2.5;g.stroke();
   dot(chosen,'#fff','')
  }
  const unit=[.5,1,2,5,10,20,50,100,200,500,1000].filter(v=>v*s<93).at(-1)||.5;
  g.strokeStyle=g.fillStyle='#f0f9e5';g.lineWidth=1.6;g.textAlign='left';g.font='bold 11px Arial';
  g.textBaseline='bottom';g.fillText(unit+' m',14,h-17);
  g.beginPath();g.moveTo(14,h-16);g.lineTo(14,h-12);g.lineTo(14+unit*s,h-12);g.lineTo(14+unit*s,h-16);g.stroke()
 }
 function redraw(){
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})
 }
 function reset(){
  x=cx;z=cz;zoom=1;chosen=-1;stop.value='';
  reading.textContent='點選軌跡，查看當時的時間、車速與檔位。';redraw()
 }
 function select(i,focus){
  chosen=i;
  if(focus){x=data[i]/10;z=data[i+1]/10;zoom=max(zoom,10)}
  const gear=data[i+5]&15;
  reading.textContent=format(ticks(i)/100)+'　'+(data[i+4]/10).toFixed(1)+' km/h　'+(gear?gear+' 檔':'N 檔');
  redraw()
 }
 stop.onchange=()=>stop.value===''?reset():select(stops[+stop.value].k,true);
 function magnify(by,u=c.clientWidth/2,v=c.clientHeight/2){
  const next=clamp(zoom*by,1,96),shift=(1/zoom-1/next)/fit;
  x+=(u-c.clientWidth/2)*shift;z+=(v-c.clientHeight/2)*shift;zoom=next;
  if(zoom===1){x=cx;z=cz}
  redraw()
 }
 $('pathFit').onclick=reset;$('pathPlus').onclick=()=>magnify(1.6);$('pathMinus').onclick=()=>magnify(1/1.6);
 c.onwheel=e=>{
  e.preventDefault();
  const {x:u,y:v}=pointerUV(e,c);
  magnify(exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-360,360)*.0025),u,v)
 };
 c.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  c.setPointerCapture(e.pointerId);drag={id:e.pointerId,x,z,u:e.clientX,v:e.clientY,moved:false}
 };
 c.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.u,dy=e.clientY-drag.v;
  if(!drag.moved&&hypot(dx,dy)<4)return;
  drag.moved=true;x=drag.x-dx/(fit*zoom);z=drag.z-dy/(fit*zoom);redraw()
 };
 c.onpointerup=e=>{
  if(drag?.id!==e.pointerId||drag.moved||!frame)return;
  const {x:u,y:v}=pointerUV(e,c),px=frame.x+(u-frame.w/2)/frame.s,pz=frame.z+(v-frame.h/2)/frame.s;
  let closest=(23/frame.s)**2,hit=-1;
  for(let i=0;i<=last;i+=pointSize){
   const d=(data[i]/10-px)**2+(data[i+1]/10-pz)**2;
   if(d<closest){closest=d;hit=i}
  }
  if(hit>=0){stop.value='picked';select(hit,false)}
 };
 c.onlostpointercapture=c.onpointercancel=()=>{drag=null};
 const observer=new ResizeObserver(redraw);observer.observe(c);
 paint();
 return ()=>{observer.disconnect();cancelAnimationFrame(raf)}
}
