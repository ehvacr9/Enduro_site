// Stylized relief for the national selector. Pins are approximate, not navigation coordinates.
const islandPicker=(()=>{
 const dialog=$('island'),frame=dialog.querySelector('.twFrame'),lines=frame.querySelector('svg');
 const sites=[
  {id:'twStudio',name:'萬華・安',area:'台北・萬華',detail:'康定路 46 巷・出生點',pin:[350,87],label:[457,67],color:'#ffb276',route:()=>-1},
  {id:'twForest',name:'光華坑',area:'桃園・龜山',detail:'林道自由探索',pin:[311,96],label:[458,188],color:'#aaffbf',route:()=>forestIndex},
  {id:'twCoast',name:'水牛坑',area:'新北・林口',detail:'海岸自由探索・七處起點',pin:[300,78],label:[153,64],color:'#5deaff',route:()=>garageRoutes.indexOf(coastMap.load())},
  {name:'大肚山',pin:[196,235],label:[83,283]},
  {name:'郡大林道',pin:[263,335],label:[451,363]}
 ];
 function paint(){
  const c=$('twLand'),g=c.getContext('2d');g.scale(2,2);
  // Headlands and plains are drawn independently of the triangulation.
  const island=new Path2D('M336 41 L346 44 351 53 366 59 370 68 381 65 389 77 406 79 412 74 415 81 430 89 423 99 412 101 407 111 393 124 Q377 145 383 165 L394 171 388 180 393 189 382 200 381 211 371 226 360 247 356 264 361 278 355 300 353 316 345 342 335 366 333 385 324 408 317 427 307 445 303 461 294 474 277 493 265 501 254 523 249 544 242 557 241 573 245 584 238 597 238 608 231 601 221 609 215 601 215 589 208 576 212 560 Q207 539 194 529 L181 522 172 511 160 507 149 489 140 481 130 457 125 439 111 419 109 402 114 393 106 388 112 380 106 370 113 355 112 341 106 331 112 314 126 288 139 276 153 261 158 244 169 230 178 211 187 198 199 179 215 165 222 148 239 136 242 122 254 108 269 94 281 88 299 82 309 72 316 74 312 66 322 57 325 48Z');
  const land=new Path2D(island);
  for(const [x,y,r] of [[36,352,9],[48,344,6],[23,338,4],[31,370,3],[406,140,4],[337,455,5],[342,554,7],[351,566,2]]){
   land.moveTo(x-r,y);land.lineTo(x,y-r);land.lineTo(x+r,y-2);land.lineTo(x+r*.5,y+r);land.closePath()
  }
  g.lineJoin='round';
  for(let d=4;d<=12;d+=4){g.lineWidth=2;g.strokeStyle='#81d8ce29';g.save();g.scale(1+d/190,1+d/290);g.translate(-d*1.34,-d);g.stroke(island);g.restore()}
  for(let y=12;y>0;y-=2){g.save();g.translate(1,y);g.fillStyle=y>6?'#0b383a':'#367569';g.fill(land);g.restore()}
  g.lineWidth=5;g.strokeStyle='#c4e2b6';g.stroke(land);
  g.save();g.clip(land);
  let seed=3251;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function height(x,y){
   const axis=375-.29*y+14*sin(y*.041)+9*sin(y*.073);
   const ridge=(u,w)=>exp(-((x-u)**2)/(w*w));
   const rough=.7+.14*sin(.086*y+.17*x)+.12*sin(.165*y-.14*x)+.11*cos(.29*x+.11*y);
   const spine=ridge(axis,39)+.65*ridge(305-.27*y,38)*smooth(165,300,y)+.43*ridge(356-.15*y,15);
   return clamp(.09+rough*spine*smooth(65,172,y)*(1-.67*smooth(404,604,y))+.13*rand())
  }
  const colors=[[120,157,97],[158,185,97],[88,153,99],[58,130,99],[42,111,98],[53,110,100],[91,138,119],[142,164,136],[197,199,164],[236,227,193]];
  function facet(a,b,c){
   const light=clamp(.91+1.19*(b.h-a.h)+.67*(c.h-a.h)+.19*rand(),.58,1.32);
   const rgb=colors[round((a.h+b.h+c.h)*3)];
   g.fillStyle=g.strokeStyle='rgb('+rgb.map(n=>round(n*light)).join(',')+')';
   g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(c.x,c.y);g.closePath();g.fill();g.stroke()
  }
  g.lineWidth=.75;
  let previous;
  for(let row=0;row<=53;row++){
   const pts=[];
   for(let i=0;i<39;i++){
    const x=i*12+(row%2)*6+rand()*7,y=row*12+rand()*7;
    pts.push({x,y,h:height(x,y)});
    if(previous&&i){
     const a=previous[i-1],b=previous[i],c=pts[i-1],d=pts[i];
     if(row%2){facet(a,b,c);facet(c,d,b)}else{facet(a,b,d);facet(c,d,a)}
    }
   }
   previous=pts
  }
  g.restore();
  g.strokeStyle='#e1ffceaa';g.lineWidth=1.2;g.stroke(land)
 }
 const region=$('twRegion');
 let flying=false;
 const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function network(){
  // Shared projected metres, north up. Keep the road geometry separate from the stylised coastline.
  const xy=([x,z])=>[round((x-9500)/72),round((z-4000)/72)];
  const background=document.createElement('canvas');background.width=700;background.height=650;
  const g=background.getContext('2d');g.scale(2,2);g.strokeStyle='#809897';g.lineWidth=.55;g.beginPath();
  for(const [a,b] of metroData.edges){
   const p=metroData.points[a];
   if(p[0]<9350||p[0]>34900||p[1]<3800||p[1]>27600)continue;
   g.moveTo(...xy(p));g.lineTo(...xy(metroData.points[b]))
  }
  g.stroke();
  const paths=[corridorData,cityData].map((data,i)=>{
   const d='M'+data.points.map(xy).join('L');
   return '<path d="'+d+'" stroke="'+['#64ebde','#b4f995','#ff9556'][i]+'"/>'
  }).join('');
  const names=[[corridorData.points.at(-1),'水牛坑',12,3],[cityData.points.at(-1),'光華坑',-18,29],[cityData.points[0],'萬華',-2,-17],[[31202,20861],'中和',-61,6],[metroData.points[metroData.places[2][1]],'安坑',-60,7]];
  const labels=names.map(([p,name,dx,dy])=>{
   const [x,y]=xy(p);
   return '<circle cx="'+x+'" cy="'+y+'" r="6" fill="#fff7d5"/><text x="'+(x+dx)+'" y="'+(y+dy)+'">'+name+'</text>'
  }).join('');
  return '<svg class="regionMap" viewBox="0 0 350 325" aria-label="水牛坑、光華坑、萬華、中和、安坑路線圖"><image width="350" height="325" href="'+background.toDataURL()+'"/><g fill="none" stroke-width="4" stroke-linejoin="round">'+paths+'</g>'+labels+'</svg>'
 }
 function wide(){
  region.hidden=true;frame.hidden=false;
  if(motion())frame.animate([{transform:'scale(1.8)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:410,easing:'ease-out'})
 }
 async function approach(index,pin){
  if(flying||!dialog.open)return;
  flying=true;
  frame.style.transformOrigin=pin[0]/5.76+'% '+pin[1]/6.6+'%';
  if(motion()&&!frame.hidden)await frame.animate([{transform:'scale(1)'},{transform:'scale(4)',opacity:0}],{duration:420,easing:'cubic-bezier(.52,0,.74,.46)'}).finished.catch(()=>{});
  flying=false;if(!dialog.open)return;
  if(mode==='atlas'){dialog.close();journey.open(index===-1?'studio':index===forestIndex?'forest':'coast');return}
  if(index===-1){
   frame.hidden=true;region.hidden=false;
   $('studioGo').focus({preventScroll:true})
  }else choose(index);
  if(motion())(index===-1?region:$('boardMap')).animate([{opacity:.15,transform:'scale(.83)'},{opacity:1,transform:'scale(1)'}],{duration:350,easing:'ease-out'})
 }
 $('studioGo').onclick=()=>choose(-1);
 $('regionBack').onclick=wide;
 region.onwheel=e=>{if(e.deltaY>0)wide()};
 dialog.oncancel=e=>{if(!region.hidden){e.preventDefault();wide()}};
 function choose(index){
  dialog.close();
  if(index===-1){
   if(mode==='plan')leavePlan();
   switchRoute(forestIndex);journey.chooseHome(true);$('start').focus({preventScroll:true});return
  }
  if(mode==='garage')openPlanner(false,index);
  else selectPlan(index,false);
  $('lockRoute').focus({preventScroll:true})
 }
 function build(){
  paint();
  $('regionRoads').innerHTML=network();
  $('twOverview').innerHTML=network();
  $('twOverview').onclick=()=>approach(-1,sites[0].pin);
  lines.insertAdjacentHTML('beforeend','<path d="M300 78L304 90L311 96L328 89L350 87L351 99L346 108" fill="none" stroke="#ffbe65" stroke-width="5"/>');
  for(const site of sites){
   const {id,name,area,detail,pin:[x,y],label:[u,v],color='#b3c8c5',route}=site;
   const point=document.createElement(route?'button':'div');
   point.className='twTag'+(route?' live':'');
   point.style.cssText='left:'+u/5.76+'%;top:'+v/6.6+'%;--pin:'+color;
   point.innerHTML='<strong>'+name+'</strong>'+(route?'<span>›</span>':'<small>敬請期待</small>');
   frame.append(point);
   const anchor=u<x?u+42:u-42;
   lines.insertAdjacentHTML('beforeend','<g stroke="'+color+'" stroke-width="2" fill="none"><path d="M'+x+' '+y+' L'+(x+(u<x?-34:34))+' '+v+' H'+anchor+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(route?11:7)+'" fill="#0a2829"/><circle cx="'+x+'" cy="'+y+'" r="'+(route?6:3)+'" fill="'+color+'"/></g>');
   if(!route)continue;
   point.id=id;point.onclick=()=>approach(route(),site.pin);
   const marker=lines.lastElementChild;
   marker.classList.add('openSite');
   marker.onclick=point.onclick;
   const row=document.createElement('button');
   row.style.setProperty('--pin',color);
   row.innerHTML='<small>'+area+'</small><strong>'+name+'</strong><span>'+detail+'</span><b>›</b>';
   row.onclick=point.onclick;
   $('twPlaces').append(row);
   for(const el of [point,row,marker]){
    for(const event of ['pointerenter','focus'])el.addEventListener(event,()=>{point.classList.add('lit');row.classList.add('lit')});
    for(const event of ['pointerleave','blur'])el.addEventListener(event,()=>{point.classList.remove('lit');row.classList.remove('lit')})
   }
  }
 }
 $('islandExit').onclick=()=>dialog.close();
 $('twSchool').onclick=()=>choose(garageRoutes.indexOf(lessonRoute));
 dialog.onkeydown=e=>e.stopPropagation();
 return {open(){
  if(dialog.open||!['garage','plan'].includes(mode)&&!worldAvailable())return;
  $('twSchool').hidden=mode==='atlas';
  $('islandTitle').textContent=mode==='atlas'?'快速前往':'台灣路網';
  if(!lines.childElementCount)build();
  clearKeys();mouse=null;spin=0;
  dialog.showModal();wide();
  $(mode==='atlas'?(plan.city?'twStudio':plan.coastal&&!plan.corridor?'twCoast':'twForest'):journey.home?'twStudio':plan.coastal?'twCoast':'twForest').focus({preventScroll:true})
 }}
})();
