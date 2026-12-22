// TWD97 / TM2 121。直接查詢原始 20 m 格網，避免在另一個原點重複內插。
// 以停車點為基準做局部投影，保留網格相對真北的小角度旋轉。
function terrainDatum(x,z){
 const dx=clamp((719.40486244+0.9999478682*x+0.0026676268*z)*.05,0,topo.n-1.0001);
 const dz=clamp((175.79533850+-0.0027048011*x+0.9998977030*z)*.05,0,topo.m-1.0001);
 const i=floor(dx),j=floor(dz),k=i+j*topo.n,t=dx-i,u=dz-j,a=topo.cm;
 return mix(mix(a[k],a[k+1],t),mix(a[k+topo.n],a[k+topo.n+1],t),u)*.01-247
}
// 線形以 OpenStreetMap 道路、公開 GPX 點位、Wikiloc 84799142 及 136024392 的公開路線圖和實拍路口校對。
// OSM 軌跡未標車種，不以時間差估速。地形、碰撞、計時與地圖共用這份路網。
const geoNodes=[
 [[3,-11],[0,0],[-5,21],[-3,34],[-27,32],[-53,28],[-68,29],[-104,54],[-111,71],[-114,88],[-123,107],[-132,136],[-136,171],[-152,193],[-171,211],[-186,232],[-192,246],[-201,265],[-205,288],[-219,308],[-233,325],[-252,341],[-273,366],[-303,402],[-350,444],[-377,466],[-399,495],[-406,514],[-421,534],[-428,550],[-447,578],[-459,645],[-471,722],[-502,831],[-494,849],[-476,871],[-457,870],[-416,888],[-384,911],[-353,933],[-328,941],[-307,948],[-282,958],[-256,954],[-250,912],[-246,889],[-237,858],[-215,834],[-196,826],[-177.47,986.63],[-161.76,1010.05],[-158.24,1026.2],[-159.87,1102.12],[-153.64,1116.67],[-158.24,1148.16],[-152.29,1195.82],[-158.79,1228.66],[-88.35,1284.11],[-50.51,1316.16],[-45.97,1298.45],[-39.67,1274.96],[-63.29,1234.76],[-75.89,1186.21],[-79.07,1143.96],[-71.7,1110.98],[-71.7,1064.99],[-65.57,1041.78],[-57.79,1014.92],[-60,966],[-64,923],[-63,881],[-43,851],[-38,828],[-17,792],[-3,750],[-7,694],[-19,652],[-27,608],[-15,589],[-12,562],[-9,538],[11,474],[10,429],[18,398],[26,359],[29,321],[31,294],[19,248],[10,201],[6,143],[34,142],[106,184],[130,187],[149,198],[169,188],[189,204],[208,214],[225,221],[243,224],[267,230],[296,240],[297,219],[272,208],[246,200],[230,199],[216,196],[187,187],[175.51,160.66],[161,149],[136,132],[118,120],[110,108],[111,80],[109,60],[95,53],[72,52],[54,54],[40,62],[11,30],[12,10],[12,-8]],
 [[-3,34],[-3,75],[4,106],[-23,137],[-50,153],[-77,169],[-96,192],[-108,206],[-123,218],[-132,238],[-151,273],[-166,292],[-204,309],[-219,318],[-234,331],[-252,341]],
 [[-50.51,1316.16],[-15,1290],[8,1247],[9,1209],[14,1183],[12,1136],[30,1104],[38,1056],[47,1015],[44,964],[35,921],[49,894],[60,861],[71,827],[78,804],[102,754],[107,695],[117,647],[130,596],[165,575],[182,574],[194,549],[215,533],[233,513],[257,470],[276,433],[280,393],[279,358],[307,328],[325,302],[300,305],[301,268],[296,240]],
 [[-196,826],[-183,819],[-160,806],[-125,784],[-96,767],[-77,749],[-55,726],[-61,668],[-68,630],[-57,614],[-27,608]],
 [[-459,645],[-445,647],[-421,644],[-403,643],[-388,647],[-385,668],[-378,690],[-371,712],[-356,730],[-327,749],[-307,774],[-279,789],[-263,801],[-252,815],[-237,823],[-215,834]],
 [[-502,831],[-521,872],[-536,947],[-544,1005],[-544,1034],[-539,1060],[-533,1091],[-526,1229],[-517,1254],[-486.84,1289.39],[-480.66,1350.91],[-449,1337],[-404,1325],[-369,1303],[-332,1314],[-320,1299],[-341,1267],[-315,1235],[-279,1220],[-260,1192],[-232,1178],[-212,1198],[-201,1232],[-185,1241],[-158.79,1228.66]],
 [[-45.97,1298.45],[-46.97561066041557,1293.899754612149],[-46.97123571089941,1288.8649969357741],[-44.922961653409345,1283.119428675331],[-42.67316834184982,1278.938687034753],[-39.67,1274.96]],
 [[-132,238],[-138.48175769716306,242.18476010725433],[-144.71408867849328,246.95806614596077],[-148.29563005115958,252.71722940079908],[-149.23935639824606,261.2677779552378],[-151.09290426549737,267.5118519701586],[-151,273]],
 [[-63.29,1234.76],[-62.65318633189001,1228.3763264218705],[-63.12066036529981,1219.6882429578327],[-65.23395948072688,1210.3908937066356],[-66.30172121565644,1201.3404003566895],[-68.89831309751241,1194.2412795062546],[-73.0140557854475,1189.0910191121861],[-75.89,1186.21]],
 [[-256,954],[-247,956],[-241,969],[-234,979],[-224,984],[-219,993],[-218,1006],[-210,1020],[-206,1039],[-209,1054],[-204,1066],[-193,1078],[-188,1091],[-188,1107],[-184,1126],[-184,1141],[-180,1158],[-176,1170],[-177,1190],[-169,1206],[-166,1218],[-158.79,1228.66]],
 [[-39.67,1274.96],[-37,1267],[-30,1261],[-26,1254],[-24,1244],[-20,1234],[-13,1223],[-13,1210],[-22,1198],[-35,1194],[-43,1202],[-46,1216],[-49,1228],[-57,1235],[-63.29,1234.76]],
 [[-60,966],[-64,954],[-76,953],[-85,974],[-84,995],[-89,1014],[-91,1034],[-95,1049],[-95,1072],[-99,1092],[-96,1111],[-98,1134],[-105,1152],[-105,1168],[-110,1190],[-107,1207],[-106,1220],[-99,1232],[-87,1237],[-76,1234],[-74,1225],[-81,1217],[-96,1212],[-114,1201],[-126,1186],[-141,1170],[-150,1157],[-158.24,1148.16]],
 [[-158.24,1148.16],[-148,1137],[-144,1123],[-148,1106],[-144,1086],[-143,1064],[-139,1044],[-141,1023],[-149,1007],[-153,989],[-165,974],[-164,951],[-166,933],[-164,917],[-167,900],[-166,883],[-172,865],[-179,851],[-187,842],[-199,835],[-215,834]],
 [[-459,645],[-450,629],[-438,615],[-418,605],[-404,602],[-392,605],[-382,602],[-369,590],[-354,587],[-344,579],[-336,564],[-326,550],[-314,539],[-302,528],[-288,519],[-273,517]],
 [[-273,517],[-262,516],[-245,526],[-234,542],[-223,551],[-210,554],[-196,561],[-191,577],[-182,592],[-162,602],[-148,620],[-148,633],[-139,643],[-125,649],[-105,660],[-82,670],[-61,668]],
 [[34,142],[45,144],[58,149],[72,151],[81,139],[78,118],[79,104],[87,91],[88,79],[94,66],[95,53]],
 [[-3,34],[5,42],[13,46],[23,51],[31,58],[40,62]],
 [[-68,29],[-93,44],[-120,51],[-135,57],[-146,74],[-160,96],[-175,113],[-178,135],[-171,164],[-150,171],[-136,171]],
 [[-172,213],[-193,211],[-211,205],[-223,211],[-226,226],[-218,236],[-210,241],[-204,256],[-201,265]],
 [[-447,578],[-460,600],[-470,625],[-475,649],[-486,662],[-506,689],[-508,716],[-524,742],[-546,758],[-556,783],[-557,799],[-546,832],[-550,855],[-568,889],[-573,908],[-567,933],[-578,945],[-591,956],[-605,975],[-615,1000],[-637,1021],[-646,1035],[-640,1059],[-620,1055],[-604,1042],[-578,1037],[-544,1034]],
 [[-544,1005],[-532,971],[-524,962],[-506,963],[-497,950],[-502,936],[-497,913],[-490,895],[-476,871]],
 [[-307,948],[-294,967],[-288,976],[-295,981],[-319,978],[-350,986],[-357,1004],[-345,1018],[-339,1039],[-341,1063],[-345,1091],[-359,1089],[-367,1074],[-382,1075],[-387,1066],[-373,1059],[-357,1062],[-341,1063]],
 [[-55,726],[-34,716],[-12,707],[-8,692],[-14,672],[-24,644],[-27,608]],
 [[189,204],[194,246],[203,285],[201,314],[215,338],[246,375],[266,385],[280,393]],
 [[-506,963],[-505,976],[-502,990],[-497,1015],[-504,1041],[-511,1052],[-526,1058],[-539,1060]],
 [[-392,605],[-384,606],[-376,601],[-370,596],[-369,590]],
 // 兒童坡。右側繞樹、坡前分流、橫徑兩端、坡頂樹島右側。
 [[72,52],[69,49],[66,46],[61,45.5],[57,48],[54,54]],
 [[91,54],[86,57.9],[81,58.6],[77,56.5],[72,52]],
 [[81,58.6],[78,61],[74,61],[72,57.4],[72,52]],
 [[72,52],[72,47.3],[70,45.6],[66,46]],
 [[40,62],[39,56.7],[36.8,51],[33,49],[30,49]]
];
const pinsByName={"fork":3,"join":21,"ridge":31,"south":33,"drop":43,"spur":47,"split":48,"low":56,"base":58,"crown":77,"east":89,"turn":100,"exit":112};
const twinLines=[[0,59],[1,9],[0,61]];
const bendSurvey={"0-56":[[-144,1235],[-127,1251],[-112,1260],[-105,1271]],"0-57":[[-78,1295],[-63,1309],[-53,1312]],"0-61":[[-67.5,1224],[-71.4,1217],[-72.5,1208],[-70.8,1200]],"0-62":[[-80,1172],[-77,1157]],"0-64":[[-70,1090],[-74,1079]],"0-67":[[-56,1002],[-61,986]],"0-68":[[-55,954],[-61,947],[-65,931]],"0-116":[[50,55.5],[44,61.2]],"1-1":[[2,90]],"1-10":[[-159,284]],"0-6":[[-83,39],[-94,44]],"0-8":[[-112,79]],"0-10":[[-129,118]],"0-12":[[-143,181]],"0-17":[[-205,276]],"0-22":[[-285,376],[-294,392]],"0-23":[[-319,419],[-336,429]],"0-25":[[-389,478]],"0-30":[[-452,591],[-451,611],[-456,627]],"0-31":[[-462,667],[-463,682],[-469,699]],"0-32":[[-479,754],[-486,769],[-487,787],[-496,804]],"0-36":[[-436,878]],"0-37":[[-401,900]],"0-43":[[-251,947],[-254,935]],"0-46":[[-231,844]],"0-47":[[-206,836]],"0-79":[[-10,553]],"0-80":[[0,524],[11,503],[13,493]],"0-81":[[8,457]],"0-82":[[15,414]],"0-83":[[21,377]],"0-85":[[29,306]],"0-86":[[25,270]],"0-87":[[12,224]],"0-88":[[7,181],[9,162]],"0-89":[[22,140]],"0-90":[[55,153],[77,179]],"1-2":[[-7,121]],"1-4":[[-62,158]],"2-28":[[321,315]],"2-29":[[319,294],[308,301]],"2-30":[[297,285]],"5-1":[[-531,909]],"0-29":[[-437,564]],"0-39":[[-338,939]],"0-44":[[-249,901]],"0-69":[[-67,907]],"0-73":[[-8,768]],"0-76":[[-23,640]],"0-99":[[279,234]],"0-115":[[68,52.2],[61,53.4]],"1-5":[[-84,178]],"1-8":[[-129,224]],"2-1":[[-2,1271]],"2-6":[[30,1077]],"2-8":[[43,985]],"2-13":[[76,815]],"2-14":[[84,782],[95,774]],"2-15":[[106,724]],"2-17":[[122,617]],"2-18":[[135,582],[149,578]],"2-20":[[190,568]],"2-21":[[201,534]],"2-22":[[225,528]],"2-23":[[246,486],[254,478]],"2-25":[[274,415]],"2-26":[[273,381],[274,366]],"2-27":[[295,338]],"5-6":[[-541,1140],[-535,1170],[-541,1194],[-534,1210]],"5-7":[[-536,1234],[-530,1246]],"19-6":[[-519,735]],"19-19":[[-627,1013]],"0-117":[[35,58.8],[30,49],[23,45.5],[20,39.8],[14,36.8]],"1-0":[[-2.46,47.85]],"0-58":[[-49,1306]],"0-59":[[-40,1286]],"0-4":[[-37,29],[-46,27]],"0-7":[[-110,64]],"0-9":[[-117,99]],"0-11":[[-131,151],[-137,162]],"0-14":[[-181,219]],"0-18":[[-211,300]],"0-33":[[-502,841]],"0-34":[[-484,857]],"0-42":[[-269,957]],"9-1":[[-243,961]],"9-2":[[-239,975]],"9-6":[[-216,1013]],"9-8":[[-209,1046]],"9-11":[[-189,1084]],"9-13":[[-184,1117]],"9-18":[[-174,1198]],"9-20":[[-162,1224]],"10-5":[[-15,1228]],"10-7":[[-16,1204]],"10-11":[[-46,1221]],"10-12":[[-52,1233]],"10-13":[[-60,1237]],"11-2":[[-81,959]],"11-4":[[-85,1006]],"11-8":[[-98,1085]],"11-12":[[-106,1161]],"11-16":[[-104,1226]],"11-20":[[-76,1220]],"11-25":[[-146,1167]],"12-1":[[-145,1130]],"12-6":[[-138,1035]],"12-10":[[-167,965]],"12-14":[[-168,893]],"12-15":[[-170,875]],"12-18":[[-192,838]],"4-1":[[-436,647]],"4-3":[[-395,644]],"4-4":[[-385,654]],"4-5":[[-383,679]],"4-6":[[-372,703]],"4-8":[[-343,736]],"4-9":[[-316,761]],"4-12":[[-256,807]],"4-14":[[-227,832]],"13-1":[[-446,621]],"13-3":[[-411,602]],"13-6":[[-375,596]],"13-9":[[-341,572]],"13-12":[[-309,535]],"14-1":[[-254,518]],"14-4":[[-216,552]],"14-6":[[-192,567]],"14-8":[[-174,599]],"14-9":[[-156,606]],"14-11":[[-145,639]],"14-14":[[-94,667]],"14-15":[[-69,674],[-64,672]],"3-2":[[-139,795]],"3-4":[[-84,757]],"3-6":[[-61,705],[-62,688]],"3-7":[[-62,657],[-67,648]],"3-8":[[-65,621]],"3-9":[[-41,610],[-33,610]],"0-78":[[-13,578]],"0-84":[[31,340]],"15-2":[[66,151]],"15-3":[[78,148]],"15-5":[[77,111]],"15-7":[[88,85]],"15-9":[[96,61],[98,56]],"0-114":[[91,54],[83,54.1],[77,52.6]],"0-118":[[10.7,25],[12,18]],"9-0":[[-252,954]],"11-26":[[-155,1151]],"12-0":[[-157,1144]],"4-0":[[-455,649],[-451,650]],"13-0":[[-458,639]],"0-77":[[-24,603]]};
const filmingRoads=[
 // 半寬、單轍、植被、落葉、切坡
 [1.02,.94,.83,.65,.81],[.86,1,.95,.23,.9],[1.62,.29,.51,.18,.62],
 [.86,1,.96,.45,.77],[1.05,.97,.79,.46,.74],[.9,.99,.93,.7,.81],
 [1.08,.92,.82,.28,.46],[1.23,.56,.64,.1,.16],
 [1.02,.9,.94,.5,.84],[.95,.99,.67,.73,.75],[1.06,.93,.9,.39,.71],[.92,1,.87,.51,.68],[.96,1,.93,.38,.82],[1.07,.8,.64,.4,.74],[1.18,.82,.79,.41,.69],
 [.96,.98,.89,.5,.71],[.83,1,.83,.25,.51],
 [1.06,.97,.46,.87,.62],[1.11,.91,.55,.78,.23],[.93,1,.64,.71,.22],[.85,1,.71,.76,.28],[.71,1,.96,.5,.45]
];
function sag(id,j,anchors){
 const t=j/60,part=(i,k=i+1)=>clamp((t-anchors[i])/(anchors[k]-anchors[i]));
 const dip=u=>sin(PI*u)**2;
 if(id===1||id===7){
  let v=id===1?part(9):part(0,anchors.length-1);
  return -1.92*dip(clamp(v/.72))+.54*dip(clamp((v-.58)/.42))
 }
 if(id===6||id===0){
  let v=id===6?part(0,anchors.length-1):part(59);
  let extra=-.72*dip(clamp(v/.69))+.36*dip(clamp((v-.62)/.38));
  if(!id){
   extra-=.48*dip(part(9,13))+.43*dip(part(25,29));
   extra-=.82*dip(part(56,58))+.68*dip(part(61,62));
   extra+=.46*dip(part(65,68))-.39*dip(part(82,85));
   extra-=.45*dip(part(116,118))
  }
  return extra
 }
 if(id===4)return .67*dip(part(0,3))-.72*dip(part(5,9));
 if(id===9)return -.59*dip(part(4,8))-.38*dip(part(8,11))+.21*dip(part(12,15));
 if(id===10)return -.69*dip(part(1,5))-.94*dip(part(10,14));
 if(id===11)return -.42*dip(part(9,13))-.94*dip(part(17,20))-.63*dip(part(21,24));
 if(id===12)return -1.24*dip(part(0,3))-.57*dip(part(9,13))+.53*dip(part(14,17));
 if(id===13)return -1.74*dip(part(6,13))+.44*dip(part(13,15));
 if(id===25)return -1.74*dip(part(0,4))*.09;
 if(id===14)return -1.17*dip(part(0,3))-.76*dip(part(7,11))-.82*dip(part(12,16));
 if(id===15)return -.91*dip(part(5,10));
 return 0
}
function windingLine(id,points){
 const nodes=[],anchors=[];
 for(let i=0;i<points.length;i++){
  let [x,z,y]=points[i];anchors.push(nodes.length);nodes.push(V(x,y,z));
  let controls=bendSurvey[id+'-'+i];
  if(controls){for(let [a,b] of controls)nodes.push(V(a,terrainDatum(a,b),b));continue}
  if(i===points.length-1||id>5||(id===0&&(i<4||i>115||i===59||i===61))||id===1&&i===9)continue;
  if(!id&&i===48){
   for(let [a,b] of [[-188,847],[-190,872],[-186,886],[-189,908],[-180,941],[-185,960],[-178,972]])nodes.push(V(a,0,b))
  }
 }
 return {nodes,anchors}
}
// 每一個彎心以兩側實際可用的切線長度和夾角決定半徑。直線、切點與圓弧共用方向。
// 以弧長配置取樣，同一岔口的後續支線沿用第一條路算出的接合點。
const sharedXY=new Map(),bendData=[],junctionElevations=new Map();
const pointID=(x,z)=>round(x*1000)+'|'+round(z*1000);
function localCurve(id,points){
 const key=q=>q.x.toFixed(2)+'|'+q.z.toFixed(2);
 const corners=[],spans=[],last=points.length-1;
 for(let i of [0,last]){
  const a=points[i],known=sharedXY.get(key(a));
  if(known){a.x=known.x;a.z=known.z}
 }
 for(let i=0;i<=last;i++){
  let q=points[i],u=points[i-1],v=points[i+1],cut=0,arc=0,angle=0,r=0,turn=0;
  if(u&&v){
   const enter=hypot(q.x-u.x,q.z-u.z),leave=hypot(v.x-q.x,v.z-q.z);
   angle=atan2(q.z-u.z,q.x-u.x);turn=delta(atan2(v.z-q.z,v.x-q.x)-angle);
   const tangent=Math.tan(abs(turn)*.5);
   if(tangent>.00025){
    // 限定有效半徑的路段尺度。寬空地、迴頭彎和林下單轍分開處理。
    const typical=id===4?(q.x<-398?10.8:8.1):id===9?(q.z<1018?7.1:10.2):
     id===10?(q.z>1227?8.6:11):id===11?(q.z>1200?13.8:15.5):
     id===12?8.4:id===13?(q.x<-360?10:8.7):id===14?7.2:id===15?10.4:
     id>=26?5.8:id===0&&q.z<68&&q.x>8&&q.x<97?(q.x<34?6.3:q.x<52?9.4:13.6):id>=6&&id<=8?6.8:id===0&&q.z<342?(q.x>0?10.8:8.8):id===1?7.6:11;
    // 前、中、後三點的外接圓量出局部曲率尺度。離散點常常是兩條切線的交點，
    // 因此用路段特徵抑制短點距的尖角，再把兩側切點限制在相鄰彎之間。
    const measured=hypot(v.x-u.x,v.z-u.z)/(2*max(.00001,abs(sin(turn))));
    const radius=typical*Math.pow(max(.38,.55*measured/typical),.68);
    cut=min(.455*min(enter,leave),radius*tangent,5.2+min(enter,leave)*.14);
    r=cut/tangent;arc=r*abs(turn);
   }
  }
  const x=q.x-cut*cos(angle),z=q.z-cut*sin(angle);
  function sample(f){
   if(!arc)return V(q.x,0,q.z);
   let a=angle+turn*f,d=r*Math.sign(turn);
   return V(x+d*(sin(a)-sin(angle)),0,z+d*(cos(angle)-cos(a)))
  }
  const mid=sample(.5);
  corners.push({a:sample(0),b:sample(1),half:arc*.5,sample,mid});
  if(i>0&&i<last)sharedXY.set(key(q),mid);
  if(arc&&abs(turn)>.29)bendData.push({id,x:mid.x,z:mid.z,r,turn})
 }
 for(let i=0;i<last;i++){
  let a=corners[i],b=corners[i+1],straight=hypot(b.a.x-a.b.x,b.a.z-a.b.z);
  spans.push({a,b,straight,len:a.half+straight+b.half})
 }
 function locate(i,t){
  const {a,b,straight,len}=spans[i],d=t*len;
  if(d<a.half)return a.sample(.5+d/(2*a.half));
  if(d>a.half+straight&&b.half)return b.sample((d-a.half-straight)/(2*b.half));
  return a.b.clone().lerp(b.a,clamp((d-a.half)/max(.00001,straight)))
 }
 return {spans,point(k){
  if(k>=last)return corners[last].mid.clone();
  const i=floor(k);return locate(i,k-i)
 }}
}
// 對路基的縱坡做按公尺加權的低通處理。保留局部起伏，避免把定位噪點變成一排跳台。
// 謝小胖 29:41–29:50、羅傑 26:15–26:23。坡前短降、低點橫徑、坡面、緩出坡肩。
// 以東西距離指定主溝的局部縱斷面。末欄為 dy/dx，同一座土堤的各條車轍共用坡肩。
const kidsBed=[[51,249.08,-.056],[54,248.91,-.08],[56,248.36,-.44],[61,245.6,-.56],[66,243.02,-.45],[70,241.75,-.14],[72,241.62,0],[76,241.99,.17],[85,243.88,.19],[91,244.73,.066],[95,244.84,0]];
function kidsGrade(x){
 let j=1;while(j<kidsBed.length-1&&x>kidsBed[j][0])j++;
 const [a,u,p]=kidsBed[j-1],[b,v,r]=kidsBed[j],h=b-a,t=clamp((x-a)/h);
 return u+(v-u)*t*t*(3-2*t)+h*t*(1-t)*(p*(1-t)-r*t)-247
}
function gradeProfile(list){
 let heights=new Float64Array(list.length),last=list.at(-1);
 const heightsAt=(s,k)=>{
  k=min(k,list.length-2);
  while(k>0&&list[k].s>s)k--;
  while(k<list.length-2&&list[k+1].s<s)k++;
  const a=list[k],b=list[k+1];
  return mix(a.y,b.y,clamp((s-a.s)/(b.s-a.s)))
 };
 for(let [i,q] of list.entries()){
  let reach=min(9,(q.s-list[0].s)*.8,(last.s-q.s)*.8);
  let y=q.y*6;
  for(let f of [-1,1])y+=4*heightsAt(q.s+f*reach*.48,i)+heightsAt(q.s+f*reach,i);
  heights[i]=mix(q.y,y/16,.92)
 }
 // 峰頂分岔後先卸坡，再接回坡面，避免兩條縱坡突接。
 if(list[0].id===9||list[0].id===22){
  const y0=heights[0],len=list[0].id===9?19:16;
  for(let [i,v] of list.entries()){
   let m=v.s-list[0].s;if(m>=len)break;
   let t=m/len;heights[i]=mix(y0,heights[i],.39+.61*(2*t-t*t))
  }
 }
 // 跨過坡底的橫徑留在坡腳，右繞線以較長的路徑分配相同爬升。兩條來路往同一入口漸變。
 for(let [i,q] of list.entries()){
  const r=q.id;
  if(!r&&q.s>3600&&q.x>=43&&q.z<82){
   let w=smooth(43,51,q.x)*(1-smooth(95,111,q.x));
   heights[i]=mix(heights[i],kidsGrade(q.x),w)
  }else if(r===15&&q.z<81)heights[i]=mix(heights[i],kidsGrade(95),1-smooth(56,81,q.z));
  else if(r===26||r===27||r===28||r===29){
   const t=(q.s-list[0].s)/(last.s-list[0].s);
   heights[i]=kidsGrade(q.x)+(r===26?.74:r===27?.19:r===28?-.23:.05)*sin(t*PI)**2
  }
 }
 // 先固定匯入主路的高程，再將高差平順分配給支路，讓兩邊輪胎跨越接縫時不會突然抬升。
 for(const j of [0,list.length-1]){
  const q=list[j],target=junctionElevations.get(pointID(q.x,q.z));
  if(target===undefined)continue;
  const dy=target-heights[j],reach=min((last.s-list[0].s)*.46,max(10,abs(dy)*8));
  for(let i=j;i>=0&&i<list.length;i+=j?-1:1){
   const dist=abs(list[i].s-q.s);if(dist>=reach)break;
   heights[i]+=dy*(1-smooth(0,reach,dist))
  }
 }
 for(let i=0;i<list.length;i++){
  const q=list[i];q.y=heights[i];
  if(i%60===0)junctionElevations.set(pointID(q.x,q.z),q.y);
  if(q.size)q.rise=(heights[i+1]-heights[i])/q.size
 }
}
const routes3D=geoNodes.map(points=>points.map(([x,z])=>[x,z,terrainDatum(x,z)])),path=routes3D[0],STRIDE=6000;
const roadNames=['XC 主線','竹林迴圈','東側溪谷','鬼爪陡坡','逃生坡捷徑','西稜延伸','萊爾富坡・繞樹線','竹林坡・林側線','龜兔坡・右溝','萊爾富下坡・右線','右岸','電塔下坡','竹林 XC','奶瓶下坡','鬼爪 XC','ADV 電塔','入口聯絡道','XC 西側繞林','塔腳外彎','西稜外線','山腰聯絡道','南溝折返','鬼爪東支','東塔迴圈','西稜內彎','奶瓶坡・繞樹線','兒童坡・右側繞樹','兒童坡・坡前左線','兒童坡・坡底橫徑','兒童坡・坡底橫徑','兒童坡・林緣支徑'];
const grid=new Map(),tracks=[],allLinks=[];
function cellKey(x,z){return floor(x/12)+floor(z/12)*1000}
for(let id=0;id<routes3D.length;id++){
 const {nodes:pts,anchors}=windingLine(id,routes3D[id]),spline=localCurve(id,pts),list=[],pins=[id*STRIDE];
 let prev,s=pins[0];
 for(let j=0;j<=(pts.length-1)*60;j++){
  let v=spline.point(j/60);
  v.y=terrainDatum(v.x,v.z)+sag(id,j,anchors);
  if(prev){
   let k=hypot(v.x-prev.x,v.z-prev.z);
   if(!(k>1e-7))throw Error('重複定位點 '+id+' '+j);
   prev.fx=(v.x-prev.x)/k;prev.fz=(v.z-prev.z)/k;prev.size=k;prev.rise=(v.y-prev.y)/k;
   s+=k;allLinks.push(prev);
   for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    let key=cellKey(prev.x+12*x,prev.z+12*z);
    if(!grid.has(key))grid.set(key,[]);grid.get(key).push(prev)
   }
  }
  if(j===anchors[pins.length]*60)pins.push(s);
  prev={x:v.x,y:v.y,z:v.z,s,id};list.push(prev)
 }
 gradeProfile(list);
 let last=list.at(-1),before=list.at(-2);last.fx=before.fx;last.fz=before.fz;
 tracks.push({id,list,pins,from:pins[0],to:s})
}
const line=tracks[0].list,marks=tracks[0].pins,total=tracks[0].to;
function roadID(s){return clamp(floor(s/STRIDE),0,tracks.length-1)}
function at(s){
 let tr=tracks[roadID(s)],pts=tr.list; s=clamp(s,tr.from,tr.to);let a=0,b=pts.length-1;
 while(a+1<b){let j=(a+b)>>1;if(pts[j].s<=s)a=j;else b=j}
 let q=pts[a],k=s-q.s;
 return {x:q.x+q.fx*k,y:q.y+q.rise*k,z:q.z+q.fz*k,s,fx:q.fx,fz:q.fz,heading:atan2(q.fx,-q.fz)}
}
function offset(p,d){return [p.x-p.fz*d,p.z+p.fx*d]}
function nearest(x,z,localOnly=false){
 let best=Infinity,s=0,d=0,y=0,head=0,idx=grid.get(cellKey(x,z));
 function test(list){
  for(let q of list){
   let a=x-q.x,b=z-q.z,t=clamp(a*q.fx+b*q.fz,0,q.size),r=(a-q.fx*t)**2+(b-q.fz*t)**2;
   if(r<best){best=r;s=q.s+t;d=-a*q.fz+b*q.fx;y=q.y+q.rise*t;head=atan2(q.fx,-q.fz)}
  }
 }
 if(idx)test(idx);
 if(!localOnly&&best>110)test(allLinks);
 return {s,d,y,head,dist:sqrt(best)}
}
function span(i,t){return mix(tracks[i].from,tracks[i].to,t)}
function fieldName(s){
 let id=roadID(s);
 if(id===11&&s>=tracks[11].pins[16]&&s<tracks[11].to-27)return s<tracks[11].pins[23]?'電塔底空地':'龜兔坡底・回竹林';
 if(id===12&&s<tracks[12].pins[2])return '竹林坡休息區';
 if(id===13&&s>=tracks[13].pins[9]||id===14&&s<tracks[14].pins[3])return '阿華坡';
 if(id===3&&s>=tracks[3].pins[7])return '鬼爪 XC';
 if(id===4)return '逃生坡';
 if(id===11&&s>=tracks[11].to-27)return '竹林坡休息區';
 if(id===0&&s>=pin.south&&s<marks[35])return '西稜・山腰彎';
 if(id===1&&s>tracks[1].pins[8]&&s<tracks[1].pins[11])return '竹林坡';
 if(id)return roadNames[id];
 if(s>pin.fork&&s<marks[28])return '右線 XC-1';
 if(s>=marks[28]&&s<pin.south)return '右線 XC-2';
 if(s>=pin.crown&&s<marks[88])return '鬼爪 XC・回大電塔';
 if(s>=pin.turn&&s<marks[114])return '東側迴圈';
 if(s>=marks[114]&&s<marks[118]){
  if(s<marks[115]-3)return '兒童坡・下切';
  if(s<marks[115]+3)return '兒童坡・橫徑';
  if(s<marks[116])return '兒童坡・直上';
  if(s<marks[117]+1)return '兒童坡・坡頂左彎';
  return '兒童坡・林緣單轍'
 }
 if(s>=marks[118])return '停車場・終點';
 if(s>=marks[88]&&s<marks[90]+4)return '主線大電塔';
 if(s>=marks[63]&&s<=marks[68]+2&&glassLane(s)<.42)return s>=marks[68]-17?'電塔下坡入口':'龜兔坡頂・林徑';
 if(s>marks[68]+2&&s<pin.crown)return '稜線保線路';
 if(s>=marks[58]&&s<marks[60])return '萊爾富上坡';
 if(glassLane(s)>.42)return '溫室旁草徑';
 if(s>=marks[60]&&s<marks[61])return '右岸・直通線';
 if(s>=marks[61]&&s<marks[63])return '龜兔坡';
 if(abs(s-marks[54])<11)return '竹林坡休息區';
 if(s>pin.split&&s<pin.base)return '萊爾富・谷底';
 return names[segment(s)]
}


