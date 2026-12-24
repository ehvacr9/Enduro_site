const {chromium}=require('playwright');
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
 window.checkMapRoutes=()=>garageRoutes.map((_,index)=>{
  selectPlan(index);
  const pressed=document.querySelectorAll('#routes [aria-pressed="true"]');
  if(pressed.length!==1||Number(pressed[0].dataset.route)!==index)throw Error('route selection mismatch');
  if(getComputedStyle($('routes').querySelector('.lesson b'),'::before').content!=='none')throw Error('fixed lesson marker');
  return mapAudit()
 });
 window.auditHeadings=()=>{
  const corners=[];
  for(let i=0;i<4;i++){
   turnPlan(1);animatePlanTurn(performance.now()+800);
   const base=zoomState().join();
   for(let j=0;j<6;j++){
    selectPlan(j);
    if(!turned()||base!==zoomState().join())throw Error('unexpected camera change');
    mapAudit()
   }
   corners.push(scout.facing)
  }
  return corners
 };
 window.turned=()=>!scout.turn&&!scout.refit;
 window.zoomState=()=>[scout.scale,scout.fit,scout.angle,!!scout.wheel,scout.x,scout.z];
 window.zoomTest=()=>{
  selectPlan(0);
  const base=zoomState().join();
  for(const i of [1,2,3,4,5,1,5,0]){
   selectPlan(i);
   if(zoomState().join()!==base)return false;
   animatePlanTurn(performance.now()+240);
   if(zoomState().join()!==base)return false
  }
  for(const k of [8,.6]){
   planZoom(k,scout.w*.42,scout.cy*.81);
   const before=zoomState(),same=scout.index;
   selectPlan(k<1?same:5);
   if(!scout.refit||zoomState().join()!==before.join())return false;
   const {start,ms}=scout.refit;
   let last=before[0];
   for(const t of [.25,.5,.75,1]){
    animatePlanTurn(start+ms*t+0.01);
    if((scout.scale-last)*(k-1)>=0||scout.angle!==before[2])return false;
    last=scout.scale
   }
   if(!turned()||zoomState().join()!==base)return false
  }
  planZoom(2);selectPlan(3);planZoom(1.2);
  if(scout.refit)return false;
  turnPlan(1);selectPlan(5);
  if(!scout.turn||!scout.refit)return false;
  animatePlanTurn(performance.now()+800);mapAudit();
  turnPlan(-1);animatePlanTurn(performance.now()+800);
  return turned()&&zoomState().join()===base
 };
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
  await page.waitForFunction(()=>turned());assert.ok(await page.evaluate(()=>zoomTest()));
  const zoom=()=>page.evaluate(()=>zoomState());
  const wheel=async dy=>{
   const before=(await zoom())[0];
   await page.mouse.wheel(0,dy);
   await page.waitForFunction(b=>zoomState()[0]!==b&&!zoomState()[3],before,{timeout:5000});
   return (await zoom())[0]
  };
  for(let i=0;i<6;i++){
   await page.click('[data-route="'+i+'"]');await page.waitForFunction(()=>turned());
   const [initial,fit]=await zoom();assert.equal(initial,fit);
   const box=await page.locator('#netmap').boundingBox();
   await page.mouse.move(box.x+box.width*.55,box.y+box.height*.58);
   assert.ok(await wheel(125)<fit,'zoom out '+i);
   assert.ok(await wheel(-250)>fit,'zoom in '+i);
   await page.click('#zoomAll');assert.equal((await zoom())[0],fit);
   assert.ok(await page.isEnabled('#zoomLess'))
  }
  await page.click('#planLeft');await page.waitForFunction(()=>turned());
  const facing=(await zoom())[2];assert.notEqual(facing,0);
  await page.click('#zoomLess');assert.equal((await zoom())[2],facing);
  await page.click('#zoomAll');
  assert.equal((await zoom())[2],facing);
  await page.click('#zoomMore');await page.click('[data-route="4"]');await page.waitForFunction(()=>turned());
  assert.equal((await zoom())[2],facing);await page.evaluate(()=>mapAudit());
  await page.click('#planCancel');await page.click('#routeSelect');assert.equal((await zoom())[2],facing);
  await page.click('#planNorth');await page.waitForFunction(()=>turned());
  for(const [width,height] of [[1280,720],[1920,1080],[390,844],[844,390],[1024,768]]){
   await page.setViewportSize({width,height});
   const routes=await page.evaluate(()=>checkMapRoutes());
   console.log(width,height,routes.map(a=>a[1]));
   assert.ok(routes.length===6&&routes.every(a=>a[0]===0&&a[1]>=65));
   assert.ok(await page.evaluate(()=>zoomTest()))
  }
  const headings=await page.evaluate(()=>auditHeadings());
  assert.deepEqual(headings,[3,2,1,0]);
  await page.click('#planRight');await page.waitForFunction(()=>turned());
  await page.keyboard.press('n');await page.waitForFunction(()=>turned());
  assert.equal((await page.evaluate(()=>mapAudit()))[0],0);
  await page.click('#planLeft');await page.waitForFunction(()=>turned());
  await page.click('#zoomMore');await page.click('#zoomAll');assert.notEqual((await page.evaluate(()=>mapAudit()))[0],0);
  await page.click('#planExpand');await page.evaluate(()=>mapAudit());
  await page.click('#planExpand');await page.emulateMedia({reducedMotion:'reduce'});
  await page.click('#zoomMore');await page.click('[data-route="1"]');await page.click('[data-route="5"]');assert.ok(await page.evaluate(()=>turned()));
  await page.click('[data-route="1"]');assert.ok(await page.evaluate(()=>turned()));
  await page.click('#lockRoute');assert.match(await page.innerText('#routeLabel'),/萊爾富/);
  assert.deepEqual(errors,[]);
  console.log('Passed planner fit, orientation, fixed framing, zoom, expand and reduced motion')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
