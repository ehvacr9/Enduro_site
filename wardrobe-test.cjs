// Run after node build.mjs. Probe the production player meshes, including the cached ride batches.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function inspect(){
 function verify(m,expected,batch){
  const seen=new Set();
  function check(tag,color){
   const wanted=C(expected[tag.zone]);
   if(tag.shade<0)wanted.multiplyScalar(1+tag.shade);
   if(tag.shade>0)wanted.lerp(C(0xfff9ea),tag.shade);
   if(color.toArray().some((n,i)=>Math.abs(n-wanted.toArray()[i])>.00001))throw Error('Wrong dye '+tag.zone);
   seen.add(tag.zone)
  }
  for(const root of [m.rider.limbs,m.rider.torso])root.traverse(o=>{
   if(!o.isMesh||!!o.geometry.attributes.riderPart!==batch)return;
   if(o.material.userData.dye)check(o.material.userData.dye,o.material.color);
   for(const [tag,start,end] of o.geometry.userData.dyes||[]){
    for(const i of [start,end-1])check(tag,C().fromBufferAttribute(o.geometry.attributes.color,i))
   }
  });
  if(seen.size!==(batch?8:12))throw Error('Missing zones '+[...seen]);
 }
 window.tryKits=()=>{
  const expected=JSON.parse(localStorage.getItem('ghk/rider-kit/1')).looks[0];
  for(let i=0;i<bikes.length;i++){
   choose(i);
   const m=models[i];
   verify(m,expected,false);
   rideParts(m,true);verify(m,expected,true);rideParts(m,false);
   const other=expected.map(n=>n^0xffffff);
   paintRider(m,other);verify(m,other,false);
   rideParts(m,true);verify(m,other,true);rideParts(m,false);
   paintRider(m,expected);verify(m,expected,true);
   if(mat(white).color.getHex()!==white||mat(dark).color.getHex()!==dark)throw Error('Shared material changed')
  }
  choose(0);return bikes.length
 };
 window.kitProbe=()=>{
  const m=models[selected],r=m.rider;
  const saved=JSON.parse(localStorage.getItem('ghk/rider-kit/1'));
  if(mode==='ride'){
   verify(m,saved.looks[saved.worn],true);verify(m,saved.looks[saved.worn],false)
  }
  return {selected,mode,firstView,visible:[r.torso.visible,r.limbs.visible],colors:r.colors,saved,rotation:studio.quaternion.toArray(),zoom:parseInt($('kitScale').value)}
 }
}
phoneTest(inspect,async(page,send)=>{
 const tap=id=>page.tap('#'+id,{timeout:12000});
 const probe=()=>page.evaluate(()=>kitProbe());
 const settle=()=>page.waitForFunction(()=>!document.querySelector('#menu').inert);
 const open=async()=>{await tap('kitOpen');await settle();assert.deepEqual((await probe()).visible,[true,true])};
 const apply=async()=>{await tap('kitApply');await settle();assert.deepEqual((await probe()).visible,[false,false])};
 await page.click('#introSkip');
 await open();
 assert.equal(await page.locator('#kitRack button').count(),6);
 for(const [width,height] of [[844,390],[390,844],[667,375],[568,320]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(300);
  const covered=await page.evaluate(()=>[...document.querySelectorAll('#wardrobe button:not(:disabled)')].filter(el=>{
   const r=el.getBoundingClientRect();
   return !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }).map(el=>el.id||el.title||el.textContent));
  assert.deepEqual(covered,[],width+' controls '+covered);
  const r=await page.locator('#kitStage').boundingBox(),turn=width<height;
  const pair=d=>[-1,1].map((n,id)=>({id,x:r.x+r.width/2+(turn?0:n*d),y:r.y+r.height/2+(turn?n*d:0)}));
  await send('Start',...pair(42));await send('Move',...pair(84));await send('End');
  assert.ok(Math.abs((await probe()).zoom-200)<3,'pinch out');
  await send('Start',...pair(84));await send('Move',...pair(42));await send('End');
  assert.ok(Math.abs((await probe()).zoom-100)<3,'pinch in');
  assert.equal(await page.evaluate(()=>visualViewport.scale),1)
 }
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(300);
 const before=await probe();
 await send('Start',{id:1,x:195,y:140});
 await send('Move',{id:1,x:275,y:175});
 await send('End');await page.waitForTimeout(200);
 const rotated=await probe();
 assert.notDeepEqual(rotated.rotation,before.rotation);
 await page.keyboard.press('ArrowRight');await page.waitForTimeout(250);
 assert.notDeepEqual((await probe()).rotation,rotated.rotation);
 assert.equal((await probe()).selected,before.selected);
 const expected=[];
 for(let i=0;i<6;i++){
  await tap('kitRack button:nth-child('+(i+1)+')');
  for(let j=0;j<2;j++){
   await tap('kitZones button:nth-child('+(j+1)+')');
   const color=0x1270a0+(i*2+j)*0x101001;
   expected.push(color);
   await page.locator('#kitCustom').fill('#'+color.toString(16).padStart(6,'0'))
  }
 }
 assert.deepEqual((await probe()).colors,expected);
 assert.equal((await probe()).saved,null);
 await page.keyboard.press('Escape');await tap('confirmCancel');
 await apply();
 assert.deepEqual((await probe()).saved.looks,[expected,null,null]);
 await page.reload();await page.click('#introSkip');
 assert.deepEqual((await probe()).colors,expected);
 assert.equal(await page.evaluate(()=>tryKits()),19);
 console.log('All 19 bikes, 12 dye zones, reused batches, phone controls and storage reload passed');
 await open();await tap('kitMatch');await tap('kitUndo');
 assert.deepEqual((await probe()).colors,expected);
 await tap('kitColors button:nth-child(2)');await tap('kitSlots button:nth-child(2)');await apply();
 const second=await probe();
 assert.deepEqual(second.saved.looks[0],expected);
 assert.equal(second.colors[0],0x171b20);
 await open();await tap('kitColors button:nth-child(4)');await tap('kitBack');await tap('confirmOK');await settle();
 assert.deepEqual((await probe()).colors,second.colors);
 await open();await tap('kitSlots button:nth-child(1)');await apply();
 assert.deepEqual((await probe()).colors,expected);
 await tap('start');
 await page.waitForSelector('#chooseArrows');
 await tap('chooseArrows');await page.waitForSelector('#introGuide[open].briefing');
 await tap('introNext');await page.waitForFunction(()=>kitProbe().mode==='ride');
 assert.deepEqual((await probe()).visible,[false,true]);
 await tap('pov');await page.waitForFunction(()=>kitProbe().visible[0]);
 assert.equal((await probe()).firstView,false);
 await tap('home');await tap('confirmOK');await page.waitForSelector('#menu');
 assert.deepEqual((await probe()).visible,[false,false]);
 await page.emulateMedia({reducedMotion:'reduce'});
 await open();await tap('kitSlots button:nth-child(3)');await tap('kitColors button:nth-child(6)');
 await page.evaluate(()=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k==='ghk/rider-kit/1')throw new DOMException('Quota exceeded','QuotaExceededError');
   return write.call(this,k,v)
  }
 });
 await tap('kitApply');assert.ok(await page.isVisible('#kitError'));
 assert.equal((await probe()).saved.looks[2],null);
 await tap('kitBack');await tap('confirmOK');await settle();
 assert.deepEqual((await probe()).colors,expected);
 console.log('Slot switching, discard, first/third person, garage return and storage errors passed')
}).catch(e=>{console.error(e);process.exitCode=1});
