// 曲線與道路模擬共用 engineNm。兩條線分別以自己的峰值為 100%。
function engineChart(spec){
 const from=spec.idle,to=spec.rev;
 const x=r=>44+397*(r-from)/(to-from),y=n=>112-95*n;
 const path=(f,color)=>'<path d="'+Array.from({length:221},(_,i)=>{
  const r=mix(from,to,i/220);return (i?'L':'M')+x(r).toFixed(2)+' '+y(f(r)).toFixed(2)
 }).join('')+'" fill="none" stroke="'+color+'" stroke-width="2.6"/>';
 const label=(l,t,word,align='middle',c='#adbeb9')=>'<text x="'+l+'" y="'+t+'" fill="'+c+'" text-anchor="'+align+'">'+word+'</text>';
 let ticks='';
 for(let n of [0,.5,1])ticks+='<path stroke="#44605a" d="M44 '+y(n)+'H441"/>'+label(36,y(n)+4,100*n+'%','end');
 for(let r=2000;r<to;r+=2000)if(x(r)>81&&x(r)<402)ticks+=label(x(r),134,(r/1000)+'k');
 const peak=spec.curve.find(v=>v[1]===spec.peakNm)[0],sx=x(spec.shiftAt);
 return '<svg id="dynoGraph" role="img" aria-label="模擬扭力及功率隨轉速的變化，各以自身峰值為百分之百" viewBox="0 0 460 146">'+
 ticks+label(44,134,from)+label(441,134,to)+
 '<path stroke="#bed3cf" stroke-dasharray="3 5" d="M'+sx+' 10V112"/>'+
 path(r=>engineNm(spec,r)/spec.peakNm,'#64e6c7')+
 path(r=>engineNm(spec,r)*r/9550/spec.kw,'#ff9863')+
 '<circle cx="'+x(peak)+'" cy="17" r="4" fill="#64e6c7" stroke="#142221" stroke-width="1.5"/><g id="soundCursor" style="display:none"><path d="M0 11V113" stroke="#fff" stroke-width="1.8"/><path d="M-4 6H4L0 12Z" fill="#fff"/></g></svg>'
}
const trimReferences=[
 ["2023 紅白藍。白色燈眉下方是一道藍線，紅色護罩向後接白側蓋。銀灰色雙樑車架包住水冷單缸，座墊兩側印有 HONDA。",["規格表","https://www.honda.co.uk/motorcycles/range/adventure/crf300l/specifications.html"],["車身照片","https://motocrossactionmag.com/honda-announces-two-beginner-friendly-2023-dual-sport-bikes/"],["實車圖集","https://www.motorbox.com/moto/magazine-moto/moto-novita/honda-crf300l-2023-come-cambia-la-dual-giramondo-info-e-prezzi"],["外觀細節","https://www.webbikeworld.com/2021-honda-crf300-and-crf300l-touch-down-in-europe/"]],
 ["2024 Team Yamaha Blue。前方是藍色號碼板，進氣箱在前、油箱藏在座墊下。寬鋁樑下方可見後傾汽缸，排氣管從汽缸後方繞出。",["後排氣配置","https://yamahamotorsports.com/models/24-yz250f/features"],["車身照片","https://www.off1.jp/_ct/17652334"],["實車圖集","https://www.yamahamotorsportsandmarine.com/Motorcycles-Yamaha-YZ250F-2024-Hutchinson-MN-a3a394bb-96bf-46dd-afd5-b04c0039f78d"]],
 ["2024 300 EXC。橘色燈罩搭楔形頭燈，橘座下露出淺色油箱。深色鋼管車架、二行程膨脹室與直連搖臂的 PDS 後避震都可從側面看見。",["排氣分解圖","https://www.ktmshop.se/bike-manuals/F7403X7_EN.pdf#page=15"],["PDS 懸吊","https://press.ktm.com/news-challenge-accepted-the-2024-ktm-exc-range-is-here-to-redefine-limits?id=179901&l=uk&menueid=5904"],["實車圖集","https://www.ktm.com/fr-tg/models/enduro/2-temps/2024-ktm-300-exc.html"]],
 ["2024 Champion Yellow。黃色方燈罩、深藍長座和斜跨水箱護罩的 DR-Z 字樣。波紋防塵套後方可見深灰色鋼架與銀色水冷引擎。",["原廠介紹","https://suzukicycles.com/DualSport/2024/DR-Z400S"],["車身照片","https://www.motojmf.com/fr/motorcycle/suzuki-dr-z400s-jaune-champion-no-2-2024/"],["實車圖集","https://www.j-jsales.com/Motorcycles-Suzuki-DR-Z400S-2024-Huron-OH-cd41fe7f-53d7-44f5-a327-b02a0054cad2"],["外觀細節","https://www.familypowersports.com/inventory/display/new/2024/SUZUKI/DRZ400S-CHAMPION-YELLOW-NO-2/JS1SK43A7R7100271/"]],
 ["2020 萊姆綠。白色多折面燈罩，綠色側殼上有黑白 KLX 圖案。銀灰周邊車架下露出氣冷汽缸的散熱片，尾管有獨立隔熱罩。",["前叉分解圖","https://www.kawasaki.com/en-us/OwnerCenter/DownloadDiagramPdf/243990?modelcode=klx230blf&modelyear=2020#page=1"],["排氣分解圖","https://www.kawasaki.com/fr-FR/OwnerCenter/DownloadDiagramPdf/243954?modelcode=klx230blf&modelyear=2020#page=2"],["實車圖集","https://choifull.bike/_ct/17726680/p2"],["外觀細節","https://www.revzilla.com/common-tread/2020-kawasaki-klx230-first-ride-motorcycle-review"]],
 ["2019 HP 配色。風鏡下是不對稱燈組，藍白紅油箱下方是左右錯位的水平對臥缸頭。保留前後分座、Telelever 前懸吊與單邊軸傳動，未裝側箱。",["懸吊與車架","https://bmw-moto.lt/media/pages/adventure/r-1250-gs/54264d477d-1715067820/r_1250_gs.pdf#page=1"],["車身照片","https://www.motorcyclespecs.co.za/model/bmw/bmw-r1250gs-hp-19.html"],["實車圖集","https://www.2ri.de/Bikes/BMW/2019/R1250GS-HP"],["外觀細節","https://rizoma.co.jp/collections/r-1250-gs-hp-2019"]],
 ["印尼 Extreme Red。紅白燈眉下方的燈殼收成尖角。窄油箱、黑色搖籃車架、銀色散熱片和深色曲軸箱，搭配金色倒立叉。",["原廠型錄","https://asset.astra-honda.com/uploads/download/honda-crf-150-l-150-2019-01-compressed.pdf#page=1"],["尾管近照","https://www.oto.com/motor-baru/honda/crf-150l/gambar"],["實車圖集","https://hondamotormakassar.com/detail/20318/crf-150l.html"],["外觀細節","https://www.bikes4sale.com/details/honda/crf150l-2023/"]],
 ["2018 日規橘黑。小圓燈、橘色小油箱和帶開孔的白色側蓋。黑色車架貼著氣冷單缸，短座下接上揚尾管，低土除隨前輪升降。",["原廠側視圖","https://global.yamaha-motor.com/jp/design_technology/technical/pdf/chapters/YMC-TR38_Product_11.pdf#page=3"],["2018 年式","https://www.yamaha-motor.co.jp/mc/yamaha-motor-life/2018/08/20180828-001.html"],["實車圖集","https://www.autoby.jp/_ct/17201307"],["外觀細節","https://www.24h.com.vn/xe-may-xe-dap/chien-binh-duong-pho-yamaha-tricker-250-tai-xuat-thach-thuc-dam-me-biker-viet-c748a989020.html"]],
 ["1998 日規 XR400R，Ross White，油箱 9.5 L，最小離地高 310 mm。白色方燈罩、貼有紅黑 XR 圖樣的大油箱、紅色厚座與前叉防塵套。RFVC 汽缸有多層散熱片，兩支排氣前段在右側匯流。",["原廠介紹","https://global.honda/jp/news/1997/2970703.html"],["前叉分解圖","https://www.partzilla.com/catalog/honda/motorcycle/1998/xr400r-a/front-fork"],["實車圖集","https://www.bike-urious.com/100-miles-and-plated-1998-honda-xr400r/"],["外觀細節","https://www.automocionpere.com/vehiculo/honda-moto-xr-400-r"]],
 ["2018 日規白綠。白色面罩包住圓燈，燈前有黑色提把。山羊圖案沿著油箱側面展開，淺灰長座銜接白色尾殼。",["原廠型錄","https://www.yamaha-motor.co.jp/mc/lineup/pdf/Catalog_serow_2018.pdf#page=2"],["車型介紹","https://young-machine.com/2018/07/25/11105/"],["實車圖集","https://www.autoby.jp/_ct/17192093"],["外觀細節","https://ok.goobike.com/catalog/list/detail/index?bike_cd=2&bike_maker_cd=2&bike_model_id=13181&bike_series_cd=131"]],
 ["VR150H 高版，前 21 吋、後 18 吋。紅色雙圓燈罩配黑色小風鏡，紅色油箱和長座下方可見銀色氣冷引擎。白色後側蓋上方有鋼管貨架。",["原廠零件目錄","https://www.hartfordbuy.com.tw/zh-TW/part/part-assy-list?id=13"],["車主照片","https://www.mobile01.com/topicdetail.php?f=655&t=700872"]],
 ["2024 Team Yamaha Blue。藍色前號碼板、細腰座墊和窄鋁架。右側的大型膨脹室接上細尾管，與 YZ250F 的後排氣配置不同。",["排氣分解圖","https://www.yamaha-parts.ca/yamaha-motorcycle/125-MOTO/2024/YZ/YZ125/EXHAUST/2020_81569-81569/11/0/87310"],["原廠型錄","https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ125LC/Factsheets/2024-YZ125LC_en-GB.pdf#page=3"],["實車圖集","https://ubikemotos.cl/motos/6969-yamaha-yz-125-2024"],["外觀細節","https://www.motosthibault.com/fr/motocyclette/yamaha-yz125-bleu-team-yamaha-2024/"]],
 ["2024 390 Adventure SW。風鏡下是中央分隔的直立燈組。黑橘油箱側殼下露出橘色編織鋼管車架和深色水冷引擎，階梯雙座後接扶手與尾架。",["原廠介紹","https://www.ktm.com/en-us/models/adventure/2024-ktm-390-adventuresw.html"],["後叉分解圖","https://www.ktmshop.se/bike-manuals/F5303X6_EN.pdf#page=13"],["實車圖集","https://www.ktm-shop24.de/KTM-390-Adventure-Spoke-W-Orange-2024"],["外觀細節","https://www.bikewale.com/ktm-bikes/390-adventure-2024/images/390-adventure-projector-headlight-513031/"]],
 ["國際版 DT125。藍色油箱、白色土除、長黑座、黑色高繞膨脹管、氣冷散熱鰭和踩發桿。座尾另設管狀貨架。",["國際版","https://global.yamaha-motor.com/business/omdo/products/dt/"],["配備","https://global.yamaha-motor.com/business/omdo/products/dt/feature.html"],["車身照片","https://yamaha-moto.cfaomobility-gambia.com/media/gamme/modeles/files/FP_228_DT125_CFAO_en_BD-1.pdf#page=1"]],
 ["2025 年式 XR650L。白色油箱配黑色 XR 字樣、紅藍斜紋與白色導風罩，座後附工具包。鋼製車架兼作機油儲槽，氣冷 RFVC 缸頭下接雙排氣頭段。",["美規照片","https://powersports.honda.com/api/custom/downloads/specs?category=dual+sport&segment=motorcycle&trim=XR650L2S&year=2025#page=1"],["引擎近照","https://www.dirtrider.com/dirt-bikes/honda-xr650l-technical-information/"]],
 ["2025 標準 EC 300。紅底深色字護罩、紅色止滑座墊、鋁合金副車架。水冷二行程引擎配大容積膨脹室，保留耐力賽 LED 頭燈，另配道路燈組。",["原廠圖集","https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html"],["同代試騎","https://adbmag.com.au/editorial/enduro-test-2024-gasgas-ec-300/"]],
 ["白色護罩、深藍座墊與黃綠切線。39 mm TBI 二行程搭配獨立機油泵與連桿後避震。",["原廠圖集","https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html"],["跨年式規格","https://www.cyclenews.com/2025/08/article/2026-husqvarna-te-150-te-250-te-300-fe-450-specs/"]],
 ["依 2025 Rally Replica 製作。左右兩具前油箱各 9.1 L，後油箱 15.8 L，共 34 L。白色高土除、橘色三角台與白色後油箱。鈦合金排氣管從引擎下方繞向右後側。",["車主手冊","https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual"],["原廠發表","https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050"]],
 ["Factory 藍色護罩配黃綠圖紋。PWK 36 化油器、預混油二行程與高位尾管，後輪行程比前輪多 30 mm。",["車主手冊","https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86"],["試騎報導","https://www.dirtrider.com/tests/sherco-300-se-factory-first-ride-review/"]]
];
const barSources=[
 ["泰規騎乘影片的紅色護弓、黑色有橫桿車把及高拱油管。液晶錶上緣顯示分段轉速，中央為時速、右側是檔位。","https://hondanews.eu/gb/en/motorcycles/media/pressreleases/432385/23ym-honda-crf300l-8","y3g2V9nIJqw"],
 ["採 2024 年式的黑色變徑把和左手控制鍵。保留 MX 號碼板，另加一具小型副錶，方便看轉速與換檔。影片採相近年式。","https://www.motopark.cz/yamaha-yz250f-2024-icon-blue-p698635/","XJ4f9PvILv0"],
 ["林道設定採橘色開放式護弓、左右液壓總泵及黑色把墊，拆除道路用鏡。窄型碼表下方加裝轉速與檔位顯示。","https://www.ktm.com/es-mx/models/enduro/2-tiempos/2024-ktm-300-exc.html","tSjrhNtitXQ"],
 ["銀色橫桿搭方鏡，左側有直列指示燈。暖色液晶主錶顯示時速、計時和單趟里程，轉速與檔位移至下緣。","https://www.team-motorsports.com/Motorcycles-Suzuki-DR-Z400S-2024-De-Pere-WI-4e5819e7-e989-4689-b0ad-b178015dd6be","RoNbaqrS7Gk"],
 ["以初代 KLX230 的寬幅灰底液晶、右側時速與圓鏡為主。下方補上轉速和檔位。影片用於比對林道坐姿。","https://kawasaki.com.my/product/klx/klx-230","JO0pNzWJJ0c"],
 ["固定式 TFT 位在風鏡後方，弧形轉速帶轉折後向右延伸。左握把有多功能滾輪，兩側配黑色護弓與外擴鏡座。","https://www.1000ps.de/motorrad-bilder-detail-bmw-r-1250-gs-adventure-2019-17078","gQty1byVDvU"],
 ["中央琥珀色液晶錶採斜切角，主電門靠右，黑色油管從錶座上方繞過。下方補上轉速與檔位。","https://otomotif.kompas.com/read/2017/11/09/142259915/honda-crf150-standar-sudah-injeksi-dan-upside-down","JLH-TAthI6A"],
 ["圓形指針時速錶偏左，右側是指示燈，配銀色無橫桿車把。轉速及檔位顯示在右方副錶。","https://www.tandem-style.com/bike/4082/","hSoE2O1cXIE"],
 ["日規 NE03 為越野專用車，採腳發、無後牌架。方形指針錶參照其他市場車，右側轉速與檔位由遊戲補上。","https://angliacarauctions.co.uk/auctions/2706-14-Jun-2025/10612~1-2003-honda-xr400r","t1tI8aCBvfg"],
 ["上緣隆起的不對稱錶殼，左側指示燈、右側數位速度錶，銀色把管及圓鏡。下緣顯示轉速和檔位。","https://choifull.bike/_ct/17727734","lH4kypTVDXo"],
 ["參考 2002 VR150H 的雙方形錶盤，左側為雙刻度時速錶，右側為指針轉速錶。遊戲另加數字顯示。影片約 1 分 24 秒可同時看到兩個錶面。","https://forum.jorsindo.com/thread-2486685-1-1.html","Xi6My2mg2zc&t=84s"],
 ["細身變徑把、左側熄火鈕、前煞車總泵與小型把墊。原車沒有道路用儀表，號碼板後另加 MX 副錶。","https://www.mountainviewmotorsports.ca/New-Inventory-2024-Yamaha-Motorcycle-Scooter-YZ125-Team-Yamaha-Blue-Mountainview-Motorsports-14199822","F2l5rw5o7io"],
 ["採第一代 SW 配置，固定於風鏡後方的彩色 TFT 有日夜配色。高折角鏡桿、黑色護弓及左手方向鍵隨把手轉動。","https://www.bikewale.com/ktm-bikes/390-adventure/images/390-adventure-tft-instrument-cluster-513071/","QP4e-_FPVNs"],
 ["黑色鋼把與鍍鉻長桿圓鏡，左側為機械時速錶，右側為轉速錶和燈號。兩個梯形錶殼的輪廓參考同系車儀表照片與 1995 年式實騎。","https://motoverdeweb.com.ar/productos/tablero-yamaha-dt-125-175-completo/","x80TtGQLktY&t=5s"],
 ["美規黑色橫桿、白色護弓、多角後照鏡與弧形煞車管。左錶外圈英里、內圈公里。右列依序為方向、頭燈、空檔及側柱燈。採同代原廠配置。","https://powersports.honda.com/motorcycle/dual-sport/-/media/products/family/xr650l/gallery/extended/xr650l/2024/2024-xr650l-gallery-01-2400xauto.jpg","k9S9DeQ6fdc&t=797s"],
 ["銀色 Neken 車把、紅色護墊、雙油門線與小型液晶錶。依原廠照片採無鏡、無護弓配置。液晶錶顯示車速和本趟里程，參考同代 2024 年式試騎。","https://cdpcdn.dx1app.com/products/USA/GG/2025/MC/OR/EC_300/50/RED/2000000015.jpg","H-KKUQGTwqY&t=164s"],
 ["深色把手與白色護弓，中央配置小型液晶錶。車速與里程隨騎乘更新。","https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html","kjtA8Gfo7gQ"],
 ["透明風鏡內是固定於車架的碳纖維導航塔。左把配置路書按鈕，遊戲將上層路書螢幕改為方位、里程、車速，下層顯示轉速與檔位。","https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050","NJ6kTrETftI"],
 ["藍色護弓、銀色把手與緊湊型液晶錶。中央護墊保留黃色廠名字樣。","https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86","85sJ_HMu4ZE"]
];
function signalPanel(bike){
 const s=signalSpecs[bike.code];
 const title='<details id="signalDetail"><summary>方向燈開關與聲音</summary>';
 if(!s)return title+'<p>此車的遊戲配置未裝方向燈。</p></details>';
 const links=items=>items.map(([label,url])=>'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>').join('');
 return title+'<p><strong>'+s.market+'</strong>　'+s.operation+'</p><p>'+s.basis+'</p>'+
  '<div class="testLinks">'+links(s.refs)+'</div>'+
  '<p>騎乘按 Z 打左方向燈、X 打右方向燈，同鍵取消。車庫按「看儀表」再播放「看燈號」查看撥桿。</p>'+
  '<small>'+signalVoices[s.sound].note+' 開關與閃燈聲均為遊戲合成，未量測原廠音量與音高。影片含其他年式或改裝車。</small>'+
  '<div class="testLinks">'+links(s.videos.map(([label,url])=>['▶ '+label,url]))+'</div></details>'
}
function barsPanel(id){
 if(bikes[id].modelIndex!=null)return '<p>儀表與把手採用遊戲共用零件。</p>';
 const [words,details,ride]=barSources[id];
 return '<details id="barDetail"><summary>騎士視角與儀表參考</summary><p>'+words+'</p><div class="testLinks"><a target="_blank" rel="noopener noreferrer" href="'+details.replaceAll('&','&amp;')+'">車款參考資料 ↗</a><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+ride.replaceAll('&','&amp;')+'">騎乘影片 ↗</a></div><small>車庫按 V 預覽，滾輪可縮放。影片中的改裝及年式可能不同。'+(id>=13?'車把上的獨立數字條為遊戲輔助顯示，里程從每趟起點累計。':'遊戲另補齊時速、轉速與檔位。')+'試聽時顯示模擬滾輪速度。</small></details>'
}
function trimPanel(id){
 if(bikes[id].modelIndex!=null)return '<p>車身依原廠尺寸與配色重建，動力與懸吊為遊戲估值。</p>';
 const [note,...refs]=trimReferences[id];
 const links=refs.map(([title,url])=>'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>').join('');
 return '<details id="trimDetail"><summary>車身細節與實車參考</summary><p>'+note+'</p><div class="testLinks">'+links+'</div><small>模型依公開資料手工重建。曲面、配色和部分附件隨年式及地區版本而異。</small></details>'
}
// 車庫與騎乘共用同一套減速比，轉速落點按車速不變、離合器完全接合計算。

