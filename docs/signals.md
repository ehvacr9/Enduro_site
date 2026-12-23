# 13 款林道車的方向燈與左把手開關

適用於 0.0.19。車庫先按「看座艙」，再按「看燈號」。大燈、尾燈和煞車燈播完後，左、右各閃三次。在座艙用滾輪放大可看清開關，按 V 轉到全車確認前後燈具。按同一鍵的 ■ 即可停止。騎乘時按 `,` 或 `.` 選左或右，按同鍵取消。

## 哪些差異看得到

| 車款 | 方向開關與喇叭的相對位置 | 遊戲操作 |
|---|---|---|
| CRF300L、CRF150L | 方向開關在灰色喇叭下方 | 撥動後回中，按入取消 |
| DR-Z400S、KLX230、XG250、Serow 250、VR150H、XR650L、390 Adventure SW | 方向開關在喇叭上方 | 撥動後回中，按入取消。VR150H 的取消方式為推估 |
| R 1250 GS | 滾輪旁、MENU 下方的雙箭頭鍵 | 手動按入取消，或依速度及里程自動取消 |
| 300 EXC、EC 300 | 左側控制座下緣的獨立翹板 | 選邊後保持，回中取消。定位方式為推估 |
| DT125 | 左側組合開關 | 以三段滑動呈現，定位方式為推估 |

遊戲採用的 YZ250F、YZ125 和 XR400R 無方向燈。這三款不播放方向燈動作與聲音。

## 聲音如何判讀

