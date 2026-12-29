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
   // DOM insertion can precede stylesheet loading. Inspect the first styled frame before interacting.
   requestAnimationFrame(function checkLoader(){
    if(!document.getElementById('loader')||!document.querySelector('link[rel=stylesheet]')?.sheet){
     requestAnimationFrame(checkLoader);return
    }
    window.bootView=getComputedStyle(document.body).transform
   });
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
  const noFullscreen=async()=>assert.equal(await page.locator('[data-fullscreen]').count(),0);
  const touch=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  await insets(0,0,47,24);
  await page.goto(origin+'?check=mobile');
  await page.waitForFunction(()=>window.bootView);
  assert.notEqual(await page.evaluate(()=>bootView),'none','first loader frame uses landscape coordinates');
  await page.waitForSelector('#turnPrompt[open]');
  await bounds('#turnPrompt');await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#turnPrompt[open]')&&await page.isHidden('#homeGuide'));
  await page.setViewportSize({width:844,height:390});await insets(47,47,0,21);
  await page.waitForSelector('#turnPrompt',{state:'detached'});
  const manifest=await client.send('Page.getAppManifest');
  assert.deepEqual(manifest.errors,[]);
  const info=JSON.parse(manifest.data);
  assert.deepEqual([info.display,info.orientation,info.start_url,info.scope],['fullscreen','any',origin,origin]);
  assert.deepEqual(info.icons.map(i=>i.sizes),['192x192','512x512']);
  // LINE gives external-browser instructions before name entry.
  await page.waitForSelector('#homeGuide[open]');
  // A later change in orientation still preserves the WebView layout.
  await page.setViewportSize(phone.viewport);await insets(0,0,47,24);
  await page.waitForFunction(()=>probe().turnedScreen);
  await page.waitForSelector('#turnPrompt[open]');
  // Turning straight back during the fade must invalidate any queued dismissal.
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(65);
  await page.setViewportSize(phone.viewport);
  await page.waitForTimeout(310);
  assert.ok(await page.isVisible('#turnPrompt[open]'));
  // Simulate a WebView deferring game frames while the page is loading.
  await page.evaluate(()=>{
   const frame=window.requestAnimationFrame,queue=[];
   window.requestAnimationFrame=fn=>-queue.push(fn);
   window.restoreFrames=()=>{window.requestAnimationFrame=frame;for(const fn of queue)frame.call(window,fn)}
  });
  try{
   await page.setViewportSize({width:844,height:390});await insets(47,47,0,21);
   await page.waitForFunction(()=>!document.getElementById('turnPrompt'),null,{polling:50,timeout:4000})
  }finally{await page.evaluate(()=>restoreFrames())}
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
  assert.deepEqual([w,h,turnedScreen],[844,390,false]);
  // A flick followed immediately by a tap may arrive without a synthesized click.
  await touch('touchStart',[{id:1,x:w*.31,y:h*.52}]);
  await touch('touchMove',[{id:1,x:w*.41,y:h*.52}]);
  await touch('touchEnd');
  await noFullscreen();await bounds('#skyLaunch');
  await page.setViewportSize({width:844,height:390});await insets(47,47,0,21);
  await page.waitForFunction(()=>!probe().turnedScreen&&probe().w===844);
  await noFullscreen();
  console.log('App manifest, mobile garage and native orientation change passed');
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
   // Compare layout after a change in safe area.
   const layout=()=>page.evaluate(()=>['brand','keys','spec','start','scene'].map(id=>{
    const el=document.getElementById(id);
    return {x:el.offsetLeft,y:el.offsetTop,width:el.offsetWidth,height:el.offsetHeight}
   }));
   const initial=await layout();
   assert.ok(initial[0].x>=safe&&initial[4].width===width);
   for(const selector of ['#keys','#start','#prev','#next','#kitOpen','#wash']){
    const box=await bounds(selector);
    assert.ok(box.x>=safe-1&&box.x+box.width<=width-safe+1&&box.y+box.height<=height-20,selector)
   }
   await insets(0,0,0,0);
   const plain=await layout();
   assert.deepEqual(plain[4],initial[4],'insets must not shrink the canvas');
   assert.ok(plain[0].x<safe,'garage can use the extra space again')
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
  assert.equal((await state()).azimuth,azimuth,'portrait drag moved the bike');
  await page.evaluate(()=>rotateDevice(90));
  await page.setViewportSize({width:844,height:390});await insets(47,47,0,21);
  await page.waitForSelector('#turnPrompt',{state:'detached'});
  await tap('#skyLaunch');await page.waitForSelector('#airReset');
  await page.waitForSelector('#loader',{state:'hidden'});
  await noFullscreen();await bounds('#airReset');await tap('#airReset');
  assert.equal(await page.locator('#airReset + #airBack').count(),1);
  await tap('#airMap');await bounds('#airAtlas');await tap('#airChartBack');
  await tap('#airBack');await noFullscreen();
  await tap('#start');await page.waitForSelector('#steeringChoice[open]');
  await bounds('#steeringChoice');await bounds('#chooseTilt');await bounds('#chooseArrows');
  assert.deepEqual(await page.evaluate(()=>locks),[]);
  assert.equal((await state()).axis,90);
  await tap('#chooseArrows');await page.waitForSelector('#introGuide.briefing[open]');
  await bounds('#introNext');await tap('#introNext');await page.waitForSelector('#pause');
  await noFullscreen();await bounds('#pause');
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
  // Screen-space controls after the portrait pause.
  for(const dir of [1,-1]){
   await touch('touchStart',[{id:8,x:422,y:194}]);
   await touch('touchMove',[{id:8,x:422+dir*380,y:194}]);
   await page.waitForFunction(dir=>dir*probe().yaw>2.26&&dir*probe().shoulder>.95,dir,{timeout:5000});
   await touch('touchEnd');
   await page.waitForFunction(()=>Math.abs(probe().yaw)+Math.abs(probe().shoulder)<.01,null,{timeout:5000})
  }
  await tap('#pov');
  await page.waitForFunction(()=>document.getElementById('camLabel').textContent==='第三人稱');
  const before=(await state()).radius;
  const pinch=gap=>[{id:1,x:422-gap,y:194},{id:2,x:422+gap,y:194}];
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
  const camera=await bounds('#pov');
  const third=[{id:3,x:camera.x+camera.width/2,y:camera.y+camera.height/2}];
  await touch('touchStart',third);await touch('touchEnd',third);
  assert.equal(await page.locator('#ridePad .down').count(),2);
  await touch('touchEnd');assert.equal(await page.locator('#ridePad .down').count(),0);
  await tap('#miniOpen');await bounds('#atlas');await tap('#atlasExit');
  assert.deepEqual(errors,[]);
  await clearEdge();
  console.log('Installed app, edge-to-edge layout, no extra blur in garage or ride passed');
  console.log('Rotated flight, briefing, riding, three-finger input and both maps passed');

  // A direct 180° flip keeps the grip. A portrait pause allows a fresh grip.
  async function turn(angle,axis,flipped){
   const portrait=angle%180===0;
   await page.evaluate(a=>rotateDevice(a),angle);
   await page.setViewportSize(portrait?{width:390,height:844}:{width:844,height:390});
   if(portrait)await insets(0,0,47,21);else await insets(47,0,0,21);
   if(portrait){
    await page.waitForSelector('#turnPrompt[open]');
    await page.keyboard.press('Escape');
    assert.ok(await page.isVisible('#turnPrompt[open]'));
    return
   }
   await page.waitForSelector('#turnPrompt',{state:'detached'});
   await page.waitForFunction(flip=>!probe().turnedScreen&&probe().rideFlipped===flip&&probe().w===844,flipped,{timeout:5000});
   assert.equal((await state()).axis,axis);
   const gas=await bounds('#padGas'),clutch=await bounds('#padClutch');
   const frame=await bounds('#scene');
   assert.deepEqual([frame.x,frame.y,frame.width,frame.height],[0,0,844,390]);
   for(const box of [gas,clutch,await bounds('#dash'),await bounds('#home')]){
    assert.ok(box.x>=47&&box.y+box.height<=369,angle+' unsafe '+JSON.stringify(box))
   }
   assert.equal(gas.x<clutch.x,flipped);
   for(const end of [1,-1]){
    const dir=(flipped?-1:1)*end;
    const x=gas.x+gas.width/2;
    const y=gas.y+gas.height/2-dir*(gas.height/2-12);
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
  await turn(90,90,false);await turn(270,90,true);await turn(180);await turn(270,270,false);
  await park();
  // Even if supported, fullscreen must not request a native orientation lock.
  await page.evaluate(()=>{screen.orientation.lock=async type=>{locks.push(type)}});
  await tap('#start');
  await page.waitForSelector('#introGuide.briefing[open],#steeringChoice[open]');
  if(await page.isVisible('#chooseArrows'))await tap('#chooseArrows');
  await tap('#introNext');await page.waitForSelector('#pause');
  assert.deepEqual(await page.evaluate(()=>locks),[]);
  await turn(270,270,false);await turn(0);await turn(90,90,false);
  await park();
  assert.deepEqual(await page.evaluate(()=>locks),[]);
  assert.deepEqual(errors,[]);
  console.log('Portrait pause, both landscape grips, controls, maps and garage release passed');
  await page.close();
  const desktop=await browser.newPage({viewport:{width:1440,height:900}});
  await desktop.goto(require('node:url').pathToFileURL('dist/index.html').href);
  await desktop.waitForSelector('#introSkip',{timeout:90000});
  await desktop.click('#introSkip');
  const checkButtons=async on=>{
   await desktop.waitForSelector('#full[aria-pressed="'+on+'"]',{timeout:4000});
   assert.deepEqual(await desktop.locator('[data-fullscreen]').evaluateAll(
    list=>list.map(b=>b.getAttribute('aria-pressed'))),Array(3).fill(String(on)))
  };
  await checkButtons(false);
  await desktop.click('#full');await checkButtons(true);
  assert.equal(await desktop.getAttribute('#full','aria-label'),'退出全螢幕');
  await desktop.click('#full');await checkButtons(false);
  await desktop.evaluate(()=>document.documentElement.requestFullscreen=async()=>{throw Error('Denied')});
  await desktop.click('#full');await checkButtons(true);
  assert.ok(await desktop.isVisible('#screenHint'));
  await desktop.click('#full');await checkButtons(false);
  console.log('Desktop native fullscreen and fallback still sync across all three buttons')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
