# 19 款林道車的原廠喇叭考證

## 2025 年式三車的喇叭

車庫「規格與曲線」可以分別開啟喇叭零件圖與試鳴原片。切換音色只會改變試鳴來源，零件圖始終對應目前的車。下表的 Hz 表示遊戲採用的基頻。

| 車款 | 車廠零件圖 | 預設音與可信範圍 |
|---|---|---|
| Husqvarna TE 300 EU | [79711060033，件 11](https://parts.mpemotorcycles.com/partFinder/fiche/husqvarna/2025/te-300-eu/wiring-harness) | **418 Hz**，取自同料號 [FE 501s 換裝前的試鳴](https://www.youtube.com/watch?v=AegjN-g4FOQ&t=149s)。未取得 TE 300 本車單獨試鳴。 |
| KTM 450 Rally Replica | [50311060100，件 22](https://www.ktmshop.se/bike-manuals/F9399Y8_EN.pdf#page=24) | **420 Hz**，借用 [500 EXC-F 的六聲短鳴](https://www.youtube.com/watch?v=C8f0AZ80eDI&t=279s)。兩車圖冊的料號不同。 |
| Sherco 300 SE Factory | [10301，第 17 頁](https://schwabe-motorsport.com/files/Spare-parts_END_250-300_SE_FACTORY_2025.pdf#page=17) | **465 Hz**，保留 [2018 EXC B](https://www.youtube.com/watch?v=l4lFy5YI9hU&t=198s) 代用音，另可切換到 420 Hz 比較。兩者都無法證實是 10301 的音色。 |

### Husqvarna 的同料號試鳴

[FE 501s Baja Build 第 27 集](https://www.youtube.com/watch?v=AegjN-g4FOQ&t=149s)約 2:31 至 2:37，車主在車庫操作左把手，換裝前可聽到數次短鳴。取三段持續且清楚的聲音，主要峰值約為 2,926 和 3,345 Hz，分別落在第 7 和第 8 次諧波。尾段的連按另行重播也在相同頻帶。排除後續安裝的 HELLA 012588011。

[同一改裝系列的年式說明](https://speedfreakengineering.com/2025/09/05/fe-501s-baja-build-part-29-mosko-moto-reckless-10l-install/)指向 2024 FE 501s。[美規 FE 線束圖](https://huskymotorcycleparts.com.au/partFinder/fiche/husqvarna-husaberg/2024/fe-501s-us/wiring-harness)與 TE 300 EU 同列 79711060033。影片未拍清試鳴件號，所以這是同料號車型的參照。查到的 [LEB K70 H 標稱 430 Hz](https://leb.it/divisioni/avvisatori-acustici/disco/k70-h-12v/)與[拆車品照片](https://www.bikepartout.com/horn-ktm-250-300-350-450-500-husqvarna-fe-gas-gas-ec-20-24-79711060033/)不能單獨證實試鳴件型號，遊戲採用可重複量到的聲音。

### KTM 和 Sherco 的替代音

- **Rally Replica**　[實車介紹約 10:01](https://www.youtube.com/watch?v=IoqtghnfjX4&t=601s)討論道路配備與比賽拆件，無法分離出 50311060100 的單獨鳴笛。[2019 KTM 500 EXC-F 維修影片](https://www.youtube.com/watch?v=C8f0AZ80eDI&t=279s)約 4:41 至 4:43 有六聲短鳴，聲音以基音為主，第 6、7 次諧波約 2,520、2,940 Hz。[美規](https://oem-bike-parts.fr/en/parts/ktm/2019/offroad/enduro/500-exc-f-f8575s9-us-offroad-enduro/frame-wiring-harness)及[歐規圖冊](https://www.ktmshop.se/documents/F8503S9_EN.pdf#page=23)列的是 50311060200。這段錄音只用於同廠代用，未確認片中零件或兩款零件的互換性。
- **300 SE Factory**　[2024 原廠圖冊](https://www.sherco.com/wp-content/uploads/Spare-parts_250-300_SE_FACTORY_2024.pdf#page=17)和 2025 圖冊都列 10301，[供應商](https://www.shercoraw.com/en/klaxon/961571-horn-se-sef-24.html)列為 SE／SEF 用件。[道路套件影片 2:34](https://www.youtube.com/watch?v=TZvHcy7wI2k&t=154s)展示配件，[29:45](https://www.youtube.com/watch?v=TZvHcy7wI2k&t=1785s)示範安裝，屬於加裝套件。[Sherco 試騎](https://www.youtube.com/watch?v=85sJ_HMu4ZE)也未找到可對應原廠件的獨立試鳴。因此不以排氣量或車種猜測原廠音高。

### 兩組試鳴的量測方式

在瀏覽器正常速度播放，以 24 kHz 立體聲輸出的左聲道分析。每段取 80 ms Hann 窗，FE 選第 7、8 次諧波同時清楚的三個區段，各取一窗。EXC-F 每聲取基音最強的一窗。用相鄰的兩個高次峰值核對基頻，在各倍頻附近取峰值，將每窗最強分量設為 100，再對各次相對振幅取中位數並四捨五入。影片音軌沒有放入遊戲。

| 影片車款 | 遊戲基頻 | 第 1 到第 12 次諧波相對振幅 |
|---|---:|---|
| FE 501s | 418 Hz | `13,2,1,1,1,4,47,100,18,6,2,1` |
| 500 EXC-F | 420 Hz | `100,4,5,1,3,17,21,5,1,8,1,1` |

兩組基頻只差 2 Hz。FE 最強的聲音在第 8 次諧波，聽起來較亮。EXC-F 的基音較突出，聽起來比較厚。錄音環境與麥克風會改變比例。遊戲的音量和起音時間是混音設定，無法據此比較實車聲壓。

## 原有 16 款車

本報告依 [車庫設定](../src/data/bikes.js) 的順序核對年式、地區與版本。以下 16 款沿用 0.0.25 的核對紀錄。若遊戲沒有指定年式或市場，下表會標明拿來比對的樣車。

**最有把握的共用案例是歐規 300 EXC 和 EC 300。** 兩本零件圖都列同一個總成。反過來說，Tricker 和 Serow 即使有相近的引擎，喇叭卻各有料號。原廠供應商可能只改支架、端子或線長就另編料號，因此兩者的音高差異仍待量測。

## 逐車核對

「對應」表示查到符合所列樣車的零件資料。「參照」表示市場、年式或型式仍有缺口。「競技」表示未確認原裝喇叭。這三種分類都不代表已知聲音頻率。點選表內連結可回查圖號、車型與料號。經銷商轉載的原廠零件圖與車主報告分開標示。

| 車庫車款 | 判定 | 喇叭本體或總成 | 可核對的依據與限制 |
|---|---|---|---|
| Honda CRF300L 英規標準版 | 對應 | 38110-KPP-T01 | [英規 2024 CRF300LAP 線束圖 F38](https://www.bike-parts-honda.com/honda-motorcycle/300-MOTO/CRF/2024/CRF300LAP/Frame/WIRE-HARNESS/105833/F38/2/52064) 與 [Honda 2023 圖冊 F-38 第 14 項](https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF300L/2023/CRF300_13K1TP01_1.pdf#page=124) 相符。圖冊標 HIGH。沒有把 Rally 的圖位套用到標準版。 |
| Yamaha YZ250F 2024 MX | 競技 | 未確認 | [Yamaha 2024 BMF3 手冊電路圖](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024BMF3.pdf#page=155) 未見喇叭或鳴笛開關。電瓶和電啟動系統的存在不能證明有鳴笛回路。 |
| KTM 300 EXC 2024 TBI 標準版 | 對應歐規 | 79711060033 | [標準版 EU 線束第 12 項](https://www.mototech.com.au/partFinder/fiche/ktm/2024/300-exc-eu/wiring-harness) 列一組。[使用手冊 §6.4](https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-18) 說明 EXC 左把手按鈕。料號限所查歐規，未用 Hardenduro 特仕版代替。 |
| Suzuki DR-Z400S 2024 美規 | 對應 | 38500-29F01-000 | [M4、S 版 E33 線束](https://www.suzuki-parts.ca/suzuki-motorcycle/400-MOTO/DR-Z/2024/DR-Z400S-2024-M4/ELECTRICAL/WIRING-HARNESS-DR-Z400SE33-/2928000000/2928221832/E/13075) 列 HORN ASSY。E33 為美國加州樣本，保留目錄末尾的 000。[Suzuki 經銷商的替代料號紀錄](https://shop.faymyers.com/products/suzuki/38500-29f01/horn-assy) 列出前身 38500-29F00，也列有 2024 SM。比對影片時仍要核對車上的實物，換料記錄不能證明兩代聲音相同。 |
| Kawasaki KLX230 2020 日規 | 對應 | 27003-0155 | [日本目錄](https://kawasaki-onlineshop.jp/shop/partscatalog/modellist.aspx?booknumber=99908-1491-01&category=1&p=56&ps=10&searchtype=model) 列 KLX230ALF、圖冊 99908-1291-01。[日本原廠車體電裝圖 F2760](https://kawasaki-onlineshop.jp/shop/partscatalog/partsillust.aspx?booknumber=99908-1291-01&illustnumber=F2760&marketingcode=KLX230ALF) 確認圖位 27003、數量一，與[同年美規 BLF](https://www.kawasaki.com/en-us/owner-center/parts/244000/2020/KLX230BLF) 相同。 |
| BMW R 1250 GS 2019 ShiftCam | 對應 | 61 33 8 414 385 | [K50 0J93，2019 年 4 月，圖 61_3065](https://www.realoem.com/bmw/enUS/showparts?diagId=61_3065&id=0J93-USA-04-2019-K50-BMW-R_1250_GS_19_0J91%2C_0J93_) 第 01 項數量一。其餘為安裝五金。沒有可支持原裝高低雙喇叭的第二筆料號。 |
| Honda CRF150L 印尼版 | 對應 | 38110-MBV-712 | [Honda 印尼 2018 F-38 第 13 項](https://2rom-prd-data.hondamotopub.com/pc/AHJ/CRF150L/2018/PC_CRF150L.pdf#page=81) 與 [印尼經銷商 HIGH 品名](https://www.hondacengkareng.com/produk/horn-comp-high-honda-crf-150l-africa-twin-1100/) 一致。不可因同為 CRF 就套用 300L 的料號。 |
| Yamaha XG250 Tricker 2018 日規 | 參照 | B8C-83371-00 | [Webike 日本純正件頁](https://www.webike.net/sd/24898710/) 指向 Tricker。可查到適用車系，尚缺出廠批次及本體銘牌。 |
| Honda XR400R 1998 日規 | 競技 | 未確認 | [Honda 日本發表資料](https://global.honda/jp/news/1997/2970703.html) 確認限量 200 台、場地專用。此資料只能證明用途。即使有車燈，也不能據此判斷有無喇叭。需補日規線路圖。 |
| Yamaha Serow 250 2018 日規 | 參照 | B7C-83371-00 | [Webike 日本 2BK-DG31J 零件清單](https://www.webike.net/md/949/kt/3796/tab/parts/br/3274//o80l40c0/) 列 B7C 喇叭。查車時要區分舊型 DG17J 與本代 DG31J。 |
| Hartford VR150H 台規 21 吋 | 對應 | 0130601000 | [英文 H2 清單](https://www.hartfordbuy.com.tw/en-US/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-878dbfc8) 也列 HYF-366B-12V，但數量欄是 0。台規高版的判斷採下列繁中表。 [原廠 C6 轉向主桿第 1 項](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858926fd) 列 HYF-366B-12V，H、X、Z 各一只。[2002 年高版圖文](https://forum.jorsindo.com/thread-2486685-1-1.html) 可核對左側按鈕。 |
| Yamaha YZ125 2024 二行程 MX | 競技 | 未確認 | [2024 YZ125R 電裝圖](https://www.bike-parts-yam.com/yamaha-motorcycle/125-MOTO/2024/YZ/YZ125R/ELECTRICAL-1/2020_82010-82010/38/0/87754) 和 [手把開關圖](https://www.yamaha-parts.ca/yamaha-motorcycle/125-MOTO/2024/YZ/YZ125R/SWITCH--LEVER/2020_82010-82010/37/0/87754) 未找到原裝喇叭證據。[日規手冊 B4X-28199-J2](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024B4XK.pdf#page=106) 可核對配線。另需區分 YZ125X 和加裝林道套件。 |
| KTM 390 Adventure SW 2024 | 對應美規 | 95811060000 | [歐規鋼絲輪版線束第 14 項](https://mototech.com.au/partFinder/fiche/ktm/2024/390-adventure-spoke-w-orange-nhd-b-d-24-eu/wiring-harness) 列一只。[KTM World 2024 美國鋼絲輪版線束](https://www.ktmworld.com/apps/partsfinder/oem/ktm/2024/390-adventure-spoke-w-orange-b-d-us-1003088519/wiring-harness-59712) 與 [SW 圖第 14 項](https://www.ktm-parts.ca/ktm-motorcycle/390_Moto/2024/Adventure/390-ADVENTURE-SW-orange/WIRING-HARNESS/5268/17/0/5268) 也列此料號。和同廠 EXC 的總成不同。 |
| Yamaha DT125 國際氣冷雙鼓煞 | 參照 | 18G-83371-10 | [2002 年 3TT9 電裝圖](https://oem-bike-parts.com/en/parts/yamaha/motor-robogo/125cc-349cc/dt-125/dt125-3tt9-2002/electrical-2) 與 [DT125／175 合冊圖 37 第 1 項](https://bikes4ngo.com/wp-content/uploads/2019/06/DT125-175-PARTS-CATALOGUE.pdf#page=53) 交叉核對。車庫未指定型式，不能推廣到所有 DT125。[氣冷舊版手冊](https://www.scribd.com/document/423007930/DT-125-175-pdf) 的電裝表另列 6 V 系統、單只平面式 NIKKO MF-6，沒有足夠資料把兩者連成同一零件。遊戲 S70 僅作音色參照。 |
| Honda XR650L 2025 美規 | 對應 | 38110-KL3-673 | [適用清單 XR650L2S](https://www.bike-parts-honda.ca/honda-motorcycle/assignment_spare_parts/38110KL3673) 標 HIGH。[當年美規圖](https://www.motosport.com/dirtbike/oem-parts/honda/2025/xr650l/headlight) 把喇叭編在 HEADLIGHT，查線束圖可能漏掉。 |
| GASGAS EC 300 2025 TBI 標準版 | 對應歐規 | 79711060033 | [EU 線束第 12 項](https://parts.mpemotorcycles.com/partFinder/fiche/gasgas/2025/ec-300-eu/wiring-harness) 列一組。[2025 手冊](https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual) 列 EC 300 EU F0403Y7，[§6.4 索引](https://www.manuals.co.uk/gasgas/ec-300-2025/manual?p=4) 將鳴笛按鈕列在 EU 車型。未據此推定日本交車配備。 |

## 0.0.25 原廠優先的遊戲音色

先找同車型、同料號或換裝前的實車試鳴。缺少可靠的原車錄音時，保留遊戲鳴笛功能，並在選單標出參照車款。跨車型參照無法證明實車共用零件。已知的改裝喇叭只供手動選用。上一版的 3,151 Hz 電子蜂鳴器已從車庫、騎乘及試聽室移除。

| 車款 | 預設基頻 | 採用原因及限制 |
|---|---:|---|
| Yamaha YZ250F、YZ125 | 406 Hz | [YZ250F 配線圖](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024BMF3.pdf#page=155)和 [YZ125 配線圖](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024B4XK.pdf#page=106)都未列出道路喇叭。遊戲借用同廠 [TT250 試鳴](https://www.youtube.com/watch?v=yQsJzRa8Q6s&t=10s)，未證實影片車的喇叭為出廠原件。YZ125 車主的 450 Hz 改裝件仍可選。 |
| Suzuki DR-Z400S | 315 Hz | [383GT 的 2006 DR650SE 換裝前試鳴](https://www.youtube.com/watch?v=adoUAqleqAo&t=7s)明列 0:08 為原車，3:30 和 4:30 為改裝後。只採原車前兩聲。未確認與 DR-Z400S 同料號。原來的 DR-Z400SM 440 Hz 替換件改為選用。 |
| Honda XR400R | 441 Hz | 日規競技版尚無可靠原車錄音，借用 [CRF300L Rally 的實車音色](https://www.youtube.com/watch?v=Qw37ef_Q-Mg&t=2s)。未推定 XR400R 共用 CRF 的原件。Tusk 展示車的 435 Hz 改為選用。 |
| KTM 300 EXC、GASGAS EC 300 | 465 Hz | 兩車歐規線束列同一總成，採 [2018 EXC B 的連按](https://www.youtube.com/watch?v=l4lFy5YI9hU&t=198s)模擬。B 的能量分布在第 6、7 次諧波，A 則集中在第 8 次。舊版安裝影片未證實現行原廠音高。保留 425 Hz 樣本與 S70 選項。 |

### TT250 與 DR650SE 的量測

- TT250 影片標示 1991 年，約 10.7–13.4 秒有數次短鳴。後段可見約 406、3,247、4,058 Hz，分別接近基音和第 8、10 次諧波。取 10–14 秒分析，基音最強。[1990 年 TT250 電裝圖第 41 項](https://www.gladstonemotorcycles.com.au/partFinder/fiche/yamaha/1990/tt250/electrical-1)有列喇叭，不能由鄰近年式確定這台車的零件。另查 [WR250R 更換影片](https://www.youtube.com/watch?v=0jSJDOK73rk&t=178s)，片尾約 512 Hz 的鳴笛在換裝之後，已排除。
- DR650SE 約 8.75 秒可辨識 315.5、630.4、2,523.3、2,837.7、3,153.1 Hz。第 8、9、10 次諧波都指向約 315 Hz。取 8.1–10.4 秒分析，未混入 Wolo 改裝音。
- 沿用 48 kHz、8,192 點 Hann 窗與 2,048 點步距。各次倍頻上下 12 Hz 內找峰，保留最強峰下 8 dB 以內的視窗，逐次計算均方根振幅。最大分量設為 100。

| 參照音 | 相對振幅 |
|---|---|
| TT250 · 406 Hz | `100,3,2,1,0,9,41,20,3,11,6,1` |
| DR650SE · 315 Hz | `94,24,8,4,9,11,19,55,100,52,56,2` |

兩台 YZ 的音量倍率設為 0.44。在相同電平設定下，44.1 和 48 kHz 的持續音均方根振幅皆約 0.079，低於 S70 的 0.099。兩個舊款 EXC 樣本的高次諧波較突出，也分別將 A、B 的音量倍率調為 0.55、0.65。這些倍率只用於遊戲混音。

## 0.0.24 兩款 Yamaha 競賽車的加裝喇叭（歷史紀錄）

0.0.24 曾預設使用兩輛改裝實車的試鳴音色。下方保留當時的量測與設定供查考，現行預設見上方 0.0.25。兩支影片都能對照左手操作與重複短鳴。兩車仍可在「規格與曲線」選回 S70 或其餘三種加裝音色。下列頻率是遊戲合成值，兩款 2024 MX 的原廠資料都未確認配有道路喇叭。

### YZ250F　Hayes MC 電子蜂鳴器

[Hayes MC 實車展示，從 0:37 聽](https://www.youtube.com/watch?v=000eIEEN8Co&t=37s)的說明明列 **2020 YZ250F**、電啟動和電池供電的直流套件。畫面可見操作左把手，38.8–39.5 秒有三聲，[51.7–52.1 秒又按兩次](https://www.youtube.com/watch?v=000eIEEN8Co&t=50s)。兩組都是同一輛車。

- **辨別聲音來源**　[安裝說明的 DC KITS 段落](https://www.hayesmc.com.au/pages/rec-reg-kit-instructions)列出喇叭與按鈕的獨立接線。[套件清單](https://www.hayesmc.com.au/products/rec-reg-kit-ac-dc-recreational-registration-nil-headlight)有電子喇叭，[零件頁](https://www.hayesmc.com.au/collections/recreational-registration-kit)另列 12 V 蜂鳴器。影片未拍清零件銘牌，無法確認目前販售品與當時版本相同。
- **音高與音色**　兩段的主峰均在 3,151 Hz 附近。另有很弱的 6,302 Hz 分量，未見同時起落的 450 Hz 等間距諧波群。以最強主峰下 8 dB 為門檻，保留 20 個重疊視窗，主峰範圍 3,150.2–3,152.2 Hz，中位數 3,151.3 Hz。第二諧波的均方根振幅約為主峰的 1.7%。合成器保留兩個分量，其他微弱峰值不納入。
- **同店對照**　[另一台 YZ250 約 0:11](https://www.youtube.com/watch?v=JXfSerZ8vLs&t=10s)也能看到左手操作，約 11 和 31 秒的主峰接近 3,025 Hz。車型、頻譜都不同，未與 YZ250F 平均。[另一支 Yamaha 燈組展示](https://www.youtube.com/watch?v=z6Ky8Tuqcq8)未分離出同樣的短鳴。
- **2024 年式**　[日規配線圖的元件表](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024BMF3.pdf#page=155)列出電瓶、左右把手開關、模式、熄火與啟動開關，未列鳴笛回路。遊戲以 2020 年式改裝實例模擬加裝效果。

### YZ125　車主加裝喇叭

[josh-hingley lee-harper 的改裝展示，從 0:30 看按鍵](https://www.youtube.com/watch?v=OKiYnUcPQJc&t=30s)於 2012 年上傳，作者在說明中表示自行加裝喇叭。可看到戴手套的手指按下左把手的紅色開關，與 31 秒附近的兩聲相符。車型依作者標示，未確認年式、供電與喇叭品牌。

- [約 12.9、13.5 秒的第一組](https://www.youtube.com/watch?v=OKiYnUcPQJc&t=12s)以第 8 次諧波最強。第一聲中段有 900.1、3,152.4、3,600.3、4,051.2 Hz 的峰值。
- 約 31.1 與 31.5 秒再按兩次。前一聲中段有 2,700.2、3,149.4、3,599.8、4,049.3 Hz，分別對應約 450 Hz 的第 6 至 9 次諧波。[約 34.7 秒的第五聲](https://www.youtube.com/watch?v=OKiYnUcPQJc&t=34s)則以第 9 次最強。
- 每個視窗用第 6 至 10 次的明顯峰值除以對應倍數，再取中位數。五聲分別約 449.0、450.0、449.9、450.4、448.5 Hz，整體取中位數並四捨五入為 **450 Hz**。每聲單獨正規化後等權平均，再把最強分量縮放至 100，避免單次錄得特別響的聲音主導音色。
- [Dirt Bike Magazine 的 2024 YZ125 試車](https://www.youtube.com/watch?v=CROOWoAR6Pw)用來對照車型，沒有用引擎聲推算喇叭。[Yamaha 2024 YZ125 配線圖](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024B4XK.pdf#page=106)標明 2 號為熄火開關，未列喇叭。影片上的紅色開關僅代表該車的改裝。

### 合成與重播

用正常速度播放影片分析 48 kHz 單聲道，採 8,192 點 Hann 窗、2,048 點步距。頻格約 5.86 Hz，文中小數為局部峰值插值結果，不能視為儀器量測精度。振幅從基頻依次列出，只儲存合成參數。沒有將影片音軌打包進遊戲。

| 車款 | 遊戲基頻 | 相對振幅 |
|---|---:|---|
| YZ250F | 3,151 Hz | `100,2` |
| YZ125 | 450 Hz | `13,7,4,0,3,38,54,100,87,31,21,3` |

電子蜂鳴器的能量集中在窄頻。相同峰值下，持續音的均方根振幅約為 S70 的 2.1 倍。車庫、騎乘與試聽室均把這組音量乘以 0.32，調整後約為 S70 的 68%。這是遊戲混音設定，不代表實車聲壓。

## 0.0.23 追查的四款車

### Honda XR400R

[Jim Rust 的 XR400R 參考音源 · Tusk 燈組展示，從 0:38 聽](https://www.youtube.com/watch?v=KpkeKxPTeeg&t=38s)在約 39.0–39.5 秒出現短鳴。此時鏡頭朝向車把，能看到亮起的指示燈，沒有拍清左手按鍵。約 39.35 秒可辨認 434.4、1,738.9、2,608.9、3,043.2、3,478.2、3,913.4 Hz。用最清楚的三個高頻峰分別除以 7、8、9，結果落在 434.7–434.9 Hz。XR400R 預設改採 **435 Hz**，第 7 次諧波最突出。也能選回 S70。

- 影片標題標為 XR400，年式、銷售地和喇叭本體未確認。[Tusk 照明套件](https://www.rockymountainatvmc.com/parts/tusk-motorcycle-enduro-lighting-kit-p?v=19601)列有喇叭，[Tusk 通用件](https://www.rockymountainatvmc.com/parts/tusk-universal-horn-p?v=11333)標示 12 V、1.5 A。影片無法確認是哪一顆，435 Hz 僅用於模擬影片車。
- [2001 年 DK／ED／U 線束圖](https://www.hcmc.com.au/partFinder/fiche/honda/2001/xr400r/wire-harness-ignition-coil-dk-ed-u)與[2004 年線束圖](https://www.hcmc.com.au/partFinder/fiche/honda/2004/xr400r/wire-harness-ignition-coil)列 38110-KBB-890。這些市場與[日規競技版](https://global.honda/jp/news/1997/2970703.html)的配備應分開判讀。
- 另抽查[加州掛牌車介紹](https://www.youtube.com/watch?v=eyqtb-4eSXo)、[直流燈系改裝後段](https://www.youtube.com/watch?v=ZDuZucfeJ74&t=130s)及[無電瓶頭燈展示後段](https://www.youtube.com/watch?v=07rz5cdLADw&t=321s)，未辨認出另一段足以確認原裝音高的獨立試鳴。

### Yamaha YZ250F 與 YZ125 的先前紀錄

以下記錄 0.0.23 的判讀，兩車預設值已於 0.0.24 更新。

| 車款 | 核對的電裝與影片 | 遊戲處理 |
|---|---|---|
| YZ250F | [2024 車用改裝線組](https://oemdirtbikeparts.com/product/dirt-bike-street-legal-wiring-switches/yamaha-2024-yz250f/)列有喇叭與電池。[Ciscos 套件](https://ciscos.com.au/yamaha-yz250f-2019-2023-rec-rego-lighting-kit-with-vface-headlight/)限 2019–2023 年。[MOPBOYZ 上集後段](https://www.youtube.com/watch?v=XpSZJpkm_nA&t=600s)與[下集後段](https://www.youtube.com/watch?v=9VdLoRBSw-c&t=562s)的改裝車為 2008 年式，抽查段無法分離單獨鳴笛。 | 維持 S70，另提供三種有型號與實車示範的加裝音色。 |
| YZ125 | [2024 加裝燈組](https://oemdirtbikeparts.com/product/dirt-bike-head-light-complete-led-upgrade-front-cowl-plastic-led/yamaha-2024-yz125/)提供電池或發電機供電的配置，品項包括喇叭。[YZ125 燈具短片](https://www.youtube.com/watch?v=4ttPVBpPcXA)未取得可用的試鳴。[Hayes 無電瓶示範](https://www.youtube.com/watch?v=I0v9r2Ims7w)是 YZ250，不能推定 YZ125 使用同一喇叭。 | 維持 S70，可獨立選裝。未把外加電源當成競賽版標配。 |

兩台車的原廠配備依上方電路圖和零件圖判讀。改裝品清單不能確認喇叭型號或音高。下列選項只模擬聲音，未查證實車的支架、供電或安裝相容性。

### Hartford VR150H

[VR 150H 尼泊爾油耗路試，從 9:46 聽](https://www.youtube.com/watch?v=rtTlvTqgJqE&t=586s)在 9:47.9 附近出現一聲短鳴。騎士正接近路旁居民，隨後舉起左手，畫面內未見其他行駛中的車。約 587.915 秒，2,580.9、3,007.5、4,294.4 Hz 分別對應約 430.2、429.6、429.4 Hz 的第 6、7、10 次諧波。重播同一段得到相近的峰值，屬同一聲的複查。遊戲暫取 **430 Hz**。按鍵未入鏡，無法排除畫外聲源，也未核對這台車與台規高版是否同件。

- [台規 C6](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858926fd)列 HYF-366B-12V。[雅同 HYF-366 型錄](https://www.yarton.com.tw/en/product/hyf-366.html)列 72 mm、12 V、1 A 的單高音碟式喇叭，沒有 B 尾碼，也沒有標示頻率。不能把 366 當成 Hz。
- [VR150 把手整理](https://www.youtube.com/watch?v=OVJkN_0VLFg)有多段隨配樂週期重現的音高，未找到能與按鍵對上的單獨鳴笛。[加德滿都市區騎乘約 0:52](https://www.youtube.com/watch?v=gggygKY89-g&t=50s)出現約 525–530 Hz 的高音，恰有對向機車經過。同片約 2:10 與 3:04 雖都有約 419 Hz 的峰距，最強分量分別在第 8、3 次，無法確定出自同一輛車。這些片段均未採用。

### 四車可選的通用音色

在「規格與曲線」選擇「遊戲喇叭」。XR400R 與 VR150H 可在路試或展示音色和加裝音色間切換，YZ250F 與 YZ125 只列加裝音色。每車各自記錄到重新整理。既有 S70 和下列三款均可在車庫或林道播放。

| 選項 | 畫面與聲音的對照 |
|---|---|
| Daytona 96227 · 457 Hz | [廠商規格](https://www.daytona.co.jp/products/detail/96227/)列 70 mm、12 V、1 A。[官方多款試鳴](https://www.youtube.com/watch?v=Og_ybYs51sw&t=30s)約 30.6、31.5、32.3 秒起的兩短一長都標 96227。長鳴中段約 2,742、3,199、3,656 Hz，對應第 6–8 次諧波。前段銀色 96225 未採用。[另一輛車的 96227](https://www.youtube.com/watch?v=beSa2b-QVYE&t=10s)約 11.4 秒有 2,435 和 2,924 Hz 的峰，約 487 Hz。遊戲採用官方三聲的結果，保留不同樣本的差異。 |
| PIAA MHO-1 · 419 Hz | [PIAA 機車型錄](https://www.piaa.co.jp/2rin/2rin-horn/)與[實車換裝片尾](https://www.youtube.com/watch?v=beSa2b-QVYE&t=14s)標稱 400 Hz。15.44 秒的 418.9、838、1,256.1、1,675.4 Hz 指向約 419 Hz。沒有混入先前的原車及 Daytona 短鳴。 |
| PIAA MHO-2 · 519 Hz | [V-TWIN PUNX 的實車對照](https://www.youtube.com/watch?v=S0XsuqjyjVY&t=12s)可見 500 Hz 標示。只採畫面寫 PIAA 時約 12.94 秒的短鳴，前三個峰為 519.1、1,037.7、1,557.9 Hz。約 8.6 秒的前一聲接近 438 Hz，已排除。 |

PIAA 的遊戲基頻取自影片，和產品標稱值有差異。沒有足夠資料區分個體差異、錄音及剪輯的影響。

### 0.0.23 合成參數

沿用下方的 48 kHz 頻譜分析方法。每次在目標倍頻上下 12 Hz 內選峰，保留峰值距該聲最強峰 8 dB 以內的視窗，再逐次計算振幅均方根。數列從基音排到第 12 次諧波，最強分量為 100，0 代表未取到或四捨五入為零。短鳴的分析視窗有重疊，視窗數無法代表獨立樣本數。

| 音色 | 相對振幅 |
|---|---|
| XR400R · 435 Hz | `13,3,4,6,4,14,100,14,19,4,5,2` |
| VR150H · 430 Hz | `100,6,21,0,4,52,32,14,16,33,0,0` |
| 96227 · 457 Hz | `18,5,3,1,18,100,30,24,15,9,4,2` |
| MHO-1 · 419 Hz | `54,100,88,56,22,8,21,5,1,4,9,6` |
| MHO-2 · 519 Hz | `100,82,57,46,25,14,4,2,3,0,0,0` |

## 0.0.22 新增的試鳴樣本

9 款待查車中，3 款找到可定位的實車試鳴，另 2 款可在「規格與曲線」選用舊款 EXC 音色。其餘 4 款保留 S70。下表區分影片車、加裝件與遊戲對應車。頻率是合成器設定，未把任何一段影片當成原廠聲壓測試。

### 新增三款預設音色

| 車款 | 影片與時間 | 交叉核對 | 套用與限制 |
|---|---|---|---|
| Suzuki DR-Z400S | [PilotGT3 的 DR-Z400SM，從 0:58 聽](https://www.youtube.com/watch?v=9I27uHD4nz8&t=58s) | 開頭手持的舊件已拆下。約 0:54 可見散熱器旁的黑色替換件，約 59.36、59.79 秒有兩次短鳴。第 8 次峰約 3,516、3,522 Hz，第 10 次約 4,394、4,406 Hz。 | **440 Hz，SM 換裝參照**。[2024 S](https://www.suzuki-parts.ca/suzuki-motorcycle/400-MOTO/DR-Z/2024/DR-Z400S-2024-M4/ELECTRICAL/WIRING-HARNESS-DR-Z400SE33-/2928000000/2928221832/E/13075) 與 [2024 SM](https://www.oemmotorparts.com/en/model/suzuki/dr-z400s-e03-e28-m4/2024/drawing/wiring-harness-dr-z400sm-e03-e28) 線束圖可核對 38500-29F01。影片沒有確認替換件料號，不能把 440 Hz 歸給這顆原廠件。 |
| Yamaha XG250 Tricker | [T 的噴射版拍賣展示，從 0:28 聽](https://www.youtube.com/watch?v=_O12HbQ5Hro&t=28s) | 由儀表移到左把手。29.8 秒附近出現約 398、3,176、3,969 Hz 短音。第 8、10 次峰分別推回 397.0、396.9 Hz。另一個約 3,518 Hz 的峰偏離整數倍，未用來決定音高。 | **397 Hz，噴射版參照**。畫面可核對操作情境，不能確認年式或 [B8C-83371-00](https://www.webike.net/sd/24898710/)。另查 [第二輛 Tricker](https://www.youtube.com/watch?v=AQSXSO6DxD8)，未取得可重複比對的單獨鳴笛。 |
| Yamaha DT125 | [Camilo_200 電裝整理，從 0:27 聽](https://www.youtube.com/watch?v=UNzGSEIKIR8&t=27s) | 27.9–28.3 秒操作左把手，放手後高頻峰消失。第 7 次約 3,013–3,019 Hz，第 8 次約 3,432–3,452 Hz，另有約 2,584 Hz 的第 6 次峰。排除 30 秒後沒有這組倍頻的低音。 | **431 Hz，電裝整理後參照**。標題指 DT125，標籤也有 DT175。影片無法核對排量銘牌、供電電壓或喇叭總成，不能將此音高套到所有 NIKKO MF-6。 |

### KTM 300 EXC 和 GASGAS EC 300 的兩個選用音色

- [Ryan Hawker Moto 的安裝片，從 2:44 聽](https://www.youtube.com/watch?v=g2zRfKkaG6Y&t=164s)。約 165.98 秒，2,974 ÷ 7 與 3,397 ÷ 8 都接近 425 Hz，第 8 次最強。設為 **2018 EXC A**。
- [therealgabber 的安裝片，從 3:18 聽](https://www.youtube.com/watch?v=l4lFy5YI9hU&t=198s)。這次確認片尾能播放。3:20–3:22 左手操作開關並多次鳴笛，主要峰值約 2,789、3,253 Hz，除以 6、7 約 465 Hz。設為 **2018 EXC B**。兩支影片音高與最強諧波皆有別，因此分別保留。
- [2018 EXC 圖冊](https://www.ktmshop.se/bike-manuals/F7403R7_EN.pdf#page=24) 喇叭與支架分列，單體為 50311060200。[2021](https://www.ktmshop.se/bike-manuals/F7403U7_EN.pdf#page=24) 和 [2022](https://www.ktmshop.se/bike-manuals/F7403V7_EN.pdf#page=24) 的 300 EXC TPI 已列 79711060033。上表 2024 KTM 與 2025 GASGAS 歐規資料支持共用新總成，但沒有證據確認 2018 實車安裝的單體相同。兩款車預設維持 S70，只在玩家選用時套用舊款示範音，兩車各自記錄到重新整理為止。
- [Enduro addicts 的 TPI 2018–19 道路套件，9:14 起](https://www.youtube.com/watch?v=8qvhLamOvLs&t=554s)在 9:15.7 有間距約 376 Hz 的窄峰，當時畫面朝向車尾，無法核對按鍵與喇叭本體。[Mitchell MX 的 2024 EC 300](https://www.youtube.com/watch?v=jkFebMcH9Qk) 開頭抽查約 35 秒，峰值隨引擎轉速改變。兩者未作為新總成的校準依據。

### 其餘四款與共用參考音

| 車款 | 新查核的影片 | 保留加裝音效的理由 |
|---|---|---|
| Hartford VR150H | [武荖坑林道](https://www.youtube.com/watch?v=Qr3zu90wBbQ)、[MGR VLOG 車輛介紹](https://www.youtube.com/watch?v=rWoBSoyeKpQ)及[南台中店 2002 VR 150](https://www.youtube.com/watch?v=SeQBcQNWC1Q) | 抽查前兩片開頭各約 40 秒。武荖坑片約 12.8 秒的高頻聲對應河景，無法辨識是否由騎士按鍵發出。店家影片在本次播放取樣中沒有可分析的訊號。不能據此推算 HYF-366B 的音高。 |
| Honda XR400R | [Mud Puppy 道路改裝，6:45 起](https://www.youtube.com/watch?v=2WcfnJhQ6mA&t=405s) | 片尾未分離出能確認身分的單獨試鳴。自行改裝的道路套件也不能證明日規 1998 場地版具備同樣喇叭。 |
| Yamaha YZ250F | [MOPBOYZ 燈具安裝](https://www.youtube.com/watch?v=XpSZJpkm_nA)、[Tusk 套件，8:55 起](https://www.youtube.com/watch?v=_DoJ7IpImKU&t=535s) | [套件清單](https://www.rockymountainatvmc.com/parts/tusk-motorcycle-enduro-lighting-kit-p?v=19601)包含喇叭，但不能確認影片中的 YZ250F 使用這一組。YZ250F 影片約 6 秒的高頻聲跨越片頭多個鏡頭，未對應喇叭開關。兩片抽查段都未取得可辨認料號的單獨試按。 |
| Yamaha YZ125 | [Street legal YZ125](https://www.youtube.com/watch?v=jHwvHVZktq4) | 抽查整段約 12 秒，聲音跟隨音樂，無法辨認加裝件。未挪用 YZ250、YZ250X 影片。 |

**S70 校準**　[HELLA 012588061 官方示範](https://www.youtube.com/watch?v=uXqp5np9kJo)標示 460 Hz，但約 6 秒處的 1,503、3,006、4,509 Hz 峰間關係指向約 501 Hz。[Indo Utama Otoparts 的單體試鳴](https://www.youtube.com/watch?v=YXGxoJS6RGQ&t=1s)在 1.8–3.5 秒及 7–10 秒都可見第 6、7、8 次峰，約 2,700、3,150、3,600 Hz，對應約 450 Hz。兩段錄音都以第 6 次最強。遊戲保留製造商標稱的 460 Hz，取後一支影片兩個時段的相對振幅平均來調整音色。沒有足夠資料解釋兩片的音高差異。

### 0.0.22 的合成資料

以瀏覽器正常速度播放公開影片，從播放器的 Web Audio 輸出分析 48 kHz 單聲道訊號。每次取 8,192 點 Hann 窗，每 2,048 點移動一次，頻格約 5.86 Hz。局部峰值以對數振幅插值，再按多個諧波回推基頻。同一短鳴的重疊視窗只算一次按鍵。抓取目標倍頻附近的峰值，對主要發聲視窗取振幅均方根並將最大者設為 100。零代表該分量未採用或四捨五入為零。下列數值供合成器重現相對音色，未保存或嵌入影片音軌。

| 遊戲設定 | 第 1 到第 12 次諧波的相對振幅 |
|---|---|
| DR-Z400S · 440 Hz | `100,25,2,0,8,19,17,63,11,25,26,0` |
| Tricker · 397 Hz | `23,13,0,0,0,12,7,100,25,33,9,13` |
| DT125 · 431 Hz | `43,8,3,3,3,39,100,77,30,9,6,0` |
| 2018 EXC A · 425 Hz | `3,3,0,0,0,5,38,100,7,5,0,0` |
| 2018 EXC B · 465 Hz | `2,2,3,0,3,60,100,2,0,0,0,0` |
| S70 · 460 Hz | `27,23,8,3,28,100,62,89,16,13,12,15` |

## 截至 0.0.12 的七種實車參考音

[開啟喇叭試聽頁](https://guanghua-enduro.fairaura1.chatgpt.site/horns.html) 目前可比較 23 種音色，包含車款參照與選裝喇叭。想聽真車，請點各段的影片連結。時間是方便定位的起聽點，已留少許前導。**建議先調低音量**，部分影片後半會突然切到改裝喇叭。

| 試聽對象 | 影片估計基頻 | 可重查的頻譜特徵 | 能支持的結論 |
|---|---:|---|---|
| BMW R 1250 GS / GSA | 約 359–363 Hz | 3,230–3,270 Hz 附近的第 9 諧波很突出 | 三支影片相符，約 360 Hz 的證據最強 |
| Honda CRF300L Rally | 約 441 Hz | 441、882、2,646、3,089、3,530 Hz | 同料號可參照，影片車為 Rally |
| Honda XR650L | 約 425–429 Hz | 第 7、8 次約 2,980–3,000 和 3,410–3,425 Hz | 連按多次一致，賽車改裝狀態不明 |
| Honda CRF150L | 約 413 Hz | 第 6、8、9 次約 2,478、3,305、3,722 Hz | 維修影片的這台車，與市售品標稱值有差異 |
| Yamaha Serow 250 | 約 435–440 Hz | 短鳴可見約 2,610、3,054、3,500 Hz | 僅一聲，且已調過螺絲，信心較低 |
| Kawasaki KLX230 | 約 411–413 Hz | 第 8 次約 3,290–3,305 Hz | 同車型兩次試按，未確認年式與原件 |
| KTM 390 Adventure SW | 約 398–400 Hz | 第 7 次約 2,790–2,800 Hz | Adventure 車系間接參照，未確認為 SW |

### BMW 的三組獨立對照

1. [HORNIG 安裝示範，從 8:51 聽](https://www.youtube.com/watch?v=kSZduhEXYBo&t=531s)。先有兩聲較細的單音，諧波約 3,233、3,594 Hz，相除以 9、10 均接近 359 Hz。後兩聲的 947、1,422、1,896 Hz 對應約 474 Hz，屬改裝對照。沒有用兩段的音量差推算聲壓。
2. [Bart Vu 的 2023 Adventure 對照](https://www.youtube.com/shorts/k2nkGeczVSs)。忽略電門提示音，聽接下來交替的兩種聲音。一組有 361、721、1,082、3,248 Hz，另一組約 415 Hz，後段畫面可見 Denali。此車為 Adventure，不能只靠車名確認影片實車的料號。
3. [Project BlackBeauty 的原車與 Sound Bomb 比較](https://www.youtube.com/shorts/n7F94r8ZuA8)。講解單按只響出廠喇叭之後，有兩次短按，約 2,905、3,260 Hz，符合約 362–363 Hz 的第 8、9 次。長按疊入另一組音，未用來估算。

[K51 Adventure 圖例](https://www.realoem.com/bmw/enUS/showparts?diagId=61_3065&id=0J54-THA-08-2020-K51-BMW-R_1250_GS_Adv_19_0J54_) 與上表的 K50 例車都列 61338414385。[同料號商品頁](https://enjoy-parts.ru/motorcycle/r-1300-gs-ka1/product/zvukovoi-signal-360hz-5986-20968/) 所寫 360 Hz 與錄音相符。仍缺 2019 K50 原車銘牌，因此使用「影片估計」。

### Honda 與 Yamaha 的實車片段

- **CRF300L**　[Primitive Road 的 Rally 喇叭測試，從 0:02 聽](https://www.youtube.com/watch?v=Qw37ef_Q-Mg&t=2s)。開頭第一聲有約半秒穩定段，低頻引擎仍在變化，441 Hz 和它的整數倍卻很穩定。[Honda 圖冊標準版第 14 項](https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF300L/2021/CRF300L_RALLY_13K1TM01_0.pdf#page=96) 和 [Rally 第 16 項](https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF300L/2021/CRF300L_RALLY_13K1TM01_0.pdf#page=98) 均為 38110-KPP-T01。整流罩、收音位置仍會影響音色。
- **XR650L**　[Fast Guys – Slow Bikes 林道超車](https://www.youtube.com/shorts/43g3Lo3dkEw)。開頭急促連按和稍後再按都有約 425 Hz 的低峰，約 2,990 Hz 的第 7 次諧波更響。沒有把同頻道的長版賽事當作另一台車。
- **CRF150L**　[mas bray25 維修實測，從 3:47 聽](https://www.youtube.com/watch?v=3v4phiHqqQQ&t=227s)。開電門後有兩聲相隔約 12 秒的短按，第 6 與第 9 次諧波各除以次數均得到約 413 Hz。兩次在同一輛車上，不能代表所有出廠批次。
- **Serow 250**　[伊藤的調整過程，從 0:19 看](https://www.youtube.com/watch?v=lGmQG3avh3g&t=19s)，外殼可讀 NIKKO JAPAN 12V。[從 0:41 聽](https://www.youtube.com/watch?v=lGmQG3avh3g&t=41s)，先是失調的敲擊聲，畫面提示音量後才有清楚的短鳴。試聽以第 7 次峰值 3,054 ÷ 7 選 436 Hz。未證實影片車為 2018 年式，不移植到 Tricker。

### CRF150L 的 413、440 與 449 Hz 怎麼看？

[Japa Story 的 CRF150L 零件近照，2:59](https://www.youtube.com/watch?v=HK3DAPm6XDg&t=179s) 以 38110-MBV-712 為題，支架清楚印有 UCH-201、12 V、3.5 A、110 dB。這支影片可辨識產品。上面的維修片可辨識聲音，兩支影片沒有證明使用同一個實物。

[MITSUBA 市售 UC 平型規格](https://www.mskw.co.jp/car/car-horn/uc) 列 UCH-201 高音 440 Hz、UCL-202 低音 370 Hz，聲壓 110 dB／2 m、99 dB／7 m。[原廠單顆高音試聽](https://www.mskw.co.jp/sound/UCH.mp3) 約 2.4 秒的峰值為 2,694、3,143、3,592、4,041 Hz，間隔約 449 Hz。這是示範檔的讀值。未確認實車供電、調整狀態、原裝與否和影片速度前，不把三種數字平均，也不把距離規格套到車上。

### 本次新增的兩組實車參考

0.0.12 的兩個音色都用合成器重建。音高由同一段錄音的多個峰距交叉判斷，強度以該車最強諧波為 100。下列時間碼都從解說開始，方便先聽車主介紹，再聽按鍵。

#### Kawasaki KLX230　412 Hz

[Bikers Billet 的 KLX230 輔助燈連動示範，從 0:55 看](https://www.youtube.com/watch?v=ZE8y0LNfjRw&t=55s)。拍攝者解說喇叭接上燈具控制，約 1:00 連按兩聲。第二次播放仍能在同一位置辨認這兩聲。重播只作確認，樣本仍是一輛車。

- 第一聲中段可分辨約 2,477、2,890、3,304、3,715 Hz，分別接近 413 Hz 的第 6 至 9 次諧波。
- 第二聲中段約 2,469、2,879、3,292、3,703 Hz，相鄰峰距約 411 至 413 Hz。兩聲都以第 8 次諧波最強。
- 合成基頻取 412 Hz，前 11 次諧波的相對振幅為 `20, 1, 0, 1, 2, 21, 44, 100, 23, 2, 0`。第 8 次為 3,296 Hz。接近零的數值表示合成器省略了難以和背景分離的弱峰。
- **適用範圍**　同車型參考。可核對車名和鳴笛時機，但無法確認影片車的年份、市場、喇叭銘牌，或是否保留與 2020 日規車相同的 27003-0155。

#### KTM 390 Adventure SW　400 Hz

[Throttle your life 的改裝前試按，從 0:58 聽](https://www.youtube.com/watch?v=dDtWsGbCFDk&t=58s)。騎士在解說原車喇叭時示範短鳴，約 1:02 一聲，以及約 1:11 的另一聲。[約 2:33 的連按](https://www.youtube.com/watch?v=dDtWsGbCFDk&t=153s)有相近的第 7、8、9 次諧波。路上還有其他車輛，優先採用第一段有口述提示的聲音。

- 第一段約 400、2,799、3,199、3,597 Hz，後一段約 398、2,790、3,189、3,586 Hz。取 400 Hz 合成，第 7 次為 2,800 Hz。前 11 次諧波的相對振幅為 `35, 5, 3, 8, 6, 6, 100, 32, 34, 6, 4`。
- **適用範圍**　Adventure 車系間接參照。片名同列 390 與 250，[同頻道的 ADV 250 領牌片](https://www.youtube.com/watch?v=g9Z9J8rK2Ng)可作車主背景，不能證明兩部影片是同一輛車。[KTM 2022 250 Adventure CKD 零件圖第 14 項](https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/59582?culture=en&modelidentifier=1002107025&tenantId=1#page=1)與 [2024 390 Adventure SW 線束圖](https://www.bike-parts-ktm.com/ktm-motorcycle/390_Moto/2024/Adventure/390-ADVENTURE-SW-orange/WIRING-HARNESS/5268/17/0/5268)都列 95811060000。未核對影片車實物，也沒有證據能把這個數字當成美規 SW 的原廠標稱頻率。
- **排除**　[同片約 11:06](https://www.youtube.com/watch?v=dDtWsGbCFDk&t=666s)已換裝，說明欄提到 Pulsar 220F。此處兩組峰值分別接近 442、375 Hz 的倍頻。[另一支套件影片](https://www.youtube.com/shorts/6rs7BA9yzCM)口述 Denso Compact Horn。[Moto Transform Rider 的街道路段](https://www.youtube.com/watch?v=r9fq6eKkE_M&t=37s)也有短鳴，難以分離車外聲源。這些片段都未混入 400 Hz 合成音。

### 前一輪未定車款的零件比對

| 車款 | 進一步查到的資料 | 對找聲音的影響 |
| --- | --- | --- |
| VR150H | [繁中 C6](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858926fd) 與 [英文 H2 C5 第 6 項](https://www.hartfordbuy.com.tw/en-US/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-878dbfc8) 均列 0130601000 與 HYF-366B-12V，圖位不同。[C27 第 8 項](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-8596b77a) 是主配線。 | 找實物時可對照完整字串。12 V 表示電壓，366B 為型號，沒有 366 Hz 的證據。 |
| KTM 300 EXC、GASGAS EC 300 | [KTM Sturm 的 79711060033](https://www.ktm-sturm.de/Gleichstromhorn-kpl./79711060033) 將總成標成直流喇叭。兩台歐規線束上的共同料號見上表。 | 可找同料號單體的通電聲。不同電壓、安裝支架、車殼與收音位置仍會影響結果。 |
| KTM 390 Adventure SW | 美規鋼絲輪版有明確料號。[R. B. Power Ride 安裝片](https://www.youtube.com/watch?v=g5OKJZfbMGQ) 說明欄寫 Roots。 | 這支改裝示範不能用來定義 95811060000 的聲音。 |
| DR-Z400S | 上表的零件沿革讓檢索範圍可包含 29F00、29F01 和同料號 SM。 | 優先找能同時看到背面料號和聽見單獨短鳴的片段。 |
| KLX230 | [Kawasaki 2023 美規 KLX230](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/282155?modelcode=KLX230KPFNN&modelyear=2023#page=2) 與 [230 S ABS](https://www.kawasaki.com/en-us/OwnerCenter/DownloadDiagramPdf/282274?modelcode=klx230lpfnl&modelyear=2023#page=2) 也列 27003-0155。 | 跨年式可用相同零件檢索。[排氣管聲音測試](https://www.youtube.com/watch?v=N7eCh9DeAos) 的標題未指明鳴笛。 |
| XG250 Tricker | [2BK-DG32J 適用清單](https://www.webike.net/md/844/kt/2594/tab/parts/cg/11527/o680l40c0/) 可核對 B8C-83371-00。 | [早期車型介紹](https://www.youtube.com/watch?v=LhRCT3u_ICE) 早於 2018 年式，不能由標題確認同一顆喇叭。 |
| DT125 | [2002 3TT9 方向燈圖](https://oem-bike-parts.hr/en/parts/yamaha/motor-robogo/125cc-349cc/dt-125/dt125-3tt9-2002/flasher-light) 列 115-83311-60，燈泡為 6 V、18 W。 | 這項證據只適用於方向燈。仍需喇叭銘牌及電路圖，避免把其他 DT 的供電規格移植過來。 |
| XR400R | [1998 DK、ED、U 線束圖第 11 項](https://www.kawasakionlineparts.com.au/partFinder/fiche/honda/1998/xr400r/wire-harness-ignition-coil-dk-ed-u) 列 38110-KBB-890。 | 同年確有其他市場的喇叭資料，日規場地車仍待查。不能從 XR400R 片名推定日本配備。 |
| YZ250F、YZ125 | [YZ250F 配線清單](https://www2.yamaha-motor.co.jp/jp/manual/pdf/mc/2024BMF3.pdf#page=155) 的 24、25、27 分別為模式、熄火與啟動開關。[YZ125 2024 手冊轉載](https://www.notice-facile.com/en/manual/3015937/yamaha%2Byz125-2024) 說明左手把熄火按鈕。 | 不以左把手有按鈕判定原配喇叭。競技車加裝道路套件的錄音需另列。 |

### 排除的樣本和缺口

- [MITSUBA UCH-201 與 UCL-202](https://www.youtube.com/watch?v=0mAtC7a2s08) 同時出現兩組倍頻，無法當作單顆 CRF150L 樣本。
- [390 Adventure 改裝短片](https://www.youtube.com/shorts/JGD-3-W-K9o) 有約 428 和 509 Hz 兩組倍頻。[High On Kmph 的測試](https://www.youtube.com/watch?v=xGsGw_7SK6M) 說明明列 CP 喇叭。[DR-Z 的替換喇叭](https://www.youtube.com/watch?v=bsuiTehneII) 是特殊音效。均未當作原車。

### 0.0.12 仍保留模擬加裝音色的九款車

以下保留 0.0.12 的歷史判讀。DR-Z、Tricker、DT125、兩台歐規耐力車及 S70 的最新結果見上方 0.0.22 段落。片段抽查無法證明整支影片沒有鳴笛。只有片名或說明可核對的項目另外註明。

| 車款 | 參考來源 | 暫不更換的原因 |
| --- | --- | --- |
| KTM 300 EXC | [Ryan Hawker 的 2018 EXC 安裝示範，2:42 起](https://www.youtube.com/watch?v=g2zRfKkaG6Y&t=162s) | 約 2:46 發動後短鳴，第 7、8 次峰約 2,975、3,398 Hz，估計約 425 Hz。片名未指定排氣量。[2018 300 EXC TPI 零件圖第 12 項](https://www.ktmshop.se/bike-manuals/F7403R7_EN.pdf#page=24)列 50311060200，支架另列。遊戲 2024 EU 用 79711060033 總成，內部發聲單體是否相同待核。另查[德語安裝片](https://www.youtube.com/watch?v=l4lFy5YI9hU)，片尾播放失敗，未能交叉驗證。 |
| GASGAS EC 300 | [EC 300 改裝影片說明](https://www.youtube.com/watch?v=jvURGj175s4)、[總成適用表](https://www.ktm-sturm.de/Gleichstromhorn-kpl./79711060033) | 影片涉及不同車型及改裝，說明不足以確認 2025 EU 車上的喇叭。兩款新車共用總成仍無法驗證 2018 EXC 的錄音。 |
| Suzuki DR-Z400S | [Junk Yard 的 DR-Z400SM，4:36 電裝章節](https://www.youtube.com/watch?v=19O8dmTmaKA&t=276s) | 檢查燈具的畫面有旁白和配樂。反覆出現的約 330 Hz 音列跟隨旋律，沒有與按鍵時間吻合的獨立試鳴。 |
| Yamaha XG250 Tricker | [PHENIXTAKA RIVER 的 DG32J 展示](https://www.youtube.com/watch?v=A-guaTKIJ9Y) | 片名可確認型式。抽查車身走拍片段聽到配樂，未取得可分離的喇叭聲。與 Serow 的零件編號不同。 |
| Hartford VR150H | [貳輪嶼的台灣 VR150H 介紹](https://www.youtube.com/shorts/Al2yHJT_gEw) | 解說提到 2002 年車，抽查片段以訪談和配樂為主，無法確認 HYF-366B-12V 試鳴。 |
| Yamaha DT125 | [2008 年車修復展示，6:10 起](https://www.youtube.com/watch?v=n9WqtogvT6Q&t=370s)、[12 V 改裝片名](https://www.youtube.com/watch?v=lie5-Q3tu88) | 前者抽查段有配樂，後者已改供電，無法確認遊戲氣冷雙鼓煞例車的 18G-83371-10。 |
| Honda XR400R | [2003 XR400R 道路套件展示](https://www.youtube.com/shorts/FPu8gSjrkjA) | 車主列明加裝道路套件，抽查以引擎聲為主。無法證明日規 1998 場地車同配備。 |
| Yamaha YZ250F | [YZ250F 道路化展示](https://www.youtube.com/shorts/MondbUEq0TM) | 可聽見發動聲，未能辨識喇叭型號或獨立鳴笛。避免混用二行程 YZ250。 |
| Yamaha YZ125 | [Street legal YZ125](https://www.youtube.com/shorts/jHwvHVZktq4) | 抽查片段使用歌曲，無法測量車上的加裝喇叭或確認原廠配備。 |

### 早期量測方法與限制

試聽時以 24 kHz 雙聲道系統輸出取左右平均。只採納能從影片解說或動作定位的聲音，排除其他播放器、廣告及遊戲試聽音。

- 前五款先用 4,096 點 Hann 窗尋找連續窄峰，再對約 0.085–0.30 秒的鳴笛區段逐頻檢查多個整數倍頻。1 Hz 掃描步距不代表 1 Hz 準確度。
- 0.0.12 新增的兩款先以 2,048 點頻譜定位短鳴，取約 78–120 毫秒的片段加 Hann 窗，補零至 8,192 或 16,384 點查看局部峰值。將多個峰值頻率分別除以諧波次數，交叉估計基頻。補零只讓峰位更容易讀取，遊戲採用的整數 Hz 是合成參數。

短音、反射、剪輯、風切、麥克風頻響與自動增益都會影響讀值。分貝數不能從影片音量直接換算。

早期七款依各代表片段前 11 個諧波附近的相對振幅做加法合成，統一起音、收音與播放長度，方便比較。相位、環境音和實車聲壓未重現。未收錄、散布或載入任何影片音軌。

## 如何解讀配備資料
- **Honda 的 HIGH 只表達音別。** 三台 Honda 用了不同料號。HIGH 沒有指定統一的 Hz，也不能單靠字樣推論車上另有 LOW。總成數量、內部發聲元件數和錄音中的頻譜峰值是三件事。
- **競技車要區分出廠與遊戲配件。** YZ250F 有電路圖可查，YZ125 配線圖也未列出喇叭，日規 XR400R 只有用途聲明。三車證據強度不同，均保留遊戲的加裝喇叭。

## 遊戲音效與實車的界線

從 0.0.9 起，[騎乘與車庫合成器](../src/horn.js) 和試聽頁共用[基頻與諧波表](../src/data/horns.js)。R 1250 GS、CRF300L、XR650L、CRF150L、Serow 250 分別取 360、441、427、413、436 Hz。音高固定，長按維持發聲，放開收音。這五款採用影片估計值，無法宣稱為各年式的原廠標準值。

0.0.12 新增 KLX230（412 Hz）與 390 Adventure SW（400 Hz）。前者為同車型參考，後者為共用料號的車系參考。兩者的頻率與振幅皆為遊戲重建值。

0.0.22 有 6 款車預設採用模擬加裝喇叭，頻率取自 [HELLA S70 單音 3AL 012 588-061](https://www.hella.com/horns/assets/documents/2245_Product-Information-Sheets_Horns_CSA_HELLA_EN_S70.pdf#page=1) 的 460 Hz。第 4 到 7 次諧波分別為 1,840、2,300、2,760、3,220 Hz。這些是合成器設定的整數倍頻。[UN R28 §6.4.1](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/r028e.pdf) 的 1,800 至 3,550 Hz 頻帶只供調音參考，無法反推任何一台原車的基頻。按下後 12 ms 達峰值、45 ms 進入持續音、放開後約 55 ms 淡出，也都是遊戲參數。

## 下一步如何取得可用的實測值

1. **先核身分。** 拍下車型碼、年式、銷售地、喇叭正背面、端子及固定架。比對出廠圖冊和維修更換紀錄。優先取得 BMW 料號末三碼 385 的銘牌，以及兩台歐規耐力車總成內的供應商型號。
2. **固定錄音條件。** 在允許測試的安靜場地，以相同距離、方向、麥克風及增益錄製，記下引擎狀態與供電條件。建議 48 kHz、24 bit 無壓縮 WAV，關閉自動增益、降噪與限幅，檢查有無削波。短按、長按各留三次，另錄環境底噪。
3. **分開估計音高和音色。** 自長按穩定段取 0.5 秒加 Hann 窗做頻譜，原始頻格間距 2 Hz。先看多個峰值之間的間距，再用自相關核對週期。若 1,840 Hz 最強而峰距為 460 Hz，先考慮第四諧波。記錄各次諧波相對振幅、起音和收音時間，並比較三次錄音的離散程度。
4. **保留不確定性。** 沒有校正聲級計時只報相對音量。若同總成的實車錄音聽感不同，先查安裝位置、遮蔽和錄音方向。只有取得對應銘牌或可重複的原裝車錄音後，才將特定車款標成原廠標稱值或實測值。
