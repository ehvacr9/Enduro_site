const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const assert=require('node:assert/strict');

// 用音訊時鐘核對第一個有效樣本相對於車庫開放的時間。
function meter(){
 class Meter extends AudioWorkletProcessor{
  process(inputs){
   const x=inputs[0][0];
   if(x)for(let i=0;i<x.length;i++)if(Math.abs(x[i])>.001){
    this.port.postMessage((currentFrame+i)/sampleRate);
    return false
   }
   return true
  }
 }
 registerProcessor('garage-meter',Meter)
}
function observe(){
 const draw=displayGarage,send=sendEngine;
 window.garageProbe={
  shown:-1,ready:i=>!!models[i],built:()=>models.filter(Boolean).length,
  selected:()=>selected,order:bikes.map(b=>b.code),idle:bikes.map(b=>b.idle)
 };
 const probe=window.garageProbe;
 const setProgress=setLoading;
 probe.progress=[];
 setLoading=(n,title)=>{
  setProgress(n,title);
  if(!$('loader').hidden)probe.progress.push([n,probe.built(),$('menu').inert,$('introGuide').open,$('loadMeta').textContent,$('status').textContent])
 };
 const observer=new MutationObserver(()=>{
  if(!$('loader').hidden)return;
  probe.readyAt=performance.now();
  probe.loaded=probe.built();
  observer.disconnect()
 });
 observer.observe($('loader'),{attributes:true,attributeFilter:['hidden']});
 displayGarage=h=>{
  probe.firstDraw??=performance.now();
  draw(h);
  probe.shown=selected;probe.drawn=performance.now();
  probe.visible=models[selected].root.parent===garage&&models[selected].root.visible
 };
 sendEngine=m=>{
  if(m.s){
   probe.firstIdle??=garageReady&&$('loader').hidden&&!$('menu').inert;
   probe.motor=m.s.code;probe.rpm=m.rpm
  }
  send(m)
 }
}
const game=readFileSync('dist/game.js','utf8').replaceAll('\r\n','\n');
const code=game.replace('thumbnails();choose(0);','('+observe.toString()+')();thumbnails();choose(0);')
 .replace('garageReady=true;', 'window.garageProbe.clock=audio.currentTime;garageReady=true;');
const html=readFileSync('dist/index.html','utf8')
 .replace('master.connect(limit)','window.testBus=limit;master.connect(limit)')
 .replace('new Blob([source],','new Blob([source+'+JSON.stringify(';('+meter.toString()+')()')+'],')
 .replace("engineNode=new AudioWorkletNode(audio,'gh-engine'", `
   const meter=new AudioWorkletNode(audio,'garage-meter',{numberOfOutputs:0});
   meter.port.onmessage=e=>window.firstWave=e.data;
   window.testBus.connect(meter);
   engineNode=new AudioWorkletNode(audio,'gh-engine'`);
