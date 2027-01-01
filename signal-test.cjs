const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');

function trackSignals(){
 const play=AudioBufferSourceNode.prototype.start,draw=updateBeam;
 window.clicks=[];window.samples=[];
 window.addEventListener('keydown',event=>{
  if(event.code==='KeyZ'&&!event.repeat&&mode==='ride'){
   window.atKeydown={played:clicks.slice(),state:audio.state}
  }
 });
 AudioBufferSourceNode.prototype.start=function(...args){
  const sound=[...signalSamples].find(([,buffer])=>buffer===this.buffer)?.[0];
  if(sound)clicks.push(sound);
  return play.apply(this,args)
 };
 updateBeam=()=>{
  draw();
  if(mode!=='ride')return;
  const {turn,horn,reading}=model.instruments,dir=model.tail.active;
  const frame={dir,lever:turn?.slider.position.x||0,cancel:turn?turn.restZ-turn.slider.position.z:0,
   state:p.signal,meter:reading.signal,hud:Number($('signalLamp').dataset.dir),
   lamps:model.tail.housings.filter(o=>o.glow?.visible).map(o=>o.s)};
  if(turn?.reach===1&&horn.phase===null){
   const tip=horn.tip.localToWorld(V(0,horn.b,0));
   frame.error=tip.distanceTo(turn.slider.localToWorld(V(-.0145,0,.016)))
  }
  samples.push(frame)
 };
 window.simulateDistance=metres=>{p.signalOrigin=trip.metres-metres};
 window.readySounds=()=>Array.from(signalSamples.keys());
 window.getSignal=()=>({age:p.signalAge,dir:model.tail.active,count:clicks.length,muted,running:!p.ignitionPending&&!p.cranking&&!p.stalled})
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:620}});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
   'thumbnails();choose(0);('+trackSignals.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  const state=()=>page.evaluate(()=>getSignal());
  const start=async()=>{
   await page.click('#start');await page.waitForSelector('#hud');
   await page.waitForSelector('#countdown',{state:'hidden'});
   await page.evaluate(()=>{clicks.length=samples.length=0})
  };
  const key=page.keyboard;
  await page.click('#routeSelect');await page.click('#twForest');await page.click('[data-route="0"]');await page.click('#lockRoute');
  await start();
  assert.deepEqual(await page.evaluate(()=>readySounds()),['honda/select','honda/cancel','honda/on','honda/off']);
  await key.down('z');await key.down('z');await key.up('z');
  assert.deepEqual(await page.evaluate(()=>window.atKeydown),{played:['honda/select','honda/on'],state:'running'});
  await page.waitForFunction(()=>clicks.length>=4);
  assert.deepEqual(await page.evaluate(()=>clicks.slice(0,4)),['honda/select','honda/on','honda/off','honda/on']);
  await key.press('Escape');await page.waitForSelector('#pauseHome');
  const pause=await state();
  await page.waitForTimeout(430);assert.deepEqual(await state(),pause);
  await key.press('Escape');await key.press('x');
  await page.waitForFunction(()=>samples.some(f=>f.dir===1&&f.lever>.006));
  await key.press('x');
  await page.waitForFunction(()=>samples.some(f=>f.cancel>.002)&&getSignal().age===Infinity);
  const off=await state();
  await page.waitForTimeout(510);assert.deepEqual(await state(),off);assert.equal(off.dir,0);
  const samples=await page.evaluate(()=>window.samples);
  for(const f of samples){
   assert.equal(f.dir,f.meter);assert.equal(f.dir,f.hud);
   assert.deepEqual(f.lamps,f.dir?[f.dir,f.dir]:[]);
   if(f.error!=null)assert.ok(f.error<1e-5,'thumb position '+JSON.stringify(f))
  }
  for(const dir of [-1,0,1])assert.ok(samples.some(f=>f.error!=null&&f.state===dir),'thumb contact '+dir);
  assert.ok(samples.some(f=>f.lever<-.006));
  await key.press('b');await key.press('z');
  await page.waitForFunction(()=>getSignal().age>.75&&getSignal().dir===-1);
  assert.equal((await state()).count,off.count);
  await key.press('b');await page.waitForFunction(n=>clicks.length>n,off.count);
  await page.waitForFunction(()=>getSignal().dir===-1);
  // 救援須在發動完成後操作，未發動時 R 只會提示玩家發動。
  await key.press('e');
  await page.waitForFunction(()=>getSignal().running,null,{timeout:8000});
  await key.press('r');
  await page.waitForFunction(()=>getSignal().age===Infinity,null,{timeout:8000});
  assert.equal((await state()).dir,0,'rescue should turn off the lamps');
  await key.press('Escape');await page.click('#pauseHome');await page.click('#confirmOK');
  await page.locator('#list button').nth(5).click();await start();
  await key.down('z');await page.waitForFunction(()=>getSignal().age>.7);
  assert.ok((await page.evaluate(()=>samples.at(-1).lever))<-.006);
  await key.up('z');await page.waitForFunction(()=>samples.at(-1).lever===0);
  await key.press('z');await page.waitForFunction(()=>getSignal().age===Infinity);
  assert.deepEqual(await page.evaluate(()=>clicks),['bmw/select','bmw/cancel']);
  await key.press('x');await page.waitForFunction(()=>getSignal().dir===1);
  await page.evaluate(()=>simulateDistance(51));
  await page.waitForFunction(()=>getSignal().age===Infinity);
  assert.equal((await state()).dir,0);
  assert.deepEqual(await page.evaluate(()=>clicks),['bmw/select','bmw/cancel','bmw/select']);
  await key.press('Escape');await page.click('#pauseHome');await page.click('#confirmOK');
  await page.locator('#list button').nth(1).click();await start();
  await key.press('x');await page.waitForFunction(()=>samples.length>4);
  assert.equal((await state()).count,0);assert.equal((await state()).dir,0);
  assert.deepEqual(errors,[]);
  console.log('Passed paired lights, cockpit, HUD, thumb contact, clicks, cancel, pause, mute and unequipped bike')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
