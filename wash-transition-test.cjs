// 執行 node build.mjs 後，用實際車模、門片與解碼過的音檔驗證過場。
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

function inspectPassage(){
 const events=[],play=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
 const starters=new WeakMap();
 AudioBufferSourceNode.prototype.start=function(...args){
  if(!this.loop&&this.buffer){
   const d=this.buffer.duration;
   events.push([d<.25?'switch':d<.59?'kick':d<1?'starter':d<1.66?'up':'down',this.playbackRate.value]);
   if(events.at(-1)[0]==='starter')starters.set(this,{event:events.at(-1),at:args[0]})
  }
  return play.apply(this,args)
 };
 AudioBufferSourceNode.prototype.stop=function(...args){
  const cue=starters.get(this);
  if(cue&&args.length)cue.event[2]=Math.round(1000*(args[0]-cue.at));
  return stop.apply(this,args)
 };
 const send=sendEngine;
 const drive=[];
 sendEngine=data=>{
  if(data.selectFirst!==undefined){
   const m=models[selected];
   drive.push({first:data.selectFirst,rpm:data.rpm,throttle:data.throttle,load:data.load,z:m.root.position.z,
    parked:washBay.parked,closed:garage.getObjectByName('Wash exit shutter').visible})
  }
  if(data.parked)events.push(['park']);
  if(data.garageStart)events.push([data.layered?'fire':'fallback']);
  send(data)
 };
 window.bayReady=()=>!!engineNode&&audio?.state==='running'&&lastMotor===b.code;
 window.checkYard=(id,amount)=>{
  const original=wx;
  wx=climateFor(id,amount);
  beginWash();
  const inlet=garage.getObjectByName('Wash entrance yard'),outlet=garage.getObjectByName('Wash exit yard');
  const view=yard=>{
   const rain=yard.children.find(o=>o.isLineSegments);
   return {night:yard.getObjectByName('Street lights').visible,wet:yard.getObjectByName('Puddles').visible,
    asphalt:yard.getObjectByName('Asphalt').children[0].material.color.getHex(),
    rain:rain.visible?rain.geometry.drawRange.count:0}
  };
  if(!inlet.visible||outlet.visible)throw Error('wrong initial yard');
  const initial=view(inlet);
  for(let i=0;i<67;i++)garageFxStep(.05,0);
  if(inlet.visible||outlet.visible)throw Error('closed shutters still drawing outdoors');
  $('washExit').click();
  for(let i=0;i<40;i++)garageFxStep(.05,0);
  if(inlet.visible||!outlet.visible)throw Error('wrong departure yard');
  const final=view(outlet);
  for(let i=0;i<60&&washBay.active;i++)garageFxStep(.05,0);
  if(washBay.active)throw Error('failed to leave yard');
  wx=original;
  return [initial,final]
 };
 window.testPassage=(i,cancelAt=Infinity)=>{
  choose(i);events.length=drive.length=0;beginWash();
  const m=models[i],bounds=new T.Box3().setFromObject(m.root,true);
  const nose=bounds.min.z-m.root.position.z,tail=bounds.max.z-m.root.position.z;
  const door=name=>garage.getObjectByName('Wash '+name+' shutter');
  const inlet=door('entrance'),outlet=door('exit');
  const check=(ok,msg)=>{if(!ok)throw Error(b.code+' '+msg)};
  check(!inlet.visible&&outlet.visible&&!outlet.position.y,'initial doors');
  let prevIn=2.65,prevOut=0,closing=0,opening=0,leaving=false,depart=0,frame=0;
  const dt=1/60;
  while(washBay.active){
   if(frame++>560)throw Error('wash transition stuck');
   if(!leaving&&(frame>=cancelAt||!$('washConfirm').disabled)){
    if(!Number.isFinite(cancelAt)){
     check(washBay.parked&&!m.root.position.z,'park position');
     check(!inlet.position.y&&!outlet.position.y,'both shutters down')
    }
    $('washExit').click();leaving=true
   }
   garageFxStep(dt,0);
   check(!m.rider.torso.visible&&!m.rider.limbs.visible,'rider appeared at frame '+frame);
   check(m.root.visible&&m.root.parent===garage,'bike disappeared at frame '+frame);
   if(!washBay.active)break;
   const z=m.root.position.z,entry=inlet.position.y,exit=outlet.position.y;
   check(entry<=prevIn+.00001&&exit>=prevOut-.00001,'door reversed');
   if(inlet.visible)check(z+tail<2.82,'inlet touches tail '+(z+tail));
   if(outlet.visible)check(z+nose> -2.82,'outlet touches front '+(z+nose));
   if(inlet.visible&&entry>.001)closing++;
   if(outlet.visible&&exit>.001)opening++;
   if(leaving&&z<-.001){
    check(!outlet.visible&&!washBay.parked,'moved before clearance');
    depart++
   }
   prevIn=entry;prevOut=exit
  }
  if(!Number.isFinite(cancelAt)){
   check(closing>=45&&opening>=45&&depart>40,'missing intermediate frames');
   check(prevOut===2.65&&prevIn===0,'exit did not stay open');
  }
  const first=drive.filter(f=>f.first);
  check(first.length===1&&first[0].z===0&&first[0].rpm===b.idle,'select first once at rest');
  check(!drive.some(f=>f.parked||f.closed),'gear before clearance');
  check(drive.some(f=>!f.z&&f.throttle>.12&&f.rpm>b.idle+180),'missing throttle before clutch bite');
  check(drive.some(f=>f.z<-.4&&f.load>.26&&f.throttle>.06&&f.rpm>b.idle),'missing loaded first gear');
  check(drive.every(f=>f.rpm>=b.idle&&f.rpm<b.shiftAt&&f.throttle<.45),'excess throttle');
  check(!drive.at(-1).load&&!drive.at(-1).throttle&&drive.at(-1).rpm===b.idle,'did not roll off');
  check(!m.instruments.clutch&&!m.instruments.grips[1].tube.rotation.x&&!m.rider.torso.visible,'rider reset '+[m.instruments.clutch,m.instruments.grips[1].tube.rotation.x,m.rider.torso.visible]);
  const {spinMs,crank}=voiceFor(b).ignition;
  return {spinMs,leadMs:crank?.leadMs,events:[...events],clearance:[nose,tail],opening,closing,depart}
 }
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:700}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
   '('+inspectPassage.toString()+')();thumbnails();choose(0);');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.waitForFunction(()=>window.bayReady&&bayReady());
  // 先走完一次自然時間的解碼、關門及開門，再以固定步距量測每台車。
  await page.evaluate(()=>{
   window.bayFades=[];
   const shade=document.querySelector('#bayCurtain');
   function sample(){
    bayFades.push([document.querySelector('#menu').classList.contains('washing'),+getComputedStyle(shade).opacity]);
    if(!window.doneSampling)requestAnimationFrame(sample)
   }
   sample()
  });
  await page.click('#wash');await page.waitForSelector('#washConfirm:enabled');
  await page.click('#washExit');await page.waitForSelector('#start');
  await page.waitForFunction(()=>!document.querySelector('#menu').inert);
  const fades=await page.evaluate(()=>{window.doneSampling=true;return bayFades});
  const first=fades.findIndex(f=>f[0]),last=fades.findLastIndex(f=>f[0]);
  assert.ok(first>0&&last>first&&fades[first][1]>.96&&fades[last+1][1]>.96,'scene changed without cover');
  for(const interval of [fades.slice(0,first),fades.slice(first,last+1),fades.slice(last+1)]){
   assert.ok(interval.some(([,a])=>a>.02&&a<.98),'missing partial fade')
  }
  assert.equal(fades.at(-1)[1],0);
  const profiles=new Set();
  for(let i=0;i<19;i++){
   const {events,spinMs,leadMs}=await page.evaluate(i=>testPassage(i),i);
   const kick=[8,11,13].includes(i);
   const expected=['down','switch','park','up'];
   expected.push(kick?'kick':'starter','fire');
   assert.deepEqual(events.map(([kind])=>kind),expected,'bike '+i);
   if(!kick)assert.equal(events.at(-2)[2]+leadMs,spinMs,'starter ends at first ignition on bike '+i);
   profiles.add(events.at(-2)[1])
  }
  assert.ok(profiles.size>=12);
  for(const cancel of [1,51,91,97,98,101,114,140]){
   const {events}=await page.evaluate(at=>testPassage(0,at),cancel);
   assert.deepEqual(events.map(([kind])=>kind),cancel<=97?['down','up']:['down','switch','park','up','starter','fire'])
  }
  const views=[];
  for(const [id,rain] of [[0,0],[1,.2],[1,1],[2,0],[3,0],[3,.65],[0,0]]){
   const [entry,exit]=await page.evaluate(pair=>checkYard(...pair),[id,rain]);
   assert.deepEqual(entry,exit);
   assert.equal(entry.night,id===3);assert.equal(entry.wet,!!rain||id===2);
   assert.equal(entry.rain>0,rain>0);
   views.push(entry)
  }
  assert.ok(views[1].rain<views[2].rain);
  assert.equal(new Set(views.map(w=>w.asphalt)).size,6);
  assert.deepEqual(views.at(-1),views[0]);
  assert.deepEqual(errors,[]);
  console.log('Verified bike-only transitions on every frame, 6 weather settings, opening and closing sounds, shutter clearances, 19 first-gear launches, clutch bite, roll-off, 16 electric starters, 3 kickstarts and early returns')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
