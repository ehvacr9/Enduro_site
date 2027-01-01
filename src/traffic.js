// 里程沿各條計時路線推進，不以玩家進度傳送車輛。離開可視範圍時只更新行進資料。
const trailTraffic=(()=>{
 const colors=[[0xe94720,0x243340],[0x368bd7,0xe5e4cf],[0xffb71e,0x2a444d],
  [0xe3dfd1,0x982f21],[0x57b354,0x303b45],[0x193d79,0xf68b38],[0x7157ae,0xf1cd72],[0x11b4ac,0xeeeeee]];
 const riders=[],pool=[],fleet=[2,1,0,11,6,4];
 let clock=0,farPhase=0,lotTurn,exitMetres;
 // 身形沿用通用車手。名單獨立循環，暱稱與五種對話始終取自同一份設定。
 const builds=[
  ['女',.91,1.01],['男',1.18,1.05],['女',1.08,.96],['男',.91,1.08],
  ['男',1.22,1.03],['女',.98,1.05],['男',1.07,.97],['女',.86,.92],
  ['男',.94,1],['女',1.1,1.02],['男',1,.95],['女',.91,.98]
 ];
 // drive 是加速上限，bend 是彎道收油量，line 正值偏彎內。pass 越大越早找空檔。
 // delay 是聽見喇叭後的反應秒數，rise 和 tempo 控制站姿與休息動作。
 // terrain 是偏好的地形，skill 是遊戲中的技術熟練度，並不與直線速度或搶位意願畫等號。
 const chatter=[
  {name:'柯P',ride:{terrain:'tour',skill:0.73,pace:0.97,drive:1.72,bend:0.96,line:0.02,pass:0.4,delay:0.33,rise:1.03,gesture:'wrist',tempo:0.93},
   style:'萬事都要有 SOP',
   horn:['咳咳，叭完要騎一日雙塔喔？','啊你叭完，有比較快嗎？'],
   pass:['這不科學！你過彎沒照 SOP！','奇怪，理論上你還在樹上啊。'],
   request:['啊你停這裡，是要開晨會喔？','齁，路就一條，你還給我塞住。'],
   rest:['七點半開晨會，樹都比你早到。','一日雙塔，兩座都是高壓電塔。'],
   cheer:['你這個落地，要開檢討會。','怪怪的，剛剛那台沒翅膀啊。']},
  {name:'果凍',ride:{terrain:'ridge',skill:0.84,pace:1.1,drive:2.2,bend:0.91,line:-0.14,pass:0.83,delay:0.41,rise:0.88,gesture:'point',tempo:1.14},
   style:'霸氣收購，全球代工',
   horn:['叭什麼？你那顆喇叭我做的！','再叭，我就把喇叭廠買下來。'],
   pass:['誰准我的零件超我的車？','你這條線，我要獨家代理！'],
   request:['你卡我一秒，產線停幾條？','這條路我買了，你往旁邊停。'],
   rest:['我白手起家，現在滿手泥巴。','我吃的土，百分百台灣製造。'],
   cheer:['落地良率零，整批重飛！','你的車能飛？明天來報價。']},
  {name:'發財種子',ride:{terrain:'creek',skill:0.58,pace:1.02,drive:2.06,bend:1.08,line:-0.32,pass:0.58,delay:0.29,rise:1.24,gesture:'sweep',tempo:1.32},
   style:'一路發到光華坑',
   horn:['貨出去，人進來，林道發大財！','叭！叭！叭！我聽成發發發！'],
   pass:['你剛剛有看到一棵發財樹嗎？','車出去，土進來，我嘴巴張開！'],
   request:['車出不去，人進不來，怎麼發？','借過！我都從種子等成大樹了。'],
   rest:['一瓶礦泉水，征服光華坑！','誰把發財樹種在我安全帽上？'],
   cheer:['人下來，車下來，財神也下來！','落地生根！你就是那顆種子！']},
  {name:'宋神掌',ride:{terrain:'tour',skill:0.53,pace:0.92,drive:1.57,bend:0.9,line:0.23,pass:0.28,delay:0.36,rise:0.96,gesture:'palm',tempo:0.78},
   style:'掌聲一響，重出江湖',
   horn:['你按的是喇叭，我聽見掌聲！','各位鄉親！剛才哪一位在叭？'],
   pass:['我宋某人，跑遍全台輸在這彎？','好快！掌聲還沒到，人就走了。'],
   request:['鄉親啊，我走遍全台就卡你這！','讓我過去，這一趟真的是最後了！'],
   rest:['說好封掌，手又自己去催油。','我一閉眼，又有人拱我出山。'],
   cheer:['鄉親看清楚，這才叫東山再起！','我才拍一下掌，你就從天而降？']},
  {name:'辣台妹',ride:{terrain:'climb',skill:0.87,pace:1.04,drive:1.94,bend:0.77,line:0.32,pass:0.68,delay:0.26,rise:1.14,gesture:'visor',tempo:1.06},
   style:'冷面放辣，貓比人大',
   horn:['叭這麼大聲，想想有同意嗎？','敢催我？你是我家那兩隻喔？'],
   pass:['想想！那個紅點是尾燈！','你很辣喔？我才是辣台妹耶！'],
   request:['想想都讓路了，你還不讓？','罐罐都開了，你還不動？'],
   rest:['我辣台妹，怎麼又在幫貓鏟土？','想想在吹冷氣，我在吃沙。'],
   cheer:['貓有九條命，你有一鍵救援。','四腳朝天，想想只給兩分。']},
  {name:'仁醫',ride:{terrain:'ridge',skill:0.46,pace:0.88,drive:1.48,bend:1.12,line:-0.12,pass:0.12,delay:0.18,rise:1.12,gesture:'stretch',tempo:0.89},
   style:'聽診看到九局下',
   horn:['叭這麼急，掛哪一科？','我在聽診，你給我吹應援曲？'],
   pass:['盜壘！連壘包都給我載走了！','剛才那顆直球，怎麼會壓車？'],
   request:['滿壘了！你還在一壘泡茶？','前面那台，心跳有，車速零。'],
   rest:['脈搏一千八？我聽到怠速啦！','叫牛棚熱車，我要上去代騎！'],
   cheer:['落地前接殺！欸，漏接。','人回本壘了，車還在外野！']},
  {name:'侯侯做事',ride:{terrain:'ridge',skill:0.65,pace:0.95,drive:1.68,bend:1,line:0.12,pass:0.36,delay:0.21,rise:1.2,gesture:'glove',tempo:1.18},
   style:'侯侯騎車，句句台語',
   horn:['叭甲按呢，你咧賣叭噗喔？','侯侯騎車，毋通一直叭啦！'],
   pass:['你咻一下，我食甲滿喙沙！','侯侯做代誌，煞予你超過去！'],
   request:['等甲花攏謝啊！你咧顧路喔？','侯侯做代誌，頭一項先讓路！'],
   rest:['我咧做代誌。啥代誌？歇睏！','侯侯做代誌，洗車明仔載。'],
   cheer:['叫你侯侯騎，無叫你侯侯飛！','哎喲喂，你對佗位飛落來的？']},
  {name:'野獸先輩',ride:{terrain:'creek',skill:0.72,pace:1.06,drive:2.23,bend:1.17,line:-0.27,pass:0.74,delay:0.51,rise:1.26,gesture:'sip',tempo:1.53},
   style:'空耳全開，紅茶常冰',
   horn:['吵死了！要喝杯冰紅茶嗎？','叭、叭、啊啊啊啊啊——！'],
   pass:['壓力馬斯內！這過彎不錯嘛！','哼、哼、啊啊啊啊啊——！'],
   request:['一一四五一四秒了！動啊！','好！來喔！啊你怎麼不走啦！'],
   rest:['久等了！只有冰紅茶，可以吧？','屋頂曬太陽，車怎麼騎上去？'],
   cheer:['哼、哼……怎麼從上面來啊！','壓力馬斯內！杯子一滴沒灑！']},
  {name:'終極殺人王',ride:{terrain:'climb',skill:0.98,pace:1.14,drive:2.36,bend:0.69,line:0.4,pass:0.98,delay:0.59,rise:0.75,gesture:'low',tempo:0.7},
   style:'唯快不破，目中無車',
   horn:['再叭，我用蛤蟆功回你！','你那兩聲，本王蹲著就能接。'],
   pass:['唯快不破！算你快了半個輪胎。','你超過的，只是本王的殘影。'],
   request:['讓開！我這一蹲可不是熄火。','敢擋本王？聽，整座山在呱。'],
   rest:['我才蹲一下，全山的蛙都拜師了。','天下武功，唯這顆石頭坐得住。'],
   cheer:['我才運了半成功力，你就飛了？','天外飛車？你也配跟本王比跳？']},
  {name:'練武奇才',ride:{terrain:'rock',skill:0.94,pace:1.08,drive:2.08,bend:0.79,line:0.3,pass:0.86,delay:0.24,rise:1.36,gesture:'guard',tempo:1.38},
   style:'天生奇才，招式全歪',
   horn:['叭我？有種下來比牽車啊！','再叭一聲，我任督二脈就通了！'],
   pass:['我讓你兩個輪子，有什麼好跩？','剛才那招，再慢個八倍給我看！'],
   request:['閃開！這招只教起步沒教停！','我數到三！一、二、二點五……'],
   rest:['十塊買的秘笈，第一頁教發車。','我蹲了十年馬步，結果車有坐墊。'],
   cheer:['天降奇才！咦，怎麼是你？','這招我也會！就是不會落地。']},
  {name:'伊龍罵',ride:{terrain:'climb',skill:0.78,pace:1.16,drive:2.5,bend:1.18,line:-0.04,pass:0.92,delay:0.35,rise:1.09,gesture:'sky',tempo:1.23},
   style:'火星移民，隨時發射',
   horn:['第二聲要訂閱。每月八美元。','再叭一次，我把喇叭改名叫 X。'],
   pass:['星鏈回報，你剛飛過我頭頂。','零百幾秒？不重要，我買了。'],
   request:['閃一下，火星發射窗快關了！','你不動？那我從底下挖隧道。'],
   rest:['看，火星！喔，鏡片都是紅土。','這裡有超充！充的是輪胎。'],
   cheer:['一級車體完美回收！人呢？','恭喜！你是首位登陸光華坑的人。']},
  {name:'特朗普',ride:{terrain:'ridge',skill:0.61,pace:1.01,drive:2.11,bend:1.13,line:-0.36,pass:0.84,delay:0.65,rise:0.8,gesture:'wide',tempo:1.1},
   style:'只輸給假碼表',
   horn:['巨大的喇叭。也許史上最大。','你叭兩聲，我叭十聲。成交。'],
   pass:['假消息！沒有人超得過我！','我大贏。只有碼表不這麼想。'],
   request:['我前面從來沒人。你移一下。','讓我過，你就排第二。多棒的交易！'],
   rest:['這棵樹跟我交情非常、非常好。','我打完十八洞，他們說這叫林道。'],
   cheer:['完美落地！地面應該向你道歉。','你沒摔，是山突然上升。']},
  {name:'蜥蜴人',ride:{terrain:'rock',skill:0.8,pace:0.99,drive:1.76,bend:0.84,line:0,pass:0.52,delay:0.45,rise:0.89,gesture:'scan',tempo:0.66},
   style:'努力通過人類驗證',
   horn:['（僵笑）正在下載受驚表情。','請選出所有含有喇叭的圖片。'],
   pass:['偵測到人類超車。上傳母星中。','（僵笑）此人類已超出動態牆。'],
   request:['解除封鎖。對，就是路中間的你。','動一下，證明你不是機器人。'],
   rest:['警告！體溫過低，請翻面曬。','（吐舌）我也很喜歡當人類。'],
   cheer:['你可能認識這棵樹。','正在載入同理心……1％。']},
  {name:'杰哥',ride:{terrain:'tour',skill:0.63,pace:1.03,drive:2.05,bend:1.24,line:0.16,pass:0.65,delay:0.55,rise:0.94,gesture:'beckon',tempo:1.3},
   style:'嘴硬逞勇，麵包管夠',
   horn:['你很勇嘛！敢叭杰哥？','吼，幹嘛那麼大聲啦！'],
   pass:['聽話，讓我看看你的車改得怎樣！','跑這麼快，你很勇喔？'],
   request:['你幹嘛啦？整條路都你家的喔？','聽話，讓我看看前面的路！'],
   rest:['我家還滿大的，能停兩百台車。','欸，我這邊有麵包，你吃不吃？'],
   cheer:['你剛剛不是很勇？怎麼用飛的？','跌倒就跌倒，幹嘛壓我麵包啦！']}
 ];
 let speech=null,nextTalk=0,nextRequest=0,cheerUntil=0,collisionTime=0;
 function speak(r,event){
  const request=event==='request';
  // 按喇叭仍能請前車靠邊，但不能跳過個別或全場的氣泡冷卻。
  if(!r||p.fall||p.backTime||p.recovery||clock<nextTalk||clock<(r.chatAt??0)||request&&clock<nextRequest)return false;
  const lines=r.personality[event];
  let index=floor(Math.random()*lines.length);
  if(lines[index]===r.lastLine)index=(index+1)%lines.length;
  r.lastLine=lines[index];r.chatAt=clock+12;nextTalk=clock+3.8;
  if(request){nextRequest=clock+16;r.chatAt=clock+24}
  speech={r,text:r.lastLine,horn:event==='horn',request,start:clock,until:clock+(request?3:2.55)}
  return true
 }
 const crown=new T.Vector3();
 function talkHUD(){
  const bubble=$('riderTalk'),rig=speech?.r.rig;
  if(!speech||clock>=speech.until||p.fall||p.backTime||p.recovery||!rig?.root.visible||rig.owner!==speech.r){
   if(!bubble.hidden)bubble.hidden=true;
   return
  }
  // 站姿、坐姿及席地休息共用安全帽中心，沿世界垂直方向留出帽頂高度。
  camera.updateMatrixWorld();
  rig.head.localToWorld(crown.set(0,.087,-.009));crown.y+=.21;
  crown.project(camera);
  const outside=abs(crown.x)>1||abs(crown.y)>1||abs(crown.z)>1;
  if(outside&&!speech.request){bubble.hidden=true;return}
  const {r,text,start,until}=speech;
  const x=(1+crown.x)*innerWidth/2,y=(1-crown.y)*innerHeight/2-10;
  // 文字不換行、視窗尺寸未變時，移動氣泡不讀取版面，也不重設 hidden。
  // 第一人稱看不到後車時，改在畫面下緣顯示短訊，不要求玩家轉頭看。
  const dock=!!speech.request&&(outside||y<65);
  if(bubble.hidden||speech.width!==innerWidth||speech.height!==innerHeight||!speech.w||speech.dock!==dock){
   speech.dock=dock;bubble.classList.toggle('requestDock',dock);
   hudText('riderName',(dock&&r.ahead<0?'後方 · ':'')+r.person[0]);hudText('riderWords',text);
   if(bubble.hidden)bubble.hidden=false;
   speech.width=innerWidth;speech.height=innerHeight;
   speech.w=bubble.offsetWidth;speech.h=bubble.offsetHeight
  }
  const w=speech.w,left=clamp(x-w/2,6,innerWidth-w-6);
  if(dock)bubble.style.transform='translateX(-50%)';
  else{
   if(y<speech.h+3){bubble.hidden=true;return}
   bubble.style.transform='translate3d('+left+'px,'+y+'px,0) translateY(-100%)'
  }
  const tail=round(clamp(x-left,12,w-12));
  if(speech.tail!==tail){speech.tail=tail;bubble.style.setProperty('--tail',tail+'px')}
  bubble.style.opacity=smooth(0,.24,clock-start)*smooth(0,.43,until-clock)
 }
 function encounters(){
  // 救援時不說話。落地後只讓附近前方的一位車友打氣，找不到人就略過。
  if(p.fall||p.backTime||p.recovery){speech=null;cheerUntil=clock+3;return}
  const cheering=clock<cheerUntil;
  let best,range=Infinity,waiting,queueGap=Infinity;
  for(const r of riders){
   const dx=r.x-p.x,dz=r.z-p.z,d=dx*dx+dz*dz;
   if(d>12*12){r.ahead=null;continue}
   const gap=dx*sin(p.heading)-dz*cos(p.heading);
   const closing=r.ahead==null?gap<4:r.ahead>gap&&r.ahead>0;
   if((cheering||p.v>1)&&d<(r.rest?9:7.5)**2&&d<range&&gap>0&&(cheering||r.rest||closing)&&clock>=(r.chatAt??0)){
    best=r;range=d
   }
   r.ahead=gap;
   if(r.blockedTime>=2.8&&!r.rest&&!r.arc&&!r.yielding&&d<queueGap){
    waiting=r;queueGap=d
   }
  }
  if(cheering){
   if(best&&speak(best,'cheer'))cheerUntil=0;
   return
  }
  if(speech?.request&&speech.r!==waiting)speech=null;
  if(waiting)speak(waiting,'request');
  else if(best)speak(best,best.rest?'rest':'pass')
 }
 function releaseRigs(rigs){
  for(const rig of rigs){
   const r=rig.owner;
   rig.removeKit();
   if(r){
    r.rig=null;
   }
   rig.owner=null;rig.root.visible=false
  }
 }
 function clear(){
  releaseRigs(pool);riders.length=0;
  roomGarments.clear();clearMotorcycles()
  speech=null;nextTalk=nextRequest=cheerUntil=collisionTime=0
 }
 // 停車場出入口共用弧長，切換車轍時保留剩餘行程。預看點越過出口也會落在下一段路。
 function rawPoint(route,d){
  if(d>=route.len){
   const length=lotTurn.getLength(),s=d-route.len;
   if(s>=length)d=exitMetres+s-length;
   else{
    const u=s/length,v=lotTurn.getPointAt(u),f=lotTurn.getTangentAt(u);
    return {x:v.x,z:v.z,y:getHeight(v.x,v.z),fx:f.x,fz:f.z,heading:atan2(f.x,-f.z),s:start}
   }
  }
  for(const t of route.stages)if(d<t.end)return directedAt(t.a+(d-t.begin)*t.dir,t.dir);
  return at(finish)
 }
 function routePoint(route,d){
  if(route.corridor)return at(route.spawn.s+clamp(d,0,route.len));
  if(route.coastal)return at(route.stages[0].a+(d%route.len+route.len)%route.len);
  const q=rawPoint(route,d);
  // 前後輪跨接縫時以軸距取車身方向，消除分段切線造成的橫向跳動。
  if(d>route.len-9||abs(d-exitMetres)<6){
   const sample=t=>rawPoint(route,d>route.len-9||d<exitMetres||t>=exitMetres?t:route.len+lotTurn.getLength()+t-exitMetres);
   const a=sample(d-.71),b=sample(d+.71);
   const heading=atan2(b.x-a.x,a.z-b.z);
   const weight=d>route.len-9?smooth(route.len-9,route.len-6,d):1-smooth(3,6,abs(d-exitMetres));
   q.heading+=weight*delta(heading-q.heading);q.fx=sin(q.heading);q.fz=-cos(q.heading)
  }
  return q
 }
 function preparePool(){
  if(!lotTurn){
   const end=at(finish),out=at(start+8);
   lotTurn=new T.CatmullRomCurve3([[end.x,end.z],[end.x+end.fx*1.25,end.z+end.fz*1.25],
    [-2.55,10.3],[-3.28,6.4],[-2.48,2.21],[-1.14,-.61],[.66,-1.55],[2.31,-.46],[2.21,1.62],
    [out.x-out.fx*2,out.z-out.fz*2],[out.x,out.z]].map(([x,z])=>V(x,0,z)),false);
   exitMetres=launchS-tracks[31].from+out.s-marks[0];
   lotTurn.updateArcLengths()
  }
 }
 function startRide(humanOnly=false,seed){
  clear();clock=farPhase=0;preparePool();
  if(humanOnly)return;
  riders.push(...lineup(plan,seed));
  move(0);update()
 }
 function rider(i,course,d,wait=0,side=0){
   const q=routePoint(course,d),bike=bikes[fleet[i%fleet.length]];
   const personality=chatter[i%chatter.length],person=[personality.name,...builds[i%builds.length]];
   return {i,person,bikeIndex:fleet[i%fleet.length],personality,habit:personality.ride,course,d,point:q,speed:wait?0:3.2,pace:personality.ride.pace,wait,side,
    gaze:0,weight:0,slope:0,bump:0,obstacle:0,pedal:0,yielding:0,stopped:0,bike,gear:1,rpm:bike.idle,throttle:0,cut:0,waitGear:0,foot:0,yaw:0,load:0,nod:0,shove:0,hit:0,
    x:q.x-q.fz*side,z:q.z+q.fx*side,bay:0,bearing:0,lateralSpeed:0,lean:0,stand:0,brake:!!wait,wheel:i,rough:0,rig:null,lag:0,hold:0}
 }
 function addRestStops(grid,course,draw){
  // 以實騎影像中的空地為中心找平緩的路肩。各路線共用停車方向與坐姿。
  const bamboo=course.stages.find(t=>roadID(t.a)===11).end;
  const parked=[],stops=[
   {site:'入口土坪',s:start+17,angle:.31,yaw:1.91,pose:'visor',legs:[.76,.42]},
   {site:'電塔底',s:tracks[11].pins[18],angle:.22,yaw:2.23,pose:'recline',legs:[.79,.69]},
   {site:'竹林坡底',s:tracks[12].from,angle:.43,yaw:1.82,pose:'gloves',legs:[.56,.36]},
   {site:'入口土坪',s:start+17,angle:.41,yaw:2.2,pose:'gloves',legs:[.63,.47]},
   {site:'電塔底',s:tracks[11].pins[18],angle:.33,yaw:1.92,pose:'visor',legs:[.71,.52]},
   {site:'竹林坡底',s:tracks[12].from,angle:.27,yaw:2.15,pose:'recline',legs:[.73,.65]}
  ];
  for(const {site,s,angle,yaw,pose,legs} of stops){
   const stage=course.stages.find(t=>s>=min(t.a,t.b)&&s<=max(t.a,t.b));
   const marker=s===tracks[12].from?bamboo:stage.begin+abs(s-stage.a);
   let best,score=Infinity;
   for(let k=0;k<41;k++){
    const deltaD=Math.ceil(k/2)*.8;
    if(deltaD*.09>=score)break;
    const d=marker+(k%2?deltaD:-deltaD),q=routePoint(course,d);
    // 入口保留土坪內的迴轉道，停在白板開口前的樹蔭側。
    if(d<course.stages[2].begin+14||abs(q.y-routePoint(course,d+2).y)>.34)continue;
    const edge=max(2.35,width(q.s)+.32);
    for(const side of new Set([edge,-edge,edge-.65,.65-edge,edge-1.3,1.3-edge,2.35,-2.35])){
     if(abs(side)<2.35)continue;
     const sign=Math.sign(side);
     if(!openShoulder(null,q,side,true)||!openShoulder(null,q,side+sign*.9,true))continue;
     const [x,z]=offset(q,side);
     const u=x-q.fx*1.48-q.fz*sign*.24,v=z-q.fz*1.48+q.fx*sign*.24;
     // 同一空地可以停兩車，保留座位、伸腿及進出側柱所需的空間。
     if(parked.some(r=>hypot(x-r.x,z-r.z)<2.65||hypot(u-r.seatU,v-r.seatV)<1.95||
      hypot(u-r.x,v-r.z)<1.95||hypot(x-r.seatU,z-r.seatV)<1.95))continue;
     const y=getHeight(x,z),seat=getHeight(u,v);
     if(typeof sections!=='undefined'&&sections.some(o=>hypot(o.position.x-u,o.position.z-v)<3.6))continue;
     const trees=nearby(forestGrid,x,z);
     if(trees.some(o=>hypot(o.x-u,o.z-v)<1.16+o.r||hypot(o.x-x,o.z-z)<1.4+o.r))continue;
     if(abs(y-seat)>.22||nearest(x,z).dist<1.67||nearest(u,v).dist<1.65)continue;
     // 前輪斜向出口。兩輪與靴子各自取樣，避開相鄰車轍與高低差。
     const heading=q.heading-sign*angle,fx=sin(heading),fz=-cos(heading);
     const front=getHeight(x+fx*.71,z+fz*.71),rear=getHeight(x-fx*.71,z-fz*.71);
     if(abs(front-rear)>.26||nearest(x+fx*.71,z+fz*.71).dist<1.55||nearest(x-fx*.71,z-fz*.71).dist<1.55)continue;
     const seatYaw=sign*yaw-q.heading,feet=[];
     for(const leg of [-1,1]){
      const dx=leg*(leg===sign?.21:.27),dz=-legs[leg===sign?0:1];
      const footX=u+dx*cos(seatYaw)+dz*sin(seatYaw),footZ=v-dx*sin(seatYaw)+dz*cos(seatYaw);
      const height=getHeight(footX,footZ)-seat;
      if(abs(height)>.13||nearest(footX,footZ).dist<1.35)break;
      feet.push({dx,dz,height})
     }
     if(feet.length<2)continue;
     const cost=deltaD*.09+(edge-abs(side))*.18+abs(front-rear)+abs(y-seat)+abs(feet[0].height)+abs(feet[1].height);
     if(cost>=score)continue;
     const palmHeight=getHeight(u+sign*.29*cos(seatYaw)+.235*sin(seatYaw),v-sign*.29*sin(seatYaw)+.235*cos(seatYaw))-seat;
     if(pose==='recline'&&abs(palmHeight)>.08)continue;
     score=cost;
     best={site,d,side,x,z,point:{...q,heading,fx,fz},yaw:-.55,rest:true,speed:0,brake:false,lean:-.15,
      seatHeight:seat,seatYaw,palmHeight,feet,seatU:u,seatV:v,pose,restTime:0,look:0,greetAt:-Infinity}
    }
   }
   if(best)parked.push(best)
  }
  // 只交換已驗證的完整車位，保留各自的座姿、坡度與進出空間。
  for(const stop of shuffle(parked,draw))
   grid.push(Object.assign(rider(grid.length,course,stop.d,0,stop.side),stop,{stop}))
 }
 // 將支線端點對回每個環線的里程。岔口不一定是兩輛車各自的分段點。
 function mergePoints(course){
  const points=[];
  for(const key of [21,54,56,60,61,62,77,100,114]){
   const mark=marks[key],q=at(mark);
   for(const stage of course.stages){
    const dist=mark-stage.a;
    if(stage.dir===1&&dist>0&&mark<=stage.b)points.push({key,d:stage.begin+dist});
    else{
     const end=at(stage.b);
     if(hypot(end.x-q.x,end.z-q.z)<.03)points.push({key,d:stage.end})
    }
   }
  }
  return points
 }
 // 只有位在本車前進方向的空地可停靠。以實際行進秒數累計，等待和禮讓不算。
 function planBreaks(grid,options,draws,draw){
  const slots=grid.filter(r=>r.rest).map((r,i)=>{
   const slot={...r.stop,x:r.x,z:r.z};
   r.stop=slot;r.offBike=1;r.restAge=0;r.drink=0;
   r.stay=12+17*i+(i%2)*11+6*draw();
   return slot
  });
  const plans=new Map(),merges=new Map();
  for(const {course} of options){
    merges.set(course,mergePoints(course));
    const list=[];
    for(const stop of slots){
     const s=stop.point.s;
     const leg=course.stages.find(t=>t.dir===1&&s>=t.a&&s<=t.b);
     if(leg)list.push({stop,at:leg.begin+s-leg.a})
    }
    plans.set(course,list)
  }
  for(const r of grid){
   r.itinerary={options,plans,merges,lap:0,draw:draws[r.i],previous:null};
   r.places=plans.get(r.course);
   r.budget=clamp(620/r.habit.pace+((r.i*73)%151)-75,480,780);
   // 開局時車隊已分布在全線，回程車也可能已完成一段長騎。
   r.effort=r.rest?0:r.budget*clamp(r.d/r.course.len+(r.i%5-2)*.08);
   r.breaks=0
  }
 }
 function gapFree(r,x,z,margin){
  return hypot(p.x-x,p.z-z)>margin&&!riders.some(o=>o!==r&&hypot(o.x-x,o.z-z)<margin)
 }
 function parkingArc(r,stop,d,leaving){
  // 同一處空地的兩個車位共用出口，不能同時把車頭轉到車轍中央。
  if(riders.some(o=>o.arc&&o.stop?.site===stop.site))return null;
  const end=leaving?routePoint(r.course,d):stop.point;
  const x=leaving?end.x:stop.x,z=leaving?end.z:stop.z;
  const f=r.point.heading+r.bearing,k=clamp(hypot(x-r.x,z-r.z)*.33,1.1,3.7);
  const curve=new T.CubicBezierCurve3(V(r.x,0,r.z),V(r.x+k*sin(f),0,r.z-k*cos(f)),
   V(x-k*end.fx,0,z-k*end.fz),V(x,0,z));
  curve.arcLengthDivisions=40;
  const length=curve.getLength();
  // 進出路徑也要容得下車寬，不從樹後或另一個座位切過來。
  for(let i=1;i<12;i++){
   const v=curve.getPointAt(i/12),t=curve.getTangentAt(i/12);
   const q={x:v.x,z:v.z,fx:t.x,fz:t.z};
   if(!gapFree(r,v.x,v.z,2.1)||!openShoulder(r,q,0,true)||r.places.some(({stop:o})=>o!==stop&&
    (hypot(o.x-v.x,o.z-v.z)<1.25||hypot(o.seatU-v.x,o.seatV-v.z)<1.15)))return null
   // 除了此刻的空隙，還要看轉入車位期間是否有回程車會穿過這條弧線。
   for(const o of riders){
    if(o===r||o.rest||o.arc||o.speed<.2)continue;
    const dx=v.x-o.x,dz=v.z-o.z,forward=dx*o.point.fx+dz*o.point.fz;
    if(forward>0&&forward<2.4+o.speed*min(4,length*i/20)&&abs(dz*o.point.fx-dx*o.point.fz)<1.65)return null
   }
  }
  return {leaving,curve,length,progress:0,from:r.d,to:d}
 }
 function seekBreak(r,h){
  if(r.speed>.6)r.effort+=h*(1+.7*abs(r.slope)+.27*r.rough+.46*r.obstacle);
  if(r.effort<r.budget||r.passing||r.playerSide||r.hit||r.yielding||r.hold||r.speed<.6||r.d>=r.course.len)return;
  for(const {stop,at} of r.places){
   const gap=at-r.d;
   if(gap<4.4||gap>8.4||riders.some(o=>o.stop===stop)||!gapFree(r,stop.x,stop.z,2.45))continue;
   if(r.retry>clock)return;
   r.retry=clock+.27;
   const arc=parkingArc(r,stop,at,false);
   if(!arc)continue;
   r.stop=stop;r.site=stop.site;r.arc=arc;r.lotWait=0;r.side=r.shove=r.bearing=r.lateralSpeed=0;
   return
  }
 }
 function rollToBay(r,h){
  const a=r.arc,left=a.length-a.progress;
  const next=a.curve.getPointAt(min(1,(a.progress+1.22)/a.length));
  const clear=gapFree(r,next.x,next.z,1.17);
  const launch=smooth(0,1.45,a.progress);
  const target=clear?(a.leaving?1.03+1.12*launch:min(2.24,sqrt(2.64*left),.19+1.72*left)):0;
  const change=clamp(target-r.speed,-(clear?2.62:3.8)*h,(a.leaving?.9+.54*launch:1.3)*h);
  r.speed=max(0,r.speed+change);
  const travel=min(left,r.speed*h);
  a.progress+=travel;
  const t=clamp(a.progress/a.length),v=a.curve.getPointAt(t),u=a.curve.getTangentAt(t);
  const heading=atan2(u.x,-u.z),turn=delta(heading-r.point.heading);
  r.d=mix(a.from,a.to,t);r.x=v.x;r.z=v.z;
  r.point={...routePoint(r.course,r.d),x:v.x,z:v.z,fx:u.x,fz:u.z,heading};
  r.wheel=(r.wheel+travel/.34)%TAU;
  r.load=change>0?.31:.05;r.brake=change<0||!clear;
  r.yaw=approach(r.yaw,clamp(turn*1.4/max(.01,travel),-.68,.68),6,h);
  r.lean=approach(r.lean,r.yaw*.16*smooth(.22,1.5,r.speed),6,h);
  const planted=(1-smooth(.36,1.48,r.speed))*Math.sign(r.stop.side);
  r.foot=approach(r.foot,planted,9,h);
  const ahead=a.curve.getTangentAt(min(1,t+1.55/a.length));
  r.gaze=approach(r.gaze,clamp(-delta(atan2(ahead.x,-ahead.z)-heading),-.62,.62),6,h);
  r.stand=approach(r.stand,0,7,h);r.nod=approach(r.nod,r.brake?.19*smooth(.06,1.8,r.speed):0,7,h);
  r.weight=approach(r.weight,0,5,h);r.bump=r.obstacle=r.slope=r.rough=0;
  motor(r,h);
  if(left-travel>1e-5)return;
  r.arc=null;
  if(a.leaving){
   r.stop=null;r.site=null;r.effort=0;r.breaks++;r.retry=0;
   r.point=routePoint(r.course,r.d)
  }else{
   Object.assign(r,r.stop,{d:a.to,lean:r.lean,yaw:r.yaw,restAge:0,restTime:clock,offBike:0,drink:0,throttle:0,
    stay:60+(r.i*29+r.breaks*17)%61,gear:1,rpm:r.bike.idle,pedal:0,foot:Math.sign(r.stop.side)})
  }
 }
 function takeBreak(r,h){
  r.restTime=clock;
  r.restAge+=h;
  const leaving=r.restAge>=r.stay;
  const depart=max(0,r.restAge-r.stay),sign=Math.sign(r.side);
  // 停車後先撐穩，再下側柱。重回車上先扶正、看後方，再等路口空出來。
  const duration=4.95+.16*(r.i%4);
  if(!leaving){
   if(r.restAge>.56)r.offBike=min(1,r.offBike+h/duration)
  }else r.offBike=max(0,r.offBike-h/duration);
  const planted=smooth(.04,.21,r.offBike);
  r.lean=approach(r.lean,-.15*planted,12,h);
  r.yaw=approach(r.yaw,-.55*planted,7,h);
  r.nod=approach(r.nod,0,8,h);
  r.brake=!leaving&&r.restAge<.55||leaving&&r.offBike<.18;
  const x=p.x-r.seatU,z=p.z-r.seatV,focus=1-smooth(4,11,hypot(x,z));
  const turn=focus?clamp(delta(atan2(-x,z)-r.seatYaw),-.95,.95):0;
  r.look=approach(r.look,focus*turn,3.2,h);
  const sip=(r.restAge+r.i%3*.9)%(r.habit.gesture==='sip'?17:round(38/r.habit.tempo));
  const drinking=smooth(7,8.4,sip)*(1-smooth(10.5,11.8,sip))*
   smooth(2,2.5,clock-r.greetAt)*(1-smooth(r.stay-1.5,r.stay,r.restAge));
  r.drink+=clamp(drinking-r.drink,-1.6*h,1.6*h);
  const check=leaving?(1-smooth(.06,.23,r.offBike))*(1-smooth(duration+.28,duration+.97,depart)):0;
  r.gaze=approach(r.gaze,sign*check,8,h);
  if(!leaving||r.offBike>0||depart<duration+1.04)return;
  // 起身收腳架，觀察來車。車道未清空就繼續等待，不把車放到玩家前面。
  if(r.retry>clock)return;
  r.retry=clock+.45;
  const entry=routePoint(r.course,r.d);
  // 另一條環線可能還差最後一個彎就會通過車位。不能只看這一圈的里程。
  for(const other of riders){
   if(other===r||other.rest||other.arc)continue;
   const gap=roadGap(r,other);
   if(gap<=0&&gap> -3-other.speed*2.4)return;
   if(!Number.isFinite(gap)&&hypot(other.x-entry.x,other.z-entry.z)<3.4+other.speed*2.4)return
  }
  for(const span of [6.8,5.2,8.5,4.3]){
   const q=routePoint(r.course,r.d+span);
   if(!gapFree(r,q.x,q.z,3.4))continue;
   const arc=parkingArc(r,r.stop,r.d+span,true);
   if(!arc)continue;
   const mid=arc.curve.getPointAt(.55);
   if(!gapFree(r,mid.x,mid.z,2.45))continue;
   if(riders.some(o=>{
    if(o===r||o.rest)return false;
    const gap=roadGap(r,o);return gap>0&&gap<span
   }))return;
   r.arc=arc;r.rest=false;r.foot=sign;r.side=0;r.lean=0;r.restAge=0;r.brake=true;
   return
  }
 }
 // 車友只需要有向路段和里程，不建立第二份玩家路書、檢查點或成績分類。
 function circuit(short,parts){
  let len=0;
  const stages=parts.map(([a,b])=>{
   const begin=len;len+=abs(b-a);
   return {a,b,dir:Math.sign(b-a),begin,end:len}
  });
  return {short,stages,len}
 }
 function trafficRoutes(path){
  const startLegs=trails[0].parts.slice(0,2);
  const east=[whole(2),[pin.turn,finish]];
  // 萊爾富從右線下切，竹林來車也不沿左岸迎著竹林 XC 騎回去。
  const creek=circuit('竹林東溪',[...startLegs,[start,pin.fork],whole(1),[pin.join,pin.drop],
   whole(9),[pin.low,pin.base],...east]);
  const west=circuit('西稜延伸',[...startLegs,[start,pin.south],whole(5),[pin.low,marks[59]],
   whole(6),[marks[60],marks[61]],whole(8),[marks[62],marks[90]],whole(15),[marks[114],finish]]);
  const descent=trails[0].parts.findIndex(([a])=>roadID(a)===12);
  const tower=circuit('電塔東溪',[...trails[0].parts.slice(0,descent),[marks[54],pin.base],...east]);
  // 每條候選線記錄技術門檻、濕滑與夜間負擔。路況數值為遊戲平衡，並非現地分級。
  const options=[];
  function offer(course,terrain,difficulty,wet,night,base){
   const option={course,terrain,difficulty,wet,night,base,load:0};
   options.push(option);return option
  }
  const climb=offer(trails[1],'climb',.68,.74,.62,1);
  const stream=offer(creek,'creek',.5,.94,.71,.96);
  const ridge=offer(west,'ridge',.42,.32,.36,.94);
  const eastTower=offer(tower,'rock',.81,1,.89,.64);
  const shortcut=path.stages.some(s=>roadID(s.a)===4&&s.dir>0);
  let loop;
  if(shortcut){
   // 舊計時捷徑需要下逃生坡，把整段留給玩家。
   loop=offer(circuit('鬼爪陡坡',[...startLegs,[start,pin.split],whole(3),[pin.crown,finish]]),'climb',.91,.86,.86,.77)
  }else{
   loop=offer(trails[0],'tour',.56,.51,.42,1.52);
   // 僅在竹林休息區到谷底的寬車轍雙向通行。兩端都不沿陡坡或左岸單轍逆走。
   const link=circuit('竹林回西稜',[...startLegs,[start,pin.drop],whole(9),[pin.low,marks[54]],...trails[0].parts.slice(descent)]);
   offer(link,'tour',.64,.67,.58,.72)
  }
  const coverage=[[stream,1],[climb,6],[ridge,5],[stream,2],[climb,8],[eastTower,11],[loop,shortcut?3:4],[ridge,15]];
  return {options,coverage,rest:shortcut?eastTower:loop}
 }
 // 每位騎士各有一串抽選值，發言、畫面更新率和其他人的隨機事件不改變抽選順序。
 function routeDraw(seed,i){
  let state=(seed^Math.imul(i+1,0x9e3779b9))||1;
  return ()=>{
   state^=state<<13;state^=state>>>17;state^=state<<5;
   return (state>>>0)/4294967296
  }
 }
 function preference(habit,o){
  const {terrain,skill,pass}=habit;
  const exposure=(.54*wx.rain+.83*wx.mire)*o.wet+(wx.night ? .61 : 0)*o.night;
  const challenge=o.difficulty+.34*exposure;
  const match=terrain===o.terrain?3.4:1;
  const caution=1.35-.65*skill-.33*pass;
  return o.base*match*Math.exp(-4.2*max(0,challenge-skill-.05)-1.75*caution*exposure+
   (pass-.5)*1.75*(o.difficulty-.5))
 }
 function weighted(items,weight,draw){
  const scores=items.map(weight);
  let pick=draw()*scores.reduce((sum,n)=>sum+n,0);
  for(let i=0;i<items.length;i++)if((pick-=scores[i])<0)return items[i];
  return items[items.length-1]
 }
 function chooseRoute(options,habit,draw,current,previous){
  const next=weighted(options,o=>{
   if(o.course===current)return 0;
   const memory=o.course===previous ? .18 : 1;
   // 估計相同路線的密度，長線能容納更多車，避免雨天大家同時擠進西稜。
   const density=o.load*480/o.course.len;
   return preference(habit,o)*memory/(1+density*density)
  },draw);
  next.load++;
  return next.course
 }
 function shuffle(list,draw){
  for(let i=list.length-1;i>0;i--){
   const j=floor(draw()*(i+1));
   [list[i],list[j]]=[list[j],list[i]]
  }
  return list
 }
 function lineup(path,seed=Math.floor(Math.random()*4294967296)){
  preparePool();
  if(path.lesson)return [];
  if(path.coastal)return Array.from({length:8},(_,i)=>Object.assign(rider(i,path,path.len*(i+.5)/8),{places:[],effort:0,budget:Infinity}));
  const {options,coverage,rest}=trafficRoutes(path),n=path.free?40:36,grid=[];
  const draws=Array.from({length:n+6},(_,i)=>routeDraw(seed,i));
  // 出生位置獨立抽籤，保留車手編號與模型池的對應，不干擾下一圈選線。
  const draw=routeDraw(Math.imul(seed,0x85ebca6b),n+6);
  const [lead,ahead,back,...available]=shuffle(Array.from({length:n},(_,i)=>i),draw);
  const reserved=new Map();
  // 保留主要支線的開局覆蓋，依適性抽出車手，不綁死角色或整團比例。
  for(const [o,id] of coverage){
   const i=weighted(available,j=>preference(chatter[j%chatter.length].ride,o),draw);
   available.splice(available.indexOf(i),1);
   const leg=o.course.stages.find(t=>roadID(t.a)===id);
   reserved.set(i,{course:o.course,d:mix(leg.begin,leg.end,.2+.6*draw())});o.load++
  }
  function place(i,course,d){
   for(let step=0;step<80;step++){
    const q=routePoint(course,d);
    if(!grid.some(r=>r&&hypot(r.x-q.x,r.z-q.z)<15)){grid[i]=rider(i,course,d);return}
    d=d+17<course.len-40?d+17:66
   }
   throw Error('No starting space on '+course.short)
  }
  const choose=i=>chooseRoute(options,chatter[i%chatter.length].ride,draws[i]);
  grid[lead]=rider(lead,choose(lead),9+4*draw(),1+draw(),.9+.44*draw());
  grid[ahead]=rider(ahead,choose(ahead),21+7*draw(),.12+.52*draw(),-.38-.36*draw());
  const last=choose(back);grid[back]=rider(back,last,last.len-16-9*draw());
  for(const [i,{course,d}] of reserved)place(i,course,d);
  for(const [j,i] of available.entries()){
   const course=choose(i);
   place(i,course,course.len*(j+.58+.84*draw())/(available.length+1))
  }
  // 三處既有休息點都位於電塔回程，休息中的人先完成該圈，之後也自主選線。
  addRestStops(grid,rest.course,draw);rest.load+=grid.length-n;
  planBreaks(grid,options,draws,draw);
  return grid
 }
 function driver(){
  let route=plan,node;
  if(plan.free){
   // 自由探索取最近的完整環線，同距離時優先新手主線。
   let best=Infinity;
   for(const line of plan.coastal?[plan]:trails)for(const n of line.nodes){
    const d=(n.x-p.x)**2+(n.z-p.z)**2;
    if(d<best){best=d;route=line;node=n}
   }
  }else node=closestRoute(p.x,p.z);
  const r=driverAt(route,node.metres),q=r.point;
  return hypot(q.x-p.x,q.z-p.z)>max(5,width(q.s)+1.2)?null:r
 }
 function driverAt(route,metres){
  const r=rider(0,route,metres),q=r.point;
  return Object.assign(r,{pilot:true,habit:null,bike:b,gear:p.gear,rpm:max(b.idle,p.rpm),pace:1,
   x:p.x,z:p.z,speed:p.v,throttle:p.throttle,stand:p.stand,lean:p.lean,
   side:-(p.x-q.x)*q.fz+(p.z-q.z)*q.fx})
 }
 // 距離取樣沿著行駛方向，反向路段也先看到前輪將跨過的根階。
 function readLine(r){
  const q=r.point,course=r.course,lot=r.d>=course.len;
  const span=clamp(2.3+r.speed*.77,3,8);
  const look=routePoint(course,r.d+span),near=routePoint(course,r.d+1.65);
  const turn=delta((lot?near:look).heading-q.heading)*smooth(0,1.5,r.d);
  const slope=lot?0:.58*(near.y-q.y)/1.65+.42*(look.y-q.y)/span;
  const sector=sectionAt(q.s),apron=!course.coastal&&(lot||r.d<exitMetres||r.d>course.len-6);
  let obstacle=0,bump=0,avoid=0;
  if(!apron){
   const reach=clamp(1.6+r.speed*.53,2.3,5);
   const path=arrowPoint(q);
   avoid=(q.reversePath?-1:1)*(path.d||0);
   for(const piece of nearby(woodGrid,q.x,q.z)){
    const run=piece.run,d=(run.s-q.s)*(q.reversePath?-1:1);
    if(d< -1.35||d>reach)continue;
    const size=run.type===2?1:run.type===1?.87:.62;
    obstacle=max(obstacle,size*(1-smooth(reach*.44,reach,d))*smooth(-1.35,-.4,d));
    bump=max(bump,size*(1-smooth(.06,.57,abs(d-.69))))
   }
   // 石床無需每次掃描網格，近車以輪胎接觸包絡補足獨立石塊。
   if(r.pilot||(r.x-p.x)**2+(r.z-p.z)**2<78**2){
    const a=footprint(near.x,near.z,.34);
    obstacle=max(obstacle,clamp((a.stone+a.penetration)*9))
   }
  }
  if(r.pilot){
   // 分開看近處與前方的坡度。進坡前先降檔，坡頂前先收油。沿用已取樣的路線點。
   const ahead=(look.y-near.y)/(span-1.65);
   const grade=apron?0:max(slope,ahead*.86);
   r.climbing=grade>=(r.climbing ? .105 : .18);
   r.climbDrive=apron?0:smooth(.09,.26,grade)*(.5+.5*smooth(.025,.17,ahead));
   r.climbGrip=1-.34*smooth(0,.5,r.climbDrive)*max(wx.level,wx.mire,p.surface===2?1:0)
  }
  const pace=(sector.low*.29+sector.high*.71)*r.pace*paceScale(sector,wx)/3.6;
  const bend=apron?1:r.habit?.bend??1;
  const caution=.82*bend*abs(turn)+.96*abs(slope)+.58*obstacle;
  // 開闊路段也讓慢速領騎者稍微提速，避免整列車受限。保留原有跟車距離與煞停判斷。
  const extra=r.pilot?.16:max(0,.96-r.pace)*.58;
  const open=extra&&!apron&&!puddle(q.s,q.reversePath?-r.side:r.side)?1-smooth(.06,.58,caution):0;
  const boost=open*clamp(sector.high/3.6-pace,0,extra*pace);
  const target=(apron?2.52:pace+boost)/(1+caution);
  return {turn,slope,apron,sector,lot,obstacle,bump,avoid,target,open}
 }
 function yieldToHorn(){
  let count=0,reply,resting,closest=Infinity,seatRange=Infinity;
  const fx=sin(p.heading),fz=-cos(p.heading);
  for(const r of riders){
   const x=r.x-p.x,z=r.z-p.z,gap=x*fx+z*fz;
   if(gap<-.5||gap>27||abs(r.point.y-p.height)>6)continue;
   if(r.arc)continue;
   if(r.rest){
    if(x*x+z*z<144){
     if(clock-r.greetAt>3)r.greetAt=clock;
     if(x*x+z*z<seatRange){seatRange=x*x+z*z;resting=r}
    }
    continue
   }
   if(abs(x*fz-z*fx)>2.55+gap*.19)continue;
   if(gap<closest){closest=gap;reply=r}
   if(!r.yielding){
    const side=-x*r.point.fz+z*r.point.fx;
    r.edge=abs(r.side)>.32?Math.sign(r.side):abs(side)>.26?Math.sign(side):1;
    r.passing=null;r.playerSide=0;r.yielding=.01;r.stopped=0;r.requestHeading=p.heading
   }
   count++
  }
  if(reply)speak(reply,'horn');else if(resting)speak(resting,'rest');
  return count
 }
 // 先看路肩有沒有樹幹、落差或另一台等候車，找不到時沿著原轍慢行。
 function openShoulder(r,q,side,passing=false){
  const [x,z]=offset(q,side),y=getHeight(x,z);
  if(abs(y-getHeight(q.x,q.z))>.48)return false;
  for(const tree of nearby(forestGrid,x,z)){
   if(tree.y>y+1.8||tree.y+tree.dy<y)continue;
   const u=tree.wall?clamp(((x-tree.x)*tree.dx+(z-tree.z)*tree.dz)/tree.wall):clamp((y+.8-tree.y)/max(.01,tree.dy));
   const dx=tree.x+tree.dx*u-x,dz=tree.z+tree.dz*u-z;
   const d=clamp(dx*q.fx+dz*q.fz,-.72,.72);
   if(hypot(dx-d*q.fx,dz-d*q.fz)<.44+mix(tree.r,tree.end,u))return false
  }
  return passing||!riders.some(o=>o!==r&&hypot(o.x-x,o.z-z)<2.25)
 }
 // 先反應、收油，再沿著路肩帶弧線煞停。選好一側後不因一格地形起伏就換邊。
 function pullOver(r,h,q,metreWidth,obstacle,desired,side){
  r.yielding+=h;
  const dx=p.x-r.x,dz=p.z-r.z;
  const passed=dx*sin(r.requestHeading)-dz*cos(r.requestHeading)>3.5;
  if(r.stopped>.85&&(passed||hypot(dx,dz)>31||r.stopped>7.5)||r.yielding>12){
   // 慢車在濕地可能還沒騎完這段。停讓時間到也不切回正在經過的玩家身上。
   if(r.stopped&&!passed&&dx*dx+dz*dz<36&&(p.v>.18||dx*dx+dz*dz<2.6**2))return {desired:0,side:r.side};
   // 玩家已通過時，別的環線仍可能有車沿同一條車轍超越。等車尾離開再從路肩起步。
   if(r.stopped)for(const other of riders){
    if(other===r||other.rest||other.arc||other.yielding)continue;
    const gap=roadGap(r,other);
    if(gap<2.8&&gap> -2.2-other.speed*1.45)return {desired:0,side:r.side}
   }
   r.yielding=0;r.stopped=0;r.bay=0;
   return {desired,side}
  }
  if(r.stopped){r.stopped+=h;return {desired:0,side:r.side}}
  if(r.yielding<r.habit.delay)return {desired:min(desired,r.speed),side:r.side};
  const space=clamp(metreWidth-.16,.72,1.46);
  if(!r.bay){
   const seek={desired:min(desired,2.05),side:r.side};
   if(obstacle>.36||space<.97&&r.yielding<2.3)return seek;
   // 先確認煞停距離內沒有樹幹或別的騎士。
   const length=clamp(.8+r.speed*r.speed/(7-1.6*wx.level),1.55,7);
   const ahead=routePoint(r.course,r.d+length);
   const usable=s=>openShoulder(r,q,s)&&openShoulder(r,ahead,s)&&
    dryEdge(ahead,s)&&dryEdge(routePoint(r.course,r.d+length*.5),s);
   if(!usable(space*r.edge)){
    if(!usable(-space*r.edge))return seek;
    r.edge*=-1
   }
   r.bay=space*r.edge
  }
  side=r.bay;
  if(!openShoulder(r,q,side)){
   r.bay=0;
   return {desired:min(desired,1.55),side:r.side}
  }
  const remaining=abs(side-r.side);
  desired=min(desired,remaining<.085?0:.7+1.1*smooth(.08,.96,remaining));
  if(r.speed<.15&&remaining<.11){r.stopped=h;r.speed=desired=0;r.lateralSpeed=0}
  return {desired,side}
 }
 // 濕滑路面避開深水、樹幹、石階及落差，不能只看標稱路寬。
 function dryEdge(q,side){
  if(puddle(q.s,q.reversePath?-side:side)>.08)return false;
  const [x,z]=offset(q,side),wheel=footprint(x,z,.34);
  return wheel.stone+wheel.penetration<.14&&!wheel.barrier
 }
 function valleyBend(s){return s>pin.base-24&&s<pin.base+4}
 // 只在需要換線時探路。前車、對向來車及其他分支的匯入車都要留出空間。
 function playerCorridor(r,gap,edge,sign,meeting){
  const q=r.point,range=clamp(gap+(meeting?1:p.v<.4?3:7),4,19);
  const side=sign*max(.6,1.27+.09*wx.level+edge*sign);
  if(abs(side)>1.65)return false;
  // 萊爾富谷底的迴頭彎在短短幾公尺內轉過百餘度，進彎前預留完整超車距離。
  // 玩家隨時可能重新起步，不能依當下靜止的車尾判斷內側有空間。
  if(!meeting&&valleyBend(q.s))return false;
  // 分岔急彎的內側會切過前車的後輪，改探外線或等前車離開路口。
  if(!meeting)for(const stage of r.course.stages){
   const to=stage.end-r.d;
   if(to<=0||to<gap-3||to>range+2)continue;
   const turn=delta(rawPoint(r.course,stage.end+.1).heading-rawPoint(r.course,stage.end-.1).heading);
   if(sign*turn>.35)return false
  }
  for(const o of riders){
   if(o===r||o.rest||abs(o.point.y-q.y)>4)continue;
   const dx=o.x-r.x,dz=o.z-r.z,d=dx*q.fx+dz*q.fz;
   if(d<=0||abs(dz*q.fx-dx*q.fz)>2.5)continue;
   if(d<range+2+(o.point.fx*q.fx+o.point.fz*q.fz<.45?10:0))return false
  }
  for(let i=0;i<=Math.ceil(range/1.5);i++){
   const a=i?routePoint(r.course,r.d+min(range,i*1.5)):q;
   if(abs(delta(a.heading-q.heading))>(meeting?.85:.56)||abs(side)>width(a.s)+(meeting?.6:p.v<.4?.3:-.08)||
      !openShoulder(r,a,side,true)||!dryEdge(a,side))return false
  }
  return true
 }
 // 以玩家所在地的車轍量側距。彎道上直接量車頭切線，容易把路中央的車看成在路肩。
 function playerTraffic(r,ahead,desired,side,wet){
  const q=r.point,projected=routePoint(r.course,max(0,r.d+ahead));
  const dx=p.x-projected.x,dz=p.z-projected.z;
  const gap=ahead+dx*projected.fx+dz*projected.fz;
  const edge=dz*projected.fx-dx*projected.fz;
  const facing=cos(p.heading-projected.heading),meeting=facing<-.55;
  // 手動騎乘從後方追近時，前車在寬處先收油讓線。鳴笛後另由停讓流程接手。
  if(!p.pilot&&!r.passing&&!r.playerSide&&gap<3.6&&facing>.76&&p.v>r.speed+.6&&
     abs(edge)<1.9&&abs(p.height-projected.y)<2.1){
   const sign=abs(r.side)>.46?Math.sign(r.side):edge>.16?-1:1;
   const lane=sign*min(1.36,width(q.s)-.21);
   if(abs(lane)>.92&&openShoulder(r,q,lane,true)&&dryEdge(q,lane)){
    return {desired:desired*.73,side:lane}
   }
  }
  if(gap< -3.8||abs(edge)>2.5||abs(p.height-projected.y)>2.1){
   r.playerSide=0;return {desired,side}
  }
  const pass=r.habit.pass,stopped=p.v<.4,lead=max(0,p.v*facing);
  // 彎前就開始超車，卻仍和玩家並排。先沿原側收油，等玩家拉開才併回。
  if(r.playerSide&&valleyBend(q.s)&&facing>.55&&gap> -2.4){
   if(gap<3.5){
    const sign=r.playerSide;
    return {desired:min(desired,max(0,lead-1.15)),side:sign*clamp(1.35+edge*sign,.68,1.65),paddle:true}
   }
   r.playerSide=0;
   desired=min(desired,lead)
  }
  const slow=stopped||facing>.65&&lead<desired-(1.2-.9*pass+.2*wet);
  if(!r.playerSide&&gap>0&&(meeting||slow)&&!r.passing&&clock>=(r.playerCheck||0)&&
     gap<(meeting?15:stopped?9:7+4*pass)&&!r.hold&&!r.hit&&clock>=r.wait){
   r.playerCheck=clock+.64-.36*pass;
   const predicted=edge+clamp(sin(p.heading-projected.heading)*p.v*1.4,-.45,.45);
   const sign=abs(predicted)>.08?-Math.sign(predicted):meeting?1:-1;
   if(playerCorridor(r,gap,edge,sign,meeting))r.playerSide=sign;
   else if(playerCorridor(r,gap,edge,-sign,meeting))r.playerSide=-sign
  }
  const sign=r.playerSide;
  let paddle=false,blocked=false;
  if(sign){
   side=sign*clamp(1.29+.09*wet+sign*edge,.56,1.65);
   paddle=true;
   const clear=sign*(r.side+r.shove-edge);
   if(gap>2.8&&(!openShoulder(r,q,side,true)||!dryEdge(q,side))){
    r.playerSide=0;side=r.side
   }else{
    if(meeting)desired=min(desired,1.9+.6*pass-.32*wet);
    else if(stopped)desired=min(desired,2.55+.72*pass-.28*wet);
    else if(clear>1.12&&gap> -2.6)desired+=.38+.58*pass;
    if(clear>1.12||gap< -2.3)return {desired,side,paddle}
   }
  }
  if(gap>0&&(abs(edge-r.side)<1.15||sign)){
   const limit=max(0,gap-3.14-.36*wet);
   const follow=min(limit/(1.4-.47*pass+.32*wet),sqrt(lead*lead+(5-1.2*wet)*limit));
   blocked=follow<.4&&follow<desired;
   desired=min(desired,follow)
  }
  return {desired,side,paddle,blocked}
 }
 // 不同環線的累計里程不能相減。共用車轍時改用實體道路的有向里程。
 function roadGap(r,o){
  if(r.d>=r.course.len||o.d>=o.course.len)return Infinity;
  if(r.course===o.course&&abs(o.d-r.d)<40)return o.d-r.d;
  const a=r.point,b=o.point;
  if(roadID(a.s)!==roadID(b.s)||!!a.reversePath!==!!b.reversePath)return Infinity;
  return (b.s-a.s)*(a.reversePath?-1:1)
 }
 // 同線用里程辨識彎道，支線匯入時把讓路車投影到自己的預定輪跡。
 function passLine(r,other,room,ahead){
  if(!other.yielding&&!other.rest)return null;
  const along=roadGap(r,other),same=abs(along)<16;
  const gap=same?along:ahead;
  if(gap< -3.8||gap>12)return null;
  const q=same?other.point:routePoint(r.course,max(0,r.d+gap));
  const edge=(other.z-q.z)*q.fx-(other.x-q.x)*q.fz;
  const sign=Math.sign(edge);
  if(abs(edge)<.54||abs(edge)>2.2)return null;
  const away=clamp(1.3-abs(edge),0,min(.8,room+.22));
  const line=-sign*away;
  // 兩車含騎士的最大碰撞寬度合計 .94 m。預留餘裕，車身未離線仍須跟停。
  if(abs(edge-line)<1.08||!openShoulder(r,q,line,true)||!openShoulder(r,r.point,line,true))return null;
  if(gap>3&&!openShoulder(r,routePoint(r.course,r.d+gap*.5),line,true))return null;
  const clearance=sign*(edge-r.side-r.shove);
  // 已停在跟車距離內時也要能重新起步，給騎士約一個車長，加上改線所需的距離。
  const leadIn=2.18+max(0,1.1-clearance)/.54;
  return {side:line,distance:abs(gap),speed:clearance>1.07||gap< -2.25?2.75:gap>leadIn?1.55:0}
 }
 // 超車結束時仍須共用同一段道路，不能利用分岔抄近路。
 function sharedRun(r,other,along,range){
  if(r.course===other.course)return true;
  const a=routePoint(r.course,r.d+range),b=routePoint(other.course,other.d+range-along);
  return abs(a.s-b.s)<.01&&abs(a.s-r.point.s)<=range+.01
 }
 // 兩台車分用路寬。每隔兩公尺驗證兩道輪跡，不能只檢查超車側。
 function clearRun(r,range,sign){
  const q=r.point,limit=.24+.21*r.habit.pass;
  for(let d=0;d<=range;d+=2){
   const a=d?routePoint(r.course,r.d+d):q;
   if(width(a.s)<1.36||abs(delta(a.heading-q.heading))>limit||abs(arrowPoint(a).d||0)>.22)return false;
   for(const side of [sign*.96,-sign*.52]){
    if(puddle(a.s,a.reversePath?-side:side)||!openShoulder(r,a,side,true))return false
   }
  }
  return true
 }
 // 同向慢車才考慮超越。先排除車群、路口與來車，再分時探路，選好一側後不來回切換。
 function tryPass(r,other,gap,target,along){
  const {pass}=r.habit;
  if(clock<(r.passCheck||0)||gap<3.9||gap>6.4+5*pass||along<=0||along>12||
     other.speed<.8||other.passing||other.hit||other.hold||other.wait>clock||
     r.pace-other.pace<.145-.132*pass||target-other.speed<1.38-1.26*pass)return;
  r.passCheck=clock+.65-.42*pass;
  const q=r.point,range=2*Math.ceil(clamp(gap+target*3.4,18,34)/2);
  // 在下一個岔口前完成超車，避免兩車並排時突然分道。
  if(!sharedRun(r,other,along,range))return;
  const dx=p.x-r.x,dz=p.z-r.z,ahead=dx*q.fx+dz*q.fz;
  if(r.d+range>=r.course.len||ahead> -4&&ahead<range&&abs(dz*q.fx-dx*q.fz)<4&&abs(p.height-q.y)<3)return;
  for(const o of riders){
   if(o===r||o===other)continue;
   if(o.passing===r||o.passing===other)return;
   const x=o.x-r.x,z=o.z-r.z,ahead=x*q.fx+z*q.fz;
   if(o.course===r.course&&o.d>r.d-3&&o.d<r.d+range+6)return;
   const closing=o.point.fx*q.fx+o.point.fz*q.fz<.35;
   if(ahead>-3&&ahead<range+(closing?14:3)&&abs(z*q.fx-x*q.fz)<(closing?4:2.4)&&abs(o.point.y-q.y)<4)return
  }
  let sign=other.side<-.12?1:-1;
  if(!clearRun(r,range,sign)){
   sign=-sign;
   if(!clearRun(r,range,sign))return
  }
  r.passing=other;r.passOffset=r.d+along-other.d;
  r.passSide=sign*.96;r.passEnd=r.d+range;r.passTime=clock;r.fallBack=false
 }
 // 以雙方前進方向的角平分線估計交會處的側距。重疊車轍各靠右，
 // 已分岔的兩條車轍則往外側讓，否則兩人靠右反而同時切進對方路徑。
 function meetingSide(r,q,room,other){
  const b=other.point,fx=q.fx-b.fx,fz=q.fz-b.fz;
  // 同一輛對向車進入彎心後，投影的左右關係可能反轉。保持已選定的會車側。
  if(r.meeting!==other){
   r.meeting=other;
   // 同一對車共用決定。若對方還在讓前車，先看自己的交會點，支線可能已分開。
   if(other.meeting===r)r.meetSign=other.meetSign;
   else{
    const gap=clamp(hypot(q.x-b.x,q.z-b.z)*.5,0,6);
    const a=routePoint(r.course,r.d+gap),c=routePoint(other.course,other.d+gap);
    const offset=(c.z-a.z)*fx-(c.x-a.x)*fz;
    const span=offset/max(.01,hypot(fx,fz));
    // 車列仍可沿同一側擦身時不換邊，避免前車剛通過，後車就切入對方的車轍。
    r.meetSign=abs(span)>(other.meeting?.88:.5)?-Math.sign(span):other.meeting?other.meetSign:1
   }
  }
  const edge=clamp(room+.32,.74,.92)*r.meetSign;
  return openShoulder(r,q,edge,true)&&openShoulder(r,routePoint(r.course,r.d+1.8),edge,true)?edge:0
 }
 // 車頭過近無法再靠前進取得轉向角時，容許低速以腳撐地挪出起步空間。
 function changeLine(r,h,side,paddle){
  const error=side-r.side,rate=clamp(r.speed*.65,paddle?.48:0,r.yielding?.76+.38*r.habit.tempo:1.16);
  const target=clamp(error*2.45,-rate,rate);
  r.lateralSpeed+=clamp(target-r.lateralSpeed,-2.15*h,2.15*h);
  if(!r.speed&&!paddle)r.lateralSpeed=0;
  r.side+=r.lateralSpeed*h;
  const steer=atan2(r.lateralSpeed,max(.84,r.speed));
  r.bearing=approach(r.bearing,steer,6.8,h);
  return steer
 }
 // 停車場的回程弧與出發車道交叉兩次、匯流一次。兩方比較沿各自路徑
 // 到同一衝突點的剩餘距離，不用急彎中每幀都會改變的車頭投影互相禮讓。
 function parkingLimit(r,o){
  if(r.rest||o.rest||r.arc||o.arc||r.yielding||o.yielding||p.cranking||p.recovery||p.fall)return null;
  // 同里程並排時自駕車先行，避免雙方各從自己的角度認定自己在前。
  const out=r.d<o.d||r.d===o.d&&!r.pilot?r:o,back=out===r?o:r;
  const u=out.d-exitMetres,v=back.d-back.course.len;
  // 出發車被堵在交叉口而且後方沒有人能移動時，改由橫向來車退回彎外。
  // 一次只讓一輛車動，直到兩車離開交會範圍，避免剛退開又搶著往前。
  const give=out.crossing;
  if(give?.car===back&&clock<give.until&&out.d<give.clear){
   if(back.d<=give.stop||hypot(back.x-out.x,back.z-out.z)>3.45)give.open=true;
   return r===out?(give.open?1.95:0):give.open?0:-min(.86,.22+back.d-give.stop)
  }
  if(u< -17||u>12)return null;
  if(v< -9){
   const gap=back.d-out.d;
   // 剛駛過迴轉弧的接縫，雙方已換成相同里程，改由前車先走。
   if(u< -5||gap>4.2)return null;
   if(r===back)return Infinity;
   return gap<2.4?-.8:max(0,(gap-3.1)*.94)
  }
  let a,b;
  if(v<6){
   a=4.5-u;b=.9-v
  }else if(v<21){
   a=-9.5-u;b=16.9-v
  }else{
   // 匯流後沿共同車道維持車距，直到回程車切回出發里程。
   a=-u;b=lotTurn.getLength()-v
  }
  if(a>8||b>8||a< -2.5||b< -2.5)return null;
  const first=a<=b?out:back;
  if(r===first)return Infinity;
  const space=(r===out?a:b)-(v>=21?min(a,b)+3.1:v<6?4.25:3.4);
  // 已闖入彼此掃掠範圍才需要退讓。退到交會點外即停，不為排隊反覆倒退。
  return space<-.65&&hypot(r.x-o.x,r.z-o.z)<3.2?max(-.86,space+.38):max(0,space*.94)
 }
 function behind(r,o){
  const q=r.point,x=o.x-r.x,z=o.z-r.z,a=x*q.fx+z*q.fz;
  return a<-.25&&a>-2.75&&abs(x*q.fz-z*q.fx)<1.48
 }
 function rearFree(r){
  if(!r.pilot&&behind(r,p))return false;
  for(const o of riders)if(o!==r&&behind(r,o))return false;
  return true
 }
 // 擦碰後不要讓整列車都等玩家倒退。把空間需求沿同向隊列向後傳遞，
 // 每輛車仍需自行確認後方安全。限時、限距，不穿越迴轉弧接縫或要求休息車移動。
 function requestSpace(r){
  for(const o of riders){
   if(o===r||!behind(r,o)||o.rest||o.arc||o.yielding||o.hold||o.d<1||o.d>exitMetres+12)continue;
   if(r.point.fx*o.point.fx+r.point.fz*o.point.fz<.78)continue;
   if(!o.give||o.give.guide!==p.pilot)o.give={guide:p.pilot,start:o.d};
   o.give.until=clock+.95
  }
 }
 function advance(r,h){
  const q=r.point,course=r.course;
  const {turn,slope,apron,sector,lot,obstacle,bump,avoid,target,open}=readLine(r);
  const metreWidth=lot?2:width(q.s);
  const habit=r.habit;
  let desired=target,side=apron?0:avoid+(habit?.05+.11*habit.pass:.15)*sin(r.d*.22+r.i);
  const dx=p.x-r.x,dz=p.z-r.z,ahead=dx*q.fx+dz*q.fz,lateral=-dx*q.fz+dz*q.fx;
  const room=lot?.68:min(1.28,max(0,metreWidth-.58));
  const wet=apron?0:wx.level;
  // 已在迴轉出口等待的車友，讓他在兩台回程車之間通過。正在過路口的車仍優先。
  if(!r.pilot){
   if(r.d<exitMetres-2||r.d>exitMetres+6.5)r.lotWait=0;
   else if(r.d<exitMetres+1.6&&r.speed<.65)r.lotWait=(r.lotWait||0)+h
  }
  if(habit&&!apron)side+=habit.line*clamp(turn*2,-1,1)*smooth(.25,.85,room)*(1-obstacle);
  if(r.passing){
   const o=r.passing;
   const gap=o.d+r.passOffset-r.d;
   // 尚未並排時，繼續檢查前方。若需要放棄，先沿原側減速，拉開車距才併回。
   if(gap>2.6&&!r.fallBack&&r.d>r.passEnd-10){
    if(sharedRun(r,o,gap,16)&&clearRun(r,16,Math.sign(r.passSide)))r.passEnd=r.d+16;
    else r.fallBack=true
   }
   if(gap>2.6&&(room<.76||obstacle>.32||abs(turn)>.33||ahead>0&&ahead<13&&abs(lateral)<2.6||clock-r.passTime>6))r.fallBack=true;
   if(gap< -3.8||gap>12||r.hit||o.hit||o.rest||o.arc||o.yielding||apron||r.fallBack&&gap>4.4&&r.speed<=o.speed+.05){
    r.passing=null;r.passCheck=clock+1.6
   }
  }
  let blocked=false,paddle=false,meeting=null;
  // 停車場的單向迴轉弧兩邊車頭相反，已各有車道，不要為了「會車」切進另一道。
  let limitLot=Infinity;
  const priority=!r.pilot&&p.pilot?parkingLimit(r,p.pilot):null;
  if(r.give&&r.give.guide===p.pilot&&!r.yielding){
   // 排隊退讓期間不另找超車線。隊首跟玩家，後車各自跟緊鄰的前車。
   r.playerSide=0
  }else if(priority!=null){
   r.playerSide=0;limitLot=priority;
   // 匯流時若對方已在斜後方，倒退反而會壓向他。利用彎外側的空間挪開再前進。
   const jam=p.pilot.contact;
   if(lot&&r.d>course.len+20&&jam?.other===r&&jam.age>.35&&ahead<0&&abs(lateral)>.25&&
      !jam.grace&&!rearFree(p.pilot)&&!r.hold){
    const edge=-Math.sign(lateral)*.84;
    if(openShoulder(r,q,edge,true)&&openShoulder(r,routePoint(course,r.d+1.8),edge,true)){
     side=edge;paddle=true;limitLot=1.12
    }
   }
  }else if(!lot&&!r.pilot&&p.pilot&&p.pilot.d<p.pilot.course.len&&ahead>-2.6&&ahead<10&&abs(lateral)<2.2&&cos(p.heading-q.heading)<-.68){
   r.playerSide=0;meeting=p.pilot
  }else if(!r.pilot&&!r.yielding&&abs(lateral)<4.5&&ahead> -11&&ahead<15&&(!lot||ahead>0)){
   ({desired,side,paddle,blocked}=playerTraffic(r,ahead,desired,side,wet))
  }else r.playerSide=0;
  let nearestPass=Infinity;
  for(const other of riders){
   if(other===r||abs(other.x-r.x)>12||abs(other.z-r.z)>12)continue;
   const x=other.x-r.x,z=other.z-r.z,gap=x*q.fx+z*q.fz;
   const across=z*q.fx-x*q.fz,axis=other.point;
   const alignment=axis.fx*q.fx+axis.fz*q.fz;
   // 陡坡上相隔十公尺的兩車可能有數公尺高差。對向時以預計交會點的高差驗證是否同一層。
   if(abs(axis.y-q.y)>1.8){
    if(alignment>-.68||gap<2||abs(across)>4||other.arc||other.rest)continue;
    const half=gap*.5;
    if(abs(routePoint(course,r.d+half).y-routePoint(other.course,other.d+half).y)>1.8)continue
   }
   if(gap>0&&gap<12&&abs(across)<2.4)r.closeUntil=other.closeUntil=clock+.45;
   if(r.give&&other.give?.guide===r.give.guide&&other.d>r.d&&alignment>.75){
    limitLot=min(limitLot,max(0,(other.d-r.d-3.15)*.85))
   }
   if(r.pilot){
    const limit=parkingLimit(r,other);
    if(limit!=null){limitLot=min(limitLot,limit);continue}
   }
   // 迴轉弧的急彎會讓前車看似已在車道外。用沿弧距離跟車，包含繞回起點的接縫。
   if(lot&&!other.rest&&!other.arc){
    const front=other.d>=other.course.len?other.d-other.course.len:
     other.d>=exitMetres?lotTurn.getLength()+other.d-exitMetres:Infinity;
    const along=front-(r.d-course.len);
    if(along>0&&along<7){
     desired=min(desired,max(0,(along-3.2)*.87));
     continue
    }
   }
   if(!r.pilot&&r.d>course.len-9&&r.d<course.len-2.1&&other.lotWait>1.1&&!other.rest&&!other.arc){
    desired=min(desired,max(0,(course.len-3.4-r.d)*.9));
    continue
   }
   if(!r.pilot&&r.d>exitMetres-7&&r.d<exitMetres+1.6&&other.d>other.course.len-4.5&&other.d<other.course.len+4.6){
    if(r.lotWait>1.1&&other.d<other.course.len-2.1)continue;
    desired=min(desired,max(0,(exitMetres-.9-r.d)*.92));
    continue
   }
   // 讓已開始進出車位的騎士先完成轉彎。提早在彎道外停下，不佔住他下一個車身的位置。
   if(other.arc){
    const a=other.arc,next=a.curve.getPointAt(min(1,(a.progress+1.22)/a.length));
    const dx=next.x-r.x,dz=next.z-r.z,forward=dx*q.fx+dz*q.fz;
    if(forward>0&&abs(dz*q.fx-dx*q.fz)<1.4)desired=min(desired,max(0,(forward-2.4)*.85))
   }
   // 急彎外側的停車位可能落在車頭切線上，沿實際路徑仍相隔整條車道。
   const along=roadGap(r,other);
   // 谷底迴頭彎剛轉入共用車轍的車，仍在合流點後方的判定範圍內。
   // 已經同路對向時要立刻會車，不能讓其中一人繼續當成同向合流。
   const opposite=alignment<-.68&&roadID(q.s)===roadID(axis.s)&&!!q.reversePath!==!!axis.reversePath;
   if(!opposite&&!Number.isFinite(along)&&r.itinerary&&other.itinerary&&!apron&&!other.rest&&!other.arc&&!other.yielding){
    const mine=r.itinerary.merges.get(course),theirs=other.itinerary.merges.get(other.course);
    let joining=false;
    if(mine&&theirs)for(const a of mine){
     const to=a.d-r.d;
     if(to<=0||to>12)continue;
     for(const b of theirs){
      const from=b.d-other.d;
      if(a.key!==b.key||from< -3.5||from>12)continue;
      // 竹林入口兩條線在標定交點前已並攏，從較後方留出一個車身。
      if(to>from+.1||abs(to-from)<=.1&&r.i>other.i){
       const stop=a.key===21?clamp(from+3.6,3.6,8.2):3.6;
       desired=min(desired,max(0,(to-stop)*.85))
      }
      joining=true
     }
    }
    if(joining)continue
   }
   if(other.rest&&abs(other.side)>2.2){
    if(abs(along)<16)continue;
    // 竹林休息區有幾條路在彎心交會。下一段已轉開時，不把彎外的停車誤判為擋路。
    if(gap>=0&&gap<9&&abs(across)<2.4){
     let clear=true;
     for(let d=0;d<=gap+2;d+=1){
      const a=routePoint(course,r.d+d);
      if(hypot(a.x-other.x,a.z-other.z)<2.05){clear=false;break}
     }
     if(clear)continue
    }
   }
   if(habit&&!apron&&!r.passing&&!r.playerSide&&!r.yielding&&!r.hit&&clock>=r.wait&&room>=.78&&
      alignment>.94&&along>0&&along<12&&!other.rest&&!other.arc&&!other.yielding&&gap>0&&
      abs(turn)<.2&&obstacle<.15)tryPass(r,other,gap,target,along);
   if(r.passing===other){
    side=r.passSide;
    if(r.fallBack){
     desired=min(desired,max(0,other.speed-1.45));
     continue
    }
    if(abs(across)>=1.12){
     if(desired===target)desired=min(target+.7+1.02*habit.pass,sector.high/3.6*1.14);
     continue
    }
   }
   if(other.passing===r&&!other.fallBack&&!r.yielding&&obstacle<.32){
    side=-.52*Math.sign(other.passSide);
    desired=min(desired,target*.86)
   }
   if(!r.yielding&&(other.yielding||other.rest)){
    const pass=passLine(r,other,room,gap);
    if(pass){
     if(pass.distance<nearestPass){side=pass.side;nearestPass=pass.distance}
     desired=min(desired,pass.speed);
     if(!pass.speed)paddle=true;
     continue
    }
   }
   // 支線銳角匯入有時看起來只是十字路口，入彎後才變成對向車。
   // 預看約一秒後兩車的路線，提早靠邊，避免等到兩個前輪貼著才讓路。
   let converging=false;
   if(!apron&&alignment<-.12&&(alignment>=-.68||abs(across)>=2.2)&&gap>0&&gap<11.8&&abs(across)<6&&
      !other.rest&&!other.arc&&other.d<other.course.len-6){
    const a=routePoint(course,r.d+clamp(r.speed*1.4,2.5,5));
    const b=routePoint(other.course,other.d+clamp(other.speed*1.4,2.5,5));
    converging=a.fx*b.fx+a.fz*b.fz<-.78&&abs((b.z-a.z)*a.fx-(b.x-a.x)*a.fz)<1.65
   }
   if(converging||!lot&&other.d<other.course.len&&!other.rest&&!other.arc&&alignment<-.68&&gap>-2.6&&gap<11.8&&abs(across)<2.2){
    if(!meeting||x*x+z*z<(meeting.x-r.x)**2+(meeting.z-r.z)**2)meeting=other;
    continue
   }
   // 岔路先到者先行。只比較兩條前進射線都會經過的交點，避免平行車流互等。
   if(!other.rest&&!other.arc&&abs(alignment)<.68&&other.speed>.2&&
      (course!==other.course||abs(other.d-r.d)>9)){
    const cross=q.fx*axis.fz-q.fz*axis.fx;
    const mine=(x*axis.fz-z*axis.fx)/cross,theirs=-across/cross;
    // 已與玩家並排時沒有空間切回。讓支線車在交點前煞停，避免兩邊因距離接近而反覆交換優先權。
    const paired=!!r.playerSide!==!!other.playerSide;
    const giveWay=paired?!!other.playerSide:mine>theirs+.15||abs(mine-theirs)<=.15&&!r.pilot&&r.i>other.i;
    if(giveWay&&mine>0&&mine<9&&theirs>-.9&&theirs<7){
     desired=min(desired,max(0,(mine-2.6-(paired?.65:0))*.82))
    }
   }
   const following=habit&&!apron&&other.passing!==r&&alignment>.7&&!other.yielding&&!other.rest&&!other.arc&&along>0&&along<12;
   if(following||gap>.1&&abs(across)<1.12&&(alignment>.48||other.rest||other.yielding)){
    if(gap<ahead)blocked=false;
    // 沿同一車轍跟車時，以前車速度推算車距。前車急煞仍保留停車空間。
    if(following){
     const headway=1.48-.61*habit.pass+.31*wet,limit=max(0,along-3.24-.24*wet);
     desired=min(desired,limit/headway,sqrt(other.speed**2+(5-1.14*wet)*limit))
    }else desired=min(desired,max(0,(gap-3.4)*.78))
   }
  }
  if(meeting&&!r.yielding&&nearestPass===Infinity){
   side=meetingSide(r,q,room,meeting);paddle=!!side;
   desired=min(desired,side?(habit?1.48+.62*habit.pass-.26*wet:1.82):.65);
   // 對向車正在避讓另一條支線，先讓他騰出換側的空間。
   if(meeting.meeting&&meeting.meeting!==r&&meeting.meetSign!==r.meetSign){
    const gap=(meeting.x-r.x)*q.fx+(meeting.z-r.z)*q.fz;
    if(gap>0)desired=min(desired,max(0,(gap-5.4)*.82))
   }
   if(paddle&&abs(side-r.side)>.25&&(meeting.x-r.x)**2+(meeting.z-r.z)**2<2.6**2)desired=0;
  }else r.meeting=null;
  // 先後出發。回程車低速通過交叉口，避免停在出發車道中央。
  if(clock<r.wait){desired=0;side=r.side}
  // 只有直接受玩家阻擋的車友能催促。排隊、等候出發、鳴笛停讓及救援均不計。
  if(!r.pilot)r.blockedTime=blocked&&started&&!publicRoom.active&&!p.pilot&&!p.recovery&&!p.fall&&!p.backTime&&
   p.v<.16&&!p.walk.speed&&r.speed<.45&&!r.hit&&!r.hold&&!r.yielding&&clock>=r.wait?(r.blockedTime||0)+h:0;
  if(r.hold>0){r.hold=max(0,r.hold-h);desired=0}
  if(r.yielding)({desired,side}=pullOver(r,h,q,metreWidth,obstacle,desired,side));
  // 逃生坡上口斜接西稜。爬坡車要在坡頂前讓直行玩家先過，不能只看車頭正前方。
  if(!r.pilot&&q.reversePath&&roadID(q.s)===4&&q.s<tracks[4].from+12&&
     p.s>pin.ridge-4-clamp(p.v*3,0,15)&&p.s<pin.ridge+3.5&&cos(p.heading-at(pin.ridge).heading)>.5){
   desired=min(desired,max(0,(q.s-tracks[4].from-4)*.85))
  }
  // 西稜岔口有約八公尺共用路面，兩條中心線幾乎重合，雙向都提早靠右。
  if(!r.yielding&&!r.playerSide){
   const ridge=q.s-pin.ridge,spur=q.s-tracks[13].from;
   if(ridge>=-16&&ridge<3||spur>=0&&spur<15||q.reversePath&&q.s>=tracks[4].from&&q.s<tracks[4].from+5){
    side=.91;paddle=true;
    if(meeting)r.meetSign=1
   }
  }
  // 仍與玩家並排時，其他車的讓路目標不能把已拉開的側距收回去。
  if(r.playerSide&&abs(ahead)<2.5&&abs(lateral)<2){
   const sign=r.playerSide;
   side=sign*min(1.65,max(sign*side,sign*r.side,sign*(r.side+lateral)+1.36))
  }
  // 會車線已檢查過路肩和樹幹，窄轍不能再用一般跟車限幅把雙方推回中央。
  if(!r.yielding&&!r.playerSide&&(!meeting||nearestPass!==Infinity))side=clamp(side,-room-.2,room+.2);
  if(course.corridor)desired=min(desired,streets.approachSpeed(r),sqrt(max(0,4*(course.len-r.d))));
  if(!course.coastal&&!lot&&r.d>course.len-10)desired=min(desired,1.96);
  if(lot){
   // 入彎前看出口，彎心保留一點動力，回正後再加速。
   const ahead=routePoint(course,r.d+2.9),bend=abs(delta(ahead.heading-q.heading));
   desired=min(desired,2.16-.82*smooth(.25,1.31,bend));
   r.gaze=approach(r.gaze,clamp(-.63*delta(ahead.heading-q.heading),-.86,.86),5.6,h)
  }else{
   const glance=r.yielding?r.edge*smooth(0,.16,r.yielding)*(1-smooth(habit.delay+.1,habit.delay+.52,r.yielding)):0;
   r.gaze=approach(r.gaze,habit?clamp(glance*(.5+.34*habit.tempo)-turn*(.8+.35*habit.line),-.94,.94):0,7,h)
  }
  r.hit=max(0,r.hit-h);
  if(r.hit>.24)desired=0;
  if(r.crossing&&(clock>=r.crossing.until||r.d>=r.crossing.clear))r.crossing=null;
  const give=r.give;
  if(give&&(clock>give.until+12||p.pilot!==give.guide||p.fall||p.recovery||r.yielding))r.give=null;
  if(r.give){
   const left=min(r.d-.6,r.d-give.start+3.3);
   // 讓開之後仍按出發隊列跟車，不能因迴轉車離開就鑽回玩家側面。
   if(clock<give.until)limitLot=left>.04?-min(.92,left*2):0;
   else limitLot=min(limitLot,max(0,(p.pilot.d-r.d-3.35)*.86))
  }
  let retreat=limitLot<0&&r.speed<.13&&(clock>=r.wait||!!r.give)&&!r.hold;
  if(retreat&&!rearFree(r)){
   if(r.give||r.pilot&&r.contact)requestSpace(r);
   if(r.pilot&&r.contact?.age>.55&&!r.contact.grace&&!r.crossing){
    const car=r.contact.other,arc=car.d-car.course.len;
    const ahead=(r.x-car.x)*car.point.fx+(r.z-car.z)*car.point.fz;
    if(arc> -3&&arc<20&&ahead>.1&&car.speed<.3&&!car.hold&&!car.arc&&!car.rest&&!car.yielding&&rearFree(car)){
     r.crossing={car,stop:car.d-2.95,clear:r.d+4.6,until:clock+8};
     tell('前方車友正在退讓，稍候通過',2)
    }
   }
   retreat=false
  }
  r.backing=retreat;
  r.reverse=retreat?min(-limitLot,r.pilot?p.walk.speed:(r.reverse||0)+2.6*h):0;
  if(retreat)r.speed=0;
  // 只在後車實際騰出空間時延長解困，無法移動的車陣仍保留接手提示。
  if((r.give||p.pilot?.crossing?.car===r)&&r.reverse&&p.pilot.contact){
   const c=p.pilot.contact;
   c.grace=min(4,(c.grace||0)+r.reverse*h*1.4)
  }
  desired=min(desired,max(0,limitLot));
  // 進彎先收油，出彎再加速。跟車和坡度影響油門，煞車時上身往前。
  const drive=r.pilot?r.climbDrive:0;
  const climbing=drive&&desired>.35&&desired>=r.speed-.08;
  // 先套用避讓、轉彎和煞停目標，坡道補油只改變回到目標速度的方式。
  const pull=climbing?drive*(1-smooth(.18,.7,abs(turn))*.55):0;
  const acceleration=r.pilot?(1.84+.22*open+.42*pull)*r.climbGrip:apron?1.84:habit.drive;
  const acc=clamp((desired-r.speed)*2.2,-3.9,acceleration);
  r.speed=max(0,r.speed+acc*h);
  r.slope=slope;r.bump=bump;r.obstacle=obstacle;
  r.rough=apron?0:sector.roughness;
  // 坡前移身，根階前短暫卸載，通過前輪後再回到爬坡姿勢。
  const shift=clamp(2.7*slope+.27*pull+.11*acc-.53*obstacle+.72*bump,-1,1);
  r.weight=approach(r.weight,shift,7,h);
  r.nod=approach(r.nod,clamp(-acc*.18-.48*bump,-.68,1),9,h);
  const steer=changeLine(r,h,side,paddle&&!r.hold&&clock>=r.wait&&!r.yielding);
  r.yaw=approach(r.yaw,clamp(turn+steer*.86,-.64,.64),6,h);
  const pulse=.5+.5*sin(clock*(4.2+.18*r.i)+r.i);
  r.load=clamp(.23+.39*acc+1.48*slope+.08*r.rough+obstacle*(.12+.33*pulse));
  if(drive){
   const ceiling=(1-.2*drive*(1-pull))*r.climbGrip;
   r.load=desired<.15||acc<-.48?0:min(ceiling,max(r.load,.26+.61*pull))
  }
  motor(r,h);
  r.brake=desired<r.speed-.22||r.speed<.25&&!(drive&&desired>.35);
  const lean=lot?clamp(atan2(turn*r.speed*r.speed,1.65*9.81)+steer*.26,-.29,.29):clamp(turn*(.133+.074*r.speed)+steer*.42,-.53,.53);
  r.lean=approach(r.lean,lean*smooth(.17,1.18,r.speed)+(r.stopped?-.094:0),5,h);
  const inner=Math.sign(turn)*smooth(.24,.78,abs(turn))*(1-smooth(2.8,4.7,r.speed));
  const dab=r.speed<1.15&&(!r.yielding||r.speed<.54)?-1:obstacle>.49&&r.speed<2.2?(turn>0?1:-1):inner;
  const aim=r.pedal&&dab<0?0:lot&&r.speed>.85?inner:dab;
  // 先把上一彎的腳收回腳踏。換邊時不讓膝蓋和鞋尖直接跨越車身。
  const swap=r.foot*aim<0;
  r.foot=approach(r.foot,swap?0:aim,swap?17:lot?6:10,h);
  if(abs(r.foot)<.035&&(swap||!aim))r.foot=0;
  const raised=clamp((.47*r.rough+abs(slope)*2.35+.94*obstacle)*(habit?.rise??1)+((!lot&&course.len-r.d<17)?.59:0));
  r.stand=approach(r.stand,raised*smooth(.44,1.73,r.speed)*(1-abs(r.foot))*(1-.61*abs(inner)),7,h);
  const travel=(r.speed-r.reverse)*h;
  r.wheel=(r.wheel+h*(hypot(r.speed,r.lateralSpeed)-r.reverse)/.34)%TAU;
  r.d+=travel;
  if(course.corridor)r.d=min(course.len,r.d);
  else if(course.coastal&&r.d>=course.len)r.d%=course.len;
  if(r.pilot&&!plan.free)r.d=min(course.len,r.d);
  if(r.pilot&&!lot&&r.d>=course.len)r.hold=1.2;
  if(lot&&r.d>=course.len+lotTurn.getLength()){
   r.d=exitMetres+(r.d-course.len-lotTurn.getLength());
   // 只在停車場共用出口換下一圈。保持速度、側距和剩餘里程。
   if(r.itinerary){
    const trip=r.itinerary;
    trip.options.find(o=>o.course===course).load--;
    r.course=chooseRoute(trip.options,habit,trip.draw,course,trip.previous);
    trip.previous=course;
    r.places=trip.plans.get(r.course);trip.lap++
   }
  }
  r.point=routePoint(r.course,r.d);
  r.shove*=exp(-h*2.7);
  const offsetM=r.side+r.shove;
  r.x=r.point.x-r.point.fz*offsetM;r.z=r.point.z+r.point.fx*offsetM
 }
 function motor(r,h){
  const bike=r.bike;
  r.pedal=Math.sign(r.pedal)*max(0,abs(r.pedal)-h*3.7);
  r.cut=max(0,r.cut-h);r.waitGear=max(0,r.waitGear-h);
  const rpm=g=>r.speed*bike.rev/bike.road[g-1];
  if(!r.waitGear){
   const cruise=smooth(8500,12800,bike.rev)*(1-r.load);
   const up=bike.shiftAt*(.56-.114*cruise+.22*r.load+.08*r.obstacle+.09*clamp(-r.slope*4));
   // 用各車齒比估算降檔後轉速。陡坡慢速用一檔，帶速時保留二檔，留出遲滯避免反覆升降。
   const hill=r.pilot&&r.climbing;
   const shiftUp=hill?max(up,bike.rev*.86):up;
   const shiftDown=hill?bike.rev*(r.gear===2 ? .69 : .78):up*.74;
   const dir=r.gear<bike.count&&rpm(r.gear)>shiftUp?1:r.gear>1&&rpm(r.gear-1)<shiftDown?-1:0;
   if(dir){r.pedal=dir;r.gear+=dir;r.cut=dir>0?bike.cut*.001:.074;r.waitGear=.44}
  }
  const blip=r.pedal<0&&r.speed>1?.47*smooth(.48,.91,-r.pedal):0;
  const idle=r.speed<.15&&(r.load<.35||r.stopped>0);
  const opening=blip||(r.cut||idle?0:r.load);
  r.throttle=approach(r.throttle,opening,opening>r.throttle?6:16,h);
  r.rpm=approach(r.rpm,clamp(max(rpm(r.gear)*(1+.24*blip),mix(bike.idle,bike.clutch*(1+.47*r.obstacle),r.throttle)),bike.idle,bike.rev),r.cut?27:10,h)
 }
 // 前後輪與車身分別取圓，在每個物理子步解算，避免低幀率穿車。
 function contact(h){
  p.contactDelay=max(0,p.contactDelay-h);
  if(p.fall||p.backTime)return;
  // Collision must not depend on a presentation rig being attached this frame.
  for(const r of riders){
   if(abs(p.x-r.x)>2.9||abs(p.z-r.z)>2.9||abs(p.height-getHeight(r.x,r.z))>1.65)continue;
   const q=r.point,fx=sin(p.heading),fz=-cos(p.heading);
   let overlap=0,nx=0,nz=0;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const dx=p.x+fx*i*model.l-r.x-q.fx*j*.71,dz=p.z+fz*i*model.l-r.z-q.fz*j*.71;
    const dist=hypot(dx,dz),depth=(i?.34:.47)+(j?.34:.47)-dist;
    if(depth<=overlap)continue;
    overlap=depth;nx=dist>.001?dx/dist:-fx;nz=dist>.001?dz/dist:-fz
   }
   if(r.rest){
    const step=smooth(.16,.76,r.offBike),u=mix(r.x,r.seatU,step),v=mix(r.z,r.seatV,step);
    const along=clamp((u-p.x)*fx+(v-p.z)*fz,-model.l,model.l);
    const x=p.x+fx*along-u,z=p.z+fz*along-v,d=hypot(x,z);
    if(.79-d>overlap){
     overlap=.79-d;nx=d>.001?x/d:-fx;nz=d>.001?z/d:-fz
    }
   }
   if(!overlap)continue;
   const normal=nx*fx+nz*fz,other=nx*q.fx+nz*q.fz,lateral=-nx*q.fz+nz*q.fx;
   const impact=max(0,r.speed*other-p.vx*nx-p.vz*nz);
   // 推開交疊部分，側擦保留切向速度，迎面或追撞則卸掉較多動能。
   const shove=r.rest||r.arc?0:min(max(0,.55-abs(r.shove)),overlap*.46*abs(lateral));
   r.shove-=Math.sign(lateral)*shove;r.x+=q.fz*Math.sign(lateral)*shove;r.z-=q.fx*Math.sign(lateral)*shove;
   p.x+=nx*(overlap-shove*abs(lateral)+.002);p.z+=nz*(overlap-shove*abs(lateral)+.002);
   // 碰後把領航點一併推回實際車位。否則即使已煞停，追線仍會每幀把車推回接觸面。
   const guide=p.pilot;
   if(guide&&(guide.d<exitMetres+12||guide.d>guide.course.len-9)){
    guide.contact??={x:p.x,z:p.z,age:0};
    guide.contact.other=r;
    const a=guide.point,x=p.x-a.x,z=p.z-a.z;
    const along=clamp(x*a.fx+z*a.fz,-1,1);
    guide.d=clamp(guide.d+along,0,guide.course.len+(plan.free?lotTurn.getLength():0));
    const b=guide.point=routePoint(guide.course,guide.d);
    guide.side=(p.z-b.z)*b.fx-(p.x-b.x)*b.fz;
    guide.x=p.x;guide.z=p.z
   }
   if(normal<0)p.v=max(0,p.v+impact*normal*.89);
   if(normal>0&&p.walk.speed){p.walk.blocked=.3;p.walk.speed=0}
   if(other>0)r.speed=max(0,r.speed-impact*other);
   if(impact<.34||p.contactDelay>0)continue;
   p.contactDelay=.42;r.hit=.63;r.brake=true;
   p.kick=max(p.kick,clamp(.16+.082*impact));p.kickYaw+=clamp(impact*.14,0,1.18)*(-nx*fz+nz*fx);
   if(impact>6.9){tipOver('碰撞倒車',nx*fz-nz*fx);return}
   hit('trunk',clamp(.12+.064*impact));p.stun=max(p.stun,min(.34,impact*.044));
   if(!guide?.contact?.age)tell(impact>2.7?'車輛碰撞　減速':'擦碰車輛',.86)
  }
 }
 // 先用包圍盒篩選，再用前輪、車身、後輪三個接觸區求法向衝量。
 function separate(a,b){
  if((a.rest||a.arc)&&(b.rest||b.arc)||abs(a.x-b.x)>2.35||abs(a.z-b.z)>2.35||abs(a.point.y-b.point.y)>1.8)return;
  const A=a.point,B=b.point;
  let nx=0,nz=0,depth=0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const x=a.x-b.x+.71*(i*A.fx-j*B.fx),z=a.z-b.z+.71*(i*A.fz-j*B.fz);
   const d2=x*x+z*z,reach=(i?.34:.47)+(j?.34:.47);
   if(d2>=reach*reach)continue;
   const d=sqrt(d2);
   if(reach-d<=depth)continue;
   depth=reach-d;nx=d>.0001?x/d:-A.fz;nz=d>.0001?z/d:A.fx
  }
  if(depth<=0)return;
  const ma=a.rest||a.arc?0:1/(a.bike.stat[2]+75*a.person[2]),mb=b.rest||b.arc?0:1/(b.bike.stat[2]+75*b.person[2]);
  const va=(A.fx*a.speed-A.fz*a.lateralSpeed)*nx+(A.fz*a.speed+A.fx*a.lateralSpeed)*nz;
  const vb=(B.fx*b.speed-B.fz*b.lateralSpeed)*nx+(B.fz*b.speed+B.fx*b.lateralSpeed)*nz;
  const closing=max(0,vb-va);
  function push(r,sign,share){
   if(!share)return;
   const q=r.point,along=sign*(q.fx*nx+q.fz*nz),side=sign*(q.fx*nz-q.fz*nx);
   const move=(depth+.002)*share,impulse=closing*share*1.09;
   r.d=clamp(r.d+move*along,0,r.course.len+lotTurn.getLength()-.001);
   r.side+=move*side;r.speed=max(0,r.speed+impulse*along);
   r.lateralSpeed=clamp(r.lateralSpeed+impulse*side,-1.8,1.8);
   if(closing>.32){
    r.hit=max(r.hit,clamp(.21+closing*.07,.22,.72));r.brake=true;
    r.lean=clamp(r.lean-side*impulse*.065,-.58,.58);
    r.nod=clamp(r.nod-along*impulse*.09,-.65,.92)
   }
   r.point=routePoint(r.course,r.d);
   r.x=r.point.x-r.point.fz*(r.side+r.shove);r.z=r.point.z+r.point.fx*(r.side+r.shove)
  }
  push(a,1,ma/(ma+mb));push(b,-1,mb/(ma+mb))
 }
 function resolveRiders(){
  // 先排除不可能接觸的遠車。依原順序讀取最新位置，避免漏掉前一對推擠造成的接觸。
  for(let i=0;i<riders.length;i++){
   const a=riders[i];
   for(let j=i+1;j<riders.length;j++){
    const b=riders[j];
    if(abs(a.x-b.x)<=2.35&&abs(a.z-b.z)<=2.35)separate(a,b)
   }
  }
 }
 function move(h){
  if(!riders.length)return;
  clock+=h;
  // 遠車原本每 11 個物理步一起探路。依編號錯開，仍按實際累積時間前進。
  if(h)farPhase=(farPhase+1)%11;
  for(const r of riders){
   if(r.rest){takeBreak(r,h);continue}
   r.lag+=h;
   const near=(r.x-p.x)**2+(r.z-p.z)**2<78**2;
   if(h&&!r.yielding&&(near?r.lag<1/60:r.closeUntil>clock?r.lag<1/30:r.i%11!==farPhase&&r.lag<.085))continue;
   if(!r.arc)seekBreak(r,r.lag);
   if(r.arc)rollToBay(r,r.lag);else advance(r,r.lag);
   r.lag=0
  }
  collisionTime+=h;
  if(collisionTime>=1/60){collisionTime=0;resolveRiders();encounters()}
 }
 // 虛擬車友全程沿用物件池的簡化車，近距離實車模型只供線上真人使用。
 async function prepareRoom(){
  // Keep mesh creation out of the first full snapshot, particularly on mobile.
  let start=performance.now();
  prepareRoomAudio();
  for(const _ of prepareMotorcycles()){
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
  // Mirror pieces may not have been visited in the fitting room.
  for(const [key,index] of [['upper',2],['sleeve',2],['thigh',3],['boot',4],['kickGrip',5],['knee',7],['elbow',8],['tricep',8]]){
   for(const item of kitModels[index])for(const side of [-1,1]){
    gearShape(key,item.id,side);
    if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
   }
  }
  for(const [key,index] of [['chest',2],['armor',6]])for(const item of kitModels[index]){
   gearShape(key,item.id);
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
  while(pool.length<49){
   const rig=makeTrailRider(...colors[pool.length%colors.length]);
   rig.root.visible=false;pool.push(rig);
   if(performance.now()-start>7){await new Promise(requestAnimationFrame);start=performance.now()}
  }
 }
 const remoteView=new T.Frustum(),clipMatrix=new T.Matrix4(),bounds=new T.Sphere(V(),2.35);
 function update(eye=p,actors=riders,high=false){
  const flying=eye!==p,online=actors!==riders&&actors[0]?.remote;
  if(online&&!high){
   const cam=flying?airCam:camera;
   remoteView.setFromProjectionMatrix(clipMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  const mirror=online&&!flying&&mirrorDue(last);
  const poseTime=online?performance.now():0;
  let retired=false,builtBike=false,nextKit,nextBike,nextDistance=10**2,bikeDistance=8**2;
  const view=flying?eye:camera.position;
  for(let i=0;i<max(actors.length,pool.length);i++){
   const r=actors[i],rig=pool[i]??=makeTrailRider(...colors[i%colors.length]);
   if(r)r.range=(r.x-eye.x)**2+(r.z-eye.z)**2;
   if(r?.remote){
    // Share one terrain sample between distance, culling and the animated rig.
    r.floorY=high?undefined:getHeight(r.x,r.z);
    const floorY=high?0:r.floorY+1;
    bounds.center.set(r.x,floorY,r.z);
    if(high)r.range=Infinity;
    else if(flying)r.range+=(eye.y-floorY)**2;
    // Wider retention band and one retirement per frame avoid many GL deletions on ascent.
    const d2=high?Infinity:flying?r.range:min(r.range,(view.x-r.x)**2+(view.z-r.z)**2+(view.y-floorY)**2);
    if(r.closeKit&&(r.kit!==r.closeKit.kit||!retired&&d2>12**2)){
     r.rig?.removeKit();r.closeKit.dispose();r.closeKit=null;retired=true
    }
    if(r.fullBike&&d2>13**2){r.rig?.removeKit();r.fullBike.dispose();r.fullBike=null}
    const close=d2<(r.motor?6.6:5.4)**2;
    if(close&&!r.fullBike&&!builtBike&&models[r.bikeIndex]?.roomBike.ready){
     r.fullBike=nearMotorcycle(r.bikeIndex);builtBike=true
    }else if(!r.fullBike&&d2<bikeDistance&&models[r.bikeIndex]?.roomBike.ready){
     nextBike=r;bikeDistance=d2
    }
    r.motor=close?r.fullBike:null;
    const near=r.kit&&d2<(r.detail?8:6.5)**2;
    if(r.kit&&!r.closeKit?.ready&&d2<10**2){
     // Finish a pending outfit before another one at a similar range.
     const score=d2*(r.closeKit ? .55 : 1);
     if(score<nextDistance){nextKit=r;nextDistance=score}
    }
    r.detail=near&&r.closeKit?.ready?r.closeKit:null
   }
   // 車友離房時後方索引會往前移，保留已經重新指派的模型。
   if(rig.owner?.rig===rig&&rig.owner!==r)rig.owner.rig=null;
   if(!r||!flying&&r.range>=78**2){
    if(r)r.rig=null;
    rig.owner=null;rig.root.visible=false;continue
   }
   rig.owner=r;r.rig=rig;
   // Names, map pins, beacons and audio follow the interpolated position even off screen.
   if(online&&(high||r.range>200**2||(!mirror||r.range>12**2)&&!remoteView.intersectsSphere(bounds))){
    rig.root.visible=false;continue
   }
   rig.root.visible=true;
   // Remote positions, heading, tail lamps and opacity still update at presentation rate.
   const far=online&&r.range>30**2&&!r.motor&&!r.detail;
   const skip=far&&rig.poseOwner===r&&poseTime<rig.poseDue;
   if(!skip){
    rig.poseOwner=r;
    rig.poseDue=far?poseTime+(r.range>60**2?64:40)+(i%5):0
   }
   rig.pose(r,flying?1:1-smooth(57,78,sqrt(r.range)),skip)
  }
  // Build ahead of the 6.5 m switch; finish atomically, even in a mirror.
  if(nextKit){
   const until=performance.now()+(frameRate.fast?.85:handheld?1.25:1.65);
   nextKit.closeKit??=closeRider(nextKit.kit,true);
   nextKit.closeKit.prepare(until)
  }else if(nextBike&&!builtBike&&!retired)nextBike.fullBike=nearMotorcycle(nextBike.bikeIndex)
 }
 return {startRide,prepareRoom,clear,move,update,contact,separate,talkHUD,get speech(){return speech},advance,driver,driverAt,lineup,pool,riders,yieldToHorn,routePoint,readLine,motor}
})();
