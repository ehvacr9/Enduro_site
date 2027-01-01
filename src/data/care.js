// 洗後的外部作業。手冊、跨年式限制與實車影片見 docs/care.md。
// 兩個活動件、外露金屬，另配傳動鏈內外側及後輪。軸傳 GS 不做鏈條作業。
const careProfiles={
 CRF:['clutch','stand','spoke'], YZ:['peg','clutch','pegSpring'], EXC:['lock','stand','pegSpring'],
 'DR-Z':['clutch','brake','standSpring'], KLX:['stand','brake','spoke'], GS:['clutch','brake','standSpring'],
 150:['stand','clutch','spoke'], XG:['stand','clutch','standSpring'], XR:['stand','clutch','arm'],
 SEROW:['stand','clutch','spoke'], VR:['clutch','stand','standSpring'], YZ125:['peg','clutch','pegSpring'],
 390:['stand','clutch','standSpring'], DT125:['clutch','stand','spoke'], XR650L:['nipple','brake','standSpring'],
 EC300:['peg','clutch','pegSpring'],
 TE300:['peg','clutch','standSpring'],RALLY:['stand','brake','spoke'],SE300:['peg','clutch','pegSpring']
};
function bikeCare(m,code){
 const [pivot,extra,protection]=careProfiles[code],{k,pegX,stand}=m.pedals;
 const point=(name,node,local,hint,method='oil',side=2)=>({name,node,local,hint,method,side,world:V()});
 const sites={
  clutch:()=>point('離合器拉桿樞軸',m.instruments.levers.find(l=>l.s<0).lever,V(),'潤滑拉桿轉軸，保持握把乾燥'),
  brake:()=>point('前煞車拉桿樞軸',m.instruments.levers.find(l=>l.s>0).lever,V(),'只處理右拉桿轉軸，避開握把與煞車面','grease',0),
  stand:()=>point('側柱樞軸',stand.body,V(),'檢查側柱回彈，按需要潤滑轉軸','grease'),
  peg:()=>point('左腳踏樞軸',m.frame,V(-pegX,k.y-.014,k.z-k.w*.72),'潤滑折疊銷，避開踩踏面','grease'),
  lock:()=>point('轉向鎖芯',m.frame,m.fork.lock,'少量潤滑轉向鎖芯'),
  nipple:()=>point('後連桿黃油嘴',m.rear.rocker,m.rear.greasePort,'對準 Pro-Link 黃油嘴補脂','grease'),
  standSpring:()=>point('側柱回位彈簧',stand.spring,V(0,.5,0),'擦乾回位彈簧，薄護外露金屬','wipe'),
  pegSpring:()=>point('腳踏回位彈簧',m.frame,V(-pegX-.011,k.y-.014,k.z),'擦護回位彈簧，避開踩踏齒','wipe'),
  spoke:()=>point('前輪輻條頭',m.fw,m.fw.userData.spokeTip,'擦乾輻條與接頭，檢視鏽斑','dry'),
  rearSpoke:()=>point('後輪輻條頭',m.bw,m.bw.userData.spokeTip,'擦乾後輪接頭，檢查輻條與輪圈','dry'),
  arm:()=>point('搖臂軸外端',m.swing,V(-.171,0,0),'擦護軸端外表，軸心需另行拆檢','wipe')
 };
 function chain(plate){
  const {points:a,X,k}=m.drive,B=m.back.position;
  // 外片取後齒盤下弧，內側取下鏈段，依當下齒盤、節距與垂度定位。
  let best=Infinity,j=0;
  for(let n=0;n<a.length;n+=2){
   const d=abs(a[n+1]-B.z+(plate?-.045:.19));
   if(a[n]<B.y&&d<best){best=d;j=n}
  }
  const pos=V(X-(plate?.009:0),a[j],a[j+1]);
  if(plate)return point('外鏈片',m.lean,pos,'薄擦外鏈片並拭去多餘油膜','wipe');
  const label=code==='XR'?'鏈條內側・齒輪油':k.chain+' 鏈條內側';
  return point(label,m.lean,pos,'沿下鏈段潤滑滾子與鏈節')
 }
 return [[sites[pivot](),m.drive.shaft?sites.stand():chain(false),sites[extra]()],
  [sites[protection](),m.drive.shaft?sites.spoke():chain(true),sites.rearSpoke()]]
}

// Reuse baseline component settings. Travel and chassis dimensions come from the individual calibrations.
careProfiles.XLR=[...careProfiles.SEROW];
careProfiles.CT=[...careProfiles[150]];
