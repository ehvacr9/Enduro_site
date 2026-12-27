const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

// Separate contact IDs let one finger release or change gear without lifting the other three.
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const phone=devices['iPhone 13'],errors=[];
  const page=await browser.newPage({...phone,viewport:{width:844,height:390},userAgent:phone.userAgent+' Line/15.0.0'});
  page.setDefaultTimeout(100000);
  page.on('pageerror',e=>errors.push(e.message));
  const client=await page.context().newCDPSession(page);
  await page.goto(process.argv[2]||pathToFileURL('dist/index.html').href);
  console.log(await page.title());
  await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');await page.waitForSelector('#introGuide.briefing[open]');
  await page.tap('#introNext');
  await page.tap('#padStart');
  await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
  const points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#ridePad [data-control]')].map((button,i)=>{
   const box=button.getBoundingClientRect();
   return [button.dataset.control,{id:i+1,x:box.x+box.width/2,y:box.y+box.height/2}]
  })));
  const send=(type,...keys)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:keys.map(k=>points[k])});
  const gear=n=>page.waitForFunction(n=>Number(document.getElementById('gear').textContent)===n,n,{timeout:3500});
  const held=async(...keys)=>assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('#ridePad button.down'),b=>b.dataset.control).sort()),keys.sort());
  const gas='ArrowUp',clutch='Space',up='ShiftLeft',down='ControlLeft';
  // Force the shift pointer to arrive before the clutch within a single touch sample.
  points[clutch].id=40;
  const lever=await page.locator('#padClutch').boundingBox();
  points[clutch].y=lever.y+lever.height-10;
  // Start above the centre detent at full throttle.
  points[gas].y=(await page.locator('#padGas').boundingBox()).y+11;
  await send('Start',up,clutch);await gear(1);await send('End',up);
  await send('Start',gas);await send('End',clutch);
  await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>=4,null,{timeout:7500});
  await send('Start',clutch);
  await page.waitForTimeout(450);
  await page.evaluate(()=>{
   const frames=[],lags=[],changes=[],events=[],g=document.getElementById('gear'),gl=document.getElementById('scene').getContext('webgl2');
   const info=gl.getExtension('WEBGL_debug_renderer_info');
   let start=performance.now(),last=start,pressed=0;
   function frame(){
    const now=performance.now();frames.push(now-last);last=now;
    if(window.sampling)requestAnimationFrame(frame)
   }
   window.sampling=true;requestAnimationFrame(frame);
   document.getElementById('ridePad').addEventListener('pointerdown',e=>{
    const key=e.target.closest('button')?.dataset.control;
    events.push(performance.now()-e.timeStamp);
    if(key==='ShiftLeft'||key==='ControlLeft')pressed=performance.now()
   },true);
   new MutationObserver(()=>{
    if(!pressed)return;
    lags.push(performance.now()-pressed);changes.push(Number(g.textContent));pressed=0
   }).observe(g,{childList:true});
   window.report=()=>{
    window.sampling=false;
    const p95=arr=>Math.round(arr.slice().sort((a,b)=>a-b)[Math.ceil(arr.length*.95)-1]);
    return {renderer:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),frames:frames.length,
     seconds:+((last-start)/1000).toFixed(2),fps:+(1000*frames.length/(last-start)).toFixed(1),
     p95Frame:p95(frames),over100:frames.filter(v=>v>100).length,maxFrame:Math.round(Math.max(...frames)),
     p95Event:p95(events),p95ShiftHUD:p95(lags),changes}
   }
  });
  const expected=[],speeds=[];
  for(let i=0;i<48;i++){
   // Alternate sustained four-finger input with a straight, clutch-out acceleration.
   if(i&&i%6===0){
    await send('End',gas);
    await page.waitForTimeout(220);
    await send('End',clutch);
    await send('Start',gas);
    await page.waitForFunction(()=>Number(document.getElementById('km').textContent)>=5,null,{timeout:4500});
    await send('Start',clutch);
    await held(gas,clutch)
   }
   speeds.push(Number(await page.textContent('#km')));
   const turn=i%2?'ArrowRight':'ArrowLeft',shift=i%2?down:up,goal=i%2?1:2;
   await send('Start',turn);
   await page.waitForTimeout(90);
   await send('Start',shift);
   await gear(goal);expected.push(goal);
   await held(gas,turn,clutch,shift);
   await send('End',shift);
   await held(gas,turn,clutch);
   await page.waitForTimeout(145);
   await send('End',turn);
   await held(gas,clutch)
  }
  const data=await page.evaluate(()=>report());
  console.log(data);
  console.log('Moving shifts',speeds.filter(v=>v>0).length,'/',speeds.length,'speed',Math.min(...speeds),'-',Math.max(...speeds),'km/h');
  assert.deepEqual(data.changes,expected);
  await send('Start','ArrowLeft',up);await held(gas,clutch,'ArrowLeft',up);
  // Keep all four fingers down while crossing the neutral detent in both directions.
  const bar=await page.locator('#padGas').boundingBox();
  for(const [fraction,value] of [[.5,0],[.96,-100],[.03,100],[.96,-100]]){
   points[gas].y=bar.y+bar.height*fraction;
   await send('Move',gas,clutch,'ArrowLeft',up);await held(gas,clutch,'ArrowLeft',up);
   assert.equal(Number(await page.getAttribute('#padGas','aria-valuenow')),value)
  }
  await send('Cancel');await held();
  await page.tap('#home');await page.tap('#confirmOK');
  assert.deepEqual(errors,[]);
  console.log('PASS: held four contacts through braking, reopening and cancellation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
