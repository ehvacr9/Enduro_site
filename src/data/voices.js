function createVoices(){
// 聲學參數為合成器調音值。bass、mid、edge、box、lp 是 Hz，tail 和 ms 是毫秒。
// 車款代號作索引，曲線、轉速、檔位齒比與換檔時長全部取自車輛資料。
const voices={
 "CRF":{kind:'single',bass:88,mid:224,edge:825,tail:14,pressure:0.94,rasp:0.19,air:0.34,unstable:0.031,ms:5.04,echo:0.19,valves:0.18,box:312,pop:0.16,trim:1.08,lp:1660,band:0.62,snap:0.26,hit:0.19,
  film:'Au--DH-6IiU',second:'y3g2V9nIJqw',manual:"https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_crf300l_la_owner_s_manual.pdf#page=137",
  labels:["CRF300L Rally 原廠管","CRF300L 林道","1,450 ± 100","怠速圓潤，補油時先聽見單缸脈衝，再接上進氣聲。高轉收油較平順。"]},
 "YZ":{kind:'single',bass:115,mid:342,edge:1340,tail:11,pressure:1.05,rasp:0.35,air:0.88,unstable:0.043,ms:3.96,echo:0.28,valves:0.24,box:472,pop:0.36,trim:0.94,lp:3150,band:0.62,snap:0.57,hit:0.31,
  film:'noJRSBaHANg',second:'4-MMMgBSCiY',manual:"https://www.notice-facile.com/en/manual/3016891/yamaha%2Byz250f-2024",
  labels:["2024 原廠管與 FMF 比較","另一組排氣對照","1,900–2,100","前上方的進氣聲突出，補油反應快。轉速逼近峰值時，進氣與排氣一同變強。"]},
 "EXC":{kind:'two',weakGate:.42,weakGain:.37,bass:127,mid:443,edge:1680,tail:8.8,pressure:1.04,rasp:0.48,air:0.32,unstable:0.075,ms:3.13,echo:0.39,valves:0.11,box:527,pop:0.05,trim:1.01,lp:3300,band:0.535,snap:0.48,hit:0.46,
  film:'RJeUN7et6kM',second:'6lLvpRxmZ2k',manual:"https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-130",
  labels:["2023 原廠管與改裝管","2024 TBI 試騎","1,400–1,500","低轉每拍強弱有別，開油後節拍變密。膨脹室在中轉開始明顯共鳴，收油後輕快滑行。"]},
 "DR-Z":{kind:'single',bass:79,mid:197,edge:610,tail:19,pressure:1.06,rasp:0.145,air:0.29,unstable:0.044,ms:5.6,echo:0.205,valves:0.18,box:231,pop:0.24,trim:1,lp:1420,band:0.61,snap:0.24,hit:0.15,
  film:'-rGHAgbTyb4',second:'815p-Mj5vmw',manual:"https://suzuki-adplanner-assets.s3.amazonaws.com/assets/features/_2017/dualsport/fbs-2017_dr-z400s.pdf#page=3",
  labels:["DR-Z400 原廠管 0–19 秒","S 版排氣對照","1,500 ± 100","低頻脈衝偏厚，化油器補油稍慢。換檔間隔較長，收油時保留些許排氣回響。"]},
 "KLX":{kind:'single',bass:97,mid:254,edge:730,tail:12.8,pressure:0.86,rasp:0.15,air:0.23,unstable:0.026,ms:4.85,echo:0.165,valves:0.155,box:324,pop:0.075,trim:1.1,lp:1460,band:0.62,snap:0.19,hit:0.12,
  film:'SRZkq1wG07Y',second:'X6Cy88S0ttU',manual:"https://www.notice-facile.com/en/manual/3047264/kawasaki%2Bklx-r-230",
  labels:["原廠排氣與騎乘","原廠管與改裝管","1,800 ± 50","怠速節拍偏快，單缸聲音輕柔。小油門保留機件運轉聲，回落時少有爆音。"]},
 "GS":{kind:'boxer',bass:69,mid:156,edge:486,tail:19,pressure:1.13,rasp:0.17,air:0.416,unstable:0.013,ms:6.39,echo:0.236,valves:0.205,box:195,pop:0.15,trim:0.94,lp:1840,band:0.59,snap:0.34,hit:0.155,
  film:'864WlhpuiUw',second:'CzoHIvfQByc',manual:"https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=175",
  labels:["原廠補油與騎乘","原廠發動","1,050","兩缸等間隔交替，左右缸頭音色略有差異。低轉深沉，重負載時加強進氣低鳴。"]},
 "150":{kind:'single',bass:112,mid:286,edge:871,tail:11.3,pressure:0.84,rasp:0.142,air:0.218,unstable:0.036,ms:4.23,echo:0.145,valves:0.205,box:356,pop:0.089,trim:1.15,lp:1650,band:0.63,snap:0.18,hit:0.12,
  film:'uQZNhSI2CcY',second:'NCQoQqJi6Mc',manual:"https://2rom-prd-data.hondamotopub.com/om/HPI/CRF150L/2019/CRF150L_32K84A001_0.pdf#page=108",
  labels:["原廠管與改裝管","林道試騎","1,400 ± 100","小排量氣冷單缸的短促脈衝，氣門聲較清楚。原廠消音設定下，拉高轉仍偏柔和。"]},
 "XG":{kind:'single',bass:91,mid:231,edge:664,tail:13.4,pressure:0.933,rasp:0.164,air:0.26,unstable:0.035,ms:4.94,echo:0.186,valves:0.177,box:296,pop:0.115,trim:1.05,lp:1590,band:0.6,snap:0.24,hit:0.17,
  film:'0jpRKInHFGA&t=111s',second:'6tXWoH8wN_E',manual:"https://en.enduro.team/images/7/7d/Yamaha_XG250_SM.pdf#page=58",
  labels:["2018 DG32J 引擎聲","林道試騎","1,400，參照同系手冊","與 Serow 共用引擎節拍，補油的前緣較清晰，短暫拉轉後很快回到怠速。"]},
 "XR":{kind:'single',bass:71,mid:177,edge:588,tail:21,pressure:1.15,rasp:0.19,air:0.36,unstable:0.055,ms:6.28,echo:0.255,valves:0.226,box:227,pop:0.35,trim:0.995,lp:2130,band:0.61,snap:0.39,hit:0.28,
  film:'BoiaCetJr9s&t=25s',second:'WVFKh48GRVo',manual:"https://www.bike-parts-honda.de/thumbs/pdf_url/img/owner_manuals/XR400R4/2500_2500/0092.pdf#page=1",
  labels:["XR400R 行駛","1998 版本試騎","1,300 ± 100","怠速節拍最慢。補油第一拍厚重，轉速回落時有明顯的壓縮脈衝與機件聲。"]},
 "SEROW":{kind:'single',bass:87,mid:218,edge:596,tail:14.9,pressure:0.924,rasp:0.128,air:0.218,unstable:0.034,ms:5.43,echo:0.172,valves:0.166,box:272,pop:0.099,trim:1.055,lp:1400,band:0.6,snap:0.185,hit:0.13,
  film:'U_co7Xy8ZXM',second:'eVskrgBhpCE',manual:"https://bikematrix.net/bikes/2018-Yamaha-XT250",
  labels:["2018 YSP 試乘車","道路試騎","1,400，參照同系 XT250","低轉平順、進氣變化緩和，與 Tricker 相比，補油和退回怠速都更從容。"]},
 "VR":{kind:'single',bass:102,mid:256,edge:732,tail:13.9,pressure:0.927,rasp:0.17,air:0.205,unstable:0.069,ms:4.69,echo:0.21,valves:0.315,box:339,pop:0.24,trim:1.095,lp:1790,band:0.68,snap:0.21,hit:0.179,
  film:'V3l5OPBtDbc&t=3s',second:'0FM9LWgaKYs&t=34s',manual:"",
  labels:["VR150 電發參考","VR150 停轉近錄","1,450，遊戲估值","馬達帶轉時可聽見一連串短響，接火後轉速逐漸穩定。節奏參考 VR150 實車片段，冷熱差異為遊戲模擬。"]},
 "YZ125":{kind:'two',weakGate:.19,weakGain:.24,bass:158,mid:605,edge:2190,tail:7.15,pressure:0.93,rasp:0.575,air:0.511,unstable:0.08,ms:2.28,echo:0.44,valves:0.104,box:678,pop:0.032,trim:0.976,lp:4210,band:0.602,snap:0.62,hit:0.55,
  film:'xY5KaNNRmTs',second:'DoXBa4ZCvDQ',manual:"https://www.notice-facile.com/en/manual/2338092/yamaha%2Byz125n2",
  labels:["二行程林道實錄","原廠管與改裝管","1,700–1,900","小排量二行程，怠速清脆。越過 7,500 rpm 後膨脹室的亮音迅速增強，密齒換檔後仍保持高轉。"]},
 "390":{kind:'single',bass:84,mid:266,edge:908,tail:14.4,pressure:0.985,rasp:0.187,air:0.405,unstable:0.025,ms:5.31,echo:0.219,valves:0.246,box:378,pop:0.204,trim:1.016,lp:1770,band:0.648,snap:0.298,hit:0.219,
  film:'WmG3COTVg94',second:'',manual:"https://manualzz.com/doc/76884597/ktm-390-adventure-bike-2024-owner-manual?lang=sw",
  labels:["同代 373 cc 原廠管","","1,680 ± 50","怠速偏悶，機械聲較明顯。中高轉的單缸進氣聲隨負載增加，收油時保留短促低鳴。"]},
 "DT125":{kind:'two',bass:108,mid:322,edge:1630,shell:{hz:216,decay:.0095,gain:.345,rise:-.51,cutoff:96,rolloff:1,sustain:2.24},weakGate:.14,weakGain:.205,
  tail:9.5,pressure:.925,rasp:.411,air:.278,unstable:.058,ms:4.54,echo:.255,valves:.153,box:512,pop:.032,trim:1.012,lp:3100,band:.655,snap:.42,hit:.383,
  film:'cCKQG2ZK414&t=8s',second:'x80TtGQLktY&t=350s',manual:'https://www.scribd.com/document/423007930/DT-125-175-pdf',labels:['DT125 排氣實錄','同系車試騎','1,350，手冊範圍 1,300–1,400','氣冷二行程在怠速時強弱拍交錯。依實錄加強約 110、220 和 330 Hz 附近的短共鳴，高轉時帶出較細的膨脹室泛音。']},
 "XR650L":{kind:'single',bass:81,mid:179,edge:661,shell:{hz:63,decay:.026,gain:.38,rise:-.25,cutoff:44,rolloff:.84,sustain:1.195},
  tail:22.8,pressure:1.045,rasp:.124,air:.31,unstable:.049,ms:7.4,echo:.248,valves:.342,box:307,pop:.175,trim:.957,lp:1460,band:.55,snap:.189,hit:.229,
  film:'0gfFR4mJUzA',second:'MHDtdxqfHkw',manual:'https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=103',labels:['2023 原廠管怠速','原廠管駛過','1,300，同代手冊 1,300 ± 100','四行程每兩轉點火一次。依原廠管錄音延長約 60–100 Hz 的低頻脈衝，補油時帶出進氣和氣門聲。']},
 "EC300":{kind:'two',bass:89,mid:244,edge:1517,shell:{hz:179,decay:.0081,gain:.365,rise:.32,cutoff:49,rolloff:.76,sustain:1.085},weakGate:.48,weakGain:.41,
  tail:10.93,pressure:1.012,rasp:.418,air:.363,unstable:.053,ms:3.74,echo:.372,valves:.088,box:479,pop:.009,trim:.967,lp:3530,band:.664,snap:.41,hit:.354,
  film:'H-KKUQGTwqY&t=164s',second:'WSN1-XHYVWI&t=1365s',manual:'https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual',labels:['2024 林道負載','2025 GP 上坡','1,450，手冊範圍 1,400–1,500','TBI 二行程低轉點火較均勻，負載上升時強化 180–260 Hz 附近的共鳴，減少收油放炮。錄音來自同代車與 GP 版，僅用來比對聽感。']},
 "TE300":{kind:'two',bass:99,mid:268,edge:1460,shell:{hz:181,decay:.0084,gain:.359,rise:.27,cutoff:51,rolloff:.78,sustain:1.03},weakGate:.69,weakGain:.53,tail:10.42,pressure:1.008,rasp:.397,air:.33,unstable:.045,ms:3.68,echo:.351,valves:.079,box:479,pop:.012,trim:.957,lp:3260,band:.65,snap:.409,hit:.38,
  film:'kjtA8Gfo7gQ',second:'dA6jYvKE0BY&t=2473s',manual:'https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html',labels:['2025 試騎','2025 改裝車發動','約 1,450','39 mm TBI 二行程。冷車接火時前幾拍較疏，短暫加快後回到每秒約 24 拍。參考同款起動馬達與實車節奏，原廠冷熱差異為模擬。']},
 "RALLY":{kind:'single',bass:94,mid:263,edge:1032,tail:15.7,pressure:1.046,rasp:.301,air:.526,unstable:.029,ms:5.94,echo:.296,valves:.192,box:372,pop:.102,trim:.962,lp:2390,band:.68,snap:.417,hit:.319,
  film:'NJ6kTrETftI',second:'xuVc8rtf-xI',manual:'https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual',labels:['原廠展示','車輛介紹','2,200–2,300','SOHC 四行程每兩轉點火一次，怠速約每秒 19 拍。依鈦合金排氣管的低繞走向拉長回音，收油以引擎煞車聲為主。音色為模擬。']},
 "SE300":{kind:'two',bass:106,mid:343,edge:1635,shell:{hz:197,decay:.0093,gain:.392,rise:.39,cutoff:52,rolloff:.84,sustain:1.1},weakGate:.39,weakGain:.42,tail:9.27,pressure:1.035,rasp:.469,air:.484,unstable:.079,ms:3.29,echo:.389,valves:.084,box:542,pop:.027,trim:.941,lp:3440,band:.61,snap:.474,hit:.454,
  film:'85sJ_HMu4ZE',second:'ZBRkRguAWNQ',manual:'https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86',labels:['林道試騎','車輛介紹','2,000 ± 100','PWK 36 化油器二行程每轉點火一次，怠速約每秒 33 拍。小開度強弱交錯，補油後進氣增強，弱拍隨負載淡出。音色為模擬。']}
};
// 每車一組成功發動。時間單位 ms，聲音參數及聽辨限制見 docs/validation.md。
// spinMs 是熱車時長，meshHz 為 0 是腳發。pulses 是壓縮包絡，並非實測曲軸轉數。
// pickup 只修正頭幾拍燃燒。parkGapMs 及 cutSpark 只管理停機，不改變起動。
// start 依序是冷車時長、熱與冷首拍目標間距、熱與冷回穩時長、電發卸載時長和機械聲包絡。
function start(coldMs,firstCycleMs,coldCycleMs,riseMs,coldRiseMs,releaseMs=0,crank=null){
 return {coldMs,firstCycleMs,coldCycleMs,riseMs,coldRiseMs,releaseMs,crank}
}
// 按鈕到馬達的間隔、峰的半寬、調制深度、熱車與冷車的強峰時刻。強峰不等於點火。
function electric(leadMs,widthMs,depth,warm,cold){
 return {leadMs,widthMs,depth,warm,cold}
}
function ignition(spinMs,meshHz,pulses,drag,flare,catchGain,stopMs,rebound,options,timing){
 return {spinMs,meshHz,pulses,drag,flare,catchGain,stopMs,rebound,
  settleMs:125,bounce:.65,releaseGain:1,parkGapMs:0,parkBeatMs:0,parkBright:0,cutSpark:false,...options,...timing}
}
// 每組為接火後到達中段的時間、該段拍距和維持到第幾毫秒。
// 開始與結束拍距分別來自 start 與怠速。不是量得的 ECU 曲線。
function runUp(rampMs,cycleMs,holdMs){return {rampMs,cycleMs,holdMs}}
function pickup(warm,cold,coldHits){return {warm,cold,coldHits}}
const transitions={
 YZ:     pickup(runUp(134,56,170),runUp(208,58,329),[1.14,.92,1.07,.95,1.03]),
 EXC:    pickup(runUp(105,37,152),runUp(162,32,455),[1.11,.83,1.1,.87,.99,1.06]),
 'DR-Z': pickup(runUp(190,76,244),runUp(276,49,975),[.94,.83,1.08,1.04,.94,1.03]),
 KLX:    pickup(runUp(123,64,151),runUp(310,69,520),[.95,.82,.91,1.05,.96,1.02]),
 '150':  pickup(runUp(149,80,187),runUp(275,66,490),[.8,.92,1.03,1.06,.97]),
 XG:     pickup(runUp(143,77,195),runUp(228,64,805),[1.08,.77,.94,1.05,.96]),
 SEROW:  pickup(runUp(154,85,205),runUp(243,81,692),[.84,.88,1.04,.97,1.02]),
 VR:     pickup(runUp(202,114,240),runUp(346,123,576),[.72,.86,.93,.86,1.04,.97,1.02]),
 YZ125:  pickup(runUp(86,32,125),runUp(153,30,240),[1.13,.66,1.07,.79,1.04,.93]),
 '390':  pickup(runUp(135,70,158),runUp(272,67,510),[.91,1.08,.93,1.04,.97]),
 DT125:  pickup(runUp(196,49,279),runUp(310,48,505),[.92,.67,1.1,.73,1.04,.82,1.07]),
 XR650L: pickup(runUp(215,89,305),runUp(455,66,1090),[1.13,.8,1.1,.9,1.04,.97]),
 EC300:  pickup(runUp(101,38,150),runUp(191,34,406),[1.12,.82,1.07,.96,.89,1.02]),
 TE300:  pickup(runUp(105,38,163),runUp(212,34,760),[1.14,.72,1.06,.81,.91,1.12,.84,1.04,.94])
};
// 這三款 TBI 的 A44040201000 起動馬達共用齒音基準，帶轉負載與點火仍依車款分開。
const tbiMesh=841;
const starts={
 CRF:    ignition(382,746,3.8,.48,.23,.55,62,.54,{pickup:[1.1,.97,1.02],settleMs:115},
  start(818,78,66,320,1220,35,electric(22,61,.84,[54,170,308],[52,164,330,421,610,705]))),
 YZ:     ignition(253,903,3.52,.43,.33,.63,51,.76,{pickup:[1.16,.94,1.06,.99]},
  start(365,64,69,296,854,21,electric(15,39,.72,[36,91,173,219],[39,132,232,310]))),
 EXC:    ignition(226,tbiMesh,3.03,.32,.38,.63,46,.56,{pickup:[1.17,.87,1.06,.96]},
  start(316,41,45,320,1030,21,electric(13,35,.72,[38,106,175],[37,123,201,266]))),
 'DR-Z': ignition(416,706,4.6,.48,.25,.62,73,.82,{pickup:[1.09,.96,1.04,1],settleMs:118},
  start(846,87,66,465,2190,44,electric(26,62,.95,[68,226,358],[40,207,396,535,709]))),
 KLX:    ignition(356,873,3.55,.42,.17,.58,56,.48,{pickup:[1,.86,1.04],settleMs:86},
  start(472,69,78,286,1180,28,electric(18,50,.78,[39,138,208,281],[43,162,246,384]))),
 GS:     ignition(285,615,3.0,.26,.20,.47,80,.41,{pickup:[.93,1.06,.98,1.02]},
  start(448,51,37,390,1330,29,electric(17,65,.55,[61,172,247],[66,210,382]))),
 '150':  ignition(296,868,2.9,.35,.27,.51,54,.64,{pickup:[1.08,.93,1.01]},
  start(558,83,87,344,1280,25,electric(21,42,.78,[42,140,241],[34,141,233,343,456]))),
 XG:     ignition(318,809,2.8,.41,.16,.58,61,.57,{pickup:[1.02,.94,1],settleMs:104,releaseGain:1.55},
  start(435,81,71,340,1620,32,electric(25,47,.79,[45,164,272],[52,158,269,369]))),
 XR:     ignition(284,0,1.8,.49,.32,.76,78,.91,{pickup:[1.21,.81,1.06,.94]},
  start(326,81,74,426,1120)),
 SEROW:  ignition(367,729,2.92,.46,.18,.58,72,.79,{pickup:[.84,.96,1.06],settleMs:117,bounce:.86,parkGapMs:226},
  start(498,92,74,399,1330,34,electric(21,57,.81,[46,132,278],[40,123,272,371,441]))),
 VR:     ignition(410,1210,5.7,.43,.12,.48,60,.56,{
  pickup:[.74,.92,.86,1.04,.97,1.02],settleMs:89,releaseGain:.84,
  parkBeatMs:142,parkGapMs:128,parkBright:.8,cutSpark:true
 },start(504,110,110,545,1480,42,electric(19,37.6,1,[55,149,243,337],[55,149,243,337,431]))),
 YZ125:  ignition(208,0,1.7,.24,.48,.65,38,.62,{pickup:[1.16,.71,1.13,.82,1.04]},
  start(235,34,42,290,828)),
 '390':  ignition(319,832,3.5,.46,.15,.63,68,.93,{pickup:[1,.92,1],settleMs:91},
  start(431,74,79,319,1110,27,electric(17,43,.78,[42,146,230,273],[34,133,211,310,369]))),
 DT125:  ignition(265,0,1.9,.32,.26,.63,45,.65,{pickup:[1.06,.71,1.11,.83,1.02],settleMs:115},
  start(320,58,71,530,1370)),
 XR650L: ignition(365,683,3.77,.56,.21,.78,86,.97,{pickup:[1.12,.84,1.04],settleMs:149,bounce:.78,parkGapMs:154},
  start(554,94,88,554,2180,39,electric(24,72,.9,[63,181,310],[47,156,273,392,485]))),
 TE300:  ignition(223,tbiMesh,3.02,.31,.27,.6,47,.55,{pickup:[1.06,.94,1.02],settleMs:95,releaseGain:.82,cutSpark:true,parkGapMs:48,parkBright:.16},
  start(267,43,54,398,1740,19,electric(12,31,.84,[28,83,164],[26,77,166,224]))),
 RALLY:  ignition(354,781,4.3,.54,.16,.64,61,.72,{pickup:[1.12,.9,1.035],settleMs:118,releaseGain:1.08,cutSpark:true,parkGapMs:87,parkBright:.09},
  start(650,51,44,338,1150,37,electric(22,56,.82,[52,169,283],[54,157,240,330,438,542,601]))),
 SE300:  ignition(291,874,3.8,.33,.32,.62,51,.51,{pickup:[1.14,.78,1.09,.91,1.04,.8,.94],settleMs:141,releaseGain:.94,cutSpark:true,parkGapMs:57,parkBright:.21},
  start(329,33,36,384,1270,28,electric(12,43,.71,[37,108,182,243],[36,103,190,278]))),
 EC300:  ignition(243,tbiMesh,3.25,.29,.38,.61,49,.53,{pickup:[1.12,.91,1.05,.96]},
  start(346,43,49,338,1040,20,electric(13,36,.73,[41,109,198],[42,136,218,302])))
};
// 操作件和引擎分開調校。以下是音色與手腳動作的遊戲參數，非原廠聲學規格。
// 按鈕外殼共振 Hz、觸點相對響度、接火後放開延時 ms、放開的相對響度。
function button(hz,level,upMs,release){return {hz,level,upMs,release,prepareMs:120}}
// 踏桿金屬共振 Hz、踏力、空行程比例、回位耗時 ms、止擋響度。
function pedal(hz,level,free,returnMs,stop,prepareMs){return {hz,level,free,returnMs,stop,prepareMs}}
const enduroButton=button(1830,.205,51,.52); // A46011074000
const controls={
 CRF:button(1540,.218,71,.55), YZ:button(2020,.184,44,.48), EXC:enduroButton,
 'DR-Z':button(1320,.252,86,.61), KLX:button(1600,.209,62,.58), GS:button(1190,.179,60,.46),
 '150':button(1720,.217,75,.59), XG:button(1480,.207,66,.54),
 XR:pedal(690,.32,.19,128,.78,460), SEROW:button(1460,.215,74,.56),
 VR:button(1410,.239,87,.64), YZ125:pedal(1140,.243,.093,84,.69,320),
 '390':button(1650,.21,64,.55), DT125:pedal(875,.26,.145,110,.58,380),
 XR650L:button(1280,.249,92,.6), TE300:enduroButton,
 RALLY:button(1590,.226,67,.56), SE300:button(1950,.194,53,.51), EC300:enduroButton
};
for(const code in voices)voices[code].ignition={...starts[code],transition:transitions[code],control:controls[code]};
voices.XLR={...voices.XR};voices.CT={...voices[150]};
return {voices};
}
const {voices} = createVoices();

