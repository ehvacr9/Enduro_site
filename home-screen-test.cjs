// Chrome mobile emulation with a stale safe-area-sized visual viewport at cold start.
const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const kind of ['turn','installed','web','android','line']){
   const phone=devices[kind==='android'?'Pixel 5':'iPhone 13'];
   const page=await browser.newPage({...phone,userAgent:phone.userAgent+(kind==='line'?' Line/15.0.0':''),
    viewport:kind==='turn'?{width:390,height:844}:{width:844,height:390},screen:{width:844,height:390},deviceScaleFactor:1});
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
   await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,top:0,bottom:21}});
   await page.addInitScript(kind=>{
    if(kind==='turn')Object.defineProperty(navigator,'standalone',{value:true});
    localStorage.setItem('ghk/display-name','試車');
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
   if(kind==='turn'){
    await page.waitForSelector('#introSkip');
    assert.deepEqual(await page.evaluate(()=>coldSize()),[844,390,844/390]);
    assert.notEqual(await page.evaluate(()=>getComputedStyle(document.body).transform),'none');
    if(process.argv.includes('--shots'))await page.screenshot({path:'dist/landscape-start.png'});
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>getComputedStyle(document.body).transform==='none'&&document.getElementById('scene').getBoundingClientRect().width===844)
   }
   if(kind==='installed'||kind==='turn'){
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
