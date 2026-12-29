function format(t){
 const ticks=floor(t*100+1e-6);
 return String(floor(ticks/6000)).padStart(2,'0')+':'+pad(floor(ticks/100)%60)+'.'+pad(ticks%100)
}
function finishBest(){
 const target=$('finishBest'),result=record.personal;
 if(!result){target.textContent='正在儲存完騎紀錄…';return}
 const {card,improved,previous,temporary}=result;
 const best=card.best,now=floor(elapsed*100+1e-6);
 const label=record.assisted?'自動駕駛，僅累計完騎次數':
  improved?(previous?'刷新最佳　快了 '+format((previous-now)/100):'首次個人最佳'):
  now===best.time?'追平個人最佳':'比最佳慢 '+format((now-best.time)/100);
 target.innerHTML='<div><strong>'+label+'</strong><span>累計完騎 '+card.count+' 次</span></div>'+
  (best?'<div>個人最佳 <b>'+format(best.time/100)+'</b></div>':'')+
  (temporary?'<small>無法永久儲存，本次紀錄僅保留在此頁。</small>':'');
 if(improved)$('globePrize').querySelector('.orb').outerHTML=globes.globe(runConfig.bike,runConfig.route,runConfig.weather);
 $('globePrize').classList.toggle('newBest',improved)
}
function showFinish(){
 showBox('完騎・'+runConfig.title,
  '<div class="finishChip"><b>'+b.make+' '+b.name+'</b><span>'+runConfig.weatherText+'</span></div>'+
  '<div class="finishTime"><strong>'+format(elapsed)+'</strong><span>'+icon('flag')+kmText(plan)+'</span></div>'+
  '<div class="row">檢查點 '+check+' / '+plan.targets.length+'<span>救援 '+rescues+' 次</span></div>'+
  '<div class="row">最長孤輪 '+record.bestLift.toFixed(1)+' m<span>後翻 '+record.loops+' 次</span></div>'+
  '<div id="finishBest" role="status"></div>'+
  '<button id="globePrize">'+globes.globe(runConfig.bike,runConfig.route,runConfig.weather)+
  '<span><small>'+record.collection+'　·　'+climateNames[runConfig.weather]+'</small>水晶球收藏架'+globes.prize(runConfig)+'</span>'+icon('right')+'</button>'+
  '<div id="rankResult" role="status"></div>'+
  '<div id="finishNav"><button id="finishRanks">'+icon('cup')+'排行榜</button><button id="finishProfile">'+icon('profile')+'個人設定</button><button id="return">'+icon('home')+'回到主畫面</button></div>','開始騎乘',begin);
 $('rankResult').textContent=record.result?.note||'本輪使用過自動駕駛，不列入排名';
 finishBest();$('globePrize').onclick=globes.show;
 $('finishRanks').onclick=standings.show;$('finishProfile').onclick=showProfile;$('return').onclick=garageMode
}
// 短訊息可依當下操作更新。只在文字改變時重畫，不延長顯示時間。
let noticeReader=null,noticeText='';
function paintNotice(text){
 if(!text){notice=0;noticeReader=null;$('toast').hidden=true;return}
 if(text===noticeText&&!$('toast').hidden)return;
 noticeText=text;
 $('toast').textContent=touchRide?touchInstruction(text).replaceAll('[','「').replaceAll(']','」'):text;
 $('toast').hidden=false
}
function tell(message,d=2){
 notice=d;
 noticeReader=typeof message==='function'?message:null;
 paintNotice(noticeReader?noticeReader():message)
}
function showBox(title,body,action,go){
 stopHornDemo();
 if(testTime>=0&&!body.includes('id="bikeReport"'))stopListening()
 $('modal').hidden=false;document.querySelector('#modal .dialog').scrollTop=0;$('heading').textContent=title;$('details').innerHTML=body;$('accept').textContent=action;
 $('accept').onclick=go;$('close').onclick=hideBox
}
function resumeFromPause(countIn){
 if(mode!=='pause')return;
 if(countIn){beginCountdown(true);return}
 mode='ride';soundSet();last=performance.now()
}
function hideBox(){
 const report=reportOpen();
 stopHornDemo();
 if(testTime>=0&&$('soundPanel'))stopListening();
 $('modal').hidden=true;
 if(report)updateAudioMix(true);
 if(mode==='pause')resumeFromPause(plan.lesson&&check<plan.targets.length)
 if(mode==='done')garageMode()
}
// 原視窗留在下層，取消確認時保留輸入、捲動與遊戲狀態。
function confirmAction(title,note,action,cancel='取消'){
 const dialog=$('actionConfirm');
 if(dialog.open)return Promise.resolve(false);
 $('confirmTitle').textContent=title;
 $('confirmNote').textContent=note;
 $('confirmCancel').textContent=cancel;
 $('confirmOK').textContent=action;
 dialog.onkeydown=e=>{e.stopPropagation();if(e.repeat)e.preventDefault()};
 return new Promise(resolve=>{
  const finish=accepted=>{dialog.close();resolve(accepted)};
  $('confirmOK').onclick=()=>finish(true);
  $('confirmCancel').onclick=()=>finish(false);
  dialog.oncancel=e=>{e.preventDefault();finish(false)};
  dialog.showModal()
 })
}
async function confirmHome(){
 if((mode!=='ride'&&mode!=='pause')||$('actionConfirm').open||p.finishShot)return;
 const riding=mode==='ride';
 if(riding)pauseRide();
 const note=publicRoom.active?'你會離開公開房間，其他車友可以繼續騎乘。':
  plan.lesson?'本次教學將結束，之後可以從車庫重新開始。':
  plan.free?'將結束本次自由探索。':'本趟騎乘將結束，未完騎的成績不會上榜。';
 if(await confirmAction('回到主畫面？',note,'結束騎乘')){
  standings.cancel();garageMode()
 }else if(riding)resumeFromPause(plan.lesson)
}
function pauseRide(){
 if(mode==='ride'){closeAtlas();mode='pause';clearKeys();soundSet()}
}
function controls(){
 if(mode!=='ride')return;
 pauseRide();
 showBox('已暫停','<div id="runSummary"><div><b>'+icon('lock')+runConfig.title+'</b><small>'+runConfig.weatherText+'　／　'+b.name+'</small></div><button id="pauseProfile" title="個人設定" aria-label="個人設定">'+icon('profile')+'</button><button id="pauseHome">'+icon('home')+'回到主畫面</button></div><button id="pauseRanks">'+icon('cup')+'排行榜</button><button id="pauseKeys">'+icon('keys')+'操作說明</button>','繼續騎乘',hideBox);
 if(touchRide)tiltSteering.mount();
 $('pauseProfile').onclick=showProfile;
 $('pauseRanks').hidden=!!plan.lesson;$('pauseRanks').onclick=standings.show;$('pauseHome').onclick=confirmHome;$('pauseKeys').onclick=showKeys
}
// 配對章節與路段，不把影片秒數當作騎乘距離。點選一列會在上方剖面標出相同區間。
const cpClips=[["入口塔腳",5,5,"從柏油路穿過停車土坪及白板開口，過塔腳後右轉進 XC。"],
 ["XC 林間單轍",13,18,"沿林緣繞進樹間，穿過裸根和短溝。"],
 ["XC 切坡",73,113,"沿左側覆滿落葉的斜坡繞行，回到竹林岔口。"],
 ["草坡與塔腳",134,157,"沿右側土坎穿出樹蔭，經過塔旁草地再入林。"],
 ["右線 XC-2",200,222,"穿過兩樹夾出的窄徑，先左彎再往右進蕨叢。"],
 ["西稜山腰",272,267,"從樹島旁離開稜線，沿山腰下行，準備取右。"],
 ["萊爾富右岔",312,null,"取右線沿土坎下切，落葉下有短溝，緊接著要繞樹。"],
 ["蕨叢石坡",331,null,"切坡逐漸變窄，過樹再下碎石。"],
 ["坡腳緩彎",343,null,"靠林緣繞過樹幹，坡度逐漸趨緩。"],
 ["谷底迴轉",353,null,"越過零散石塊，向左折返，對正上坡線。"],
 ["萊爾富衝坡",363,360,"從坡腳加速，選擇樹幹兩側的爬坡線。"],
 ["往右岸",383,490,"爬過坡肩，接上蕨叢間的狹窄土路。"],
 ["右岸繞回",428,550,"沿單轍向左繞回，出林到空地再右切。"],
 ["龜兔坡",774,695,"從林間空地右轉，雙轍間有草脊，接近橫根時兩線併回。"],
 ["龜兔上肩",822,758,"過樹幹後向右修正，再回到坡面中線。"],
 ["稜線草徑",854,821,"坡頂轉平，收油準備切入電塔坡。"],
 ["下電塔",885,865,"先走草邊硬土線，出林後開始有零散浮石。"],
 ["塔底空地",943,910,"碎石成片，兩側輪跡交錯。過陡降和緩彎後進入塔底空地。"],
 ["折返竹林",1000,955,"塔底向左繞行，從空地回到林下窄路。"],
 ["竹林休息區",1074,995,"在竹林出口取右，沿起伏的窄徑穿過竹叢。"],
 ["谷地聯絡道",1139,1025,"林下越溝，沿地勢轉向逃生坡。"],
 ["逃生坡下段",1198,1111,"順樹間土徑上行，先往右繞再向左收。"],
 ["逃生坡中段",1224,1130,"沿裸土溝槽爬升，從坡邊繞樹。"],
 ["逃生坡頂",1243,1165,"最後一段陡升，過坡肩進入開闊休息區。"],
 ["奶瓶下坡",1346,1215,"從草徑向右下切，沿樹島旁的單轍繞回。"],
 ["阿華上坡",1444,1305,"谷底回正後遇到鬆土和根階，坡肩收窄，留意兩側樹幹。"],
 ["鬼爪蕨徑",1502,1346,"沿蕨叢窄線入林，左右繞過樹根。"],
 ["鬼爪林下彎",1574,1406,"從落葉彎下切，繞過谷頭再爬回稜線。"],
 ["回稜單轍",1634,1459,"林徑逐漸拉直，兩側轉為高草。"],
 ["大電塔前",1678,1513,"沿樹根和高草穿過林緣，接近電塔時準備右轉。"],
 ["大電塔右轉",1730,1530,"在大電塔右轉出林，沿寬路騎到 ADV 電塔。"],
 ["ADV 電塔",1758,1555,"從塔腳空地再切入密林，下探兒童坡前岔口。"],
 ["兒童坡",1780,1575,"先下切，越過坡底橫徑，取樹島左側直上。過坡肩先向左，再靠右走中間的草徑，從大樹下出林。"],
 ["回停車場",1799,1590,"過樹島後循單轍先右後左，穿過闊葉下的露根和短落差，進入停車土坪。"]];
