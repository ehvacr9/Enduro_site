const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
function probeWater(){
 // 只有測試會讀回一個像素，讓計時包含送到 GPU 的工作。
 const gl=renderer.getContext(),pixel=new Uint8Array(4),stats=[];
 const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 function sample(label,run){
  const t=performance.now();run();flush();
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
 return {stats,initial,skipped,err:gl.getError(),restored:renderer.getRenderTarget()===null&&liquid.visible&&!lensDrops.length}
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
  await page.waitForSelector('#loader',{state:'hidden'});
  const time=Date.now();
  await page.click('#start');await page.waitForSelector('#hud');
  console.log('Ready ms',Date.now()-time);
  const {stats,initial,skipped,err,restored}=await page.evaluate(()=>window.probeWater());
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
  assert.equal(err,0);assert.ok(restored);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
