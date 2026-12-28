// Run after build.mjs. Keep profiles ephemeral and serve only local release files.
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const fs=require('node:fs');

async function boot(browser,mobile){
 const screen={width:844,height:390};
 const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:screen,screen,deviceScaleFactor:1}:
  {viewport:{width:1024,height:600}});
 page.setDefaultTimeout(90000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 await page.route('**/*',r=>{
  const url=new URL(r.request().url()),file=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(url.hostname!=='localhost'||!/^([\w.-]+|previews\/\d+\.webp)$/.test(file)||!fs.existsSync('dist/'+file))
   return r.fulfill({status:404});
  return r.fulfill({path:'dist/'+file})
 });
 if(mobile){
  const session=await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,left:47,right:47,bottom:21}})
 }
 await page.goto('http://localhost/');
 if(mobile)await page.tap('#homeLater');
 await page.fill('#entryName','LocalQA');
 await page.click('#entryGo');
 await page.waitForSelector('#introNext');
 return {page,errors}
}

async function interrupt(page){
 const state=()=>page.evaluate(()=>['clock','gear','km','rpm'].map(id=>document.getElementById(id).textContent));
 await page.evaluate(()=>{
  const ext=document.getElementById('scene').getContext('webgl2').getExtension('WEBGL_lose_context');
  if(!ext)throw Error('This test requires WEBGL_lose_context');
  ext.loseContext();setTimeout(()=>ext.restoreContext(),2400)
 });
 await page.waitForSelector('#graphicsDialog[open]');
 const held=await state();
 await page.keyboard.press('Escape');await page.keyboard.press('ArrowUp');
 await page.waitForTimeout(650);
 assert.deepEqual(await state(),held);
 await page.waitForSelector('#graphicsResume');
 await page.waitForTimeout(450);
 assert.deepEqual(await state(),held);
 await page.click('#graphicsResume');
 await page.waitForFunction(then=>document.getElementById('clock').textContent!==then,held[0],{timeout:5000});
 console.log('Frozen through context recovery, then resumed',held,await state())
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  {
   const {page,errors}=await boot(browser,false);
   await page.click('#introSkip');
   await page.focus('#cockpit');
   for(let n=0;n<5;n++)await page.keyboard.down('Enter');
   await page.keyboard.up('Enter');
   assert.equal(await page.getAttribute('#cockpit','aria-pressed'),'true');
   await page.click('#cockpit');
   await page.click('#routeSelect');await page.click('#routes [data-route="0"]');
   await page.click('#lockRoute');await page.click('#start');
   await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
   await page.click('#pilot');
   await page.waitForFunction(()=>+document.getElementById('km').textContent>=4);
   await interrupt(page);
   await page.click('#home');await page.click('#confirmOK');await page.waitForSelector('#start');
   await page.click('#routeSelect');await page.click('#routes .lesson');
   await page.click('#lockRoute');await page.click('#start');
   await page.click('#introGuide.briefing[open] #introNext');
   await page.waitForSelector('#rideFly');
   for(const width of [601,740,811,1024,1350,1366]){
    await page.setViewportSize({width,height:600});
    // The whole toolbar scales to 62% in the narrowest desktop layout.
    await page.waitForFunction(()=>{
     const svg=document.querySelector('#rideFly svg'),rect=svg.getBoundingClientRect();
     return parseFloat(getComputedStyle(svg).width)>=16&&rect.width>=10&&rect.height>=10
    },null,{timeout:3000})
   }
   assert.deepEqual(errors,[]);
   await page.close()
  }
  {
   const {page,errors}=await boot(browser,true);
   await page.tap('#introNext');await page.tap('#chooseArrows');
   await page.waitForSelector('#hud:not([inert])');
   await page.tap('#miniOpen');await page.waitForSelector('#atlas[open]');
   for(const id of ['mapOut','mapIn','mapRoute','mapFit','mapHere','atlasExit']){
    const b=await page.locator('#'+id).boundingBox();
    assert.ok(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.x+b.width<=844&&b.y>=0&&b.y+b.height<=390,id);
    await page.tap('#'+id);
    if(['mapRoute','mapFit','mapHere'].includes(id))assert.equal(await page.getAttribute('#'+id,'aria-pressed'),'true')
   }
   await page.tap('#pause');await page.tap('#pauseKeys');
   assert.match(await page.innerText('#keyGuide'),/按住左轉或右轉/);
   assert.deepEqual(errors,[]);
   await page.close()
  }
  console.log('Passed keyboard repeat, flight icon sizes, interruption, route fit, full-width map controls and steering help')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
