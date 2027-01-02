// Run after node build.mjs --pages. Fresh offline context, read-only state probe.
const {chromium}=require('./iphone/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 const dir='test-results/playtest/',errors=[];
 fs.mkdirSync(dir,{recursive:true});
 const p=await b.newPage({viewport:{width:1024,height:600},reducedMotion:'reduce',offline:true});
 const click=q=>p.click('#'+q),key=k=>p.keyboard.press(k),wait=q=>p.waitForSelector('#'+q);
 const state=()=>p.evaluate(()=>readRide());
 p.setDefaultTimeout(90000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 p.on('requestfailed',r=>errors.push(r.url().slice(-90)));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const shot=async name=>{
  await p.screenshot({path:dir+name+'.png'});
  console.log(name,JSON.stringify(await state()))
 };
 const src=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',m=>
  'let rideFrames=0;window.readRide=()=>({mode,selected,v:p?.v,gear:p?.gear,x:p?.x,z:p?.z,frames:rideFrames,rate:frameRate.preference});'+m).replace('updateFPS(now);','rideFrames++;updateFPS(now);');
 try{
  await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:src}));
  await p.goto(pathToFileURL('dist/index.html').href);
  await wait('journeyGo');await shot('home');
  await p.focus('#videoOpen');await p.keyboard.down('Enter');await p.keyboard.down('Enter');await p.keyboard.up('Enter');
  assert.ok(await p.isVisible('#videoPanel'));
  await click('viewInspect');await p.click('[data-snapshot=boot]');
  await p.setViewportSize({width:960,height:580});await p.waitForTimeout(1400);
  assert.equal(await p.getAttribute('[data-snapshot=boot]','aria-pressed'),'true');
  await p.setViewportSize({width:1024,height:600});await click('viewReturn');
  await p.click('[data-rate="120"]');assert.equal((await state()).rate,120);
  await key('Escape');await p.waitForSelector('#profileHost',{state:'hidden'});
  await click('journeyGarage');await p.click('#list .choice:nth-child(21)');await click('start');
  await click('journeyGo');await p.waitForFunction(()=>readRide().mode==='ride');
  await shot('ride');assert.equal((await state()).v,0);await key('e');await p.waitForFunction(()=>Number(document.querySelector('#rpm').textContent)>0);
  await key('ShiftLeft');await p.waitForFunction(()=>document.querySelector('#gear').textContent.trim()==='1');
  await p.keyboard.down('ArrowUp');await p.waitForFunction(()=>readRide().v>1);
  await shot('moving');await p.keyboard.up('ArrowUp');
  await key('Escape');await wait('pauseVideo');await shot('pause');
  await key('Tab');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'pauseProfile');
  await p.focus('#accept');await key('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'close');
  await key('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'accept');
  const before=await state();await click('pauseVideo');await p.click('[data-rate="60"]');
  assert.deepEqual(await state(),{...before,rate:60});
  await click('accept');await p.waitForFunction(()=>readRide().mode==='ride');
  await key('m');await wait('atlasExit');await shot('atlas');await key('Escape');
  await click('home');await click('confirmCancel');await p.waitForFunction(()=>readRide().mode==='ride');
  await click('home');await click('confirmOK');await wait('journeyGo');await shot('return');
  await click('journeyMap');await click('twCoast');await click('lockRoute');await click('journeyGo');
  await p.waitForFunction(()=>readRide().mode==='ride');await shot('coast');
  if(process.env.QA_FPS){
   const fps=await p.evaluate(async()=>{
    const start=performance.now(),first=readRide().frames;
    await new Promise(resolve=>setTimeout(resolve,5000));
    return (readRide().frames-first)*1000/(performance.now()-start)
   });
   assert.ok(fps>0);console.log('Coast ride frames/s',fps)
  }
  assert.ok(await p.isVisible('#guide'));assert.ok(await p.isHidden('#toast'));
  await key('v');await p.waitForFunction(()=>!document.querySelector('#hud').classList.contains('helmet'));
  await shot('chase');await key('v');await p.waitForFunction(()=>document.querySelector('#hud').classList.contains('helmet'));
  assert.equal(await p.innerText('#journeyWhere'),'水牛坑');
  await key('Escape');await wait('pauseVideo');await click('pauseHome');await click('confirmOK');await wait('journeyGo');
  await shot('finish');assert.deepEqual(errors,[])
 }catch(e){console.error(errors);await p.screenshot({path:dir+'failure.png'});throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
