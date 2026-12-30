const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720}}),errors=[];
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  // 沿實際路網取樣，加上偏離主線的繞路、倒車和一次救援。只注入測試頁，不存取公開服務。
  const script=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
   window.demo=async(t,offset=0,assisted=false,bike=0,route=0,weather=0)=>{
    const path=trails[route],config={bike,route,weather,rainPercent:weather===1?70:0,weatherText:climateNames[weather],title:path.short};
    record={assisted,splits:path.targets.map(q=>floor(t*100*q.metres/path.len)),trace:assisted?null:new RideTrace(),bestLift:0,loops:0};
    p={v:0,walk:{speed:0},heading:0,lean:0,pitch:0,lift:0,height:0,gear:2};
    trip.blocks.length=0;trip.vehicle=trip.run=null;trip.metres=elapsed=rescues=0;
    const j=floor(path.nodes.length*.43);
    for(const [i,q] of path.nodes.entries()){
     p.x=q.x+max(0,offset-abs(i-200));p.z=q.z;p.v=6+sin(i*.1);elapsed=t*q.metres/path.len;
     recordTrip();
     if(i===j)record.trace?.sample(p,elapsed,fallPoint);
     if(i===j+180){
      record.trace?.sample(p,elapsed,rescuePoint);rescues++;p={...p};
      p.x+=120;p.recovery=true;recordTrip();p.recovery=false
     }
    }
    elapsed=t;record.collection=globes.award(config);
    const result=record.personal=await rideHistory.finish(config,globes.first(config));
    runConfig=config;
    const {card,improved,temporary}=result;
    return {card,improved,temporary}
   };
   window.readTrack=async()=>{
    const a=await rideHistory.path(rideKey(runConfig));
    if(!a)return;
    const bits=a.filter((v,i)=>i%pointSize===5);
    return {dx:a[200*pointSize],segments:bits.filter(v=>v&segmentStart).length,events:bits.filter(v=>v&(fallPoint|rescuePoint)).length}
   };
   window.demoFinish=()=>{mode='done';check=plan.targets.length;showFinish()};
   window.oldAward=()=>localStorage.setItem(rideKey({bike:0,route:0,weather:0}),String(1650000000000));
   window.peek=()=>rideHistory.get(rideKey({bike:0,route:0,weather:0}));
   thumbnails();choose(0);`);
  await ctx.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  const game=async()=>{
   const p=await ctx.newPage();p.setDefaultTimeout(95000);
   await p.goto(require('node:url').pathToFileURL('dist/index.html').href);
   await p.waitForFunction(()=>typeof demo==='function'&&document.getElementById('loader').hidden);
   return p
  };
  const page=await game(),run=(...args)=>page.evaluate(a=>demo(...a),args);
  await page.click('#introSkip');await page.evaluate(()=>localStorage.setItem('ghk/garage-tour','hidden'));
  await page.evaluate(()=>oldAward());
  await page.click('#collect');
  assert.match(await page.innerText('#exhibit'),/尚無個人最佳/);
  await page.click('#close');
  const assisted=await run(421,0,true);
  assert.equal(assisted.card.first,1650000000000);
  assert.equal(assisted.card.best,undefined);
  assert.equal(await page.evaluate(()=>readTrack()),undefined);
  const first=await run(813.51,65);
  assert.ok(first.improved&&!first.temporary);
  assert.equal(first.card.count,2);
  assert.equal(first.card.best.time,81351);
  assert.equal(first.card.best.falls,1);
  assert.equal(first.card.best.rescues,1);
  assert.ok(first.card.best.metres>4800&&first.card.best.metres<4950);
  assert.equal(first.card.best.peak.toFixed(1),'25.2');
  const trace=await page.evaluate(()=>readTrack());
  assert.equal(trace.segments,2);assert.equal(trace.events,2);
  for(const args of [[824],[813.519],[620,0,true]]){
   const result=await run(...args);
   assert.ok(!result.improved);
   assert.deepEqual(result.card.best,first.card.best);
   assert.deepEqual(await page.evaluate(()=>readTrack()),trace)
  }
  const pb=await run(810.42,12);
  assert.ok(pb.improved);assert.equal(pb.card.count,6);
  assert.equal(pb.card.first,first.card.first);
  const next=await page.evaluate(()=>readTrack());
  assert.notEqual(next.dx,trace.dx);
  for(const [bike,route,weather] of [[1,0,0],[0,1,0],[0,0,1]]){
   const row=await run(800,17,false,bike,route,weather);
   assert.equal(row.card.count,1);assert.notEqual(row.card.id,pb.card.id)
  }
  await page.reload();await page.click('#collect');await page.waitForSelector('#openPath');
  assert.equal(await page.innerText('#shelves [aria-pressed=true] time'),'13:30.42');
  assert.equal(await page.innerText('.allGlobes strong'),'4');
  assert.deepEqual(await page.evaluate(()=>peek()),pb.card);
  // 第二分頁刷新最佳，第一分頁已經打開收藏架，點開軌跡時仍需讀到一致的內容。
  const other=await game();
  await other.evaluate(()=>demo(800.01,65));
  await page.click('#openPath');
  assert.equal(await page.innerText('#bestView .bestStats strong'),'13:20.01');
  assert.match(await page.innerText('#bestView'),/2022/);
  const options=await page.locator('#pathStop option').allTextContents();
  for(const event of ['CP 01','倒車','救援','終點']){
   const label=options.find(s=>s.startsWith(event));assert.ok(label);
   await page.selectOption('#pathStop',{label});
   const display=await page.innerText('#pointReading');
   assert.match(display,/km\/h.*2 檔/);
   if(event==='終點')assert.match(display,/13:20\.01/)
  }
  const canvas=page.locator('#bestMap'),frame=()=>canvas.evaluate(c=>c.toDataURL());
  const painted=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await painted();await canvas.click();assert.equal(await page.inputValue('#pathStop'),'picked');
  const before=await frame();
  await page.mouse.wheel(0,-180);await painted();assert.ok(before!==await frame());
  await page.click('#pathFit');await painted();
  const fit=await frame();
  await page.click('#pathPlus');await painted();assert.ok(fit!==await frame());
  await page.click('#pathFit');await painted();assert.ok(fit===await frame());
  for(const width of [390,320,840]){
   await page.setViewportSize({width,height:760});await painted();
   assert.ok(await page.evaluate(()=>['.dialog','#bestView','.historyGrid','.historyCard'].every(q=>{
    const el=document.querySelector(q);return el.scrollWidth<=el.clientWidth+1
   })), 'chart fits at '+width)
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.innerText('#exhibit .bestStats strong'),'13:20.01');
  await page.keyboard.press('Escape');
  await Promise.all([run(777.99,65),other.evaluate(()=>demo(804.15))]);
  await page.click('#collect');
  await page.waitForFunction(()=>peek()?.count===9);
  assert.equal((await page.evaluate(()=>peek())).best.time,77799);
  assert.deepEqual(await page.evaluate(()=>readTrack()),trace);
  await page.click('#close');await other.close();
  await run(776.94,45);await page.evaluate(()=>demoFinish());
  assert.match(await page.innerText('#finishBest'),/刷新最佳.*快了 00:01\.05/);
  await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('blocked')}}));
  await page.reload();await page.waitForFunction(()=>typeof demo==='function'&&document.getElementById('loader').hidden);
  assert.ok((await run(811)).temporary);
  await page.evaluate(()=>demoFinish());
  assert.match(await page.innerText('#finishBest'),/僅保留在此頁/);
  await page.click('#globePrize');await page.click('#openPath');
  assert.equal(await page.innerText('#bestView .bestStats strong'),'13:31.00');
  assert.deepEqual(errors,[]);
  console.log('Passed legacy globes, PB eligibility, time/trace pairing across tabs, 2D map, reload and unavailable storage')
 }finally{await browser.close()}
})();
