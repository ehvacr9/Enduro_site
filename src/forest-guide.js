// 導航只畫提示。物理、救援、車流與里程始終沿用光華坑自由探索。
const forestGuide=(()=>{
 let choice=forestIndex,enabled=false;
 const panels=[$('atlasGuide'),$('airGuide')];
 const active=()=>plan.free&&!plan.coastal&&enabled?trails[choice]:null;
 function render(){
  for(const panel of panels){
   const air=panel===panels[1];
   const area=air?garageRoutes[flight.index]:plan;
   panel.hidden=!area||area.coastal||area.lesson;
   if(panel.hidden)continue;
   const pick=panel.firstElementChild,button=panel.lastElementChild;
   const preview=air&&flight.from==='plan';
   pick.value=String(preview?flight.preview:choice);
   button.disabled=Number(pick.value)===forestIndex;
   const on=preview?!area.free:enabled;
   button.setAttribute('aria-pressed',on);
   button.textContent='路線提示 '+(on?'開':'關')
  }
 }
 function select(i){
  choice=i;enabled=i!==forestIndex;
  if(mode==='garage')return;
  refresh()
 }
 function refresh(){
  miniState.route=null;
  if(mode==='atlas')refreshAtlas();
  if(mode==='fly'){
   if(flight.from!=='plan')flight.index=enabled?choice:forestIndex;
   const r=garageRoutes[flight.index];surveyPaths(r);
   flight.dirty=true;flight.lines=true;flight.saved.guide=false;
   $('airLines').setAttribute('aria-pressed',true);
   $('airRoute').textContent=r.short+(flight.from==='ride'?' · 已暫停':'');
   fillSpots('airSpot',r,'飛往地標')
  }
  render()
 }
 for(const panel of panels){
  const pick=document.createElement('select'),button=document.createElement('button');
  pick.setAttribute('aria-label','光華坑導航路線');
  pick.add(new Option('自由探索',forestIndex));
  trails.forEach((r,i)=>{if(!r.free)pick.add(new Option(r.short+' · '+kmText(r),i))});
  pick.onchange=()=>{
   if(mode==='fly'&&flight.from==='plan'){flight.index=flight.preview=Number(pick.value);refresh()}
   else select(Number(pick.value))
  };
  button.onclick=()=>{
   if(mode==='fly'&&flight.from==='plan')flight.index=flight.index===forestIndex?flight.preview:forestIndex;
   else enabled=!enabled;
   refresh()
  };
  panel.append(pick,button)
 }
 return {get active(){return active()},select,render}
})();
