// 在本機建置的實際車模量測接觸點。測試介面只注入這個 Chrome 工作階段。
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
function measureStarts(){
 const render=renderer.render.bind(renderer);
 window.previewFrames=0;
 window.riderHidden=()=>{
  const m=models[selected];
  return !m.rider.torso.visible&&!m.rider.limbs.visible&&!m.startPose
 };
 renderer.render=(scene,c)=>{
  if(scene===garage&&c!==startCamera&&!window.riderHidden())throw Error('Starter leaked into garage');
  if(scene===garage&&c===startCamera&&startPreview&&models[selected].kicker)window.previewFrames++;
  return render(scene,c)
 };
 window.auditStarts=()=>{
  let switches=0,kickers=0,cycles=0,worst=0;
  const near=(a,b)=>{worst=max(worst,abs(a-b));if(abs(a-b)>.00001)throw Error(a+' vs '+b)};
  for(const [i,bike] of bikes.entries()){
   const m=garageBike(i),key=m.instruments.starter,k=m.kicker;
   const spec=voiceFor(bike).ignition;
   if(Boolean(key)===Boolean(k)||Boolean(key)!==Boolean(spec.crank))throw Error(bike.code+' mechanism');
   if(key)switches++;else kickers++;
   const arm=m.rider.arms[1],boot=m.rider.legs[1].boot;
   for(const cold of [true,false]){
    const cycle=starterCycle(bike,cold),{prepare,stroke,spin,back,end}=cycle;
    const frame=t=>{
     setStarter(m,startPose(cycle,t));
     riderPose(m,0,0,0,0,startSeated);
     placeHands(m,0,true);
     m.root.updateMatrixWorld(true)
    };
    m.steer.rotation.y=cold?.32:-.41;
    moveControls(m,1,1,.47,1);
    frame(0);
    const idle=boot.position.clone();
    const atTip=()=>key.tip.localToWorld(V(0,key.b,0));
    if(key){
     const from=atTip();
     for(const time of [prepare,prepare+.51*stroke,spin]){
      frame(time);
      near(key.cap.position.z,key.restZ-key.travel);
      near(atTip().distanceTo(key.cap.localToWorld(V(0,0,.017))),0);
      near(arm.glove.position.distanceTo(arm.knuckles.position),0)
     }
     if(from.distanceTo(atTip())<.032)throw Error(bike.code+' thumb');
     frame(spin+back);near(key.cap.position.z,key.restZ-key.travel*.5);
     frame(end);near(key.cap.position.z,key.restZ);near(from.distanceTo(atTip()),0)
    }else{
     near(k.hinge.rotation.y,PI/2);
     let last=k.top;
     for(const u of [0,cycle.free,.35,.64,.89]){
      frame(prepare+u*stroke);
      near(k.hinge.rotation.y,0);
      const contact=k.toe.localToWorld(V(.074,0,0));contact.y+=.0145;
      near(contact.distanceTo(boot.localToWorld(V(0,-.083,-.079))),0);
      if(k.pivot.rotation.x<last-1e-6)throw Error(bike.code+' stroke');
      last=k.pivot.rotation.x
     }
     near(last,k.bottom);
     frame(spin+back*.5);near(k.pivot.rotation.x,(k.bottom+k.top)*.5);
     frame(spin+back);near(k.pivot.rotation.x,k.top);
     frame(end);near(k.hinge.rotation.y,PI/2);near(idle.distanceTo(boot.position),0)
    }
    // 在無預錄聲部的真實合成器中確認移動手腳時尚未發出按鍵或踩踏聲。
    for(const rate of [44100,48000]){
     const synth=new PressureMotor(rate);
     synth.setup({s:motorConfig(bike),coldStart:cold,previewStart:true,prepare,rpm:bike.idle,throttle:0,load:0,coast:0});
     const len=round((prepare+.036)*rate),l=new Float32Array(len),r=new Float32Array(len);
     synth.render(l,r);
     const hit=l.findIndex(v=>abs(v)>.00001)/rate;
     if(hit<prepare||hit>prepare+.005)throw Error(bike.code+' contact '+hit);
     if(abs(synth.startAge-.036)>.00006)throw Error(bike.code+' timing')
    }
    cycles++
   }
   m.steer.rotation.y=0;moveControls(m,0,0,0,1);clearStarterDemo(m)
  }
  return {switches,kickers,cycles,worst}
 }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage(),errors=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  const source=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',s=>s+'('+measureStarts.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:source}));
  await page.goto(require('node:url').pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.waitForSelector('#loader',{state:'hidden'});
  const result=await page.evaluate(()=>auditStarts());console.log(result);
  assert.equal(result.switches,16);assert.equal(result.kickers,3);assert.equal(result.cycles,38);
  await page.click('#dynoButton');
  const ready=()=>page.waitForSelector('#startView[data-ready=true]',{timeout:7000});
  const sample=()=>page.evaluate(()=>{
   const c=document.getElementById('startView');
   const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   let hash=0,low=255,high=0;
   for(let i=0;i<pixels.length;i+=44){
    hash=Math.imul(31,hash)+pixels[i];low=Math.min(low,pixels[i]);high=Math.max(high,pixels[i])
   }
   return {hash,range:high-low,height:c.clientHeight,kind:document.querySelector('.startCompare span').textContent,
    scroll:document.querySelector('#modal .dialog').scrollTop}
  });
  const seen=new Set();
  for(let i=0;i<19;i++){
   await ready();
   await page.locator('#startView').evaluate(c=>c.scrollIntoView({block:'center'}));
   const still=await sample();
   assert.ok(still.height>58&&still.range>30,'Visible idle thumbnail for '+i);
   if(!seen.has(still.kind)||still.kind.includes('腳發')){
    seen.add(still.kind);
    for(const button of ['coldStart','warmStart']){
    await page.evaluate(id=>{
     document.getElementById(id).click();
     if(!window.riderHidden())throw Error('Starter visible outside thumbnail')
    },button);
    await page.waitForTimeout(310);
    const moving=await sample();
    assert.notEqual(moving.hash,still.hash);
    assert.equal(moving.height,still.height);assert.equal(moving.scroll,still.scroll);
    await page.click('#'+button);
    await page.waitForSelector('#'+button+'[aria-pressed=false]');
    await ready();const stopped=await sample();
    assert.equal(stopped.height,still.height);assert.equal(stopped.scroll,still.scroll);
    assert.ok(stopped.range>30)
    }
   }
   if(i<18)await page.click('#reportNext')
  }
  assert.equal(seen.size,2);
  await page.click('#close');
  assert.ok(await page.evaluate(()=>window.previewFrames>=6&&window.riderHidden()));
  console.log('PASS: 19 always-visible previews, electric and kick animations in place');
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
