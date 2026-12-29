// 成就與排行榜獨立。每一格獨立儲存，兩個分頁完騎不同組合時不會互相覆蓋。
const globes=(()=>{
 const courses=trails.map((route,id)=>({...route,id})).filter(route=>!route.free);
 const perBike=courses.length*climateNames.length,total=perBike*bikes.length;
 const key=(bike,route,weather)=>rideKey({bike,route,weather});
 const memory=new Map();
 let temporary=false;
 function earned(id){
  if(rideHistory.get(id))return rideHistory.get(id).first;
  if(memory.has(id))return memory.get(id);
  try{
   const time=Number(localStorage.getItem(id));
   if(Number.isFinite(time)&&time>0&&time<8640000000000000){memory.set(id,time);return time}
  }catch{temporary=true}
  return 0
 }
 function award({bike,route,weather}){
  if(!courses.some(c=>c.id===route)||!bikes[bike]||!climateNames[weather])return;
  const id=key(bike,route,weather);
  if(earned(id))return '已收藏';
  const time=Date.now();memory.set(id,time);
  try{localStorage.setItem(id,String(time))}catch{temporary=true}
  return '新收藏'
 }
 // 徽章只依既有的完騎資料計算。舊紀錄和其他裝置同步的收藏也能立即點亮。
 const climates=climateNames.length;
 function routeCount(i,r){
  return climateNames.reduce((n,_,j)=>n+Number(!!earned(key(i,r,j))),0)
 }
 const mastered=(i,r)=>routeCount(i,r)===climates;
 function prize({bike,route}){
  if(record.collection!=='新收藏')return '';
  if(!mastered(bike,route))return '';
  const full=courses.every(c=>routeCount(bike,c.id)===climates);
  return '<strong class="prizeBadge">'+globeArt.badge(route)+(full?'本車 '+perBike+' 顆全數集滿':trails[route].short+'・全氣候徽章')+'</strong>'
 }
 function globe(i,route,w){
  if(!earned(key(i,route,w)))return '<span class="orb sealed" aria-hidden="true"><span class="glassBall">'+silhouette(i)+
   '<i>'+icon('lock')+'</i></span><span class="plinth"><b>？ ？ ？</b></span></span>';
  const best=rideHistory.get(key(i,route,w))?.best;
  return '<span class="orb '+weatherLabel(w)+(mastered(i,route)?' gilded':'')+'" aria-hidden="true"><span class="glassBall">'+
   globeArt.scene(route)+'<img alt="" draggable="false" src="previews/'+i+'.webp">'+
   '<i class="globeAir"></i></span><span class="plinth"><b>'+trails[route].short+(best?'<time>'+format(best.time/100)+'</time>':'')+'</b></span></span>'
 }
 function silhouette(i){
  return '<img alt="" draggable="false" src="previews/'+i+'.webp">'
 }
 function show(){
  const done=mode==='done';
  if(!done&&mode!=='garage')return;
  let i=done?runConfig.bike:selected,w=done?runConfig.weather:wx.id,r=done?runConfig.route:selectedTrail;
  if(trails[r].free)r=courses[0].id;
  let sets,counts,all,lastSuggestion;
  const close=()=>{if(done)showFinish();else{hideBox();$('collection').remove();$('collect').focus()}};
  showBox('水晶球收藏架',`
   <section id="collection"><div id="caseView">
    <div class="caseTotals">
     <span class="badgeTotal">${icon('cup')}全氣候徽章 <strong id="routeMedals"></strong> / ${courses.length*bikes.length}</span>
     <label class="allGlobes">${icon('globe')}全部收藏 <strong></strong> / ${total}<progress aria-label="全部收藏" max="${total}"></progress></label>
    </div>
    <div class="displayCase">
     <div class="shelfPanel">
      <div class="shelfTop">
       <div class="bikePick"><button id="shelfPrev" aria-label="上一款車">${icon('left')}</button>
        <button id="shelfBike" aria-haspopup="listbox" aria-expanded="false" aria-controls="shelfMenu"><span></span>${icon('right')}</button>
        <div id="shelfMenu" role="listbox" aria-label="選擇車款" hidden></div>
        <button id="shelfNext" aria-label="下一款車">${icon('right')}</button>
       </div>
       <div id="bikeCollection"></div>
       <button id="nextGlobe" title="尋找未收藏的組合，優先湊齊同一路線的四種天氣">${icon('aim')}<span>下一顆</span></button>
      </div>
      <div class="cabinet">
       <div class="climateRow"><span>路線徽章</span>${climateNames.map((name,id)=>'<span class="'+weatherLabel(id)+'">'+icon(weatherLabel(id))+name+'</span>').join('')}</div>
       <div id="shelves"></div>
      </div>
     </div>
     <div class="globeInfo"><div id="exhibit" aria-live="polite"></div>
      ${done?'':'<button id="useGlobe" class="cta">套用到車庫 '+icon('go')+'</button>'}
     </div>
    </div>
    <div class="shelfNote"><span>自動駕駛可收藏，全程自行騎乘可記錄個人最佳。雨量不分組。</span>
     <span id="storageNote" data-library>${temporary?'無法寫入瀏覽器，新增收藏僅保留至本次關閉。':librarySync.message||'到「個人設定」啟用線上紀錄或使用同步碼登入，即可跨裝置同步。'}</span>
    </div></div><div id="bestView" hidden></div>
   </section>`,done?'返回完騎紀錄':'返回車庫',close);
  $('close').onclick=close;
  function inspect(){
   const id=key(i,r,w),stamp=earned(id),n=sets[i][r],complete=n===climates;
   for(const slot of $('shelves').querySelectorAll('button'))slot.setAttribute('aria-pressed',slot.dataset.slot===id);
   const card=rideHistory.get(id),best=card?.best;
   const exhibit=$('exhibit'),weather=weatherLabel(w);
   const fresh=done&&record.collection==='新收藏'&&i===runConfig.bike&&r===runConfig.route&&w===runConfig.weather;
   const serial=i*perBike+courses.findIndex(c=>c.id===r)*climates+w+1;
   exhibit.className=(best?'hasBest ':'')+(fresh?'unlocked':'');
   exhibit.parentElement.dataset.weather=weather;
   const note=stamp?'首次完騎　'+historyDate(stamp)+(best?'　累計 '+card.count+' 次':''):'完騎 '+(trails[r].len/1000).toFixed(2)+' km 解鎖 3D 水晶球';
   const goal=complete?'全氣候徽章已點亮・金色底座':n?'再集 '+(climates-n)+' 種天氣，點亮路線徽章':'集齊 '+climates+' 種天氣，點亮路線徽章';
   exhibit.innerHTML='<div class="globeMeta"><span class="globeStatus">'+(stamp?icon('globe')+(fresh?'新收藏':'已收藏'):icon('lock')+'尚未解鎖')+'</span><span>NO. '+String(serial).padStart(3,'0')+'</span></div>'+
    (stamp?'<button id="inspectGlobe" class="diorama" aria-label="放大欣賞 3D 水晶球">'+globe(i,r,w)+'<b>'+icon('full')+' 3D</b></button>':
     '<div class="diorama">'+globe(i,r,w)+'</div>')+
    '<div class="globeDesc"><strong>'+bikes[i].make+' '+bikes[i].name+'</strong>'+
    '<span>'+trails[r].short+'　'+icon(weather)+climateNames[w]+'</span>'+
    '<small>'+note+'</small></div>'+
    (best?bestSummary(card)+'<button id="openPath">'+icon('map')+'查看最佳軌跡 '+icon('right')+'</button>':
     '<div class="setGoal'+(complete?' lit':'')+'">'+globeArt.badge(r)+'<span>'+goal+
     (stamp?'<small class="noBest">'+(card?'累計完騎 '+card.count+' 次　':'')+'尚無個人最佳</small>':'')+'</span></div>');
   if(stamp)$('inspectGlobe').onclick=()=>crystalViewer.open(i,r,w);
   if(best)$('openPath').onclick=()=>openPath(id);
   const next=$('nextGlobe');
   next.disabled=all===total||(!stamp&&all===total-1);
   next.lastElementChild.textContent=all===total?'全數集滿':next.disabled?'最後一顆':'下一顆'
  }
  async function openPath(id){
   const sheet=$('bestView');
   $('openPath').disabled=true;
   const path=await rideHistory.path(id),card=rideHistory.get(id);
   if(!sheet.isConnected||!sheet.hidden||key(i,r,w)!==id)return;
   const button=$('openPath');
   button.disabled=false;
   if(!(path instanceof Int16Array)||!path.length||path.length%pointSize){
    button.textContent='未能讀取軌跡，點此重試';return
   }
   $('caseView').hidden=true;
   $('heading').textContent='個人最佳紀錄';
   sheet.hidden=false;
   const unmount=showRideChart(sheet,card,path,i,r,w);
   const back=()=>{
    unmount();sheet.replaceChildren();sheet.hidden=true;
    $('heading').textContent='水晶球收藏架';$('caseView').hidden=false;
    $('close').onclick=close;updateTotals();render();$('openPath')?.focus()
   };
   $('close').onclick=$('backToShelf').onclick=back;
   $('backToShelf').focus({preventScroll:true});
   sheet.closest('.dialog').scrollTop=0
  }
  function updateTotals(){
   sets=bikes.map((_,j)=>courses.map(c=>routeCount(j,c.id)));
   counts=sets.map(row=>row.reduce((sum,n)=>sum+n,0));
   all=counts.reduce((sum,n)=>sum+n,0);
   $('routeMedals').textContent=sets.flat().filter(n=>n===climates).length;
   const counter=$('collection').querySelector('.allGlobes');
   counter.querySelector('progress').value=all;
   counter.querySelector('strong').textContent=all;
   for(const [j,bike] of bikes.entries()){
    choices[j].lastChild.textContent=counts[j]+' / '+perBike
   }
  }
  function render(){
   picker.querySelector('span').textContent=bikes[i].make+' '+bikes[i].name;
   picker.setAttribute('aria-label','選擇車款，'+picker.innerText+'，已收藏 '+counts[i]+' 顆');
   choices.forEach((o,n)=>o.setAttribute('aria-selected',n===i));
   const full=counts[i]===perBike;
   $('bikeCollection').classList.toggle('lit',full);
   $('bikeCollection').innerHTML=(full?icon('cup')+'本車集滿':'本車進度')+
    '<span class="bikeMeter" aria-hidden="true">'+Array.from({length:perBike},(_,j)=>'<i class="'+(j<counts[i]?'lit':'')+'"></i>').join('')+'</span>';
   $('shelves').innerHTML=courses.map(c=>{
    const n=sets[i][c.id],complete=n===climates;
    const label=c.short+'・'+(complete?'已獲得全氣候徽章':n+' / '+climates+' 種天氣');
    return '<div class="shelf'+(complete?' mastered':'')+'"><span class="shelfLabel" title="'+label+'" aria-label="'+label+'">'+globeArt.badge(c.id)+
     '<span>'+c.short+'</span><small aria-hidden="true">'+climateNames.map((_,j)=>'<i class="'+(earned(key(i,c.id,j))?'lit':'')+'"></i>').join('')+'</small></span>'+
     climateNames.map((climate,j)=>{
      const id=key(i,c.id,j),has=earned(id);
      const best=rideHistory.get(id)?.best;
      const label=c.short+'・'+climate+'・'+(best?'個人最佳 '+format(best.time/100):has?'已收藏':'未收藏');
      return '<button class="'+weatherLabel(j)+(has?' filled':'')+'" data-slot="'+id+'" data-route-id="'+c.id+'" data-weather-id="'+j+'" title="'+label+'" aria-label="'+label+'">'+
       (has?globe(i,c.id,j):'<span class="emptySocket">'+silhouette(i)+icon('lock')+'</span>')+'</button>'
     }).join('')+'</div>'
   }).join('');
   inspect()
  }
  $('nextGlobe').onclick=()=>{
   // 先完成此車最接近集滿的路線。此車已滿才找另一款，重複點選會輪巡空位。
   const current=key(i,r,w);
   const missingOnBike=perBike-counts[i];
   const changeBike=!missingOnBike||(missingOnBike===1&&!earned(current));
   if(changeBike){
    const choices=counts.map((n,j)=>j!==i&&n<perBike?n:-1);
    const most=max(...choices);
    if(most<0)return;
    i=choices.indexOf(most)
   }
   const missing=[];
   const priority=courses.slice().sort((a,b)=>sets[i][b.id]-sets[i][a.id]);
   for(const c of priority)for(let j=0;j<climates;j++){
    if(!earned(key(i,c.id,j)))missing.push([c.id,j])
   }
   // 另一個分頁也可能剛好把最後的空位補上。
   if(!missing.length){updateTotals();render();return}
   const at=missing.findIndex(([route,weather])=>current===key(i,route,weather));
   const next=at===0||current===lastSuggestion?(at+1)%missing.length:0;
   [r,w]=missing[next];lastSuggestion=key(i,r,w);
   render()
  };
  $('shelves').onclick=e=>{
   const slot=e.target.closest('button');if(!slot)return;
   lastSuggestion=null;r=Number(slot.dataset.routeId);w=Number(slot.dataset.weatherId);inspect();
   if(slot.classList.contains('filled'))$('inspectGlobe')?.click()
  };
  const picker=$('shelfBike'),menu=$('shelfMenu'),wrap=picker.parentElement;
  const choices=bikes.map((bike,n)=>{
   const choice=document.createElement('button');
   choice.type='button';choice.tabIndex=-1;choice.setAttribute('role','option');
   choice.dataset.bike=n;
   const title=document.createElement('span');
   title.textContent=bike.make+' '+bike.name;
   choice.style.setProperty('--paint','#'+bike.paint[0].toString(16).padStart(6,'0'));
   choice.append(title,document.createElement('small'));
   choice.onclick=()=>{i=n;lastSuggestion=null;render();dismiss(true)};
   menu.append(choice);return choice
  });
  bindTurnedScroll(menu);
  function dismiss(focus=false){
   menu.hidden=true;picker.setAttribute('aria-expanded','false');
   if(focus)picker.focus({preventScroll:true})
  }
  function highlight(n){
   menu.hidden=false;picker.setAttribute('aria-expanded','true');
   const option=choices[clamp(n,0,bikes.length-1)];
   option.focus({preventScroll:true});
   const top=option.offsetTop,bottom=top+option.offsetHeight;
   if(top<menu.scrollTop)menu.scrollTop=top;
   if(bottom>menu.scrollTop+menu.clientHeight)menu.scrollTop=bottom-menu.clientHeight
  }
  picker.onclick=()=>menu.hidden?highlight(i):dismiss(true);
  wrap.onkeydown=e=>{
   if(e.key==='Escape'&&!menu.hidden){e.preventDefault();dismiss(true);return}
   if(e.target!==picker&&!menu.contains(e.target))return;
   const at=menu.hidden?i:choices.indexOf(e.target);
   const next={ArrowDown:at+1,ArrowUp:at-1,Home:0,End:choices.length-1}[e.key];
   if(next!==undefined){e.preventDefault();highlight(menu.hidden?i:next)}
  };
  wrap.onfocusout=e=>{if(!phoneLaunch.blocked&&e.relatedTarget&&!wrap.contains(e.relatedTarget))dismiss()};
  $('collection').onpointerdown=e=>{if(!menu.hidden&&e.target!==picker&&!picker.contains(e.target)&&!menu.contains(e.target))dismiss()};
  $('shelfPrev').onclick=()=>{i=(i+bikes.length-1)%bikes.length;render()};
  $('shelfNext').onclick=()=>{i=(i+1)%bikes.length;render()};
  if(!done)$('useGlobe').onclick=()=>{
   close();switchRoute(r);wx=climateFor(w,setupRain[w]);beamOn=wx.night||w===1;
   weatherUI();choose(i)
  };
  updateTotals();render();$('shelfBike').focus({preventScroll:true});
  // 只載入小型統計卡，點選地圖時才讀取當次路徑。
  const shelf=$('shelves');
  function refresh(changed){
   if(!shelf.isConnected||$('caseView').hidden)return;
   if(temporary||rideHistory.temporary)$('storageNote').textContent='無法寫入瀏覽器，新增紀錄可能僅在本頁保留。';
   if(!changed)return;
   const focus=document.activeElement.dataset.slot;
   updateTotals();
   render();
   if(focus)shelf.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  }
  shelf.addEventListener('library',()=>refresh(true));
  rideHistory.load().then(refresh);librarySync.sync()
 }
 return {show,award,globe,prize,mastered,first:config=>earned(rideKey(config))}
})();