const pin=Object.fromEntries(Object.entries(pinsByName).map(([k,v])=>[k,marks[v]]));
const gates=[marks[1],pin.fork,pin.join,pin.south,pin.base,pin.crown,pin.turn,marks.at(-2)],start=gates[0],finish=gates.at(-1),length=finish-start,
 names=['停車場・林道入口','右線 XC-1','右線 XC-2','萊爾富下坡','萊爾富上坡','電塔林徑・泥濘低窪','終點區'],
 hints=['沿三角錐進入林道','靠右入林，留意碎石','稜線窄彎，提早收油','重心後移，留意沖溝','沿保線路上坡，保持油門','留意積水與車轍','穿越旗門返回停車場'];
function segment(s){let i=0;while(i<6&&s>=gates[i+1])i++;return i}
// 塔下空地對照現地照片，塔心依圖資。
const landings=[4,8,9,10,15,21,22].map(i=>towerXY[i]);
function towerPad(x,z){
 let d=300;
 for(let j=0;j<landings.length;j++){
  let dx=x-landings[j][0],dz=z-landings[j][1];
  d=min(d,.94*dx*dx+1.07*dz*dz+.19*dx*dz)
 }
 return 1-smooth(54,144,d)
}
// 稜線轉平後的草徑。保留原有定位點和路線里程，改變橫截面及路肩。
function glassLane(s){return s<marks[65]-11||s>marks[67]+11?0:patchZone(s,marks[65]-3,marks[67]+3,8)}
function fan(s){return s<marks[60]||s>marks[63]?0:max(patchZone(s,marks[61]-9,marks[61]+3,4),patchZone(s,marks[62]-4,marks[62]+7,3))}
function gorge(s){return s<marks[4]||s>marks[72]?0:max(patchZone(s,marks[7]+4,marks[9],8),patchZone(s,marks[24],marks[27]-12,8),patchZone(s,marks[67]+10,marks[69],8))}
function kidsFace(s){return patchZone(s,marks[115]+3,marks[116]-1,2.5)}
function single(s){
 if(s>=marks[114]&&s<=marks[118]+3)return .92-.32*patchZone(s,marks[116]+3,marks[117],3);
 let id=roadID(s);
 if(id>=9)return filmingRoads[id-9][1];
 return id?([0,.8,.81,.66,1,.82,.18,.94,.96][id]):max(glassLane(s),gorge(s),
  smooth(start+26,start+57,s)*(1-smooth(pin.south-28,pin.south+22,s)),
  smooth(marks[59]-6,marks[59]+2,s)*(1-smooth(marks[63],marks[63]+13,s)),
  .98*smooth(pin.south-28,pin.south+22,s)*(1-smooth(pin.split-30,pin.split+12,s)),
  smooth(pin.east-20,pin.east+25,s)*(1-smooth(finish-64,finish-36,s)))
}
function width(s){
 let r=roadID(s);
 if(r>=9){
  const tr=tracks[r],u=tr.pins;
  let w=filmingRoads[r-9][0]+.092*sin(s*.17);
  if(r===9)w+=1.03*(1-smooth(tr.from,tr.from+20,s));
  if(r===10)w+=1.02*patchZone(s,u[12],u[14],7)+.38*patchZone(s,u[7],u[9],4);
  if(r===11)w+=2.1*smooth(tr.to-14,tr.to,s)+3.55*patchZone(s,u[17],u[19],10)-.58*smooth(u[20],u[21],s)+.56*patchZone(s,u[1],u[4],9);
  if(r===15)w+=2.13*patchZone(s,u[2],u[4],10)+.63*smooth(u[8],u[10],s);
  if(r===12)w+=2.21*(1-smooth(u[0],u[1]+1,s));
  if(r===14)w+=.53*patchZone(s,u[1],u[4],5);
  if(r===13)w+=2.6*(1-smooth(0,12,s-tr.from))+.63*patchZone(s,u[9],u[14],6);
  return w
 }
 if(!r&&s>=marks[114]&&s<finish+1){
  const base=1.19+.075*sin(.63*s);
  return base+.81*(1-smooth(marks[114]+1,marks[114]+7,s))+
   .75*patchZone(s,marks[115]-3,marks[115]+3,2.9)+1.07*patchZone(s,marks[116]+1,marks[117],3.8)-
   .42*patchZone(s,marks[117]+4,marks[118]-2,2.8)+3.25*smooth(marks[118]-1,marks[118]+5,s)
 }
 if(roadID(s)===4&&s<tracks[4].from+76)return 1.04+2.94*(1-smooth(6,24,s-tracks[4].from))+.65*(1-smooth(47,76,s-tracks[4].from));
 if(roadID(s))return [0,1.12,1.12,1.29,1.03,1.14,1.65,.91,.91][roadID(s)]+.092*sin(s*.17);
 return 1.73+.15*sin(s*.083)+.079*sin(s*.155)+3.3*(1-smooth(start+7,start+30,s))
  -.79*single(s)+.61*patchZone(s,pin.fork-3,pin.fork+3,5)+2.83*patchZone(s,pin.ridge-5,pin.ridge+5,11)+1.69*patchZone(s,pin.east-3,pin.east+8,9)+.92*smooth(marks[114]-7,marks[114],s)+.63*patchZone(s,marks[28],marks[30],6)+.46*patchZone(s,pin.drop-6,pin.drop+4,5)-.15*gorge(s)-.21*glassLane(s)+.77*fan(s)+.54*smooth(pin.split,pin.split+22,s)*(1-smooth(pin.base-17,pin.base+12,s))
  +2.42*smooth(finish-13,finish-4,s)+1.86*patchZone(s,marks[54]-5,marks[54]+5,5)+.66*patchZone(s,marks[58]-3,marks[59]+4,6)
}
const after=(a,t)=>mix(gates[a],gates[a+1],t),
 stones=[[tracks[9].pins[8],tracks[9].pins[10]],[tracks[13].pins[11],tracks[13].pins[13]],[tracks[14].pins[1],tracks[14].pins[2]],[after(1,.32),after(1,.55)],[after(3,.35),after(3,.65)],[marks[61]-9,marks[61]+5],[marks[62]-8,marks[62]+10],[after(4,.23),marks[64]+16],[after(6,.25),after(6,.48)]],
 pools=[[after(1,.76),.48,5.2,1.28],[after(3,.96),0,4,1.8],[after(5,.18),-.35,5.2,1.82],[after(5,.31),.63,6.1,1.57],[after(5,.54),-.18,7.2,2.32],[after(5,.73),.19,5.9,2.13]],
 roots=[[tracks[14].pins[2]+4,.39],[tracks[10].pins[12],-.32],[after(1,.26),.35],[after(2,.13),-.32],[after(2,.4),.37],[after(2,.43),-.29],[after(2,.81),.23],[after(3,.23),.42],[after(4,.13),-.49],[after(4,.55),.31],[after(4,.65),-.28]],
 bumps=[[after(1,.19),.65],[after(1,.65),1.04],[after(2,.61),.54],[after(3,.29),.41],[after(4,.73),.83],[after(5,.84),.7],[after(6,.18),.72]];
