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
// 支線按實際路段定位。無法由地標逐一確認的外線依相近地貌、遊戲坡度與路寬建模。
const branchSoil={
 coast:trailSection('海岸土路',14,30,.24,.08,.13,0),
 bamboo:trailSection('竹間單轍',8,15,.48,.04,.11,.019),
 bambooFace:trailSection('竹根分轍',6,12,.73,.06,.16,.043),
 creekIn:trailSection('溪岸淺溝',7,14,.59,.06,.13,.035),
 creek:trailSection('溪床圓石',4,10,.94,.08,.12,.041),
 creekOut:trailSection('溪岸根階',6,13,.77,.06,.14,.039),
 claw:trailSection('鬼爪深溝',5,11,.91,.09,.13,.075),
 clawHigh:trailSection('繞樹陡面',8,15,.69,.05,.12,.041),
 ridge:trailSection('稜線硬土',12,21,.31,.02,.07,.011),
 shale:trailSection('坡肩碎石',7,14,.79,.06,.13,.032),
 fork:trailSection('樹間土坎',8,16,.65,.04,.10,.036),
 gully:trailSection('右溝根石',6,13,.88,.06,.14,.060),
 side:trailSection('山腰單轍',8,15,.55,.04,.13,.026),
 shade:trailSection('林下落葉',7,14,.54,.06,.17,.016),
 mud:trailSection('谷地泥轍',6,13,.70,.07,.16,.046),
 tower:trailSection('保線草徑',11,20,.37,.03,.08,.014),
 edge:trailSection('塔腳外彎',9,17,.44,.04,.09,.019),
 step:trailSection('橫徑土階',6,12,.74,.06,.12,.039),
 road:trailSection('柏油路',12,24,0,0,.035,0),
 entry:trailSection('入口土坪',6,13,.19,.02,.06,.004)
};
const trailBands={
 0:[[pin.fork,1],[marks[12],2],[pin.join,3],[marks[28],4],[pin.south,5],[pin.drop,6],
    [pin.split,branchSoil.side],[marks[54],branchSoil.shade],[pin.low,branchSoil.mud],[pin.base,10],[marks[60],11],[marks[61],branchSoil.side],[marks[62],14],[marks[65],15],
    [marks[68],16],[marks[73],branchSoil.tower],[pin.crown,branchSoil.ridge],[marks[83],29],[pin.east,30],[marks[90],31],
    [pin.turn,branchSoil.tower],[pin.exit,branchSoil.mud],[marks[114],branchSoil.shade],[marks[118],33],[span(0,1),34]],
 1:[[span(1,.44),branchSoil.bamboo],[span(1,.68),branchSoil.bambooFace],[span(1,1),branchSoil.shade]],
 2:[[span(2,.42),branchSoil.creekIn],[span(2,.83),branchSoil.creek],[span(2,1),branchSoil.creekOut]],
 3:[[span(3,.45),branchSoil.claw],[tracks[3].pins[7],branchSoil.clawHigh],[span(3,1),28]],
 5:[[span(5,.48),branchSoil.ridge],[span(5,.86),branchSoil.shale],[span(5,1),branchSoil.side]],
 6:[[span(6,1),branchSoil.fork]],7:[[span(7,1),branchSoil.bambooFace]],8:[[span(8,1),branchSoil.gully]],
 4:[[span(4,.23),24],[span(4,.62),23],[span(4,1),22]],
 9:[[span(9,.33),7],[span(9,.79),8],[span(9,1),9]],
 10:[[tracks[10].pins[5],12],[span(10,1),13]],
 11:[[span(11,.32),17],[tracks[11].pins[18],18],[span(11,1),19]],
 12:[[span(12,.45),20],[span(12,1),21]],
 13:[[tracks[13].pins[9],25],[span(13,1),26]],
 14:[[tracks[14].pins[4],26],[span(14,.68),27],[span(14,1),28]],
 15:[[tracks[15].pins[3],31],[span(15,1),32]],
 16:[[span(16,1),branchSoil.bamboo]],
 17:[[span(17,.32),branchSoil.side],[span(17,.62),branchSoil.shale],[span(17,1),branchSoil.shade]],
 18:[[span(18,.45),branchSoil.edge],[span(18,1),branchSoil.fork]],
 19:[[span(19,.37),branchSoil.ridge],[span(19,.67),branchSoil.mud],[span(19,1),branchSoil.shale]],
 20:[[span(20,1),branchSoil.side]],
 21:[[span(21,.44),branchSoil.mud],[span(21,1),branchSoil.clawHigh]],
 22:[[span(22,.53),branchSoil.claw],[span(22,1),branchSoil.clawHigh]],
 23:[[span(23,.59),branchSoil.tower],[span(23,1),branchSoil.shale]],
 24:[[span(24,1),branchSoil.shade]],25:[[span(25,1),branchSoil.fork]],
 26:[[span(26,1),branchSoil.fork]],27:[[span(27,1),branchSoil.shade]],
 28:[[span(28,1),branchSoil.step]],29:[[span(29,1),branchSoil.step]],30:[[span(30,1),branchSoil.bamboo]],
 31:[[launchS-3.8,branchSoil.entry],[span(31,1),branchSoil.road]],
 32:[[span(32,1),branchSoil.road]],

};
function sectionAt(s){
 if(s>=80*STRIDE&&s<100*STRIDE)return zhongkengMap.soil(s);
 if(s>=70*STRIDE&&s<100*STRIDE)return branchSoil.road;
 if(s>=60*STRIDE&&s<70*STRIDE)return branchSoil.coast;
 const bands=trailBands[roadID(s)];
 if(!bands)return null;
 let a=0,b=bands.length-1;
 while(a<b){
  const i=(a+b)>>1;
  if(s<bands[i][0]||s===bands[i][0]&&typeof bands[i][1]==='number')b=i;else a=i+1
 }
 const key=bands[a][1];
 return typeof key==='number'?xcSections[key]:key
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
