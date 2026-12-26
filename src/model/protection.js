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
  const bands=mesh360?[[0,base],[.18,carbon],[.26,trim],[.3,carbon],[.38,base],[.72,rubber],[.78,trim],[.94,carbon]]:
   fluid?[[0,base],[.25,trim],[.35,base],[.59,trim],[.62,base],[.67,trim],[.7,base],[.91,trim]]:
   wide?[[0,trim],[.21,base],[.58,carbon],[.63,trim],[.81,base],[.89,rubber]]:
   pro?[[0,carbon],[.19,trim],[.21,base],[.39,carbon],[.58,base],[.75,trim],[.78,base],[.92,carbon]]:
   classic?[[0,base],[.28,trim],[.36,base],[.4,trim],[.45,base],[.8,carbon],[.89,trim]]:
   fit?[[0,base],[.54,base],[.72,trim],[.76,base],[.84,base],[.94,trim]]:
   race?[[0,trim],[.13,carbon],[.17,base],[.52,trim],[.66,rubber],[.71,base],[.86,trim]]:
   [[0,base],[.32,trim],[.38,base],[.52,carbon],[.57,trim],[.82,base],[.88,flex]];
  const n=16;
  function ringPoint(j,t){
   const a=j*TAU/n;
   const taper=sin(t*PI);
   const ease=(wide?.009:pro?-.002:mesh360?.004:fluid?0:classic?.006:fit?-.004:race?.001:.003)*taper;
   // 內側與後側需避開 XR400 的收折踩發桿。車褲僅向外側放量。
   const inside=leg?1-smooth(0,.65,s*cos(a)):0;
   const r=mix(broad,narrow,t)+mix(ease,-.006*taper,inside);
   const slant=mesh360?.085*sin(a):fluid?-.122*cos(a)*s:wide?.034*cos(a*2):pro?.056*sin(3*a)*s:race?.105*cos(a)*s:fit?.041*sin(2*a):classic?0:.072*cos(a*2);
   return [r*cos(a),t-.5+slant*taper,r*sin(a)]
  }
  const patches=new Map();
  for(let k=0;k<bands.length;k++){
   const [lo,main]=bands[k],hi=bands[k+1]?.[0]??1;
   for(let j=0;j<n;j++){
    const side=cos(TAU*(j+.5)/n)*s;
    const edge=side>(fit?.38:.72);
    const inset=leg&&side<-.59&&lo>=.4;
    const color=mesh360&&side>.57?carbon:pro&&side>.43?(side>.91?trim:rubber):
     fluid&&side>.77&&lo<.5?base:inset?rubber:edge&&lo<.84?(race?carbon:fit?base:trim):main;
    if(!patches.has(color))patches.set(color,[]);
    const a=ringPoint(j,lo),b=ringPoint(j,hi),c=ringPoint(j+1,hi),e=ringPoint(j+1,lo);
    patches.get(color).push(...a,...b,...c,...a,...c,...e)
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
 function armor(torso,suit,accent,id){
  const classic=id==='180',fit=id==='flexair',race=id==='techstar';
  const width=classic||id==='element'?.235:fit||id==='sepro'?.213:.225;
  blob(torso,suit,0,.17,0,width,.306,.159);
  box(torso,suit,0,.315,0,.395,.241,.226);
  blob(torso,dark,0,.451,0,.111,.109,.104);
  // 各款共用胸背護具，領口、肩片、側網布與袖型依剪裁變化。
  if(id!=='ultraweld'){
   const h=fit||id==='sepro'?.012:id==='element'?.031:.024;
   const collar=rod(torso,fit?rubber:accent,[0,.428,0],[0,.428+h,0],.141,.128,16);
   collar.scale.z*=.86
  }
  // 後甲分段疊片，中央保留背號，兩側有排氣槽。胸甲與側翼包住軀幹。
  box(torso,rubber,0,.246,.127,.329,.36,.07,.06);
  shellBody(torso,carbon,[[.145,.29,.136,.121],[.169,.29,.133,.113],[.181,.29,.124,.106]],8);
  for(let j=0;j<3;j++){
   box(torso,j===0?flex:carbon,0,.176-.043*j,.169-j*.002,.249-j*.021,.034,.027,-.15);
   box(torso,rubber,0,.178-.043*j,.183-j*.002,.135,.009,.004,-.15)
  }
  shellBody(torso,carbon,[[-.186,.316,.11,.082],[-.139,.31,.2,.145],[-.07,.327,.19,.118]]);
  for(const s of [-1,1]){
   if(id==='360'){
    box(torso,carbon,s*.185,.223,.026,.093,.231,.19,0,0,-s*.086);
    for(let j=0;j<5;j++)box(torso,accent,s*.151,.103+.031*j,-.123,.087,.009,.014,0,s*.47,-s*.13)
   }else if(id==='fluid'){
    for(let j=0;j<3;j++)box(torso,accent,s*.115,.155-.031*j,-.147,.153,.014,.02,0,s*.3,-s*.33);
    box(torso,suit,s*.193,.38,-.06,.15,.063,.135,0,0,-s*.19)
   }else if(id==='element'){
    box(torso,accent,s*.148,.165,-.127,.094,.155,.033,0,s*.42,s*.2);
    box(torso,carbon,s*.184,.151,-.105,.043,.12,.03,0,s*.5,s*.2)
   }else if(id==='sepro'){
    for(let j=0;j<6;j++)box(torso,carbon,s*(.067+.016*j),.132,-.15+.004*j,.008,.105,.016,.02,s*.37,-s*.29);
    box(torso,accent,s*.221,.361,-.04,.096,.108,.13,0,0,-s*.4)
   }else if(classic){
    for(const h of [.131,.169,.207,.245])box(torso,flex,s*.213,h,-.043,.023,.021,.139,0,s*.32,.2*s);
    box(torso,ivory,s*.208,.412,-.094,.106,.022,.023,-.2,.08*s,.16*s)
   }else if(fit){
    box(torso,suit,s*.196,.395,.009,.18,.058,.191,0,.11*s,s*.09);
    for(let j=0;j<4;j++)box(torso,rubber,s*(.172+.024*j),.429,-.011,.012,.008,.093,0,s*.37)
   }else if(race){
    box(torso,accent,s*.113,.148,-.143,.18,.043,.032,0,.23*s,.39*s);
    box(torso,ivory,s*.131,.184,-.14,.118,.012,.03,0,.24*s,.39*s);
    box(torso,accent,s*.153,.2,.176,.029,.308,.018,.01,0,-s*.19)
   }else{
    for(let j=0;j<4;j++){
     box(torso,carbon,s*.222,.429-j*.012,-.077,.056,.006,.023,0,-.31*s,.3*s);
     box(torso,accent,s*.11,.119+j*.027,-.137,.111,.012,.018,0,.36*s,-.2*s)
    }
   }
   blob(torso,rubber,s*.184,.372,.009,.107,.079,.105);
   blob(torso,accent,s*.2,.395,.002,.102,.071,.111);
   box(torso,suit,s*.243,.45,.005,.019,.009,.102,0,.12*s,-.46*s);
   rod(torso,carbon,[s*.157,.31,.15],[s*.136,.438,.03],.03,.036);
   box(torso,accent,s*.136,.28,.165,.028,.212,.028,.06,0,-s*.055);
   box(torso,flex,s*.167,.264,.134,.052,.234,.04,0,s*.37);
   for(let j=0;j<6;j++)box(torso,rubber,s*.169,.18+j*.033,.155,.038,.013,.009,0,s*.37,.2*s);
   box(torso,accent,s*.084,.347,-.172,.153,.081,.025,0,.14*s,.22*s);
   for(let j=0;j<3;j++){
    box(torso,rubber,s*.079,.338+j*.018,-.188,.096,.008,.005,0,.14*s,.22*s);
    box(torso,carbon,s*.204,.161+j*.045,.008,.041,.037,.18,0,.06*s);
    box(torso,flex,s*.108,.187+j*.033,-.136,.133,.025,.031,0,.26*s)
   }
   box(torso,rubber,s*.182,.15,.094,.051,.043,.069,0,.51*s);
   box(torso,suit,s*.188,.15,.126,.044,.016,.026,0,.51*s)
  }
 }
 function elbow(limbs,s,accent){
  const guard=group(limbs);
  blob(guard,carbon,0,0,0,.079,.086,.076);
  blob(guard,accent,s*.029,-.012,.009,.064,.08,.072);
  for(let j=0;j<3;j++){
   box(guard,rubber,s*.086,j*.017-.022,0,.011,.008,.045,0,0,-s*.06);
   box(guard,carbon,s*(.019+j*.016),-.085,.007,.008,.014,.054,0,0,.22*s)
  }
  box(guard,carbon,s*.026,-.021,.073,.076,.026,.012,0,0,-.22*s);
  for(const h of [.073,.145])rod(guard,rubber,[0,h-.011,0],[0,h+.011,0],.069,.067,10);
  box(guard,flex,s*.057,.088,0,.022,.117,.082,0,0,.09*s);
  box(guard,accent,s*.067,.091,0,.008,.09,.023,0,0,.09*s);
  bake(guard);return guard
 }
 function knee(guard,s,suit,id){
  const slim=id==='flexair',broad=id==='iks',race=id==='techstar';
  blob(guard,rubber,0,0,0,.091,.105,.097);
  blob(guard,suit,0,.013,-.052,slim?.079:.086,broad?.102:.093,slim?.057:.064);
  if(id==='360'){
   for(const t of [-1,1])box(guard,carbon,t*.053,.013,-.103,.039,.117,.022,0,t*-.23,-t*.16);
   for(const y of [-.018,.011,.04])box(guard,rubber,0,y,-.116,.056,.008,.009)
  }else if(id==='fluid'){
   box(guard,ivory,0,.015,-.109,.104,.056,.014,0,0,-s*.38);
   box(guard,carbon,0,.02,-.12,.066,.015,.01,0,0,-s*.38)
  }else if(id==='element'){
   for(let j=-2;j<=2;j++)box(guard,carbon,0,.016+.022*j,-.112+.005*abs(j),.107-.012*abs(j),.012,.016,.14*j)
  }else if(id==='sepro'){
   for(let j=-1;j<=1;j++)box(guard,carbon,.032*j,.02,-.11,.014,.102,.013,0,0,.22*j)
  }else if(race){
   for(const side of [-1,1]){
    box(guard,carbon,.039*side,.022,-.105,.069,.037,.014,0,.13*side,.36*side);
    box(guard,ivory,.037*side,-.01,-.111,.071,.011,.008,0,.13*side,.36*side)
   }
  }else if(broad){
   for(let j=0;j<4;j++){
    box(guard,carbon,s*.043,.062-j*.033,-.096,.071,.024,.028,.04,-s*.28,-s*.26);
    box(guard,flex,-s*.04,.062-j*.033,-.096,.054,.024,.022,.04,s*.28,s*.26)
   }
  }else{
   for(let j=-1;j<=1;j++)box(guard,rubber,0,j*.02+.012,slim?-.106:-.113,slim?.053:.086,slim?.005:.009,.011,.16*j)
  }
  for(let j=0;j<2;j++)box(guard,flex,0,-.068-.028*j,-.078,.127-j*.014,.02,.028,.22);
  axle(guard,rubber,s*.08,0,-.019,.044,.021,10);
  axle(guard,suit,s*.092,0,-.019,slim?.023:.031,.009,10);
  axle(guard,steel,s*.097,0,-.019,.011,.004,8)
 }
 function latch(p,s,x,y,z){
  // 扣具在靴筒外側，拉帶從靴面繞到扣座。
  box(p,rubber,s*x,y,z,.014,.028,.067);
  box(p,steel,s*(x+.009),y,z,.007,.021,.05);
  box(p,carbon,s*(x+.014),y,z+.012,.005,.013,.02);
  axle(p,iron30,s*(x+.012),y,z-.016,.006,.012,8)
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
   for(let j=0;j<6;j++)box(foot,ivory,s*.054,-.056,-.147+j*.026,.003,.004,.014)
  }else{
   box(foot,guard,0,-.015,-.139,.079,.009,.048,-.177);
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
  rod(shaft,guard,[0,.266,0],[0,.284,0],.085,.086,12);
  // 靴筒收在膝下。扣座和活動支架只向外突出，保留內側貼車的止滑面。
  const panel=fox?.145:modern?.134:leatt?.128:.121;
  const tilt=modern?.145:fox?.043:.088;
  box(shaft,guard,0,.188,-.062,panel,.176,.037,tilt);
  if(gaerne){
   // SG12 外側雙段樞紐與長側梁。
   box(shaft,carbon,s*.076,.135,.014,.024,.195,.048,-.21);
   for(const y of [.041,.128]){
    axle(shaft,steel,s*.084,y,.013,.028,.015,12);
    axle(shaft,rubber,s*.093,y,.013,.014,.008,10)
   }
   for(const t of [-1,1])box(shaft,suit,t*.034,.191,-.084,.028,.136,.013,.089,0,-t*.31)
  }else if(srs){
   box(shaft,suit,s*.07,.156,.035,.029,.197,.066,-.16);
   for(const y of [.065,.171])axle(shaft,steel,s*.081,y,.033,.022,.015,12);
   for(let j=0;j<3;j++)box(shaft,carbon,0,.152+.041*j,-.084,.096,.017,.024,.1,0,s*.28);
   for(let j=0;j<4;j++)axle(foot,steel,s*.054,-.06,-.146+.047*j,.005,.007,8)
  }else if(seven){
   box(shaft,carbon,s*.071,.099,0,.022,.135,.053,-.37);
   axle(shaft,suit,s*.08,.081,.006,.031,.015,10);
   axle(shaft,guard,s*.088,.081,.006,.014,.008,10);
   for(const t of [-1,1])box(shaft,suit,t*.019,.207,-.087,.02,.13,.017,.08,0,-t*.09)
  }else if(comp){
   box(shaft,suit,0,.171,-.082,.081,.101,.016,.08);
   for(const t of [-1,1])box(shaft,guard,t*.021,.199,-.092,.054,.024,.014,.07,0,t*.36)
  }else if(modern){
   for(const side of [-1,1]){
    box(shaft,suit,side*.034,.205,-.085,.043,.147,.015,.11,0,-.204*side);
    box(shaft,rubber,side*.032,.198,.073,.022,.165,.012,-.1,0,side*.21)
   }
   axle(shaft,guard,s*.076,.096,0,.029,.019,10);
   axle(shaft,rubber,s*.086,.096,0,.015,.008,10)
  }else if(fox){
   box(shaft,suit,0,.214,-.085,.084,.095,.013,.064,0,s*.27);
   box(shaft,carbon,s*.071,.08,.019,.023,.138,.059,-.31);
   axle(shaft,guard,s*.077,.036,.013,.041,.016,12);
   axle(shaft,steel,s*.087,.036,.013,.016,.009,8)
  }else if(leatt){
   box(shaft,carbon,s*.075,.083,.009,.024,.129,.054,.22);
   box(shaft,guard,s*.086,.068,.006,.013,.051,.042,.22);
   for(let j=0;j<4;j++)box(shaft,rubber,0,.242-j*.031,-.083,.084+j*.007,.011,.014,.09,0,-s*.2)
  }else{
   box(shaft,suit,0,.223,-.085,.082,.065,.011,.088);
   for(let j=0;j<3;j++)box(shaft,carbon,0,.135+j*.018,-.081,.07,.007,.008,.088)
  }
  // 腳背已有一扣。Tech 10 另兩扣，其餘三扣。
  const levels=gaerne?[.072,.169,.246]:srs?[.097,.176,.237]:seven?[.093,.152,.234]:comp?[.072,.143,.219]:modern?[.133,.242]:leatt?[.067,.145,.221]:fox?[.093,.17,.245]:[.083,.161,.239];
  for(const y of levels){
   const r=.057+y*.116;
   rod(shaft,rubber,[0,y-.012,0],[0,y+.012,0],r+.003,r+.003,12);
   box(shaft,modern?suit:guard,s*r*.73,y,-.049,.05,.019,.016,0,-s*.73,fox?s*.17:0);
   latch(shaft,s,r,y,leatt?.016:-.005)
  }
  if(leatt)box(shaft,suit,s*.075,.279,.024,.023,.037,.081,0,.13*s);
  box(shaft,rubber,-s*.071,.185,0,.022,.193,.091,0,0,.084*s);
  for(let j=0;j<6;j++)box(shaft,flex,-s*(.076+j*.0024),.12+j*.026,0,.009,.009,.075,-.14,0,.084*s);
  box(shaft,guard,0,.19,.069,.084,.15,.017,.09);
  for(let j=0;j<3;j++)box(shaft,suit,0,.216-j*.02,.079,.058,.009,.006,0,0,.23*s);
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
    box(hand,pad,x,h+.002,.01-.007*j,.015,.005,.012,.18,0,.27)
   }else if(rib){
    for(let k=0;k<3;k++)box(hand,pad,x,h+.005-.002*k,.014-.016*k,.017,.008,.009,.13,0,.14)
   }else if(air){
    box(hand,pad,x,h,-.014,.013,.008,.018,.27);
    for(let k=0;k<4;k++)box(hand,carbon,x,h+.004,.004+k*.006,.006,.003,.003,.15)
   }else if(slim){
    box(hand,pad,x,h+.002,-.002,.013,.004,.024,.14);
    for(let k=0;k<3;k++)box(hand,rubber,x,.046,.012+k*.006,.008,.003,.002,.19)
   }else if(!gel&&!full){
    box(hand,rubber,x,h,-.005,.02,.009,.033,.14);
    box(hand,pad,x,h+.006,-.007,.017,.006,.024,.12);
    for(let k=0;k<2;k++)box(hand,ivory,x,h+.01,-.014+k*.006,.011,.0018,.002,.12)
   }else if(full||j===1||j===2){
    box(hand,pad,x,h-.002,-.023,.016,.011,.023,.49)
   }
  }
  const end=slim||thin?.063:gel||air?.07:.076;
  shellBody(hand,rubber,[[.029,.011,.049,.031],[.057,.006,.05,.037],[end,.004,.046,.032]],12);
  if(slim||gel){
   box(hand,slim?coat:pad,0,.042,.043,.082,.007,.009,-.09)
  }else{
   box(hand,coat,0,.041,.049,.089,.009,.022,-.13);
   box(hand,carbon,s*.013,.047,.047,.054,.006,.019,-.12);
   for(let j=0;j<3;j++)box(hand,ivory,s*(.003+j*.008),.051,.046,.003,.002,.013,-.12,s*.34)
  }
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
 return {armor,fabric,elbow,knee,boot,glove,finger}
})();
