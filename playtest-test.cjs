// Run after build.mjs. Keep profiles ephemeral and serve only local release files.
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const fs=require('node:fs');

async function capture(page,stage){
 if(process.argv.includes('--shots'))await page.screenshot({path:'dist/test-'+stage+'.png'})
}

async function boot(browser,mobile){
 const screen={width:844,height:390};
 const page=await browser.newPage(mobile?{...devices['iPhone 13'],viewport:screen,screen,deviceScaleFactor:1}:
  {viewport:{width:1024,height:600}});
 page.setDefaultTimeout(90000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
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
 if(mobile){
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844})
 }
 await page.goto('http://localhost/');
 if(mobile){
  await page.waitForSelector('#homeGuide[open]');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).transform),'none');
  await capture(page,'portrait');
  await page.setViewportSize(screen);
  await page.waitForSelector('#homeGuide[open]')
 }
 if(mobile)await page.tap('#homeLater');
 await page.waitForSelector('#introNext');
 return {page,errors}
}

async function reverseTouch(page){
 const session=await page.context().newCDPSession(page);
 const point=async(selector,id)=>{
  const r=await page.locator(selector).boundingBox();
  return {id,x:r.x+r.width/2,y:r.y+r.height-11}
 };
 const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
 const wait=fn=>page.waitForFunction(fn,null,{timeout:8000});
 await page.tap('#padStart');
 await wait(()=>+document.getElementById('rpm').textContent>0);
 const brake=await point('#padGas',1),pull=await point('#padClutch',2);
 await send('Start',pull,await point('[data-control="ShiftLeft"]',3));
 await wait(()=>document.getElementById('gear').textContent==='1');
 await send('End');
 // Watch each presentation, since a single snapshot misses a one-frame stall toast.
 await page.evaluate(()=>{
  const get=id=>document.getElementById(id);
  window.reverseConflicts=[];
  function inspect(){
   if(!window.reverseConflicts)return;
   if(!get('walkLab').hidden&&!get('toast').hidden)reverseConflicts.push(get('toast').textContent);
   requestAnimationFrame(inspect)
  }
  inspect()
 });
 await send('Start',brake);
 await wait(()=>document.getElementById('walkLabel').textContent.includes('後退需'));
 assert.equal(await page.innerText('#km'),'0');
 await wait(()=>document.getElementById('lessonText').textContent.includes('後輪'));
 await wait(()=>document.getElementById('rpm').textContent==='0');
 assert.ok(await page.isVisible('#padStart'));
 assert.ok(await page.isVisible('#walkLabel')&&await page.isHidden('#toast'));
 await capture(page,'touch-lock');
 await send('Start',brake,pull);
 await wait(()=>+document.getElementById('km').textContent>0&&document.getElementById('walkLabel').textContent.includes('蹬地'));
 await wait(()=>document.getElementById('lessonText').textContent.includes('停止'));
 assert.ok(await page.isVisible('#walkLabel')&&await page.isHidden('#toast'));
 assert.ok(!await page.isVisible('#padStart.nextStep'));
 await capture(page,'touch-back');
 await send('End',pull);
 await wait(()=>+document.getElementById('km').textContent===0&&document.getElementById('walkLabel').textContent.includes('後退需'));
 await send('End');
 assert.equal(await page.innerText('#gear'),'1');
 await wait(()=>!document.getElementById('toast').hidden&&document.getElementById('toast').textContent.includes('熄火'));
 assert.equal(await page.innerText('#toast'),'引擎熄火');
 assert.match(await page.innerText('#lessonText'),/1 檔.*離合器.*發動/);
 assert.ok(await page.isHidden('#walkLab'));
 assert.deepEqual(await page.evaluate(()=>{const seen=reverseConflicts;delete window.reverseConflicts;return seen}),[]);
 await capture(page,'touch-restart');
 const down=await point('[data-control="ControlLeft"]',3);
 await send('Start',pull);
 await wait(()=>document.getElementById('lessonText').textContent.includes('別鬆手'));
 assert.ok(await page.isVisible('#padStart.lessonCue'));
 await send('Start',pull,down);
 await wait(()=>document.getElementById('gear').textContent==='N');
 await send('End');
 await wait(()=>document.getElementById('lessonText').textContent.includes('N 檔'));
 assert.match(await page.innerText('#lessonText'),/N 檔.*發動/);
 assert.doesNotMatch(await page.innerText('#toast'),/1 檔|離合器/);
 await capture(page,'touch-neutral');
 await page.tap('#padStart');await page.waitForSelector('#padCare #beam');
 assert.equal(await page.innerText('#gear'),'N');
 assert.ok(await page.isHidden('#padStart'));
 console.log('Stall, clutch, neutral and restart instructions match the active controls');
 console.log('Two-finger reverse, first gear lock and stop on clutch release passed')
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
   await page.click('#routeSelect');await page.click('#twForest');await page.click('#routes [data-route="0"]');
   await page.click('#lockRoute');await page.click('#start');
   await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
   await page.click('#pilot');
   await page.waitForFunction(()=>+document.getElementById('km').textContent>=4);
   await interrupt(page);
   await page.click('#home');await page.click('#confirmOK');await page.waitForSelector('#start');
   await page.click('#routeSelect');await page.click('#twSchool');await page.click('#routes .lesson');
   await page.click('#lockRoute');await page.click('#start');
   await page.click('#introGuide.briefing[open] #introNext');
   await page.waitForSelector('#rideFly');
   assert.ok(await page.isHidden('#toast'));
   for(const width of [601,740,811,1024,1350,1366]){
    await page.setViewportSize({width,height:600});
    // The whole toolbar scales to 62% in the narrowest desktop layout.
    await page.waitForFunction(()=>{
     const svg=document.querySelector('#rideFly svg'),rect=svg.getBoundingClientRect();
     return parseFloat(getComputedStyle(svg).width)>=16&&rect.width>=10&&rect.height>=10
    },null,{timeout:3000})
   }
   await page.keyboard.press('f');await page.waitForSelector('#airMap');
   await page.waitForSelector('#loader',{state:'hidden'});
   await page.keyboard.press('m');await page.waitForSelector('#airFit[aria-pressed=true]');
   await page.click('#airFitRoute');await page.waitForSelector('#airFitRoute[aria-pressed=true]');
   await capture(page,'desktop-flight-route');
   await page.keyboard.press('m');await page.waitForSelector('#airAtlas',{state:'hidden'});
   await page.keyboard.press('m');await page.waitForSelector('#airFitRoute[aria-pressed=true]');
   await page.keyboard.press('0');await page.waitForSelector('#airFit[aria-pressed=true]');
   await page.keyboard.press('Escape');await page.keyboard.press('f');await page.waitForSelector('#hud');
   assert.deepEqual(errors,[]);
   await page.close()
  }
  {
   const {page,errors}=await boot(browser,true);
   await page.tap('#introNext');await page.tap('#chooseArrows');
   await page.waitForSelector('#hud:not([inert])');
   await reverseTouch(page);
   await page.tap('#hudFold');await page.waitForSelector('#hud.folded');
   await capture(page,'touch-folded');
   await page.tap('#miniOpen');await page.waitForSelector('#atlas[open]');
   assert.doesNotMatch(await page.innerText('#mapPace'),/模擬/);
   assert.match(await page.innerText('#mapTarget'),/^0\d \/ 09/);
   await capture(page,'touch-atlas');
   for(const id of ['mapOut','mapIn','mapRoute','mapFit','mapHere','atlasExit']){
    const b=await page.locator('#'+id).boundingBox();
    assert.ok(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.x+b.width<=844&&b.y>=0&&b.y+b.height<=390,id);
    await page.tap('#'+id);
    if(['mapRoute','mapFit','mapHere'].includes(id))assert.equal(await page.getAttribute('#'+id,'aria-pressed'),'true')
   }
   assert.equal(await page.getAttribute('#hudFold','aria-expanded'),'false');
   await page.tap('#pause');await page.tap('#pauseKeys');
   assert.match(await page.innerText('#keyGuide'),/按住左轉或右轉/);
   assert.deepEqual(errors,[]);
   await page.close()
  }
  console.log('Passed keyboard repeat, flight icon sizes, interruption, route fit, full-width map controls and steering help')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
