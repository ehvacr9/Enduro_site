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
 function count(i){
  let n=0;
  for(const c of courses)for(let w=0;w<climateNames.length;w++)if(earned(key(i,c.id,w)))n++;
  return n
 }
 // 使用車庫的透明車模預覽圖，讓整座收藏架不需建立額外 WebGL 場景。
 function globe(i,route,w){
  const best=rideHistory.get(key(i,route,w))?.best;
  return '<span class="orb '+weatherLabel(w)+'" aria-hidden="true"><span class="glassBall">'+
   '<i class="horizon"></i><i class="pines"></i><i class="globeTrail"></i><img alt="" draggable="false" src="previews/'+i+'.webp">'+
   '<i class="globeAir"></i></span><span class="plinth"><b>'+trails[route].short+(best?'<time>'+format(best.time/100)+'</time>':'')+'</b></span></span>'
 }
 function show(){
  const done=mode==='done';
  if(!done&&mode!=='garage')return;
  let i=done?runConfig.bike:selected,w=done?runConfig.weather:wx.id,r=done?runConfig.route:selectedTrail;
  if(trails[r].free)r=courses[0].id;
  const counts=bikes.map((_,j)=>count(j)),all=counts.reduce((a,b)=>a+b,0);
  const close=()=>{if(done)showFinish();else{hideBox();$('collection').remove();$('collect').focus()}};
  showBox('水晶球收藏架',`
   <section id="collection"><div id="caseView">
    <div class="shelfTop">
     <div class="bikePick"><button id="shelfPrev" aria-label="上一款車">${icon('left')}</button>
      <select id="shelfBike" aria-label="選擇車款">${bikes.map((b,j)=>'<option value="'+j+'">'+b.make+' '+b.name+'　'+counts[j]+' / '+perBike+'</option>').join('')}</select>
      <button id="shelfNext" aria-label="下一款車">${icon('right')}</button>
     </div>
     <label class="allGlobes">全部收藏 <strong>${all}</strong> / ${total}<progress value="${all}" max="${total}"></progress></label>
    </div>
    <div class="displayCase">
     <div class="cabinet">
      <div class="climateRow"><span>路線</span>${climateNames.map((name,id)=>'<span>'+icon(weatherLabel(id))+name+'</span>').join('')}</div>
      <div id="shelves"></div>
     </div>
     <div class="globeInfo"><div id="exhibit" aria-live="polite"></div>
      ${done?'':'<button id="useGlobe" class="cta">套用到車庫 '+icon('go')+'</button>'}
     </div>
    </div>
    <div class="shelfNote">自動駕駛可收藏，僅全程自行騎乘能更新最佳。自由探索不計，雨量不分組。完騎次數從 0.0.42 起算。
     <span id="storageNote" data-library>${temporary?'無法寫入瀏覽器，新增收藏僅保留至本次關閉。':librarySync.message||'到排行榜設定暱稱或輸入同步碼可跨裝置同步。'}</span>
    </div></div><div id="bestView" hidden></div>
   </section>`,done?'返回完騎紀錄':'返回車庫',close);
  $('close').onclick=close;
  function inspect(){
   const id=key(i,r,w),stamp=earned(id);
   for(const slot of $('shelves').querySelectorAll('button'))slot.setAttribute('aria-pressed',slot.dataset.slot===id);
   const card=rideHistory.get(id),best=card?.best;
   const exhibit=$('exhibit');
   exhibit.classList.toggle('hasBest',!!best);
   const note=stamp?'首次完騎　'+historyDate(stamp):'完騎後放入指定空位';
   const count=card?'累計完騎 '+card.count+' 次':'';
   exhibit.innerHTML='<span class="globeStatus">'+(stamp?'已收藏':'未收藏・預覽')+'</span>'+globe(i,r,w)+
    '<div class="globeDesc"><strong>'+bikes[i].make+' '+bikes[i].name+'</strong>'+
    '<span>'+trails[r].short+'　'+icon(weatherLabel(w))+climateNames[w]+'</span>'+
    '<small>'+note+'</small></div>'+
    (best?bestSummary(card)+'<button id="openPath">'+icon('map')+'查看最佳軌跡 '+icon('right')+'</button>':
     stamp?'<div class="noBest">'+(count?count+'　':'')+'尚無個人最佳<br>全程自行騎乘即可記錄時間與軌跡</div>':'');
   if(best)$('openPath').onclick=()=>openPath(id)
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
    $('close').onclick=close;render();$('openPath').focus()
   };
   $('close').onclick=$('backToShelf').onclick=back;
   $('backToShelf').focus({preventScroll:true});
   sheet.closest('.dialog').scrollTop=0
  }
  function render(){
   $('shelfBike').value=i;
   $('shelves').innerHTML=courses.map(c=>'<div class="shelf"><span class="shelfLabel"><small>'+pad(c.id+1)+'</small>'+c.short+'</span>'+
    climateNames.map((climate,j)=>{
     const id=key(i,c.id,j),has=earned(id);
     const best=rideHistory.get(id)?.best;
     const label=c.short+'・'+climate+'・'+(best?'個人最佳 '+format(best.time/100):has?'已收藏':'未收藏');
     return '<button data-slot="'+id+'" data-route-id="'+c.id+'" data-weather-id="'+j+'" title="'+label+'" aria-label="'+label+'">'+
      (has?globe(i,c.id,j):'<span class="emptySocket">'+icon('lock')+'</span>')+'</button>'
    }).join('')+'</div>').join('');
   inspect()
  }
  $('shelves').onclick=e=>{
   const slot=e.target.closest('button');if(!slot)return;
   r=Number(slot.dataset.routeId);w=Number(slot.dataset.weatherId);inspect()
  };
  $('shelfBike').onchange=e=>{i=Number(e.target.value);render()};
  $('shelfPrev').onclick=()=>{i=(i+bikes.length-1)%bikes.length;render()};
  $('shelfNext').onclick=()=>{i=(i+1)%bikes.length;render()};
  if(!done)$('useGlobe').onclick=()=>{
   close();switchRoute(r);wx=climateFor(w,setupRain[w]);beamOn=wx.night||w===1;
   weatherUI();choose(i)
  };
  render();$('shelfBike').focus();
  // 只載入小型統計卡，點選地圖時才讀取當次路徑。
  const shelf=$('shelves');
  function refresh(changed){
   if(!shelf.isConnected||$('caseView').hidden)return;
   if(temporary||rideHistory.temporary)$('storageNote').textContent='無法寫入瀏覽器，新增紀錄可能僅在本頁保留。';
   if(!changed)return;
   const focus=document.activeElement.dataset.slot;
   const revised=bikes.map((_,j)=>count(j)),totalEarned=revised.reduce((a,b)=>a+b,0);
   for(const [j,n] of revised.entries())$('shelfBike').options[j].textContent=bikes[j].make+' '+bikes[j].name+'　'+n+' / '+perBike;
   shelf.closest('#collection').querySelector('progress').value=totalEarned;
   shelf.closest('#collection').querySelector('.allGlobes strong').textContent=totalEarned;
   render();
   if(focus)shelf.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  }
  shelf.addEventListener('library',()=>refresh(true));
  rideHistory.load().then(refresh);librarySync.sync()
 }
 return {show,award,globe,first:config=>earned(rideKey(config))}
})();
