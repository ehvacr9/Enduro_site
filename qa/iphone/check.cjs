// Real WebKit, built game, offline fixtures. No production requests or saved player data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
process.chdir(path.resolve(__dirname,'../..'));
const localBrowsers=path.resolve('node_modules/.pw-browsers');
if(fs.existsSync(localBrowsers))process.env.PLAYWRIGHT_BROWSERS_PATH??=localBrowsers;
const {webkit,devices}=require('playwright');
const academyOnly=process.argv.includes('--academy');
const mapsOnly=process.env.QA_COAST==="1"||process.argv.includes('--maps');
const filter=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
const flightOnly=process.env.QA_FOREST_FLIGHT_ONLY==='1';
const guideOnly=process.env.QA_GUIDE_ONLY==='1';
const out=flightOnly?'test-results/iphone/forest-flight':guideOnly?'test-results/iphone/guide':process.env.QA_ZHONGKENG_ONLY==='1'?'test-results/iphone/zhongkeng':academyOnly?'test-results/iphone/academy':mapsOnly?'test-results/iphone/maps':'test-results/iphone'+(filter?'/'+filter:'');
const origin='https://guanghua-enduro-beta.fairaura1.chatgpt.site';
// CSS pixels available to the page, after browser chrome. Reserve physical insets
// only where content actually extends underneath a cutout or the home indicator.
const profiles={
 app:['iPhone 12',[390,844,47,34],[844,390,47,21]],
 se:['iPhone SE (3rd gen)',[667,295],[375,548]],
 iphone12:['iPhone 12',[390,664],[844,304,47,21]],
 max:['iPhone 15 Pro Max',[932,380,59,21],[430,739]]
};
function viewport([width,height,edge=0,end=0]){
 const turned=width<height;
 return {width,height,turned,top:turned?edge:0,right:turned?0:edge,bottom:end,left:turned?0:edge}
}
const sides=['top','right','bottom','left'];
function setInsets(v){
 for(const key of ['top','right','bottom','left'])document.documentElement.style.setProperty('--test-'+key,v[key]+'px')
}
const report={runs:[]};
function preview(v){
 // Show the rider's orientation. The original PNG preserves the physical viewport.
 const angle=(v.turned?-90:0)+(v.flipped?180:0);
 const w=Math.max(v.width,v.height),h=Math.min(v.width,v.height);
 return '<a href="'+v.file+'" style="aspect-ratio:'+w+'/'+h+'"><img loading="lazy" alt="'+v.name+'" src="'+v.file+
  '" style="width:'+100*v.width/w+'%;transform:translate(-50%,-50%) rotate('+angle+'deg)"></a>'
}
function save(){
 fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
 const html=report.runs.map(r=>'<h2>'+r.id+' · '+r.device+' · '+r.views.length+' 張截圖 · '+(r.taps??'…')+' 次觸控</h2><pre>'+escapeText(r.errors.join('\n'))+'</pre><div>'+
 r.views.map(v=>'<figure class="'+(v.issues.length?'bad':'')+'"><figcaption>'+v.name+' · '+v.width+' × '+v.height+' · '+v.controls+' 個控制項</figcaption>'+
 preview(v)+'<pre>'+escapeText(v.issues.join('\n'))+'</pre></figure>').join('')+'</div>').join('');
 fs.writeFileSync(out+'/index.html','<!doctype html><meta charset="utf-8"><title>iPhone WebKit · 台灣越野錄</title><style>body{background:#0a1718;color:#ecf7eb;font:15px system-ui;margin:24px}div{display:flex;flex-wrap:wrap;gap:14px}figure{background:#1a2e31;margin:0;padding:12px;width:min(94%,490px);border:1px solid #245444}a{display:block;position:relative;margin-top:10px}img{position:absolute;left:50%;top:50%}.bad{border-color:coral}pre{color:#ffbda7;white-space:pre-wrap}h2{color:#74e2ca}</style><h1>WebKit '+report.engine+' · '+report.version+'</h1>'+html);
}
function escapeText(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}

