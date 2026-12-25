// Run after node build.mjs. This local test never opens the linked videos.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.played=[];
   window.ramps=[];
   window.rampTimes=[];
   const ramp=AudioParam.prototype.linearRampToValueAtTime;
   AudioParam.prototype.linearRampToValueAtTime=function(value,time){
    ramps.push(value);
    rampTimes.push(time);
    return ramp.call(this,value,time)
   };
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
    const note={hz:this.frequency.value,done:false};
    played.push(note);
    this.addEventListener('ended',()=>note.done=true);
    return start.apply(this,args)
   }
  });
  await page.goto(pathToFileURL('dist/horns.html').href);
  const expected=[360,441,427,413,436,412,400,315,440,397,431,435,430,406,450,425,465,418,420,457,419,519,460];
  for(const width of [1280,820,360,320]){
   await page.setViewportSize({width,height:800});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.equal(await page.locator('article img').evaluateAll(ims=>ims.filter(im=>im.naturalWidth>0).length),19);
   assert.deepEqual(await page.locator('article svg text').allTextContents(),['96227','MHO-1','MHO-2','S70'])
  }
  const buttons=page.locator('article button'),all=page.locator('#all');
  assert.equal(await buttons.count(),expected.length);
  assert.equal(await all.innerText(),'▶ 依序比較 '+expected.length+' 聲');
  await all.click();
  await page.waitForFunction(n=>played.length===n&&played.every(n=>n.done),expected.length,{timeout:2000*expected.length});
  assert.deepEqual(await page.evaluate(()=>played.map(n=>n.hz)),expected);
  const levels=await page.evaluate(()=>ramps);
  assert.deepEqual(levels,expected.flatMap(hz=>{
   const trim=({406:.44,425:.55,465:.65,418:.56,420:.56})[hz]??1;
   return [.115*trim,.095*trim]
  }));
  const times=await page.evaluate(()=>rampTimes);
  expected.forEach((hz,i)=>assert.ok(Math.abs(times[i*2+1]-times[i*2]-(hz===420?.029:.033))<1e-6,hz+' attack'));
  assert.equal(await all.getAttribute('aria-pressed'),'false');
  await buttons.nth(0).click();
  await buttons.nth(1).click();
  await page.keyboard.press('Escape');
  await all.click();
  await all.click();
  await page.waitForFunction(()=>played.every(n=>n.done));
  assert.equal(await page.locator('[aria-pressed=true]').count(),0);
  assert.equal(await page.locator('#notice').innerText(),'');
  assert.deepEqual(errors,[]);
  console.log('Horn listening guide passed layout, sequence, switching and stop checks')
 }finally{await browser.close()}
})();
