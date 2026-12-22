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
    if(this.frequency.value===460&&this.type==='custom'){
     const h={ended:false};
     horns.push(h);
     this.addEventListener('ended',()=>h.ended=true)
    }
    return start.apply(this,args)
   }
  });
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#loader',{state:'hidden'});
  await page.click('#start');
  await page.waitForSelector('#hud');
  await page.waitForSelector('#countdown',{state:'hidden'});
  const key=page.keyboard,button=page.locator('#horn');
  async function check(count,on){
   assert.equal(await button.getAttribute('aria-pressed'),String(on));
   if(!on)await page.waitForFunction(()=>horns.every(h=>h.ended),null,{timeout:5000});
   assert.deepEqual(await page.evaluate(()=>[horns.length,horns.filter(h=>!h.ended).length]),[count,Number(on)])
  }
  await key.down('c');await key.down('c');await check(1,true);
  await button.hover();await page.mouse.down();await key.up('c');await check(1,true);
  await page.mouse.up();await check(1,false);
  await button.tap();await check(2,false);
  await key.down('c');await check(3,true);await key.press('b');await key.up('c');
  await key.press('c');await check(3,false);await key.press('b');
  await key.down('c');await check(4,true);await key.press('Escape');await check(4,false);
  assert.deepEqual(errors,[]);
  console.log('460 Hz horn passed: repeat, simultaneous inputs, touch, mute and pause')
 }finally{await browser.close()}
})();
