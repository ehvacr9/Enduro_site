// Real local server, two isolated browser contexts. No requests to the public services.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,devices}=require('playwright');
function observe(){
 window.chartLabels=[];
 const print=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.fillText=function(s,...args){
  if((this.canvas.id==='trailChart'||this.canvas.id==='airChart')&&s==='林道小熊')chartLabels.push({s,x:args[0],y:args[1],chart:this.canvas.id});
  return print.call(this,s,...args)
 };
 window.roomProbe=()=>({
  mode,spawnRoad:tracks[32].to-tracks[32].from,route:garageRouteIndex(),sky:wx.id,npcs:trailTraffic.riders.length,
  action:publicRoom.active,free:!!plan.free,x:p.x,z:p.z,heading:p.heading,
  riders:publicRoom.actors.map(r=>({name:r.name,x:r.x,z:r.z,stand:r.stand,rpm:r.rpm,
   visible:r.rig?.root.visible,matrix:r.rig?.root.matrixWorld.elements.every(Number.isFinite)}))
 })
}
(async()=>{
 const {createRoom}=await import('./room/server.mjs');
 const room=createRoom({game:true});
 room.server.listen(0,'127.0.0.1');await require('node:events').once(room.server,'listening');
 const url='http://127.0.0.1:'+room.server.address().port;
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const errors=[],pages=[],connections=[];
 room.server.on('upgrade',(_,socket)=>connections.push(socket));
 const source=fs.readFileSync('dist/game.js','utf8').replace('thumbnails();choose(0);',s=>s+'('+observe.toString()+')();');
 const snap=async(page,name)=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+name+'.png',timeout:30000})};
 const get=page=>page.evaluate(()=>roomProbe());
 async function enter(name,index){
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390},deviceScaleFactor:1});
  pages.push(page);
  page.setDefaultTimeout(95000);
  page.on('pageerror',err=>{console.error(err.stack);errors.push(err.message)});
  page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text().slice(0,240));console.error(errors.at(-1))}});
  page.on('crash',()=>errors.push('crash'));
  await page.route('**/*',r=>{
   if(!r.request().url().startsWith(url+'/'))return r.abort();
   if(r.request().url().startsWith(url+'/game.js'))return r.fulfill({contentType:'text/javascript',body:source});
   return r.continue()
  });
  await page.goto(url);
  await page.tap('#homeLater');
  await page.tap('#introSkip');
  await page.waitForSelector('#loader',{state:'hidden'});
  if(index)await page.tap('#next');
  await page.tap('#profileOpen');
  assert.equal(await page.inputValue('#profileName'),'');
  const defaultAlias=await page.inputValue('#profileAlias');
  assert.match(defaultAlias,/^林道客\d{4}$/);
  if(!index){await page.fill('#profileName','私人身分'+index);await page.tap('#profileSave')}
  await page.tap('#close');
  const before=await get(page);
  if(!index)await snap(page,'garage06');
  await page.tap('#onlineRide');
  await page.waitForFunction(n=>document.querySelector('#roomTotal')?.textContent===n+' / 50',index);
  assert.equal(await page.textContent('#roomName'),defaultAlias);
  await page.tap('#accept');
  assert.ok((await page.innerText('#confirmNote')).includes(defaultAlias));
  assert.doesNotMatch(await page.innerText('#confirmNote'),/私人身分/);
  await page.tap('#confirmCancel');
  assert.equal(await page.textContent('#roomName'),defaultAlias);
  if(!index){
   await page.tap('#roomEdit');
   assert.equal(await page.inputValue('#profileAlias'),defaultAlias);
   assert.equal(await page.inputValue('#profileName'),'私人身分'+index);
   await page.fill('#profileAlias',name);await page.tap('#aliasSave');await page.tap('#confirmOK');
   assert.equal(await page.innerText('#accept'),'返回公開房間');
   await page.tap('#accept');
   await page.waitForSelector('#roomPanel.connected');
   assert.equal(await page.textContent('#roomName'),name);
   await snap(page,'lobby06'+index);
   assert.equal(await page.locator('#roomPanel input,[contenteditable=true]#roomName').count(),0);
   await page.tap('#accept');await page.tap('#confirmCancel');
   assert.equal((await get(page)).mode,'garage');
  }
  await page.tap('#accept');
  const guest=index?defaultAlias:null;
  assert.ok((await page.innerText('#confirmNote')).includes(guest||name));
  await page.tap('#confirmOK');
  console.log('loading',guest||name);
  await page.tap('#chooseArrows',{timeout:180000});
  await page.waitForSelector('#hud.inRoom:not([hidden])',{timeout:180000});
  await page.waitForFunction(n=>document.querySelector('#roomCount').textContent==='線上 '+n+' 人',index+1);
  const ride=await get(page);
  assert.ok(ride.action&&ride.free&&!ride.npcs);
  console.log('joined',ride);
  // Opening settings closes the watched lobby. Track the socket used after returning.
  return {page,before,connection:connections.at(-1),guest}
 }
 try{
  const {page:a,before}=await enter('林道小熊',0);
  const {page:b,connection:secondRider,guest}=await enter('小松鼠',1);
  for(const page of [a,b]){
   await page.waitForFunction(()=>roomProbe().riders[0]?.matrix&&roomProbe().riders[0].visible);
   assert.equal(await page.textContent('#roomCount'),'線上 2 人')
  }
  const length=await a.evaluate(()=>roomProbe().spawnRoad);
  assert.ok(length>65,'room departure road too short '+length);
  const start=await get(a);
  assert.equal(start.riders[0].name,guest);
  await b.tap('#pause');await b.tap('#pauseProfile');
  assert.equal(await b.inputValue('#profileAlias'),guest);
  assert.equal(await b.inputValue('#profileName'),'');
  assert.equal(await b.evaluate(()=>localStorage.getItem('ghk/room-alias-v1/local')),guest);
  await b.fill('#profileAlias','小松鼠');await b.tap('#aliasSave');await b.tap('#confirmOK');await b.tap('#close');
  await a.waitForFunction(()=>roomProbe().riders[0]?.name==='小松鼠');
  console.log('PASS: blank player name, stable default name tag and explicit in-room rename');
  assert.equal((await get(b)).riders[0].name,'林道小熊');
  await snap(b,'spawn06');
  await b.waitForSelector('#roomTags span:not([hidden])',{timeout:7000});
  await b.waitForTimeout(1600);
  await snap(b,'ride06');
  await a.keyboard.press('KeyQ');
  await b.waitForFunction(()=>document.querySelector('#roomTags span')?.textContent.includes('叭！'),null,{timeout:6000});
  await b.keyboard.press('KeyM');
  await b.waitForFunction(()=>roomProbe().mode==='atlas'&&chartLabels.some(v=>v.chart==='trailChart'));
  await b.keyboard.press('KeyM');
  await b.waitForFunction(()=>roomProbe().mode==='ride');
  await b.tap('#rideFly');
  await b.waitForFunction(()=>roomProbe().mode==='fly');
  assert.match(await b.innerText('#beaconKey'),/線上車友/);
  assert.doesNotMatch(await b.innerText('#beaconKey'),/虛擬/);
  assert.equal((await get(b)).npcs,0);
  // Fill the local room with 48 more WebSocket clients, then remove the first of them in flight.
  const WebSocket=require('node:module').createRequire(require.resolve('./room/server.mjs'))('ws');
  const peers=Array.from({length:48},(_,i)=>{
   const ws=new WebSocket(url.replace('http:','ws:')+'/v1/room',{origin:url});
   ws.once('open',()=>ws.send(JSON.stringify({type:'join',name:'同行'+i,bike:i%19})));
   ws.on('message',raw=>{
    if(JSON.parse(raw).type==='accepted')ws.send(JSON.stringify([5+i,4,0,1,0,0,0,0,0,0,1000,.1,0]))
   });
   return ws
  });
  await b.waitForFunction(()=>roomProbe().riders.length===49&&roomProbe().riders.every(r=>r.matrix),null,{timeout:25000});
  assert.equal(await b.textContent('#roomCount'),'線上 50 人');
  peers[0].close();
  await b.waitForFunction(()=>roomProbe().riders.length===48&&roomProbe().riders.every(r=>r.matrix),null,{timeout:10000});
  for(const peer of peers)peer.close();
  await b.waitForFunction(()=>roomProbe().riders.length===1);
  console.log('PASS: 50 online, no simulated riders, flight through departures');
  await b.tap('#airBack');await b.waitForFunction(()=>roomProbe().mode==='ride');
  await b.tap('#pause');await b.tap('#pauseProfile');
  await b.fill('#profileName','新戰績名稱');await b.tap('#profileSave');
  assert.equal(await b.inputValue('#profileAlias'),'小松鼠');
  await b.fill('#profileAlias','林間松鼠');await b.tap('#aliasSave');await b.tap('#confirmCancel');
  assert.equal((await get(a)).riders[0].name,'小松鼠');
  await b.tap('#aliasSave');await b.tap('#confirmOK');
  assert.equal(await b.inputValue('#profileName'),'新戰績名稱');
  await b.tap('#close');
  await a.waitForFunction(()=>roomProbe().riders[0]?.name==='林間松鼠');
  await b.tap('#roomCount');await b.tap('#chatTab');
  await b.fill('#chatText','在入口集合 <b>OK</b>');await b.tap('#chatSend');
  await b.waitForFunction(()=>document.querySelector('#chatText').value==='');
  await b.tap('#accept');
  await a.tap('#roomCount');await a.tap('#chatTab');
  await a.waitForFunction(()=>document.querySelector('#chatLines').textContent.includes('在入口集合'));
  assert.match(await a.innerText('#chatLines'),/林間松鼠.*<b>OK<\/b>/);
  assert.doesNotMatch(await a.innerText('#roomPanel'),/私人身分|新戰績名稱/);
  await snap(a,'chat10');
  await a.tap('#accept');
  const parked=await get(b);
  assert.ok(!secondRider.destroyed);
  secondRider.destroy();
  await a.waitForFunction(()=>document.querySelector('#roomCount').textContent==='線上 1 人');
  await a.waitForFunction(()=>document.querySelector('#roomCount').textContent==='線上 2 人'&&roomProbe().riders[0]?.visible);
  assert.equal((await get(a)).riders[0].name,'林間松鼠');
  assert.ok(Math.abs(parked.x-(await get(b)).x)<.05,'reconnected at parked position');
  console.log('PASS: name tag, map, disconnect and reconnect');
  await a.keyboard.press('KeyE');
  await b.waitForFunction(()=>roomProbe().riders[0]?.rpm>500);
  await b.keyboard.press('KeyM');
  await b.waitForFunction(()=>roomProbe().mode==='atlas');
  await b.evaluate(()=>chartLabels.length=0);
  await a.tap('#pilot');
  await b.waitForFunction(()=>chartLabels.length>2,null,{timeout:20000});
  assert.ok(await b.evaluate(()=>chartLabels.some(v=>v.x!==chartLabels[0].x||v.y!==chartLabels[0].y)));
  assert.equal((await get(b)).x,parked.x);
  await b.keyboard.press('KeyM');
  await b.waitForFunction(pos=>Math.hypot(roomProbe().riders[0].x-pos.x,roomProbe().riders[0].z-pos.z)>1,start,{timeout:18000});
  console.log('moving',await get(b));
  await b.tap('#roomCount');
  await b.waitForSelector('#leaveRoom');
  await b.tap('#leaveRoom');await b.tap('#confirmCancel');
  assert.ok((await get(b)).action);
  await b.tap('#leaveRoom');await b.tap('#confirmOK');
  await a.waitForFunction(()=>document.querySelector('#roomCount').textContent==='線上 1 人'&&!roomProbe().riders.length);
  await a.tap('#home');await a.keyboard.press('Escape');
  await a.waitForFunction(()=>roomProbe().mode==='ride');
  await a.tap('#home');await a.tap('#confirmOK');
  const after=await get(a);
  assert.equal(after.mode,'garage');assert.equal(after.action,false);
  assert.equal(before.route,after.route);assert.equal(before.sky,after.sky);
  assert.deepEqual(errors,[]);
  console.log('PASS: independent riders, counts, remote motion and engine, departure and garage restore')
 }catch(error){
  for(const p of pages)console.error(await p.evaluate(()=>[document.querySelector('#status')?.textContent,document.querySelector('#roomStatus')?.textContent,document.querySelector('#roomCount')?.textContent,window.roomProbe?.()]).catch(String));
  throw error
 }finally{await browser.close();await room.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
