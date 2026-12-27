# 排氣量、排氣節奏與煙色

[回操作指南](guide.md) · [車系及齒比](fleet.md) · [車輛資料](../src/data/bikes.js) · [尾氣動畫](../src/exhaust.js)

## 在遊戲中比較

車庫切到全車視角，將排氣口轉向畫面中央，再按「聽聲浪」。先看 YZ125 的兩次補油，再觀察一檔升二檔間的短暫空隙。試聽結束後，最後一團尾氣會繼續散去。換成 CRF300L，可看到更接近透明的氣流。若想比較相近排氣量的不同引擎，可對照 CRF300L 與 300 EXC。

第三人稱騎乘時，尾氣從排氣管的實際出口離開，之後留在原來的空間中飄散。車速越高，尾氣越快散去。第一人稱、洗車、摔車和飛行時停止顯示。靜音只影響聲音。

## 從怠速到連續補油

讓 YZ125 怠速約八秒再補油。第一股藍灰霧會比接連補油時明顯。DT125 採較淡的分離潤滑設定。300 EXC 及 EC 300 的淡霧較受負載影響。四行程熱車以接近透明的中性氣流呈現。各車的影片時間、取景限制和四種工況的模型數值見[逐車核對表](validation.md)。

每個出口用同一個固定取樣時鐘追蹤前幾秒低轉、小油門的狀態。累積量在拉轉時逐步消退，升檔短暫斷油不會重算成一次怠速。這是為了表現連續補油的差異所做的視覺近似，沒有推算排氣管內實際的殘油量。換車、洗車或切換展示場景時不會把上一段尾氣帶到另一台車。

## 各車款採用的資料

排氣量指汽缸的總排氣量，單位為 cc。車型名稱中的數字有時是級距，例如 CRF300L 的規格為 286 cc。

