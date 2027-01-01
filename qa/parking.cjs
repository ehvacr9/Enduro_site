// Run node build.mjs first. Camera positions in local metres, +z towards the trees.
const {chromium}=require('./iphone/node_modules/playwright');
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const path='test-results/parking/'+(process.argv[2]||'current');
fs.mkdirSync(path,{recursive:true});
function probe(){
 window.lot={
  info:()=>({state:mode,vehicles:sections.filter(o=>o.name.startsWith('停車場 ')).map(o=>o.name),riders:trailTraffic.riders.length}),
  async fly(){await enterFlight(false)},
  point([x,z,tx,tz,h=2,pitch=.21,id=0]){
   wx=climateFor(id,id===1?.78:0);weatherUI();changeSky();
   placeFlight({x,y:getHeight(x,z)+h,z,yaw:atan2(tx-x,z-tz),pitch})
  },
  sample(){
   const eye=mode==='fly'?airCam:camera,tiles=mode==='fly'?flight.nearTiles:rideTiles;
   const c=document.createElement('canvas'),w=c.width=320,h=c.height=180;
   const ctx=c.getContext('2d',{willReadFrequently:true}),src=renderer.domElement;
   const vp=renderer.getViewport(new T.Vector4()),d=renderer.getPixelRatio(),sw=round(vp.z*d),sh=round(vp.w*d);
   const capture=()=>{
    renderTrailView(eye,tiles);
    ctx.drawImage(src,0,src.height-sh,sw,sh,0,0,w,h);
    return ctx.getImageData(0,0,w,h).data
   };
   renderer.shadowMap.needsUpdate=true;
   const a=capture(),b=capture(),f=capture();
   let changed=0,dark=0;
   for(let i=0;i<a.length;i+=4){
    if(a[i]+a[i+1]+a[i+2]<12)dark++;
    for(let j=i;j<i+3;j++)if(abs(a[j]-b[j])>20||abs(b[j]-f[j])>20){changed++;break}
   }
   return {changed,dark,calls:renderer.info.render.calls,tri:renderer.info.render.triangles,error:renderer.getContext().getError()}
  }
 }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900}}),errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',msg=>{if(msg.type()==='error'||msg.text().includes('沿用基本林相')){
   console.error(msg.text().slice(0,1100));errors.push(msg.text().slice(0,300))
  }});
  page.setDefaultTimeout(180000);
  await page.route(/^https?:/,r=>r.abort());
  const entry='thumbnails();choose(0);';
  let src=fs.readFileSync('dist/game.js','utf8').replace(entry,()=> '('+probe.toString()+')();'+entry)
   .replace('trailTraffic.startRide(publicRoom.active);','trailTraffic.startRide(publicRoom.active,46013);');
  if(process.argv.includes('--basic'))src=src.replace('prepareField(),kidsHill.load()','prepareField(),null');
  await page.route(/\/game\.js(?:\?.*)?$/,r=>r.fulfill({contentType:'text/javascript',body:src}));
  await page.goto(pathToFileURL('dist/index.html').href);
  for(const s of ['#introSkip','#routeSelect','#twForest','[data-route="0"]','#lockRoute','#start'])await page.click(s);
  await page.waitForFunction(()=>lot.info().state==='ride'||document.querySelector('#loader.failed'));
  const info=await page.evaluate(()=>lot.info());console.log(info);assert.equal(info.state,'ride');
  await page.waitForSelector('#countdown',{state:'hidden'});
  const stats={};
  async function shot(name){
   await page.waitForTimeout(530);
   await page.screenshot({path:path+'/'+name+'.png'});
   const r=stats[name]=await page.evaluate(()=>lot.sample());console.log(name,r);
   assert.equal(r.error,0);assert.ok(r.dark<320*180*.6);assert.ok(r.changed<100,name+' shadow refresh')
  }
  await shot('start');
  await page.keyboard.press('u');
  await page.waitForTimeout(4100);
  await shot('ride');
  await page.evaluate(()=>lot.fly());
  assert.equal(await page.evaluate(()=>lot.info().state),'fly');
  for(const [name,loc] of Object.entries({
   gate:[2,-12,0,2,2.2,.125],truck:[1,-5,5.5,-.7,1.9,.20],vans:[.9,4,-4.9,4,2.05,.21],
   hitch:[.4,4.6,5,0,2.4,.22],blue:[-.9,12,-4.9,6,2,.2],motos:[-1.5,3.6,2.2,7,1.9,.24],
   trunk:[1.7,2,-2.5,-4,2,.21],exit:[-2,12,1.6,24,2.35,.135],return:[5,14,-3,6,2.45,.13],
   dusk:[.9,4,-4.9,4,2.05,.21,4],rain:[1,-5,5.5,-.7,1.9,.20,1],above:[1,7,2,9,14,1.35]
  })){
   await page.evaluate(loc=>lot.point(loc),loc);await shot(name)
  }
  fs.writeFileSync(path+'/check.json',JSON.stringify({info,stats,errors},null,2));assert.deepEqual(errors,[]);
  if(path.endsWith('/current'))assert.equal(info.vehicles.length,11)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
