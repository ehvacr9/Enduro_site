// The chapter ledger is separate from real-world prices and from bike maintenance.
const story=(()=>{
 const road=makeCorridor(shoppingData,true),route=road.route;
 const kit=['oneal-3','strata','180','180','comp','dirtpaw','raceframe','titan-sport','el-sport'];
 let step=0,active=false,original,key;
 const memory=new Map();
 function prepare(){
  active=false;
  if(!journey.home||publicRoom.active||plan.lesson)return;
  key='enduro/first-ride/1/'+(playerAccount.user()?.shelf||'local');
  try{step=Number(localStorage.getItem(key))}catch{step=0}
  step=Math.max(memory.get(key)||0,[0,1,2,3].includes(step)?step:0);
  if(step===3)return;
  original=selected;active=true;choose(bikes.findIndex(v=>v.name==='CRF150L'));
  if(route.shopping)return;
  road.build();
  const distance=q=>hypot(q.x+62000-31201.96,q.z+16000-20860.55);
  const first=route.nodes.reduce((a,b)=>distance(a)<distance(b)?a:b),end=route.nodes.at(-1);
  first.name='伊摩多中和店';end.name='伊摩多安坑店';
  Object.assign(route,{shopping:true,title:'第一張路書',short:'中和 → 安坑',note:'沿路線到伊摩多中和店，再往安坑店。',shops:[first,end],spots:[route.spots[0],first,end]})
 }
 function portrait(n){
  const shirt=['#254f50','#a63020','#214c6e'][n];
  return '<svg aria-hidden="true" style="width:70px;height:80px;stroke:none" viewBox="0 0 90 100"><rect width="90" height="100" rx="12" fill="#e8b977"/><path fill="'+shirt+'" d="M0 100V88Q4 73 35 70H55Q86 73 90 88V100"/><path fill="#c67e55" d="M34 60H56V74L45 87L34 74"/><path fill="#f1b683" d="M20 30H70L66 58Q45 88 24 58"/><path fill="#302c2c" d="M19 47Q5 5 46 7Q80 6 70 48L63 29L51 35L53 26L26 34Z"/><path stroke="#3a2924" stroke-width="3" d="M28 40L38 41M51 41L61 40M33 45V49M56 45V49M39 59Q45 63 52 58" fill="none"/>'+
   (n===0?'<path fill="#453b34" d="M23 52L37 65H53L67 52L62 67L45 75L28 67Z"/><path fill="#e55726" d="M14 28Q14 4 44 4Q71 4 74 28L83 32H20Z"/><path stroke="white" stroke-width="4" d="M39 12L35 22M48 12L44 22"/>':n===1?'<path fill="none" stroke="#342822" stroke-width="2" d="M24 43H41V52H24ZM49 43H66V52H49ZM41 46H49"/>':'')+'<path stroke="#f8e8c6" stroke-width="4" d="M60 88H75"/></svg>'
 }
 function scene(n,line,action,fn){
  pauseRide();
  showBox(['安安工作室','伊摩多中和店','伊摩多安坑店'][n],
   '<section id="storyPanel"><div style="display:flex;align-items:center;gap:12px"><div>'+portrait(n)+'</div><div style="line-height:1.55"><b style="color:#ff995e">'+['老闆・阿安','店員・小晴','店員・阿哲'][n]+'</b><br>'+line+'</div></div><small>錢包 $'+['100,000','19,000','12,500','1,700'][step]+'</small></section>',action,fn)
 }
 function pay(n){
  if(step!==n)return false;
  step++;memory.set(key,step);
  try{localStorage.setItem(key,String(step))}catch{}
  return true
 }
 function ride(){
  $('details').replaceChildren();hideBox();
  const q=route.shops[step-1];
  tell(()=> '下一站・'+q.name+'　'+((q.s-p.s)/1000).toFixed(1)+' km',7)
 }
 function intro(){
  if(!step)scene(0,'這台 CRF150L，公道價 $81,000！護具先借你。走華中橋，到景平路 428 號找小晴。','買下 CRF150L · $81,000',()=>{if(pay(0))ride()});
  else ride()
 }
 function check(){
  if(mode!=='ride'||step<1||step>2||p.s<route.shops[step-1].s-6)return;
  p.pilot=null;p.v=p.vx=p.vz=p.throttle=0;p.neutral=true;
  if(step===1)scene(1,'先試這頂越野帽。搖搖頭，會晃嗎？再配風鏡和手套，這三樣一共 $6,500。','買下帽、鏡、手套',()=>{
   if(pay(1))scene(1,'啊，你的靴子尺寸沒貨了！我請安坑店留了一雙。去安康路三段 3 號，連護具一起試。','出發去安坑店',ride)
  });
  else scene(2,'小晴交代的靴子在這！車衣褲、胸甲、護膝和護肘也配好了。屈膝試試，整套 $10,800。','買齊基礎裝備',()=>{
   if(pay(2))scene(2,'阿安在靴盒裡塞了張路書：「第一趟，去光華坑找個能安心掉頭的地方。回來告訴我你為什麼選那裡。」','穿上全套回車庫',()=>{
    if(wardrobe.starterKit(kit))finish();else scene(2,'這次沒能儲存穿搭，先帶回去再試吧。','帶回車庫',finish)
   })
  })
 }
 function finish(){$('details').replaceChildren();garageMode()}
 return {road,prepare,intro,check,spawn:()=>step===2?route.shops[0].s:route.spawn.s,
  get active(){return active},get original(){return step===3?selected:original},get step(){return step}}
})();
