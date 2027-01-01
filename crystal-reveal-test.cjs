const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{pathToFileURL}=require('node:url');

function install(){
 window.inRide=()=>mode==='ride';
 const render=renderer.render.bind(renderer);
 const observed=window.observed={start:false,open:false,back:false,front:false,impacts:0};
 renderer.render=(scene,camera)=>{
  if(crystalViewer.active){
   const glass=scene.children.find(o=>o.material?.uniforms?.mist);
   observed.start||=glass.material.uniforms.mist.value>1;
   observed.open||=glass.material.uniforms.mist.value===0;
   if(camera.position.x<0)observed.back=true;
   if(observed.back&&camera.position.x>0)observed.front=true
  }
  render(scene,camera)
 };
 window.crossGate=()=>{
  clearKeys();check=plan.targets.length-1;
  const gate=plan.targets[check];
  resetState(gate.s);
  p.x=gate.x-.53*gate.fx;p.z=gate.z-.53*gate.fz;p.heading=gate.heading;
  p.v=8;p.neutral=false;started=true;accum=rescues=0;
  elapsed=1200.42-step;recordTrip();
  record.splits=plan.targets.slice(0,check).map((_,i)=>floor(120042*(i+1)/(check+1)));
  last=performance.now();advanceRide(.125,last);
  return record.collection
 };
 window.watchSound=()=>{
  const oscillator=audio.createOscillator.bind(audio);
  audio.createOscillator=()=>{
   const tone=oscillator(),start=tone.start.bind(tone);
   tone.start=t=>{if(tone.frequency.value===1052)observed.impacts++;start(t)};
   return tone
  }
 };
 window.setUpMedal=()=>{
  for(let weather=1;weather<4;weather++)globes.award({bike:0,route:0,weather})
 }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:620},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(150000);
  const entry='thumbnails();choose(0);';
  const body=readFileSync('dist/game.js','utf8').replace(entry,()=>'('+install.toString()+')();'+entry);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');await page.evaluate(()=>setUpMedal());
  await page.click('#routeSelect');await page.click('#twForest');await page.click('[data-route="0"]');await page.click('#lockRoute');
  await page.click('#start');await page.waitForFunction(()=>inRide());
  await page.evaluate(()=>watchSound());
  assert.equal(await page.evaluate(()=>crossGate()),'新收藏');
  await page.waitForSelector('#crystalAward',{timeout:13000});
  assert.match(await page.innerText('#crystalViewer'),/全氣候徽章・金色底座/);
  await page.waitForSelector('#modal .finishTime',{timeout:13500});
  assert.equal(await page.innerText('.finishTime strong'),'20:00.42');
  assert.deepEqual(await page.evaluate(()=>observed),{start:true,open:true,back:true,front:true,impacts:1});
  await page.click('#globePrize');await page.click('#inspectGlobe');
  assert.equal(await page.locator('#crystalAward').count(),0);
  await page.click('#crystalClose');await page.click('#close');
  await page.click('#accept');await page.waitForFunction(()=>inRide());
  assert.equal(await page.evaluate(()=>crossGate()),'已收藏');
  await page.waitForSelector('#modal .finishTime',{timeout:12000});
  assert.equal(await page.locator('#crystalViewer').count(),0);
  assert.equal(await page.evaluate(()=>observed.impacts),1);
  assert.deepEqual(errors,[]);
  console.log('PASS: first finish, glass reveal, single impact, full orbit, gold base, frozen clock, no repeat on return or next ride')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
