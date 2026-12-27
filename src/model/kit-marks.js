// 商品與造型取捨見 docs/kit-graphics.md。共用一張遮罩，品牌輪廓由路徑與字形組成。
// 座標單位為一格 320 × 160。R 是淺色面，G 是深色邊，B 是標誌的特殊色。
const kitMarks=(()=>{
 const fox=1,foxType=2,star=3,astars=4,oneal=5,boxO=6,airoh=7,leatt=8,five=9,acerbis=10,
  percent=11,oakley=12,scott=13,spy=14,tld=15,script=16,gaerne=17,sidi=18,ten=19,
  toe=20,comp=21,oval=22,arrow=23,carbon=24;
 const rows=10;
 let sheet;
 function texture(){
  if(sheet)return sheet;
  const canvas=document.createElement('canvas');
  canvas.width=1280;canvas.height=160*rows;
  const c=canvas.getContext('2d',{willReadFrequently:true}),light='#f00',dark='#0f0',spot='#00f';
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
  tile(gaerne,()=>art('M241 60H185L180 41H122L142 117H197L190 95H164L154 69H245L257 120Q262 147 231 147H117Q91 147 83 121L60 39Q53 13 84 13H199Q228 13 233 34Z',light,5));
  tile(sidi,()=>word('SIDI',160,81,280,91,.24));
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
  tile(29,()=>{
   word('TECH',160,41,125,37,.19);
   word('8',155,104,108,78,.18)
  });
  tile(30,()=>{
   word('GPX',78,80,119,63,.18,spot);
   word('V.01',231,80,131,61,.18)
  });
  tile(31,()=>word('X-TRACK',160,80,275,54,.19));
  tile(32,()=>word('astars',160,80,261,70,.29));
  // Aviator 2.2 Qatar 的後腦字樣沿帽底弧線展開。黃色底從 O 內的小骷髏透出。
  tile(33,()=>{
   art('M8 133 48 25 89 25 79 134 53 134 56 108 41 108 33 134Z M49 87 60 87 65 51Z M89 131 103 54 127 54 113 131Z M104 43 108 24 132 24 129 43Z M119 132 133 55 157 55 157 63Q167 51 182 53L175 77Q154 75 152 94L146 132Z M245 132 264 21 288 21 281 61Q317 40 308 85L299 132H275L284 82 277 87 269 132Z',light,4);
   art('M169 132 181 71Q184 54 203 54H235Q258 54 251 77L242 132Z M192 100C183 74 204 61 222 66Q251 73 231 103L223 109 219 119 201 119 201 110Z',light,4);
   art('M194 86 208 92 202 98 194 96Z M216 91 230 84 226 96 218 98Z M211 97 215 104 206 104Z M201 112H221V115H201Z',dark,0)
  });
  tile(34,()=>{
   art('M81 41 121 72 119 29 149 69 160 12 175 69 201 29 199 72 239 41 213 103H107Z M110 111H210V121H110Z',dark,0);
   for(let d=0;d<2;d++){
    c.save();if(d){c.translate(320,0);c.scale(-1,1)}
    art('M148 144Q60 144 60 24L73 55 80 49 78 83 94 77 95 107 107 101 114 122 144 134Z',dark,0);
    c.restore()
   }
  });
  tile(35,()=>art('M69 20H148L161 36 171 20H251L222 83H209L168 146H152L111 83H98Z M94 34H142L160 51 179 34H228L206 68H198L160 126 122 68H114Z M120 44H200L160 106Z M136 54H184L160 90Z',light,5));
  tile(36,()=>{
   word('GPX',160,38,210,41,.09);word('S I X',160,73,144,17,.06);
   word('V.01',160,122,165,38,.1)
  });
  tile(37,()=>art('M81 58Q112 -3 223 24L186 34Q229 29 252 55L223 52Q265 80 225 119L229 102Q206 151 123 137L147 128Q102 133 80 107L99 112Q56 79 91 41Z M128 94C89 63 171 23 221 65C176 45 132 74 147 87C155 96 181 90 176 77Q172 71 160 76C181 51 208 74 189 92Q157 120 128 94Z',spot,3));
  tile(38,()=>word('100%',160,81,277,106,.21));
  tile(39,()=>word('GAERNE',160,81,291,83,.075));
  tile(40,()=>word('crossfire',160,81,283,61,.26));
  // 逐格放入陣列紋理。硬體對每層獨立縮圖，遠景再小也不會取到鄰格的字。
  if(renderer.capabilities.isWebGL2){
   const pixels=c.getImageData(0,0,canvas.width,canvas.height).data;
   const bytes=new Uint8Array(pixels.length);
   for(let i=0;i<rows*4;i++)for(let y=0;y<160;y++){
    const a=((floor(i/4)*160+159-y)*canvas.width+i%4*320)*4;
    bytes.set(pixels.subarray(a,a+1280),(i*160+y)*1280)
   }
   sheet=new T.DataArrayTexture(bytes,320,160,rows*4);
   sheet.magFilter=T.LinearFilter;sheet.minFilter=T.LinearMipmapLinearFilter;
   sheet.generateMipmaps=true;sheet.needsUpdate=true
  }else{
   // WebGL 1 不支援陣列紋理。保留透明邊，停用跨格縮圖。
   sheet=new T.CanvasTexture(canvas);
   sheet.generateMipmaps=false;sheet.minFilter=T.LinearFilter
  }
  return sheet
 }
 // [主標，次標]。每一欄對應 kitModels 的產品次序，同品牌可採不同版面。
 const head=[[oneal,boxO],[oneal,ten],[oval,airoh],[airoh,oval],[leatt,leatt],[leatt,carbon],[acerbis,arrow],[acerbis,arrow]];
 const band=[[percent],[percent],[oakley],[leatt],[scott],[spy],[fox],[percent]];
 const top=[[fox,foxType],[fox,foxType],[star,astars],[five,leatt],[foxType,fox],[star,astars],[oneal,oneal],[script,tld]];
 const legs=[[foxType,fox],[fox,foxType],[star,astars],[leatt,five],[foxType,fox],[star,astars],[oneal,oneal],[script,tld]];
 const boots=[[star,star],[star,astars],[fox,foxType],[leatt,toe],[gaerne,gaerne],[sidi,sidi],[star,star],[fox,comp]];
 const hands=[[fox,foxType],[fox,fox],[star,astars],[leatt,27],[fox,foxType],[star,astars],[oneal,oneal],[tld,script]];
 const guards=[[fox],[fox],[fox],[star],[star],[leatt],[leatt],[leatt]];
 const marks=[head,band,top,legs,boots,hands,guards,guards,[[fox],[fox],[fox],[star],[star],[oneal],[leatt],[leatt]]];
 const panels={helmet:1,chest:3,upper:4,sleeve:5,thigh:6,shaft:7,boot:8,flatGlove:9,kickGrip:9,grip:9,armor:10,knee:11,elbow:14};
 const category=[-1,0,1,2,2,2,3,4,4,5,6,7,-1,-1,8];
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
    // 不將字標投射到鉚釘、扣帶與內襯。袖筒和褲管的連續裁片可橫跨不同材料。
    if(panel>=4&&panel<=6){
     for(let i=0;i<labels.length;i+=4)labels.set(base,i)
    }else for(const [dye,a,b] of g.userData.dyes||[]){
     if(dye.detail||dye.shade||panel>=10&&dye.zone%2)continue;
     const surface=dye.badge?[base[0],base[1],(panel===9?12:13)+(side<0?16:0),base[3]]:base;
     for(let i=a;i<b;i++)labels.set(surface,i*4)
    }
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
   // 高三位依各款式選取特殊版面。
   const edition=paint?.edition||0;
   const flags=(pale?16:0)+32*edition;
   const bytes=attr.array;
   if((bytes[4*a+3]&240)===flags)continue;
   for(let i=4*a+3;i<4*b;i+=4)bytes[i]=(bytes[i]&15)+flags;
   attr.needsUpdate=true
  }
 }
 return {texture,stamp,finish,rows}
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
 // 連續的印花跨過袖側與後腿的深色裁片。只延伸至衣褲，護膝、背甲與扣件不吃色。
 if(field>=4.&&field<=6.){
  if(design==5.&&edition==7.)motif=11.;
  if(design==8.&&edition==4.)motif=3.;
 }
