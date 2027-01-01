// Run against the built game. Use real inputs, including a prior non-tutorial selection.
const {chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');

// The mannequin is drawn on the full-window WebGL canvas. A DOM box alone
// cannot tell whether its helmet or boots are behind the guide or orbit bar.
function inspectRider(){
 // Use the game's coordinate space even when a portrait browser rotates the game.
 window.checkGuideArea=()=>{
  const card=$('introCard'),box=gameRect(card),phase=$('introGuide').dataset.phase;
  const task=$('introGuide').dataset.task,spot=gameRect($('introSpot'));
  const overlaps=r=>box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top;
  if(['kitRack','kitPanel','kitBack'].includes(task)){
   if(overlaps(gameRect($('introSpot'))))return 'wardrobe highlight covered'
  }else if(washBay.guided){
   for(const id of ['washStation','drag','introSpot'])if(overlaps(gameRect($(id))))return 'wash guide covers '+id;
   const station=$('washStation');
   if(station.scrollHeight>station.clientHeight+1||station.scrollWidth>station.clientWidth+1)return 'wash panel overflow';
   if(!washBay.parked||washBay.spray.pressed||washBay.spray.force)return 'unexpected wash activity';
   const marker=$('carePoints').querySelector('button:not([hidden])');
   if(!!marker!==(task==='washOil'||task==='washRust'))return 'missing or stale care marker';
   if(marker&&(!marker.disabled||overlaps(gameRect(marker))||overlaps(gameRect(marker.lastElementChild))))return 'active or covered care marker'
  }else if(task==='beginnerRoute'||task==='lockRoute'){
   if(overlaps(gameRect($('routePane'))))return 'route guide covers route list'
  }else if(phase==='lobby'||phase==='tips'){
   if(box.left<gameRect($('spec')).left-1)return 'bike preview covered';
   for(const id of ['tools','launch','rack'])if(overlaps(gameRect($(id))))return 'covered '+id
  }else return;
  const targets=phase==='tips'?['list','cockpit']:['list','soundTools','kitOpen','kitRack','kitPanel','kitBack','wash','washFlow','washOil','washRust','washExit','tools','routeSelect','launch'];
  const id=task||targets[[...$('introSteps').children].findIndex(el=>el.classList.contains('now'))],r=gameRect($(id));
  if(id==='kitRack'){
   // The left safe inset and right padding are unequal. Check all nine buttons directly.
   const buttons=[...$(id).querySelectorAll('button')].map(gameRect);
   if(buttons.length!==9||buttons.some(b=>!b.width||!b.height||b.left<spot.left||b.right>spot.right||b.top<spot.top||b.bottom>spot.bottom))return 'rack highlight';
   return
  }
  if(getComputedStyle($(id)).visibility!=='visible'||r.width<1||r.height<1||Math.abs(spot.left+spot.right-r.left-r.right)>10||Math.abs(spot.top+spot.bottom-r.top-r.bottom)>10)return 'misaligned '+id
 };
 window.riderBounds=()=>{
  const r=models[selected].rider,point=V(),matrix=new T.Matrix4();
  const vp=new T.Matrix4().multiplyMatrices(studio.projectionMatrix,studio.matrixWorldInverse);
  let top=Infinity,bottom=-Infinity;
  for(const root of [r.torso,r.limbs])root.traverseVisible(obj=>{
   if(!obj.isMesh)return;
   const pos=obj.geometry.attributes.position;
   matrix.multiplyMatrices(vp,obj.matrixWorld);
   for(let i=0;i<pos.count;i++){
    point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
    const y=(1-point.y)*innerHeight*.5;
    top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
  });
  return {top,bottom,card:gameRect($('introCard')).bottom,bar:gameRect($('kitOrbit')).top}
 };
 window.rideOutfit=()=>models[selected].rider.items;
 window.washCondition=()=>[coats[selected],record.coat,dirtAmount.value];
 window.addMud=()=>{coats[selected]=.68;record.coat=dirtAmount.value=coats[selected]};
 window.look=()=>[rideLook.yaw,rideLook.pitch,rideLook.shoulder];
 const sections=[];
 function section(){
  const {from,end,logs,gates,bands}=record.station;
  return JSON.stringify([from,end.metres,...(logs||gates||bands||[]).map(v=>v.m)])
 }
 window.retryAll=()=>{
  for(let i=0;i<lessonItems.length;i++){
   retryLesson(i);
   const origin=along(plan.targets[i-1]?.metres||0);
   if(section()!==sections[i])throw Error('mismatched section '+i);
   if(i===legLesson&&!$('introText').textContent.includes('長按'))throw Error('leg instructions');
   if(i===liftLesson&&($('liftMethods')||$('introTitle').textContent!=='彈離合器孤輪'))throw Error('unexpected wheelie demo');
   $('introNext').click();
   if(mode!=='ride'||hypot(p.x-origin.x,p.z-origin.z)>.01||abs(delta(p.heading-origin.heading))>.01)throw Error('wrong entry '+i+' '+JSON.stringify([p.x,p.z,origin.x,origin.z]));
   record.practice[lessonItems[i][1]]=true;
   lessonStep(.8);
   if(check!==i)throw Error('shortened section '+i);
   const q=record.station.end;
   p.x=q.x;p.z=q.z;p.heading=q.heading;navigate(step);
   if(check!==plan.targets.length)throw Error('wrong exit '+i);
   p.finishShot=null;finishLesson()
  }
  return sections.length
 };
 // Cross every section at road speed with intentionally missing skills.
 window.rideCourse=()=>{
  if(mode!=='ride'||!orientationGuide.inCore)throw Error('unexpected course entry');
  const rider=p,markers=practiceMarkers.cones;
  markers.geometry.computeBoundingBox();
  const {min:bottom,max:top}=markers.geometry.boundingBox;
  if(abs(bottom.y)>.001||abs(top.y-.5)>.001||abs(top.x-bottom.x-.47)>.001)throw Error('traffic cone proportions');
  const progress=[];
  started=true;
  p.stalled=p.ignitionPending=p.neutral=false;
  p.v=5;p.gear=2;p.rpm=3900;keys.ArrowUp=.42;
  for(let i=0;i<plan.targets.length;i++){
   if(sections.length===i)sections.push(section());
   const {end}=record.station;
   const q=along(end.metres-.1);
   p.x=q.x;p.z=q.z;p.heading=q.heading;
   updateGuide(0);
   if(activeFlag.visible||!practiceMarkers.visible||markers.count<12||markers!==practiceMarkers.cones)throw Error('markers '+i);
   // Hit each center cone instead of following the weaving line.
   for(const {a} of record.station.gates||[]){
    p.x=a.x;p.z=a.z;p.heading=a.heading;navigate(step);
    p.x+=a.fx;p.z+=a.fz;navigate(step);
    if(check!==i||record.practice.gates)throw Error('wrong cone credit')
   }
   p.x=end.x;p.z=end.z;p.heading=end.heading;navigate(step);
   if(check!==i+1||$('introGuide').open||!$('countdown').hidden)throw Error('interrupted '+i);
   if(i<plan.targets.length-1&&(mode!=='ride'||p!==rider||p.v!==5||p.gear!==2||p.rpm!==3900||keys.ArrowUp!==.42||
      p.x!==end.x||p.z!==end.z||p.heading!==end.heading))throw Error('vehicle reset '+i);
   progress.push(check)
  }
  if(record.practice.restart||record.practice.gates)throw Error('unearned skills');
  return progress
 }
}
async function tour(browser,mobile,width,height,reduced,edge=0){
 const page=await browser.newPage({...mobile&&devices['iPhone 13'],viewport:{width,height},
  reducedMotion:reduced?'reduce':'no-preference'});
 const errors=[],prefix=width+'x'+height;
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))});
 page.setDefaultTimeout(30000);
 const js=readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',match=>'('+inspectRider.toString()+')();'+match);
 await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:js}));
 const session=await page.context().newCDPSession(page);
 if(edge){
  const insets=width>height?{left:edge,right:edge,top:0,bottom:21}:{left:0,right:0,top:edge,bottom:34};
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets})
 }
 const press=selector=>mobile?page.tap(selector):page.click(selector);
 const saved=()=>page.evaluate(()=>localStorage.getItem('ghk/rider-kit/2'));
 async function checkRotation(phase,name){
  if(width!==844)return;
  for(const [w,h,inset] of [[812,295,44],[568,320,0],[390,844,47],[844,390,47]]){
   await page.setViewportSize({width:w,height:h});
   await session.send('Emulation.setSafeAreaInsetsOverride',{insets:w>h?
    {left:inset,right:inset,top:0,bottom:inset?21:0}:{left:0,right:0,top:inset,bottom:34}});
   if(w<h){await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));continue}
   await page.waitForSelector('#turnPrompt',{state:'detached'});
   await inspect(phase,name+'-'+w)
  }
 }
 async function fittingTour(){
  await step('kitOpen');
  assert.equal(await page.innerText('#introNumber'),'03 / 14');
  await press('#kitOpen');await step('kitRack');
  assert.match(await page.innerText('#introTitle'),/導覽後.*標籤.*編號/);
  const snapshot=()=>page.evaluate(()=>[rideOutfit(),...['kitRack','kitOptions','kitColors'].map(id=>
   document.querySelector('#'+id+' button[aria-pressed=true]').outerHTML.split('>')[0])]);
  const current=await snapshot(),initial=await saved();
  for(const id of ['kitRack','kitPanel','kitBack']){
   if(id!=='kitRack')await step(id);
   assert.ok(await page.isHidden('#introPreference'));
   assert.ok(await page.isDisabled('#kitApply'));
   if(id==='kitPanel'&&width===844){
    await page.setViewportSize({width,height:295});await step(id,'short');
    await page.setViewportSize({width,height});await step(id,'restore')
   }
   await page.keyboard.press('Escape');await page.keyboard.press('ArrowLeft');
   // Try real taps and synthetic clicks on the rack, model, paint and save.
   for(const selector of ['#kitLabels div:nth-of-type(2) button','#kitRack button:nth-child(2)','#kitOptions button:nth-child(2)','#kitColors button:nth-child(2)','#kitApply']){
    const el=page.locator(selector),r=await el.boundingBox();
    await (mobile?page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2):page.mouse.click(r.x+r.width/2,r.y+r.height/2));
    await el.evaluate(b=>b.click())
   }
   if(id!=='kitBack')await page.evaluate(()=>document.querySelector('#kitBack').click());
   assert.equal(await page.getAttribute('#introGuide','data-task'),id);
   assert.deepEqual(await snapshot(),current);
   assert.equal(await saved(),initial);
   await press(id==='kitBack'?'#kitBack':'#introNext')
  }
  await page.waitForSelector('#introGuide[data-task=wash][open]');
  assert.ok(await page.isHidden('#wardrobe'));
  assert.equal(await page.innerText('#introTitle'),'去洗車');
  assert.equal(await saved(),initial)
 }
 async function washTour(){
  await step('wash');
  assert.equal(await page.innerText('#introNumber'),'07 / 14');
  if(width===812||width===667)await page.evaluate(()=>addMud());
  const initial=await page.evaluate(()=>washCondition());
  await press('#wash');
  for(const id of ['washFlow','washOil','washRust','washExit']){
   await step(id);
   assert.equal(await page.locator('#washFlow button').count(),initial[0]<.15?4:6);
   assert.equal(await page.locator('#washStation button:enabled').count(),id==='washExit'?1:0);
   assert.equal(await page.locator('#washTurn button:enabled').count(),0);
   assert.ok(await page.isHidden('#introPreference'));
   await page.keyboard.press('Escape');await page.keyboard.press('ArrowLeft');
   for(const selector of ['#washFlow button','#washConfirm','#carePoints button',...(id==='washExit'?[]:['#washExit'])]){
    const el=page.locator(selector).first();
    if(!await el.isVisible())continue;
    const r=await el.boundingBox();
    await (mobile?page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2):page.mouse.click(r.x+r.width/2,r.y+r.height/2));
    await el.evaluate(b=>b.click())
   }
   assert.equal(await page.getAttribute('#introGuide','data-task'),id);
   assert.equal(await page.evaluate(()=>document.getElementById('washProgress').value),0);
   assert.deepEqual(await page.evaluate(()=>washCondition()),initial);
   await press(id==='washExit'?'#washExit':'#introNext')
  }
  await page.waitForSelector('#introGuide[data-phase=lobby]:not([data-task])[open]');
  assert.ok(await page.isHidden('#washStation'));
  assert.equal(await page.innerText('#introTitle'),'車庫工具列');
  assert.deepEqual(await page.evaluate(()=>washCondition()),initial);
  assert.ok(await page.evaluate(()=>!document.querySelector('#menu').inert&&!document.querySelector('#wash').closest('[inert]')))
 }
 async function step(id,phase=id){
  await page.waitForSelector('#introGuide[data-task="'+id+'"]');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const issue=await page.evaluate(id=>{
   const target=document.getElementById(id),rect=e=>e.getBoundingClientRect();
   const card=document.querySelector('#introCard'),c=rect(card),bounds=rect(document.querySelector('#introBounds'));
   const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   const fitting=['kitRack','kitPanel','kitBack'].includes(id);
   if(id==='beginnerRoute'||id==='lockRoute'){
    const scroll=document.getElementById('routeScroll'),brief=document.getElementById('routeBrief');
    if(scroll.scrollHeight>scroll.clientHeight+1||scroll.scrollWidth>scroll.clientWidth+1)return 'route list clipped';
    if(!brief.offsetHeight||rect(brief).bottom>rect(scroll).bottom+1||brief.offsetHeight>1.5*parseFloat(getComputedStyle(brief).fontSize))return 'route summary clipped or wrapped';
    if(id==='lockRoute'&&!document.getElementById('planNums').innerText.includes('新手主線'))return 'summary not updated'
   }
   const preview=['kitRack','kitPanel','washFlow','washOil','washRust'].includes(id);
   if(!!target.closest('[inert]')!==preview)return 'wrong lock '+id;
   if(preview!==!!document.querySelector('#introNext').offsetWidth)return 'wrong next '+id;
   if(c.top<bounds.top-1||c.left<bounds.left-1||c.bottom>bounds.bottom+1||c.right>bounds.right+1)return 'bounds '+JSON.stringify(c);
   for(const el of [card,document.querySelector('#introCopy')]){
    if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)return 'overflow '+el.id
   }
   for(const el of fitting?document.querySelectorAll('#kitStage,#kitRack,#kitPanel,#kitOrbit'):[target]){
    if(overlaps(c,rect(el)))return 'covered '+el.id
   }
   if(fitting){
    for(const el of document.querySelectorAll('#wardrobe button')){
     if((el.id==='kitBack'&&id==='kitBack')===!!el.closest('[inert]'))return 'unexpected input state '+el.outerHTML.slice(0,80)
    }
    const p=riderBounds();
    if(!(p.top>p.card&&p.bottom<p.bar&&p.top<p.bottom))return 'rider '+JSON.stringify(p);
    const tags=[...document.querySelectorAll('#kitLabels div')].map(rect);
    if(tags.some((a,i)=>tags.slice(i+1).some(b=>overlaps(a,b))))return 'labels overlap'
   }
   const buttons=target.matches('button')?[target]:[...target.querySelectorAll('button:not(:disabled)')];
   for(const el of [...buttons,document.querySelector('#introSkip'),document.querySelector('#introNext')]){
    if(!el.offsetWidth||el.closest('[inert]')||el.closest('#kitColors')&&el!==document.querySelector('#kitColors button[aria-pressed=true]'))continue;
    const b=rect(el),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    if(!el.contains(hit))return 'cannot tap '+(el.id||el.innerText)+' under '+hit?.id
   }
   if(document.querySelector('#introSkip').offsetWidth)return 'unexpected skip'
   return checkGuideArea()
  },id);
  assert.ok(!issue,prefix+' '+phase+' '+issue);
  if(process.env.GUIDE_SHOTS){
   await page.waitForTimeout(210);
   await page.screenshot({path:'dist/guide-'+width+'-'+phase+'.png',scale:'css'})
  }
  console.log(prefix,phase)
 }
 async function inspect(phase,name){
  await page.waitForSelector('#introGuide[open][data-phase="'+phase+'"]');
  await page.waitForTimeout(250);
  const problem=await page.evaluate(phase=>{
   const rect=id=>document.getElementById(id).getBoundingClientRect();
   const c=rect('introCard'),s=rect('introSpot'),b=rect('introBounds');
   if(c.left<b.left-1||c.top<b.top-1||c.right>b.right+1||c.bottom>b.bottom+1)return 'card bounds';
   if(phase!=='welcome'&&(!s.width||!s.height||c.left<s.right&&c.right>s.left&&c.top<s.bottom&&c.bottom>s.top))return 'spot blocked';
   if(!!rect('introSkip').width!==(phase==='welcome'))return 'skip visibility';
   for(const id of ['introCopy','introCard','introSkip','introDismiss','introBack','introNext','introPreference']){
    const el=document.getElementById(id);
    if(!el.offsetWidth)continue;
    if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)return 'overflow '+id+' '+el.scrollWidth+'x'+el.scrollHeight+' in '+el.clientWidth+'x'+el.clientHeight;
    const r=rect(id);
    if(el.matches('button,label')&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return 'blocked '+id
   }
   return checkGuideArea()
  },phase);
  assert.ok(!problem,prefix+' '+name+' '+problem);
  if(process.env.GUIDE_SHOTS){
   await page.waitForTimeout(180);
   await page.screenshot({path:'dist/guide-'+width+'-'+name+'.png',scale:'css'})
  }
 }
 async function routeTour(){
  const before=await page.innerText('#routeLabel');
  await step('routeSelect');assert.equal(await page.innerText('#introNumber'),'13 / 14');
  await press('#routeSelect');await step('beginnerRoute');
  assert.ok(await page.isVisible('#planner'));
  assert.equal(await page.innerText('#beginnerRoute .shortRoute'),'新手主線');
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#planner'));
  assert.ok(await page.locator('#lessonRoute').evaluate(el=>!!el.closest('[inert]')));
  await press('#beginnerRoute');await step('lockRoute');
  assert.equal(await page.getAttribute('#beginnerRoute','aria-pressed'),'true');
  assert.equal(await page.textContent('#routeLabel'),before);
  await press('#lockRoute');
  await page.waitForSelector('#introGuide[data-phase=lobby]:not([data-task])[open]');
  assert.ok(await page.isHidden('#planner'));assert.equal(await page.innerText('#routeLabel'),'新手主線');
  assert.equal(await page.innerText('#introNumber'),'14 / 14')
 }
 async function browse(phase,first=0){
  await page.waitForSelector('#introGuide[open][data-phase="'+phase+'"]');
  const n=await page.locator('#introSteps i').count();
  assert.equal(n,14);
  await page.keyboard.press('Escape');
  for(let i=first;i<n;i++){
   if(phase==='lobby'&&i===2){
    await fittingTour();
    i+=3;
    continue
   }
   if(phase==='lobby'&&i===6){
    await washTour();
    i+=4;
    continue
   }
   if(phase==='lobby'&&i===12){await routeTour();continue}
   await inspect(phase,phase+i);
   assert.equal(await page.isVisible('#introPreference'),phase==='lobby'&&i===n-1);
   if(i===1){
    await press('#introBack');assert.match(await page.innerText('#introNumber'),/^01/);
    await press('#introNext')
   }
   assert.equal(await page.innerText('#introNumber'),String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0'));
   if(phase==='lobby'&&i===11&&!mobile){
    await page.keyboard.press('ArrowLeft');
    await washTour();
    await inspect('lobby','returnToTools')
   }
   if(phase==='lobby'&&i===n-1){
    await press('#introPreference');await press('#introBack');
    assert.ok(await page.isHidden('#introPreference'));
    await routeTour();assert.equal(await page.isChecked('#introHide'),first>0)
   }
   await press('#introNext')
  }
  console.log(prefix,phase,'passed')
 }
 try{
  await page.goto(pathToFileURL('dist/index.html').href);
  if(mobile&&width<height){
   await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
   await page.setViewportSize({width:height,height:width});
   await page.waitForSelector('#turnPrompt',{state:'detached'})
  }
  await page.waitForSelector('#introSkip',{timeout:90000});
  await inspect('welcome','welcome');
  await checkRotation('welcome','entry');
  assert.doesNotMatch(await page.innerText('#introGuide'),/\d|核心騎乘|關卡|系統|無法|導覽/);
  assert.match(await page.innerText('#introNext'),/開始騎乘/);
  if(!mobile){
   await press('#introSkip');
   // A returning rider keeps their existing outfit throughout the tour.
   await press('#kitOpen');await page.waitForSelector('#menu.dressing:not([inert])');
   await press('#kitRack button:nth-child(2)');await press('#kitOptions button:nth-child(2)');
   await press('#kitApply');await page.waitForSelector('#wardrobe:not([inert])');
   assert.ok(await saved());await press('#kitBack');await page.waitForSelector('#menu:not(.dressing):not([inert])');
   await press('#routeSelect');await press('#twForest');
   await press('#routes [data-route="1"]');await press('#lockRoute');
   await press('#keys');await press('#introReplay');await inspect('welcome','replay')
  }
  const before=await saved(),outfit=await page.evaluate(()=>rideOutfit());
  const startTrip=async()=>{
   await press('#introNext');
   if(mobile&&await page.isHidden('#hud'))await page.waitForSelector('#chooseArrows:visible,#hud:visible',{timeout:120000});
   if(await page.isVisible('#chooseArrows'))await press('#chooseArrows');
   await page.waitForSelector('#hud:visible',{timeout:120000});
   assert.ok(await page.isHidden('#introGuide'));
   assert.ok(await page.isHidden('#planner'));
   assert.equal(await page.textContent('#routeLabel'),'新手教學');
   assert.doesNotMatch(await page.innerText('#lessonTitle'),/\d+ \/ \d+/);
   assert.deepEqual(await page.evaluate(()=>rideOutfit()),outfit);
   assert.equal(await saved(),before);
   assert.ok(await page.isVisible('#home'))
  };
  await startTrip();
  if(!mobile){
   await press('#home');await press('#confirmOK');await page.waitForSelector('#menu');
   assert.ok(await page.isHidden('#introGuide'));
   await press('#keys');await press('#introReplay');await startTrip()
  }
  if(width===844||!mobile){
   await press('#pause');await page.waitForSelector('#pauseKeys');
   assert.ok(await page.isVisible('#pauseHome'));
   await press('#pauseKeys');await press('#introReplay');
   await page.waitForSelector('#introGuide[open].briefing');
   assert.ok(await page.isHidden('#introSkip'));await press('#introNext')
  }
  if(!mobile){
   const mouse=page.mouse;
   await mouse.move(550,350);await mouse.down();await mouse.move(1000,220);
   await page.waitForFunction(()=>look()[0]>2.25&&look()[1]>.5&&look()[2]>.94);
   await mouse.up();await page.waitForFunction(()=>look().every(v=>Math.abs(v)<.01));
   await page.keyboard.press('v');
   await mouse.move(550,350);await mouse.down();await mouse.move(760,290);await mouse.up();
   await page.waitForFunction(()=>look()[0]>1.6);
   await page.waitForTimeout(400);assert.ok((await page.evaluate(()=>look()))[0]>1.6);
   await page.keyboard.press('v');console.log('mouse return and orbit passed')
  }
  assert.deepEqual(await page.evaluate(()=>rideCourse()),Array.from({length:11},(_,i)=>i+1));
  await page.waitForSelector('#lapWelcome');
  assert.equal(await page.innerText('#heading'),'新手教學已完成');
  for(const selector of ['#heading','#viewPractice','#accept']){
   const rect=await page.locator(selector).boundingBox();
   assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,selector)
  }
  assert.ok(await page.isHidden('#introGuide'));assert.ok(await page.isHidden('#lessonReport'));
  assert.equal(await page.innerText('#accept'),'回到車庫');
  if(process.env.GUIDE_SHOTS)await page.screenshot({path:'dist/guide-'+width+'-lap.png',scale:'css'});
  if(!mobile||width===844){
   await press('#viewPractice');await page.waitForSelector('#lessonReport');
   assert.equal(await page.evaluate(()=>retryAll()),11);
   console.log(prefix,'all 11 single sections match full course')
  }
  async function enterTour(){
   await press('#accept');
   await page.waitForSelector('#menu:visible');
   await page.waitForSelector('#introGuide[open][data-phase=handoff]');
   assert.match(await page.innerText('#introTitle'),/新手教學完成/);
   assert.equal(await page.innerText('#introNext'),'開始介面導覽');
   if(process.env.GUIDE_SHOTS)await page.screenshot({path:'dist/guide-'+width+'-handoff.png',scale:'css'});
   await press('#introNext');await page.waitForSelector('#introGuide[open][data-phase=tips]');
   assert.match(await page.innerText('#introTitle'),/挑一台喜歡的車/)
  }
  await enterTour();
  for(let n=0;n<2;n++){
   await inspect('tips','tips'+n);
   await checkRotation('tips','tips'+n);
   assert.ok(await page.isHidden('#introPreference'));
   assert.equal(await page.locator('#introSteps i').count(),14);
   assert.ok(await page.isVisible('#introDismiss'));
   if(n===1)await press('#cockpit');
   await press('#introNext')
  }
  await browse('lobby',2);
  assert.ok(await page.isHidden('#introGuide'));
  assert.equal(await saved(),before);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/garage-tour')),'hidden');
  await press('#keys');await press('#introReplay');await press('#introSkip');
  assert.ok(await page.isHidden('#introGuide'));
  await press('#keys');await press('#garageReplay');await browse('lobby');
  assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/garage-tour')),null);
  // Clicks outside the card, changing bikes and using the highlighted controls keep tips open.
  if(width===844||!mobile){
   await press('#keys');await press('#introReplay');await startTrip();
   await page.evaluate(()=>rideCourse());await page.waitForSelector('#lapWelcome');await enterTour();
   await inspect('tips','dismiss');
   await (mobile?page.touchscreen.tap(12,12):page.mouse.click(12,12));
   await page.evaluate(()=>document.getElementById('introNext').blur());
   assert.ok(await page.isVisible('#introGuide'));
   assert.equal(await page.locator('#introSteps .now').evaluate(e=>e.previousElementSibling===null),true);
   if(mobile){
    await press('#introNext');await press('#cockpit');
    assert.equal(await page.getAttribute('#cockpit','aria-pressed'),'true');
    await press('#cockpit')
   }else{
    const selection=()=>page.locator('#list .selected').innerText(),old=await selection();
    await page.keyboard.press('ArrowRight');assert.notEqual(await selection(),old);
    await page.keyboard.press('ArrowLeft');assert.equal(await selection(),old)
   }
   assert.ok(await page.isVisible('#introGuide'));
   await press('#introDismiss');
   assert.ok(await page.isHidden('#introGuide'));
   assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/garage-tour')),null)
  }
  // Normal editing and storage errors are still available after the guide closes.
  await press('#kitOpen');await page.waitForSelector('#menu.dressing:not([inert])');
  await press('#kitRack button:nth-child(4)');
  await press('#kitOptions button:nth-child(2)');
  await press('#kitColors button:nth-child(2)');
  assert.ok(await page.isEnabled('#kitApply'));
  if(width===667){
   await page.evaluate(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
     if(key==='ghk/rider-kit/2')throw new DOMException('full','QuotaExceededError');
     return set.call(this,key,value)
    }
   });
   await press('#kitApply');await page.waitForSelector('#kitError');
   assert.equal(await saved(),before)
  }else{
   const part=Number(await page.getAttribute('#kitOptions','data-part'));
   const item=await page.getAttribute('#kitOptions button[aria-pressed=true]','data-model');
   const paint=await page.getAttribute('#kitColors button[aria-pressed=true]','data-finish');
   await press('#kitApply');await page.waitForSelector('#wardrobe:not([inert])');
   const data=JSON.parse(await saved());
   assert.equal(data.gear[part-1],item);
   assert.equal(data.finishes[part][item],paint)
  }
  assert.deepEqual(errors,[]);
  console.log(prefix,'direct start, optional results, garage tips and manual tour passed')
 }catch(error){
  console.error(await page.evaluate(()=>[document.querySelector('#introGuide').dataset.task,document.querySelector('#introTitle').innerText]));
  await page.screenshot({path:'dist/departure-'+width+'.png',scale:'css'});throw error
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const [mobile,w,h,reduced,edge] of [[true,844,390,false,47],[true,812,295,false,44],[true,932,430,false,59],
   [true,667,375,true],[true,568,320,true],[true,390,844,false,47],[false,1366,768,false]]){
   if(!process.argv[2]||process.argv.slice(2).includes(String(w)))await tour(browser,mobile,w,h,reduced,edge)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
