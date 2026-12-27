const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(200000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const script=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
   const recordedSend=sendEngine;
   window.lessonStarts=[];
   sendEngine=data=>{
    if(mode==='ride'&&data.coldStart!==undefined)lessonStarts.push([data.coldStart,data.layered]);
    recordedSend(data)
   };
   window.flying=()=>[mode,check,flight.yaw,flight.pitch,...airCam.position.toArray()];
   window.driftProbe=()=>{
    const before=flying();
    document.dispatchEvent(new MouseEvent('mousemove',{movementX:1334,movementY:-850}));
    flyFrame(.08,performance.now());
    return JSON.stringify(before)===JSON.stringify(flying())
   };
   window.roadAudit=()=>{
    let clearance=Infinity,slope=0,gap=0;
    const nodes=plan.nodes;
    for(let [i,q] of nodes.entries()){
     if(i){
      const a=nodes[i-1];
      slope=max(slope,abs(getHeight(q.x,q.z)-getHeight(a.x,a.z))/max(.01,hypot(q.x-a.x,q.z-a.z)))
     }
     gap=max(gap,nearest(q.x,q.z).dist);
     for(const t of nearby(forestGrid,q.x,q.z)){
      const dx=q.x-t.x,dz=q.z-t.z;
      const k=clamp((dx*t.dx+dz*t.dz)/max(.001,t.dx*t.dx+t.dz*t.dz));
      clearance=min(clearance,hypot(dx-k*t.dx,dz-k*t.dz)-t.r)
     }
    }
    // 雙黃線為零，南向外側車道在 3.23 到 6.33 公尺間。順向進出兩個缺口。
    const u=tracks[33].pins;
    let laneMin=Infinity,laneMax=-Infinity;
    for(let s=u[13]+16;s<u[17]-16;s+=.5){
     const q=at(s),d=dinghu.lateral(q.x,q.z);
     laneMin=min(laneMin,d);laneMax=max(laneMax,d)
    }
    for(let t=12;t<dinghu.length-9;t+=4)for(const d of [-7.4,-4.8,-1.6,1.6,4.8,7.4]){
     const [x,z]=dinghu.point(d,t),q=nearest(x,z);
     if(surfaceAt(q.s,q.d,q.dist,x,z)!==0||abs(getHeight(x,z)-getHeight(...dinghu.point(0,t)))>.08)
      throw Error('幹道橫斷面中斷 '+t+' / '+d)
    }
    return {slope,clearance,gap,length:plan.len,stages:plan.targets.length,laneMin,laneMax,
     wall:width(u[2]),street:width(u[11]),alley:width(u[18])}
   };
   window.garageBikeReady=()=>{
    const m=models[selected];return mode==='garage'&&m.root.parent===garage&&m.root.visible&&m.root.position.length()<.001&&previewW>0&&previewH>0&&
     m.frame.localToWorld(V()).project(studio).toArray().every(x=>Number.isFinite(x)&&abs(x)<=1)
   };
   // Sample the actual projection and wheel motion before the completion dialog covers the canvas.
   window.finishFrames=[];
   const setFov=rideFov;
   rideFov=(base,tolerance)=>{
    setFov(base,tolerance);
    if(p.finishShot)finishFrames.push({
     age:p.finishShot.age,clock:p.finishShot.clock,fov:camera.fov-base,
     projection:camera.projectionMatrix.elements[5],base,spin:model.fw.rotation.x,
     view:firstView,radius:rideLook.radius,hidden:$('modal').hidden,locked:$('hud').inert
    })
   };
   window.finishInBackground=()=>{last=performance.now()-1000;backgroundRide()};
   window.finalApproach=()=>{
    check=plan.targets.length-1;
    const q=along(plan.len-5.5);
    resetState(q.s);p.heading=q.heading;p.v=4;started=true;accum=0;
    finishFrames.length=0;
    advanceRide(.125,performance.now());
    // Finish input must not open the map, switch to flight or start a rescue.
    if(p.finishShot)for(const code of ['KeyR','KeyM','KeyF','KeyV']){
     window.dispatchEvent(new KeyboardEvent('keydown',{code}))
    }
    return [mode,check,!!p.finishShot,!!p.recovery,firstView]
   };
   // 記錄每個節拍當下的車況。GO 後第一幀才允許物理與按鍵生效。
   const drawBeat=showBeat;
   window.lessonBeats=[];
   window.lessonPose=(moving=false)=>{
    if(moving){
     started=true;
     Object.assign(p,{v:4,vx:4*sin(p.heading),vz:-4*cos(p.heading),gear:1,neutral:false,
      ignitionPending:false,stalled:false,clutch:1,rpm:b.idle})
    }
    return [p.x,p.z,p.heading,p.v,p.rpm,p.gear,p.neutral,p.ignitionPending,check,firstView]
   };
   showBeat=number=>{
    drawBeat(number);
    if(resumingLesson)window.lessonBeats.push({
     number,at:performance.now(),pose:window.lessonPose(),locked:$('hud').inert,
     hint:$('startHint').textContent,held:!!keys.Space,tapped:!!keys.ArrowRight
    })
   };
   window.promptAudit=()=>{
    const shown=[];
    for(check=0;check<plan.targets.length;check++){
     record.briefed=-1;
     orientationGuide.briefing();
     if($('introGuide').open){
      shown.push(check+1);$('introGuide').close();resumeFromPause(false)
     }
    }
    check=record.briefed=0;navHUD();
    return shown
   };
   window.retryAudit=()=>{
    const reentries=[];
    for(let i=0;i<plan.targets.length;i++){
     retryLesson(i);
     const m=plan.targets[i-1]?.metres||0;
     if(check!==i||!$('introGuide').open||abs(p.nav.metres-m)>1.5||p.nav.dist>1||abs(delta(p.heading-p.nav.heading))>.2||
       p.ignitionPending!==(i===0)||p.neutral!==(i===0)||i>0&&!(p.v>0&&p.v<b.road[p.gear-1]))throw Error('Bad retry pose at '+i);
     reentries.push([i,p.gear,round(p.v*3.6)]);
     $('introGuide').close();mode='ride';passPracticePoint();
     if(p.finishShot)endFinishShot();
     if(mode!=='pause'||!record.practice.upshift||!record.practice.downshift||check!==12)throw Error('Lost completed skill after retry '+i)
    }
    return reentries
   };
   window.passPracticePoint=()=>{
    const cp=plan.targets[check];
    p.nav.metres=cp.metres;p.nav.dist=0;p.heading=cp.heading;
    lessonStep(cp,0)
   };
   window.practiceState=()=>[mode,check,!!plan.lesson,!!p.pilot,elapsed,!!record.ticket,!!record.trace,p.gear,p.neutral,p.walk.speed,p.ignitionPending,p.stalled,p.rpm];
   window.aidCheck=()=>{
    const results={};
    const startAt=(i,m)=>{
     check=i;clearKeys();started=true;
     const q=along(m);resetState(q.s);p.heading=q.heading;p.neutral=false;
     return q
    };
    const wait=seconds=>{for(let i=0;i<seconds/step;i++)lessonAssist(step)};
    const message=()=>{lessonHUD();return $('coach').classList.contains('caution')?$('lessonText').textContent:''};
    const q=startAt(0,40);
    p.v=3;results.straight=lessonHint();p.v=0;
    wait(2);results.idle=message();
    keys.ArrowUp=keys.Space=true;wait(2);results.clutch=message();
    keys.Space=false;p.clutch=.5;updateClutch();wait(2);results.partial=message();
    p.clutch=0;updateClutch();wait(.8);results.short=message();
    wait(.6);results.stuck=message();
    p.stalled=true;results.stall=lessonHint();
    keys.ArrowUp=false;p.x+=2;wait(.1);results.clear=message();
    startAt(0,40);
    p.heading=delta(q.heading+PI);wait(.5);results.wrong=message();
    p.heading=q.heading;wait(.1);results.aligned=message();
    const cp=plan.targets;
    const road=startAt(5,(cp[4].metres+cp[5].metres)/2);
    [p.x,p.z]=offset(road,-8);p.nav=closestRoute(p.x,p.z);
    results.dinghu=dinghuMargin(p.x,p.z).dist;
    wait(.6);results.off=message();
    lessonObstacle('車輛卡住');results.both=message();
    p.walk.active=true;results.offWalking=message();p.walk.active=false;
    rescue();results.recover=lessonHint();
    // 北側空曠路肩，車頭抵住空氣牆，後輪仍在可退行的鋪面。
    const s=span(33,.4),a=at(s);
    // 熄火時優先提示重新發動。另測引擎運轉、拉離合蹬退的路障提示。
    check=cp.findIndex(q=>q.s>=s);clearKeys();resetState(s);p.neutral=false;
    [p.x,p.z]=offset(a,-width(s)-.85);p.heading=atan2(p.x-a.x,a.z-p.z);
    confineRide(step);contactRide(0,true);results.wall=message();
    const x=p.x,z=p.z;
    keys.ArrowDown=keys.Space=true;
    for(let i=0;i<360;i++){
     simulate(step);
     if(i===100)results.push=message()
    }
    results.back=hypot(p.x-x,p.z-z);results.after=message();
    clearKeys();resetState(s);
    [p.x,p.z]=offset(a,-width(s)-.85);p.heading=atan2(a.x-p.x,p.z-a.z);p.walk.speed=.5;
    confineRide(step);results.rear=message();
    // 沿牆窄路的極端姿態，前輪和實牆重疊。蹬退不得沿牆瞬移。
    const narrow=span(33,.11),side=at(narrow);
    check=1;resetState(narrow);p.neutral=false;
    [p.x,p.z]=offset(side,width(narrow)+.85);p.heading=atan2(p.x-side.x,side.z-p.z);
    confineRide(step);contactRide(0,true);keys.Space=keys.ArrowDown=true;
    results.jump=0;
    for(let i=0;i<360;i++){
     const px=p.x,pz=p.z;simulate(step);
     results.jump=max(results.jump,hypot(p.x-px,p.z-pz))
    }
    results.blocked=message();clearKeys();
    return results
   };
   window.checkFence=()=>{
    resetState(tracks[33].pins[21]);
    p.x=254;p.z=-5;confineRide(step);
    if(abs(p.z+5)>.001)throw Error('76 巷內側受到停車場邊界干擾');
    p.x=3;p.z=-5;confineRide(step);
    if(abs(p.z+6)>.001)throw Error('停車場入口封線');
    const u=tracks[33].pins,checks=[];
    // 沿牆窄路、北側直路、76 巷，兩邊都能稍微吃到路肩，繼續越界則有波紋。
    for(const s of [span(33,.11),u[8],(u[18]+u[19])/2]){
     const q=at(s);
     for(const sign of [-1,1]){
      resetState(q.s);
      [p.x,p.z]=offset(q,sign*(width(s)+.45));
      const x=p.x,z=p.z;
      confineRide(step);showBoundary();
      if(hypot(p.x-x,p.z-z)>.001||boundaryPanels[0].visible)throw Error('路肩提前碰撞 '+s);
      [p.x,p.z]=offset(q,sign*(width(s)+.85));
      p.vx=-sign*6*q.fz;p.vz=sign*6*q.fx;p.v=6;
      confineRide(step);showBoundary();
      const edge=nearest(p.x,p.z);
      checks.push([edge.dist-width(edge.s),boundaryPanels[0].visible])
     }
    }
    // 76 巷出彎左右兩側的緩衝區要能騎進去，外緣仍須確實攔車。
    for(const sign of [-1,1]){
     const s=u[17]+18,q=at(s);
     resetState(s);
     [p.x,p.z]=offset(q,sign*(width(s)+1.65));
     const x=p.x,z=p.z;
     confineRide(step);showBoundary();
     if(hypot(p.x-x,p.z-z)>.01||boundaryPanels[0].visible)throw Error('出彎提前碰撞 '+sign);
     [p.x,p.z]=offset(q,sign*(width(s)+3));
     p.vx=-sign*6*q.fz;p.vz=sign*6*q.fx;p.v=6;
     confineRide(step);showBoundary();
     const edge=nearest(p.x,p.z),gap=edge.dist-width(edge.s);
     if(!boundaryPanels[0].visible||gap<1.8||gap>2.2)throw Error('出彎邊界 '+[sign,gap])
    }
    // 兩側人行道、六街路口延伸線和 76 巷以南皆可到達，越界才觸發。
    for(const [d,t,edgeD,edgeT] of [[-10,100], [10,100],[-7,-27],[6,264],[-50,0],
     [-12,100,-10.72,100],[12,100,10.72,100],[0,-32,0,-30],[0,270,0,268],[-57,0,-56,0]]){
     resetState(u[15]);[p.x,p.z]=dinghu.point(d,t);p.v=3;
     confineRide(step);showBoundary();
     const [x,z]=dinghu.point(edgeD??d,edgeT??t);
     if(hypot(x-p.x,z-p.z)>.01||boundaryPanels[0].visible!==(edgeD!=null))throw Error('頂湖路 '+[d,t,p.x,p.z,x,z])
    }
    return checks
   };
   // 從起點開始逐步送出油門、離合器、煞車、左右轉向，全程沿用實際碰撞與車輛物理。
   window.skillCheck=()=>{
    const enter=(cp,m)=>{
     clearKeys();check=cp;
     const q=along(m);resetState(q.s);
     p.heading=q.heading;p.neutral=false;p.v=5;p.vx=sin(q.heading)*5;p.vz=-cos(q.heading)*5;started=true
    };
    record.practice={stand:false,lift:''};
    enter(1,150);p.gear=2;
    const stand=lessonHint();
    p.standing=true;
    for(let i=0;i<150;i++)simulate(step);
    const seat=lessonHint();
    if(record.practice.stand||!p.awaitSeat)throw Error('standing alone counted');
    keys.KeyA=true;
    for(let i=0;i<32;i++)simulate(step);
    if(record.practice.stand)throw Error('automatic crouch counted');
    clearKeys();for(let i=0;i<48;i++)simulate(step);
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyC'}));
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyC'}));
    if(p.standing||record.practice.stand)throw Error('seat request');
    for(let i=0;i<36;i++)simulate(step);
    if(!record.practice.stand)throw Error('did not return to seat '+JSON.stringify([p.v,p.stand,p.awaitSeat,p.requestSeat,p.leg,p.stalled]));
    enter(9,1300);
    const lift=lessonHint();
    p.standing=true;keys.KeyS=true;
    let peak=0,airHint='',down=false;
    for(let i=0;i<420;i++){
     keys.ArrowUp=i>39&&!down;
     if(p.lift>9*degree){down=true;keys.KeyS=false;keys.KeyW=true}
     simulate(step);peak=max(p.lift,peak);
     if(p.activeLift)airHint=lessonHint();
     if(p.fall||p.backTime||record.practice.lift)break
    }
    const results={prompt:stand,seat,peak,airHint,...record.practice,hint:lift};
    record.practice={stand:false,lift:''};
    return results
   };
   window.shiftPractice=()=>{
    check=1;clearKeys();
    const q=along(150);resetState(q.s);p.heading=q.heading;
    p.neutral=false;p.v=5;p.vx=sin(q.heading)*5;p.vz=-cos(q.heading)*5;started=true;
    const shifts=[];
    for(const up of [true,true,false]){
     const skill=up?'upshift':'downshift';
     const previous=record.practice[skill];
     keys.Space=true;manualShift(up);
     for(let i=0;i<42;i++)simulate(step);
     const held=lessonHint();
     if(record.practice[skill]!==previous)throw Error('Shift credited while holding clutch');
     keys.Space=false;simulate(step);
     const releasing=lessonHint();
     if(!p.clutch||record.practice[skill]!==previous)throw Error('Shift credited before engagement');
     for(let i=0;i<26;i++)simulate(step);
     shifts.push([p.gear,held,releasing,!!record.practice[skill],!!p.lessonShift])
    }
    keys.Space=true;p.v=b.road[0];manualShift(false);
    if(p.gear!==2||p.lessonShift)throw Error('Rejected downshift started a lesson');
    record.practice.upshift=record.practice.downshift=false;
    return shifts
   };
   window.appliedSkills=()=>{
    const enter=(i,m,speed)=>{
     clearKeys();check=i;
     const q=along(m);resetState(q.s);
     p.heading=q.heading;p.neutral=false;p.gear=2;p.v=speed;p.vx=sin(q.heading)*speed;p.vz=-cos(q.heading)*speed;started=true
    };
    const ride=frames=>{for(let i=0;i<frames;i++)simulate(step)};
    const skills=record.practice={};
    enter(5,780,7);keys.Space=true;ride(110);
    if(skills.engineBrake)throw Error('coasting with clutch counted');
    enter(5,780,7);ride(115);
    for(const [stage,distance,v,key] of [[1,100,0,'KeyA'],[8,1148,4,'KeyD'],[9,1300,11,'KeyA']]){
     skills.leg=false;
     enter(stage,distance,v);keys[key]=true;ride(32);
     if(skills.leg||!p.practiceLeg)throw Error('expected a visible leg before release');
     delete keys[key];ride(29);
     if(!skills.leg||p.leg)throw Error('straight extension did not complete at '+v)
    }
    // A tap that begins just before the next briefing must finish before it pauses the ride.
    skills.leg=false;enter(8,1148,4);
    record.briefed=7;
    keys.KeyA=true;ride(1);delete keys.KeyA;
    for(let i=0;i<65&&!skills.leg;i++){
     orientationGuide.briefing();
     if(mode!=='ride')throw Error('briefing interrupted a short tap');
     ride(1)
    }
    if(!skills.leg)throw Error('tap lost at checkpoint');
    orientationGuide.briefing();
    if(!$('introGuide').open)throw Error('briefing not resumed after leg practice');
    $('introGuide').close();resumeFromPause(false);
    skills.leg=false;enter(8,1148,4);
    keys.KeyD=true;keys.ArrowRight=true;ride(33);
    if(skills.leg)throw Error('still extended');
    delete keys.KeyD;delete keys.ArrowRight;
    p.v=p.vx=p.vz=0;keys.Space=true;ride(26);
    if(!skills.leg)throw Error('braking erased leg practice');
    enter(4,645,6);p.signal=1;
    const signal=lessonHint();
    enter(2,325,5);pressHorn('KeyQ');stopHorn();
    record.practice={};
    return {...skills,signal}
   };
   window.practiceLap=()=>{
     check=0;resetState(plan.nodes[0].s,true);clearKeys();restartMotor();
     keys.Space=true;manualShift(true);
     let thirdHint=false,third=false,downshift=false,clutch=0,worst=0,peak=0,maxJump=0,m=0,entry=null,exit=null;
     for(let i=0;i<67000&&mode==='ride'&&!p.finishShot;i++){
      const nav=p.nav,d=nav.metres,end=plan.len-d;
      const target=along(d+clamp(p.v*.84,2.6,5)),error=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
      const bend=abs(delta(along(d+11).heading-nav.heading));
      const goal=end<4.4?0:end<19?2.3:bend>.32?3.45:6.8;
      keys.ArrowRight=error>.033;keys.ArrowLeft=error<-.033;
      keys.ArrowUp=goal>0&&p.v<goal;
      keys.ArrowDown=goal===0||p.v>goal+1.7;keys.Space=i<18||goal===0;
      const hint=lessonHint();
      if(hint.includes('稍快'))throw Error(hint);
      if(!clutch&&!p.shift&&p.v>5&&((p.gear===1&&hint.includes('入二檔'))||(p.gear===2&&hint.includes('直線升三檔'))||(p.gear>1&&hint.includes('左 Ctrl')))){
       const up=!hint.includes('左 Ctrl');
       if(up&&p.gear===2)thirdHint=true;
       keys.Space=true;manualShift(up);clutch=18;
       if(!up&&third&&p.gear===2)downshift=true
      }
      if(clutch>0){keys.Space=true;keys.ArrowUp=false;clutch--}
      if(p.gear===3)third=true;
      const px=p.x,pz=p.z;
      rememberRide();simulate(step);
      if(abs(dinghu.lateral(p.x,p.z)-9.5)<.05){
       const t=dinghu.along(p.x,p.z);
       if(abs(t)<12)entry=t;
       if(abs(t-dinghu.length)<12)exit=t-dinghu.length
      }
      worst=max(worst,p.nav.dist);peak=max(peak,p.v);
      maxJump=max(maxJump,hypot(px-p.x,pz-p.z));
      if(p.stalled||p.fall||p.recovery||p.backTime)break;
      if(i%600===599){if(abs(d-m)<.1)break;m=d}
     }
     last=performance.now();
     return {thirdHint,third,downshift,check,mode,x:p.x,z:p.z,h:p.heading,speed:p.v,worst,peak,entry,exit,d:p.nav.metres,stalled:p.stalled,maxJump,elapsed}
    };
   thumbnails();choose(0);`);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(require('node:url').pathToFileURL('dist/index.html').href);
  const k=page.keyboard;
  await page.waitForSelector('#loader',{state:'hidden'});
  assert.equal(await page.innerText('#introSkip'),'略過導覽');
  await page.click('#introSkip');
  async function lessonActions(reminder=''){
   await page.waitForSelector('#introGuide[open].briefing',{timeout:7000});
   assert.deepEqual((await page.locator('.introActions button:visible').allInnerTexts()).map(s=>s.trim()),[reminder?'繼續騎乘':'開始練習']);
   assert.equal(await page.isVisible('#lessonResumeNote'),!!reminder);
   assert.equal(await page.textContent('#lessonResumeNote'),reminder)
   const caps=await page.locator('#introText kbd').allTextContents();
   const keys=await page.locator('#lessonKeys .lit').allTextContents();
   for(const cap of caps)assert.ok(keys.includes(cap.replace(/^左 /,'')),cap+' should be marked on the keyboard')
  }
  assert.equal(await page.innerText('#routeLabel'),'新手教學');
  assert.match(await page.innerText('#start'),/開始騎乘/);
  const layout=()=>page.locator('#trackLayout .trackLine').getAttribute('d');
  const loop=await layout();
  assert.ok(loop.startsWith('M')&&!loop.includes('NaN'));
  await page.click('#trackLayout');
  assert.equal(await page.getAttribute('#routes button:first-child.lesson','aria-pressed'),'true');
  assert.match(await page.innerText('#routeNote'),/76 巷/);
  async function retainedLesson(){
   assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,3)),['garage',0,true]);
   assert.equal(await page.innerText('#routeLabel'),'新手教學');
   assert.equal(await layout(),loop);
   assert.ok(await page.evaluate(()=>garageBikeReady()))
  }
  await page.click('#lockRoute');await page.click('#start');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await page.waitForSelector('#introGuide[open].briefing');
  assert.equal(await page.innerText('#introNumber'),'01 / 12');
  assert.match(await page.innerText('#introText'),/E.*發動.*放開.*空白鍵/s);
  assert.doesNotMatch(await page.innerText('#introText'),/視角|人稱/);
  assert.equal(await page.locator('#introGuide select').count(),0);
  assert.ok(await page.isHidden('#introHide'));
  await lessonActions();
  assert.ok(await page.isVisible('#lessonDiagram svg'));
  assert.equal(await page.locator('#introText li').count(),4);
  const paused=await page.evaluate(()=>practiceState());
  assert.equal(paused[0],'pause');
  await k.press('e');await k.press('ArrowUp');await k.press('m');
  assert.deepEqual(await page.evaluate(()=>practiceState()),paused);
  await k.press('Enter');
  for(const label of ['第三人稱','第一人稱']){
   await k.press('v');
   await page.waitForFunction(l=>document.getElementById('camLabel').textContent===l,label,{timeout:6000});
   assert.doesNotMatch(await page.innerText('#lessonTitle'),/視角/);
   assert.doesNotMatch(await page.innerText('#lessonText'),/人稱|視角/);
  }
  // 教學框維持在正中，工具列和儀表都不能擋住標題或提示。
  for(const width of [640,741,810,950,1024,1121,1240,1366,1600,1280]){
   await page.setViewportSize({width,height:720});
   const bounds=await page.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    const c=rect('course');
    return {offset:(c.left+c.right-innerWidth)/2,left:c.left-rect('dash').right,right:rect('timebox').left-c.right}
   });
   assert.ok(Math.abs(bounds.offset)<1&&bounds.left>=0&&bounds.right>=0,width+' '+JSON.stringify(bounds))
  }
  console.log('Passed tutorial centering and toolbar clearance at ten desktop widths');
  await page.click('#pause');
  const held=await page.evaluate(()=>practiceState().slice(1));
  const resumeAt=Date.now();
  await page.click('#accept');
  await page.waitForSelector('#countdown.lessonResume:not(.go)',{timeout:3500});
  await page.waitForTimeout(1450);
  assert.deepEqual(await page.evaluate(()=>practiceState()),['countdown',...held]);
  await page.waitForFunction(()=>practiceState()[0]==='ride',null,{timeout:6000});
  assert.ok(Date.now()-resumeAt>=2950);
  await page.waitForSelector('#countdown',{state:'hidden'});
  await k.press('k');await page.click('#introReplay',{timeout:8000});
  assert.equal(await page.innerText('#introNumber'),'01 / 12');
  await k.press('Escape');
  const durations=[];
  for(let i=2;i<=12;i++){
   await page.evaluate(()=>passPracticePoint());
   await lessonActions('倒數 3 秒後繼續');
   assert.equal(await page.innerText('#introNumber'),String(i).padStart(2,'0')+' / 12');
   assert.doesNotMatch(await page.innerText('#introText'),/km\/h|時速|公里/);
   if(i===10)assert.equal(await page.innerText('#introTitle'),'孤輪');
   if(i===3)assert.doesNotMatch(await page.innerText('#introText'),/方向燈|煞車|↓/);
   assert.ok(await page.locator('#introText kbd').count());
   if([2,4,5,7].includes(i)){
    const copy=await page.innerText('#introText');
    assert.match(copy,i<=4?/按住.*空白鍵.*左 Shift.*放開.*空白鍵.*接合離合器.*補油/s:/按住.*空白鍵.*左 Ctrl.*放開.*空白鍵.*接合離合器/s)
   }
   assert.equal(await page.evaluate(()=>practiceState()[0]),'pause');
   const saved=await page.evaluate(moving=>{
    window.lessonBeats.length=0;
    return window.lessonPose(moving)
   },i===12);
   await page.click('#introNext');
   await page.waitForSelector('#countdown.lessonResume:not(.go)',{timeout:3500});
   assert.equal(await page.evaluate(()=>practiceState()[0]),'countdown');
   if(i===2||i===12){
    await k.down('Space');await k.press('ArrowRight');await k.press('ShiftLeft');
    await k.press('e');await k.press('r');await k.press('v');await k.press('m')
   }
   await page.waitForSelector('#countdown',{state:'hidden',timeout:7500});
   const beats=await page.evaluate(()=>window.lessonBeats);
   assert.deepEqual(beats.map(t=>t.number),[3,2,1,0]);
   durations.push(beats[3].at-beats[0].at);
   assert.ok(durations.at(-1)>=2990);
   for(const [index,t] of beats.entries()){
    if(index)assert.ok(t.at-beats[index-1].at>900);
    assert.deepEqual(t.pose,saved);
    assert.equal(t.locked,t.number>0);
    assert.equal(t.hint,t.number?'準備繼續騎乘':'繼續騎乘')
   }
   assert.equal(beats[3].held,i===2||i===12);
   assert.equal(beats[3].tapped,false);
   if(i===2||i===12)await k.up('Space');
   assert.equal(await page.evaluate(()=>practiceState()[0]),'ride')
  }
  assert.ok((await page.locator('#coach').boundingBox()).y<170);
  console.log('Passed 12 prompts and 11 frozen resumes (ms)',durations.map(Math.round));
  await page.click('#home');
  assert.equal(await page.evaluate(()=>practiceState()[0]),'pause');
  await page.click('#confirmCancel');
  await page.waitForSelector('#countdown.lessonResume:not(.go)',{timeout:3500});
  await page.waitForSelector('#countdown',{state:'hidden',timeout:7500});
  await page.click('#home');await page.click('#confirmOK');await page.waitForSelector('#menu');
  await retainedLesson();
  await page.click('#routeSelect');
  assert.equal(await page.getAttribute('#routes button:first-child.lesson','aria-pressed'),'true');
  await page.click('#lockRoute');await page.click('#start');
  assert.ok(await page.isHidden('#modal'));
  await page.waitForSelector('#countdown');await k.down('Space');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  await lessonActions();
  await page.click('#introNext');
  assert.ok(await page.evaluate(()=>practiceState()[0]==='ride'));
  await k.press('i');await lessonActions();
  await k.press('i');await page.waitForSelector('#introGuide',{state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>promptAudit()),Array.from({length:12},(_,i)=>i+1));
  const audit=await page.evaluate(()=>roadAudit());console.log(audit);
  assert.equal(audit.stages,12);assert.ok(audit.length>1450&&audit.length<1510);
  assert.ok(audit.laneMin>3.23&&audit.laneMax<6.33);
  assert.ok(audit.wall<audit.alley&&audit.alley<audit.street);
  assert.ok(audit.slope<.22&&audit.gap<.05&&audit.clearance>.7);
  assert.ok(await page.isVisible('#coach'));assert.ok(!await page.isVisible('#clock'));
  await k.press('u');
  assert.ok(await page.isVisible('#rideFly'));
  for(const button of [false,true]){
   if(button)await page.click('#rideFly');else await k.press('f');
   await page.waitForSelector('#air');await page.waitForSelector('#loader',{state:'hidden'});
   assert.ok(await page.isHidden('#hud'));
   assert.ok(await page.evaluate(()=>driftProbe()));
   if(!button){
    await k.down('w');await k.press('m');await page.waitForSelector('#airAtlas[open]');
    const saved=await page.evaluate(()=>flying());
    await k.up('w');await k.press('a');await k.press('Equal');
    await page.click('#airFit');await k.press('m');
    await page.waitForSelector('#airAtlas',{state:'hidden'});
    assert.deepEqual(await page.evaluate(()=>flying()),saved);
    await page.click('#airMap');await k.press('Escape');
    await page.waitForSelector('#airAtlas',{state:'hidden'});
    assert.deepEqual(await page.evaluate(()=>flying()),saved)
   }
   if(button){
    await k.press('Escape');
    await page.waitForFunction(()=>!document.pointerLockElement);
    await page.click('#airBack',{timeout:10000})
   }else await k.press('f');
   await page.waitForSelector('#hud')
  }
  await k.up('Space');await k.down('Space');
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,7)),['ride',0,true,false,0,false,false]);
  assert.match(await page.innerText('#lessonText'),/E 發動引擎/);
  assert.match(await page.innerText('#lessonTitle'),/01 \/ 12.*起步/);
  await k.press('ShiftLeft');
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(8)),[true,0,true,true,0]);
  await k.up('Space');await k.press('e');
  await page.waitForFunction(()=>{const s=practiceState();return !s[10]&&!s[11]&&s[12]>0});
  await page.waitForFunction(()=>lessonStarts.length>0,null,{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>lessonStarts),[[true,true]]);
  await page.waitForFunction(()=>document.querySelector('#lessonText').textContent.includes('按住空白鍵拉離合器'));
  await k.down('Space');
  await page.waitForFunction(()=>document.querySelector('#lessonText').textContent==='按左 Shift 入一檔');
  await k.press('ShiftLeft');
  await page.waitForFunction(()=>!practiceState()[8]);
  await k.down('ArrowDown');await page.waitForFunction(()=>practiceState()[9]>.08);
  await k.up('ArrowDown');assert.deepEqual(await page.evaluate(()=>practiceState().slice(7,9)),[1,false]);
  await k.down('ArrowUp');await k.up('Space');
  await page.waitForFunction(()=>document.querySelector('#km').textContent>0);
  await k.up('ArrowUp');await k.press('m');await page.waitForSelector('#atlas');await k.press('Escape');
  // 測試直接跳到各段路面。把物理取樣放在同一幀，避免兩次定位之間觸發新關卡暫停。
  const {skills,help,contacts,extra,shifts,result}=await page.evaluate(()=>({
   skills:skillCheck(),help:aidCheck(),contacts:checkFence(),
   extra:appliedSkills(),shifts:shiftPractice(),result:practiceLap()
  }));
  console.log(skills);
  assert.match(skills.prompt,/C.*站/);assert.ok(skills.stand);assert.match(skills.seat,/C.*回到坐姿/);
  assert.match(skills.hint,/孤輪.*S/);assert.match(skills.airHint,/W.*落地/);
  assert.equal(skills.lift,'站孤');
  console.log(help);
  assert.match(help.straight,/直行練習/);
  assert.doesNotMatch(help.straight,/視角|人稱/);
  for(const key of ['idle','clutch','partial','short','clear','aligned','after'])assert.equal(help[key],'',key);
  for(const key of ['off','wrong','both','offWalking','push'])assert.equal(help[key],'偏離路線　跟著箭頭回到路線，或按 R 救援',key);
  assert.match(help.stall,/1 檔.*空白鍵.*E.*發動/);
  for(const key of ['stuck','wall'])assert.match(help[key],/空白鍵.*↓.*倒車.*R 救援/,key);
  assert.match(help.wall,/空氣牆/);assert.ok(help.back>1.45&&help.back<3);
  assert.equal(help.dinghu,0);assert.match(help.recover,/等待救援/);
  for(const key of ['rear','blocked'])assert.match(help[key],/向前騎離.*R 救援/);
  assert.ok(help.jump<.012,'no lateral ejection when backing against a wall');
  assert.equal(contacts.length,6);
  for(const [delta,hit] of contacts)assert.ok(hit&&Math.abs(delta-.55)<.01,'outer loop contact '+delta);
  console.log('Practice results',extra);
  assert.ok(extra.horn&&extra.engineBrake&&extra.leg);
  assert.doesNotMatch(extra.signal,/關閉方向燈/);
  assert.deepEqual(shifts.map(s=>s[0]),[2,3,2]);
  for(const [i,[gear,held,releasing,credited,pending]] of shifts.entries()){
   assert.match(held,i<2?/升檔.*放開空白鍵.*補油/:/降檔.*放開空白鍵.*收油/);
   assert.match(releasing,/接合中/);
   assert.ok(credited&&!pending,'clutch fully engaged in gear '+gear)
  }
  console.log(result);
  assert.ok(result.thirdHint&&result.third&&result.downshift);
  assert.deepEqual([result.mode,result.check,result.elapsed],['ride',12,0]);
  assert.ok(result.entry!==null&&Math.abs(result.entry)<5.6,'clear the green corner at the traffic light');
  assert.ok(result.exit!==null&&result.exit>-4.35&&result.exit<2.5,'enter 76 without cutting across the sidewalk');
  assert.ok(result.d>1470&&result.maxJump<.2&&result.worst<4&&result.speed>.32);
  async function verifyFinish(first){
   await page.waitForSelector('#modal',{timeout:15000});
   const frames=await page.evaluate(()=>finishFrames);
   const peak=Math.max(...frames.map(f=>f.fov)),end=frames.at(-1);
   const duration=end.clock-frames[0].clock;
   console.log(first?'Helmet':'Chase',{frames:frames.length,peak,simulated:duration,final:end.fov});
   assert.ok(frames.length>=8&&frames.every(f=>f.view===first&&f.hidden&&f.locked));
   assert.ok(peak>(first?3.8:2.9)&&peak<=(first?4.5:3.5)+1e-6);
   assert.ok(duration>.17&&duration<.24&&end.age===1&&end.fov===0);
   assert.ok(Math.abs(end.spin-frames[0].spin)>.025,'wheels should keep rolling');
   for(const frame of frames){
    assert.equal(frame.radius,end.radius);
    const angle=360/Math.PI*Math.atan(1/frame.projection);
    assert.ok(Math.abs(angle-frame.base-frame.fov)<1e-5,'camera projection must match FOV');
    if(frame.age>.32)assert.ok(frame.fov<peak)
   }
   assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,7)),['pause',12,true,false,0,false,false]);
   assert.ok(await page.evaluate(()=>!document.querySelector('#hud').inert&&!document.querySelector('#scene').inert))
  }
  await verifyFinish(true);
  assert.match(await page.innerText('#heading'),/新手教學已完成/);
  assert.match(await page.innerText('#details'),/12 \/ 12/);
  const results=await page.locator('#lessonReport .earned').allTextContents();
  for(const name of ['升檔','升三檔','降檔'])assert.ok(results.includes('✓ '+name),name);
  assert.match(await page.textContent('#checks'),/12 \/ 12/);
  assert.match(await page.textContent('#lessonText'),/已完成/);
  assert.equal(await page.innerText('#accept'),'回到車庫');
  const retries=await page.evaluate(()=>retryAudit());
  assert.equal(retries.length,12);
  console.log('Passed 12 single-section retries and retained skills');
  await page.selectOption('#lessonFrom','8');await page.click('#retryLesson');
  await page.waitForSelector('#introGuide[open].briefing',{timeout:6000});
  assert.equal(await page.innerText('#introNumber'),'09 / 12');
  assert.match(await page.innerText('#introText'),/D.*右腿.*放開/s);
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,9)),['pause',8,true,false,0,false,false,1,false]);
  await lessonActions('倒數 3 秒後起騎，騎完本段即結束');
  await page.click('#introNext');await page.waitForSelector('#countdown.lessonResume');
  await page.waitForSelector('#countdown',{state:'hidden',timeout:7000});
  await k.press('a');
  await page.waitForFunction(()=>document.getElementById('lessonTitle').textContent.includes('✓'),null,{timeout:4500});
  await page.evaluate(()=>passPracticePoint());await page.waitForSelector('#modal',{timeout:7000});
  assert.match(await page.innerText('#heading'),/單段練習結束/);
  assert.ok((await page.locator('#lessonReport .earned').allTextContents()).includes('✓ 伸腿收腿'));
  assert.ok((await page.locator('#lessonReport .earned').allTextContents()).includes('✓ 升三檔'));
  await page.click('#accept');await page.waitForSelector('#menu');
  await retainedLesson();
  for(const test of ['chase','skip','background','reduced']){
   await page.emulateMedia({reducedMotion:test==='reduced'?'reduce':'no-preference'});
   await page.click('#start');await page.waitForSelector('#hud');
   await page.waitForSelector('#countdown',{state:'hidden'});
   await lessonActions();await page.click('#introNext');
   if(test==='chase')await k.press('v');
   const state=await page.evaluate(()=>finalApproach());
   if(test==='reduced'){
    assert.deepEqual(state,['pause',12,false,false,true]);
    assert.equal(await page.evaluate(()=>finishFrames.length),0)
   }else{
    assert.deepEqual(state,['ride',12,true,false,test!=='chase']);
    if(test==='chase')await verifyFinish(false);
    else{
     await page.waitForFunction(()=>finishFrames.some(f=>f.fov>1));
     if(test==='skip')await k.press('Escape');
     else await page.evaluate(()=>window.finishInBackground());
     await page.waitForSelector('#modal',{timeout:5000});
     assert.deepEqual(await page.evaluate(()=>[practiceState()[0],finishFrames.at(-1).fov]),['pause',0])
    }
   }
   await page.click('#accept');await page.waitForSelector('#menu');
   await retainedLesson()
  }
  const layouts=new Set([loop]);
  for(const id of [0,1,2,3,4]){
   await page.click('#routeSelect');await page.click('[data-route="'+id+'"]');await page.click('#lockRoute');
   const path=await layout();
   assert.ok(path.startsWith('M')&&!/NaN|Infinity/.test(path));layouts.add(path)
  }
  assert.equal(layouts.size,6);
  assert.match(await page.innerText('#start'),/開始騎乘/);
  await page.click('#collect');assert.equal(await page.innerText('.allGlobes strong'),'0');
  assert.deepEqual(errors,[]);
  console.log('Passed tutorial ignition, shifting, asphalt clearance, boundary, automatic finish and collection exclusion')
 }finally{await browser.close()}
})();