function gearingPanel(b){
 const [desc,manual,label='參考手冊']={
  XLR:['六速鏈傳動，齒比依 MD22 設定。',b.refs[0]],CT:['四速鏈傳動，齒比依 JA65 設定。',b.refs[0]],
  'CRF':['一升二的轉速落差最大，四檔之後各檔銜接較密。','https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_crf300l_la_owner_s_manual.pdf#page=136','同代美規手冊'],
  'YZ':['五速密齒比，一升二仍能保留八成以上轉速。','https://tr-yamaha-motor.com/user_manual/2024/YZ250F-KULLANICI-EL-KITABI-%282024%29.pdf#page=34','2024 車主手冊'],
  'EXC':['這台與 EC 300 採相同的六速齒比與 14／45 終傳，升檔設定不同。','https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-153','2024 車主手冊'],
  'DR-Z':['三升四與四升五的轉速落差接近，連續加速時節奏相近。','https://www.moto4.ru/downloads/Suzuki_drz-400s_service_manual_eng.pdf#page=24','S 版維修手冊'],
  'KLX':['一檔適合低速爬坡。三檔以後，每次升檔約保留八成轉速。','https://www.kawasaki1ban.com/news_topics/38017/','日規齒比資料'],
  'GS':['總減速比已計入變速箱的輸入與輸出齒輪，以及 32／11 軸傳動。','https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=246','同代車主手冊'],
  '150':['一升二的檔距較大，長坡上若輪上推力不足，遊戲會延後升檔。','https://2rom-prd-data.hondamotopub.com/om/HPI/CRF150L/2020/CRF150L_32K84A100_0.pdf#page=107','同代車主手冊'],
  'XG':['與 Serow 250 共用五速齒比，升檔轉速落點相同。終傳與後輪尺寸會影響各檔車速。','https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html','Yamaha 原廠規格'],
  'XR':['二檔到四檔逐步縮小檔距，四升五仍能保留八成以上轉速。','https://global.honda/jp/news/1997/2970703.html','Honda 原廠規格'],
  'SEROW':['與 Tricker 的升檔落點相同。終傳為 3.200，搭配較大的後輪。','https://global.yamaha-motor.com/jp/news/2018/0725/serow.html','Yamaha 原廠規格'],
  'VR':['一升二的轉速落差最大。紅土平路可用五檔巡航，爬坡時會延後升檔。','https://www.hartfordbuy.com.tw/en-US/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-876d45dc','高版 E10 齒數'],
  'YZ125':['六速密齒比。五升六仍保留接近九成轉速，方便維持二行程的高轉出力。','https://tr-yamaha-motor.com/user_manual/2024/YZ125LC-KULLANICI-EL-KITABI-%282024%29.pdf#page=30','2024 車主手冊'],
  '390':['一、二檔的檔距較大，五升六的轉速落差最小。','https://manualzz.com/doc/76884597/ktm-390-adventure-bike-2024-owner-manual','2024 車主手冊'],
  DT125:['一檔較短，二檔轉速會落到主力區下緣。連續上坡可提早補油，入彎則為鼓煞多留一點距離。','https://www.scribd.com/document/423007930/DT-125-175-pdf'],
  XR650L:['一升二的檔距較大，升檔後仍有充足中段推力。彎前先收油減速，留時間讓車身換邊。','https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=103'],
  EC300:['一升二落差最大，保留約 74% 轉速。五升六則保留約 85%，與 300 EXC 相同。','https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual'],
  TE300:['採六檔寬齒比與 14／45 終傳。內部齒比參考同代 2026 規格。','https://www.cyclenews.com/2025/08/article/2026-husqvarna-te-150-te-250-te-300-fe-450-specs/'],
  RALLY:['依 2025 手冊採 14／51 終傳，五檔為直接檔，六檔為超比檔。','https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual'],
  SE300:['13／48 終傳，內部齒比參考早期同系列 Factory 零件圖。','https://www.sherco.com/wp-content/uploads/SPARE-PARTS_END_SM_250-300_SE-R_FACTORY_2020.pdf#page=27']
 }[b.code];
 const r=x=>round(x).toLocaleString('en-US'),fmt=x=>x.toFixed(3);
 const vr=b.code==='VR';
 const reductions=[['一次減速',b.primary],['變速箱輸入',b.inputRatio],['變速箱輸出',b.outputRatio],[b.code==='GS'?'軸傳動':'終傳',b.finalDrive]];
 const values=reductions.filter(([,v])=>v!=null).map(([k,v])=>'<span>'+k+' <b>'+fmt(v)+'</b></span>').join('');
 const rows=b.ratios.map((total,i)=>{
  const rpm=i?shiftLanding(b,i):null;
  const gear=b.gearSet[i];
  const pair=b.gearPairs?'<span class="pair">'+b.gearPairs[i].join('/')+'</span>':'';
  return '<tr><td>'+(i?i+' → '+(i+1):'1 檔')+'</td><td>'+pair+fmt(gear)+'</td><td>'+fmt(total)+'</td><td>'+(i?r(rpm):'–')+'</td><td>'+(i?engineNm(b,rpm).toFixed(1):'–')+'</td></tr>'
 }).join('');
 const source=(url,text)=>'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+text+' ↗</a>';
 const extra=b.code==='XR'?source('https://www.motorcyclespecs.co.za/model/Honda/honda_xr400r_98.html','一次減速參考'):vr?
  source('https://manualzz.com/doc/6272707/hartford-cg-125--cg-150-motorcycle-engine-service-manual','CG 一次減速 §2.4.2')+source('https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85830b16','VR150 傳動')+source('https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858cf674','後齒盤與輪胎')+source('https://ku-motor.blogspot.com/2012/11/honda-ftr233-vr150.html','引擎辨識'):'';

 return '<details id="gearDetail"><summary>齒比與升檔落點</summary>'+
 (b.semiAuto?'<p class="shiftInfo">自動離心離合器，收油後腳踩換檔。停穩後可從四檔直接升回 N。</p>':
 '<p class="shiftInfo">半離合練習區　'+round(100*b.friction.bite)+'–'+round(100*b.friction.lock)+'% 拉桿行程。'+
 '色帶是遊戲設定，實際傳力隨油門、轉速差和坡度改變。'+(b.friction.slipper?'高轉收油時會減輕後輪反拖。':'')+'</p>')+
 '<p class="shiftInfo">'+b.count+' 速　以 <b>'+r(b.shiftAt)+' rpm</b> 升檔'+(vr?'<span class="gearOrigin">台規高版　前 17 齒／後 47 齒</span>':'')+'</p>'+
 '<p class="driveInfo">'+values+'</p>'+
 '<table aria-label="'+b.name+' 各檔齒比與升檔落點"><thead><tr><th>檔位</th><th>'+(b.gearPairs?'主／副齒數・齒比':'齒比')+'</th><th>總減速比</th><th>升檔後 rpm</th><th>扭力 Nm</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<p>'+desc+'</p><div class="testLinks">'+source(manual,label)+extra+'</div>'+
 '<small>箭頭右側是升檔後的檔位。落點假設車速不變、輪胎無打滑且離合器完全接合。扭力取自遊戲引擎曲線，實際換檔會受坡度與抓地力影響。</small></details>'
}

