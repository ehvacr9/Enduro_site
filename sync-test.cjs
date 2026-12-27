const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const {createBoard}=await import('./leaderboard/fixture.mjs');
  const {db,send}=createBoard(),errors=[],offline=new Set();
  async function device(){
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  await ctx.route('https://guanghua-enduro-ranks.fairaura1.chatgpt.site/v1/**',async route=>{
   if(offline.has(ctx))return route.abort('internetdisconnected');
   const request=route.request(),result=await send(request.url().split('/v1/')[1],JSON.parse(request.postData()||'null'));
   await route.fulfill({status:result.status,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:await result.text()})
  });
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  // 沿實際路網取樣，加上偏離主線的繞路、倒車和一次救援。只注入測試頁，不呼叫排行榜。
  const script=fs.readFileSync('dist/game.js','utf8').replace("location.origin==='https://guanghua-enduro.fairaura1.chatgpt.site'",'true').replace('thumbnails();choose(0);',`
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
    librarySync.sync();return {card,improved,temporary}
   };
   window.readTrack=async()=>{
    const a=await rideHistory.path(rideKey(runConfig));
    if(!a)return;
    const bits=a.filter((v,i)=>i%pointSize===5);
    return {dx:a[200*pointSize],segments:bits.filter(v=>v&segmentStart).length,events:bits.filter(v=>v&(fallPoint|rescuePoint)).length}
   };
   window.demoFinish=()=>{mode='done';check=plan.targets.length;showFinish()};
   window.globesOld=()=>globes.award({bike:0,route:2,weather:1});
   window.oldAward=()=>localStorage.setItem(rideKey({bike:0,route:0,weather:0}),String(1650000000000));
   window.peek=(bike=0,route=0,weather=0)=>rideHistory.get(rideKey({bike,route,weather}));
   thumbnails();choose(0);`);
  await ctx.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  const game=async()=>{
   const p=await ctx.newPage();p.setDefaultTimeout(95000);
   await p.goto(require('node:url').pathToFileURL('dist/index.html').href);
   await p.click('#introSkip');await p.evaluate(()=>localStorage.setItem('ghk/garage-tour','hidden'));
   await p.waitForFunction(()=>typeof demo==='function');
   return p
  };

  return game()
  }
  const a=await device();
  await a.evaluate(async()=>{oldAward();await demo(820.54,36);await demo(440,0,true,1);globesOld()});
  await a.click('#profileOpen');await a.fill('#profileName','練習車手');await a.click('#profileSave');
  assert.equal(await a.innerText('#profileDisplay'),'練習車手');
  assert.equal(await a.evaluate(()=>localStorage.getItem('ghk/rider-v1')),null);
  await a.fill('#profileAlias','週日旅人');await a.click('#aliasSave');await a.click('#confirmOK');
  assert.equal(await a.innerText('#profileDisplay'),'練習車手');
  await a.click('#profileRegister');await a.click('#confirmCancel');
  assert.equal(await a.evaluate(()=>localStorage.getItem('ghk/rider-v1')),null);
  await a.click('#profileRegister');await a.click('#confirmOK');await a.waitForFunction(()=>document.querySelector('#profileKind').textContent==='已啟用線上紀錄');
  await a.fill('#profileName','測試車手');await a.press('#profileName','Enter');await a.keyboard.press('Escape');
  assert.equal(await a.innerText('#profileDisplay'),'練習車手');
  await a.click('#profileSave');await a.click('#confirmOK');
  await a.waitForFunction(()=>document.querySelector('#profileDisplay').textContent==='測試車手');
  assert.equal(await a.inputValue('#profileAlias'),'週日旅人');
  await a.click('#close');await a.click('#onlineRide');
  assert.equal(await a.textContent('#roomName'),'週日旅人');
  assert.equal(await a.locator('#roomPanel input').count(),0);
  await a.click('#roomEdit');
  await a.fill('#profileAlias','未儲存的名稱');await a.keyboard.press('Escape');
  assert.equal(await a.textContent('#roomName'),'週日旅人');
  await a.click('#close');await a.click('#profileOpen');
  assert.equal(await a.inputValue('#profileName'),'測試車手');
  const synced=async p=>p.waitForFunction(()=>document.querySelector('[data-library]')?.textContent.includes('已同步'));
  await synced(a);await a.click('#profileSync');
  const code=await a.inputValue('#myCode input');
  assert.equal(code.length,32);assert.equal(db.prepare('SELECT COUNT(*) n FROM journeys').get().n,1);
  await a.click('#profileEdit');
  assert.equal(await a.inputValue('#privateCode'),'');
  await a.click('#close');await a.click('#ranks');
  assert.equal(await a.locator('#board input').count(),1);
  assert.doesNotMatch(await a.innerText('#board'),/同步碼|跨裝置|更新暱稱|設定暱稱/);
  await a.fill('#rankQuery','查詢對象');await a.press('#rankQuery','Enter');
  assert.equal(await a.innerText('#board h3 small'),'查詢對象');
  await a.click('#rankMine');
  assert.equal(await a.innerText('#board h3 small'),'測試車手');
  await a.click('#close');
  const b=await device();
  await b.click('#profileOpen');await b.click('#profileSync');await b.fill('#restoreCode',code);await b.click('#restoreForm button');await b.click('#confirmCancel');
  assert.equal(await b.inputValue('#restoreCode'),code);
  await b.click('#restoreForm button');await b.click('#confirmOK');
  await synced(b);await b.click('#close');await b.click('#collect');await synced(b);
  assert.equal(await b.innerText('.allGlobes strong'),'3');
  await b.click('#openPath');
  assert.equal(await b.innerText('#bestView .bestStats strong'),'13:40.54');
  await b.keyboard.press('Escape');await b.keyboard.press('Escape');
  offline.add(b.context());
  await b.evaluate(()=>demo(753.35,17));await b.click('#collect');
  await b.waitForFunction(()=>document.querySelector('#storageNote').textContent.includes('尚未同步'));
  assert.equal(db.prepare('SELECT score FROM journeys').get().score,82054);
  offline.delete(b.context());await b.evaluate(()=>window.dispatchEvent(new Event('online')));await synced(b);
  // 使用 0.0.42 留下的身分重開遊戲，無須再輸入同步碼。
  await a.evaluate(()=>{
   const {name,code}=JSON.parse(localStorage.getItem('ghk/rider-v1'));
   localStorage.setItem('ghk/rider-v1',JSON.stringify({name,code}))
  });
  await a.reload();
  await a.click('#collect');await synced(a);
  await a.waitForFunction(()=>peek().best.time===75335);
  assert.equal((await a.evaluate(()=>peek())).count,2);
  await a.click('#openPath');assert.equal(await a.innerText('#bestView .bestStats strong'),'12:33.35');
  await a.keyboard.press('Escape');await a.keyboard.press('Escape');
  // 保留最早的紀錄，同步新車的最後一格到另一台裝置。
  await b.keyboard.press('Escape');
  for(const bike of [16,17,18])await a.evaluate(i=>demo(830+i,8,false,i,3,3),bike);
  await a.click('#collect');await synced(a);
  await a.waitForFunction(()=>peek(18,3,3)?.best?.time===84800);
  await a.keyboard.press('Escape');
  await b.reload();await b.click('#collect');await synced(b);
  await b.waitForFunction(()=>peek(18,3,3)?.best?.time===84800);
  assert.deepEqual(await b.evaluate(()=>[16,17,18].map(i=>peek(i,3,3).best.time)),[84600,84700,84800]);
  assert.equal((await b.evaluate(()=>peek())).best.time,75335);
  assert.equal(await b.innerText('.allGlobes strong'),'6');
  const other='a'.repeat(32);await send('player',{code:other,name:'另一位'});
  await a.click('#profileOpen');await a.click('#profileSync');await a.fill('#restoreCode',other);await a.click('#restoreForm button');await a.click('#confirmOK');
  await a.waitForFunction(()=>document.querySelector('#profileDisplay').textContent==='另一位');
  await synced(a);await a.click('#close');await a.click('#collect');await synced(a);
  assert.equal(await a.innerText('.allGlobes strong'),'0');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM best').get().n,0);
  assert.deepEqual(errors,[]);
  console.log('Passed offline retry, two independent profiles, legacy and assisted globes, PB trace sync and identity switch')
 }finally{await browser.close()}
})();