// 只供規格頁連到發動片段，不送進音訊處理器。
const startReferences={
 CRF:['6EBpnmnrMck&t=17s','冷車發動'],
 YZ:['ITI9PBzvE0I&t=3s','2024 週年版發動'],
 EXC:['QjPc8TSSojo&t=64s','2024 電發'],
 'DR-Z':['bLy2P6uyEz0&t=125s','DR-Z400 冷車'],
 KLX:['2RgODx0SomA&t=3s','電門與電發'],
 GS:['j1-a2BNvpaA&t=22s','原廠管冷車'],
 '150':['-IfO_l-UpLs&t=35s','標示原廠電發'],
 XG:['0jpRKInHFGA&t=76s','2018 電發'],
 XR:['BoiaCetJr9s&t=13s','腳發示範'],
 SEROW:['l-KoNJkrpRw&t=4s','2018 電發'],
 YZ125:['9IH1dIyrjKE','2024 腳發'],
 '390':['GGzH18xlSH4&t=11s','同代冷車'],
 DT125:['_Lt2Kik9m9o&t=8s','腳發示範'],
 XR650L:['meRQsHDZ31g&t=6s','2025 冷車'],
 EC300:['87KNPDOrj4M&t=14s','2024 電發'],
 TE300:['A0O_xj2irNo','2024 Pro 冷車'],
 RALLY:['S3LGkfEnoKs&t=167s','早期 Replica 發動'],
 SE300:['u7bsAUsmWgw&t=143s','2022 SE 發動']
};

startReferences.XLR=startReferences.XR;startReferences.CT=startReferences[150];