function water(s,d){for(let [c,x,l,r] of pools)if(abs(s-c)<l&&((s-c)/l)**2+((d-x)/r)**2<1)return true;return false}
function gravel(s){return stones.some(([a,b])=>s>a&&s<b)}
function rootDist(s,d){let r=10;for(let [c,k] of roots)if(abs(s-c)<3)r=min(r,abs(s-c-k*d-.11*sin(d*3)));return r}
// 讓胎痕、泥濘阻力和地面的凹槽遵循同一條線。
function rutOffset(s){return .14*sin(s*.19)+.068*sin(.49*s+.7)+.045*sin(.081*s)}
function gauge(s){return .64*max(0,1-single(s)*1.17)}
function grooveDistance(s,d){return abs(abs(d-rutOffset(s))-gauge(s))}
function patchZone(s,a,b,fade){return smooth(a-fade,a+fade,s)*(1-smooth(b-fade,b+fade,s))}
function trailCover(s){
 if(s>=marks[114]&&s<=marks[118]+4)return .53+.46*patchZone(s,marks[117]+1,marks[118],3);
 let id=roadID(s);
 if(id>=9)return filmingRoads[id-9][2];
 if(id)return [0,.81,.34,.59,.91,.48,.06,.46,.51][id];
 return max(patchZone(s,marks[4],marks[20],14)*.92,patchZone(s,marks[22],marks[37],12),
  patchZone(s,marks[44],marks[47],8)*.62,patchZone(s,marks[60],marks[61],6),
  patchZone(s,marks[64],marks[70],7)*.77,patchZone(s,marks[80],marks[87],8)*.81,
  patchZone(s,marks[92],marks[109],6)*.73)
}
function leafSlope(s){
 if(s>=marks[114]&&s<=marks[118]+3)return .77-.41*patchZone(s,marks[117]+2,marks[118]+2,2);
 if(roadID(s)>=9)return filmingRoads[roadID(s)-9][3];
 if(roadID(s))return roadID(s)===6||roadID(s)===8?.88:roadID(s)===7?.69:.09;
 return max(patchZone(s,marks[37],marks[44],9),patchZone(s,marks[56],marks[60],6),
  patchZone(s,marks[61],marks[64],5)*.89,patchZone(s,marks[70],pin.crown,10)*.71)
}
function cutStrength(s){
 if(s>=marks[114]&&s<=marks[118]+2)return .16+.61*kidsFace(s)+.25*patchZone(s,marks[117],marks[118],3);
 if(roadID(s)>=9)return filmingRoads[roadID(s)-9][4];
 if(roadID(s)===8)return .94;
 if(roadID(s)===4)return .7;
 return max(patchZone(s,marks[6],marks[11],9)*.78,patchZone(s,marks[26],marks[30],10)*.88,
  patchZone(s,marks[38],marks[45],10),patchZone(s,marks[59],marks[64],5)*.88)
}
function hill(s,d,y){
 let edge=abs(d)-width(s),t=roadID(s)?1:smooth(start+10,start+38,s)*(1-smooth(finish-40,finish-2,s));
 let rut=grooveDistance(s,d),cut=cutStrength(s);
 let h=.066*sin(s*.48)+.046*sin(.97*s+.35*d)+.027*sin(1.86*s+1.5*d)-(.035+.116*cut)*exp(-rut*rut*7.6);
 if(gravel(s))h+=.046*sin(4*s+d)*cos(3.2*d);
 if(s>marks[61]&&s<marks[62]){
  const g=patchZone(s,marks[61]+7,marks[62]-5,4);
  const r=d-.27*sin(s*.31)-.23;
  h+=g*(.088*smooth(.3,.93,abs(r))-.084*exp(-10*r*r))
 }
 if(s>marks[115]&&s<marks[116]){
  // 沖刷的主轍和坡肩土唇，不以跳台代替爬坡。
  h+=kidsFace(s)*(.105*smooth(.43,1.3,abs(d))-.057*exp(-rut*rut*9))+
     .076*exp(-((s-marks[116]+1.6)**2)/.99)
 }
 if(glassLane(s)>0)h*=1-.64*glassLane(s);
 // 木質障礙物以獨立截面覆蓋地形，由輪胎接觸函式取樣。
 for(let [c,k] of bumps)if(abs(s-c)<4.6)h+=k*(.5+.5*cos((s-c)*PI/4.6));
 for(let [c,x,l,r] of pools)if(abs(s-c)<l+.8){
  let a=((s-c)/l)**2+((d-x)/r)**2;h-=.145*(1-smooth(.15,1.15,a))
 }
 h+=d*.032*sin(s*.127);
 const wash=mix(sin(s*.044)*.31+.14*sin(.28*s),rutOffset(s),cut);
 h-=(.052+.07*smooth(.2,.8,sin(s*.095)))*smooth(.10,.29,abs(grade(s)))*exp(-((d-wash)**2)*8);
 let bank=max(edge,0),side=Math.sign(d),slant=.22+.26*sin(s*.027+side*1.4)+.18*sin(s*.072+side);
 // 斜切山腰，坡上側收進土壁，外側留較低路肩。
 let profile=sin(s*.042+1.64)+.36*cos(s*.17);
 if(s>marks[25]&&s<marks[28])profile=mix(profile,1,patchZone(s,marks[26]-4,marks[27]+10,6));
 if(roadID(s)===9)profile=mix(-.8,1,smooth(span(9,.24),span(9,.34),s));
 if(roadID(s)===10)profile=.86;
 let uphill=smooth(-.43,.43,profile*side);
 if(s>marks[25]&&s<marks[28]&&side>0)h+=.72*patchZone(s,marks[26]-4,marks[27]+10,5)*smooth(.02,1.46,edge);
 h+=cut*((.74*uphill-.21)*smooth(-.19,1.7,edge)+.095*smooth(-.62,.21,edge))*(.91+.09*cos(s*1.72));
 h+=min(4.9,bank)*slant+min(bank,1.6)*(.095*sin(s*1.17+d)+.13*cos(s*.46));
 return y+t*h
}
// 林徑碎岩集中在坡腳，裸根在陡面與繞樹線交會。
roots.push([marks[27]+6.3,.23],[marks[27]+10.9,-.37],[marks[40]+7.7,.41],
 [marks[59]+11.5,-.33],[marks[61]+14,.49],[marks[61]+18.3,-.25],[marks[61]+34.1,.34],
 [span(8,.35),.36],[span(8,.52),-.23],[span(8,.72),.31],[span(7,.39),.36]);
