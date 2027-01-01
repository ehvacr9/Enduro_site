// Local control texture in metres. R = exposed soil, G = worn wheel lines,
// B = static contact visibility, A = signed slope of the rut wall.
function hillSoilMask(contacts){
 const w=576,h=704,data=new Uint8Array(w*h*4);
 for(let j=0;j<320;j++)for(let i=0;i<w;i++){
  const x=26+(i+.5)/8,z=32+(j+.5)/8,k=(i+j*w)*4;
  const {s,d,dist}=nearest(x,z,true);
  const r=d-rutOffset(s),groove=abs(r)-gauge(s);
  const opening=roadID(s)===0?patchZone(s,marks[116]+1,marks[117]-2,3):0;
  const half=width(s)*(.92+.07*sin(s*1.49))+.65*opening;
  const exposed=1-smooth(half-.48,half+.82,dist);
  const worn=exposed*(1-smooth(.04,.35,abs(groove)));
  data[k]=round(255*exposed);data[k+1]=round(worn*255);
  data[k+2]=round(255-44*worn);
  data[k+3]=round(127+116*exposed*Math.sign(r)*Math.sign(groove)*smooth(0,.14,abs(groove))*(1-smooth(.14,.4,abs(groove))))
 }
 // Second rectangle in the same atlas. Compacted, pale earth in the centre,
 // two soft wheel tracks and irregular banks of leaf mulch along the shoulders.
 for(let j=320;j<h;j++)for(let i=0;i<320;i++){
  const x=(i+.5)/8-16,z=(j-319.5)/8-15,k=(i+j*w)*4;
  const d=x+.224*min(z,9)-smooth(7,24,z)*4.5;
  const edge=abs(d)+.41*sin(2.8*x+z)+.36*sin(z*1.4-x*2.2);
  const open=1-smooth(2.8,5.75,edge+smooth(16,24,z)*2.19);
  const tread=abs(abs(d+.24*sin(.35*z))-.78);
  const worn=(1-smooth(.034,.22,tread))*(1-smooth(11,19,z));
  data[k]=round(255*open);data[k+1]=round(255*worn);
  data[k+2]=round(245-53*worn);data[k+3]=127
 }
 for(const [x,z,r,occlusion] of contacts){
  const lot=x<25&&z<33;
  const u=(x+(lot?16:-26))*8-.5,v=(z+(lot?55:-32))*8-.5,radius=max(1,r*8);
  for(let j=max(lot?320:0,floor(v-radius));j<min(v+radius,lot?h:320);j++)
   for(let i=max(0,floor(u-radius));i<min(u+radius,w);i++){
    const shadow=1-smooth(0,1,((u-i)**2+(v-j)**2)/(radius*radius));
    const k=(j*w+i)*4+2;
    data[k]=max(78,data[k]*(1-shadow*occlusion))
   }
 }
 const tex=new T.DataTexture(data,w,h);
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
 return tex
}
// Bake sky visibility and two orthographic canopy projections once. Each crown
// projects an ellipsoid onto the same horizontal datum as the receiving pixels.
// Keeping the projections independent of the view also works in the mirrors.
function hillLightField(crowns){
 const data=new Uint8Array(512*768*4);
 data.fill(255);
 // Independent height references keep the long dusk projection on the same
 // ground plane as the trees in each clearing. One sampler, including mirrors.
 function bakeField(ox,oz,n,offset,lot){
 const scale=4,oy=getHeight(ox,oz);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const y=getHeight(ox+(i+.5-n/2)/scale,oz+(j+.5-n/2)/scale);
  data[4*((j+offset)*512+i)+3]=clamp(round(128+(y-oy)*6),0,255)
 }
 const rays=[[0,0],...[forestLight.day,forestLight.dusk].map(v=>[v.x/v.y,v.z/v.y])];
 for(const [[x,y,z],w,h,d] of crowns){
  if(lot!==(x<25&&z<33))continue;
  for(let ch=0;ch<3;ch++){
   const [dx,dz]=rays[ch],broad=ch===0?1.45:1;
   const u=n/2-.5+(x-ox-dx*(y-oy))*scale,v=n/2-.5+(z-oz-dz*(y-oy))*scale;
   const a=(w*broad)**2+(dx*h)**2,c=(d*broad)**2+(dz*h)**2,b=dx*dz*h*h;
   const rx=scale*sqrt(a),rz=scale*sqrt(c),norm=1/((a*c-b*b)*scale*scale);
   for(let j=max(0,floor(v-rz));j<min(v+rz,n);j++)for(let i=max(0,floor(u-rx));i<min(u+rx,n);i++){
    const p=i-u,q=j-v,r=(p*p*c-2*b*p*q+q*q*a)*norm;
    if(r>=1)continue;
    const k=4*((j+offset)*512+i)+ch;
    data[k]=round(data[k]*(1-(ch===0?.32:.59)*(1-smooth(.04,1,r))))
   }
  }
 }
 return oy
 }
 const tex=new T.DataTexture(data,512,768);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 tex.userData.datum=bakeField(62,52,512,0,false);
 tex.userData.lotDatum=bakeField(1,8,256,512,true);
 return tex
}
function hillLightShader(s,maps,spray=false){
 Object.assign(s.uniforms,{
  hillCover:{value:maps.canopy},hillDatum:{value:maps.canopy.userData.datum},
  lotDatum:{value:maps.canopy.userData.lotDatum},
  hillLeaves:{value:maps.spray},hillClock:ripple,hillCloud:weatherUniform.storm,hillNight:weatherUniform.night
 });
 // Both leaf layers move in world space. Explicit filtering prevents undersampled
 // cutouts from shimmering as the player looks up the slope.
 const fieldCode=`
 uniform sampler2D hillCover,hillLeaves;
 uniform float hillDatum,lotDatum,hillClock,hillCloud,hillNight;
 float clearing(vec3 p){return float(p.x<25. && p.z<33.);}
 vec2 canopyUV(vec2 local,float lot){
  float size=512.-256.*lot;
  vec2 uv=clamp(local*4.+size*.5,vec2(.5),vec2(size-.5));
  return (uv+vec2(0.,512.*lot))/vec2(512.,768.);
 }
 float trunkHeight(vec3 p){
  float lot=clearing(p);
  vec2 uv=canopyUV(p.xz-mix(vec2(62.,52.),vec2(1.,8.),lot),lot);
  return p.y-mix(hillDatum,lotDatum,lot)-(texture2D(hillCover,uv).a*255.-128.)/6.;
 }
 vec3 leafTint(vec3 point,float depth,float leaf){
  float lot=clearing(point),datum=mix(hillDatum,lotDatum,lot);
  vec2 xy=point.xz-mix(vec2(62.,52.),vec2(1.,8.),lot);
  vec4 field=texture2D(hillCover,canopyUV(xy,lot));
  float height=point.y-datum-(field.a*255.-128.)/6.;
  vec2 plane=xy-(point.y-datum)*forestSun.xz/max(forestSun.y,.2);
  vec4 coverage=texture2D(hillCover,canopyUV(plane,lot));
  float gap=mix(coverage.g,coverage.b,duskMix);
  float top=smoothstep(2.7,9.,height);
  float sky=mix(field.r,1.,top);
  float daylight=(1.-hillNight)*(1.-.9*hillCloud);
  vec2 breeze=vec2(sin(hillClock*.72+plane.x),cos(hillClock*.49+plane.y))*.007;
  vec2 uv=plane*.148+.044*sin(plane.yx*1.31)+breeze;
  float lod=3.45+smoothstep(3.,22.,depth)*2.;
  float branch=textureLod(hillLeaves,fract(uv),lod).a;
  float chips=textureLod(hillLeaves,fract(mat2(.57,-1.35,1.35,.57)*uv+.27-breeze),lod+.44).a;
  float holes=smoothstep(.32,.96,gap*.77+.46-(branch+chips)*.61+top*.33);
  float lit=daylight*holes;
  vec3 shade=mix(vec3(.39,.53,.69),vec3(.79,.89,1.04),sqrt(sky));
  shade=mix(shade,vec3(.87,.94,1.),max(hillCloud*.6,hillNight));
  vec3 gold=mix(vec3(1.55,1.36,1.07),vec3(1.94,1.35,.92),duskMix);
  vec3 light=mix(shade,gold,lit);
  float bounce=smoothstep(-.16,.78,height);
  light*=mix(.69+.31*bounce,1.,1.-leaf);
  return light;
 }`;
 // Branch sprays overlap deeply in the skyline. Interpolate illumination there,
 // retaining per-pixel detail for the near bark, ferns, broad leaves and earth.
 if(spray)s.vertexShader=forestLight.code+fieldCode+'\nvarying vec3 sprayTint;\n'+
  s.vertexShader.replace('#include <project_vertex>','sprayTint=leafTint(hillWorld,length(cameraPosition-hillWorld),1.);\n#include <project_vertex>');
 const header=spray?'uniform float hillCloud,hillNight; varying vec3 sprayTint;':fieldCode;
 s.fragmentShader=s.fragmentShader.replace('void main() {',header+`
 vec3 woodland(vec3 point,vec3 light,float depth,float leaf){
  light*=${spray?'sprayTint':'leafTint(point,depth,leaf)'};
  // Shaded ridges pick up blue skylight. Keep damp air local to the grove.
  float air=(1.-exp(-.00072*depth*depth))*(1.-hillNight);
  vec3 veil=mix(vec3(.164,.253,.29),vec3(.49,.264,.146),duskMix);
  return mix(light,veil,air*(.47+.23*hillCloud));
 }
 void main() {`)
}
function hillSoilShader(s,maps){
 for(const name of ['soil','soilNR','floor','floorNR','cut'])s.uniforms['hill_'+name]={value:maps[name]};
 s.uniforms.skyImage=surfaceFinish.skyUniform();
 hillLightShader(s,maps);
 // Keep the common ground material, packed tiles, wet deformations and shadow pass.
 // Gradients are computed before the boundary branch so adjacent pixels share mip levels.
 s.fragmentShader='uniform sampler2D hill_soil,hill_soilNR,hill_floor,hill_floorNR,hill_cut;\n'+s.fragmentShader
 .replace('void main() {',surfaceFinish.skyCode+'\nvoid main() {')
 .replace('#include <lights_lambert_fragment>',`
   vec2 hillPoint=(land.xz-vec2(62.,52.))/vec2(36.,20.);
   vec2 yard=abs(land.xz-vec2(2.,8.))/vec2(15.,21.);
   float lotAmount=1.-smoothstep(.61,1.,max(yard.x,yard.y));
   float hillAmount=max(lotAmount,1.-smoothstep(.61,1.,dot(hillPoint,hillPoint)))*(1.-smoothstep(32.,56.,length(vViewPosition)));
   vec2 hillDx=dFdx(land.xz),hillDy=dFdy(land.xz);
   float hillGloss=0.;
   #if __VERSION__ >= 300
   if(hillAmount>.001){
    vec2 field=vec2(72.,88.);
    vec2 mask=(land.xz+(lotAmount>0.?vec2(16.,55.):-vec2(26.,32.)))/field;
    vec4 control=textureGrad(hill_cut,mask,hillDx/field,hillDy/field);
    vec2 uv=land.xz*.36+vec2(.031,-.019)*land.y;
    vec2 leaves=land.zx*.43+vec2(.18,.49);
    vec3 clay=textureGrad(hill_soil,uv,hillDx*.36,hillDy*.36).rgb;
    vec3 humus=textureGrad(hill_floor,leaves,hillDx.yx*.43,hillDy.yx*.43).rgb;
    vec3 grit=textureGrad(hill_soilNR,uv,hillDx*.36,hillDy*.36).rgb;
    vec3 mulch=textureGrad(hill_floorNR,leaves,hillDx.yx*.43,hillDy.yx*.43).rgb;
    float edge=smoothstep(.15,.88,control.r+(grit.b-mulch.b)*.29+(humus.r-humus.b)*.6);
    vec3 clayTone=clay*vec3(1.17,.95,.78)*(.92+.47*control.g);
    if(lotAmount>0.)clayTone=mix(clay*vec3(1.02,1.08,1.16),diffuseColor.rgb,.35);
    vec3 base=mix(humus*vec3(.93,.85,.66),clayTone,edge);
    vec3 bed=(base*.87+diffuseColor.rgb*.19)*control.b;
    diffuseColor.rgb=mix(diffuseColor.rgb,bed,hillAmount);
    vec3 packedNR=mix(mulch,grit,edge);
    vec2 dust=(packedNR.rg*2.-1.)*vec2(.76,-.76);
    dust.y+=(control.a-.498)*.49;
    normal=normalize(normal+(viewMatrix[0].xyz*dust.x+viewMatrix[2].xyz*dust.y)*hillAmount);
    grain=mix(grain,max(.12,packedNR.b-.34*wet*control.g),hillAmount);
    hillGloss=hillAmount*wet*control.b*(.11+.89*control.g)*(1.-.76*grain);
   }
   #endif
   #include <lights_lambert_fragment>`)
 .replace('/* hill canopy */','canopyMix=1.-hillAmount;')
 .replace('#include <opaque_fragment>',`
   if(hillAmount>.001)outgoingLight=mix(outgoingLight,woodland(land,outgoingLight,length(vViewPosition),0.),hillAmount);
   if(hillGloss>.001){
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    vec3 reflection=mix(vec3(.046,.06,.031),min(skyRadiance(ray,2.+grain*2.),vec3(1.45)),smoothstep(.04,.86,ray.y));
    outgoingLight+=reflection*hillGloss*(.094+.68*fresnel)*(1.-night*.91);
   }
   #include <opaque_fragment>`)
}
