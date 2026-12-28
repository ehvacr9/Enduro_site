const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');

// Use real pointer input and top-layer dialogs. Emulate only the WebView API restrictions.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,userAgent:phone.userAgent+' Line/15.0.0',deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  const client=await page.context().newCDPSession(page);
  const origin='https://phone.test/';
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin+'/'!==origin)return route.abort();
   const file='dist'+(url.pathname==='/'?'/index.html':url.pathname);
   if(!fs.existsSync(file))return route.fulfill({status:404});
   if(file!=='dist/game.js')return route.fulfill({path:file});
   const body=fs.readFileSync(file,'utf8').replace('thumbnails();choose(0);',
    'window.probe=()=>({w:innerWidth,h:innerHeight,turnedScreen,azimuth,mode,radius:rideLook.radius,yaw:rideLook.yaw,shoulder:rideLook.shoulder,axis:gameAxis(),rideFlipped,locked:!!rideAxis});thumbnails();choose(0);');
   return route.fulfill({body,contentType:'text/javascript'})
  });
  await page.addInitScript(()=>{
   window.bootViews=[];
   new MutationObserver(()=>{
    if(!document.body||!document.getElementById('loader'))return;
    const upright=document.documentElement.classList.contains('portraitBoot');
    if(bootViews.at(-1)?.upright!==upright)bootViews.push({upright,transform:getComputedStyle(document.body).transform})
   }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
   Object.defineProperty(Element.prototype,'requestFullscreen',{configurable:true,writable:true,value:undefined});
   Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{configurable:true,value:undefined});
   window.locks=[];
   window.rotateDevice=angle=>{
    Object.defineProperties(screen.orientation,{
     angle:{configurable:true,value:angle},
     type:{configurable:true,value:['portrait-primary','landscape-primary','portrait-secondary','landscape-secondary'][angle/90]}
    });
    screen.orientation.dispatchEvent(new Event('change'))
   };
   rotateDevice(0);
   screen.orientation.lock=async direction=>{locks.push(direction);throw Error('Not supported')};
   screen.orientation.unlock=()=>locks.push('unlock')
  });
  const tap=selector=>page.tap(selector,{timeout:8000});
  const state=()=>page.evaluate(()=>window.probe());
  const bounds=async selector=>{
   const box=await page.locator(selector).boundingBox();
   assert.ok(box&&box.x>=-1&&box.y>=-1&&box.y+box.height<=page.viewportSize().height+1&&
    box.x+box.width<=page.viewportSize().width+1,selector+' outside viewport '+JSON.stringify(box));
   return box
  };
  const insets=(left,right,top,bottom)=>client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left,right,top,bottom}});
  const allPressed=async on=>{
   await page.waitForSelector('[data-fullscreen][aria-pressed="'+on+'"]',{state:'attached',timeout:3500});
   assert.deepEqual(await page.locator('[data-fullscreen]').evaluateAll(
    list=>list.map(b=>b.getAttribute('aria-pressed'))),Array(3).fill(String(on)))
  };
  const touch=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  await insets(0,0,47,24);
  await page.goto(origin+'?check=mobile');
  await page.waitForSelector('#turnNow');
  await page.waitForFunction(()=>parseInt(document.querySelector('#loadPct').textContent)>=3);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).transform),'none');
  assert.ok(await page.isHidden('#homeGuide')&&await page.isHidden('#entryGo'));
  assert.deepEqual(await page.evaluate(()=>locks),[]);
  await bounds('#turnTitle');await bounds('#turnNow');
  await tap('#turnNow');
  await page.waitForFunction(()=>bootViews.length>=2);
  const boot=await page.evaluate(()=>bootViews);
  assert.deepEqual(boot.map(b=>b.upright),[true,false]);
  assert.equal(boot[0].transform,'none');assert.notEqual(boot[1].transform,'none');
  const manifest=await client.send('Page.getAppManifest');
  assert.deepEqual(manifest.errors,[]);
  const info=JSON.parse(manifest.data);
  assert.deepEqual([info.display,info.orientation,info.start_url,info.scope],['fullscreen','any',origin,origin]);
  assert.deepEqual(info.icons.map(i=>i.sizes),['192x192','512x512']);
  // LINE gives external-browser instructions before name entry.
  await page.waitForSelector('#homeGuide[open]');
  await bounds('#homeExternal');await bounds('#homeLater');
  assert.ok(await page.isHidden('#entryGo'));
  assert.equal(await page.getAttribute('#homeExternal','href'),origin+'?openExternalBrowser=1');
  await tap('#homeLater');
  await page.waitForSelector('#entryGo');
  await page.locator('#entryName').evaluate(input=>{input.value='Trail43'});
  await tap('#entryGo');
  await page.waitForSelector('#introSkip');await bounds('#introGuide');
  assert.ok(await page.isHidden('#introPreference'));
  await bounds('#introSkip');await bounds('#introNext');
  assert.match(await page.innerText('#introNext'),/開始騎乘/);
  await tap('#introSkip');
  const {w,h,turnedScreen}=await state();
  assert.deepEqual([w,h,turnedScreen],[phone.viewport.height,phone.viewport.width,true]);
  // A flick followed immediately by a tap may arrive without a synthesized click.
  await touch('touchStart',[{id:1,x:h*.52,y:w*.31}]);
  await touch('touchMove',[{id:1,x:h*.52,y:w*.41}]);
  await touch('touchEnd');
  await bounds('#full');await tap('#full');await allPressed(true);
  const hint=await page.innerText('#screenHint');
  assert.match(hint,/加入主畫面/);
  assert.doesNotMatch(hint,/Safari|Chrome/i);
  await tap('#full');await allPressed(false);
  await page.evaluate(()=>document.documentElement.requestFullscreen=async()=>{throw Error('Denied')});
  await tap('#full');await allPressed(true);
  await page.setViewportSize({width:844,height:390});await insets(47,47,0,21);
  await page.waitForFunction(()=>!probe().turnedScreen&&probe().w===844);
  await bounds('#full');await tap('#full');await allPressed(false);
  await page.evaluate(()=>{
   let active=null;
   Object.defineProperty(document,'fullscreenElement',{get:()=>active});
   document.documentElement.requestFullscreen=async function(opts){
    if(opts.navigationUI!=='hide')throw Error('expected hidden navigation');
    active=this;document.dispatchEvent(new Event('fullscreenchange'))
   };
   document.exitFullscreen=async()=>{active=null;document.dispatchEvent(new Event('fullscreenchange'))}
  });
  await tap('#full');await allPressed(true);
  assert.equal(await page.getAttribute('#full','aria-label'),'退出全螢幕');
  await tap('#full');await allPressed(false);
  assert.deepEqual(await page.evaluate(()=>locks),['landscape','landscape','unlock']);
  await page.evaluate(()=>{delete document.documentElement.requestFullscreen});
  console.log('App manifest, portrait garage, fallback, orientation change and native toggle passed');
  assert.equal(await page.getAttribute('meta[name=apple-mobile-web-app-status-bar-style]','content'),'black-translucent');
  await page.evaluate(()=>{
   Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
   window.dispatchEvent(new Event('pageshow'))
  });
  assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('installedGame')),true);
  const clearEdge=async()=>assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll(
   '#scene,#tools button,#hud .glass,.overlay')].filter(el=>getComputedStyle(el).backdropFilter!=='none').map(el=>el.id)),[]);
  await clearEdge();
  for(const [width,height,safe] of [[844,390,47],[852,393,59],[812,375,44]]){
   await page.setViewportSize({width,height});await insets(safe,safe,0,21);
   await page.waitForFunction(w=>probe().w===w,width);
   // Compare layout, not fractional offsets during the native fullscreen button transition.
   const layout=()=>page.evaluate(()=>['brand','full','spec','start','scene'].map(id=>{
    const el=document.getElementById(id);
    return {x:el.offsetLeft,y:el.offsetTop,width:el.offsetWidth,height:el.offsetHeight}
   }));
   const initial=await layout();
   assert.ok(initial[0].x<safe&&initial[4].width===width);
   await bounds('#full');await bounds('#start');
   await insets(0,0,0,0);
   assert.deepEqual(await layout(),initial,'notch must not shift or resize controls')
  }

  await page.setViewportSize({width:390,height:844});await insets(0,0,47,21);
  await page.waitForFunction(()=>probe().turnedScreen&&probe().w===844);
  const {azimuth}=await state();
  await touch('touchStart',[{id:0,x:200,y:250}]);
  for(const y of [270,290,310]){
   await page.waitForTimeout(50);
   await touch('touchMove',[{id:0,x:200,y}])
  }
  await touch('touchEnd');
  assert.ok((await state()).azimuth-azimuth>.4,'drag along the logical horizontal axis');
  await tap('#full');await allPressed(true);
  await tap('#full');await allPressed(false);
  await tap('#skyLaunch');await page.waitForSelector('#airFull');
  await page.waitForSelector('#loader',{state:'hidden'});
  await bounds('#airFull');await tap('#airFull');await allPressed(true);
  await tap('#airMap');await bounds('#airAtlas');await tap('#airChartBack');
  await tap('#airBack');await tap('#full');await allPressed(false);
  await tap('#start');await page.waitForSelector('#steeringChoice[open]');
  await bounds('#steeringChoice');await bounds('#chooseTilt');await bounds('#chooseArrows');
  assert.equal(await page.evaluate(()=>locks.at(-1)),'landscape-primary');
  assert.equal((await state()).axis,90);
  await tap('#chooseArrows');await page.waitForSelector('#introGuide.briefing[open]');
  await bounds('#introNext');await tap('#introNext');await page.waitForSelector('#rideFull');
  await bounds('#rideFull');await tap('#rideFull');await allPressed(true);
  const guards=await page.evaluate(()=>{
   const button=document.getElementById('padStart'),input=document.createElement('input');
   document.getElementById('modal').appendChild(input);
   const prevented=(el,type)=>!el.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));
   const results=['selectstart','contextmenu','dblclick','gesturestart','gesturechange','gestureend'].map(type=>prevented(button,type));
   const wheel=ctrlKey=>button.dispatchEvent(new WheelEvent('wheel',{ctrlKey,bubbles:true,cancelable:true}));
   results.push(!prevented(input,'selectstart'),getComputedStyle(input).userSelect==='text',
    getComputedStyle(button).userSelect==='none',prevented(document.body,'gesturestart'),!wheel(true),wheel(false));
   input.remove();
   return results
  });
  assert.ok(guards.every(Boolean),JSON.stringify(guards));
  // In the portrait fallback the game's horizontal axis points down the physical screen.
  for(const dir of [1,-1]){
   await touch('touchStart',[{id:8,x:194,y:422}]);
   await touch('touchMove',[{id:8,x:194,y:422+dir*380}]);
   await page.waitForFunction(dir=>dir*probe().yaw>2.26&&dir*probe().shoulder>.95,dir,{timeout:5000});
   await touch('touchEnd');
   await page.waitForFunction(()=>Math.abs(probe().yaw)+Math.abs(probe().shoulder)<.01,null,{timeout:5000})
  }
  await tap('#pov');
  await page.waitForFunction(()=>document.getElementById('camLabel').textContent==='第三人稱');
  const before=(await state()).radius;
  const pinch=gap=>[{id:1,x:194,y:422-gap},{id:2,x:194,y:422+gap}];
  await touch('touchStart',pinch(42));await touch('touchMove',pinch(90));await touch('touchEnd');
  await page.waitForFunction(start=>probe().radius<start-.25,before,{timeout:4000});
  assert.equal(await page.evaluate(()=>visualViewport.scale),1);
  await tap('#pov');
  console.log('Selection and page zoom guarded, input selection and third-person pinch preserved');
  const held=await Promise.all(['ArrowLeft','ArrowUp'].map(async(key,id)=>{
   const rect=await bounds('[data-control="'+key+'"]');
   return {id:id+1,x:rect.x+rect.width/2,y:rect.y+(key==='ArrowUp'?11:rect.height/2)}
  }));
  await touch('touchStart',held);
  assert.equal(await page.locator('#ridePad .down').count(),2);
  const full=await bounds('#rideFull');
  const third=[{id:3,x:full.x+full.width/2,y:full.y+full.height/2}];
  await touch('touchStart',third);await touch('touchEnd',third);
  await allPressed(false);
  assert.equal(await page.locator('#ridePad .down').count(),2);
  await touch('touchEnd');assert.equal(await page.locator('#ridePad .down').count(),0);
  await tap('#miniOpen');await bounds('#atlas');await tap('#atlasExit');
  await allPressed(false);
  assert.deepEqual(errors,[]);
  await clearEdge();
  console.log('Installed app, edge-to-edge layout, no extra blur in garage or ride passed');
  console.log('Rotated flight, briefing, riding, three-finger input and both maps passed');

  // Even when WebKit refuses the lock, neither the throttle nor the top-layer map
  // should swap ends as the reported orientation crosses the rear lean threshold.
  async function turn(angle,axis,flipped){
   const portrait=angle%180===0;
   await page.evaluate(a=>rotateDevice(a),angle);
   await page.setViewportSize(portrait?{width:390,height:844}:{width:844,height:390});
   if(portrait)await insets(0,0,47,21);else await insets(47,0,0,21);
   await page.waitForFunction(([rotated,flip])=>probe().turnedScreen===rotated&&probe().rideFlipped===flip&&probe().w===844,[portrait,flipped],{timeout:5000});
   assert.equal((await state()).axis,axis);
   const gas=await bounds('#padGas'),clutch=await bounds('#padClutch');
   if(portrait)assert.equal(gas.y<clutch.y,flipped);
   else assert.equal(gas.x<clutch.x,flipped);
   for(const end of [1,-1]){
    const dir=(flipped?-1:1)*end;
    const x=gas.x+gas.width/2+(portrait?dir*(gas.width/2-12):0);
    const y=gas.y+gas.height/2-(portrait?0:dir*(gas.height/2-12));
    await touch('touchStart',[{id:11,x,y}]);
    assert.ok(end*Number(await page.getAttribute('#padGas','aria-valuenow'))>75,'gas/brake direction '+angle);
    await touch('touchEnd')
   }
   await tap('#miniOpen');await bounds('#atlas');await bounds('#atlasExit');await tap('#atlasExit')
  }
  const park=async()=>{
   await tap('#home');await bounds('#confirmOK');await tap('#confirmOK');
   await page.waitForFunction(()=>probe().mode==='garage'&&!probe().locked&&!probe().rideFlipped);
   await bounds('#start')
  };
  await turn(90,90,false);await turn(270,90,true);await turn(180,90,true);await turn(270,90,true);
  await park();
  // Starting from the other side binds the opposite lock. Fullscreen transitions
  // must retain that side. Simulate an API that accepts the request this time.
  await page.evaluate(()=>{screen.orientation.lock=async type=>{locks.push(type)}});
  await tap('#start');
  await page.waitForSelector('#introGuide.briefing[open],#steeringChoice[open]');
  if(await page.isVisible('#chooseArrows'))await tap('#chooseArrows');
  await tap('#introNext');await page.waitForSelector('#rideFull');
  assert.equal(await page.evaluate(()=>locks.at(-1)),'landscape-secondary');
  await turn(270,270,false);await turn(0,270,true);await turn(90,270,true);
  await park();
  assert.deepEqual(await page.evaluate(()=>locks.slice(-2)),['unlock','landscape']);
  assert.deepEqual(errors,[]);
  console.log('Both landscape locks, reversed controls, maps and garage release passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
