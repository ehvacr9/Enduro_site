// 影片能辨識地表、轉折與相對節奏。速度是遊戲移動中的估計範圍，細節見 docs/field-study.md。
// 使用實體道路里程。計時線、反騎與自由探索共用同一處路面，不依賴過了哪一個 CP。
function trailSection(name,low,high,roughness,loose,wetLoss,channel){
 return {name,low,high,roughness,loose,wetLoss,channel}
}
// 名稱、乾地 km/h、起伏、乾地抓地損失、濕地追加損失、主轍額外深度 (m)。
const xcSections=[
 null,
 trailSection('塔下硬土',  8,16,0,0,0,0),
 trailSection('窄土單轍', 10,18,.36,.02,.05,.017),
 trailSection('落葉切坡',  8,15,.50,.05,.17,.021),
 trailSection('林緣硬土', 12,21,.21,.01,.04,.008),
 trailSection('蕨間單轍', 11,19,.37,.02,.06,.019),
 trailSection('斜坡淺溝',  8,16,.56,.05,.11,.034),
 trailSection('下切土坎',  6,13,.83,.06,.12,.050),
 trailSection('蕨間浮石',  8,15,.65,.07,.09,.029),
 trailSection('林下緩彎', 10,17,.42,.04,.09,.013),
 trailSection('谷底鬆土',  6,13,.55,.07,.14,.024),
 trailSection('裸土爬坡', 11,20,.65,.04,.11,.048),
 trailSection('坡肩短溝',  8,15,.62,.04,.10,.033),
 trailSection('右岸窄轍',  7,14,.73,.05,.13,.043),
 trailSection('雙轍橫根',  8,16,.86,.05,.13,.053),
 trailSection('坡肩根石', 10,18,.58,.04,.08,.028),
 trailSection('稜線草徑', 12,20,.23,.02,.09,.006),
 trailSection('電塔土徑', 12,21,.32,.02,.06,.016),
 trailSection('碎石陡降',  7,14,.84,.08,.10,.038),
 trailSection('林下折返',  8,15,.49,.05,.13,.024),
 trailSection('竹林落葉',  7,16,.48,.06,.17,.016),
 trailSection('谷地淺溝', 10,17,.55,.05,.12,.035),
 trailSection('緩坡繞樹', 10,18,.47,.03,.09,.023),
 trailSection('斜向沖溝',  8,16,.68,.06,.13,.045),
 trailSection('陡坡土唇', 10,19,.73,.04,.11,.054),
 trailSection('草間下切',  8,15,.58,.04,.12,.028),
 trailSection('阿華鬆土',  9,18,.81,.08,.11,.050),
 trailSection('蕨間繞樹',  7,15,.59,.04,.10,.025),
 trailSection('落葉連彎',  7,15,.63,.06,.16,.026),
 trailSection('回稜單轍', 13,22,.33,.02,.07,.012),
 trailSection('高草硬土', 16,26,.18,.01,.05,.008),
 trailSection('塔前土彎',  9,17,.33,.03,.07,.008),
 trailSection('塔下落葉',  8,16,.51,.06,.15,.014),
 trailSection('橫徑短坡',  7,15,.72,.04,.10,.026),
 trailSection('林口硬土',  6,12,0,0,0,0)
];
// 每組為該路段的終點及所屬新手主線 CP。其餘路段沿用原本的坡度和材質。
const trailBands={
 0:[[pin.fork,1],[marks[12],2],[pin.join,3],[marks[28],4],[pin.south,5],[pin.drop,6],
    [pin.low,0],[pin.base,10],[marks[60],11],[marks[61],0],[marks[62],14],[marks[65],15],
    [marks[68],16],[pin.crown,0],[marks[83],29],[pin.east,30],[marks[90],31],
    [marks[114],0],[marks[118],33],[span(0,1),34]],
 3:[[tracks[3].pins[7],0],[span(3,1),28]],
 4:[[span(4,.23),24],[span(4,.62),23],[span(4,1),22]],
 9:[[span(9,.33),7],[span(9,.79),8],[span(9,1),9]],
 10:[[tracks[10].pins[5],12],[span(10,1),13]],
 11:[[span(11,.32),17],[tracks[11].pins[18],18],[span(11,1),19]],
 12:[[span(12,.45),20],[span(12,1),21]],
 13:[[tracks[13].pins[9],25],[span(13,1),26]],
 14:[[tracks[14].pins[4],26],[span(14,.68),27],[span(14,1),28]],
 15:[[tracks[15].pins[3],31],[span(15,1),32]]
};
function sectionAt(s){
 const bands=trailBands[roadID(s)];
 if(!bands)return null;
 let a=0,b=bands.length-1;
 while(a<b){
  const i=(a+b)>>1;
  if(s<bands[i][0]||s===bands[i][0]&&bands[i][1])b=i;else a=i+1
 }
 return xcSections[bands[a][1]]
}
// 龜兔坡進坡分轍，接近橫根時匯合。土唇與沖溝都在地形網格上，兩輪使用同一表面。
function splitGroove(s){
 return s>marks[61]&&s<marks[62] ? .37*patchZone(s,marks[61]+9,marks[61]+29,5) : 0
}
function trailRelief(s,d,rut){
 const sector=sectionAt(s);
 if(!sector?.channel||abs(d)>2)return 0;
 let z=-sector.channel*(.74+.26*sin(.53*s))*exp(-8*rut*rut);
 if(sector===xcSections[24]||(sector===xcSections[26]&&roadID(s)===13)){
  const crest=roadID(s)===4?span(4,.071):span(13,.92);
  const step=s-crest-d*.38;
  if(abs(step)<2.5)z+=.086*exp(-1.85*step*step-1.25*d*d)
 }
 return z
}
