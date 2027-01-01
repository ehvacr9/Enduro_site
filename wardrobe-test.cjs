// Run after node build.mjs. Probe the production player meshes, including the cached ride batches.
const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function inspect(){
 function verify(m,expected,batch){
  const seen=new Set(),surfaces=new Set(),panels=new Set();
  function check(tag,color){
   const i=tag.zone>>1;
   const preset=tag.detail&&kitFinishes[i][tag.detail].find(p=>p.main===expected[2*i]&&p.accent===expected[2*i+1]);
   const wanted=C(preset?.detail??expected[tag.zone]);
   if(tag.shade<0)wanted.multiplyScalar(1+tag.shade);
   if(tag.shade>0)wanted.lerp(C(0xfff9ea),tag.shade);
   if(color.toArray().some((n,i)=>Math.abs(n-wanted.toArray()[i])>.00001))throw Error('Wrong dye '+tag.zone);
   seen.add(tag.zone)
  }
  for(const root of [m.rider.limbs,m.rider.torso])root.traverse(o=>{
   if(!o.isMesh||!!o.geometry.attributes.riderPart!==batch)return;
   const finish=o.geometry.attributes.kitMaterial;
   if(finish){
    if(finish.count!==o.geometry.attributes.position.count)throw Error('Misaligned finish mask');
    if(finish.itemSize!==4)throw Error('Missing print channels');
    const stamp=o.geometry.attributes.kitStamp;
    if(stamp?.itemSize!==4||stamp.count!==finish.count)throw Error('Misaligned badge mask');
    for(const [part,id,a,b] of o.geometry.userData.printAreas||[]){
     if(a<0||a>=b||b>stamp.count)throw Error('Invalid print area '+id);
     const item=kitModels[part].findIndex(v=>v.id===id)+1;
     let i=a;
     while(i<b&&!stamp.getX(i))i++;
     if(i===b||!item||(stamp.getW(i)&15)!==item||stamp.getX(i)>kitMarks.rows*4||stamp.getY(i)>kitMarks.rows*4)throw Error('Wrong badge '+id);
     panels.add(stamp.getZ(i)&15);
     const paint=kitFinishes[part][id].find(p=>p.main===expected[part*2]&&p.accent===expected[part*2+1]);
     const variant=paint?.edition??0;
     if(stamp.getW(i)>>5!==variant)throw Error('Wrong edition '+id+' '+paint?.id)
    }
    for(let j=0;j<finish.count;j++)surfaces.add(finish.getX(j)&7)
   }
   if(o.material.userData.dye)check(o.material.userData.dye,o.material.color);
   for(const [tag,start,end] of o.geometry.userData.dyes||[]){
    if(tag.zone===2&&finish&&o.geometry.attributes.kitStamp.getX(start))throw Error('Branded lens');
    if(tag.model){
     const i=tag.zone>>1,paint=kitFinishes[i][tag.model].find(p=>p.main===expected[2*i]&&p.accent===expected[2*i+1]);
     if(finish.getX(start)>>3!==(paint?.print??0))throw Error('Lost print '+tag.model)
    }
    for(const i of [start,end-1])check(tag,C().fromBufferAttribute(o.geometry.attributes.color,i))
   }
  });
  const wanted=batch?[1,2,5]:[1,2,3,4,5];
  for(const n of wanted)if(!surfaces.has(n))throw Error('Missing surface '+n);
  for(const n of batch?[4,5,6,7,8,9,11,14]:[1,2,3,4,5,6,7,8,9,10,11,14])if(!panels.has(n))throw Error('Missing panel '+n);
  if(seen.size!==(batch?12:18))throw Error('Missing zones '+[...seen]);
 }
 window.tryPalette=()=>{
  const m=models[selected],items=m.rider.items.slice(),finishes=readKitFinishes({items});
  const tex=kitMarks.texture(),sheet=tex.image;
  if(renderer.capabilities.isWebGL2){
   if(!tex.isDataArrayTexture||sheet.depth!==kitMarks.rows*4||sheet.width!==320||sheet.height!==160)throw Error('Bad decal layout');
   const size=320*160*4;
   for(let i=0;i<sheet.depth;i++){
    const layer=sheet.data.subarray(i*size,(i+1)*size);
    if(!layer.some(v=>v))throw Error('Missing artwork '+(i+1));
    for(let j=0;j<layer.length;j+=4)if(layer[j+3]&&((j/4)%320<4||(j/4)%320>=316||j<5120||j>=size-5120))throw Error('Badge overflow '+i)
   }
  }else if(tex.generateMipmaps)throw Error('Unisolated fallback');
  // These editions must not fall back to another colorway's graphics.
  for(const [part,model,ids] of [[0,'aviator-22',['double-orange','warning','qatar','ottobiano']],
   [0,'gpx-65',['silver','red-grey']],[0,'xtrack',['black-yellow']],
   [2,'360',['twilight']],[3,'360',['twilight']],[2,'sepro',['stripes']],[3,'sepro',['stripes']],
   [1,'racecraft',['kloog','cox','brentwood','magemo','crush','flash']],
   [4,'crossfire',['black']],[5,'bomber',['black-green']]]){
   const editions=ids.map(id=>kitFinishes[part][model].find(p=>p.id===id)?.edition);
   if(!editions.every(v=>v>0&&v<=7)||new Set(editions).size!==ids.length)throw Error('Missing edition '+model)
  }
  let count=0;
  for(const [i,list] of kitModels.entries()){
   const base=items[i];
   for(const {id} of list){
    const paints=kitFinishes[i][id];
    if(paints.length<(i<6?3:1)||paints.length>12||new Set(paints.map(p=>p.id)).size!==paints.length||
       new Set(paints.map(p=>p.main+'/'+p.accent)).size!==paints.length)throw Error('Invalid palette '+id);
    items[i]=id;
    for(const p of paints){
     if(!p.name||!p.label||![p.main,p.accent].every(n=>Number.isInteger(n)&&n>=0&&n<=0xffffff))throw Error(id);
     finishes[i][id]=p.id;
     const colors=kitColorsFor(items,finishes);
     if(colors[2*i]!==p.main||colors[2*i+1]!==p.accent)throw Error('Wrong pair '+id);
     fitGear(m,items,colors);verify(m,colors,false);
     if((p.print||p.edition||i>=6)&&i>=2){
      rideParts(m,true);verify(m,colors,true);rideParts(m,false)
     }
     let prints=0;
     for(const root of [m.rider.torso,m.rider.limbs])root.traverse(o=>{
      const attr=o.geometry?.attributes.kitMaterial;
      if(!attr)return;
      for(const [tag,start,end] of o.geometry.userData.dyes||[]){
       if((tag.zone>>1)!==i)continue;
       const style=tag.model?p.print||0:0;
       if((attr.getX(start)>>3)!==style||(attr.getX(end-1)>>3)!==style)throw Error('Print mismatch '+id+' '+p.id);
       if(style)prints++
      }
     });
     if(p.print&&!prints)throw Error('Missing graphic '+id+' '+p.id);
     if(p.detail!==undefined){
      let found=false;
      for(const root of [m.rider.torso,m.rider.limbs])root.traverse(o=>{
       if(o.geometry?.userData.dyes?.some(([tag])=>tag.detail===id&&(tag.zone>>1)===i))found=true
      });
      if(!found)throw Error('Missing accent '+id+' '+p.id)
     }
     count++
    }
   }
   items[i]=base
  }
  wardrobe.equip(m);return count
 };
 window.tryKits=()=>{
  const expected=JSON.parse(localStorage.getItem('ghk/rider-kit/2')).colors;
  const shapes=new Set();
  for(let i=0;i<bikes.length;i++){
   choose(i);
   const m=models[i],r=m.rider,shell=r.helm.children[0];
   if(r.hat!=='aviator-3')throw Error('Equip failed on bike '+i);
   for(const h of mxHelmets){
    fitHelmet(m,h.id);paintRider(m,expected);
    const g=shell.geometry,source=helmetShape(h.id,r.goggles);
    if(g.attributes.position.array!==source.attributes.position.array||
       g.attributes.kitStamp.array===source.attributes.kitStamp.array||
       g.attributes.color.array===source.attributes.color.array)throw Error('Position or dye storage '+h.id);
    if(r.helm.children.length!==1||r.helm.children[0]!==shell||r.hat!==h.id)throw Error('Helmet attachment '+h.id);
    if(!i){
     for(const name of ['position','normal','color']){
      if(!g.attributes[name].array.every(Number.isFinite))throw Error(h.id+' invalid '+name)
     }
     g.computeBoundingBox();shapes.add(g.boundingBox.getSize(new T.Vector3()).toArray().join(','))
    }
    verify(m,expected,false)
   }
   wardrobe.equip(m);
   verify(m,expected,false);
   rideParts(m,true);verify(m,expected,true);rideParts(m,false);
   // 已有合批的車換裝後，頂點區間與關節遮罩都要重建。
   for(let style=0;style<8;style++){
    const items=kitModels.map((list,n)=>list[(style+n)%list.length].id);
    fitGear(m,items,expected);
    if(m.rideParts||r.items.join()!==items.join())throw Error('Stale ride mesh '+i+' '+style);
    verify(m,expected,false);
    rideParts(m,true);verify(m,expected,true);rideParts(m,false);
    for(const o of [r.armor,r.arms[0].el,r.arms[1].tricep,r.legs[0].knee.children[0],r.chest,r.arms[0].cover,r.arms[1].a,r.arms[0].c,r.legs[0].thigh,r.legs[0].shaft.children[0]]){
     if(!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('Invalid geometry')
    }
   }
   wardrobe.equip(m);rideParts(m,true);rideParts(m,false);
   const other=expected.map(n=>n^0xffffff);
   paintRider(m,other);verify(m,other,false);
   rideParts(m,true);verify(m,other,true);rideParts(m,false);
   paintRider(m,expected);verify(m,expected,true);
   if(mat(white).color.getHex()!==white||mat(dark).color.getHex()!==dark)throw Error('Shared material changed')
  }
  choose(0);
  if(models.filter(m=>m.rideParts).length!==1)throw Error('Retained old cockpit batch');
  const a=models[0],b=models[1],chest=b.rider.chest.geometry,helmet=b.rider.helm.children[0].geometry;
  if(a.rider.chest.geometry!==chest||a.rider.helm.children[0].geometry!==helmet)throw Error('Duplicate equipped kit');
  let disposed=0;
  const observe=()=>disposed++;
  chest.addEventListener('dispose',observe);
  const draft=expected.slice();draft[4]^=0xffffff;
  paintRider(a,draft);verify(a,draft,false);verify(b,expected,false);
  if(disposed||a.rider.chest.geometry===chest||a.rider.helm.children[0].geometry!==helmet)throw Error('Changed unrelated equipment');
  a.rider.chest.geometry.addEventListener('dispose',observe);
  wardrobe.equip(a);
  if(disposed!==1||a.rider.chest.geometry!==chest)throw Error('Draft geometry was not released');
  chest.removeEventListener('dispose',observe);
  return [bikes.length,shapes.size]
 };
 // 追蹤原本位於游標或兩指之間的 3D 座標，驗證實際投影而非倍率文字。
 window.markKitPoint=({x,y})=>{
  const event={clientX:x,clientY:y};
  const point=new T.Vector3(2*gameX(event)/innerWidth-1,1-2*gameY(event)/innerHeight,.97).unproject(studio);
  window.kitPoint=()=>{
   const p=point.clone().project(studio),u=(p.x+1)*innerWidth*.5,v=(1-p.y)*innerHeight*.5;
   return turnedScreen?[innerHeight-v,u]:[u,v]
  }
 };
 window.kitProbe=()=>{
  const m=models[selected],r=m.rider;
  const saved=JSON.parse(localStorage.getItem('ghk/rider-kit/2'));
  if(mode==='ride'){
   if(r.hat!==saved.hat||r.items.slice(1).join()!==saved.gear.join())throw Error('Helmet changed on ride');
   verify(m,saved.colors,true);verify(m,saved.colors,false)
  }
  return {selected,mode,firstView,hat:r.hat,items:r.items,gain:master?.gain.value,clip:$('firstIdle').paused,
   part:$('kitPart').textContent,standing:r.torso.parent!==m.frame&&r.limbs.parent===r.torso.parent&&
    !r.torso.parent.getObjectById(m.root.id)&&r.legs.every(l=>Math.abs(l.boot.position.y-.083)<.001),
   body:r.torso.position.toArray(),visible:[r.torso.visible,r.limbs.visible],colors:r.colors,saved,rotation:studio.quaternion.toArray(),zoom:parseInt($('kitScale').value)}
 }
}
phoneTest(inspect,async(page,send)=>{
 const tap=id=>page.tap('#'+id,{timeout:12000});
 const probe=()=>page.evaluate(()=>kitProbe());
 const settle=()=>page.waitForFunction(()=>!document.querySelector('#menu').inert);
 const open=async()=>{await tap('kitOpen');await settle();assert.deepEqual((await probe()).visible,[true,true])};
 const exit=async()=>{
  await tap('kitBack');await settle();
  assert.ok(await page.isHidden('#actionConfirm'));
  assert.deepEqual((await probe()).visible,[false,false])
 };
 const reminder=async()=>{
  await page.waitForSelector('#actionConfirm[open]');
  assert.equal(await page.innerText('#confirmTitle'),'裝備尚未儲存');
  assert.equal(await page.innerText('#confirmCancel'),'繼續試穿');
  assert.equal(await page.innerText('#confirmOK'),'放棄並離開')
 };
 const discard=async()=>{
  await reminder();await tap('confirmOK');await settle();
  assert.deepEqual((await probe()).visible,[false,false])
 };
 const confirm=async()=>{
  assert.ok(await page.isEnabled('#kitApply'));
  await tap('kitApply');await page.waitForFunction(()=>!document.querySelector('#wardrobe').inert);
  assert.ok(await page.isDisabled('#kitApply'))
 };
 const helmets=()=>tap('kitRack button:nth-child(7)');
 await page.click('#introSkip');
 assert.equal(await page.textContent('#kitApply'),'儲存');
 assert.equal((await probe()).hat,'oneal-3');
 assert.equal(await page.locator('#family #kitOpen,#kitSlots,#kitMatch').count(),0);
 assert.equal(await page.innerText('#prepTools #kitOpen'),'穿裝備');
 await page.waitForFunction(()=>kitProbe().gain>.1);
 assert.equal(await page.locator('#kitCurtain,#bayCurtain *').count(),0);
 await page.evaluate(()=>{
  const shade=document.querySelector('#bayCurtain'),animate=shade.animate.bind(shade);
  window.dressingFades=[];
  shade.animate=(frames,options)=>{
   if(frames[0].opacity===1&&+getComputedStyle(shade).opacity<.99)throw Error('Scene not covered');
   dressingFades.push(frames.map(f=>f.opacity));return animate(frames,options)
  }
 });
 await open();
 const standing=await probe();assert.ok(standing.standing);
 assert.equal(standing.saved,null);
 assert.ok(await page.isDisabled('#kitApply'));
 const inactive=await page.locator('#kitApply').evaluate(el=>getComputedStyle(el).backgroundColor);
 await page.waitForFunction(()=>kitProbe().gain<.001&&kitProbe().clip);
 await page.waitForTimeout(200);
 assert.notDeepEqual((await probe()).body,standing.body);
 assert.equal(await page.locator('#kitRack button').count(),9);
 assert.equal(await page.locator('#kitProgress,#kitCount,#kitReadout,#kitRack .done').count(),0);
 assert.equal(await page.locator('#kitCustom,#kitZones,#wardrobe input[type=color]').count(),0);
 assert.equal(await page.innerText('#kitPart'),'護膝');
 assert.equal(await page.innerText('#kitNumber'),'01');
 assert.equal(await page.locator('#back.fitting').count(),1);
 const labels=()=>page.locator('#kitLabels strong').allTextContents();
 assert.deepEqual(await labels(),['O’NEAL 3 Series','100% Racecraft','FOX 180','FOX 180','Alpinestars Tech 8','FOX Dirtpaw','FOX Raceframe','FOX Titan Race','FOX Titan Race']);
 assert.ok(await page.isVisible('#kitPalette'));
 const numbers=['01','02','03','04','05','06','07','08','09'];
 const visibleNumbers=()=>page.locator('#kitRack small').evaluateAll(list=>list.map(el=>{
  const r=el.getBoundingClientRect(),b=el.closest('button').getBoundingClientRect();
  return r.width>0&&r.height>0&&r.left>=b.left&&r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom?el.textContent:null
 }));
 await helmets();
 assert.ok(await page.isDisabled('#kitApply'));
 assert.equal(await page.locator('#kitOptions button').count(),8);
 assert.equal(await page.locator('#kitOptions button:first-child').getAttribute('aria-pressed'),'true');
 const finishes=['white','black','black-grey','white-black','black-cement','blue-neon'];
 const swatch=id=>tap('kitColors [data-finish="'+id+'"]');
 assert.equal(await page.locator('#kitColors button').count(),9);
 assert.equal(await page.innerText('#kitTone'),'白');
 assert.equal(await page.locator('#kitPage').count(),0);
 const palette=page.locator('#kitColors');
 const visibleTail=await palette.evaluate(el=>{
  const b=el.children[6].getBoundingClientRect();
  return (el.getBoundingClientRect().right-b.left)/b.width
 });
 assert.ok(visibleTail>.43&&visibleTail<.57,'Partial seventh swatch '+visibleTail);
 assert.ok(await palette.evaluate(el=>el.classList.contains('after')&&!el.classList.contains('before')));
 await palette.locator('button').nth(1).hover();
 assert.equal(await page.innerText('#kitTone'),'黑');
 await page.mouse.move(0,0);
 assert.equal(await page.innerText('#kitTone'),'白');
 await palette.hover();await page.mouse.wheel(0,580);
 await page.waitForFunction(()=>document.querySelector('#kitColors').classList.contains('before')&&!document.querySelector('#kitColors').classList.contains('after'));
 assert.ok(await page.isDisabled('#kitApply'));
 assert.equal(await page.locator('#kitColors button.print').count(),3);
 await swatch('hexx');
 assert.equal(await page.innerText('#kitTone'),'HEXX・黑白紅');
 await tap('kitOptions [data-model="xtrack"]');
 assert.equal(await palette.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
 await tap('kitOptions [data-model="oneal-3"]');
 assert.equal(await page.locator('#kitColors [aria-pressed=true]').getAttribute('data-finish'),'hexx');
 assert.ok(await palette.evaluate(el=>el.scrollLeft>0));
 await palette.locator('[aria-pressed=true]').press('Home');
 await swatch('white');
 assert.ok(await page.isDisabled('#kitApply'));
 assert.ok(await page.isVisible('#kitPalette'));
 const pairs=new Set();
 for(const id of finishes){
  await swatch(id);
  const colors=(await probe()).colors;
  pairs.add(colors.slice(0,2).join());
  assert.deepEqual(colors.slice(2),standing.colors.slice(2));
  assert.equal(await page.locator('#kitColors [aria-pressed=true]').getAttribute('data-finish'),id)
 }
 assert.equal(pairs.size,6);
 assert.ok(await page.isEnabled('#kitApply'));
 assert.notEqual(await page.locator('#kitApply').evaluate(el=>getComputedStyle(el).backgroundColor),inactive);
 const neon=(await probe()).colors;
 assert.equal(await page.innerText('#kitTone'),'藍／螢光黃');
 await tap('kitBack');await reminder();
 assert.equal((await probe()).saved,null);
 await tap('confirmCancel');
 assert.deepEqual((await probe()).colors,neon);
 assert.equal((await probe()).part,'越野帽');
 const client=await page.context().newCDPSession(page);
 const insets=(side,bottom)=>client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:side,right:side,top:0,bottom}});
 for(const [width,height] of [[844,390],[390,844],[844,304],[667,375],[568,320]]){
  await (width===844?insets(47,21):insets(0,0));
  await page.setViewportSize({width,height});await page.waitForTimeout(300);
  if(width<height){
   await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
   assert.deepEqual((await probe()).colors,neon);
   continue
  }
  await page.waitForSelector('#turnPrompt',{state:'detached'});
  const covered=()=>page.evaluate(()=>[...document.querySelectorAll('#wardrobe button:not(:disabled)')].filter(el=>{
   if(!el.getClientRects().length)return false;
   const r=el.getBoundingClientRect();
   const x=r.x+r.width/2,y=r.y+r.height/2;
   if(el.closest('#kitColors')){
    const b=el.parentElement.getBoundingClientRect();
    if(x<b.left+1||x>b.right-1||y<b.top+1||y>b.bottom-1)return false
   }
   return !el.contains(document.elementFromPoint(x,y))
  }).map(el=>el.id||el.title||el.textContent));
  assert.deepEqual(await covered(),[],width+' controls');
  const panel=await page.locator('#kitPanel').evaluate(el=>({
   overflow:el.scrollHeight-el.clientHeight,
   width:el.clientWidth,thumb:el.querySelector('canvas').offsetHeight
  }));
  assert.ok(panel.overflow<=1&&panel.thumb>=20&&panel.width>=Math.max(width,height)*.4,JSON.stringify(panel));
  assert.equal(await page.evaluate(()=>{
   const labels=[...document.querySelectorAll('#kitLabels div')],rects=labels.map(e=>e.getBoundingClientRect());
   return labels.length===9&&labels.every((el,i)=>{
    // The label's transparent hit area deliberately extends beyond the visible card.
    const r=rects[i],text=el.querySelector('strong');
    return text.scrollWidth<=text.clientWidth+1&&text.querySelector('span').offsetWidth>0&&
     r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&
     !rects.some((b,j)=>i!==j&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)
   })
  }),true,'visible gear labels '+width);
  assert.deepEqual(await visibleNumbers(),numbers,width+' category numbers');

  await page.waitForFunction(()=>document.querySelectorAll('#kitOptions canvas[data-paint]').length===8,{},{timeout:15000});
  assert.deepEqual(await covered(),[],width+' helmets');
  assert.equal(await page.locator('#kitOptions button').evaluateAll(list=>list.every(b=>b.scrollWidth<=b.clientWidth+1)),true,'labels '+width);
  const r=await page.locator('#kitStage').boundingBox();
  const pos=(u,v)=>({x:Math.round(r.x+r.width*u),y:Math.round(r.y+r.height*v)});
  const start=pos(.44,.27),end=pos(.5,.36);
  const pair=(d,m=start)=>[-1,1].map((n,id)=>({id,x:m.x+n*d,y:m.y}));
  const anchored=async m=>{
   await page.waitForFunction(({x,y})=>{
    const [u,v]=kitPoint();return Math.hypot(u-x,v-y)<2
   },m,{timeout:5000})
  };
  const strip=await palette.boundingBox();
  const onStrip=t=>({id:0,x:strip.x+strip.width*t,y:strip.y+strip.height*.5});
  for(const [a,b] of [[.85,.1],[.1,.85]]){
   await send('Start',onStrip(a));await send('Move',onStrip(b));await send('End');
   await page.waitForFunction(end=>{const el=document.querySelector('#kitColors');return end?
    el.scrollWidth-el.clientWidth-el.scrollLeft<=1:el.scrollLeft<1},a>b,{timeout:3500});
   assert.deepEqual((await probe()).colors,neon,'swipe selected a color '+width)
  }
  await page.evaluate(m=>markKitPoint(m),start);
  await send('Start',...pair(34));await send('Move',...pair(68));await send('End');
  assert.ok(Math.abs((await probe()).zoom-200)<3,'pinch out');
  await page.waitForSelector('#kitLabels.clear',{state:'attached'});
  await anchored(start);
  await send('Start',...pair(68));await send('Move',...pair(68,end));await send('End');
  await anchored(end);
  await send('Start',...pair(68,end));await send('Move',...pair(34));await send('End');
  assert.ok(Math.abs((await probe()).zoom-100)<3,'pinch in');
  await anchored(start);
  const cursor=pos(.56,.68);
  await page.evaluate(m=>markKitPoint(m),cursor);
  // Chromium 把 CDP 裝置像素的滾輪位移換算成 CSS 像素。
  const dpr=await page.evaluate(()=>devicePixelRatio);
  await page.mouse.move(cursor.x,cursor.y);await page.mouse.wheel(0,-330*dpr);
  await page.waitForFunction(()=>kitProbe().zoom>140,null,{timeout:5000});
  await page.waitForSelector('#kitLabels.clear',{state:'attached'});
  await anchored(cursor);
  await page.mouse.wheel(0,100*dpr);
  await page.waitForFunction(()=>kitProbe().zoom<135,null,{timeout:5000});
  await anchored(cursor);
  await tap('kitReset');await page.waitForFunction(()=>kitProbe().zoom===100);
  await anchored(cursor);
  assert.equal(await page.evaluate(()=>visualViewport.scale),1)
 }
 console.log('Touch midpoint, two-finger pan, wheel anchor and reset passed at 4 phone sizes');
 await insets(47,21);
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
 const prior=await probe();
 await tap('kitOptions [data-model="aviator-3"]');
 const next=await probe();
 assert.equal(next.hat,'aviator-3');
 assert.deepEqual(next.rotation,prior.rotation);
 assert.equal(next.zoom,prior.zoom);assert.deepEqual(next.colors.slice(2),prior.colors.slice(2));
 assert.ok(await page.isVisible('#kitPalette'));
 await tap('kitOptions [data-model="oneal-3"]');
 assert.deepEqual((await probe()).colors,neon);
 await tap('kitOptions [data-model="aviator-3"]');
 const chosen=['aviator-3','prospect','element','sepro','sg12','bomber','pro55','dual','contour'];
 let expected=next.colors;
 const picks=['white','doppler','black-orange','phantom','stone','black-green','white','grey','white'];
 const names=['護膝','越野褲','越野車靴','越野衣','護肘','越野護甲','越野帽','越野手套','護目鏡'];
 // 隨意跳選，確認後要停在原部位，編號與款式都保留。
 for(const j of [8,2,7,5,1,0,4,6,3]){
  const i=[7,3,4,2,8,6,0,5,1][j];
  await tap('kitRack button:nth-child('+(j+1)+')');
  assert.equal((await probe()).part,names[j]);
  assert.equal(await page.innerText('#kitNumber'),numbers[j]);
  await page.waitForFunction(()=>[...document.querySelectorAll('#kitOptions canvas')].every(c=>c.dataset.paint));
  const options=await page.locator('#kitOptions button').evaluateAll(list=>list.map(b=>{
   const canvas=b.firstChild;
   return {id:b.dataset.model,pixels:canvas.toDataURL().length,clipped:b.scrollWidth>b.clientWidth+1}
  }));
  assert.equal(options.length,8);
  assert.ok(options.every(o=>!o.clipped&&o.pixels>1250),JSON.stringify(options));
  await tap('kitOptions [data-model="'+chosen[i]+'"]');
  assert.equal((await probe()).items[i],chosen[i]);
  assert.ok(await page.isVisible('#kitPalette'));
  const beforePaint=(await probe()).colors;
  await swatch(picks[i]);
  const afterPaint=(await probe()).colors;
  assert.notDeepEqual(beforePaint,afterPaint);
  const withoutPart=colors=>colors.filter((_,n)=>Math.floor(n/2)!==i);
  assert.deepEqual(withoutPart(afterPaint),withoutPart(expected));
  expected=afterPaint;
  await tap('kitOptions button:first-child');
  await tap('kitOptions [data-model="'+chosen[i]+'"]');
  assert.deepEqual((await probe()).colors,expected);
  assert.equal(await page.locator('#kitColors [aria-pressed=true]').getAttribute('data-finish'),picks[i]);
  assert.equal((await labels())[i],await page.innerText('#kitStatus'));
  assert.equal(await page.innerText('#kitLabels .active small'),names[j]);
  const model=await page.innerText('#kitStatus');
  await confirm();
  assert.equal((await probe()).part,names[j]);
  assert.equal(await page.innerText('#kitStatus'),model);
  assert.equal(await page.innerText('#kitRack button[aria-pressed=true] small'),numbers[j]);
  assert.deepEqual(await visibleNumbers(),numbers);
  assert.deepEqual((await probe()).saved.colors,(await probe()).colors)
 }
 assert.ok(await page.isDisabled('#kitApply'));
 assert.equal((await probe()).part,'越野衣');
 assert.deepEqual(await visibleNumbers(),numbers);
 const {finishes:remembered,...outfit}=(await probe()).saved;
 assert.deepEqual(outfit,{colors:expected,hat:'aviator-3',gear:chosen.slice(1),solid:'blue-neon'});
 assert.deepEqual(chosen.map((id,i)=>remembered[i][id]),picks);
 assert.equal(remembered[0]['oneal-3'],'blue-neon');
 await exit();
 await page.waitForFunction(()=>kitProbe().gain>.1);
 assert.equal((await probe()).standing,false);
 assert.deepEqual(await page.evaluate(()=>dressingFades),[[0,1],[1,0],[0,1],[1,0]]);
 assert.equal(await page.locator('#back.fitting').count(),0,'Garage scenery restored');
 const committed=(await probe()).saved;
 await open();await helmets();await swatch('black');
 await page.keyboard.press('Escape');await reminder();
 await page.keyboard.press('Escape');await page.waitForSelector('#actionConfirm',{state:'hidden'});
 assert.equal(await page.innerText('#kitTone'),'消光黑');
 await swatch('white');await tap('kitOptions [data-model="xtrack"]');
 await tap('kitOptions [data-model="aviator-3"]');
 assert.ok(await page.isDisabled('#kitApply'));await exit();
 assert.deepEqual((await probe()).saved,committed);
 await open();await helmets();await tap('kitOptions [data-model="oneal-3"]');
 await swatch('white');await tap('kitOptions [data-model="aviator-3"]');
 await tap('kitBack');await discard();
 assert.deepEqual((await probe()).saved,committed);
 await open();await helmets();await tap('kitOptions [data-model="oneal-3"]');
 assert.equal(await page.innerText('#kitTone'),'藍／螢光黃');
 await page.keyboard.press('Escape');await discard();
 assert.deepEqual((await probe()).items,chosen);
 assert.deepEqual((await probe()).colors,expected);
 assert.deepEqual((await probe()).saved,committed);
 console.log('Unsaved preview, cancel, Esc, reverting and discarding remembered and worn colors passed');
 console.log('Standing, garage audio, 72 thumbnails, free selection, Save button state, mobile controls and current outfit passed');
 await page.reload();await page.click('#introSkip');
 assert.deepEqual((await probe()).colors,expected);
 assert.equal(await page.evaluate(()=>tryPalette()),335);
 console.log('335 factory colorways applied to 72 model meshes');
 assert.deepEqual(await page.evaluate(()=>tryKits()),[19,8]);
 console.log('All 19 bikes x 8 helmets, 64 other models, 18 dye zones and rebuilt batches passed');
 await tap('start');
 await page.waitForSelector('#chooseArrows');
 await tap('chooseArrows');await page.waitForSelector('#introGuide[open].briefing');
 await tap('introNext');await page.waitForFunction(()=>kitProbe().mode==='ride');
 assert.deepEqual((await probe()).visible,[false,true]);
 await tap('pov');await page.waitForFunction(()=>kitProbe().visible[0]);
 assert.equal((await probe()).firstView,false);
 assert.equal((await probe()).hat,'aviator-3');
 await tap('home');assert.equal(await page.innerText('#confirmCancel'),'取消');
 await tap('confirmOK');await page.waitForSelector('#menu');
 assert.deepEqual((await probe()).visible,[false,false]);
 await open();await tap('kitRack button:nth-child(2)');await tap('kitOptions [data-model="techstar"]');await swatch('orange-black');await confirm();
 const savedPants=await probe();
 await swatch('blue-black');await tap('kitBack');await discard();
 assert.deepEqual((await probe()).colors,savedPants.colors);
 assert.deepEqual((await probe()).saved,savedPants.saved);
 await tap('start');await page.waitForSelector('#introGuide[open].briefing');
 await tap('introNext');await page.waitForFunction(()=>kitProbe().mode==='ride');
 await tap('pov');await page.waitForFunction(()=>kitProbe().visible[0]);
 assert.equal((await probe()).items[3],'techstar');
 await tap('home');await tap('confirmOK');await page.waitForSelector('#menu');
 await open();await helmets();await tap('kitOptions [data-model="oneal-3"]');
 assert.deepEqual((await probe()).colors.slice(0,2),neon.slice(0,2));
 assert.equal((await probe()).saved.finishes[3].sepro,'phantom');
 await tap('kitRack button:nth-child(2)');await tap('kitOptions [data-model="sepro"]');
 assert.equal(await page.innerText('#kitTone'),'深灰／綠松石');
 await helmets();await swatch('black-cement');await confirm();await exit();
 await page.reload();await page.click('#introSkip');await open();await helmets();
 assert.equal(await page.innerText('#kitTone'),'黑／水泥灰');
 assert.deepEqual((await probe()).saved.colors,(await probe()).colors);
 await tap('kitOptions [data-model="aviator-3"]');
 assert.deepEqual((await probe()).colors,expected);
 await confirm();await exit();
 console.log('6 SOLID finishes, live labels, helmet isolation and reload passed');
 await page.evaluate(()=>{
  const k='ghk/rider-kit/2',data=JSON.parse(localStorage.getItem(k));
  delete data.finishes;localStorage.setItem(k,JSON.stringify(data))
 });
 await page.reload();await page.click('#introSkip');
 assert.deepEqual((await probe()).colors,expected);
 assert.equal((await probe()).saved.finishes,undefined);
 await open();await helmets();await tap('kitOptions [data-model="oneal-3"]');
 assert.equal(await page.innerText('#kitTone'),'黑／水泥灰');await tap('kitBack');await discard();
 assert.equal((await probe()).saved.finishes,undefined);
 await page.evaluate(()=>{
  const k='ghk/rider-kit/2',old=JSON.parse(localStorage.getItem(k));
  old.colors.length=16;old.gear.length=7;
  localStorage.setItem(k,JSON.stringify(old))
 });
 await page.reload();await page.click('#introSkip');
 const old=await probe();
 assert.deepEqual(old.items,[...chosen.slice(0,8),'el-race']);
 assert.deepEqual(old.colors.slice(0,16),expected.slice(0,16));
 assert.equal(old.saved.colors.length,16,'Do not rewrite an old outfit on load');
 const legacy=expected.slice(0,12).map((color,i)=>(0x32567a+0x101203*i)&0xffffff);
 await page.evaluate(colors=>{
  localStorage.removeItem('ghk/rider-kit/2');
  localStorage.setItem('ghk/rider-kit/1',JSON.stringify({looks:[null,colors,null],hats:['stock','gpx-65','stock'],worn:1}))
 },legacy);
 await page.reload();await page.click('#introSkip');
 assert.deepEqual((await probe()).items,['gpx-65','racecraft','180','180','tech8','dirtpaw','raceframe','titan-race','el-race']);
 const migrated=(await probe()).colors;
 assert.notDeepEqual(migrated,legacy);
 assert.equal((await probe()).saved,null);
 await page.emulateMedia({reducedMotion:'reduce'});
 await tap('cockpit');await open();await helmets();await tap('kitOptions [data-model="xtrack"]');await confirm();
 assert.equal((await probe()).part,'越野帽');
 assert.deepEqual(await visibleNumbers(),numbers);
 await exit();
 assert.equal((await probe()).saved.hat,'xtrack');
 assert.equal(await page.locator('#cockpit').getAttribute('aria-pressed'),'true');
 await page.evaluate(()=>{
  localStorage.removeItem('ghk/rider-kit/2');
  const data=JSON.parse(localStorage.getItem('ghk/rider-kit/1'));
  data.hats[1]='stock';localStorage.setItem('ghk/rider-kit/1',JSON.stringify(data))
 });
 await page.reload();await page.click('#introSkip');
 assert.equal((await probe()).hat,'oneal-3');
 const restored=[...standing.colors.slice(0,2),...migrated.slice(2)];
 assert.deepEqual((await probe()).colors,restored);
 await open();await exit();assert.equal((await probe()).saved,null);
 await open();await helmets();await swatch('black');
 await page.evaluate(()=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k==='ghk/rider-kit/2')throw new DOMException('Quota exceeded','QuotaExceededError');
   return write.call(this,k,v)
  }
 });
 await tap('kitApply');assert.ok(await page.isVisible('#kitError'));
 assert.ok(await page.isEnabled('#kitApply'));
 assert.equal((await probe()).saved,null);
 await tap('kitBack');await discard();
 assert.deepEqual((await probe()).colors,restored);
 console.log('Direct exit, cockpit restore, first/third person, garage return, legacy looks and storage errors passed')
}).catch(e=>{console.error(e);process.exitCode=1});
