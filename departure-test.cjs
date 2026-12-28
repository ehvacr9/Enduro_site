// Run against the built game. Use real inputs, including a prior non-tutorial selection.
const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function tour(browser,mobile,width,height,keep){
 const page=await browser.newPage({...mobile&&devices['iPhone 13'],viewport:{width,height},
  reducedMotion:keep?'reduce':'no-preference'});
 const errors=[],prefix=width+'x'+height;
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))});
 page.setDefaultTimeout(15000);
 if(mobile&&width>720){
  const session=await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:47,right:47,top:0,bottom:21}})
 }
 const press=selector=>mobile?page.tap(selector):page.click(selector);
 async function step(id){
  await page.waitForSelector('#introGuide[data-task="'+id+'"]');
  const issue=await page.evaluate(id=>{
   const target=document.getElementById(id),rect=e=>e.getBoundingClientRect();
   const card=document.querySelector('#introCard'),c=rect(card),bounds=rect(document.querySelector('#introBounds'));
   if(target.closest('[inert]'))return 'locked '+id;
   if(c.top<bounds.top-1||c.left<bounds.left-1||c.bottom>bounds.bottom+1||c.right>bounds.right+1)return 'bounds '+JSON.stringify(c);
   if(card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1)return 'overflow';
   for(const el of id==='wardrobe'?document.querySelectorAll('#kitStage,#kitRack,#kitPanel'):[target]){
    const r=rect(el);
    if(c.left<r.right&&c.right>r.left&&c.top<r.bottom&&c.bottom>r.top)return 'covered '+el.id
   }
   if(!document.querySelector('#introSkip').offsetWidth)return 'missing skip'
  },id);
  assert.ok(!issue,prefix+' '+id+' '+issue);
  console.log(prefix,id)
 }
 try{
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#introSkip',{timeout:90000});
  async function finish(){
   const n=await page.locator('#introSteps i').count();
   for(let i=0;i<n;i++)await press('#introNext');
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
   assert.ok(await page.isHidden('#introNext'));
   await page.evaluate(()=>document.querySelector('#kitBack').click());
   assert.equal(await saved(),null);
   await press('#kitApply');assert.ok(await saved())
  }
  await step('kitBack');await press('#kitBack');await step('start');
  await press('#start');
  if(mobile)await page.tap('#chooseArrows',{timeout:120000});
  await page.waitForSelector('#introGuide.briefing[open]',{timeout:120000});
  assert.equal(await page.textContent('#introTitle'),'發動與起步');
  assert.ok(await page.isVisible('#introNext'));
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
  for(const [mobile,w,h,keep] of [[true,844,390,false],[false,1366,768,false],[true,568,320,true],[true,390,844,true]]){
   if(!process.argv[2]||process.argv.slice(2).includes(String(w)))await tour(browser,mobile,w,h,keep)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
