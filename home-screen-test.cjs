// Chrome mobile emulation with a stale safe-area-sized visual viewport at cold start.
const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const kind of ['status','bands','sides','turn','installed','both','web','android','line']){
   // A 47-point bar can be reserved once by the host or again by the WebView.
   const clipped=['status','bands','sides'].includes(kind);
   const visibleLength=kind==='status'?797:clipped?750:844;
   const phone=devices[kind==='android'?'Pixel 5':clipped?'iPhone 12':'iPhone 13'];
   const portrait=['status','bands','turn'].includes(kind);
   const page=await browser.newPage({...phone,userAgent:phone.userAgent+(kind==='line'?' Line/15.0.0':''),
    viewport:portrait?{width:390,height:visibleLength}:{width:visibleLength,height:390},
    screen:portrait?{width:390,height:844}:{width:844,height:390},deviceScaleFactor:1});
   page.setDefaultTimeout(90000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const path='dist'+(new URL(r.request().url()).pathname.replace(/^\/$/,'/index.html'));
    if(!fs.existsSync(path))return r.fulfill({status:404});
    if(path!=='dist/game.js')return r.fulfill({path});
    const body=fs.readFileSync(path,'utf8').replace('thumbnails();choose(0);',
     'window.coldSize=()=>[innerWidth,innerHeight,camera.aspect];thumbnails();choose(0);');
    return r.fulfill({body,contentType:'text/javascript'})
   });
   const c=await page.context().newCDPSession(page);
   await c.send('Emulation.setSafeAreaInsetsOverride',{insets:portrait?{left:0,right:0,top:47,bottom:34}:{left:47,right:47,top:0,bottom:21}});
   await page.addInitScript(kind=>{
    if(['turn','status','bands','sides'].includes(kind))Object.defineProperty(navigator,'standalone',{value:true});
    window.fitChanges=[];
    new MutationObserver(list=>{
     for(const {target} of list)if(target.name==='viewport')fitChanges.push(target.content.split('viewport-fit=')[1])
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['content']});
    localStorage.setItem('ghk/display-name','試車');
    if(kind==='both'){
     // All signals stale before the first frame. No resize/rotation is sent to recover them.
     Object.defineProperty(navigator,'standalone',{value:true});
     Object.defineProperties(window,{innerWidth:{value:750},innerHeight:{value:369}});
     Object.defineProperties(visualViewport,{width:{value:750},height:{value:369}});
     document.addEventListener('readystatechange',()=>{
      Object.defineProperties(document.documentElement,{clientWidth:{value:750},clientHeight:{value:369}});
      Object.defineProperties(document.getElementById('viewMeasure'),{offsetWidth:{value:750},offsetHeight:{value:369}})
     },{once:true})
    }
    if(kind==='installed'){
     Object.defineProperty(navigator,'standalone',{value:true});
     window.initialWidth=Object.getOwnPropertyDescriptor(window,'innerWidth');
     Object.defineProperty(window,'innerWidth',{value:750,configurable:true});
     document.addEventListener('readystatechange',()=>Object.defineProperty(document.documentElement,'clientWidth',{value:750,configurable:true}),{once:true});
     Object.defineProperties(visualViewport,{width:{value:750,configurable:true},offsetLeft:{value:47,configurable:true}})
    }
    if(kind==='line')Object.defineProperty(navigator,'clipboard',{value:{writeText:async str=>{window.copied=str}}});
   },kind);
   await page.goto('https://enduro.invalid/?tmp=123#session');
   if(portrait){
    await page.waitForSelector('#turnPrompt[open]');
    assert.equal(await page.locator('#turnPrompt button').count(),0);
    await page.keyboard.press('Escape');
    await page.touchscreen.tap(195,visibleLength/2);
    assert.equal(await page.locator('#turnPrompt').evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true}))),false);
    assert.ok(await page.isVisible('#turnPrompt[open]')&&await page.isHidden('#introSkip'))
   }
   if(clipped){
    await page.waitForFunction(()=>typeof coldSize==='function');
    if(!portrait)await page.waitForSelector('#introSkip');
    const verify=async available=>{
     assert.deepEqual(await page.evaluate(()=>coldSize()),[available,390,available/390]);
     for(const id of ['scene','menu','back']){
      const r=await page.locator('#'+id).boundingBox();
      assert.deepEqual([r.x,r.y,r.width,r.height],portrait?[0,0,390,available]:[0,0,available,390])
     }
     for(const id of ['prev','next','keys','start','wash']){
      const r=await page.locator('#'+id).boundingBox();
      const [lo,hi]=portrait?[r.y,r.y+r.height]:[r.x,r.x+r.width];
      assert.ok(lo>=46&&hi<=available-(portrait?34:47)+1,id+' '+JSON.stringify(r))
     }
    };
    await verify(visibleLength);
    const before=await page.evaluate(()=>fitChanges);
    assert.equal(before.includes('auto'),false);
    assert.match(await page.locator('meta[name=viewport]').getAttribute('content'),/viewport-fit=cover/);
    if(process.argv.includes('--shots'))await page.screenshot({path:'dist/cold-'+kind+'.png'});
    // Release the reserved band without an orientation change.
    await page.setViewportSize(portrait?{width:390,height:844}:{width:844,height:390});
    await page.waitForFunction(()=>coldSize()[0]===844);
    await verify(844);
    if(portrait){
     assert.ok(await page.isVisible('#turnPrompt[open]')&&await page.isHidden('#introSkip'));
     await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,top:0,bottom:21}});
     await page.setViewportSize({width:844,height:390})
    }
    await page.tap('#introSkip');
    assert.equal(await page.locator('#turnPrompt').count(),0);
    await page.tap('#next');await page.waitForSelector('#list .choice:nth-child(2)[aria-pressed=true]');
    await page.tap('#prev');await page.waitForSelector('#list .choice:first-child[aria-pressed=true]');
    assert.deepEqual(await page.evaluate(()=>fitChanges),before);
    assert.deepEqual(errors,[]);console.log('Passed',kind);await page.close();continue
   }
   if(['turn','web','android','line'].includes(kind))assert.ok(!(await page.evaluate(()=>fitChanges)).includes('auto'));
   if(kind==='turn'){
    await page.waitForFunction(()=>typeof coldSize==='function');
    assert.deepEqual(await page.evaluate(()=>coldSize()),[844,390,844/390]);
    assert.notEqual(await page.evaluate(()=>getComputedStyle(document.body).transform),'none');
    if(process.argv.includes('--shots'))await page.screenshot({path:'dist/landscape-start.png'});
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>getComputedStyle(document.body).transform==='none'&&document.getElementById('scene').getBoundingClientRect().width===844)
   }
   if(kind==='installed'||kind==='turn'||kind==='both'){
    await page.waitForSelector('#introSkip');
    assert.equal(await page.locator('#turnPrompt').count(),0);
    assert.ok(await page.isHidden('#homeGuide'));
    const check=async()=>{
     const dims=await page.evaluate(()=>[coldSize(),...['scene','menu','back'].map(id=>{
      const r=document.getElementById(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height]
     })]);
     assert.deepEqual(dims[0],[844,390,844/390]);
     for(const box of dims.slice(1))assert.deepEqual(box,[0,0,844,390])
    };
    await check();
    if(kind==='both'){
     await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');
     await page.waitForSelector('#introGuide.briefing[open]');await page.tap('#introNext');
     await page.waitForSelector('#pause');
     assert.equal(await page.locator('[data-fullscreen]').count(),0);
     const hud=await page.evaluate(()=>['scene','hud','dash','home','padGas','padClutch','miniOpen'].map(id=>{
      const r=document.getElementById(id).getBoundingClientRect();
      return [id,r.left,r.top,r.right,r.bottom]
     }));
     console.log(hud);
     for(const rect of hud.slice(0,2))assert.deepEqual(rect.slice(1),[0,0,844,390]);
     for(const [id,x,y,r,b] of hud.slice(2))assert.ok(x>=47&&y>=0&&r<=797&&b<=369&&r>x&&b>y,id);
     assert.deepEqual(await page.evaluate(()=>coldSize()),[844,390,844/390]);
     if(process.argv.includes('--shots'))await page.screenshot({path:'dist/ride-cold.png'});
     assert.deepEqual(errors,[]);console.log('Passed',kind);await page.close();continue
    }
    if(kind==='installed')await page.evaluate(()=>{Object.defineProperty(window,'innerWidth',initialWidth);delete document.documentElement.clientWidth;delete visualViewport.width;delete visualViewport.offsetLeft;visualViewport.dispatchEvent(new Event('resize'))});
    await page.waitForTimeout(260);await check()
   }else{
    await page.waitForSelector('#homeGuide[open]');
    if(kind==='android'){
     await page.evaluate(()=>{
      const e=new Event('beforeinstallprompt',{cancelable:true});
      e.prompt=()=>{window.prompted=true};e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e)
     });
     await page.tap('#homeInstall');
     assert.ok(await page.evaluate(()=>window.prompted&&document.getElementById('homeInstall').hidden))
    }else if(kind==='line'){
     assert.equal(await page.getAttribute('#homeExternal','href'),'https://enduro.invalid/?openExternalBrowser=1');
     await page.tap('#homeCopy');
     assert.equal(await page.evaluate(()=>copied),'https://enduro.invalid/')
    }else assert.match(await page.innerText('#homeGuide'),/分享.*加入主畫面/);
    for(const el of ['#homeGuide','#homeLater']){
     const b=await page.locator(el).boundingBox();
     assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=845&&b.y+b.height<=391,JSON.stringify(b))
    }
    await page.tap('#homeLater');
    assert.ok(await page.isHidden('#homeGuide'))
   }
   if(process.argv.includes('--shots')&&kind==='installed')await page.screenshot({path:'dist/cold95.png'});
   assert.deepEqual(errors,[]);console.log('Passed',kind);
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
