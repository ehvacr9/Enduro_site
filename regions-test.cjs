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
 await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',`window.stats=()=>({field:document.documentElement.dataset.field,mode,loaded:builtRegions,total:regionCount,width:renderer.domElement.width,enabled:renderer.shadowMap.enabled,stems:stems.length,fps:$('fps').textContent,meshes:chunks.length,elapsed});
 window.sceneSample=()=>[builtRegions,stems.length,forestGrid.size,bushGrid.size,chunks.length,chunks[0].uuid,chunks.at(-1).uuid];
 const show=showBeat;
 showBeat=n=>{if(n===3)window.atCountdown=stats();show(n)};
 thumbnails();choose(0);`)}));
 await p.goto(require('url').pathToFileURL('dist/index.html').href);
 await p.waitForSelector('#loader',{state:'hidden'});
 console.log(await p.evaluate(()=>stats()));
 let initial;
 for(const key of ['balanced','high','performance']){
  await p.selectOption('#quality',key);
  console.log(key);
  const t=Date.now();await p.click('#start');
  await p.waitForSelector('#hud');
  console.log('Start to HUD (ms)',Date.now()-t);
  await p.waitForFunction(()=>/^\d+ FPS/.test(stats().fps));
  const data=await p.evaluate(()=>stats());console.log(data);
  assert.equal(data.field,'worker');
  assert.equal(data.enabled,key!=='performance');
  assert.equal(data.width,{high:1280,balanced:1088,performance:896}[key]);
  const countdown=await p.evaluate(()=>window.atCountdown);
  assert.equal(countdown.mode,'countdown');
  assert.equal(countdown.elapsed,0);
  assert.equal(countdown.loaded,1988);
  assert.equal(data.loaded,data.total);
  const sample=await p.evaluate(()=>sceneSample());
  initial??=sample;assert.deepEqual(sample,initial);
  if(key==='balanced'){
   await p.keyboard.down('w');
   await p.waitForFunction(()=>stats().elapsed>2);
   await p.keyboard.up('w');
   assert.deepEqual(await p.evaluate(()=>sceneSample()),initial);
   console.log('Riding reused the complete scene',initial.slice(0,5))
  }
  if(key==='performance'){
   await p.click('#rideFly');await p.waitForFunction(()=>stats().mode==='fly');
   await p.keyboard.press('f');await p.waitForFunction(()=>stats().mode==='ride');
  }
  await p.click('#home');await p.waitForSelector('#menu');
 }
 assert.deepEqual(await p.evaluate(()=>sceneSample()),initial);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
