const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function probe(){
 window.fixture=()=>{
  globes.award({bike:0,route:0,weather:1});
  const draw=renderer.render.bind(renderer);
  let current,eye;
  renderer.render=(scene,camera)=>{
   if(crystalViewer.active){current=scene;eye=camera}
   draw(scene,camera)
  };
  window.memory=()=>({...renderer.info.memory});
  window.tryLocked=()=>crystalViewer.open(0,2,3);
  window.masterSet=()=>{
   for(let w=0;w<4;w++)globes.award({bike:0,route:2,weather:w});
   $('shelves').dispatchEvent(new Event('library'))
  };
  window.observation=()=>{
   const dust=current.children.find(o=>o.isPoints||o.isLineSegments);
   return {eye:eye.position.toArray(),version:dust.geometry.attributes.position.version,rain:!!dust.isLineSegments}
  };
  window.inspectFleet=()=>{
   for(let i=0;i<bikes.length;i++){
    const r=i%4,w=(i>>2)%4,parent=models[i].lean.parent;
    const geometries=new Set();
    models[i].lean.traverse(o=>{if(o.isMesh)geometries.add(o.geometry)});
    globes.award({bike:i,route:r,weather:w});
    crystalViewer.open(i,r,w);
    const frame=observation();
    let shared=0;
    current.traverse(o=>{if(geometries.has(o.geometry))shared++});
    if(shared<5||frame.rain!==(w===1)||!$('crystalName').textContent.includes(bikes[i].name))throw Error('Wrong exhibit '+i);
    if(!current.children.some(o=>o.geometry?.type==='SphereGeometry'&&o.material.isShaderMaterial))throw Error('Missing glass');
    $('crystalClose').click();
    if(models[i].lean.parent!==parent||crystalViewer.active)throw Error('Garage not restored');
   }
  }
 }
}
phoneTest(probe,async (page,send)=>{
 await page.tap('#introSkip');await page.evaluate(()=>fixture());await page.tap('#collect');
 const before=await page.evaluate(()=>memory());
 await page.tap('[data-route-id="0"][data-weather-id="1"]');
 await page.waitForSelector('#crystalViewer',{timeout:6000});
 assert.match(await page.innerText('#crystalViewer'),/已收藏/);
 const state=()=>page.evaluate(()=>observation());
 const original=await state();
 assert.ok(original.rain);
 await page.waitForFunction(v=>observation().version>v,original.version);
 const point=(id,x,y=191)=>({id,x,y});
 await send('Start',point(1,310));await send('Move',point(1,580,248));await send('End');
 await page.waitForFunction(x=>Math.abs(x-observation().eye[0])>1,original.eye[0]);
 const distance=({eye:[x,,z]})=>Math.hypot(x,z);
 const rotated=distance(await state());
 await send('Start',point(1,365),point(2,475));
 await send('Move',point(1,310),point(2,530));await send('End');
 await page.waitForFunction(d=>{const [x,,z]=observation().eye;return Math.hypot(x,z)<d*.83},rotated);
 await page.tap('#crystalReset');await page.waitForFunction(x=>Math.abs(x-observation().eye[0])<.01,original.eye[0]);
 await page.tap('#crystalSpin');await page.waitForFunction(x=>Math.abs(x-observation().eye[0])>.05,original.eye[0]);
 await page.keyboard.press('Escape');await page.waitForSelector('#crystalViewer',{state:'detached',timeout:4000});
 assert.equal(await page.getAttribute('#shelves [aria-pressed=true]','data-weather-id'),'1');
 await page.tap('[data-route-id="2"][data-weather-id="3"]');await page.evaluate(()=>tryLocked());
 assert.equal(await page.locator('#inspectGlobe,#crystalViewer').count(),0);
 assert.equal(await page.locator('#exhibit .sealed').count(),1);
 await page.evaluate(()=>masterSet());
 assert.ok((await page.locator('#inspectGlobe .gilded').boundingBox()).width>35);
 await page.tap('#inspectGlobe');
 assert.match(await page.innerText('#crystalViewer'),/全氣候徽章・金色底座/);
 assert.ok(!(await state()).rain);
 await page.tap('#crystalPlus');
 await page.waitForFunction(d=>{const [x,,z]=observation().eye;return Math.hypot(x,z)<d*.85},distance(original),{timeout:6000});
 await page.tap('#crystalClose');
 assert.deepEqual(await page.evaluate(()=>memory()),before);
 await page.evaluate(()=>inspectFleet());
 assert.deepEqual(await page.evaluate(()=>memory()),before);
 await page.tap('#useGlobe');
 console.log('PASS: actual 19 garage models, 4 routes, 4 climates, animated particles, touch orbit/pinch, zoom controls, reset, return and resource cleanup')
}).catch(e=>{console.error(e);process.exitCode=1});