stones.push([marks[28]-9,marks[28]+13],[span(5,.56),span(5,.85)],[span(2,.42),span(2,.89)],[span(3,.3),span(3,.48)],[span(4,.29),span(4,.44)]);
pools.push([span(1,.4),.1,4.1,1.31],[span(2,.665),0,4.5,1.42],[span(4,.32),.31,4.1,1.39]);
roots.push([span(5,.36),-.38],[span(5,.66),.38],[span(1,.455),.38],[span(1,.62),-.4],[span(3,.29),.28],[span(3,.37),-.33],[span(3,.52),.3]);
bumps.push([span(1,.3),.63],[span(2,.29),.39],[span(3,.63),.47],[span(4,.71),.81]);
stones.push([span(17,.35),span(17,.5)],[span(19,.74),span(19,.8)],[span(23,.66),span(23,.81)]);
roots.push([span(17,.42),-.26],[span(18,.19),.38],[span(19,.12),-.34],[span(20,.66),.22],[span(21,.39),.44],[span(22,.18),-.28],[span(24,.45),-.39]);
pools.push([span(19,.43),.43,3.2,.8],[span(21,.22),-.32,3.6,.98],[span(23,.88),.09,4.3,.84]);
stones.push([span(11,.12),span(11,.65)],[span(11,.73),span(11,.79)],[span(9,.86),span(9,.93)],[span(13,.68),span(13,.75)]);
roots.push([span(9,.19),-.42],[span(9,.88),.36],[span(10,.73),.47],[span(11,.47),.28],[span(12,.3),-.29],[span(12,.56),.43],[span(13,.81),-.31],[span(14,.54),.35],[marks[118]-4,.36],[marks[116]-2,-.27]);
pools.push([span(10,.43),-.22,3.1,.84],[span(11,.745),.65,3.8,.89],[span(12,.21),.16,4.3,.85]);
// 共用半公尺三角網格，渲染、胎面、樹根及相機使用同一片三角形。
const side=32,cols=34,rows=48,X0=-672,Z0=-96,N=cols*side*2+1,M=rows*side*2+1,size=N*M;
let H=new Float32Array(size),S=new Float32Array(size),D=new Float32Array(size),worldBuilt=false;
function getHeight(x,z){
 let u=clamp((x-X0)*2,0,N-1.001),v=clamp((z-Z0)*2,0,M-1.001),i=floor(u),j=floor(v),k=i+j*N;
 u-=i;v-=j;
 return u+v<1?H[k]*(1-u-v)+H[k+1]*u+H[k+N]*v:H[k+1+N]*(u+v-1)+H[k+N]*(1-u)+H[k+1]*(1-v)
}
function xyz(s,d,h=0){let q=at(s),[x,z]=offset(q,d);return [x,getHeight(x,z)+h,z]}
function grade(s){let r=tracks[roadID(s)];return (at(min(r.to,s+2)).y-at(max(r.from,s-2)).y)*.25}
// 路口間以公尺計，稜線和溪谷由同一份高程資料驅動。
function buildField(){
 if(worldBuilt)return;
 D.fill(1000);
 for(let j=0;j<M;j+=8)for(let i=0;i<N;i+=8){
  let x=X0+i*.5,z=Z0+j*.5;
  H[i+j*N]=terrainDatum(x,z)+.22*sin(x*.18+z*.055)+.18*cos(z*.29)+.12*sin((x-z)*.4)
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  let k=i+j*N,lo=(i&~7)+(j&~7)*N,t=(i%8)/8,u=(j%8)/8;
  if(t||u){
   let a=lo+(t?8:0),b=lo+(u?8*N:0);
   H[k]=mix(mix(H[lo],H[a],t),mix(H[b],H[b+a-lo],t),u)
  }
 }
 // 只沿實際道路走廊計算細部車轍與路基，路口以平滑加權接合。
 let sd=new Float32Array(size),ls=new Float32Array(size),blend=new Float32Array(size),acc=new Float32Array(size);
 sd.fill(200);
 for(let tr of tracks){
  let touched=[];
  for(let q of tr.list){
   if(!q.size)continue;
   let ix=round((q.x-X0)*2),iz=round((q.z-Z0)*2);
   for(let j=iz-23;j<=iz+23;j++){
    let dz=Z0+j*.5-q.z;
    for(let i=ix-23;i<=ix+23;i++){
     let k=j*N+i,dx=X0+i*.5-q.x;
     if(dx*dx+dz*dz>sd[k]+5)continue;
     let r=clamp(dx*q.fx+dz*q.fz,0,q.size);
     let d=(dx-q.fx*r)**2+(dz-q.fz*r)**2;
     if(d<110&&d<sd[k]){if(sd[k]===200)touched.push(k);sd[k]=d;ls[k]=q.s+r}
    }
   }
  }
  for(let k of touched){
   let s=ls[k],q=at(s),dist=sqrt(sd[k]),x=X0+(k%N)*.5,z=Z0+floor(k/N)*.5,d=(x-q.x)*-q.fz+(z-q.z)*q.fx;
   let w=(1-smooth(6,10.48,dist))/(.48+sd[k])**1.37;
   acc[k]+=hill(s,d,q.y)*w;blend[k]+=w;
   if(dist<D[k]){D[k]=dist;S[k]=s}
   sd[k]=200
  }
 }
 for(let i=0;i<size;i++)if(blend[i]>0)H[i]=mix(acc[i]/blend[i],H[i],smooth(.14,7.2,D[i]-width(S[i])));
 for(let n=0;n<3;n++){
  sd.set(H);
  for(let k=N+1;k<size-N-1;k++)if(D[k]<11&&D[k]>width(S[k])-.02)
   H[k]=.42*sd[k]+.145*(sd[k-1]+sd[k+1]+sd[k-N]+sd[k+N])
 }
 worldBuilt=true
}