| 車型 | cc | 引擎與潤滑 | 規格來源 |
|---|---:|---|---|
| Honda CRF300L | 286 | 四行程單缸 | [Honda UK](https://www.honda.co.uk/motorcycles/range/adventure/crf300l/specifications.html) |
| Yamaha YZ250F | 250 | 四行程單缸 | [Yamaha 規格表](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ250F/Factsheets/2024-YZ250F_en.pdf#page=4) |
| KTM 300 EXC | 293.15 | 二行程單缸，機油泵 | [KTM México](https://www.ktm.com/es-mx/models/enduro/2-tiempos/2024-ktm-300-exc/especificaciones-tecnicas.html) |
| Suzuki DR-Z400S | 398 | 四行程單缸 | [Suzuki USA](https://suzukicycles.com/DualSport/2024/DR-Z400S) |
| Kawasaki KLX230 | 232 | 四行程單缸 | [カワサキイチバン日規資料](https://www.kawasaki1ban.com/news_topics/38717/) |
| BMW R 1250 GS | 1254 | 四行程水平對臥雙缸，雙出口 | [BMW 技術資料](https://www.press.bmwgroup.com/belux/article/attachment/T0285066FR/414967#page=36) |
| Honda CRF150L | 149.15 | 四行程單缸 | [Astra Honda](https://imagewebsite.astra-honda.com/uploads/download/fa-honda-flyer-crf150-a4-bk-01-1-28072025-064859.pdf#page=2) |
| Yamaha XG250 Tricker | 249 | 四行程單缸 | [Yamaha 日本](https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html) |
| Honda XR400R（日規） | 397.2 | 四行程單缸 | [Honda 日本](https://global.honda/jp/news/1997/2970703.html) |
| Yamaha Serow 250 | 249 | 四行程單缸 | [Yamaha 日本](https://global.yamaha-motor.com/jp/news/2018/0725/serow.html) |
| Hartford VR150H（台規高版） | 149 | 四行程單缸 | [台灣車友整理的高版規格](https://yager-blog.blogspot.com/2011/01/hartford-vr150-200.html) |
| Yamaha YZ125 | 125 | 二行程單缸，預混 | [Yamaha 規格表](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ125LC/Factsheets/2024-YZ125LC_ru-UA.pdf#page=4) |
| KTM 390 Adventure | 373.2 | 四行程單缸 | [KTM USA](https://www.ktm.com/en-us/models/1001532742/2024-ktm-390-adventuresw/technical-specifications.html) |
| Yamaha DT125 | 123 | 二行程單缸，分離潤滑 | [Yamaha 國際版](https://global.yamaha-motor.com/business/omdo/products/dt/) |
| Honda XR650L | 644 | 四行程單缸 | [Honda USA](https://powersports.honda.com/motorcycle/dual-sport/xr650l/2025/xr650l) |
| GASGAS EC 300 | 293.15 | 二行程單缸，機油泵 | [GASGAS](https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html) |
| Husqvarna TE 300 | 293.2 | 二行程單缸，獨立機油泵 | [Husqvarna](https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html) |
| KTM 450 Rally | 449.9 | 四行程單缸 | [Replica 手冊](https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual) |
| Sherco 300 SE Factory | 293.14 | 二行程單缸，2% 預混 | [Sherco 手冊](https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86) |

VR150H 的四行程 OHV 與 149 cc 來自車友整理的規格，尚缺同年式原廠規格表。KLX230 採日本初期版公告的 232 cc。XR400R 按車庫既有的 1998 年日規 XR400R 取值。

## 排氣如何跟上引擎

- **頻率**　依 [美國 EPA 機車排放技術說明](https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P100231W.TXT)的工作循環，每缸二行程每轉一次、四行程每兩轉一次。四行程單缸以 rpm 除以 120 計算每秒脈衝，二行程單缸和四行程雙缸除以 60。高速時逐步合併密集的脈衝，避免畫面閃爍。
- **氣流**　以總 cc、轉速、每次循環所需轉數估算相對流量，再用油門開度、負載、收油與換檔狀態調整。BMW 兩個出口分配同一股流量。排氣量較大的車不一定會冒更濃的煙。
- **補油與換檔**　車庫依照聲浪試聽的 120 Hz 樣本，補油初段短暫增強，升檔斷油時減弱，再按接合後的轉速恢復。騎乘時音效和排氣共用油門與負載資料，退檔會伴隨短暫補油。檔位透過齒比、轉速和負載改變氣流，沒有按檔數固定增加煙量。

## 煙色能說明什麼

[MotoSport 的越野車排煙說明](https://www.motosport.com/blog/smoke-signs-exhaust-smoke-color)指出，二行程燃燒潤滑油時可能出現藍灰煙。冷車的短暫白霧可來自水氣，黑煙可能與混合氣過濃有關。遊戲以已暖機且運作正常的引擎為前提，四行程只顯示很淡的中性氣流，沒有把一補油就噴黑煙或長時間冒白煙設成正常效果。

- YZ125 的 2024 規格表列為預混潤滑。DT125 國際版規格另列 0.9 L 二行程機油箱，採分離潤滑的表現。
- [KTM 300 EXC 2024 原廠油路零件圖](https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/64093?culture=en&modelidentifier=1003029334&tenantId=1#page=1)列出機油箱和油泵。[EC 300 2025 原廠說明](https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html)則明載電子泵會依引擎負載供油。

[Lai 等人的 SAE 911276 研究](https://saemobilus.sae.org/papers/study-exhaust-emission-reduction-lubricity-two-stroke-engine-911276)在三種小排量氣冷二行程引擎上發現，改變油料比例能減少可見煙霧，碳氫化合物與一氧化碳排放卻沒有顯著變化。這說明可見度和污染物濃度要分開看。該研究未直接測試本遊戲的 16 款車，不能據此為它們排出實車煙度高低。

**估算範圍**　資料可以核對排氣量、行程型式與供油設備。各組的藍灰色深淺、氣流長度、擴散和透明度為遊戲視覺調校，沒有各車同條件的煙度、空燃比與排溫量測。無法由動畫推算真車燃燒效率、污染物濃度或機油消耗。
