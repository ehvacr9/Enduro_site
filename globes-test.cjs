const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.setDefaultTimeout(95000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const code=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
   window.earn=(bike,route,weather)=>globes.award({bike,route,weather});
   window.config=()=>[selected,selectedTrail,wx.id];
   window.updateShelf=()=>document.getElementById('shelves').dispatchEvent(new Event('library'));
   window.prize=(bike,route,weather)=>{
    const config={bike,route,weather};
    record.collection=globes.award(config);
    return globes.prize(config)
   };
   window.free=trails.findIndex(t=>t.free);
   thumbnails();choose(0);`);
  await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await p.goto(require('url').pathToFileURL('dist/index.html').href);
  await p.click('#introSkip');await p.evaluate(()=>localStorage.setItem('ghk/garage-tour','hidden'));
  await p.click('#collect');
  const count=async()=>Number(await p.innerText('.allGlobes strong'));
  assert.equal(await count(),0);
  assert.equal(await p.locator('.emptySocket').count(),16);
  assert.equal(await p.innerText('#routeMedals'),'0');
  const picked=()=>p.locator('#shelves [aria-pressed=true]').evaluate(e=>[+e.dataset.routeId,+e.dataset.weatherId]);
  await p.click('#nextGlobe');
  assert.deepEqual(await picked(),[0,1]);
  assert.equal(await count(),0);
  await p.click('#shelfPrev');assert.equal(await p.getAttribute('#shelfMenu [aria-selected=true]','data-bike'),'18');
  await p.click('#shelfNext');assert.equal(await p.getAttribute('#shelfMenu [aria-selected=true]','data-bike'),'0');
  await p.click('#shelfBike');await p.click('#shelfMenu [data-bike="15"]');
  await p.click('[data-route-id="2"][data-weather-id="3"]');
  assert.equal(await p.locator('#exhibit .sealed img').getAttribute('src'),'previews/15.webp');
  assert.equal(await p.locator('#inspectGlobe,#exhibit .miniLand,#exhibit .globeAir').count(),0);
  assert.match(await p.innerText('#exhibit'),/完騎 .*解鎖/);
  await p.click('#useGlobe');
  assert.deepEqual(await p.evaluate(()=>config()),[15,2,3]);
  assert.deepEqual(await p.evaluate(()=>[!!earn(0,free,0),earn(...config()),earn(...config())]),[false,'新收藏','已收藏']);
  await p.reload();
  await p.click('#collect');
  assert.equal(await count(),1);
  await p.click('#shelfBike');await p.click('#shelfMenu [data-bike="15"]');
  assert.equal(await p.locator('#shelves .night .plinth').innerText(),'竹林溪床');
  await p.evaluate(()=>{earn(15,2,0);earn(15,2,2);updateShelf()});
  await p.click('#nextGlobe');
  assert.deepEqual(await picked(),[2,1]);
  assert.match(await p.innerText('#exhibit'),/再集 1 種天氣/);
  assert.match(await p.evaluate(()=>prize(15,2,1)),/竹林溪床・全氣候徽章/);
  assert.equal(await p.evaluate(()=>prize(15,2,1)),'');
  await p.evaluate(()=>updateShelf());
  assert.equal(await p.innerText('#routeMedals'),'1');
  assert.equal(await p.locator('.mastered .lit').count(),4);
  assert.equal(await p.locator('.mastered .gilded').count(),4);
  assert.match(await p.innerText('#exhibit'),/徽章已點亮/);
  assert.match(await p.evaluate(()=>{
   for(let s=0;s<15;s++)earn(15,s>>2,s&3);
   const result=prize(15,3,3);updateShelf();return result
  }),/16 顆全數集滿/);
  assert.equal(await p.innerText('#routeMedals'),'4');
  await p.click('#nextGlobe');
  assert.notEqual(await p.getAttribute('#shelfMenu [aria-selected=true]','data-bike'),'15');
  assert.equal(await p.locator('[aria-pressed=true] .emptySocket').count(),1);
  console.log('PASS: auto target, four-weather badges, duplicate protection and bike completion');
  await p.click('#close');
  await p.evaluate(()=>{
   for(let i=0;i<19;i++)for(let r=0;r<4;r++)for(let w=0;w<4;w++)earn(i,r,w)
  });
  await p.reload();await p.click('#collect');
  assert.equal(await count(),304);
  assert.equal(await p.innerText('#routeMedals'),'76');
  assert.equal(await p.locator('#shelves .gilded').count(),16);
  assert.ok(await p.isDisabled('#nextGlobe'));
  for(const [width,height] of [[1280,720],[844,390],[667,375],[568,320],[390,760],[320,760]]){
   await p.setViewportSize({width,height});
   if(width>height)assert.ok(await p.evaluate(()=>{
    const bottom=document.querySelector('.dialog').getBoundingClientRect().bottom;
    return ['#useGlobe','.cabinet','#nextGlobe'].every(q=>document.querySelector(q).getBoundingClientRect().bottom<=bottom)
   }),'actions fit at '+width);
   await p.click('#shelfNext');
   assert.equal(await p.locator('#shelves .plinth').count(),16);
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#shelves button')].every(b=>{
    const base=b.querySelector('.plinth').getBoundingClientRect(),slot=b.getBoundingClientRect();
    return base.bottom<=slot.bottom+1&&base.left>=slot.left&&base.right<=slot.right
   })), 'bases fit at '+width)
  }
  await p.setViewportSize({width:1280,height:720});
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