// Executed inside the page. Compare in physical coordinates, including CSS rotation.
function audit({v,scope,required,extra}){
 const issues=[],controls=[],boxes=[];
 const visible=e=>e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility==='visible';
 const label=e=>e.id||e.dataset.control||e.getAttribute('aria-label')||e.textContent.trim().slice(0,12)||e.className||e.tagName;
 const near=(a,b)=>Math.abs(a-b)<=1;
 const scene=document.querySelector('#scene,#survey canvas:not([hidden])').getBoundingClientRect();
 if(!near(scene.left,0)||!near(scene.top,0)||!near(scene.width,v.width)||!near(scene.height,v.height))issues.push('canvas '+JSON.stringify(scene));
 if(v.screenHeight&&scope!=='#survey'){
  // Measure the game surface and the clipped host separately, before any rotation.
  for(const id of ['back','menu']){
   const r=document.getElementById(id).getBoundingClientRect();
   if(!near(r.top,0)||!near(r.left,0)||!near(r.height,v.height)||!near(r.width,v.width))issues.push(id+' cold launch coverage')
  }
  for(const id of ['prev','next','start','keys']){
   const r=document.getElementById(id).getBoundingClientRect();
   if(!r.width||r.top<v.top-1||r.bottom>v.height+1)issues.push(id+' outside cold launch window')
  }
  if(!document.querySelector('meta[name=viewport]').content.includes('viewport-fit=cover'))issues.push('viewport fit not restored')
 }
 if(document.querySelector('[data-fullscreen]:not(#full)'))issues.push('unexpected fullscreen button');
 if((getComputedStyle(document.documentElement).getPropertyValue('--game-rotated').trim()==='1')!==false)issues.push('orientation');
 const root=document.querySelector(scope);
 if(!visible(root))return {issues:[...issues,'hidden '+scope],controls:0};
 for(const list of root.querySelectorAll('.touchScroll,#roomList,.lessonNotes')){
  if(visible(list)&&list.scrollWidth>list.clientWidth+2)issues.push(label(list)+' horizontal overflow');
 }
 for(const q of required.split(' ').filter(Boolean))if(!visible(document.querySelector(q)))issues.push('missing '+q);
 const nodes=new Set(root?.querySelectorAll('button,input,select,a[href],[role=slider],[role=button]'));
 if(extra)document.querySelectorAll(extra).forEach(e=>nodes.add(e));
 if(scope==='#hud'&&visible(root.querySelector('#course'))){
  const c=root.querySelector('#course').getBoundingClientRect(),d=root.querySelector('#dash').getBoundingClientRect();
  if(v.turned?c.top<d.bottom:!near(c.top,d.top))issues.push('instructions below top row');
  if(!near((c.left+c.right)/2,v.width/2))issues.push('route information off center');
 }
 if(scope==='#hud'&&!root.matches('.training,.folded')){
  const course=root.querySelector('#course'),tools=root.querySelector('#timebox');
  const c=course.getBoundingClientRect(),t=tools.getBoundingClientRect();
  if(c.width<180||(v.turned?c.top<t.bottom:c.right>t.left-4))issues.push('route information too narrow or crowded');
  // Long names plus a turn cue should fit in the same three rows as the start.
  const samples={segment:'鬼爪 XC・回大電塔',road:'塔下硬土 +19% 離合器 待發動',targetDist:'CP 23　415 m　↰ 萊爾富上坡'};
  const clone=course.cloneNode(true);
  clone.style.visibility='hidden';
  for(const [id,text] of Object.entries(samples))clone.querySelector('#'+id).textContent=text;
  root.append(clone);
  try{
   if(clone.offsetHeight>course.offsetHeight+1||clone.scrollWidth>clone.clientWidth+1)issues.push('long route labels wrap or clip');
  }finally{clone.remove()}
 }
 if(scope==='#menu'&&!root.classList.contains('washing')){
  const card=document.querySelector('#list .selected')?.getBoundingClientRect(),list=document.querySelector('#list').getBoundingClientRect();
  if(!card||card.left<list.left-1||card.top<list.top-1||card.right>list.right+1||card.bottom>list.bottom+1)issues.push('selected motorcycle clipped')
 }
 for(const e of nodes){
  if(!visible(e)||e.closest('[inert]'))continue;
  const id=label(e),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const hit=e.matches('button,input,select,a[href],[role=slider],[role=button],#airTouch,#airMini');
  // Offscreen items in genuinely scrollable lists are not permanently clipped controls.
  let skipped=false;
  for(let p=e.parentElement;p&&p!==root.parentElement;p=p.parentElement){
   const s=getComputedStyle(p),b=p.getBoundingClientRect();
   const scrollX=/auto|scroll/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+1;
   const scrollY=/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+1;
   if(((scrollX)&&(r.left<b.left-1||r.right>b.right+1))||
      ((scrollY)&&(r.top<b.top-1||r.bottom>b.bottom+1)))skipped=true
  }
  if(skipped&&!required.split(' ').some(q=>q&&e.matches(q)))continue;
  if(r.left<v.left-1||r.right>v.width-v.right+1||r.top<v.top-1||r.bottom>v.height-v.bottom+1)
   issues.push(id+' edge '+[r.left,r.top,r.right,r.bottom].map(Math.round).join(','));
  if(e.tagName==='SELECT'&&getComputedStyle(e).appearance!=='none')issues.push(id+' native select');
  if(hit){
   controls.push(id);
   if(!e.disabled&&getComputedStyle(e).pointerEvents!=='none'){
    const top=document.elementFromPoint(x,y);
    if(!e.contains(top))issues.push(id+' hidden by '+(top?label(top):'viewport'))
   }
   if(e.matches('button')&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2))
    issues.push(id+' overflow '+[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
  }
  for(const b of boxes){
   if(e.contains(b.e)||b.e.contains(e))continue;
   const w=Math.min(r.right,b.r.right)-Math.max(r.left,b.r.left),h=Math.min(r.bottom,b.r.bottom)-Math.max(r.top,b.r.top);
   if(w>2&&h>2)issues.push(id+' overlaps '+b.id+' '+Math.round(w)+'×'+Math.round(h))
  }
  boxes.push({id,e,r})
 }
 if(scope==='#inTransit'){
  if(controls.length||!visible(root)||!root.textContent.includes('前往中'))issues.push('invalid transfer screen')
 }else if(!controls.length)issues.push('no visible controls');
 // The native top-layer dialog stays upright even if the game underneath is flipped.
 return {issues,controls:controls.length,flipped:document.documentElement.classList.contains('rideFlipped')}
}

// Windows WebKit screenshots omit accelerated layers. Copy the original WebGL
// frame at capture time, in its original stacking context. Never change hit testing.
function copyFrame(){
 const el=document.querySelector('#scene,#terrain3d'),s=getComputedStyle(el);
 if(!el.clientWidth||s.display==='none')return false;
 const mirror=document.createElement('canvas');
 mirror.width=el.width;mirror.height=el.height;mirror.id='qa-frame';
 for(const k of ['position','top','left','width','height','zIndex','opacity','transform','visibility','filter'])mirror.style[k]=s[k];
 mirror.style.pointerEvents='none';
 const ctx=mirror.getContext('2d');
 ctx.drawImage(el,0,0);
 const thumb=document.createElement('canvas');
 thumb.width=48;thumb.height=24;
 const t=thumb.getContext('2d');t.drawImage(mirror,0,0,48,24);
 const data=t.getImageData(0,0,48,24).data;
 if(!data.some((n,i)=>i%4===3&&n>20))return false;
 el.after(mirror);return true
}
async function exercise(browser,id,[device,...sizes]){
 const views=sizes.map(viewport);
 const descriptor=devices[device],run={id,device,views:[],errors:[]};
 report.runs.push(run);
 // The iPhone 12 Home Screen may expose 797 of its 844 points at startup.
 let current=id==='app'?{...views[0],screenHeight:views[0].height,height:views[0].height-views[0].top,bottom:0}:views[0];
 const dimensions=({width,height})=>({width,height});
 const page=await browser.newPage({...descriptor,viewport:dimensions(current),screen:descriptor.screen||descriptor.viewport});
 page.setDefaultTimeout(12000);
 const fault=msg=>{if(!run.errors.includes(msg)){run.errors.push(msg);console.error(id,msg)}};
 page.on('pageerror',e=>fault(e.message+' '+e.stack?.slice(0,270)));
 page.on('crash',()=>fault('WebKit page crashed'));
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/Error|unavailable|失敗|尚未就緒/.test(m.text()))fault(m.text().slice(0,300))});
 page.on('requestfailed',r=>fault('request failed '+r.url().slice(0,140)));
 await page.route(/^https?:/,route=>{
  const url=new URL(route.request().url()),key=url.pathname.slice(1)||'index.html';
  if(process.env.QA_LINKOU==='1'&&url.origin===origin&&/^(vendor\/three\.min\.js|src\/world-geo\.js|world\/linkou\/(index\.html|viewer\.js|overview\.js|arteries\.js|roads\/\d+-\d+\.js))$/.test(key))return route.fulfill({path:key});
  if(url.origin!==origin||!/^(index\.html|guide\.html|forest-relief\.png|styles\.css|game\.js|three\.min\.js|previews\/\d+\.webp)$/.test(key)){
   fault('unexpected request '+url.pathname);return route.fulfill({status:404})
  }
  // Playwright doesn't expose iOS hardware insets. Supply the physical values
  // where WebKit reads env(), leaving all production mapping and CSS rules intact.
  if(key==='styles.css'){
   const vars=sides.map(k=>'--test-'+k+':'+current[k]+'px').join(';');
   const css=fs.readFileSync('dist/styles.css','utf8').replace(/env\(safe-area-(?:max-)?inset-(top|right|bottom|left)\s*(?:,\s*0px)?\)/g,'var(--test-$1,0px)');
   return route.fulfill({contentType:'text/css',body:':root{'+vars+'}\n'+css})
  }
  if(key==='game.js'){
   // Local QA only. Enter the actual single-practice and finish handlers without a full lap.
   const body=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',
    `window.qaPlanView=()=>({mode,scale:scout.scale,fit:scout.fit,full:scout.full,x:scout.x,z:scout.z});
    window.qaForestStart=()=>({x:scout.spawn.x,z:scout.spawn.z});window.qaRide=()=>({mode,gear:p.neutral?0:p.gear,ready:!p.stalled&&!p.cranking&&!p.shift,elapsed:trip.metres,x:p.x,z:p.z,v:p.v,beat:countNumber,eye:airCam.position.toArray(),yaw:flight.yaw,pitch:flight.pitch});
    window.qaDrill=key=>{pauseRide();check=plan.targets.length;retryLesson(key==='leg'?legLesson:liftLesson)};
    window.qaWrongTurn=()=>{
     const loop=record.station.eight,m=loop.first-6,q=along((loop.right+loop.second)/2-7);
     resetState(q.s);Object.assign(p,{x:q.x,z:q.z,heading:q.heading,nav:{...along(m),dist:0}});
     contactRide(0,true);navigate(step);camReset=true;hud(0);
     return [p.nav.metres===m,!!p.nav.rejoin]
    };
    window.qaBrakeZone=()=>{
     const q=academy.point(academy.start+academy.stop-25);
     resetState(q.s);started=true;mode='ride';p.neutral=false;p.gear=1;
     p.v=4;p.vx=q.fx*p.v;p.vz=q.fz*p.v;p.rpm=Math.max(b.idle,p.v*b.rev/b.road[0]);
     camReset=true;hudTimer=0;
     return [plan.lesson,fieldName(q.s),p.x>rideBounds.right]
    };
    window.qaFinish=()=>{
     record.drill=null;check=liftLesson;setPracticeArea(check);
     const q=record.station.end;
     resetState(q.s);p.x=q.x;p.z=q.z;p.heading=q.heading;p.v=2;started=true;mode='ride';
     navigate(step);if(p.finishShot)endFinishShot()
    };
    window.qaKidsHill=spur=>{
     const s=spur?span(26,.24):marks[115]+4;
     clearKeys();resetState(s);started=true;rememberRide();p.nav=null;camReset=true
    };
    window.qaTripMetres=()=>{trip.metres=100};
    window.qaHand=()=>({down:!!p.fall,hand:!!p.hand,m:trip.metres,off:p.stalled,rescues,tow:!!p.recovery,gear:p.gear});
    window.qaTip=()=>{resetState(launchS);started=true;tipOver('測試',1,'tip')};
    window.qaGuided=()=>guideGroup.visible&&arrows.count>0;
    window.qaCross=()=>{
     resetState(finish);started=true;navigate(step);
     return plan.free&&mode==='ride'&&!p.finishShot&&check===0
    };
    window.qaCourse=()=>['cones','entry','strips','approach','logs'].map(k=>practiceMarkers?.visible&&practiceMarkers[k].visible?practiceMarkers[k].count:0);
    thumbnails();choose(0);`);
   return route.fulfill({contentType:'text/javascript',body})
  }
  return route.fulfill({path:'dist/'+key})
 });
 await page.addInitScript(({standalone,windows})=>{
  if(standalone)Object.defineProperty(navigator,'standalone',{value:true});
  if(windows){
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,opts){
    if((this.id==='scene'||this.id==='terrain3d')&&type.startsWith('webgl'))opts={...opts,preserveDrawingBuffer:true};
    return get.call(this,type,opts)
   }
  }
  window.addEventListener('webglcontextlost',()=>console.error('WebGL context lost'),true);
  window.addEventListener('unhandledrejection',e=>console.error('Unhandled rejection '+e.reason));
  window.qaTaps=0;window.qaPress=null;
  document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.pointerType==='touch'){
   window.qaTaps++;window.qaPress=e.target.closest('button')?.dataset.control
  }},true)
 },{standalone:id==='app',windows:process.platform==='win32'});
 // Windows WebKit can stall on Playwright's scroll-into-view before sending a touch.
 // Record slow dispatches separately from the actual response and layout checks.
 const tap=async q=>{
  const start=Date.now();
  await page.tap(q,{timeout:process.platform==='win32'?30000:12000});
  const ms=Date.now()-start;
  if(ms>3000){(run.slowTaps??=[]).push({q,ms});console.log(id,'slow tap',q,ms)}
 };
 const wait=(q,timeout=15000)=>page.waitForSelector(q,{timeout});
 const settle=async()=>{await page.waitForTimeout(260);await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))};
 const resize=async v=>{
  current=v;
  await page.evaluate(setInsets,v);
  await page.setViewportSize(dimensions(v))
 };
 const landscape=views.find(v=>!v.turned);
 const upright=views.find(v=>v.turned);
 const resume=async()=>{
  await resize(landscape);
  await settle()
 };
 async function shot(name,scope,required='',extra=''){
  // Collapse and restore the address bar without changing the phone's orientation.
  const sequence=current.screenHeight?[current]:[upright,landscape];
  if(name==='ride'&&id!=='app')sequence.push({...landscape,height:landscape.height+40,collapsed:true});
  for(const v of sequence){
   if(current!==v)await resize(v);
   await settle();
   // The report waits for orientation and viewport events to settle. Verify the
   // visible readings against the scene, even when the old frame still fits.
   if(name==='diagnostics')await page.waitForFunction(({width,height})=>{
    const rect=document.getElementById('scene').getBoundingClientRect();
    const size=width+' × '+height;
    const readings=document.querySelectorAll('#viewReadings b');
    return rect.width===width&&rect.height===height&&readings[4]?.textContent===size&&
     readings[7]?.textContent===size+' @ 0, 0'
   },dimensions(v));
   const buttons=v.turned?required.replace('#prev #next','#list').replace('#routePeek','#lockRoute'):required;
   const result=await page.evaluate(audit,{v,scope,required:buttons,extra});
   if(name==='wash'&&!await page.locator('#washFlow b').evaluateAll(labels=>labels.length>0&&labels.every(el=>{
    const r=document.createRange();r.selectNodeContents(el);
    return r.getClientRects().length===1&&el.scrollWidth<=el.clientWidth+1
   })))result.issues.push('wash tool labels wrap or overflow');
   const state=name+(v.collapsed?'-collapsed':'');
   const file=id+'-'+(v.turned?'P':'L')+'-'+state+'.png';
   if(['kit','kit-long','kit-guide'].includes(name)){
    const faults=await page.evaluate(()=>{
     const tags=[...document.querySelectorAll('#kitLabels div')],stage=document.querySelector('#kitStage').getBoundingClientRect();
     const boxes=tags.map(el=>el.getBoundingClientRect()),issues=[];
     const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
     const controls=['#kitHeading','#kitOrbit'].map(s=>document.querySelector(s).getBoundingClientRect());
     for(const [i,el] of tags.entries()){
      const box=boxes[i],name=el.querySelector('strong'),brand=name.querySelector('span'),range=document.createRange();
      range.selectNodeContents(brand.firstChild);
      const logo=range.getBoundingClientRect();
      range.selectNodeContents(name.lastChild);
      const lines=[...range.getClientRects()].filter(r=>r.width>0);
      if(!logo.width||lines.length!==1||[logo,...lines].some(r=>r.left<box.left-1||r.right>box.right+1||r.bottom>box.bottom+1)||
       name.scrollWidth>name.clientWidth+1||getComputedStyle(name).textOverflow==='ellipsis')issues.push('incomplete label '+name.textContent);
      if(boxes.slice(i+1).concat(controls).some(b=>overlap(box,b))||box.top<stage.top-1||box.bottom>stage.bottom+1)issues.push('label overlap '+name.textContent)
     }
     return issues
    });
    result.issues.push(...faults)
   }
   if(process.platform==='win32'){
    const drawn=await page.evaluate(copyFrame);
    if(!drawn&&['linkou-3d','garage','ride','trail','kids-face','kids-spur','flight','kit','kit-long','kit-guide','wash','steering','brief','pause'].includes(name))result.issues.push('empty WebGL frame')
   }
   try{await page.screenshot({path:out+'/'+file,scale:'css',timeout:20000})}
   finally{await page.evaluate(()=>document.getElementById('qa-frame')?.remove())}
   run.views.push({...v,turned:false,name:state,file,...result});
   if(result.issues.length)console.log(file,result.issues.join(' | '));
   if(v.collapsed){
    await resize(views.find(original=>original.turned===v.turned));
    await settle();
    const restored=await page.evaluate(audit,{v:current,scope,required,extra});
    for(const issue of restored.issues)fault(file+' after restoring toolbar '+issue)
   }
  }
  console.log(id,name);save();
 }
 const panel=async(key,name,required='',extra='')=>{
  await tap('#'+key);await wait('#close');
  await shot(name,'#modal','#close '+required,extra);await tap('#close')
 };
 async function checkGuide(){
  await page.goto(origin+'/guide.html');
  const links=page.locator('main a[href^="#"]');
  const controls=await links.count();
  assert.ok(controls>0);
  for(const v of views){
   await resize(v);
   await page.evaluate(()=>window.scrollTo(0,0));
   for(const name of ['guide','guide-keys']){
    if(name==='guide-keys')await tap('main a[href="#騎乘鍵盤速查"]');
    await settle();
    const issues=await page.evaluate(()=>{
     const errors=[];
     for(const link of document.querySelectorAll('main a[href^="#"]')){
      if(!document.getElementById(link.getAttribute('href').slice(1)))errors.push('Missing '+link.hash)
     }
     for(const el of document.querySelectorAll('html,.scroll')){
      if(el.scrollWidth>el.clientWidth+1)errors.push('Horizontal overflow '+el.tagName)
     }
     return errors
    });
    if(name==='guide-keys')await page.locator('#騎乘鍵盤速查').waitFor();
    if(name==='guide-keys'&&!await page.evaluate(()=>document.querySelector(':target')?.id==='騎乘鍵盤速查'))issues.push('Keyboard link');
    const file=id+'-'+name+'-'+v.width+'.png';
    await page.screenshot({path:out+'/'+file,scale:'css'});
    run.views.push({...v,turned:false,name,file,issues,controls})
   }
  }
  run.taps=await page.evaluate(()=>window.qaTaps);
  console.log(id,'guide')
 }
 try{
  if(guideOnly)return await checkGuide();
  if(process.env.QA_LINKOU==='1'){
   await page.goto(origin+'/world/linkou/index.html');
   await page.waitForSelector('#waiting',{state:'hidden',timeout:30000});
   const view=name=>shot(name,'#survey','#all #coast #forest #roads #tilt #plus #minus');
   await view('linkou');
   for(const place of ['forest','coast']){
    await tap('#'+place);
    await page.waitForFunction(()=>document.querySelector('#detail').textContent.includes('詳細路網'));
    await view(place+'-detail')
   }
   await tap('#plus');await tap('#minus');await tap('#roads');await tap('#tilt');
   if(await page.isVisible('#terrain3d'))await view('linkou-3d');
   else console.log('WebGL unavailable');
   return
  }
  await page.goto(origin+'/',{timeout:60000});
  assert.equal(await page.locator('#turnPrompt').count(),0);
  if(current.screenHeight)await resize(upright);
  await wait('#journeyGo',180000);
  await page.waitForSelector('#journeyMeter',{state:'hidden',timeout:200000});
  assert.ok(await page.isHidden('#menu')&&await page.isHidden('#loader'));
  async function checkZhongkeng(){
   await tap('#journeyMap');await tap('#twZhongkeng');await wait('#lockRoute');await settle();
   assert.equal(await page.locator('#planSpot option').count(),12);
   await shot('zhongkeng-plan','#planner','#planSpot #planFly #lockRoute #weatherSelect');
   await page.selectOption('#planSpot',{label:'練功場・連續波浪'});
   await tap('#lockRoute');await wait('#journeyGo');
   assert.equal(await page.innerText('#journeyWhere'),'中坑');
   assert.equal(await page.innerText('#journeyPoint'),'練功場・連續波浪');
   await shot('zhongkeng-home','#journeyTitle','#journeyGo #journeyMap #journeyGarage');
   await tap('#journeyGo');await wait('#chooseArrows:visible, #padStart:visible',180000);
   if(await page.isVisible('#chooseArrows'))await tap('#chooseArrows');
   await wait('#padStart',180000);
   await page.waitForFunction(()=>qaRide().mode==='ride');await settle();
   await shot('zhongkeng-ride','#hud','#miniOpen #pause #padStart');
   await tap('#miniOpen');await wait('#atlas[open]');await tap('#mapFit');await settle();
   await shot('zhongkeng-atlas','#atlas','#atlasExit #mapFit');
   await tap('#atlasExit')
  }
  if(flightOnly){
   await tap('#journeyMap');await tap('#twForest');await wait('#lockRoute');
   await tap('#planFly');await wait('#airBack',180000);
   await page.waitForFunction(()=>qaPlanView().mode==='fly',null,{timeout:180000});
   await shot('forest-flight','#air','#airBack #airMap #airMini #airSpot');
   await page.keyboard.press('t');await settle();
   assert.equal(await page.getAttribute('#airTop','aria-pressed'),'true');
   await shot('forest-overhead','#air','#airBack #airMap #airMini #airSpot');
   await tap('#airBack');await wait('#lockRoute');
   assert.ok(await page.isDisabled('#zoomLess'));
   return
  }
  if(process.env.QA_ZHONGKENG_ONLY==='1')return await checkZhongkeng();
  if(process.env.QA_OFFROAD==='1'||process.env.QA_PLANNER_ONLY==='1'){
   assert.equal(await page.innerText('#journeyGo'),'開始騎乘');
   await tap('#collect');await wait('#journal[open]');assert.match(await page.innerText('#journalPages'),/還沒有日記/);await tap('#journalBack');
   assert.equal(await page.locator('#garageService,#mapSupply,#fuelRead,#tools .sound,#tools #full').count(),0);
   run.audio=await page.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext));
   assert.equal(await page.isEnabled('#homeTools .sound'),run.audio);
   if(run.audio){await tap('#homeTools .sound');await tap('#homeTools .sound')}
   await wait('#homeTools #full');
   await tap('#full');await wait('#full[aria-pressed=true]');await tap('#full');await wait('#full[aria-pressed=false]');
   await tap('#journeyMap');await tap('#islandExit');await wait('#journeyTitle[open]');
   assert.equal(await page.innerText('#journeyPoint'),'柏油路起點');
   assert.equal(await page.innerText('#journeyWeather'),'晴天');
   await shot('offroad-entry','#journeyTitle','#journeyGo #journeyGarage #collect #profileOpen #videoOpen');
   await tap('#profileOpen');await wait('#profileName');
   assert.ok(await page.isHidden('#profileSync'));
   await page.fill('#profileName','越野測試');await tap('#profileSave');
   assert.equal(await page.innerText('#profileDisplay'),'越野測試');
   await page.fill('#profilePlate','abc-125');await tap('#plateSave');
   assert.equal(await page.inputValue('#profilePlate'),'ABC-125');
   await shot('solo-profile','#modal','#profileName #close #profileSave');
   assert.equal(await page.locator('#videoPanel').count(),0);
   await tap('#close');await tap('#videoOpen');await wait('#fpsOptions');
   assert.equal(await page.locator('#profileForm').count(),0);
   await shot('video-settings','#modal','#close #viewInspect #fpsOptions #accept');
   for(const rate of [120,60]){
    await tap('[data-rate="'+rate+'"]');
    assert.equal(await page.evaluate(()=>localStorage.getItem('ghk/frame-rate/1')),String(rate));
   }
   await tap('#viewInspect');await wait('#viewReturn');
   await shot('diagnostics','#modal','#viewReturn #viewCopy #close');
   await tap('#viewReturn');await tap('#close');
   await tap('#profileOpen');assert.equal(await page.inputValue('#profileName'),'越野測試');
   assert.equal(await page.inputValue('#profilePlate'),'ABC-125');
   await tap('#accept');await wait('#journeyTitle[open]');
   await tap('#journeyMap');await tap('#twForest');await wait('#lockRoute');await tap('#coastalTrial');
   await tap('#islandExit');await wait('#journeyTitle[open]');
   await tap('#journeyMap');await tap('#twCoast');await wait('#lockRoute');await tap('#planCancel');
   await wait('#journeyTitle[open]');assert.equal(await page.innerText('#journeyWhere'),'光華坑');
   await tap('#journeyMap');await wait('#twForest');await settle();
   assert.equal(await page.locator('#twPlaces button').count(),3);
   await shot('offroad-taiwan','#island','#twForest #twCoast #twZhongkeng #twSchool #islandExit');
   await tap('#twCoast');await wait('#lockRoute');await tap('#lockRoute');await wait('#journeyTitle[open]');
   await shot('pasture-home','#journeyTitle','#journeyGo #journeyMap #journeyGarage');
   await tap('#journeyMap');await tap('#twSchool');await wait('#lockRoute');await tap('#lockRoute');await wait('#journeyTitle[open]');
   assert.equal(await page.innerText('#journeyWhere'),'虛擬訓練場');
   assert.equal(await page.innerText('#journeyPoint'),'訓練場起點');
   await shot('school-home','#journeyTitle','#journeyGo #journeyMap #journeyGarage');
   await tap('#journeyMap');await tap('#twCoast');await wait('#lockRoute');await settle();
   assert.equal(await page.innerText('#lockRoute'),'確認選擇');
   await shot('offroad-coast','#planner','#lockRoute #coastalTrial #weatherSelect','#areaTitle');
   await tap('#coastalTrial');await tap('#twForest');await wait('#lockRoute');await settle();
   await page.waitForSelector('#island',{state:'hidden'});
   assert.equal(await page.locator('#planSpot option').count(),27);
   await page.selectOption('#planSpot',{label:'竹林休息區'});
   const forestStart=await page.evaluate(()=>qaForestStart());
   await settle();await shot('forest-detail','#planner','#weatherSelect #lockRoute #planSpot');
   await tap('#zoomAll');await settle();
   assert.equal(await page.innerText('#planSpot option:checked'),'竹林休息區');
   await page.waitForFunction(()=>document.getElementById('forestRelief').naturalWidth===2048);
   const fitted=await page.evaluate(()=>qaPlanView());
   assert.ok(fitted.full&&fitted.scale===fitted.fit);
   assert.ok(await page.isDisabled('#zoomLess'));
   const zoomOut=()=>page.locator('#netmap').evaluate(canvas=>{
    const r=canvas.getBoundingClientRect();
    for(let i=0;i<30;i++)canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,clientX:r.left+r.width*.7,clientY:r.top+r.height*.3,deltaY:400}))
   });
   await zoomOut();await settle();
   assert.deepEqual(await page.evaluate(()=>qaPlanView()),fitted);
   await tap('#zoomMore');await settle();assert.ok(await page.isEnabled('#zoomLess'));
   await tap('#zoomLess');await settle();
   assert.deepEqual(await page.evaluate(()=>qaPlanView()),fitted);
   await tap('#zoomMore');await settle();
   await zoomOut();await page.waitForFunction(()=>qaPlanView().full);
   assert.deepEqual(await page.evaluate(()=>qaPlanView()),fitted);
   assert.ok(await page.isDisabled('#zoomLess'));
   assert.ok(await page.isHidden('#island'));
   assert.equal(await page.innerText('#planSpot option:checked'),'竹林休息區');
   await shot('offroad-forest','#planner','#lockRoute #coastalTrial #planSpot #weatherSelect','#areaTitle');
   await tap('#weatherSelect');await wait('#weatherPanel');
   await tap('#forecasts [data-sky="1"]');await settle();
   await shot('weather','#modal','#accept #close #amount');
   await page.locator('#amount').evaluate(input=>{input.value='45';input.dispatchEvent(new Event('input',{bubbles:true}))});
   await tap('#accept');await settle();
   assert.match(await page.innerText('#weatherSelect'),/雨天 45%/);
   await page.keyboard.press('t');await wait('#weatherPanel');await page.keyboard.press('Escape');
   assert.ok(await page.isVisible('#planner'));
   assert.equal(await page.innerText('#planSpot option:checked'),'竹林休息區');
   await tap('#lockRoute');await wait('#journeyTitle[open]');
   assert.equal(await page.innerText('#journeyPoint'),'竹林休息區');
   assert.equal(await page.innerText('#journeyWeather'),'雨天 45%');
   await shot('rain-home','#journeyTitle','#journeyGo #journeyMap #journeyGarage','.journeyMeta');
   await tap('#journeyMap');await tap('#twForest');await wait('#weatherSelect');
   await tap('#weatherSelect');await tap('#forecasts [data-sky="0"]');await tap('#accept');
   assert.ok(await page.isHidden('#modal'));
   if(process.env.QA_PLANNER_ONLY==='1')return;
   await tap('#lockRoute');await wait('#journeyTitle[open]');
   assert.equal(await page.innerText('#journeyWhere'),'光華坑');
   await tap('#journeyGarage');await wait('#start');
   assert.equal(await page.locator('#menu #weatherSelect').count(),0);
   await shot('workshop','#menu','#start #kitOpen #wash #keys #dynoButton #prev #next','#stats,#model');
  await tap('#keys');await tap('.keyTabs button:text-is("騎乘")');
  assert.match(await page.innerText('.touchLessons'),/半離合控車/);
  assert.equal(await page.getAttribute('.keyManual','href'),'guide.html');
  await tap('#close');
   assert.equal(await page.locator('#routeSelect,#info,#menu #collect,#journeyPractice,#onlineRide,#roomCount,#roomTags').count(),0);
   assert.equal(await page.locator('#menu #profileOpen,#skyLaunch').count(),0);
   await page.keyboard.press('f');await settle();assert.ok(await page.isVisible('#menu'));assert.ok(await page.isHidden('#air'));
   for(const [i,name] of [[20,'XLR250'],[21,'CT125']]){
    await tap('#list .choice:nth-child('+i+')');await settle();
    assert.equal(await page.innerText('#model'),name);
    await shot(name,'#menu','#start #dynoButton #prev #next','#stats,#model');
    await tap('#start');await wait('#journeyTitle[open]');await tap('#profileOpen');await wait('#profileName');
    assert.equal(await page.inputValue('#profilePlate'),'ABC-125');
    await tap('#close');await tap('#journeyGarage');await wait('#start');
    await tap('#dynoButton');await wait('#bikeReport');await tap('#close');
   }
   const bike=await page.innerText('#model');
  await tap('#keys');await tap('.keyTabs button:text-is("騎乘")');
  const help=await page.innerText('.touchLessons');
  assert.match(help,/CT125 熄火後先回 N/);assert.doesNotMatch(help,/離合器底部/);
  await shot('ct125-help','#modal','#close .keyTabs');
  await tap('.keyTabs button:text-is("地圖")');
  assert.match(await page.innerText('.touchLessons'),/光華坑、水牛坑或中坑/);
  await tap('#close');
   await tap('#start');await wait('#journeyTitle[open]');
   assert.ok((await page.innerText('#journeyBike')).includes(bike));
   if(process.env.QA_GARAGE_ONLY==='1')return;
   await tap('#journeyGo');await wait('#chooseArrows',180000);await tap('#chooseArrows');
   await wait('#padStart',180000);await page.waitForFunction(()=>qaRide().mode==='ride');
   const born=await page.evaluate(()=>qaRide());
   assert.ok(Math.hypot(born.x-forestStart.x,born.z-forestStart.z)<.1,'Spawn at the selected forest landmark');
   assert.equal(await page.isVisible('#padClutch'),false);
   await tap('#padStart');await page.waitForFunction(()=>qaRide().ready);
   for(const gear of [1,2,3,4,0]){
    await tap('#ridePad [data-control="ShiftLeft"]');
    await page.waitForFunction(g=>qaRide().gear===g&&qaRide().ready,gear);
    if(gear===4)await shot('ct125-ride','#hud','#padGas #pause #miniOpen');
   }
   await tap('#ridePad [data-control="ShiftLeft"]');
   await page.waitForFunction(()=>qaRide().gear===1&&qaRide().ready);
   await page.keyboard.down('ArrowUp');
   await page.waitForFunction(()=>qaRide().v>.6,null,{timeout:30000});
   await page.keyboard.up('ArrowUp');
   await page.keyboard.down('ArrowDown');
   await page.waitForFunction(()=>qaRide().v<.05&&qaRide().ready);
   await page.keyboard.up('ArrowDown');
   await tap('#ridePad [data-control="ControlLeft"]');
   await page.waitForFunction(()=>qaRide().gear===0&&qaRide().ready);
   await tap('#miniOpen');await wait('#atlas[open]');await settle();
   await shot('offroad-atlas','#atlas','#atlasExit #mapFit');await tap('#atlasExit');
   await tap('#pause');await wait('#pauseVideo');
   await shot('pause-tools','#modal','#pauseProfile #pauseVideo #pauseHome #accept');
   await tap('#pauseVideo');await wait('#fpsOptions');await tap('#accept');await wait('#pause');
   await page.waitForFunction(()=>localStorage.getItem('enduro/offroad/1/local'));
   await page.evaluate(()=>qaTripMetres());
   await tap('#home');await tap('#confirmOK');await wait('#journeyTitle[open]');
   await tap('#collect');await wait('#journal textarea');
   await page.fill('#journal textarea','停車場旁的林道');
   await shot('diary','#journal','#journalBack textarea .deleteEntry');
   await tap('#journalBack');
   await page.reload({timeout:120000});await wait('#journeyGo',180000);
   await tap('#collect');assert.equal(await page.inputValue('#journal textarea'),'停車場旁的林道');
   await tap('#journalPages article button');await wait('#actionConfirm[open]');
   await shot('diary-delete','#actionConfirm','#confirmCancel #confirmOK');
   await tap('#confirmCancel');assert.equal(await page.inputValue('#journal textarea'),'停車場旁的林道');
   await tap('#journalPages article button');await tap('#confirmOK');
   assert.match(await page.innerText('#journalPages'),/還沒有日記/);
   assert.equal(await page.locator('#journalPages h3').count(),0);
   await tap('#journalBack');await tap('#collect');
   assert.match(await page.innerText('#journalPages'),/還沒有日記/);await tap('#journalBack');
   assert.equal(await page.innerText('#journeyGo'),'繼續騎乘');
   await shot('offroad-resume','#journeyTitle','#journeyGo #journeyMap #journeyGarage #collect');
   await tap('#journeyMap');await wait('#twCoast',180000);
   await tap('#twCoast');await wait('#lockRoute');
   assert.equal(await page.locator('#planSpot option').count(),13);
   await page.selectOption('#planSpot',{label:'蝙蝠洞'});await settle();
   await shot('coast-cave','#planner','#planSpot #lockRoute #planFly');
   await tap('#planFly');await wait('#airBack',180000);
   await page.waitForFunction(()=>qaPlanView().mode==='fly',null,{timeout:180000});
   await shot('coast-flight','#air','#airBack #airMap #airMini #airSpot');
   await tap('#airBack');await wait('#lockRoute');assert.equal(await page.inputValue('#planSpot'),'11');
   await tap('#lockRoute');await wait('#journeyTitle[open]');
   assert.equal(await page.innerText('#journeyWhere'),'水牛坑');
   assert.equal(await page.innerText('#journeyPoint'),'蝙蝠洞');
   await tap('#journeyGarage');await wait('#start');await tap('#prev');await tap('#start');await wait('#journeyTitle[open]');
   assert.equal(await page.innerText('#journeyWhere'),'水牛坑');
   await shot('coast-home','#journeyTitle','#journeyGo #journeyMap #journeyGarage');
   await tap('#journeyGo');
   await wait('#chooseArrows:visible, #padStart:visible',180000);
   if(await page.isVisible('#chooseArrows'))await tap('#chooseArrows');
   await wait('#padStart',180000);
   await page.waitForFunction(()=>qaRide().mode==='ride');await settle();
   assert.ok(await page.isVisible('#padClutch'));
   await shot('coast-riding','#hud','#miniOpen #pause');
   await tap('#miniOpen');await wait('#atlas[open]');await tap('#mapFit');await settle();
   await shot('offroad-coast-atlas','#atlas','#atlasExit #mapFit');
   await tap('#atlasExit');await tap('#home');await tap('#confirmOK');await wait('#journeyGo');
   return await checkZhongkeng()
  }
  await shot('returning','#journeyTitle','#journeyGo #journeyGarage #collect','#journeyName,.journeyMeta');
  if(process.env.QA_PRACTICE==='1'){
   await tap('#journeyMap');await tap('#twSchool');await tap('#lockRoute');await tap('#journeyGo');await wait('#chooseArrows',180000);await tap('#chooseArrows');
   await wait('#introGuide.briefing[open]',60000);
   await shot('practice-start','#introGuide','#introNext','#introCard');return
  }
  await tap('#journeyGarage');await wait('#start');
  run.audio=await page.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext));
  await shot('garage','#menu','#start #kitOpen #wash #keys #dynoButton #prev #next','#stats,#model');
  const firstModel=await page.innerText('#model');await tap('#next');assert.notEqual(await page.innerText('#model'),firstModel);await tap('#prev');
  async function replayGarage(){
   await tap('#keys');await tap('#garageReplay');
   const next=()=>tap('#introNext');
   await next();await next();
   await tap('#kitOpen');await wait('#introGuide[data-task=kitRack]');
   assert.ok(await page.locator('#kitLabels').evaluate(el=>!!el.closest('[inert]')));
   assert.match(await page.innerText('#introTitle'),/導覽後/);
   await shot('kit-guide','#introGuide','#introNext','#introCard,#kitStage');
   await next();await next();await tap('#kitBack');await wait('#introGuide[data-task=wash]');
   await tap('#wash');await wait('#introGuide[data-task=washFlow]');
   await next();await next();await next();await tap('#washExit');
   await wait('#introGuide[data-phase=lobby]:not([data-task])');await next();
   await next();await tap('#start');await tap('#journeyMap');await tap('#twForest');await wait('#lockRoute');
   assert.ok(await page.isVisible('#routeNote')&&await page.isHidden('#routeBrief'));
   await tap('#lockRoute');await tap('#journeyGarage')
  }
  if(process.env.QA_FOREST==='1')await replayGarage();
  await tap('#start');await tap('#journeyMap');await wait('#island[open]');
  await shot('taiwan','#island','#twForest #twCoast #twZhongkeng #islandExit #twSchool','.twTag:not(.live)');
  await tap('#twForest');await wait('#lockRoute');
  if(process.env.QA_HAND==='1'){
   await tap('#lockRoute');await tap('#journeyGo');await wait('#chooseArrows',180000);
   await tap('#chooseArrows');await wait('#padStart',180000);
   await page.waitForFunction(()=>qaRide().mode==='ride');
   await tap('#padStart');await page.waitForFunction(()=>!qaHand().off);await page.waitForTimeout(2400);
   await tap('#padRescue');await wait('#handKill');
   await shot('handling','#handling','#handKill #handExit #handRescue #handMoves');
   await tap('#handKill');assert.ok(await page.evaluate(()=>qaHand().off));
   async function holdButton(selector,done){
    const box=await page.locator(selector).boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
    try{await page.waitForFunction(done,null,{timeout:30000})}finally{await page.mouse.up()}
   }
   await holdButton('[data-move=ArrowUp]',()=>qaHand().m>.08);
   for(const code of ['ArrowDown','ArrowRight','ArrowLeft']){
    const before=await page.evaluate(()=>qaHand().m);
    await page.keyboard.down(code);
    try{await page.waitForFunction(m=>qaHand().m>m+.05,before,{timeout:12000})}
    finally{await page.keyboard.up(code)}
   }
   await tap('#handExit');await page.evaluate(()=>qaTip());await wait('#handLift');
   await shot('lift','#handling','#handLift #handRescue');
   await holdButton('#handLift',()=>!qaHand().down);
   assert.deepEqual(await page.evaluate(()=>[qaHand().off,qaHand().rescues]),[true,0]);
   await tap('#handRescue');await wait('#recovery');
   await page.waitForFunction(()=>qaHand().rescues===1&&!qaHand().tow,null,{timeout:45000});
   return
  }
  if(process.env.QA_FOREST==='1'){
   await shot('forest-plan','#planner','#lockRoute #coastalTrial');
   await tap('#lockRoute');assert.equal(await page.textContent('#journeyWhere'),'光華坑');await tap('#journeyGarage');
   await tap('#start');await tap('#collect');await shot('history','#journal','#journalBack');await tap('#journalBack');await tap('#journeyGarage');
   await tap('#start');await tap('#journeyGo');await wait('#chooseArrows',180000);await tap('#chooseArrows');await wait('#padStart',180000);
   await resize(upright);await settle();await tap('#miniOpen');await wait('#atlas[open]');
   assert.equal(await page.locator('#atlasGuide,#airGuide,#beginnerRoute').count(),0);
   await shot('forest-map','#atlas','#atlasExit #mapFit');
   await tap('#atlasExit');await tap('#rideFly');await wait('#airReset',180000);
   await page.waitForSelector('#loader',{state:'hidden',timeout:180000});
   await shot('forest-flight','#air','#airBack #airMap #airMini #airSpot');
   await tap('#airBack');await wait('#hud');
   assert.equal(await page.evaluate(()=>qaGuided()),false);assert.ok(await page.evaluate(()=>qaCross()));return
  }
  await tap('#coastalTrial');await tap('#twSchool');await wait('#lessonRoute[aria-pressed=true]');
  assert.ok(await page.isVisible('#routeNote')&&await page.isHidden('#routeBrief'));
  const peek=await page.isVisible('#routePeek');
  assert.match(await page.innerText('#planNums'),/虛擬訓練場/);
  await shot('routes','#planner','#lockRoute #coastalTrial #planCancel #planFly'+(peek?' #routePeek':''));
  if(mapsOnly){
   await resize(upright);await settle();await tap('#coastalTrial');await tap('#twCoast');await page.waitForSelector('#island',{state:'hidden'});
   assert.equal(await page.locator('#planSpot option').count(),13);
   await shot('coast-plan','#planner','#lockRoute #coastalTrial #planCancel #planFly #planSpot');
   await tap('#lockRoute');
   assert.equal(await page.textContent('#journeyWhere'),'水牛坑');
   await tap('#journeyGo');await wait('#chooseArrows',180000);
   await tap('#chooseArrows');await wait('#padStart',180000);
   await shot('coast-start','#hud','#padGas #padClutch #padStart #pause','#dash');
   await resize(upright);await settle();await tap('#miniOpen');await wait('#atlas[open]');
   await shot('coast-atlas','#atlas','#mapIn #mapOut');
   await tap('#atlasExit');await tap('#rideFly');await wait('#airReset',180000);
   await page.waitForSelector('#loader',{state:'hidden',timeout:180000});
   await shot('coast-flight','#air','#airTouch #airReset #airBack #airMap','#airTouch,#airMini,#airRead');
   await resize(upright);await settle();await tap('#airBack');await wait('#hud');
   return
  }
  if(peek){
   await tap('#routePeek');
   await page.waitForFunction(()=>{
    const s=document.getElementById('routeScroll');
    return s.scrollTop>0&&s.scrollHeight-s.scrollTop<=s.clientHeight+2
   });
   await shot('route-description','#planner','#lockRoute #routePeek','#routeNote');
   if(await page.isVisible('#routePeek.reading'))await tap('#routePeek');
   await page.waitForFunction(()=>document.getElementById('routeScroll').scrollTop<=1)
  }
  await tap('#lockRoute');
  if(academyOnly){
   await tap('#journeyGo');await wait('#chooseArrows',180000);
   await tap('#chooseArrows');await wait('#introGuide.briefing[open]',180000);
   await shot('brief','#introGuide','#introNext','#introCard');
   await tap('#introNext');await wait('#padStart');
   await shot('academy-start','#hud','#padGas #padClutch #padStart #pause','#dash,#coach');
   await tap('#miniOpen');await wait('#atlas[open]');
   await shot('academy-map','#atlas','#atlasExit');await tap('#atlasExit');
   await page.evaluate(()=>qaDrill('leg'));await wait('#introGuide.briefing[open]');
   await tap('#introNext');await shot('academy-eight','#hud','#padGas #padClutch','#coach');
   await page.evaluate(()=>qaDrill('lift'));await wait('#introGuide.briefing[open]');
   await tap('#introNext');
   assert.deepEqual(await page.evaluate(()=>qaBrakeZone()),[true,'定點煞停',true]);
   await page.waitForFunction(()=>document.getElementById('lessonTitle').textContent.includes('煞停'),null,{timeout:30000});
   await shot('academy-brake','#hud','#padGas #padClutch #pause','#coach');
   return
  }
  await tap('#journeyGarage');await panel('dynoButton','specs');
  assert.equal(await page.locator('#onlineRide,#roomCount,#roomTags').count(),0);
  await panel('keys','help','.keyTabs');await tap('#start');await tap('#profileOpen');
  assert.equal(await page.inputValue('#profileName'),'');
  assert.equal(await page.locator('#profileAlias').count(),0);
  await shot('profile','#modal','#close #profileSave');
  assert.equal(await page.locator('#videoPanel').count(),0);
   await tap('#close');await tap('#videoOpen');await wait('#fpsOptions');
   assert.equal(await page.locator('#profileForm').count(),0);
   await shot('video-settings','#modal','#close #viewInspect #fpsOptions #accept');
   await tap('#viewInspect');
  await shot('diagnostics','#modal','#close #viewCopy #viewReturn #viewTabs');
  await tap('[data-snapshot=boot]');
  assert.match(await page.innerText('#viewReadings'),/畫布/);
  await tap('#viewReturn');await tap('#close');await tap('#journeyGarage');

  await tap('#kitOpen');await wait('#kitBack');await page.waitForTimeout(800);
  await shot('kit','#wardrobe','#kitBack #kitApply #kitRack');
  const labels=page.locator('#kitLabels button');
  assert.equal(await labels.count(),9);
  // Test the effective hit area, including the transparent padding outside the tag.
  run.tagHeights=await labels.evaluateAll(buttons=>buttons.map(button=>{
   const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   let height=0;
   for(let dy=-30;dy<=30;dy++)if(button.contains(document.elementFromPoint(x,y+dy)))height++;
   return height
  }));
  assert.ok(run.tagHeights.every(h=>h>=(landscape.height>=380?42:33)),JSON.stringify(run.tagHeights));
  for(const label of await labels.all()){
   const r=await label.boundingBox();
   await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2+16);
   const part=await label.locator('small').innerText();
   assert.equal(await page.innerText('#kitPart'),part);
   assert.equal(await page.innerText('#kitRack [aria-pressed=true] b'),part);
   assert.equal(await label.getAttribute('aria-pressed'),'true');
   assert.ok(await page.isDisabled('#kitApply'))
  }
  // Verify long brand/model combinations together, then reopen them in the read-only tour.
  for(const [i,id] of ['oneal-10','airbrake','techstar','techstar','tech10','fullbore','bionic','sx1','el-plus'].entries()){
   const tag=labels.nth(i);
   await tag.tap({timeout:30000});await tap('#kitOptions [data-model="'+id+'"]');
   assert.equal(await tag.locator('strong').textContent(),await page.innerText('#kitStatus'))
  }
  await shot('kit-long','#wardrobe','#kitBack #kitApply #kitRack');
  await tap('#kitApply');await wait('#kitBack:enabled');
  await page.waitForFunction(()=>!document.getElementById('wardrobe').inert);
  await tap('#kitBack');await wait('#start');
  await tap('#wash');await wait('#washExit');await wait('#washFront:enabled',20000);
  await shot('wash','#menu','#washExit #washConfirm');
  await tap('#washExit');await wait('#start');await tap('#start');await tap('#journeyGo');
  await wait('#steeringChoice[open]',120000);
  // Simulate gravity in the physical screen axes held at entry. The UI and
  // sensor filters still run in WebKit, including while resizing each step.
  await page.evaluate(()=>{
   for(const key of ['DeviceOrientationEvent','DeviceMotionEvent'])
    Object.defineProperty(window,key,{configurable:true,value:class{static async requestPermission(){return 'granted'}}});
   const rad=Math.PI/180;
   const a=((screen.orientation?.angle??window.orientation??0)+(innerWidth<innerHeight?90:0))*rad;
   window.qaPose=(roll,pitch)=>{
    const x=Math.sin(roll*rad),y=Math.cos(roll*rad)*Math.sin(pitch*rad),z=Math.cos(roll*rad)*Math.cos(pitch*rad);
    const g={x:9.81*(y*Math.sin(a)-x*Math.cos(a)),y:9.81*(x*Math.sin(a)+y*Math.cos(a)),z:9.81*z};
    clearInterval(window.qaSensor);
    window.qaSensor=setInterval(()=>dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:g})),32)
   }
  });
  await shot('steering','#steeringChoice','#chooseTilt #chooseArrows');
  const pose=async(roll,pitch,selector)=>{await page.evaluate(p=>qaPose(...p),[roll,pitch]);await wait(selector)};
  await tap('#chooseTilt');await pose(0,36,'#trialTrack.live');
  assert.equal(await page.locator('#tiltTrial input[type=checkbox]').count(),0);
  await shot('turn-calibration','#steeringChoice','#trialNext #trialReset #tiltGain #trialTrack');
  await pose(-17,36,'#tryLeft.done');await pose(17,36,'#tryRight.done');await pose(0,36,'#trialNext:enabled');
  await tap('#trialNext');await wait('#pitchTrack.live');
  await shot('lean-calibration','#steeringChoice','#trialBack #trialOK #pitchGain #pitchTrack');
  await pose(0,18,'#tryFront.done');await pose(0,54,'#tryBack.done');await pose(0,36,'#trialOK:enabled');
  await tap('#trialCancel');await page.evaluate(()=>clearInterval(window.qaSensor));
  await tap('#chooseArrows');await wait('#introGuide.briefing[open]');
  await shot('brief','#introGuide','#introNext','#introCard');
  await tap('#introNext');await wait('#padStart');
  await shot('ride','#hud','#padGas #padClutch #padStart #pov #pause #miniOpen #padStand #horn #hudFold','#dash,#course,#timebox');
  const touch=page.touchscreen;
  for(const q of ['#padClutch','#padGas','[data-control=ArrowLeft]']){
   const rect=await page.locator(q).boundingBox();
   await touch.tap(rect.x+rect.width/2,rect.y+rect.height/2);
   assert.equal(await page.evaluate(()=>window.qaPress),await page.getAttribute(q,'data-control'),q)
  }
  await page.waitForFunction(()=>!document.querySelector('#ridePad .down'));
  await tap('#pov');await page.waitForFunction(()=>document.getElementById('camLabel').textContent==='第三人稱');
  await tap('#padStand');await wait('#padStand[aria-pressed=true]');await tap('#padStand');
  await tap('#hudFold');await wait('#hudFold[aria-expanded=false]');
  assert.ok(await page.isHidden('#map')&&await page.isVisible('#lessonText'));
  await shot('folded','#hud','#hudFold #miniOpen #pause #padRescue #lessonReview #padGas #padClutch','#dash,#course,#timebox');
  await tap('#miniOpen');await wait('#atlas[open]');
  assert.equal(await page.innerText('#mapPace'),'發動與起步');
  assert.match(await page.innerText('#mapTarget'),/^01 \/ 09/);
  await shot('map','#atlas','#atlasExit');await tap('#atlasExit');
  await tap('#hudFold');await wait('#hudFold[aria-expanded=true]');
  if(id==='app'||id==='se'){
   await page.evaluate(()=>qaDrill('leg'));
   await wait('#introGuide.briefing[open]');
   assert.match(await page.innerText('#introTitle'),/8 字/);
   assert.deepEqual((await page.evaluate(()=>qaCourse())).slice(1),[2,0,0,0]);
   await shot('eight','#introGuide','#introNext','#introCard');
   await tap('#introNext');
   assert.deepEqual(await page.evaluate(()=>qaWrongTurn()),[true,true]);
   await shot('eight-rejoin','#hud','#padGas #padClutch #pov #pause #miniOpen','#coach,#dash');
   assert.match(await page.innerText('#lessonText'),/交叉點.*遠錐右彎/);
   await page.evaluate(()=>qaDrill('lift'));
   await wait('#introGuide.briefing[open]');
   assert.equal(await page.innerText('#introTitle'),'彈離合器孤輪');
   assert.deepEqual((await page.evaluate(()=>qaCourse())).slice(1),[0,0,2,3]);
   await shot('clutch-lift','#introGuide','#introNext','#introCard');
   await tap('#introNext');
   assert.deepEqual(await page.evaluate(()=>qaBrakeZone()),[true,'定點煞停',true]);
   await page.waitForFunction(()=>document.getElementById('lessonTitle').textContent.includes('煞停'));
   await shot('academy-brake','#hud','#padGas #padClutch #pause','#coach')
  }
  await tap('#pause');await wait('#pauseHome');await shot('pause','#modal','#pauseHome #accept');
  await tap('#pauseHome');await shot('confirm','#actionConfirm','#confirmCancel #confirmOK');
  if(id==='app'||id==='se'){
   await tap('#confirmCancel');
   await page.evaluate(()=>qaFinish());
   await wait('#lapWelcome');
   assert.equal(await page.innerText('#accept'),'回到車庫');
   await shot('handoff','#modal','#viewPractice #accept #close');
   await tap('#accept');await wait('#introGuide[data-phase=handoff]');
   assert.equal(await page.innerText('#introNext'),'開始介面導覽');
   await shot('garage-handoff','#introGuide','#introNext','#introCard');
   await tap('#introNext');await wait('#introGuide[data-phase=tips]');
   assert.match(await page.innerText('#introTitle'),/挑一台喜歡的車/);
   await shot('garage-tips','#introGuide','#introDismiss #introNext','#introCard');
   await tap('#introDismiss')
  }else await tap('#confirmOK');
  if(await page.isVisible('#start'))await tap('#start');
  await tap('#journeyMap');await tap('#twSchool');await tap('#planFly');await wait('#airReset',120000);
  await page.waitForSelector('#loader',{state:'hidden',timeout:120000});
  await shot('flight','#air','#airTouch #airReset #airBack #airMap','#airTouch,#airMini,#airRead');
  const [cones,...equipment]=await page.evaluate(()=>qaCourse());
  assert.ok(cones>2);assert.deepEqual(equipment,[2,5,2,3]);
  await tap('#airReset');await tap('#airMap');await wait('#airAtlas[open]');
  await shot('flight-map','#airAtlas','#airChartBack #airFitRoute #airFit #airMinus #airPlus');
  assert.equal(await page.getAttribute('#airFitRoute','aria-pressed'),'true');
  await tap('#airFit');await wait('#airFit[aria-pressed=true]');
  await tap('#airFitRoute');await wait('#airFitRoute[aria-pressed=true]');
  await tap('#airChartBack');await tap('#airBack');await tap('#planCancel');
  await wait('#journeyTitle[open]');
  await tap('#journeyMap');await tap('#twForest');await tap('#lockRoute');await tap('#journeyGo');
  await wait('#countdown',120000);
  await resize(upright);
  await settle();assert.ok(['countdown','ride'].includes(await page.evaluate(()=>qaRide().mode)));
  await resume();
  await wait('#hud',120000);await page.waitForSelector('#countdown',{state:'hidden',timeout:30000});
  await shot('trail','#hud','#miniOpen #padStart #padGas #padClutch #pilot #pause #pov #hudFold #miniAxis #rideFly #rideKeys #padRescue #home','#dash,#course,#timebox');
  await tap('#hudFold');await wait('#hudFold[aria-expanded=false]');
  assert.ok(await page.isHidden('#course'));
  await page.waitForFunction(()=>{
   const tip=document.getElementById('toast');
   return tip.hidden||!tip.textContent.includes('自動駕駛')
  },null,{timeout:2000});
  await shot('trail-folded','#hud','#miniOpen #pause #padRescue #hudFold #padStart #padGas #padClutch','#dash,#timebox');
  await tap('#hudFold');await wait('#pilot');
  assert.deepEqual(await page.evaluate(()=>qaCourse()),[0,0,0,0,0]);
  await tap('#padStart');
  await wait('#padCare #beam');
  assert.equal(await page.innerText('#gear'),'N');
  assert.match(await page.textContent('#toast'),/按住「離合器」底部.*「升檔」/);
  await shot('launch-cue','#hud','#beam #padGas #padClutch #pause','#toast,#dash,#course,#timebox');
  assert.equal(await page.locator('#padCare button').count(),1);
  const care=await page.locator('#padCare').boundingBox(),lamp=await page.locator('#beam').boundingBox();
  assert.ok(Math.abs(lamp.x-care.x)<1&&Math.abs(lamp.width-(care.width-3)/2)<1,'headlight stays in the left slot');
  const empty={x:care.x+care.width*.75,y:care.y+care.height/2};
  assert.ok(await page.evaluate(({x,y})=>!document.elementFromPoint(x,y)?.closest('button,[role=slider]'),empty));
  const beamState=()=>page.getAttribute('#beam','aria-pressed');
  const originalBeam=await beamState();
  await tap('#beam');assert.notEqual(await beamState(),originalBeam);
  await touch.tap(empty.x,empty.y);assert.notEqual(await beamState(),originalBeam);
  await tap('#beam');assert.equal(await beamState(),originalBeam);
  await shot('headlight','#hud','#beam #padGas #padClutch #pause','#dash,#course,#timebox');
  await page.waitForFunction(()=>!document.querySelector('#ridePad .down'));
  if(id==='app'){
   await tap('#pilot');
   await page.waitForFunction(()=>qaRide().elapsed>0&&qaRide().v>1,null,{timeout:30000});
   await resize(upright);await settle();
   const frozen=await page.evaluate(()=>qaRide());
   assert.ok(frozen.v>0&&frozen.elapsed>0);
   await resume();
   await page.waitForFunction(({elapsed,x,z})=>{
    const now=qaRide();
    return now.elapsed>elapsed&&Math.hypot(now.x-x,now.z-z)>.1
   },frozen);
   console.log('Exploration rotated at',frozen.elapsed,'m, speed',frozen.v,'m/s, then continued')
  }
  if(id==='app'){
   await tap('#home');await tap('#confirmOK')
  }else{
   if(id==='iphone12'){
    for(const [name,label] of [['kids-face','直上'],['kids-spur','右側繞樹']]){
     await page.evaluate(spur=>qaKidsHill(spur),name==='kids-spur');
     await page.waitForFunction(label=>document.getElementById('segment').textContent.includes(label),label);
     await shot(name,'#hud','#padGas #padClutch #pause','#dash,#course,#timebox')
    }
   }
   assert.ok(await page.evaluate(()=>qaCross()));
   await tap('#home');await tap('#confirmOK')
  }
  await wait('#start');
  if(id==='app'||id==='se')await replayGarage();
  run.taps=await page.evaluate(()=>window.qaTaps);assert.ok(run.taps>=25,'missing trusted touch events');
 }catch(e){
  fault(e.stack.slice(0,580));

  await page.screenshot({path:out+'/'+id+'-failure.png',scale:'css',timeout:5000}).catch(()=>{})
 }finally{save();await page.close()}
}
(async()=>{
 if(process.argv.length>2)assert.ok(process.argv.length===3&&(academyOnly||mapsOnly||Object.hasOwn(profiles,filter)),'Use --academy, --maps or --only=se|iphone12|max|app');
 fs.mkdirSync(out,{recursive:true});
 execFileSync(process.execPath,guideOnly||flightOnly||process.env.QA_OFFROAD==='1'?['build.mjs','--pages']:['build.mjs','--beta','1'],{stdio:'inherit'});
 report.version=fs.readFileSync('VERSION','utf8').trim();
 // Release the preceding WebGL process and its drawing buffers before the next device.
 for(const [id,entry] of Object.entries(profiles))if(academyOnly||process.env.QA_COAST==='1'?id==='se':!filter||id===filter){
  const browser=await webkit.launch();report.engine=browser.version();
  try{await exercise(browser,id,entry)}finally{await browser.close()}
 }
 const views=report.runs.flatMap(r=>r.views);
 const failures=report.runs.flatMap(r=>r.errors).length+views.filter(v=>v.issues.length).length;
 console.log(views.length+' screenshots, '+failures+' failed checks. '+out+'/index.html');
 if(failures)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1});