// 影片章節長短不一，連結指向相應地貌，與遊戲 CP 沒有逐秒對應。
const pongoTimes=[56,60,100,null,268,291,437,453,469,505,516,null,635,1004,1015,null,1175,1300,1427,1444,1490,null,null,1615,1701,1806,1830,1939,2070,2098,null,2152,2185,2191];
const moreFootage={
 1:['6763BRi4cdI',6,'羅傑兩圈'],
 5:['qC-eynA1sfY',242,'謝小胖跟拍'],7:['qC-eynA1sfY',420,'早期下坡'],
 14:['qC-eynA1sfY',917,'謝小胖跟拍'],17:['Eu36-luZzT8',1220,'Pongo 出林'],
 18:['qC-eynA1sfY',1126,'謝小胖跟拍'],26:['0ai-imN9_rU',13,'阿華坡側拍'],
 31:['qC-eynA1sfY',2015,'謝小胖跟拍'],32:['qC-eynA1sfY',2067,'謝小胖跟拍'],
 34:['qC-eynA1sfY',2093,'謝小胖回停車場']
};
function paceLine(sector){
 return '<div class="filmPace"><b>'+sector.name+'</b><span>模擬 '+trailPace(sector,bikes[selected],wx)+'</span></div>'
}
function branchGuide(video){
 const families=[
  [[1,7],'竹林坡與林側線','進竹林後兩轍分開，短根橫過輪跡。外線貼著落葉坡。','XIJze8Rg6Sc',13],
  [[2],'東側溪谷','淺溝接圓石，兩側石群交錯，出溪床時有根階。','ML158Ee4SZs',2050],
  [[3,22],'鬼爪陡坡與東支','低處是深槽，旁邊有裸根。往坡肩繞樹，再接林下彎。','bxRl9y3nJZk',7],
  [[6,8],'萊爾富與龜兔側線','萊爾富兩樹間有土坎，龜兔右溝混合圓石和橫根。','POFVnHra2No',12],
  [[5,19,20,24],'西稜與山腰','稜線硬土轉入坡肩碎石，西稜外線低處有泥轍與積水。','CdHAyd5zOl4',109],
  [[16,17,18],'入口、西側與塔腳','林間窄線穿過樹島，外側急彎與浮石交錯。','VJ8LlQcz7tg',609],
  [[21,23],'南溝與東塔','谷底積水後接陡面，東塔草徑轉入碎石下坡。','ML158Ee4SZs',1860],
  [[25,26,27,28,29,30],'奶瓶與兒童坡岔線','兩側繞樹線穿過短土坎，坡底橫徑與坡頂草徑的速度不同。','Eu36-luZzT8',2185]
 ];
 const groups=families.map(([ids,title,note,film,t])=>{
  const roads=ids.map(id=>{
   const track=tracks[id];
   let prev=track.from;
   const list=trailBands[id].map(([end])=>{
    const zone=sectionAt((prev+end)/2);prev=end;
    return paceLine(zone)
   }).join('');
   return '<div class="filmText">'+roadNames[id]+' · '+round(track.to-track.from)+' m</div>'+list
  }).join('');
  return '<section class="filmLine"><b>'+title+'</b><div class="filmText">'+note+'</div><div class="filmLinks">'+
   video(film+'&t='+t+'s','對照影像 '+floor(t/60)+':'+pad(t%60))+'</div>'+roads+'</section>'
 }).join('');
 return '<details id="branchGuide"><summary>支線路況</summary><p>依道路里程列出地表變化。影像含相似地形比對，部分外線的位置與障礙為遊戲重建。速度和檔位為目前車款與天氣下的推估。</p>'+groups+'</details>'
}
function filmGuide(route,video){
 const main=route===trails[0],latest='pQAQDQ-rf7c';
 const race='GLw9U5cx7ZQ',wet='wVlt8ubs0NI',slope='POFVnHra2No';
 const clips=[
 ['右線 XC-1','過塔腳後轉入林蔭，沿西側土徑接上竹林岔口。',[wet,5],[race,11],[race,129]],
 ['萊爾富下坡','下坡岔口走右線，沿側坡收窄，過石塊後進入谷地。',[race,270],[race,317]],
 ['萊爾富上坡','坡腳先留助跑空間，裸土坡面分成兩線，中間隔著樹幹。',[race,329],[wet,360],[slope,2]],
 ['右岸、龜兔坡','窄徑繞回坡腳再右轉，碎石和沖溝集中在爬坡線。',[race,382],[wet,550],[race,523],[wet,695]],
 ['溫室旁草徑','沿右側棚架和圍網騎行，草徑緩向左彎，轉入林蔭。',['gIA_7LTR13M',661]],
 ['電塔下坡','從硬土線下切碎石寬坡，經過塔底空地再折回龜兔坡下方。',[race,598],[wet,865],[race,723],[wet,955]],
 ['竹林坡休息區','穿過相向的竹叢，右彎出空地，再接林下小徑。',[race,767],[wet,995],[wet,1025]],
 ['逃生坡','順著落葉坡穿過疏林，從谷地切回稜線。選擇捷徑時，騎乘方向與比賽相反。',[race,900],[wet,1165]],
 ['奶瓶、阿華坡','下坡到蕨叢間的分岔，繞過樹島後合流，再沿石坡往上。',[race,945],[wet,1215],[race,1033],[wet,1305]],
 ['鬼爪 XC','穿過落葉和蕨叢，出林後回到大電塔右轉。',[race,1073],[wet,1346],[race,1183],[race,1266]],
 ['ADV 電塔、兒童坡','下切後過橫徑，從樹間爬坡。坡頂左彎後循單轍出林。',[wet,1530],[race,1289],[race,1308],[wet,1575]],
 ['竹林坡支線','竹叢旁兩線分開，外線繞樹後回到同一坡頂。',['XIJze8Rg6Sc',3]],
 ['龜兔坡右溝','取右側窄線，沿圓石和樹根之間的溝槽向上。',['wf3nVS6IA1w',182],[wet,714]],
 ['東側溪谷與回程','由淺溝進入交錯圓石，經根階上岸後接東側迴圈。',['ML158Ee4SZs',2050,'上班止癢'],['bacRC9WvbVg',6,'放蕩不羈']],
 ['鬼爪陡坡','從溪溝上切，繞樹後接鬼爪 XC 末段，再向大電塔前進。',['bxRl9y3nJZk',7,'鬼爪溪地貌'],[race,1073]],
 ['入口與西稜','入口右轉進 XC，西稜分岔時切往逃生坡。',[race,11],['QnjyXV2nUPo',250]],
 ['左側谷地林徑','下坡後沿林間小徑接竹林休息區，從谷底進東側溪谷。',[wet,295],[wet,995]],
 ['東側迴圈','保線路往東繞行，過泥轍後接兒童坡。',['ML158Ee4SZs',1860,'林下窄徑']],
 ['右線 XC-2','沿稜線穿過窄林，遇到外側支線時留在稜線上。',[race,160],['QnjyXV2nUPo',250]],
 ['西稜山腰彎','從西稜切向東南側山腰，提前減速，準備進下坡岔口。',[race,252]],
 ['稜線保線路','從坡頂經過高草和電塔，沿稜線往北。']
 ];
 const routes=[
 cpClips.map((q,i)=>[i,i,i+1]),
 [[0,0,2],[18,2,4],[19,4,5],[1,5,8],[2,8,10],[12,10,13],[4,13,14],[20,14,16],[17,16,19]],
 [[11,0,4],[18,4,6],[19,6,7],[16,7,11],[13,11,17]],
 [[15,0,3],[7,3,6],[14,6,10],[17,10,13]]
 ];
 const stamp=t=>floor(t/60)+':'+pad(t%60);
 const rowList=routes[trails.indexOf(route)];
 const mainFilms=cpClips.map(([name,t,v,note])=>[name,note,[latest,t],...(v===null?[]:[[wet,v]])]);
 let content=rowList.map(([i,a,b],n)=>{
  const [title,note,...refs]=(main?mainFilms:clips)[i],from=a?route.targets[a-1].metres:0,to=route.targets[b-1].metres;
  let pace='';
  if(main){
   const sector=xcSections[i+1];
   pace=paceLine(sector);
   if(pongoTimes[i]!=null)refs.push(['Eu36-luZzT8',pongoTimes[i],'Pongo']);
   if(moreFootage[i+1])refs.push(moreFootage[i+1])
  }else{
   // 挑出該段不同的地表，依實際通過順序排列，反騎時也使用同一組路況。
   const zones=new Set();
   for(const q of route.nodes)if(q.metres>from+.01&&q.metres<to-.01)zones.add(sectionAt(q.s));
   pace=Array.from(zones,paceLine).join('')
  }
  const links=refs.map(([id,t,author])=>video(id+'&t='+t+'s',(author||(id===latest||id===race||id==='wf3nVS6IA1w'?'謝小胖':'羅傑'))+' '+stamp(t))).join('');
  return '<section class="filmLine"><button type="button" aria-pressed="'+(!n)+'" data-from="'+from+'" data-to="'+to+'"><span>'+(a?'CP '+pad(a):'起點')+' – CP '+pad(b)+'</span><b>'+title+'</b><span>'+round(to-from)+' m</span></button>'+pace+'<div class="filmText">'+note+'</div>'+(links?'<div class="filmLinks">'+links+'</div>':'')+'</section>'
 }).join('');
 return '<details open id="filmGuide"><summary>路段與影片對照</summary><p>'+(main?'依謝小胖的新手組右線分段，對照 Pongo 領騎和羅傑濕滑版。速度與檔位按所選車款、天氣和輕油門估算，實際換檔還受坡度及負載影響。':'')+'點時間可在 YouTube 查看附近地標。時間僅供定位，並非實測過點時間。彎向、半徑和高程皆依遊戲路線計算。</p>'+content+'</details>'
}
// 分段路書。從實際計時線取出當前區間，不對路線和物理狀態做任何寫入。
// 以當前計時線取樣坡底、坡肩和出口。實拍時間標記供人工查閱，不用秒數換算距離。
const childFilmPoints=[
 [114,'進入下切',1781,1575],
 [115,'坡底橫徑',1784,1577],
 [115.5,'穿樹直上',1786,1580],
 [116,'坡肩左彎',1788,1583],
 [117,'中線入草徑',1792,1585],
 [118,'大樹下出林',1799,1590]
];
function childReview(video){
 const time=(id,secs,author)=>video(id+'&t='+secs+'s',author+' '+floor(secs/60)+':'+pad(secs%60));
 return '<div class="slopeLinks">'+childFilmPoints.map(([key,label,a,b])=>
  '<div><span>'+label+'</span>'+time('pQAQDQ-rf7c',a,'謝小胖')+time('wVlt8ubs0NI',b,'羅傑')+'</div>').join('')+'</div>'
}
function childSectionProfile(g){
 const a=marks[114],b=marks[118],lo=241,hi=251;
 const x=s=>62+746*(s-a)/(b-a),y=h=>226-165*(h+247-lo)/(hi-lo);
 const q=at(marks[115]),crest=at(marks[116]),down=at(a).y-q.y,up=crest.y-q.y;
 g.clearRect(0,0,840,292);g.fillStyle='#0f2221';g.fillRect(0,0,840,292);
 g.textAlign='left';g.font='bold 23px Microsoft JhengHei';g.fillStyle='#d1ebe5';
 g.fillText('兒童坡　CP 32 → CP 33',26,35);g.textAlign='right';g.fillStyle='#ffbf83';
 g.fillText('下切 '+down.toFixed(1)+' m　直上爬升 '+up.toFixed(1)+' m',810,35);
 g.font='bold 21px Consolas';
 for(let h=242;h<=250;h+=2){
  const Y=y(h-247);g.fillStyle='#294541';g.fillRect(62,Y,746,2);
  g.fillStyle='#a8c4bc';g.fillText(h,53,Y+7)
 }
 const path=new Path2D();path.moveTo(62,y(at(a).y));
 for(let s=a;s<=b;s+=.36)path.lineTo(x(s),y(at(s).y));
 path.lineTo(x(b),y(at(b).y));g.strokeStyle='#70edd0';g.lineWidth=5;g.stroke(path);
 path.lineTo(808,229);path.lineTo(62,229);path.closePath();
 const fill=g.createLinearGradient(0,64,0,229);fill.addColorStop(0,'#4ee8b552');fill.addColorStop(1,'#46c1930b');g.fillStyle=fill;g.fill(path);
 g.font='bold 21px Microsoft JhengHei';g.setLineDash([5,6]);
 for(const [m,label] of [[114,'進坡'],[115,'橫徑'],[116,'坡頂'],[117,'分線'],[118,'出林']]){
  const s=marks[m],X=x(s),Y=y(at(s).y);
  g.textAlign=m===114?'left':m===118?'right':'center';g.fillStyle='#d9ede6';g.fillText(label+' '+round(s-a)+' m',X,267);
  g.beginPath();g.moveTo(X,Y);g.lineTo(X,235);g.lineWidth=2;g.strokeStyle='#bcdad1a3';g.stroke();
  g.beginPath();g.arc(X,Y,6.8,0,TAU);g.fillStyle=m===115||m===116?'#ffb86b':'#d2fff0';g.fill()
 }
 g.setLineDash([]);g.textAlign='left'
}
function routeDetail(route){
 const cv=$('sectionPlan'),ctx=cv.getContext('2d'),status=$('sectionReadout');
 let section=[],junctions=[],u,v,k,focus=null,from=0,to=0,title='',bendList=[],baseMap=document.createElement('canvas');
 baseMap.width=430;baseMap.height=182;
 let kids=false;
 const sx=q=>430+k*(kids?q.x-u:q.z-v),sy=q=>182+k*(kids?q.z-v:u-q.x);
 const show=()=>{
  const g=ctx;
  g.drawImage(baseMap,0,0,860,364);g.lineJoin=g.lineCap='round';
  function line(path,colour,w){
   g.beginPath();for(let i=0;i<path.length;i++){let q=path[i];if(i)g.lineTo(sx(q),sy(q));else g.moveTo(sx(q),sy(q))}
   g.lineWidth=w;g.strokeStyle=colour;g.stroke()
  }
  for(let r of tracks)line(r.list,kids?'#abbcb1b3':'#829b934c',kids?5:4);
  if(kids){line(tracks[26].list,'#2e2218',11);line(tracks[26].list,'#ffb565',6)}
  line(section,'#0e241d',12);line(section,'#6aefc9',6);
  let spacing=max(9,106/k);
  for(let j=1,after=from+.54*spacing;j<section.length-1;j++){
   let q=section[j];if(q.metres<after||q.metres>to-19/k)continue;after+=spacing;
   g.save();g.translate(sx(q),sy(q));g.rotate(kids?atan2(q.fz,q.fx):atan2(-q.fx,q.fz));g.beginPath();g.moveTo(-6,-6);g.lineTo(2,0);g.lineTo(-6,6);g.lineWidth=5;g.strokeStyle='#063f36';g.stroke();g.restore()
  }
  const dot=(q,r,fill,stroke)=>{g.beginPath();g.arc(sx(q),sy(q),r,0,TAU);g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=3;g.stroke()};
  for(const q of route.targets)if(q.metres>from+1&&q.metres<to-1)dot(q,6,'#fff','#173834');
  for(let q of junctions){
   g.save();g.translate(sx(q),sy(q));g.rotate(PI*.25);
   g.fillStyle='#ffd875';g.strokeStyle='#3a2f24';g.lineWidth=3;g.fillRect(-11,-11,22,22);g.strokeRect(-11,-11,22,22);g.restore()
  }
  if(kids){
   g.font='bold 22px Microsoft JhengHei';g.textAlign='center';
   for(let [s,txt,dX,dY,col] of [[marks[115],'坡底橫徑',12,84,'#e4f6ea'],[span(26,.55),'右繞',0,-50,'#ffbf80'],[marks[116],'直上',-6,75,'#73ffdc'],[marks[117],'坡頂分線',-26,43,'#e4f6ea'],[marks[118]-10,'單轍',60,-61,'#e4f6ea']]){
    const p=at(s),X=sx(p),Y=sy(p);
    g.strokeStyle=col;g.lineWidth=1.8;g.beginPath();g.moveTo(X,Y);g.lineTo(X+dX,Y+dY);g.stroke();
    const w=g.measureText(txt).width+22;g.fillStyle='#0b211fed';g.fillRect(X+dX-w/2,Y+dY-17,w,35);g.fillStyle=col;g.fillText(txt,X+dX,Y+dY+8)
   }
   g.textAlign='left'
  }
  dot(section[0],10,'#65eccb','#102322');dot(section.at(-1),10,'#ff995b','#102322');
  g.fillStyle='#0a1f20e0';g.fillRect(10,10,75,35);g.fillRect(684,307,166,47);
  g.font='bold 21px Microsoft JhengHei';g.fillStyle='#edfff8';g.fillText(kids?'↑ 北':'← 北',19,35);
  const step=[500,250,200,100,50,25,10,5,2,1].find(n=>n*k<140)||1;
  g.textAlign='center';g.fillRect(767-step*k*.5,343,step*k,3);g.fillText(step+' m',767,337);g.textAlign='left';
  if(focus){
   dot(focus.q,14,'#f5fff333','#fff');
   status.textContent=title+'　'+(focus.q.metres/1000).toFixed(2)+' km　半徑 '+focus.r.toFixed(1)+' m　海拔 '+round(247+focus.q.y)+' m'
  }else{
   let change=round(section.at(-1).y-section[0].y);
   status.textContent=title+'　'+round(to-from)+' m　淨高差 '+(change>0?'+':'')+change+' m'
  }
 };
 cv.onclick=e=>{
  const box=gameRect(cv),x=(gameX(e)-box.left)*860/box.width,y=(gameY(e)-box.top)*364/box.height;
  let best=57;focus=null;
  for(let b of bendList){
   let d=hypot(sx(b.q)-x,sy(b.q)-y);if(d<best){best=d;focus=b}
  }
  show()
 };
 return (a,b,name)=>{
  title=name;from=a;to=b;focus=null;kids=route===trails[0]&&abs(a-route.targets[31].metres)<.1;
  cv.setAttribute('aria-label',kids?'兒童坡局部路線，北方朝上。綠色直上，橙色右繞。':'目前路段地形圖，北方朝左。點彎道可查看半徑與海拔。');
  const cp=m=>route.targets.find(q=>abs(q.metres-m)<.01)||route.nodes[0];
  section=[cp(a),...route.nodes.filter(q=>q.metres>a+.01&&q.metres<b-.01),cp(b)];
  const forks=[];
  for(let r of tracks.slice(1))for(let p of [r.list[0],r.list.at(-1)]){
   let hit=section.find(q=>hypot(p.x-q.x,p.z-q.z)<.84);
   if(hit&&!forks.some(q=>hypot(p.x-q.x,p.z-q.z)<2.4))forks.push(hit)
  }
  // 兒童坡岔口使用路網共用的接點，避開路線取樣間距造成的一公尺落差。
  junctions=kids?[marks[114],kidsJoin(27,false),marks[115],marks[116],marks[117],kidsJoin(30,true)].map(s=>({...at(s),metres:from+(s-marks[114])})):forks.sort((a,b)=>a.metres-b.metres);
  let xx=section.map(q=>q.x),zz=section.map(q=>q.z),xmin=min(...xx),xmax=max(...xx),zmin=min(...zz),zmax=max(...zz);
  u=(xmin+xmax)*.5;v=(zmin+zmax)*.5;k=kids?min(8.8,738/(xmax-xmin),232/(zmax-zmin)):min(8,736/max(1,zmax-zmin),262/max(1,xmax-xmin));
  bendList=[];
  for(let b of bendData){
   if(b.x<xmin-3||b.x>xmax+3||b.z<zmin-3||b.z>zmax+3)continue;
   let best=2,near;
   for(let q of section)if(roadID(q.s)===b.id){const d=hypot(q.x-b.x,q.z-b.z);if(d<best){near=q;best=d}}
   if(near)bendList.push({q:near,r:b.r})
  }
  // 按路線方向累加同向彎角，略去零碎的車轍偏移。半徑來自路線圓弧。
  let turn=0,dirs=[],last=0;
  function flush(){if(abs(turn)>.32)dirs.push(turn<0?'左':'右');turn=0}
  for(let j=1;j<section.length;j++){
   let q=section[j],d=delta(q.heading-section[j-1].heading);
   if(abs(d)<.00003)continue;
   if(turn*d<-.000001||q.metres-last>12)flush();
   turn+=d;last=q.metres
  }
  flush();
  const rs=bendList.map(q=>q.r),ys=section.map(q=>round(247+q.y));
  const range=(v,n)=>{const a=min(...v).toFixed(n),b=max(...v).toFixed(n);return a===b?a:a+'–'+b};
  $('sectionStats').innerHTML='<b>彎序</b> '+(dirs.join(' → ')||'近直線')+(kids?'<br>':'')+
   (rs.length?(kids?'':'　')+'<b>半徑</b> '+range(rs,1)+' m':'')+'　<b>海拔</b> '+range(ys,0)+' m'+
   (junctions.length?'<br><span>◆</span> 岔口距段首 '+junctions.map(q=>round(q.metres-from)).join('、')+' m':'');
  const g=baseMap.getContext('2d'),raster=g.createImageData(430,182),D=raster.data;
  for(let j=0,l=0;j<182;j++)for(let i=0;i<430;i++){
   const x=u+(kids?i*2-430:182-j*2)/k,z=v+(kids?j*2-182:i*2-430)/k;
   const y=(kids?mix(terrainDatum(x,z),kidsGrade(x),smooth(43,51,x)*(1-smooth(95,111,x))*(1-smooth(7,16,abs(z-53)))):terrainDatum(x,z))+247;
   let light=clamp((y-163)*.009+.065*(terrainDatum(x-7,z+6)+247-y),0,1.04);
   if(y%(kids?2:10)<(kids?.14:min(1.4,.58/k)))light+=.17;
   D[l++]=9+24*light;D[l++]=27+47*light;D[l++]=29+35*light;D[l++]=255
  }
  g.putImageData(raster,0,0);show()
 }
}
function info(){
 if(plan.lesson)return openLesson();
 const route=plan.free?trails[0]:plan,data=route.nodes,ys=data.map(q=>q.y+247);
 let climb=0,high=max(...ys),low=min(...ys);
 for(let i=1;i<data.length;i++)climb+=max(0,ys[i]-ys[i-1]);
 const link=(href,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+title+' ↗</a>';
 const video=(id,name)=>link('https://www.youtube.com/watch?v='+id,name);
 let soundRows=bikes.map(s=>'<div class="specLine"><b>'+s.name+'</b><small>設定 '+s.idle+' rpm · '+(s.idle/cadence(s)).toFixed(1)+' 次／秒</small><span>暖車參考 '+voiceFor(s).labels[2]+'　'+voiceFor(s).labels[3]+'</span><div class="testLinks">'+soundLinks(s)+'</div></div>').join('');
 showBox('光華坑・路線情報',
 '<div id="fieldNotes"><div class="routeOverview"><strong>'+route.short+'　'+kmText(route)+'</strong>'+(route===trails[0]?'<button type="button" id="kidsJump">兒童坡　↗</button>':'')+'<canvas id="profile" width="840" height="292"></canvas>'+
 '<div class="elevRow"><span>全程最低 <b>'+round(low)+' m</b></span><span>最高 <b>'+round(high)+' m</b></span><span>爬升約 <b>'+round(climb)+' m</b></span></div>'+
 '<p>'+route.note+(plan.free?' 自由探索時顯示主線剖面。':'')+'</p>'+
 '<p class="paceKey">'+bikes[selected].name+' · '+wx.name+'　速度與檔位為遊戲推估，影片供比對地形。</p>'+
 '<div class="cpBar"><button type="button" id="cpPrev" aria-label="上一段">‹</button><select aria-label="選擇檢查點區間" id="cpPicker"></select><button type="button" id="cpNext" aria-label="下一段">›</button></div></div><div class="routeSections">'+
 '<div id="sectionReadout" aria-live="polite"></div><canvas width="860" height="364" id="sectionPlan" aria-label="目前路段的地形圖，北方朝左。點選彎道查看遊戲半徑和海拔。"></canvas><div id="sectionStats"></div><div class="guideKey"><i></i>進入<i></i>離開　點彎道看半徑與海拔</div><div id="clipNow"></div>'+
 branchGuide(video)+filmGuide(route,video)+
 '<details><summary>表速與檔位怎麼估算？</summary>'+
 '<p>宏太的 G 310 GS 在林間窄徑減速時，表速約 12 → 9 → 7 km/h，檔位欄可辨為一檔。草徑上另可見約 17 km/h。這些片段用來比對相似地形，無法精確定位到每個 CP。</p>'+
 '<div class="refrow">'+video('lhTdqe_3Tx8&t=165s','緩彎 2:45')+video('lhTdqe_3Tx8&t=514s','窄徑 8:34')+video('lhTdqe_3Tx8&t=1030s','草徑 17:10')+video('I3_EyQOQFXU&t=286s','林下慢行 4:46')+'</div>'+
 '<p>遊戲用分段路況和天氣估算移動速度，再依各車齒比換算輕油門檔位。全油門、爬坡或煞車時，實際檔位可能不同。</p></details>'+
 '<details><summary>羅傑 Roger　／　光華坑騎乘實錄</summary>'+
 '<p>沿 XC 看蕨叢和切坡，進入竹林後留意繞樹岔路。萊爾富坡的寬線較平順，窄線有沖溝。龜兔坡兩側的樹根高度不同，進坡前先選線。</p>'+
 '<div class="refrow">'+link('https://www.youtube.com/@xcllro/videos','羅傑 Roger')+video('6763BRi4cdI&t=1184s','第一圈塔腳 · 19:44')+video('6763BRi4cdI&t=2440s','第二圈塔腳 · 40:40')+video('QnjyXV2nUPo&t=250s','XC 切坡 · 4:10')+video('XIJze8Rg6Sc&t=3s','竹林坡 · 0:03')+video('POFVnHra2No&t=2s','萊爾富坡 · 0:02')+video('wVlt8ubs0NI&t=714s','龜兔坡 · 11:54')+'</div></details>'+
 '<details><summary>林間路況與騎乘影像</summary>'+
 '<p>龜兔坡散布圓石，兩側抓地力不同。越過坡頂後，草徑沿著右側棚架前進，再鑽進蕨叢。進入林蔭前先看清下一個彎。</p>'+
 '<p>看地面連續的土色輪跡。林下兩側常有蕨叢，轉到草徑時高草靠近車把，中央仍可辨認細窄的通行線。</p>'+
 '<div class="refrow">'+video('pQAQDQ-rf7c&t=75s','謝小胖 · XC 單轍 1:15')+video('VJ8LlQcz7tg&t=619s','往竹林坡 · 林下裸土 10:19')+video('gIA_7LTR13M&t=933s','羅傑 · 落葉坡 15:33')+video('lhTdqe_3Tx8&t=1034s','宏太 · 草間彎道 17:14')+'</div>'+
 '<div class="refrow">'+video('gIA_7LTR13M&t=661s','羅傑 · 溫室草徑 11:01')+video('m2SO0B3mRWA&t=30s','羅傑 · 衝坡取線 0:30')+video('wf3nVS6IA1w&t=182s','謝小胖 · 龜兔坡圓石 3:02')+video('wf3nVS6IA1w&t=255s','蕨叢小徑 4:15')+video('SkP7-Q5wqec&t=200s','楓樹坡裸根 3:20')+'</div></details>'+
 '<details><summary>地圖與影像依據</summary><p>依越野機車騎乘圖與影片校對路段。OpenStreetMap 的公開 GPX 包含未標明車種的軌跡，只用來核對林道平面位置。下萊爾富依謝小胖的更新路線取右。</p>'+
 '<div class="refrow">'+link('https://zh.wikiloc.com/yue-ye-mo-tuo-che-hangxian/guang-hua-keng-yi-ri-you-84799142','光華坑一日遊')+link('https://zh.wikiloc.com/yue-ye-mo-tuo-che-hangxian/xishihu-136024392','Xishihu')+link('https://www.openstreetmap.org/#map=16/25.0279/121.3597&layers=G','OSM 公開軌跡')+'</div>'+
 '<p>高程取自內政部 2024 年桃園市 20 公尺網格。細部切坡、路寬、樹木、障礙與車轍為模擬。公開步道與健行紀錄不能證明機車通行權，請勿用遊戲導航。</p>'+
 '<div class="refrow">'+link('https://data.gov.tw/dataset/169807','內政部 DTM')+link('https://data.gov.tw/license','政府資料開放授權條款 1.0')+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors · ODbL 1.0')+'</div>'+
 '<p>公開單車路線約 5 公里，海拔 174–255 公尺，與本遊戲的計時線不同。健行軌跡只用來比對稜線與谷地。</p>'+
 '<div class="refrow">'+link('https://www.trailforks.com/trails/view-269712/','Trailforks')+link('https://hiking.biji.co/index.php?act=gpx_detail&id=2933837&q=trail','健行筆記')+link('https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=352','停車點街景')+link('https://www.supermoto8.com/articles/7067','現地照片')+
 video('ilxFIggY-to&t=72s','MTB101 林下小徑')+video('lhTdqe_3Tx8&t=1028s','宏太 草徑')+video('OjZ9vn9CRQU&t=1654s','RideHolics 側坡')+'</div></details>'+
 '<details id="vehicleRefs"><summary>'+bikes.length+' 款車的聲浪與實車參考</summary><p>車庫預設播放所選車款的怠速聲。按「聽聲浪」從補油開始，播完或停止後回到怠速。全車畫面可拖曳到左側看打檔桿。「看避震」與「看燈號」會保留目前的角度與縮放，依序播放一次後自動停止。按 V 可隨時切換全車和座艙。座艙可查看各車的方向燈開關和儀表箭頭。操作聲為合成音，「規格與曲線」內有逐車說明及影片。按「聽喇叭」可試聽目前車款。四個預覽鍵都可按 ▶ 播放，再按同一鍵的 ■ 或 Esc 停止。「規格與曲線」可分段試聽，試聽途中按左右鍵可切換車款比較同一段。下列為暖車轉速及理論點火節拍。聲浪由扭力曲線與引擎構造即時合成，未量測原片頻譜。部分影片年式或排氣管不同，供對照使用。</p>'+
 soundRows+'<div class="refrow">'+link('https://www.ktm.com/en-us/models/1001532742/2024-ktm-390-adventuresw/technical-specifications.html','KTM 390 Adventure SW · 2024')+link('https://yamahamotorsports.com/models/25-yz125/specs','Yamaha YZ125 原廠規格')+link('https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858bc16f','哈特佛 VR150 前輪規格')+link('https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-130','KTM 怠速資料')+link('https://www.akrapovic.com/en/moto/product/21335?brandId=44&modelId=982&yearId=5777','GS 原廠排氣試聽')+link('https://www.motorcycleparts-hornig.com/BMW-R-1250-GS/Maintenance-interval-service','BMW 保養規格')+link('https://www.bike-urious.com/first-ride-review-2020-kawasaki-klx230/','KLX 起步轉速')+'</div></details></div></div>',
 '回到主畫面',hideBox);
 const sections=$('fieldNotes').querySelector('.routeSections');
 bindTurnedScroll(sections);
 bindTurnedScroll($('fieldNotes').querySelector('.routeOverview'),e=>!e.target.closest('select'));
 const detail=routeDetail(route);
 let c=$('profile').getContext('2d');
 const chart=(a,b,caption='')=>{
 detail(a,b,caption);
 if(route===trails[0]&&abs(a-route.targets[31].metres)<.1)return childSectionProfile(c);
 c.clearRect(0,0,840,292);
 const x=m=>63+747*m/route.len,y=h=>221-176*(h-low)/max(high-low,1);
 c.fillStyle='#0f2221';c.fillRect(0,0,840,292);c.font='bold 21px Consolas';
 c.fillStyle='#b4cfca';c.textAlign='right';
 for(let i=0;i<5;i++){
  let h=mix(low,high,i/4),v=y(h);c.fillText(round(h),53,v+7);c.fillStyle='#2d4841';c.fillRect(63,v,747,2);c.fillStyle='#b4cfca'
 }
 const grad=c.createLinearGradient(0,42,0,230);grad.addColorStop(0,'#38c59899');grad.addColorStop(1,'#38c59808');
 c.beginPath();data.forEach((q,i)=>c.lineTo(x(q.metres),y(ys[i])));c.lineWidth=4;c.strokeStyle='#71e9c2';c.stroke();c.lineTo(810,227);c.lineTo(63,227);c.closePath();c.fillStyle=grad;c.fill();
 c.fillStyle='#ffce99';c.textAlign='right';c.font='bold 20px Microsoft JhengHei';c.fillText(caption,810,23);c.font='bold 21px Consolas';c.fillStyle='#62ffe521';c.fillRect(x(a),15,x(b)-x(a),213);
 c.strokeStyle='#ffba75';c.lineWidth=6;c.beginPath();
 for(let q of data)if(q.metres>=a&&q.metres<=b)c.lineTo(x(q.metres),y(q.y+247));
 c.stroke();
 for(let q of route.targets){c.beginPath();c.arc(x(q.metres),y(q.y+247),5.8,0,TAU);c.fillStyle='#ff844c';c.fill()}
 c.textAlign='center';c.fillStyle='#dcece4';c.fillText('0 m',69,268);
 for(let m=1000;m<route.len-350;m+=1000)c.fillText((m/1000)+' km',x(m),268);
 c.textAlign='right';c.fillText(kmText(route),810,268)
 };
 const bands=[...$('filmGuide').querySelectorAll('button')];
 const picker=$('cpPicker'),prev=$('cpPrev'),next=$('cpNext');
 picker.innerHTML=bands.map((item,i)=>'<option value="'+i+'">'+item.firstElementChild.textContent+'　'+item.querySelector('b').textContent+'</option>').join('');
 const choose=(i,scroll=false)=>{
  const item=bands[i];if(!item)return;
  picker.selectedIndex=i;prev.disabled=!i;next.disabled=i===bands.length-1;
  $('clipNow').innerHTML=Array.from(item.parentNode.children).slice(1).map(c=>c.outerHTML).join('');
  for(let q of bands)q.setAttribute('aria-pressed',q===item?'true':'false');
  const kids=route===trails[0]&&i===32;
  if(kids){
   $('clipNow').insertAdjacentHTML('beforeend',childReview(video))
  }
  if($('kidsJump'))$('kidsJump').textContent=kids?'回全程　↖':'兒童坡　↗';
  chart(Number(item.dataset.from),Number(item.dataset.to),item.querySelector('b').textContent);
  sections.scrollTop=0;
  if(scroll&&gameRect($('profile')).top<gameRect(document.querySelector('#modal .dialog')).top)document.querySelector('#modal .dialog').scrollTo({top:0,behavior:'smooth'})
 };
 bands.forEach((item,i)=>item.onclick=()=>choose(i,true));
 if($('kidsJump'))$('kidsJump').onclick=()=>choose(picker.selectedIndex===32?0:32);
 picker.onchange=()=>choose(picker.selectedIndex);
 prev.onclick=()=>choose(picker.selectedIndex-1);next.onclick=()=>choose(picker.selectedIndex+1);
 choose(0)
}
