const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

// Tap screen coordinates directly. Locator clicks would auto-scroll an offscreen
// confirmation button into view, concealing the regression.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,viewport:{width:844,height:390},deviceScaleFactor:1,userAgent:phone.userAgent+' Line/15.0.0'});
  const client=await page.context().newCDPSession(page);
  page.setDefaultTimeout(65000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.tap('#introSkip');
  const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  async function tap(selector){
   const box=await page.locator(selector).boundingBox();
   assert.ok(box,selector+' missing');
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  }
  async function check(ids){
   const missed=await page.evaluate(ids=>[...document.querySelectorAll(ids)].filter(el=>{
    const b=el.getBoundingClientRect();
    return !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
   }).map(el=>el.id||el.dataset.route),ids);
   assert.deepEqual(missed,[])
  }
  const cases=[
   [844,390,47,21,0],[844,295,47,21,1],[568,320,0,0,2],[664,390,47,21,3],
   [667,295,0,0,0],[932,430,59,21,5],[667,375,0,0,0],[932,430,59,34,4]
  ];
  for(const [width,height,edge,home,route] of cases){
   const insets={top:0,bottom:home,left:edge,right:edge};
   await page.setViewportSize({width,height});
   await client.send('Emulation.setSafeAreaInsetsOverride',{insets});
   await frame();
   await tap('#routeSelect');await tap('#twForest');await frame();
   assert.ok(await page.isVisible('#planner'));
   assert.ok(await page.isVisible('#routeNote')&&await page.isHidden('#routeBrief'));
   assert.equal(await page.locator('#routes button').count(),6);
   await check('#routes button,#lockRoute,#planExpand,#planCancel,#planFly');
   const selector='[data-route="'+route+'"]';
   const name=await page.innerText(selector+' .shortRoute');
   await tap(selector);assert.equal(await page.getAttribute(selector,'aria-pressed'),'true');
   const lock=()=>page.locator('#lockRoute').boundingBox();
   const box=await lock();
   // Edge-to-edge layout uses the full visual viewport. Check both bounds and actual hit testing.
   assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&
    box.y+box.height<=height+1&&Math.min(box.width,box.height)>=44,
    width+'x'+height+' '+JSON.stringify(box));
   if(height===295||width===568){
    const map=await page.locator('#boardMap').boundingBox();
    // A swipe beginning on another route must not select it.
    const panel=await page.locator('#routes button:last-child').boundingBox();
    const x=panel.x+panel.width/2,y=panel.y+panel.height/2;
    const swipe=(type,d)=>client.send('Input.dispatchTouchEvent',{type,
     touchPoints:type==='touchEnd'?[]:[{id:1,x,y:y-d}]});
    await swipe('touchStart',0);
    for(let d=15;d<=90;d+=15){await swipe('touchMove',d);await page.waitForTimeout(25)}
    await swipe('touchEnd');
    await page.waitForFunction(()=>document.getElementById('routeScroll').scrollTop>0,null,{timeout:2000});
    assert.equal(await page.getAttribute(selector,'aria-pressed'),'true');
    assert.deepEqual(await lock(),box);
    assert.deepEqual(await page.locator('#boardMap').boundingBox(),map);
    await check('#lockRoute')
   }
   // Portrait now suspends the planner. Return to landscape to confirm the retained selection.
   if(width===664||width===568||home===34){
    await page.setViewportSize({width:height,height:width});
    await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
    await page.setViewportSize({width,height});
    await page.waitForSelector('#turnPrompt',{state:'detached'});
    await frame();assert.equal(await page.getAttribute(selector,'aria-pressed'),'true');
   }
   if(width===664){
    await tap('#planExpand');assert.equal(await page.isVisible('#lockRoute'),false);
    await tap('#planExpand');await frame();assert.deepEqual(await lock(),box)
   }
   await tap('#lockRoute');await frame();
   assert.equal(await page.isVisible('#planner'),false);
   assert.equal(await page.innerText('#routeLabel'),name);
   console.log(width+'x'+height,'confirmed',name)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
