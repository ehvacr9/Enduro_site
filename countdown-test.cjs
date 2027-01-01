const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.cues=[];window.beats=[];window.stagesSeen=[];
   window.suspensions=0;
   const suspend=AudioContext.prototype.suspend;
   AudioContext.prototype.suspend=function(...args){
    suspensions++;
    return suspend.apply(this,args)
   };
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
    if(this.frequency.value===620||this.frequency.value===1040)cues.push([this.frequency.value,this.context.state,performance.now()]);
    return start.apply(this,args)
   };
   document.addEventListener('DOMContentLoaded',()=>{
    const el=document.getElementById('countValue');
    new MutationObserver(()=>beats.push([el.textContent,performance.now(),document.getElementById('hud').hidden,document.querySelectorAll('#startLamps .lit').length])).observe(el,{childList:true});
    const rail=document.getElementById('loadRail');
    new MutationObserver(()=>stagesSeen.push(Number(rail.getAttribute('aria-valuenow')))).observe(rail,{attributes:true,attributeFilter:['aria-valuenow']});
   })
  });
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.waitForSelector('#loader',{state:'hidden'});
  await page.click('#routeSelect');await page.click('#twForest');await page.click('[data-route="0"]');await page.click('#lockRoute');
  for(const mute of [false,true]){
   if(mute)await page.click('#menu .sound');
   await page.evaluate(()=>{beats.length=cues.length=stagesSeen.length=suspensions=0});
   await page.click('#start');
   await page.waitForSelector('#countdown');
   await page.keyboard.press('e');await page.keyboard.down('Space');
   await page.keyboard.press('ShiftLeft');await page.keyboard.press('ArrowUp');
   await page.waitForSelector('#hud');
   await page.waitForSelector('#countdown',{state:'hidden'});
   const data=await page.evaluate(()=>({beats,cues,clock:document.getElementById('clock').textContent}));
   console.log(data);
   const progress=await page.evaluate(()=>stagesSeen);
   if(!mute)assert.equal(await page.evaluate(()=>suspensions),0,'audio suspended before GO');
   assert.equal(progress.at(-1),100);
   assert.ok(progress.every((v,i)=>v>=1&&v<=100&&(!i||v>=progress[i-1])));
   assert.deepEqual(data.beats.map(b=>b[3]),[1,2,3,3]);
   assert.deepEqual(data.beats.map(b=>b[0]),['3','2','1','GO']);
   assert.deepEqual(data.beats.map(b=>b[2]),[true,true,true,false]);
   assert.deepEqual(data.cues.map(c=>c[0]),mute?[]:[620,620,620,1040]);
   assert.ok(data.cues.every((c,i)=>c[1]==='running'&&Math.abs(c[2]-data.beats[i][1])<100));
   assert.ok(data.beats.slice(1).every((b,i)=>b[1]-data.beats[i][1]>900));
   assert.match(data.clock,/^[0:.]+$/);
   await page.waitForSelector('#hud.helmet');
   assert.equal(await page.textContent('#camLabel'),'第一人稱');
   assert.equal(await page.locator('#goggleRim,#rimCorner,#peakShade').count(),0);
   assert.equal(await page.innerText('#gear'),'N');assert.equal(await page.innerText('#rpm'),'0');
   assert.match(await page.textContent('#guide'),/E.*發動引擎/);
   if(mute){
    await page.keyboard.up('Space');
    await page.click('#pilot');
    await page.waitForSelector('#pilot[aria-pressed="true"]');
    await page.waitForFunction(()=>document.getElementById('gear').textContent==='1'&&Number(document.getElementById('km').textContent)>0);
    assert.ok(Number(await page.innerText('#rpm'))>0);
    assert.match(await page.getAttribute('#pilot','title'),/關閉自動駕駛/);
    await page.keyboard.press('u');
    await page.waitForSelector('#pilot[aria-pressed="false"]');
    await page.click('#home');await page.click('#confirmOK');
    continue
   }
   await page.keyboard.press('ShiftLeft');
   await page.keyboard.press('ArrowDown');
   assert.equal(await page.getAttribute('#pilot','aria-pressed'),'false');
   await page.keyboard.press('e');
   await page.waitForFunction(()=>Number(document.getElementById('rpm').textContent)>0);
   assert.equal(await page.innerText('#gear'),'N');
   assert.match(await page.textContent('#clock'),/^[0:.]+$/);
   await page.keyboard.press('ShiftLeft');await page.waitForFunction(()=>document.getElementById('gear').textContent==='1');
   await page.keyboard.up('Space');
   await page.keyboard.press('v');
   await page.waitForFunction(()=>document.getElementById('camLabel').textContent==='第三人稱');
   await page.click('#home');await page.click('#confirmOK');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
