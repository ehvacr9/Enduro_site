// Built client on an intercepted origin. All assets and test rankings are local.
const {chromium,devices}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390}});
  const errors=[],queries=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
  await page.route('**/*',route=>{
   const key=new URL(route.request().url()).pathname.slice(1)||'index.html';
   if(key.startsWith('v1/board')){
    queries.push(new URL(route.request().url()).searchParams.get('route'));
    return route.fulfill({json:{rows:Array.from({length:13},(_,n)=>({place:n+1,name:'光華坑測試車友'+n,bike:n,time:9055+142*n,date:'2026-12-27',focus:n===11}))}})
   }
   if(!/^(index.html|styles.css|game.js|three.min.js|previews\/\d+\.webp)$/.test(key))return route.fulfill({status:404});
   const path='dist/'+key;
   if(key==='game.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path,'utf8')
    .replace(/const online=typeof location[^;]+;/,'const online=true;')});
   return route.fulfill({path})
  });
  const client=await page.context().newCDPSession(page);
  await page.addInitScript(()=>localStorage.setItem('ghk/display-name','行動測試'));
  await page.goto('https://enduro.invalid/');await page.tap('#homeLater');await page.tap('#introSkip');
  async function inspect(selectors,name){
   const bad=await page.evaluate(q=>[...document.querySelectorAll(q)].filter(o=>{
    const r=o.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    return !r.width||r.top<-.5||r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
     (!o.matches('.dialog')&&!o.contains(document.elementFromPoint(x,y)))||o.scrollWidth>o.clientWidth+2
   }).map(o=>[o.id||o.className,Math.round(o.scrollWidth-o.clientWidth)]),selectors);
   if(process.argv.includes('--shots'))await page.screenshot({scale:'css',path:'dist/'+name+'.png'});
   assert.deepEqual(bad,[],name)
  }
  for(const [width,height,edge,bottom] of [[844,390,47,21],[568,320,0,0],[844,295,47,21],[390,844,47,34]]){
   const turned=width<height;
   await page.setViewportSize({width,height});
   await client.send('Emulation.setSafeAreaInsetsOverride',{insets:turned?{left:0,right:0,top:edge,bottom}:{left:edge,right:edge,top:0,bottom}});
   await page.waitForTimeout(150);
   await page.tap('#info');await inspect('.dialog,#close,#accept,.lessonOverview svg,.lessonNotes','lessonInfo'+width+'x'+height);
   assert.ok(await page.locator('.lessonOverview svg').evaluate(el=>el.clientHeight>=110));
   await page.tap('#close');await page.tap('#weatherSelect');
   await page.tap('#forecasts [data-sky="0"]');await page.tap('[data-light=sunset]');
   await inspect('.dialog,#accept,#close,#forecasts button,#dryLight button,#weatherControls','sunset'+width+'x'+height);
   assert.equal(await page.isVisible('#amount'),false);
   await page.tap('#accept');
   assert.equal(await page.getAttribute('body','data-sky'),'sunset');
   await page.tap('#weatherSelect');
   assert.equal(await page.getAttribute('[data-light=sunset]','aria-pressed'),'true');
   await page.tap('[data-light=day]');await page.tap('#close');
   assert.equal(await page.getAttribute('body','data-sky'),'sunset');
   await page.tap('#weatherSelect');await page.tap('#forecasts [data-sky="1"]');
   await inspect('.dialog,#accept,#close,#forecasts button,#amount,#wxStats,#weatherControls','weather'+width+'x'+height);
   assert.equal(await page.isEnabled('#amount'),true);
   await page.tap('#amount');await page.tap('#accept');
   await page.tap('#keys',{timeout:5000});await page.tap('.touchGuide .keyTabs button:first-child');
   await inspect('.dialog,#close,#accept,.touchGuide,.keyTabs button,.touchScroll','help'+width+'x'+height);
   await page.tap('#close');await page.tap('#ranks');
   await page.waitForSelector('#rankList .rankRow',{timeout:5000});
   assert.equal(await page.locator('#rankList .rankRow').count(),10);
   assert.equal(await page.locator('#rankNear .rankRow').count(),3);
   await inspect('.dialog,#close,#rankRoute,#rankQuery,#rankLookup,#rankMine,#rankNear .rankRow,.rankScroll','rank'+width+'x'+height);
   assert.equal(await page.locator('#board select').count(),0);
   await page.tap('#rankRoute');await inspect('#rankOptions,#rankOptions button','rankMenu'+width+'x'+height);
   assert.equal(await page.locator('#rankOptions button').count(),4);
   await page.keyboard.press('Escape');assert.ok(await page.isHidden('#rankOptions'));
   await page.tap('#rankRoute');await page.tap('#rankOptions button:last-child');
   await page.waitForSelector('#rankList .rankRow',{timeout:5000});
   assert.equal(queries.at(-1),'3');
   await page.tap('#rankRoute');await page.keyboard.press('Home');await page.keyboard.press('Enter');
   await page.waitForSelector('#rankList .rankRow',{timeout:5000});
   assert.equal(queries.at(-1),'0');
   await page.tap('#close');await page.tap('#collect');await page.tap('#shelfBike');
   await inspect('#shelfBike,#shelfMenu','menu'+width+'x'+height);
   assert.equal(await page.locator('#shelfMenu button').count(),19);
   if(turned){
    const r=await page.locator('#shelfMenu').boundingBox();
    const drag=(type,f)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:f==null?[]:[{id:1,x:r.x+r.width*f,y:r.y+r.height*.5}]});
    await drag('Start',.15);await drag('Move',.65);await drag('End');
    assert.ok(await page.locator('#shelfMenu').evaluate(el=>el.scrollTop>10))
   }
   await page.keyboard.press('End');await page.keyboard.press('Enter');
   assert.equal(await page.getAttribute('#shelfMenu [aria-selected=true]','data-bike'),'18');
   await page.tap('#close');
   await page.tap('#routeSelect');await page.tap('[data-route="0"]');await page.tap('#lockRoute');
   await page.tap('#info');await inspect('.dialog,#accept,#close,.routeOverview,.routeSections,#cpPicker,#cpNext,#sectionPlan','routeInfo'+width+'x'+height);
   await page.tap('#cpNext');assert.equal(await page.inputValue('#cpPicker'),'1');
   await page.tap('#close');await page.tap('#routeSelect');await page.tap('#routes .lesson');await page.tap('#lockRoute');
   console.log('PASS help, Top 10 + neighbors, bike menu',width,height)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
