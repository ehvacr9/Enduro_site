// 地圖只提供地形、道路與場景。以獨立區段保留原有林道路線與存檔編號。
const coastMap=(()=>{
 /* coastal terrain */
 const origin=-4000,base=60*STRIDE;
 const bounds={left:origin-405,right:origin+307,top:-131,bottom:585};
 let field,root,animate,savedFar,savedFog;
 const route={coastal:true,free:true,title:'林口水牛坑',short:'水牛坑',targets:[],cp:[],
  brief:'從黃土峽谷穿越草嶺與溪床，探訪蝙蝠洞。',note:'西口往東是黃土峽谷，往南經溪橋、草嶺可到蝙蝠洞。洞前有淺水，入洞後須原路折返。'};
 const station=q=>base+q.path*STRIDE+q.d;
 function point(s){
  const i=floor((s-base)/STRIDE),q=field.sample(s%STRIDE,i);
  return {...q,x:q.x+origin,s,fx:sin(q.heading),fz:-cos(q.heading),width:field.paths[i].line[0].width}
 }
 function project(x,z){
  const q=field.nearest(x-origin,z);
  return {s:station(q),d:(z-q.z)*sin(q.heading)+(x-origin-q.x)*cos(q.heading),dist:q.distance,head:q.heading,y:q.y}
 }
 function load(){
  if(field)return route;
  field=buildShuiniukeng();
  route.venue=coastMap;
  route.lines=field.paths.map(path=>path.line.map(q=>({...point(station(q)),metres:q.d})));
  route.nodes=route.lines[0];route.network=route.lines.flat();
  route.len=field.length;route.distance=field.paths.reduce((n,t)=>n+t.length,0);
  route.stages=[{a:base,b:base+route.len,dir:1,begin:0,end:route.len}];
  route.spots=field.sectors.map(q=>({...point(station(q)),name:q.name}));
  route.spawn=route.spots[0];
  route.roads=new Path2D();
  for(const line of route.lines){
   route.roads.moveTo(line[0].x,line[0].z);
   for(const q of line)route.roads.lineTo(q.x,q.z)
  }
  const {nx,nz,H,step,x0,z0}=field;
  const tile=canvas(nx,nz),g=tile.getContext('2d'),pixels=g.createImageData(nx,nz);
  for(let i=0;i<H.length;i++){
   const x=x0+i%nx*step,z=z0+floor(i/nx)*step;
   const water=field.inPond(x,z)||field.wet(x,z)||H[i]<0;
   const light=clamp(.48+((H[i-1]??H[i])+(H[i-nx]??H[i])-2*H[i])*.4);
   const line=floor(H[i]/5)!==floor(H[i-1]/5)||floor(H[i]/5)!==floor(H[i-nx]/5);
   const shade=light*(line?48:30),grove=field.woods[i]/255;
   pixels.data.set(water?[18,64,79,255]:[15+shade+H[i]*.7-16*grove,35+shade+10*grove,36+shade*.7,255],4*i)
  }
  g.putImageData(pixels,0,0);
  route.relief=ctx=>ctx.drawImage(tile,origin+x0,z0,nx*step,nz*step);
  garageRoutes.push(route);
  return route
 }
 // One transparent contact sheet, rendered from the same poses and coats as the pasture.
 let portraits;
 function cattle(){
  if(portraits)return portraits;
  const herd=createPasture().animals.filter(a=>!a.lag);
  const animals=[0,1,3].map((id,i)=>({...herd[id],x:4*i-4,z:0,
   h:[1.97,1.28,-1.83][i],alert:i===2?0:1,seed:i===2?2:0,look:i===0?.58:0}));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,2.05,-.35,.1,40);
  camera.position.set(0,2,15);camera.lookAt(0,0,0);
  const sun=new T.DirectionalLight(0xffedce,2.4);
  sun.position.set(4,6,3);scene.add(sun,new T.HemisphereLight(0xfff7ec,0xdfc7ae,1.65));
  addPasture(scene,{height:()=>0},{animals,time:0})({x:0,z:0},true);
  const width=960,height=192,target=new T.WebGLRenderTarget(width,height);
  target.texture.colorSpace=T.SRGBColorSpace;
  const previous=renderer.getRenderTarget(),pixels=new Uint8Array(width*height*4);
  try{
   renderer.setRenderTarget(target);renderer.render(scene,camera);
   renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
   const sheet=canvas(width,height),ctx=sheet.getContext('2d'),image=ctx.createImageData(width,height);
   for(let y=0;y<height;y++){
    const start=(height-1-y)*width*4;
    image.data.set(pixels.subarray(start,start+width*4),y*width*4)
   }
   ctx.putImageData(image,0,0);portraits=sheet;
   return sheet
  }finally{
   renderer.setRenderTarget(previous);target.dispose();
   scene.traverse(o=>{
    if(!o.isInstancedMesh)return;
    o.dispose();o.geometry.dispose();
    if(o.material!==solid)o.material.dispose()
   })
  }
 }
 function show(active){
  if(active&&!root){
   root=group(world,origin,0,0);
   const shade=new Uint8Array(field.H.length),pasture=createPasture(),herd=addPasture(root,field,pasture);
   const landmarks=addLandmarks(root,field,shade,pasture);
   const lighting={climate:new T.Vector4(),lamp:new T.Vector4(),beam:V()};
   const landscape=buildLandscape(root,field,shade,lighting);
   animate=(dt,cam)=>{
    const rider={x:p.x-origin,z:p.z,speed:p.v,point:p};
    const flying=cam===airCam;
    // 海岸與草嶺的視距比林內長。地形著色器與植被共用同一個霧距。
    if(!flying){
     if(savedFar===undefined){
      savedFar=cam.far;savedFog=world.fog.density;
      cam.far=660;cam.updateProjectionMatrix()
     }
     world.fog.density=.00375+wx.rain*.009+(wx.night?.006:0)
    }
    pasture.update(dt,flying?null:rider);herd(rider,true,cam);
    landmarks(dt);landscape(pasture.time,cam,world.fog.density/.00137);lighting.dome.position.x-=origin;
    lighting.climate.set(wx.rain,+!!wx.night,wx.film||0,+!!wx.sunset);
    lighting.lamp.set(p.x,p.height+1,p.z,beamOn&&!flying?1:0);
    lighting.beam.set(sin(p.heading),-.12,-cos(p.heading));
    root.updateMatrixWorld();
    if(!flying&&pasture.safeSpeed(rider.x,rider.z,p.heading,p.v)<p.v)p.v=max(0,p.v-9*dt)
   }
  }
  if(!active&&savedFar!==undefined){
   world.fog.density=savedFog;
   camera.far=savedFar;savedFar=undefined;camera.updateProjectionMatrix()
  }
  if(root)root.visible=!!active;
  if(sky)sky.visible=!active
 }
 function frame(dt,cam){if(root?.visible)animate(dt,cam)}
 function fence(){
  const x=clamp(p.x,bounds.left,bounds.right),z=clamp(p.z,bounds.top,bounds.bottom);
  if(field.inParking(x-origin,z)||field.inPond(x-origin,z)||field.inWall(x-origin,z)){
   p.x=p.safeX??route.spawn.x;p.z=p.safeZ??route.spawn.z
  }else{
   p.x=p.safeX=x;p.z=p.safeZ=z;
   if(x>bounds.left&&x<bounds.right&&z>bounds.top&&z<bounds.bottom)return
  }
  p.v=p.vx=p.vz=p.walk.speed=0
 }
 return {load,cattle,route,bounds,base,center:{x:origin-95,z:215},span:[650,770],point,project,show,frame,fence,
  height:(x,z)=>field.height(x-origin,z),
  name:s=>field.sectors[point(s).sector].name,
  soil(s){
   const id=floor((s-base)/STRIDE);
   if(id===field.grotto)return branchSoil.creek;
   if(id===field.south&&s%STRIDE<140)return branchSoil.shale;
   if(id>=field.south&&id<=field.grotto+2)return branchSoil.shade;
   return branchSoil.coast
  },
  depth:(x,z)=>clamp(field.depth(x-origin,z),0,.33),
  surface(x,z,dist,s){
   if(field.wet(x-origin,z))return 2;
   const id=floor((s-base)/STRIDE);
   if(dist>field.paths[id].line[0].width)return z>180?5:4;
   if(id===field.grotto||id===field.south&&s%STRIDE<140)return 1;
   return z>300?5:0
  }}
})();
