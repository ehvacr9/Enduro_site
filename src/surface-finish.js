// Static radiance panorama and two packed surface textures. No post-processing
// pass, scene copy, network request or screen-space AO buffer on the phone.
const surfaceFinish=(()=>{
 function image(data,w,h){
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.UnsignedByteType);
  tex.wrapS=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex
 }
 // A tile of grains and pores. Trace the local horizon in eight directions once,
 // baking occlusion beside tangent normal XY and perceptual roughness.
 function relief(seed,earth){
  const N=128,z=new Float32Array(N*N),data=new Uint8Array(N*N*4);
  function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const at=(x,y)=>z[(y&127)*N+(x&127)];
  for(let i=0;i<z.length;i++)z[i]=noise()*.38;
  for(let i=0;i<(earth?430:95);i++){
   const X=floor(noise()*N),Y=floor(noise()*N),r=1+floor(noise()*(earth?6:3)),h=(noise()-.42)*1.5;
   for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)z[((y+Y)&127)*N+((x+X)&127)]+=max(0,1-(x*x+y*y)/(r*r))*h
  }
  const dirs=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=(y*N+x)*4,h=at(x,y);
   const dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1),f=127/sqrt(1+dx*dx+dy*dy);
   let occ=0;
   for(const [a,b] of dirs){
    const s=max(0,at(x+a,y+b)-h,(at(x+3*a,y+3*b)-h)/3,(at(x+6*a,y+6*b)-h)/6);
    occ+=s/sqrt(s*s+a*a+b*b)
   }
   data[i]=round(128+dx*f);data[i+1]=round(128+dy*f);
   data[i+2]=255*clamp((earth?.83:.52)-.29*h+.15*noise(),.14,1);
   data[i+3]=255*clamp(1-occ*.21,.49,1)
  }
  const map=image(data,N,N);map.wrapT=T.RepeatWrapping;return map
 }
 // Lat-long linear sky, encoded as RGBM with a 12x radiance range. Use the
 // same horizon and sun for the background and glossy panel reflections.
 function panorama(){
  const w=512,h=256,bytes=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++){
   const phi=((j+.5)/h-.5)*PI,y=sin(phi),c=cos(phi),t=smooth(-.06,.68,y);
   for(let i=0;i<w;i++){
    const a=((i+.5)/w-.5)*2*PI,x=c*cos(a),z=c*sin(a);
    // The disk and reflected highlights follow the selected lighting direction.
    const clouds=smooth(.38,1.45,sin(18*y+3*sin(6*x))+sin(13*z+5*y)+.45*sin(47*x-24*z)+.2*cos(98*y+31*z))*smooth(.02,.26,y)*.35;
    const red=mix(1.03,.132,t)+clouds,green=mix(.88,.428,t)+.81*clouds,blue=mix(.61,.71,t)+.54*clouds;
    const m=Math.ceil(max(red,green,blue)*255/12),k=(j*w+i)*4;
    bytes[k]=round(255*255*red/(12*m));bytes[k+1]=round(255*255*green/(12*m));bytes[k+2]=round(255*255*blue/(12*m));bytes[k+3]=m
   }
  }
  return image(bytes,w,h)
 }
 let skyImage,rock,paint;
 const skyCode=`uniform sampler2D skyImage;
 vec3 skyRadiance(vec3 d, float blur){
  vec2 uv=vec2(atan(d.z,d.x)*.15915494,asin(clamp(d.y,-1.,1.))*.31830989)+.5;
  vec4 hdr=texture2D(skyImage,uv,blur);
  vec3 day=hdr.rgb*(hdr.a*12.);
  float s=max(0.,dot(d,forestSun)),a=s*s;a*=a;a*=a;a*=a;
  float halo=a*a;
  float disk=smoothstep(.99961-.00042*blur,.99978,s);
  if(duskMix>.5){
   float t=smoothstep(-.06,.68,d.y);
   float cloud=max(0.,day.r-mix(1.03,.132,t));
   day=mix(vec3(1.12,.434,.195),vec3(.115,.185,.37),t)
              +cloud*vec3(1.2,.55,.32)+vec3(.47,.135,.04)*a;
  }
  return day+sunColor*(.42*halo+(2.6*halo*halo+8.*disk)/(1.+blur*blur));
 }`;
 // Inline grade in display space. Offscreen linear mirrors keep the pre-grade colors.
 const grade='rgb=mix(rgb,(rgb-.5)*1.069+.503,.68);rgb+=vec3(.009,.002,-.008)*(2.*rgb.g-1.);';

 // Three compiles a different output transfer function for each render target.
 // This constant folds to false for the identity (linear intermediate) transfer.
 T.ShaderChunk.colorspace_fragment+='\nif(linearToOutputTexel(vec4(.18)).r>.3){vec3 rgb=gl_FragColor.rgb;'+grade+'gl_FragColor.rgb=rgb;}\n';
 function skyUniform(){return {value:skyImage??=panorama()}}
 // Leaf transmission is vertex-lit. Wood and exposed rock use one detail
 // sample in the near field, sharing the soil page and existing batch.
 function grove(s,stone=false){
  s.uniforms.barkPage={value:rock??=relief(89,true)};
  s.vertexShader=forestLight.code+'varying vec2 backLeaf;varying vec2 barkUV;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec3 grovePoint=(modelMatrix*vec4(transformed,1.)).xyz;
   barkUV=${stone?'grovePoint.xz*1.32+grovePoint.y*vec2(.47,-.89)':'vec2(grovePoint.x-.71*grovePoint.z,grovePoint.y)*vec2(2.7,.63)'};
   float green=${stone?'0.':'smoothstep(.003,.049,color.g-color.r*.84)'};
   float forward=max(0.,dot(normalize(grovePoint-cameraPosition),forestSun));
   backLeaf=vec2(green,green*forward*forward*forward);`);
  s.fragmentShader='uniform sampler2D barkPage;varying vec2 backLeaf;varying vec2 barkUV;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float localDetail=(1.-backLeaf.x)*(1.-smoothstep(56.,475.,dot(vViewPosition,vViewPosition)));
   #if __VERSION__ >= 300
    vec2 slopeX=dFdx(barkUV),slopeY=dFdy(barkUV);
   #else
    vec4 detail=texture2D(barkPage,barkUV);
   #endif
   if(localDetail>.01){
    #if __VERSION__ >= 300
     vec4 detail=textureGrad(barkPage,barkUV,slopeX,slopeY);
    #endif
    normal=normalize(normal+(viewMatrix[0].xyz*(detail.x-.5)+viewMatrix[2].xyz*(detail.y-.5))*localDetail*.78);
    diffuseColor.rgb*=mix(1.,detail.a*(1.18-detail.b*.32),localDetail);
   }`);
  forestLight.shade(s,`outgoingLight+=diffuseColor.rgb*sunColor*(backLeaf.x*.045+backLeaf.y*.83)*vec3(1.32,1.03,.48);`)
 }
 function apply(s,earth=false){
  s.uniforms.detailPage={value:earth?(rock??=relief(89,true)):(paint??=relief(229,false))};
  if(!earth){
   s.uniforms.skyImage=skyUniform();
   s.uniforms.lightNight=weatherUniform.night;s.uniforms.lightStorm=weatherUniform.storm;
   s.vertexShader='attribute float finishTag;varying vec3 surface;varying vec2 panelUv;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    panelUv=vec2(position.x+.51*position.z,position.y-.74*position.z)*6.;
    float kind=floor(finishTag/32.);
    // specular response, roughness, baked frame/hub occlusion
    vec2 spec=kind<.5?vec2(.9,.48):kind<1.5?vec2(.24,.94):
     kind<2.5?vec2(1.28,.35):kind<3.5?vec2(2.8,.16):kind<4.5?vec2(2.15,.27):
     kind<5.5?vec2(.95,.65):kind<6.5?vec2(1.92,.42):vec2(.52,.71);
    surface=vec3(spec,1.-mod(finishTag,32.)*.011);`)
  }
  s.fragmentShader='uniform sampler2D detailPage;\n'+(earth?'':skyCode+'varying vec3 surface;varying vec2 panelUv;uniform float lightNight,lightStorm;\n')+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec4 page=texture2D(detailPage,${earth?'land.xz*.98':'panelUv'});
    vec2 xy=page.rg*2.-1.;
    float grain=page.b;
    ${earth?`vec4 coarse=texture2D(detailPage,land.zx*.211+vec2(.39,.08));
    xy+=.35*(coarse.gr-.5);
    float moss=smoothstep(.67,.99,coarse.b)*canopyShade*smoothstep(.006,.072,diffuseColor.g-diffuseColor.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.082,.109,.029),moss*.29);
    diffuseColor.rgb*=.88+.22*coarse.a;
    grain=mix(grain,coarse.b,.23);`:`grain=clamp(surface.y+(page.b-.56)*.29,.08,.99);
    diffuseColor.rgb*=surface.z;`}
    vec3 axis=abs(dot(normal,viewMatrix[1].xyz))<.97?viewMatrix[1].xyz:viewMatrix[0].xyz;
    vec3 u=normalize(cross(axis,normal));
    normal=normalize(normal+(u*xy.x+cross(normal,u)*xy.y)*${earth?'.43':'(.019+.132*grain)'});
    diffuseColor.rgb*=mix(1.,page.a,${earth?'.82':'.38'});`);
  if(earth){
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float nDotH=max(0.,dot(normal,normalize((viewMatrix*vec4(forestSun,0.)).xyz+normalize(vViewPosition))));
    float rut=smoothstep(.012,.154,diffuseColor.r-diffuseColor.g);
    float rough=grain*(1.-wet*(.35+.34*rut));
    outgoingLight+=sunColor*(.061+.115*wet)*pow(nDotH,8.+32.*(1.-rough))*(1.-rough)*(1.-night);
    #include <opaque_fragment>`)
  }else{
   s.fragmentShader=s.fragmentShader.replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
     material.specularShininess=mix(151.,8.,grain);
     material.specularColor=vec3(.018*surface.x*surface.z);`)
    .replace('#include <opaque_fragment>',`
     vec3 eyeDir=normalize(vViewPosition);
     vec3 ray=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
     float fresnel=pow(1.-clamp(dot(eyeDir,normal),0.,1.),3.);
     vec3 env=min(skyRadiance(ray,grain*3.),vec3(3.));
     env=mix(vec3(.101,.066,.042),env,smoothstep(-.21,.18,ray.y));
     outgoingLight+=env*surface.x*surface.z*(.017+.082*fresnel)*(1.-.68*grain)*(1.-.88*lightNight-.1*lightStorm);
     #include <opaque_fragment>`)
  }
  forestLight.shade(s)
 }
 return {apply,skyUniform,skyCode,grove,paintPage:()=>paint??=relief(229,false)}
})();
solid.onBeforeCompile=s=>surfaceFinish.apply(s);
