const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
function probeWater(){
 // 只有測試會讀回一個像素，讓計時包含送到 GPU 的工作。
 const gl=renderer.getContext(),pixel=new Uint8Array(4),stats=[];
 const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 function sample(label,run){
  const t=performance.now(),reset=renderer.info.autoReset;
  if(label!=='start'){renderer.info.autoReset=false;renderer.info.reset()}
  try{run();flush()}finally{renderer.info.autoReset=reset}
  stats.push({label,ms:Math.round(performance.now()-t),programs:renderer.info.programs.length,textures:renderer.info.memory.textures,
   drops:lensDrops.length,factor:reflectFactor.value,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
 }
 flush();sample('start',()=>{});
 const initial={w:lensBuffer?.width,h:lensBuffer?.height,drops:lensDrops.length};
 resetState(pools[0][0]-10);view(.01);forecastFrame(0);
 sample('approach',()=>renderRide(.016));
 for(let i=0;i<3;i++)sample('reflection '+i,()=>reflectTrail(performance.now()+i*100));
 for(let i=0;i<3;i++)sample('splash '+i,()=>{wipeLens();p.splash=1;renderRide(.016)});
 wipeLens();
 camera.rotateY(Math.PI);reflectTrail(performance.now()+500);
 const skipped=reflectFactor.value===0;
 camera.rotateY(-Math.PI);
 for(let i=0;i<sprayLimit;i++)spray(2);
 animateSpray(.016);
 sample('full spray',()=>renderRide(.016));
 clearSpray();
 for(let i=0;i<3;i++)sample('dry '+i,()=>renderRide(.016));
 // 模擬輪胎第一次切入水面，驗證物理事件也確實會把水滴送到風鏡。
 resetState(pools[0][0]);p.v=9;
 trailForces(step,p.v);
 sample('crossing',()=>renderRide(.016));
 wipeLens();
 // Wrap several times, expire alternate drops, then reuse every vacant slot.
 const slots=new Set(lensSlots),active=()=>Array.from({length:lensDrops.length},(_,i)=>
   lensSlots[(i+lensDrops.head)%lensSlots.length]);
 for(let i=0;i<913;i++)addDroplet(true);
 if(lensDrops.length!==294||lensDrops.head!==913%294)throw Error('Lens capacity');
 const survivors=active().filter((d,i)=>{if(i%2)d.life=0;return i%2===0});
 renderRide(0);
 if(lensDrops.length!==147||active().some((d,i)=>d!==survivors[i]))throw Error('Lost lens order');
 for(let i=0;i<147;i++)addDroplet();
 if(new Set(active()).size!==294||active().some(d=>!slots.has(d)))throw Error('Reused active lens slot');
 wipeLens();
 firstView=false;clearSpray();
 const [s,,length]=pools[0];
 resetState(s-length);p.v=5;trailForces(step,p.v);
 const entry=p.wakes[0].wet&&!p.wakes[1].wet;
 clearSpray();resetState(s+length);p.v=5;trailForces(step,p.v);
 const exit=!p.wakes[0].wet&&p.wakes[1].wet;
 clearSpray();resetState(s);p.v=5;
 trailForces(step,p.v);view(.016);animateSpray(.016);
 const wet=()=>p.wakes.every(w=>w.wet)&&sprayCloud.count>0&&tyreRipples.value.filter(v=>v.z<.64).length>=2;
 const manual=wet();
 sample('chase',()=>renderRide(.016));
 clearSpray();resetState(pools[0][0]);p.v=5;
 const node=plan.nodes.reduce((a,n)=>abs(n.s-p.s)<abs(a.s-p.s)?n:a);
 p.pilot=trailTraffic.driverAt(plan,node.metres);
 pilotStep(step);
 animateSpray(.016);
 const pilot=!!p.pilot&&wet()&&p.surface===2;
 animateSpray(1);
 const dry=!sprayCloud.count&&tyreRipples.value.every(v=>v.z>=.64);
 const day=climateFor(0,0),sunset=climateFor(4,0);
 for(const key of ['id','rain','soak','film','mire','night','level','groove'])
  if(day[key]!==sunset[key])throw Error('Sunset physics or score drift: '+key);
 if(!sunset.sunset||sunset.id!==0||climateNames.length!==4)throw Error('Changed collection keys');
 const eye=camera.position.clone();
 for(const id of [4,1,2,3,0]){
  wx=climateFor(id,.7);changeSky();
  const light=worldSun.position.clone().sub(worldSun.target.position).normalize();
  if(light.distanceTo(forestLight.sun)>.00001||!aerial||forestLight.uniforms.duskMix.value!==Number(id===4))throw Error('Sky alignment');
  const q=at(marks[60]+7);
  camera.position.set(q.x,q.y+1.8,q.z);
  for(let i=0;i<80;i++)forestFx.frame(1/30,camera);
  const [beams,motes]=forestFx.group.children;
  if(beams.visible&&(beams.geometry.drawRange.count>24||id===1||id===3))throw Error('Beam budget');
  if(id===4&&(!beams.visible||!motes.visible))throw Error('Missing forest effects');
  if(motes.visible&&motes.geometry.drawRange.count>168)throw Error('Particle budget');
  forestFx.frame(.05,camera,120);
  if(forestFx.group.visible)throw Error('High-altitude overdraw')
 }
 camera.position.copy(eye);
 clearWeatherTrack();
 for(let i=0;i<=40;i++){
  resetState(s+length+i*.28);p.v=4;p.depth=i===0?.11:0;updateMarks();
  if(i===5&&(!wetTrace.visible||!tracePath))throw Error('No wet tread')
 }
 if(wetTrace.visible||tracePath)throw Error('Wet tread did not dry');
 return {entry,exit,manual,pilot,dry,stats,initial,skipped,err:gl.getError(),restored:renderer.getRenderTarget()===null&&liquid.visible&&!lensDrops.length}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:900,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
  page.setDefaultTimeout(180000);
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
   window.probeWater=${probeWater.toString()};thumbnails();choose(0);`);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.waitForSelector('#loader',{state:'hidden'});
  const time=Date.now();
  await page.click('#routeSelect');await page.click('#twForest');await page.click('[data-route="0"]');await page.click('#lockRoute');
  await page.click('#start');await page.waitForSelector('#hud');
  await page.waitForSelector('#countdown',{state:'hidden'});
  console.log('Ready ms',Date.now()-time);
  const {entry,exit,manual,pilot,dry,stats,initial,skipped,err,restored}=await page.evaluate(()=>window.probeWater());
  console.table(stats);
  const sample=name=>stats.find(row=>row.label===name);
  assert.ok(initial.w>16&&initial.h>16&&initial.drops===0,'sunny visor not ready or dirty');
  assert.equal(sample('reflection 0').factor,1);
  assert.ok(sample('reflection 0').calls>0);
  assert.ok(skipped,'reflection should be skipped looking away');
  assert.equal(sample('splash 0').drops,27);
  assert.ok(sample('crossing').drops>0);
  assert.equal(sample('full spray').calls,sample('dry 0').calls+1);
  for(const row of stats){
   assert.equal(row.programs,stats[0].programs,'late shader in '+row.label);
   assert.equal(row.textures,stats[0].textures,'late texture in '+row.label)
  }
  assert.ok(entry&&exit,JSON.stringify({entry,exit}));
  assert.ok(manual&&pilot&&dry,JSON.stringify({manual,pilot,dry}));
  assert.equal(sample('chase').drops,0);
  assert.equal(err,0);assert.ok(restored);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
