'use strict';
const geo=linkouGeo, el=id=>document.getElementById(id);
const chart=document.createElement('canvas'), canvas=el('relief'), ctx=canvas.getContext('2d');
const tiles=new Map(), pointers=new Map();
let cm,major,x=15000,z=16000,span=0,s,queued=false,roads=true,tilt=false,renderer,mesh,camera,scene;
async function readTile(key,json=true){
 const script=document.createElement('script');
 script.src=key+'.js';
 try{
  await new Promise((ok,fail)=>{script.onload=ok;script.onerror=fail;document.head.append(script)});
  const bytes=Uint8Array.from(atob(script.dataset.payload),c=>c.charCodeAt(0));
  const data=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
  return json?await data.json():new Int32Array(await data.arrayBuffer())
 }finally{script.remove()}
}
function shade(){
 chart.width=1501;chart.height=1601;
 const c=chart.getContext('2d'),im=c.createImageData(chart.width,chart.height);
 for(let i=0;i<cm.length;i++){
  const h=cm[i],j=i*4;
  if(h===-2147483648){im.data.set([28,80,91,255],j);continue}
  const diff=k=>cm[k]>-2147483648?cm[k]-h:0;
  const light=1+.45*Math.tanh((diff(i+1501)+diff(i+1)-diff(i-1501)-diff(i-1))/2300);
  const t=Math.min(1,Math.max(0,h/30000)),a=Math.max(0,t-.52);
  im.data[j]=(60+43*t+215*a)*light;im.data[j+1]=(119+46*t+36*a)*light;
  im.data[j+2]=(102+4*t+15*a)*light;im.data[j+3]=255
 }
 c.putImageData(im,0,0)
}
function schedule(){
 if(queued||!cm)return;
 queued=true;requestAnimationFrame(draw)
}
function network(w,h){
 const paths=[new Path2D(),new Path2D(),new Path2D()];
 const seen=new Set();
 let loading=false,failed=false;
 if(Math.max(w,h)>11500){
  for(const [,line] of major){
   paths[2].moveTo(line[0],line[1]);
   for(let i=2;i<line.length;i+=2)paths[2].lineTo(line[i],line[i+1])
  }
 }else{
  for(let i=Math.max(0,Math.floor((x-w/2)/2000));i<=Math.min(14,Math.floor((x+w/2)/2000));i++)
   for(let j=Math.max(0,Math.floor((z-h/2)/2000));j<=Math.min(15,Math.floor((z+h/2)/2000));j++){
    const key=i+'-'+j;
    if(!tiles.has(key)){
     if(tiles.size>80)tiles.delete(tiles.keys().next().value);
     tiles.set(key,null);
     readTile('roads/'+key).then(data=>tiles.set(key,data),()=>tiles.set(key,false)).then(schedule)
    }
    const data=tiles.get(key);
    if(!data){if(data===false)failed=true;else loading=true;continue}
    for(const [id,t,line] of data){
     if(seen.has(id)||/^(construction|proposed)$/.test(t.highway))continue;
     seen.add(id);
     const path=paths[/^(trunk|motorway|primary|secondary|tertiary)/.test(t.highway)?2:
      /^(residential|unclassified|living_street|service|road)$/.test(t.highway)?1:0];
     path.moveTo(line[0][1]/100,line[0][2]/100);
     for(const [,u,v] of line)path.lineTo(u/100,v/100)
    }
   }
 }
 ctx.save();ctx.beginPath();ctx.rect(0,0,30000,32000);ctx.clip();
 for(const [i,color,width] of [[0,'#b5eace85',.8],[1,'#d9f3dccc',1.1],[2,'#48312488',2.6],[2,'#ffb870',1.45]]){
  ctx.strokeStyle=color;ctx.lineWidth=width/s;ctx.stroke(paths[i])
 }
 ctx.restore();
 return failed?'圖磚缺失':loading?'讀取中…':Math.max(w,h)>11500?'幹道':'詳細路網'
}
const height=(u,v)=>geo.sample(cm,u,v,1501);
function draw(){
 queued=false;
 const W=innerWidth,H=innerHeight,d=Math.min(devicePixelRatio,2,2048/Math.max(W,H));
 s=span?Math.min(W,H)/span:Math.min(W/31500,H/33600);
 const w=W/s,h=H/s*(tilt?1.4:1);
 canvas.width=Math.round(W*d);canvas.height=Math.round(h*s*d);
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,canvas.width*(.5-x/w),canvas.height*(.5-z/h));
 ctx.drawImage(chart,-10,-10,30020,32020);
 const info=roads?network(w,h):'地形';
 const base=height(x,z),ex=Math.min(3,1+.00015*w);
 if(tilt){
  const tex=mesh.material.map;
  if(tex.lastW!==canvas.width||tex.lastH!==canvas.height){
   tex.dispose();tex.lastW=canvas.width;tex.lastH=canvas.height
  }
  renderer.setSize(canvas.width,Math.round(H*d),false);
  camera.left=-w/2;camera.right=w/2;camera.top=H/s/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();
  const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const a=(uv.getX(i)-.5)*w,b=(.5-uv.getY(i))*h;
   pos.setXYZ(i,a,((height(x+a,z+b)??0)-(base??0))*ex,b)
  }
  pos.needsUpdate=true;mesh.material.map.needsUpdate=true;renderer.render(scene,camera)
 }
 for(const id of ['forest','coast']){
  const p=geo[id],pin=el(id+'Pin'),u=W/2+(p.x-x)*s,
   v=H/2+s*(tilt?.8*(p.z-z)-.6*ex*(height(p.x,p.z)-base):p.z-z);
  pin.hidden=u<8||u>W-110||v<14||v>H-14;
  pin.style.left=u+'px';pin.style.top=v+'px'
 }
 const {lon,lat}=geo.unproject(x,z);
 el('position').textContent=lat.toFixed(6)+'°N  '+lon.toFixed(6)+'°E';
 el('detail').textContent=(base==null?'無高程資料':'高程 '+base.toFixed(1)+' m')+'　·　'+info+(tilt?'　垂直 ×'+ex.toFixed(1):'');
 const m=[10,20,50,100,200,500,1000,2000,5000,10000].filter(n=>n*s<=82).pop()||10;
 el('scale').style.width=m*s+'px';el('scale').textContent=m>=1000?m/1000+' km':m+' m';
 el('waiting').hidden=true
}
function zoom(f){span=Math.max(500,Math.min(40000,Math.min(innerWidth,innerHeight)/s*f));schedule()}
el('plus').onclick=()=>zoom(.6);el('minus').onclick=()=>zoom(1/.6);
el('all').onclick=()=>{x=15000;z=16000;span=0;schedule()};
for(const id of ['forest','coast'])el(id).onclick=()=>{({x,z}=geo[id]);span=2000;schedule()};
el('roads').onclick=()=>{el('roads').setAttribute('aria-pressed',roads=!roads);schedule()};
el('tilt').onclick=()=>{
 if(!renderer)try{
  renderer=new THREE.WebGLRenderer({canvas:el('terrain3d'),alpha:true});
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,1,200000);
  camera.position.set(0,80000,60000);camera.lookAt(0,0,0);
  const map=new THREE.CanvasTexture(canvas);map.minFilter=THREE.LinearFilter;map.generateMipmaps=false;
  mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,220,220),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
  mesh.frustumCulled=false;scene.add(mesh)
 }catch{el('tilt').disabled=true;el('tilt').textContent='無 WebGL';return}
 el('tilt').setAttribute('aria-pressed',tilt=!tilt);canvas.hidden=tilt;el('terrain3d').hidden=!tilt;schedule()
};
function gap(){
 const [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
}
for(const c of [canvas,el('terrain3d')]){
 c.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 c.onlostpointercapture=c.onpointerup=c.onpointercancel=e=>pointers.delete(e.pointerId);
 c.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old||!s)return;
  const dist=pointers.size===2?gap():0;pointers.set(e.pointerId,e);
  if(dist){zoom(dist/Math.max(1,gap()));return}
  x=Math.max(0,Math.min(30000,x+(old.clientX-e.clientX)/s));
  z=Math.max(0,Math.min(32000,z+(old.clientY-e.clientY)/s/(tilt?.8:1)));schedule()
 }
}
window.onresize=schedule;
Promise.all([readTile('overview',false),readTile('arteries')]).then(data=>{
 [cm,major]=data;shade();schedule()
}).catch(()=>el('waiting').textContent='無法載入地形，請確認圖資完整及瀏覽器支援 gzip 解壓縮。');
