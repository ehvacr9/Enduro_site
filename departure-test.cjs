// Run against the built game. Use real inputs, including a prior non-tutorial selection.
const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');

// The mannequin is drawn on the full-window WebGL canvas. A DOM box alone
// cannot tell whether its helmet or boots are behind the guide or orbit bar.
function inspectRider(){
 window.riderBounds=()=>{
  const r=models[selected].rider,point=V(),matrix=new T.Matrix4();
  const vp=new T.Matrix4().multiplyMatrices(studio.projectionMatrix,studio.matrixWorldInverse);
  let top=Infinity,bottom=-Infinity;
  for(const root of [r.torso,r.limbs])root.traverseVisible(obj=>{
   if(!obj.isMesh)return;
   const pos=obj.geometry.attributes.position;
   matrix.multiplyMatrices(vp,obj.matrixWorld);
   for(let i=0;i<pos.count;i++){
    point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
    const y=(1-point.y)*innerHeight*.5;
    top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
  });
  return {top,bottom,card:gameRect($('introCard')).bottom,bar:gameRect($('kitOrbit')).top}
 };
 window.rideOutfit=()=>models[selected].rider.items
}
async function tour(browser,mobile,width,height,keep,edge=0){
 const page=await browser.newPage({...mobile&&devices['iPhone 13'],viewport:{width,height},
  reducedMotion:keep?'reduce':'no-preference'});
 const errors=[],prefix=width+'x'+height;
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))});
 page.setDefaultTimeout(30000);
 const js=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',match=>'('+inspectRider.toString()+')();'+match);
 await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:js}));
 const session=await page.context().newCDPSession(page);
 if(edge){
  const insets=width>height?{left:edge,right:edge,top:0,bottom:21}:{left:0,right:0,top:edge,bottom:34};
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets})
 }
 const press=selector=>mobile?page.tap(selector):page.click(selector);
 async function step(id,phase=id){
  await page.waitForSelector('#introGuide[data-task="'+id+'"]');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const issue=await page.evaluate(id=>{
   const target=document.getElementById(id),rect=e=>e.getBoundingClientRect();
   const card=document.querySelector('#introCard'),c=rect(card),bounds=rect(document.querySelector('#introBounds'));
   const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   if(target.closest('[inert]'))return 'locked '+id;
   if(c.top<bounds.top-1||c.left<bounds.left-1||c.bottom>bounds.bottom+1||c.right>bounds.right+1)return 'bounds '+JSON.stringify(c);
   for(const el of [card,document.querySelector('#introCopy')]){
    if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)return 'overflow '+el.id
   }
   const fitting=['kitRack','wardrobe','kitBack'].includes(id);
   for(const el of fitting?document.querySelectorAll('#kitStage,#kitRack,#kitPanel,#kitOrbit'):[target]){
    if(overlaps(c,rect(el)))return 'covered '+el.id
   }
   if(fitting){
    const p=riderBounds();
    if(!(p.top>p.card&&p.bottom<p.bar&&p.top<p.bottom))return 'rider '+JSON.stringify(p);
    const tags=[...document.querySelectorAll('#kitLabels div')].map(rect);
    if(tags.some((a,i)=>tags.slice(i+1).some(b=>overlaps(a,b))))return 'labels overlap'
   }
   const buttons=target.matches('button')?[target]:[...target.querySelectorAll('button:not(:disabled)')];
   for(const el of [...buttons,document.querySelector('#introSkip'),document.querySelector('#introNext')]){
    if(!el.offsetWidth||el.closest('[inert]')||el.closest('#kitColors')&&el!==document.querySelector('#kitColors button[aria-pressed=true]'))continue;
    const b=rect(el),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    if(!el.contains(hit))return 'cannot tap '+(el.id||el.innerText)+' under '+hit?.id
   }
   if(!document.querySelector('#introSkip').offsetWidth)return 'missing skip'
  },id);
  assert.ok(!issue,prefix+' '+phase+' '+issue);
  if(process.env.GUIDE_SHOTS)await page.screenshot({path:'dist/guide-'+width+'-'+phase+'.png',scale:'css'});
  console.log(prefix,phase)
 }
 try{
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#introSkip',{timeout:90000});
  async function finish(){
   const n=await page.locator('#introSteps i').count();
   for(let i=0;i<n;i++){
    assert.ok(await page.evaluate(()=>{
     const c=document.querySelector('#introCard').getBoundingClientRect(),s=document.querySelector('#introSpot').getBoundingClientRect();
     return c.right<=s.left||c.left>=s.right||c.bottom<=s.top||c.top>=s.bottom
    }),prefix+' garage card '+i);
    await press('#introNext')
   }
   await step('routeSelect')
  }
  if(!mobile){
   await finish();
   await press('#routeSelect');await step('lessonRoute');await press('#introSkip');
   await press('#routes [data-route="1"]');await press('#lockRoute');
   await press('#keys');await press('#introReplay')
  }
  await finish();
  await page.keyboard.press('Escape');await page.keyboard.press('ArrowRight');
  await page.evaluate(()=>document.querySelector('#start').click());
  await press('#routeSelect');await step('lessonRoute');
  await page.evaluate(()=>{for(const q of ['#planCancel','#routes [data-route="2"]','#lockRoute'])document.querySelector(q).click()});
  await press('#lessonRoute');await step('lockRoute');
  await press('#lockRoute');await step('kitOpen');
  assert.match(await page.innerText('#routeLabel'),/新手教學/);
  await press('#kitOpen');await step('kitRack');
  await press('#kitRack button:nth-child(2)');await step('wardrobe');
  const saved=()=>page.evaluate(()=>localStorage.getItem('ghk/rider-kit/2'));
  if(keep){
   await press('#introNext');assert.equal(await saved(),null)
  }else{
   await press('#kitOptions button:nth-child(2)');
   await press('#kitRack button:nth-child(4)');
   await press('#kitOptions button:nth-child(2)');
   await press('#kitColors button:nth-child(2)');
   const part=await page.getAttribute('#kitOptions','data-part');
   const item=await page.getAttribute('#kitOptions button[aria-pressed=true]','data-model');
   const paint=await page.getAttribute('#kitColors button[aria-pressed=true]','data-finish');
   assert.ok(await page.isHidden('#introNext'));
   await page.evaluate(()=>document.querySelector('#kitBack').click());
   assert.equal(await saved(),null);
   await step('wardrobe','save');
   if(width===844){
    // Browser controls can expand during a fitting, even with a pending save.
    await page.setViewportSize({width,height:295});
    await step('wardrobe','short');
    await page.setViewportSize({width,height});
    await step('wardrobe','restore')
   }
   await press('#kitApply');
   const data=JSON.parse(await saved());
   assert.equal(data.gear[part-1],item);
   assert.equal(data.finishes[part][item],paint)
  }
  await step('kitBack');await press('#kitBack');await step('start');
  await press('#start');
  if(mobile)await page.tap('#chooseArrows',{timeout:120000});
  await page.waitForSelector('#introGuide.briefing[open]',{timeout:120000});
  assert.equal(await page.textContent('#introTitle'),'發動與起步');
  assert.ok(await page.isVisible('#introNext'));
  if(!keep){
   const data=JSON.parse(await saved());
   assert.deepEqual(await page.evaluate(()=>rideOutfit()),[data.hat,...data.gear])
  }
  await press('#introNext');
  await page.waitForSelector('#introGuide',{state:'hidden'});
  assert.ok(await page.isVisible('#hud'));
  assert.deepEqual(errors,[]);
  console.log(prefix,'first practice ready',keep?'existing outfit':'saved outfit')
 }catch(error){
  console.error(await page.evaluate(()=>[document.querySelector('#introGuide').dataset.task,document.querySelector('#introTitle').innerText]));
  await page.screenshot({path:'dist/departure-'+width+'.png'});throw error
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const [mobile,w,h,keep,edge] of [[true,844,390,false,47],[true,812,295,false,44],[true,932,430,false,59],
   [true,667,375,false],[true,568,320,true],[true,390,844,false,47],[false,1366,768,false]]){
   if(!process.argv[2]||process.argv.slice(2).includes(String(w)))await tour(browser,mobile,w,h,keep,edge)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
