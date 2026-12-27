// 商品與造型取捨見 docs/kit-graphics.md。共用一張遮罩，品牌輪廓由路徑與字形組成。
// 座標單位為一格 320 × 160。R 是淺色面，G 是深色邊，B 是標誌的特殊色。
const kitMarks=(()=>{
 const fox=1,foxType=2,star=3,astars=4,oneal=5,boxO=6,airoh=7,leatt=8,five=9,acerbis=10,
  percent=11,oakley=12,scott=13,spy=14,tld=15,script=16,gaerne=17,sidi=18,ten=19,
  toe=20,comp=21,oval=22,arrow=23,carbon=24;
 let sheet;
 function texture(){
  if(sheet)return sheet;
  const canvas=document.createElement('canvas');
  canvas.width=1280;canvas.height=1120;
  const c=canvas.getContext('2d'),light='#f00',dark='#0f0',spot='#00f';
  const tile=(slot,draw)=>{
   const i=slot-1;c.save();c.translate(i%4*320,Math.floor(i/4)*160);
   c.beginPath();c.rect(4,4,312,152);c.clip();c.lineJoin='round';draw();c.restore()
  };
  function art(d,fill=light,border=5,edge=dark){
   const p=new Path2D(d);
   if(border){c.strokeStyle=edge;c.lineWidth=border;c.stroke(p)}
   c.fillStyle=fill;c.fill(p,'evenodd')
  }
  function word(text,x,y,w,h,skew=.18,fill=light,edge=dark,font='900 100px "Arial Black", Arial, sans-serif'){
   c.save();c.font=font;c.textAlign='center';c.textBaseline='alphabetic';
   const m=c.measureText(text),height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||72;
   c.translate(x,y);c.transform(1,0,-skew,1,0,0);c.scale(w/m.width,h/height);
   const baseline=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2||34;
   c.lineWidth=10;c.strokeStyle=edge;c.strokeText(text,0,baseline);
   c.lineWidth=2;c.strokeStyle=fill;c.strokeText(text,0,baseline);c.fillStyle=fill;c.fillText(text,0,baseline);
   c.restore()
  }
  tile(fox,()=>{
   // 尖耳、負形眉線與下顎。兩側各自反射，字標始終正讀。
   for(let side=0;side<2;side++){
    c.save();if(side){c.translate(320,0);c.scale(-1,1)}
    art('M161 24 138 26 105 11 117 51 72 69 57 88 94 87 84 96 109 102 100 109 127 117 118 121 160 148 161 124 139 110 147 101 117 87 128 81 95 77 122 62 127 70 149 63 160 74',light,7);
    art('M122 28 144 37 151 51 133 48Z M135 76 156 80 154 95Z',dark,0);c.restore()
   }
   art('M149 119 160 125 172 119 166 135 160 139 153 134Z',dark,0)
  });
  tile(foxType,()=>{
   art('M27 31H115L109 54H57L53 70H95L89 91H47L38 128H6Z M120 31H196Q214 31 208 54L195 106Q190 128 171 128H103Q90 128 94 111L110 46Q113 31 120 31ZM139 55 127 103H161L173 55Z M211 31H249L260 56 283 31H316L269 81 294 128H254L241 102 217 128H181L231 76Z')
  });
  tile(star,()=>{
   art('M13 96 115 60 138 15 166 46 294 19 207 69 305 86 197 99 215 145 160 111 77 147 109 108 36 123 97 88Z M112 87 149 70 180 62 163 80 209 88 171 92 177 107 155 95 124 110 142 90Z',light,7);
   art('M38 98 92 88 69 103Z',light,0)
  });
  tile(astars,()=>word('alpinestars',160,80,287,54,.28));
  tile(oneal,()=>{
   word('O’NEAL',160,82,279,78,.23);
   art('M16 122 145 122 15 131Z M299 38 172 38 303 30Z',light,2)
  });
  tile(boxO,()=>{
   art('M24 24H307L286 114H11Z',spot,6);
   word('O’NEAL',160,69,249,56,.22,light,spot);word('MX BRAND',157,132,140,16,.16)
  });
  tile(airoh,()=>{
   word('AIROH',160,83,269,74,.22);
   art('M23 85 101 15 80 65 76 45Z M292 74 312 43 291 116 276 116Z',spot,3)
  });
  tile(leatt,()=>word('LEATT',160,80,282,78,.14));
  tile(five,()=>{word('LEATT',160,63,278,68,.14);word('FIVE · FIVE',156,119,133,19,.16)});
  tile(acerbis,()=>{
   word('ACERBIS',160,81,284,65,.22);
   art('M30 122H292L98 129Z',light,3)
  });
  tile(percent,()=>{
   art('M34 20H311L285 140H8Z',light,6);
   word('100%',160,80,230,84,.18,dark,light)
  });
  tile(oakley,()=>art('M14 80C14 -4 306 -4 306 80C306 164 14 164 14 80Z M63 80C63 145 257 145 257 80C257 15 63 15 63 80Z',light,7));
  tile(scott,()=>{
   art('M21 62 91 21 75 57 38 75 66 75 39 114 10 134 25 96 47 86 12 85Z');
   word('SCOTT',196,80,207,58,.17)
  });
  tile(spy,()=>{
   word('SPY',122,80,189,72,0);art('M245 28H274V64H308V96H274V132H245V96H209V64H245Z',spot,5)
  });
  tile(tld,()=>{
   art('M88 35 158 10 234 32 219 108 159 150 100 112Z M100 41 158 21 220 41 209 102 159 138 110 104Z',light,6);
   word('TLD',159,75,105,54,.16);word('81',159,115,33,17,.16)
  });
  tile(script,()=>{
   word('Troy Lee',160,59,265,76,.24,light,dark,'bold italic 100px "Segoe Script", cursive');
   art('M30 119 291 98 107 120Z',light,3);word('D E S I G N S',185,133,165,16,.23)
  });
  tile(gaerne,()=>art('M240 55H191Q192 39 167 40Q132 40 122 81Q112 122 147 122Q179 122 183 96H147L155 70H236L215 135Q166 153 119 144Q61 134 79 75Q103 9 178 13Q242 14 240 55Z',light,8));
  tile(sidi,()=>{
   art('M20 38Q45 12 81 36Q106 57 90 79L38 136Q28 94 65 62Q47 45 20 73Z',spot,6);
   word('SIDI',201,80,192,72,.23)
  });
  tile(ten,()=>{word('10 SRS',160,58,229,66,.21);word('O’NEAL',160,119,178,34,.2,spot)});
  tile(toe,()=>word('5.5',158,80,184,82,.22));
  tile(comp,()=>word('COMP',160,80,264,71,.15));
  tile(oval,()=>{
   art('M9 88C21 -1 310 -6 310 73C310 157 5 172 9 88Z',light,7);
   word('AIROH',160,80,227,61,.2,dark,light)
  });
  tile(arrow,()=>art('M40 134 155 18H280L212 134H158L209 49H177L97 134Z M119 134 165 85H182L154 134Z',light,7));
  tile(carbon,()=>{word('04',156,64,193,82,.18);word('LEATT',157,127,159,25,.18)});
  tile(25,()=>{
   // Cyclops 的大眼與放射線，三色遮罩分開處理眼白、瞳孔與螢光色。
   art('M15 36 72 46 47 12 116 40 113 12 165 34 205 9 201 40 273 12 248 48 308 39 276 71 308 111 221 107 220 144 176 115 149 147 115 117 53 145 69 111 14 121 46 78Z',spot,7);
   art('M29 77Q137 -24 293 75Q179 178 29 77Z',light,13);
   art('M108 76A52 48 0 1 0 212 76A52 48 0 1 0 108 76',spot,8);
   art('M132 76A28 34 0 1 0 188 76A28 34 0 1 0 132 76',dark,0);
   art('M139 58A10 9 0 1 0 159 58A10 9 0 1 0 139 58',light,0)
  });
  tile(26,()=>word('AIR',160,80,198,89,.19,spot));
  tile(27,()=>{word('4.5',114,84,128,75,.16);word('LITE',231,94,100,42,.16)});
  tile(28,()=>{
   // 自繪漫畫式面罩。粗墨線、鋸齒與套色邊緣保留小尺寸辨識度。
   art('M6 31 45 37 22 8 106 31 121 8 167 41 202 12 198 37 277 10 265 41 315 23 272 79 302 113 227 105 184 146 166 126 126 154 108 123 26 135 46 95 9 83 52 70Z',spot,6);
   art('M44 22 144 45 198 40 272 14 234 77 249 111 187 139 119 141 67 113 82 82Z',dark,7);
   art('M73 46 148 69 124 86 95 76Z M171 69 249 42 221 77 191 85Z',light,0);
   art('M98 53 118 56 123 73 109 70Z M206 56 226 52 216 69 201 77Z',spot,0);
   art('M69 86 104 108 118 94 161 115 186 94 211 104 246 82 219 122 191 114 167 136 130 115 107 122Z',light,0)
  });
  sheet=new T.CanvasTexture(canvas);
  sheet.anisotropy=2;
  return sheet
 }
 // [主標，次標]。每一欄對應 kitModels 的產品次序，同品牌可採不同版面。
 const head=[[oneal,boxO],[oneal,ten],[oval,airoh],[airoh,oval],[leatt,leatt],[leatt,carbon],[acerbis,arrow],[acerbis,arrow]];
 const band=[[percent],[percent],[oakley],[leatt],[scott],[spy],[fox],[percent]];
 const top=[[fox,foxType],[fox,foxType],[star,astars],[five,leatt],[foxType,fox],[star,astars],[oneal,oneal],[script,tld]];
 const legs=[[foxType,fox],[fox,foxType],[star,astars],[leatt,five],[foxType,fox],[star,astars],[oneal,oneal],[script,tld]];
 const boots=[[star,star],[star,astars],[fox,foxType],[leatt,toe],[gaerne,gaerne],[sidi,sidi],[star,star],[fox,comp]];
 const hands=[[fox,foxType],[fox,fox],[star,astars],[leatt,27],[fox,foxType],[star,astars],[oneal,oneal],[tld,script]];
 const marks=[head,band,top,legs,boots,hands];
 const panels={helmet:1,chest:3,upper:4,sleeve:5,thigh:6,shaft:7,boot:8,flatGlove:9,kickGrip:9,grip:9};
 const category=[-1,0,1,2,2,2,3,4,4,5];
 function stamp(g,piece,id,goggles,side){
  const labels=new Uint8Array(g.attributes.position.count*4);
  function spec(panel,model){
   const i=category[panel],n=kitModels[i].findIndex(m=>m.id===model);
   const [main,alt=main]=marks[i][n];
   return [main,alt,panel+(side<0?16:0),n+1]
  }
  const panel=panels[piece];
  if(panel){
   const base=spec(panel,id);
   if(panel===1){
    // 帽殼與鏡帶共用網格，分開選型。鏡片、內襯和非染色的進氣口留白。
    const strap=spec(2,goggles),split=g.index.getX(g.userData.eyeStart);
    g.userData.printAreas=[[0,id,0,split],[1,goggles,split,g.attributes.position.count]];
    for(const [a,b] of g.userData.shellInk)for(let v=a;v<b;v++)labels.set(base,v*4);
    for(const [{zone},a,b] of g.userData.dyes){
     if(zone===2)continue;
     for(let v=a;v<b;v++)labels.set(zone===3?strap:base,v*4)
    }
   }else{
    g.userData.printAreas=[[category[panel],id,0,g.attributes.position.count]];
    for(let i=0;i<labels.length;i+=4)labels.set(base,i)
   }
  }
  g.setAttribute('kitStamp',new T.BufferAttribute(labels,4))
 }
 // 暗色印墨要在整塊標誌上保持一致，不能按單一像素底色反相。
 function finish(g,colors,previous){
  const attr=g.attributes.kitStamp;
  if(!attr||!g.userData.printAreas)return;
  for(const [part,id,a,b] of g.userData.printAreas){
   const main=colors[2*part],accent=colors[2*part+1];
   if(previous&&previous[2*part]===main&&previous[2*part+1]===accent)continue;
   const paint=kitFinishes[part][id].find(p=>p.main===main&&p.accent===accent);
   // Tech 8、10、7 和 Instinct 的護脛外蓋與靴身同色。
   const useTrim=part===1||part===4&&!['tech8','tech10','tech7','instinct','sg12'].includes(id);
   const c=useTrim?accent:main;
   const pale=(c>>16)*.26+(c>>8&255)*.63+(c&255)*.11>173;
   // 04 只見於碳黑白實品照。較早的碳纖款改以銅橙色字標辨識。
   const edition=part===0&&id==='moto-95'&&paint?.id==='carbon-white'?5:
    part===0&&id==='moto-95'&&paint?.id==='carbon'?6:part===5&&paint?.id==='cyclops'?1:part===2&&paint?.id==='villain'?2:
    part===2&&id==='flexair'&&paint?.id==='grid'?3:part===3&&id==='sepro'&&paint?.id==='stripes'?4:0;
   const flags=(pale?16:0)+32*edition;
   const bytes=attr.array;
   if((bytes[4*a+3]&240)===flags)continue;
   for(let i=4*a+3;i<4*b;i+=4)bytes[i]=(bytes[i]&15)+flags;
   attr.needsUpdate=true
  }
 }
 return {texture,stamp,finish}
})();

