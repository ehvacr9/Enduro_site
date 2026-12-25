const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const code=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
   window.earn=(bike,route,weather)=>globes.award({bike,route,weather});
   window.config=()=>[selected,selectedTrail,wx.id];
   window.free=trails.findIndex(t=>t.free);
   thumbnails();choose(0);`);
  await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await p.goto(require('url').pathToFileURL('dist/index.html').href);
  await p.click('#introSkip');
  await p.click('#collect');
  const count=async()=>Number(await p.innerText('.allGlobes strong'));
  assert.equal(await count(),0);
  assert.equal(await p.locator('.emptySocket').count(),16);
  await p.selectOption('#shelfBike','15');
  await p.click('[data-route-id="2"][data-weather-id="3"]');
  assert.equal(await p.locator('#exhibit .night img').getAttribute('src'),'previews/15.webp');
  await p.click('#useGlobe');
  assert.deepEqual(await p.evaluate(()=>config()),[15,2,3]);
  assert.deepEqual(await p.evaluate(()=>[!!earn(0,free,0),earn(...config()),earn(...config())]),[false,'新收藏','已收藏']);
  await p.reload();
  await p.click('#collect');
  assert.equal(await count(),1);
  await p.selectOption('#shelfBike','15');
  assert.equal(await p.locator('#shelves .night .plinth').innerText(),'竹林溪床');
  await p.click('#close');
  await p.evaluate(()=>{
   for(let i=0;i<19;i++)for(let r=0;r<4;r++)for(let w=0;w<4;w++)earn(i,r,w)
  });
  await p.reload();await p.click('#collect');
  assert.equal(await count(),304);
  for(const width of [1280,390,320]){
   await p.setViewportSize({width,height:760});
   await p.click('#shelfNext');
   assert.equal(await p.locator('#shelves .plinth').count(),16);
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#shelves button')].every(b=>{
    const base=b.querySelector('.plinth').getBoundingClientRect(),slot=b.getBoundingClientRect();
    return base.bottom<=slot.bottom+1&&base.left>=slot.left&&base.right<=slot.right
   })), 'bases fit at '+width)
  }
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}));
  await p.reload();await p.click('#introSkip');await p.click('#collect');assert.equal(await count(),0);
  assert.match(await p.innerText('.shelfNote'),/無法寫入/);
  await p.keyboard.press('Escape');
  await p.evaluate(()=>earn(0,0,0));
  await p.click('#collect');assert.equal(await count(),1);
  assert.deepEqual(errors,[]);
  console.log('304 combinations, preview, setup, storage, duplicates, disabled storage and mobile layout passed')
 }finally{await browser.close()}
})();
