// 四條路線各保留一座展台。縮小車模只共用車庫幾何，天氣、獎章與個人紀錄在展示時組合。
const crystalViewer=(()=>{
 let active=null;
 const home=1.98;
 const themes=[
  ['#77cfff','#ffe29c','#28483b',0xffefc8,2.35],
  ['#76badc','#9bdfff','#183e50',0xdcefff,1.76],
  ['#e09e61','#ffc989','#483327',0xffcfa1,2.25],
  ['#6784ef','#bba7ff','#121d43',0xb6caff,1.4]
 ];
 // 拍下相對於車身的局部矩陣，不複製貼圖、不移走玩家的車或騎士。
 function miniature(m){
  const body=new T.Group(),clean=new Map();
  for(const [orig,paint] of mudMats)clean.set(paint,orig);
  function visit(o,parent){
   // 騎乘中另有一份以關節著色器繪製的車把，展品只取原始零件。
   if(!o.visible||o===m.rider.torso||o===m.rider.limbs||o.geometry?.attributes.riderPart)return;
   if(o.matrixAutoUpdate)o.updateMatrix();
   const transform=new T.Matrix4().multiplyMatrices(parent,o.matrix);
   if(o.isMesh){
    const part=o.isInstancedMesh?o.clone(false):new T.Mesh(o.geometry,o.material);
    part.material=clean.get(o.material)||o.material;
    part.matrixAutoUpdate=false;part.matrix.copy(transform);
    body.add(part)
   }
   for(const child of o.children)visit(child,transform)
  }
  const identity=new T.Matrix4();
  for(const child of m.lean.children)visit(child,identity);
  body.scale.setScalar(m.l>.764?1.12:1.19);
  body.position.y=.012;
  return body
 }
 const bikesInGlass=[],stages=[];
 function build(r){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(31,1,.05,40);
  let seed=1537+r*4561;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const range=(a,b)=>mix(a,b,random());
  const scenery=group(scene);
  const ph=(color,shininess=23)=>new T.MeshPhongMaterial({color,shininess,specular:0x332c22});
  const basic=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
  const brass=ph(0xc18b46,60),bronze=ph(0x563824),wood=ph(0x31201a);
  const honor=group(scene);
  {
   const band=new T.TorusGeometry(1.88,.021,8,96),edge=ph(0xffef95,78);
   edge.emissive.setHex(0x9f6514);
   for(const y of [-.096,-.55]){
    const ring=mesh(honor,band,edge,0,y,0);
    ring.rotation.x=-PI/2;if(y<-.5)ring.scale.setScalar(1.023)
   }
  }
  const radius=2.23,cy=1.31,floorRadius=1.79;
  // 車庫原尺寸為公尺，模型高程在球內壓縮。後山取自該路線的實際起伏，前景留出展示車的位置。
  const route=trails[r],profile=route.nodes.map(q=>q.y);
  const low=min(...profile),span=max(1,max(...profile)-low);
  const track=z=>.28*sin(z*3)*smooth(.85,1.8,abs(z));
  const terrain=(x,z)=>{
   const k=clamp((z+1.72)/3.44)*(profile.length-1),a=floor(k);
   const height=(mix(profile[a],profile[min(a+1,profile.length-1)],k-a)-low)/span;
   const slope=smooth(.27,1.51,-x);
   const noise=.055*sin(x*11+z*8)+.048*sin(z*15-x*10);
   return slope*(.24+height*[.86,1.36,.52,1.04][r]+noise)+
    smooth(.3,.88,abs(x-track(z)))*(.048+noise*.6)+smooth(1.45,1.78,abs(z))*.06
  };
  const pos=[],cols=[],indices=[],sectors=84,rings=30;
  const earth=C(0xbb864e),wetEarth=C(0x704830),wetColors=[],moss=C(r===1?0x6c7130:0x507637);
  for(let j=0;j<=rings;j++)for(let n=0;n<sectors;n++){
   const t=n/sectors*TAU,x=sin(t)*floorRadius*j/rings,z=cos(t)*floorRadius*j/rings;
   const y=terrain(x,z),edge=smooth(.25,.72,abs(x-track(z))+.06*sin(11*z));
   const rut=abs(abs(x-track(z))-.15);
   pos.push(x,y+.008,z);
   const shade=range(.78,1.19)*(1-.32*(1-smooth(.012,.068,rut)));
   const c=earth.clone().lerp(moss,edge).multiplyScalar(shade);
   wetEarth.clone().lerp(moss,edge).multiplyScalar(shade).toArray(wetColors,wetColors.length);
   cols.push(c.r,c.g,c.b);
   if(j<rings){
    const a=j*sectors+n,b=j*sectors+(n+1)%sectors;
    indices.push(a,a+sectors,b,b,a+sectors,b+sectors)
   }
  }
  // 山坡在玻璃內側垂直收邊，從背面也能看見土層，避免露出空心底座。
  for(let n=0;n<sectors;n++){
   const a=rings*sectors+n,b=rings*sectors+(n+1)%sectors;
   const j=pos.length/3;
   for(const k of [a,b]){
    const x=pos[3*k],y=pos[3*k+1],z=pos[3*k+2];
    pos.push(x,y,z,x,0,z);
    cols.push(.25,.14,.059,.075,.036,.015);wetColors.push(.25,.14,.059,.075,.036,.015)
   }
   indices.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  const land=geoData(pos,cols);land.setIndex(indices);land.computeVertexNormals();
  const damp=new Float32Array(wetColors);
  const ground=land.attributes.color;
  const sunny=ground.array.slice();
  mesh(scene,land,solid);
  // 以實際玻璃球截面限制樹冠高度，長枝與稜線都留在球內。
  function clearance(x,z){return cy+sqrt(max(0,radius**2-x*x-z*z))-terrain(x,z)-.18}
  function pine(x,z,h){
   const y=terrain(x,z);h=min(h,clearance(x,z));
   rod(scenery,0x61422a,[x,y-.08,z],[x,y+h*.84,z],.041,.022,6);
   for(let j=0;j<4;j++){
    const bottom=y+h*(.12+j*.155);
    rod(scenery,[0x123b35,0x175239,0x28714d,0x398459][j],[x,bottom,z],[x,bottom+h*(.4-j*.008),z],h*(.206-.03*j),.006,8)
   }
  }
  function bamboo(x,z){
   const y=terrain(x,z),h=min(range(1.3,2.1),clearance(x,z)),d=range(-.14,.14);
   const point=f=>[x+d*f,y+h*f,z+.046*f];
   rod(scenery,0x74853b,point(-.04),point(1),.025,.019,7);
   for(let j=1;j<=6;j++){
    const f=j/6;
    rod(scenery,0xb9c96e,point(f-.015),point(f),.029,.029,6);
    if(j<3)continue;
    const [a,b,c]=point(f);
    for(let k=-1;k<=1;k+=2){
     const leaf=blob(scenery,j%2?0x599334:0x477c3a,a+k*.095,b+.048,c,.17,.026,.05);
     leaf.rotation.z=k*.42;leaf.rotation.y=range(-1,1)
    }
   }
  }
  if(r===2){
   for(let j=0;j<25;j++)bamboo(range(-1.49,-.76),range(-.85,.85))
  }else{
   for(let j=0;j<14;j++){
    const t=range(-1.06,1.06),d=range(1.23,1.64),x=-d*cos(t),z=d*sin(t);
    if(r===3&&abs(z-.52)<.49||r===1&&abs(z)<.72)continue;
    pine(x,z,range(.57,r===1?1.06:1.61))
   }
  }
  if(r===1){
   for(let j=0;j<4;j++){
    const x=-1.42+.19*j,z=-.7+j*.34,y=terrain(x,z);
    blob(scenery,[0x855236,0x946744][j%2],x,y-.03,z,.35,.36,.4)
   }
   // 陡坡髮夾彎的警示牌。
   for(const z of [.58,.95]){
    const x=-.92,y=terrain(x,z);
    box(scenery,steel,x,y+.25,z,.035,.61,.035);
    box(scenery,0xfbc24e,x+.02,y+.55,z,.03,.26,.28);
    for(const k of [-1,1])box(scenery,0x282820,x+.04,y+.55+k*.046,z,.02,.048,.155,k*.68)
   }
  }
  if(r===3){
   const x=-1.08,z=.54,y=terrain(x,z)-.08;
   const mast=group(scenery,x,y,z),steel=0x9bada8;
   for(const s of [-1,1])for(const k of [-1,1]){
    const at=t=>[s*(.26-.105*t),t,k*(.26-.105*t)];
    rod(mast,steel,at(0),at(1.85),.02,.012,6);
    for(let j=0;j<4;j++){
     const top=at((j+1)*.42);
     rod(mast,steel,at(j*.42),[-top[0],top[1],top[2]],.011,.011,5);
     rod(mast,steel,at(j*.42),[top[0],top[1],-top[2]],.011,.011,5)
    }
   }
   for(const h of [1.32,1.64])for(const k of [-1,1]){
    rod(mast,steel,[0,h,0],[0,h,k*.53],.023,.023);
    rod(mast,steel,[0,h+.19,0],[0,h,k*.53],.015,.015);
    box(mast,0x426364,0,h-.065,k*.48,.044,.13,.044)
   }
  }
  // 前緣有碎石、低草與溪床，讓繞到背面時仍看得到完整的地貌。
  for(let j=0;j<170;j++){
   const x=range(-1.74,1.74),z=range(-1.74,1.74);
   if(hypot(x,z)>1.71||abs(x-track(z))<.24)continue;
   const y=terrain(x,z),scale=range(.03,.086);
   if(j%3||r===2&&x>.3){
    const rock=blob(scenery,[0x907767,0xc9b091,0x584c41,0x796c61][j%4],x,y,z,scale*1.4,scale*.77,scale);
    rock.rotation.y=random()*PI
   }else for(let k=-1;k<=1;k++){
    const blade=blob(scenery,k?0x6e9837:0x99ab41,x+k*.032,y+.047,z,.026,scale*1.7,.046);
    blade.rotation.z=-k*.39
   }
  }
  for(const group of [...scenery.children.filter(o=>o.isGroup),scenery]){
   bake(group);
  }
  const contact=[0,1,-1].map(side=>{
   const shade=shadow(scene,0,0,side?.4:.92,side?.8:2.26,.86);
   shade.position.y=.016;return shade
  });
  // 銅圈、木座和弧面銘牌。銘牌隨實體繞到背面，不把標籤貼在螢幕上。
  for(const [top,bottom,y,height,finish] of [
   [1.88,1.91,-.045,.1,brass],[1.88,1.83,-.12,.065,bronze],[1.83,1.9,-.345,.4,wood],
   [1.91,1.97,-.57,.075,brass],[1.98,1.95,-.65,.1,bronze],[1.93,1.94,-.71,.035,brass]
  ])mesh(scene,new T.CylinderGeometry(top,bottom,height,96),finish,0,y,0);
  const plate=canvas(1024,174),label=texture(plate);
  mesh(scene,new T.CylinderGeometry(1.865,1.924,.36,60,1,true,home-.56,1.12),basic(0xffffff,{map:label}),0,-.34,0);
  function engrave(i,w,gold){
   const best=rideHistory.get(rideKey({bike:i,route:r,weather:w}))?.best;
   const ctx=plate.getContext('2d'),foil=ctx.createLinearGradient(0,0,1024,84);
   for(const [t,color] of [[0,'#ba8750'],[.23,'#ffe7a9'],[.64,'#edc27e'],[1,'#b67a43']])foil.addColorStop(t,color);
   ctx.fillStyle=gold?'#351c0a':foil;ctx.fillRect(0,0,1024,174);
   ctx.strokeStyle=gold?'#ffc853':'#75471b';ctx.lineWidth=4;ctx.strokeRect(11,11,1002,152);
   ctx.fillStyle=gold?foil:'#452a16';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='900 77px "Microsoft JhengHei",sans-serif';ctx.fillText(route.short,512,62);
   ctx.font='bold 39px "Segoe UI",sans-serif';ctx.fillText(climateNames[w]+'   /   '+(best?format(best.time/100):route.len.toFixed(0)+' m'),512,130);
   for(const x of [45,979]){ctx.beginPath();ctx.arc(x,87,10,0,TAU);ctx.fill()}
   label.needsUpdate=true
  }
  // 玻璃只渲染前表面，利用相機空間法線產生邊緣反射和柔光箱倒影。
  const mist={value:0},flash={value:0};
  const glass=new T.ShaderMaterial({
   uniforms:{mist,flash},
   transparent:true,depthWrite:false,
   vertexShader:`varying vec3 vN,vEye;
   void main(){vec4 pos=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vEye=-pos.xyz;gl_Position=projectionMatrix*pos;}`,
   fragmentShader:`varying vec3 vN,vEye;
   uniform float mist,flash;
   void main(){
    vec3 n=normalize(vN),v=normalize(vEye);
    float rim=pow(1.-max(0.,dot(n,v)),2.1);
    float sheen=pow(max(0.,dot(n,normalize(vec3(-.43,.69,.47)))),35.);
    float band=1.-smoothstep(.009,.033,abs(length(n.xy)-.763));
    float arc=band*smoothstep(.2,.6,n.y)*smoothstep(.17,.5,-n.x);
    float edge=pow(max(0.,dot(n,normalize(vec3(.96,.08,.21)))),40.);
    gl_FragColor=vec4(mix(vec3(.57,.85,1.),vec3(1.),sheen+arc),min(.96,.028+rim*.93+sheen*.32+arc*.72+edge*.32));
    float fog=clamp(mist*1.32-.24*(n.y+1.),0.,1.);
    vec3 smoke=mix(vec3(.007,.019,.029),vec3(.15,.29,.37),smoothstep(-.5,1.,n.y));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,smoke+sheen*.48+arc*.62+rim*.45,fog);
    gl_FragColor.a=max(gl_FragColor.a,fog);
    gl_FragColor.rgb+=vec3(1.,.68,.18)*flash;
    gl_FragColor.a=max(gl_FragColor.a,flash*.59);
    #include <colorspace_fragment>
   }`
  });
  const sphere=mesh(scene,new T.SphereGeometry(radius,80,52,0,TAU,0,Math.acos(-cy/radius)),glass,0,cy,0);
  sphere.renderOrder=20;
  // 光點先往球面聚攏，揭曉後向外散開。展台重用前會清掉上一次的閃光。
  let sparks;
  {
   const star=canvas(64,64),g=star.getContext('2d'),glow=g.createRadialGradient(32,32,0,32,32,32);
   glow.addColorStop(0,'#fff');glow.addColorStop(.23,'#ffe77eaa');glow.addColorStop(1,'#ffb04b00');
   g.fillStyle=glow;g.fillRect(0,0,64,64);g.fillStyle='#fffbd9';
   g.beginPath();g.moveTo(32,0);
   for(const [x,y] of [[63,32],[32,63],[0,32],[32,0]])g.quadraticCurveTo(32,32,x,y);
   g.fill();
   const points=[];
   for(let j=0;j<86;j++){
    const y=range(-.5,1),d=sqrt(1-y*y),t=range(0,TAU);
    points.push(V(cos(t)*d,y,sin(t)*d).multiplyScalar(radius*range(1.02,1.24)))
   }
   sparks=new T.Points(new T.BufferGeometry().setFromPoints(points),new T.PointsMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,size:.2,map:texture(star)
   }));
   sparks.position.y=cy;sparks.renderOrder=21
  }
  function unveil(t){
   mist.value=1.17*(1-smooth(.46,1.16,t));
   flash.value=smooth(.43,.75,t)*(1-smooth(.75,1.47,t));
   if(!sparks)return;
   sparks.visible=t<2;
   if(sparks.visible){
    sparks.rotation.y=.86*t;
    sparks.scale.setScalar(1+.63*(1-smooth(0,.78,t))+.6*smooth(.78,2,t));
    sparks.material.opacity=smooth(0,.36,t)*(1-smooth(.83,2,t))
   }
  }
  const climate=themes.map(([,,,sun,power],w)=>{
   const layer=new T.Group(),night=w===3,wet=w===1||w===2;
   const hemi=new T.HemisphereLight(night?0xadc9ff:0xfff9ed,night?0x806883:0xc0a785,night?1.35:1.74);
   const sunLight=new T.DirectionalLight(sun,power),rim=new T.DirectionalLight(night?0x8dbbff:0xd9f5ff,1.55);
   sunLight.position.set(5,8,-4);rim.position.set(-4,3,5);layer.add(hemi,sunLight,rim);
   const puddles=[],ripples=[];
   if(wet||r===2){
    const stone=ph(w===2?0x854919:0x46849a,80);
    stone.specular.setHex(0xb8d6ee);
    const pool=new T.CircleGeometry(1,36),wave=new T.RingGeometry(.92,1,28);
    const reflection=basic(w===2?0xffc17c:0xc9faff,{transparent:true,opacity:.58,depthWrite:false});
    for(let j=0;j<8;j++){
     const z=-1.12+j*.32,x=(r===2?.72:.47)+.11*sin(j*1.42);
     const y=terrain(x,z)+.026;
     const patch=mesh(layer,pool,stone,x,y,z);
     patch.rotation.x=-PI/2;patch.scale.set(r===2?.22:.14,r===2?.31:.19,1);puddles.push(patch);
     const drop=mesh(layer,wave,reflection,x,y+.006,z);drop.rotation.x=-PI/2;
     ripples.push(drop)
    }
   }
   if(w===0||night){
    const disk=mesh(layer,new T.SphereGeometry(night?.215:.18,24,16),basic(night?0xfff5ca:0xffe698),-1,2.64,-.87);
    if(night){
     const lamp=new T.PointLight(0xffefb2,1.6,2.5);
     lamp.position.set(.12,1.18,-1.15);layer.add(lamp);
    }
    disk.renderOrder=1
   }
   // 每種氣候共用一個緩衝區。粒子起迄位置受球殼及地形高度限制。
   const rain=w===1,count=rain?226:night?74:44;
   const parts=Array.from({length:count},()=>{
    const t=random()*TAU,d=1.72*sqrt(random()),x=sin(t)*d,z=cos(t)*d;
    return {x,z,y:terrain(x,z)+.064,h:clearance(x,z)-.15,phase:random(),rate:range(.68,1.2)}
   });
   const xyz=new T.BufferAttribute(new Float32Array(count*(rain?6:3)),3);
   xyz.setUsage(T.DynamicDrawUsage);
   const particles=new T.BufferGeometry();particles.setAttribute('position',xyz);
   const dust=rain?new T.LineSegments(particles,new T.LineBasicMaterial({color:0xc3eaff,transparent:true,opacity:.58,depthWrite:false})):
    new T.Points(particles,new T.PointsMaterial({color:night?0xffec92:w===2?0xc17a41:0xffdd89,size:night?.032:.021,transparent:true,opacity:.86,depthWrite:false}));
   dust.frustumCulled=false;
   function weather(time){
    for(let j=0;j<count;j++){
     const {x,z,y,h,phase,rate}=parts[j],u=(phase+time*rate*(rain?1.54:w===2?.54:.13))%1;
     if(rain){
      const top=y+.12+(h-.12)*(1-u);
      xyz.setXYZ(2*j,x,top,z);xyz.setXYZ(2*j+1,x+.015,top-.12,z-.03)
     }else{
      const t=u*TAU;
      xyz.setXYZ(j,x+.072*cos(t),y+(w===2?.19*sin(PI*u):h*(.5+.46*sin(t))),z+.062*sin(t))
     }
    }
    xyz.needsUpdate=true;
    for(const [j,drop] of ripples.entries()){
     const k=(j*.73+time*(rain?1.85:.48))%1;
     drop.scale.setScalar(.11*k);drop.visible=k<.84
    }
    for(const [j,patch] of puddles.entries())patch.rotation.z=.08*sin(time+j);
    if(night)rim.intensity=1.52+.17*sin(time*1.2)
   }
   return {weather,layer,dust,wet}
  });
  let shown;
  return function exhibit(i,w,gold,reveal,weatherScene){
   const body=bikesInGlass[i],{layer,dust,weather,wet}=climate[w];
   if(weatherScene){
    weatherScene.add(layer,dust);
    return {scene:weatherScene,eye,weather}
   }
   if(shown)scene.remove(...shown);
   shown=[body,layer,dust];if(reveal)shown.push(sparks);
   scene.add(...shown);
   contact[1].position.z=models[i].l*body.scale.x;contact[2].position.z=-contact[1].position.z;
   ground.array.set(wet?damp:sunny);ground.needsUpdate=true;
   honor.visible=gold;
   brass.color.setHex(gold?0xffc83e:0xc18b46);bronze.color.setHex(gold?0xc17c13:0x563824);wood.color.setHex(gold?0xf6b635:0x31201a);
   wood.specular.setHex(gold?0xffec9a:0x332c22);brass.specular.setHex(gold?0xfff8bc:0x332c22);
   wood.emissive.setHex(gold?0x632c04:0);brass.emissive.setHex(gold?0x633808:0);
   engrave(i,w,gold);unveil(reveal?0:3);
   return {scene,eye,weather,unveil}
  }
 }
 function* prepare(){
  const weatherScene=new T.Scene();
  for(const m of models){bikesInGlass.push(miniature(m));yield}
  for(const [r,route] of trails.entries()){
   if(route.free)continue;
   const exhibit=stages[r]=build(r);yield;
   // 每條路線各有一套水面與粒子。預繪所有氣候，但相同的車體與地貌只需預繪一次。
   for(let w=0;w<themes.length;w++){
    const onlyWeather=r!==0&&w!==r%themes.length;
    const {scene,eye,weather}=exhibit((r*themes.length+w)%bikesInGlass.length,w,true,true,onlyWeather?weatherScene:null);
    eye.position.set(5,3,-8);eye.lookAt(0,1,0);
    weather(0);renderer.render(scene,eye);
    if(onlyWeather)weatherScene.clear();
    yield
   }
  }
 }
 function frame(dt,time){
  const a=active;
  if(!a||document.hidden)return;
  // 限制靜置展示的繪製頻率，不影響拖動或縮放。
  a.time+=dt;
  if(a.revealing){
   const t=max(0,(time-a.born)*.001);
   if(t>=(a.reduced?2.3:6.85)){close();return}
   if(!a.struck&&(a.reduced||t>=.73)){a.struck=true;crystalStrike()}
   if(!a.reduced){
    a.unveil(t);
    a.zoom=.73+.32*smooth(0,.83,t)-.05*smooth(.83,1.57,t);
    // 起止時放慢，中段勻速繞行一圈，結束時銘牌朝向玩家。
    const u=clamp((t-1.27)/4.95);
    a.yaw=home+TAU*(u-sin(TAU*u)*.075);
    a.pitch=.14+.21*sin(PI*u)**2
   }
  }
  if(a.auto&&!a.fingers.size)a.yaw+=dt*.29;
  if(!a.dirty&&time-a.drawn<32)return;
  a.dirty=false;a.drawn=time;
  const c=a.eye,aspect=innerWidth/innerHeight;
  if(c.aspect!==aspect){c.aspect=aspect;c.updateProjectionMatrix()}
  // 橫向手機把工具列放在右側，其他尺寸在底部留白給銘牌與控制列。
  const side=innerHeight<=510&&innerWidth>=550;
  const reserve=side?0:min(.21,(innerHeight<=580?62:88)/innerHeight);
  const dist=10.15/min(1-reserve,aspect)/a.zoom;
  const target=1.22-reserve*2/min(1,aspect)/a.zoom;
  c.position.set(sin(a.yaw)*cos(a.pitch)*dist,target+sin(a.pitch)*dist,cos(a.yaw)*cos(a.pitch)*dist);
  c.lookAt(0,target,0);
  a.weather(a.time);
  renderer.render(a.scene,c)
 }
 function close(){
  const a=active;if(!a)return;
  active=null;a.panel.remove();
  $('modal').inert=false;document.body.classList.remove('viewCrystal');
  if(mode==='garage'){lastChoice=-1;displayGarage(0)}
  else renderer.render(world,camera);
  if(a.prize&&audio)scheduleAudioIdle(130);
  $(a.prize?'globePrize':'inspectGlobe')?.focus({preventScroll:true});
  if(a.prize)offerFinishName()
 }
 function open(i,r,w,prize=false){
  if(active||!globes.first({bike:i,route:r,weather:w}))return;
  const panel=document.createElement('section'),route=trails[r],gold=globes.mastered(i,r);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  panel.id='crystalViewer';panel.tabIndex=-1;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','crystalName');
  panel.innerHTML=`<header><small>${icon('globe')}${prize?'新收藏':'已收藏'}　·　${route.short}　${icon(weatherLabel(w))}${climateNames[w]}</small>
   <strong id="crystalName">${bikes[i].make} ${bikes[i].name}</strong>
   ${gold?'<div class="crystalHonor">'+globeArt.badge(r)+'全氣候徽章・金色底座</div>':''}</header>
   <button id="crystalClose" aria-label="${prize?'查看完騎成績':'返回水晶球收藏架'}">${icon('close')}</button>
   <div id="crystalDrag" aria-label="拖曳旋轉水晶球，滾輪或雙指縮放"></div>
   ${prize?'<footer id="crystalAward"><button id="crystalStay">自由欣賞</button><button id="crystalContinue">查看成績 '+icon('right')+'</button></footer>':''}
   <footer id="crystalTools"><span>${touchRide?'單指旋轉　雙指縮放':'拖曳旋轉　滾輪縮放'}</span>
    <button id="crystalSpin" aria-pressed="false">${icon('rotate')}自動旋轉</button>
    <button id="crystalMinus" aria-label="縮小">−</button><button id="crystalPlus" aria-label="放大">＋</button>
    <button id="crystalReset">${icon('aim')}回正</button></footer>`;
  const [sky,accent,bg]=themes[w];
  const a=active={...stages[r](i,w,gold,prize&&!reduced),prize,reduced,revealing:prize,born:performance.now(),panel,time:0,drawn:-Infinity,dirty:true,zoom:1,yaw:home,pitch:.14,auto:false,fingers:new Map()};
  document.body.append(panel);document.body.classList.add('viewCrystal');$('modal').inert=true;
  $('scene').style.setProperty('--crystal-sky',sky);$('scene').style.setProperty('--crystal-base',bg);
  panel.style.setProperty('--crystal-light',accent);
  const drag=$('crystalDrag'),spin=$('crystalSpin'),fingers=a.fingers;
  function stay(){
   if(!a.revealing)return;
   a.revealing=false;a.unveil(3);a.dirty=true;
   panel.classList.remove('revealing');
   $('crystalAward').remove();$('crystalTools').hidden=false;
   panel.focus({preventScroll:true})
  }
  if(prize){
   panel.classList.add('revealing');$('crystalTools').hidden=true;
   $('crystalStay').onclick=()=>{stay();reset()};
   $('crystalContinue').onclick=close
  }
  function rotate(on){a.auto=on;spin.setAttribute('aria-pressed',String(on))}
  function zoom(v){
   stay();a.zoom=clamp(v,.72,2.7);a.dirty=true;
   $('crystalPlus').disabled=a.zoom===2.7;$('crystalMinus').disabled=a.zoom===.72
  }
  function turn(x,y){
   stay();rotate(false);a.yaw-=x;a.pitch=clamp(a.pitch+y,-1.54,1.54);a.dirty=true
  }
  function reset(){rotate(false);a.yaw=home;a.pitch=.14;zoom(1)}
  const gap=()=>{
   const [a,b]=fingers.values();return max(8,hypot(a.x-b.x,a.y-b.y))
  };
  drag.onpointerdown=e=>{
   if(e.button!==0||fingers.size>=2)return;
   stay();rotate(false);drag.setPointerCapture(e.pointerId);
   fingers.set(e.pointerId,{x:gameX(e),y:gameY(e)})
  };
  drag.onpointermove=e=>{
   const old=fingers.get(e.pointerId);if(!old)return;
   const x=gameX(e),y=gameY(e),distance=fingers.size===2?gap():0;
   fingers.set(e.pointerId,{x,y});
   if(distance)zoom(a.zoom*gap()/distance);
   else turn((x-old.x)*.009,(y-old.y)*.008)
  };
  drag.onlostpointercapture=drag.onpointerup=drag.onpointercancel=e=>fingers.delete(e.pointerId);
  drag.onwheel=e=>{e.preventDefault();zoom(a.zoom*exp(-clamp(e.deltaY*(e.deltaMode?15:1),-360,360)*.0016))};
  drag.ondblclick=reset;
  $('crystalPlus').onclick=()=>zoom(a.zoom*1.23);
  $('crystalMinus').onclick=()=>zoom(a.zoom/1.23);
  $('crystalClose').onclick=close;spin.onclick=()=>rotate(!a.auto);$('crystalReset').onclick=reset;
  panel.onkeydown=e=>{
   e.stopPropagation();
   const code=e.code;
   if(code==='Tab'){
    const keys=Array.from(panel.querySelectorAll('button:enabled')).filter(el=>el.getClientRects().length),j=keys.indexOf(document.activeElement);
    keys[(j+(e.shiftKey?-1:1)+keys.length)%keys.length].focus()
   }else if(code==='Escape'||(code==='Enter'&&a.revealing&&e.target===panel))close();
   else if(code==='ArrowLeft'||code==='ArrowRight')turn(code==='ArrowLeft'?-.15:.15,0);
   else if(code==='ArrowUp'||code==='ArrowDown')turn(0,code==='ArrowUp'?.12:-.12);
   else if(code==='Equal'||code==='Minus')zoom(a.zoom*(code==='Equal'?1.2:1/1.2));
   else if(code==='Home')reset();
   else return;
   e.preventDefault()
  };
  panel.focus({preventScroll:true});
  frame(0,performance.now())
 }
 return {open,frame,prepare,get active(){return !!active}}
})();
