const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');

function observeMap(){
 window.mapAudit=()=>{
  const f=planFrame(),route=garageRoutes[scout.index],nodes=route.free?scout.network:route.nodes;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const q of nodes){
   const [x,y]=f.xy(q);
   if(scout.occlusion.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))throw Error(route.title+' covered by controls');
   x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
  }
  if(x0<5||x1>f.w-5||y0<scout.minY||y1>scout.maxY)throw Error(route.title+' clipped');
  return [scout.facing,round(100*max((x1-x0)/f.w,(y1-y0)/(scout.maxY-scout.minY)))]
 };
 window.checkMapRoutes=()=>garageRoutes.map((_,index)=>{
  selectPlan(index);return mapAudit()
 });
 window.turned=()=>!scout.turn;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);','('+observeMap.toString()+')();thumbnails();choose(0);');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#loader',{state:'hidden'});await page.click('#routeSelect');
  await page.click('[data-route="0"]');
  assert.ok(await page.evaluate(()=>!!document.querySelector('.planFade')));
  await page.locator('.planFade').waitFor({state:'detached'});
  for(const [width,height] of [[1280,720],[1920,1080],[390,844],[844,390],[1024,768]]){
   await page.setViewportSize({width,height});
   const routes=await page.evaluate(()=>checkMapRoutes());
   console.log(width,height,routes.map(a=>a[1]));
   assert.ok(routes.length===6&&routes.every(a=>a[1]>=65))
  }
  await page.keyboard.press('n');await page.waitForFunction(()=>turned());
  assert.equal((await page.evaluate(()=>mapAudit()))[0],0);
  await page.click('#planLeft');await page.waitForFunction(()=>turned());
  await page.click('#zoomMore');await page.click('#zoomAll');await page.evaluate(()=>mapAudit());
  await page.click('#planExpand');await page.evaluate(()=>mapAudit());
  await page.click('#planExpand');await page.emulateMedia({reducedMotion:'reduce'});
  await page.click('[data-route="1"]');assert.equal(await page.locator('.planFade').count(),0);
  await page.click('#lockRoute');assert.match(await page.innerText('#routeLabel'),/萊爾富/);
  assert.deepEqual(errors,[]);
  console.log('Passed planner fit, orientation, transitions, zoom, expand and reduced motion')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
