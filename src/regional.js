// North-up overview. Keep the detailed riding atlas available underneath.
const regionalMap=(()=>{
 const dialog=document.createElement('dialog');
 dialog.id='metroMap';dialog.setAttribute('aria-label','北部路網');
 dialog.innerHTML='<canvas></canvas><header><strong>大台北・桃園</strong><button id="metroLocal">附近地圖</button><button id="metroExit" aria-label="返回騎乘">✕</button></header><aside><button id="metroPlus" aria-label="放大">＋</button><button id="metroMinus" aria-label="縮小">−</button><button id="metroFit">全區</button></aside><nav></nav>';
 document.body.append(dialog);
 const canvas=dialog.querySelector('canvas'),g=canvas.getContext('2d'),nav=dialog.querySelector('nav');
 const {points,edges,places}=metroData;
 let roads,items,zoom,x,z,s,w,h,ox,oy;
 const touches=new Map();
 function render(){
  if(!dialog.open)return;
  w=canvas.clientWidth;h=canvas.clientHeight;
  const ratio=min(devicePixelRatio,2);
  canvas.width=w*ratio;canvas.height=h*ratio;
  g.setTransform(ratio,0,0,ratio,0,0);
  const top=dialog.querySelector('header').offsetHeight,bottom=h-nav.offsetHeight;
  s=min((w-36)/62000,(bottom-top-14)/45000)*zoom;
  ox=w/2-x*s;oy=(top+bottom)/2-z*s;
  g.save();g.translate(ox,oy);g.scale(s,s);
  g.lineWidth=.7/s;g.strokeStyle='#284042';g.beginPath();
  for(let i=-70000;i<=100000;i+=5000){g.moveTo(i,-70000);g.lineTo(i,100000);g.moveTo(-70000,i);g.lineTo(100000,i)}
  g.stroke();
  if(!roads){
   roads=[new Path2D(),new Path2D(),new Path2D()];
   for(const [,line] of metroData.express){roads[1].moveTo(...line[0]);for(const point of line)roads[1].lineTo(...point)}
   for(const [a,b,,minor,level] of edges){
    if(minor)continue;
    const path=roads[level?2:0];path.moveTo(points[a][0],points[a][1]);path.lineTo(points[b][0],points[b][1])
   }
  }
  g.lineWidth=max(.65/s,6);g.strokeStyle='#537173';g.stroke(roads[1]);
  g.lineWidth=max(.95/s,9);g.strokeStyle='#9cbcb5';g.stroke(roads[0]);
  if(zoom>=4){
   const path=new Path2D();
   metro.nearby(x,z,w/s,h/s,(u,v)=>{path.moveTo(u[0],u[1]);path.lineTo(v[0],v[1])});
   g.lineWidth=max(.7/s,4);g.strokeStyle='#668681';g.stroke(path)
  }
  g.strokeStyle='#e7ce94';g.lineWidth=max(1.2/s,8);g.stroke(roads[2]);
  g.restore();
  g.font='bold 13px sans-serif';g.textBaseline='middle';
  g.fillStyle='#b5cfcb';g.fillText('↑ N',14,top+16);
  g.fillText('© OpenStreetMap contributors',12,bottom-14);
  const anchor=points[places[plan.coastal?4:3][1]];
  const px=plan.corridor?p.x+(plan.city?metro.X:36000):anchor[0],pz=plan.corridor?p.z+16000:anchor[1];
  const occupied=[dialog.querySelector('aside').getBoundingClientRect()];
  items.forEach(({u,v,button,dx,dy},i)=>{
   const a=ox+u*s,b=oy+v*s;
   button.hidden=a<0||b<top||a>w||b>bottom;
   if(button.hidden)return;
   const bw=button.offsetWidth,bh=button.offsetHeight;
   let left,y,found=false;
   for(const shift of [0,-34,34,-68,68,-102,102]){
    left=clamp(a+dx-(dx<0?bw:0),3,w-bw-4);
    y=clamp(b+dy+shift,top+2,bottom-bh-2);
    if(occupied.every(r=>left+bw+3<r.left||left>r.right+3||y+bh+3<r.top||y>r.bottom+3)){found=true;break}
   }
   if(!found){button.hidden=true;return}
   occupied.push({left,top:y,right:left+bw,bottom:y+bh});
   button.style.left=left+'px';button.style.top=y+'px';
   g.strokeStyle=i>=5?'#ffd382':'#67ffda';g.lineWidth=1.4;g.beginPath();g.moveTo(a,b);g.lineTo(left+button.offsetWidth/2,y+14);g.stroke();
   g.beginPath();g.arc(a,b,4,0,2*PI);g.fillStyle=g.strokeStyle;g.fill()
  });
  g.save();g.translate(ox+px*s,oy+pz*s);g.rotate(p.heading);
  g.beginPath();g.moveTo(0,-10);g.lineTo(8,9);g.lineTo(0,5);g.lineTo(-8,9);g.closePath();
  g.fillStyle='#ff6829';g.strokeStyle='#fff';g.lineWidth=2;g.fill();g.stroke();g.restore()
 }
 function fit(){x=20500;z=18000;zoom=1;render()}
 function scale(k,a=w/2,b=h/2){
  const u=(a-ox)/s,v=(b-oy)/s,prev=zoom;zoom=clamp(zoom*k,1,128);
  if(zoom===1)return fit();
  x+=(u-x)*(1-prev/zoom);z+=(v-z)*(1-prev/zoom);render()
 }
 function exit(){dialog.close();closeAtlas()}
 $('metroExit').onclick=exit;dialog.oncancel=e=>{e.preventDefault();exit()};
 $('metroLocal').onclick=()=>dialog.close();dialog.onclose=()=>touches.clear();
 $('metroPlus').onclick=()=>scale(2);$('metroMinus').onclick=()=>scale(.5);$('metroFit').onclick=fit;
 canvas.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?1.4:1/1.4,e.clientX,e.clientY)};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)};
 canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
 canvas.onpointermove=e=>{
  const old=touches.get(e.pointerId);if(!old)return;
  touches.set(e.pointerId,e);
  const other=[...touches.values()].find(t=>t!==e);
  if(other){
   const gap=t=>hypot(other.clientX-t.clientX,other.clientY-t.clientY);
   if(gap(old)>1)scale(gap(e)/gap(old),(other.clientX+e.clientX)/2,(other.clientY+e.clientY)/2)
  }else{x-=(e.clientX-old.clientX)/s;z-=(e.clientY-old.clientY)/s;render()}
 };
 window.addEventListener('resize',render);
 function open(){
  corridor.build();cityRoad.build();
  if(!items){
   const keys=['studio','zhonghe','ankeng','forest','coast','gas1','gas2'];
   const offsets=[[15,-41],[16,-12],[16,16],[-14,18],[-14,-40],[-48,-9],[17,-43]];
   items=[...places.map(([name,i])=>[name,...points[i]]),...linkStations.stops.map((q,i)=>['油站 '+(i+1),q.entryX+36000,q.entryZ+16000])].map(([name,u,v],i)=>{
    const button=document.createElement('button'),[dx,dy]=offsets[i];
    button.textContent=name;button.className='pin';button.id='poi-'+keys[i];
    button.onclick=()=>{dialog.close();journey.open(keys[i])};
    dialog.append(button);
    const chip=button.cloneNode(true);chip.removeAttribute('id');chip.className='';chip.onclick=button.onclick;nav.append(chip);
    return {button,u,v,dx,dy}
   })
  }
  dialog.showModal();fit()
 }
 return {open}
})();
