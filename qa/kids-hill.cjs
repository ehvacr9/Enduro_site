// Desktop only. Uses Playwright from the existing QA harness, never sets a phone profile.
// Run after node build.mjs. --base exercises the unmodified fallback of the same build.
const {chromium}=require('./iphone/node_modules/playwright');
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const basic=process.argv.includes('--base'),repeat=process.argv.includes('--perf-only');
const folder='test-results/kids/'+(basic?'fallback':repeat?'repeat':'desktop');
fs.mkdirSync(folder,{recursive:true});

function fixture(){
 const stepFrame=tick;
 let sweep;
 tick=t=>{
  if(!sweep)return stepFrame(t);
  const {id,n,i,finishTest,rows}=sweep;
  if(mode!=='ride')throw Error(mode);
  const s=id===0?mix(marks[115]-14,marks[116]+9,clamp(i/n)):span(26,clamp(i/n)),q=at(s);
  Object.assign(p,{x:q.x,z:q.z,s,d:0,v:4.5,gear:1,heading:q.heading,neutral:false,stalled:false,slip:0,lean:0,rollRate:0,risk:0,fall:0,stun:0,air:false});
  contactRide(0,true);rememberRide();renderer.info.autoReset=false;renderer.info.reset();
  const start=performance.now();stepFrame(t);
  const cpu=performance.now()-start;
  if(!renderer.info.render.calls)return;
  if(i>=0)rows.push([start,cpu,renderer.info.render.calls,renderer.info.render.triangles,rideScale]);
  if(++sweep.i>n){
   const mean=k=>+(rows.reduce((a,v)=>a+v[k],0)/rows.length).toFixed(2);
   const gaps=rows.slice(1).map((q,j)=>q[0]-rows[j][0]).sort((a,b)=>a-b);
   sweep=null;renderer.info.autoReset=true;
   finishTest({id,n,fps:+(n*1000/(rows.at(-1)[0]-rows[0][0])).toFixed(1),p95:+gaps[Math.floor(n*.95)].toFixed(1),
    long:gaps.filter(q=>q>=100).length,cpu:mean(1),calls:mean(2),tri:mean(3),scale:mean(4),webgl:renderer.getContext().getError()})
  }
 };
 const trees=()=>world.children.filter(o=>o.name.startsWith('兒童坡 '));
 window.hillQA={
  state:()=>mode,
  info(){
   const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   // Both old timber signs were part of the shared scenery list. They should
   // no longer exist even when the camera is outside their culling distance.
   const signs=[marks[115]-8.2,marks[117]-8.2].filter((s,i)=>{
    const [x,,z]=xyz(s,(i?-1:1)*(width(s)+.78));
    return sections.some(m=>Math.hypot(m.position.x-x,m.position.z-z)<.01)
   });
   return {viewport:[innerWidth,innerHeight],gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    riders:trailTraffic.riders.length,signs,loaded:[...new Set(trees().map(m=>m.name))]}
  },
  place(id,u){
   clearKeys();resetState(id===0?marks[115]+u:span(26,u));started=true;
   rememberRide();if(!plan.free)p.nav=closestRoute(p.x,p.z,false);camReset=true
  },
  // Fixed pose and wind. A single screenshot misses the frame directly after
  // a sun refresh. Read each pass before the browser discards the WebGL buffer.
  shadowSequence(){
   const eye=mode==='fly'?airCam:camera,tiles=mode==='fly'?flight.nearTiles:rideTiles;
   const canvas=document.createElement('canvas'),w=canvas.width=320,h=canvas.height=180;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const src=renderer.domElement,vp=renderer.getViewport(new T.Vector4()),ratio=renderer.getPixelRatio();
   const sw=Math.round(vp.z*ratio),sh=Math.round(vp.w*ratio);
   function capture(){
    renderTrailView(eye,tiles);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(src,0,src.height-sh,sw,sh,0,0,w,h);
    return ctx.getImageData(0,0,w,h).data
   }
   renderer.shadowMap.needsUpdate=true;
   const sun=capture(),first=capture(),next=capture();
   let missing=0,changed=0;
   for(let i=0;i<first.length;i+=4){
    if(first[i+3]<240||Math.max(first[i],first[i+1],first[i+2])<6)missing++;
    for(let k=i;k<i+3;k++)if(Math.abs(first[k]-next[k])>20||Math.abs(sun[k]-next[k])>20){
     changed++;break
    }
   }
   return {changed,missing,pixels:w*h,error:renderer.getContext().getError()}
  },
  sweep(id,n){return new Promise(finishTest=>{
   window.hillQA.place(id,id===0?-14:0);sweep={id,n,i:-55,rows:[],finishTest}
  })},
  weather(id){
   wx=climateFor(id,id===1?.7:0);beamOn=wx.night||wx.rain>0;weatherUI();changeSky();
   window.hillQA.place(0,4)
  },
  async fly(){
   await enterFlight(false);
   if(mode!=='fly')throw Error('Flight failed');
   placeFlight({x:73,y:getHeight(73,52)+4,z:52,yaw:-Math.PI/2+.16,pitch:.08})
  },
  status(){
   return {mode,visible:trees().filter(o=>o.visible&&o.count).map(o=>o.name),error:renderer.getContext().getError()}
  }
 }
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',e=>{
   if(e.type()==='error'||e.text().includes('兒童坡沿用')){console.error(e.text().slice(0,850));errors.push(e.text())}
  });
  page.setDefaultTimeout(240000);
  await page.route(/^https?:/,r=>r.abort());
  const entry='thumbnails();choose(0);';
  let source=fs.readFileSync('dist/game.js','utf8')
   .replace('trailTraffic.startRide(publicRoom.active);','trailTraffic.startRide(publicRoom.active,46013);')
   .replace(entry,()=> '('+fixture.toString()+')();'+entry);
  if(basic)source=source.replace('prepareField(),kidsHill.load()','prepareField(),null');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:source}));
  await page.goto(pathToFileURL('dist/index.html').href);
  for(const selector of ['#introSkip','#routeSelect','#twForest','[data-route="0"]','#lockRoute','#start'])await page.click(selector);
  await page.waitForFunction(()=>hillQA.state()==='ride'||document.querySelector('#loader.failed'));
  assert.equal(await page.evaluate(()=>hillQA.state()),'ride');
  await page.waitForSelector('#countdown',{state:'hidden'});await page.keyboard.press('e');
  await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
  const info=await page.evaluate(()=>hillQA.info());
  console.log(info);assert.equal(info.loaded.length,basic?0:15);assert.deepEqual(info.signs,[]);
  const shot=async name=>{
   await page.waitForTimeout(750);
   await page.screenshot({path:folder+'/'+name+'.png'});
   const r=await page.evaluate(()=>hillQA.status());
   assert.equal(r.error,0);
   if(!basic)assert.ok(r.visible.includes('兒童坡 Stem')&&r.visible.includes('兒童坡 Fern0'),name)
   if(!basic){
    const s=await page.evaluate(()=>hillQA.shadowSequence());
    console.log(name,'shadow sequence',s);
    assert.equal(s.error,0);
    assert.ok(s.missing<s.pixels*(name==='night'?.7:.1),name+' blank frame');
    assert.ok(s.changed<s.pixels*.001,name+' flicker after shadow refresh')
   }
  };
  for(const [name,id,u] of [['entry',0,-7],['face',0,4],['crest',0,16],['spur',26,.24]]){
   await page.evaluate(([id,u])=>hillQA.place(id,u),[id,u]);await shot(name)
  }
  const rows=[];
  for(const id of [0,26]){
   const r=await page.evaluate(id=>hillQA.sweep(id,id===0?420:300),id);
   console.log(r);assert.equal(r.webgl,0);rows.push(r)
  }
  fs.writeFileSync(folder+'/perf.json',JSON.stringify({info,rows},null,2));
  if(repeat){assert.deepEqual(errors,[]);return}
  for(const [id,label] of [[4,'dusk'],[1,'rain'],[2,'mud'],[3,'night'],[0,'sun']]){
   await page.evaluate(id=>hillQA.weather(id),id);await shot(label)
  }
  await page.evaluate(()=>hillQA.fly());await shot('flight');
  assert.deepEqual(errors,[]);
  console.log('Passed both lines, changing light, wet surface and low flight')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