// 四種出發環境。降雨強度控制即時水膜；前一場雨留下的含水量可單獨存在。
const climateNames=['晴天','雨天','雨後泥濘','夜間'];
const setupRain=[0,.7,0,0];
function climateFor(id,intensity){
 const rain=id===1?clamp(intensity,.1,1):id===3?clamp(intensity):0;
 const soak=id===2?1:rain>0?.16+.74*rain:0;
 const film=clamp(soak*.70+rain*.44),mire=clamp(soak*(id===2?1:.64)+rain*.19);
 return {id,rain,soak,film,mire,night:id===3,name:climateNames[id],level:clamp(soak*.63+rain*.54),groove:.046*mire+.012*rain}
}
let wx=climateFor(0,0),beamOn=false;
let record={bestLift:0,bestTime:0,loops:0,coat:0},treadMemory=new Map();
const dirtCurve=[.245,.161,.275,.33,.345,.382],dragCurve=[.061,.035,.31,.074,.071,.086];
function puddle(s,d){
 for(let [q,x,l,r] of pools){
  if(abs(q-s)>l*1.28)continue;
  let scale=1+.235*wx.level,rad=((s-q)/(l*scale))**2+((d-x)/(r*scale))**2;
  if(rad<1)return (.124+.169*wx.level)*(1-smooth(.055,1,rad))
 }
 return 0
}
function treadAt(s,d){
 let deviation=grooveDistance(s,d);
 let key=floor(s*2)*32+clamp(round(d*4)+16,0,31);
 let pressed=treadMemory.get(key)||0;
 let track=(1-smooth(.028,.294,deviation))*(.74+.16*cos(2.1*s)+.18*cutStrength(s));
 return {key,pressed,depth:wx.groove*clamp(track+pressed*1.11),track}
}
function trailForces(h,v){
 let type=p.surface,soft=type===2;
 let waterDepth=soft?puddle(p.s,p.d):0,sub=waterDepth/.293;
 let rut=treadAt(p.s,p.d),muddy=type===0&&(segment(p.s)===5||roadID(p.s)===1);
 let mud=wx.mire*(muddy?1:type===1?.38:type===2?1:.74);
 let wetDrag=wx.film*dirtCurve[type]+mud*.092+sub*.15+rut.depth*.93;
 let traction=clamp(1-wetDrag,.45,1);
 let slide=clamp(.50*wetDrag+.087*wx.rain+.127*sub);
 let viscous=dragCurve[type]*wx.mire+sub*(.21+.35*wx.level)+rut.depth*1.37;
 p.depth=waterDepth;p.rut=rut.depth;p.traction=traction;
 if(v>.52&&!p.air){
  if(wx.mire>.01&&type<3){
   let press=clamp(rut.pressed+h*v*(.64+.37*p.spinLoss)*wx.mire);
   treadMemory.set(rut.key,press);
  }
  let mudRate=(mud*(.0044+.005*p.spinLoss)+sub*.055+.00022*(type===0?1:0))*(.7+.3*clamp(v/9));
  record.coat=clamp(record.coat+h*v*mudRate);
  if(soft&&p.oldDepth<.014&&waterDepth>=.014&&v>2){p.splash+=min(1.5,.17+v*.064);p.vf+=min(.46,v*.026)}
 }
 p.oldDepth=waterDepth;
 return {traction,slide,viscous,mud,sub,rut}
}
const degree=PI/180;
function ceilingAngle(){
 return (73-clamp(p.roadPitch/degree,-16,22)*.44-3.5*max(p.shiftBody,0))*degree
}
function onRearWheel(h,up,brake,v){
 // 由後軸起算的角速度。抬輪動作只給起始衝量，之後由驅動、重心、阻尼與重力共同決定。
 p.shiftBody=approach(p.shiftBody,p.bal,8.7,h);
 let pull=b.pull*(.893+.127*engineNm(b,p.rpm)/b.peakNm);
 let inertia=clamp((b.mass/139)**.29*(b.base/1.45),.856,1.27);
 let launch=p.v>1.15&&!p.air&&!p.stun&&!brake&&(up||p.burst>.075);
 if(launch&&!p.activeLift&&!p.liftCool){
  p.activeLift=true;
  p.pitchRate=(1.47+.68*p.throttle+.38*p.shiftBody)*pull*sqrt(p.traction)/inertia;
  p.runDist=p.runTime=0
 }
 if(!p.activeLift)return;
 let gas=p.throttle*(p.shift>0?.63:1);
 let load=clamp(.66+.34*p.traction-.09*p.spinLoss,.70,1);
 let moving=smooth(.75,4.05,p.v),rearTorque=gas*moving*pull*load;
 let liftTorque=10.41*rearTorque+(up?.65:0)*moving+p.shiftBody*5.75*max(.52,moving);
 let gravity=2.62+10.05*p.lift+3.4*(1-moving)-clamp(p.roadPitch*2.2,-.81,.65);
 let pastBalance=smooth(.94,1.35,p.lift)*2.36;
 let damp=4.46*sqrt(inertia)*p.pitchRate;
 let a=(liftTorque-gravity+pastBalance-damp-(brake?14.1:0)-p.depth*2.45)/inertia;
 if(p.air)a=1.55*(gas-.42)+p.shiftBody*2-p.pitchRate*1.7;
 p.pitchRate=clamp(p.pitchRate+a*h,-3.9,3.55);
 p.lift+=h*p.pitchRate;
 if(p.lift>9*degree&&!p.air){
  p.runTime+=h;p.runDist+=v*h;record.bestLift=max(record.bestLift,p.runDist);record.bestTime=max(record.bestTime,p.runTime)
 }
 if(p.lift>ceilingAngle()){
  p.backTime=1.31;p.turnOver=p.lift;p.activeLift=false;p.throttle=0;
  p.kick=.51;p.burst=-1;p.slip=0;p.v*=.35;record.loops++;
  hit('wood',.86);tell('向後翻車　正在返回路線',1.37);camReset=true;return
 }
 if(p.lift<=0){
  if(p.pitchRate<-.75){
   let impact=clamp(-p.pitchRate*.26);p.vf+=impact*1.54;p.kick=max(p.kick,impact*.22);hit('land',impact)
  }
  if(p.runDist>6&&p.woodTime<.06)tell('孤輪 '+p.runDist.toFixed(1)+' m　'+p.runTime.toFixed(1)+' 秒',1.5);
  p.lift=p.pitchRate=0;p.activeLift=false;p.liftCool=.34;p.runDist=p.runTime=0
 }
}
function turnOverStep(h){
 p.backTime=max(0,p.backTime-h);p.v*=exp(-7*h);p.rpm=approach(p.rpm,b.idle,12,h);
 if(!p.downed&&p.backTime<.68){p.downed=true;p.kick=.944;hit('fall',1.31)}
 if(!p.backTime){keys.Space=keys.ShiftRight=keys.ShiftLeft=false;rescue(true);tell('已扶正　提早收油或按 Q 壓低車頭',2.35)}
}


