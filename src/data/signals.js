// y、stroke 是車模高度與橫向行程（mm），tilt 為翹板角度（rad）。音色為合成估值。
const signalSpecs={
 'CRF':{
  market:'Honda CRF300L／英規標準版',layout:'low',y:-18,stroke:8,sound:'honda',
  operation:'左把手最下層是方向燈，灰色喇叭在上方。左右撥動，向內按壓取消。',
  basis:'歐規手冊與影片的上下順序一致。2024 英規線束表列 38301-KYJ-641，其他市場的 LED 版本另有料號。',
  refs:[["Honda 第 44 頁","https://2rom-prd-data.hondamotopub.com/om/HMEE/CRF300L/2021/Final_32K1TB000_eng_BOOK.pdf#page=48"],["英規線束","https://www.bike-parts-honda.com/honda-motorcycle/300-MOTO/CRF/2024/CRF300LAP/Frame/WIRE-HARNESS/105833/F38/2/52064"]],
  videos:[["把手開關與儀表 0:36","https://www.youtube.com/watch?v=FSLlTiYjOVc&t=36s"],["改裝前後接線測試 6:20","https://www.youtube.com/watch?v=DgWw24xx3Bw&t=380s"]]
 },
 'EXC':{
  market:'KTM 300 EXC／2024 EU 道路套件',layout:'kit',y:-19,tilt:.19,sound:'enduro',latched:true,
  operation:'左把手的喇叭下方另裝方向燈座。按下翹板左側或右側選邊，遊戲以撥回中央取消。',
  basis:'零件冊列 78111029000 開關及 76511030000 閃光器。手冊僅說明左右位置，保留側位與回中動作為推估。',
  refs:[["KTM §6.6","https://www.ktmshop.se/bike-manuals/24_3214838_en_OM.pdf#page=19"],["道路套件","https://www.ktmshop.se/bike-manuals/F7403X7_EN.pdf#page=32"],["線束圖","https://www.ktmshop.se/bike-manuals/F7403X7_EN.pdf#page=23"],["開關外觀","https://www.ebay.fr/p/22051230241"]],
  videos:[["EXC 加裝位置 4:46","https://www.youtube.com/watch?v=pxPOnSmvMZE&t=286s"],["TPI 道路套件","https://www.youtube.com/watch?v=8qvhLamOvLs"]]
 },
 'DR-Z':{
  market:'Suzuki DR-Z400S／2024 美規',layout:'standard',y:-2,stroke:9,sound:'suzuki',
  operation:'左把手遠近燈下方為橫撥鍵，下方是喇叭。選邊後按入取消。',
  basis:'早期 S／SM 共用手冊左把手圖第 4、5 項。2024 S 方向燈圖第 23 項為 38610-03F01。',
  refs:[["Suzuki 第 28 頁","https://suzuki.pl/old-pdf/moto/instrukcje/k6/dr-z400s-sm-e%20k6.pdf#page=28"],["2024 方向燈","https://www.oemmotorparts.com/en/model/suzuki/dr-z400s-e03-e28-m4/2024/drawing/turnsignal-lamp"]],
  videos:[["DR-Z 閃光器更換","https://www.youtube.com/watch?v=ZBQtO46jIvg"]]
 },
 'KLX':{
  market:'Kawasaki KLX230／2020 日規',layout:'standard',y:-3,stroke:8,sound:'kawasaki',blink:{period:.61,lit:.40},
  operation:'左側黑色撥桿在遠近燈與喇叭之間。撥向行進方向，按進去取消。',
  basis:'KLX230 手冊標示 A／B／C。新版快速指南可核對排列，教學畫面亮燈間距約 0.61 秒，作為跨年式參考。2020 美規電裝圖列 27002-0031，日規料號待確認。',
  refs:[["KLX230 手冊","https://www.notice-facile.com/en/manual/3047264/kawasaki%2Bklx-r-230"],["美規電裝圖","https://www.kawasaki.com/en-us/owner-center/parts/244000/2020/KLX230BLF"]],
  videos:[["Kawasaki 左把手教學 1:48","https://www.youtube.com/watch?v=ZLjmHbHmXKQ&t=108s"],["KLX230 前燈改裝","https://www.youtube.com/watch?v=f0wON1327PU"]]
 },
 'GS':{
  market:'BMW R 1250 GS／2019',layout:'comfort',y:-4,stroke:7,sound:'bmw',
  operation:'左多功能滾輪旁，MENU 下方的雙箭頭撥鍵可按入取消。短撥後可自動取消，按住較久則依里程解除。',
  basis:'低於 30 km/h 行駛 50 m，高於 100 km/h 閃五次。中速依里程或加速取消。長按門檻和中速曲線為遊戲估值，僅合成操作聲。',
  refs:[["BMW 2019 德文版","https://www.bmw-motorrad-portal.de/speicher/Bedienungsanleitung_Manual_R1250GS_03_2019.pdf#page=77"],["BMW 英文版","https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=79"]],
  videos:[["GS 雙箭頭與 OFF 8:22","https://www.youtube.com/watch?v=IyDBPhi7x1o&t=502s"],["GS 操作指南","https://www.youtube.com/watch?v=Gh5AC9BqEgk"]]
 },
 '150':{
  market:'Honda CRF150L／印尼版',layout:'low',y:-17,stroke:8,sound:'honda',
  operation:'左側由上至下為遠近燈、喇叭和方向燈。左右撥動，按下開關取消。',
  basis:'印尼手冊「Tombol & Sakelar」標明按壓熄燈。2022 零件表列 Mitsuba 38301-KPH-881。',
  refs:[["Honda 第 22 頁","https://2rom-prd-data.hondamotopub.com/om/AHJ/CRF150L/2017/BPP_CRF150L%20WEB.pdf#page=27"],["線束 F-38","https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF150L/2022/CRF150L_13K84H01_0.pdf#page=80"]],
  videos:[["印尼 CRF150L 燈組 1:30","https://www.youtube.com/watch?v=fOZdeagN3tQ&t=90s"]]
 },
 'XG':{
  market:'Yamaha XG250 Tricker／2018 日規',layout:'standard',y:-2,stroke:8,sound:'yamaha',
  operation:'左把手第 2 鍵位於遠近燈與喇叭之間。向行進方向滑動，按入取消，沒有自動關閉。',
  basis:'B8C1 手冊第 3-4 頁。DG32J 適配目錄列 4GY-83350-01，僅用作同系列電裝參考。',
  refs:[["Yamaha B8C1","https://www2.yamaha-motor.co.jp/Manual/pdf/mc/2018B8C1.pdf#page=17"],["DG32J 適配表","https://www.webike.net/md/844/kt/2594/tab/parts/br/3274/"]],
  videos:[["Tricker 實車環繞","https://www.youtube.com/watch?v=lGITCEs0FLw"]]
 },
 'SEROW':{
  market:'Yamaha Serow 250／2018 日規',layout:'hazard',y:-3,stroke:8,sound:'yamaha',
  operation:'左把手另有警示燈鍵，方向燈為圖中第 3 鍵，位於喇叭上方。滑動選邊，按入取消。',
  basis:'B7C1 手冊第 3-5、3-6 頁。DG31J 適配表亦列 4GY-83350-01。警示燈鍵只顯示外觀。',
  refs:[["Yamaha B7C1","https://www2.yamaha-motor.co.jp/Manual/pdf/mc/2018B7C1.pdf#page=18"],["DG31J 適配表","https://www.webike.net/md/949/kt/3796/tab/parts/bm/9646/br/3274/"]],
  videos:[["Yamaha 租車教學 0:47","https://www.youtube.com/watch?v=1jIAF2hCg0k&t=47s"],["Serow 改裝紀錄","https://www.youtube.com/watch?v=FEtuGeMphUA"]]
 },
 'VR':{
  market:'Hartford VR150H／台規高版',layout:'standard',y:-1,stroke:9,sound:'classic',
  operation:'左手方向燈在遠近燈下方、喇叭上方。遊戲使用左右撥動、按入取消。',
  basis:'原廠 C3 圖列左開關 0130304000。2002 年高版圖文可核對排列，取消方式、原廠閃光聲仍待實車驗證。',
  refs:[["Hartford C3","https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858757f9"],["VR150H 車主近照","https://forum.jorsindo.com/thread-2486685-1-1.html"]],
  videos:[["台灣 VR150 林道 1:00","https://www.youtube.com/watch?v=1Fj-TWhNt9Y&t=60s"]]
 },
 '390':{
  market:'KTM 390 Adventure SW／2024 美規',layout:'menu',y:-4,stroke:7,sound:'ktm',
  operation:'左側選單鍵下方為方向燈。左右撥後開關會自己回中，方向燈持續閃，向殼內按才會停止。',
  basis:'手冊 §6.4.4 區分撥桿回中與取消。F5303X9 電裝圖第 24 項是 90511030000。',
  refs:[["390 操作手冊","https://www.notice-facile.com/en/manual/3003577/ktm%2B390-adventure-2024"],["KTM 電裝圖","https://mobil.ktmshop.se/bike-manuals/F5303X9_EN.pdf#page=25"]],
  videos:[["390 開關與儀表 0:07","https://www.youtube.com/watch?v=D41WXdtSEp8&t=7s"]]
 },
 'DT125':{
  market:'Yamaha DT125／國際氣冷雙鼓煞版',layout:'classic',y:-2,stroke:9,sound:'classic',latched:true,
  operation:'左側組合開關控制左右方向燈。遊戲採三段定位，將撥桿撥回中央取消。',
  basis:'DT125／175 合冊可查左開關組與 3BK-83350-00 閃光器。開關內的定位機構待確認，不套用水冷 DT125R 的規格。',
  refs:[["左開關圖","https://bikes4ngo.com/wp-content/uploads/2019/06/DT125-175-PARTS-CATALOGUE.pdf#page=51"],["電裝圖 37","https://bikes4ngo.com/wp-content/uploads/2019/06/DT125-175-PARTS-CATALOGUE.pdf#page=53"]],
  videos:[["DT125 方向燈接線 0:46","https://www.youtube.com/watch?v=7ahfUq5fTRU&t=46s"],["燈具電路","https://www.youtube.com/watch?v=UEcfRVLRDk8"]]
 },
 'XR650L':{
  market:'Honda XR650L／2025 美規',layout:'classic',y:-2,stroke:9,sound:'classic',
  operation:'左把手有 L／R 字樣的淺色撥桿在喇叭上方。左右撥動後，向內按壓取消。',
  basis:'2025 手冊確認按壓取消，線束表列 Mitsuba 38301-GN3-672。按鍵顏色與字樣依車主影片，拍攝車年未明。',
  refs:[["Honda 美規手冊","https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amgw2525omen.pdf#page=24"],["線束第 7 項","https://www.partzilla.com/catalog/honda/motorcycle/2025/xr650l2-ac-xr650l/wire-harness"]],
  videos:[["XR650L 左開關維修 0:40","https://www.youtube.com/watch?v=6Kk2LPTozeU&t=40s"]]
 },
 'EC300':{
  market:'GASGAS EC 300／2025 EU 道路套件',layout:'kit',y:-19,tilt:.19,sound:'enduro',latched:true,
  operation:'左把手下緣的獨立方向燈座。按下翹板左側或右側選邊，遊戲以撥回中央取消。',
  basis:'歐規手冊 §6.7 和套件表確認 78111029000，與 EXC 共用。裝設高度、回中方式及聲音依共用套件推估。',
  refs:[["GASGAS 2025 §6.7","https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual"],["EC 300 EU 套件","https://www.mpemotorcycles.com/partFinder/fiche/gasgas/2025/ec-300-eu/accessory-pack"],["開關外觀","https://www.ebay.fr/p/22051230241"]],
  videos:[["GASGAS 組裝示範 0:41","https://www.youtube.com/watch?v=-wD6qxOdi_Y&t=41s"],["同件號 EXC 安裝參照 4:46","https://www.youtube.com/watch?v=pxPOnSmvMZE&t=286s"]]
 },
 'TE300':{
  market:'TE 300 歐規道路套件',layout:'kit',y:-19,tilt:0.183,sound:'enduro',latched:true,
  operation:'左把手撥向轉彎側，回中央取消。',
  basis:'參考同系左手道路開關。位置細節、行程與聲響為遊戲估值。',
  refs:[["規格與手冊","https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html"],["跨年式齒比","https://www.cyclenews.com/2025/08/article/2026-husqvarna-te-150-te-250-te-300-fe-450-specs/"]],videos:[["試騎介紹","https://www.youtube.com/watch?v=kjtA8Gfo7gQ"],["車款對照","https://www.youtube.com/watch?v=dA6jYvKE0BY"]]
 },
 'RALLY':{
  market:'450 Rally Replica 道路配備',layout:'kit',y:-21,tilt:0.16,sound:'rally',latched:true,
  operation:'左把手撥向轉彎側，回中央取消。',
  basis:'依手冊 §6 左把方向開關與喇叭按鈕。保留選邊、回中定位聲，未確認可聽到繼電器聲。',
  refs:[["規格與手冊","https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual"],["原廠技術介紹","https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050"]],videos:[["原廠展示","https://www.youtube.com/watch?v=NJ6kTrETftI"],["車款對照","https://www.youtube.com/watch?v=xuVc8rtf-xI"]]
 },
 'SE300':{
  market:'300 SE Factory 道路套件',layout:'kit',y:-17,tilt:0.192,sound:'sherco',latched:true,
  operation:'左把手撥向轉彎側，回中央取消。',
  basis:'2025 電系圖列左把開關組，手冊列 R10W 方向燈。撥鍵定位與低音量閃爍提示為模擬。',
  refs:[["規格與手冊","https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86"],["試騎報導","https://www.dirtrider.com/tests/sherco-300-se-factory-first-ride-review/"]],videos:[["林道試騎","https://www.youtube.com/watch?v=85sJ_HMu4ZE"],["車款對照","https://www.youtube.com/watch?v=ZBRkRguAWNQ"]]
 }
};

// Reuse baseline component settings. Travel and chassis dimensions come from the individual calibrations.
signalSpecs.XLR={...signalSpecs.SEROW};
signalSpecs.CT={...signalSpecs[150]};
