// 玩家與林道車友共用外殼、護顎和風鏡。所有零件隨頭部一起轉動，合併成一個網格。
function enduroHelmet(head,shell,trim,ice=false,dye=null){
 const graphite=0x232a31,rubber=0x10151a,edge=0xe6e9dd,strap=dye?.band??0x303842;
 const lens=dye?.lens??(ice?[0x126d91,0x269ec2,0x97ebee]:[0xc34e1a,0xff9c23,0xffde71]);
 shellBody(head,shell,[[-.18,.075,.084,.064],[-.128,.038,.153,.132],
  [-.042,.018,.187,.184],[.042,.017,.189,.188],[.126,.021,.158,.158],
  [.186,.016,.108,.109],[.214,.018,.046,.054]],16);
 shellBody(head,graphite,[[-.197,-.014,.113,.07],[-.156,-.025,.158,.087],[-.069,-.03,.18,.093]]);
 // 中脊、帽簷下緣與側面固定座。
 shellBody(head,trim,[[-.334,.108,.119,.009],[-.263,.115,.165,.017],[-.167,.116,.19,.025],[-.055,.09,.172,.027]]);
 shellBody(head,rubber,[[-.33,.101,.111,.007],[-.251,.102,.152,.015],[-.143,.092,.171,.014]]);
 shellBody(head,shell,[[-.326,.117,.033,.004],[-.169,.143,.069,.009],[-.096,.15,.085,.014]]);
 for(const s of [-1,1]){
  const x=s*.177;
  fair(head,trim,[[-.043,.041],[.038,.03],[.202,.111],[.12,.122]],.014,x,.002);
  axle(head,graphite,x,.066,-.05,.023,.035,10);
  axle(head,chrome,s*.197,.066,-.05,.012,.006,8);
  shellBody(head,trim,[[-.122,.136,.028,.02,s*.068],[-.011,.185,.032,.021,s*.069],
   [.093,.16,.035,.03,s*.076],[.171,.103,.026,.026,s*.068]],7);
  box(head,rubber,s*.074,.177,.098,.041,.02,.059,.54);
  box(head,graphite,s*.07,.105,.18,.05,.028,.015,-.51);
  box(head,rubber,s*.093,.131,-.213,.036,.009,.084,.035,0,s*.16)
 }
 // 向前突出的護顎，帶網格進風口、下緣護條及兩側側孔。
 shellBody(head,trim,[[-.288,-.121,.065,.037],[-.236,-.123,.123,.056],[-.111,-.111,.159,.057],[.05,-.098,.143,.036]]);
 shellBody(head,graphite,[[-.297,-.119,.044,.028],[-.284,-.118,.072,.04],[-.255,-.116,.078,.038]],8);
 for(let i=-2;i<=2;i++)box(head,steel,i*.016,-.118,-.297,.005,.037-.005*abs(i),.006);
 for(const s of [-1,1]){
  pipe(head,rubber,[[s*.043,-.15,-.284],[s*.116,-.162,-.204],[s*.14,-.143,-.07],[s*.116,-.134,.066]],.009,5);
  box(head,graphite,s*.141,-.112,-.174,.012,.032,.076,-.12,s*.32);
  for(let i=0;i<3;i++)box(head,shell,s*(.139+.007*i),-.113+.003*i,-.194+.022*i,.012,.031,.007,.36,s*.32)
 }
 // 環繞式鏡帶和多層弧面。用同一段鼻樑切口對齊泡棉、框邊及鏡片。
 function ribbon(radius,begin,end,n,point,color){
  const pos=[],idx=[];
  for(let i=0;i<=n;i++){
   const a=mix(begin,end,i/n),[lo,hi]=point(a);
   for(const y of [lo,hi])pos.push(radius*sin(a),y,-(radius+.027)*cos(a));
   const j=i*2;
   if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  mesh(head,g,color)
 }
 // 後頸收邊和後排氣口，追車視角可見。
 shellBody(head,graphite,[[.028,-.149,.126,.018],[.114,-.132,.115,.018],[.181,-.082,.068,.013]]);
 for(const s of [-1,1]){
  box(head,graphite,s*.053,.072,.195,.057,.014,.013,-.47,s*.22);
  box(head,trim,s*.054,.061,.197,.06,.007,.009,-.47,s*.22)
 }
 ribbon(.197,.96,TAU-.96,28,()=>[-.048,.013],rubber);
 ribbon(.199,.97,TAU-.97,28,()=>[-.04,.006],strap);
 ribbon(.201,.98,TAU-.98,28,()=>[-.037,-.027],dye?edge:trim);
 for(const s of [-1,1]){
  box(head,rubber,s*.132,-.018,.171,.047,.07,.021,0,s*.66);
  box(head,steel,s*.139,-.018,.18,.029,.045,.008,0,s*.66);
  box(head,strap,s*.142,-.018,.183,.035,.031,.009,0,s*.66)
 }
 const border=a=>.035*(1-smooth(.01,.24,abs(a)))+.02*smooth(.75,1,abs(a));
 const brow=a=>.044-.02*a*a;
 ribbon(.211,-1.12,1.12,28,a=>[-.094+border(a),brow(a)+.017],rubber);
 ribbon(.217,-1.07,1.07,28,a=>[-.084+border(a),brow(a)+.01],edge);
 ribbon(.22,-1,1,32,a=>[-.077+border(a),brow(a)+.004],graphite);
 const lines=[0,.39,.84,1];
 for(let i=0;i<3;i++)ribbon(.224,-.93,.93,32,a=>{
  const at=t=>mix(-.067+border(a),brow(a)-.004,t);
  return [at(lines[i]),at(lines[i+1])]
 },lens[i]);
 ribbon(.225,-.66,-.12,12,a=>[.033+.026*a,.04+.023*a],ice?0xc6f9ff:0xffedba);
 for(const s of [-1,1]){
  rod(head,chrome,[s*.15,-.018,-.18],[s*.16,-.018,-.201],.009,.009,6);
  box(head,dye?strap:trim,s*.188,-.018,-.117,.024,.055,.041,0,-s*1.05)
 }
 shellBody(head,graphite,[[-.273,-.079,.044,.009],[-.255,-.062,.034,.032],[-.231,-.06,.025,.015]],6);
 bake(head)
}
