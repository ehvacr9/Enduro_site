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
    if(this.context instanceof AudioContext&&this.type==='custom'&&[441,360,413,436,427,412,400,440,397,431,435,430,3151,450,425,465,457,419,519,460].includes(this.frequency.value)){
     const h={ended:false,hz:this.frequency.value};
     horns.push(h);
     this.addEventListener('ended',()=>h.ended=true)
    }
    return start.apply(this,args)
   }
  });
  const code=require('node:fs').readFileSync('dist/game.js','utf8');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code.replace('thumbnails();choose(0);',`
  // One second contains an integer number of cycles for every profile.
  window.measureHorn=async (code,rate=48000,withLevel=false)=>{
   const offset=rate/10,ctx=new OfflineAudioContext(1,offset+rate,rate),profile=hornProfile(code);
   discHorn(ctx,ctx.destination,profile);
   const x=(await ctx.startRendering()).getChannelData(0);
   const peaks=profile.amps.map((_,i)=>{
    let a=0,b=0;
    const step=2*Math.PI*profile.hz*(i+1)/ctx.sampleRate;
    for(let j=offset;j<x.length;j++){a+=x[j]*Math.cos(j*step);b+=x[j]*Math.sin(j*step)}
    return Math.hypot(a,b)
   });
   const amps=peaks.map(v=>Math.round(100*v/Math.max(...peaks)));
   if(!withLevel)return amps;
   const rms=Math.sqrt(x.subarray(offset).reduce((sum,y)=>sum+y*y,0)/rate);
   return {amps,rms}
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
  assert.deepEqual(await page.evaluate(()=>measureHorn('DR-Z')),[100,25,2,0,8,19,17,63,11,25,26,0]);
  assert.deepEqual(await page.evaluate(()=>measureHorn('XG')),[23,13,0,0,0,12,7,100,25,33,9,13]);
  assert.deepEqual(await page.evaluate(()=>measureHorn('DT125')),[43,8,3,3,3,39,100,77,30,9,6,0]);
  assert.deepEqual(await page.evaluate(()=>measureHorn('XR')),[13,3,4,6,4,14,100,14,19,4,5,2]);
  assert.deepEqual(await page.evaluate(()=>measureHorn('VR')),[100,6,21,0,4,52,32,14,16,33,0,0]);
  for(const rate of [44100,48000]){
   const [buzzer,custom,reference]=await page.evaluate(rate=>Promise.all(
    ['YZ','YZ125','EXC'].map(code=>measureHorn(code,rate,true))),rate);
   assert.deepEqual(buzzer.amps,[100,2]);
   assert.deepEqual(custom.amps,[13,7,4,0,3,38,54,100,87,31,21,3]);
   const ratio=buzzer.rms/reference.rms;
   assert.ok(ratio>.60&&ratio<.76,'Unexpected buzzer level at '+rate+' Hz: '+ratio);
   console.log('YZ horn RMS at',rate,'Hz',buzzer.rms,custom.rms,reference.rms)
  }
  await page.click('#dynoButton');
  const expected=[441,3151,460,440,412,360,413,397,435,436,430,450,400,431,427,460];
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
  // 兩車共用原廠總成，但比較過的舊款錄音只套用到當下選取的車。
  await page.click('#dynoButton');
  assert.equal(await page.locator('#hornChoice').count(),0);
  await page.click('#reportPrev'); // EC 300
  await page.selectOption('#hornChoice','2');
  assert.match(await page.getAttribute('#hornSource','href'),/l4lFy5YI9hU/);
  assert.deepEqual(await page.evaluate(()=>measureHorn('EC300')),[2,2,3,0,3,60,100,2,0,0,0,0]);
  await page.click('#hornDemo');
  await page.selectOption('#hornChoice','1');
  assert.equal(await page.getAttribute('#hornDemo','aria-pressed'),'false');
  await page.keyboard.press('Escape');
  await page.click('#hornListen');
  assert.equal(await page.evaluate(()=>horns.at(-1).hz),425);
  await page.keyboard.press('ArrowRight');
  await page.click('#dynoButton');
  await page.click('#reportNext');await page.click('#reportNext'); // 300 EXC
  assert.equal(await page.inputValue('#hornChoice'),'0');
  await page.selectOption('#hornChoice','1');
  assert.deepEqual(await page.evaluate(()=>measureHorn('EXC')),[3,3,0,0,0,5,38,100,7,5,0,0]);
  await page.selectOption('#hornChoice','2');
  await page.setViewportSize({width:360,height:760});
  assert.ok(await page.evaluate(()=>['.hornDemo','.hornChoice'].every(s=>{
   const e=document.querySelector(s);return e.scrollWidth<=e.clientWidth+1
  })));
  await page.setViewportSize({width:1280,height:720});
  await page.click('#reportPrev');await page.click('#reportPrev');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>horns.every(h=>h.ended));
  assert.deepEqual(await page.evaluate(()=>horns.splice(0).map(h=>h.hz)),[465,425]);
  // 四車各自記住加裝音色。XR 可切回舊的 S70，再還原為影片參照音。
  await page.click('#dynoButton');
  await page.setViewportSize({width:360,height:760});
  const kits=[
   [1,'YZ','3',419,'beSa2b-QVYE',[54,100,88,56,22,8,21,5,1,4,9,6]],
   [8,'XR','1',460,'YXGxoJS6RGQ',[27,23,8,3,28,100,62,89,16,13,12,15]],
   [10,'VR','2',457,'Og_ybYs51sw',[18,5,3,1,18,100,30,24,15,9,4,2]],
   [11,'YZ125','4',519,'S0XsuqjyjVY',[100,82,57,46,25,14,4,2,3,0,0,0]]
  ];
  let current=0;
  for(const [index,code,choice,hz,source,amps] of kits){
   while(current<index){await page.click('#reportNext');current++}
   assert.equal(await page.inputValue('#hornChoice'),'0');
   assert.equal(await page.locator('#hornChoice option').count(),5);
   assert.ok(await page.locator('.hornChoice').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await page.selectOption('#hornChoice',choice);
   assert.ok((await page.getAttribute('#hornSource','href')).includes(source));
   assert.ok((await page.textContent('#hornSummary')).includes(hz+' Hz'));
   assert.deepEqual(await page.evaluate(c=>measureHorn(c),code),amps);
   await page.click('#hornDemo');
   assert.equal(await page.evaluate(()=>horns.at(-1).hz),hz);
   if(code==='XR'){
    await page.selectOption('#hornChoice','0');
    assert.match(await page.getAttribute('#hornSource','href'),/KpkeKxPTeeg/);
    assert.equal(await page.getAttribute('#hornDemo','aria-pressed'),'false')
   }
  }
  await page.click('#reportPrev'); // VR
  assert.equal(await page.inputValue('#hornChoice'),'2');
  await page.keyboard.press('Escape');
  await page.click('#hornListen');
  assert.equal(await page.evaluate(()=>horns.at(-1).hz),457);
  for(let i=10;i<expected.length;i++)await page.keyboard.press('ArrowRight');
  await page.setViewportSize({width:1280,height:720});
  await page.waitForFunction(()=>garageIdling()&&horns.every(h=>h.ended));
  assert.deepEqual(await page.evaluate(()=>horns.splice(0).map(h=>h.hz)),[419,460,457,519,457]);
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
  const riding=expected.slice();
  riding[1]=419;riding[10]=457;riding[11]=519;
  riding[2]=465;riding[15]=425; // EXC and EC 300 choices survive switching bikes.
  async function rideHorn(id,hz){
   await page.click('#start');
   await page.waitForSelector('#hud');
   await page.evaluate(()=>{horns.length=0});
   await key.down('c');await pressed();await key.up('c');
   assert.equal(await page.evaluate(()=>horns.length),1,'Expected one horn on bike '+id);
   await page.waitForFunction(()=>horns.length===1&&horns[0].ended,null,{timeout:5000});
   assert.equal(await page.evaluate(()=>horns[0].hz),hz);
   await page.click('#home')
  }
  for(let id=1;id<riding.length;id++){
   await page.locator('#list button').nth(id).click();
   await rideHorn(id,riding[id])
  }
  // Verify the two researched defaults on the trail after riding with the alternatives.
  for(const [id,source] of [[1,'000eIEEN8Co'],[11,'OKiYnUcPQJc']]){
   await page.locator('#list button').nth(id).click();
   await page.click('#dynoButton');
   await page.selectOption('#hornChoice','0');
   assert.ok((await page.getAttribute('#hornSource','href')).includes(source));
   await page.keyboard.press('Escape');
   await rideHorn(id,expected[id])
  }
  assert.deepEqual(errors,[]);
  console.log('Verified 16 thumb joints and garage previews, all riding sounds, repeat, simultaneous inputs, touch, mute and pause')
 }finally{await browser.close()}
})();
