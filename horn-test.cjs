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
    if(this.context instanceof AudioContext&&this.type==='custom'&&[441,360,413,436,427,412,400,460].includes(this.frequency.value)){
     const h={ended:false,hz:this.frequency.value};
     horns.push(h);
     this.addEventListener('ended',()=>h.ended=true)
    }
    return start.apply(this,args)
   }
  });
  const code=require('node:fs').readFileSync('dist/game.js','utf8');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',`
  // Render the actual riding synthesizer. Measure 250 ms of sustained tone
  // (an integer number of cycles at both 412 Hz and 400 Hz).
  window.measureHorn=async code=>{
   const ctx=new OfflineAudioContext(1,18000,48000),profile=hornProfile(code);
   discHorn(ctx,ctx.destination,profile);
   const x=(await ctx.startRendering()).getChannelData(0);
   const peaks=profile.amps.map((_,i)=>{
    let a=0,b=0;
    const step=2*Math.PI*profile.hz*(i+1)/ctx.sampleRate;
    for(let j=4800;j<16800;j++){a+=x[j]*Math.cos(j*step);b+=x[j]*Math.sin(j*step)}
    return Math.hypot(a,b)
   });
   return peaks.map(v=>Math.round(100*v/Math.max(...peaks)))
  };
  window.garageIdling=()=>audio.state==='running'&&lastMotor===b.code&&testTime<0&&liveHornTones===0;
  window.thumbState=()=>{
   const {cap,tip,b,restZ,phase}=model.instruments.horn;
   const finger=tip.localToWorld(V(0,b,0)),target=cap.localToWorld(V(0,0,.017));
   return {phase,travel:restZ-cap.position.z,error:finger.distanceTo(target)}
  };
  window.checkHands=()=>bikes.map((bike,i)=>{
   const h=garageBike(i).instruments.horn;
   let maxError=0;
   for(let j=0;j<=50;j++){
    poseHorn(h,j/50);
    const hinge=V(0,h.a,0).applyQuaternion(h.base.quaternion).add(h.base.position);
    maxError=max(maxError,hinge.distanceTo(h.tip.position));
    if(j===50){
     const pad=V(0,h.b,0).applyQuaternion(h.tip.quaternion).add(h.tip.position);
     maxError=max(maxError,pad.distanceTo(h.contact.clone().addScaledVector(h.normal,-.004)))
    }
   }
   poseHorn(h,0);return maxError
  });
  const poseButton=poseHorn;
  window.presses=0;
  poseHorn=(h,t)=>{if(t===1&&h.phase!==1)presses++;poseButton(h,t)};
  thumbnails();choose(0);`)}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#loader',{state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>measureHorn('KLX')),[20,1,0,1,2,21,44,100,23,2,0]);
  assert.deepEqual(await page.evaluate(()=>measureHorn('390')),[35,5,3,8,6,6,100,32,34,6,4]);
  await page.click('#dynoButton');
  const expected=[441,460,460,460,412,360,413,460,460,436,460,460,400,460,427,460];
  for(const hz of expected){
   assert.ok((await page.textContent('.hornDemo')).includes(hz+' Hz'));
   await page.click('#hornDemo');
   await page.click('#reportNext')
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>garageIdling()&&horns.every(h=>h.ended),null,{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>horns.splice(0).map(h=>h.hz)),expected);
  // 車庫快捷鍵應與規格頁使用同一份車款音色，換車會立即放開開關。
  for(const hz of expected){
   await page.click('#hornListen');
   assert.equal(await page.evaluate(()=>horns.at(-1)?.hz),hz);
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.getAttribute('#hornListen','aria-pressed'),'false')
  }
  await page.waitForFunction(()=>garageIdling()&&horns.every(h=>h.ended),null,{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>horns.splice(0).map(h=>h.hz)),expected);
  const hands=await page.evaluate(()=>checkHands());
  assert.equal(hands.length,16);
  hands.forEach((error,i)=>assert.ok(error<1e-6,'Thumb misaligned on bike '+i+' by '+error));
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
  async function pressed(){
   await page.waitForFunction(()=>thumbState().phase===1);
   const pose=await page.evaluate(()=>thumbState());
   assert.ok(Math.abs(pose.travel-.004)<1e-6&&pose.error<1e-5,JSON.stringify(pose))
  }
  async function rested(){
   await page.waitForFunction(()=>thumbState().phase===0);
   const pose=await page.evaluate(()=>thumbState());
   assert.ok(pose.travel===0&&pose.error>.03)
  }
  await rested();
  await key.down('c');await key.down('c');await check(1,true);await pressed();
  await key.down('a');await page.waitForTimeout(200);await pressed();await key.up('a');
  await button.hover();await page.mouse.down();await key.up('c');await check(1,true);await pressed();
  await page.mouse.up();await check(1,false);await rested();
  await page.evaluate(()=>{window.presses=0});
  await button.tap();await check(2,false);
  await page.waitForFunction(()=>presses===1);await rested();
  await key.down('c');await check(3,true);await pressed();await key.press('b');await key.up('c');await rested();
  await key.down('c');await pressed();await key.up('c');await check(3,false);await rested();await key.press('b');
  await key.down('c');await check(4,true);await pressed();await key.press('Escape');await check(4,false);await key.up('c');await rested();
  await page.click('#pauseHome');
  for(const id of [5,6,9,14,4,12,1]){
   await page.locator('#list button').nth(id).click();
   await page.click('#start');
   await page.waitForSelector('#hud');
   await page.evaluate(()=>{horns.length=0});
   await key.down('c');await pressed();await key.up('c');
   assert.equal(await page.evaluate(()=>horns.length),1,'Expected one horn on bike '+id);
   await page.waitForFunction(()=>horns.length===1&&horns[0].ended,null,{timeout:5000});
   assert.equal(await page.evaluate(()=>horns[0].hz),expected[id]);
   await page.click('#home')
  }
  assert.deepEqual(errors,[]);
  console.log('Verified 16 thumb joints and garage previews, all riding sounds, repeat, simultaneous inputs, touch, mute and pause')
 }finally{await browser.close()}
})();
