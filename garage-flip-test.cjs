// 從左右橫拿直接翻面，或途中經過直向。另模擬瀏覽器晚一拍才更新可見寬度。
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.garageLayout=()=>{
  // The toolbar can change the visible width before the layout viewport resizes.
  const {width,height,offsetLeft,offsetTop}=visualViewport;
  const layout={size:[width,height],game:[innerWidth,innerHeight],turned:turnedScreen,items:{},bad:[]};
  for(const id of ['spec','stats','start','onlineRide','dynoButton']){
   const el=$(id),r=el.getBoundingClientRect();
   layout.items[id]=[r.x,r.y,r.width,r.height].map(Math.round);
   if(!r.width||!r.height||r.left<offsetLeft-1||r.top<offsetTop-1||
      r.right>offsetLeft+width+1||r.bottom>offsetTop+height+1)layout.bad.push(id);
   if(el.matches('button')&&!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))layout.bad.push(id+' blocked')
  }
  if(Math.abs(innerWidth-(turnedScreen?height:width))>1||Math.abs(innerHeight-(turnedScreen?width:height))>1)layout.bad.push('viewport');
  for(const stat of document.querySelectorAll('#stats .stat')){
   const r=stat.getBoundingClientRect();
   if(!r.width||!r.height||!stat.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))layout.bad.push(stat.firstChild.textContent)
  }
  return layout
 }
}
phoneTest(install,async page=>{
 await page.tap('#introSkip');
 const client=await page.context().newCDPSession(page);
 let samples=0;
 const failures=[];
 async function inspect(label){
  await page.waitForTimeout(420);
  const layout=await page.evaluate(()=>garageLayout());
  if(layout.turned){
   assert.ok(await page.isVisible('#turnPrompt[open]'));
   assert.ok(layout.bad.includes('start blocked'));
   assert.ok(!layout.bad.includes('viewport'))
  }else{
   assert.equal(await page.locator('#turnPrompt').count(),0);
   if(layout.bad.length)failures.push({label,...layout})
  }
  samples++;
  if(process.argv.includes('--shots')){
   const {data}=await client.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:layout.size[0],height:layout.size[1],scale:1/3}});
   require('node:fs').writeFileSync('dist/flip-'+label+'.png',Buffer.from(data,'base64'))
  }
 }
 async function rotate(width,height,angle,inset){
  await client.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:3,mobile:true,
   screenOrientation:{type:angle===90?'landscapePrimary':angle===270?'landscapeSecondary':'portraitPrimary',angle}});
  await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:angle===90?inset:0,right:angle===270?inset:0,bottom:21,top:angle?0:inset}});
  await inspect(width+'x'+height+'-'+angle)
 }
 for(const [width,height,inset] of [[844,390,47],[844,320,47],[667,310,0],[932,430,59],[812,295,44]]){
  await rotate(width,height,90,inset);await rotate(width,height,270,inset);
  await rotate(height,width,0,inset);await rotate(width,height,90,inset)
 }
 await rotate(844,390,270,47);
 // 裝置方向已改，但 layout viewport 和 window.resize 沒有改變。
 await page.evaluate(()=>{
  for(const [name,value] of Object.entries({width:772,height:314,offsetLeft:12,offsetTop:5})){
   Object.defineProperty(visualViewport,name,{configurable:true,value})
  }
  dispatchEvent(new Event('orientationchange'));visualViewport.dispatchEvent(new Event('resize'))
 });
 await inspect('late');
 await page.evaluate(()=>{
  for(const key of ['width','height','offsetLeft','offsetTop'])delete visualViewport[key];
  visualViewport.dispatchEvent(new Event('resize'))
 });
 await inspect('restored');
 console.log('Garage rotation',samples,'samples,',failures.length,'failed',JSON.stringify(failures.slice(0,2)),JSON.stringify(failures.at(-1)));
 assert.equal(failures.length,0);
 // Observe the first visible frame in the page. A host-side poll after tap()
 // can stall behind terrain generation, even after resolving a visible loader.
 await page.evaluate(()=>{
  const start=document.getElementById('start'),loader=document.getElementById('loader');
  start.addEventListener('pointerdown',()=>{
   const at=performance.now();
   function probe(){
    const rect=loader.getBoundingClientRect();
    if(!loader.hidden&&rect.width&&rect.height&&getComputedStyle(loader).visibility==='visible'){
     window.garageLoadMs=performance.now()-at;
    }else if(performance.now()-at<3000)requestAnimationFrame(probe);
    else window.garageLoadMs=-1;
   }
   requestAnimationFrame(probe);
  },{once:true})
 });
 await page.tap('#start');
 await page.waitForFunction(()=>window.garageLoadMs!==undefined,null,{timeout:15000});
 const delay=await page.evaluate(()=>window.garageLoadMs);
 console.log('Garage tap to visible loading frame',delay,'ms');
 assert.ok(delay>=0&&delay<=3000,'No visible loading frame within 3 seconds of touch');
 await page.waitForSelector('#steeringChoice[open]');
 console.log('Passed both landscape orientations, edge-to-edge layout, portrait pause, viewport resync and touch start')
}).catch(e=>{console.error(e);process.exitCode=1});
