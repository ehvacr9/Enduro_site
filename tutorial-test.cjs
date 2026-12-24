const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(200000);
  const script=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',`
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
    return {slope,clearance,gap,length:plan.len,stages:plan.targets.length}
   };
   window.garageBikeReady=()=>{
    const m=models[selected];return mode==='garage'&&m.root.parent===garage&&m.root.visible&&m.root.position.length()<.001&&previewW>0&&previewH>0&&
     m.frame.localToWorld(V()).project(studio).toArray().every(x=>Number.isFinite(x)&&abs(x)<=1)
   };
   window.practiceState=()=>[mode,check,!!plan.lesson,!!p.pilot,elapsed,!!record.ticket,!!record.trace,p.gear,p.neutral];
   window.checkFence=()=>{
    resetState(tracks[33].pins[21]);
    p.x=254;p.z=-5;confineRide(step);
    if(abs(p.z+5)>.001)throw Error('76 巷內側受到停車場邊界干擾');
    const q=at(span(33,.11));resetState(q.s);
    [p.x,p.z]=offset(q,7);p.vx=6;p.v=6;
    confineRide(step);showBoundary();
    return [nearest(p.x,p.z).dist-width(q.s),boundaryPanels[0].visible]
   };
   // 從起點開始逐步送出油門、離合器、煞車、左右轉向，全程沿用實際碰撞與車輛物理。
   window.practiceLap=()=>{
     check=0;resetState(plan.nodes[0].s);clearKeys();
     keys.Space=true;manualShift(true);
     let worst=0,peak=0,maxJump=0,m=0;
     for(let i=0;i<67000&&mode==='ride';i++){
      const nav=p.nav,d=nav.metres,end=plan.len-d;
      const target=along(d+clamp(p.v*.84,2.6,5)),error=delta(atan2(target.x-p.x,p.z-target.z)-p.heading);
      const bend=abs(delta(along(d+11).heading-nav.heading));
      const goal=end<4.4?0:end<19?2.3:bend>.32?3.45:6.8;
      keys.ArrowRight=error>.033;keys.ArrowLeft=error<-.033;
      keys.ArrowUp=goal>0&&p.v<goal;
      keys.ArrowDown=goal===0||p.v>goal+1.7;keys.Space=i<18||goal===0;
      const px=p.x,pz=p.z;
      simulate(step);
      worst=max(worst,p.nav.dist);peak=max(peak,p.v);
      maxJump=max(maxJump,hypot(px-p.x,pz-p.z));
      if(p.stalled||p.fall||p.recovery||p.backTime)break;
      if(i%600===599){if(abs(d-m)<.1)break;m=d}
     }
     return {check,mode,x:p.x,z:p.z,h:p.heading,speed:p.v,worst,peak,d:p.nav.metres,stalled:p.stalled,maxJump,elapsed}
    };
   thumbnails();choose(0);`);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(require('node:url').pathToFileURL('dist/index.html').href);
  const k=page.keyboard;
  await page.click('#routeSelect');await page.click('#routes .lesson');
  assert.match(await page.innerText('#routeNote'),/76 巷/);
  await page.click('#lockRoute');await page.click('#start');await page.click('#accept');
  await page.waitForSelector('#countdown');await k.down('Space');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  const audit=await page.evaluate(()=>roadAudit());console.log(audit);
  assert.equal(audit.stages,12);assert.ok(audit.length>1450&&audit.length<1510);
  assert.ok(audit.slope<.22&&audit.gap<.05&&audit.clearance>.7);
  assert.ok(await page.isVisible('#coach'));assert.ok(!await page.isVisible('#clock'));
  await k.press('u');await k.press('f');
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,7)),['ride',0,true,false,0,false,false]);
  await page.waitForFunction(()=>document.querySelector('#lessonText').textContent==='按左 Shift 入一檔');
  await k.press('ShiftLeft');
  await page.waitForFunction(()=>!practiceState()[8]);await k.down('ArrowUp');await k.up('Space');
  await page.waitForFunction(()=>document.querySelector('#km').textContent>0);
  await k.up('ArrowUp');await k.press('m');await page.waitForSelector('#atlas');await k.press('Escape');
  const [delta,hit]=await page.evaluate(()=>checkFence());
  assert.ok(hit&&delta<.16);
  const result=await page.evaluate(()=>practiceLap());
  console.log(result);
  assert.deepEqual([result.mode,result.check,result.elapsed],['pause',12,0]);
  assert.ok(result.d>1470&&result.maxJump<.2&&result.worst<4&&result.speed<=.32);
  assert.match(await page.innerText('#heading'),/完成新手教學/);
  await page.click('#accept');await page.waitForSelector('#menu');
  assert.equal((await page.evaluate(()=>practiceState()))[2],false);
  assert.ok(await page.evaluate(()=>garageBikeReady()));
  await page.click('#collect');assert.equal(await page.innerText('.allGlobes strong'),'0');
  assert.deepEqual(errors,[]);
  console.log('Passed tutorial controls, asphalt clearance, boundary, checkpoints, stop and collection exclusion')
 }finally{await browser.close()}
})();
