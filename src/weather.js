// 環境光、濕地與車燈。同一組 wx 供物理及著色器取用。
const weatherUniform={wet:{value:0},mud:{value:0},night:{value:0},rain:{value:0},storm:{value:0}};
const worldSun=shadowLight,worldHemi=world.children.find(n=>n.isHemisphereLight),
 worldRim=world.children.filter(n=>n.isDirectionalLight&&n!==worldSun)[0];
const lampMain=new T.SpotLight(0xffefc7,0,61,.397,.69,1.56),lampFill=new T.SpotLight(0xffdfa9,0,25,.764,.89,1.6),
 stopLight=new T.PointLight(0xff3014,0,2.7,1.85),handsLight=new T.PointLight(0xffd19d,0,1.6,1.5);
world.add(lampMain,lampMain.target,lampFill,lampFill.target,stopLight,handsLight);
let glareTexture;
function lightHalo(){
 if(glareTexture)return glareTexture;
 const c=canvas(128,128),g=decalContext(c),r=g.createRadialGradient(64,64,1,64,64,64);
 r.addColorStop(0,'#fffdeaf0');r.addColorStop(.19,'#fff7dbc2');r.addColorStop(.5,'#ffea9c33');r.addColorStop(1,'#fed39200');
 g.fillStyle=r;g.fillRect(0,0,128,128);
 glareTexture=texture(c);return glareTexture
}
function enhanceBikeLights(m,i){
 m.beam=beamFor(bikes[i].code);
 let lamp=put(m.optics.shell,new T.Sprite(new T.SpriteMaterial({map:lightHalo(),blending:T.AdditiveBlending,depthWrite:false})),...m.optics.exit.toArray());
 lamp.material.color.set(m.beam.main);
 lamp.scale.set(.65,.51,1);lamp.visible=false;
 let tail=put(m.frame,new T.Sprite(new T.SpriteMaterial({map:lamp.material.map,color:0xff3013,blending:T.AdditiveBlending,depthWrite:false})),...m.tail.anchor);
 tail.scale.set(.43,.28,1);tail.visible=false;
 for(const socket of m.tail.housings){
  const blink=put(socket.head,new T.Sprite(new T.SpriteMaterial({map:lamp.material.map,color:0xff8c16,opacity:.84,blending:T.AdditiveBlending,depthWrite:false})),0,0,.024);
  blink.scale.set(.145,.098,1);blink.visible=false;socket.glow=blink
 }
 if(equipment[bikes[i].code].type==='aux'){
  let spot=group(m.optics.shell,0,.12,-.055);
  box(spot,black,0,0,0,.157,.056,.048);
  for(let a=0;a<5;a++)box(spot,new T.MeshBasicMaterial({color:m.beam.lens}),-.058+.029*a,0,-.025,.022,.031,.005);
  spot.visible=false;m.auxLamp=spot;lamp.position.set(0,.12,-.095);m.optics.exit.copy(lamp.position)
 }
 m.headGlare=lamp;m.tailGlare=tail
}
const lampPoint=V();
function updateBeam(){
 const m=model,lit=beamOn&&!p.backTime,coef=wx.night?1:.56;
 lampMain.intensity=lit?376*coef:0;lampFill.intensity=lit?56*coef:0;
 m.optics.lens.color.set(lit?m.beam.lens:0xd1d6d6);
 if(lit){
  lampMain.color.set(m.beam.main);lampFill.color.set(m.beam.fill);
  const ang=p.heading-p.slip*.19+(selected===5||selected===12?0:p.forkTurn*.56),fx=sin(ang),fz=-cos(ang);
  const gradeAhead=Math.atan2(getHeight(p.x+fx*10,p.z+fz*10)-getHeight(p.x,p.z),10);
  const from=m.optics.shell.localToWorld(lampPoint.copy(m.optics.exit));
  const pitch=clamp(.55*gradeAhead+.45*p.pitch+p.lift*.85,-.82,1.28);
  for(const l of [lampMain,lampFill]){
   l.position.copy(from);
   l.target.position.set(from.x+fx*14,from.y+14*Math.tan(pitch-(l===lampMain?.072:.208+p.lift*.79)),from.z+fz*14)
  }
 }
 m.headGlare.visible=lit&&!helmetActive();m.headGlare.material.opacity=.42;
 if(m.auxLamp)m.auxLamp.visible=lit&&!helmetActive();
 let brake=p.pilot?!p.fall&&p.pilot.brake:keys.ArrowDown&&!p.walk.active;
 const equipped=!!m.tail.lens;
 illuminateAft(m.tail,lit,brake);
 const lamp=$('signalLamp'),dir=String(m.tail.active);
 if(lamp.dataset.dir!==dir)lamp.dataset.dir=dir;
 m.tailGlare.visible=equipped&&(lit||!!brake);m.tailGlare.material.opacity=brake?.85:.33;
 if(equipped&&(brake||lit))stopLight.position.copy(m.frame.localToWorld(lampPoint.fromArray(m.tail.anchor)));
 stopLight.intensity=equipped?(brake?1.56:lit?.31:0):0;
 handsLight.intensity=wx.night?.35:0;
 if(wx.night)handsLight.position.copy(m.frame.localToWorld(lampPoint.set(0,m.seat+.75,-.23)))
}
let lastGroove=0,pondGroup;
let grooveEntries;
// 只記住會隨天氣下陷的格點和原高，避免長駐第二份全圖高度。
function prepareGrooves(){
 const lowered=new Map(),values=[];
 for(let j=0;j<size;j++){
  if(D[j]>1.39)continue;
  const s=S[j];
  if(woodRuns.some(q=>abs(q.s-s)<3.1))continue;
  let f=at(s),x=X0+j%N*.5,z=Z0+floor(j/N)*.5;
  let cross=(x-f.x)*-f.fz+(z-f.z)*f.fx;
  let weight=treadAt(s,cross).track;
  if(weight>.002){
   values.push(j,H[j],weight);
   lowered.set(j,Math.fround(H[j]-weight))
  }
 }
 for(let o of chunks){
  if(o.material===trailMat){
   const a=o.geometry.attributes.position;
   let arr=[];for(let i=0;i<a.count;i++){
    let j=round((a.getX(i)-X0)*2)+round((a.getZ(i)-Z0)*2)*N;
    if(D[j]<1.42)arr.push(i,j)
   }
   if(arr.length)o.userData.vert=new Uint32Array(arr)
  }
 }
 // 運用地形三角網的插值量移動車轍貼花、小石與落葉。
 const bed=k=>lowered.get(k)??H[k];
 let props=chunks.filter(o=>o.material===trackMat||o.userData.bed);
 for(let o of props){
  let a=o.geometry.attributes.position,indices=[],strata=[];
  for(let i=0;i<a.count;i++){
   let x=a.getX(i),z=a.getZ(i),index=round((x-X0)*2)+round((z-Z0)*2)*N;
   if(D[index]>1.92)continue;
   let u=clamp((x-X0)*2,0,N-1.001),v=clamp((z-Z0)*2,0,M-1.001),j=floor(u)+floor(v)*N;u%=1;v%=1;
   let below=u+v<1?bed(j)*(1-u-v)+bed(j+1)*u+bed(j+N)*v:bed(j+1+N)*(u+v-1)+bed(j+N)*(1-u)+bed(j+1)*(1-v);
   let sinking=getHeight(x,z)-below;
   if(sinking>.002){indices.push(i);strata.push(a.getY(i),sinking)}
  }
  if(indices.length){o.userData.indices=new Uint32Array(indices);o.userData.strata=new Float32Array(strata)}
 }
 // 建場與車轍的對照完成後，騎乘取樣只需要 H。
 grooveEntries=new Float64Array(values);
 S=D=null
}
function terrainWeather(){
 if(lastGroove!==wx.groove){
  for(let i=0;i<grooveEntries.length;i+=3)H[grooveEntries[i]]=grooveEntries[i+1]-wx.groove*grooveEntries[i+2];
  for(let o of chunks){
   let {vert,indices,strata}=o.userData;if(!vert&&!indices)continue;
   let a=o.geometry.attributes.position;
   if(vert){
    const packed=o.geometry.userData.worldSphere;
    for(let i=0;i<vert.length;i+=2){
     const y=H[vert[i+1]];
     a.setY(vert[i],packed?round((y-o.position.y)/o.scale.y):y)
    }
    if(o.userData.fullIndex)o.geometry.setIndex(o.userData.fullIndex);
    tileNormals(o.geometry)
   }else for(let i=0;i<indices.length;i++)a.setY(indices[i],strata[2*i]-wx.groove*strata[2*i+1]);
   a.needsUpdate=true
  }
  lastGroove=wx.groove
 }
 trackMat.color.set(0xffffff).lerp(C(0x451f0e),wx.mire*.84);
 trackMat.opacity=.82+.18*wx.soak;
 // 只換路線時，積水的形狀、顏色和高度都不變。
 const waterKey=[wx.groove,wx.level,wx.mire].join('/');
 if(pondGroup?.userData.waterKey===waterKey)return;
 if(pondGroup){for(let o of pondGroup.children)o.geometry.dispose();world.remove(pondGroup)}
 pondGroup=group(world);pondGroup.userData.waterKey=waterKey;
 for(let [s,d,l,r] of pools){
  let verts=[],clr=[],idx=[],basin=[],scale=1+.235*wx.level;
  for(let i=0;i<=52;i++){
   let t=(i-26)/26,q=s+t*l*scale,w=r*scale*sqrt(max(0,1-t*t));
   for(let k=0;k<=18;k++){
    let u=d+w*(k-9)/9,[x,y,z]=xyz(q,u);
    let rise=puddle(q,u);
    let waterY=y+rise;
    // 水面中央以緩坡平均，岸緣向下收進土中。
    let bank=smooth(.012,.116,rise);basin.push(round(bank*255));
    let crest=at(q).y+.014+.156*wx.level;
    let top=mix(waterY,clamp(crest,waterY-.073,waterY+.083),bank*.82);
    verts.push(x,top-.017*(1-bank),z);
    let c=C(0x897355).lerp(C(0x6d4423),wx.mire*.8);clr.push(c.r,c.g,c.b);
    if(i<52&&k<18){let j=i*19+k;idx.push(j,j+1,j+19,j+19,j+1,j+20)}
   }
  }
  let geo=geoData(verts,clr);geo.setAttribute('poolDepth',new T.Uint8BufferAttribute(basin,1,true));geo.setIndex(idx);geo.computeVertexNormals();let o=mesh(pondGroup,geo,liquid);o.receiveShadow=true
 }
}
function shadeDirt(){
 trailMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,weatherUniform,{ticks:ripple});
  // 所有地塊均用相同的世界座標投影，省去每個頂點的兩個浮點數。
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','land=(modelMatrix*vec4(position,1.)).xyz;vMapUv=land.xz/vec2(6.,8.);');
  s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.a=1.;');
  s.vertexShader='varying float canopyShade;varying vec3 land;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncanopyShade=color.a;');
  s.fragmentShader='varying float canopyShade;varying vec3 land;uniform float wet,mud,night,ticks,rain,storm;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(canopyShade>.01&&night<1.&&dot(vViewPosition,vViewPosition)<3136.){
    vec2 t=land.xz-land.y*forestSun.xz/max(.22,forestSun.y);
    t+=.054*vec2(sin(.65*ticks+land.z*.61),sin(ticks*.56+land.x*.38));
    float branch=sin(dot(t,vec2(.78,1.07))+.83*sin(t.x*2.73))+.66*cos(t.x*1.54-t.y*.35);
    float leaflet=sin(t.x*6.33+t.y*4.74)*sin(t.y*7.71-t.x*2.98)+.35*cos(t.x*17.6+t.y*13.49);
    float sun=smoothstep(.36,1.23,branch+leaflet*.86);
    float canopyMix=1.;
    /* hill canopy */
    float clearSky=canopyMix*canopyShade*(1.-night)*(1.-storm*.88)*(1.-smoothstep(19.,56.,length(vViewPosition)));
    outgoingLight*=mix(vec3(1.),mix(vec3(.565,.639,.708),vec3(1.26,1.19,1.08)+duskMix*vec3(.35,.06,-.15),sun),clearSky);
   }
   if(wet>0.005){
    float noise1=sin(land.x*1.41+cos(land.z*1.65))*sin(land.z*1.59+cos(land.x*1.88));
    float tone=smoothstep(-.48,.51,noise1);
    float tire=smoothstep(.0,.19,diffuseColor.r-diffuseColor.g);
    float glisten=pow(max(.0,1.-dot(normalize(vViewPosition),normal)),3.);
    outgoingLight*=mix(vec3(1.),vec3(.54,.424,.348),wet*(.62+.38*tone));
    outgoingLight=mix(outgoingLight,outgoingLight*vec3(.68,.49,.34),mud*tire*.8);
    outgoingLight+=wet*vec3(.141,.176,.20)*glisten*(.28+.72*tone)*(1.-night*.88);
    if(rain>.01){
     vec2 cell=floor(land.xz*2.);
     float seed=fract(sin(dot(cell,vec2(43.15,7.21)))*1453.943);
     float age=fract(seed+ticks*1.59);
     vec2 offset=vec2(fract(seed*34.83),fract(seed*77.48))*.31+.345;
     float wave=length(fract(land.xz*2.)-offset)-age*.32;
     outgoingLight+=vec3(.052,.061,.073)*rain*(1.-age)*(1.-smoothstep(.002,.029,abs(wave)))*step(.73,seed)*(.21+.79*tire)*(1.-night*.75);
    }
   }
   #include <opaque_fragment>`)
  surfaceFinish.apply(s,true)
  kidsHill.shade(s)
 };
 trailMat.needsUpdate=true
}
function setSky(){
 let material=sky.material;Object.assign(material.uniforms,weatherUniform,forestLight.uniforms);
 material.uniforms.skyImage=surfaceFinish.skyUniform();
 material.fragmentShader=forestLight.code+surfaceFinish.skyCode+`varying vec3 v;uniform float storm,night;
 void main(){
  vec3 d=normalize(v);float t=smoothstep(-.085,.59,d.y);
  vec3 radiance=skyRadiance(d,0.);
  vec3 c=radiance/(1.+.17*radiance);
  c=mix(c,mix(vec3(.42,.51,.54),vec3(.051,.086,.126),t),storm);
  if(night>.0){
   vec3 dusk=mix(vec3(.113,.156,.229),vec3(.017,.035,.079),t);
   vec2 uv=floor(d.xz/max(.16,d.y+.28)*181.);
   float stars=step(.998,fract(sin(dot(uv,vec2(78.3,21.92)))*8132.46));
   float moon=distance(d,forestSun);
   dusk+=vec3(.62,.74,.81)*((.76*(1.-smoothstep(.026,.03,moon))+.21*exp(-moon*8.)+stars*.51*t)*(1.-storm*.89));
   c=pow(dusk,vec3(2.2));
  }
  gl_FragColor=vec4(c*forestTone,1.);
  #include <colorspace_fragment>
 }`;
 material.needsUpdate=true
}
function syncLighting(){
 forestLight.set(wx);
 const {rain,night}=wx,storm=wx.id===2?.34:rain>.01?.55+rain*.445:0;
 const values={wet:wx.film,mud:wx.mire,rain,night:Number(night),storm};
 for(const [k,v] of Object.entries(values))weatherUniform[k].value=v
}
function changeSky(){
 if(!worldReady)return;
 syncLighting();
 forestFx.reset();
 sunOffset.copy(forestLight.sun).multiplyScalar(33);
 worldSun.position.copy(worldSun.target.position).add(sunOffset);shadowMoved=true;
 const d=wx.sunset,n=wx.night,rain=wx.rain,cloud=weatherUniform.storm.value;
 let haze=d?0xe6ae8c:n?0x15263d:rain?0xaabdc3:wx.id===2?0xd1d9c4:0xe4ebce;
 world.fog.color.set(haze);world.fog.density=d?.0177:n?.023+rain*.008:.0165+rain*.012+wx.mire*.0026;
 world.background.copy(world.fog.color);
 worldSun.intensity=d?3.14:n?.175:2.41-cloud*2.06;
 worldSun.color.set(d?0xffb36d:n?0x92bfff:cloud>.51?0xd0e3ef:0xfff1d8);
 worldHemi.intensity=d?1.66:n?.215:1.96-.42*cloud;
 worldHemi.color.set(d?0xe1e2ff:n?0x678cd4:rain?0xc4dcf1:0xfff7e6);worldHemi.groundColor.set(d?0xd49e8d:n?0x52607e:rain?0xababb3:0xd9c2c2);
 worldRim.intensity=d?.49:n?.18:.59-.21*cloud;worldRim.color.set(n?0x6f9bea:0xe4f3ff);
 for(let [i,o]of sky.children.entries())if(o.material.color)o.material.color.set(d?[0x816a69,0xb58978,0xeaac86][i]:n?[0x203246,0x192e44,0x17243b][i]:[0x87a494,0xa8bbb0,0xd3d9bd][i]).lerp(C(haze),.45*cloud);
 arrows.material.color.set(n?0x77dcca:0xffffff);
 terrainWeather()
}


