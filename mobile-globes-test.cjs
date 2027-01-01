const {phoneTest,assert}=require('./mobile-test-phone.cjs');
function probe(){
 window.setup=()=>[selected,selectedTrail,wx.id];
 window.partSet=()=>{
  for(const w of [0,1,2])globes.award({bike:0,route:2,weather:w});
  $('shelves').dispatchEvent(new Event('library'))
 }
}
phoneTest(probe,async page=>{
 await page.tap('#introSkip');await page.tap('#collect');
 await page.waitForSelector('#shelfBike');
 await page.evaluate(()=>partSet());
 await page.tap('#nextGlobe');
 assert.equal(await page.getAttribute('#shelves [aria-pressed=true]','data-route-id'),'2');
 assert.equal(await page.getAttribute('#shelves [aria-pressed=true]','data-weather-id'),'3');
 assert.match(await page.innerText('.setGoal'),/再集 1 種/);
 const inspect=async()=>{
  const info=await page.evaluate(()=>{
   const dialog=document.querySelector('.dialog'),r=dialog.getBoundingClientRect();
   return {buttons: [...document.querySelectorAll('#shelves button,#useGlobe,#nextGlobe,#shelfNext,#shelfPrev,#close')].filter(el=>{
    const a=el.getBoundingClientRect();
    return a.left<r.left||a.right>r.right||a.top<r.top||a.bottom>r.bottom||!el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))
   }).map(el=>el.id||el.title),extra:dialog.scrollWidth-dialog.clientWidth}
  });
  assert.deepEqual(info,{buttons:[],extra:0})
 };
 await inspect();
 // Keep the large insets through rotation to reproduce a WebView with little usable height.
 await page.tap('#shelfNext');assert.equal(await page.getAttribute('#shelfMenu [aria-selected=true]','data-bike'),'1');
 await page.tap('#shelfPrev');assert.equal(await page.getAttribute('#shelfMenu [aria-selected=true]','data-bike'),'0');
 await page.tap('#useGlobe');assert.deepEqual(await page.evaluate(()=>setup()),[0,2,3]);
 await page.tap('#collect');await page.tap('#shelfBike');
 await page.waitForSelector('#shelfMenu:not([hidden])');
 await page.setViewportSize({width:390,height:844});
 await page.waitForFunction(()=>window.innerHeight>window.innerWidth&&!document.querySelector('#turnPrompt'));
 await page.setViewportSize({width:844,height:390});
 await page.waitForSelector('#turnPrompt',{state:'detached'});
 assert.ok(await page.isVisible('#shelfMenu'));
 await page.tap('#shelfBike');
 await inspect();
 const client=await page.context().newCDPSession(page);
 await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:0,right:0,top:47,bottom:34}});
 await page.waitForTimeout(200);await inspect();
 await page.tap('[data-route-id="3"][data-weather-id="1"]');
 await page.tap('#useGlobe');assert.deepEqual(await page.evaluate(()=>setup()),[0,3,1]);
 console.log('PASS: touch controls, open picker and selected setup preserved across a portrait pause')
}).catch(e=>{console.error(e);process.exitCode=1});