// 同一套資料驅動地面木材的幾何、接觸高度、輪胎作用力和視覺導引。
const cobbleGrid=new Map(),forestGrid=new Map(),woodGrid=new Map(),bushGrid=new Map(),stems=[],woodPieces=[],woodRuns=[],logs=[];
const block=(x,z)=>floor(x/4)+floor(z/4)*10000,emptyCell=[];
function nearby(map,x,z){return map.get(block(x,z))||emptyCell}
function indexArea(map,o,x,z,r){
 for(let i=floor((x-r)/4);i<=floor((x+r)/4);i++)for(let j=floor((z-r)/4);j<=floor((z+r)/4);j++){
  let k=i+j*10000;if(!map.has(k))map.set(k,[]);map.get(k).push(o)
 }
}
function trunk(a,b,r,end,kind=0){
 let t={x:a[0],y:a[1],z:a[2],dx:b[0]-a[0],dy:b[1]-a[1],dz:b[2]-a[2],r,end,kind};
 stems.push(t);indexArea(forestGrid,t,t.x+t.dx*.5,t.z+t.dz*.5,2.1+r+.5*hypot(t.dx,t.dz))
}
function registerBrush(x,z,r,h,dense){
 indexArea(bushGrid,{x,z,r,h,dense},x,z,r+.78)
}
function litterField(x,z){return .52*sin(.111*x+.071*z)+.38*cos(.18*z-.062*x)+.18*sin(.4*x+.293*z)}
// 抓地、煞車、驅動、速度阻力、低速滾阻、空轉。
const surfaceData=[
 ['紅土',1,1,1,.031,.61,.016],['碎石',.73,.73,.84,.048,.96,.175],['泥水',.62,.62,.82,.70,1.21,.24],
 ['雜草邊坡',.69,.70,.82,.144,1.03,.19],['草地',.57,.57,.74,.157,1.08,.28],['林下落葉',.465,.48,.69,.169,1.18,.346]
];
function surfaceAt(s,d,dist,x,z){
 let gap=dist-width(s);
 if(gap>.015){
  if(leafSlope(s)>.59&&gap<2.45)return 5;
  if(gap<1.12)return 3;
  if(litterField(x,z)>.08){
   for(let t of nearby(forestGrid,x,z))if(t.kind!==2&&(t.x-x)**2+(t.z-z)**2<15)return 5
  }
  return 4
 }
 return puddle(s,d)>.001?2:gravel(s)?1:0
}
function undergrowth(x,z){
 let brush=0,tall=0;
 for(let l of nearby(bushGrid,x,z)){
  let dx=x-l.x,dz=z-l.z,r=l.r+.33,k=1-(dx*dx+dz*dz)/(r*r);
  if(k<=0)continue;
  brush+=k*l.dense;tall=max(tall,l.h*k)
 }
 return [clamp(brush),clamp(tall/1.25)]
}
function buildTimber(){
 if(woodRuns.length)return;
 // 依路段選定的樹根群。起點在坡肩，粗主根逐漸分成兩三股。
 const zones=roots.concat([[span(5,.61),.4],[after(1,.568),-.53],[after(2,.782),-.48],[span(2,.217),.38],[span(2,.817),-.32],[span(4,.535),.37],[span(26,.68),.37]]);
 function strand(run,points){
  run.strands.push(points);
  for(let i=1;i<points.length;i++){
   let a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz);
   if(len<.001)continue;
   let seg={a,b,dx,dz,len,run};woodPieces.push(seg);indexArea(woodGrid,seg,(a.x+b.x)/2,(a.z+b.z)/2,.99+len/2)
  }
 }
 function sample(s,d,r,embed){
  let [x,g,z]=xyz(s,d);
  // 留少量埋深，跨過不同地形三角形時截面下緣仍接土。
  return {x,y:g+embed*r-.009,z,r,g,s,d}
 }
 for(let [i,[s,k]] of zones.entries()){
  let sign=i%3===1?1:-1,w=width(s),origin=sign*(w+.72),tip=-sign*w*(i%4===0?.26:i%4===2?.63:1.035);
  let run={s,type:0,k,sign,strands:[],index:woodRuns.length};
  let base=.078+.023*(.5+.5*sin(i*4.1));
  for(let j=0;j<3;j++){
   let list=[],u0=[0,.14,.42][j],end=j===0?tip:j===1?sign*w*.08:mix(origin,tip,.92);
   for(let n=0;n<=[26,15,13][j];n++){
    let f=n/[26,15,13][j],u=mix(u0,1,f),d=mix(mix(origin,tip,u0),end,f);
    let offset=k*d+.12*sin(9*u+i)+.061*sin(19*u+i*.7)+f*(j===0?0:j===1?1.13:-.79);
    let r=base*(j===0?1.18:.61)*(1-.67*u)*(.96+.07*cos(i+21*u));
    list.push(sample(s+offset,d,r,.29+.16*sin(9*u+i)-smooth(.86,1,u)*.57))
   }
   strand(run,list)
  }
  woodRuns.push(run)
 }
 // 小枯木跨越車轍。粗木由單側伸到路心，另一側留出淨寬。
 const layout=[
  [after(1,.575),1,1,.23,.071],[after(1,.931),2,-1,-.21,.172],
  [after(2,.253),1,-1,-.38,.081],[after(2,.706),2,1,.24,.166],
  [after(3,.752),1,1,.33,.069],[after(4,.176),2,-1,-.32,.193],[after(4,.61),1,1,-.26,.085],
  [after(5,.405),1,-1,.18,.065],[span(1,.23),1,1,-.32,.075],[span(1,.769),2,-1,.34,.171],
  [span(2,.369),2,1,.28,.179],[span(2,.755),1,-1,.17,.078],
  [span(3,.222),1,1,.29,.085],[span(3,.443),2,-1,-.17,.199],
  [span(4,.254),2,1,-.28,.177],[span(4,.805),1,-1,.25,.076],
  [span(9,.816),1,-1,.27,.064],[span(12,.49),1,1,-.33,.075],[span(14,.46),2,-1,.31,.161]
 ];
 for(let [s,type,sign,k,r] of layout){
  let w=width(s),to=type===2?-sign*min(.41,w-1.54):-sign*(w+.14);
  let run={s,k,sign,type,r,index:woodRuns.length,strands:[],gap:w+sign*to,avoid:type===2?(to-sign*w)*.5:0};
  let list=[],from=sign*(w+.75),n=Math.ceil(abs(to-from)/.145);
  for(let i=0;i<=n;i++){
   let t=i/n,d=mix(from,to,t),rad=r*(1-.13*t);
   list.push(sample(s+k*d+.032*sin(t*5),d,rad,.78))
  }
  strand(run,list);logs.push(run);woodRuns.push(run)
 }
}
// 球形輪緣與漸縮圓段的上方包絡，取得前後輪獨立的支撐高度。
function footprint(x,z,R){
 let y=getHeight(x,z);
 for(let rock of nearby(cobbleGrid,x,z)){
  let d2=(x-rock.x)**2+(z-rock.z)**2,rad=rock.r+R;
  if(d2<rad*rad)y=max(y,rock.top+sqrt(rad*rad-d2)-rad)
 }
 let h=y,contact=null,touch=1,angle=0,barrier=null,closest=1;
 for(let t of nearby(woodGrid,x,z)){
  let {a,b,dx,dz,len,run}=t,u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(len*len)),
   d2=(x-a.x-dx*u)**2+(z-a.z-dz*u)**2,r=mix(a.r,b.r,u),bound=r+R;
  if(d2>bound*bound)continue;
  let top=mix(a.y,b.y,u)+sqrt(max(0,bound*bound-d2))-R;
  let c=abs((sin(p.heading)*dz+cos(p.heading)*dx)/len);
  if(run.type===2&&d2<closest&&top>y+.008){closest=d2;barrier={run,d:sqrt(d2),c}}
  if(top>h){
   h=top;contact=run;touch=c;
   angle=(sin(p.heading)*dx-cos(p.heading)*dz)*(cos(p.heading)*dx+sin(p.heading)*dz)/(len*len)
  }
 }
 return {y:h,wood:contact,penetration:h-y,touch,angle,barrier}
}
function arrowPoint(q){
 let off=0;
 for(let o of logs)if(o.type===2&&abs(q.s-o.s)<10)off+=o.avoid*(1-smooth(1.95,9.8,abs(q.s-o.s)));
 if(!off)return q;
 let [x,z]=offset(q,q.reversePath?-off:off);return {...q,x,z,d:off}
}
function warnLog(){
 if(p.logCue>0||p.distance>width(p.s)+.4)return;
 let f=at(p.s),dir=cos(f.heading-p.heading)>0?1:-1;
 for(let o of logs){
  let gap=(o.s-p.s)*dir;
  if(gap<3||gap>clamp(abs(p.v)*2.2,12,32)||o.type!==2||o===p.warned)continue;
  p.warned=o;p.logCue=2.3;
  tell('粗倒木　'+(o.sign*dir>0?'靠左繞行':'靠右繞行')+' 或補油抬輪',2.3);break
 }
}