function specSheet(){
 if(mode!=='garage')return;
 if(!reportOpen())leaveGaragePreview();
 const cols=[['車重',(['EXC','390','XR650L','EC300','TE300','SE300'].includes(b.code)?'約 ':'')+b.mass+' kg'],['軸距',b.wb+' mm'],['座高',b.seatMM+' mm'],[b.code==='VR'?'前／後行程估值':'前／後行程',b.fTravel+' / '+b.rTravel+' mm']];
 const cue=[[314,"前叉下沉"],[261,"低轉與入彎"],[315,"低轉跨木"],[585,"偏硬的懸吊設定"],[477,"六檔與爬坡"],[2218,"高檔再加速"],null,[312,"慢速林道"],null,[485,"低速控油"],null,[135,"測功數值"],[283,"落地行程極限"],[350,"草地試騎"],[289,"林間控車"],[164,"低轉出彎"]][selected];
 const names=['車型規格',['試騎報導','後輪測功','試騎報導','後輪測功','試騎報導','實測報導','避震試騎','林道試騎','車型評測','試騎報導','車友心得','測功評測','引擎規格','車身與懸吊','後輪測功','同代試騎','跨年式傳動','原廠發表','試騎報導'][selected],cue?'試騎影片 '+floor(cue[0]/60)+':'+pad(cue[0]%60):'試騎影片','補充資料'];
 const curveNote={TE300:'依 TBI 二行程低轉反應推估後輪曲線',RALLY:'依拉力四行程工作轉速估算後輪曲線',SE300:'依化油器二行程試騎特性推估後輪曲線',DT125:'依 Yamaha 原廠峰值推算曲線',XR650L:'依同代 Dirt Rider 後輪測功峰值推算曲線',EC300:'依同代試騎推估後輪輸出與曲線'}[b.code];
 const txt='<section id="bikeReport"><div id="reportOverview">'+
 '<div class="measure">'+cols.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'+
 '<div class="chartKey"><strong>扭力</strong><strong>功率</strong><span>升檔參考　'+b.shiftAt.toLocaleString('en-US')+' rpm</span></div>'+
 engineChart(b)+(curveNote?'<div class="calibration">'+curveNote+'</div>':'')+
 '</div>'+voicePanel(b)+'<div id="reportParts">'+
 gearingPanel(b)+signalPanel(b)+(b.modelIndex==null?aftPanel(selected)+mountPanel(selected)+wheelPanel(selected):'')+barsPanel(selected)+trimPanel(selected)+'<details id="machineDetail"><summary>引擎輸出與試騎資料</summary><p>'+exhaustDescription(b)+'</p><div class="referencePeak">'+b.output+'</div><p>'+b.notes+'</p>'+
 '<div class="testLinks">'+b.refs.map((u,i)=>'<a href="'+(i===2&&cue?u+'&t='+cue[0]+'s':u).replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+names[i]+(i===2&&cue?' · '+cue[1]:'')+' ↗</a>').join('')+'</div>'+
 '<small>曲線依峰值與試騎資料推算，兩條線各自以峰值為 100%。車庫量表除重量外皆為遊戲評分。預設騎士 75 kg，檔速、舵角和阻尼依林道玩法調整。測功位置及參考車年式可能不同。</small></details></div></section>';
 showBox(b.make+' '+b.name,txt,'返回車庫',hideBox);updateAudioMix();wireVoicePanel();
 $('reportEdition').textContent=pad(selected+1)+' / '+bikes.length+'　'+b.edition;
 $('reportPrev').onclick=()=>reportBike(-1);$('reportNext').onclick=()=>reportBike(1);
 const jump=$('reportJump'),dialog=jump.closest('.dialog'),top=jump.closest('.row');
 const atSound=()=>gameRect($('soundPanel')).top<=gameRect(top).bottom+12;
 function label(){
  if($('bikeReport')&&!$('modal').hidden&&jump.offsetWidth){
   const here=atSound();
   hudText('reportJump',here?'規格曲線':'聲音試聽');
   jump.setAttribute('aria-controls',here?'reportOverview':'soundPanel')
  }
 }
 dialog.onscroll=label;label();
 // Chromium can suppress the click immediately after a fast swipe. In the
 // rotated layout we own scrolling, so finish a stationary tap on touchend.
 let tap;
 jump.ontouchstart=e=>{tap=turnedScreen&&e.touches.length===1?e.touches[0]:null};
 jump.ontouchcancel=()=>{tap=null};
 jump.ontouchend=e=>{
  const first=tap,last=e.changedTouches[0];tap=null;
  if(!first||e.touches.length||!e.cancelable)return;
  e.preventDefault();
  if(first.identifier===last.identifier&&Math.hypot(first.clientX-last.clientX,first.clientY-last.clientY)<6)jump.click()
 };
 jump.onclick=()=>{
  dialog.scrollTop=atSound()?0:dialog.scrollTop+gameRect($('soundPanel')).top-gameRect(top).bottom-6;
  label()
 }
}
function reportBike(direction){
 const expanded=['gearDetail','mountDetail','dampingDetail','signalDetail','aftDetail','voiceNotes','wheelDetail','machineDetail','trimDetail'].filter(id=>$(id).open);
 const dialog=document.querySelector('#modal .dialog'),scroll=dialog.scrollTop;
 choose(selected+direction);specSheet();
 for(const id of expanded)$(id).open=true;
 if(expanded.length||scroll)dialog.scrollTop=scroll;
 $(direction>0?'reportNext':'reportPrev').focus({preventScroll:true})
}
$('dynoButton').onclick=specSheet;
function wheelPanel(i){
 const k=wheelKit[i],gs=i===5;
 let desc=['黑框、中央單雙交錯胎塊與前後波浪碟。','藍色輪框、深方塊胎與加寬的後輪。','寬胎肩、錯列耐力胎塊與深色後齒盤。採手冊的 14／45 配置。','黑框、較密的兩用胎與圓形打孔碟。','前花瓣碟加輪速感應環，後輪用圓碟。','金色輪框的交叉輻條接到對側外緣，左側以中空輪轂連接單搖臂。','窄斷面兩用胎、銀色輪轂與小徑波浪碟。','橘色小徑輪框和大塊狀胎紋，配小徑圓碟。','銀色輪框、深胎塊與簡潔的圓盤煞車。','前窄後寬，後無內胎輪圈設中央輻條座。','依台規高版前後輪零件圖搭配銀框。採 17／47 終傳，碟盤直徑按照片估算。','藍色窄後輪框，胎肩加上二階方塊。','採 SW 鋼絲輪框與大徑前碟，配四活塞卡鉗。','前後 130 mm 機械鼓煞、銀色鋼絲框與窄幅胎。後煞車踏板以拉桿帶動鼓煞搖臂。','黑色鋼絲框、前雙活塞卡鉗及 15／45 終傳。','銀色鋼絲輪框搭配分列胎塊及 14／45 終傳。','黑色鋼絲框，前後碟盤 260／220 mm。採 14／45 終傳。','21／18 吋黑框、寬塊拉力胎，前 300 mm、後 240 mm 碟盤。','深色輪框與耐力胎，前後碟盤 260／220 mm。採 13／48 終傳。'][i];
 const sourceNames=i>=16?['車型規格','延伸資料','影片對照','試騎報導']:['規格資料','零件與規格','外觀參考','傳動資料'];
 const links=wheelSources[i].map((url,j)=>'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+sourceNames[j]+' ↗</a>').join('');
 return '<details id="wheelDetail"><summary>輪組、煞車與終傳</summary><p>'+desc+'</p><p>前胎　'+k.ft+'　／　後胎　'+k.rt+'<br>'+(bikes[i].drum?'煞車　前後機械鼓煞':'碟盤　前 '+k.fd+(gs?' × 2':'')+'　／　後 '+k.rd+' mm')+'<br>'+ (gs?'軸傳動　32 : 11　｜　2.91 倍':k.chain+' 鏈條・'+k.links+' 目　前 '+k.n+' 齒　／　後 '+k.N+' 齒')+'</p><div class="testLinks">'+links+'</div><small>表列為模型設定。胎紋、鋼絲編法、鏈節數與配色按照片和車架比例調整，參考車的年式與市場版本可能不同。</small></details>'
}
function dampingPanel(bike,tune){
 const row=(label,axis,a)=>'<tr><th scope="row">'+label+'</th>'+
  [axis.k,a.low,a.high,a.rebound].map(n=>'<td>'+n.toFixed(2)+'</td>').join('')+'</tr>';
 const links=items=>items.map(([label,url])=>'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>').join('');
 return '<details id="dampingDetail"><summary>彈簧與阻尼 · 實車試騎</summary>'+
  '<p>'+tune.settings+'</p><div class="testLinks">'+links(tune.refs)+'</div>'+
  '<table><caption>遊戲相對倍率</caption><thead><tr><th>位置</th><th>支撐</th><th>低速壓縮</th><th>高速壓縮</th><th>回彈</th></tr></thead>'+
  '<tbody>'+row('前',bike.frontAxis,tune.front)+row('後',bike.rearAxis,tune.rear)+'</tbody></table>'+
  '<small>低速、高速指避震器作動速度。倍率為遊戲推估，旋鈕格數只供參照。部分影片含不同年式或改裝設定。</small>'+
  '<div class="testLinks">'+links(tune.videos.map(([name,url])=>['▶ '+name,url]))+'</div></details>'
}
function suspensionPanel(bike){
 const spec=suspensionSpecs[bike.code],tune=suspensionTuning[bike.code];
 const tube=(spec.tubeEstimated?'模型管徑':spec.kind==='tele'?'導管':'內管')+' '+spec.tube+' mm';
 const spring=a=>a.rate?'參考簧率 '+a.rate+(a.second?' → '+a.second:'')+' N/mm':'簧率未核實・採遊戲估值';
 const axis=(label,mm,basis,description,a)=>'<div><strong>'+label+'　'+mm+' mm</strong><span>'+basis+'</span>'+description+'<small>'+spring(a)+'</small></div>';
 const links=spec.refs.map(([title,url])=>'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>');
 return '<div class="suspensionPair">'+
  axis('前避震',bike.fTravel,spec.frontBasis,spec.front+'・'+tube,tune.front)+
  axis('後避震',bike.rTravel,spec.rearBasis,spec.rear,tune.rear)+
  '</div><p>'+tune.feel+'</p>'+dampingPanel(bike,tune)+
  '<p>'+spec.note+'</p><div class="testLinks">'+links.join('')+'</div>'
}
function mountPanel(i){
 const info=[
  '紅色彈簧、下置三角搖架，右側弧形鋁踏桿和鋸齒腳踏。',
  'KYB 背負式氣瓶、寬齒踏面與可折式銀色打檔頭。腳踏位置依 2024 年式下移。',
  '白色彈簧，避震下端直接鎖在搖臂上。右側偏置，左側採輕量長柱。',
  '黃色彈簧與外掛氣瓶、雙片拉桿、窄齒踏面和帶橡膠套的換檔桿。',
  '黑色彈簧配 Uni-Trak 三角搖架、銀色雙拉桿及上彎的後煞踏臂。',
  'Paralever 單搖臂上方保留平行拉桿。腳踏採 HP 風格寬面橡膠嵌塊，打檔桿加球接拉桿。',
  '輕型紅簧 Pro-Link、較窄的腳踏架與黑色長側柱。',
  '短筒底部連桿、低腳踏與較短的直式換檔臂，配合緊湊車架。',
  '黃色彈簧、金屬氣瓶和叉形下座，腳控採老式窄踏板與銀色側柱。',
  '銀灰色彈簧、底部連桿與窄齒踏板，留出站姿移動空間。',
  '台規高版採紅色單槍，保留伸縮聯結與側腳架。連桿長度及踏臂彎折按照片估算。',
  'KYB 單槍、窄車架、寬齒腳踏和短折疊桿頭。',
  '白色直連彈簧、深色踏臂與橡膠嵌塊。換檔桿以短拉桿連接變速軸。',
  '斜置 Monocross 避震器直連搖臂，配窄腳踏與機械式後鼓煞拉桿。',
  'Showa Pro-Link 單槍配下置搖架，側柱較長。前叉採正立式與黑色防塵套。',
  'WP XACT 單槍搭配下置連桿與鋸齒踏板。相較 300 EXC 的直連 PDS，底盤下方可看見作動的搖架。',
  'WP XACT 閉式前叉與連桿後避震，前後行程都是 300 mm。',
  'WP XACT PRO 7548 錐閥前叉，後方 7750 搭配連桿，前後行程 310／300 mm。',
  'KYB 48 mm 閉式前叉與 KYB 連桿單槍。後輪 330 mm 行程用於連續落差。'
 ][i];
 const names=i>=16?['車型規格','延伸資料','影片對照','試騎報導']:i===10?['後避震總成','側柱零件','車主實拍','踏板零件']:['懸吊規格','避震參考','左側零件','腳控參考','延伸資料'];
 const sources=suspensionSpecs[bikes[i].code].refs;
 const links=hardwareRefs[i].map((url,j)=>sources.some(([,ref])=>ref===url)?'':'<a href="'+url.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+names[j]+' ↗</a>').join('');
 return '<details id="mountDetail"><summary>前後避震、腳控與駐車架</summary>'+suspensionPanel(bikes[i])+'<small>車模與腳控</small><p>'+info+([1,11].includes(i)?' 競賽車使用可拆式後輪軸三角架。':'')+'</p><div class="testLinks">'+links+'</div><small>展示與騎乘共用活動軸。可查的簧率取自手冊或車系資料。輪端支撐、阻尼與展示壓縮量依遊戲調校。支點、踏桿與配色依照片和模型比例調整，部分參考車的年式或配備不同。</small></details>'
}
