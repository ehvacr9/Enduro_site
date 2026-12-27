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
    const sun=max(0,(x*.47+y*.31-z*.89)/1.05314),glow=9.2*pow(sun,1880)+.57*pow(sun,24);
    const clouds=smooth(.38,1.45,sin(18*y+3*sin(6*x))+sin(13*z+5*y)+.45*sin(47*x-24*z)+.2*cos(98*y+31*z))*smooth(.02,.26,y)*.35;
    const red=mix(1.03,.132,t)+glow+clouds,green=mix(.88,.428,t)+.84*glow+.81*clouds,blue=mix(.61,.71,t)+.62*glow+.54*clouds;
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
  return hdr.rgb*(hdr.a*12.);
 }`;
 // Inline grade in display space. Offscreen linear mirrors keep the pre-grade colors.
 const grade='rgb=mix(rgb,(rgb-.5)*1.069+.503,.68);rgb+=vec3(.009,.002,-.008)*(2.*rgb.g-1.);';
 const gradeCode='vec3 enduroGrade(vec3 rgb){'+grade+'return clamp(rgb,0.,1.);}';
 // Three compiles a different output transfer function for each render target.
 // This constant folds to false for the identity (linear intermediate) transfer.
 T.ShaderChunk.colorspace_fragment+='\nif(linearToOutputTexel(vec4(.18)).r>.3){vec3 rgb=gl_FragColor.rgb;'+grade+'gl_FragColor.rgb=rgb;}\n';
 function skyUniform(){return {value:skyImage??=panorama()}}
 function apply(s,earth=false){
  s.uniforms.detailPage={value:earth?(rock??=relief(89,true)):(paint??=relief(229,false))};
  if(!earth){
   s.uniforms.skyImage=skyUniform();
   s.uniforms.lightNight=weatherUniform.night;s.uniforms.lightStorm=weatherUniform.storm;
   s.vertexShader='varying vec2 panelUv;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    panelUv=vec2(position.x+.51*position.z,position.y-.74*position.z)*6.;`)
  }
  s.fragmentShader='uniform sampler2D detailPage;\n'+(earth?'':skyCode+'varying vec2 panelUv;uniform float lightNight,lightStorm;\n')+s.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec4 page=texture2D(detailPage,${earth?'land.xz*.98':'panelUv'});
    vec2 xy=page.rg*2.-1.;
    float grain=page.b;
    vec3 axis=abs(dot(normal,viewMatrix[1].xyz))<.97?viewMatrix[1].xyz:viewMatrix[0].xyz;
    vec3 u=normalize(cross(axis,normal));
    normal=normalize(normal+(u*xy.x+cross(normal,u)*xy.y)*${earth?'.39':'.13'});
    diffuseColor.rgb*=mix(1.,page.a,${earth?'.82':'.38'});`);
  if(earth){
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float nDotH=max(0.,dot(normal,normalize(vec3(.41,.76,.51)+normalize(vViewPosition))));
    float rough=mix(grain,grain*.46,wet);
    outgoingLight+=vec3(.081,.086,.088)*pow(nDotH,8.+32.*(1.-rough))*(1.-rough)*(1.-night);
    #include <opaque_fragment>`)
  }else{
   s.fragmentShader=s.fragmentShader.replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
     material.specularShininess*=1.47-.97*grain;`)
    .replace('#include <opaque_fragment>',`
     vec3 eyeDir=normalize(vViewPosition);
     vec3 ray=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
     float fresnel=pow(1.-clamp(dot(eyeDir,normal),0.,1.),3.);
     vec3 env=min(skyRadiance(ray,grain*3.),vec3(3.));
     outgoingLight+=env*(.009+.036*fresnel)*(1.-.68*grain)*smoothstep(-.2,.24,ray.y)*(1.-.88*lightNight-.1*lightStorm);
     #include <opaque_fragment>`)
  }
 }
 return {apply,skyUniform,skyCode,gradeCode}
})();
solid.onBeforeCompile=s=>surfaceFinish.apply(s);
