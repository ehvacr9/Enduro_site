// Built Beta client + real room handler + in-memory SQLite. No live players or public requests.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const {freemem}=require('node:os');
const {chromium,devices}=require('playwright');
const seconds=Number(process.env.ROOM_SECONDS||18);
const targetHz=Number(process.env.ROOM_RATE||60);
assert.ok([60,120].includes(targetHz));
const focus=Number(process.env.ROOM_FOCUS_SECONDS||seconds);
const convoy=process.argv.includes('--convoy');
const tracing=process.argv.includes('--trace');
const profile=tracing||process.argv.includes('--profile');
const renderOnly=process.argv.includes('--render-only');
// Reproducible crowd in front of the third-person camera. Rider zero remains the latency probe.
let pack,beep=-1,packMotion,phaseOrigin=0;
// Shift the moving pack with the measured bike during long rides. Keep peer 0
// on its original reference circle so its network delay stays measurable.
function followBike(pose){
 const now=Date.now(),x=pose[0],z=pose[1]+12;
 if(!packMotion){packMotion={x,z,now,dx:0,dz:0};return}
 const u=packMotion,k=Math.min(1,(now-u.now)/250);
 [u.x,u.z]=movePack(now);
 u.dx=(x-u.x)*k;u.dz=(z-u.z)*k;u.now=now
}
function movePack(ms){
 const u=packMotion,k=Math.min(1,Math.max(0,(ms-u.now)/155));
 return [u.x+u.dx*k,u.z+u.dz*k]
}
const starts=new Map();
function trajectory(i,ms){
 if(pack&&i){
  const [x,z,yaw]=pack,t=(ms-phaseOrigin)*.001+i*1.3;
  const d=4+Math.floor((i-1)/6)*4+1.4*Math.cos(t),u=((i-1)%6-2.5)*2.2+1.4*Math.sin(t);
  return [x+u*Math.cos(yaw)+d*Math.sin(yaw),z+u*Math.sin(yaw)-d*Math.cos(yaw),
   Math.atan2(Math.cos(yaw+t),-Math.sin(yaw+t)),1.4,.12,.1,0,0,0,0,2600,.2,0]
 }
 const [dx,dz]=i&&packMotion?movePack(ms):[0,0];
 // Keep the timestamp probe on wall time. Replay the other 48 paths from the same phase.
 const t=(ms-(i?phaseOrigin:0))*.0005+i*2.4,rad=11+i%5;
 return [dx+((i%7)-3)*7+rad*Math.sin(t),dz-12+(Math.floor(i/7)-3)*7+rad*Math.cos(t),
  Math.atan2(Math.cos(t),Math.sin(t)),.5*rad,.12,.1,0,0,0,0,4400,.38,0]
}
function observe(profile){
 const stats=window.run={samples:[],network:[],longTasks:[]};
 stats.resources=()=>({...renderer.info.memory,programs:renderer.info.programs.length});
 if(PerformanceObserver.supportedEntryTypes.includes('longtask')){
  new PerformanceObserver(list=>{
   if(stats.on)for(const entry of list.getEntries()){
    stats.longTasks.push([performance.timeOrigin+entry.startTime,entry.duration])
   }
  }).observe({type:'longtask'})
 }
 const cues=window.observedCues=[];
 function monitor(node){
  const analyser=audio.createAnalyser(),block=new Float32Array(4096);
  analyser.fftSize=block.length;node.connect(analyser);
  return ()=>{
   analyser.getFloatTimeDomainData(block);
   let peak=0;for(const sample of block)peak=Math.max(peak,Math.abs(sample));return peak
  }
 }
 window.watchCue=e=>{
  const measure=monitor(e.volume),rec={mode,type:e.type,name:e.r.name,peak:0};
  cues.push(rec);
  const tick=setInterval(()=>{rec.peak=Math.max(rec.peak,measure());if(!roomEvents.has(e))clearInterval(tick)},24)
 };
 window.selectPeer=()=>{
  window.roomPeak??=monitor(soundOutput.traffic);
  const near=publicRoom.actors.filter(r=>r.history.length>1&&r.rpm).sort((a,b)=>a.range-b.range)[0];
  return near?+near.name.slice(2):-1
 };
 window.catalog={saved:wardrobe.outfit,actors:publicRoom.actors,kitModels,kitFinishes,packOutfit,unpackOutfit,kitColorsFor};
 window.soundBanks=()=>({banks:roomSamples.size,ready:models.filter(m=>m.roomBike.ready).length,
    active:trailTraffic.pool.filter(o=>o.voice).length,looped:trailTraffic.pool.filter(r=>r.voice?.layers).length,rate:audio?.sampleRate});
 window.buffers=()=>{
  const seen=new Set(),sizes={};
  function measure(g,k){
   if(!g)return;
   for(const [name,a] of Object.entries({...g.attributes,index:g.index})){
    if(!a||seen.has(a.array.buffer))continue;
    const label=k+' '+name;seen.add(a.array.buffer);
    sizes[label]=(sizes[label]||0)+a.array.buffer.byteLength
   }
  }
  for(const m of models){
   m.root.traverse(o=>measure(o.geometry,'garage'));
   for(const g of m.roomBike.groups)measure(g.g,'bikes')
  }
  for(const m of chunks)measure(m.geometry,m.material===trailMat?'ground':m.material===brushMaterial?'brush':m.material===canopyMaterial?'trees':'scenery');
  world.traverse(o=>measure(o.geometry,'rest'));
  const mb=n=>Math.round(n/104857.6)/10;
  return {heap:mb(performance.memory?.usedJSHeapSize||0),total:mb(Object.values(sizes).reduce((s,v)=>s+v,0)),
   largest:Object.entries(sizes).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([k,n])=>[k,mb(n)])}
 };
 window.inspectRoom=()=>{
  const panels={};
  for(const m of models)for(const g of m.roomBike.groups)for(const p of g.keep){
   const k=[p.material.type,!!p.material.map,!!p.material.transparent,!!p.instances].join('/');
   panels[k]=(panels[k]||0)+1
  }
  const buffers=new Set();
  for(const m of models)for(const root of [m.rider.torso,m.rider.limbs])root.traverse(o=>{
   const a=o.geometry?.attributes;
   if(a?.kitMaterial&&!a.riderPart)for(const key of ['color','kitMaterial','kitStamp'])buffers.add(a[key].array.buffer)
  });
  for(const m of models){
   const own=m.instruments;
   for(const group of m.roomBike.groups)for(const {material,geometry} of group.keep){
    if(own.mirrors.some(v=>v.matl===material||v.glass.geometry===geometry)||
       material.map&&(material.map.isRenderTargetTexture||[own.tex,own.display,m.tail?.plate].includes(material.map)))
     throw Error("remote motorcycle borrowed live cockpit, mirror or private plate")
   }
  }
  return {kitBytes:[...buffers].reduce((sum,b)=>sum+b.byteLength,0),kitBuffers:buffers.size,
   panels,items:model.rider.items,third:!firstView,origin:[p.x,p.z,p.heading],poolMs:window.poolMs}
 };
 // Render the same frozen pose both ways, including the actual shaders and livery.
 window.compareBodies=(garments=false)=>{
  const w=640,h=320,target=new T.WebGLRenderTarget(w,h),old=renderer.getRenderTarget();
  const masks=new Map(),layers=camera.layers.mask,visible=publicRoom.actors.map(r=>r.rig.parts.body.visible);
  // Independently paint the original pieces for this comparison only.
  const reference=new Set();
  if(garments)for(const r of publicRoom.actors)r.detail?.root.traverse(o=>{
   if(o.kitSource){dressMesh(o,r.kit.colors);reference.add(o)}
  });
  world.traverse(o=>{
   if(o.isLight||(garments?reference.has(o)||o.geometry?.attributes.kitJoint:o.geometry?.attributes.riderPart)){
    masks.set(o,o.layers.mask);o.layers.enable(29)
   }
  });
  function show(which){
   for(const o of masks.keys())if(!o.isLight)o.visible=which==='batch'?!!o.joints:which==='solo'&&!!o.kitVariant
  }
  function capture(which){
   if(garments)show(which);
   window.soloBodies=which!=='batch';
   if(which==='empty')for(const r of publicRoom.actors)r.rig.parts.body.visible=false;
   const pixels=new Uint8Array(w*h*4);
   try{
    trafficDetails.gather();renderer.render(world,camera);
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    return {pixels,calls:renderer.info.render.calls}
   }finally{
    trafficDetails.restore();window.soloBodies=false;
    publicRoom.actors.forEach((r,i)=>r.rig.parts.body.visible=visible[i])
   }
  }
  try{
   camera.layers.set(29);renderer.setRenderTarget(target);
   const empty=capture('empty'),solo=capture('solo'),batch=capture('batch');
   let changed=0,ink=0;
   for(let i=0;i<solo.pixels.length;i+=4){
    const diff=b=>Math.max(...[0,1,2].map(c=>Math.abs(solo.pixels[i+c]-b.pixels[i+c])));
    if(diff(empty)>10)ink++;
    if(diff(batch)>10)changed++
   }
   return {ink,changed,draws:solo.calls-empty.calls,batched:batch.calls-empty.calls}
  }finally{
   if(garments)show('batch');
   for(const o of reference){releaseVariant(o.kitVariant);o.kitVariant=null;o.geometry=o.kitSource}
   for(const [o,mask] of masks)o.layers.mask=mask;
   camera.layers.mask=layers;renderer.setRenderTarget(old);target.dispose()
  }
 };
 // Fixed-camera reference: two copies of each model, different steering and wheel
 // phases. Reconstruct the four independent joint draws from the original face order.
 window.compareBikes=()=>{
  if(typeof motorBatches==='undefined')return null;
  const w=512,h=256,target=new T.WebGLRenderTarget(w,h),old=renderer.getRenderTarget();
  const cam=new T.PerspectiveCamera(31,2,.1,20),lights=[];
  cam.position.set(5.4,1.65,0);cam.lookAt(0,.72,0);cam.layers.set(28);
  world.traverse(o=>{if(o.isLight){lights.push([o,o.layers.mask]);o.layers.enable(28)}});
  const shadow=renderer.shadowMap.enabled;
  renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);
  function capture(){
   const pixels=new Uint8Array(w*h*4);
   renderer.render(world,cam);renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
   return {pixels,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
  }
  const stats={models:0,draws:0,batched:0,peakDifference:0};
  try{
   for(let n=0;n<models.length;n++){
    const batch=motorBatches.get(n),pieces=[],pair=[nearMotorcycle(n),nearMotorcycle(n)];
    const rich=!!showroom.packed;
    // The reference applies joint transforms to individual meshes rather than
    // using gl_InstanceID. Compare the same material in both renders.
    const reference=rich?solid.clone():solid;
    if(rich){
     reference.customProgramCacheKey=()=>'ungrouped-motorcycle';
     reference.onBeforeCompile=s=>showroom.packed(s,{value:models[n].shopCrank});
     const keys=new Set(pair[0].panels.map(p=>p.material.customProgramCacheKey()));
     for(const k of ['vinyl','graphic','tank'])if(!keys.has('peer-'+k))throw Error('missing '+k+' on bike '+n);
     const stamp=pair[0].panels[0].geometry.attributes.studioTag.array;
     for(const tag of [machining.mould,machining.tread,machining.slider,machining.header,machining.can]){
      if(!stamp.some(v=>(v>>4)===tag))throw Error('missing tag '+tag+' on bike '+n)
     }
    }
    const empty=capture();
    for(const [i,b] of pair.entries()){
     const g=b.panels[0].geometry,ids=g.attributes.bikeJoint.array,index=g.index.array;
     b.move({yaw:i?.68:-.58,wheel:i?.52:1.26});
     b.root.position.z=i?1.3:-1.3;b.root.rotation.y=i?.22:-.13;
     world.add(b.root);b.root.traverse(o=>o.layers.enable(28));b.panels[0].visible=false;
     for(let j=0,k=0;j<4;j++){
      const start=k;
      while(k<index.length&&ids[index[k]]===j)k++;
      const copy=new T.BufferGeometry();
      copy.setAttribute('position',g.attributes.position);copy.setAttribute('color',g.attributes.color);
      if(g.attributes.finishTag)copy.setAttribute('finishTag',g.attributes.finishTag);
      if(rich){
       copy.setAttribute('studioTag',g.attributes.studioTag);
       copy.setAttribute('normal',g.attributes.normal)
      }
      copy.setIndex(g.index);copy.setDrawRange(start,k-start);
      const part=new T.Mesh(copy,reference);part.layers.set(28);part.matrixAutoUpdate=false;
      if(j)part.matrix.fromArray(b.poses,(j-1)*16);
      part.matrix.scale(V(1,1,1).multiplyScalar(32767/12000));
      pieces.push(part);b.root.add(part)
     }
     b.root.updateMatrixWorld(true)
    }
    const solo=capture();
    for(const o of pieces)o.removeFromParent();
    for(const b of pair)batch.add(b);
    for(const o of batch.panels)o.layers.enable(28);
    const merged=capture();
    let ink=0,changed=0;
    for(let i=0;i<solo.pixels.length;i+=4){
     const diff=b=>Math.max(...[0,1,2].map(c=>Math.abs(solo.pixels[i+c]-b.pixels[i+c])));
     if(diff(empty)>10)ink++;
     if(diff(merged)>10)changed++
    }
    if(ink<1000||changed>ink*.025||merged.triangles!==solo.triangles||merged.calls>=solo.calls)
     throw Error('bike '+n+' '+[ink,changed,solo.triangles,merged.triangles,solo.calls,merged.calls]);
    stats.models++;stats.peakDifference=Math.max(stats.peakDifference,changed/ink);
    stats.draws+=solo.calls;stats.batched+=merged.calls;
    batch.clear();for(const o of batch.panels)o.layers.disable(28);
    for(const o of pieces)o.geometry.dispose();
    if(rich)reference.dispose();
    for(const b of pair){
     b.root.traverse(o=>o.layers.disable(28));b.root.position.set(0,0,0);b.root.rotation.y=0;
     for(const o of b.panels)o.visible=true;
     b.dispose()
    }
   }
   return stats
  }finally{
   for(const [o,mask] of lights)o.layers.mask=mask;
   renderer.shadowMap.enabled=shadow;renderer.setRenderTarget(old);target.dispose()
  }
 };
 // Optional diagnostics. Only consume timer queries that the GPU has already completed.
 let row,query;
 if(profile){
  const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending=[];
  const getProgram=gl.getProgramParameter;
  gl.getProgramParameter=function(program,pname){
   const t=performance.now(),result=getProgram.call(gl,program,pname);
   if(stats.on&&pname!==0x91b1){
    stats.lookups++;stats.lookupMax=Math.max(stats.lookupMax,performance.now()-t)
   }
   return result
  };
  // Sample completed draws rather than geometry sizes. This includes the
  // actual instance counts, draw ranges and all secondary cameras.
  const submit=renderer.renderBufferDirect;
  let countDraws=false;
  renderer.renderBufferDirect=function(cam,scene,g,mat,obj,group){
   if(!countDraws)return submit.call(renderer,cam,scene,g,mat,obj,group);
   const info=renderer.info.render,t=info.triangles,c=info.calls;
   const result=submit.call(renderer,cam,scene,g,mat,obj,group);
   const a=g.attributes;
   const type=mat.isMeshDepthMaterial?'shadow':cam===rearCamera?'rear':cam===mirror?'water':
    a.kitJoint?'kit':a.bikeJoint?'bike':a.outfitZone?'riders':
    mat===canopyMaterial?'canopy':mat===trailMat?'land':mat===brushMaterial?'brush':
    a.studioTag||a.riderPart?'local':mat.customProgramCacheKey().startsWith('peer-')?'panels':'other';
   const sums=stats.costs[type]??=[0,0];
   sums[0]+=info.calls-c;sums[1]+=info.triangles-t;
   return result
  };
  const watch=(target,key,slot)=>{
   const fn=target[key];
   target[key]=function(...args){
    if(!row)return fn.apply(this,args);
    const t=performance.now(),value=fn.apply(this,args);
    row[slot]+=performance.now()-t;
    return value
   }
  };
  watch(renderer,'render',0);watch(publicRoom,'frame',1);watch(publicRoom,'labels',2);
  watch(gl,'bufferData',3);watch(gl,'texImage2D',3);watch(gl,'bufferSubData',3);
  const cost=fn=>function(...args){
   const t=performance.now(),v=fn(...args);if(row)row[4]+=performance.now()-t;return v
  };
  mixTraffic=cost(mixTraffic);airOverlay=cost(airOverlay);
  window.beginFrame=time=>{
   if(!stats.on)return;
   if(!stats.samples.length){stats.costs={};stats.tally=0}
   countDraws=stats.samples.length%47===0;
   if(countDraws)stats.tally++;
   const prev=stats.samples.at(-1);
   if(prev&&frameStart-prev[0]-prev[9]>45)performance.mark('rideGap-'+stats.samples.length+'-'+(frameStart-prev[0]-prev[9]).toFixed(2));
   if(ext&&pending.length&&gl.getParameter(ext.GPU_DISJOINT_EXT)){
    for(const p of pending)gl.deleteQuery(p.id);
    pending.length=0
   }
   while(pending.length&&gl.getQueryParameter(pending[0].id,gl.QUERY_RESULT_AVAILABLE)){
    const p=pending.shift();
    p.row[5]=gl.getQueryParameter(p.id,gl.QUERY_RESULT)/1e6;gl.deleteQuery(p.id)
   }
   row=[0,0,0,0,0,-1,renderer.info.memory.geometries,renderer.info.programs.length,mode==='fly'?flight.scale:rideScale];
   if(ext&&pending.length<32){query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query)}
  };
  window.endFrame=(time,drawn=true)=>{
   countDraws=false;
   if(!row)return;
   if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push({row,id:query});query=null}
   row.push(+[shadowStamp,mirrorStamp,waterStamp].some(t=>t===time||t>=frameStart),performance.memory?.usedJSHeapSize/1e6);
   if(drawn)stats.samples.at(-1).push(row);
   row=null
  }
 }
 window.reportRate=()=>({preference:frameRate.preference,hz:frameRate.hz,target:frameRate.target,limited:frameRate.limited,scale:mode==='fly'?flight.scale:rideScale});
 window.recordFrame=time=>{
  if(!stats.on)return;
  const r=publicRoom.actors.find(a=>a.name==='測試0');
  if(!r||publicRoom.actors.length!==49)throw Error('not full');
  const now=Date.now();
  stats.samples.push([time,now,r.x,r.z,performance.now()-time,renderer.info.render.calls,publicRoom.actors.filter(r=>r.rig?.root.visible).length,p.x,p.z,window.frameStart-time,renderer.info.render.triangles,window.actorsMs,trailTraffic.pool.filter(o=>o.voice).length+idleMotors.length,performance.timeOrigin+performance.now()-now,publicRoom.actors.filter(r=>r.detail?.root.parent&&r.rig.root.visible).length]);
  if(profile)endFrame(time);
  stats.samples.at(-1).push(frameRate.limited?-60:frameRate.target)
 };
 window.state=()=>[mode,p.x,p.z,p.stalled,p.v,!!p.pilot,p.cranking,plan.free];
 // If these main-thread timer callbacks still occur inside a long gap in
 // animation callbacks, JavaScript was not blocked for that entire gap.
 setInterval(()=>{if(stats.on)stats.pulse.push(performance.now())},20);
 // Same pose, same render target. Verify the cockpit range test cannot
 // remove any visible pixels, also when looking down or over one shoulder.
 window.compareCockpit=()=>{
  if(typeof trimCockpit!=='function')return null;
  const w=480,h=258,view=camera.clone(),target=new T.WebGLRenderTarget(w,h);
  const previous=renderer.getRenderTarget(),masks=[],temp=[],projection=new T.Matrix4();
  const samples=[],base=view.quaternion.clone(),pixels=new Uint8Array(4*w*h),test=pixels.slice();
  function include(o){masks.push([o,o.layers.mask]);o.layers.enable(27)}
  try{
   world.traverse(o=>{if(o.isLight)include(o)});
   model.root.traverse(o=>{if(o.layers.test(camera.layers))include(o)});
   view.layers.set(27);renderer.setRenderTarget(target);
   for(const [yaw,pitch] of [[0,0],[.8,-.4],[0,-.64],[-1.1,.31]]){
    view.quaternion.copy(base);view.rotateY(yaw);view.rotateX(pitch);view.updateMatrixWorld();
    projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    renderer.render(world,view);const before=renderer.info.render.triangles;
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    trimCockpit(model,projection,temp);
    renderer.render(world,view);const after=renderer.info.render.triangles;
    renderer.readRenderTargetPixels(target,0,0,w,h,test);
    let changed=0;
    for(let i=0;i<pixels.length;i++)if(Math.abs(pixels[i]-test[i])>1)changed++;
    samples.push({before,after,changed});
    for(const o of temp)o.geometry.setDrawRange(0,Infinity);
    temp.length=0
   }
   return samples
  }finally{
   for(const o of temp)o.geometry.setDrawRange(0,Infinity);
   for(const [o,mask] of masks)o.layers.mask=mask;
   renderer.setRenderTarget(previous);target.dispose()
  }
 };
 window.checkParked=()=>{
  if(typeof parkedDetail!=='function'||!flight.parked)return null;
  const v=model.root.position.clone(),visible=[];
  try{
   for(const dist of [3,32,27,20]){
    v.z=model.root.position.z+dist;parkedDetail(v);
    visible.push([model.root.visible,parkedSilhouette.root.visible])
   }
   return visible
  }finally{parkedDetail(airCam.position)}
 };
 // Outside of the timed samples, use identical cameras and full resolution.
 // Keep the canvas readback out of production and out of the FPS measurements.
 window.lightShots=()=>{
  const shots={};
  const save=name=>{shots[name]=renderer.domElement.toDataURL('image/png').split(',')[1]};
  stopFlightMotion();flight.scale=quality.scale;setRideViewport(true,quality.scale);
  flight.yaw=.52;flight.pitch=.43;flight.dirty=true;flyFrame(0,performance.now());save('flight');
  leaveFlight();rideScale=quality.scale;roadBudget.tier=0;
  for(const rig of trailTraffic.pool)rig.root.visible=false;
  clearSpray();wipeLens();rideLook.center(true);
  for(const [label,s,fp,preset,angle] of [
   ['trail',marks[61]-5,false,0,0],['cockpit',marks[62],true,0,0],
   ['bike',launchS,false,0,1.08],['pool',pools[0][0]-3,false,2,0],
   ['grove',marks[74],false,0,0],['sunset',marks[61]-5,false,4,0],
   ['ridge',marks[45],false,4,0],['wet',pools[0][0]-3,true,1,0],['night',marks[61]-5,true,3,0]
  ]){
   if(preset===4&&typeof forestLight==='undefined')continue;
   wx=climateFor(preset,preset===1?.7:0);beamOn=!!wx.night;changeSky();
   firstView=fp;resetState(s);camReset=true;lastCull.x=Infinity;
   view(.016,p);forecastFrame(0);applyCoat(model,0);guideGroup.visible=false;
   if(label==='bike'){
    const h=p.heading+angle;
    camera.position.set(p.x-2.65*sin(h),p.height+1.03,p.z+2.65*cos(h));
    camera.lookAt(p.x,p.height+.94,p.z);camera.fov=46;camera.updateProjectionMatrix();cull()
   }
   if(label==='ridge'){
    camera.position.set(p.x,p.height+19,p.z);
    camera.lookAt(p.x-18,p.height+18,p.z+41);camera.fov=56;camera.updateProjectionMatrix();
    lastCull.x=Infinity;cull()
   }
   if(typeof forestFx!=='undefined')for(let i=0;i<55;i++)forestFx.frame(1/30,camera);
   shadowMoved=true;shadowStamp=waterStamp=mirrorStamp=-Infinity;
   world.updateMatrixWorld(true);drawRideFrame(.016,performance.now());save(label)
  }
  return shots
 };
 window.overlook=()=>{airCam.position.set(0,airFloor(0,0)+4,0);flight.pitch=.49;flight.dirty=true};
 window.raise=()=>{airCam.position.y=airFloor(airCam.position.x,airCam.position.z)+160;flight.dirty=true};
 window.atlasStatus=()=>{
  const tiles=flight.tiles,attrs=tiles[0].geometry.attributes;
  const stride=Object.values(attrs).reduce((n,a)=>n+a.itemSize*a.array.BYTES_PER_ELEMENT,0);
  const compact=attrs.position.array instanceof Int16Array;
  return {high:aerial.active,restored:tiles.every(t=>t.visible),tiles:tiles.length,
   fullBytes:tiles.length*stride*attrs.position.count,
   farBytes:tiles.length*((stride+(compact?6:0))*new Set(farIndex.array).size+farIndex.count*(compact?2:4))}
 };
 const fetchReal=window.fetch;
 window.fetch=async function(url,opts){
  const start=performance.now(),result=await fetchReal(url,opts);
  if(url==='/v1/room'&&opts?.body?.includes('"sync"')&&stats.on)stats.network.push([performance.now()-start,Number(result.headers.get('X-Length'))]);
  return result
 }
}
function metrics(stage,{samples:s,network:n,longTasks,costs,tally,lookups,lookupMax,pulse},hostGaps){
 const q=(a,p)=>+a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)].toFixed(2);
 const times=[],lags=[],dev=[],jump=[],frames=[];
 let frozen=0;
 for(let i=1;i<s.length;i++){
  const [time,at,x,z]=s[i],[prev,,px,pz]=s[i-1],dt=time-prev,d=Math.hypot(px-x,pz-z);
  times.push(dt);frames.push(s[i][4]);
  if(d<.0001)frozen++;
  jump.push(d-.0055*dt);
  const expected=trajectory(0,at);
  dev.push(Math.hypot(x-expected[0],z-expected[1]));
  // Phase on rider zero's known 11 m circle gives the displayed age of the remote pose.
  const actual=Math.atan2(x+21,z+33),phase=at*.0005-actual;
  lags.push(Math.atan2(Math.sin(phase),Math.cos(phase))*2000)
 }
 assert.ok(s.length>40&&n.length>5);
 const elapsed=s.at(-1)[0]-s[0][0];
 const actual=times.map((d,i)=>d+s[i+1][9]-s[i][9]),work=s.map(v=>v[4]-v[9]);
 const out={stage,requested:targetHz,meanMs:+(elapsed/times.length).toFixed(2),p50:q(times,.5),frames:s.length,seconds:+(elapsed/1000).toFixed(1),fps:+(1000*times.length/elapsed).toFixed(1),
  calls95:q(s.map(v=>v[5]),.95),triangles95:q(s.map(v=>v[10]),.95),
  p99:q(times,.99),over50:times.filter(d=>d>50).length,at100:times.filter(d=>d>=99.95).length,
  callback100:actual.filter(d=>d>=100).length,callback99:q(actual,.99),callbackMax:q(actual,1),outside99:q(actual.map((d,i)=>d-work[i]),.99),
  p95:q(times,.95),maxMs:q(times,1),lateStart95:q(s.map(v=>v[9]),.95),long100:times.filter(v=>v>100).length,frameWork95:q(frames,.95),cpu95:q(s.map(v=>v[4]-v[9]),.95),actors95:q(s.map(v=>v[11]),.95),triangles:q(s.map(v=>v[10]),.5),calls:q(s.map(v=>v[5]),.5),voices:q(s.map(v=>v[12]),1),clockSpanMs:+(q(s.map(v=>v[13]),1)-q(s.map(v=>v[13]),0)).toFixed(1),rigs:q(s.map(v=>v[6]),.5),closeMax:q(s.map(v=>v[14]),1),
  rtt50:q(n.map(v=>v[0]),.5),rtt95:q(n.map(v=>v[0]),.95),age50:q(lags,.5),age95:q(lags,.95),error95m:q(dev,.95),
  frozenPct:+(100*frozen/times.length).toFixed(2),excessMaxM:q(jump,1),bytes:q(n.map(v=>v[1]),.5),
  rideM:+Math.hypot(s[0][7]-s.at(-1)[7],s[0][8]-s.at(-1)[8]).toFixed(1)};
 // Keep adaptive fallback in the overall result. Split uninterrupted intervals
 // by effective target as well, excluding only transitions from the subgroups.
 if(targetHz===120){
  out.byTarget={};
  for(const [key,match] of [['full',n=>n===120],['lower',n=>n>0&&n<120],['fallback',n=>n<0]]){
   const spans=times.filter((_,i)=>match(s[i].at(-1))&&match(s[i+1].at(-1)));
   if(!spans.length)continue;
   const ms=spans.reduce((sum,v)=>sum+v,0);
   out.byTarget[key]={seconds:+(ms/1000).toFixed(2),fps:+(1000*spans.length/ms).toFixed(1),p95:q(spans,.95)}
  }
 }
 console.log(JSON.stringify(out));
 for(let i=1;i<s.length;i++){
  const from=s[i-1][0]+s[i-1][9],to=s[i][0]+s[i][9];
  if(to-from<99.95)continue;
  const stamps=[from,...pulse.filter(t=>t>from&&t<to),to];
  let gap=0;
  for(let j=1;j<stamps.length;j++)gap=Math.max(gap,stamps[j]-stamps[j-1]);
  console.log('timer',stage,i-1,'interval ms',Math.round(to-from),'ticks',stamps.length-2,'max gap ms',Math.round(gap))
 }
 if(elapsed>45000){
  const sections=[];
  for(let j=0;j<times.length;){
   let i=j;
   while(j<times.length&&s[j][0]-s[i][0]<30000)j++;
   const slice=times.slice(i,j);
   sections.push({s:Math.round((s[j][0]-s[i][0])/1000),fps:+(1000*(j-i)/(s[j][0]-s[i][0])).toFixed(1),
    p99:q(slice,.99),max:q(slice,1),long:slice.filter(ms=>ms>=99.95).length})
  }
  console.log('windows',stage,JSON.stringify(sections))
 }
 if(profile){
  console.log('driver',stage,lookups,'lookups, max ms',lookupMax.toFixed(1));
  console.log('costs',stage,JSON.stringify(Object.fromEntries(Object.entries(costs).map(([key,v])=>[key,v.map(n=>Math.round(n/tally))]))));
  const columns=['render','actors','labels','uploads','audioOverlay','gpu','geometry','programs','scale','secondary','heapMB'];
  const summary=Object.fromEntries(columns.map((k,i)=>{
   const v=s.map(a=>a[15][i]).filter(x=>x>=0);
   return [k,v.length?[q(v,.5),q(v,.95),q(v,1)]:null]
  }));
  const worst=actual.map((ms,i)=>[i+1,+ms.toFixed(1),+work[i].toFixed(1),...s[i][15].map(n=>+n.toFixed(2))]).sort((a,b)=>b[1]-a[1]).slice(0,6);
  console.log('profile',stage,JSON.stringify({summary,worst}))
 }
 assert.ok(out.voices<=8,'remote sound sources grew with the roster');
 if(stage==='pack'||stage==='ride')assert.ok(out.calls>2&&out.triangles>1000,'only the lens pass was counted');
 if(stage==='pack')assert.ok(out.rigs>=40,'crowd is out of view');
 for(let i=0;i<times.length;i++)if(times[i]>=99.95||actual[i]>=100){
  const end=s[i+1][1]-work[i+1],start=end-actual[i];
  const overlap=Math.max(0,...hostGaps.map(([a,b])=>Math.min(end,b)-Math.max(start,a+50)));
  const task=Math.max(0,...longTasks.map(([a,d])=>Math.min(end,a+d)-Math.max(start,a)));
  console.log('slow ms RAF/work/late/callback/host/task',i,
   ...[times[i],work[i],s[i+1][9],actual[i],overlap,task].map(Math.round))
 }
 assert.ok(Math.abs(out.age50)<1400&&out.error95m<8,'check remote identity and pose clock');
 if(stage==='ride'){
  assert.ok(out.rideM>8,'viewed rider should travel');
  if(convoy)assert.ok(out.rigs>=5&&out.closeMax>0,'convoy out of view')
 }
}
(async()=>{
 const {room,createRoom}=await import('./hosting/room-fixture.mjs');
 const code=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',s=>s+'('+observe.toString()+')('+profile+');')
  .replace('roomEvents.add(e);moveCue(e,f,true)',s=>s+';window.watchCue(e)')
  .replace('const group=bodies&&','const group=!window.soloBodies&&bodies&&')
  .replace('await trailTraffic.prepareRoom();','{const before=performance.now();await trailTraffic.prepareRoom();window.poolMs=performance.now()-before}')
  .replace('function frame(time,eye=p,high=false){',s=>s+'const startActors=performance.now();')
  .replace(/(trailTraffic\.update\(eye,actors,high\);[\s\S]*?)(\n }\n function labels\(\))/,'$1 window.actorsMs=performance.now()-startActors;$2')
  // Three normally resets per render, so the final phone composite alone reports 1 draw.
  // Reset once per measured frame, counting shadows, secondary views, world and composite.
  .replace('function tick(time){',`function tick(time){
   if(!window.run?.on)return measuredTick(time);
   const reset=renderer.info.autoReset;
   renderer.info.autoReset=false;renderer.info.reset();
   try{
    window.frameStart=performance.now();window.beginFrame?.(time);
    const before=frameRate.frames;
    measuredTick(time);
    if(before!==frameRate.frames)recordFrame(time);
    else window.endFrame?.(time,false)
   }finally{renderer.info.autoReset=reset}
  }
  function measuredTick(time){`);
 assert.ok(code.includes('siteRoom=true')&&code.includes('recordFrame(time)')&&code.includes('window.actorsMs=performance.now()'),'build the Beta client before running the room benchmark');
 const args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'];
 if(process.argv.includes('--throughput')){
  console.log('Uncapped browser throughput only, not monitor scanout');
  args.push('--disable-frame-rate-limit')
 }
 const browser=await chromium.launch({channel:'chrome',args});
 try{
 for(const mobile of process.argv.includes('--phone')?[true]:process.argv.includes('--desktop')?[false]:[true,false]){
  starts.clear();beep=-1;pack=packMotion=null;let following=false;
  const {db,DB}=createRoom(),peers=[],errors=[];
  let serial=0,origin,live=false,roomAlias,roomKit,lastSent=0,maxGap=0;
  const post=body=>room(new Request(origin+'/v1/room',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),DB);
  const server=http.createServer(async(req,res)=>{
   try{
    const path=new URL(req.url,origin).pathname;
    if(path==='/v1/room'){
     const chunks=[];for await(const c of req)chunks.push(c);
     const data=chunks.length?JSON.parse(Buffer.concat(chunks)):null;
     if(data?.type==='join'){roomAlias=data.name;roomKit=data.kit}
     if(data?.type==='sync'){live=true;if(following)followBike(data.pose)}
     if(data)assert.doesNotMatch(JSON.stringify(data),/TestRider|aviator-3|prospect/,'account or gear sent to room');
     const lag=data?.type==='sync'?[22,32,15,37,28,22,16,35,18,48,24,20,29,34,22,17,24,20,30,19][serial++%20]:10;
     await new Promise(r=>setTimeout(r,lag));
     const r=data?await post(data):await room(new Request(origin+path),DB);
     const text=await r.text();
     await new Promise(r=>setTimeout(r,lag+(serial%20===0&&data?.type==='sync'?360:0)));
     res.writeHead(r.status,{'Content-Type':'application/json','X-Length':Buffer.byteLength(text)});res.end(text);return
    }
    const key=path==='/'?'index.html':path.slice(1);
    if(!/^(index\.html|styles\.css|game\.js|three\.min\.js|previews\/\d+\.webp)$/.test(key)){res.writeHead(404);res.end();return}
    res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp'})[key.split('.').pop()]);
    res.end(key==='game.js'?code:fs.readFileSync('dist/'+key))
   }catch(e){errors.push(String(e));res.writeHead(500);res.end()}
  });
  server.listen(0,'127.0.0.1');await require('node:events').once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:{width:844,height:390}}:{viewport:{width:1280,height:720}});
  const timers=[];
  try{
   page.setDefaultTimeout(130000);
   page.on('console',msg=>{if(/Shader Error|INVALID_OPERATION|GL_INVALID|CONTEXT_LOST/i.test(msg.text())){
    if(!errors.length)console.error(msg.text().slice(0,1400));
    errors.push(msg.text().slice(0,200))
   }});
   page.on('pageerror',e=>{if(!errors.length)console.error(e.message);errors.push(e.message)});
   const outfit=['aviator-3','prospect','element','sepro','sg12','bomber','pro55','dual','el-pro'];
   await page.addInitScript(hz=>localStorage.setItem('ghk/frame-rate/1',String(hz)),targetHz);
   await page.addInitScript(items=>{
    localStorage.setItem('ghk/display-name','TestRider');
    localStorage.setItem('ghk/rider-kit/2',JSON.stringify({colors:Array(18).fill(0),hat:items[0],gear:items.slice(1)}))
   },outfit);
   await page.goto(origin);
   if(mobile)await page.click('#homeLater');
   await page.click('#introSkip');
   if(process.argv.includes('--sunset')){
    await page.click('#weatherSelect');await page.click('[data-light="sunset"]');await page.click('#accept')
   }
   await page.click('#onlineRide');await page.waitForSelector('#accept:enabled');
   const expectedAlias=await page.textContent('#roomName');
   assert.match(expectedAlias,/^林道客\d{4}$/);
   await page.click('#accept');
   assert.ok((await page.innerText('#confirmNote')).includes(expectedAlias));await page.click('#confirmOK');
   // Reserve the first launch slot for the viewed rider before filling the rest.
   await page.waitForFunction(()=>document.getElementById('hud').classList.contains('inRoom'));
   assert.equal(roomAlias,expectedAlias);
   assert.equal(roomKit,await page.evaluate(()=>catalog.saved()));
   const outfits=await page.evaluate(()=>Array.from({length:49},(_,n)=>{
    const {kitModels,kitFinishes,packOutfit,unpackOutfit,kitColorsFor}=window.catalog;
    const items=kitModels.map((list,i)=>list[(n+3*i)%list.length].id);
    const finishes=items.map((id,i)=>{
     const paints=kitFinishes[i][id];return {[id]:paints[(n+i)%paints.length].id}
    });
    const code=packOutfit(items,finishes),kit=unpackOutfit(code);
    if(!kit||kit.colors.some((v,i)=>v!==kitColorsFor(items,finishes)[i]))throw Error('kit roundtrip');
    return code
   }));
   // Optional render isolation. Only the 49 generators bypass the response fan-out.
   // The measured browser always goes through the real application and room handler.
   const feeds=renderOnly?['beta_room','beta_room_extra'].map(table=>
    db.prepare('UPDATE '+table+' SET pose=?,expires=? WHERE rider=?')):null;
   console.log(renderOnly?'Render isolation':'Full room handler');
   for(let i=0;i<49;i++){
    const peer=await (await post({type:'join',name:'測試'+i,bike:i%19,kit:outfits[i]})).json();
    assert.ok(peer.ticket);peers.push(peer);
    const submit=async()=>{
     const t=Date.now();
     if(!i){if(lastSent)maxGap=Math.max(maxGap,t-lastSent);lastSent=t}
     const pose=trajectory(i,t).map(v=>Math.round(v*1000)/1000);
     if(feeds){
      const result=feeds[peer.ticket.startsWith('x')?1:0].run(JSON.stringify(pose),t+18000,peer.id);
      assert.equal(result.changes,1);return
     }
     if(starts.has(i))pose.push(starts.get(i));
     const horn=i===beep;if(horn)beep=-1;
     const r=await post({type:'sync',ticket:peer.ticket,pose,horn});
     if(r.status!==200)errors.push('sync '+r.status);
     await r.arrayBuffer()
    };
    timers.push(setInterval(()=>{if(live)submit().catch(e=>errors.push(String(e)))},142+i%12*3))
   }
   if(mobile)await page.click('#chooseArrows');
   await page.waitForSelector('#hud.inRoom:not([hidden])');
   await page.waitForFunction(()=>document.getElementById('roomCount').textContent==='線上 50 人');
   console.log(mobile?'Phone 844x390':'Desktop 1280x720',await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL'
   }));
   const trace=tracing?await require('./ride-trace.cjs')(page,!process.argv.includes('--gpu-events')):null;
   const memoryProbe=process.argv.includes('--memory')?await page.context().newCDPSession(page):null;
   async function sample(name){
    const main=name==='ride'||name==='flight';
    phaseOrigin=Date.now();
    if(trace&&main)await trace.start();
    await page.waitForTimeout(1700);
    const hostGaps=[];
    let minFree=Infinity,host=Date.now(),maxHost=0;
    const probe=setInterval(()=>{
     const now=Date.now();
     if(now-host>65)hostGaps.push([host,now]);
     maxHost=Math.max(maxHost,now-host);host=now;
     minFree=Math.min(minFree,freemem())
    },50);
    probe.unref();maxGap=0;
    await page.evaluate(()=>{run.samples=[];run.network=[];run.longTasks=[];run.pulse=[];run.lookups=run.lookupMax=0;run.on=true});
    const duration=Number(process.env['ROOM_'+name.toUpperCase()+'_SECONDS']||(main?focus:seconds));
    await page.waitForTimeout(duration*1000);
    clearInterval(probe);
    console.log("peer max send gap",maxGap,"max host timer delay ms",maxHost-50,"min available MiB",Math.round(minFree/1048576));
    metrics(name,await page.evaluate(()=>{run.on=false;return run}),hostGaps);
    const rate=await page.evaluate(()=>{run.samples.length=run.pulse.length=run.network.length=0;return reportRate()});
    console.log('rate',name,JSON.stringify(rate));
    assert.equal(rate.preference,targetHz);
    if(trace&&main)await trace.stop();
    if(memoryProbe){
     // Sample outside the timed frames. Report JS and external storage separately.
     await memoryProbe.send('HeapProfiler.collectGarbage');
     const {usedSize,backingStorageSize}=await memoryProbe.send('Runtime.getHeapUsage');
     const mb=v=>+(v/1048576).toFixed(2);
     console.log('memory',JSON.stringify({stage:name,heap:mb(usedSize),backing:mb(backingStorageSize),...await page.evaluate(()=>run.resources())}))
    }
    if(profile||name==='high')console.log("buffers",name,JSON.stringify(await page.evaluate(()=>buffers())));
    if(process.env.ROOM_SHOTS){
     fs.mkdirSync(process.env.ROOM_SHOTS,{recursive:true});
     await page.screenshot({path:process.env.ROOM_SHOTS+'/'+(mobile?'phone':'desktop')+'-'+name+'.png',scale:'css'})
    }
    assert.deepEqual(errors.slice(0,4),[])
   }
   await page.waitForFunction(()=>state()[0]==='ride');
   if(process.argv.includes('--sunset'))assert.equal(await page.getAttribute('body','data-sky'),'sunset');
   async function captureLight(){
    const folder=process.env.LIGHT_SHOTS;
    fs.mkdirSync(folder,{recursive:true});
    const shots=await page.evaluate(()=>lightShots());
    for(const [name,data] of Object.entries(shots))fs.writeFileSync(folder+'/'+name+'.png',Buffer.from(data,'base64'));
    console.log('Recorded',Object.keys(shots))
   }
   if(process.env.LIGHT_SHOTS&&process.argv.includes('--photo-only')){
    await page.click('#rideFly');await page.waitForFunction(()=>state()[0]==='fly');
    await page.evaluate(()=>{overlook();raise()});await page.waitForTimeout(800);
    await captureLight();assert.deepEqual(errors.slice(0,4),[]);continue
   }
   await page.keyboard.press('KeyV');
   const kit=await page.evaluate(()=>inspectRoom());
   assert.deepEqual(kit.items,outfit);assert.ok(kit.third);
   console.log('garage + room',JSON.stringify(kit));
   assert.ok(kit.kitBuffers<100&&kit.kitBytes>0,'same outfit duplicated across bikes');
   async function checkAudio(mode){
    if(renderOnly)return;
    await page.waitForTimeout(1400);
    const index=await page.evaluate(()=>selectPeer());
    assert.ok(index>=0);
    const start=mode==='ride'?'cold':'warm';
    await page.waitForFunction(()=>roomPeak()>.0001,null,{timeout:5000});
    starts.set(index,mode==='ride'?1:-2);beep=index;
    await page.waitForTimeout(2050);
    const events=await page.evaluate(m=>observedCues.filter(e=>e.mode===m),mode);
    console.log('room audio',mode,events);
    for(const type of [start,'horn']){
     const matches=events.filter(e=>e.name==='測試'+index&&e.type===type);
     assert.ok(matches.length===1&&matches[0].peak>.0001,'expected one audible '+type+' during '+mode)
    }
   }
   pack=kit.origin;await checkAudio('ride');await sample('pack');
   const worn=await page.evaluate(()=>catalog.actors.map(r=>{
    let count=0;
    if(r.detail)r.detail.root.traverse(o=>{if(o.kitSource)count++});
    return [+r.name.slice(2),r.kit?.code,count,r.motor?.root.parent?r.motor.index:null]
   }));
   console.log('distinct outfits',new Set(outfits).size,'full detail',worn.filter(a=>a[2]===21).length);
   assert.ok(worn.every(([n,code])=>outfits[n]===code)&&worn.some(a=>a[2]===21)&&worn.some(a=>!a[2]),'near kit, remote ID or LOD');
   const bikes=worn.filter(r=>r[3]!=null);
   assert.ok(bikes.length>0&&bikes.every(([i,,,model])=>model===i%19),'full motorcycle must match rider');
   const banks=await page.evaluate(()=>soundBanks());
   console.log('full bikes',bikes.length,banks);
   assert.equal(banks.ready,19);assert.equal(banks.banks,19);assert.ok(banks.looped>0&&banks.looped<=3);
   const match=await page.evaluate(()=>compareBodies());
   console.log('frozen pose',match);
   const suits=await page.evaluate(()=>compareBodies(true));
   console.log('frozen garments',suits);
   assert.ok(suits.batched>0&&suits.batched*10<suits.draws&&suits.ink>500&&suits.changed<suits.ink*.025,'close outfit rendering');
   if(process.argv.includes('--shots'))await page.screenshot({path:'dist/pack-'+(mobile?'phone':'desktop')+'.png',scale:'css'});
   assert.ok(match.draws+bikes.length>=40&&match.batched===2&&match.ink>500&&match.changed<match.ink*.025,'mounted rider rendering');
   pack=null;following=convoy;
   await page.keyboard.press('KeyV');
   await page.keyboard.press('KeyE');await page.waitForTimeout(1800);
   await page.click('#pilot');await page.waitForTimeout(800);
   console.log('start',await page.evaluate(()=>state()));
   await sample('ride');console.log('end',await page.evaluate(()=>state()));
   const cockpit=await page.evaluate(()=>compareCockpit());
   if(cockpit){
    console.log('clipped cockpit',JSON.stringify(cockpit));
   }
   following=false;packMotion=null;
   await page.click('#rideFly');await page.waitForSelector('#loader',{state:'hidden'});
   await page.waitForFunction(()=>state()[0]==='fly');await page.evaluate(()=>overlook());
   // Resetting the convoy moves peers back to their flight paths. Wait for
   // fresh poses at the new camera before sending a start (stale starts are
   // intentionally ignored on reconnect). This precedes the timed sample.
   if(!renderOnly)await page.waitForFunction(()=>catalog.actors.some(r=>
    r.range<14**2&&r.history.length>1&&r.history.at(-2).time>Date.now()-650));
   await checkAudio('fly');
   await page.keyboard.down('ArrowRight');await sample('flight');
   await page.evaluate(()=>raise());await sample('high');
   const atlas=await page.evaluate(()=>atlasStatus());
   console.log('atlas',JSON.stringify(atlas));
   assert.ok(atlas.high&&atlas.restored&&atlas.farBytes<atlas.fullBytes/3,'high atlas or close terrain');
   if(!renderOnly)assert.ok(await page.evaluate(()=>roomPeak()<.00001&&soundBanks().active===0),'silent when high');
   console.log('frozen motorcycles',await page.evaluate(()=>compareBikes()));
   const parked=await page.evaluate(()=>checkParked());
   if(parked)assert.deepEqual(parked,[[true,false],[false,true],[false,true],[true,false]]);
   if(cockpit)assert.ok(cockpit.every(c=>!c.changed&&c.before>=c.after)&&cockpit.some(c=>c.before>c.after));
   if(process.env.LIGHT_SHOTS)await captureLight();
   assert.deepEqual(errors.slice(0,4),[])
  }finally{
   for(const timer of timers)clearInterval(timer);
   await page.close();server.close();server.closeAllConnections();db.close()
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
