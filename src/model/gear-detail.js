// 服裝上的立體熱壓片、護殼與扣座。共用有兩層斜邊的截面，隨肢段一起合批。
const armorBlank=(()=>{
 const p=[],idx=[];
 for(const [scale,z] of [[.87,-.5],[1,-.26],[1,.26],[.87,.5]]){
  for(const [x,y] of [[-.33,-.5],[.33,-.5],[.5,-.31],[.5,.31],[.33,.5],[-.33,.5],[-.5,.31],[-.5,-.31]]){
   p.push(x*scale,y*scale,z)
  }
 }
 for(let i=0;i<24;i++){
  const j=i%8===7?i-7:i+1;
  idx.push(i,j,i+8,j,j+8,i+8)
 }
 for(let i=1;i<7;i++)idx.push(0,i+1,i,24,24+i,25+i);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
 return g
})();
function shield(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const o=mesh(p,armorBlank,c,x,y,z);
 o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);return o
}
function kitTone(paint,shade,detail){
 const m=paint.clone();
 m.userData.dye={zone:paint.userData.dye.zone,shade,detail};
 return m
}
// 四位元組共用一個屬性。首位元組為材質與圖樣，後三個是兩種印色的 RGB444。
function markGear(g,piece,id,goggles){
 const tag=new Uint8Array(4*g.attributes.position.count);
 const fabric=piece==='upper'||piece==='sleeve'||piece==='thigh';
 if(fabric)for(let i=0;i<tag.length;i+=4)tag[i]=1;
 for(const region of g.userData.dyes||[]){
  const [dye,a,b]=region,{zone}=dye;
  const finish=fabric?1:zone===2?4:zone===3?3:zone===8?5:zone===4||zone===6||zone===10?2:0;
  if(!fabric&&finish)for(let i=a*4;i<b*4;i+=4)tag[i]=finish;
  // 只印在帽殼、鏡帶和主布面。讓鏡片、硬件、縫邊與第三色壓條保有原材質。
  if(!dye.detail&&!dye.shade&&[0,3,4,6,10].includes(zone)){
   region[0]={...dye,model:zone===3?goggles:id}
  }
 }
 g.setAttribute('kitMaterial',new T.BufferAttribute(tag,4));
 return g
}
// 19 台車各自保有可改色的頂點及 GPU 生命週期。不可變的形狀只留一份 CPU 陣列。
function copyGear(source){
 const g=new T.BufferGeometry();
 const view=a=>new T.BufferAttribute(a.array,a.itemSize,a.normalized);
 for(const [name,a] of Object.entries(source.attributes)){
  g.setAttribute(name,name==='color'||name==='kitMaterial'?a.clone():view(a))
 }
 if(source.index)g.setIndex(view(source.index));
 g.userData={...source.userData};
 return g
}
const kitFinish=solid.clone();
kitFinish.onBeforeCompile=kitShader;
function kitShader(shader){
 const common='varying vec4 kitLocal; varying vec3 lensNormal; varying vec4 kitInk;\n';
 shader.vertexShader=common+'attribute vec4 kitMaterial;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  kitLocal=vec4(position,mod(kitMaterial.x,8.));
  kitInk=vec4(kitMaterial.yzw,floor(kitMaterial.x/8.));
  lensNormal=vec3(0.);
  if(kitLocal.w==4.){
   // 由未擺動的橢圓鏡面求連續法線，抵消建模時帽殼的 0.21 弧度安裝角。
   vec2 yz=mat2(.97803,-.20846,.20846,.97803)*position.yz;
   vec3 curved=vec3(position.x*1.496,yz.x*.68,yz.y);
   curved.yz=mat2(.97803,.20846,-.20846,.97803)*curved.yz;
   lensNormal=normalMatrix*curved;
  }`);
 shader.fragmentShader=common+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  // 關節局部座標讓布紋跟著騎士。每個織孔小於約兩個像素時平滑移除。
  float finishId=kitLocal.w;
  vec3 cloth=kitLocal.xyz;
  if(finishId<1.5)cloth.y*=.345;
  // 以關節局部座標畫分色，車庫、縮圖、騎乘共用。小於像素的圖樣隨距離淡出。
  if(kitInk.w>.5){
   vec3 ink=floor(kitInk.rgb/16.)/15.;
   vec3 trim=mod(kitInk.rgb,16.)/15.;
   ink*=ink;
   trim*=trim;
   float motif=kitInk.w;
   vec2 uv=vec2(abs(cloth.x)+.81*cloth.z,cloth.y-.28*cloth.z);
   uv*=finishId>2.5?29.:finishId>1.5?15.:finishId>.5?11.:8.;
   float width=clamp(max(fwidth(uv.x),fwidth(uv.y)),.003,.19);
   float fade=1.-smoothstep(.12,.46,max(fwidth(uv.x),fwidth(uv.y)));
   float line=uv.y-.47*uv.x;
   float pattern=0.,edge=0.;
   if(motif<1.5){
    // 交錯蜂巢與帽頂斜帶
    vec2 cell=uv*2.3,stepSize=vec2(1.,1.73205);
    vec2 a=mod(cell,stepSize)-.5*stepSize,b=mod(cell+.5*stepSize,stepSize)-.5*stepSize;
    vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
    float rim=max(h.x,dot(h,vec2(.5,.866)));
    pattern=smoothstep(.415-width,.45+width,rim);
    edge=1.-smoothstep(.055,.09+width,abs(fract(line)-.38));
   }else if(motif<3.5||motif>7.5){
    // 折面、競速條、雙色飄帶
    if(motif<2.5)line+=.62*abs(fract(uv.x*.83+uv.y*.22)-.5);
    if(motif>8.5)line+=.22*sin(uv.x*3.+2.*uv.y);
    float band=abs(fract(line)-.5);
    pattern=1.-smoothstep(.14-width,.14+width,band);
    edge=1.-smoothstep(.024,.05+width,abs(band-.26));
   }else if(motif<5.5){
    vec2 grid=vec2(uv.x+uv.y*.21,uv.y-uv.x*.21)*2.;
    vec2 tile=abs(fract(grid)-.5);
    float rim=max(tile.x,tile.y);
    pattern=motif<4.5?mod(floor(grid.x)+floor(grid.y),2.):smoothstep(.44-width,.46+width,rim);
   }else if(motif<6.5){
    float stripe=abs(fract(uv.y*2.+.29*sin(uv.x*5.+uv.y*2.))-.5);
    pattern=1.-smoothstep(.03,.11+width+.14*abs(sin(uv.x*4.)),stripe);
   }else{
    // 大面積鋸齒疊半色調網點
    float dots=length(fract(uv*6.)-.5);
    pattern=max(1.-smoothstep(.14,.22+width,dots),step(.69,fract(line+.9*abs(fract(uv.x*2.)-.5))));
   }
   vec3 base=mix(diffuseColor.rgb,ink,pattern);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(base,trim,edge),fade);
  }
  vec2 yarn=vec2(cloth.x+.73*cloth.z,cloth.y-.32*cloth.z);
  if(finishId>1.5&&finishId<2.5)yarn.y+=cloth.z*.96;
  yarn*=finishId<1.5?151.:finishId>4.5?338.:228.;
  vec2 footprint=fwidth(yarn);
  float detail=1.-smoothstep(.21,.66,max(footprint.x,footprint.y));
  if(detail>0.&&finishId>.5&&abs(finishId-4.)>.5){
   vec2 stitch=fract(yarn+vec2(.5*mod(floor(yarn.y),2.),0.))-.5;
   float pore=1.-smoothstep(.09,.34,length(stitch*vec2(1.,1.35)));
   float weave=cos(6.28318*(yarn.x-yarn.y));
   float amount=finishId>4.5?.14:finishId>2.5?.26:.46;
   diffuseColor.rgb*=1.+detail*amount*(.13*weave-pore);
  }`).replace('#include <opaque_fragment>',`
  if(abs(finishId-4.)<.5){
   // 用曲面反射方向模擬明暗天際與長條燈。不讀回畫面，也不需要第二台相機。
   vec3 n=normalize(lensNormal),v=normalize(vViewPosition);
   if(isOrthographic)v=vec3(0.,0.,1.);
   vec3 r=reflect(-v,n);
   float sky=smoothstep(-.108,-.027,r.y+.06*r.x);
   float light=1.-smoothstep(.008,.046,abs(r.y-.113+.085*r.x));
   float glow=1.-smoothstep(.16,.58,length(r.xy-vec2(-.47,.22)));
   float fresnel=pow(1.-clamp(dot(v,n),0.,1.),3.);
   outgoingLight=diffuseColor.rgb*(.37+.54*sky)+vec3(.042,.064,.09)*sky
    +vec3(.96,.97,1.)*(.58*light+.14*glow+.44*fresnel);
  }
  #include <opaque_fragment>`)
}
