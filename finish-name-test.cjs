// Isolated Chrome profiles and an in-memory ranking service. No public requests.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
function exercise(){
 window.finishCase=async kind=>{
  mode='done';plan=trails[0];check=plan.targets.length;elapsed=1200.42;rescues=0;
  runConfig={bike:0,route:0,title:plan.short,weather:0,rainPercent:0,weatherText:'晴天'};
  record={assisted:kind==='pilot',collection:'已收藏',bestLift:0,loops:0,
   splits:plan.targets.map((_,n)=>Math.floor(120042*(n+1)/check))};
  if(kind==='offline')record.ticket=Promise.resolve(null);
  else if(!record.assisted)standings.start();
  record.result=standings.finish();
  showFinish();
  // An active prompt waits for user input. Return to the test once the ticket resolves.
  offerFinishName();
  await record.ticket
 }
}
(async()=>{
 const {createBoard}=await import('./leaderboard/fixture.mjs');
 const {db,send}=createBoard(),calls=[],errors=[];
 const script=readFileSync('dist/game.js','utf8')
  .replace(/const service='[^']*\/v1\/'/,"const service='/v1/'")
  .replace(/location\.origin==='https:\/\/guanghua-enduro(?:-beta)?\.fairaura1\.chatgpt\.site'/,'true')
  .replace('thumbnails();choose(0);',s=>s+'('+exercise.toString()+')();');
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const post of [false,true]){
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   page.setDefaultTimeout(90000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!=='https://finish.invalid')return route.abort();
    if(url.pathname.startsWith('/v1/')){
     const action=url.pathname.slice(4);
     calls.push(action);
     const res=await send(action,JSON.parse(req.postData()||'null'));
     if(action==='start')db.exec('UPDATE runs SET started=started-1600000 WHERE player IS NULL');
     return route.fulfill({status:res.status,contentType:'application/json',body:await res.text()})
    }
    if(url.pathname==='/game.js')return route.fulfill({contentType:'text/javascript',body:script});
    return route.fulfill({path:'dist'+url.pathname})
   });
   await page.goto('https://finish.invalid/index.html');
   await page.click('#introSkip');
   const finish=kind=>page.evaluate(kind=>finishCase(kind),kind);
   const prompt=()=>page.isVisible('#actionConfirm');
   if(!post){
    await finish('pilot');assert.ok(!await prompt());
    await finish('offline');assert.ok(!await prompt());
   }
   await finish('timed');await page.waitForSelector('#actionConfirm[open]');
   assert.match(await page.innerText('#confirmNote'),/20:00\.42/);
   if(!post){
    await page.click('#confirmCancel');await finish('timed');assert.ok(!await prompt());
    await page.reload();await page.click('#introSkip');
    await finish('timed');assert.ok(!await prompt());
    await page.evaluate(()=>{localStorage.removeItem('ghk/finish-name-offered-v1');localStorage.setItem('ghk/display-name','自己取的名字')});
    await page.reload();await page.click('#introSkip');
    await finish('timed');assert.ok(!await prompt())
   }else{
    await page.click('#confirmOK');
    const alias=await page.inputValue('#profileAlias');
    assert.match(alias,/^林道客\d{4}$/);assert.equal(await page.inputValue('#profileName'),'');
    await page.fill('#profileName','林間飛魚');
    await page.click('#profileSave');await page.click('#confirmCancel');
    assert.equal(await page.inputValue('#profileName'),'林間飛魚');
    assert.ok(!calls.includes('player')&&!calls.includes('finish'));
    await page.click('#profileSave');await page.click('#confirmOK');
    await page.waitForFunction(()=>document.getElementById('rankResult')?.textContent.includes('已上榜'));
    assert.equal(calls.filter(x=>x==='finish').length,1);
    assert.equal(db.prepare('SELECT score FROM best').get().score,120042);
    assert.equal(db.prepare('SELECT nickname FROM players').get().nickname,'林間飛魚');
    await page.click('#finishProfile');assert.equal(await page.inputValue('#profileAlias'),alias)
   }
   await page.close()
  }
  assert.deepEqual(errors,[]);
  console.log('Passed pilot/offline, first timed finish, skip and reload, existing local name, consent, exact score and independent public name')
 }finally{await browser.close();db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
