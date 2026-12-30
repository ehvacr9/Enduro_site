// Test inputs only. The game never selects a layout using a model or user-agent.
const {devices}=require('playwright');
const common=[
 ['report',852,393,59,21],['short',844,304,47,21],['se',667,295,0,0],
 ['max',932,430,59,21],['small',640,280,0,0],['wide',915,412,32,15],
 ['smallBars',800,262,24,21],['narrow',740,360,0,0],
 ['zoom',568,240,12,12],['compact',480,270,0,0],['thin',700,218,30,18],
 ['edge',740,285,55,24],['fold',820,728,20,18],['square',690,615,0,14],
 ['window',910,541,36,18],['foldBars',762,547,10,18],
 ['tiny',568,310,44,21],['inApp',736,252,0,16,32,20],
 ['foldWide',1190,490,26,16],['inset',880,364,40,18,6,24],
 ['cover',374,270,0,16],['coverTall',374,360,0,16],['outer',524,420,0,16],
 ['open',1080,928,0,16],['shortNotch',640,268,44,21]
];

function inputs(platform){
 const cases=common.slice();
 // Boundaries, intermediate sizes and asymmetric insets, even without a profile.
 const widths=[550,598,635,665,709,739,741,751,766,800,801,843,900,901,921,980,1024,1152,1153,1230];
 const heights=[235,260,275,281,305,332,355,363,364,385,404,420,421,480,540,541,582,601,665,681];
 for(let i=0;i<widths.length;i++){
  for(const j of new Set([i,(7*i+3)%heights.length,(13*i+8)%heights.length])){
   const w=widths[i],h=Math.min(heights[j],w-10);
   cases.push(['range-'+i+'-'+j,w,h,i%3?0:38,j%2?21:8,i%3?32:0,j%5?0:18]);
  }
 }
 // Additional viewport classes from the reference tables linked in README.
 // A number of models share each CSS size and Android display zoom can change it.
 if(platform==='chromium'){
  const sizes=[
   ['galaxy',780,360],['galaxy-plus',832,384],['galaxy-a-s',891,411],['galaxy-ultra',1040,480],
   ['fold',933,704],['fold-cover',751,475],['fold-large',954,859],['flip',960,411],
   ['redmi',873,393],['redmi-poco',875,394],['redmi-pro',904,407],['xiaomi',890,400],
   ['xiaomi-ultra',914,411],['poco',924,427],['xperia',851,393],
   ['vivo-v',911,411],['vivo-x',933,420],['vivo',880,405],['oppo-a',917,411],['oppo-reno',920,419]
  ];
  for(const [id,w,h] of sizes){
   cases.push([id,w,h,30,14,0],[id+'-bars',w,h-90,0,16,30]);
  }
 }
 return cases.map(([id,width,height,left,bottom,right=left,top=0])=>({id,width,height,left,bottom,right,top}));
}

function profiles(platform){
 return Object.keys(devices).filter(name=>!name.includes('landscape')&&(platform==='webkit'
  ?/^iPhone (1[2-9]|Air|SE)/.test(name):/^(Galaxy (A55|S24|Z)|Pixel (7|8|9|10))/.test(name)));
}
function screens(name){
 const device=devices[name],size=device.screen||device.viewport;
 const width=Math.max(size.width,size.height),height=Math.min(size.width,size.height);
 const ios=name.startsWith('iPhone'),se=name.includes('SE'),fold=name.includes('Fold')&&!name.includes('Cover');
 const edge=se||fold||width<550?0:ios?(width>=852?59:47):30;
 const bottom=se?0:ios?21:16;
 return [0,1,2].map(i=>({
  id:name.replace(/\W+/g,'-')+'-'+i,width,height:height-[0,54,Math.min(90,height-234)][i],
  left:i===2&&!ios?0:edge,right:i===1&&!ios?0:edge,bottom,top:0
 }));
}
module.exports={inputs,profiles,screens};
