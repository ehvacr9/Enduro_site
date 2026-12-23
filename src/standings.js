// GitHub Pages 沒有帳號服務。各路線與天氣使用獨立的瀏覽器紀錄，虛擬成績可重現。
const standings=(()=>{
 const memory=new Map();
 let temporary=false;
 function key(route,weather){
  return ['ghk','time-v1',trails.indexOf(route),weather.id,round(weather.rain*100)].join('/')
 }
 function best(id){
  try{
   const saved=JSON.parse(localStorage.getItem(id));
   if(Number.isSafeInteger(saved?.time)&&saved.time>0&&Number.isInteger(saved.bike)&&bikes[saved.bike]&&
      (!memory.has(id)||saved.time<memory.get(id).time))memory.set(id,saved)
  }catch{temporary=true}
  return memory.get(id)
 }
 function finish(){
  if(plan.free||record.assisted||check!==plan.targets.length||!Number.isFinite(elapsed)||elapsed<=0)return;
  const id=key(plan,wx),prev=best(id),time=round(elapsed*100)+rescues*500;
  const improved=!prev||time<prev.time;
  if(improved){
   const run={time,bike:runConfig.bike};
   memory.set(id,run);
   try{localStorage.setItem(id,JSON.stringify(run))}catch{temporary=true}
  }
  return {time,improved}
 }
 // 沿實際節點積分各段建議速度，依個別騎士配速、坡度、轉角與天氣調整。
 function table(route,weather){
  const grid=trailTraffic.lineup(route);
  let base=0;
  for(let i=1;i<route.nodes.length;i++){
   const q=route.nodes[i],a=route.nodes[i-1],ds=q.metres-a.metres;
   if(ds<=0)continue;
   const sector=sectionAt(q.s),speed=(sector.low*.29+sector.high*.71)*paceScale(sector,weather);
   base+=3.6*(ds+.96*abs(q.y-a.y)+2.8*abs(delta(q.heading-a.heading)))/speed
  }
  const rows=grid.map(r=>({number:r.i+1,bike:r.bike,
   time:round(100*(base/r.pace*(1+.043*sin(1.9*r.i+route.len))+r.wait))}));
  const mine=best(key(route,weather));
  if(mine)rows.push({mine:true,time:mine.time,bike:bikes[mine.bike]});
  rows.sort((a,b)=>a.time-b.time);
  return rows
 }
 const stamp=t=>String(floor(t/6000)).padStart(2,'0')+':'+pad(floor(t/100)%60)+'.'+pad(t%100);
 function show(){
  const done=mode==='done';
  if(mode==='ride')pauseRide();
  const close=done?showFinish:hideBox;
  showBox('排行榜','<section id="board"></section>','返回',close);
  $('close').onclick=close;
  const root=$('board');
  function draw(route){
   const rows=table(route,wx),own=rows.findIndex(r=>r.mine);
   const line=(i,delta=false)=>{
    const r=rows[i];
    if(!r)return '';
    const gap=delta&&!r.mine?(r.time-rows[own].time)/100:0;
    const tag=delta?(r.mine?'個人最佳':(gap>0?'+':'')+gap.toFixed(2)+' s'):'';
    return '<div class="rankRow'+(r.mine?' mine':'')+'"><b>'+pad(i+1)+'</b><strong>'+
     (r.mine?'我':'騎士 '+pad(r.number))+'</strong><span>'+r.bike.name+'</span><time>'+stamp(r.time)+'</time>'+
     (delta?'<small>'+tag+'</small>':'')+'</div>'
   };
   const entries=rows.slice(0,10).map((_,i)=>line(i)).join('');
   const nearby=own<0?'<div class="rankEmpty">尚未排名　·　手動完成這條路線即可上榜</div>':
    [own-1,own,own+1].map(i=>line(i,true)).join('');
   root.innerHTML='<div class="rankHeading"><b>TOP 10</b><span>'+weatherText(wx)+'</span><select aria-label="排行榜路線">'+
    trails.map((t,i)=>t.free?'':'<option value="'+i+'"'+(route===t?' selected':'')+'>'+t.short+'</option>').join('')+
    '</select></div><div class="rankScroll" tabindex="0"><div class="rankRules">本機最佳與 18 位虛擬騎士的模擬成績。依完騎時間排序，每次救援加 5 秒，同分先登錄者優先。自由探索及使用過自駕的整輪不計。</div>'+
    '<div class="rankRow rankLabels"><span>名次</span><span>騎士</span><span>車款</span><span>總時間</span></div>'+entries+
    '</div><footer><h3>我的排名 <small>'+(temporary?'僅本次工作階段':'本機')+'　／　'+route.short+'</small></h3>'+nearby+'</footer>';
   root.querySelector('select').onchange=e=>draw(trails[+e.target.value])
  }
  draw(plan.free?trails[0]:plan)
 }
 return {finish,show,table,stamp}
})();
