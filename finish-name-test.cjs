// Isolated Chrome profiles and no public requests.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
function exercise(){
 window.finishCase=async kind=>{
  mode='done';plan=trails[0];check=plan.targets.length;elapsed=1200.42;rescues=0;
  runConfig={bike:0,route:0,title:plan.short,weather:0,rainPercent:0,weatherText:'晴天'};
  record={assisted:kind==='pilot',collection:'已收藏',bestLift:0,loops:0,
   splits:plan.targets.map((_,n)=>Math.floor(120042*(n+1)/check))};
  showFinish()
 }
}
(async()=>{
 const calls=[],errors=[];
 const script=readFileSync('dist/game.js','utf8')
  .replace(/const service='[^']*\/v1\/'/,"const service='/v1/'")
  .replace(/location\.origin==='https:\/\/guanghua-enduro(?:-beta)?\.fairaura1\.chatgpt\.site'/,'true')
  .replace('thumbnails();choose(0);',s=>s+'('+exercise.toString()+')();');
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const named of [false,true]){
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   page.setDefaultTimeout(90000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!=='https://finish.invalid')return route.abort();
    if(url.pathname.startsWith('/v1/')){
     const action=url.pathname.slice(4);
     calls.push(action);
     return route.fulfill({status:404})
    }
    if(url.pathname==='/game.js')return route.fulfill({contentType:'text/javascript',body:script});
    return route.fulfill({path:'dist'+url.pathname})
   });
   await page.goto('https://finish.invalid/index.html');
   await page.click('#introSkip');
   if(named){
    await page.evaluate(()=>localStorage.setItem('ghk/display-name','我的名字'));
    await page.reload();await page.click('#introSkip')
   }
   await page.keyboard.press('j');assert.ok(await page.isHidden('#modal'));
   for(const kind of ['pilot','timed']){
    await page.evaluate(k=>finishCase(k),kind);await page.waitForSelector('#return');
    assert.equal(await page.innerText('.finishTime strong'),'20:00.42');
    assert.ok(await page.isHidden('#actionConfirm'));
    assert.equal(await page.locator('#finishNav button').count(),2);
    await page.click('#finishProfile');assert.equal(await page.inputValue('#profileName'),named?'我的名字':'');
    await page.click('#accept');await page.waitForSelector('#return')
   }
   await page.close()
  }
  assert.deepEqual(errors,[]);assert.deepEqual(calls,[]);
  console.log('Passed manual and assisted finishes without a public score, prompt or network request')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