const server=createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 if(!/^\/(?:index\.html|game\.js|styles\.css|three\.min\.js|previews\/\d+\.webp)$/.test(name)){
  res.writeHead(404);res.end();return
 }
 res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp'})[name.split('.').pop()]);
 res.end(name==='/game.js'?code:name==='/index.html'?html:readFileSync('dist'+name))
});
async function sweep(paced){
 const p=window.garageProbe,frame=()=>new Promise(requestAnimationFrame),rows=[];
 const byId=id=>document.getElementById(id);
 const n=p.order.length;
 for(const button of ['next','prev']){
  for(let step=1;step<=n;step++){
   if(paced)await new Promise(resolve=>setTimeout(resolve,250));
   await frame();
   const i=(button==='next'?step:n-step)%n;
   const cached=p.ready(i),start=performance.now();
   byId(button).click();
   const input=performance.now()-start;
   let last=start,gap=0,frames=0;
   do{
    await frame();
    const now=performance.now();
    gap=Math.max(gap,now-last);last=now;frames++;
    if(now-start>8000)throw Error('Timed out at '+p.order[i])
   }while(p.shown!==i);
   if(!p.visible||p.selected()!==i||p.motor!==p.order[i]||p.rpm!==p.idle[i]||
      byId('list').children[i].getAttribute('aria-pressed')!=='true')throw Error('Inconsistent bike '+p.order[i]);
   rows.push({button,bike:p.order[i],cached,input,gap,frames,draw:p.drawn-start})
  }
 }
 return rows
}
function stats(rows){
 const s={count:rows.length};
 for(const metric of ['input','gap','draw']){
  const values=rows.map(r=>r[metric]).sort((a,b)=>a-b);
  s[metric]=[.5,.95,1].map(q=>+values[Math.ceil(values.length*q)-1].toFixed(1))
 }
 return s
}
async function test(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:730}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(65000);
  // 回訪玩家已填名稱，車庫開放前仍不可操作或播放怠速。
  await page.addInitScript(()=>localStorage.setItem('ghk/display-name','LocalQA'));
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
  await page.waitForFunction(()=>window.firstWave>0&&window.garageProbe?.shown===0);
  const first=await page.evaluate(()=>[garageProbe.motor,garageProbe.rpm,garageProbe.firstIdle,Math.round(1000*(window.firstWave-garageProbe.clock))]);
  console.log('First idle [bike, rpm, garage visible, audio ms since opening]',first);
  assert.deepEqual(first.slice(0,2),['CRF',1450]);
  await page.waitForFunction(()=>garageProbe.readyAt>0||!document.getElementById('retryLoad').hidden);
  const boot=await page.evaluate(()=>({
   ms:Math.round(garageProbe.readyAt),count:garageProbe.loaded,
   progress:garageProbe.progress,inert:document.getElementById('menu').inert,
   guide:document.getElementById('introGuide').open,status:document.getElementById('status').textContent
  }));
  assert.equal(boot.count,19,boot.status);
  assert.deepEqual(boot.progress.slice(0,19),Array.from({length:19},(_,i)=>[Math.round(47*(i+1)/19),i+1,true,false,'','正在準備車庫…']));
  assert.ok(boot.progress.slice(19).every(([n,count,inert,guide],j)=>
   count===19&&inert&&!guide&&n>=boot.progress[j+18][0]&&n<=100));
  for(const title of ['正在準備裝備…','正在準備水晶球…'])assert.ok(boot.progress.some(row=>row[5]===title));
  assert.equal(boot.progress.at(-1)[0],100);
  assert.ok(!boot.inert&&boot.guide);
  console.log('Garage ready in',boot.ms,'ms, all',boot.count,'models built before opening');
  await page.click('#introSkip');
  if(process.argv.includes('--burst')){
   await page.evaluate(()=>{
    const hit=id=>document.getElementById(id).click();
    for(let i=0;i<11;i++)hit('next');
    for(let i=0;i<5;i++)hit('prev');
    document.querySelectorAll('#list button')[17].click()
   });
   await page.waitForFunction(()=>garageProbe.shown===17);
   await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>garageProbe.shown===0);
   await page.waitForTimeout(500);
   assert.ok(await page.evaluate(()=>garageProbe.shown===0&&garageProbe.motor==='CRF'&&garageProbe.selected()===0));
   console.log('Rapid navigation and wraparound passed')
  }
  const rows=await page.evaluate(sweep,process.argv.includes('--paced'));
  assert.equal(rows.length,38);
  assert.ok(rows.every(r=>r.cached),'Every bike should be ready before the first switch');
  assert.equal(new Set(rows.map(r=>r.bike)).size,19);
  for(const button of ['next','prev']){
   const group=rows.filter(r=>r.button===button);
   console.log(button,'median/p95/max ms',JSON.stringify(stats(group)),'uncached',group.filter(r=>!r.cached).length);
   if(process.argv.includes('--detail'))console.table(group.map(r=>[r.bike,r.cached,...['input','gap','draw'].map(k=>Math.round(r[k])),r.frames]))
  }
  assert.deepEqual(errors,[]);
  assert.ok(first[2]&&first[3]>=0,'Idle must not play behind the loader')
 }finally{await browser.close()}
}
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{await test()}finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
