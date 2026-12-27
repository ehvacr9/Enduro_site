// Use the real garage, pause overlay and touch controls. Only the course checkpoint is advanced by the fixture.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function install(){
 window.previewGuide=i=>{
  $('introGuide').close();
  check=i;
  p.stalled=p.ignitionPending=i===0;
  ridePad.refresh();
  orientationGuide.briefing(true)
 };
 window.inspectGuide=()=>{
  const safe=gameRect($('introBounds')),card=gameRect($('introCard')),issues=[];
  const overlaps=r=>r.left<card.right&&r.right>card.left&&r.top<card.bottom&&r.bottom>card.top;
  for(const el of document.querySelectorAll('#introCard,#introNext,#introBack,#introPreference')){
   if(!el.offsetWidth)continue;
   const r=gameRect(el);
   if(r.left<safe.left-1||r.right>safe.right+1||r.top<safe.top-1||r.bottom>safe.bottom+1||
     el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push('overflow '+el.id)
  }
  const copy=$('introCopy');
  if(copy.scrollHeight>copy.clientHeight+2||copy.scrollWidth>copy.clientWidth+2)issues.push('copy '+(copy.scrollHeight-copy.clientHeight));
  if($('introGuide').classList.contains('briefing')){
   const marks=[...$('lessonSpots').querySelectorAll('rect')];
   if(!marks.length)issues.push('missing controls');
   for(const mark of marks){
    const id=mark.dataset.target,r=gameRect(mark);
    if(overlaps(r))issues.push('overlap '+id);
    const key=$(id)||document.querySelector('[data-control="'+id+'"]');
    const b=gameRect(key);
    if(!b.width||abs(b.left-r.left)>2||abs(b.top-r.top)>2)issues.push('misaligned '+id)
   }
  }else if(overlaps(gameRect($('introSpot'))))issues.push('overlap');
  return issues
 }
}
phoneTest(install,async page=>{
 const client=await page.context().newCDPSession(page);
 const sizes=[[844,390,47,21],[568,320,0,0],[667,375,0,0],[844,295,47,21],[932,430,59,21],[390,844,47,34]];
 const resize=async([width,height,edge,bottom])=>{
  await page.setViewportSize({width,height});
  const insets=width<height?{left:0,right:0,top:edge,bottom}:{left:edge,right:edge,top:0,bottom};
  await client.send('Emulation.setSafeAreaInsetsOverride',{insets});
  await page.waitForTimeout(240)
 };
 await page.waitForSelector('#introSkip');
 const failures=[];
 for(const size of sizes){
  await resize(size);
  const result=await page.evaluate(()=>{
   const all=[];
   for(let i=0;i<7;i++){
    if(i)document.querySelector('#introNext').click();
    const issues=inspectGuide();
    if(!!document.querySelector('#introHide').offsetWidth!==(i===6))issues.push('preference');
    if(issues.length)all.push([i+1,issues])
   }
   for(let i=6;i>0;i--)document.querySelector('#introBack').click();
   return all
  });
  if(result.length)failures.push(['garage',size,result])
 }
 await resize(sizes[0]);
 await page.tap('#introSkip');await page.tap('#start');await page.tap('#chooseArrows');
 await page.waitForSelector('#introGuide.briefing[open]');
 assert.deepEqual(await page.locator('#lessonSpots rect').evaluateAll(a=>a.map(m=>m.dataset.target)),['padStart','Space','ShiftLeft','padGas','pov']);
 for(const size of sizes){
  await resize(size);
  const result=await page.evaluate(()=>{
   const all=[];
   for(let i=0;i<12;i++){
    previewGuide(i);
    const issues=inspectGuide();
    if(issues.length)all.push([i+1,issues])
   }
   previewGuide(0);
   return all
  });
  if(result.length)failures.push(['lesson',size,result]);
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/brief'+size[0]+'x'+size[1]+'.png',scale:'css'})
 }
 await page.tap('#introNext');await page.waitForSelector('#padStart.lessonCue',{timeout:5000});
 await page.tap('#padStart');await page.waitForSelector('#ridePad [data-control="Space"].lessonCue',{timeout:9000});
 assert.deepEqual(failures,[],JSON.stringify(failures));
 console.log('Passed 7 tour steps and 12 lesson briefings in 6 phone layouts, live start and clutch cues')
}).catch(e=>{console.error(e);process.exitCode=1});