同一支影片內可能同時有手指撥動聲、閃光器接點、另裝蜂鳴器、引擎與風聲。[web オートバイ 的蜂鳴器比較](https://www.autoby.jp/_ct/17642902)與[改裝 IC 閃光器後加裝蜂鳴器的案例](https://www.youtube.com/watch?v=BNvLX2HHDuQ)說明更換電裝可能改變持續聲響。這些案例僅用來區分來源。

本次可檢查影片畫面、可取得的字幕及作者說明。播放器為靜音狀態，無法逐車聽辨原廠聲。下列連結中，改裝車與其他年式只供指定用途參照。零件號可以核對組件或適配關係，無法據此推知頻率、響度或騎士能否聽見。未擷取影片音軌，尚無任何一款達到實車聲學量測的程度。

遊戲將選邊、手動取消與閃燈提示分開合成。按鍵的短音包含撞擊、外殼共鳴和較弱的回彈聲。亮、滅各 350 ms 沿用既有遊戲節拍。閃燈提示音量比操作聲小，騎乘速度上升時再降低音量。GS 僅保留手動操作聲。這些都是可在 [signals.js](../src/signals.js) 查驗的混音選擇。按 B 可靜音，視覺動作不受影響。

## 逐車證據

### Honda CRF300L／英規標準版

左把手最下層是方向燈，灰色喇叭在上方。左右撥動，向內按壓取消。歐規手冊與影片的上下順序一致。2024 英規線束表列 38301-KYJ-641，其他市場的 LED 版本另有料號。

**遊戲配音**　短促的撥動聲，按入取消較低沉。兩車的閃光器料號不同，共用的是遊戲音色。

[Honda 第 44 頁](https://2rom-prd-data.hondamotopub.com/om/HMEE/CRF300L/2021/Final_32K1TB000_eng_BOOK.pdf#page=48) · [英規線束](https://www.bike-parts-honda.com/honda-motorcycle/300-MOTO/CRF/2024/CRF300LAP/Frame/WIRE-HARNESS/105833/F38/2/52064)

- [YouTube · 把手開關與儀表 0:36](https://www.youtube.com/watch?v=FSLlTiYjOVc&t=36s)　可見上方深色按鍵、淺灰喇叭與底部撥桿。
- [YouTube · 改裝前後接線測試 6:20](https://www.youtube.com/watch?v=DgWw24xx3Bw&t=380s)　章節另列 7:23 右側及 12:57 調速，改裝件不能代表原廠節拍。

### KTM 300 EXC／2024 EU 道路套件

左把手的喇叭下方另裝方向燈座。按下翹板左側或右側選邊，遊戲以撥回中央取消。零件冊列 78111029000 開關及 76511030000 閃光器。手冊僅說明左右位置，保留側位與回中動作為推估。

**遊戲配音**　獨立翹板的定位聲。兩款 78111029000 共用同一組聲音。

[KTM §6.6](https://www.ktmshop.se/bike-manuals/24_3214838_en_OM.pdf#page=19) · [道路套件](https://www.ktmshop.se/bike-manuals/F7403X7_EN.pdf#page=32) · [線束圖](https://www.ktmshop.se/bike-manuals/F7403X7_EN.pdf#page=23) · [開關外觀](https://www.ebay.fr/p/22051230241)

- [YouTube · EXC 加裝位置 4:46](https://www.youtube.com/watch?v=pxPOnSmvMZE&t=286s)　畫面顯示藍色喇叭，字幕 4:48–4:54 說明固定在原開關下緣。
- [YouTube · TPI 道路套件](https://www.youtube.com/watch?v=8qvhLamOvLs)　不同世代，僅對照套件形式。

### Suzuki DR-Z400S／2024 美規

左把手遠近燈下方為橫撥鍵，下方是喇叭。選邊後按入取消。早期 S／SM 共用手冊左把手圖第 4、5 項。2024 S 方向燈圖第 23 項為 38610-03F01。

**遊戲配音**　較低的外殼敲擊聲，保留微弱閃爍提示。

[Suzuki 第 28 頁](https://suzuki.pl/old-pdf/moto/instrukcje/k6/dr-z400s-sm-e%20k6.pdf#page=28) · [2024 方向燈](https://www.oemmotorparts.com/en/model/suzuki/dr-z400s-e03-e28-m4/2024/drawing/turnsignal-lamp)

- [YouTube · DR-Z 閃光器更換](https://www.youtube.com/watch?v=ZBQtO46jIvg)　LED 改裝紀錄，只對照閃光器更換，無法證實原廠聲音。

### Kawasaki KLX230／2020 日規

左側黑色撥桿在遠近燈與喇叭之間。撥向行進方向，按進去取消。KLX230 手冊標示 A／B／C。新版快速指南可核對排列，2020 美規電裝圖列 27002-0031，日規料號待確認。

**遊戲配音**　較清脆的定位聲和較低的取消聲。

[KLX230 手冊](https://www.notice-facile.com/en/manual/3047264/kawasaki%2Bklx-r-230) · [美規電裝圖](https://www.kawasaki.com/en-us/owner-center/parts/244000/2020/KLX230BLF)

- [YouTube · Kawasaki 左把手教學 1:48](https://www.youtube.com/watch?v=ZLjmHbHmXKQ&t=108s)　可見撥桿在箭頭下方，喇叭另設於下緣。新版的其他按鈕不回推至 2020 年。
- [YouTube · KLX230 前燈改裝](https://www.youtube.com/watch?v=f0wON1327PU)　僅對照 2020 年起的燈具配置。

### BMW R 1250 GS／2019

左多功能滾輪旁，MENU 下方的雙箭頭撥鍵可按入取消。短撥後可自動取消，按住較久則依里程解除。低於 30 km/h 行駛 50 m，高於 100 km/h 閃五次。中速依里程或加速取消。長按門檻和中速曲線為遊戲估值，僅合成操作聲。

**遊戲配音**　只播放選邊與手動取消聲，自動取消時不模擬手指按壓。

[BMW 2019 德文版](https://www.bmw-motorrad-portal.de/speicher/Bedienungsanleitung_Manual_R1250GS_03_2019.pdf#page=77) · [BMW 英文版](https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=79)

- [YouTube · GS 雙箭頭與 OFF 8:22](https://www.youtube.com/watch?v=IyDBPhi7x1o&t=502s)　8:22–8:33 示範選邊及中央取消，提到自動關閉。2020 車用來核對操作。
- [YouTube · GS 操作指南](https://www.youtube.com/watch?v=Gh5AC9BqEgk)　同代車系的功能導覽。

### Honda CRF150L／印尼版

左側由上至下為遠近燈、喇叭和方向燈。左右撥動，按下開關取消。印尼手冊「Tombol & Sakelar」標明按壓熄燈。2022 零件表列 Mitsuba 38301-KPH-881。

**遊戲配音**　短促的撥動聲，按入取消較低沉。兩車的閃光器料號不同，共用的是遊戲音色。

[Honda 第 22 頁](https://2rom-prd-data.hondamotopub.com/om/AHJ/CRF150L/2017/BPP_CRF150L%20WEB.pdf#page=27) · [線束 F-38](https://2rom-prd-data.hondamotopub.com/pc/HPI/CRF150L/2022/CRF150L_13K84H01_0.pdf#page=80)

- [YouTube · 印尼 CRF150L 燈組 1:30](https://www.youtube.com/watch?v=fOZdeagN3tQ&t=90s)　可見車頭拆裝與不同燈組。換裝 CB150R LED，不能據此設定原車節拍。

### Yamaha XG250 Tricker／2018 日規

左把手第 2 鍵位於遠近燈與喇叭之間。向行進方向滑動，按入取消，沒有自動關閉。B8C1 手冊第 3-4 頁。DG32J 適配目錄列 4GY-83350-01，僅用作同系列電裝參考。

**遊戲配音**　短促接點聲，兩款同代日規 Yamaha 共用提示音。

[Yamaha B8C1](https://www2.yamaha-motor.co.jp/Manual/pdf/mc/2018B8C1.pdf#page=17) · [DG32J 適配表](https://www.webike.net/md/844/kt/2594/tab/parts/br/3274/)

- [YouTube · Tricker 實車環繞](https://www.youtube.com/watch?v=lGITCEs0FLw)　僅用於車型外觀，開關順序以 B8C1 圖為準。

### Yamaha Serow 250／2018 日規

左把手另有警示燈鍵，方向燈為圖中第 3 鍵，位於喇叭上方。滑動選邊，按入取消。B7C1 手冊第 3-5、3-6 頁。DG31J 適配表亦列 4GY-83350-01。警示燈鍵只顯示外觀。

**遊戲配音**　短促接點聲，兩款同代日規 Yamaha 共用提示音。

[Yamaha B7C1](https://www2.yamaha-motor.co.jp/Manual/pdf/mc/2018B7C1.pdf#page=18) · [DG31J 適配表](https://www.webike.net/md/949/kt/3796/tab/parts/bm/9646/br/3274/)

- [YouTube · Yamaha 租車教學 0:47](https://www.youtube.com/watch?v=1jIAF2hCg0k&t=47s)　左手握持及左把總成可見，警示燈鍵依手冊定位。
- [YouTube · Serow 改裝紀錄](https://www.youtube.com/watch?v=FEtuGeMphUA)　LED 改裝車不作原廠音色基準。

### Hartford VR150H／台規高版

左手方向燈在遠近燈下方、喇叭上方。遊戲使用左右撥動、按入取消。原廠 C3 圖列左開關 0130304000。2002 年高版圖文可核對排列，取消方式、原廠閃光聲仍待實車驗證。

**遊戲配音**　厚實的定位聲，閃爍提示較低沉。

[Hartford C3](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858757f9) · [VR150H 車主近照](https://forum.jorsindo.com/thread-2486685-1-1.html)

- [YouTube · 台灣 VR150 林道 1:00](https://www.youtube.com/watch?v=1Fj-TWhNt9Y&t=60s)　外拍可核對車型，不足以分辨左手動作或閃光器聲音。

### KTM 390 Adventure SW／2024 美規

左側選單鍵下方為方向燈。左右撥後開關會自己回中，方向燈持續閃，向殼內按才會停止。手冊 §6.4.4 區分撥桿回中與取消。F5303X9 電裝圖第 24 項是 90511030000。

**遊戲配音**　較短的撥鍵聲，後續提示較輕。

[390 操作手冊](https://www.notice-facile.com/en/manual/3003577/ktm%2B390-adventure-2024) · [KTM 電裝圖](https://mobil.ktmshop.se/bike-manuals/F5303X9_EN.pdf#page=25)

- [YouTube · 390 開關與儀表 0:07](https://www.youtube.com/watch?v=D41WXdtSEp8&t=7s)　開關組外觀參照，影片有配樂。取消方式採手冊說明。

### Yamaha DT125／國際氣冷雙鼓煞版

左側組合開關控制左右方向燈。遊戲採三段定位，將撥桿撥回中央取消。DT125／175 合冊可查左開關組與 3BK-83350-00 閃光器。開關內的定位機構待確認，不套用水冷 DT125R 的規格。

**遊戲配音**　厚實的定位聲，閃爍提示較低沉。

[左開關圖](https://bikes4ngo.com/wp-content/uploads/2019/06/DT125-175-PARTS-CATALOGUE.pdf#page=51) · [電裝圖 37](https://bikes4ngo.com/wp-content/uploads/2019/06/DT125-175-PARTS-CATALOGUE.pdf#page=53)

- [YouTube · DT125 方向燈接線 0:46](https://www.youtube.com/watch?v=7ahfUq5fTRU&t=46s)　可見閃光器供電接線。樣車版本未明，不能由線色推斷取消方式。
- [YouTube · 燈具電路](https://www.youtube.com/watch?v=UEcfRVLRDk8)　配線背景資料。

### Honda XR650L／2025 美規

左把手有 L／R 字樣的淺色撥桿在喇叭上方。左右撥動後，向內按壓取消。2025 手冊確認按壓取消，線束表列 Mitsuba 38301-GN3-672。按鍵顏色與字樣依車主影片，拍攝車年未明。

**遊戲配音**　厚實的定位聲，閃爍提示較低沉。

[Honda 美規手冊](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amgw2525omen.pdf#page=24) · [線束第 7 項](https://www.partzilla.com/catalog/honda/motorcycle/2025/xr650l2-ac-xr650l/wire-harness)

- [YouTube · XR650L 左開關維修 0:40](https://www.youtube.com/watch?v=6Kk2LPTozeU&t=40s)　0:40 有 L／R、淺色撥鍵與下方黃色按鈕近拍。故障聲不作正常運轉基準。

### GASGAS EC 300／2025 EU 道路套件

左把手下緣的獨立方向燈座。按下翹板左側或右側選邊，遊戲以撥回中央取消。歐規手冊 §6.7 和套件表確認 78111029000，與 EXC 共用。裝設高度、回中方式及聲音依共用套件推估。

**遊戲配音**　獨立翹板的定位聲。兩款 78111029000 共用同一組聲音。

[GASGAS 2025 §6.7](https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual) · [EC 300 EU 套件](https://www.mpemotorcycles.com/partFinder/fiche/gasgas/2025/ec-300-eu/accessory-pack) · [開關外觀](https://www.ebay.fr/p/22051230241)

- [YouTube · GASGAS 組裝示範 0:41](https://www.youtube.com/watch?v=-wD6qxOdi_Y&t=41s)　影片為改裝車，不用來判斷道路套件是否標配。
- [YouTube · 同件號 EXC 安裝參照 4:46](https://www.youtube.com/watch?v=pxPOnSmvMZE&t=286s)　僅類比開關安裝位置。

## GS 舒適方向燈的遊戲近似

BMW 手冊列出短撥和較長按壓兩種行為，未公布完整的車速曲線。遊戲取當前車速和啟用後實際里程。短撥時低速按 50 m 取消，超過 100 km/h 在第五次亮燈結束時取消。30 至 100 km/h 區間採 50 至 150 m 線性內插，或相對打燈時加速 10 km/h 取消。按住至少 0.45 秒則只採里程條件，高速上限採 150 m。內插、增速、上限及長按秒數都是遊戲估值。暫停期間不累計，救援清除燈態。

## 後續驗證

若取得同年式原廠車的錄音，應分別比對引擎熄火時的單次撥動、連續閃爍、手動取消，以及怠速時的背景聲。先確認燈泡、閃光器與蜂鳴器有無改裝，才能把量得的節拍、頻譜與相對響度寫回對應車款。
