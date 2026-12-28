// One surface model. The garage reflects soft boxes, the trail reflects the sky
// and tree line. Keep the wash, starter demo, wardrobe and globe materials separate.
const showroom=(()=>{
 const copies=new WeakMap();
 const crank={value:new T.Vector2()};
 const ridingCrank={value:new T.Vector2()};
 const roadCopies=new WeakMap(),peerCopies=new WeakMap();
 const common=`
 uniform sampler2D reliefPage;
 uniform float shopNight,shopCloud;
 varying vec3 localGrain;
 // A broad skylight, a narrow strip and a vertical reflector. The long edges
 // widen with roughness and pixel footprint rather than breaking into white dots.
 vec3 softBoxes(vec3 r,float rough){
  float haze=rough*rough;
  float feather=.024+.51*haze+min(.22,fwidth(r.y)*.52);
  float horizon=smoothstep(-.12-feather,.04+feather,r.y);
  float overhead=1.-smoothstep(.08,.16+feather,abs(r.y-.66+.14*r.x));
  float strip=1.-smoothstep(.009,.041+feather,abs(r.y-.19-.135*r.x));
  float side=1.-smoothstep(.036,.13+feather,abs(r.x+.71+.12*r.y));
  vec3 cool=mix(vec3(.57,.75,.98),vec3(.27,.39,.62),shopNight);
  vec3 warm=mix(vec3(1.,.88,.74),vec3(1.,.54,.26),duskMix);
  warm=mix(warm,vec3(.74,.85,1.),max(shopCloud,shopNight));
  vec3 env=mix(vec3(.16,.117,.089),cool*(.23+.45*max(r.y,0.)),horizon);
  env*=.57+.43*smoothstep(.0,.115+.17*haze,abs(r.y+.045));
  env+=((overhead*.89+strip*.93)*warm+cool*side*.78)*(1.-.88*haze);
  return env*(1.-.28*shopNight-.12*shopCloud);
 }
 float brushed(float line){
  float resolved=1.-smoothstep(.19,.54,fwidth(line));
  return resolved*sin(6.28318*line);
 }
 vec3 microNormal(vec3 n,vec2 slope,float amp){
  vec3 basis=abs(dot(n,viewMatrix[1].xyz))<.95?viewMatrix[1].xyz:viewMatrix[0].xyz;
  vec3 t=normalize(cross(basis,n));
  return normalize(n+amp*(t*slope.x+cross(n,t)*slope.y));
 }
 `;
 // Sculpt the reflected light on curved, merged Phong parts. Flat tank brackets,
 // hex heads and tread shoulders keep their hard outline.
 const metalVertex=`
  float part=floor(finishTag/32.);
  float processId=floor(studioTag/16.);
  float cavity=mod(finishTag,32.)*.011+mod(studioTag,16.)*.023;
  // roughness, reflected energy, relief, line density
  vec4 response=vec4(.42,.29,.035,0.);
  float high=max(color.r,max(color.g,color.b));
  float saturation=high-min(color.r,min(color.g,color.b));
  if(part==1.)response=vec4(.92,.016,.19,0.);
  if(part==2.)response=vec4(.37,.072,.042,0.);
  if(part==3.)response=vec4(.31,.28,.029,0.);
  if(part==4.)response=vec4(.36,.29,.05,580.);
  if(part==5.)response=vec4(.56,.152,.153,0.);
  if(part==6.&&saturation>.14)response=vec4(.264,.103,.027,0.);
  if(part==7.)response=vec4(.73,.038,.115,0.);
  if(processId==${machining.fastener}.)response=vec4(.235,.43,.014,0.);
  if(processId==${machining.cut}.)response=vec4(.34,.234,.039,665.);
  if(processId==${machining.seam}.)response=vec4(.45,.21,.085,260.);
  if(processId==${machining.fin}.)response=vec4(.59,.09,.09,0.);
  if(processId==${machining.header}.)response=high<.055?vec4(.59,.054,.095,0.):vec4(.29,.39,.035,450.);
  if(processId==${machining.can}.)response=high<.09?vec4(.55,.092,.074,0.):vec4(.33,.32,.049,510.);
  if(processId==${machining.tread}.)response=vec4(.84,.027,.145,0.);
  if(processId==${machining.link}.)response=vec4(.43,.19,.046,0.);
  if(processId==${machining.slider}.)response=vec4(.12,.68,.008,0.);
  if(processId==${machining.anodized}.)response=vec4(.245,.405,.026,510.);
  if(processId==${machining.cover}.)response=vec4(.426,.22,.073,0.);
  if(processId==${machining.spoke}.)response=vec4(.295,.37,.017,0.);
  if(processId==${machining.sprocket}.)response=vec4(.36,.27,.055,420.);
  if(processId==${machining.mould}.){
   response=vec4(mod(finishTag,32.)/31.,.064,.037,0.);
   cavity=0.;
  }
  shopOptics=response;
  shopCurve=vec4(transformedNormal,1.-min(.62,cavity));
  shopEdge=processId==${machining.tread}.||processId==${machining.fastener}.?0.:1.;
  if(processId==${machining.cover}.)shopEdge=2.;
  if(processId==${machining.header}.&&high>.075)shopEdge=3.;
 `;
 const metalNormal=`
  vec3 curved=shopCurve.xyz*inversesqrt(max(.00001,dot(shopCurve.xyz,shopCurve.xyz)));
  float fit=smoothstep(.68,.92,dot(normal,curved))*min(1.,shopEdge);
  normal=normalize(mix(normal,curved,fit));
  float ao=shopCurve.w;
  float rough=clamp(shopOptics.x+(grain.b-.52)*.19,.1,.98);
  float energy=shopOptics.y;
  float grooves=brushed((localGrain.z+.57*localGrain.y)*shopOptics.w);
  // 對準各車左右端蓋的中心，只有接近時才顯出細密同心車紋。
  vec2 hub=localGrain.yz-vec2(crankSize.x,.014);
  float rad=crankSize.y;
  if(localGrain.x<0.){hub+=vec2(-.009,.087);rad*=.79;}
  float lathe=brushed(length(hub)*377.);
  if(shopEdge>1.5&&shopEdge<2.5){
   vec2 arm=hub/max(.001,rad);
   float radius=length(arm);
   grooves=lathe;
   ao*=1.-.37*smoothstep(.795,.862,radius);
   energy+=.21*smoothstep(.85,.885,radius);
   diffuseColor.rgb*=.94+.165*arm.x-.085*arm.y+.09*grooves;
  }
  if(shopEdge>2.5){
   // The original section colours distinguish painted pipes and bare steel.
   float heat=(1.-smoothstep(-.30,.03,localGrain.z))*smoothstep(.375,.72,localGrain.y);
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.82,.71),heat);
   diffuseColor.rgb*=1.-vec3(.16,.12,.016)*smoothstep(.72,.94,heat);
  }
  normal=microNormal(normal,grain.rg*2.-1.+vec2(.37*grooves,0.),shopOptics.z);
  float metal=smoothstep(.115,.32,energy);
  float matte=smoothstep(.68,.88,rough);
  float speckle=(grain.b-.52)*(.045+.32*matte+.14*smoothstep(.4,.55,rough));
  diffuseColor.rgb*=(1.+speckle+.037*grooves)*ao*(1.-.52*metal);
  diffuseColor.rgb*=mix(1.,grain.a,.53);
 `;
 // Sky radiance follows the same sun, weather and colour space as the road.
 // Blur the canopy edge with roughness and suppress glints on sub-pixel spokes.
 const outdoors=`
 uniform float roadWet;
 vec3 trailLight(vec3 r,float rough){
  float width=.06+.34*rough+min(.18,fwidth(r.y)*.42);
  float tree=.22+.13*r.x-.085*r.z+.16*r.x*r.z;
  float openSky=smoothstep(tree-width,tree+width,r.y);
  vec3 canopy=mix(vec3(.105,.065,.035),vec3(.065,.121,.079),smoothstep(-.32,.18,r.y));
  vec3 skydome=skyRadiance(r,1.3+4.*rough);
  skydome=mix(skydome,vec3(.52,.64,.71),shopCloud*.64);
  vec3 light=mix(canopy,skydome,openSky);
  light+=vec3(.17,.21,.18)*(1.-smoothstep(.0,width,abs(r.y-tree)));
  return light*mix(vec3(1.),vec3(.095,.133,.21),shopNight);
 }
 `;
 function decorate(s,kind,base,route='',center=ridingCrank){
  const machine=kind==='machine',lamp=kind==='glass',print=kind==='graphic',seat=kind==='vinyl',tank=kind==='tank';
  const remote=route==='peer'||route==='packed';
  const vary=machine?'varying vec4 shopOptics,shopCurve;varying float shopEdge;\n':print||seat?'varying float border;\n':'';
  if(machine)s.uniforms.crankSize=route?center:crank;
  if(route){
   s.uniforms.skyImage=surfaceFinish.skyUniform();
   s.uniforms.roadWet=weatherUniform.wet
  }
  s.uniforms.reliefPage={value:surfaceFinish.paintPage()};
  s.uniforms.shopCloud=weatherUniform.storm;s.uniforms.shopNight=weatherUniform.night;
  if(print)s.uniforms.resin={value:C(base)};
  s.vertexShader='varying vec3 localGrain;\n'+vary+(machine?'attribute float finishTag,studioTag;\n':print?'attribute float panelEdge;\n':seat?'attribute float seamOffset;\n':'')+
   s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    localGrain=position${route==='packed'?'*(32767./12000.)':''};
    ${machine?metalVertex:print?'border=panelEdge;':seat?'border=seamOffset;':''}`);
  // weather.js inserts dirt before the optical layers. Opaque dirt dulls the
  // clear coat, including on a painted tank, without changing the wash pass.
  const body=`
   float ao=${print?'mix(.42,1.04,border)':tank?'mix(.67,1.,smoothstep(-.089,.016,localGrain.y))':seat?'mix(.61,1.,smoothstep(-.079,-.028,localGrain.y))':'1.'};
   float rough=${lamp?'.115':tank?'max(.23,roughnessFactor-.118)':'roughnessFactor'};
   float energy=${lamp?'.64':seat?'.028':tank?'.106':'.064'};
   ${print?`
    vec3 ink=abs(sampledDiffuseColor.rgb-resin);
    float decal=smoothstep(.03,.19,max(ink.r,max(ink.g,ink.b)));
    rough-=.103*decal;energy+=.038*decal;`:''}
   ${seat?`
    float stitch=(1.-smoothstep(.012,.044+fwidth(border),abs(border)))*max(0.,brushed(localGrain.z*106.));
    float wearArea=1.-smoothstep(.012,.14,length(vec2(localGrain.x,localGrain.z-.127)));
    rough-=wearArea*.081;
    diffuseColor.rgb*=1.+.29*stitch+.25*(grain.b-.5)-.115*wearArea;
   `:''}
   ${lamp?`normal=normalize(normal+vec3(localGrain.xy*1.7,0.));`:`
   rough=clamp(rough+.12*(grain.b-.52),.19,.92);
   roughnessFactor=rough;
   normal=microNormal(normal,grain.rg*2.-1.,${seat?'.087':tank?'.025':'.037'});
   diffuseColor.rgb*=ao*mix(1.,grain.a,.23);`}
  `;
  const haze=lamp||remote?'0.':'clamp(2.8*length(diffuseColor.rgb-cleanPaint)*min(1.,coat*6.),0.,1.)';
  s.fragmentShader=common+(route?surfaceFinish.skyCode+outdoors:'')+vary+(print?'uniform vec3 resin;\n':machine?'uniform vec2 crankSize;\n':'')+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 scaleUv=vec2(localGrain.x+.71*localGrain.z,localGrain.y-.53*localGrain.z);
    vec4 grain=texture2D(reliefPage,scaleUv*${seat?'9.2':'5.6'});
    float grime=${haze};
    ${machine?metalNormal:body}
    ${route?`
     float water=roadWet*(1.-grime);
     rough=mix(rough,max(.12,rough*.71),water);
     energy+=water*.043;
     diffuseColor.rgb*=1.-.116*water;
     ${machine||lamp?'':'roughnessFactor=rough;'}
    `:''}
    energy*=1.-.91*grime;`);
  if(machine)s.fragmentShader=s.fragmentShader.replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
   material.specularShininess=mix(184.,6.,rough);
   material.specularColor=vec3((.002+.059*energy)*ao);
  `);
  const boxes=`
   vec3 viewer=normalize(vViewPosition);
   vec3 reflected=inverseTransformDirection(reflect(-viewer,normal),viewMatrix);
   float edge=1.-clamp(dot(normal,viewer),0.,1.);
   float rim=edge*edge*edge*edge;
   vec3 lightBank=${route?'trailLight':'softBoxes'}(reflected,rough);
   vec3 tint=vec3(1.);
   ${machine?`
    float peak=max(vColor.r,max(vColor.g,vColor.b));
    tint=mix(tint,vColor.rgb/max(.025,peak),.61*metal);
    outgoingLight+=.003*matte*ao;
   `:''}
   outgoingLight+=tint*lightBank*(energy+rim*(1.-grime)*.28)*(1.-.76*rough)*ao;
   ${lamp?'diffuseColor.a=clamp(.24+.32*rim+.18*lightBank.r,0.,.82);':''}
  `;
  forestLight.shade(s,boxes)
 }
 const panels=new Set();
 function family(o,source){
  if(source===headGlass)return 'glass';
  if(source.isMeshStandardMaterial){
   if(source.map?.userData.art)return 'graphic';
   if(o.geometry.attributes.seamOffset)return 'vinyl';
   return o.name==='Tank'?'tank':'plastic'
  }
  return o.geometry.attributes.studioTag?'machine':null
 }
 function prepare(m,i){
  const spec=cylinderSpec[i];
  m.shopCrank=spec?new T.Vector2(spec[0]-.046,spec[4]):new T.Vector2(0,1);
  const list=m.studioParts=[];
  m.root.traverse(o=>{
   if(!o.isMesh)return;
   const source=o.material,art=source.map?.userData.art;
   // Saddle foam and moulded plastic can have vertex colours and baked tags too.
   // Their Standard lighting and seam UVs take precedence over merged metal.
   const kind=family(o,source);
   if(!kind)return;
   let paint=copies.get(source);
   if(!paint){
    paint=source.clone();
    paint.customProgramCacheKey=()=> 'showroom-'+kind;
    paint.onBeforeCompile=(s,r)=>{
     if(kind!=='glass')source.onBeforeCompile(s,r,true);
     decorate(s,kind,art?.[2])
    };
    copies.set(source,paint)
   }
   list.push({o,source,paint,kind})
  })
 }
 // Remote bikes have no local mud mask. Never read the local rider's coat,
 // mirrored dashboard, plate, or the on-demand zoom textures in these passes.
 function trailPaint(source,kind,peer=false){
  if(!kind)return source;
  const cache=peer?peerCopies:roadCopies;
  let paint=cache.get(source);
  if(!paint){
   paint=source.clone();
   paint.customProgramCacheKey=()=> (peer?'peer-':'ride-')+kind;
   paint.onBeforeCompile=(s,r)=>{
    if(!peer&&kind!=='glass')source.onBeforeCompile(s,r,true);
    decorate(s,kind,source.map?.userData.art?.[2],peer?'peer':'ride')
   };
   cache.set(source,paint)
  }
  return paint
 }
 function ride(m,active){
  if(m.trailFinish===active||!m.studioParts)return;
  m.trailFinish=active;
  if(active)ridingCrank.value.copy(m.shopCrank);
  for(const p of m.studioParts)p.o.material=active?trailPaint(p.source,p.kind):p.source
 }
 function packed(s,center){decorate(s,'machine',null,'packed',center)}
 function release(){
  for(const part of panels){
   part.paint.map.dispose();part.paint.map=part.source.map
  }
  panels.clear()
 }
 function sharpen(m){
  for(const part of m.studioParts){
   const art=part.source.map?.userData.art;
   if(art&&!panels.has(part)){
    part.paint.map=sideArt(...art,5/6);
    panels.add(part);
    break // one panel per idle frame, never during a swipe
   }
  }
 }
 function render(m,compileOnly=false){
  crank.value.copy(m.shopCrank);
  for(const part of m.studioParts)part.o.material=part.paint;
  try{if(compileOnly)renderer.compile(garage,studio);else renderer.render(garage,studio)}
  finally{for(const part of m.studioParts)part.o.material=part.source}
 }
 return {prepare,release,sharpen,render,ride,packed,trailPaint,family}
})();
