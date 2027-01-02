const {chromium}=require('./qa/iphone/node_modules/playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');

function observeMap(){
 window.mapAudit=()=>{
  const f=planFrame(),route=garageRoutes[scout.index],nodes=scout.boundsNodes;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const q of nodes){
   const [x,y]=f.xy(q);
   if(scout.occlusion.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))throw Error(route.title+' covered by controls');
   x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
  }
  if(x0<5||x1>f.w-5||y0<scout.minY||y1>scout.maxY)throw Error(route.title+' clipped');
  return [scout.facing,round(100*max((x1-x0)/f.w,(y1-y0)/(scout.maxY-scout.minY)))]
 };
 window.northUp=()=>{
  const f=planFrame(),[x,y]=f.xy({x:f.x,z:f.z-10});
  const needle=new DOMMatrix(getComputedStyle($('planNeedle')).transform);
  return turned()&&scout.facing===0&&scout.scale===scout.fit&&abs(x-f.w/2)<1e-6&&y<f.h/2&&
   abs(needle.a-1)<1e-6&&abs(needle.b)<1e-6&&$('planNorth').getAttribute('aria-description')==='北方在地圖上方'
 };
 window.turned=()=>!scout.turn&&!scout.refit&&!scout.wheel;
 window.zoomState=()=>({scale:scout.scale,fit:scout.fit,angle:scout.angle,full:scout.full,x:scout.x,z:scout.z,spot:$('planSpot').value});
}

(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);','('+observeMap.toString()+')();thumbnails();choose(0);');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  const zoom=()=>page.evaluate(()=>zoomState());
  const wait=()=>page.waitForFunction(()=>turned());
  const checkFit=async expected=>{
   await wait();
   const state=await zoom();
   assert.ok(state.full&&state.scale===state.fit,JSON.stringify(state));
   if(expected)assert.deepEqual(state,expected);
   assert.ok(await page.isDisabled('#zoomLess'));
   assert.ok(await page.isHidden('#island'));
   await page.evaluate(()=>mapAudit());
   return state
  };
  const cdp=await page.context().newCDPSession(page);
  for(const place of ['twForest','twCoast','twZhongkeng','twSchool']){
   await page.click('#journeyMap');await page.click('#'+place);
   await page.waitForSelector('#lockRoute');await page.waitForSelector('#island',{state:'hidden'});
   const base=await checkFit();
   assert.ok(await page.evaluate(()=>northUp()),'north-up at full extent');
   const box=await page.locator('#netmap').boundingBox();
   const touch=(type,gap)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:gap?
    [-1,1].map((sign,id)=>({id,x:box.x+box.width*.5+sign*gap,y:box.y+box.height*.5})):[]});
   await page.mouse.move(box.x+box.width*.57,box.y+box.height*.56);
   await page.mouse.wheel(0,600);await page.waitForTimeout(120);await checkFit(base);
   await page.mouse.wheel(0,-240);await page.waitForFunction(()=>zoomState().scale>zoomState().fit&&turned());
   await page.mouse.wheel(0,600);await page.waitForFunction(()=>zoomState().full);
   await checkFit(base);
   await page.click('#zoomMore');await page.click('#zoomLess');await checkFit(base);
   await page.keyboard.press('Equal');assert.ok((await zoom()).scale>base.scale);
   await page.keyboard.press('Minus');await page.keyboard.press('Minus');await checkFit(base);
   await touch('touchStart',70);await touch('touchMove',126);
   await page.waitForFunction(()=>zoomState().scale>zoomState().fit);
   await touch('touchMove',45);await touch('touchEnd');await checkFit(base);
   await page.click('#planLeft');const left=await checkFit();assert.equal(left.angle,-Math.PI/2);
   await page.click('#zoomMore');await page.keyboard.press('0');await checkFit(left);
   await page.keyboard.press('m');await checkFit();await page.keyboard.press('m');await checkFit(left);
   await page.click('#planNorth');await checkFit(base);
   for(const [width,height] of [[390,844],[844,390],[1280,720]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(160);await checkFit();
   }
   await page.click('#planCancel');await page.waitForSelector('#journeyTitle[open]');
   console.log(place,'passed wheel, buttons, keys, pinch, rotation and resize');
   await page.emulateMedia({reducedMotion:'reduce'})
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