// 將前後軸間的車架視為膠囊。高速時再細分步長，防止略過細樹幹。
function trunkPush(){
 let impact=null,blocked=false;
 const l=model.l,wide=selected===5?.467:.345;
 for(let iter=0;iter<5;iter++){
  let pushed=false,fx=sin(p.heading),fz=-cos(p.heading);
  for(let t of nearby(forestGrid,p.x,p.z)){
   let height=p.height+.76;
   if(t.y>height+.74||t.y+t.dy<height-.79)continue;
   let f=clamp((height-t.y)/t.dy),cx=t.x+t.dx*f,cz=t.z+t.dz*f;
   let radius=mix(t.r,t.end,f)+.046+.65*min(.44,hypot(t.dx,t.dz)/t.dy);
   let h=clamp((cx-p.x)*fx+(cz-p.z)*fz,-l,l);
   let dx=p.x+fx*h-cx,dz=p.z+fz*h-cz,d2=dx*dx+dz*dz;
   let required=radius+mix(wide,.31,smooth(l*.35,l,h===0?0:abs(h)));
   if(d2>=required*required)continue;
   let d=sqrt(d2),nx=d>1e-5?dx/d:-fz,nz=d>1e-5?dz/d:fx;
   let depth=required-d+.005;
   p.x+=depth*nx;p.z+=depth*nz;pushed=blocked=true;
   let vn=max(0,-(nx*p.vx+nz*p.vz));
   if(!impact||vn>impact.vn)impact={nx,nz,vn,h,t}
  }
  if(!pushed)break
 }
 if(!blocked||!impact)return false;
 if(p.walk.speed>0)return true;
 let {nx,nz,vn}=impact,v=p.v;
 if(vn<.035)return true;
 let direct=clamp(vn/max(.1,v)),head=atan2(nx,-nz),away=delta(head-p.heading);
 // 斜擦時保留沿樹幹切線的速度，只消除朝樹內的速度。短時間反覆接觸不重複扣速。
 if(direct<.54&&v>.34){
  const out=vn*1.09+.06,tx=p.vx+out*nx,tz=p.vz+out*nz;
  const deflect=delta(atan2(tx,-tz)-p.heading);
  if(p.bumpLock<=0){
   p.v*=clamp(sqrt(1-direct*direct)*(1-.15*direct),.69,.99);
   const impulse=clamp(vn*.085,.064,.61);
   p.kick=max(p.kick,impulse);p.vf+=impulse*1.2;
   p.kickYaw=clamp(deflect*3.3,-1.85,1.85);p.bumpLock=.19;
   if(v>.7)hit('trunk',impulse)
  }
  p.slip=clamp(-deflect,-.65,.65);
  p.vx=p.v*sin(p.heading-p.slip);p.vz=-p.v*cos(p.heading-p.slip);
  return true
 }
 if(p.bumpLock>0&&direct<.82)return true;
 let sign=abs(abs(away)-PI)<.07?(p.steer<0?-1:1):Math.sign(away)||1;
 let heavy=vn>=6.1,crash=vn>10.4&&direct>.67;
 p.bumpLock=.31;p.kick=max(p.kick,clamp(vn/10,.11,1));
 p.vf+=min(2.1,vn*.31);p.vr-=min(.88,vn*.14);
 p.kickYaw=sign*(.65+direct*1.7);
 p.slip*=.2;p.throttle*=.12;
 p.activeLift=false;p.lift=p.pitchRate=0;p.liftCool=.58;
 if(heavy){
  p.v=p.vx=p.vz=0;p.stun=crash?.77:.40;
  hit('trunk',min(1.5,vn*.115));tell(impact.t.kind===3?(crash?'撞上圍網　正在扶正':'圍網阻擋　按住 S 蹬地後退'):crash?'正面撞樹　正在扶正':'撞擊樹幹　按住 S 蹬地後退',1.45);
  if(crash){p.fall=.79;p.fallSide=sign}
 }else{
  if(direct>.84){p.v=p.vx=p.vz=0;p.stun=.24}
  else p.v*=clamp(.85-.58*direct,.28,.88);
  p.kickYaw+=sign*.78;if(direct>.84)tell('前方受阻　按住 S 蹬地後退',1.8);
  if(v>.6)hit('trunk',clamp(.11+vn*.086,.14,.72))
 }
 return true
}
function woodResponse(front,rear,h){
 let v=abs(p.v),bar=front.barrier;
 if(p.over&&(!bar||bar.run!==p.over)&&rear.wood===p.over)p.over=null;
 if(bar&&bar.run!==p.over&&p.v>.14){
  let lifted=p.lift>.186&&v>2.4&&bar.c>.52,airborne=p.air&&p.height>front.y+.18;
  if(lifted||airborne){p.over=bar.run;p.kick=max(p.kick,.09)}
  else if(!p.stun&&!p.logLock){
   p.v=p.vx=p.vz=0;p.stun=.38;p.logLock=.365;
   p.kick=max(p.kick,clamp(v*.093,.31,.88));p.vf+=1.9;p.vr-=.65;
   p.kickYaw=(bar.run.sign>0?-1:1)*(bar.c<.67?2.85:1.57);
   p.slip+=.11*bar.run.sign;hit('wood',min(1.35,.64+v*.08));
   tell('前輪受阻　按住 S 蹬退後再繞行',2)
  }
 }
 if(!front.barrier&&!rear.barrier&&p.over){
  let q=at(p.over.s);
  if(hypot(p.x-q.x,p.z-q.z)>3.2)p.over=null
 }
 for(let a=0;a<2;a++){
  let w=a?rear:front,run=w.wood,key=a?'lastRear':'lastFront';
  if(!run||w.penetration<.007){p[key]=null;continue}
  if(!a&&p.lift>.19||p.air&&p.height>w.y+.21)continue;
  let root=run.type===0;
  if(root)p.rootGrip=min(p.rootGrip,.52+.31*w.touch);
  if(p[key]===run||v<.25)continue;
  p[key]=run;
  let power=clamp(v*.083,.23,1)*(root?.53:run.type===1?.79:1);
  if(a)p.vr+=1.69*power;else p.vf+=1.97*power;
  p.kick=max(p.kick,power*.23);p.woodName=root?'裸根':run.type===1?'枯木':'倒木';p.woodTime=.38;
  p.v*=1-(root?.032:run.type===1?.068:.17)*power;
  if(root){
   let slip=w.angle*power*(a?.41:.25)/b.grip;
   p.slip=clamp(p.slip-slip,-.51,.51);p.kickYaw+=slip*1.34
  }
  if(p.knock<=0){hit('wood',power*(a?.61:1));p.knock=.078}
 }
}


