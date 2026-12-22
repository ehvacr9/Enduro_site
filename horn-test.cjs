const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({hasTouch:true});
  page.setDefaultTimeout(150000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.addInitScript(()=>{
   window.horns=[];
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
    if(this.type==='custom'&&[441,360,413,436,427,460].includes(this.frequency.value)){
     const h={ended:false,hz:this.frequency.value};
     horns.push(h);
     this.addEventListener('ended',()=>h.ended=true)
    }
    return start.apply(this,args)
   }
  });
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#loader',{state:'hidden'});
  await page.click('#dynoButton');
  const expected=[441,460,460,460,460,360,413,460,460,436,460,460,460,460,427,460];
  for(const hz of expected){
   assert.ok((await page.textContent('.hornDemo')).includes(hz+' Hz'));
   await page.click('#hornDemo');
   await page.click('#reportNext')
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>horns.every(h=>h.ended),null,{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>horns.splice(0).map(h=>h.hz)),expected);
  await page.click('#start');
  await page.waitForSelector('#hud');
  await page.waitForSelector('#countdown',{state:'hidden'});
  const key=page.keyboard,button=page.locator('#horn');
  async function check(count,on){
   assert.equal(await button.getAttribute('aria-pressed'),String(on));
   assert.ok(await page.evaluate(()=>horns.every(h=>h.hz===441)));
   if(!on)await page.waitForFunction(()=>horns.every(h=>h.ended),null,{timeout:5000});
   assert.deepEqual(await page.evaluate(()=>[horns.length,horns.filter(h=>!h.ended).length]),[count,Number(on)])
  }
  await key.down('c');await key.down('c');await check(1,true);
  await button.hover();await page.mouse.down();await key.up('c');await check(1,true);
  await page.mouse.up();await check(1,false);
  await button.tap();await check(2,false);
  await key.down('c');await check(3,true);await key.press('b');await key.up('c');
  await key.press('c');await check(3,false);await key.press('b');
  await key.down('c');await check(4,true);await key.press('Escape');await check(4,false);await key.up('c');
  await page.click('#pauseHome');
  for(const id of [5,6,9,14,1]){
   await page.locator('#list button').nth(id).click();
   await page.click('#start');
   await page.waitForSelector('#hud');
   await page.evaluate(()=>{horns.length=0});
   await key.press('c');
   assert.equal(await page.evaluate(()=>horns.length),1,'Expected one horn on bike '+id);
   await page.waitForFunction(()=>horns.length===1&&horns[0].ended,null,{timeout:5000});
   assert.equal(await page.evaluate(()=>horns[0].hz),expected[id]);
   await page.click('#home')
  }
  assert.deepEqual(errors,[]);
  console.log('Verified 16 garage previews, all six riding sounds, repeat, simultaneous inputs, touch, mute and pause')
 }finally{await browser.close()}
})();
