// 每一組固定套用兩個染色區，依 kitParts 排列。色名、世代和對照來源見 docs/kit-colors.md。
// 存檔以部位、款式 ID 與色號辨識。不同系列可以有相同的商品名或色號。
const kitFinishes=(()=>{
 const ink=0x121518,black=0x222529,dark=0x35393e,carbon=0x292f36,graphite=0x454b50,
  grey=0x777f87,stone=0x96968e,light=0xbcc1c5,pearl=0xdadeda,white=0xf3f4ef,
  wine=0x611e2a,cranberry=0x9e263d,red=0xd82629,scarlet=0xff322c,mars=0xb2392d,
  flRed=0xff353e,orange=0xf46815,flOrange=0xff5516,yellow=0xffd530,neon=0xe4fa26,
  lime=0x90d953,green=0x3daa4b,mint=0x49ffcb,turquoise=0x1ac8b4,cyan=0x20cbea,
  navy=0x152745,blue=0x204dc0,ucla=0x287adb,brightBlue=0x138ff2,slate=0x577388,
  jewel=0x087dad,twilight=0x364c79,purple=0x7744bb,lilac=0xd5bbe5,
  raspberry=0xab2261,pink=0xff4998,mocha=0x513d32,nutmeg=0x945234,khaki=0x998363,
  clear=0xabc8cf,lightSmoke=0x88979f,smoke=0x394853,rose=0xef9ca8,silver=0xd5dadd,
  mirrorBlue=0x2164eb,mirrorRed=0xf34222,coral=0xff655c,copper=0xff8322,gold=0xfad232,emerald=0x49d584;
 function tone(id,name,label,main,accent,detail){return {id,name,label,main,accent,detail}}
 return [
  { // 安全帽
   'oneal-3':onealSolids.map(p=>tone(p.id,p.name,p.label,p.shell,p.trim)),
   'oneal-10':[
    tone('black','碳黑','Prodigy Black',carbon,dark,red),
    tone('black-white','黑／白','Race Black / White',carbon,white)
   ],
   'aviator-22':[
    tone('white','亮白','Color White Gloss',white,pearl),
    tone('black','消光黑','Color Black Matt',black,ink)
   ],
   'aviator-3':[
    tone('black','消光黑','Color Black Matt',black,ink),
    tone('white','亮白','Color White Gloss',white,pearl)
   ],
   'gpx-65':[
    tone('carbon-white','碳黑／白','Carbon / White',carbon,white),
    tone('red-grey','紅／灰','V01 Red / Grey / White',red,grey,white)
   ],
   'moto-95':[
    tone('carbon','碳纖灰','Carbon',graphite,carbon),
    tone('carbon-white','碳黑／白','Carbon / White',carbon,white),
    tone('carbon-black','碳纖灰／黑','Carbon / Black',carbon,ink)
   ],
   'impact-3':[
    tone('orange-yellow','橘／黃','206 Orange / Yellow',orange,yellow),
    tone('orange-blue','橘／藍','204 Orange / Blue',orange,blue),
    tone('red-yellow','紅／黃','Red / Yellow',red,yellow)
   ],
   'xtrack':[
    tone('grey-red','灰／紅','295 Grey / Red',grey,red),
    tone('white-black','白／黑','White / Black',white,black),
    tone('white-red','白／紅','White / Red',white,red),
    tone('black-yellow','黑／黃','Black / Yellow',black,yellow)
   ]
  },
  { // 風鏡，先鏡片再鏡帶
   'racecraft':[
    tone('andre-silver','黑帶・銀鏡','Andre · Silver Mirror',silver,black,neon),
    tone('andre-clear','黑帶・透明','Andre · Clear',clear,black,neon),
    tone('kloog','淺綠帶・透明','Kloog · Clear',clear,lime,black),
    tone('cox','螢光黃帶・透明','Cox · Clear',clear,neon,black),
    tone('brentwood','紫帶・藍鏡','Brentwood · Blue Mirror',mirrorBlue,purple,black),
    tone('magemo','黑灰帶・紅鏡','Magemo · Red Mirror',mirrorRed,carbon,white)
   ],
   'armega':[
    tone('black-silver','黑帶・銀鏡','Black · Mirror Silver',silver,black),
    tone('black-clear','黑帶・透明','Black · Clear',clear,black),
    tone('red-red','紅帶・紅鏡','Red · Mirror Red',mirrorRed,red),
    tone('red-clear','紅帶・透明','Red · Clear',clear,red)
   ],
   'airbrake':[
    tone('white-clear','白帶・透明','Matte White Speed · Clear',clear,white),
    tone('gunmetal-dark','鐵灰帶・深灰','Tuff Blocks Gunmetal Black · Dark Grey',smoke,graphite),
    tone('black-low','黑帶・低光','Matte Black · Prizm MX Low Light',rose,black)
   ],
   'velocity':[
    tone('royal','皇家藍帶・淺灰','Royal · Light Grey 58%',lightSmoke,blue),
    tone('red','紅帶・透明','Red · Clear 83%',clear,red),
    tone('graphene','石墨灰帶・淺灰','Graphene Grey · Light Grey 58%',lightSmoke,graphite)
   ],
   'prospect':[
    tone('orange','橘黑帶・橘鏡','Orange / Black · Orange Chrome Works',copper,orange,black),
    tone('doppler','黑黃帶・黃鏡','Doppler Black / Neon Yellow · Yellow Chrome Works',gold,neon,black),
    tone('black','黑白帶・綠鏡','Black / White · Green Chrome Works',emerald,black,white)
   ],
   'foundation':[
    tone('black','霧黑帶・透明','Matte Black · Clear',clear,black),
    tone('blue','霧藍帶・透明','Matte Blue · Clear',clear,blue)
   ],
   'vue':[
    tone('black','黑帶・透明','Core Black · Clear',clear,black),
    tone('red','螢光紅帶・透明','Core Flo Red · Clear',clear,flRed),
    tone('orange','螢光橘帶・透明','Core Flo Orange · Clear',clear,flOrange),
    tone('yellow','螢光黃帶・透明','Core Flo Yellow · Clear',clear,neon),
    tone('steel','鋼灰帶・透明','Core Steel Grey · Clear',clear,grey)
   ],
   'strata':[
    tone('blue-clear','藍帶・透明','Blue · Clear',clear,blue),
    tone('blue-mirror','藍帶・紅藍鏡','Blue · Mirror Red/Blue',mirrorBlue,blue,mirrorRed),
    tone('purple-clear','紫帶・透明','Purple · Clear',clear,purple),
    tone('purple-mirror','紫帶・紅藍鏡','Purple · Red/Blue Mirror',mirrorBlue,purple,mirrorRed),
    tone('red-clear','紅黑帶・透明','Red / Black · Clear',clear,red),
    tone('red-mirror','紅黑帶・紅鏡','Red / Black · Mirror Red',mirrorRed,red)
   ]
  },
  { // 車衣
   '180':[
    tone('white-red','白／紅','Flow White / Red',white,red),
    tone('black','黑','Blackout Black',black,ink),
    tone('fl-red','螢光紅','Race Spec Fluorescent Red',flRed,dark),
    tone('blue','藍','Frame Blue',blue,navy)
   ],
   'flexair':[
    tone('black','黑','Blackout Black',black,ink),
    tone('red','紅','Thorn Red',red,wine),
    tone('blue','寶石藍','Tactile Blue Jewel',jewel,navy),
    tone('fl-red','螢光紅','Infinite Fluorescent Red',flRed,dark)
   ],
   'techstar':[
    tone('black-white','黑／白','Knif Black / White / Red',black,white,red),
    tone('blue-black','加州藍／黑','Knif UCLA Blue / Black / Yellow Fluo',ucla,black,neon),
    tone('orange-black','橘／黑','Knif Orange / Black / UCLA Blue',orange,black,ucla),
    tone('grey-orange','淺灰／螢光橘','Knif Light Gray / Orange Fluo / Black',light,flOrange,black)
   ],
   'ultraweld':[
    tone('fire','烈焰橘','Fire Orange',flOrange,dark),
    tone('black','黑','Black',black,ink),
    tone('fade-blue','漸層藍','Fade Blue',blue,navy),
    tone('fade-red','漸層紅','Fade Red',red,wine),
    tone('acid','酸黃','Acid Yellow',neon,black),
    tone('purple','紫','AI Purple',purple,dark)
   ],
   '360':[
    tone('black','黑','Tine Black',black,ink),
    tone('cranberry','蔓越莓紅','Tine Cranberry Red',cranberry,wine),
    tone('twilight','暮藍','Tine Twilight Blue',twilight,navy)
   ],
   'fluid':[
    tone('red-black','紅／黑','Grid Red / Black / Purple',red,black,purple),
    tone('black-grey','黑／淺灰','Grid Black / Light Gray / Purple',black,light,purple)
   ],
   'element':[
    tone('black','全黑','Classic Black / Black',black,ink),
    tone('black-orange','黑／橘','Racewear Black / Orange',black,orange),
    tone('black-grey','黑／灰','Racewear Black / Gray',black,grey),
    tone('navy-blue','深藍／藍','Factor Navy / Blue',navy,blue),
    tone('black-white','黑／白','Factor Black / White',black,white),
    tone('black-red','黑／紅','Factor Black / Red',black,red)
   ],
   'sepro':[
    tone('white-navy','白／深藍','Array White / Navy',white,navy),
    tone('bright-blue','亮藍','Blotted Bright Blue',brightBlue,blue),
    tone('black','黑','Vectra Black',black,ink),
    tone('black-white','黑／白','Salvo Black / White',black,white),
    tone('blue-navy','藍／深藍','Grid Blue / Navy',blue,navy)
   ]
  },
  { // 車褲
   '180':[
    tone('black','黑','Blackout Black',black,ink),
    tone('black-white','黑／白','Air Taper Black / White',black,white),
    tone('fl-red','螢光紅','Race Spec Fluorescent Red',flRed,dark),
    tone('blue','藍','Frame Blue',blue,navy),
    tone('midnight','午夜藍','Race Spec Midnight Blue',navy,black)
   ],
   'flexair':[
    tone('black','黑','Blackout Black',black,ink),
    tone('red','紅','Thorn Red',red,wine),
    tone('galaxy','星河藍','Galaxy Blue',twilight,navy)
   ],
   'techstar':[
    tone('black-white','黑／白','Knif Black / White / Red',black,white,red),
    tone('blue-black','加州藍／黑','Knif UCLA Blue / Black / Yellow Fluo',ucla,black,neon),
    tone('orange-black','橘／黑','Knif Orange / Black / UCLA Blue',orange,black,ucla)
   ],
   'iks':[
    tone('fire','烈焰橘','Fire Orange',flOrange,dark),
    tone('black','黑','Black',black,ink),
    tone('fade-blue','漸層藍','Fade Blue',blue,navy),
    tone('fade-red','漸層紅','Fade Red',red,wine),
    tone('acid','酸黃','Acid Yellow',neon,black),
    tone('purple','紫','AI Purple',purple,dark)
   ],
   '360':[
    tone('black','黑','Tine Black',black,ink),
    tone('cranberry','蔓越莓紅','Tine Cranberry Red',cranberry,wine),
    tone('twilight','暮藍','Tine Twilight Blue',twilight,navy)
   ],
   'fluid':[
    tone('red-black','紅／黑','Grid Red / Black / Purple',red,black,purple),
    tone('black-grey','黑／淺灰','Grid Black / Light Gray / Purple',black,light,purple)
   ],
   'element':[
    tone('black','全黑','Classic Black / Black',black,ink),
    tone('black-orange','黑／橘','Racewear Black / Orange',black,orange),
    tone('black-grey','黑／灰','Racewear Black / Gray',black,grey),
    tone('navy-blue','深藍／藍','Factor Navy / Blue',navy,blue),
    tone('black-white','黑／白','Factor Black / White',black,white),
    tone('black-red','黑／紅','Factor Black / Red',black,red)
   ],
   'sepro':[
    tone('white-navy','白／深藍','Array White / Navy',white,navy),
    tone('bright-blue','亮藍','Blotted Bright Blue',brightBlue,blue),
    tone('phantom','深灰／綠松石','Wavez Phantom / Turquoise',dark,turquoise)
   ]
  },
  { // 車靴
   'tech8':[
    tone('white-red','白／紅','White / Red',white,red),
    tone('black','黑','Black',black,ink),
    tone('white','白','White (vented)',white,pearl),
    tone('white-blue','白／藍','White / Blue',white,blue)
   ],
   'tech10':[
    tone('blue-black','藍／黑','Blue / Black',blue,black),
    tone('white-black','白／黑','White / Black / Bright Red',white,black,scarlet),
    tone('black-red','黑／螢光紅','Black / Red Fluo / Orange Fluo / White',black,flRed,flOrange),
    tone('red','紅','Red',red,wine)
   ],
   'instinct':[
    tone('white-black','白／黑','White / Black',white,black),
    tone('fl-red','螢光紅','Fluorescent Red',flRed,dark),
    tone('black','黑','Black',black,ink)
   ],
   'flexlock':[
    tone('graphene','石墨灰','Graphene',graphite,black),
    tone('white','白','White',white,pearl),
    tone('orange','橘','Orange',orange,dark),
    tone('red','紅','Red',red,dark)
   ],
   'sg12':[
    tone('black','黑','Black',black,ink),
    tone('stone','岩灰','Stone Grey',stone,graphite),
    tone('white','白','White',white,pearl)
   ],
   'crossfire':[
    tone('black','全黑','SRS Black / Black',black,ink),
    tone('white-black','白／黑','SRS White / Black',white,black),
    tone('white-red','白／紅','SRS White / Black / Red',white,red,black),
    tone('white-mint','白／螢光薄荷','SRS White / Fluo Mint / Fluo Coral',white,mint,coral)
   ],
   'tech7':[
    tone('black','黑','Black',black,ink),
    tone('black-red','黑／螢光紅','Black / Red Fluo',black,flRed),
    tone('white-black','白／黑','White / Black',white,black),
    tone('red','亮紅','Bright Red',scarlet,red)
   ],
   'comp':[
    tone('white-red','白／螢光紅','White / Fluorescent Red',white,flRed),
    tone('red','紅','Red',red,wine),
    tone('orange-yellow','橘／黃','Orange / Yellow',orange,yellow)
   ]
  },
  { // 手套
   'dirtpaw':[
    tone('black-white','黑／白','Black / White',black,white),
    tone('black','黑','Black',black,ink),
    tone('fl-red','螢光紅','Fluorescent Red',flRed,dark)
   ],
   'flexair':[
    tone('black','黑','Black',black,ink),
    tone('brown','肉豆蔻棕','Nutmeg Brown',nutmeg,mocha),
    tone('pink','螢光粉','Neon Pink',pink,raspberry)
   ],
   'fullbore':[
    tone('purple-black','紫／黑','Purple / Black',purple,black),
    tone('red-black','亮紅／黑','Bright Red / Black',scarlet,black),
    tone('black','黑','Black',black,ink),
    tone('black-white','黑／白','Black / White',black,white),
    tone('black-lilac','黑／淺紫','Black / Light Lilac',black,lilac)
   ],
   'lite':[
    tone('red','紅','Speed Red',red,dark),
    tone('orange','橘','Speed Orange',orange,dark),
    tone('khaki','卡其棕','Speed Khaki Brown',khaki,mocha),
    tone('black','黑','Black',black,ink)
   ],
   'bomber':[
    tone('black','黑','Black',black,ink),
    tone('black-green','黑／綠','Black / Green',black,green),
    tone('black-white','黑／白','Black / White',black,white)
   ],
   'radar':[
    tone('black','黑','Black',black,ink),
    tone('red-navy','烈焰紅／深藍','Fire Red / Deep Blue',scarlet,navy),
    tone('blue-white','加州藍／白','UCLA Blue / White',ucla,white),
    tone('blue-black','藍／黑','Blue / Black',blue,black),
    tone('mars-silver','火星紅／銀','Mars Red / Silver',mars,silver)
   ],
   'element':[
    tone('black','黑','Racewear Black',black,ink),
    tone('black-blue','黑／藍','Racewear Black / Blue',black,blue),
    tone('black-neon','黑／螢光黃','Racewear Black / Neon',black,neon)
   ],
   'air':[
    tone('blue','藍','Solid Blue',blue,navy),
    tone('slate','石板藍','Solid Slate Blue',slate,twilight),
    tone('red','紅','Solid Red',red,wine),
    tone('cyan','青','Solid Cyan',cyan,jewel)
   ]
  }
 ]
})();
function kitPaint(finishes,i,id){
 const paints=kitFinishes[i][id];
 return paints.find(p=>p.id===finishes[i][id])??paints[0]
}
function kitColorsFor(items,finishes){
 return items.flatMap((id,i)=>{
  const p=kitPaint(finishes,i,id);
  return [p.main,p.accent]
 })
}
function readKitFinishes(saved){
 // 舊的自訂色只用於比對已穿著的款式，不讓外部色碼直接寫入模型。
 function distance(a,b){
  return 2*((a>>16)-(b>>16))**2+4*((a>>8&255)-(b>>8&255))**2+((a&255)-(b&255))**2
 }
 return kitModels.map((list,i)=>{
  const choices={};
  for(const {id} of list){
   const paints=kitFinishes[i][id];
   const key=saved.finishes?.[i]?.[id]??(id==='oneal-3'?saved.solid:null);
   let paint=paints.find(p=>p.id===key);
   if(!paint&&!saved.finishes&&saved.colors&&saved.items[i]===id&&id!=='oneal-3'){
    const score=p=>distance(saved.colors[2*i],p.main)+distance(saved.colors[2*i+1],p.accent);
    paint=paints.reduce((a,b)=>score(a)<=score(b)?a:b)
   }
   choices[id]=(paint??paints[0]).id
  }
  return choices
 })
}