// 雨線與道路在同一深度緩衝中繪製；新形成的輪跡由後輪沿途逐段壓出。
let wetRun=0,streams,wetTrace,tracePos,cursor=0,lastTrace=null,tracePath=0;
const traceEdges=Array.from({length:2},()=>({x:0,z:0,left:new Float32Array(3),right:new Float32Array(3)}));
function writeEdge(edge,x,z){
 edge[0]=x;edge[1]=getHeight(x,z)+.018;edge[2]=z
}
const rainCount=2350,traceCount=1610;
// 每條雨線只存初始位置、速度和端點。鏡頭移動及下落共用兩個向量。
const rainOrigin=V(),rainShift=V();
function rainLines(){
 const g=new T.BufferGeometry(),seeds=new Float32Array(rainCount*6),ends=new Float32Array(rainCount*4);
 for(let i=0;i<rainCount;i++){
  const x=Math.random()*27,y=Math.random()*16,z=Math.random()*27,speed=13+round(Math.random()*160)/16;
  seeds.set([x,y,z,x,y,z],6*i);ends.set([speed,0,speed,1],4*i)
 }
 g.setAttribute('position',new T.BufferAttribute(seeds,3));
 g.setAttribute('rainEnd',new T.BufferAttribute(ends,2));
 const material=new T.LineBasicMaterial({color:0xdeefff,opacity:.32,transparent:true,depthWrite:false});
 material.onBeforeCompile=s=>{
  s.uniforms.rainOrigin={value:rainOrigin};s.uniforms.rainShift={value:rainShift};
  s.vertexShader='attribute vec2 rainEnd; uniform vec3 rainOrigin,rainShift;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 drift = rainShift * vec3(1.,-rainEnd.x,1.);
   vec3 transformed = rainOrigin + mod(position + drift, vec3(27.,16.,27.))
    + rainEnd.y * vec3(-.043,.012*rainEnd.x,-.017);`)
 };
 return new T.LineSegments(g,material)
}
function weatherAssets(){
 streams=rainLines();
 streams.frustumCulled=false;streams.renderOrder=4;world.add(streams);
 let strip=new T.BufferGeometry();tracePos=new T.BufferAttribute(new Float32Array(traceCount*18),3).setUsage(T.DynamicDrawUsage);
 strip.setAttribute('position',tracePos);let uv=new Float32Array(traceCount*12);
 for(let i=0;i<traceCount;i++)uv.set([0,0,1,0,0,1,0,1,1,0,1,1],i*12);
 strip.setAttribute('uv',new T.BufferAttribute(uv,2));
 let c=canvas(96,96),pen=c.getContext('2d'),gr=pen.createLinearGradient(0,0,96,0);
 for(let [u,s] of [[0,'#7b573800'],[.12,'#9b765795'],[.23,'#351f15d9'],[.51,'#2b2119de'],[.79,'#593018dc'],[.9,'#957a5aa9'],[1,'#24180b00']])gr.addColorStop(u,s);
 pen.fillStyle=gr;pen.fillRect(0,0,96,96);pen.fillStyle='#110900cf';
 for(let i=0;i<4;i++){pen.fillRect(23,24*i,25,9);pen.fillRect(48,24*i+7,22,9)}
 wetTrace=mesh(world,strip,new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-4,polygonOffsetFactor:-2}));
 wetTrace.material.forceSinglePass=true;wetTrace.frustumCulled=false;wetTrace.renderOrder=2
}
function clearWeatherTrack(){
 lastTrace=null;cursor=0;tracePath=wetRun=0;
 if(wetTrace){tracePos.clearUpdateRanges();wetTrace.geometry.setDrawRange(0,0)}
}
function updateMarks(){
 if(p.depth>.024||p.wakes[1].wet)wetRun=3.2+min(2,p.depth*10);
 wetTrace.visible=wx.mire>.02||wetRun>0;
 wetTrace.material.color.set(wx.night?0x393e52:0xffffff);
 wetTrace.material.opacity=(wx.mire?.30+.55*wx.mire:.34*smooth(0,2.8,wetRun))*(wx.night?.65:1);
 if(!wetTrace.visible&&tracePath)clearWeatherTrack();
 if(!wetTrace.visible||p.air||p.fall||p.backTime||p.depth>.024||abs(p.v-p.walk.speed)<.21){lastTrace=null;return}
 let x=p.x-model.l*sin(p.heading),z=p.z+model.l*cos(p.heading),span=.116+.063*wx.mire+.074*p.spinLoss;
 let dist=lastTrace?hypot(x-lastTrace.x,z-lastTrace.z):99;
 if(dist<.17)return;
 const next=lastTrace===traceEdges[0]?traceEdges[1]:traceEdges[0],{left,right}=next;
 const dx=span*cos(p.heading),dz=span*sin(p.heading);
 writeEdge(left,x-dx,z-dz);writeEdge(right,x+dx,z+dz);
 if(lastTrace&&dist<1.23){
  const b=tracePos.array,j=cursor*18;
  if(!wx.mire)wetRun=max(0,wetRun-dist);
  b.set(lastTrace.left,j);b.set(lastTrace.right,j+3);b.set(left,j+6);b.set(left,j+9);b.set(lastTrace.right,j+12);b.set(right,j+15);
  tracePos.addUpdateRange(j,18);
  cursor=(cursor+1)%traceCount;tracePath=min(traceCount,tracePath+1);tracePos.needsUpdate=true;
  wetTrace.geometry.setDrawRange(0,6*tracePath)
 }
 next.x=x;next.z=z;lastTrace=next
}
function forecastFrame(h){
 updateBeam();updateMarks();rainFrame(h,p.x,p.height,p.z,p.vx,p.vz)
}
function rainFrame(h,eyeX,eyeY,eyeZ,vx,vz){
 streams.visible=wx.rain>.005;if(!streams.visible)return;
 const density=frameRate.fast?max(.65,1-.12*frameRate.pressure):1;
 const count=floor(rainCount*wx.rain*density);
 streams.geometry.setDrawRange(0,count*2);
 streams.material.opacity=(wx.night?.27:.32)+wx.rain*.06;
 streams.material.color.set(wx.night?0x94b2cb:0xe6f3ff);
 // 速度以 1/16 公尺為單位。每 256 秒剛好走完整數個 16 公尺高度，長時間騎乘不累積浮點誤差。
 rainOrigin.set(eyeX-13.5,eyeY-4.1,eyeZ-13.5);
 rainShift.set((rainShift.x+(2.3-vx)*h)%27,(rainShift.y+h)%256,(rainShift.z+(.89-vz)*h)%27)
}


// 車輪、側殼、靴子與護具的泥點遮罩，跟隨各零件的局部座標。
let dirtAmount={value:0},localBike={value:new T.Matrix4()},filmTex;
const mudMats=new Map(),coats=new Float32Array(bikes.length);
function generateMud(){
 let c=canvas(512,512),ctx=c.getContext('2d');
 ctx.fillStyle='#080808';ctx.fillRect(0,0,512,512);
 let state=71042;
 function rnd(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 for(let i=0;i<4600;i++){
  let x=rnd()*512,y=rnd()*512,r=.7+pow(rnd(),5)*6,shade=round(93+162*rnd());
  if(i<195){r*=3.3;shade=round(59+rnd()*96)}
  ctx.fillStyle='rgb('+[shade,shade,shade].join(',')+')';
  let ang=rnd()*PI;
  for(let u of (x<28?[0,512]:x>484?[0,-512]:[0]))for(let v of (y<28?[0,512]:y>484?[0,-512]:[0])){
   ctx.beginPath();ctx.ellipse(x+u,y+v,r*.84,r*1.38,ang,0,TAU);ctx.fill()
  }
 }
 filmTex=texture(c);filmTex.colorSpace=T.NoColorSpace;filmTex.wrapS=filmTex.wrapT=T.RepeatWrapping
}
function paintMud(m,i){
 if(!filmTex)generateMud();
 enhanceBikeLights(m,i);
 m.root.traverse(o=>{
  if(!o.isMesh||!(o.material.isMeshPhongMaterial||o.material.isMeshStandardMaterial)||o.material.transparent)return;
  let orig=o.material;
  if(!mudMats.has(orig)){
   let mat=orig.clone();
   const kit=orig===kitFinish;
   const detail=orig===solid||orig===wheelFinish||orig===tireFinish;
   mat.customProgramCacheKey=()=>kit?'mud-kit':detail?'mud-finish':'mud';
   mat.onBeforeCompile=(s,renderer,studioPass=false)=>{
    s.uniforms.washMask={value:washBay.mask};s.uniforms.washPass=washPass;s.uniforms.washTime=washTime;s.uniforms.stainMap={value:filmTex};s.uniforms.coat=dirtAmount;s.uniforms.toBike=localBike;
    s.vertexShader='uniform mat4 toBike;varying vec3 bikeLocal;varying vec3 speck;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec4 objectPoint=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      objectPoint=instanceMatrix*objectPoint;
      speck=position+vec3(instanceMatrix[3].z*.17,0.,0.);
     #else
      speck=position;
     #endif
     bikeLocal=(toBike*modelMatrix*objectPoint).xyz;
     #include <project_vertex>`);
    s.fragmentShader='uniform sampler2D stainMap,washMask;uniform float coat,washPass,washTime;varying vec3 bikeLocal;varying vec3 speck;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
      vec3 cleanPaint=diffuseColor.rgb;
      if(coat>.001){
      vec2 uv1=vec2(speck.z+.87*speck.x,speck.y+.41*speck.x-.17*speck.z)*1.19;
      float splat=texture2D(stainMap,uv1).r;
      float micro=texture2D(stainMap,uv1*2.45+.13).r;
      float h=1.-smoothstep(.24,1.78,bikeLocal.y);
      float rear=smoothstep(-.42,.74,bikeLocal.z);
      float weight=.24+.63*h+.19*rear;
      float mark=smoothstep(.942,.995,coat*weight+max(splat*.854,micro*.735));
      float coverage=min(.95,mark*.83+coat*weight*.36);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.061,.024,.009),vec3(.27,.132,.055),.19+.44*micro+.28*splat),coverage);
      }
      if(washPass>=0.){
       // 車輪正面、燈殼、擋泥板等朝前後的片面採用車頭或車尾投影。
       vec3 face=abs(normalize(cross(dFdx(bikeLocal),dFdy(bikeLocal))));
       bool endCap=face.z>face.x+.06&&abs(bikeLocal.z)>.24;
       float band=endCap?(bikeLocal.z<0.?3.:1.):(bikeLocal.x<0.?2.:0.);
       vec2 uv=vec2(endCap?bikeLocal.x:bikeLocal.z,bikeLocal.y);
       vec2 area=uv/vec2(2.5,1.52)+vec2(.5,0.);
       vec2 edge=.5/vec2(textureSize(washMask,0))*vec2(1.,4.);
       float bubble=texture2D(stainMap,uv*2.1).r;
       float grain=texture2D(stainMap,uv*6.3).r;
       area=clamp(area+.026*(bubble-.5),edge,1.-edge);
       area.y=(area.y+band)*.25;
       vec4 pass=texture2D(washMask,area);
       float run=texture2D(stainMap,vec2(uv.x*8.+.12*bubble,uv.y*1.1+washTime*.16*pass.g)).r;
       float rivulet=smoothstep(.54,.92,run);
       float wet=pass.r;
       float rinse=smoothstep(.02,1.,pass.b+pass.b*(1.-pass.b)*(.32*grain+.27*rivulet-.26));
       float foam=smoothstep(.02,.91,pass.g+.2*pass.g*(grain-.5));
       diffuseColor.rgb=mix(diffuseColor.rgb,cleanPaint,rinse);
       diffuseColor.rgb*=1.-.19*wet;
       // 低壓水流留下附著的細珠。只讓泡沫慢慢排水，吹乾時才推開水珠。
       vec2 drift=(1.-wet)*vec2(2.5*(1.-2.*pass.a),1.6);
       vec2 bead=fract(uv*vec2(49.,37.)+drift+vec2(0.,grain))-.5;
       float drop=(1.-smoothstep(.05,.22,length(bead)))*smoothstep(.45,.75,grain);
       diffuseColor.rgb+=wet*(.047*rivulet+.26*drop)*vec3(.67,.87,1.);
       vec3 suds=vec3(.88,.94,.98)*(.73+.24*bubble+.17*grain-.11*rivulet);
       diffuseColor.rgb=mix(diffuseColor.rgb,suds,foam*(.87+.1*grain));
      }`)
    // 在污泥覆蓋與清洗之前寫入布料、印花與品牌圖層。
    if(kit)kitShader(s);
    if(detail&&!studioPass)surfaceFinish.apply(s)
   };
   mudMats.set(orig,mat)
  }
  o.material=mudMats.get(orig)
 })
}
function applyCoat(m,amount){
 m.lean.updateWorldMatrix(true,false);localBike.value.copy(m.lean.matrixWorld).invert();
 dirtAmount.value=amount
}
// 風鏡表面在原場景畫面上做局部折射，液滴沿視野邊緣合流，泥點會慢慢被雨沖散。
const lensWorld=new T.Scene(),lensCam=new T.OrthographicCamera(-1,1,1,-1,0,3);
lensCam.position.z=1;
let lensBuffer=null,lensEmit=0,dropGeometry,dropShader,drips=null;
// Ring ordered oldest to newest. Expiration compacts the live section in
// place and returns each dead slot to the tail without allocating new objects.
const lensSlots=Array.from({length:294},()=>({x:0,y:0,mud:false,r:0,dx:0,dy:0,age:0,life:0,shape:0}));
const lensDrops={head:0,length:0};
// 手機沿用風鏡的彩色緩衝，只在明暗交界處沿邊緣混合，保留道路和儀表內部的紋理。
function phoneResolve(){
 return new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  extensions:{derivatives:true},
  uniforms:{frame:{value:lensBuffer.texture},uvScale:{value:lensBuffer.texture.repeat},texel:{value:new T.Vector2()}},
  vertexShader:`varying vec2 vUv;
   void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 vUv;
   uniform sampler2D frame;
   uniform vec2 uvScale,texel;
   vec3 readAt(vec2 pos){return texture2D(frame,clamp(pos,texel*.5,uvScale-texel*.5)).rgb;}
   float luminanceAt(vec3 color){return dot(color,vec3(.299,.587,.114));}
   void main(){
    vec2 uv=vUv*uvScale;
    vec3 c=readAt(uv);
    gl_FragColor=vec4(c,1.);
    // Flat sky and fog need no extra four-tap diagonal edge resolve.
    if(fwidth(luminanceAt(c))>.008){
     vec3 n=readAt(uv+vec2(0.,texel.y)),s=readAt(uv-vec2(0.,texel.y));
     vec3 e=readAt(uv+vec2(texel.x,0.)),w=readAt(uv-vec2(texel.x,0.));
     vec2 edge=abs(vec2(luminanceAt(e-w),luminanceAt(n-s)));
     float strength=smoothstep(.018,.14,min(edge.x,edge.y));
     vec3 along=mix(e+w,n+s,smoothstep(-.06,.06,edge.x-edge.y))*.5;
     gl_FragColor.rgb=mix(c,along,.38*strength);
    }
    #include <colorspace_fragment>
   }`
 })
}
let phonePass;
function prepareLens(){
 lensBuffer=new T.WebGLRenderTarget(16,16,{depthBuffer:true});
 lensBuffer.samples=!handheld&&renderer.capabilities.isWebGL2?2:0;
 if(handheld)phonePass=phoneResolve();
 let quad=mesh(lensWorld,new T.PlaneGeometry(2,2),phonePass||new T.MeshBasicMaterial({map:lensBuffer.texture,depthTest:false,depthWrite:false}));
 quad.frustumCulled=false;
 dropGeometry=new T.BufferGeometry();
 dropGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(900),3).setUsage(T.DynamicDrawUsage));
 dropGeometry.setAttribute('form',new T.BufferAttribute(new Float32Array(900),3).setUsage(T.DynamicDrawUsage));
 dropShader=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,
  uniforms:{frame:{value:lensBuffer.texture},resolution:{value:new T.Vector2()},uvScale:{value:lensBuffer.texture.repeat},tilt:{value:0}},
  vertexShader:`attribute vec3 form;varying vec3 spec;varying float sizePx;
    void main(){spec=form;sizePx=position.z;gl_PointSize=position.z;gl_Position=vec4(position.xy*2.-1.,0.,1.);}`,
  fragmentShader:`uniform sampler2D frame;uniform vec2 resolution,uvScale;uniform float tilt;varying vec3 spec;varying float sizePx;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;p.x+=tilt*p.y*.24;p.x*=1.+spec.y*.46;
    float d=length(p),rim=atan(p.y,p.x);
    d+=.037*sin(4.*rim+spec.z*8.)+.021*cos(6.*rim-spec.z);
    if(spec.z>1.){
     vec2 b=p+spec.z;
     d+=.106*sin(b.x*9.+cos(b.y*5.))+.17*cos(b.y*7.-sin(b.x*8.))+.041*sin(b.x*26.+b.y*22.);
    }
    if(d>1.)discard;
    float mask=1.-smoothstep(.82,1.,d);
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 offset=vec2(p.x,-p.y)*sizePx/resolution*(.55+d*d*.49);
    vec3 col=texture2D(frame,clamp(uv-offset,.0,1.)*uvScale).rgb;
    col*=.69+.48*p.y;
    float hi=pow(max(.0,1.-length((p+vec2(.28,.46))*vec2(1.4,2.))*1.85),2.);
    col+=vec3(.85,.93,1.)*(hi*.97+smoothstep(.59,.94,d)*max(.0,p.y)*.51);
    if(spec.z>1.){
     float grit=fract(sin(dot(floor(gl_FragCoord.xy),vec2(7.479,58.19)))*4193.545);
     col=mix(vec3(.037,.017,.008),vec3(.168,.087,.034),clamp(.04+grit*.28+.42*d+.19*p.y,0.,1.));
    }
    gl_FragColor=vec4(col,mask*spec.x);
    #include <colorspace_fragment>
   }`});
 drips=new T.Points(dropGeometry,dropShader);drips.frustumCulled=false;drips.renderOrder=1;lensWorld.add(drips)
}
function wipeLens(){lensDrops.length=lensDrops.head=lensEmit=0;if(p)p.splash=0}
function addDroplet(splash=false){
 let mud=splash&&Math.random()<.45;
 let x=Math.random(),y=splash?.12+Math.random()*.58:.19+Math.random()*.86;
 if(x>.36&&x<.64&&y>.39&&y<.68&&Math.random()<.8)x=x>.5?.71+Math.random()*.26:.04+Math.random()*.25;
 let r=splash?.007+Math.random()**1.5*.047:.005+Math.random()**2*.024;
 const a=lensSlots[(lensDrops.head+lensDrops.length)%lensSlots.length];
 if(lensDrops.length===lensSlots.length)lensDrops.head=(lensDrops.head+1)%lensSlots.length;
 else lensDrops.length++;
 a.x=x;a.y=y;a.mud=mud;a.r=r;a.age=0;
 a.dx=(Math.random()-.5)*.05;a.dy=splash?.12+Math.random()*.49:0;
 a.life=mud?5+Math.random()*3:1.9+Math.random()*4;a.shape=(mud?1.1:0)+Math.random()*.96
}
let shadowStamp=-Infinity;
function renderRide(h,secondary=false,delay=1){
 // Keep the shadow texture between updates. Secondary views never consume an update.
 const now=performance.now(),shadows=renderer.shadowMap;
 shadows.autoUpdate=false;
 // 倒影／後視鏡優先於陰影。即使陰影已經等過一次儀表更新，也先等下一幀。
 // 若低幀率時每一幀都在畫副視角，仍保留最長等待時間。
 const age=now-shadowStamp,period=!started?200:secondaryPeriod(rideScale<.75?108:80,4,180);
 const due=secondary||restFrame?age>=period*2.5:age>=period*delay||delay===1&&shadowMoved&&(!frameRate.fast||age>=period*.65);
 if(shadows.enabled&&(mode==='loading'||due)){
  chooseSunMap();shadows.needsUpdate=true;shadowStamp=now;shadowMoved=false
 }
 coats[selected]=record.coat;
 const helmet=helmetActive();
 if(!helmet){p.splash=0;if(!handheld){renderTrailView();return}}
 if(helmet&&wx.rain>0){
  lensEmit+=h*wx.rain*(24+abs(p.v)*1.75);
  while(lensEmit>=1){addDroplet();lensEmit--}
 }
 if(p.splash>0){
  for(let j=0;j<p.splash*27;j++)addDroplet(true);
  p.splash=0
 }
 if(!handheld&&!lensDrops.length){renderTrailView();return}
 let w=renderer.domElement.width,hg=renderer.domElement.height;
 lensBuffer.setSize(w,hg);
 // 本專案固定的 Three r160 使用這個旗標略過 MSAA 深度複製。
 // 世界仍用完整深度做遮擋，風鏡合成只取色彩。重設尺寸會換掉 render target 的 properties。
 if(lensBuffer.samples)renderer.properties.get(lensBuffer).__ignoreDepthValues=true;
 const ratio=rideScale/quality.scale;
 // 風鏡的背景與折射都只取用本幀繪製的區域，避免雨天仍以完整尺寸重畫場景。
 const rw=round(w*ratio),rh=round(hg*ratio);
 lensBuffer.viewport.set(0,0,rw,rh);
 lensBuffer.scissor.copy(lensBuffer.viewport);lensBuffer.scissorTest=rw<w||rh<hg;
 lensBuffer.texture.repeat.set(rw/w,rh/hg);
 if(phonePass)phonePass.uniforms.texel.value.set(1/w,1/hg);
 dropShader.uniforms.resolution.value.set(handheld?w:rw,handheld?hg:rh);dropShader.uniforms.tilt.value=p.lean;
 drips.visible=helmet&&lensDrops.length>0;
 if(!drips.visible){resolveLens();return}
 let pos=dropGeometry.attributes.position,shape=dropGeometry.attributes.form;
 let count=0;
 for(let j=0;j<lensDrops.length;j++){
  const index=(lensDrops.head+j)%lensSlots.length;
  let a=lensSlots[index];a.age+=h*(a.mud?1+wx.rain:1);
  let flow=a.mud?0:(.007+(a.r>.015?.124:0))*(.42+.38*sin(a.age*6+19*a.shape))+.00067*abs(p.v);
  a.dy*=exp(-h*6.8);a.x+=h*(a.dx*(a.mud?.1:1)-p.lean*flow);a.y+=h*(a.dy-flow);
  if(a.age>=a.life||a.y<-.04)continue;
  const i=count++,dest=(lensDrops.head+i)%lensSlots.length;
  if(dest!==index){lensSlots[index]=lensSlots[dest];lensSlots[dest]=a}
  pos.setXYZ(i,a.x,a.y,max(2,a.r*(handheld?hg:rh)));shape.setXYZ(i,.89*smooth(a.life,a.life-.75,a.age),a.mud?0:smooth(.009,.027,a.r),a.shape)
 }
 lensDrops.length=count;
 dropGeometry.setDrawRange(0,count);pos.needsUpdate=shape.needsUpdate=true;
 resolveLens()
}
function resolveLens(){
 renderer.setRenderTarget(lensBuffer);
 try{renderTrailView()}finally{renderer.setRenderTarget(null)}
 renderer.render(lensWorld,lensCam)
}


// 僅在主畫面設定天候。騎乘中保留天候讀值與獨立車燈控制。
function weatherLabel(id){return ['sun','rain','mud','night'][id]}
function profileCard(c,id){
 let g=c.getContext('2d'),night=id===3,rain=id===1,mud=id===2;
 let seed=65071;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function polygon(vertices,col){g.fillStyle=col;g.beginPath();for(let a of vertices)g.lineTo(...a);g.closePath();g.fill()}
 function line(x,y,u,v,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function fill(x,y,a,b,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill()}
 const gradient=g.createLinearGradient(0,0,0,146);gradient.addColorStop(0,['#71bacd','#455e6b','#799c9e','#101d36'][id]);gradient.addColorStop(1,['#ffe4a5','#adbdc2','#f3d49d','#294967'][id]);g.fillStyle=gradient;g.fillRect(0,0,432,172);
 if(night)for(let j=0;j<55;j++)fill(rand()*432,rand()*78,1,1,'#b2c9e2');
 if(!rain){fill(314,41,night?18:26,night?18:26,night?'#e9fbf2':'#fff6cc');if(night)fill(305,35,18,18,'#152741')}
 for(let row=0;row<3;row++){
  let poly=[[0,147]];
  for(let i=0;i<=24;i++)poly.push([i*18,67+row*19+sin(i*.65+row*2)*16+rand()*14]);
  polygon([...poly,[432,147]],night?['#354861','#283947','#1a2e36'][row]:rain?['#778f9c','#516977','#324951'][row]:['#97ac8b','#67845e','#365743'][row])
 }
 g.fillStyle=night?'#101b20':rain?'#233c38':'#405333';g.fillRect(0,114,432,58);
 let sides=[];
 for(let n=0;n<2;n++){
  let poly=[];
  for(let j=0;j<=33;j++){
   let x=j/33;poly.push([224+25*sin(5*x)+(2*n-1)*(5+114*x*x),107+66*x])
  }
  sides.push(poly)
 }
 polygon([...sides[0],...sides[1].reverse()],night?'#776142':rain?'#766250':mud?'#704428':'#c07c45');
 for(let side of [-1,1])for(let k=0;k<11;k++){
  let d=rand(),x=216+side*(64+180*d),y=107+68*d,h=34+rand()*65+d*53;
  line(x,y,x+7,y-h,'#302c25',3+8*d);
  let r=23+29*d;
  polygon([[x-r,y-h+2],[x-r*.56,y-h-r*.74],[x+7,y-h-r],[x+r,y-h-.62*r],[x+r*.81,y-h+.32*r],[x-4,y-h+.51*r]],night?'#101e26':rain?'#1b3539':pickTone(k));
 }
 function pickTone(k){return ['#2b4638','#325435','#637735'][k%3]}
 if(rain||mud){
  fill(209,151,51,7,rain?'#93aaae':'#c0905c');fill(237,133,24,3,'#b5b5a2');line(185,150,214,150,'#ecf2d999',2)
 }
 if(rain)for(let i=0;i<110;i++){let x=rand()*438,y=rand()*170;line(x,y,x-7,y+19,'#d3f3ff55',1.7)}
 if(night){
  let light=g.createLinearGradient(0,117,0,172);light.addColorStop(0,'#fcd78300');light.addColorStop(1,'#ffd78acf');
  polygon([[101,110],[340,119],[258,172],[129,172]],light)
 }
}
function weatherPanel(){
 if(mode!=='plan')return;
 let id=wx.id,levels=setupRain.slice(),sunset=wx.sunset;
 let body='<div id="weatherPanel"><div id="forecasts">'+climateNames.map((s,i)=>'<button data-sky="'+i+'"><canvas width="432" height="172"></canvas><span>'+icon(weatherLabel(i))+s+'<b>✓</b></span></button>').join('')+
  '</div><div id="weatherControls"><div id="dryLight" role="group" aria-label="晴天光線"><span>光線</span><button data-light="day">日間</button><button data-light="sunset">日落</button></div><div class="rangeRow"><label for="amount">雨量</label><input type="range" step="5" id="amount"><output id="rainValue" for="amount"></output></div>'+
  '<div id="wxStats"></div><p id="wxDesc"></p><small>出發後天氣與雨量固定。'+(touchRide?'發動後可點車燈圖示開關車燈。':'途中可按 L 開關車燈。')+'</small></div></div>';
 showBox('騎乘環境',body,'套用天候',()=>{
  if(mode!=='plan')return;
  let change=wx.id!==id||wx.rain!==levels[id]||wx.sunset!==(id===0&&sunset);
  if(change){
   setupRain[id]=levels[id];wx=climateFor(id===0&&sunset?4:id,levels[id]);beamOn=wx.night||wx.id===1;
   weatherUI();if(models[selected])benchMeter(models[selected]);lastChoice=-1
  }
  hideBox()
 });
 const amt=$('amount'),light=$('dryLight');
 for(const b of light.querySelectorAll('button'))b.onclick=()=>{sunset=b.dataset.light==='sunset';repaint()};
 bindTurnedScroll($('weatherControls'),e=>e.target!==amt);
 function repaint(){
  let sample=climateFor(id,levels[id]),r=sample.rain;
  for(let [i,btn]of Array.from($('forecasts').children).entries())btn.setAttribute('aria-pressed',i===id);
  light.hidden=id!==0;amt.parentElement.hidden=id===0;
  for(const b of light.querySelectorAll('button'))b.setAttribute('aria-pressed',sunset===(b.dataset.light==='sunset'));
  amt.disabled=id===0||id===2;amt.min=id===1?'10':'0';amt.max='100';amt.value=round(100*r);
  $('rainValue').textContent=round(100*r)+'%';
  $('wxStats').innerHTML='<span>紅土抓地 <b>'+round((1-.245*sample.film-.092*sample.mire*.74)*100)+'%</b></span><span>泥坑中心 <b>'+round(12.4+sample.level*16.9)+' cm</b></span><span>車轍加深 <b>'+round(sample.groove*1000)+' mm</b></span>';
  $('wxDesc').textContent=id===0&&sunset?'夕陽沿山稜斜照。抓地沿用晴天。':['路面乾爽，適合以穩定油門練習孤輪。','雨量越大，積水越深。濕滑的胎痕會拉扯車頭。','雨停後泥土仍然鬆軟，重複碾壓會加深車轍。','使用車燈循跡。可調整雨量，體驗雨夜林道。'][id]
 }
 Array.from($('forecasts').children).forEach((btn,i)=>{profileCard(btn.querySelector('canvas'),i);btn.onclick=()=>{id=i;repaint()}});
 amt.oninput=()=>{levels[id]=Number(amt.value)/100;repaint()};repaint()
}
function weatherText(w){
 return w.name+(w.rain?' '+round(100*w.rain)+'%':'')
}
function weatherUI(){
 $('weatherSelect').innerHTML=icon(weatherLabel(wx.id))+'<strong>騎乘環境</strong><span>'+weatherText(wx)+'</span>'+icon('down');
 $('weatherSelect').setAttribute('aria-label','騎乘環境，'+weatherText(wx));
 document.body.dataset.sky=wx.sunset?'sunset':weatherLabel(wx.id);
 syncLighting();
 $('weatherReadout').innerHTML=icon(weatherLabel(wx.id))+'<span>'+weatherText(wx)+'</span>'+icon('lock');
 $('weatherReadout').setAttribute('aria-label','本趟天氣固定為'+weatherText(wx));
 $('beam').setAttribute('aria-pressed',beamOn);$('beam').title=beamOn?'關閉車燈 (L)':'開啟車燈 (L)'
}
function modeHUD(){
 const tilt=round(p.lift/degree),near=p.lift/ceilingAngle();
 const practice=plan.lesson&&check===liftLesson;
 const landing=practice&&(p.overLog||p.lift>liftAngle&&!approachingPracticeLog());
 const status=p.backTime?'後翻':near>.79||landing?(touchRide?'收油、前傾':'收油 / W'):practice?'越過橫木':p.lift>.53?'穩住油門':'抬輪';
 hudHidden('tiltLab',!p.activeLift&&!p.backTime);
 if(!$('tiltLab').hidden){
  $('tiltLab').classList.toggle('danger',near>.79||p.backTime>0);
  hudText('wheelText',status);
  hudText('angle',tilt+'°');hudText('metreLift',p.runDist.toFixed(1)+' m');
  $('tiltNeedle').style.left=clamp(near)*100+'%'
 }
 const use=p.tireUse;
 const rear=round(100*p.rearShare),free=p.air||p.backTime>0||p.fall>0;
 $('axles').classList.toggle('idle',free);
 hudText('frontWeight',free?'前 —':'前 '+(100-rear)+'%');
 hudText('rearWeight',free?'後 —':'後 '+rear+'%');
 $('rearInk').style.transform='scaleX('+(free?.5:rear/100)+')';
 $('loadMeter').classList.toggle('limit',use>.88||p.rearSliding);
 $('loadInk').style.transform='scaleX('+round(use*100)/100+')';
 hudText('loadLabel',p.recovery?'救援中':p.fall?'倒車':p.air?'騰空':p.walk.active?'蹬退':
  p.rearSliding?'後輪滑移 '+round(100*p.spinLoss)+'%':abs(p.slip)>.113?'側滑 '+round(abs(p.slip)/degree)+'°':
  p.braking>.34&&p.v>.05?'煞車':'輪胎負荷');
 hudHidden('soilLab',!(wx.mire||p.depth>.01));
 if(!$('soilLab').hidden){
  hudText('soilLab',p.depth>.01?'涉水 '+round(p.depth*100)+' cm　抓地 '+round(p.traction*100)+'%':'沾泥 '+round(record.coat*100)+'%　抓地 '+round(p.traction*100)+'%')
 }
}
function lightToggle(){beamOn=!beamOn;weatherUI();tell(beamOn?'車燈開啟':'車燈關閉',.96)}
$('weatherSelect').onclick=weatherPanel;
$('beam').onclick=lightToggle;

weatherUI()
