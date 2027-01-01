// 型式只決定光色，額定功率不直接換算成路面照度。原廠喇叭料號與音色證據分開記錄。
const equipment={
 'CRF':{
  type:'bulb',light:'2023 零件圖列 H4 60/55 W。同代美規煞車燈與尾燈為 21/5 W。',
  horn:'38110-KPP-T01，聲音參照同料號 Rally。',
  ref:'https://www.bike-parts-honda.com/honda-motorcycle/300-MOTO/CRF/2023/CRF300LAP/Frame/HEADLIGHT/105834/F1/2/45793'
 },
 'YZ':{
  type:'aux',light:'MX 競賽配置。夜騎時使用遊戲加裝的 LED 輔助燈，無道路尾燈。',
  horn:'競賽版未確認原廠道路喇叭。',
  ref:'https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024BMF3.pdf#page=155'
 },
 'EXC':{
  type:'led',light:'2024 EXC 採 LED 頭燈。方向燈與牌照照明依歐規道路版配置。',
  horn:'歐規線束列 79711060033，與 EC 300 共用總成。',
  ref:'https://press.ktm.com/news-challenge-accepted-the-2024-ktm-exc-range-is-ktm-sportmotorcycle?id=179562&imageid=679674&l=international&menueid=3050'
 },
 'DR-Z':{
  type:'bulb',light:'S 版維修手冊列頭燈 60/55 W，煞車燈與尾燈 21/5 W。',
  horn:'美規 S 版線束列 38500-29F01-000。',
  ref:'https://www.moto4.ru/downloads/Suzuki_drz-400s_service_manual_eng.pdf#page=25'
 },
 'KLX':{
  type:'bulb',light:'日規車主與同年美規零件圖均指向 H4 60/55 W。',
  horn:'日規 27003-0155，影片另有輔助燈連動。',
  ref:'https://www.kawasaki.com/fr-fr/OwnerCenter/DownloadDiagramPdf/243996?modelcode=klx230blf&modelyear=2020#page=2'
 },
 'GS':{
  type:'led',light:'2019 GS 採 LED 頭燈與尾燈。手冊另列 RY10W 方向燈，LED 方向燈依配備而異。',
  horn:'K50 零件圖列 61 33 8 414 385。',
  ref:'https://www.bmw-motorrad-portal.de/speicher/Bedienungsanleitung_Manual_R1250GS_03_2019.pdf#page=247'
 },
 '150':{
  type:'bulb',light:'印尼版頭燈 35/35 W、煞車燈與尾燈 21/5 W、前方向燈每顆 10 W。',
  horn:'印尼版 38110-MBV-712，錄音參照維修後試按。',
  ref:'https://2rom-prd-data.hondamotopub.com/om/AHJ/CRF150L/2017/BPP_CRF150L%20WEB.pdf#page=110'
 },
 'XG':{
  type:'bulb',light:'車系手冊列頭燈 60/55 W、煞車燈與尾燈 21/5 W。閃光器每分鐘 75–95 次。',
  horn:'車系手冊列平面型。B8C-83371-00 為適用件參照。',
  ref:'https://en.enduro.team/images/7/7d/Yamaha_XG250_SM.pdf#page=28'
 },
 'XR':{
  type:'bulb',light:'參照 1998 美規 35 W 頭燈與 21/5 W 尾燈。日規競賽版的瓦數及煞車開關未核實，遊戲保留煞車提示。',
  horn:'日規競賽版未確認原廠道路喇叭。',
  ref:'https://www.revzilla.com/oem/honda/1998-honda-xr400r/headlight?submodel=xr400ra'
 },
 'SEROW':{
  type:'bulb',light:'2018 型錄列鹵素頭燈 60/55 W。改款後尾燈採 LED。',
  horn:'B7C-83371-00 為車系參照，影片喇叭曾調整。',
  ref:'https://www.yamaha-motor.co.jp/mc/lineup/pdf/Catalog_touringserow_2018.pdf#page=2'
 },
 'VR':{
  type:'bulb',light:'高版 C1 第 7 項列頭燈 12 V 35/35 W。C25 未列尾燈功率。',
  horn:'台規 C6 列 0130601000（HYF-366B-12V）。',
  ref:'https://www.hartfordbuy.com.tw/en-US/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-876faec7'
 },
 'YZ125':{
  type:'aux',light:'MX 競賽配置。夜騎時使用遊戲加裝的 LED 輔助燈，無道路尾燈。',
  horn:'競賽版未確認原廠道路喇叭。',
  ref:'https://tr-yamaha-motor.com/user_manual/2024/YZ125LC-KULLANICI-EL-KITABI-%282024%29.pdf#page=31'
 },
 '390':{
  type:'led',light:'2024 手冊列 LED 頭燈、尾燈和牌照燈，方向燈為 RY10W。',
  horn:'95811060000 參照美規線束，聲音參照 Adventure 車系。',
  ref:'https://www.notice-facile.com/en/manual/3003577/ktm%2B390-adventure-2024'
 },
 'DT125':{
  type:'bulb',light:'氣冷版舊手冊列 6 V、頭燈 35/35 W、煞車燈與尾燈 17/5.3 W，每分鐘閃爍 75–95 次。',
  horn:'舊手冊列 NIKKO MF-6。未證實與後期 3TT9 的 18G-83371-10 相同。',
  ref:'https://www.scribd.com/document/423007930/DT-125-175-pdf'
 },
 'XR650L':{
  type:'bulb',light:'同代美規手冊列頭燈 60/55 W、煞車燈與尾燈 27/8 W、後方向燈每顆 23 W。',
  horn:'美規適用料號 38110-KL3-673。',
  ref:'https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=105'
 },
 'EC300':{
  type:'led',light:'2025 原廠介紹列 LED 頭燈，方向燈採歐規道路配置。',
  horn:'歐規線束列 79711060033，與 300 EXC 共用總成。',
  ref:'https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual'
 },
 'TE300':{
  type:'led',light:'TE 300 LED 頭燈，搭配歐規道路方向燈。',
  hornRef:'https://parts.mpemotorcycles.com/partFinder/fiche/husqvarna/2025/te-300-eu/wiring-harness',
  horn:'TE 300 EU 電系圖列 79711060033 喇叭總成。',ref:'https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html'
 },
 'RALLY':{
  type:'led',light:'固定式拉力頭罩、LED 燈組與手冊所示的方向燈。',
  hornRef:'https://www.ktmshop.se/bike-manuals/F9399Y8_EN.pdf#page=24',
  horn:'Rally Replica 電系圖列 50311060100 L.E.B. 直流喇叭。',ref:'https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050'
 },
 'SE300':{
  type:'led',light:'Factory 手冊列 LED 頭尾燈與 R10W 方向燈。',
  hornRef:'https://schwabe-motorsport.com/files/Spare-parts_END_250-300_SE_FACTORY_2025.pdf#page=17',
  horn:'SE Factory 電系圖列 10301 喇叭。',ref:'https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86'
 }
};
// 兩款 MX 的輔助燈為遊戲配備。
const ledBeam={lens:0xf2faff,main:0xeef6ff,fill:0xe0eeff},
 bulbBeam={lens:0xfff4d6,main:0xffe4b0,fill:0xffcf91};
function beamFor(code){
 const {type}=equipment[code];
 return type==='led'||type==='aux'?ledBeam:bulbBeam
}

equipment.XLR={type:'bulb',light:'方形頭燈，前後方向燈。',horn:'共用 CRF300L 模擬音。',ref:'https://global.honda/jp/news/1993/2931122.html'};
equipment.CT={type:'led',light:'圓形 LED 頭燈。',horn:'共用 CRF150L 模擬音。',ref:'https://www.honda.co.jp/CT125/cq_img/25_CT125_catalog.pdf#page=5'};
