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
   window.practiceState=()=>[mode,check,!!plan.lesson,!!p.pilot,elapsed,!!record.ticket,!!record.trace,p.gear,p.neutral];
   window.checkFence=()=>{
    const q=at(span(33,.11));resetState(q.s);
    [p.x,p.z]=offset(q,7);p.vx=6;p.v=6;
    confineRide(step);showBoundary();
    return [nearest(p.x,p.z).dist-width(q.s),boundaryPanels[0].visible]
   };
   window.forward=()=>{
    const last=plan.targets.length-1;
    for(let i=0;i<=last;i++){
     const q=plan.targets[i];resetState(q.s);p.heading=q.heading;p.v=3;p.neutral=false;
     navigate(step);if(check!==min(i+1,last))throw Error('checkpoint '+i)
    }
    const rolling=mode;keys.ArrowDown=true;keys.Space=true;p.v=0;
    navigate(step);
    return [rolling,mode,check,elapsed,localStorage.length]
   };
   thumbnails();choose(0);`);
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:script}));
  await page.goto(require('node:url').pathToFileURL('dist/index.html').href);
  const k=page.keyboard;
  await page.click('#tutorial');await page.click('#accept');
  await page.waitForSelector('#hud');await page.waitForSelector('#countdown',{state:'hidden'});
  const audit=await page.evaluate(()=>roadAudit());console.log(audit);
  assert.equal(audit.stages,12);assert.ok(audit.length>1450&&audit.length<1510);
  assert.ok(audit.slope<.22&&audit.gap<.05&&audit.clearance>.7);
  assert.ok(await page.isVisible('#coach'));assert.ok(!await page.isVisible('#clock'));
  await k.press('u');await k.press('f');
  assert.deepEqual(await page.evaluate(()=>practiceState().slice(0,7)),['ride',0,true,false,0,false,false]);
  await k.down('Space');await k.press('ShiftLeft');
  await page.waitForFunction(()=>!practiceState()[8]);await k.down('ArrowUp');await k.up('Space');
  await page.waitForFunction(()=>document.querySelector('#km').textContent>0);
  await k.up('ArrowUp');await k.press('m');await page.waitForSelector('#atlas');await k.press('Escape');
  const [delta,hit]=await page.evaluate(()=>checkFence());
  assert.ok(hit&&delta<.16);
  const result=await page.evaluate(()=>forward());
  assert.deepEqual(result.slice(0,4),['ride','pause',12,0]);
  assert.match(await page.innerText('#heading'),/完成新手教學/);
  await page.click('#accept');await page.waitForSelector('#menu');
  assert.equal((await page.evaluate(()=>practiceState()))[2],false);
  await page.click('#collect');assert.equal(await page.innerText('.allGlobes strong'),'0');
  assert.deepEqual(errors,[]);
  console.log('Passed tutorial controls, asphalt clearance, boundary, checkpoints, stop and collection exclusion')
 }finally{await browser.close()}
})();
