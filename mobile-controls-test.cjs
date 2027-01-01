const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

// Send simultaneous fingers through Chrome's input pipeline, including pointer capture and cancellation.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,viewport:{width:844,height:390},userAgent:phone.userAgent+' Line/15.0.0'});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(100000);
  const client=await page.context().newCDPSession(page);
  const ctl=key=>'[data-control="'+key+'"]';
  async function fingers(type,...keys){
   const touchPoints=await Promise.all(keys.map(async(key,id)=>{
    const box=await page.locator(ctl(key==='ArrowDown'?'ArrowUp':key)).boundingBox();
    return {id:id+1,x:box.x+box.width/2,y:box.y+(key==='ArrowUp'?11:key==='ArrowDown'||key==='Space'?box.height-11:box.height/2)}
   }));
   await client.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  const tap=selector=>page.tap(selector,{timeout:6000});
  const checkPad=async()=>{
   const missed=await page.evaluate(()=>Array.from(document.querySelectorAll('#ridePad button,#actions button,#miniOpen')).filter(btn=>{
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
  for(const [name,icon] of [['看儀表','speedometer'],['看全車','camera']]){
   const style=await page.evaluate(()=>['wash','cockpit','suspensionOpen'].map(id=>{
    const s=getComputedStyle(document.getElementById(id));return [s.backgroundColor,s.border,s.boxShadow]
   }));
   assert.deepEqual(style[0],style[1]);assert.deepEqual(style[0],style[2]);
   assert.equal(await page.innerText('#cockpit'),name);
   assert.equal(await page.locator('#cockpit svg:visible').count(),1);
   assert.ok(await page.isVisible('#cockpit .icon-'+icon));
   assert.equal(await page.locator('#cockpit svg:visible').evaluate(el=>getComputedStyle(el).color),'rgb(255, 153, 95)');
   await tap('#cockpit')
  }
  await tap('#info');
  assert.doesNotMatch(await page.innerText('#lessonIntro'),/CRF300L|Shift|空白鍵/);
  await tap('#close');await tap('#start');
  await page.waitForSelector('#steeringChoice[open]');
  assert.equal(await page.isVisible('#countdown'),false);
  assert.match(await page.innerText('#chooseTilt'),/推薦/);
  await tap('#chooseArrows');
  await page.waitForSelector('#introGuide.briefing[open]');
  const instructions=await page.textContent('#introText');
  assert.match(instructions,/左轉.*右轉.*發動/s);
  assert.doesNotMatch(instructions,/空白鍵|Shift/);
  await tap('#introNext');
  assert.equal(await page.locator('.drive.turn:visible').count(),2);
  await checkPad();
  const fold=async on=>{
   await tap('#hudFold');
   await page.waitForSelector('#hudFold[aria-expanded="'+!on+'"]',{timeout:3500});
   assert.equal(await page.isVisible('#map'),!on);
   assert.equal(await page.isVisible('#home'),!on);
   for(const id of ['km','gear','miniOpen','pause','padRescue','padGas','padClutch'])assert.ok(await page.isVisible('#'+id),id);
   await checkPad()
  };
  const mainBoxes=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#ridePad .drive,#ridePad .lever'),button=>{
   const {left,top,right,bottom,width,height}=button.getBoundingClientRect();
   return {left,top,right,bottom,width,height,clutch:button.id==='padClutch',shift:/^(ShiftLeft|ControlLeft)$/.test(button.dataset.control)}
  }));
  for(const [width,height,edge,bottom] of [[568,320,0,0],[667,375,0,0],[812,320,47,21],[844,295,47,21],[932,430,59,21],[844,390,47,21]]){
   await page.setViewportSize({width,height});
   await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:edge,right:edge,bottom,top:0}});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   await checkPad();
   const coach=await page.evaluate(()=>{
    const byId=id=>document.getElementById(id);
    const rect=id=>byId(id).getBoundingClientRect();
    const card=rect('course'),text=rect('lessonText'),review=rect('lessonReview');
    const centered=r=>Math.abs((r.left+r.right)/2-innerWidth/2)<1;
    const clear=id=>card.left>=rect(id).right||card.top>=rect(id).bottom||card.bottom<=rect(id).top;
    const buttons=['rideFly','pov','rideKeys','pause'].map(id=>{
     const s=getComputedStyle(byId(id)),r=rect(id);
     return [s.backgroundColor,s.borderRadius,s.padding,s.borderWidth,Math.round(r.width),Math.round(r.height)].join('/')
    });
    const sameTile=new Set(buttons).size===1&&getComputedStyle(byId('pov')).backgroundColor!=='rgba(0, 0, 0, 0)';
    byId('coach').classList.add('compact');
    const small=rect('course');
    byId('coach').classList.remove('compact');
    return [Math.round(card.height),Math.round(small.height),text.bottom<=card.bottom,review.right<=rect('bearing').left+1,card.right<=rect('timebox').left+1,centered(card),centered(small),clear('dash'),clear('mapbox'),sameTile]
   });
   if(process.argv.includes('--shots'))await page.screenshot({path:'dist/pad-'+width+'-'+height+'.png',scale:'css'});
   console.log('Tutorial HUD',width,coach);
   assert.ok(coach[0]<height*.30&&coach[1]<coach[0]&&coach.slice(2).every(Boolean));
   const before=await mainBoxes();
   await fold(true);
   const compact=await page.locator('#course').boundingBox();
   assert.ok(compact&&compact.height<coach[0]&&await page.isVisible('#lessonText'));
   assert.deepEqual(await mainBoxes(),before);
   if(process.argv.includes('--shots'))await page.screenshot({path:'dist/fold-'+width+'-'+height+'.png',scale:'css'});
   await fold(false);
   const boxes=await mainBoxes();
   for(const box of boxes){
    assert.ok(box.left>=0&&box.top>=0&&box.right<=width+1&&box.bottom<=height+1,JSON.stringify(box));
    assert.ok(box.width>=(box.shift?44:box.clutch?54:64)&&box.height>=(box.clutch?120:height<=315?40:44),JSON.stringify(box));
    assert.ok(box.right<=width*.3||box.left>=width*.7,'controls should leave the middle of the road clear')
   }
   assert.equal(await page.locator('#padMore,#tiltQuick,#tiltReadout').count(),0);
   const needed=['#ridePad #horn','#padRescue','#actions #pov','#padModes #padStand','#padStart','#miniAxis','#miniOpen',
    ...['KeyA','KeyD','KeyW','KeyS','KeyZ','KeyX','ShiftLeft','ControlLeft','Space','ArrowLeft','ArrowRight','ArrowUp'].map(ctl)];
   assert.deepEqual(await page.evaluate(list=>list.filter(selector=>!document.querySelector(selector)?.offsetWidth),needed),[]);
   assert.equal(await page.innerText('#horn'),'喇叭');
   const horn=await page.locator('#horn').boundingBox(),light=await page.locator(ctl('KeyZ')).boundingBox();
   const leg=await page.locator(ctl('KeyA')).boundingBox();
   const lever=await page.locator('#padClutch').boundingBox();
   const up=await page.locator(ctl('ShiftLeft')).boundingBox(),down=await page.locator(ctl('ControlLeft')).boundingBox();
   assert.ok(up.x===down.x&&up.width===down.width&&up.y+up.height<down.y&&up.width>=80);
   assert.ok(lever.x>=0&&lever.x+lever.width<=horn.x&&leg.y+leg.height<=horn.y&&light.y+light.height<=leg.y&&leg.x<width*.32);
   assert.equal(await page.locator('#padLeft button').count(),2);
  }
  console.log('Both garage icons and six landscape layouts passed');
  // Exercise both steering directions before ignition, then check that the prompt moves on to the starter.
  for(const key of ['ArrowLeft','ArrowRight']){
   await page.waitForSelector(ctl(key)+'.lessonCue',{timeout:5000});
   await fingers('touchStart',key);
   await page.waitForTimeout(650);
   await fingers('touchEnd');
   await page.waitForTimeout(350)
  }
  await page.waitForSelector('#padStart.lessonCue',{timeout:5000});
  assert.match(await page.textContent('#lessonText'),/發動/);
  const axis=()=>page.getAttribute('#miniAxis','aria-pressed');
  const original=await axis();await tap('#miniAxis');assert.notEqual(await axis(),original);
  await tap('#miniAxis');assert.equal(await axis(),original);
  assert.match(await page.getAttribute('#pov','aria-label'),/視角/);
  assert.equal(await page.isVisible('#pov.lessonCue'),false);
  await tap('#pov');
  await page.waitForFunction(()=>document.getElementById('camLabel').textContent==='第三人稱');
  await tap('#pov');
  await tap('#padStand');await page.waitForSelector('#padStand[aria-pressed="true"]',{timeout:3500});
  await tap('#padStand');
  await fingers('touchStart','Space');
  await page.waitForFunction(()=>document.getElementById('road').textContent.includes('離合器'),null,{timeout:3000});
  assert.equal(await page.innerText('#rpm'),'0');
  await fingers('touchEnd');
  // A second finger folds the display without releasing the clutch.
  const hold=await page.locator('#padClutch').boundingBox(),foldBox=await page.locator('#hudFold').boundingBox();
  const press={id:1,x:hold.x+hold.width/2,y:hold.y+hold.height-10};
  const finger={id:2,x:foldBox.x+foldBox.width/2,y:foldBox.y+foldBox.height/2};
  const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',press);await send('touchStart',press,finger);
  await send('touchEnd',finger);
  await page.waitForSelector('#hudFold[aria-expanded=false]',{timeout:4500});
  assert.ok(await page.isVisible('#padClutch.down'));
  await send('touchEnd');await fold(false);
  const startSlot=await page.locator('#padStart').boundingBox();
  await tap('#padStart');
  await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
  await page.waitForSelector('#padCare #beam');
  const headlight=await page.locator('#beam').boundingBox();
  assert.equal(headlight.x,startSlot.x);
  assert.ok(Math.abs(headlight.width-(startSlot.width-3)/2)<1);
  await fingers('touchStart','Space','ShiftLeft');
  await page.waitForFunction(()=>document.getElementById('gear').textContent==='1',null,{timeout:4500});
  assert.equal(await page.locator('#ridePad .down').count(),2);
  await fingers('touchEnd');
  const throttle=await page.locator('#padGas').boundingBox();
  const open=async(type,level)=>{
   await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{id:1,x:throttle.x+throttle.width/2,y:throttle.y+throttle.height/2-Math.sign(level)*(6+Math.abs(level)*(throttle.height/2-20))}]});
   const actual=Number(await page.getAttribute('#padGas','aria-valuenow'));
   assert.ok(Math.abs(actual-level*100)<3,'throttle '+actual+' vs '+level)
  };
  await open('touchStart',.22);await open('touchMove',.85);await open('touchMove',.5);
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>1,null,{timeout:6500});
  console.log('Touch clutch, first gear, throttle and launch passed');
  await open('touchMove',0);await open('touchMove',-.33);await open('touchMove',-1);
  await open('touchMove',.45);await fingers('touchStart','ArrowUp','ArrowLeft');
  assert.equal(await page.locator('#ridePad .down').count(),2);
  await fingers('touchCancel');
  assert.equal(await page.getAttribute('#padGas','aria-valuenow'),'0');
  assert.equal(await page.locator('#ridePad .down').count(),0);
  await fingers('touchStart','Space','ArrowDown');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)===0,null,{timeout:6000});
  await fingers('touchEnd');
  await page.waitForFunction(()=>!document.getElementById('padStart').disabled,null,{timeout:6500});
  await page.waitForSelector('#padStart');
  assert.ok(await page.isHidden('#beam'));
  assert.deepEqual(await page.locator('#padStart').boundingBox(),startSlot);
  await tap('#home');await tap('#confirmCancel');
  await page.waitForSelector('#countdown.lessonResume:not(.go)',{timeout:3500});
  await page.waitForSelector('#countdown',{state:'hidden',timeout:7500});
  await tap('#pause');await tap('#pauseHome');await tap('#confirmCancel');
  assert.ok(await page.isVisible('#pauseHome'));
  await tap('#pauseHome');await tap('#confirmOK');
  console.log('Steering, cancellation, braking and in-gear stall passed');
  await tap('#routeSelect');await tap('#twForest');await tap('[data-route="0"]');await tap('#lockRoute');
  await tap('#start');await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await checkPad();
  assert.equal(await page.locator('[data-fullscreen]').count(),0);
  assert.ok(await page.isVisible('#rideKeys'));
  await tap('#pilot');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>1,null,{timeout:9000});
  assert.equal(await page.getAttribute('#pilot','aria-pressed'),'true');
  assert.match(await page.getAttribute('#pilot','title'),/關閉自動駕駛/);
  await fold(true);
  assert.ok(await page.isVisible('#pilot')&&await page.isHidden('#course'));
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/fold-pilot.png',scale:'css'});
  await fingers('touchStart','ArrowDown');
  await page.waitForSelector('#pilot[aria-pressed="false"]',{state:'attached',timeout:4000});
  await fingers('touchEnd');await fold(false);
  await page.waitForFunction(()=>!document.getElementById('padStart').disabled,null,{timeout:7000});
  await tap('#pilot');
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>1,null,{timeout:9000});
  assert.equal(await page.getAttribute('#pilot','aria-pressed'),'true');
  await tap('#home');await tap('#confirmOK');
  assert.deepEqual(errors,[]);
  console.log('Mobile ride toolbar, cold start, takeover and warm auto restart passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
