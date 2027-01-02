// Run after node build.mjs --pages. Use real controls, isolated browser storage.
const {chromium}=require('./iphone/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce',offline:true});
 p.setDefaultTimeout(45000);
 const click=id=>p.click('#'+id),key=k=>p.keyboard.press(k),wait=id=>p.waitForSelector('#'+id);
 const errors=[],dir='test-results/zhongkeng/';
 fs.mkdirSync(dir,{recursive:true});
 const shot=async name=>{await p.waitForTimeout(650);await p.screenshot({path:dir+name+'.png'});console.log(name,await p.evaluate(()=>window.zkRead?.()))};
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,180))}});
 const src=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',m=>
  'window.zkCollision=()=>{const run=logs.find(q=>q.pipe);const q=at(run.s);return [footprint(q.x,q.z,b.front).barrier?.run===run,footprint(q.x+3,q.z,b.front).barrier==null]};window.zkTag=()=>{const t=scout.labels.find(t=>t.q===scout.points[7]);return t&&{x:t.a,y:t.b}};window.zkRead=()=>[mode,plan.short,p?.s,p?.v,p?.height];'+m);
 try{
  await p.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:src}));
  await p.goto(pathToFileURL('dist/index.html').href);
  await click('journeyMap');await wait('twZhongkeng');await shot('taiwan');
  await click('twZhongkeng');await wait('lockRoute');await shot('plan');
  const hit=await p.evaluate(()=>window.zkTag());
  assert.ok(hit);
  await p.locator('#netmap').click({position:hit});
  await p.waitForFunction(()=>document.getElementById('planSpot').value==='7');
  await p.selectOption('#planSpot','0');
  await click('planFly');await p.waitForFunction(()=>zkRead()[0]==='fly');await shot('flight');await key('f');await wait('lockRoute');
  await click('lockRoute');await wait('journeyGo');await shot('home');
  assert.equal(await p.innerText('#journeyWhere'),'龜山中坑');
  for(const i of [0,1,3,4,7,9]){
   if(i){
    await click('journeyMap');await click('twZhongkeng');await wait('planSpot');
    await p.selectOption('#planSpot',String(i));await click('lockRoute');await wait('journeyGo')
   }
   await click('journeyGo');await p.waitForFunction(()=>zkRead()[0]==='ride');await shot('ride'+i);
   assert.ok(await p.evaluate(()=>zkRead()[2]>=480000&&zkRead()[4]>100));
   if(!i){
    assert.deepEqual(await p.evaluate(()=>zkCollision()),[true,true]);
    await key('e');await p.waitForFunction(()=>Number(document.querySelector('#rpm').textContent)>0);
    await p.keyboard.down('Space');await key('ShiftLeft');await p.keyboard.down('ArrowUp');
    await p.waitForTimeout(500);await p.keyboard.up('Space');await p.waitForFunction(()=>zkRead()[3]>.7);
    await p.keyboard.up('ArrowUp');await key('m');await wait('atlasExit');await click('mapFit');await shot('atlas');await key('Escape')
   }
   await click('home');await click('confirmOK');await wait('journeyGo')
  }
  await p.reload();await wait('journeyGo');assert.equal(await p.innerText('#journeyWhere'),'龜山中坑');
  await click('journeyMap');await click('twCoast');await click('lockRoute');await wait('journeyGo');
  assert.equal(await p.innerText('#journeyWhere'),'水牛坑');assert.deepEqual(errors,[])
 }catch(e){await shot('failure');throw e}
 finally{await browser.close()}
})();
