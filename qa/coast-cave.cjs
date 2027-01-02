// Run against node build.mjs --pages. No network or persistent browser profile.
const {chromium}=require('./iphone/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce',offline:true});
 page.setDefaultTimeout(60000);
 const click=id=>page.click('#'+id),wait=id=>page.waitForSelector('#'+id);
 const errors=[],dir='test-results/coast-cave/';
 fs.mkdirSync(dir,{recursive:true});
 page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,250))}});
 const shot=async name=>{
  await page.waitForTimeout(650);await page.screenshot({path:dir+name+'.png'});
  console.log(name,await page.evaluate(()=>window.coastRead?.()))
 };
 const src=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',m=>
  'window.coastRead=()=>[mode,plan.short,p?.s,p?.v,p?.height];window.caveLabel=()=>{const t=scout.labels.find(t=>t.q.name==="蝙蝠洞");return t&&{x:t.a,y:t.b}};'+m);
 try{
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:src}));
  await page.goto(pathToFileURL('dist/index.html').href);
  for(const i of [11,1,7,8,9,10]){
   await click('journeyMap');await click('twCoast');await wait('lockRoute');
   assert.equal(await page.locator('#planSpot option').count(),13);
   if(i===11){
    await shot('plan');
    const hit=await page.evaluate(()=>caveLabel());
    assert.ok(hit);await page.locator('#netmap').click({position:hit});
    await page.waitForFunction(()=>document.querySelector('#planSpot').value==='11');
    await shot('cave');await click('planFly');await wait('airBack');
    await page.waitForSelector('#loader',{state:'hidden'});await shot('flight');
    await page.keyboard.press('f');await wait('planSpot')
   }else await page.selectOption('#planSpot',String(i));
   const name=await page.innerText('#planSpot option:checked');
   await click('lockRoute');await wait('journeyGo');
   assert.equal(await page.innerText('#journeyPoint'),name);
   if(i===11)assert.equal(name,'蝙蝠洞');
   await click('journeyGo');await page.waitForFunction(()=>coastRead()[0]==='ride');await shot('ride'+i);
   assert.ok(await page.evaluate(()=>coastRead()[2]>=360000&&coastRead()[2]<480000&&coastRead()[4]>0));
   if(i===11){
    await page.keyboard.press('m');await wait('atlasExit');await click('mapFit');await shot('atlas');
    assert.match(await page.innerText('#mapPace'),/溪床圓石/);
    await page.keyboard.press('Escape');
    await page.keyboard.press('e');await page.waitForFunction(()=>Number(document.querySelector('#rpm').textContent)>0);
    await page.keyboard.down('Space');await page.keyboard.press('ShiftLeft');await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(500);await page.keyboard.up('Space');await page.waitForFunction(()=>coastRead()[3]>.7);
    await page.waitForFunction(d=>coastRead()[2]>d+12,await page.evaluate(()=>coastRead()[2]));
    await page.keyboard.up('ArrowUp');await shot('approach');
    assert.equal(await page.innerText('#segment'),'蝙蝠洞')
   }
   await click('home');await click('confirmOK');await wait('journeyGo')
  }
  assert.deepEqual(errors,[])
 }catch(e){await shot('failure');throw e}
 finally{await browser.close()}
})();
