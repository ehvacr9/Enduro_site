// 公開自由探索。伺服器只收到公開顯示名稱、車款與已穿裝備編號、場內動作與聊天，不使用同步碼。
const publicRoom=(()=>{
 const endpoint=/* room-url */"",siteRoom=/* site-room */false;
 // Align all riders to one playout clock. The shortest observed downlink sets its origin.
 const playbackLag=siteRoom?105:74;
 let offset,renderTime;
 const actors=[],others=new Map(),point=new T.Vector3();
 let alias,chatTimer,chatBusy=false,chatDraft;
 let socket,watching=false,saved=null,joined=false,playing=false,pending=false;
 let id,seat,roster,retry,timeout,sendTimer,failures=0,version=0,lastFrame=0;
 let ignition=0;
 function startSound(cold){ignition=(cold?1:-1)*(abs(ignition)%65535+1)}
 // 通訊座標維持伺服器 ±1500 m 上限。光華坑最西端 -663，水牛坑使用 -1360 至 -840。
 const roomX=x=>plan.coastal?x+2900:x;
 const quantize=n=>round(n*1000)/1000;
 function transmit(){
  if(!playing||!joined||socket?.readyState!==1)return;
  if(performance.now()-lastFrame>9000){lost();return}
  if(socket.bufferedAmount>2048)return;
  const moving=mode==='ride'&&!graphicsPaused;
  const ear=mode==='fly'?[quantize(roomX(airCam.position.x)),quantize(airCam.position.z)]:null;
  if(!siteRoom&&(ear||socket.ear))socket.send(JSON.stringify({type:'listen',ear}));
  socket.ear=ear;
  const pose=[roomX(p.x),p.z,delta(p.heading),moving?p.v:0,clamp(p.lean,-1.5,1.5),p.steer,p.stand,p.leg,p.weight,
   moving?p.braking:0,moving&&!p.stalled?p.rpm:0,moving?p.throttle:0,clamp(p.lift,0,1.55)];
  if(ignition)pose.push(ignition);
  if(!pose.every(Number.isFinite))return;
  for(let i=0;i<pose.length;i++)pose[i]=quantize(pose[i]);
  socket.send(siteRoom?pose:JSON.stringify(pose))
 }
 function updatePanel(message){
  const panel=$('roomPanel');
  if(!panel||$('modal').hidden)return;
  const count=roster?.players.length;
  $('roomTotal').textContent=roster?count+' / '+roster.limit:'—';
  $('roomStatus').textContent=message||(roster?.full&&!saved?'房間已滿，等候空位中':roster?'目前上線':'連線中…');
  panel.classList.toggle('connected',!!roster);
  if(!saved){
   $('roomEdit').disabled=pending;
   $('accept').disabled=pending||!!roster?.full||(!roster&&!message);
   $('accept').textContent=pending?'加入中…':roster?'加入公開房間':message?'重新連線':'連線中…'
  }
  const list=$('roomList');
  list.replaceChildren();
  if(!roster)return;
  if(!count)list.textContent='還沒有車友，搶先出發吧！';
  for(const [key,name,bike] of roster.players){
   const row=document.createElement('div'),who=document.createElement('strong'),machine=document.createElement('span');
   who.textContent=name+(key===id?'（你）':'');machine.textContent=bikes[bike].name;
   row.append(who,machine);list.append(row)
  }
 }
 function status(message){
  hudText('roomCount',message||(roster&&joined?'線上 '+roster.players.length+' 人':'重連中'));
  updatePanel(message)
 }
 function forget(){
  if(mode==='fly')flight.dirty=true;
  offset=renderTime=undefined;
  for(const r of others.values()){clearTimeout(r.hornTimer);r.closeKit?.dispose();r.fullBike?.dispose()}
  actors.length=0;others.clear();$('roomTags').replaceChildren();version++;
  if(playing)trailTraffic.clear()
 }
 function disconnect(){
  if(!saved&&pending)rideDisplay.exitImmersive();
  clearTimeout(retry);clearTimeout(timeout);stopChat();
  const old=socket;socket=null;
  if(old)old.close();
  joined=pending=false;roster=null;id=null;
  forget()
 }
 function lost(){
  disconnect();
  if(saved){
   status('重連中');
   retry=setTimeout(connect,min(15000,1000*2**failures++))
  }else if(watching)status('無法連線，請確認房間服務已啟動')
 }
 function rename(name){
  if(!saved||!playerAccount.nickname(name))return;
  alias=playerAccount.nickname(name);
  if(joined&&socket?.readyState===1)socket.send(JSON.stringify({type:'rename',name:alias}))
 }
 function requestSeat(){
  pending=true;
  updatePanel();
  socket.send(JSON.stringify({type:'join',name:alias,bike:selected,kit:wardrobe.outfit()}));
  timeout=setTimeout(lost,8000)
 }
 function connect(){
  clearTimeout(retry);
  if(!saved&&!watching)return;
  if(!endpoint&&!/^https?:$/.test(location.protocol)){
   status('請從遊戲網站開啟線上模式');return
  }
  const url=endpoint||(location.protocol==='https:'?'wss://':'ws://')+location.host+'/v1/room';
  status();
  let ws;
  try{ws=socket=siteRoom?new SiteChannel():new WebSocket(url)}catch{lost();return}
  timeout=setTimeout(lost,8000);
  ws.onclose=()=>{if(socket===ws)lost()};
  if(siteRoom){ws.onpacket=data=>ws.onmessage({data});ws.samplePose=transmit}
  ws.onmessage=e=>{
   if(socket!==ws)return;
   const msg=siteRoom?e.data:JSON.parse(e.data);
   if(msg.type==='room'){
    const first=!roster;roster=msg;
    if(first)clearTimeout(timeout);
    if(saved&&first)requestSeat();
    for(const [key,r] of others){
     const peer=msg.players.find(row=>row[0]===key);
     if(peer&&(peer[3]??null)!==(r.kit?.code??null))r.kit=unpackOutfit(peer[3]);
     if(peer&&peer[1]!==r.name){
      clearTimeout(r.hornTimer);
      r.tag.textContent=r.person[0]=r.name=peer[1];version++;flight.dirty=true
     }
     if(!peer){
      r.rig?.removeKit();r.closeKit?.dispose();r.fullBike?.dispose();r.tag.remove();others.delete(key);version++;
      if(mode==='fly')flight.dirty=true
     }
    }
    status()
   }else if(msg.type==='accepted'){
    clearTimeout(timeout);joined=true;pending=false;id=msg.id;failures=0;
    if(saved){lastFrame=performance.now();transmit();status();if(chatOpen())chatTimer=setTimeout(pollChat,500);return}
    seat=msg.seat;
    watching=false;
    saved={route:garageRouteIndex(),selectedTrail,wx,beamOn};
    $('accept').disabled=false;$('modal').hidden=true;
    if(!plan.coastal)switchRoute(trails.findIndex(t=>t.free));
    wx=climateFor(wx.sunset?4:0,0);beamOn=false;weatherUI();
    $('hud').classList.add('inRoom');$('roomCount').hidden=false;
    begin()
   }else if(msg.type==='full'){
    clearTimeout(timeout);pending=false;
    if(saved)lost();
    else{rideDisplay.exitImmersive();roster.full=true;status()}
   }else if(msg.type==='chat')renderChat(msg);
   else if(msg.type==='frame'&&playing&&joined)receive(msg.poses,msg.time);
   else if(msg.type==='horn'&&playing&&joined&&roomListening())greet(others.get(msg.id))
  }
 }
 function honk(){
  if(playing&&joined&&socket?.readyState===1)socket.send('{"type":"horn"}')
 }
 function greet(r){
  if(!r||document.hidden)return;
  r.tag.textContent=r.name+'　叭！';
  clearTimeout(r.hornTimer);
  r.hornTimer=setTimeout(()=>{r.tag.textContent=r.name},1100);
  remoteCue(r,'horn')
 }
 async function join(){
  if(!roster){connect();return}
  if(pending||roster.full)return;
  const name=roomIdentity.read();
  const hint=roomIdentity.same(name)?'與玩家名稱相同，車友可能認出你。':'';
  if(!await confirmAction('加入公開房間？',hint+'車友會看見「'+name+'」、車款、位置、動作及你傳送的訊息。','確認加入'))return;
  if(watching&&roster&&!roster.full&&!pending&&name===roomIdentity.read()){
   rideDisplay.immerse();alias=name;requestSeat()
  }
 }
 function chatOpen(){
  return saved&&!$('modal').hidden&&$('roomChat')&&!$('roomChat').hidden
 }
 function stopChat(){
  clearTimeout(chatTimer);chatBusy=false;chatDraft=undefined;if($('chatSend'))$('chatSend').disabled=false
 }
 function pollChat(){
  if(!chatOpen()||!joined||chatBusy)return;
  socket.send('{"type":"chat"}');
  chatTimer=setTimeout(pollChat,2100)
 }
 function renderChat(msg){
  if(msg.posted){
   chatBusy=false;
   if($('chatSend'))$('chatSend').disabled=false;
   if(chatOpen()){clearTimeout(chatTimer);chatTimer=setTimeout(pollChat,2100)}
  }
  if(!chatOpen())return;
  const log=$('chatLines'),hint=$('chatHint'),field=$('chatText');
  if(msg.error)hint.textContent='暫時無法連線，請稍後再試。';
  else{
   // A read that was already in flight must not acknowledge a later send.
   const last=msg.lines.at(-1)?.id||0;
   if(last===0||last>=Number(log.dataset.last||0)){
    const end=log.scrollHeight-log.scrollTop-log.clientHeight<18;
    log.dataset.last=last;
    if(log.dataset.first!==String(msg.lines[0]?.id)||log.childElementCount!==msg.lines.length){
     log.dataset.first=String(msg.lines[0]?.id);
     log.replaceChildren();
     if(!msg.lines.length)log.textContent='還沒有訊息，和車友打聲招呼吧！';
     for(const line of msg.lines){
      const row=document.createElement('div'),who=document.createElement('b');
      who.textContent=line.name;row.append(who,document.createTextNode(line.body));log.append(row)
     }
     if(end||msg.posted)log.scrollTop=log.scrollHeight
    }
   }
   if(msg.posted){
    if(msg.limited)hint.textContent='發言太快，請稍候再送出。';
    else{hint.textContent='';if(field.value===chatDraft)field.value=''}
   }
  }
  if(msg.posted)chatDraft=undefined
 }
 function setupChat(){
  const tab=active=>{
   $('chatTab').setAttribute('aria-pressed',String(active));$('listTab').setAttribute('aria-pressed',String(!active));
   $('roomList').hidden=$('roomNote').hidden=active;$('roomChat').hidden=!active;
   clearTimeout(chatTimer);if(active)pollChat()
  };
  $('chatTab').onclick=()=>tab(true);$('listTab').onclick=()=>tab(false);
  $('chatForm').onsubmit=e=>{
   e.preventDefault();
   const field=$('chatText'),text=field.value.trim();
   if(chatBusy||!text)return;
   if(!joined){$('chatHint').textContent='重連中，請稍後再試。';return}
   if([...text].length>80||/[\p{Cc}\p{Cf}]/u.test(text)){$('chatHint').textContent='請輸入 1 至 80 字的單行訊息。';return}
   clearTimeout(chatTimer);chatBusy=$('chatSend').disabled=true;chatDraft=field.value;
   socket.send(JSON.stringify({type:'chat',text}))
  };
  $('close').onclick=$('accept').onclick=()=>{stopChat();hideBox()}
 }
 function closeLobby(){
  watching=false;disconnect();$('accept').disabled=false;hideBox();$('onlineRide').focus()
 }
 function show(){
  if(saved&&mode!=='ride'||!saved&&mode!=='garage')return;
  if(saved)pauseRide();
  const info='<section id="roomPanel"><div class="roomSky"><div><small>'+(plan.coastal?'水牛坑':'光華坑')+'　/　晴天</small><h3>自由探索</h3></div>'+
   '<div class="roomLive"><b id="roomTotal">—</b><span id="roomStatus" role="status"></span></div></div>';
  const name=saved?'<nav id="roomTabs"><button id="listTab" aria-pressed="true">車友名單</button><button id="chatTab" aria-pressed="false">聊天室</button></nav>':
   '<div class="roomIdentity"><span>公開顯示名稱</span><strong id="roomName" dir="auto"></strong><button id="roomEdit">個人設定</button></div>';
  const chat=saved?'<section id="roomChat" hidden><div id="chatLines" role="log" aria-label="房間訊息"></div>'+
   '<form id="chatForm"><input id="chatText" placeholder="和車友說點什麼…" aria-label="房間訊息" autocomplete="off" maxlength="160"><button id="chatSend">送出</button></form>'+
   '<p>以「<b id="chatAlias"></b>」發言 · 顯示近 5 分鐘最新 20 則，請勿透露個資。</p><span id="chatHint" role="status"></span></section>':'';
  showBox('公開房間',info+name+'<div id="roomList"></div>'+chat+'<p id="roomNote">'+(saved?'你的車已暫停，其他車友仍可騎乘。':plan.coastal?'在西口集結地集合。兩地共用名單與聊天室。':'從停車場入口集合。兩地共用名單與聊天室。')+
   '青色標記為真人車友，可互相穿越。</p>'+
   (saved?'<button id="leaveRoom">離開房間，返回車庫</button>':'')+'</section>',saved?'繼續騎乘':'加入公開房間',saved?hideBox:join);
  bindTurnedScroll($('roomList'));
  if(saved){$('leaveRoom').onclick=confirmHome;$('chatAlias').textContent=alias;setupChat();status();return}
  $('roomName').textContent=roomIdentity.read();
  $('roomEdit').onclick=()=>{
   if(pending)return;
   watching=false;disconnect();$('accept').disabled=false;
   showProfile({backToRoom:show})
  };
  $('close').onclick=closeLobby;watching=true;connect()
 }
 function spawn(){
  if(plan.coastal){
   const q=at(plan.nodes[0].s+floor(seat/2)*3),side=seat%2?.85:-.85;
   p.s=q.s;p.x=q.x-side*q.fz;p.z=q.z+side*q.fx;p.heading=q.heading;
   contactRide(0,true);return
  }
  // 入口兩列共六席，其餘沿柏油路往路口集合。重連保持原座標。
  const [s,side]=seat<6?[launchS-[6,0,3,6,0,3][seat],seat%2?-1:1]:
   [tracks[32].from+4+floor((seat-6)/2)*2.9,seat%2?-1:1];
  // 路口節點本身的下一段往圍牆轉彎。第一組統一朝入口，不取轉彎後的切線。
  const q=seat<6?launchPoint():at(s);
  const ahead=seat<6?launchS-s:0;
  p.s=s;p.x=q.x+side*q.fz+ahead*q.fx;p.z=q.z-side*q.fx+ahead*q.fz;
  p.heading=seat<6?q.heading:delta(q.heading+PI);
  contactRide(0,true)
 }
 function ready(){
  ignition=0;playing=true;lastFrame=performance.now();transmit();
  // 網站在真正送出同步請求的瞬間取樣。只有獨立 WebSocket 房間需要定時發送。
  if(!siteRoom)sendTimer=setInterval(transmit,67)
 }
 function leave(){
  if(!saved)return;
  clearInterval(sendTimer);disconnect();playing=false;failures=0;
  $('hud').classList.remove('inRoom');$('roomCount').hidden=true;
  wx=saved.wx;beamOn=saved.beamOn;selectedTrail=saved.selectedTrail;
  switchRoute(saved.route);weatherUI();saved=null;alias=undefined
 }
 function create(key){
  const [,name,bike,code]=roster.players.find(row=>row[0]===key);
  const tag=document.createElement('span');
  tag.textContent=name;tag.hidden=true;$('roomTags').append(tag);
  const r={remote:true,bikeIndex:bike,kit:unpackOutfit(code),tag,history:[],name,bike:bikes[bike],person:[name,'',1,1],point:{},wheel:0,
   pedal:0,slope:0,bearing:0,nod:0,bump:0,rough:0,load:0};
  others.set(key,r);return r
 }
 function receive(poses,stamp){
  if(mode==='fly'&&poses.length>1)flight.dirty=true;
  const now=lastFrame=performance.now(),origin=now-(stamp??now);
  if(offset===undefined||abs(origin-offset)>5000)offset=origin;
  else offset=min(origin,offset+.15);
  for(const pose of poses){
   const key=pose[0],time=pose[14]??stamp??now;
   if(key===id||(pose[1]<-800)!==!!plan.coastal)continue;
   if(plan.coastal)pose[1]-=2900;
   if(!others.has(key)&&!roster?.players.some(row=>row[0]===key))continue;
   const r=others.get(key)||create(key),q=r.history,prev=q.at(-1);
   if(prev&&prev.time>=time)continue;
   const seq=pose[15]||0;
   // Never replay the last start on joining, reconnecting or returning to earshot.
   if(prev&&seq&&seq!==r.ignition&&time-prev.time<1800&&now-(time+offset)<1350){
    remoteCue(r,seq>0?'cold':'warm')
   }
   r.ignition=seq;
   if(!prev||prev.pose[1]!==pose[1]||prev.pose[2]!==pose[2])version++;
   // Only a rescue or a genuinely stale track warrants a discontinuity.
   if(prev){
    const gap=time-prev.time,d=hypot(pose[1]-prev.pose[1],pose[2]-prev.pose[2]);
    if(gap>2500||d>max(14,4+gap*.0015*max(6,abs(pose[4]),abs(prev.pose[4]))))q.length=0
   }
   q.push({time,pose});if(q.length>7)q.shift();
   if(q.length===1)sample(r,time,0)
  }
 }
 function sample(r,t,dt,ease){
  const q=r.history;
  while(q.length>2&&q[1].time<=t)q.shift();
  const a=q[0],b=q[1]||a,span=max(1,b.time-a.time);
  const k=clamp((t-a.time)/span);
  const read=i=>mix(a.pose[i],b.pose[i],k);
  let x=read(1),z=read(2),heading=a.pose[3]+delta(b.pose[3]-a.pose[3])*k;
  if(t>b.time&&span>=30&&span<650&&abs(b.pose[4])>.1){
   // Continue along measured travel, bounded by reported speed. Coast to a stop on packet loss.
   const dx=b.pose[1]-a.pose[1],dz=b.pose[2]-a.pose[2];
   const late=t-b.time,tail=clamp((late-185)/250);
   const lead=min(185,late)+250*(tail-.5*tail*tail);
   const gain=lead*min(1/span,abs(b.pose[4])*.00115/max(.001,hypot(dx,dz)));
   x+=dx*gain;z+=dz*gain;
   heading+=clamp(delta(b.pose[3]-a.pose[3])*gain,-.35,.35)
  }
  if(dt>0){
   const distance=hypot(x-r.x,z-r.z);
   const limit=(max(abs(r.speed),abs(read(4)))+min(6,2+distance*4))*dt*.001;
   const f=min(ease,limit/max(.00001,distance));
   x=mix(r.x,x,f);z=mix(r.z,z,f);
   heading=r.point.heading+delta(heading-r.point.heading)*ease;
   r.wheel+=distance*f/.34
  }
  r.x=x;r.z=z;r.point.heading=heading;r.point.fx=sin(heading);r.point.fz=-cos(heading);
  r.speed=read(4);r.lean=read(5);r.yaw=read(6);r.stand=read(7);r.foot=read(8);r.weight=read(9);
  r.brake=read(10)>.1;r.rpm=read(11);r.load=r.throttle=read(12);r.lift=read(13)
 }
 function frame(time,eye=p,high=false){
  const dt=renderTime===undefined||time-renderTime>500?0:clamp(time-renderTime,1,50);
  renderTime=time;
  actors.length=0;
  const ease=1-exp(-dt/32),target=time-offset-playbackLag;
  for(const r of others.values()){
   sample(r,target,dt,ease);actors.push(r)
  }
  trailTraffic.update(eye,actors,high);
  if(eye!==p&&actors.length){
   flight.dirty=true;
   for(const r of actors)if(r.rig?.root.visible)r.rig.root.updateMatrixWorld()
  }
 }
 function labels(){
  let shown=0;
  for(const r of actors){
   const tag=r.tag,rig=r.rig;
   if(!rig?.root.visible||r.range>48**2||shown>=6){if(!tag.hidden)tag.hidden=true;continue}
   // drawRideFrame 已算好頭部矩陣，不再逐一更新整條父節點。
   point.set(0,.36,0).applyMatrix4(rig.head.matrixWorld).project(camera);
   const hidden=abs(point.x)>.92||abs(point.y)>.88||abs(point.z)>1;
   if(tag.hidden!==hidden)tag.hidden=hidden;
   if(hidden)continue;
   shown++;
   const x=round((1+point.x)*innerWidth/2),y=round((1-point.y)*innerHeight/2);
   if(x===r.tagX&&y===r.tagY)continue;
   r.tagX=x;r.tagY=y;
   tag.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)'
  }
 }
 // 小地圖只標方向。大圖和飛行圖直接取最新網路座標，暫停自己的車也會繼續更新。
 function markers(g,xy,radius){
  g.save();
  const [cx,cy]=xy(p);
  for(const r of others.values()){
   let [x,y]=xy(r);
   const dx=x-cx,dy=y-cy,d=hypot(dx,dy),gap=radius*3.8;
   if(d<gap){x=cx+(d?dx/d:0)*gap;y=cy+(d?dy/d:-1)*gap}
   g.fillStyle='#51e5fa';g.strokeStyle='#082735';g.lineWidth=radius*.35;
   g.beginPath();g.arc(x,y,radius,0,TAU);g.fill();g.stroke()
  }
  g.restore()
 }
 function chart(g,xy,w,h,blocked){
  if(!others.size)return;
  const pins=[],labels=[];
  g.save();
  g.font='bold '+(h<380?12:14)+'px "Microsoft JhengHei",sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  for(const r of others.values()){
   const pose=r.history.at(-1).pose;
   const [x,y]=xy({x:pose[1],z:pose[2]});
   if(x<0||y<0||x>w||y>h)continue;
   pins.push({x,y,name:r.name});
   blocked.push([x-7,y-7,x+7,y+7])
  }
  // 多人同時在停車場時，依序向上下左右尋找空位，連線仍指向真實座標。
  for(const {x,y,name} of pins){
   const u=min(w*.22,g.measureText(name).width*.5+9);
   let found=false;
   for(let row=0;!found&&row*25<h;row++){
    for(const side of [-1,1]){
     const Y=clamp(y+side*(26+row*25),14,h-14);
     for(const off of [0,1,-1,2,-2]){
      const X=clamp(x+off*(u*2+8),u+4,w-u-4);
      if(blocked.some(([l,t,r,b])=>X+u+2>l&&X-u-2<r&&Y+12>t&&Y-12<b))continue;
      blocked.push([X-u-2,Y-12,X+u+2,Y+12]);
      labels.push({X,Y,u,name});
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=1.3;g.strokeStyle='#7fe9ffca';g.stroke();
      found=true;break
     }
     if(found)break
    }
   }
  }
  for(const {x,y} of pins){
   g.fillStyle='#60edff';g.strokeStyle='#092330';g.lineWidth=2;
   g.beginPath();g.arc(x,y,5.5,0,TAU);g.fill();g.stroke()
  }
  for(const {X,Y,u,name} of labels){
   g.fillStyle='#06242ff5';g.strokeStyle='#69e8ff';g.lineWidth=1;
   g.beginPath();g.roundRect(X-u,Y-10.5,u*2,21,6);g.fill();g.stroke();
   g.fillStyle='#99f5ff';g.fillText(name,X,Y,u*2-10)
  }
  g.restore()
 }
 $('onlineRide').onclick=$('roomCount').onclick=show;
 window.addEventListener('pagehide',()=>{if(saved||watching)disconnect()});
 window.addEventListener('pageshow',()=>{if((saved||watching)&&!socket)connect()});
 return {get active(){return !!saved},get alias(){return saved?alias:null},get version(){return version},actors,spawn,ready,leave,transmit,rename,frame,labels,markers,chart,honk,startSound}
})();
