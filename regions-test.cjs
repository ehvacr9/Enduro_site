const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.setDefaultTimeout(150000);
 const errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',m=>{if(/Terrain|Error|fail/.test(m.text()))console.log(m.text().slice(0,200))});
 p.on('worker',()=>console.log('Worker started'));
 const code=fs.readFileSync('dist/game.js','utf8');
 await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',`window.stats=()=>({field:document.documentElement.dataset.field,mode,loaded:resident.size,total:regions.length,shadow:shadowLight.shadow.mapSize.x,width:renderer.domElement.width,enabled:renderer.shadowMap.enabled,stems:stems.length,fps:$('fps').textContent});
 window.roundTrip=async()=>{
  const here=at(start),far=regions.find(r=>hypot(r.x-here.x,r.z-here.z)>650);
  const sample=()=>[resident.size,stems.length,forestGrid.size,bushGrid.size,chunks.length];
  clearRegions();const empty=sample();
  await warmRegions(here);const before=sample();
  await warmRegions(far);const away=sample();
  await warmRegions(here);const after=sample();
  clearRegions();return {empty,before,away,after,final:sample()}
 };
 thumbnails();choose(0);`)}));
 await p.goto(require('url').pathToFileURL('dist/index.html').href);
 await p.waitForSelector('#loader',{state:'hidden'});
 console.log(await p.evaluate(()=>stats()));
 for(const key of ['high','balanced','performance']){
  await p.selectOption('#quality',key);
  console.log(key,await p.evaluate(()=>stats().shadow));
  const t=Date.now();await p.click('#start');
  await p.waitForSelector('#hud');
  console.log('Start to HUD (ms)',Date.now()-t);
  await p.waitForFunction(()=>/^\d+ FPS/.test(stats().fps));
  const data=await p.evaluate(()=>stats());console.log(data);
  assert.equal(data.field,'worker');
  assert.equal(data.enabled,key!=='performance');
  assert.equal(data.width,{high:1280,balanced:1088,performance:896}[key]);
  assert.ok(data.loaded>0&&data.loaded<data.total);
  if(key==='performance'){
   await p.click('#rideFly');await p.waitForFunction(()=>stats().mode==='fly');
   await p.keyboard.press('f');await p.waitForFunction(()=>stats().mode==='ride');
  }
  await p.click('#home');await p.waitForSelector('#menu');
 }
 const result=await p.evaluate(()=>roundTrip());console.log(result);assert.deepEqual(result.before,result.after);assert.deepEqual(result.empty,result.final);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
