const {phoneTest,assert}=require('./mobile-test-phone.cjs');

function reportProbe(){
 window.reportState=()=>({
  index:selected,kind:startPreview?listenFrom:testTime>=0?'motor':'idle',
  angle:$('revNeedle')?.getAttribute('transform'),
  scroll:document.querySelector('#modal .dialog').scrollTop
 })
}
phoneTest(reportProbe,async(page,send)=>{
 const client=await page.context().newCDPSession(page);
 const tap=async id=>{
  const r=await page.locator(id).boundingBox();
  assert.ok(r,'missing '+id);
  const x=r.x+r.width/2,y=r.y+r.height/2;
  assert.ok(await page.evaluate(([s,x,y])=>document.querySelector(s).contains(document.elementFromPoint(x,y)),[id,x,y]),id+' blocked');
  await page.touchscreen.tap(x,y)
 };
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
 const state=()=>page.evaluate(()=>reportState());
 await page.tap('#introSkip');await tap('#dynoButton');
 await page.waitForSelector('#startView[data-ready=true]');
 for(const [w,h,edge,home] of [[844,390,47,21],[844,290,47,21],[568,320,0,0],[667,375,0,0],[390,844,47,21],[1280,878,0,0]]){
  const turned=w<h;
  const insets=turned?{left:0,right:0,top:edge,bottom:home}:{left:edge,right:edge,top:0,bottom:home};
  await page.setViewportSize({width:w,height:h});
  await client.send('Emulation.setSafeAreaInsetsOverride',{insets});
  await page.evaluate(()=>document.querySelector('#modal .dialog').scrollTop=0);
  await frame();
  if(w<1000){await tap('#reportJump');await frame()}
  const misses=await page.evaluate(ins=>{
   const list=[];
   for(const el of document.querySelectorAll('#reportTools button,#close,#fullDemo,.listenBar button,.startCompare button')){
    const r=el.getBoundingClientRect();
    if(!r.width)continue;
    const point=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    if(r.left<ins.left-.1||r.top<ins.top-.1||r.right>innerWidth-ins.right+.1||r.bottom>innerHeight-ins.bottom+.1||
      !el.contains(point)||el.scrollWidth>el.clientWidth+1)list.push([el.id,r.x,r.y,r.width,r.height])
   }
   return list
  },insets);
  assert.deepEqual(misses,[],w+'x'+h+' '+JSON.stringify(misses));
  const before=await state();
  await tap('#listen4');await frame();
  assert.equal((await state()).kind,'motor');
  await page.waitForFunction(angle=>reportState().angle!==angle,before.angle);
  await tap('#coldStart');await frame();
  assert.equal((await state()).kind,'cold');
  assert.equal(await page.innerText('#fullDemo'),'聽聲浪');
  await tap('#fullDemo');await frame();
  assert.equal((await state()).kind,'motor');
  await tap('#fullDemo');await frame();
  assert.equal((await state()).kind,'idle');
  assert.ok(Math.abs((await state()).scroll-before.scroll)<2);
  if(turned){
   const r=await page.locator('#startView').boundingBox();
   const slide=d=>({id:1,x:r.x+r.width*.25+d,y:r.y+r.height/2});
   await send('Start',slide(0));
   for(let d=12;d<=84;d+=12)await send('Move',slide(d));
   await send('End');await frame();
   assert.ok((await state()).scroll>before.scroll+40)
  }
  if(w<1000){
   await tap('#reportJump');await frame();
   assert.equal((await state()).scroll,0)
  }
  console.log(w+'x'+h,'visible, tappable, stable playback and jump')
 }
 await tap('#reportNext');assert.equal((await state()).index,1);
 await tap('#close');assert.ok(!await page.isVisible('#modal'))
}).catch(e=>{console.error(e);process.exitCode=1});
