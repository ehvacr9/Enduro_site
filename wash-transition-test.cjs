// 執行 node build.mjs 後，用實際車模、門片與解碼過的音檔驗證過場。
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

function inspectPassage(){
 const events=[],play=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  if(!this.loop&&this.buffer){
   const d=this.buffer.duration;
   events.push([d<.25?'switch':d<.59?'kick':'starter',this.playbackRate.value])
  }
  return play.apply(this,args)
 };
 const send=sendEngine;
 sendEngine=data=>{
  if(data.parked)events.push(['park']);
  if(data.garageStart)events.push([data.layered?'fire':'fallback']);
  send(data)
 };
 window.bayReady=()=>!!engineNode&&audio?.state==='running'&&lastMotor===b.code;
 window.testPassage=(i,cancelAt=Infinity)=>{
  choose(i);events.length=0;$('wash').click();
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
  return {events:[...events],clearance:[nose,tail],opening,closing,depart}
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
  await page.waitForFunction(()=>window.bayReady&&bayReady());
  // 先走完一次自然時間的解碼、關門及開門，再以固定步距量測每台車。
  await page.click('#wash');await page.waitForSelector('#washConfirm:enabled');
  await page.click('#washExit');await page.waitForSelector('#start');
  const profiles=new Set();
  for(let i=0;i<16;i++){
   const {events}=await page.evaluate(i=>testPassage(i),i);
   const kick=[8,11,13].includes(i);
   const expected=['switch','park'];
   if(i!==8&&i!==11)expected.push('switch');
   expected.push(kick?'kick':'starter','fire');
   assert.deepEqual(events.map(([kind])=>kind),expected,'bike '+i);
   profiles.add(events.at(-2)[1])
  }
  assert.ok(profiles.size>=12);
  for(const cancel of [1,51,91,97,98,101,114,140]){
   const {events}=await page.evaluate(at=>testPassage(0,at),cancel);
   assert.deepEqual(events.map(([kind])=>kind),cancel<=97?[]:['switch','park','switch','starter','fire'])
  }
  assert.deepEqual(errors,[]);
  console.log('Verified shutter clearances, 16 switch sequences, 13 electric starters, 3 kickstarts and early returns')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