// 在移動關節之前定位標誌，合批後不會在握把、關節或相鄰網格留下貼花。
const kitSignatureGLSL=`
 vec3 piece=kitLocal.xyz;
 vec4 stamp=floor(stampInfo+.5);
 float field=mod(stamp.z,16.);
 float side=stampInfo.z>15.?-1.:1.;
 float mainMark=stamp.x,altMark=stamp.y,design=mod(stamp.w,16.),edition=floor(stamp.w/32.);
 vec3 hat=vec3(piece.x,mat2(.97803,-.20846,.20846,.97803)*piece.yz);
 float lateral=abs(piece.x);
 float motif=floor(kitInk.w+.5);
`;
// 依每片剪裁重建色帶。薄型印花使用螢幕微分平滑邊界，避免遠處抖動。
const kitPatternGLSL=`
 if(motif>.5){
  vec3 ink=floor(kitInk.rgb/16.)/15.,trim=mod(kitInk.rgb,16.)/15.;
  ink*=ink;
  trim*=trim;
  vec2 uv=vec2(abs(cloth.x)+.81*cloth.z,cloth.y-.28*cloth.z);
  bool cap=field==1.,band=field==2.,chest=field==3.,pants=field==6.;
  if(cap){
   // 側面以帽簷鎖點到後腦的方向為軸，頂部改沿帽脊延伸。
   float top=smoothstep(.075,.156,hat.y);
   uv=vec2(hat.z,mix(hat.y,abs(hat.x)+.065,top))*6.8;
  }else if(band){
   uv=vec2(atan(hat.z,abs(hat.x))*3.8,(hat.y+.009)*24.);
  }else if(chest){
   uv=vec2(lateral*5.,(piece.y-.092)*4.3);
  }else{
   uv=vec2((cloth.x*side+.49*cloth.z)*7.,piece.y*1.6);
  }
  float w=clamp(max(fwidth(uv.x),fwidth(uv.y)),.002,.16);
  float fade=1.-smoothstep(.09,.36,max(fwidth(uv.x),fwidth(uv.y)));
  float line=uv.y-.38*uv.x;
  float pattern=0.,edge=0.;
  vec3 base=diffuseColor.rgb;
  if(motif==1.){
   vec2 cell=uv*3.,size=vec2(1.,1.73205);
   vec2 a=mod(cell,size)-.5*size,b=mod(cell+.5*size,size)-.5*size;
   vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
   float rim=max(h.x,dot(h,vec2(.5,.866)));
   float slash=abs(uv.y-.29*uv.x-.29);
   pattern=mix(.44*smoothstep(.42-w,.48+w,rim),1.,1.-smoothstep(.11,.13+w,abs(slash-.38)));
   edge=1.-smoothstep(.029,.047+w,abs(slash-.19));
  }else if(motif==2.&&design==1.&&!cap){
   // FOX 180 Shield，橙黃漸層止於黑色的側片。
   base=mix(vec3(1.,.117,.004),vec3(1.,.928,.013),smoothstep(-.52,.91,chest?uv.y:-uv.y));
   pattern=smoothstep(.73,.87,uv.x+.19*uv.y);
  }else if(motif==5.){
   vec2 tile=abs(fract(uv*5.)-.5);
   float rim=max(tile.x,tile.y);
   pattern=.22*smoothstep(.425-w,.49+w,rim);
   if(design==2.&&!chest&&!pants)base=mix(vec3(1.,.09,.002),vec3(1.,.78,.014),smoothstep(-.8,.7,uv.y));
  }else if(motif==6.){
   float wave=uv.y*2.75+.32*sin(uv.x*5.+uv.y*1.9)+.058*sin(uv.x*12.+uv.y*11.);
   float stripe=abs(fract(wave)-.5);
   if(!band)base=mix(base,vec3(.57,1.,.015),smoothstep(.025,.13,sin(4.*uv.x-3.*uv.y+.7)));
   pattern=1.-smoothstep(.027,.13+w+.18*abs(sin(uv.x*4.)),stripe);
  }else if(motif==4.){
   vec2 grid=uv*2.7;
   pattern=mod(floor(grid.x)+floor(grid.y),2.);
  }else if(motif==7.){
   vec2 bend=vec2(uv.x,uv.y+.1*abs(sin(uv.x*5.)));
   float dots=length(fract(bend*13.)-.5);
   pattern=max(.67*(1.-smoothstep(.13,.23+w,dots)),step(.74,fract(line+1.25*abs(fract(uv.x*2.)-.5))));
   trim=mix(vec3(.87,.019,.004),vec3(1.,.67,.01),step(.56,bend.y));
   edge=1.-smoothstep(.025,.05+w,abs(fract(line)-.26));
  }else if(motif==10.){
   vec2 weave=floor(uv*28.);
   pattern=.43*step(1.5,mod(weave.x+weave.y,4.))*(1.-smoothstep(.013,.032,w));
   edge=1.-smoothstep(.012,.024+w,abs(line+.38));
  }else if(motif==11.){
   float offset=chest?uv.x:uv.y+.34;
   base=mix(base,vec3(.99,.165,.008),smoothstep(.48,.82,offset));
   trim=vec3(.24,.91,.92);
   edge=1.-smoothstep(.016,.03+w,abs(offset-.42));
  }else if(motif==12.){
   ink=vec3(.96);trim=vec3(.017,.082,.43);
   pattern=1.-smoothstep(.17,.18+w,abs(uv.y));
   edge=1.-smoothstep(.07,.08+w,abs(uv.y));
  }else if(motif==13.){
   float blade=uv.y+.56*uv.x;
   pattern=smoothstep(.68,.75,fract(blade));
   edge=1.-smoothstep(.024,.035+w,abs(fract(blade)-.61));
  }else if(motif==14.){
   // Fluid 的網格款在側面用第三色切開深色底。
   pattern=smoothstep(.54,.6,uv.x-.21*uv.y);
   edge=1.-smoothstep(.055,.075+w,abs(uv.x-.21*uv.y-.47));
  }else{
   if(motif==2.)line+=.58*abs(fract(uv.x*.93+uv.y*.24)-.5);
   if(motif==9.)line+=.26*sin(uv.x*3.+2.*uv.y);
   if(band)line=uv.y+.33*fract(uv.x);
   if(design==8.&&!cap&&!band){trim=vec3(.97);line=uv.y+.36*abs(uv.x-.17);}
   if(design==4.&&cap)trim=vec3(.97);
   float ribbon=abs(fract(line)-.5);
   pattern=1.-smoothstep(.14-w,.14+w,ribbon);
   edge=1.-smoothstep(.022,.037+w,abs(ribbon-.23));
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(base,ink,pattern),trim,edge),fade);
 }
`;
const kitBadgeGLSL=`
 if(field>.5){
  float mark=mainMark;
  vec2 at=vec2(2.);
  float x=piece.x,y=piece.y,z=piece.z;
  bool reverse=mod(floor(stamp.w/16.),2.)>.5;
  if(field<1.5){
   // 帽側印在鏡帶以上，另一枚置於後腦或下巴。X 軸兩端文字同向可讀。
   y=hat.y;z=hat.z;
   if(z<-.148&&y>.06){
    at=vec2(-x/.133,(z+.202)/.069);
   }else if(z>.095&&abs(x)<.092){
    mark=design==6.&&edition!=5.?mainMark:altMark;at=vec2(x/.153,(y-.078)/.074);
   }else if(y<-.042&&z<-.087){
    at=vec2(-sign(x)*(z+.154)/.113,(y+.104+.13*(z+.15))/.048);
   }else if(lateral>.072){
    float height=design==4.?.068:.058;
    at=vec2(-sign(x)*(z-.025)/.149,(y-height-.088*z)/.061);
   }
  }else if(field<2.5){
   float u=atan(hat.z,abs(x)),mid=design==5.?.436:.392;
   float w=design==7.?.59:design==3.?.66:design==4.?.91:.82;
   at=vec2(-sign(x)*(u-mid)/w,(hat.y+.009)/(design==3.?.037:.043));
   if(design==7.||design==4.)reverse=false;
   if(design==3.&&motif==12.)reverse=true;
  }else if(field<3.5){
   if(z<-.138){
    float h=design==7.?.332:design==3.?.271:.289;
    float w=mainMark==1.?.311:design==7.?.314:.317;
    at=vec2(-x/w,(y-h)/(mainMark==1.?.174:design==7.?.109:.155));
    if(edition==2.){
     reverse=false;
     if(y<.272){mark=28.;at=vec2(-x/.275,(y-.196)/.151);}
    }
   }
  }else if(field<6.5){
   // 布料 Y 是骨長比例，朝前為局部 +Z。字樣沿大腿／前臂外側收窄。
   bool leg=field==6.,fore=field==5.;
   float a=atan(x*side,z);
   if(leg&&design==1.)reverse=false;
   bool vertical=fore||(leg&&(mainMark==8.||mainMark==5.||mainMark==2.||mainMark==16.));
   float center=leg?(vertical?.99:.77):fore?1.08:.96;
   float across=(a-center)*side;
   float along=y+(leg?.071:fore?.048:.031);
   if(vertical){
    mark=fore?altMark:mainMark;
    at=vec2(-along*side/(leg?.62:.66),across*side/(leg?1.19:1.37));
    if(edition==4.){
     float t=abs(across);
     if(t<.68&&abs(along)<.37)diffuseColor.rgb=t<.53?vec3(.014):t<.59?vec3(.96):vec3(.78,.014,.02);
    }
   }else{
    mark=leg?mainMark:altMark;
    if(!leg&&mainMark==1.)mark=mainMark;
    at=vec2(-across/(leg?1.88:1.95),-along/(leg?.32:.39));
   }
  }else if(field<7.5){
   if(z<-.064){
    float h=design==1.?.224:design==3.?.212:design==8.?.19:.204;
    at=vec2(-x/(design==4.?.109:.098),(y-h)/(mark==1.||mark==17.?.079:.063));
   }else if(z>.058){
    mark=altMark;at=vec2(x/.068,(y-.182)/.039);
   }
  }else if(field<8.5){
   if(y>-.037&&z<-.10){
    reverse=false;
    mark=altMark;at=vec2(-x/.075,(z+.152)/.047);
   }
  }else if(y>.028){
   if(z>.033)reverse=false;
   if(edition==1.){
    mainMark=25.;mark=25.;altMark=26.;
   }
   if(z>.033){
    mark=altMark;at=vec2(x/.062,(.049-z)/.02);
   }else{
    at=vec2(x/.08,(.004-z)/(mark==1.||mark==15.||mark==25.?.058:.041));
   }
  }
  // 限制在圖格內，用局部微分取 mipmap。邊緣退至零，避免遠處串色。
  vec2 span=fwidth(at);
  if(max(abs(at.x),abs(at.y))<.5){
   float i=mark-1.;
   vec2 tile=vec2(mod(i,4.),6.-floor(i*.25));
   vec2 sheetUV=(tile+at+.5)/vec2(4.,7.);
   vec3 mask=texture2D(brandSheet,sheetUV).rgb;
   vec3 pale=vec3(.94,.945,.92),deep=vec3(.009,.012,.017);
   float alpha=clamp(mask.r+mask.g+mask.b,0.,1.);
   if(field==1.&&edition==6.&&(hat.y<-.042||hat.y>.09||hat.z>.095))pale=vec3(.85,.32,.094);
   if(field==3.&&edition==3.)pale=vec3(.38,.73,.88);
   if(field==3.&&edition==2.&&mark==5.)pale=mix(vec3(.94,.044,.01),vec3(1.,.79,.01),smoothstep(-.28,.32,at.y));
   vec3 special=mark==14.?vec3(.035,.29,.92):vec3(.89,.023,.012);
   if(mark==25.)special=vec3(.96,1.,.013);
   if(mark==28.)special=vec3(.99,.42,.01);
   vec3 printColor=mask.r*(reverse?deep:pale)+mask.g*(reverse?pale:deep)+mask.b*special;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(1.-alpha)+printColor,1.-smoothstep(.12,.39,max(span.x,span.y)));
  }
 }
`;
