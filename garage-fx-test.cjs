const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
function observeGarage(){
 window.selectBike=i=>{
  choose(i);
  const m=models[selected];plume.draw(m);
  return [m.vents.length,plume.cloud.geometry.drawRange.count,m.vents.every(v=>v.point.z>.4&&v.axis.z>.6)]
 };
 window.readTail=()=>{
  const demo=buildDemo(b),m=models[selected],geometry=plume.cloud.geometry;
  const pos=geometry.attributes.position,attr=geometry.attributes.particle;
  const origin=m.vents[0].point.clone().applyMatrix4(m.frame.matrixWorld);
  // 同一批粒子在相同年齡比較，避免離出口最遠的一團恰好有不同的渦流方向。
  let clock=Math.ceil(garageFxTime)+.004;
  function snapshot(frame){
   testTime=frame/120;auditionOffset=0;
   clock+=geometry.drawRange.count*2/80;garageFxTime=clock;plume.draw(m);
   let reach=0,blue=0;
   for(let j=0;j<58;j++){
    reach=Math.max(reach,origin.distanceTo(V().fromBufferAttribute(pos,j)));
    blue=Math.max(blue,-attr.getZ(j))
   }
   return {reach,blue}
  }
  const idle=snapshot(-120),loaded=snapshot(demo.marks[3]-1),end=snapshot(demo.end-1);
  testTime=-1;
  return [idle,loaded,end]
 };
 window.inspectPlans=()=>[0,.149,.15,.449,.45,1].map(washPlan);
 window.soilBike=(dirt=.8)=>{coats[selected]=dirt;lastChoice=-1};
 window.garageState=()=>[washPass.value,coats[selected],plume.cloud.geometry.drawRange.count,plume.cloud.visible];
 // Enter the real bay without replaying the entire tutorial. Keep the selected bike's saved job.
 window.tourBay=()=>{
  beginWash(true);washFrame(80);
  const labels=[];
  for(const page of ['washFlow','washOil','washRust','washExit']){
   washBay.preview(page);washFrame(1);
   if(page!=='washExit')washBay.leave();
   $('washConfirm').onclick();
   for(const el of document.querySelectorAll('#carePoints button')){
    if(el.hidden||!el.disabled)throw Error('Unavailable or editable care sample');
    labels.push(el.innerText);el.onclick()
   }
   washFrame(5);
   if(!washBay.parked||washBay.spray.pressed||washAudio.playing||$('washProgress').value)throw Error('Tour changed wash progress')
  }
  washBay.leave();washFrame(160);
  if(washBay.active||washBay.guided)throw Error('Guide did not leave wash bay');
  return labels
 };
 window.washFrame=(n=40)=>{
  for(let i=0;i<n;i++)garageFxStep(.05,0);
  displayGarage(0);
  const m=models[selected],mask=washBay.mask.image.data;
  return {zoom:focusZoom,pan:studio.view.offsetX,bike:[...m.root.position.toArray(),...m.root.rotation.toArray().slice(0,3),gShadow.rotation.y],eye:studio.position.toArray(),
   layer:[0,1,2].map(c=>Array.from({length:4},(_,side)=>mask.slice(side*2880,(side+1)*2880).filter((v,i)=>i%4===c).reduce((a,b)=>a+b,0)/720)),
   step:$('washStep').innerText,pct:$('washProgress').value,gun:washBay.spray.gun,sound:washAudio.playing,fx:plume.cloud.geometry.drawRange.count}
 };
 // 短、長兩種預沖都只能在目前落點附近濺水。檢查四個面和收槍後的殘留。
 window.localRinse=()=>{
  let s,seen=0;
  const jet=rinseJet(new T.Group(),new T.Group(),()=>{},(x,y,z,size,alpha,kind)=>{
   if(kind===1.84)return; // 水柱本身
   if(!(alpha>=0&&alpha<=1&&hypot(x-s.depth,y-s.y,z-s.z)<=.181))throw Error('Distant shower');
   seen++
  });
  for(const m of models)for(let side=0;side<4;side++){
   const {path,drops}=rinseFace(m,side,36,20);
   for(const sec of [washSeconds(2,0),washSeconds(2,1)]){
    const before=seen;
    for(let i=0;i<=40;i++){
     s={passTime:i/40,passSeconds:sec*.848,drops,mud:.4,force:1};
     washTarget(path,s.passTime,s);jet.draw(s,1)
    }
    if(seen===before)return false;
    const tail=seen;s.passTime+=.17/s.passSeconds;jet.draw(s,1);
    if(seen!==tail)return false
   }
  }
  jet.stream.geometry.dispose();jet.stream.material.dispose();
  return true
 };
 window.checkRinse=()=>{
  const stream=garage.getObjectByName('Rinse stream'),s=washBay.spray;
  if(!stream.visible||s.gun!==2||garage.getObjectByName('Rack tool 2').visible)return false;
  const p=stream.geometry.attributes.position;
  const center=(i,axis)=>(p[axis](i*8)+p[axis](i*8+4))/2;
  return p.array.every(Number.isFinite)&&plume.cloud.geometry.drawRange.count<=680&&
   Math.abs(center(20,'getX')-s.depth)<.001&&Math.abs(center(20,'getY')-s.y)<.001&&
   Math.abs(center(20,'getZ')-s.z)<.001&&center(10,'getY')>(center(0,'getY')+s.y)/2+.01
 };
 // 檢查實際繪製的飛沫。風槍只從車面帶出少量水珠，沒有水槍的扇形水柱。
 window.checkDrying=()=>{
  const rack=garage.getObjectByName('Rack tool 3'),gun=garage.getObjectByName('Air pistol');
  const hose=garage.getObjectByName('Air hose'),g=plume.cloud.geometry;
  const sides=new Set(),wet=()=>washBay.mask.image.data.filter((v,i)=>i%4===0).reduce((s,v)=>s+v,0);
  let last=wet();
  for(let i=0;i<12;i++){
   const state=washFrame(i?22:0),spray=washBay.spray;
   if(spray.gun!==3||rack.visible||!gun.visible)throw Error('air tool placement');
   const water=wet();
   if(water>last)throw Error('rewet during drying');
   last=water;
   if(spray.passTime<.1||spray.passTime>.9)continue;
   sides.add(spray.angle);
   if(!hose.visible||!hose.geometry.attributes.position.array.every(Number.isFinite))throw Error('air line');
   if(state.fx<1||state.fx>38)throw Error('air burst size '+state.fx);
   for(let j=0;j<state.fx;j++){
    const p=g.attributes.position,kind=g.attributes.particle.getZ(j);
    if(!(p.getY(j)>.01&&p.getX(j)>0&&Math.abs(p.getZ(j))<1.4&&Math.abs(kind-1.66)<.001))
     throw Error('water stream or invalid drop')
   }
  }
  return sides.size
 };
 window.rackRestored=()=>garage.getObjectByName('Rack tool 3').visible&&!garage.getObjectByName('Air hose').visible;
 window.wallTool=()=>{
  const p=V(-2.6,1.33,-1.48).project(studio);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
 };
 window.checkDuration=()=>{
  for(let id=0;id<6;id++)for(const method of id===4?['oil','grease']:id===5?['wipe','dry']:[undefined]){
   let prev=0;
   for(const d of [0,.14,.15,.25,.45,.8,1]){
    const seconds=washSeconds(id,d,method);
    if(!(seconds>prev&&seconds<5))throw Error('timing '+id+' '+d);
    prev=seconds
   }
  }
  // 同一車款在相同的作業時間後，泥量愈高，實際完成比例愈低。
  return [.05,.26,.8,1].map(d=>{
   washBay.depart();soilBike(d);beginWash();washFrame();
   $('washConfirm').click();const pct=washFrame(60).pct;
   if(abs(pct-75/washSeconds(2,d))>.01)throw Error('rinse progress '+d+' '+pct);
   $('washExit').click();washFrame(85);
   return pct
  })
 };
 window.autoCare=()=>{
  selectBike(5);washBay.depart();soilBike(.1);beginWash();washFrame(85);
  for(let j=0;j<2;j++){$('washConfirm').click();washFrame(300)}
  const sides=[];
  $('washConfirm').click();
  for(let j=0;j<240;j++){
   garageFxStep(.05,0);
   const s=washBay.spray;
   if(s.pressed&&s.angle!==sides.at(-1))sides.push(s.angle)
  }
  if(washFrame(0).step!=='防鏽保養')throw Error('auto rotation stalled');
  $('washConfirm').click();
  if(washFrame(220).step!=='保養完成')throw Error('auto protection stalled');
  $('washExit').click();washFrame(100);
  selectBike(0);return sides
 };
 window.checkCare=()=>{
  const audit=[];
  for(let i=0;i<bikes.length;i++){
   selectBike(i);washBay.depart();coats[selected]=.05;
   beginWash();washFrame();
   for(let j=0;j<2;j++){$('washConfirm').click();washFrame(300)}
   washFrame();
   const labels=[];
   for(let j=0;j<2;j++){
    if($('carePoints').children.length!==3)throw Error('missing sites '+i);
    for(let id=0;id<3;id++){
     washFrame(30);
     const el=$('carePoints').children[id],rect=el.getBoundingClientRect();
     const at=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
     if(!at||!el.contains(at))throw Error('unreachable '+i+' '+el.innerText);
     labels.push(el.innerText);el.click();
     const mid=washFrame(16);
     if(!washBay.spray.pressed||washBay.spray.hit!==id||washBay.spray.angle!==(el.innerText.includes('前煞車')?0:PI))
      throw Error('wrong tool side '+i+' '+id);
     if(el.innerText.includes('輻條')&&(mid.sound||mid.fx!==0))throw Error('spoke should be dry');
     washFrame(41)
    }
   }
   if($('washStep').innerText!=='保養完成')throw Error('unfinished '+i);
   audit.push(labels);$('washExit').click();washFrame(85)
  }
  return audit
 };
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:800}});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,300))}});
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
   'thumbnails();choose(0);('+observeGarage.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  await page.waitForFunction(()=>window.garageState&&garageState()[3]);
  for(let i=18;i>=0;i--){
   const count=i===5?2:1;
   assert.deepEqual(await page.evaluate(i=>selectBike(i),i),[count,count*58,true],'bike '+i);
   const [idle,loaded,end]=await page.evaluate(()=>readTail());
   assert.equal(idle.blue>0,[2,11,13,15,16,18].includes(i),'smoke '+i);
   assert.ok(loaded.reach>idle.reach*1.5&&Math.abs(end.reach-idle.reach)<.01,'flow '+i+' '+JSON.stringify({idle,loaded,end}))
  }
  assert.ok(await page.evaluate(()=>localRinse()));
  const enterWash=async()=>{
   await page.click('#wash');
   await page.waitForFunction(()=>document.querySelector('#menu.washing:not([inert])'))
  };
  const frame=(n=100)=>page.evaluate(n=>washFrame(n),n);
  const keys=()=>page.locator('#washFlow button').allTextContents();
  const frozen=s=>assert.ok(s.bike.every(x=>x===0),'bike stays parked '+s.bike);
  const light=[2,3,4,5],heavy=[2,1,0,3,4,5];
  assert.deepEqual(await page.evaluate(()=>inspectPlans()),[light,light,heavy,heavy,heavy,heavy]);
  await page.evaluate(()=>soilBike());await enterWash();
  const initial=await frame();
  frozen(initial);assert.equal(initial.step,'預沖鬆泥');
  assert.equal((await keys()).length,6);
  assert.ok(await page.isHidden('#start'));assert.equal(await page.locator('#rewash').count(),0);
  assert.equal(await page.locator('#washFlow button:enabled').count(),1);
  const dragBox=await page.locator('#drag').boundingBox();
  const aim=[Math.round(dragBox.width*.68),Math.round(dragBox.height*.5)];
  await page.mouse.move(...aim);await page.mouse.wheel(0,-260);
  await page.waitForFunction(()=>washFrame(0).zoom>1);
  const close=await frame(15);frozen(close);
  assert.ok(close.zoom>initial.zoom*1.3&&close.pan>initial.pan+10);
  await page.click('#washFront');const front=await frame();
  assert.ok(front.zoom>close.zoom);
  await page.mouse.move(...aim);await page.mouse.wheel(0,1200);await page.mouse.wheel(0,1200);
  await page.waitForFunction(()=>washFrame(0).zoom<.91);
  await page.mouse.dblclick(...aim);await page.click('#washRight');
  const restored=await frame();
  assert.equal(restored.zoom,initial.zoom);assert.equal(restored.pan,initial.pan);
  const seen=[];
  for(const id of ['Front','Right','Rear','Left','Right']){
   await page.click('#wash'+id);
   const a=await frame(5),z=await frame();
   frozen(a);frozen(z);assert.notDeepEqual(a.eye,z.eye);
   seen.push(z.eye.map(x=>Math.round(x)).join())
  }
  assert.equal(new Set(seen).size,4);
  await page.mouse.click(...await page.evaluate(()=>wallTool()));
  await page.waitForFunction(()=>washFrame(0).sound,null,{timeout:6000});
  const partial=await frame(22);frozen(partial);
  assert.ok(await page.evaluate(()=>checkRinse()));
  assert.ok(partial.pct>0&&partial.pct<60&&partial.fx>0);
  await page.mouse.move(235,321);await page.mouse.down();await page.mouse.move(425,321);await page.mouse.up();
  const drag=await frame(6);frozen(drag);
  assert.notDeepEqual(drag.eye,partial.eye);assert.ok(drag.pct>partial.pct);
  await page.keyboard.press('b');assert.equal((await frame(1)).sound,false);
  await page.keyboard.press('b');
  await page.click('#washExit');await frame();
  const [pass,dirt]=await page.evaluate(()=>garageState());
  assert.ok(pass===-1&&dirt>0&&dirt<.8);
  await page.waitForSelector('#menu:not([inert])');
  const labels=await page.evaluate(()=>tourBay());
  assert.match(labels[0],/鏈條/);assert.match(labels[1],/輻條/);
  assert.equal((await page.evaluate(()=>garageState()))[1],dirt);
  await enterWash();const resume=await frame();
  assert.ok(resume.pct>=drag.pct&&!resume.sound);
  const next=['覆蓋泡沫','沖淨泡沫','吹乾水珠','上油潤滑'];
  for(let i=0;i<4;i++){
   await page.click(i%2?'#washFlow button:enabled':'#washConfirm');
   const flow=await frame(15);assert.equal(flow.gun,heavy[i]);assert.ok(flow.fx>0);
   assert.ok(await page.isDisabled('#washConfirm'));
   if(i===3)assert.equal(await page.evaluate(()=>checkDrying()),4);
   const s=await frame(370);
   if(i===3)assert.ok(await page.evaluate(()=>rackRestored()));
   frozen(s);assert.equal(s.step,next[i]);assert.equal(s.sound,false);
   assert.ok(s.layer[0].every(w=>w===(i===3?0:255)));
   assert.ok(s.layer[1].every(w=>w===(i===1?255:0)));
   assert.ok(s.layer[2].every(v=>v===(i>1?255:92)))
  }
  assert.equal(await page.innerText('#washDirt'),'髒污 0%');
  assert.equal((await frame()).pct,0,'care awaits explicit selection');
  await page.locator('#carePoints button').first().click();
  assert.ok((await frame(14)).fx>0);assert.ok(Math.abs((await frame(60)).pct-100/3)<.001);
  await page.keyboard.press('Escape');await frame();
  await enterWash();await frame();await frame();
  assert.equal(await page.locator('#careChoices').count(),0);
  assert.equal(await page.locator('#carePoints button:enabled').count(),2);
  await page.click('#washConfirm');assert.equal((await frame(130)).step,'防鏽保養');
  await page.click('#washConfirm');await frame(180)
  assert.equal((await frame()).step,'保養完成');
  await page.click('#washExit');await frame();
  await page.waitForSelector('#menu:not([inert])');
  await page.evaluate(()=>tourBay());
  await enterWash();assert.equal((await frame()).step,'保養完成');
  await page.click('#washExit');await frame();
  assert.deepEqual(await page.evaluate(()=>autoCare()),[Math.PI,0]);
  await page.emulateMedia({reducedMotion:'reduce'});
  // 普通泥量預沖較短，四面的清洗量須保持到高壓沖掉泡沫。
  await page.evaluate(()=>soilBike(.26));await enterWash();await frame();
  await page.click('#washConfirm');
  const pre=await frame(210);assert.equal(pre.step,'覆蓋泡沫');
  assert.ok(pre.layer[2].every(v=>v===61));
  await page.click('#washConfirm');const foam=await frame(255);
  assert.deepEqual(foam.layer[2],pre.layer[2]);assert.ok(foam.layer[1].every(v=>v===255));
  await page.click('#washConfirm');const rinse=await frame(290);
  assert.ok(rinse.layer[2].every(v=>v===255)&&rinse.layer[1].every(v=>v===0));
  await page.click('#washExit');await frame();
  const samples=await page.evaluate(()=>checkDuration());
  assert.ok(samples.every((v,i)=>!i||v<samples[i-1]));
  const points=await page.evaluate(()=>checkCare());
  for(const [width,height] of [[390,844],[844,390]]){
   await page.setViewportSize({width,height});
   assert.deepEqual(await page.evaluate(()=>checkCare()),points)
  }
  await page.setViewportSize({width:1366,height:800});
  assert.equal(points.length,19);
  points.forEach(([p,d,l,r,a,s],i)=>{
   assert.match(l,[3,4,5,14,17].includes(i)?/前煞車/:[0,2,10,13].includes(i)?/側柱/:/離合器/);
   assert.match(s,/後輪輻條/);
   assert.ok(![p,d,l,r,a,s].some(n=>n.includes('螺栓')));
   assert.match(d,i===5?/側柱/:i===8?/齒輪油/:/鏈條/);
   assert.match(a,i===5?/輻條/:/外鏈片/);
   if(i===2)assert.match(p,/轉向鎖/);
   if(i===14)assert.match(p,/黃油嘴/);
   if(i===1||i===11)assert.ok(p.includes('腳踏')&&r.includes('腳踏'))
  });
  await page.click('#cockpit');await enterWash();await frame();await page.keyboard.press('Escape');await frame();
  assert.equal((await page.evaluate(()=>garageState()))[0],-1);
  assert.deepEqual(errors,[]);
  console.log('Passed exhaust, fixed bike, camera orbit, wall rack, curved low-pressure stream, air pistol, droplet motion, automatic coverage, resume, automatic/manual care and 114 care targets with variable durations')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
