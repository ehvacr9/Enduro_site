// 高空使用同一個場景的正射色彩與深度。地形、建物、樹冠隨相機平移有視差，
// 不必在每一幀重新提交遠方每棵樹與聚落的完整幾何。近地時仍直接畫 world。
const aerial=(()=>{
 const margin=64,width=landWidth+margin*2,depth=landDepth+margin*2;
 const cx=X0+landWidth/2,cz=Z0+landDepth/2;
 const blend={value:1},relief=[],sunlight=[];
 let local,surface,scene,target,overhead,weather,skyDome,rain,panels,active=false;
 function grid(){
  // 內圈取原高度場，圖外漸增格距直到遠裁切面之外，接縫共用頂點。
  const spacing=8,nx=width/spacing,nz=depth/spacing,border=27;
  const sx=nx+2*border,sz=nz+2*border;
  const geo=new T.PlaneGeometry(1,1,sx,sz),{position,uv}=geo.attributes;
  // 沿林道向外漸變到遠山底色，避免從空中看到矩形地塊邊界。
  // 只在建立高空網格時取樣一次，不新增林木或每幀的貼圖讀取。
  const cover=new Uint8Array(position.count),visited=new Uint8Array(position.count),reach=side*2/spacing;
  for(const track of tracks)for(const q of track.list){
   const i=border+round((q.x-X0+margin)/spacing),j=border+round((q.z-Z0+margin)/spacing);
   const center=j*(sx+1)+i;
   if(visited[center])continue;
   visited[center]=1;
   for(let z=-reach;z<=reach;z++)for(let x=-reach;x<=reach;x++){
    const k=center+z*(sx+1)+x;
    cover[k]=max(cover[k],round(255*(1-smooth(3,reach,sqrt(x*x+z*z)))))
   }
  }
  geo.setAttribute('trailCover',new T.BufferAttribute(cover,1,true));
  function offset(i,n,length){
   const t=clamp(i,0,n);
   return (t/n-.5)*length+(i-t)*(8+abs(i-t)*4)
  }
  for(let j=0,k=0;j<=sz;j++)for(let i=0;i<=sx;i++,k++){
   const dx=offset(i-border,nx,width),dz=offset(j-border,nz,depth);
   position.setXYZ(k,cx+dx,airFloor(cx+dx,cz+dz),cz+dz);
   uv.setXY(k,.5+dx/width,.5-dz/depth)
  }
  geo.computeBoundingSphere();
  return geo
 }
 // 斜看時保留樹冠與電塔的立體輪廓，和遠景共用幾何及實例資料。
 function addRelief(){
  for(const source of [worldSun,worldHemi,worldRim]){
   const light=source.clone();light.castShadow=false;
   sunlight.push({source,light});scene.add(light)
  }
  const foliage=new T.MeshLambertMaterial({flatShading:true,transparent:true});
  // The aerial map already contains all the crowns. At altitude fade their
  // additional 3D silhouettes into it before submitting the outer ring.
  const woodsEnd=handheld?302:360;
  const landmark=new T.MeshLambertMaterial({flatShading:true,vertexColors:true,transparent:true,side:T.DoubleSide});
  for(const mat of [foliage,landmark]){
   const end=mat===foliage?woodsEnd:580;
   mat.onBeforeCompile=s=>{
    s.uniforms.coverage=blend;s.uniforms.rangeEnd={value:end};
    s.vertexShader='varying float slant;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nslant=length(mvPosition.xyz);');
    s.fragmentShader='uniform float coverage, rangeEnd;varying float slant;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     diffuseColor.a*=max(coverage,smoothstep(85.,155.,slant))*(1.-smoothstep(rangeEnd*.68,rangeEnd,slant));
     if(diffuseColor.a<.01)discard;`)
   }
  }
  function add(mesh,bounds,limit){
   mesh.renderOrder=1;mesh.matrixAutoUpdate=false;
   relief.push({mesh,bounds,limit});scene.add(mesh)
  }
  for(const {view,woods} of flight.blocks){
   if(!woods)continue;
   const m=new T.InstancedMesh(flight.crown,foliage,0);
   m.count=view.count;m.instanceMatrix=view.instanceMatrix;m.instanceColor=view.instanceColor;
   m.boundingSphere=view.boundingSphere;add(m,m.boundingSphere,woodsEnd)
  }
  for(const m of chunks){
   if(m.userData.mast)add(new T.Mesh(m.geometry,landmark),m.geometry.boundingSphere,580)
  }
 }
 function atlasSize(){
  const gl=renderer.getContext();
  const maxSize=min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const scale=min(maxSize/depth,handheld ? .5 : publicRoom.active ? .84 : 1.05);
  return [round(width*scale),round(depth*scale)]
 }
 function create(){
  const [w,h]=atlasSize();
  target=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
   depthTexture:new T.DepthTexture(w,h),colorSpace:T.SRGBColorSpace});
  overhead=new T.OrthographicCamera(-width/2,width/2,depth/2,-depth/2,1,1025);
  overhead.position.set(cx,513,cz);overhead.rotation.x=-PI/2;
  scene=new T.Scene();scene.fog=world.fog;scene.background=world.background;
  local=airCam.clone();
  const material=new T.MeshBasicMaterial({map:target.texture,transparent:true});
  material.onBeforeCompile=s=>{
   s.uniforms.coverage=blend;
   s.uniforms.elevation={value:target.depthTexture};
   s.uniforms.hill={value:flight.hills.material.map};
   s.uniforms.haze={value:world.fog.color};
   s.vertexShader='attribute float trailCover;varying float trailBlend;uniform sampler2D elevation;varying vec2 outskirts;varying float slant;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    trailBlend=trailCover;
    outskirts=position.xz/256.;
    float roof=512.-1024.*texture2D(elevation,uv).x;
    float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    transformed.y+=clamp(roof-position.y,-2.,20.)*.46*smoothstep(.0,.015,edge);`).replace('#include <project_vertex>','#include <project_vertex>\nslant=length(mvPosition.xyz);');
   s.fragmentShader='varying float trailBlend;uniform sampler2D hill;uniform float coverage;varying float slant;uniform vec3 haze;varying vec2 outskirts;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float edge=min(min(vMapUv.x,vMapUv.y),min(1.-vMapUv.x,1.-vMapUv.y));
    vec3 mountain=texture2D(hill,outskirts).rgb*haze;
    float veil=smoothstep(125.,890.,slant);
    mountain=mix(mountain,haze,.17*veil);
    diffuseColor.rgb=mix(diffuseColor.rgb,haze,.105*veil);
    diffuseColor.rgb=mix(mountain,diffuseColor.rgb,trailBlend*smoothstep(.0,.014,edge));
    diffuseColor.a=max(coverage,smoothstep(85.,155.,slant));`)
  };
  surface=new T.Mesh(grid(),material);surface.frustumCulled=false;
  skyDome=sky.clone(false);rain=streams.clone(false);panels=boundaryPanels.map(o=>o.clone(false));
  scene.add(surface,skyDome,rain,...panels);addRelief();
  renderer.domElement.addEventListener('webglcontextrestored',()=>{weather=null;active=false})
 }
 // 中空仍繪製原本的近景。隨視線距離逐漸接上遠景，兩個鏡頭共用位置和視角。
 function nearView(cam,height){
  if(active||!ready()||cam.far<=244)return cam;
  local.copy(cam,false);local.far=publicRoom.active&&flight.beacons.length>=12?144:182;local.updateProjectionMatrix();
  blend.value=smooth(91,118,height);
  return local
 }
 function renderNear(cam,overlay){
  if(!overlay){renderTrailView(cam,flight.nearTiles);return}
  const wet=streams.visible,left=boundaryPanels[0].visible,right=boundaryPanels[1].visible;
  try{
   streams.visible=boundaryPanels[0].visible=boundaryPanels[1].visible=false;
   renderTrailView(cam,flight.nearTiles)
  }finally{
   streams.visible=wet;boundaryPanels[0].visible=left;boundaryPanels[1].visible=right
  }
 }
 function draw(cam,overlay=false){
  if(!overlay)blend.value=1;
  const busy=publicRoom.active&&flight.beacons.length>=12;
  for(const {mesh,bounds,limit} of relief){
   const d=bounds.center.distanceToSquared(cam.position);
   mesh.visible=d<(bounds.radius+limit)**2;
   if(mesh.visible&&mesh.isInstancedMesh){
    mesh.geometry=busy&&d>(bounds.radius+120)**2?flight.highCrown:flight.crown
   }
  }
  skyDome.visible=!overlay;
  scene.background=overlay?null:world.background;
  skyDome.position.copy(sky.position);skyDome.scale.copy(sky.scale);
  rain.visible=streams.visible;rain.position.copy(streams.position);
  for(let i=0;i<panels.length;i++){
   const original=boundaryPanels[i],panel=panels[i];
   panel.visible=original.visible;
   if(panel.visible){panel.position.copy(original.position);panel.quaternion.copy(original.quaternion)}
  }
  const auto=renderer.autoClear;
  try{
   if(overlay){renderer.autoClear=false;renderer.clearDepth()}
   renderer.render(scene,cam)
  }finally{renderer.autoClear=auto}
 }
 function ready(){return weather?.id===wx.id&&weather.sunset===wx.sunset&&weather.rain===wx.rain&&weather.online===publicRoom.active}
 async function prepare(){
  active=false;
  if(!renderer.capabilities.isWebGL2||!renderer.capabilities.maxVertexTextures)return;
  if(!scene)create();
  for(const {source,light} of sunlight){
   light.color.copy(source.color);light.intensity=source.intensity;light.position.copy(source.position);
   if(light.groundColor)light.groundColor.copy(source.groundColor)
  }
  if(ready())return;
  if(weather&&weather.online!==publicRoom.active)target.setSize(...atlasSize());
  weather=null;
  const previous=renderer.getRenderTarget(),density=world.fog.density;
  const compact=handheld||publicRoom.active;
  let ground;
  const moving=[sky,guideGroup,wetTrace,streams,forestFx.group,model?.root,...boundaryPanels,...trailTraffic.pool.map(r=>r.root)].filter(o=>o?.visible);
  const lights=[lampMain,lampFill,stopLight,handsLight],strength=lights.map(l=>l.intensity);
  const viewport=renderer.getViewport(new T.Vector4());
  try{
   for(const obj of moving)obj.visible=false;
   for(const l of lights)l.intensity=0;
   world.fog.density=0;
   // 排除獨立圖層上的細草、細石與車轍，保留全部地表、林木與標線。
   renderer.setRenderTarget(target);
   const gl=renderer.getContext();
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return;
   // 高空底圖沿用遠景樹冠及地形索引，避免把整張地圖的近景也上傳一遍。
   if(compact){
    for(const block of flight.blocks)useAirBlock(block,true);
    // Gather only the vertices referenced by the far index from this
    // weather's surface. The close meshes keep their full riding buffers.
    if(flight.tiles.length){
     const layout=groundLayout(farIndex.array),stride=floor(65535/layout.vertices.length);
     ground=group(world);
     for(let i=0;i<flight.tiles.length;i+=stride){
      const part=distantGround(flight.tiles.slice(i,i+stride),layout);
      part.receiveShadow=true;ground.add(part)
     }
     for(const tile of flight.tiles)tile.visible=false
    }
   }
   renderer.render(world,overhead);
   renderer.setRenderTarget(previous);renderer.setViewport(0,0,8,8);
   await renderer.compileAsync(scene,airCam);
   draw(airCam);
   weather={id:wx.id,sunset:wx.sunset,rain:wx.rain,online:publicRoom.active}
  }finally{
   if(ground){
    ground.removeFromParent();for(const part of ground.children)part.geometry.dispose();
    for(const tile of flight.tiles)tile.visible=true
   }
   if(compact)restoreFlightDetail();
   renderer.setRenderTarget(previous);renderer.setViewport(viewport);
   world.fog.density=density;
   for(const obj of moving)obj.visible=true;
   lights.forEach((l,i)=>l.intensity=strength[i])
  }
 }
 function select(height){
  active=ready()&&height>(active?118:126);
  return active
 }
 return {prepare,draw,renderNear,select,nearView,get active(){return active}}
})();
