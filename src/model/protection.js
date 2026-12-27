// 玩家護具。座標以公尺表示，前方為 -Z。各片和自己的關節合批，不改腳掌或拉桿的接觸點。
// 設計參照與取捨見 docs/rider-gear.md。車友仍使用 trail-rider 的簡化網格。
const riderGear=(()=>{
 const rubber=0x161b22,carbon=0x2e353e,flex=0x424d56,ivory=0xe6e8db;
 // 肩、肘或髖、膝之間的標準長度為 1，實際骨長只縮放 Y。布片用相鄰截面共用邊界，
 // 避免伸腿和轉把時兩層共面閃爍。手腕、護膝處的接合半徑由關節決定。
 function fabric(p,piece,id,d,s){
  const leg=piece==='thigh',fore=piece==='sleeve',fit=id==='flexair',race=id==='techstar',classic=id==='180';
  const mesh360=id==='360',fluid=id==='fluid',wide=id==='element',pro=id==='sepro';
  const base=leg?d.pants:d.jersey,trim=leg?d.knee:d.pad;
  const broad=leg?.106:fore?.064:.085,narrow=leg?.082:fore?.043:.072;
  const piping=race||fluid?kitTone(trim,0,id):trim;
  const bands=mesh360?[[0,base],[.18,carbon],[.26,trim],[.3,carbon],[.38,base],[.72,rubber],[.78,trim],[.94,carbon]]:
   fluid?[[0,base],[.25,trim],[.35,base],[.59,piping],[.62,base],[.67,piping],[.7,base],[.91,trim]]:
   wide?[[0,trim],[.21,base],[.58,carbon],[.63,trim],[.81,base],[.89,rubber]]:
   pro?[[0,carbon],[.19,trim],[.21,base],[.39,carbon],[.58,base],[.75,trim],[.78,base],[.92,carbon]]:
   classic?[[0,base],[.28,trim],[.36,base],[.4,trim],[.45,base],[.8,carbon],[.89,trim]]:
   fit?[[0,base],[.54,base],[.72,trim],[.76,base],[.84,base],[.94,trim]]:
   race?[[0,trim],[.13,piping],[.17,base],[.52,trim],[.66,rubber],[.71,base],[.86,piping]]:
   [[0,base],[.32,trim],[.38,base],[.52,carbon],[.57,trim],[.82,base],[.88,flex]];
  const n=20;
  const seam=kitTone(base,-.48),welt=kitTone(base,.18),panel=kitTone(base,-.25);
  // 袖窿到肘彎、髖到膝蓋各有自己的收量。折線和褲管用同一組截面。
  function ringPoint(j,t,extra=0){
   const a=j*TAU/n,outer=cos(a)*s,taper=sin(t*PI);
   const ease=(wide?.009:pro?-.002:mesh360?.004:fluid?0:classic?.006:fit?-.004:race?.001:.003)*taper;
   const inside=leg?1-smooth(0,.65,outer):0;
   const fold=sin(t*23+1.7*sin(a*2))*(fit||pro?.0016:.0034)*taper;
   const contour=leg?.008*taper*(1-1.63*t):.005*sin(TAU*t);
   const r=mix(broad,narrow,t)+mix(ease+contour+fold+extra,-.006*taper,inside);
   const slant=mesh360?.085*sin(a):fluid?-.122*outer:wide?.034*cos(a*2):pro?.056*sin(3*a)*s:race?.105*outer:fit?.041*sin(2*a):classic?0:.072*cos(a*2);
   return [r*cos(a),t-.5+slant*taper,r*sin(a)*(1+.038*taper*(1-inside))]
  }
  const patches=new Map();
  function quad(color,a,b,c,e){
   if(!patches.has(color))patches.set(color,[]);
   patches.get(color).push(...a,...b,...c,...a,...c,...e)
  }
  const cuts=[...new Set([...bands.map(b=>b[0]),.12,.46,.64,.82,.87,.9,.96,1])].sort((a,b)=>a-b);
  let band=0;
  for(let k=0;k<cuts.length-1;k++){
   const lo=cuts[k],hi=cuts[k+1];
   if(band+1<bands.length&&lo>=bands[band+1][0])band++;
   const main=bands[band][1];
   for(let j=0;j<n;j++){
    const side=cos(TAU*(j+.5)/n)*s;
    const edge=side>(fit?.38:.72);
    const inset=leg&&side<-.59&&lo>=.4;
    const color=mesh360&&side>.57?carbon:pro&&side>.43?(side>.91?trim:rubber):
     fluid&&side>.77&&lo<.5?base:inset?rubber:edge&&lo<.84?(race?carbon:fit?panel:trim):main;
    const fold=lo===.87||lo===.82;
    const section=(i,t)=>ringPoint(i,t,t===.87||t===.82?.004:0);
    quad(fold&&side>-.1?panel:color,section(j,lo),section(j,hi),section(j+1,hi),section(j+1,lo))
   }
   // 雙道滾邊，前面接膝片、後面接耐磨區。細縫沿接縫走，不穿越內側控車面。
   for(const side of [-1,1]){
    const j=(s<0?n/2:0)+side*(leg?3:2);
    const line=(t,k)=>ringPoint(j+k,t,(t===.87||t===.82?.004:0)+.001);
    for(const [paint,a,b] of [[seam,-.17,.16],[welt,-.024,.054]]){
     const lift=paint===welt?.0004:0;
     const pt=(t,i)=>{const p=line(t,i);p[0]+=lift*s;return p};
     quad(paint,pt(lo,a),pt(hi,a),pt(hi,b),pt(lo,b))
    }
   }
  }
  // 上臂與大腿前方的不對稱拼片、壓線及伸縮褶。
  const tuck=leg?.55:fore?.38:.25;
  for(let k=0;k<(leg?6:3);k++){
   const t=tuck+k*(leg?.036:.054);
   for(let j=3;j<=6;j++){
    const rib=(i,u)=>ringPoint(i,t+u+.014*abs(i-5),.0017);
    const ribColor=k%2===0?seam:panel;
    quad(ribColor,rib(j,0),rib(j,.016),rib(j+1,.016),rib(j+1,0))
   }
  }
  // 斜裁片上緣的壓線與短段縫線，避開膝彎與肘彎。
  for(let j=2;j<8;j++){
   const trimLine=(u,h)=>ringPoint(u,.177+h+.016*abs(u-5),.0019);
   quad(seam,trimLine(j,0),trimLine(j,.021),trimLine(j+1,.021),trimLine(j+1,0));
   for(const t of [j,j+.5]){
    const point=(u,h)=>{const p=trimLine(u,h);p[2]+=.0009;return p};
    quad(welt,point(t,.007),point(t,.014),point(t+.32,.014),point(t+.32,.007))
   }
  }
  for(const [color,vertices] of patches){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));mesh(p,g,color)
  }
  if(fore){
   const h=fit||pro?.059:wide?.14:classic?.115:.086;
   rod(p,fit?trim:carbon,[0,.5-h,0],[0,.5,0],.05,.046,12);
   rod(p,fit?carbon:trim,[0,.485,0],[0,.5,0],.047,.047,12)
  }
  if(mesh360||pro){
   // 通風面沿手腳外側排列，讓立體側片隨關節伸縮。
   for(let j=0;j<6;j++){
    const t=.31+j*.056,r=mix(broad,narrow,t)+(pro?-.002:.004)*sin(PI*t);
    box(p,pro?carbon:trim,s*r,t-.5,0,.003,.017,pro?.026:.045,pro?.4:-.32)
   }
  }
  if(fit||id==='ultraweld'||id==='iks'){
   for(const sign of [-1,1])for(let j=0;j<4;j++){
    const y=-.23+j*.06;
    const r=mix(broad,narrow,y+.5)+(leg?-.006:fit?-.004:.003)*sin(PI*(y+.5));
    box(p,rubber,0,y,sign*r,r*(leg?.68:.48),.018,.003,0,0,sign*.19)
   }
  }
 }
 // 車衣沿鎖骨與腰身收束，與護甲分開，單件預覽時保留完整的前胸。
 function bib(torso,suit,accent,id){
  const rows=[
   // 高、半寬、前中心深度、邊緣深度
   [.078,.158,.149,.067],[.111,.17,.15,.08],[.163,.181,.149,.08],
   [.214,.185,.153,.089],[.274,.196,.159,.093],[.319,.203,.157,.09],
   [.377,.197,.146,.086],[.404,.188,.131,.076],[.437,.128,.114,.072]
  ];
  const panels=new Map(),edge=kitTone(suit,-.42),stitch=kitTone(suit,.2);
  function vertex(i,u,lift=0){
   const [y,w,z,depth]=rows[i],a=abs(u),wrap=a*a*a;
   const collar=i===rows.length-1?-.025*(1-a):0;
   const folds=(i===1||i===2)?.004*sin(17*a+i):0;
   return [w*u,y+collar+folds,-mix(z,depth,wrap)-lift]
  }
  function face(paint,i,u,v,lift=0){
   if(!panels.has(paint))panels.set(paint,[]);
   const a=vertex(i,u,lift),b=vertex(i+1,u,lift),c=vertex(i+1,v,lift),d=vertex(i,v,lift);
   panels.get(paint).push(...a,...b,...c,...a,...c,...d)
  }
  const slim=id==='flexair'||id==='ultraweld';
  for(let i=0;i<rows.length-1;i++){
   for(let k=-12;k<12;k++){
    const side=abs(k+.5)/12;
    const panel=side>(slim?.91:.82)&&i<7||i===7&&side>.6;
    face(panel?accent:suit,i,k/12,(k+1)/12)
   }
   for(const s of [-1,1]){
    const u=(slim?11:10)/12*s;
    face(edge,i,u-.012,u+.012,.0016);
    face(stitch,i,u-.003,u+.003,.002)
   }
  }
  for(const [paint,vertices] of panels){
   const shape=new T.BufferGeometry();
   shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   mesh(torso,shape,paint)
  }
 }
 function jersey(torso,suit,accent,id){
  const classic=id==='180',fit=id==='flexair';
  const width=classic||id==='element'?.235:fit||id==='sepro'?.213:.225;
  const inlay=kitTone(suit,-.37);
  // 領口、腋下、胸圍、腰與下襬分別放樣。後腰收進腰帶，腋下網布接袖窿。
  shellBody(torso,suit,[[-.092,0,.164,.105],[-.025,0,.194,.131],[.04,0,.182,.128],
   [.083,.003,.197,.14],[.095,.006,.19,.136],[.117,.004,.192,.143],[.156,0,.194,.137],
   [.255,0,width,.152],[.361,0,width+.012,.143],[.412,0,.2,.119],[.447,0,.118,.097]],20).rotation.x=-PI/2;
  shellBody(torso,dark,[[.4,0,.1,.096],[.461,0,.094,.094],[.533,0,.088,.079]],16).rotation.x=-PI/2;
  // 腰部棘輪扣、壓帶與拉緊片跟著上身，騎乘時也有相同的束腰。
  shellBody(torso,carbon,[[.024,0,.195,.147],[.034,0,.201,.153],[.075,0,.199,.152],[.08,0,.188,.141]],20).rotation.x=-PI/2;
  shield(torso,rubber,0,.052,-.154,.176,.052,.018);
  shield(torso,flex,.015,.054,-.165,.074,.039,.014);
  shield(torso,steel,.021,.056,-.172,.045,.027,.009);
  for(let j=0;j<6;j++)box(torso,j===0?accent:flex,-.03-j*.009,.054,-.165,.004,.025,.005,0,0,-.23);
  for(const side of [-1,1])shield(torso,inlay,side*.124,.057,-.124,.044,.067,.017,0,-side*.58,-side*.09);
  // 領口與前胸只跟隨衣款，兩側接到袖窿。
  if(id!=='ultraweld'){
   const h=fit||id==='sepro'?.012:id==='element'?.031:.024;
   const collar=rod(torso,fit?rubber:accent,[0,.428,0],[0,.428+h,0],.141,.128,16);
   collar.scale.z*=.86
  }
  bib(torso,suit,accent,id);
  for(const s of [-1,1])blob(torso,accent,s*.198,.355,0,.084,.069,.095);
 }
 // 護甲獨立於衣片。胸、背各有一塊完整的印刷面，外側束帶、鉚釘、透氣口不參與印刷。
 function armor(p,shell,trim,id){
  const fox=id==='raceframe'||id==='impact'||id==='r3',r3=id==='r3',a1=id==='a1',action=id==='bionic';
  const heavy=id==='pro55',shoulder=heavy||id==='pro35'||r3,light=id==='leatt35'||a1||id==='raceframe';
  const w=heavy?.196:light?.158:.179,h=heavy?.338:light?.254:.299;
  const plate=kitTone(shell,-.19),rim=kitTone(trim,-.18);
  // 前胸中央先墊離衣面，再用斜板繞向肋骨。背面保留肩胛活動區和分段腰甲。
  shield(p,rubber,0,.293,-.155,w*1.91,h,.049,-.035);
  shield(p,plate,0,.296,-.179,w*1.72,h*.93,.03);
  shield(p,shell,0,.326,-.201,w*1.34,.119,.023);
  shield(p,rubber,0,.255,.137,w*1.89,.341,.048,.05);
  shield(p,plate,0,.284,.163,w*1.65,.255,.03,.035);
  // 平貼的上背、浮動脊椎板，兩側深色凹槽留出風道。厚型背板延伸到腰帶。
  const levels=heavy?5:light?3:4,step=heavy?.047:.053;
  shield(p,shell,0,.367,.183,w*1.18,.069,.017,.03);
  for(let j=0;j<levels;j++){
   const y=.304-j*step,span=w*(.69-.045*j),z=.186-.002*j;
   shield(p,plate,0,y,z,.052,step-.004,.016);
   for(const s of [-1,1]){
    shield(p,shell,s*span*.56,y,z,span*.91,step*.8,.018,0,s*.044,-s*(fox?.21:.12));
    for(const offset of [-1,1]){
     shield(p,rubber,s*span*.59,y+offset*.007,z+.01,span*(action?.37:.52),.006,.005,0,s*.044,-s*(fox?.21:.12))
    }
   }
  }
  const slots=action?5:r3?3:light?4:6;
  const ribs=heavy?5:light?2:id==='impact'?4:3;
  for(let j=0;j<ribs;j++){
   const y=.25-(.25-(.297-h*.51))*j/ribs;
   const ww=w*(1.66-.14*j);
   shield(p,shell,0,y,-.186+.005*j,ww,.027,.024,-.19);
   shield(p,carbon,0,y-.009,-.201+.005*j,ww*.62,.006,.008,-.19);
   shield(p,j%2?plate:shell,0,.184-j*.027,.161-j*.002,ww,.024,.031,-.15)
  }
  for(const s of [-1,1]){
   const angle=s*.47;
   rod(p,carbon,[s*.127,.364,.138],[s*.142,.451,.008],.03,.035,10);
   rod(p,rim,[s*.142,.451,.008],[s*.118,.376,-.147],.034,.028,10);
   shield(p,rubber,s*.129,.415,-.103,.065,.083,.024,-.8,-angle,-s*.22);
   for(let j=0;j<3;j++)shield(p,trim,s*.127,.399+j*.016,-.131+j*.014,.048,.007,.008,-.75,-angle,-s*.23);
   shield(p,plate,s*w*.82,.311,-.147,.109,h*.62,.034,0,-angle,s*.17);
   shield(p,shell,s*w*.78,.362,-.177,.108,.114,.028,0,-angle,s*(fox?.28:.54));
   for(let j=0;j<slots;j++){
    const u=j/(slots-1);
    shield(p,rubber,s*(w*.77+.014*u),.391-.065*u,-.197+.005*u,action?.032:.061-.024*u,.006,.009,0,-angle,s*(r3?0:a1?-.66:.29))
   }
   shield(p,trim,s*w*.85,.284,.156,.033,.218,.027,.06,0,-s*.11);
   for(let j=0;j<6;j++)shield(p,rubber,s*w*.82,.223+j*.027,.173,.029,.012,.008,0,0,.24*s);
   // 腰帶和左右快扣，不併入越野衣下襬。
   for(const t of [-1,1])shield(p,rubber,s*.193,.183,t*.068,.056,heavy?.095:.059,.177,0,s*t*.57);
   shield(p,trim,s*.168,.18,-.134,.072,.051,.032,0,-s*.62);
   shield(p,carbon,s*.168,.182,-.151,.04,.026,.019,0,-s*.62);
   if(heavy||action||id==='impact'){
    for(let j=0;j<3;j++)shield(p,heavy?shell:plate,s*.205,.217+.034*j,.008,.041,.031,.182,0,.13*s,s*.14)
   }
   if(shoulder){
    blob(p,rubber,s*.211,.391,.009,.096,.073,.117);
    blob(p,shell,s*.216,.408,.002,.091,.066,.112);
    for(let j=0;j<(heavy?5:3);j++)shield(p,carbon,s*(.188+.018*j),.461-.005*j,-.029,.012,.012,.082,-.13,-.23*s,-.19*s)
   }
   if(heavy)shield(p,shell,s*.271,.351,.007,.061,.107,.14,0,0,s*.44);
   if(a1||action)shield(p,trim,s*.099,.234,-.199,.118,.015,.016,0,-s*.2,s*.44);
   if(id==='pro35'||id==='leatt35')shield(p,trim,s*.087,.276,-.208,.092,.009,.01,0,0,s*.36);
   for(const [x,y,z] of [[w*.68,.374,-.201],[w*.52,.252,-.202],[w*.62,.386,.176]]){
    const d=z<0?-1:1;
    rod(p,steel,[s*x,y,z],[s*x,y,z+d*.005],.006,.005,8)
   }
  }
 }
 // 肘杯原點放在關節，正 Y 向手腕。上臂和前臂分開合批，內彎留給衣袖。
 function elbow(p,s,shell,strap,id,upper){
  const race=id==='el-race',sport=id==='el-sport',pro=id==='el-pro',plus=id==='el-plus';
  const flexPad=id==='el-flex',classic=id==='el-iii',contour=id==='contour',slider=id==='el-60';
  const leatt=slider||contour;
  const web=flexPad?carbon:strap,liner=kitTone(shell,-.42);
  // 袖口內外留厚度，從縮圖上方能看到中空束帶。斜帶沿圓周變高，兩條相交於前臂內側。
  function wrap(paint,y,w,r,t=r,slope=0){
   const path=[[r-.004,-w/2],[r,-w/2],[t,w/2],[t-.004,w/2],[r-.004,-w/2]];
   const g=new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x,y)),18);
   if(slope){
    const a=g.attributes.position;
    for(let j=0;j<a.count;j++){
     const h=a.getY(j)+slope*a.getZ(j),k=1-.108*h/r;
     a.setXYZ(j,k*a.getX(j),h,k*a.getZ(j))
    }
    g.computeVertexNormals()
   }
   mesh(p,g,paint,0,y,0)
  }
  // 沿著手臂外側切出通風口、硬殼分片及軟墊邊緣。左右手的扣座分別朝外。
  function panel(paint,x,y,z,w,h,d,angle=0){
   return shield(p,paint,s*x,y,z,w,h,d,angle,s*PI/2)
  }
  if(upper){
   const y=pro||race?-.109:plus||classic?-.085:-.072;
   if(flexPad||leatt||pro)wrap(liner,-.069,.119,.085,.076);
   wrap(web,y,sport?.023:leatt?.029:.035,.088,.086);
   if(!flexPad){
    panel(rubber,.085,y,.019,.05,.027,.015);
    panel(strap,.094,y,.019,.032,.017,.008)
   }else wrap(strap,-.124,.007,.087);
   if(race||pro||classic){
    panel(liner,.072,-.091,0,.13,.124,.03);
    panel(shell,.088,-.1,0,classic?.104:.118,pro?.101:.09,.018);
    for(let j=0;j<(pro?4:2);j++)panel(rubber,.098,-.122+j*.016,0,.075-j*.009,.007,.006);
    if(pro)for(const z of [-1,1])shield(p,shell,s*.054,-.061,z*.065,.026,.108,.02,0,-s*z*.38,z*s*.12)
   }
   return
  }
  const length=contour?.178:sport?.125:slider?.126:pro?.163:flexPad?.151:.146;
  blob(p,liner,0,0,0,.081,.084,.079);
  wrap(flexPad||leatt||pro?liner:rubber,length*.52,length,.074,.057);
  wrap(web,length-.014,flexPad?.026:sport?.023:.032,.063,.061);
  if(leatt){
   const mid=length*.61;
   wrap(strap,mid,.019,.068,.067,.51*s);
   wrap(strap,mid,.019,.07,.069,-.51*s)
  }else if(flexPad){
   wrap(strap,length-.029,.006,.064)
  }else{
   panel(carbon,.061,length-.012,.032,.049,.027,.014);
   panel(strap,.07,length-.012,.032,.032,.016,.006)
  }
  // 外凸的杯體與兩側翼包住肘尖，中央單獨保留乾淨的字標面。
  const w=sport?.109:contour?.141:.127;
  panel(liner,.069,0,0,w+.017,.137,.032);
  panel(shell,.087,.003,0,w,flexPad?.114:.111,.023);
  for(const edge of [-1,1]){
   const side=edge*(w*.5-.003);
   shield(p,slider?strap:shell,s*.052,.003,side,.063,.094,.021,0,edge*s*.63);
   if(pro){
    shield(p,carbon,s*.032,.008,edge*.078,.066,.078,.012);
    rod(p,steel,[s*.033,.003,edge*.079],[s*.033,.003,edge*.088],.016,.016,12);
    rod(p,rubber,[s*.033,.003,edge*.087],[s*.033,.003,edge*.09],.009,.009,8)
   }
   if(slider)panel(strap,.098,0,.051*edge,.016,.067,.014,edge*.16)
  }
  if(!slider&&!flexPad){
   const h=length-.041;
   panel(liner,.061,.049+h*.5,0,.112,h+.013,.024);
   panel(shell,.074,.049+h*.5,plus?.009:0,plus?.079:.092,h,.016,plus?.18:0)
  }
  if(flexPad||plus||pro){
   // 六邊通風格在外面，中央留給品牌字標。
   for(let j=0;j<5;j++)for(let n=-2;n<=2;n++){
    const z=.015*n+(j%2?.007:0),y=.048+j*.015;
    const x=y<.058?.099:flexPad?.069:.083;
    axle(p,flexPad?flex:rubber,s*x,y,z,.006,.006,6);
    if(pro)axle(p,0xe4611b,s*(x+.003),y,z,.0037,.002,6)
   }
  }else{
   const count=contour?4:classic?3:sport?1:2;
   for(let j=0;j<count;j++){
    const y=.069+j*.016;
    if(slider)panel(shell,.071,y,0,.063-j*.011,.013,.017);
    else if(classic)for(const z of [-1,1])panel(rubber,.082,y,z*.022,.032,.007,.005,z*.28);
    else panel(rubber,.082,y,0,.064-j*.008,.007,.005)
   }
  }
  if(classic||race||pro)for(const z of [-1,1])axle(p,steel,s*.099,-.035,z*.041,.004,.004,8);
  if(contour||pro)for(let i=-2;i<=2;i++)panel(rubber,.099,-.036,i*.017,.008,.015,.005,i*.1)
 }
 function knee(guard,s,suit,band,id){
  const soft=id==='3df',slim=soft||id==='titan-sport',dual=id==='dual'||id==='dual-pro';
  const hinged=dual||id==='sx1'||id==='titan-pro',pro=id==='dual-pro',tall=pro||id==='titan-race';
  const w=slim?.076:.086,h=tall?.103:.095;
  blob(guard,rubber,0,0,0,.091,.105,.097);
  shellBody(guard,suit,[[-.114,.013,w*.63,h*.63],[-.098,.013,w*.88,h*.9],[-.064,.013,w,h],[-.014,.008,w*.83,h*.9]],16);
  // 大腿束帶、膝窩和靴口間的伸縮片，各自跟隨屈膝角度。
  for(const y of soft?[-.064,.071]:[-.047,0,.058]){
   shield(guard,band,0,y,.082-.25*abs(y),.138,soft?.04:.024,.023,-y*6);
   shield(guard,carbon,s*.055,y,.088-.25*abs(y),.032,.019,.015,-y*6)
  }
  for(let j=0;j<(tall?3:2);j++)shield(guard,j?band:suit,0,-.06-.022*j,-.079,.133-j*.013,.027,.03,.19);
  if(soft){
   for(let j=-3;j<=3;j++)shield(guard,band,j*.016,.067,-.095+.004*abs(j),.009,.026,.011,0,-j*.16,-j*.12);
   return
  }
  for(const t of [-1,1]){
   shield(guard,band,t*.065,.009,-.084,.026,.1,.022,0,-t*.65,-t*.13);
   for(let j=0;j<(dual?5:3);j++)shield(guard,carbon,t*.065,-.013+j*.017,-.097,.019,.007,.005,0,-t*.68,-t*.17)
  }
  const slots=id==='titan-pro'?5:slim?2:3;
  for(let j=0;j<slots;j++)shield(guard,rubber,0,.056+j*.009,-.103+j*.004,.076-j*.01,.005,.013,-.28);
  if(id==='bionic-plus'||id==='sx1')for(const t of [-1,1])
   shield(guard,band,.033*t,-.033,-.109,.071,.011,.012,0,.13*t,.36*t);
  if(!hinged)return;
  shield(guard,pro?suit:carbon,s*.084,.003,-.02,.028,.163,.06,0,0,s*.076);
  for(const y of dual||id==='sx1'?[-.032,.035]:[0]){
   axle(guard,rubber,s*.081,y,-.019,.035,.021,10);
   axle(guard,band,s*.092,y,-.019,.025,.009,10);
   axle(guard,steel,s*.097,y,-.019,.013,.004,12);
   axle(guard,rubber,s*.1,y,-.019,.006,.003,6)
  }
  if(pro)for(let j=-1;j<=1;j++)shield(guard,suit,.035*j,.092,-.07,.033,.062,.021,-.42,0,.13*j)
 }
 function latch(p,s,x,y,z){
  // 扣帶先從靴面繞到外側。齒條、扣座、壓片和鉸釘各有獨立輪廓。
  const plate=(paint,h,d,w,offset,length)=>shield(p,paint,s*(x+h),y,z+offset,length,w,d,0,s*PI/2);
  plate(rubber,0,.014,.031,0,.074);
  plate(flex,.006,.009,.025,-.004,.063);
  plate(steel,.011,.007,.021,.004,.048);
  plate(carbon,.015,.004,.014,.01,.029);
  plate(iron30,.017,.004,.011,.02,.006);
  for(let i=0;i<4;i++)box(p,carbon,s*(x+.012),y,z-.036+i*.005,.003,.016,.002);
  axle(p,rubber,s*(x+.015),y,z-.009,.0075,.006,12);
  axle(p,steel,s*(x+.018),y,z-.009,.004,.003,8)
 }
 function boot(foot,shaft,s,suit,guard,id){
  // 腳尖與後跟硬殼、腳背活動區及中段腳踏接觸區。
  shellBody(foot,suit,[[-.205,-.042,.038,.018],[-.174,-.037,.048,.025],[-.12,-.029,.055,.027],[-.065,-.012,.058,.048],[-.027,.001,.056,.06],[.059,0,.054,.058],[.081,-.018,.046,.037]]);
  shellBody(foot,rubber,[[-.206,-.065,.039,.011],[-.156,-.064,.053,.011],[-.097,-.064,.057,.011],[.062,-.064,.055,.011],[.082,-.064,.044,.011]]);
  for(let j=0;j<11;j++){
   const z=-.19+j*.025;
   for(const d of [-1,1])box(foot,0x24292b,d*.023,-.077,z,j<2?.036:.046,.012,j>=5&&j<=7?.022:.015,0,(j%2?1:-1)*d*.14)
  }
  const modern=id==='tech10',leatt=id==='flexlock',fox=id==='instinct';
  // 保持踝樞軸、踏點和接地面不變。舊式縫底帶金屬包邊，模壓鞋頭則分成兩層。
  const gaerne=id==='sg12',srs=id==='crossfire',seven=id==='tech7',comp=id==='comp';
  const nose=id==='tech8'||gaerne?steel:fox||srs?guard:rubber;
  shellBody(foot,nose,[[-.209,-.048,.036,.012],[-.195,-.046,.047,.018],[-.166,-.044,.052,.016]]);
  if(id==='tech8'){
   for(let j=0;j<6;j++)shield(foot,ivory,s*.054,-.056,-.147+j*.026,.003,.004,.014)
  }else{
   shield(foot,guard,0,-.015,-.139,.079,.009,.048,-.177);
   if(leatt)for(let j=0;j<3;j++)box(foot,rubber,0,-.01,-.154+j*.012,.081,.005,.005,-.18)
  }
  shellBody(foot,suit,[[.018,.013,.057,.051],[.058,.004,.058,.058],[.084,-.012,.049,.04]]);
  box(foot,ivory,0,-.036,.078,.087,.024,.014);
  for(let j=0;j<4;j++)box(foot,rubber,0,-.011+j*.004,-.164+j*.013,.076,.01,.006,-.27);
  for(let j=0;j<3;j++)box(foot,flex,0,.019+j*.011,-.091+j*.012,.085,.01,.011,-.51);
  box(foot,ivory,0,.012,-.098,.102,.013,.03,-.48);
  latch(foot,s,.056,-.028,-.111);
  axle(foot,rubber,s*.053,.005,.003,.036,.02,12);
  axle(foot,ivory,s*.063,.005,.003,.026,.01,12);
  axle(foot,iron30,s*.069,.005,.003,.013,.005,10);
  // 筒身沿小腿；腳掌仍繞踝轉動。內側止滑片朝車身，避免扣件夾進車架。
  rod(shaft,suit,[0,.008,0],[0,.298,0],.057,.084,12);
  rod(shaft,rubber,[0,.281,0],[0,.311,0],.085,.084,12);
  const collar=modern||srs?kitTone(guard,0,id):guard;
  rod(shaft,collar,[0,.266,0],[0,.284,0],.085,.086,12);
  // 靴筒收在膝下。扣座和活動支架只向外突出，保留內側貼車的止滑面。
  const panel=fox?.145:modern?.134:leatt?.128:.121;
  const tilt=modern?.145:fox?.043:.088;
  shield(shaft,guard,0,.188,-.062,panel,.176,.037,tilt);
  if(gaerne){
   // SG12 外側雙段樞紐與長側梁。
   shield(shaft,carbon,s*.076,.135,.014,.024,.195,.048,-.21);
   for(const y of [.041,.128]){
    axle(shaft,steel,s*.084,y,.013,.028,.015,12);
    axle(shaft,rubber,s*.093,y,.013,.014,.008,10)
   }
   for(const t of [-1,1])shield(shaft,suit,t*.034,.191,-.084,.028,.136,.013,.089,0,-t*.31)
  }else if(srs){
   shield(shaft,suit,s*.07,.156,.035,.029,.197,.066,-.16);
   for(const y of [.065,.171])axle(shaft,steel,s*.081,y,.033,.022,.015,12);
   for(let j=0;j<3;j++)shield(shaft,carbon,0,.152+.041*j,-.084,.096,.017,.024,.1,0,s*.28);
   for(let j=0;j<4;j++)axle(foot,steel,s*.054,-.06,-.146+.047*j,.005,.007,8)
  }else if(seven){
   shield(shaft,carbon,s*.071,.099,0,.022,.135,.053,-.37);
   axle(shaft,suit,s*.08,.081,.006,.031,.015,10);
   axle(shaft,guard,s*.088,.081,.006,.014,.008,10);
   for(const t of [-1,1])shield(shaft,suit,t*.019,.207,-.087,.02,.13,.017,.08,0,-t*.09)
  }else if(comp){
   shield(shaft,suit,0,.171,-.082,.081,.101,.016,.08);
   for(const t of [-1,1])shield(shaft,guard,t*.021,.199,-.092,.054,.024,.014,.07,0,t*.36)
  }else if(modern){
   for(const side of [-1,1]){
    shield(shaft,suit,side*.034,.205,-.085,.043,.147,.015,.11,0,-.204*side);
    shield(shaft,rubber,side*.032,.198,.073,.022,.165,.012,-.1,0,side*.21)
   }
   axle(shaft,guard,s*.076,.096,0,.029,.019,10);
   axle(shaft,rubber,s*.086,.096,0,.015,.008,10)
  }else if(fox){
   shield(shaft,suit,0,.214,-.085,.084,.095,.013,.064,0,s*.27);
   shield(shaft,carbon,s*.071,.08,.019,.023,.138,.059,-.31);
   axle(shaft,guard,s*.077,.036,.013,.041,.016,12);
   axle(shaft,steel,s*.087,.036,.013,.016,.009,8)
  }else if(leatt){
   shield(shaft,carbon,s*.075,.083,.009,.024,.129,.054,.22);
   shield(shaft,guard,s*.086,.068,.006,.013,.051,.042,.22);
   for(let j=0;j<4;j++)shield(shaft,rubber,0,.242-j*.031,-.083,.084+j*.007,.011,.014,.09,0,-s*.2)
  }else{
   shield(shaft,suit,0,.223,-.085,.082,.065,.011,.088);
   for(let j=0;j<3;j++)shield(shaft,carbon,0,.135+j*.018,-.081,.07,.007,.008,.088)
  }
  // 腳背已有一扣。Tech 10 另兩扣，其餘三扣。
  const levels=gaerne?[.072,.169,.246]:srs?[.097,.176,.237]:seven?[.093,.152,.234]:comp?[.072,.143,.219]:modern?[.133,.242]:leatt?[.067,.145,.221]:fox?[.093,.17,.245]:[.083,.161,.239];
  for(const y of levels){
   const r=.057+y*.116;
   rod(shaft,rubber,[0,y-.012,0],[0,y+.012,0],r+.003,r+.003,12);
   shield(shaft,modern||srs?collar:guard,s*r*.73,y,-.049,.05,.019,.016,0,-s*.73,fox?s*.17:0);
   latch(shaft,s,r,y,leatt?.016:-.005)
  }
  if(leatt)shield(shaft,suit,s*.075,.279,.024,.023,.037,.081,0,.13*s);
  shield(shaft,rubber,-s*.071,.185,0,.022,.193,.091,0,0,.084*s);
  for(let j=0;j<6;j++)shield(shaft,flex,-s*(.076+j*.0024),.12+j*.026,0,.009,.009,.075,-.14,0,.084*s);
  shield(shaft,guard,0,.19,.069,.084,.15,.017,.09);
  for(let j=0;j<3;j++)shield(shaft,suit,0,.216-j*.02,.079,.058,.009,.006,0,0,.23*s);
  // 鞋底包邊跟隨前掌寬度，中央足弓留在踏桿位置。外側增加後跟硬殼的分層。
  const rim=kitTone(suit,.14),binding=kitTone(guard,-.31);
  shellBody(foot,rim,[[-.202,-.057,.04,.002],[-.162,-.055,.052,.003],[-.093,-.054,.057,.003],
   [-.033,-.053,.057,.004],[.061,-.054,.055,.004],[.08,-.055,.044,.003]],12);
  shield(foot,carbon,s*.048,-.019,.046,.017,.055,.059,.2,.12*s);
  for(let i=0;i<3;i++)shield(foot,binding,s*.056,-.036+.012*i,.048,.004,.006,.043,.24);
  axle(foot,rubber,s*.072,.005,.003,.007,.004,6);
  for(let i=0;i<3;i++){
   const z=-.176+i*.012;
   shield(foot,carbon,s*(.046+.002*i),-.043,z,.006,.013,.005,.32)
  }
  // 護脛板側邊壓筋、前踝波紋與靴口軟墊。避開內側止滑面。
  for(const side of [-1,1]){
   shield(shaft,binding,side*panel*.404,.184,-.075,.014,.158,.017,tilt,0,-side*.09);
   for(const y of [.136,.237]){
    const x=side*(panel*.405+(y-.184)*.09),z=-.084+(y-.184)*tilt;
    rod(shaft,steel,[x,y,z+.013],[x,y,z-.003],.006,.005,10);
    rod(shaft,rubber,[x,y,z-.003],[x,y,z-.004],.003,.003,6)
   }
  }
  for(let i=0;i<4;i++){
   shield(shaft,i%2?carbon:rubber,0,.05+.013*i,-.06-.003*i,.085+.005*i,.014,.019,-.22)
  }
  // 印字護片蓋過脛板的凸筋，字樣不會在每條扣帶上各出現一截。
  const badge=kitTone(gaerne||fox||modern||seven?suit:guard,0);
  badge.userData.dye.badge=true;
  shield(shaft,badge,0,.208,-.099,srs?.109:.112,srs?.12:.096,.013,tilt);
  if(gaerne||srs)shield(shaft,badge,0,.18,.088,.073,.175,.012,.045);
  rod(shaft,binding,[0,.292,0],[0,.298,0],.086,.086,16);
  rod(shaft,rubber,[0,.301,0],[0,.309,0],.086,.083,16);
  shield(shaft,carbon,0,.259,.081,.054,.084,.013,.05);
  shield(shaft,binding,0,.269,.089,.034,.048,.006,.05);
  for(let j=0;j<3;j++)shield(shaft,rubber,0,.257+.009*j,.093,.023,.004,.003);
  bake(shaft);bake(foot)
 }
 function glove(hand,s,coat,pad,id){
  const slim=id==='flexair',full=id==='fullbore',gel=id==='lite';
  shellBody(hand,coat,[[-.035,.024,.035,.012],[-.018,.03,.049,.016],[.014,.027,.05,.016],[.05,.017,.043,.018]]);
  // 手背位於局部 +Y，指端朝 -Z。保留掌心下方的握把與拉桿活動空間。
  const bomber=id==='bomber',thin=id==='radar',rib=id==='element',air=id==='air';
  if(bomber){
   for(let i=-1;i<=1;i++){
    const h=.044-.004*abs(i);
    blob(hand,rubber,.028*i,h,-.005,.023,.018,.028);
    blob(hand,pad,.028*i,h+.008,-.008,.018,.012,.019)
   }
  }else if(full){
   shellBody(hand,pad,[[-.02,.04,.04,.01],[-.008,.047,.048,.014],[.012,.044,.044,.01],[.027,.038,.031,.005]]);
   for(let j=-1;j<=1;j++)box(hand,rubber,j*.021,.059,-.004,.006,.005,.024,.18,0,j*.15)
  }else if(gel){
   for(const side of [-1,1])blob(hand,pad,.022*side,.044,0,.024,.014,.021)
  }
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.021,h=.044-.004*abs(j-1.5);
   if(bomber){
    box(hand,carbon,x,h-.005,-.026,.018,.013,.018,.43)
   }else if(thin){
    shield(hand,pad,x,h+.002,.01-.007*j,.015,.005,.012,.18,0,.27)
   }else if(rib){
    for(let k=0;k<3;k++)shield(hand,pad,x,h+.005-.002*k,.014-.016*k,.017,.008,.009,.13,0,.14)
   }else if(air){
    shield(hand,pad,x,h,-.014,.013,.008,.018,.27);
    for(let k=0;k<4;k++)box(hand,carbon,x,h+.004,.004+k*.006,.006,.003,.003,.15)
   }else if(slim){
    shield(hand,pad,x,h+.002,-.002,.013,.004,.024,.14);
    for(let k=0;k<3;k++)box(hand,rubber,x,.046,.012+k*.006,.008,.003,.002,.19)
   }else if(!gel&&!full){
    box(hand,rubber,x,h,-.005,.02,.009,.033,.14);
    shield(hand,pad,x,h+.006,-.007,.017,.006,.024,.12);
    for(let k=0;k<2;k++)box(hand,ivory,x,h+.01,-.014+k*.006,.011,.0018,.002,.12)
   }else if(full||j===1||j===2){
    shield(hand,pad,x,h-.002,-.023,.016,.011,.023,.49)
   }
  }
  const binding=kitTone(coat,-.49);
  // 手背上的指根伸縮片與手掌接縫。掌側與拇指虎口避開拉桿。
  for(const side of [-1,1]){
   pipe(hand,binding,[[side*.034,.029,-.033],[side*.045,.033,-.02],[side*.047,.031,.015],[side*.041,.026,.044]],.0025,6);
   for(let k=0;k<3;k++)shield(hand,carbon,side*.039,.036-k*.001,.012+.006*k,.014,.004,.002,.16,side*.31,-side*.28)
  }
  const insert=(paint,x,h,z,w,d,t,angle=0,slant=0)=>shield(hand,paint,x,h,z,w,d,t,PI/2+angle,0,slant);
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.021,y=.039-abs(j-1.5)*.002;
   insert(binding,x,y,-.024,.019,.021,.006,.42);
   for(let k=0;k<2;k++)insert(k?flex:carbon,x,y+.002+k*.002,-.029+k*.006,.014,.003,.003,.42);
   if(full||bomber||gel){
    const h=(bomber?.062:full?.061:.058)-.003*abs(j-1.5);
    insert(binding,x,h,-.008,.015,.014,.004,.18);
    for(const t of [-1,1])insert(rubber,x+t*.0035,h+.002,-.009,.0025,.009,.002,.18)
   }
  }
  const end=slim||thin?.063:gel||air?.07:.076;
  shellBody(hand,rubber,[[.029,.011,.049,.031],[.057,.006,.05,.037],[end,.004,.046,.032]],12);
  if(slim||gel){
   box(hand,slim?coat:pad,0,.042,.043,.082,.007,.009,-.09)
  }else{
   insert(coat,0,.041,.049,.089,.024,.01,.12);
   insert(carbon,s*.013,.047,.047,.054,.022,.006,.12);
   insert(binding,-s*.032,.047,.047,.014,.017,.004,.14);
   for(let k=-2;k<=2;k++)box(hand,flex,s*(.01+.008*k),.05,.056,.005,.002,.001);
   for(let j=0;j<3;j++)box(hand,ivory,s*(.003+j*.008),.051,.046,.003,.002,.013,-.12,s*.34)
  }
  insert(binding,0,.035,end-.007,.068,.006,.006,.26);
  // 跨指節會把一個字切成四塊。改用完整的掌背熱壓片，止於腕帶前緣。
  const badge=kitTone(coat,0);
  badge.userData.dye.badge=true;
  insert(badge,0,.047,.032,.081,.036,.011,-.07);
  insert(badge,0,.052,.035,.074,.026,.006,-.07);
 }
 function finger(limbs,tip){
  // 長度由拉桿逆運動學給定。止滑紋和指尖同一關節，彎曲時跟著移動。
  const part=group(limbs),r=tip?.0095:.0102;
  rod(part,tip?rubber:flex,[0,-.5,0],[0,.5,0],r,r*.92,8);
  for(let j=0;j<(tip?3:2);j++){
   const y=-.28+j*.23;
   rod(part,tip?0x8b9694:carbon,[0,y,0],[0,y+.069,0],r*1.035,r*1.035,8)
  }
  bake(part);return part
 }
 return {jersey,armor,fabric,elbow,knee,boot,glove,finger}
})();
