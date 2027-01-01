// Run after node build.mjs. Use native multi-touch input, including partial lift and re-contact.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function inspect(){
 window.kitView=()=>{
  const view=studio.view;
  return {rotation:studio.quaternion.toArray(),zoom:view.fullWidth/innerWidth,
   x:view.fullWidth*.5-view.offsetX-previewX,y:view.fullHeight*.5-view.offsetY-previewY,
   scale:visualViewport.scale,part:$('kitPart').textContent,item:$('kitStatus').textContent,
   visible:wardrobe.active,save:$('kitApply').disabled}
 }
}
phoneTest(inspect,async(page,send)=>{
 const tap=id=>page.tap('#'+id,{timeout:12000});
 const view=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(kitView())))));
 const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.rotation.reduce((s,v,i)=>s+v*b.rotation[i],0))))*180/Math.PI;
 const near=(a,b,epsilon=.02)=>assert.ok(Math.abs(a-b)<epsilon,a+' vs '+b);
 const fixed=(a,b)=>{
  near(angle(a,b),0);near(a.zoom,b.zoom,.001);
  near(a.x,b.x,.5);near(a.y,b.y,.5)
 };
 // 起始建模獨立等候。進入後的每次手勢仍採原本的操作逾時。
 await page.waitForSelector('#introSkip');
 await tap('introSkip');await tap('kitOpen');
 await page.waitForFunction(()=>!document.querySelector('#menu').inert);
 await page.waitForFunction(()=>document.querySelectorAll('#kitOptions canvas[data-paint]').length===8);
 const tag=page.locator('#kitLabels button').first(),name=await tag.locator('small').innerText();
 const box=await tag.boundingBox(),startPart=(await view()).part;
 // Start outside the painted card. A drag or pinch here must not count as a tap.
 const labelFinger={id:1,x:box.x+box.width/2,y:box.y+box.height/2+20};
 assert.ok(await tag.evaluate((el,p)=>el.parentElement.getBoundingClientRect().bottom<p.y&&el.contains(document.elementFromPoint(p.x,p.y)),labelFinger));
 await send('Start',labelFinger);await send('Move',{...labelFinger,x:labelFinger.x-43});await send('End');
 assert.equal((await view()).part,startPart,'drag from label should rotate only');
 await send('Start',labelFinger);await send('Start',labelFinger,{...labelFinger,id:2,x:labelFinger.x-75});await send('End');
 assert.equal((await view()).part,startPart,'second finger should cancel label tap');
 await page.touchscreen.tap(labelFinger.x,labelFinger.y);assert.equal((await view()).part,name);
 assert.ok((await view()).save);
 await tap('kitReset');
 for(const [width,height] of [[844,390],[390,844],[667,375],[932,430]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(400);
  if(width<height){
   await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
   assert.equal((await view()).part,name);
   continue
  }
  await page.waitForSelector('#turnPrompt',{state:'detached'});
  const r=await page.locator('#kitStage').boundingBox();
  const [w,h]=await page.locator('#scene').evaluate(c=>[c.width,c.height]);
  assert.ok(w>=2*Math.max(width,height)&&w*h<=2100000,'high density wardrobe with bounded pixel count');
  const x=Math.round(r.x+r.width*.5),y=Math.round(r.y+r.height*.43);
  const finger=(id,u,v=0)=>({id,x:x+u,y:y+v});
  const pair=(half,u=0,v=0)=>[finger(1,u-half,v),finger(2,u+half,v)];
  const initial=await view(),left=finger(1,-30),right=finger(2,30);
  await send('Start',left);await send('Move',finger(1,-26,2));
  await send('Start',finger(1,-26,2),right);
  fixed(initial,await view());
  await send('Move',finger(1,-21,2),finger(2,42));
  const stable=await view();near(stable.zoom,1);near(angle(initial,stable),0);
  await send('End');

  for(const keep of [1,2]){
   const base=await view();
   await send('Start',...pair(34));await send('Move',...pair(68));
   const close=await view();near(close.zoom,2);near(angle(base,close),0);
   const moved=pair(68,20,-14);
   await send('Move',...moved);
   const pan=await view();
   near(pan.x-close.x,20,1);near(pan.y-close.y,-14,1);near(pan.zoom,2);
   await send('End',moved[2-keep]);
   const u=20+(keep===1?-68:68),sign=keep===1?1:-1;
   await send('Move',finger(keep,u+sign*4,-11));
   fixed(pan,await view());
   const remaining=finger(keep,u+sign*48,-14);
   await send('Move',remaining);
   const drag=await view();near(drag.zoom,2);
   near(angle(drag,pan),40*.011/Math.sqrt(2)*180/Math.PI,.2);
   // Replace a finger without ending the interaction, then cancel the pinch.
   await send('Start',remaining,finger(3,u+sign*110,-14));
   fixed(drag,await view());
   await send('Move',remaining,finger(3,u+sign*141,-14));
   const again=await view();near(again.zoom,3);near(angle(drag,again),0);
   await send('Cancel');await tap('kitReset');
   near((await view()).zoom,1)
  }

  await send('Start',...pair(26));await send('Move',...pair(104));
  const max=await view();near(max.zoom,3.4);
  await send('Move',...pair(94));const reverse=await view();near(reverse.zoom,3.4*94/104);
  await send('End');await tap('kitReset');
  const reset=await view();near(reset.zoom,1);near(reset.x,0);near(reset.y,0);
  assert.equal(reset.scale,1);assert.ok(reset.save);
  // Repeat with one finger held down throughout, changing the pinch distance in small steps.
  await send('Start',left);
  for(let cycle=0;cycle<3;cycle++){
   const dx=cycle%2?0:-24,hold=finger(1,-30+dx);
   await send('Move',hold);
   const single=await view();
   await send('Start',hold,finger(2,30+dx));fixed(single,await view());
   let previous=single;
   for(const amount of [5,10,15,20,25,30,35,40,45,50,55,60]){
    await send('Move',hold,finger(2,30+dx+amount));
    const current=await view();
    near(angle(current,single),0);
    assert.ok(current.zoom>=previous.zoom-.001&&current.zoom-previous.zoom<.19,'continuous zoom');
    previous=current
   }
   near(previous.zoom,2);
   await send('Move',hold,finger(2,30+dx));await send('End',finger(2,30+dx));
   fixed(single,await view())
  }
  await send('End');
  console.log(width+'x'+height,'both release orders, re-contact, pan, cancel and zoom limits passed')
 }
 // A second finger over an action during rotation must not change the outfit, save or exit.
 await tap('kitRack button:nth-child(5)');await tap('kitOptions [data-model="contour"]');
 const start=await view();assert.ok(!start.save);
 const first={id:1,x:185,y:145};
 for(const selector of ['#kitOrbit [data-zoom="1"]','#kitRack button:nth-child(4)','#kitApply','#kitBack']){
  const box=await page.locator(selector).boundingBox();
  const other={id:2,x:box.x+box.width/2,y:box.y+box.height/2};
  await send('Start',first);await send('Start',first,other);await send('End',first);await send('End');
  const after=await view();fixed(start,after);
  assert.ok(after.visible&&!after.save);assert.equal(after.part,start.part);assert.equal(after.item,start.item);
  assert.ok(await page.isHidden('#actionConfirm'));
 }
 await tap('kitBack');await tap('confirmCancel');
 assert.equal((await view()).item,start.item);
 await tap('kitBack');await tap('confirmOK');await page.waitForSelector('#wardrobe',{state:'hidden'});
 // The full-bike preview has its own budget. Never inherit the fitting room's 2.5x buffer.
 await page.waitForFunction(()=>!document.getElementById('menu').inert);
 const garageSize=()=>page.locator('#scene').evaluate(c=>[c.width,c.height]);
 const [w,h]=await garageSize();
 assert.equal(w,Math.floor(932*1.85));assert.ok(w*h<=1450000);
 await send('Start',{id:1,x:218,y:146});
 await page.waitForFunction(()=>document.getElementById('scene').width===Math.floor(932*1.4));
 await send('End');
 await page.waitForFunction(()=>document.getElementById('scene').width===Math.floor(932*1.85));
 assert.deepEqual(await garageSize(),[w,h]);
 console.log('No accidental controls during multi-touch and next deliberate tap accepted')
}).catch(e=>{console.error(e);process.exitCode=1});
