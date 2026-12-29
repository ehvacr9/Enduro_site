const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,410))});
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
     const edge=nearest(q.x,q.z);
     if(q.eight){
      if(abs(dinghu.lateral(q.x,q.z))>6.48||surfaceAt(edge.s,edge.d,edge.dist,q.x,q.z)!==0)
       throw Error('8 字動線離開柏油車道')
     }else gap=max(gap,edge.dist);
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
    check=plan.targets.length-1;setPracticeArea(check);delete record.practice.restart;
    const q=along(record.station.end.metres-.2);
    resetState(q.s);p.heading=q.heading;p.v=4;started=true;accum=0;
    finishFrames.length=0;
    advanceRide(.125,performance.now());
    // Finish input must not open the map, switch to flight or start a rescue.
    if(p.finishShot)for(const code of ['KeyR','KeyM','KeyF','KeyV']){
     window.dispatchEvent(new KeyboardEvent('keydown',{code}))
    }
    return [mode,check,!!p.finishShot,!!p.recovery,firstView]
   };
   // Accelerate the 120 Hz clock, but keep the actual engine, tyres, gates and skill checks.
   window.exercise=(miss=false)=>{
    const idx=check,area=record.station;
    if(mode!=='pause'||!$('introGuide').open||$('countdown').hidden===false)throw Error('expected demo '+idx);
    if(!practiceMarkers.visible||abs(area.from-p.nav.metres)>.9||p.nav.dist>1)throw Error('wrong location '+idx);
    $('introNext').click();
    if(mode!=='ride'||!$('countdown').hidden||$('hud').inert)throw Error('not immediately riding '+idx);
    const command=code=>{
     window.dispatchEvent(new KeyboardEvent('keydown',{code}));
     window.dispatchEvent(new KeyboardEvent('keyup',{code}))
    };
    let launched=false,peak=0,seat=false,stopping=false,charged=false,land=false;
    if(idx===0){
     for(const key of ['ArrowLeft','ArrowRight']){
      keys[key]=true;for(let n=0;n<32;n++)simulate(step);
      keys[key]=false;for(let n=0;n<52;n++)simulate(step)
     }
     if(!record.practice.steering||record.practice.balance)throw Error('first-stage steering');
     restartMotor()
    }
    if(idx===standLesson||idx===liftLesson)command('KeyC');
    for(let n=0;n<12000&&check===idx&&!p.finishShot;n++){
     const target=(miss?along:guidePoint)(p.nav.metres+clamp(p.v*.87,3,5)),err=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
     keys.ArrowRight=err>.025;keys.ArrowLeft=err<-.025;
     keys.ArrowUp=p.v<4;
     if(idx===liftLesson){
      const log=area.logs.find(o=>o.m>p.nav.metres-2);
      const gap=log?(log.a.x-p.x)*log.a.fx+(log.a.z-p.z)*log.a.fz-model.l:50;
      if(gap<0||gap>5)stopping=charged=land=false;
      if(!stopping&&gap>0&&gap<.74+p.v*.04+p.v*p.v/20)stopping=true;
      if(p.overLog||p.lift>.44)land=true;
      if(stopping&&!charged&&clutchCharge()>=.95)charged=true;
      keys.ArrowDown=stopping&&!charged&&p.v>.04;
      keys.Space=stopping&&!charged;
      keys.KeyS=stopping&&!land&&!keys.ArrowDown;
      keys.KeyW=land&&p.activeLift;
      keys.ArrowUp=stopping?!keys.ArrowDown&&!land:p.v<3.5;
      peak=max(p.lift,peak)
     }else if(record.practice[lessonItems[idx][1]]){
      keys.KeyS=keys.KeyW=keys.Space=keys.ArrowDown=false;
      keys.ArrowUp=p.v<4;keys.ArrowDown=p.v>6;
     }else if(idx===0){
      if(!p.cranking&&!launched){
       keys.Space=true;manualShift(true);launched=true
      }
      keys.ArrowUp=launched;
      if(p.throttle>.43)keys.Space=false
     }else if([1,3,4].includes(idx)){
      keys.Space=n<32;keys.ArrowUp=n>=32&&idx!==4;
      if(n===15)manualShift(idx!==4)
     } else if(idx===standLesson&&p.awaitSeat&&!seat){command('KeyC');seat=true}
     else if(idx===controlLesson){keys.Space=n<54;keys.ArrowUp=n>=54&&p.v<5}
     else if(idx===legLesson){
      const side=eightSide(area.eight,p.nav.metres);
      keys.KeyD=side>0;keys.KeyA=side<0;
      keys.ArrowUp=p.v<3
     }
     else if(idx===brakeLesson){keys.ArrowUp=false;keys.ArrowDown=n<25}
     else if(idx===restartLesson){
      if(p.stopped)launched=true;
      keys.Space=!launched||p.throttle<.36;
      keys.ArrowDown=!launched&&n>18;keys.ArrowUp=launched
     }
     simulate(step);
     if(p.fall||p.backTime)break
    }
    const info={idx,passed:area.passed,outcome:check===idx+1?'complete':'incomplete',credit:record.practice[lessonItems[idx][1]],peak,
     m:p.nav.metres,from:area.from,end:area.end.metres,dist:p.nav.dist,absorbed:p.absorbed,
     v:p.v,gear:p.gear,stall:p.stalled,hint:lessonHint(),finish:!!p.finishShot};
    last=performance.now();accum=0;
    return info
   };
   // Ride one whole lap on the actual tyres at 120 Hz. Never reposition, shift or
   // stop after launch. Passing on the wrong side of all cones must still finish.
   window.continuousLap=()=>{
    $('introNext').click();
    restartMotor();
    let launched=false,peak=0;
    const visits=[],bike=p;
    for(let n=0;n<60000&&!p.finishShot;n++){
     if(mode!=='ride'||p!==bike||$('introGuide').open||!$('countdown').hidden)throw Error('interrupted at '+check);
     const ahead=p.nav.metres+clamp(p.v*.87,3,5),q=check===restartLesson?guidePoint(ahead):along(ahead);
     // Skip the exercise by actually riding beside the logs. Going straight should be blocked.
     if(check===liftLesson){
      const lane=2.14*smooth(0,14,ahead-record.station.from)*smooth(0,14,record.station.end.metres-ahead);
      [q.x,q.z]=offset(q,lane)
     }
     const err=delta(atan2(q.x-p.x,p.z-q.z)-p.heading);
     keys.ArrowRight=err>.025;keys.ArrowLeft=err<-.025;
     if(!p.cranking&&!launched){
      keys.Space=true;manualShift(true);launched=true
     }
     keys.ArrowUp=launched&&p.v<4.5;
     if(p.throttle>.43)keys.Space=false;
     keys.ArrowDown=p.v>6;
     const prior=check;
     simulate(step);
     if(p.fall||p.recovery||p.backTime||p.stalled&&!p.cranking&&launched)throw Error('lost control at '+p.nav.metres);
     peak=max(peak,p.nav.dist);
     if(check!==prior){
      visits.push([check,round(p.nav.metres),round(p.v*3.6)]);
      if(check!==prior+1||p.v<1||p.gear!==1)throw Error('reset at '+check)
     }
    }
    if(check!==plan.targets.length||!p.finishShot||p.z< -2||p.z>4||record.practice.gates||record.practice.lift||record.practice.restart)
     throw Error('lap incomplete '+JSON.stringify({visits,peak,check,nav:p.nav,skills:record.practice}));
    endFinishShot();$('modal').hidden=true;
    finishFrames.length=0;
    return {visits,peak}
   };
   window.beginExercises=(i=0)=>{
    if($('introGuide').open)$('introNext').click();
    pauseRide();if(!i)record.practice={};startPractice(i)
   };
   window.markerState=()=>[practiceMarkers.visible,!!record.station];
   window.courseView=mark=>{
    const {props,strips,approach,logs}=practiceMarkers;
    if(mark!==undefined)props[0].touched=mark;
    return [strips.visible,approach.visible,logs.visible,props[0].touched,record.station.from]
   };
   window.conePreview=()=>{
    const {cones,turns}=practiceMarkers;
    cones.geometry.computeBoundingBox();
    const size=cones.geometry.boundingBox.getSize(V()).toArray();
    const q=along(turns[0].m-4.7);
    resetState(q.s);p.heading=q.heading;p.neutral=false;started=true;
    contactRide(0,true);view(.01);updateGuide(performance.now());hud(0);
    return size
   };
   // Start just before the central marker. Run the ordinary tyre, suspension and navigation code.
   window.runIntoCone=()=>{
    const {cone,m}=practiceMarkers.turns[0],q=along(m-3.4);
    const {origin}=cone;
    resetState(q.s);p.neutral=false;started=true;
    p.heading=atan2(origin.x-p.x,p.z-origin.z);
    p.v=5;p.vx=p.v*sin(p.heading);p.vz=-p.v*cos(p.heading);
    contactRide(0,true);
    const result={front:-1,rear:-1,brace:0,crush:0};
    for(let n=0;n<220;n++){
     const before=p.v;
     simulate(step);
     if(cone.fallen&&!result.before)Object.assign(result,{before,after:p.v,distance:hypot(origin.x-p.x,origin.z-p.z),kick:p.kick,axle:model.l});
     if(p.coneFront>.005&&result.front<0)result.front=n;
     if(p.coneRear>.005&&result.rear<0)result.rear=n;
     result.brace=max(result.brace,p.coneBrace);result.crush=max(result.crush,cone.squeeze);
     if(result.rear>=0)break
    }
    return result
   };
   window.coneStatus=()=>{
    const {cone}=practiceMarkers.turns[0];
    const dx=cone.pose.position.x-p.x,dz=cone.pose.position.z-p.z;
    return {tilt:-cone.angle,slide:cone.pose.position.distanceTo(cone.origin),moving:cone.moving||cone.squeeze>0,
     clearance:abs(dx*cos(p.heading)+dz*sin(p.heading))}
   };
   window.previewObstacles=()=>{
    const area=record.station;
    const q=along((area.logs||area.bands)[0].m-5.8);
    resetState(q.s);p.heading=q.heading;p.neutral=false;started=true;
    contactRide(0,true);view(.01);updateGuide(performance.now());hud(0);
    renderer.render(world,camera)
   };
   window.previewEight=index=>{
    pauseRide();
    const loop=record.station.eight;
    const m=[loop.first-10,loop.right+2,loop.left,loop.first-6][index],q=along(m);
    resetState(q.s);Object.assign(p,q,{neutral:false,nav:{...q,dist:0},v:2.5,vx:q.fx*2.5,vz:q.fz*2.5});
    if(index===3){
     const a=along((loop.right+loop.second)/2-7);
     Object.assign(p,{x:a.x,z:a.z,heading:a.heading});
     navigate(step);
     if(!p.nav.rejoin||p.nav.metres!==m)throw Error('wrong fork tracking')
    }
    contactRide(0,true);camReset=true;view(.01,p);hud(0);updateMini(performance.now(),true);
    renderer.render(world,camera)
   };
   window.reverseAudit=()=>{
    clearKeys();
    keys.Space=keys.ArrowDown=true;
    const angles=[];
    for(const side of ['ArrowRight','ArrowLeft']){
     keys[side]=true;
     for(let j=0;j<192;j++)simulate(step);
     camReset=true;view(step);
     angles.push(delta(sightYaw-p.heading));
     delete keys[side]
    }
    clearKeys();
    for(let j=0;j<115;j++)simulate(step);
    camReset=true;view(step);angles.push(delta(sightYaw-p.heading));
    return angles
   };
   window.bend=key=>{
    const q=along(record.station.eight[key]+1);
    Object.assign(p,{x:q.x,z:q.z,heading:q.heading,vx:q.fx*2.5,vz:q.fz*2.5,v:2.5,nav:{...q,dist:0},steer:0,lean:0});
    contactRide(0,true)
   };
   window.finishSection=()=>{
    const q=record.station.end;
    p.x=q.x;p.z=q.z;p.heading=q.heading;navigate(step)
   };
   window.retryAudit=()=>{
    const reentries=[];
    for(let i=0;i<plan.targets.length;i++){
     retryLesson(i);
     const m=record.station.from;
     if(check!==i||!$('introGuide').open||abs(p.nav.metres-m)>1.5||p.nav.dist>1||abs(delta(p.heading-p.nav.heading))>.2||
       p.ignitionPending!==(i===0)||p.neutral!==(i===0)||i>0&&!(p.v>0&&p.v<b.road[p.gear-1]))throw Error('Bad retry pose at '+i);
     reentries.push([i,p.gear,round(p.v*3.6)]);
     $('introNext').click();pauseRide();check=plan.targets.length;finishLesson();
     if(mode!=='pause'||!record.practice.upshift||!record.practice.downshift||check!==plan.targets.length)throw Error('Lost completed skill after retry '+i)
    }
    return reentries
   };
   window.practiceState=()=>[mode,check,!!plan.lesson,!!p.pilot,elapsed,!!record.ticket,!!record.trace,p.gear,p.neutral,p.walk.speed,p.ignitionPending,p.stalled,p.rpm];
   window.aidCheck=()=>{
    clearPracticeArea(); // Probe the entire road outside the individual training zones.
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
    const road=startAt(legLesson,(cp[4].metres+plan.eight.begin)/2);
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
    for(const s of [u[3],u[3]+26,u[4],u[5],u[6],u[7]])for(const sign of [-1,1]){
     const q=at(s);resetState(s);
     [p.x,p.z]=offset(q,sign*(width(s)+2.22));
     const x=p.x,z=p.z;confineRide(step);
     if(hypot(p.x-x,p.z-z)>.001)throw Error('early bend wall '+s);
     [p.x,p.z]=offset(q,sign*(width(s)+3.1));
     confineRide(step);
     const edge=nearest(p.x,p.z);
     if(abs(edge.dist-width(edge.s)-2.55)>.06)throw Error('missing bend wall '+s)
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
   thumbnails();choose(0);`);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(require('node:url').pathToFileURL('dist/index.html').href);
  const k=page.keyboard;
  await page.waitForSelector('#loader',{state:'hidden'});
  assert.equal(await page.innerText('#introSkip'),'先逛車庫');
  await page.click('#introSkip');
  async function lessonActions(){
   await page.waitForSelector('#introGuide[open].briefing',{timeout:7000});
   assert.ok(await page.isVisible('#lessonDiagram svg'));
   assert.equal(await page.locator('#introText li:visible').count(),1);
   const stage=parseInt(await page.innerText('#introNumber'));
   assert.equal(await page.locator('#introText li').count(),stage===9?8:stage===1?4:3);
   assert.ok(await page.isHidden('#countdown'))
  }
  assert.match(await page.innerText('#start'),/開始騎乘/);
  const layout=()=>page.locator('#trackLayout .trackLine').getAttribute('d');
  const loop=await layout();
  assert.ok(loop.startsWith('M')&&!loop.includes('NaN'));
  await page.click('#trackLayout');
  assert.equal(await page.getAttribute('#routes button:first-child.lesson','aria-pressed'),'true');
  assert.match(await page.innerText('#routeNote'),/騎一圈.*11 項練習.*安全錐.*繼續騎/);
  async function retainedLesson(){
   await page.waitForSelector('#introGuide[open][data-phase=handoff]');
   assert.equal(await page.innerText('#introNext'),'開始介面導覽');
   await page.click('#introNext');
   await page.waitForSelector('#introGuide[open][data-phase=tips]');
   await page.click('#introDismiss');
   assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,3)),['garage',0,true]);
   assert.equal(await page.innerText('#routeLabel'),'新手教學');
   assert.equal(await layout(),loop);
   assert.ok(await page.evaluate(()=>garageBikeReady()))
  }
  await page.click('#lockRoute');await page.click('#start');
  await page.waitForSelector('#hud:visible,#retryLoad:visible');
  assert.ok(await page.isHidden('#retryLoad'),await page.textContent('#status'));
  await page.waitForSelector('#countdown',{state:'hidden'});
  await page.waitForSelector('#introGuide[open].briefing');
  await lessonActions();
  assert.equal(await page.innerText('#introNumber'),'01 / 11');
  await page.waitForSelector('#lessonKeys [data-key="E"].lit');
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/practice-desktop.png'});
  await page.waitForSelector('#lessonKeys [data-key="ShiftLeft"].lit');
  assert.equal(await page.locator('#lessonKeys [data-key="E"].lit').count(),0);
  await page.click('#introNext');
  assert.equal(await page.evaluate(()=>practiceState()[0]),'ride');
  await k.press('i');await lessonActions();
  await k.press('i');await page.waitForSelector('#introGuide',{state:'hidden'});
  const audit=await page.evaluate(()=>roadAudit());console.log(audit);
  assert.equal(audit.stages,11);assert.ok(audit.length>1560&&audit.length<1570);
  assert.ok(audit.laneMin>3.23&&audit.laneMax<6.33);
  assert.ok(audit.wall<audit.alley&&audit.alley<audit.street);
  assert.ok(audit.slope<.22&&audit.gap<.05&&audit.clearance>.7);
  assert.ok(await page.isVisible('#coach'));assert.ok(!await page.isVisible('#clock'));
  await k.press('u');
  assert.ok(await page.isVisible('#rideFly'));
  for(const button of process.argv.includes('--practice-only')?[]:[false,true]){
   assert.deepEqual(await page.evaluate(()=>courseView(true)),[false,false,false,true,0]);
   if(button)await page.click('#rideFly');else await k.press('f');
   await page.waitForSelector('#air');await page.waitForSelector('#loader',{state:'hidden'});
   assert.ok(await page.isHidden('#hud'));
   assert.deepEqual(await page.evaluate(()=>courseView()),[true,true,true,true,0]);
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
   await page.waitForSelector('#hud');
   assert.deepEqual(await page.evaluate(()=>courseView()),[false,false,false,true,0]);
   await page.evaluate(()=>courseView(false))
  }
  await k.up('Space');await k.down('Space');
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,7)),['ride',0,true,false,0,false,false]);
  for(const [key,before,after] of [['ArrowLeft','左轉','右轉'],['ArrowRight','右轉','車把回正']]){
   const cue=t=>page.waitForFunction(t=>document.querySelector('#lessonText').textContent.includes(t),t,{timeout:4500});
   await cue(before);await k.down(key);await cue(after);await k.up(key)
  }
  await page.waitForFunction(()=>document.querySelector('#lessonText').textContent.includes('E 發動引擎'));
  assert.match(await page.innerText('#lessonTitle'),/01 \/ 11.*起步/);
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
  const {help,contacts}=await page.evaluate(()=>{
   const help=aidCheck(),contacts=checkFence();
   beginExercises();
   return {help,contacts}
  });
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
  console.log('Continuous lap',await page.evaluate(()=>continuousLap()));
  const failures=[];
  let previousEnd=0;
  for(let i=0;i<11;i++){
   // Isolate each manoeuvre with its intended entry speed and gear.
   await page.evaluate(i=>beginExercises(i),i);
   await lessonActions();
   assert.equal(await page.innerText('#introNumber'),String(i+1).padStart(2,'0')+' / 11');
   assert.doesNotMatch(await page.innerText('#introGuide'),/鳴笛|穩油|倒數|已暫停/);
   if(i===2){
    await page.click('#introNext');
    const size=await page.evaluate(()=>conePreview());
    assert.deepEqual(size.map(n=>Math.round(n*100)),[47,50,47]);
    if(process.argv.includes('--shots')){
     await page.waitForTimeout(300);
     await page.screenshot({path:'dist/safety-cones.png'})
    }
    await k.press('v');
    if(process.argv.includes('--shots')){
     await page.mouse.move(640,330);await page.mouse.down();
     await page.mouse.move(835,358,{steps:5});await page.mouse.up()
    }
    const impact=await page.evaluate(()=>runIntoCone());
    console.log('Cone tyre contact',impact);
    assert.ok(impact.distance>impact.axle&&impact.kick>0&&impact.after<impact.before&&impact.after>.9*impact.before);
    assert.ok(impact.front>0&&impact.rear>impact.front&&impact.brace>0&&impact.crush>.6);
    await page.waitForFunction(()=>!coneStatus().moving,null,{timeout:6000});
    const settled=await page.evaluate(()=>coneStatus());
    console.log('Cone at rest',settled);
    assert.ok(settled.slide>.12&&settled.tilt<-Math.PI/2&&settled.clearance<.18);
    if(process.argv.includes('--shots'))await page.screenshot({path:'dist/cone-after.png'});
    await k.press('v');
    await page.evaluate(()=>beginExercises(2));
    const reset=await page.evaluate(()=>coneStatus());
    assert.ok(!reset.slide&&!reset.tilt&&!reset.moving);
    const miss=await page.evaluate(()=>exercise(true));
    assert.equal(miss.outcome,'complete',JSON.stringify(miss));
    assert.ok(!miss.credit);assert.ok(await page.isHidden('#introGuide'));
    await page.evaluate(()=>beginExercises(2))
   }
   if(i===5||i===6||i===8){
    await page.click('#introNext');
    await page.evaluate(()=>previewObstacles());
    if(process.argv.includes('--shots')){
     await page.waitForTimeout(260);
     await page.screenshot({path:'dist/'+(i===5?'eight-humps':i===6?'speed-humps':'practice-timber')+'.png'})
      if(i===5)for(const [index,name] of ['out','back','exit','rejoin'].entries()){
       await page.evaluate(index=>previewEight(index),index);
       await page.screenshot({path:'dist/eight-'+name+'.png'})
      }
    }
    if(i===6){
     const angles=await page.evaluate(()=>reverseAudit());
     assert.ok(angles[0]>2.5&&angles[1]<-2.5&&Math.abs(angles[2])<.03,'look right, left, centre '+angles)
    }
    await page.evaluate(i=>beginExercises(i),i)
   }
   const result=await page.evaluate(()=>exercise());
   console.log('Practice',i+1,result.outcome,result.credit,result.passed);
   assert.equal(result.from,previousEnd);previousEnd=result.end;
   if([1,3,4].includes(i))assert.ok(result.end-result.from>({1:225,3:200,4:140})[i]);
   if(result.outcome==='complete'||result.finish)assert.ok(Math.abs(result.m-result.end)<2,JSON.stringify(result));
   if(i===6&&result.credit)assert.ok(result.absorbed);
   if(!result.credit||!(result.finish||result.outcome==='complete')){
    failures.push(result);
   }
  }
  assert.deepEqual(failures,[]);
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
   assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,7)),['pause',11,true,false,0,false,false]);
   assert.ok(await page.evaluate(()=>!document.querySelector('#hud').inert&&!document.querySelector('#scene').inert))
  }
  await verifyFinish(true);
  assert.equal(await page.innerText('#heading'),'新手教學已完成');
  assert.ok(await page.isVisible('#lapWelcome')&&await page.isHidden('#lessonReport'));
  if(process.argv.includes('--shots'))await page.screenshot({path:'dist/lesson-done.png'});
  await page.click('#viewPractice');
  assert.match(await page.innerText('#heading'),/新手教學已完成/);
  assert.match(await page.innerText('#details'),/11 \/ 11/);
  const results=await page.locator('#lessonReport .earned').allTextContents();
  assert.equal(results.length,12);
  assert.match(await page.textContent('#checks'),/11 \/ 11/);
  assert.match(await page.textContent('#lessonText'),/已完成/);
  assert.equal(await page.innerText('#accept'),'回到車庫');
  const retries=await page.evaluate(()=>retryAudit());
  assert.equal(retries.length,11);
  console.log('Passed 11 single-section retries and retained skills');
  await page.selectOption('#lessonFrom','5');await page.click('#retryLesson');
  await page.waitForSelector('#introGuide[open].briefing',{timeout:6000});
  assert.equal(await page.innerText('#introNumber'),'06 / 11');
  assert.match(await page.textContent('#introText'),/長按.*[AD].*腿.*右迴轉.*左迴轉.*放開/s);
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,9)),['pause',5,true,false,0,false,false,1,false]);
  await lessonActions();await page.click('#introNext');
  assert.equal(await page.evaluate(()=>practiceState()[0]),'ride');
  for(const [arc,leg,key] of [['first','d','ArrowRight'],['second','a','ArrowLeft']]){
   await page.evaluate(arc=>bend(arc),arc);
   await k.down(leg);await k.down(key);
   await page.waitForFunction(()=>document.getElementById('coach').classList.contains('supported'),null,{timeout:3500});
   await k.up(key);await k.up(leg);
   await page.waitForFunction(()=>!document.getElementById('coach').classList.contains('supported'))
  }
  await page.waitForFunction(()=>document.getElementById('lessonTitle').textContent.includes('✓'),null,{timeout:4500});
  assert.ok(await page.isHidden('#modal'),'credit must not cut the route short');
  await page.evaluate(()=>finishSection());
  await page.waitForSelector('#modal',{timeout:7000});
  assert.match(await page.innerText('#heading'),/單段練習結束/);
  assert.equal(await page.locator('#lessonReport .earned').count(),12);
  await page.click('#accept');await page.waitForSelector('#menu');
  assert.deepEqual(await page.evaluate(()=>markerState()),[false,false]);
  await retainedLesson();
  for(const test of ['chase','skip','background','reduced']){
   await page.emulateMedia({reducedMotion:test==='reduced'?'reduce':'no-preference'});
   await page.click('#start');await page.waitForSelector('#hud');
   await page.waitForSelector('#countdown',{state:'hidden'});
   await lessonActions();await page.click('#introNext');
   if(test==='chase')await k.press('v');
   const state=await page.evaluate(()=>finalApproach());
   if(test==='reduced'){
    assert.deepEqual(state,['pause',11,false,false,true]);
    assert.equal(await page.evaluate(()=>finishFrames.length),0)
   }else{
    assert.deepEqual(state,['ride',11,true,false,test!=='chase']);
    if(test==='chase')await verifyFinish(false);
    else{
     await page.waitForFunction(()=>finishFrames.some(f=>f.fov>1));
     if(test==='skip')await k.press('Escape');
     else await page.evaluate(()=>window.finishInBackground());
     await page.waitForSelector('#modal',{timeout:5000});
     assert.deepEqual(await page.evaluate(()=>[practiceState()[0],finishFrames.at(-1).fov]),['pause',0])
    }
   }
   assert.ok(await page.isVisible('#lapWelcome'));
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
