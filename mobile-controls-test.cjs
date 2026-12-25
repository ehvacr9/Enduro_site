const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

// Send simultaneous fingers through Chrome's input pipeline, including pointer capture and cancellation.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,userAgent:phone.userAgent+' Line/15.0.0'});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(100000);
  const client=await page.context().newCDPSession(page);
  const ctl=key=>'[data-control="'+key+'"]';
  async function fingers(type,...keys){
   const touchPoints=await Promise.all(keys.map(async(key,id)=>{
    const box=await page.locator(ctl(key)).boundingBox();
    return {id:id+1,x:box.x+box.width/2,y:box.y+box.height/2}
   }));
   await client.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  const tap=selector=>page.tap(selector,{timeout:6000});
  const checkPad=async()=>{
   const missed=await page.evaluate(()=>Array.from(document.querySelectorAll('#ridePad button,#actions button')).filter(btn=>{
    const r=btn.getBoundingClientRect();
    if(!r.width)return false;
    return !btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }).map(btn=>btn.id||btn.dataset.control));
   assert.deepEqual(missed,[]);
   assert.equal(await page.isVisible('#guide'),false)
  };
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#introSkip');
  await tap('#introSkip');
  const style=await page.evaluate(()=>['wash','cockpit','suspensionOpen'].map(id=>{
   const s=getComputedStyle(document.getElementById(id));return [s.backgroundColor,s.border,s.boxShadow]
  }));
  assert.deepEqual(style[0],style[1]);assert.deepEqual(style[0],style[2]);
  await tap('#start');
  await page.waitForSelector('#introGuide.briefing[open]');
  const instructions=await page.innerText('#introText');
  assert.match(instructions,/離合器.*升檔/);
  assert.doesNotMatch(instructions,/空白鍵|Shift/);
  await tap('#introNext');
  await checkPad();
  await tap('#padMore');
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(350);
  await checkPad();
  await tap('#pov');
  await page.waitForFunction(()=>document.getElementById('camLabel').textContent==='第三人稱');
  await tap('#pov');
  await tap('#padStand');await page.waitForSelector('#padStand[aria-pressed="true"]',{timeout:3500});
  await tap('#padStand');
  await tap('#padStart');
  await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
  await fingers('touchStart','Space','ShiftLeft');
  await page.waitForFunction(()=>document.getElementById('gear').textContent==='1',null,{timeout:4500});
  assert.equal(await page.locator('#ridePad .down').count(),2);
  await fingers('touchEnd');
  await fingers('touchStart','ArrowUp');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>1,null,{timeout:6500});
  console.log('Touch clutch, first gear, throttle and launch passed');
  await fingers('touchStart','ArrowUp','ArrowLeft');
  assert.equal(await page.locator('#ridePad .down').count(),2);
  await fingers('touchCancel');
  assert.equal(await page.locator('#ridePad .down').count(),0);
  await fingers('touchStart','Space','ArrowDown');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)===0,null,{timeout:6000});
  await fingers('touchEnd');
  await page.waitForFunction(()=>!document.getElementById('padStart').disabled,null,{timeout:6500});
  await tap('#home');
  console.log('Steering, cancellation, braking and in-gear stall passed');
  await tap('#routeSelect');await tap('[data-route="0"]');await tap('#lockRoute');
  await tap('#start');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await checkPad();
  await tap('#rideFull');
  await page.waitForFunction(()=>document.fullscreenElement||!document.getElementById('screenHint').hidden,null,{timeout:4000});
  if(await page.evaluate(()=>!!document.fullscreenElement)){
   await page.waitForSelector('#full[aria-pressed="true"]',{state:'attached',timeout:4000});
   await tap('#rideFull');
   await page.waitForFunction(()=>!document.fullscreenElement)
  }
  await tap('#pilot');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>1,null,{timeout:9000});
  assert.equal(await page.getAttribute('#pilot','aria-pressed'),'true');
  assert.equal(await page.textContent('#eligibility'),'不計排名');
  await fingers('touchStart','ArrowDown');
  await page.waitForSelector('#pilot[aria-pressed="false"]',{timeout:4000});
  await fingers('touchEnd');
  await page.waitForFunction(()=>!document.getElementById('padStart').disabled,null,{timeout:7000});
  await tap('#pilot');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>1,null,{timeout:9000});
  assert.equal(await page.getAttribute('#pilot','aria-pressed'),'true');
  await tap('#home');
  assert.deepEqual(errors,[]);
  console.log('Fullscreen handling, cold start, takeover and warm auto restart passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