`;
// 依每片剪裁重建色帶。薄型印花使用螢幕微分平滑邊界，避免遠處抖動。
const kitPatternGLSL=`
 if(motif>.5&&!(field==2.&&design==1.)&&!(field==1.&&edition>0.&&(design==3.||design==5.||design==8.))){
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
   if(design==4.&&field>=3.&&field<=5.)base=mix(vec3(.012,.46,.34),base,smoothstep(-.36,.18,sin(4.*uv.x-3.*uv.y+.7)));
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
   // FOX 360 Tine Twilight。肩胛與後臀有暖色漸層，背心和肘部為冰藍。
   vec3 sky=vec3(.42,.774,.996),navy=vec3(.008,.056,.197);
   vec3 orange=mix(vec3(1.,.171,.045),vec3(1.,.568,.145),1.-smoothstep(.01,.175,lateral));
   if(chest){
    if(piece.z>.012){
     base=mix(sky,orange,smoothstep(.246,.255,piece.y));
     base=mix(base,navy,smoothstep(.376,.389,piece.y+.18*lateral));
    }else{
     base=mix(navy,orange,smoothstep(.112,.194,lateral));
     edge=1.-smoothstep(.005,.01,abs(lateral-.136-.063*piece.y));
     trim=sky;
    }
   }else if(pants){
    float arc=piece.y-.72*side*piece.x;
    if(piece.z<.0){
     base=mix(navy,orange,smoothstep(-.426,-.4,arc));
     base=mix(base,sky,smoothstep(-.253,-.238,arc));
     base=mix(base,navy,smoothstep(-.045,-.021,arc));
    }else base=mix(sky,navy,smoothstep(-.11,.014,arc));
    base=mix(base,navy,smoothstep(.043,.074,piece.x*side));
   }else if(field==4.)base=mix(orange,sky,smoothstep(.218,.251,piece.y+.91*piece.z));
   else base=mix(sky,navy,smoothstep(.05,.112,piece.y+.83*piece.z));
  }else if(design==8.&&edition==4.){
   // SE Pro Stripes：背中央連至兩腰，肩胛和褲側各自彎折的多重白滾邊。
   vec3 scarlet=vec3(.98,.037,.048),black=vec3(.008,.008,.012);
   float distanceToEdge;
   if(chest){
    float rise=smoothstep(.19,.297,piece.y);
    distanceToEdge=min(.085+.071*rise-lateral,.365-piece.y-.14*lateral);
    if(piece.z<0.)distanceToEdge+=.022;
   }else{
    float curve=piece.x*side;
    if(pants)distanceToEdge=curve-.084;
    else distanceToEdge=curve-.018+.052*smoothstep(.09,.35,piece.y);
   }
   float width=pants?.01:chest?.019:.009;
   float u=abs(distanceToEdge)/width;
   base=mix(black,scarlet,smoothstep(-.002,.002,distanceToEdge));
   if(pants&&piece.z<0.){
    base=piece.y<-.418?vec3(.83):black;
    u=abs(piece.x*side-.073+.012*piece.y)/.009;
    if(piece.y>.332)base=vec3(.62);
   }
   float lineInk=.69+.31*cos(u*11.)*(1.-smoothstep(.06,.3,fwidth(u)));
   base=mix(base,vec3(lineInk),1.-smoothstep(.84,1.,u));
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
// 特定款式的側後片跨過帽簷和壓條，使用未旋轉的帽殼座標。帽殼與鏡帶各自讀取版本。
const kitPanelGLSL=`
 if(field==1.&&edition>0.){
  float y=hat.y,z=hat.z,x=abs(hat.x);
  float aa=clamp(fwidth(y)+fwidth(z),.001,.014);
  vec3 whiteInk=vec3(.96),blackInk=vec3(.008,.011,.016);
  if(design==3.&&edition==6.){
   // Qatar AV22CQ31。鏡帶下方的後腦大字、護顎與帽簷藍色折線分開定位。
   vec3 hi=vec3(.82,1.,.002);
   vec3 cobalt=mix(vec3(.002,.006,.095),vec3(.014,.195,.79),.5+.5*sin(43.*(z-y)));
   float rail=y-.115*z;
   float blade=abs(rail-.089)-.007;
   if(z<.045)blade=min(blade,abs(rail-.056)-.011);
   if(y<-.036&&z<.018)blade=min(abs(rail+.081)-.011,abs(rail+.117)-.009);
   if(y<-.036&&z<.018&&abs(z-.97*y+.029)<.008)blade=.016;
   if(z<-.177)blade=max(blade,-.202-z);
   vec3 bandInk=mix(cobalt,blackInk,smoothstep(-.003,0.,blade));
   diffuseColor.rgb=mix(bandInk,hi,smoothstep(-aa,aa,blade));
   if(abs(y+.039-.15*z)<.009&&abs(z+.026)<.064)diffuseColor.rgb=vec3(1.,.031,.001);
   if(y<-.133+.16*z)diffuseColor.rgb=cobalt;
  }else if(design==3.&&edition==5.){
   // Warning AV22WA55 的銀灰箭頭沿中線折回，帽側留紅字黑底。
   float tip=z-.61*x;
   float d=abs(fract((tip+.027)*11.)-.5);
   vec3 silver=mix(vec3(.097),vec3(.57),step(.5,fract(tip*5.5)));
   vec3 color=blackInk;
   if(y>.074&&x<.095)color=mix(silver,blackInk,smoothstep(.13,.13+aa*11.,d));
   if(y>.065&&(abs(tip+.094)<.009||abs(tip+.004)<.007&&x<.043))color=vec3(.97,.005,.012);
   if(x>.073&&y>.022&&abs(z+.09)<.041)color=vec3(.22);
   if(y<-.045&&z<-.036&&abs(y+.068-.3*z)<.014)color=vec3(.92,.003,.014);
   diffuseColor.rgb=color;
  }else if(design==3.&&edition==4.){
   // Double：以左右不同的色面接到後腦，沿用橙黃款的色組。
   float cut=y+.27*z-.53*hat.x;
   vec3 orange=vec3(1.,.134,.003),yellow=vec3(1.,.8,.008);
   vec3 color=cut<.014?orange:yellow;
   float marks=abs(fract(82.*cut)-.5);
   if(y>.053&&hat.x>.003)color=mix(yellow,blackInk,smoothstep(.19,.26+aa*12.,marks));
   if(abs(cut-.019)<.014||abs(y-.2*z-.071)<.009)color=blackInk;
   if(abs(cut-.043)<.004||z<-.168&&y>.087)color=whiteInk;
   diffuseColor.rgb=color;
  }else if(design==3.&&edition==7.){
   // Aviator 2.2 Ottobiano：藍白大折面，螢光色集中在護顎前端。
   float line=y+.28*z;
   float v=abs(line-.051)-.017;
   float wedge=abs(y+.076-.59*(z-.036))-.024;
   float sweep=abs(x-.055+.12*z)-.017;
   float edge=y>.103?sweep:min(v,wedge);
   if(y<-.036&&z<.083)edge=min(edge,abs(y+.101-.18*z)-.009);
   if(z<-.129&&y>.055)edge=min(edge,x-.072);
   vec3 blue=mix(vec3(.006,.023,.22),vec3(.009,.245,.96),smoothstep(-.08,.127,y));
   diffuseColor.rgb=mix(blue,whiteInk,1.-smoothstep(-aa,aa,edge));
   if(y<-.04&&z<-.183+.23*y)diffuseColor.rgb=vec3(.79,1.,.005);
  }else if(design==5.&&edition==3.){
   // GPX V.01 Silver/Grey/White：碳灰殼與細銀線。帽簷下緣兩道白線在鎖點處合攏。
   float center=.046+.34*abs(z+.007);
   float peak=abs(abs(y-center)-.012)-.002;
   float chin=abs(y+.055-.25*z)-.003;
   float wire=abs(z+.44*max(0.,y-.049)-.067);
   float border=min(abs(x-.049+.18*z),abs(wire-.014));
   float weave=(1.-smoothstep(.001,.005,aa))*sin(1050.*(z+y+x));
   vec3 shell=mix(vec3(.019,.023,.027),vec3(.121,.129,.14),smoothstep(.004,.134,z));
   shell*=1.+.14*weave;
   shell=mix(shell,vec3(.57),1.-smoothstep(.00038,.0008+aa,border));
   float outline=y<0.?chin:peak;
   if(y>.113)outline=abs(x-.041)-.002;
   if(z<-.165&&y<-.044)outline=min(outline,abs(y+.119)-.007);
   diffuseColor.rgb=mix(shell,whiteInk,1.-smoothstep(-aa,aa,outline));
  }else if(design==5.){
   // GPX V.01：從帽簷鎖點分叉的雙白線、細描線和後腦上緣的字標。
   float split=abs(y-.064-.084*z)-.142*abs(z-.08);
   float cut=abs(abs(split)-.005);
   float v=abs(z+.44*y-.066*abs(sin(25.*y)));
   float outline=abs(fract(12.*v+.13)-.5)/12.;
   vec3 shell=vec3(.026,.03,.039);
   float grain=(1.-smoothstep(.002,.006,aa))*step(.5,fract((x+y-z)*232.));
   shell*=1.+.24*grain;
   float pin=min(outline,abs(x-.043+.059*y));
   shell=mix(shell,vec3(.9,.04,.008),1.-smoothstep(.0006,.0018+aa,pin));
   shell=mix(shell,whiteInk,1.-smoothstep(.0018,.003+aa,cut));
   if(y<-.04&&z<-.16) shell=mix(shell,whiteInk,smoothstep(.15,.207,-z));
   diffuseColor.rgb=shell;
  }else if(design==8.&&edition==7.){
   // 0023901.457：黑底螢黃尖角、網點側片、灰色後冠和中央黑縱帶。
   vec3 yellow=vec3(.78,1.,.009);
   float slash=z-.49*y;
   float bar=abs(slash+.038)-.014;
   float dotGrid=length(fract(vec2(slash,y)*190.)-.5);
   if(abs(slash+.052)<.023||y>.067&&x>.061&&z<.02)
    blackInk+=vec3(.29*(1.-smoothstep(.001,.006,aa))*step(dotGrid,.182));
   float edge=min(abs(bar)-.004,abs(slash+.108)-.005);
   if(y<-.04)edge=min(edge,min(abs(y+.054-.1*z)-.007,abs(y+.141-.13*z)-.007));
   if(z<-.197||z<-.13&&y>.062||y>.098&&z<.012&&x<.052)edge=-.009;
   vec3 color=mix(blackInk,yellow,1.-smoothstep(-aa,aa,edge));
   if(z<-.19&&x<.022&&y>.058)color=blackInk;
   if(z>.052+.5*x&&y>.025){
    color=x<.014?blackInk:vec3(.65,.67,.69);
    if(abs(z+.32*x-.133)<.009)color=yellow;
   }
   diffuseColor.rgb=color;
  }
 }else if(field==2.&&design==1.&&edition>0.){
  // 2015 與 2017 Racecraft：以側支座為界，鏡框和織帶分區。鏡片不在印花範圍。
  float u=atan(hat.z,abs(hat.x)),h=hat.y+.008;
  bool rim=hat.z<-.068;
  vec3 black=vec3(.009,.012,.017),white=vec3(.95),lime=vec3(.82,1.,.009);
  if(edition==7.&&rim){
   vec2 cell=vec2(atan(hat.x,-hat.z)*15.,hat.y*80.);
   diffuseColor.rgb=hat.z>-.091?lime:mix(black,white,mod(floor(cell.x)+floor(cell.y),2.));
  }else if(edition==6.){
   vec3 red=vec3(.94,.008,.01);
   vec3 frame=abs(hat.x)>.096?red:h<-.017?lime:white;
   diffuseColor.rgb=rim?frame:u<.04?red:black;
  }else if(edition==5.){
   vec3 frame=h<-.022?white:vec3(.006,.016,.052);
   vec3 orange=vec3(1.,.126,.003);
   diffuseColor.rgb=rim?frame:u<.04||abs(h)>.016?orange:vec3(.788);
  }else if(edition<5.){
   vec3 trim=edition==1.?vec3(.21,.87,.17):edition==2.?lime:edition==3.?vec3(.211,.024,.478):vec3(.43);
   if(edition==4.)diffuseColor.rgb=abs(h)>.015?white:mix(black,trim,smoothstep(.41,.65,u));
   else diffuseColor.rgb=(rim||u<.027||u>1.06||abs(h)>.016)?trim:black;
  }
 }else if(field==3.&&kitLocal.w==2.&&piece.z>.02){
  // 背片僅印在可見布料，保留護背與玩家背號。
  if(design==4.&&motif==6.){
   vec3 center=mix(vec3(.009,.011,.019),vec3(1.,.006,.24),smoothstep(.054,.339,piece.y));
   diffuseColor.rgb=mix(center,diffuseColor.rgb,smoothstep(.115,.173,lateral+.027*sin(piece.y*33.)));
  }
  if(motif==14.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.043,.46),smoothstep(.022,.096,piece.z));
  if(motif==13.&&abs(piece.x)>.172)diffuseColor.rgb=vec3(.01,.013,.02);
 }else if(field==6.&&design==1.&&motif==2.&&piece.z<0.){
  float hip=piece.y-.67*abs(piece.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.01,.014),smoothstep(-.245,-.19,hip));
 }
`;
const kitBadgeGLSL=`
 if(field>.5&&mainMark>.5){
  float mark=mainMark;
  vec2 at=vec2(2.);
  float x=piece.x,y=piece.y,z=piece.z;
  bool reverse=mod(floor(stamp.w/16.),2.)>.5;
  if(field<1.5){
   // 帽側印在鏡帶以上，另一枚置於後腦或下巴。X 軸兩端文字同向可讀。
   y=hat.y;z=hat.z;
   if(design==3.&&edition>=4.&&edition<=6.){
    reverse=false;
    if(z>.008&&y<-.031){
     if(edition==6.&&y>-.053){
      mark=34.;at=vec2(x/.076,(y+.043)/.026);
     }else{
      bool qatar=edition==6.;
      mark=qatar?33.:7.;
      at=vec2(atan(x,z)/2.8,(y+(qatar?.069:.061))/(qatar?.058:.072));
     }
    }else if(y>.054&&z<-.113){
     mark=7.;at=vec2(-sign(x)*(z+.181)/.119,(y-.101+.075*z)/.04);
    }else if(y<-.066&&z<-.155){
     mark=7.;at=vec2((y+.114)/.061,sign(x)*(z+.198)/.028);
    }
   }else if(design==5.&&edition==3.){
    reverse=true;
    if(y>.113&&abs(x)<.054&&z<.049){
     mark=35.;reverse=false;at=vec2(x/.128,(.003-z)/.091);
    }else if(y<-.03&&abs(z-.008)<.111){
     at=vec2(-sign(x)*(z-.01)/.198,(y+.063-.125*z)/.069);
    }else if(z>.107&&abs(x)<.067){
     if(y<.035){
      mark=36.;reverse=false;at=vec2(x/.064,(y+.058)/.045);
     }else at=vec2(x/.096,(y-.105)/.04);
    }else if(y>.039&&z<-.143){
     at=vec2(-x/.161,(z+.198)/.068);
    }else if(y>.025&&z<-.015){
     mark=30.;reverse=false;at=vec2(-sign(x)*(z+.064)/.086,(y-.06+.21*(z+.05))/.022);
    }
   }else if(design==8.&&edition==7.&&y<-.047&&z<.088){
    reverse=false;at=vec2(-sign(x)*(z-.003)/.123,(y+.082-.22*z)/.032);
   }else if(design==8.&&edition==7.&&z>.091&&abs(x)<.088){
    mark=31.;reverse=true;at=vec2(x/.141,(y-.099)/.041);
   }else if(design==5.&&edition==7.&&z>.093&&abs(x)<.092){
    reverse=false;at=vec2(x/.103,(y-.100)/.044);
   }else if(design==5.&&edition==7.&&z<.093&&z>-.146&&y>.033){
    reverse=false;mark=30.;at=vec2(-sign(x)*(z+.054)/.089,(y-.064+.10*z)/.028);
   }else if(design==3.&&edition==7.&&z<-.093&&y>.051){
    reverse=false;at=vec2(-sign(x)*(z+.177)/.105,(y-.102+.07*z)/.048);
   }else if(z<-.148&&y>.06){
    at=vec2(-x/.133,(z+.202)/.069);
   }else if(z>.095&&abs(x)<.092){
    mark=design==6.&&edition!=5.?mainMark:altMark;
    at=design==3.&&edition==7.?vec2(x/.136,(y-.111)/.061):vec2(x/.153,(y-.078)/.074);
   }else if(y<-.042&&z<-.087){
    if(design!=5.&&!(design==3.&&edition==7.))at=vec2(-sign(x)*(z+.154)/.113,(y+.104+.13*(z+.15))/.048);
   }else if(lateral>.072&&!(design==8.&&edition==7.)){
    float height=design==4.?.068:.058;
    at=vec2(-sign(x)*(z-.025)/.149,(y-height-.088*z)/.061);
   }
  }else if(field<2.5){
   float u=atan(hat.z,abs(x)),mid=design==5.?.436:.392;
   float w=design==7.?.59:design==3.?.66:design==4.?.91:.82;
   at=vec2(-sign(x)*(u-mid)/w,(hat.y+.009)/(design==3.?.037:.043));
   if(design==7.||design==4.)reverse=false;
   if(design==1.){
    // 同款透明與銀鏡保留同一鏡帶，後調節扣兩側留出空間。
    float spanU=edition==7.?.86:edition==5.?.93:edition==6.?.71:edition==3.?.92:.81;
    float centerU=edition==6.?.419:edition==3.?.427:.392;
    at=vec2(-sign(x)*(u-centerU)/spanU,(hat.y+.009)/(edition==7.?.049:.043));
    if(edition<7.){
     mark=38.;reverse=edition==5.;
    }
   }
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
   }else if(kitLocal.w==2.&&z>.067&&y>.382&&design==4.&&motif==6.){
    mark=altMark;reverse=false;at=vec2(x/.148,(y-.416)/.038);
   }else if(kitLocal.w==2.&&(design==3.||design==6.)&&lateral>.175){
    mark=design==3.?32.:4.;reverse=false;
    at=vec2(-sign(x)*(y-.237)/.217,(z-.014)/.064);
   }else if(kitLocal.w==2.&&z>.067&&y>.382&&(design==3.||design==6.)){
    mark=3.;reverse=false;at=vec2(x/.098,(y-.42)/.044);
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
   if((leg||fore)&&design==5.&&motif==11.){
    mark=1.;reverse=true;
    at=leg?vec2(-across/1.78,(-y-.161)/.299):vec2(-across/2.02,(-y-.185)/.335);
    if(z<0.)at=vec2(2.);
   }else if(field==4.&&design==5.&&motif==11.){
    mark=2.;reverse=false;
    at=vec2(-side*(y+.057)/.572,(a-1.403)/1.18);
   }else if(leg&&z<0.&&design==8.&&edition==4.){
    at=vec2(2.);
   }else if(leg&&z<0.&&design==1.&&motif==2.&&y>-.17){
    mark=altMark;at=vec2(atan(x,-z)/1.16,(-y-.067)/.147);
   }else if(leg&&z<0.&&(design==3.||design==6.)&&y<-.17){
    mark=design==3.?32.:3.;reverse=false;
    at=vec2(atan(x,-z)/1.61,(-y-.298)/.162);
   }else if(vertical){
    mark=fore?altMark:mainMark;
    at=vec2(-along*side/(leg?.62:.66),across*side/(leg?1.19:1.37));
    if(edition==4.&&design==8.&&z>0.){
     float t=abs(across);
     if(t<.68&&abs(along)<.37)diffuseColor.rgb=t<.53?vec3(.014):t<.59?vec3(.96):vec3(.78,.014,.02);
    }
   }else{
    mark=leg?mainMark:altMark;
    if(!leg&&mainMark==1.)mark=mainMark;
    at=vec2(-across/(leg?1.88:1.95),-along/(leg?.32:.39));
   }
  }else if(field<7.5){
   // SG12 和 SRS 的前後字樣只印在獨立護片，靴筒本體只留外側 G 與網點。
   if(design==5.){
    if(x*side>.058&&abs(y-.207)<.025){
     at=vec2(-side*(z-.012)/.095,(y-.207)/.052);
     if(z<-.014){
      float grid=length(fract(vec2(z,y)*122.)-.5);
      diffuseColor.rgb+=vec3(.56*(1.-smoothstep(.001,.004,fwidth(y)))*step(grid,.18));
     }
    }
   }else if(design!=6.&&z>.058){
    mark=altMark;
    if(design==2.||design==7.){
     mark=3.;at=vec2(x/.107,(y-.218)/.074);
    }else at=vec2(x/.068,(y-.182)/.039);
   }
  }else if(field<8.5){
   if(design==6.){
    reverse=false;
    if(z>.068||z<-.124&&y>-.029){
     mark=37.;at=z>.068?vec2(x/.081,(y+.013)/.05):vec2(-x/.075,(z+.15)/.044);
    }else if(x*side>.045&&z>.012){
     at=vec2(-side*(z-.047)/.062,(y+.011-.17*z)/.023);
    }
   }else if(design==5.&&z>.066){
    if(abs(x)<.023-.32*y&&y<.008&&y>-.047)diffuseColor.rgb=reverse?vec3(.016):vec3(.78);
    reverse=!reverse;at=vec2(x/.091,(y+.024)/.039);
   }else if(design==1.&&x*side<-.049&&abs(z-.003)<.025){
    mark=29.;reverse=false;at=vec2(z*side/.065,(y-.005)/.038);
   }else if(y>-.037&&z<-.10){
    reverse=false;
    mark=altMark;at=vec2(-x/.075,(z+.152)/.047);
   }
  }else if(field==9.&&design==5.&&edition==7.&&y>.028){
   // 黑綠版的滾邊與指背，不沿腕帶再印第二枚狐頭。
   float diagonal=abs(x)+.36*(z-.031);
   if(z<.018)diffuseColor.rgb=vec3(.018,.021,.022);
   if(z>.064||abs(diagonal-.034)<.002&&z>.019||z<-.038&&z>-.053)diffuseColor.rgb=vec3(.39,.94,.012);
  }else if(field==12.&&y>.052){
   if(edition==1.)mark=25.;
   if(design==5.&&edition==7.)reverse=false;
   at=vec2(x/.068,(.035-z)/(mark==1.||mark==15.||mark==25.?.026:.022));
  }else if(field==13.){
   if(z<-.098){
    vec2 v=vec2(-x,y-.208);
    if(design==6.){
     reverse=false;
     at=vec2(.68*v.x+.73*v.y*side,.68*v.y-.73*v.x*side)/vec2(.118,.043);
    }else{
     if(design==1.){diffuseColor.rgb=vec3(.012);reverse=false;}
     at=v/vec2(design==5.?.148:.10,mark==1.||mark==17.?.076:.063);
    }
   }else if(z>.089&&design==5.){
    mark=39.;at=vec2((y-.177)/.16,-x/.061);
   }else if(z>.089&&design==6.){
    reverse=false;
    if(y<.118){mark=40.;at=vec2(x/.074,(y-.107)/.022);}
    else if(y<.144){mark=37.;at=vec2(x/.047,(y-.13)/.024);}
    else{
     reverse=edition!=7.;
     if(reverse)diffuseColor.rgb=vec3(.71,.72,.76);
     float vent=abs(abs(y-.2)-.022)+.5*(x*side+.025);
     if(x*side<-.022&&vent<.006)diffuseColor.rgb=vec3(.14);
     at=vec2((y-.201)*side/.111,-x*side/.043);
    }
   }
  }else if(field==10.&&z>.189&&y>.332){
   at=vec2(x/.132,(y-.367)/(mainMark==8.?.045:.054));
  }else if(field==10.&&z<-.208){
   at=vec2(-x/.158,(y-.329)/(mainMark==8.?.054:.084));
  }else if(field==14.&&x*side>.085){
   at=vec2(z*side/.098,(.006-y)/(mainMark==8.||mainMark==5.?.033:.058));
  }else if(field==11.&&z<-.103){
   at=vec2(-x/.086,(y-.012)/(mainMark==8.?.031:.051));
  }
  // 以局部座標的梯度選擇清晰度，在邊界退至零。
  vec2 span=fwidth(at);
  if(max(abs(at.x),abs(at.y))<.5){
   float i=mark-1.;
   #ifdef USE_BADGE_LAYERS
    vec3 mask=texture(brandSheet,vec3(at+.5,i)).rgb;
   #else
    vec2 tile=vec2(mod(i,4.),${kitMarks.rows-1}.-floor(i*.25));
    vec2 sheetUV=(tile+at+.5)/vec2(4.,${kitMarks.rows}.);
    vec3 mask=texture2D(brandSheet,sheetUV).rgb;
   #endif
   mask*=1.-smoothstep(.47,.5,max(abs(at.x),abs(at.y)));
   vec3 pale=vec3(.94,.945,.92),deep=vec3(.009,.012,.017);
   float alpha=clamp(mask.r+mask.g+mask.b,0.,1.);
   if(field==2.&&design==1.&&edition==1.)pale=vec3(.24,.97,.209);
   if(field==2.&&design==1.&&edition==2.)pale=vec3(.83,1.,.005);
   if(field==2.&&design==1.&&edition==5.)deep=vec3(.998,.122,.002);
   if(field==14.&&design==5.)pale=vec3(.85,.014,.024);
   if(field==12.&&design==5.&&edition==7.)pale=vec3(.39,.94,.012);
   if(field==12.&&design==6.&&edition==7.&&mark==3.)pale=vec3(.78,1.,.008);
   if(field==1.&&design==3.&&edition==7.&&hat.z>.095)reverse=true;
   if(field==1.&&design==3.&&mark==33.)pale=vec3(.004,.037,.35);
   if(field==1.&&design==3.&&edition==5.&&hat.z>.008)pale=vec3(.99,.011,.008);
   if(field==1.&&design==6.&&edition==6.&&(hat.y<-.042||hat.y>.09||hat.z>.095))pale=vec3(.85,.32,.094);
   if(field==6.&&design==6.&&motif==14.&&piece.z<0.)pale=vec3(.9,.34,.91);
   if((field==3.||field==4.)&&design==5.&&motif==11.)pale=vec3(.39,.777,.99);
   if(field==3.&&edition==3.)pale=vec3(.38,.73,.88);
   if(field==3.&&edition==2.&&mark==5.)pale=mix(vec3(.94,.044,.01),vec3(1.,.79,.01),smoothstep(-.28,.32,at.y));
   vec3 special=mark==14.?vec3(.035,.29,.92):vec3(.89,.023,.012);
   if(mark==30.&&edition==3.)special=vec3(.94);
   if(field==1.&&design==3.&&edition==5.)special=pale;
   if(mark==25.)special=vec3(.96,1.,.013);
   if(mark==28.)special=vec3(.99,.42,.01);
   vec3 printColor=mask.r*(reverse?deep:pale)+mask.g*(reverse?pale:deep)+mask.b*special;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(1.-alpha)+printColor,1.-smoothstep(.12,.39,max(span.x,span.y)));
  }
 }
`;
