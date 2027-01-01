// Native multi-touch events in both physical landscape and the rotated phone layout.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function inspect(){
 // Legacy north-up preference must not override mobile follow on a fresh ride.
 localStorage.setItem('gh-map-axis-1','north');
 window.mapProbe=(id,dx=0,dy=0)=>{
  const mini=id==='miniOpen',plan=id==='netmap',ride=id==='trailChart';
  const v=mini?miniState:plan?scout:ride?atlasState:airChart;
  const r=gameRect($(id)),u=r.width/2+dx,w=r.height/2+dy;
  const screenX=turnedScreen?innerHeight-r.top-w:r.left+u,screenY=turnedScreen?r.left+u:r.top+w;
  const f=mini?null:plan?planFrame():ride?atlasFrame():airChart.frame;
  const [x,z]=f?f.inverse(u-f.w/2,w-f.h/2):[0,0];
  return {mode,turnedScreen,hit:$(id).contains(document.elementFromPoint(screenX,screenY)),screenX,screenY,
   zoom:plan?v.scale:v.zoom,x:v.x+x,z:v.z+z,unit:f?.s,count:plan?v.pan.size:v.pan?.points?.size||0,
   vehicle:[p.x,p.z],page:visualViewport.scale}
 }
}
phoneTest(inspect,async(page,send)=>{
 const tap=selector=>page.tap(selector,{timeout:6500});
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
 const read=(id,x=0,y=0)=>page.evaluate(args=>window.mapProbe(...args),[id,x,y]);
 async function pinch(id,afterTurn){
  const mini=id==='miniOpen';
  const down=mini?11:42,offset=mini?0:13;
  const start=await read(id,offset);
  assert.equal(start.turnedScreen,false);
  function finger(n,dx,dy=0){
   return {id:n,x:start.screenX+dx,y:start.screenY+dy}
  }
  const pair=(gap,d=0)=>[finger(1,-gap+d),finger(2,gap+d)];
  for(const x of [-down,down])assert.ok((await read(id,x+offset)).hit,id+' start covered');
  await send('Start',...pair(down));
  const shift=mini?0:9;
  await send('Move',...pair(down*1.8,shift));await settle();
  const big=await read(id,offset+shift);
  assert.ok(Math.abs(big.zoom/start.zoom-1.8)<.08,id+' zoom in '+JSON.stringify([start,big]));
  if(!mini){
   const delta=Math.hypot(big.x-start.x,big.z-start.z)*big.unit;
   assert.ok(delta<2.5,id+' midpoint drift '+delta);
  }
  await send('Move',...pair(down*1.25));await settle();
  const small=await read(id,offset);
  assert.ok(Math.abs(small.zoom/start.zoom-1.25)<.09,id+' zoom out');
  if(!mini){
   await send('End',finger(2,down*1.25));await settle();
   const single=await read(id);
   assert.equal(single.count,1,id+' remaining pointer');
   await send('Move',finger(1,-down*1.25+18,4));await settle();
   const drag=await read(id);
   assert.ok(Math.abs(Math.hypot(drag.x-single.x,drag.z-single.z)*drag.unit-18.44)<3,id+' pan');
   assert.equal(drag.zoom,single.zoom)
  }
  await send('End');await settle();
  const end=await read(id);
  assert.equal(end.mode,start.mode);assert.equal(end.count,0);
  assert.equal(end.page,1);
  if(!mini)assert.deepEqual(end.vehicle,start.vehicle);
  await send('Start',...pair(down));await send('Cancel');await settle();
  assert.equal((await read(id)).count,0);
  console.log(id,afterTurn?'after portrait pause':'landscape','zoom ratios',+(big.zoom/start.zoom).toFixed(2),+(small.zoom/start.zoom).toFixed(2))
 }
 async function rotate(turned){
  if(turned){
   await page.setViewportSize({width:390,height:844});
   await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
   assert.equal(await page.locator('#turnPrompt').count(),0)
  }
  await page.setViewportSize({width:844,height:390});
  await page.waitForSelector('#turnPrompt',{state:'detached'});
  await page.waitForTimeout(340);await settle()
 }
 await page.waitForSelector('#introSkip');await tap('#introSkip');await tap('#routeSelect');await tap('#twSchool');
 for(const t of [false,true]){await rotate(t);await pinch('netmap',t)}
 await tap('#lockRoute');await rotate(false);await tap('#start');
 await page.waitForSelector('#chooseArrows');await tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');await tap('#introNext');
 for(const t of [false,true]){
  await rotate(t);
  assert.equal(await page.getAttribute('#miniAxis','aria-pressed'),'true');
  await pinch('miniOpen',t);
  await tap('#miniOpen');await page.waitForSelector('#atlas[open]');
  assert.equal(await page.getAttribute('#mapHere','aria-pressed'),'true');
  await tap('#mapFit');assert.equal(await page.getAttribute('#mapHere','aria-pressed'),'false');
  await tap('#atlasExit');await tap('#miniOpen');await page.waitForSelector('#atlas[open]');
  assert.equal(await page.getAttribute('#mapHere','aria-pressed'),'true');
  await tap('#mapHere');await settle();
  await pinch('trailChart',t);await tap('#atlasExit');
 }
 await tap('#rideFly');await page.waitForSelector('#loader',{state:'hidden'});
 await page.waitForSelector('#airMap');
 for(const t of [true,false]){
  await rotate(t);await tap('#airMap');await page.waitForSelector('#airAtlas[open]');
  assert.equal(await page.getAttribute('#airFitRoute','aria-pressed'),'true');
  const route=await read('airChart');
  await tap('#airFit');assert.ok((await read('airChart')).zoom<route.zoom);
  await tap('#airFitRoute');await pinch('airChart',t);
  const saved=await read('airChart');
  await tap('#airChartBack');await tap('#airMap');await page.waitForSelector('#airAtlas[open]');
  const restored=await read('airChart');
  for(const key of ['x','z','zoom'])assert.equal(restored[key],saved[key]);
  await tap('#airFitRoute');await tap('#airChartBack')
 }
 await tap('#airBack');
 console.log('PASS: map pinch, midpoint, drag, cancel and browser scale')
}).catch(e=>{console.error(e);process.exitCode=1});
