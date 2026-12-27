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
  mirrorBlue=0x2164eb,mirrorRed=0xf34222,coral=0xff655c,copper=0xff8322,gold=0xfad232,emerald=0x49d584,
  olive=0x585a36,sage=0x8b9f83,ash=0x898781;
 // 對應 kitShader 的局部印花。沒有指定時沿用帽殼、布片與護具本身的分色。
 const honeycomb=1,fracture=2,stripes=3,checks=4,grid=5,tiger=6,dots=7,tricolor=8,wave=9;
 // edition 是每款內部的印花版面編號，存檔仍使用色號。
 const twill=10,tine=11,heritage=12,knif=13,fluidGrid=14;
 function tone(id,name,label,main,accent,detail,print,edition=0){return {id,name,label,main,accent,detail,print,edition}}
 return [
  { // 安全帽
   'oneal-3':[
    ...onealSolids.map(p=>tone(p.id,p.name,p.label,p.shell,p.trim)),
    tone('hexx','HEXX・黑白紅','HEXX Black / White / Red',black,white,red,honeycomb),
    tone('haze','HAZE・黑紅螢黃','HAZE Black / Red / Neon Yellow',ink,red,neon,wave),
    tone('ride','RIDE・藍白紅','RIDE Blue / White / Red',blue,white,red,stripes)
   ],
   'oneal-10':[
    tone('black','碳黑','Prodigy Black',carbon,dark,red,twill),
    tone('black-white','黑／白','Race Black / White',carbon,white),
    tone('race-neon','Race・黑螢黃','Race Black / Neon Yellow',carbon,neon,undefined,stripes)
   ],
   'aviator-22':[
    tone('white','亮白','Color White Gloss',white,pearl),
    tone('black','消光黑','Color Black Matt',black,ink),
    tone('double-orange','Double・橙黃','Double Orange Gloss · AV22DB32',orange,yellow,white,fracture,4),
    tone('ottobiano','Ottobiano・藍白','Ottobiano Blue Gloss · AV22CO18',blue,white,neon,stripes,7),
    tone('warning','Warning・黑紅','Warning Red Gloss · AV22WA55',black,red,grey,fracture,5),
    tone('qatar','Qatar・黃藍','Qatar Yellow Gloss · AV22CQ31',neon,blue,red,stripes,6)
   ],
   'aviator-3':[
    tone('black','消光黑','Color Black Matt',black,ink),
    tone('white','亮白','Color White Gloss',white,pearl),
    tone('rampage','Rampage・亮藍','Rampage Blue Gloss',blue,navy,undefined,fracture),
    tone('spin-blue','Spin・黃藍','Spin Yellow / Blue Gloss',yellow,blue,undefined,stripes),
    tone('spin-orange','Spin・螢光橙','Spin Orange Fluo Matt',flOrange,dark,undefined,stripes),
    tone('spin-red','Spin・消光紅','Spin Red Matt',red,ink,undefined,stripes)
   ],
   'gpx-65':[
    tone('carbon-white','碳黑／白','Carbon / White',carbon,white),
    tone('red-grey','紅／灰','V01 Red / Grey / White',red,grey,white,fracture,7),
    tone('silver','銀灰白','Silver / Grey / White',graphite,silver,white,stripes,3)
   ],
   'moto-95':[
    tone('carbon','碳纖灰','Carbon',graphite,carbon,undefined,twill,6),
    tone('carbon-white','碳黑／白','Carbon / White',carbon,white,undefined,undefined,5),
    tone('carbon-black','碳纖灰／黑','Carbon / Black',carbon,ink,undefined,twill),
    tone('carbon-25','2025・白黑紅','Carbon White · 2025 catalogue',white,black,red,fracture)
   ],
   'impact-3':[
    tone('orange-yellow','橘／黃','206 Orange / Yellow',orange,yellow),
    tone('orange-blue','橘／藍','204 Orange / Blue',orange,blue),
    tone('red-yellow','紅／黃','Red / Yellow',red,yellow),
    tone('red-blue','紅／藍','Red / Blue',red,blue,undefined,fracture),
    tone('green','白／螢光綠','White / Green Fluo',white,lime,undefined,fracture),
    tone('black-yellow','黑／黃','Black / Yellow',black,yellow,undefined,fracture)
   ],
   'xtrack':[
    tone('grey-red','灰／紅','295 Grey / Red',grey,red),
    tone('white-black','白／黑','White / Black',white,black),
    tone('white-red','白／紅','White / Red',white,red),
    tone('black-yellow','黑／螢黃','Black / Fluo Yellow',black,neon,white,stripes,7),
    tone('black-white','黑／白','Black / White',black,white,undefined,stripes),
    tone('turquoise','綠松石／黃','Turquoise / Yellow',turquoise,yellow,undefined,stripes)
   ]
  },
  { // 風鏡，先鏡片再鏡帶
   'racecraft':[
    tone('andre-silver','黑帶・銀鏡','Andre · Silver Mirror',silver,black,neon,checks,7),
    tone('andre-clear','黑帶・透明','Andre · Clear',clear,black,neon,checks,7),
    tone('kloog','淺綠帶・透明','Kloog · Clear',clear,lime,black,0,1),
    tone('cox','螢光黃帶・透明','Cox · Clear',clear,neon,black,0,2),
    tone('brentwood','紫帶・藍鏡','Brentwood · Blue Mirror',mirrorBlue,purple,black,0,3),
    tone('magemo','黑灰帶・紅鏡','Magemo · Red Mirror',mirrorRed,carbon,white,0,4),
    tone('crush','Crush・紅鏡','Crush · Red Mirror',mirrorRed,pearl,flOrange,stripes,5),
    tone('flash','Flash・金鏡','Flash · Gold Mirror',gold,carbon,red,stripes,6)
   ],
   'armega':[
    tone('black-silver','黑帶・銀鏡','Black · Mirror Silver',silver,black),
    tone('black-clear','黑帶・透明','Black · Clear',clear,black),
    tone('red-red','紅帶・紅鏡','Red · Mirror Red',mirrorRed,red),
    tone('red-clear','紅帶・透明','Red · Clear',clear,red),
    tone('blue-clear','藍・透明','Blue · Clear',clear,blue),
    tone('blue-mirror','藍・藍鏡','Blue · Mirror Blue',mirrorBlue,blue)
   ],
   'airbrake':[
    tone('white-clear','白帶・透明','Matte White Speed · Clear',clear,white),
    tone('gunmetal-dark','鐵灰帶・深灰','Tuff Blocks Gunmetal Black · Dark Grey',smoke,graphite),
    tone('black-low','黑帶・低光','Matte Black · Prizm MX Low Light',rose,black),
    tone('heritage','復古紅・火焰鏡','Heritage Stripe Red · Prizm MX Torch Iridium',mirrorRed,red,undefined,heritage),
    tone('wired','電藍・藍寶石鏡','Blue Wired · Prizm MX Sapphire Iridium',mirrorBlue,blue),
    tone('jade','亮黑・翡翠鏡','Jet Black · Prizm MX Jade Iridium',emerald,ink)
   ],
   'velocity':[
    tone('royal','皇家藍帶・淺灰','Royal · Light Grey 58%',lightSmoke,blue),
    tone('red','紅帶・透明','Red · Clear 83%',clear,red),
    tone('graphene','石墨灰帶・淺灰','Graphene Grey · Light Grey 58%',lightSmoke,graphite),
    tone('flame','火焰橙・透明','Flame · Clear 83%',clear,flOrange),
    tone('ruby','寶石紅・玫瑰鏡','Cryztal Ruby Red · Rose 32%',rose,cranberry),
    tone('blue','藍・紫鏡','Cryztal Blue · Purple 75%',lilac,blue)
   ],
   'prospect':[
    tone('orange','橘黑帶・橘鏡','Orange / Black · Orange Chrome Works',copper,orange,black),
    tone('doppler','黑黃帶・黃鏡','Doppler Black / Neon Yellow · Yellow Chrome Works',gold,neon,black),
    tone('black','黑白帶・綠鏡','Black / White · Green Chrome Works',emerald,black,white),
    tone('chrome-blue','藍白・藍鉻鏡','Blue / White · Blue Chrome Works',mirrorBlue,blue,white,stripes),
    tone('zebra','斑馬紋・粉鉻鏡','Zebra Black / Pink · Pink Chrome Works',pink,black,pink,tiger),
    tone('purple-chrome','白黑・紫鉻鏡','White / Black · Purple Chrome Works',purple,white,black)
   ],
   'foundation':[
    tone('black','霧黑帶・透明','Matte Black · Clear',clear,black),
    tone('blue','霧藍帶・透明','Matte Blue · Clear',clear,blue),
    tone('smoke','消光煙灰・透明','Matte Smoke · Clear',clear,smoke),
    tone('checkers','方格旗・透明','Checkers · Clear',clear,white,undefined,checks),
    tone('usa','美國色・透明','Matte USA · Clear',clear,navy,undefined,tricolor)
   ],
   'vue':[
    tone('black','黑帶・透明','Core Black · Clear',clear,black),
    tone('red','螢光紅帶・透明','Core Flo Red · Clear',clear,flRed),
    tone('orange','螢光橘帶・透明','Core Flo Orange · Clear',clear,flOrange),
    tone('yellow','螢光黃帶・透明','Core Flo Yellow · Clear',clear,neon),
    tone('steel','鋼灰帶・透明','Core Steel Grey · Clear',clear,grey),
    tone('jewel','寶石藍・銀鏡','Core Blue Jewel · Silver Mirror',silver,jewel)
   ],
   'strata':[
    tone('blue-clear','藍帶・透明','Blue · Clear',clear,blue),
    tone('blue-mirror','藍帶・紅藍鏡','Blue · Mirror Red/Blue',mirrorBlue,blue,mirrorRed),
    tone('purple-clear','紫帶・透明','Purple · Clear',clear,purple),
    tone('purple-mirror','紫帶・紅藍鏡','Purple · Red/Blue Mirror',mirrorBlue,purple,mirrorRed),
    tone('red-clear','紅黑帶・透明','Red / Black · Clear',clear,red),
    tone('red-mirror','紅黑帶・紅鏡','Red / Black · Mirror Red',mirrorRed,red),
    tone('yellow','螢光黃・粉鏡','Neon Yellow · Mirror Pink',pink,neon),
    tone('orange','螢光橙・金鏡','Neon Orange · Mirror True Gold',gold,flOrange),
    tone('green','螢光綠・藍鏡','Neon Green · Blue Mirror',mirrorBlue,lime)
   ]
  },
  { // 車衣
   '180':[
    tone('white-red','白／紅','Flow White / Red',white,red),
    tone('black','黑','Blackout Black',black,ink),
    tone('fl-red','螢光紅','Race Spec Fluorescent Red',flRed,dark),
    tone('blue','藍','Frame Blue',blue,navy),
    tone('draft','Draft・橙','Draft Sunburst Orange',orange,mars,undefined,stripes),
    tone('shield','Shield・橙黃','Shield Fluorescent Yellow',neon,black,undefined,fracture)
   ],
   'flexair':[
    tone('black','黑','Blackout Black',black,ink),
    tone('red','紅','Thorn Red',red,wine),
    tone('blue','寶石藍','Tactile Blue Jewel',jewel,navy),
    tone('fl-red','螢光紅','Infinite Fluorescent Red',flRed,dark),
    tone('fracture','Fracture・白黑','Fracture White / Black',white,black,undefined,fracture),
    tone('grid','Grid・黑橙','Grid Black / Orange',black,orange,undefined,grid,3)
   ],
   'techstar':[
    tone('black-white','黑／白','Knif Black / White / Red',black,white,red,knif),
    tone('blue-black','加州藍／黑','Knif UCLA Blue / Black / Yellow Fluo',ucla,black,neon,knif),
    tone('orange-black','橘／黑','Knif Orange / Black / UCLA Blue',orange,black,ucla,knif),
    tone('grey-orange','淺灰／螢光橘','Knif Light Gray / Orange Fluo / Black',light,flOrange,black,knif),
    tone('melt-red','Melt・亮紅灰','Melt Bright Red / Gray',scarlet,grey,undefined,wave),
    tone('melt-neon','Melt・螢黃藍','Melt Yellow Fluo / Blue',neon,blue,undefined,wave)
   ],
   'ultraweld':[
    tone('fire','烈焰橘','Fire Orange',flOrange,dark),
    tone('black','黑','Black',black,ink),
    tone('fade-blue','漸層藍','Fade Blue',blue,navy),
    tone('fade-red','漸層紅','Fade Red',red,wine),
    tone('acid','酸黃','Acid Yellow',neon,black),
    tone('purple','紫','AI Purple',purple,dark),
    tone('tiger','Tiger・桃紅綠','Tiger Pink',pink,ink,undefined,tiger),
    tone('royal','皇家藍','Royal',ucla,twilight)
   ],
   '360':[
    tone('black','黑','Tine Black',black,ink),
    tone('cranberry','蔓越莓紅','Tine Cranberry Red',cranberry,wine),
    tone('twilight','暮藍','Tine Twilight Blue',twilight,navy,undefined,tine,7),
    tone('sky','Foundry・天藍','Foundry Sky Blue',cyan,ucla,undefined,fracture),
    tone('yellow','Tine・螢黃','Tine Fluorescent Yellow',neon,black,undefined,stripes),
    tone('foundry','Foundry・黑灰','Foundry Black / Grey',black,grey,undefined,fracture)
   ],
   'fluid':[
    tone('red-black','紅／黑','Grid Red / Black / Purple',red,black,purple,fluidGrid),
    tone('black-grey','黑／淺灰','Grid Black / Light Gray / Purple',black,light,purple,fluidGrid),
    tone('lilac','Drag・丁香紫','Drag Light Lilac / Blue Iris / Gold',lilac,twilight,gold,stripes),
    tone('blue','Drag・深藍紅','Drag Blue Navy / Fire Red / White',navy,scarlet,white,stripes),
    tone('mono','Drag・黑白紅','Drag Black / White / Light Blue / Red Fluo',black,white,flRed,stripes)
   ],
   'element':[
    tone('black','全黑','Classic Black / Black',black,ink),
    tone('black-orange','黑／橘','Racewear Black / Orange',black,orange),
    tone('black-grey','黑／灰','Racewear Black / Gray',black,grey),
    tone('navy-blue','深藍／藍','Factor Navy / Blue',navy,blue),
    tone('black-white','黑／白','Factor Black / White',black,white),
    tone('black-red','黑／紅','Factor Black / Red',black,red),
    tone('villain','Villain・白黑','Villain White',white,black,undefined,dots,2)
   ],
   'sepro':[
    tone('white-navy','白／深藍','Array White / Navy',white,navy),
    tone('bright-blue','亮藍','Blotted Bright Blue',brightBlue,blue),
    tone('black','黑','Vectra Black',black,ink),
    tone('black-white','黑／白','Salvo Black / White',black,white),
    tone('blue-navy','藍／深藍','Grid Blue / Navy',blue,navy),
    tone('stripes','條紋紅黑','Stripes Infra Red / Black',flRed,black,undefined,stripes,4),
    tone('radian','Radian・紅白','Radian Red / White',red,white,undefined,stripes)
   ]
  },
  { // 車褲
   '180':[
    tone('black','黑','Blackout Black',black,ink),
    tone('black-white','黑／白','Air Taper Black / White',black,white),
    tone('fl-red','螢光紅','Race Spec Fluorescent Red',flRed,dark),
    tone('blue','藍','Frame Blue',blue,navy),
    tone('midnight','午夜藍','Race Spec Midnight Blue',navy,black),
    tone('lean','Lean・螢光橙','Lean Fluorescent Orange',flOrange,dark,undefined,stripes),
    tone('shield','Shield・橙黃','Shield Fluorescent Yellow',neon,black,undefined,fracture)
   ],
   'flexair':[
    tone('black','黑','Blackout Black',black,ink),
    tone('red','紅','Thorn Red',red,wine),
    tone('galaxy','星河藍','Galaxy Blue',twilight,navy),
    tone('fracture','Fracture・白黑','Fracture White / Black',white,black,undefined,fracture),
    tone('grid','Grid・黑橙','Grid Black / Orange',black,orange,undefined,grid)
   ],
   'techstar':[
    tone('black-white','黑／白','Knif Black / White / Red',black,white,red,knif),
    tone('blue-black','加州藍／黑','Knif UCLA Blue / Black / Yellow Fluo',ucla,black,neon,knif),
    tone('orange-black','橘／黑','Knif Orange / Black / UCLA Blue',orange,black,ucla,knif),
    tone('grey-orange','Knif・灰橙黑','Knif Light Gray / Orange Fluo / Black',light,flOrange,black,knif),
    tone('ocuri','Ocuri・橙紫黑','Ocuri Hot Orange / Purple / Black',flOrange,purple,black,fracture),
    tone('coast','Beast・黑橙','Beast Coast Pirate Black / Hot Orange',ink,flOrange,undefined,stripes)
   ],
   'iks':[
    tone('fire','烈焰橘','Fire Orange',flOrange,dark),
    tone('black','黑','Black',black,ink),
    tone('fade-blue','漸層藍','Fade Blue',blue,navy),
    tone('fade-red','漸層紅','Fade Red',red,wine),
    tone('acid','酸黃','Acid Yellow',neon,black),
    tone('purple','紫','AI Purple',purple,dark),
    tone('tiger','Tiger・桃紅綠','Tiger Pink',pink,ink,undefined,tiger),
    tone('royal','皇家藍','Royal',ucla,twilight)
   ],
   '360':[
    tone('black','黑','Tine Black',black,ink),
    tone('cranberry','蔓越莓紅','Tine Cranberry Red',cranberry,wine),
    tone('twilight','暮藍','Tine Twilight Blue',twilight,navy,undefined,tine,7),
    tone('sky','Foundry・天藍','Foundry Sky Blue',cyan,ucla,undefined,fracture),
    tone('divider','Divider・螢橙','Divider Fluorescent Orange',flOrange,black,undefined,fracture),
    tone('yellow','Tine・螢黃','Tine Fluorescent Yellow',neon,black,undefined,stripes)
   ],
   'fluid':[
    tone('red-black','紅／黑','Grid Red / Black / Purple',red,black,purple,fluidGrid),
    tone('black-grey','黑／淺灰','Grid Black / Light Gray / Purple',black,light,purple,fluidGrid),
    tone('lilac','Drag・丁香紫','Drag Light Lilac / Blue Iris / Gold',lilac,twilight,gold,stripes),
    tone('blue','Drag・深藍紅','Drag Blue Navy / Fire Red / White',navy,scarlet,white,stripes),
    tone('mono','Drag・黑白紅','Drag Black / White / Light Blue / Red Fluo',black,white,flRed,stripes),
    tone('orange','Grid・橙藍','Grid Orange / UCLA Blue',orange,ucla,undefined,grid)
   ],
   'element':[
    tone('black','全黑','Classic Black / Black',black,ink),
    tone('black-orange','黑／橘','Racewear Black / Orange',black,orange),
    tone('black-grey','黑／灰','Racewear Black / Gray',black,grey),
    tone('navy-blue','深藍／藍','Factor Navy / Blue',navy,blue),
    tone('black-white','黑／白','Factor Black / White',black,white),
    tone('black-red','黑／紅','Factor Black / Red',black,red),
    tone('olive','黑／橄欖綠','Racewear Black / Olive',black,olive),
    tone('attack','Attack・黑螢黃','Attack Black / Neon Yellow',black,neon,undefined,fracture)
   ],
   'sepro':[
    tone('white-navy','白／深藍','Array White / Navy',white,navy),
    tone('bright-blue','亮藍','Blotted Bright Blue',brightBlue,blue),
    tone('phantom','深灰／綠松石','Wavez Phantom / Turquoise',dark,turquoise),
    tone('stripes','條紋紅黑','Stripes Infra Red / Black',flRed,black,undefined,stripes,4),
    tone('radian','Radian・紅白','Radian Red / White',red,white,undefined,stripes),
    tone('navy','Wavez・深藍紅','Wavez Navy / Red',navy,red,undefined,fracture),
    tone('salvo','Salvo・黑白','Salvo Black / White',black,white,undefined,stripes)
   ]
  },
  { // 車靴
   'tech8':[
    tone('white-red','白／紅','White / Red',white,red),
    tone('black','黑','Black',black,ink),
    tone('white','白','White (vented)',white,pearl),
    tone('white-blue','白／藍','White / Blue',white,blue),
    tone('silver','銀灰','Silver',silver,graphite)
   ],
   'tech10':[
    tone('blue-black','藍／黑','Blue / Black',blue,black),
    tone('white-black','白／黑','White / Black / Bright Red',white,black,scarlet),
    tone('black-red','黑／螢光紅','Black / Red Fluo / Orange Fluo / White',black,flRed,flOrange),
    tone('red','紅','Red',red,wine),
    tone('neon','螢黃黑紅','Yellow Fluo / Black / Red Fluo',neon,black,flRed)
   ],
   'instinct':[
    tone('white-black','白／黑','White / Black',white,black),
    tone('fl-red','螢光紅','Fluorescent Red',flRed,dark),
    tone('black','黑','Black',black,ink),
    tone('orange','螢光橙','Fluorescent Orange',flOrange,dark),
    tone('yellow','螢光黃','Fluorescent Yellow',neon,dark),
    tone('twilight','暮藍','Twilight Blue',twilight,navy)
   ],
   'flexlock':[
    tone('graphene','石墨灰','Graphene',graphite,black),
    tone('white','白','White',white,pearl),
    tone('orange','橘','Orange',orange,dark),
    tone('red','紅','Red',red,dark),
    tone('copper','紅銅／黑','Copper',nutmeg,black),
    tone('jw22','JW22・紅白','JW22',white,red)
   ],
   'sg12':[
    tone('black','黑','Black',black,ink),
    tone('stone','岩灰','Stone Grey',stone,graphite),
    tone('white','白','White',white,pearl),
    tone('blue','純藍','Solid Blue',blue,navy),
    tone('red','純紅','Solid Red',red,wine),
    tone('orange','灰白橙','Orange / Grey / White',light,orange)
   ],
   'crossfire':[
    tone('black','全黑','SRS Black / Black',black,ink,undefined,0,7),
    tone('white-black','白／黑','SRS White / Black',white,black),
    tone('white-red','白／紅','SRS White / Black / Red',white,red,black),
    tone('white-mint','白／螢光薄荷','SRS White / Fluo Mint / Fluo Coral',white,mint,coral),
    tone('violet','紫黑螢黃','SRS Violet / Black / Fluo Yellow',purple,black,neon)
   ],
   'tech7':[
    tone('black','黑','Black',black,ink),
    tone('black-red','黑／螢光紅','Black / Red Fluo',black,flRed),
    tone('white-black','白／黑','White / Black',white,black),
    tone('red','亮紅','Bright Red',scarlet,red),
    tone('neon','螢黃／黑','Yellow Fluo / Black',neon,black),
    tone('blue','藍','Blue',blue,navy)
   ],
   'comp':[
    tone('white-red','白／螢光紅','White / Fluorescent Red',white,flRed),
    tone('red','紅','Red',red,wine),
    tone('orange-yellow','橘／黃','Orange / Yellow',orange,yellow),
    tone('black-grey','黑／灰','Black / Grey',black,grey),
    tone('blue','藍／黑','Blue / Black',blue,black)
   ]
  },
  { // 手套
   'dirtpaw':[
    tone('black-white','黑／白','Black / White',black,white),
    tone('black','黑','Black',black,ink),
    tone('fl-red','螢光紅','Fluorescent Red',flRed,dark),
    tone('blue','藍','Blue',blue,navy),
    tone('yellow','螢光黃','Fluorescent Yellow',neon,black)
   ],
   'flexair':[
    tone('black','黑','Black',black,ink),
    tone('brown','肉豆蔻棕','Nutmeg Brown',nutmeg,mocha),
    tone('pink','螢光粉','Neon Pink',pink,raspberry),
    tone('sage','鼠尾草綠','Sage Green',sage,olive),
    tone('red','螢光紅','Fluorescent Red',flRed,dark),
    tone('turquoise','綠松石','Turquoise',turquoise,jewel)
   ],
   'fullbore':[
    tone('purple-black','紫／黑','Purple / Black',purple,black),
    tone('red-black','亮紅／黑','Bright Red / Black',scarlet,black),
    tone('black','黑','Black',black,ink),
    tone('black-white','黑／白','Black / White',black,white),
    tone('black-lilac','黑／淺紫','Black / Light Lilac',black,lilac),
    tone('ucla','加州藍／黑','UCLA Blue / Black',ucla,black),
    tone('yellow','螢光黃／黑','Yellow Fluo / Black',neon,black),
    tone('orange','橙／黑','Orange / Black',orange,black)
   ],
   'lite':[
    tone('red','紅','Speed Red',red,dark),
    tone('orange','橘','Speed Orange',orange,dark),
    tone('khaki','卡其棕','Speed Khaki Brown',khaki,mocha),
    tone('black','黑','Black',black,ink),
    tone('burn','火橙／黑','Burn',flOrange,black),
    tone('ice','冰灰／黑','Ice',pearl,black)
   ],
   'bomber':[
    tone('black','黑','Black',black,ink),
    tone('black-green','黑／綠','Black / Green',black,green,undefined,0,7),
    tone('black-white','黑／白','Black / White',black,white),
    tone('citadel','城堡藍','Citadel Blue',slate,navy),
    tone('ash','灰燼','Ash',ash,black),
    tone('taupe','灰褐','Taupe',khaki,mocha)
   ],
   'radar':[
    tone('black','黑','Black',black,ink),
    tone('red-navy','烈焰紅／深藍','Fire Red / Deep Blue',scarlet,navy),
    tone('blue-white','加州藍／白','UCLA Blue / White',ucla,white),
    tone('blue-black','藍／黑','Blue / Black',blue,black),
    tone('mars-silver','火星紅／銀','Mars Red / Silver',mars,silver),
    tone('yellow','螢黃／黑','Yellow Fluo / Black',neon,black),
    tone('purple','紫／螢黃','Purple / Yellow Fluo',purple,neon,undefined,0,7)
   ],
   'element':[
    tone('black','黑','Racewear Black',black,ink),
    tone('black-blue','黑／藍','Racewear Black / Blue',black,blue),
    tone('black-neon','黑／螢光黃','Racewear Black / Neon',black,neon),
    tone('red','黑／紅','Racewear Black / Red',black,red),
    tone('orange','黑／橙','Racewear Black / Orange',black,orange),
    tone('grey','黑／灰','Racewear Black / Gray',black,grey)
   ],
   'air':[
    tone('blue','藍','Solid Blue',blue,navy),
    tone('slate','石板藍','Solid Slate Blue',slate,twilight),
    tone('red','紅','Solid Red',red,wine),
    tone('cyan','青','Solid Cyan',cyan,jewel),
    tone('yellow','螢光黃','Solid Flo Yellow',neon,yellow),
    tone('black','黑','Solid Black',black,ink),
    tone('orange','橙','Solid Orange',orange,mars),
    tone('cyclops','Cyclops・黑黃','Cyclops Black / Flo Yellow',black,neon,undefined,stripes,1)
   ]
  },
  { // 護具的顏色只列對應款式的版本，不套用越野衣色票。
   raceframe:[tone('black','黑','Black',black,graphite),tone('shadow','深影灰','Dark Shadow',graphite,ink)],
   r3:[tone('black','黑','Black',black,ink),tone('white','白','White',white,ink)],
   impact:[tone('black','黑','Black',black,graphite),tone('yellow','螢光黃','Flo Yellow',neon,black),tone('shadow','深影灰','Dark Shadow',graphite,ink)],
   a1:[tone('white','白黑紅','White / Black / Red',white,red)],
   bionic:[tone('black','黑白','Black / White',black,white),tone('white','白黑','White / Black',white,black)],
   leatt35:[tone('black','黑','Black',black,graphite),tone('white','白','White',white,black),tone('red','紅','Red',red,black)],
   pro35:[tone('black','黑','Black',ink,black),tone('white','白','White',white,black)],
   pro55:[tone('black','黑','Black',carbon,black),tone('white','白','White',white,carbon)]
  },
  {
   'titan-race':[tone('black','黑','Black',black,graphite)],
   'titan-sport':[tone('black','黑','Black',black,ink)],
   'titan-pro':[tone('black','黑','Black',ink,graphite)],
   'bionic-plus':[tone('black','黑','Black',black,carbon)],
   sx1:[tone('black-red','黑紅','Black / Red',black,red)],
   dual:[tone('black','黑','Black',black,carbon),tone('white','白','White',white,black),tone('grey','鍛灰','Forge Grey',graphite,black)],
   'dual-pro':[tone('black','黑','Black',ink,graphite),tone('white','白','White',white,ink)],
   '3df':[tone('black','黑','Black',carbon,ink)]
  },{
   'el-race':[tone('black','黑','Black',black,graphite)],
   'el-sport':[tone('black','黑','Black',carbon,ink)],
   'el-pro':[tone('black','黑','Black',black,dark)],
   'el-plus':[tone('black','黑','Black',carbon,black)],
   'el-flex':[tone('black-red','黑／紅','Black Red',ink,red)],
   'el-iii':[tone('black','黑','Black',black,carbon)],
   contour:[tone('black','黑','Black',black,graphite),tone('white','白／黑','White / Black',white,ink),tone('flint','燧石灰','Flint',stone,carbon)],
   'el-60':[tone('black','黑','Black',ink,carbon),tone('white','白／黑','White / Black',pearl,black),tone('flint','燧石灰','Flint',stone,dark)]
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
   if(!paint&&!saved.finishes&&saved.colors?.length>i*2+1&&saved.items[i]===id&&id!=='oneal-3'){
    const score=p=>distance(saved.colors[2*i],p.main)+distance(saved.colors[2*i+1],p.accent);
    paint=paints.reduce((a,b)=>score(a)<=score(b)?a:b)
   }
   choices[id]=(paint??paints[0]).id
  }
  return choices
 })
}
