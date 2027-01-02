// 依車型代碼對應前叉結構與查核來源。前後行程（mm）統一讀取 bikes.js 的 fTravel、rTravel。
// tube 為內管或 Telelever 導管直徑（mm），tubeEstimated 表示由油封內徑推定。
const suspensionSpecs={
 'CRF':{
  kind:'usd',tube:43,front:'Showa 倒立式前叉',rear:'Showa Pro-Link 連桿單槍',
  frontBasis:'英規型錄',rearBasis:'英規型錄',
  note:'英國 2021 年型錄同列前後 260 mm。此處採標準版，沒有套用低座高版本的短行程。',
  refs:[
   ['Honda UK 型錄第 8 頁','https://www.honda.co.uk/content/dam/local/uk/brochures/motorcycles/21YMBrochures/21YMHUKMCAdventureLR1.pdf#page=8'],
   ['Honda UK 規格','https://www.honda.co.uk/motorcycles/range/adventure/crf300l/specifications.html']
  ]
 },
 'YZ':{
  kind:'usd',tube:48,front:'KYB SSS 倒立式彈簧前叉',rear:'KYB 連桿單槍',
  frontBasis:'歐規型錄',rearBasis:'歐規型錄',
  note:'前叉可調壓縮與回彈阻尼，後避震可調預載、高低速壓縮及回彈。行程採歐規公制表，避免由美規英吋再換算。',
  refs:[
   ['Yamaha 歐規表','https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ250F/Factsheets/2024-YZ250F_en.pdf#page=4'],
   ['Yamaha 美國','https://www.yamahamotorsports.com/models/24-yz250f/specs'],
   ['Dirt Rider 規格','https://www.dirtrider.com/dirt-bikes/yamaha-yz250f-technical-information/']
  ]
 },
 'EXC':{
  kind:'usd',tube:48,front:'WP XACT 閉筒倒立式前叉',rear:'WP XPLOR PDS 直連單槍',
  frontBasis:'原廠規格',rearBasis:'原廠規格',
  note:'2024 標準版前叉採閉筒彈簧結構。PDS 下座直連搖臂，與 EC 300 的下置連桿不同。',
  refs:[
   ['KTM 300 EXC 規格','https://www.ktm.com/es-mx/models/enduro/2-tiempos/2024-ktm-300-exc/especificaciones-tecnicas.html'],
   ['KTM 2024 技術說明','https://press.ktm.com/news-challenge-accepted-the-2024-ktm-exc-range-is-here-to-redefine-limits?id=179901&l=uk&menueid=5904']
  ]
 },
 'DR-Z':{
  kind:'boot',tube:49,front:'正立式卡匣前叉',rear:'漸進式連桿單槍',
  frontBasis:'英吋換算',rearBasis:'英吋換算',
  note:'美規 S 版前 11.3、後 11.6 吋。前叉帶防塵套，可調預載、壓縮與回彈。後避震另可調壓縮與預載。',
  refs:[
   ['Suzuki 美國 S 版','https://suzukicycles.com/DualSport/2024/DR-Z400S']
  ]
 },
 'KLX':{
  kind:'boot',tube:37,front:'正立式伸縮前叉',rear:'New Uni-Trak 連桿單槍',
  frontBasis:'日規發表資料',rearBasis:'日規發表資料',
  note:'日規標準版列 220／223 mm。美規同年 ABS 版列 8.7／8.8 吋，可交叉比對。低座高 S 版另有不同規格。',
  refs:[
   ['日本發表規格','https://www.kawasaki1ban.com/news_topics/38717/'],
   ['Kawasaki 美國 ABS 版','https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2020-KLX230-ABS?cm_re=VDP-_-2020-KLX230-ABS%3ASPECS-_-DOWNLOADSPECSHEET#page=1']
  ]
 },
 'GS':{
  kind:'tele',tube:37,front:'Telelever 導管與中央避震器',rear:'Paralever 單搖臂與 WAD 單槍',
  frontBasis:'原廠技術表',rearBasis:'原廠技術表',
  note:'前輪由縱向控制臂和中央彈簧支柱承載，37 mm 是導管直徑。後輪以單搖臂與平行拉桿導向。選配 Dynamic ESA 不列為標配。',
  refs:[
   ['BMW 技術表第 37 頁','https://www.press.bmwgroup.com/belux/article/attachment/T0285066FR/414967#page=37'],
   ['BMW 法文技術表','https://www.press.bmwgroup.com/global/article/attachment/T0284913EN/420782#page=42']
  ]
 },
 '150':{
  kind:'usd',tube:37,front:'倒立式伸縮前叉',rear:'Pro-Link 連桿單槍',
  frontBasis:'原廠前叉行程',rearBasis:'原廠後軸行程',
  note:'印尼型錄明列前叉伸縮 225 mm、後輪軸移動 207 mm。後軸行程和避震器活塞行程是兩種量測。',
  refs:[
   ['Astra Honda 型錄第 2 頁','https://imagewebsite.astra-honda.com/uploads/download/fa-honda-flyer-crf150-a4-bk-01-1-28072025-064859.pdf#page=2']
  ]
 },
 'XG':{
  kind:'plain',tube:35,front:'正立式前叉',rear:'底部連桿式單槍',
  frontBasis:'車系參照',rearBasis:'車系參照',
  note:'2018 年復售資料用於核對車型。前叉直徑、前後行程與底部連桿依 XG250 技報及車系型錄，未核得該年完整行程表。',
  refs:[
   ['2018 日本發表','https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html'],
   ['Yamaha 技報第 38 號','https://global.yamaha-motor.com/jp/design_technology/technical/pdf/chapters/YMC-TR38_Product_11.pdf#page=3'],
   ['Tricker 機構圖','https://global.yamaha-motor.com/jp/stories/history/products/img/mc/AP000014376.pdf#page=2']
  ]
 },
 'XR':{
  kind:'boot',tube:43,front:'正立式混合結構卡匣前叉',rear:'Pro-Link 連桿單槍，附背負式儲油罐',
  frontBasis:'原廠前叉行程',rearBasis:'原廠後軸行程',
  note:'Honda 在 1997 年發表 1998 年式，分列前叉伸縮與後輪軸行程。所查為日規競技車。',
  refs:[
   ['Honda 日本 1998 年式','https://global.honda/jp/news/1997/2970703.html']
  ]
 },
 'SEROW':{
  kind:'boot',tube:35,front:'正立式前叉',rear:'底部連桿式 Monocross 單槍',
  frontBasis:'2018 型錄',rearBasis:'車系參照',
  note:'2018 年型錄可核對前叉行程與後連桿形式。後輪行程參照 Yamaha 車系資料及終版試車，管徑參照 2018 年試車。',
  refs:[
   ['2018 日本型錄','https://www.yamaha-motor.co.jp/mc/lineup/pdf/Catalog_serow_2018.pdf#page=3'],
   ['Yamaha 車系說明','https://global.yamaha-motor.com/jp/news/2005/0317/serow.html'],
   ['Mobile01 試車','https://www.mobile01.com/topicdetail.php?f=661&t=5678875'],
   ['Mr.Bike 終版試車','https://mr-bike.jp/mb/archives/16044']
  ]
 },
 'VR':{
  kind:'boot',tube:37,tubeEstimated:true,front:'正立式前叉，附防塵套',rear:'紅色單槍與多連桿',
  frontBasis:'遊戲估值',rearBasis:'遊戲估值',
  note:'C8 列護套夾環，C10 列高版 21 吋前輪，C22 列紅色後避震 0132201005 與伸縮聯結 0132219000。37 mm 參照市售 VR150 油封內徑，高版管徑與前後行程仍待原廠確認。',
  refs:[
   ['哈特佛 C8 前避震','https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858a85fb'],
   ['C10 前輪','https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858bc16f'],
   ['C22 後避震','https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85937fbe'],
   ['車主資料','https://forum.jorsindo.com/thread-2486685-1-1.html'],
   ['VR150 油封規格','https://www.ruten.com.tw/item/22431222243816/']
  ]
 },
 'YZ125':{
  kind:'usd',tube:48,front:'KYB SSS 倒立式前叉',rear:'KYB 連桿單槍',
  frontBasis:'歐規型錄',rearBasis:'歐規型錄',
  note:'前後均為可調式 KYB。歐規表前 300、後 315 mm，與同年的四行程 YZ250F 行程不同。',
  refs:[
   ['Yamaha 歐規表','https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ125LC/Factsheets/2024-YZ125LC_en-GB.pdf#page=4'],
   ['Yamaha 美國規格','https://yamahamotorsports.com/models/24-yz125/specs'],
   ['Yamaha 前叉說明','https://www.yamahamotorsports.com/models/24-yz125/features']
  ]
 },
 '390':{
  kind:'usd',tube:43,front:'WP APEX 倒立式前叉',rear:'WP APEX 直連單槍',
  frontBasis:'原廠規格',rearBasis:'原廠規格',
  note:'行程與避震型號依 2024 美規鋼絲輪版。下座直連搖臂的安裝方式參照同代 373 cc 車型。',
  refs:[
   ['KTM 美國 SW 規格','https://www.ktm.com/en-us/models/1001532742/2024-ktm-390-adventuresw/technical-specifications.html'],
   ['KTM 搖臂說明','https://www.ktm.com/en-sg/models/adventure/ktm-390-adventure2022.html']
  ]
 },
 'DT125':{
  kind:'boot',tube:35,tubeEstimated:true,front:'正立式伸縮前叉',rear:'Monocross 斜置直連單槍',
  frontBasis:'手冊參照',rearBasis:'手冊參照',
  note:'行程採 DT125／175 手冊的 123 cc 雙鼓煞 DT125 欄。零件圖 22 列油封 1T3-23145-00，依油封內徑推定管徑 35 mm。年式未指定，後避震斜置直連搖臂。',
  refs:[
   ['Yamaha 結構說明','https://global.yamaha-motor.com/business/omdo/products/dt/feature.html'],
   ['DT125／175 手冊轉載','https://www.studocu.com/row/document/al-yamamah-university/engineering-drawing/yamaha-dt-125-175cc-service-manual-1994-edition/166673803?origin=related-document'],
   ['手冊另一份轉載','https://www.scribd.com/document/365102819/DT-125-175-pdf'],
   ['DT125／175 前叉零件圖','https://bikes4ngo.com/wp-content/uploads/2019/06/DT125-175-PARTS-CATALOGUE.pdf#page=34'],
   ['Ariete 油封對照表','https://irp.cdn-website.com/0c229f2a/files/uploaded/Catalogo_ARI_2018_Ariete.pdf#page=167']
  ]
 },
 'XR650L':{
  kind:'boot',tube:43,front:'Showa 正立式卡匣前叉',rear:'Showa Pro-Link 連桿單槍',
  frontBasis:'英吋換算',rearBasis:'英吋換算',
  note:'美規 2025 年式前 11.6、後 11.0 吋。換算後取整毫米，與 XR400R 的前後行程分開使用。',
  refs:[
   ['Honda 美國 XR650L','https://powersports.honda.com/motorcycle/dual-sport/xr650l/2025/xr650l']
  ]
 },
 'EC300':{
  kind:'usd',tube:48,front:'WP XPLOR 開筒倒立式前叉',rear:'WP XACT 連桿單槍',
  frontBasis:'原廠規格',rearBasis:'原廠規格',
  note:'前叉採開筒結構，後避震經連桿連接搖臂。前後行程都是 300 mm。',
  refs:[
   ['GASGAS 標準版','https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html']
  ]
 },
 'TE300':{
  kind:'usd',tube:48,front:'WP XACT 封閉式卡匣前叉',rear:'WP XACT 連桿單槍',
  frontBasis:'原廠規格',rearBasis:'原廠規格',
  note:'後輪採下置連桿，與同排氣量 KTM EXC 的直連結構不同。',refs:[["規格與手冊","https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html"],["跨年式齒比","https://www.cyclenews.com/2025/08/article/2026-husqvarna-te-150-te-250-te-300-fe-450-specs/"]]
 },
 'RALLY':{
  kind:'usd',tube:48,front:'WP XACT PRO 7548 Cone Valve 前叉',rear:'WP XACT PRO 7750 拉力單槍',
  frontBasis:'原廠規格',rearBasis:'原廠規格',
  note:'長軸距與較硬的彈簧支撐三油箱拉力車，後輪行程短於前叉。',refs:[["規格與手冊","https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual"],["原廠技術介紹","https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050"]]
 },
 'SE300':{
  kind:'usd',tube:48,front:'KYB 封閉式卡匣倒叉',rear:'KYB 外掛氣瓶連桿單槍',
  frontBasis:'原廠規格',rearBasis:'原廠規格',
  note:'採 Factory 封閉式前叉，Racing 版則為開筒設定。',refs:[["規格與手冊","https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86"],["試騎報導","https://www.dirtrider.com/tests/sherco-300-se-factory-first-ride-review/"]]
 }
};

// Reuse baseline component settings. Travel and chassis dimensions come from the individual calibrations.
suspensionSpecs.XLR={...suspensionSpecs.SEROW,kind:'boot',tube:41,rear:'Pro-Link 連桿單槍'};
suspensionSpecs.CT={...suspensionSpecs[150],kind:'boot',tube:27,front:'正立式伸縮前叉',rear:'雙槍後避震'};
