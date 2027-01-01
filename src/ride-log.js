const rideLog=(()=>{
 let session=null;
 const key=()=>'enduro/exploration/'+(playerAccount.user()?.shelf||'local');
 const memory=new Map();
 function entries(id){
  if(memory.has(id))return memory.get(id);
  try{
   const data=JSON.parse(localStorage.getItem(id)||'[]');
   if(Array.isArray(data))return data.filter(v=>v&&bikes[v.bike]&&Number.isFinite(v.metres)&&Number.isFinite(v.seconds))
  }catch{}
  return memory.get(id)||[]
 }
 function start(){
  session=plan.free?{key:key(),date:Date.now(),bike:selected,coast:!!plan.coastal,seconds:0,peak:0,falls:0,climb:0}:null
 }
 function tick(dt){
  if(!session)return;
  session.climb+=max(0,sin(p.roadPitch))*max(0,p.v)*dt;
  session.seconds+=dt;session.peak=max(session.peak,p.v*3.6)
 }
 function save(){
  if(!session||trip.metres<1)return;
  const row={...session,metres:trip.metres,rescues},id=row.key;
  const list=[row,...entries(id).filter(v=>v.date!==row.date)];
  store(id,list)
 }
 function store(id,list){
  try{localStorage.setItem(id,JSON.stringify(list));memory.delete(id)}
  catch{memory.set(id,list)}
 }
 window.addEventListener('pagehide',save);
 function show(){
  const dialog=$('journal'),pages=$('journalPages'),id=key(),rows=entries(id);
  const status=()=>$('journalStatus').textContent=memory.has(id)?'空間不足，變更僅暫存於本頁。':'';
  function add(parent,tag,text){
   const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
  }
  pages.replaceChildren();status();
  if(!rows.length)add(pages,'p','還沒有日記。到光華坑或水牛坑騎一段路，結束騎乘後就會留下第一篇。');
  let day='';
  for(const row of rows){
   const date=new Date(row.date),label=date.toLocaleDateString('zh-TW',{year:'numeric',month:'long',day:'numeric',weekday:'short'});
   if(day!==label){add(pages,'h3',label);day=label}
   const article=add(pages,'article',''),place=row.coast?'水牛坑':'光華坑';
   const time=date.toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',hour12:false});
   add(article,'strong',time+'　'+place+' · '+bikes[row.bike].name);
   const distance=row.metres<1000?round(row.metres)+' 公尺':(row.metres/1000).toFixed(2)+' 公里';
   const duration=(row.seconds>=60?Math.floor(row.seconds/60)+' 分 ':'')+Math.floor(row.seconds%60)+' 秒';
   add(article,'p',duration+' 內騎了 '+distance+'，爬升 '+round(row.climb||0)+' 公尺。');
   const stats=['最高 '+round(row.peak)+' km/h'];
   for(const [k,name] of [['falls','摔車'],['rescues','救援']])if(row[k])stats.push(name+' '+row[k]+' 次');
   add(article,'small',stats.join(' · '));
   const note=add(article,'textarea','');
   note.rows=2;note.maxLength=600;note.placeholder='寫下這趟的心得…';note.value=row.note||'';
   note.setAttribute('aria-label',label+time+place+' 騎乘心得');
   note.oninput=()=>{
    const list=entries(id),item=list.find(v=>v.date===row.date);
    if(item){item.note=note.value;store(id,list);status()}
   }
  }
  $('journalBack').onclick=()=>dialog.close();
  dialog.showModal();pages.scrollTop=0
 }
 return {start,tick,save(){save();session=null},show,fall(){if(session)session.falls++}}
})();
