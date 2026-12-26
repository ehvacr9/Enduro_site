const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const {createBoard}=await import('./leaderboard/fixture.mjs');
  const {send}=createBoard(),errors=[];
  const site='https://entry.invalid';
  const code=fs.readFileSync('dist/game.js','utf8')
    .replace(/location\.origin==='https:\/\/guanghua-enduro(?:-beta)?\.fairaura1\.chatgpt\.site'/,'true')
    .replace('thumbnails();choose(0);','window.riderInfo=()=>({name:standings.displayName(),warm:demoCache.size,garageReady});thumbnails();choose(0);');
  async function open(){
   const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(95000);
   await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.pathname.startsWith('/v1/')){
     const result=await send(url.pathname.slice(4)+url.search,JSON.parse(req.postData()||'null'));
     return route.fulfill({status:result.status,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:await result.text()})
    }
    if(url.origin!==site)return route.abort();
    if(url.pathname==='/game.js')return route.fulfill({contentType:'text/javascript',body:code});
    return route.fulfill({path:'dist'+url.pathname})
   });
   await page.goto(site+'/index.html');
   await page.waitForSelector('#entryName');
   return page
  }
  const p=await open();
  await p.waitForFunction(()=>riderInfo().warm>=3,null,{timeout:5000});
  assert.equal(await p.evaluate(()=>riderInfo().garageReady),false);
  await p.fill('#entryName','山徑 7');await p.check('#entryRegister');await p.tap('#entryGo');
  await p.waitForSelector('#introSkip',{timeout:10000});
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('ghk/rider-v1')));
  assert.equal(saved.name,'山徑 7');
  await p.reload();await p.waitForSelector('#introSkip');
  assert.equal(await p.locator('#riderEntry').count(),0);
  await p.tap('#introSkip');
  for(const [width,height] of [[844,390],[390,844],[667,375]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(200);
   await p.tap('#profileOpen');assert.equal(await p.inputValue('#profileName'),saved.name);
   await p.tap('#profileSync');
   assert.equal(await p.getAttribute('#privateCode','type'),'password');
   await p.tap('#revealCode');assert.ok(await p.inputValue('#privateCode')===saved.code);
   await p.tap('#profileEdit');assert.equal(await p.inputValue('#privateCode'),'');
   await p.tap('#close');await p.tap('#ranks');
   assert.equal(await p.locator('#board input[type=password],#board #restoreForm,#board #profileSave').count(),0);
   await p.tap('#close')
  }
  await p.close();
  const q=await open();
  await q.tap('#entrySwitch');await q.fill('#entryCode','100');await q.tap('#entryGo');
  assert.ok(await q.isVisible('#welcomeError'));
  await q.fill('#entryCode',saved.code);await q.tap('#entryGo');
  await q.waitForSelector('#introSkip',{timeout:10000});
  assert.equal(await q.evaluate(()=>riderInfo().name),saved.name);
  assert.deepEqual(errors,[]);
  console.log('PASS: quiet entry warmup, optional online profile, remembered nickname, sync code recovery on another device')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
