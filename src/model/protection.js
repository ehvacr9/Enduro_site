// 玩家護具。座標以公尺表示，前方為 -Z。各片和自己的關節合批，不改腳掌或拉桿的接觸點。
// 設計參照與取捨見 docs/rider-gear.md。車友仍使用 trail-rider 的簡化網格。
const riderGear=(()=>{
 const rubber=0x161b22,carbon=0x2e353e,flex=0x424d56,ivory=0xe6e8db;
 function armor(torso,suit,accent){
  // 後甲分段疊片，中央保留背號，兩側有排氣槽。胸甲與側翼包住軀幹。
  box(torso,rubber,0,.246,.127,.329,.36,.07,.06);
  shellBody(torso,carbon,[[.145,.29,.136,.121],[.169,.29,.133,.113],[.181,.29,.124,.106]],8);
  label(torso,'69','#fff9ec',0,.286,.185,.17,.14,0);
  for(let j=0;j<3;j++){
   box(torso,j===0?flex:carbon,0,.176-.043*j,.169-j*.002,.249-j*.021,.034,.027,-.15);
   box(torso,rubber,0,.178-.043*j,.183-j*.002,.135,.009,.004,-.15)
  }
  shellBody(torso,carbon,[[-.186,.316,.11,.082],[-.139,.31,.2,.145],[-.07,.327,.19,.118]]);
  for(const s of [-1,1]){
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
 function knee(guard,s,suit){
  blob(guard,rubber,0,0,0,.091,.105,.097);
  blob(guard,suit,0,.013,-.052,.086,.093,.064);
  for(let j=-1;j<=1;j++)box(guard,rubber,0,j*.02+.012,-.113,.086,.009,.011,.16*j);
  for(let j=0;j<2;j++)box(guard,flex,0,-.068-.028*j,-.078,.127-j*.014,.02,.028,.22);
  axle(guard,rubber,s*.08,0,-.019,.044,.021,10);
  axle(guard,suit,s*.092,0,-.019,.031,.009,10);
  axle(guard,steel,s*.097,0,-.019,.011,.004,8);
  bake(guard)
 }
 function latch(p,s,x,y,z){
  // 扣具在靴筒外側，拉帶從靴面繞到扣座。
  box(p,rubber,s*x,y,z,.014,.028,.067);
  box(p,steel,s*(x+.009),y,z,.007,.021,.05);
  box(p,carbon,s*(x+.014),y,z+.012,.005,.013,.02);
  axle(p,iron30,s*(x+.012),y,z-.016,.006,.012,8)
 }
 function boot(foot,shaft,s,suit,guard){
  // 腳尖與後跟硬殼、腳背活動區及中段腳踏接觸區。
  shellBody(foot,suit,[[-.205,-.042,.038,.018],[-.174,-.037,.048,.025],[-.12,-.029,.055,.027],[-.065,-.012,.058,.048],[-.027,.001,.056,.06],[.059,0,.054,.058],[.081,-.018,.046,.037]]);
  shellBody(foot,rubber,[[-.206,-.065,.039,.011],[-.156,-.064,.053,.011],[-.097,-.064,.057,.011],[.062,-.064,.055,.011],[.082,-.064,.044,.011]]);
  for(let j=0;j<11;j++){
   const z=-.19+j*.025;
   for(const d of [-1,1])box(foot,0x24292b,d*.023,-.077,z,j<2?.036:.046,.012,j>=5&&j<=7?.022:.015,0,(j%2?1:-1)*d*.14)
  }
  shellBody(foot,ivory,[[-.209,-.042,.036,.013],[-.195,-.039,.047,.024],[-.166,-.039,.052,.024]]);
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
  box(shaft,guard,0,.188,-.062,.121,.176,.037,.088);
  box(shaft,suit,0,.223,-.085,.082,.065,.011,.088);
  for(let j=0;j<3;j++){
   box(shaft,carbon,0,.135+j*.018,-.081,.07,.007,.008,.088);
   const y=.083+j*.078,r=.064+.007*j;
   rod(shaft,rubber,[0,y-.012,0],[0,y+.012,0],r+.003,r+.003,12);
   box(shaft,guard,s*r*.73,y,-.049,.05,.019,.016,0,-s*.73);
   latch(shaft,s,r,y,-.005)
  }
  box(shaft,rubber,-s*.071,.185,0,.022,.193,.091,0,0,.084*s);
  for(let j=0;j<6;j++)box(shaft,flex,-s*(.076+j*.0024),.12+j*.026,0,.009,.009,.075,-.14,0,.084*s);
  box(shaft,guard,0,.19,.069,.084,.15,.017,.09);
  for(let j=0;j<3;j++)box(shaft,suit,0,.216-j*.02,.079,.058,.009,.006,0,0,.23*s);
  bake(shaft);bake(foot)
 }
 function glove(hand,s,coat,pad){
  // 分離指節墊、彈性指縫、腕口包邊和短黏扣帶。
  shellBody(hand,coat,[[-.035,.024,.035,.012],[-.018,.03,.049,.016],[.014,.027,.05,.016],[.05,.017,.043,.018]]);
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.021,h=.044-.004*abs(j-1.5);
   box(hand,rubber,x,h,-.005,.02,.009,.033,.14);
   box(hand,pad,x,h+.005,-.007,.017,.006,.024,.12);
   for(let k=0;k<2;k++)box(hand,ivory,x,h+.008,-.014+k*.006,.011,.0018,.002,.12);
   box(hand,flex,x,.042,.017,.015,.005,.013,-.18)
  }
  shellBody(hand,rubber,[[.029,.011,.049,.031],[.057,.006,.05,.037],[.076,.004,.046,.032]],12);
  box(hand,coat,0,.041,.049,.089,.009,.022,-.13);
  box(hand,carbon,s*.013,.047,.047,.054,.006,.019,-.12);
  for(let j=0;j<3;j++)box(hand,ivory,s*(.003+j*.008),.051,.046,.003,.002,.013,-.12,s*.34)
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
 return {armor,elbow,knee,boot,glove,finger}
})();
