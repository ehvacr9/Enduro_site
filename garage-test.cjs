const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');

// Run inside the bundled game so production code needs no test-only globals.
function garageChecks(){
 window.clicks=[];
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  const id=[...signalSamples].find(([,buffer])=>buffer===this.buffer)?.[0];
  if(id){
   const kind=id.split('/')[1];
   const data=this.buffer.getChannelData(0);
   const event={kind,running:this.context.state==='running',dir:models[selected].tail.active,peak:Math.max(...data),ended:false};
   this.addEventListener('ended',()=>event.ended=true);
   clicks.push(event)
  }
  return start.apply(this,args)
 };
 window.previewState=()=>({
  cockpit:[inspectZoom,benchView.fov,...benchView.position.toArray(),...benchView.quaternion.toArray()],
  dir:models[selected].tail.active,clicks:clicks.length,
  selected,time:tour?.time,horn:!!hornDemo,part:tour?.steps[tour.index].part,
  angle:models[selected].pedals.arms[0].theta,preview:testTime,seat:cockpitView,
  view:[azimuth,studioElevation,focusZoom,...studio.position.toArray()],
  gear:testTime<0?0:buildDemo(b).tape[(Math.floor(testTime*120)+auditionOffset)*6+5]
 });
 window.checkFleet=()=>{
  const check=(ok,what)=>{if(!ok)throw Error(b.name+' '+what)};
  const draw=renderer.render,soundOff=muted;muted=true;
  const checkView=()=>{
   const {view}=previewState();
   displayGarage(0);
   check(previewState().view.every((v,i)=>v===view[i]),'unexpected camera change');
   check(gShadow.visible&&models[selected].frame.visible&&models[selected].back.visible,'full model')
  };
  // Sample precise poses without submitting hundreds of redundant GPU frames.
  renderer.render=()=>{};
  try{
   for(let i=0;i<bikes.length;i++){
    choose(i);azimuth=.41;studioElevation=.34;focusZoom=1.24;displayGarage(0);
    const m=models[i],arm=m.pedals.arms[0],rest=arm.point.y,demo=buildDemo(b);
    const {upper,lower}=m.guards;
    check(!!upper===!['390','XG'].includes(b.code)&&!!lower===['390','XG','GS'].includes(b.code),'fender layout');
    if(lower)check(lower.parent===m.front,'unsprung fender');
    if(upper)check(upper.parent.parent===(b.code==='GS'?m.carrier:m.steer),'fender carrier');
    // Check all shell vertices near the tread in front-axle coordinates.
    for(const cf of [-b.frontAxis.droop,0,b.frontAxis.limit])for(const turn of [-.55,0,.55]){
     pose(m,0,0,0,cf,0,turn,0);m.root.updateMatrixWorld(true);
     for(const f of [upper,lower])if(f){
      const mat=new T.Matrix4().copy(m.front.matrixWorld).invert().multiply(f.matrixWorld);
      const a=f.geometry.attributes.position,v=V();
      let gap=Infinity;
      for(let k=0;k<a.count;k++){
       v.fromBufferAttribute(a,k).applyMatrix4(mat);
       if(abs(v.x)<.04)gap=min(gap,hypot(v.y,v.z)-m.frontR)
      }
      check(Number.isFinite(gap)&&gap>.008,'tire clearance '+gap)
     }
    }
    pose(m,0,0,0,0,0,0,0);
    if(i>=16){
     const tower=b.code==='RALLY';
     check(m.optics.shell.parent===(tower?m.frame:m.steer),'headlight mount');
     check(m.instruments.deck.parent===(tower?m.optics.shell:m.barSet),'instrument mount');
     pose(m,0,0,0,0,0,.42,0);m.root.updateMatrixWorld(true);
     m.root.traverse(o=>{
      check(o.matrixWorld.elements.every(Number.isFinite),'pose '+o.name);
      if(o.geometry)check(o.geometry.attributes.position.array.every(Number.isFinite),'mesh '+o.name)
     });
     pose(m,0,0,0,0,0,0,0);
     specSheet();
     check(!/undefined|NaN|null/.test($('bikeReport').textContent),'incomplete report');
     hideBox()
    }
    const spec=suspensionSpecs[b.code],report=mountPanel(i);
    check(m.fork.kind===spec.kind&&!!m.rear.tele===(b.code==='GS'),'front suspension layout');
    check(!!m.rear.link===!['EXC','GS','390','DT125'].includes(b.code),'rear linkage');
    check([spec.front,spec.rear,spec.frontBasis,spec.rearBasis,'前避震　'+b.fTravel+' mm','後避震　'+b.rTravel+' mm'].every(s=>report.includes(s)),'suspension report');
    check(spec.refs.every(([label,url])=>report.includes(label)&&report.includes(url.replaceAll('&','&amp;'))),'source links');
    check(report.includes('模型管徑')===!!spec.tubeEstimated,'estimated diameter');
    const tune=suspensionTuning[b.code];
    check(report.includes(tune.settings)&&report.includes(tune.feel),'damping report');
    check([...tune.refs,...tune.videos].every(([,url])=>report.includes(url.replaceAll('&','&amp;'))),'damping sources');
    for(const front of [true,false]){
     const sample=t=>demoCompression(b,front,t/suspensionDuration);
     check(sample(0)===0&&sample(2.6)===0&&sample(5.2)===0,'repeatable rest');
     check(sample(.8)>.01&&sample(3.4)===0&&sample(3.8)>.01,'slow and fast presses');
     const peak=sample(1.3);
     check(peak>sample(1.85)&&sample(1.3)===peak,'rebound and replay')
    }
    for(let k=2;k<demo.coast;k++){
     const marker=demo.marks[k],dir=k===2?-1:1;
     animateShifter(m,demo,marker);checkView();
     check((arm.point.y-rest)*dir>.018,'lever direction at '+k);
     check(m.pedals.arms[1].theta===0,'brake moved');
     animateShifter(m,demo,marker+30);
     check(arm.point.y===rest,'lever return')
    }
    startTour('suspension');
    const advance=()=>advanceTour(tour.steps[tour.index].duration-tour.time+.01);
    displayGarage(0);
    const checkRest=()=>check(m.frame.position.y===0&&m.frame.rotation.x===0,'neutral transition');
    checkRest();
    const z=m.front.position.z;
    advanceTour(1.3);checkView();
    check(Math.abs(m.front.position.z-z)>.005,'fork travel');
    check(m.frame.rotation.x<0&&tour.button.title.includes(spec.front),'front motion');
    advance();checkRest();check(tour.button.textContent==='後避震','rear stage');
    const length=m.rear.spring.length;
    advanceTour(1.3);checkView();
    check(length-m.rear.spring.length>.002,'shock compression');
    check(m.frame.rotation.x>0&&tour.button.title.includes(spec.rear),'rear motion');
    advance();checkRest();check(!tour&&tourButtons.suspension.getAttribute('aria-pressed')==='false','suspension end');
    check(m.frame.position.y===0&&m.frame.rotation.x===0,'rest pose');
    startTour('lights');
    const count=[1,11].includes(i)?1:i===8?3:5;
    const controls=signalPanel(b);
    check(!!signalSpecs[b.code]===(count===5),'profile equipment');
    if(count===5){
     const spec=signalSpecs[b.code];
     check(controls.includes(spec.operation)&&controls.includes(signalVoices[spec.sound].note),'switch guide');
     check([...spec.refs,...spec.videos].every(([,url])=>controls.includes(url.replaceAll('&','&amp;'))),'signal links')
    }
    check(tour.steps.length===count&&!!m.instruments.turn===(count===5),'equipment');
    for(let k=0;k<count;k++){
     checkView();
     check(tour.button.textContent===['大燈','尾燈','煞車燈','左方向燈','右方向燈'][k],'lamp order');
     if(k===0){
      check(!m.headGlare.visible,'head off');
      advanceTour(.6);check(m.headGlare.visible&&(!m.auxLamp||m.auxLamp.visible),'head on');
      check(m.optics.lens.color.getHex()===beamFor(b.code).lens&&!!m.auxLamp===(equipment[b.code].type==='aux'),'headlamp type');
      check(aftPanel(i).includes(equipment[b.code].light)&&hornControls(b.code).includes(equipment[b.code].horn),'equipment notes')
     }else if(k<3){
      check(!m.headGlare.visible&&m.tail.level===k-1,'lamp before');
      advanceTour(.6);check(m.tail.level===k,'rear intensity')
     }else{
      const sign=k===3?-1:1;
      check(m.tail.level===1&&m.tail.active===sign,'blinker direction');
      check(m.tail.housings.filter(o=>o.glow.visible&&o.s===sign).length===2,'paired signals');
      const {turn,horn,tex}=m.instruments;
      const version=tex.version;
      const {spec,slider}=turn;
      const travel=(spec.tilt||spec.stroke*.001)*sign;
      const displacement=()=>spec.tilt?slider.rotation.y:slider.position.x;
      check(Math.abs(slider.position.y-spec.y*.001)<1e-6,'mount height');
      check((slider.position.y<horn.cap.position.y)===['CRF','150','EXC','EC300','TE300','RALLY','SE300'].includes(b.code),'switch order');
      check(advanceTour(.17)&&Math.abs(displacement()-travel)<1e-6,'switch direction');
      check(tex.version===version,'switch alone should not redraw meter');
      const target=switchContact(turn);
      check(target.distanceTo(horn.base.position)<horn.a+horn.b,'thumb reach');
      poseThumb(horn,target,turn.reach,0);
      const tip=V(0,horn.b,0).applyQuaternion(horn.tip.quaternion).add(horn.tip.position);
      check(tip.distanceTo(target)<1e-6,'contact at full stroke');
      horn.phase=null;poseHorn(horn,0);
      advanceTour(.23);check(!m.tail.active&&tex.version>version,'blink off');
      const held=spec.latched?travel:0;
      check(Math.abs(displacement()-held)<1e-6,'switch rest');
      advanceTour(.35);check(m.tail.active===sign&&Math.abs(displacement()-held)<1e-6,'blink without repeated switch');
      advanceTour(signalCancelTime(spec)+.17-tour.time);
      check(!m.tail.active&&displacement()===0,'cancel to centre');
      check((slider.position.z<turn.restZ)===!spec.latched,'push vs slide cancel')
     }
     advance()
    }
    check(!tour&&tourButtons.lights.getAttribute('aria-pressed')==='false','lights end');
    startTour('lights');advanceTour(.6);stopTour();
    check(!m.headGlare.visible&&!m.auxLamp?.visible&&!m.tailGlare.visible&&!m.tail.active&&!tour,'exit')
   }
   choose(0);return bikes.length
  }finally{renderer.render=draw;muted=soundOff;lastChoice=-1}
 }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1120,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const code=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
   'thumbnails();choose(0);('+garageChecks.toString()+')();');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:code}));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#introSkip');
  const state=()=>page.evaluate(()=>previewState());
  const wait=part=>page.waitForFunction(p=>previewState().part===p,part);
  assert.equal(await page.evaluate(()=>checkFleet()),19);
  const buttons=await page.locator('#soundTools .playback').evaluateAll(buttons=>buttons.map(btn=>[
   btn.textContent,getComputedStyle(btn).color,getComputedStyle(btn.querySelector('.icon-play')).color
  ]));
  assert.deepEqual(buttons,['看避震','看燈號','聽喇叭','聽聲浪'].map(label=>[label,'rgb(255, 255, 255)','rgb(255, 153, 95)']));
  await page.click('#hornListen');
  assert.ok(await page.isVisible('#hornListen .icon-stop'));
  await page.click('#hornListen');
  assert.equal((await state()).horn,false);
  await page.click('#hornListen');await page.waitForSelector('#hornListen .icon-play');
  await page.click('#hornListen');await page.keyboard.press('Escape');
  assert.equal((await state()).horn,false);
  console.log('19 bikes passed shifter, suspension, light sequence and reset checks');
  await page.mouse.move(315,280);await page.mouse.wheel(0,-180);
  await page.waitForFunction(()=>previewState().view[2]>1);
  const original=(await state()).view;
  await page.click('#suspensionOpen');await wait('fork');
  assert.deepEqual((await state()).view,original);
  assert.ok(await page.isVisible('#suspensionOpen .icon-stop'));
  await page.click('#suspensionOpen');
  assert.equal((await state()).part,undefined);
  assert.ok(await page.isVisible('#suspensionOpen .icon-play'));
  await page.click('#suspensionOpen');await wait('shock');
  assert.deepEqual((await state()).view,original);
  await page.keyboard.press('Escape');assert.deepEqual((await state()).view,original);
  await page.click('#lightsOpen');
  await wait('head');
  await page.mouse.move(300,270);await page.mouse.down();
  await page.mouse.move(440,300,{steps:6});await page.mouse.up();
  await page.mouse.wheel(0,100);
  await page.waitForFunction(z=>previewState().view[2]<z,original[2]);
  const turned=(await state()).view;
  assert.notEqual(turned[0],original[0]);assert.notEqual(turned[1],original[1]);
  for(const part of ['tail','brake','left','right']){
   await wait(part);
   assert.deepEqual((await state()).view.slice(0,3),turned.slice(0,3));
   assert.ok(await page.isHidden('#spin span'))
  }
  await page.waitForSelector('#lightsOpen .icon-play');
  assert.equal((await state()).part,undefined);
  await page.waitForFunction(()=>clicks.length>=16&&clicks.every(x=>x.ended));
  const events=await page.evaluate(()=>clicks);
  const side=['select','on','off','on','off','on','cancel','off'];
  assert.deepEqual(events.map(x=>x.kind),side.concat(side));
  assert.deepEqual(events.map(x=>x.dir),[-1,-1,0,-1,0,-1,0,0,1,1,0,1,0,1,0,0]);
  assert.ok(events.every(x=>x.peak>.1&&x.peak<1&&x.running));
  await page.click('#lightsOpen');await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>previewState().selected===1);
  assert.equal(await page.textContent('#lightsOpen'),'大燈');
  await page.click('#lightsOpen');await page.keyboard.press('ArrowLeft');
  await page.click('#cockpit');
  await page.mouse.move(300,270);await page.mouse.wheel(0,-165);
  await page.waitForFunction(()=>previewState().cockpit[0]>1);
  const seat=(await state()).cockpit;
  async function checkSeat(){
   const snap=await state();
   assert.ok(snap.seat);
   assert.deepEqual(snap.cockpit,seat)
  }
  await page.click('#hornListen');await checkSeat();
  assert.equal((await state()).horn,true);
  await page.click('#suspensionOpen');await wait('fork');await checkSeat();
  assert.equal((await state()).horn,false);
  await page.waitForFunction(()=>previewState().time>.5);await checkSeat();
  await page.click('#lightsOpen');await wait('head');await checkSeat();
  await wait('left');await checkSeat();
  await page.click('#lightsOpen');
  const frozen=await state();
  assert.equal(frozen.part,undefined);assert.equal(frozen.dir,0);
  await page.keyboard.press('v');assert.ok(!(await state()).seat);
  await page.waitForTimeout(440);
  await page.keyboard.press('v');await checkSeat();
  assert.deepEqual(await state(),frozen);
  await page.keyboard.press('b');await page.click('#lightsOpen');
  await wait('right');await checkSeat();
  assert.equal((await state()).clicks,frozen.clicks);
  await page.click('#lightsOpen');await checkSeat();
  assert.equal((await state()).dir,0);
  await page.keyboard.press('b');await page.click('#cockpit');
  await page.click('#audition');
  assert.ok(await page.isVisible('#audition .icon-stop'));
  const audioView=(await state()).view;
  for(const gear of [1,2,3,4,5,6]){
   await page.waitForFunction(g=>previewState().gear===g,gear);
   assert.deepEqual((await state()).view,audioView);
   assert.ok(await page.isHidden('#spin'));
  }
  await page.waitForFunction(()=>previewState().preview<0);
  assert.equal((await state()).angle,0);
  await page.click('#dynoButton');await page.click('#signalDetail > summary');
  assert.match(await page.innerText('#signalDetail'),/38301-KYJ-641/);
  await page.click('#reportNext');assert.match(await page.innerText('#signalDetail'),/未裝方向燈/);
  await page.click('#reportPrev');await page.click('#signalDetail > summary');
  await page.click('#mountDetail > summary');
  assert.ok(await page.isVisible('.suspensionPair'));
  assert.match(await page.innerText('.suspensionPair'),/Showa Pro-Link/);
  await page.click('#dampingDetail summary');
  assert.ok(await page.isVisible('#dampingDetail table'));
  assert.match(await page.innerText('#dampingDetail'),/單側一支/);
  await page.click('#reportNext');
  assert.ok(await page.isVisible('#dampingDetail table'));
  assert.match(await page.innerText('#dampingDetail'),/Keefer/);
  assert.match(await page.innerText('.suspensionPair'),/KYB SSS/);
  await page.click('#reportPrev');await page.click('#mountDetail > summary');
  await page.click('#listen3');
  await page.waitForFunction(()=>previewState().gear===2);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>previewState().selected===1&&previewState().gear===2);
  await page.keyboard.press('Escape');
  assert.equal((await state()).preview,-1);
  await page.click('#cockpit');await page.click('#audition');
  assert.equal((await state()).seat,true);
  await page.click('#cockpit');assert.ok(await page.isHidden('#spin span'));
  await page.keyboard.press('b');assert.equal((await state()).preview,-1);
  await page.click('#audition');await page.click('#lightsOpen');
  assert.equal((await state()).preview,-1);
  await page.click('#lightsOpen');
  for(const [width,height] of [[1920,1080],[1800,950],[1601,900],[1600,900],[1440,900],[1366,768],[1240,720],[1235,720],[1153,720],[1152,720],[1024,720],[944,700],[820,620],[740,400],[670,390],[540,820],[431,844],[430,844],[390,844],[375,667],[320,650]]){
   await page.setViewportSize({width,height});
   const layout=()=>page.evaluate(()=>{
    const wash=document.querySelector('#wash'),label=wash.querySelector('span');
    if(!label.offsetWidth||label.innerText!=='去洗車'||parseFloat(getComputedStyle(label).fontSize)<16)return 'wash label';
    const aligned=document.querySelector(innerWidth>1152?'#cockpit':'#routeSelect');
    const box=wash.getBoundingClientRect(),row=aligned.getBoundingClientRect();
    if(Math.abs(box.y-row.y)>1||Math.abs(box.height-row.height)>1)return 'wash alignment';
    for(const button of document.querySelectorAll('#kitOpen,#wash,#soundTools button')){
     if(parseFloat(getComputedStyle(button).fontSize)<(innerWidth>=1240?17:innerWidth>=800?16:14))return button.id+' label too small';
     if(button.scrollWidth>button.clientWidth+1||button.scrollHeight>button.clientHeight+1)return button.id+' clipped'
    }
    // 取樣不一定正好遇到五位數轉速或方向燈，在同一幀用最長標籤量測後還原。
    for(const [selector,text] of [['#listenSpeed','12345'],['#lightsOpen span','左方向燈']]){
     const target=document.querySelector(selector);
     if(!target)continue;
     const control=target.closest('button'),old=target.textContent;
     target.textContent=text;
     const clipped=control.scrollWidth>control.clientWidth+1;
     target.textContent=old;
     if(clipped)return text+' clipped'
    }
    const bar=document.querySelector('#garageBar').getBoundingClientRect();
    if(document.querySelector('#audition').getBoundingClientRect().right>bar.right+1)return 'toolbar overflow';
    const hint=document.querySelector('#spin');
    const expected=innerWidth>1600&&!document.querySelector('#listenRPM,#hornListen[aria-pressed=true]')&&!document.querySelector('#menu.inSeat');
    if(!!hint.offsetWidth!==expected||expected&&!hint.innerText.includes('左右旋轉　上下俯仰　滾輪縮放'))return 'hint visibility';
    const rects=[...document.querySelectorAll('#garageBar button,#spin,#spec')]
     .filter(el=>el.offsetWidth).map(el=>[el.id,el.getBoundingClientRect()]);
    for(const [key,r] of rects){
     if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)return key+' out of bounds';
     for(const [id,b] of rects)if(key!==id&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)return key+' overlaps '+id
    }
    return 'ok'
   });
   assert.equal(await layout(),'ok','garage '+width);
   await page.click('#hornListen');
   assert.equal(await layout(),'ok','horn '+width);
   await page.click('#audition');await page.waitForSelector('#listenRPM');
   assert.equal(await layout(),'ok','audio '+width);
   await page.click('#suspensionOpen');
   assert.equal(await layout(),'ok','suspension '+width);
   await page.click('#lightsOpen');
   assert.equal(await layout(),'ok','lights '+width);
   await page.click('#lightsOpen')
  }
  assert.deepEqual(errors,[]);
  console.log('Passed live playback, stop, vehicle switching, cockpit, mute and layout checks')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
