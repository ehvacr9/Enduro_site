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
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
    const note={hz:this.frequency.value,done:false};
    played.push(note);
    this.addEventListener('ended',()=>note.done=true);
    return start.apply(this,args)
   }
  });
  await page.goto(pathToFileURL('dist/horns.html').href);
  for(const width of [1280,820,360,320]){
   await page.setViewportSize({width,height:800});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.equal(await page.locator('article img').evaluateAll(ims=>ims.filter(im=>im.naturalWidth>0).length),5)
  }
  const buttons=page.locator('article button'),all=page.locator('#all');
  assert.equal(await buttons.count(),6);
  await all.click();
  await page.waitForFunction(()=>played.length===6&&played.every(n=>n.done),null,{timeout:9000});
  assert.deepEqual(await page.evaluate(()=>played.map(n=>n.hz)),[360,441,427,413,436,460]);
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
