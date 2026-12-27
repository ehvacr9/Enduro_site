// Built Beta client + real room handler + in-memory SQLite. No live players or public requests.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const seconds=Number(process.env.ROOM_SECONDS||18);
const renderOnly=process.argv.includes('--render-only');
// Reproducible crowd in front of the third-person camera. Rider zero remains the latency probe.
let pack,beep=-1;
const starts=new Map();
function trajectory(i,ms){
 if(pack&&i){
  const [x,z,yaw]=pack,t=ms*.001+i*1.3;
  const d=4+Math.floor((i-1)/6)*4+1.4*Math.cos(t),u=((i-1)%6-2.5)*2.2+1.4*Math.sin(t);
  return [x+u*Math.cos(yaw)+d*Math.sin(yaw),z+u*Math.sin(yaw)-d*Math.cos(yaw),
   Math.atan2(Math.cos(yaw+t),-Math.sin(yaw+t)),1.4,.12,.1,0,0,0,0,2600,.2,0]
 }
 const t=ms*.0005+i*2.4,rad=11+i%5;
 return [((i%7)-3)*7+rad*Math.sin(t),-12+(Math.floor(i/7)-3)*7+rad*Math.cos(t),
  Math.atan2(Math.cos(t),Math.sin(t)),.5*rad,.12,.1,0,0,0,0,4400,.38,0]
}
function observe(){
 const stats=window.run={samples:[],network:[]};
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
 window.inspectRoom=()=>{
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
   items:model.rider.items,third:!firstView,origin:[p.x,p.z,p.heading],poolMs:window.poolMs}
 };
 // Render the same frozen pose both ways, including the actual shaders and livery.
 window.compareBodies=()=>{
  const w=640,h=320,target=new T.WebGLRenderTarget(w,h),old=renderer.getRenderTarget();
  const masks=new Map(),layers=camera.layers.mask,visible=publicRoom.actors.map(r=>r.rig.parts.body.visible);
  world.traverse(o=>{
   if(o.isLight||o.geometry?.attributes.riderPart){
    masks.set(o,o.layers.mask);o.layers.enable(29)
   }
  });
  function capture(which){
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
   for(const [o,mask] of masks)o.layers.mask=mask;
   camera.layers.mask=layers;renderer.setRenderTarget(old);target.dispose()
  }
 };
 window.recordFrame=time=>{
  if(!stats.on)return;
  const r=publicRoom.actors.find(a=>a.name==='測試0');
  if(!r||publicRoom.actors.length!==49)throw Error('not full');
  const now=Date.now();
  stats.samples.push([time,now,r.x,r.z,performance.now()-time,renderer.info.render.calls,publicRoom.actors.filter(r=>r.rig?.root.visible).length,p.x,p.z,window.frameStart-time,renderer.info.render.triangles,window.actorsMs,trailTraffic.pool.filter(o=>o.voice).length+idleMotors.length,performance.timeOrigin+performance.now()-now,publicRoom.actors.filter(r=>r.detail?.root.parent&&r.rig.root.visible).length])
 };
 window.state=()=>[mode,p.x,p.z,p.stalled,p.v,!!p.pilot,p.cranking,plan.free];
 window.overlook=()=>{airCam.position.set(0,airFloor(0,0)+4,0);flight.pitch=.49;flight.dirty=true};
 window.raise=()=>{airCam.position.y=airFloor(airCam.position.x,airCam.position.z)+160;flight.dirty=true};
 const fetchReal=window.fetch;
 window.fetch=async function(url,opts){
  const start=performance.now(),result=await fetchReal(url,opts);
  if(url==='/v1/room'&&opts?.body?.includes('"sync"')&&stats.on)stats.network.push([performance.now()-start,Number(result.headers.get('X-Length'))]);
  return result
 }
}
function metrics(stage,{samples:s,network:n}){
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
 const out={stage,frames:s.length,seconds:+(elapsed/1000).toFixed(1),fps:+(1000*times.length/elapsed).toFixed(1),
  p95:q(times,.95),maxMs:q(times,1),lateStart95:q(s.map(v=>v[9]),.95),long100:times.filter(v=>v>100).length,frameWork95:q(frames,.95),cpu95:q(s.map(v=>v[4]-v[9]),.95),actors95:q(s.map(v=>v[11]),.95),triangles:q(s.map(v=>v[10]),.5),calls:q(s.map(v=>v[5]),.5),voices:q(s.map(v=>v[12]),1),clockSpanMs:+(q(s.map(v=>v[13]),1)-q(s.map(v=>v[13]),0)).toFixed(1),rigs:q(s.map(v=>v[6]),.5),closeMax:q(s.map(v=>v[14]),1),
  rtt50:q(n.map(v=>v[0]),.5),rtt95:q(n.map(v=>v[0]),.95),age50:q(lags,.5),age95:q(lags,.95),error95m:q(dev,.95),
  frozenPct:+(100*frozen/times.length).toFixed(2),excessMaxM:q(jump,1),bytes:q(n.map(v=>v[1]),.5),
  rideM:+Math.hypot(s[0][7]-s.at(-1)[7],s[0][8]-s.at(-1)[8]).toFixed(1)};
 console.log(JSON.stringify(out));
 assert.ok(out.voices<=8,'remote sound sources grew with the roster');
 if(stage==='pack')assert.ok(out.rigs>=40,'crowd is out of view');
 for(let i=0;i<times.length;i++)if(times[i]>100)console.log('slow frame ms, previous work ms, next late start ms',
  Math.round(times[i]),Math.round(s[i][4]-s[i][9]),Math.round(s[i+1][9]));
 assert.ok(Math.abs(out.age50)<1400&&out.error95m<8,'check remote identity and pose clock');
 if(stage==='ride')assert.ok(out.rideM>8,'viewed rider should travel');
}
(async()=>{
 const {room,createRoom}=await import('./hosting/room-fixture.mjs');
 const code=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',s=>s+'('+observe.toString()+')();')
  .replace('roomEvents.add(e);moveCue(e,f,true)',s=>s+';window.watchCue(e)')
  .replace('const group=bodies&&','const group=!window.soloBodies&&bodies&&')
  .replace('await trailTraffic.prepareRoom();','{const before=performance.now();await trailTraffic.prepareRoom();window.poolMs=performance.now()-before}')
  .replace('function frame(time,eye=p,high=false){',s=>s+'const startActors=performance.now();')
  .replace(/(trailTraffic\.update\(eye,actors,high\);[\s\S]*?)(\n }\n function labels\(\))/,'$1 window.actorsMs=performance.now()-startActors;$2')
  .replace('function tick(time){','function tick(time){window.frameStart=performance.now();')
  .replace('requestAnimationFrame(tick)\n}',"if(mode==='ride'||mode==='fly')recordFrame(time);requestAnimationFrame(tick)\n}");
 assert.ok(code.includes('siteRoom=true')&&code.includes('recordFrame(time)')&&code.includes('window.actorsMs=performance.now()'),'build with node build.mjs --beta 48');
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 for(const mobile of process.argv.includes('--phone')?[true]:process.argv.includes('--desktop')?[false]:[true,false]){
  starts.clear();beep=-1;pack=null;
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
     if(data?.type==='sync')live=true;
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
   page.on('console',msg=>{if(/Shader Error|INVALID_OPERATION|GL_INVALID|CONTEXT_LOST/i.test(msg.text()))errors.push(msg.text().slice(0,200))});
   page.on('pageerror',e=>{if(!errors.length)console.error(e.message);errors.push(e.message)});
   const outfit=['aviator-3','prospect','element','sepro','sg12','bomber','pro55','dual','el-pro'];
   await page.addInitScript(items=>{
    localStorage.setItem('ghk/display-name','TestRider');
    localStorage.setItem('ghk/rider-kit/2',JSON.stringify({colors:Array(18).fill(0),hat:items[0],gear:items.slice(1)}))
   },outfit);
   await page.goto(origin);await page.click('#introSkip');
   await page.click('#onlineRide');await page.waitForSelector('#accept:enabled');
   const expectedAlias=await page.textContent('#roomName');
   assert.ok(expectedAlias&&expectedAlias!=='TestRider');
   await page.click('#accept');await page.click('#confirmOK');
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
   async function sample(name){
    await page.waitForTimeout(1700);
    maxGap=0;
    await page.evaluate(()=>{run.samples=[];run.network=[];run.on=true});
    await page.waitForTimeout(seconds*1000);
    console.log("peer max send gap",maxGap);
    metrics(name,await page.evaluate(()=>{run.on=false;return run}));
    assert.deepEqual(errors.slice(0,4),[])
   }
   await page.waitForFunction(()=>state()[0]==='ride');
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
    if(r.detail)r.detail.root.traverse(o=>{if(o.kitVariant)count++});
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
   if(process.argv.includes('--shots'))await page.screenshot({path:'dist/pack-'+(mobile?'phone':'desktop')+'.png',scale:'css'});
   assert.ok(match.draws+bikes.length>=40&&match.batched===2&&match.ink>500&&match.changed<match.ink*.025,'mounted rider rendering');
   pack=null;
   await page.keyboard.press('KeyV');
   await page.keyboard.press('KeyE');await page.waitForTimeout(1800);
   await page.click('#pilot');await page.waitForTimeout(800);
   console.log('start',await page.evaluate(()=>state()));
   await sample('ride');console.log('end',await page.evaluate(()=>state()));
   await page.click('#rideFly');await page.waitForSelector('#loader',{state:'hidden'});
   await page.waitForFunction(()=>state()[0]==='fly');await page.evaluate(()=>overlook());
   await checkAudio('fly');
   await page.keyboard.down('ArrowRight');await sample('flight');
   await page.evaluate(()=>raise());await sample('high');
   if(!renderOnly)assert.ok(await page.evaluate(()=>roomPeak()<.00001&&soundBanks().active===0),'silent when high')
  }finally{
   for(const timer of timers)clearInterval(timer);
   await page.close();server.close();server.closeAllConnections();db.close()
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
