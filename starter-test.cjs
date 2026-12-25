// 在本機建置的實際車模量測接觸點。測試介面只注入這個 Chrome 工作階段。
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
function measureStarts(){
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
     near(k.toe.rotation.y,-PI/2);
     let last=k.top;
     for(const u of [0,cycle.free,.35,.64,.89]){
      frame(prepare+u*stroke);
      const contact=k.toe.localToWorld(V(.046,0,0));contact.y+=.012;
      near(contact.distanceTo(boot.localToWorld(V(0,-.08,-.079))),0);
      if(k.pivot.rotation.x<last-1e-6)throw Error(bike.code+' stroke');
      last=k.pivot.rotation.x
     }
     near(last,k.bottom);
     frame(spin+back*.5);near(k.pivot.rotation.x,(k.bottom+k.top)*.5);
     frame(spin+back);near(k.pivot.rotation.x,k.top);
     frame(end);near(k.toe.rotation.y,-PI/2);near(idle.distanceTo(boot.position),0)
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
  await page.click('#dynoButton');await page.click('#coldStart');
  await page.waitForSelector('#startView');
  assert.ok(await page.evaluate(()=>{
   const c=document.querySelector('#startView');
   return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)
  }));
  await page.click('#reportNext');await page.waitForSelector('#startView',{state:'hidden'});
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