// 分段合併路面、植被與路側物件，遠處依霧距裁剪。
let chunks=[],sections=[],liquid,trailMat;
const flat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
class Batch{
 constructor(){this.p=[];this.c=[];this.u=[]}
 tri(a,b,c,t,uv){
  this.p.push(...a,...b,...c);
  if(!t.isColor)t=C(t);
  for(let i=0;i<3;i++)this.c.push(t.r,t.g,t.b);
  if(uv)this.u.push(...uv)
 }
 rock(p,w,h,d,col,rot=0){
  let a=blobGeo.attributes.position,t=C(col),co=cos(rot),si=sin(rot);
  const vertex=j=>{let x=a.getX(j)*w,z=a.getZ(j)*d;return [p[0]+x*co-z*si,p[1]+a.getY(j)*h,p[2]+x*si+z*co]};
  for(let i=0;i<a.count;i+=3)this.tri(vertex(i),vertex(i+1),vertex(i+2),t)
 }
 log(a,b,r,t,col,n=5){
  let v=V(...b).sub(V(...a)).normalize(),q=V(0,1,0);
  if(abs(v.y)>.96)q=V(1,0,0);
  let j=q.cross(v).normalize(),k=v.clone().cross(j);
  let f=(p,r,h)=>[p[0]+(j.x*cos(h)+k.x*sin(h))*r,p[1]+(j.y*cos(h)+k.y*sin(h))*r,p[2]+(j.z*cos(h)+k.z*sin(h))*r];
  for(let i=0;i<n;i++){
   let z=TAU*i/n,u=TAU*(i+1)/n;
   let x=f(a,r,z),y=f(a,r,u),d=f(b,t,z),e=f(b,t,u);
   this.tri(x,y,d,col);this.tri(y,e,d,col)
  }
 }
 finish(material=flat){
  if(!this.p.length)return;
  let g=geoData(this.p,this.c,this.u.length?this.u:null);
  g.computeBoundingSphere();let o=mesh(world,g,material);o.receiveShadow=material===flat||material===trailMat;chunks.push(o);return o
 }
}
