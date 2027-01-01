// 舊版卡片與軌跡繼續使用原有同步格式。自由探索不寫入競速成績。
const rideLog=(()=>{
 let session=null;
 const key=()=>'enduro/exploration/'+(playerAccount.user()?.shelf||'local');
 const memory=new Map();
 function first(config){
  const id=rideKey(config);
  try{return rideHistory.get(id)?.first||Number(localStorage.getItem(id))||0}
  catch{return rideHistory.get(id)?.first||0}
 }
 function entries(id){
  if(memory.has(id))return memory.get(id);
  try{
   const data=JSON.parse(localStorage.getItem(id)||'[]');
   if(Array.isArray(data))return data.filter(v=>v&&bikes[v.bike]&&Number.isFinite(v.metres)&&Number.isFinite(v.seconds))
  }catch{}
  return memory.get(id)||[]
 }
 function start(){
  session=plan.free?{key:key(),date:Date.now(),bike:selected,coast:!!plan.coastal,seconds:0,peak:0}:null
 }
 function tick(dt){
  if(!session)return;
  session.seconds+=dt;session.peak=max(session.peak,p.v*3.6)
 }
 function save(){
  if(!session||trip.metres<1)return;
  const row={...session,...service.stats,metres:trip.metres,rescues},id=row.key;
  const list=[row,...entries(id).filter(v=>v.date!==row.date)];
  try{localStorage.setItem(id,JSON.stringify(list));memory.delete(id)}
  catch{memory.set(id,list)}
 }
 window.addEventListener('pagehide',save);
 function show(){
  showBox('騎乘紀錄','<section id="collection"><div id="shelves"><div id="rideList"></div></div><div id="bestView" hidden></div></section>','返回車庫',hideBox);
  const list=$('rideList'),sheet=$('bestView'),shelf=$('shelves');
  function render(){
   if(!list.isConnected)return;
   list.replaceChildren();
   function row(label,value,desc,open){
    const item=document.createElement(open?'button':'article');
    for(const [tag,text] of [['b',label],['strong',value],['small',desc]]){
     const el=document.createElement(tag);el.textContent=text;item.append(el)
    }
    if(open)item.onclick=open;
    list.append(item)
   }
   const id=key();
   if(memory.has(id))list.append('空間不足，最新紀錄僅暫存於本頁。');
   const rows=entries(id);
   if(rows.length){
    const total=k=>rows.reduce((sum,r)=>sum+(Number.isFinite(r[k])?r[k]:0),0);
    row('自由探索 · '+rows.length+' 趟',(total('metres')/1000).toFixed(2)+' km','累積爬升 '+round(total('climb'))+' m　耗油 '+total('used').toFixed(2)+' L　摔車 '+total('falls')+' 次　救援 '+total('rescues')+' 次');
   }
   for(const v of rows){
    row((v.coast?'水牛坑':'光華坑')+' · '+bikes[v.bike].name,round(v.metres)+' m',new Date(v.date).toLocaleString('zh-TW')+'　'+format(v.seconds)+'　最高 '+round(v.peak)+' km/h　救援 '+v.rescues+' 次'+(Number.isFinite(v.used)?'　爬升 '+round(v.climb)+' m　耗油 '+v.used.toFixed(3)+' L　補給 '+v.litres.toFixed(2)+' L　摔車 '+v.falls+' 次　維修 '+v.repairs+' 次':''))
   }
   for(const [bike,b] of bikes.entries())for(const [route,r] of trails.entries())if(!r.free)for(const [weather,w] of climateNames.entries()){
    const config={bike,route,weather},id=rideKey(config),card=rideHistory.get(id),date=first(config);
    if(!date)continue;
    const best=card?.best;
    row(b.name+' · '+r.short,best?format(best.time/100):historyDate(date),w+' · 歷史紀錄 '+(card?.count||1)+' 次'+(best?'　查看軌跡 ›':''),best&&asyncOpen);
    async function asyncOpen(){
     const path=await rideHistory.path(id);
     if(!sheet.isConnected||!sheet.hidden||$('modal').hidden)return;
     if(!path?.length){list.prepend('暫時無法讀取軌跡。');return}
     shelf.hidden=true;sheet.hidden=false;
     const unmount=showRideChart(sheet,rideHistory.get(id),path,bike,route,weather);
     $('close').onclick=$('backToShelf').onclick=()=>{
      unmount();sheet.replaceChildren();sheet.hidden=true;shelf.hidden=false;$('close').onclick=hideBox
     }
    }
   }
   if(!list.childElementCount)list.append('尚無騎乘紀錄。到光華坑或水牛坑騎一段路，返回車庫後就能在這裡查看。')
  }
  shelf.addEventListener('library',render);render();rideHistory.load().then(render);librarySync.sync()
 }
 return {start,tick,save(){save();session=null},show,first}
})();
