# 19 款車的排氣與聲音核對

[操作指南](guide.md) · [排氣量與潤滑規格](exhaust.md) · [齒比與換檔](fleet.md) · [喇叭原件及頻譜](horns.md) · [方向燈開關](signals.md)

## 0.2.1 發動操作與動作

把手方向、開關用途和起動機構以[前一版逐車零件與手冊表](#020-啟動按鈕與踩發踏桿)為基礎。影片用來對照手掌、膝髖和啟動前後的節奏。看不見觸點的片段只用來核對流程。表中的行程、準備時長和關節角度是配合既有模型的估值，並非原廠量測。遊戲沒有收錄影片的畫面或音軌。

| 車種與實車對照 | 操作與模擬取捨 |
| --- | --- |
| [TE 300 Pro](https://www.youtube.com/watch?v=A0O_xj2irNo)、[300 EXC](https://www.youtube.com/watch?v=z1T4kz7Flag&t=5s)、[EC 300](https://www.youtube.com/watch?v=87KNPDOrj4M&t=14s) | TE 片頭能看到手掌覆住右握把，拇指往內。EXC 畫面可辨上下功能。三車依 A46011074000 用下方起動鍵，避開上方停止鍵。EC 同系參照，保留各車帶轉節奏。 |
| [Sherco 300 SE Factory](https://www.youtube.com/watch?v=u7bsAUsmWgw&t=143s) | 影片能看出操作右把，手遮住觸點。依 [2025 車主手冊第 93 頁](https://www.shercoportugal.com/wp-content/uploads/2025/03/OWNER_MANUAL_250-300_SE-2025.pdf#page=93)向上探按 1 號鍵，避開下方供油圖切換鍵。鑰匙視為已開。 |
| [YZ250F](https://www.youtube.com/watch?v=ITI9PBzvE0I&t=3s)、[450 Rally Replica](https://www.youtube.com/watch?v=S3LGkfEnoKs&t=167s) | [YZ250F 手冊](https://www.notice-facile.com/en/manual/3016891/yamaha%2Byz250f-2024)與零件圖支持右側獨立啟動鈕。Rally 採右把一次按入，參考早期 Replica 節奏，2025 年的按鈕位置依套件估算。 |
| [CRF300L](https://www.youtube.com/watch?v=6EBpnmnrMck&t=17s)、[CRF150L](https://www.youtube.com/watch?v=-IfO_l-UpLs&t=35s)、[XR650L](https://www.youtube.com/watch?v=meRQsHDZ31g&t=6s) | 300L 畫面以儀表為主。依各車手冊在右把下側按入，150L 採電發，650L 按鍵回彈較晚。 |
| [DR-Z400S](https://www.youtube.com/watch?v=bLy2P6uyEz0&t=125s)、[KLX230](https://www.youtube.com/watch?v=2RgODx0SomA&t=3s)、[390 Adventure SW](https://www.youtube.com/watch?v=GGzH18xlSH4&t=11s)、[R 1250 GS](https://www.youtube.com/watch?v=j1-a2BNvpaA&t=22s) | 依右把總成各自設定接觸高度。GS 採[原廠圖示 4 號鍵](https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=28)，不按到上方 STOP。 |
| [XG250](https://www.youtube.com/watch?v=0jpRKInHFGA&t=76s)、[Serow 250](https://www.youtube.com/watch?v=l-KoNJkrpRw&t=4s)、[VR150H 車主資料](https://www.mobile01.com/topicdetail.php?f=655&t=700872) | Yamaha 兩車借同系手冊估右下鍵的位置。VR 採台灣車主照片與既有電發時序，沒有取得原廠同年式手指特寫。 |
| [XR400R](https://www.youtube.com/watch?v=BoiaCetJr9s&t=16s) | 16 至 21 秒可對照騎士抬髖、身體前移和右腳下踩。依[原廠手冊](https://owners.honda.com/assets/OWNERLINK/model/own_man/powersports/2004/2004_XR400R.pdf#page=41)模擬找到阻力後的一次完整踩踏。預備 460 ms，回位 128 ms。 |
| [YZ125](https://www.youtube.com/watch?v=9IH1dIyrjKE) | 片頭維持接近坐姿，右膝高抬。依[車主手冊](https://www.notice-facile.com/en/manual/3015937/yamaha%2Byz125-2024)展開踏面、短行程咬合、下踩及收回。預備 320 ms，回位 84 ms。 |
| [DT125](https://www.youtube.com/watch?v=_Lt2Kik9m9o&t=8s) | 影片未拍清整段腳部側視。參照 3TT 系列腳發零件圖，採中等抬髖與橡膠踏面。預備 380 ms，回位 110 ms。 |

電發先讓拇指花 120 ms 探向按鈕，觸點閉合才播放機構聲。腳發從接觸開始計算空行程，在帶轉時間的 89% 踩到底，接火時右靴離開回程路徑。冷熱車只改變帶轉與點火時間，彈簧回位不跟著變慢。車庫、洗車離場與騎乘共用同一份時序。靜音時由模擬時間推動動作。

## 0.2.0 啟動按鈕與踩發踏桿

這次把手指、靴底和機構的聲音移到引擎合成器，讓騎乘、車庫試聽與洗車離場共用一條時間軸。遊戲從電路已備妥、引擎停轉的狀態開始。按 E 代表一次成功啟動，電發車按下啟動鈕，腳發車完成一次踩踏。電門鑰匙、電噴泵預壓及故障時連續喀響都不混入每次操作。

- **電發**　拇指壓入的短音先響，較低的吸合聲在馬達開始帶轉前出現。接火後再響一聲較輕的放開聲。按住 E 不會重複觸發。冷車帶轉較久時，放開聲也會延後。
- **腳發**　靴底碰桿後有短暫空行程，再依序聽見咬合、踩到底卸力、回程齒響和止擋。踩踏時長跟隨冷熱狀態。回位由彈簧決定，各車固定。DT125 也不疊加電發按鈕聲。
- **證據範圍**　原廠手冊及零件圖用於辨識機構。影片沿用下方逐車試聽紀錄，例如 [TE 300 Pro 冷車](https://www.youtube.com/watch?v=A0O_xj2irNo)、[XR400R 踩發](https://www.youtube.com/watch?v=BoiaCetJr9s&t=13s)、[YZ125 腳發](https://www.youtube.com/watch?v=9IH1dIyrjKE) 和 [DT125 腳發](https://www.youtube.com/watch?v=_Lt2Kik9m9o&t=8s)。現有錄音的馬達、排氣與環境聲重疊，無法逐車分離按鍵、繼電器或回位聲。下表的時間、聲部強度與音高皆為遊戲設計值。沒有將影片音軌放進遊戲。

| 車款與機構依據 | 操作聲的設計取捨 |
| --- | --- |
| [TE 300](https://www.christensensmotorcycles.com.au/partFinder/fiche/husqvarna-hqva/2025/te-300-eu/handlebar-controls)、[300 EXC](https://www.bike-parts-ktm.com/ktm-motorcycle/300_Moto/2024/EXC/300-EXC/HANDLEBAR--CONTROLS/4900/2/0/4900)、[EC 300](https://www.mpemotorcycles.com/partFinder/fiche/gasgas/2025/ec-300-eu/handlebar-controls) | 三車都列 A46011074000 起停按鈕。共用按入及回彈音色，接火後 51 ms 放開。馬達帶轉與排氣保留各車節奏。 |
| [KTM 450 Rally Replica](https://parts.mpemotorcycles.com/partFinder/fiche/ktm/2025/ktm-450-rally-replica/handlebar-controls)、[390 Adventure SW](https://media.autecomobility.com/recursos/pdf/manuales/KTM/56002905_MANUAL_GARANTIA_390_ADV_SW.pdf#page=18) | Rally 圖列 77711074000 起停開關和灰色按鈕，僅模擬一次操作。390 參照右把啟動鈕。兩車各用一組觸點與回彈，分別在接火後 67、64 ms 放開。 |
| [Sherco 300 SE Factory](https://shop.mototrial.ru/wp-content/uploads/2025/02/owner_manual_250-300_se-2025.pdf#page=93)、[YZ250F](https://yamaha-motor.com/parts/diagram/14007690/321033120) | Sherco 區分鑰匙和啟動鈕，YZ 參考 2024 週年車把手開關。兩車採輕、短的按入音，分別在接火後 53、44 ms 放開。 |
| [CRF300L](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_crf300l_la_owner_s_manual.pdf#page=47)、[CRF150L](https://2rom-prd-data.hondamotopub.com/om/AHJ/CRF150L/2017/BPP_CRF150L%20WEB.pdf#page=30)、[XR650L](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=24) | 依同系手冊的啟動鈕操作。150L 選電發模式。300L 中等、150L 偏亮、650L 偏厚，分別在接火後 71、75、92 ms 放開。 |
| [DR-Z400S](https://www.pieces-suzuki.ca/suzuki-moto/400-MOTO/DR-Z/2024/DR-Z400S-2024-M4/PARTIE-ELECTRIQUE/COMMODOS-DR-Z400S-/2928000000/2928103705/E/13075)、[KLX230](https://www.kawasaki.com/fr-fr/OwnerCenter/DownloadDiagramPdf/243989?modelcode=klx230blf&modelyear=2020#page=1)、[R 1250 GS](https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=28) | 參考右把總成及 GS 多功能開關。DR-Z 接觸較重、KLX 短促、GS 較柔和，分別在接火後 86、62、60 ms 放開。 |
| [XG250](https://www2.yamaha-motor.co.jp/Manual/pdf/mc/20065XT5.pdf#page=16)、[Serow 250](https://www2.yamaha-motor.co.jp/Manual/pdf/mc/20063C54.pdf#page=16)、[VR150H](https://www.mobile01.com/topicdetail.php?f=655&t=700872) | 兩款 Yamaha 參考早期同系開關，沒有認定 2018 年共用料號。VR 依車主右把照片與既有帶轉節奏推估。分別在接火後 66、74、87 ms 放開。 |
| [XR400R 車主手冊](https://www.pieces-honda.ca/thumbs/pdf_url/img/owner_manuals/XR400R4/2500_2500/0041.pdf#page=1) | 有減壓機構，取找到阻力後最後一次踩發。厚重的靴底聲和較長的機構行程，接火後 128 ms 回位。 |
| [2024 YZ125 起動部件](https://www.partzilla.com/catalog/yamaha/motorcycle/2024/yz125-yz125rl/starter) | 踏桿、齒輪與扭簧。空行程短，金屬止擋清楚，接火後 84 ms 回位。 |
| [DT125 3TT 系列零件圖](https://www.manuallib.com/download/pdf0/YAMAHA-DT125%283TT7%29-DT125%283TT8%29-DT175%283TS9%29-DT175%283TSA%29-MANUAL.PDF#page=21) | 依同系腳發機構，回程有兩次漸弱齒響，接火後 110 ms 到較輕的止擋。無法確認台灣各批次踏桿完全相同。 |

## 0.1.1 接火到怠速

這次複查 14 款車。以車主標示的冷車、影片中連續停機再發、未說明溫度的啟動分開判讀。**沒有找到能同時驗證 2025 TE 300 標準版、原廠排氣、冷熱車各一次、從啟動到穩定怠速都未剪接的成對錄音**。其餘車款也沒有完整的同條件冷熱對照。遊戲的熱車速度差仍含推估，不能用來判斷實車車況。

### Husqvarna TE 300

- **起動馬達**　[2025 EU 標準版 F2403Y7 原廠圖，件 7](https://sparepartsfinder.husqvarna-motorcycles.com/ComponentGroupTemplate/PrintComponentGroupTemplate/64122?culture=en&modelidentifier=1003420877&tenantId=2#page=1)列出起動馬達 A44040201000。[2024 TE 300 Pro](https://www.mpemotorcycles.com/partFinder/fiche/husqvarna/2024/te-300-pro/ignition-system_2)、[2024 KTM 300 EXC EU](https://www.mototech.com.au/partFinder/fiche/ktm/2024/300-exc-eu/ignition-system) 和 [2025 GASGAS EC 300](https://www.neubert-racing.com/gasgas/2025/ec300/motor/z%C3%BCndanlage)零件表也列出這具馬達。三款遊戲車共用馬達基準音高及機械片段的播放速率。壓縮負載、電瓶狀況、排氣管和收音位置仍會影響聽感。
- **同年的啟動**　[2025 TE 300 試音，41:13 起](https://www.youtube.com/watch?v=dA6jYvKE0BY&t=2473s)可聽到金屬短響、帶轉和連續排氣。約 0.24 秒後有明顯的低頻強拍，後段反覆出現約 40 至 43 毫秒的音量起伏。片中是改裝車，另有背景車聲。只參考時間順序，音色仍按[標準版排氣總成](https://sparepartsfinder.husqvarna-motorcycles.com/ComponentGroupTemplate/PrintComponentGroupTemplate/68105?culture=en&modelidentifier=1003420877&tenantId=2#page=1)處理。
- **冷車對照**　[2024 Pro 車主冷發，從頭播放](https://www.youtube.com/watch?v=A0O_xj2irNo)，約第 1 秒出現一串亮而短的機械聲，隨後排氣從疏到密，前段幾次重拍之間夾有弱拍。低轉時的半週期和倍週期都很明顯，不把每一個峰直接換成曲軸轉速。[另段車主口述冷發](https://www.youtube.com/watch?v=2U49TN0nDos&t=4s)可辨操作和馬達聲，年式未能確定。
- **熱車篩選**　[2025 首騎約 21:09](https://www.youtube.com/watch?v=KAnib69Xh2k&t=1269s)講解開關時有其他車聲，後段接到加速畫面。[另一部首騎的 5:01 換手](https://www.youtube.com/watch?v=kjtA8Gfo7gQ&t=298s)有轉場，已在行駛。兩段都不能量出熱車馬達時長。[拆箱片約 12:45](https://www.youtube.com/watch?v=9Qx4kta6EqY&t=765s)是機油泵與電控準備，排除在電發聲之外。
- **遊戲結果**　冷車帶轉 267 毫秒，第一拍目標間距 54 毫秒，短暫加快到 34 毫秒，再回到約 41.4 毫秒。熱車帶轉 223 毫秒，接火後從 43 毫秒過渡到 38 毫秒，約 0.4 秒回穩。兩段都保留 1,450 rpm 的遊戲怠速。約 0.24 秒的實車觀察僅用來約束帶轉範圍。

### 另外 13 款車的片段和取捨

下列時間連結從事件前開始。以播放器一般速度試聽，對照 24 kHz 系統輸出，以 5 毫秒為主，分段比較低頻、瞬變和整體能量，並以短窗內重複出現的音量起伏協助辨識穩態。這些時間均為近似值。風聲、剪接、語音和手機的動態壓縮會改變相對音量。影片供比對，未將網路錄音放入遊戲。

| 遊戲車型 | 聽辨和限制 | 調整 |
| --- | --- | --- |
| 2024 Yamaha YZ250F | [同年 50 週年版，約 0:04](https://www.youtube.com/watch?v=ITI9PBzvE0I&t=3s) 前一段聲音停下，第二次機械短響後幾次強拍約隔 65 至 80 毫秒。未確認缸溫。 | 取第二次順利起動的節奏，縮短熱車齒音，保留頭幾拍的落差。 |
| 2024 KTM 300 EXC | [同年 TBI，1:04](https://www.youtube.com/watch?v=QjPc8TSSojo&t=64s) 短促帶轉後很快補油，無完整無負載怠速。 | 縮短熱啟動，接火後先加速再回穩，影片裡的大幅補油交給玩家。 |
| 2024 Suzuki DR-Z400S | [標示原廠的 DR-Z400，2:05](https://www.youtube.com/watch?v=bLy2P6uyEz0&t=125s) 有阻風門口述，約 0.8 秒的分段拖轉後，排氣加快並維持數秒。無法確認年式和 S 版。 | 拉開冷車馬達強峰，先維持快怠速再回落，遊戲壓縮暖機時間。 |
| 2020 Kawasaki KLX230 | [日本實車，0:03](https://www.youtube.com/watch?v=2RgODx0SomA&t=3s) 電門短響後有持續高音，稍停才有約 0.35 秒的帶轉，接火後先疏再密。車溫、年份不明。 | 不把預壓和操作者等待算入起動馬達時間，減輕前兩拍。 |
| Honda CRF150L 印尼版 | [標示原廠配置，0:35](https://www.youtube.com/watch?v=-IfO_l-UpLs&t=35s) 電門之後有多次短齒音，隨後轉成密集小單缸脈衝，後段約 70 至 77 毫秒的起伏較明顯。 | 延長冷車帶轉並先弱後強，熱車仍短促。 |
| 2018 Yamaha XG250 Tricker | [DG32J 車行近錄，1:16](https://www.youtube.com/watch?v=0jpRKInHFGA&t=76s) 短促機械聲後接火，後段約 63 至 66 毫秒的重複節奏。車上有改裝配件，未標溫度。 | 初期快怠速保持一小段再降轉，不改長期怠速。 |
| 2018 Yamaha Serow 250 | [同年啟動，0:04](https://www.youtube.com/watch?v=l-KoNJkrpRw&t=4s) 機械短響、接火和連續低轉都在同一段，後段約 81 毫秒的起伏較穩。 | 早期拍距逐漸拉開，和 Tricker 分開調音。 |
| Hartford VR150H 台規高版 | [VR150 電發，0:03](https://www.youtube.com/watch?v=V3l5OPBtDbc&t=3s) 四次亮音相距約 95、95、90 毫秒。頭幾個低頻強拍約 105 至 110 毫秒，之後一度變疏。H 版及原廠排氣仍未確認。 | 保留馬達包絡，接火目標改為 110 毫秒一拍，短暫降轉再回穩。 |
| 2024 Yamaha YZ125 | [同年首次發動](https://www.youtube.com/watch?v=9IH1dIyrjKE) 一次踩發後很快接火，接著連續補油。 | 縮短熱車踏桿動作，凸顯前幾拍的落差，不把補油當怠速。 |
| 2024 KTM 390 Adventure SW | [同代冷車，0:11](https://www.youtube.com/watch?v=GGzH18xlSH4&t=11s) 先有幾次明亮帶轉起伏，再接上約 66 至 68 毫秒的排氣節奏。無法核實 SW 配置。 | 冷車先略加快，再回到 373 cc 版本的怠速。 |
| Yamaha DT125 氣冷版 | [腳發，0:08](https://www.youtube.com/watch?v=_Lt2Kik9m9o&t=8s) 先有踩踏撞擊與不均勻低頻，之後才明顯補油，年份不明。[另一台冷車](https://www.youtube.com/watch?v=aeSaoZKXL50)的排氣管外觀有差異。 | 第一串強弱拍拉開，保留回彈，不採用另一台的排氣音色。 |
| 2025 Honda XR650L | [同年冷車，0:06](https://www.youtube.com/watch?v=meRQsHDZ31g&t=6s) 操作聲和風聲之後，短促帶轉、連續重拍與提高的怠速清楚可辨，後段有約 65 至 67 毫秒週期。 | 收短原先偏長的帶轉，保留較長的冷車快怠速。 |
| 2025 GASGAS EC 300 | [2024 TBI 展車，0:14](https://www.youtube.com/watch?v=87KNPDOrj4M&t=14s) 人聲間能聽到短齒音和快速接火，之後立即補油。 | 參考前一年車的瞬變，初段稍疏，回穩時間比 TE 300 短。 |

## 0.1.0 全車系冷車與熱車發動

車庫的「規格與曲線」可比較每款車的冷、熱發動。自 0.2.0 起，所有路線第一次按 E 採用冷車，途中熄火重新發動與洗車離場採用熱車。這是依情境選擇的聲音，沒有模擬缸溫、電瓶衰退或發動失敗。一般「聽聲浪」仍從補油開始。

### 這次重新聽辨的五段影片

以一般速度播放，對照短促機械聲、高頻起伏與持續排氣出現的先後。以約 10 毫秒為一段，比較同一片段內的音量和相鄰取樣差值，協助定位瞬變。錄音的自動增益、剪接與背景聲會改變峰值，不能把每個峰當成一次壓縮或點火。下列時間只供回看，遊戲未收錄影片音軌。

| 片段 | 可辨識的變化 | 如何套用 |
| --- | --- | --- |
| [Honda CRF300L ABS 冷車，0:12 起](https://www.youtube.com/watch?v=6EBpnmnrMck&t=12s) | 開關聲與細微高音後有停頓。約 0:19 起，亮音斷續起伏約 0.8 秒，才接上連續的低頻。 | 排除等候操作的空白。冷車帶轉安排六個不等距的強峰，熱車縮為三個。 |
| [BMW R 1250 GS 原廠排氣段，0:22 起](https://www.youtube.com/watch?v=j1-a2BNvpaA&t=22s) | 可辨三組高頻短響，前後間距各約 0.2 秒，接著是連續低音。 | 取影片中標示原廠管的冷車段，帶轉約 0.45 秒，接火後兩缸交替。 |
| [Honda XR400R，0:13 起](https://www.youtube.com/watch?v=BoiaCetJr9s&t=13s) | 準備動作有分散的金屬聲，約 0:19 一次較重的機械聲後很快接上低頻。 | 只取成功的一踩，讓踏桿回彈延續到接火。最後的短響不足以量出完整踩踏時間。 |
| [KTM 450 Rally Factory Replica 開箱，2:47 起](https://www.youtube.com/watch?v=S3LGkfEnoKs&t=167s) | 第一次短帶轉後停下。約 2:51 第二次帶轉，約 0.65 至 0.74 秒後低頻持續。 | 只參考第二次。影片車款早於遊戲的 2025 年式，無法確認當時缸溫。 |
| [2022 Sherco 300 SE，2:23 起](https://www.youtube.com/watch?v=u7bsAUsmWgw&t=143s) | 約 2:25 出現短促機械聲，幾拍較強，隨後密集排氣強弱交錯。 | 取相對節奏，第一拍邊界不清。化油器配置依 2025 年手冊，冷、熱差異為推估。 |

[KTM 300 EXC 2024 手冊](https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-23)、[Husqvarna TE 300 2024 手冊](https://www.manuals.co.uk/husqvarna/te-300-2024/manual?p=23)和 [GASGAS EC 300 2025 手冊](https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual)都提到冷車啟動裝置。0.1.1 起，三款 TBI 的冷車初次燃燒先比熱車疏，再加快到比熱車密，最後逐漸回到怠速。TE 採相鄰年式資料作輔助。手冊能說明冷、熱起動條件有別，無法證明三車的實際秒數或聲音高低。

### 19 款車的發動設定（0.1.1 更新）

每格均為**冷車 / 熱車**，單位為毫秒。「帶轉」由發動事件算到首次燃燒，腳發車包含踩踏。「首拍間距」是接火後前幾拍的目標間距。「回穩」從接火起算，結束後交給一般怠速。啟動器的強峰與引擎燃燒分開計時。洗車離場另有[開關操作的前置時間](#0053-洗車間機械聲)。

各車連結用於核對機構、行程型式或怠速。其餘 14 款沿用[既有影片聽辨與逐車限制](#逐車調音紀錄)，再依車型資料設定節奏。**表中數字都是遊戲合成參數**，不能視為原廠規格或逐車冷熱實測。

| 車款與參考資料 | 方式 | 帶轉 | 首拍間距 | 回穩 | 聲音處理 |
| --- | --- | ---: | ---: | ---: | --- |
| [Honda CRF300L](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_crf300l_la_owner_s_manual.pdf#page=137) | 電發 | 818 / 382 | 66 / 78 | 1220 / 320 | 手冊給出怠速基準。冷車保留較長的分段帶轉，接火後先快再慢。 |
| [Yamaha YZ250F](https://global.yamaha-motor.com/jp/news/2023/0830/yz450f.html) | 電發 | 365 / 253 | 69 / 64 | 854 / 296 | 參照同年 50 週年版的連續重發。第一串排氣拍距略長，再加速回穩。 |
| [KTM 300 EXC](https://www.ktm.com/en-us/2024-enduro-range-press-kit.html) | 電發 | 316 / 226 | 45 / 41 | 1030 / 320 | TBI 二行程。短促電發和第一串脈衝之後由玩家控制補油。 |
| [Suzuki DR-Z400S](https://suzukicycles.com/DualSport/2024/DR-Z400S) | 電發 | 846 / 416 | 66 / 87 | 2190 / 465 | 化油器與自動減壓。阻風門冷發帶轉分明，接火後有一段較快的怠速。 |
| [Kawasaki KLX230](https://content2.kawasaki.com/contentstorage/kmc/products/7788/pressrelease/2020-kawasaki-klx230-new-model-press-release.19611144234.pdf#page=2) | 電發 | 472 / 356 | 78 / 69 | 1180 / 286 | DFI 電發。預壓聲和帶轉分開計時，接火後前幾拍稍慢。 |
| [BMW R 1250 GS](https://www.press.bmwgroup.com/india/article/attachment/T0291519EN/432798#page=24) | 電發 | 448 / 285 | 37 / 51 | 1330 / 390 | 水平對臥雙缸。較淺的起伏接上兩缸交替發聲，低頻延續。 |
| [Honda CRF150L](https://imagewebsite.astra-honda.com/uploads/download/fa-honda-flyer-crf150-a4-bk-01-1-28072025-064859.pdf#page=2) | 電發 | 558 / 296 | 87 / 83 | 1280 / 344 | 原車兼具電發和腳發。遊戲採電發，接火後從較弱的第一拍漸漸加快。 |
| [Yamaha XG250 Tricker](https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html) | 電發 | 435 / 318 | 71 / 81 | 1620 / 340 | DG32J 的機械短響之後拍點較密，再逐漸收回一般怠速。 |
| [Honda XR400R](https://global.honda/jp/news/1997/2970703.html) | 腳發 | 326 / 284 | 74 / 81 | 1120 / 426 | 一踩後有棘輪回彈與厚重的第一拍，沒有起動馬達。 |
| [Yamaha Serow 250](https://global.yamaha-motor.com/jp/news/2018/0725/serow.html) | 電發 | 498 / 367 | 74 / 92 | 1330 / 399 | 2018 年式。機械短響後逐漸回到較疏的排氣拍點。 |
| [Hartford VR150H](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85810a2a) | 電發 | 504 / 410 | 110 / 110 | 1480 / 545 | [起動馬達零件與近錄](#0059-哈特佛-vr150h-電發)保留四組強峰，初段先加長拍距再收短。 |
| [Yamaha YZ125](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ125LC/Factsheets/2024-YZ125LC_en.pdf#page=4) | 腳發 | 235 / 208 | 42 / 34 | 828 / 290 | 競技二行程。短踩、回彈後先有較疏的幾拍，不模擬騎士反覆補油。 |
| [KTM 390 Adventure](https://www.ktm.com/en-us/models/1001532742/2024-ktm-390-adventuresw/technical-specifications.html) | 電發 | 431 / 319 | 79 / 74 | 1110 / 319 | 2024 SW。舊款原聲的帶轉快速，初段略有抬轉。 |
| [Yamaha DT125](https://www.japanmotors.com/yamaha/media/brochures/DT125%20brochure.pdf#page=3) | 腳發 | 320 / 265 | 71 / 58 | 1370 / 530 | 氣冷腳發版。保留電門聲、回彈、疏密不一的頭幾拍。 |
| [Honda XR650L](https://powersports.honda.com/motorcycle/dual-sport/xr650l/2025/xr650l) | 電發 | 554 / 365 | 88 / 94 | 2180 / 554 | 大單缸先有機械短響，之後排氣持續加快，冷車保留明顯的快怠速。 |
| [GASGAS EC 300](https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html) | 電發 | 346 / 243 | 49 / 43 | 1040 / 338 | 參考 2024 同代 TBI 車。接火後加速比 TE 300 短。 |
| [Husqvarna TE 300](https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html) | 電發 | 267 / 223 | 54 / 43 | 1740 / 398 | 從金屬短響過渡到疏密不等的頭幾拍。冷車先加快再穩定，熱車縮短過程。 |
| [KTM 450 Rally](https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual) | 電發 | 650 / 354 | 44 / 51 | 1150 / 338 | 依 2025 Replica 手冊轉載本核對。冷車參考較早年份成功發動的節奏。 |
| [Sherco 300 SE Factory](https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86) | 電發 | 329 / 291 | 36 / 33 | 1270 / 384 | 2025 年手冊列 KEIHIN PWK 36 化油器。接火後頭七拍有強弱差，回穩較慢。 |

四行程單缸每兩轉一次燃燒，二行程單缸與水平對臥雙缸合計每轉一次。試聽儀表以同一換算方式顯示接火轉速。遊戲把第一拍的強弱、初期節奏和後續轉速分開處理，騎乘中補油或接合傳動時，轉速會跟隨動力系統。

## 0.0.60 車庫與騎乘聲浪

車庫先前的怠速主音量為 0.26，試聽與騎乘為 0.53。第一人稱另加了低通濾波，調高進氣及機械聲，減少排氣與啟動馬達聲。這些差異會讓同一輛車在切換畫面後聽起來像換了排氣管。

現在車庫、試聽及騎乘共用 0.53 的音量基準與同一套進排氣混音。空檔無油門時使用零負載。試聽喇叭與方向燈時仍暫時壓低引擎音，洗車設備和捲門則另調音量。騎乘時仍依檔位、抓地、爬坡負載與收油改變聲浪，胎噪、風雨及其他車輛另行混音。

[引擎測試](../check.mjs)以固定初始相位，在 44.1 與 48 kHz 比較 16 款車的怠速及加速，逐一檢查兩聲道取樣值。[瀏覽器測試](../garage-audio-test.cjs)另外確認主音量、實際輸出、靜音與回到怠速。比較範圍是相同輸入下的遊戲音訊，沒有拿實車分貝值作校準。

## 熄火與重新發動

| 實車參考 | 聽辨重點 | 遊戲對應 |
| --- | --- | --- |
| Suzuki 離合器教學 [5:42](https://www.youtube.com/watch?v=lWrBFN0mGLQ&t=342s) 和 [9:09](https://www.youtube.com/watch?v=lWrBFN0mGLQ&t=549s) | 放離合器後，原本連續的排氣聲突然中斷，伴隨短促的機械聲。第二段可聽到停轉、再次帶轉和怠速恢復。 | 入檔低速停住、離合器接合後，最後幾拍的間隔逐漸拉長，接著出現短暫的頓挫和回彈。 |
| [KTM 390 Adventure 1:03](https://www.youtube.com/watch?v=gMT3ohqb3wE&t=63s) | 補油後有不規則的幾拍，接著停轉。影片在處理一輛有故障的車。 | 僅參考停轉尾音。遊戲不會因這個案例，讓正常補油的 390 隨機熄火。 |
| [Honda CRF300L Rally 原廠管 0:10](https://www.youtube.com/watch?v=Au--DH-6IiU&t=10s) | 起動馬達有幾次短促的快慢起伏，點火後接上規律的單缸聲。 | 四行程單缸的電發以壓縮負載調變馬達轉速。Rally 版用於比較啟動節奏。 |
| [BMW R 1250 GS 原廠管 0:22](https://www.youtube.com/watch?v=j1-a2BNvpaA&t=22s) | 快速帶轉，接著低頻引擎聲變得連續。 | 較短的電發聲，著火後回到水平對臥雙缸交替點火的節拍。 |
| [Yamaha YZ125 0:33](https://www.youtube.com/watch?v=p-PWegVXEFw&t=33s) 和 [0:50](https://www.youtube.com/watch?v=p-PWegVXEFw&t=50s) | 可比較踩動、回彈和已運轉的二行程聲音。影片拍攝的是 2012 年車款。 | 一次踩發帶動曲軸，省去電動馬達齒輪聲。遊戲假設熱車一次成功。 |

**車型依據**　腳發組包含 [Honda XR400R](https://global.honda/jp/news/1997/2970703.html)、[Yamaha YZ125](https://global.yamaha-motor.com/jp/news/2021/0730/yz125.html) 及 [氣冷 DT125](https://global.yamaha-motor.com/business/omdo/products/dt/)。其餘 13 款在遊戲中選用電發，車型資料可對照 [Honda CRF300L 規格](https://www.honda.co.uk/motorcycles/range/adventure/crf300l/specifications.html) 和 [Hartford VR-150 起動馬達零件圖 E7](https://www.hartfordbuy.com.tw/zh-TW/part/part-assy-list?id=12)。配備會因市場及年式而異。

### 洗車間進出場

入口初始開啟，車尾通過才放下鐵捲門。進場時持續使用當前車款的怠速，車輪停穩才切斷點火。遊戲把停妥後的熄火與帶檔低速熄火分開處理，前者從怠速收尾，保留短促的機械回彈。洗車期間保持引擎靜音。選「去越野」時出口捲門升起，引擎重新起動。車子等到門全開、接火至少 130 毫秒後才駛離。按下離場時若車子尚未停妥，直接帶著怠速返回。

- [Honda CRF300L 手冊](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2021_crf300l_owner_s_manual__2_.pdf#page=50)、[BMW R 1250 GS 手冊](https://manuals.bmw-motorrad.com/manuals/BA-Extern/IN/BA-INTERNET-COM/PDF/R_0M01_RM_0620_R1250GS_01.pdf#page=142)與 [KTM 300 EXC HARDENDURO 開關圖](https://sparepartsfinder.ktm.com/ComponentGroupTemplate/PrintComponentGroupTemplate/68056?culture=en&modelidentifier=1003029342&tenantId=1#page=1)用來核對起動控制。遊戲沿用下表的各車熱車時間，電發車保留繼電器和齒輪帶轉。腳發車則保留踩踏、壓縮和回彈，可對照 [XR400R 冷車發動](https://www.youtube.com/watch?v=uWMmNhDrsZ4)及 [YZ125 實車影片](https://www.youtube.com/watch?v=p-PWegVXEFw)。冷車影片只供動作參考。
- [CRF300L 車主描述的熄火尾音](https://www.reddit.com/r/CRF300L/comments/1gz1ooy)只作單一案例參考。機械回彈的成因及音量無法由該描述驗證。遊戲沿用原有 16 組引擎聲，調整停轉尾音長度、起動聲增益和動畫時點。音量及時長屬遊戲調音，未擷取影片聲音或新增實車錄音。

### 0.0.59 哈特佛 VR150H 電發

在車庫選擇 **哈特佛 VR150H → 規格與曲線 → 電發試聽**，按「冷車」或「熱車」即可比較。兩段共用騎乘時的按鈕、起動馬達與引擎聲，聽到怠速後會自動結束。原來的「聽聲浪」仍從補油起播。

**找到的實車片段**　[@goldenkoirala3257《Vr 150 1 tab start》](https://www.youtube.com/shorts/V3l5OPBtDbc)約第 3 秒能看見手指按向右把手下方的按鍵，接著可聽見短促的起動聲和連續的低頻運轉聲。這是本次最連貫的一段。片頭有其他引擎聲，無法單獨辨認按鈕接點，也無法確認拍攝地、H 版、排氣配置或車溫。**目前仍缺可核實台灣原廠 VR150H 同車冷、熱對照的完整錄音。**

| 台灣資料 | 能核對的內容 |
| --- | --- |
| [貳輪嶼南台中店 VR150H](https://www.youtube.com/shorts/Al2yHJT_gEw) | 頭罩可見 VR150H，後半段有人踩發並提及拉阻風門。用於辨別起動方式，不採用踩發的時間或聲音。 |
| [老巴《VR150：打不死的蟑螂》](https://www.youtube.com/watch?v=xGjgpMMyO3k&t=14s)、[Tako BlueRinged《第一次騎越野車 vr150!》](https://www.youtube.com/watch?v=Xi6My2mg2zc&t=1s) | 前者抽查的片段是越野行駛或車身近景，後者開頭已經運轉。後者低轉時約 110 毫秒的拍距只用於核對接火之後的節奏。 |
| [哈特佛 C3 手柄拉桿、開關與導線](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858757f9)、[台灣車主對 VR-150H 左把手的說明](https://www.mobile01.com/topicdetail.php?f=655&p=2&t=700872) | 原廠列出阻風門線 0130336000，車友提到手動阻風門與冷車發動。這支持區分冷熱起動情境，無法從中得到兩者的時間差。 |
| [2002 年 VR150H 試駕](https://forum.jorsindo.com/thread-2486685-1-1.html)、[原廠 E7 起動機構](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85810a2a) | 右把手啟動鈕、起動馬達與減速齒輪，作為按鍵、帶轉和接火分段的依據。 |

**量測方式**　對同一次起動重播兩次，沿用下節 24 kHz、每 5 毫秒比較高低頻能量的方式。以帶轉前緣明顯升起的高頻峰為零點，較強的四個峰分別約在 50、145、240、335 毫秒與 55、145、240、335 毫秒。高頻快速減弱，約 410 毫秒後出現第一個明顯低頻峰。接下來數拍的間距約 110～130 毫秒，之後縮至約 100～110 毫秒。這些峰值用來對齊強弱與速度變化，無法直接認定為曲軸壓縮次數、精確點火時刻或原廠怠速。

| 遊戲情境 | 帶轉設定 | 接火後的處理 |
| --- | --- | --- |
| 熱車試聽、騎乘失速後按 E、洗車後駛回車庫 | 410 毫秒，四次強弱起伏 | 約 0.55 秒回到遊戲怠速 |
| 冷車試聽、新手教學首次按 E | 504 毫秒，多一次起伏 | 約 1.48 秒回到遊戲怠速 |

0.0.59 取 94 毫秒作為帶轉聲強峰的間距，降低起動機低頻，最後 42 毫秒收掉齒輪聲。當時收油接火先以約 118 毫秒一拍起步（0.1.1 複查後改為 110 毫秒），再漸進回到遊戲的 1,450 rpm。補油會直接跟隨騎乘轉速。冷車多一拍與回穩時間都是為了比較聽感而設的估值，沒有模擬實際缸溫、增加起動失敗或限制操作。洗車離場沿用門片動畫的按鈕提前量。所有聲音均沿用遊戲既有素材與引擎模型，未收錄影片音軌。

### 0.0.58 哈特佛 VR150H 電發與停轉

這次找到台灣車主的 **VR150 停轉片段**。影片一開始引擎已在運轉，沒拍清楚熄火時的開關動作。仍缺一段能確認為台規 VR150H，且引擎和排氣管均維持原廠，從按下電發、接火、穩定怠速連續錄到熄火的近錄。遊戲只採用可辨認的節奏，沒有收錄影片音軌。

| 影片 | 聽辨與取捨 |
| --- | --- |
| Ching 蔡《曾經的VR150》[原地運轉](https://www.youtube.com/watch?v=0FM9LWgaKYs&t=23s)與[片尾停轉](https://www.youtube.com/watch?v=0FM9LWgaKYs&t=34s) | 補油回落後，低頻脈衝消失，隨後有一聲較高的短響，環境聲仍持續。片名只寫 VR150，無法確認年份、H 版或排氣管狀態。採用相對間距，短響可能包含手部操作或其他現場聲。 |
| [《虎頭山 越野 VR150》開頭](https://www.youtube.com/watch?v=UqLydDRrUms)與[潘宥丞《VR150烏溪堤防越野》](https://www.youtube.com/watch?v=lp-_hGArURw) | 虎頭山片中車子帶油駛離時拍點變密，保留補油時縮短拍距的反應。烏溪片段以行駛為主，兩者都無法核實電發時長。 |
| [M《VR150? 好車》約 0:14](https://www.youtube.com/watch?v=t3ng6t3sIpQ&t=14s)、[邱子銓《VR150 大整理 (1)》](https://www.youtube.com/shorts/2hiOZePMVLw) | 倒車現場有其他車的引擎聲和人聲，整修片有拆件照片。兩者都未用於熄火調音。 |

**片尾怎麼量**　把同一段影片播放兩次，將 24 kHz 左右聲道平均，每 5 毫秒比較低頻與高頻能量。低頻使用約 256 Hz 的一階低通，高頻取扣除約 2 kHz 低通後的殘差。兩次播放的最後兩個明顯低頻峰分別相隔約 145、140 毫秒。從最後低頻峰往後 60 至 380 毫秒找最強高頻峰，分別落在約 125、130 毫秒處。這是同一次停轉的重複量測，無法據此推算開關延遲、絕對轉速或短響來自哪個零件。

**套用到遊戲**

- **停車熄火**　最後一次點火後約 142 毫秒安排低響，再過 128 毫秒保留一聲較輕、較短的高頻聲。從最後一次點火起算，斷電後不再多點火。帶檔失速沿用原本較短的拖停聲。
- **按 E 發動**　[台灣 2002 年 VR150H 試駕](https://forum.jorsindo.com/thread-2486685-1-1.html)拍到右把手分設啟動鈕和熄火開關。哈特佛 [E13 零件表](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-8584e600)列有起動開關組 1241212000 及 CDI 0132702000，[E7](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85810a2a)列有馬達與齒輪。騎乘時通過發動判定後，沿用車庫的按鍵和馬達聲。按鍵先響，約 19 毫秒後接上馬達，接火前 42 毫秒逐漸收聲。若音檔尚未解碼，立即沿用引擎模型，之後不補播。
- **接火與怠速**　維持上版估計的熱車帶轉 378 毫秒、收油接火頭兩拍約 110 毫秒，以及 1,450 rpm 怠速。按鈕和馬達的相對音量與時間是遊戲混音設定，原廠零件表只用於確認機構。

可用 `node check.mjs` 檢查 44.1 與 48 kHz 的接火、補油、停轉與靜音。測試會在不同怠速相位斷電，量測引擎輸出的兩次低頻峰及後續高頻短響。

### 0.0.57 哈特佛 VR150H 起停聲

目前仍找不到能同時確認台灣 VR150H、原廠引擎與排氣管，並且從按下電發、接火、怠速連續錄到斷電停轉的清晰片段。以下只用影片判讀節奏與操作情境。遊戲沿用既有的聲音模型及開關、馬達音檔，未收錄影片音軌。

| 來源 | 能辨認的內容 | 採用範圍 |
| --- | --- | --- |
| [Tako BlueRinged，第一次騎越野車 VR150，約 0:01–0:06](https://www.youtube.com/watch?v=Xi6My2mg2zc&t=1s) | 車旁低轉，開頭引擎已在運轉。將播放聲音按每毫秒計算均方根，逐秒比較 52–125 毫秒的自相關峰值，五段分別約 111、109、110、109、112 毫秒。 | 只把約 110 毫秒當作低轉節奏的參照。現場有風聲及其他聲音，無法由此確認車型後綴、原廠狀態或起動時間。 |
| [AkimasaDO，龜山爬坡，約 0:03–0:12](https://www.youtube.com/watch?v=W5etpatMmqE&t=3s) | 引擎已有連續拍點，帶油後拍點變密，車輛往坡上駛離。 | 用於區分原地低轉及補油。車輛遠離造成的音量下降不當成熄火。 |
| [邱子銓，三期 VR150 保養，約 0:45](https://www.youtube.com/watch?v=faqkSH53KK8&t=45s)及[過戶整備](https://www.youtube.com/watch?v=n0_iuP8KwYc) | 前者可見汽缸洩漏測試表及檢驗資料，後者有配樂及拆車照片。 | 僅供車系辨識。另排除[註明配樂的台北騎乘片](https://www.youtube.com/watch?v=xZgeg-tKTNU)、[改裝引擎試發](https://www.youtube.com/watch?v=LrfbU7Uli5Y)及[故障車維修中的異音](https://forum.jorsindo.com/thread-2558113-1-1.html)。 |

**車型核對**　[台灣 2002 年 VR150H 試駕](https://forum.jorsindo.com/thread-2486685-1-1.html)列為四行程 OHV 單缸。哈特佛原廠 [E7 起動機構](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85810a2a)列有馬達、減速齒輪及起動齒輪，[E12](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-858444c2)列出化油器，[C27](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-8596b77a)列出 CDI。零件表能核對機構，無法提供實際起停的音高和時長。

- **發動**　使用電發，維持熱車帶轉 378 毫秒。接火前最後 42 毫秒逐漸收掉齒輪聲和洗車間的獨立馬達聲。收油時先用約 110 毫秒的間距銜接頭兩拍，再回到遊戲設定的 1,450 rpm，平均每拍約 83 毫秒。補油時依騎乘轉速縮短間距。
- **熄火**　停車斷電與帶檔失速後都停止下一拍燃燒，讓排氣管內原有的餘音消退。機械聲依斷火時的轉速與曲軸位置調整，低轉拖停的回彈較輕。洗車間保留兩聲相隔 68 毫秒的設定。
- **限制**　將運轉中的低轉節奏用於接火過渡屬於遊戲設計。帶轉、卸載、回彈與正常怠速仍是估值。這次只調整 VR150H 音效，騎乘物理及其他車款的起停設定維持原樣。

### 0.0.54 起動與停機複核

判斷停機時先聽排氣是否消失，再看是否還有連續的環境音或操作聲。若錄影在引擎運轉中斷掉，就只採用先前的低轉節奏。以下時間是方便重聽的索引。遊戲中的毫秒數、增益與音高是模擬參數，錄音距離、風噪、改裝及拍攝環境都會影響結果。

| 車款 | 影片及可聽辨範圍 | 本版套用 |
| --- | --- | --- |
| Honda CRF300L | [2023 ABS 冷車約 0:12 起](https://www.youtube.com/watch?v=6EBpnmnrMck&t=12s) 可聽到操作聲、短暫高音、停頓及連續幾拍馬達帶轉，接火後很快穩定。[末段](https://www.youtube.com/watch?v=6EBpnmnrMck&t=48s) 仍在怠速。 | 熱車帶轉調至 382 毫秒，壓縮起伏較明顯，第一拍稍強。略去冷車等待，保留原有熄火設定。 |
| Honda XR650L | [拆除消音器前約 0:09 起](https://www.youtube.com/watch?v=QlwK8Xgq-84&t=9s) 近錄可聽到幾次補油回落，排氣停下後有短響及較重的一聲，隨後仍有說話聲。 | 洗車斷電後收短第一聲低頻，第二響相隔 154 毫秒。未將拆除後的音色混入。 |
| Yamaha Serow 250 | [DG17J-006 約 1:54 起](https://www.youtube.com/watch?v=zfgA-bKFgHU&t=114s) 收油後有間隔較大的兩聲，其後仍有操作聲和風聲。[另一輛 DG17J-000](https://www.youtube.com/watch?v=Qlf9Cy0y_q0&t=39s) 則一直運轉到片尾。 | 停車時兩響相隔 226 毫秒。鏡頭未確定每聲的機械來源，騎乘失速沿用較短的原設定。 |
| Suzuki DR-Z400S | [2004 年車約 2:59 起](https://www.youtube.com/watch?v=dr6EX0WEZEU&t=179s) 機件聲密集，接近片尾仍有連續低轉。搭配下表原廠管冷車片判斷。 | 接火後第一拍稍重、第二拍稍弱，縮短抬轉持續時間。未採用[故障車的金屬敲擊聲](https://www.youtube.com/watch?v=2U5ayks2crQ)。 |
| Hartford VR150H | [車主近錄](https://www.youtube.com/watch?v=ztlgxzTHfD4) 開頭已在運轉，[約 0:21 起](https://www.youtube.com/watch?v=ztlgxzTHfD4&t=21s) 連續補油後迅速回落，低轉仍有細密機件聲。[台灣展示車](https://www.youtube.com/shorts/Al2yHJT_gEw) 可比對車款，仍缺同年式原廠車完整的發動、斷電近錄。 | 參照[原廠 E7](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85810a2a) 的減速齒輪、馬達及起動齒輪，略強化帶轉結束的齒輪短響，收斂抬轉和停機回彈。洗車第二響間隔 68 毫秒屬推估。[E10](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85830b16) 也列有起動桿，本遊戲選擇電發。 |

另核對 [BMW R 1250 GSA 冷車片尾](https://www.youtube.com/watch?v=shKb23RGuTk&t=140s)，補油後仍可聽到怠速，不能由影片結束推斷斷電時刻。以上片段只供聽辨，網站沒有收錄 YouTube 音軌。

### 0.0.53 洗車間機械聲

本版為開關、電發馬達和腳發桿各製作一個獨立音檔，使用 Sound 生成後剪輯。16 款車共用這三個素材，依車型調整音量、音高和啟動時間，再混入各車原有的壓縮、點火和排氣聲。停車時先聽見按鍵聲，再切斷點火。回程的電發聲在接火時淡出，腳發桿則可在接火後繼續回彈。

這次另試聽了 BMW R 1250 GSA 和 XR400R 的冷車片段。前者可聽到起動後連續的引擎拍點，後者在解除減壓、找到壓縮位置後，能聽到機械輕響和一次有力的踩發。遊戲取最後一次成功起動的節奏。其餘影片依既有聽辨紀錄、公開標題與說明、車型資料交叉比對。無法從這些資料逐車量出按鈕音高或熄火音量。

以下保留舊版設定供比較。0.2.0 已移除這組提前播放的開關聲，操作聲改由引擎取樣時鐘控制。下表的間隔指舊版洗車離場時，從開關聲到引擎起動程序開始的毫秒數。0.1.0 的電發馬達另有 12 至 32 毫秒的接合間隔。直接踩發的車款沒有起動按鍵聲。各車帶轉時長另列於[逐車調音紀錄](#逐車調音紀錄)。

| 車款 | 離場起動 | 間隔（毫秒） | 補充依據與取捨 |
| --- | --- | ---: | --- |
| Honda CRF300L | 按鈕＋電發 | 85 | [2023 ABS 冷車](https://www.youtube.com/watch?v=6EBpnmnrMck)與下表 Rally 版交叉參照。短按後以中等速度帶轉，不重現冷車預備時間。 |
| Yamaha YZ250F | 按鈕＋電發 | 60 | [2019 實車測試](https://www.youtube.com/watch?v=7viOKeYKszM)與下表同年式啟動片段。採四行程 F 版，按鈕短，馬達聲較亮。 |
| KTM 300 EXC | 按鈕＋電發 | 58 | [300 EXC TBI](https://www.youtube.com/watch?v=MaikbR5cX2Q)及上方 KTM 開關圖。縮短按鈕與馬達間隔，第一拍後快速收掉齒音。 |
| Suzuki DR-Z400S | 按鈕＋電發 | 110 | [DR-Z400 多款排氣比較](https://www.youtube.com/watch?v=-rGHAgbTyb4)只能區分排氣差異。以原廠管冷車片的壓縮起伏為主，馬達偏低、帶轉較長。 |
| Kawasaki KLX230 | 按鈕＋電發 | 83 | [Kawasaki 快速指南](https://www.youtube.com/watch?v=ZLjmHbHmXKQ)核對車系操作。配合下表展示車的起伏，開關較輕，電發略亮。 |
| BMW R 1250 GS | 按鈕＋電發 | 95 | [GS 起動與怠速](https://www.youtube.com/watch?v=wvxJd3ITsCk)及 [GSA 冷車 0:47 起](https://www.youtube.com/watch?v=shKb23RGuTk&t=47s)。壓低短促的馬達聲，讓雙缸排氣接手。Adventure 版僅作旁證。 |
| Honda CRF150L | 按鈕＋電發 | 125 | [GridOto 試騎](https://www.youtube.com/watch?v=15Jy0SO_OL0)與下表近車操作聲。採電發，按鍵後留較長空隙，帶轉較輕。 |
| Yamaha XG250 Tricker | 按鈕＋電發 | 105 | [DG16J 噴射版](https://www.youtube.com/watch?v=TIuGhE6S9xw)核對車型。依下表噴射版片段保留起動前短響，熱車略去長時間電門準備。 |
| Honda XR400R | 直接腳發 | — | [Honda 手冊](https://owners.honda.com/assets/OWNERLINK/model/own_man/powersports/2004/2004_XR400R.pdf#page=43)與[冷車示範 0:44 起](https://www.youtube.com/watch?v=uWMmNhDrsZ4&t=44s)。按住熄火鈕停機。回程只踩發，壓縮感較重，省略冷車多次預踩。 |
| Yamaha Serow 250 | 按鈕＋電發 | 118 | [DG17J 起動](https://www.youtube.com/watch?v=Qlf9Cy0y_q0)及下表另一輛車的片尾。開關與馬達聲間隔較大，保留帶轉末段的負載變化。 |
| Hartford VR150H | 按鈕＋電發 | 97 | [原廠 VR-150 起動馬達](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85810a2a)與[車主林道影片](https://www.youtube.com/watch?v=1Fj-TWhNt9Y)。另參考 [VR150 電發片段](https://www.youtube.com/shorts/V3l5OPBtDbc)的帶轉節奏。按鈕提前量供過場動畫使用。 |
| Yamaha YZ125 | 直接腳發 | — | [Yamaha 手冊](https://www.yamahacity.com.au/pub/4a02c700/editor-uploaded-file/YZ125%20OWNERS%20SERVICE%20MANUAL.compressed.pdf#page=21)與[二行程實車展示](https://www.youtube.com/watch?v=W7tq1eE5QXA)。按住熄火鈕，回程直接踩發。踏桿聲最短，回彈與首拍交疊。 |
| KTM 390 Adventure | 按鈕＋電發 | 75 | [2020 原廠排氣](https://www.youtube.com/watch?v=WmG3COTVg94)與下表展示車。短按後齒音靠前，接火即淡出，排除故障車的拖轉。 |
| Yamaha DT125 | 電門＋腳發 | 145 | [氣冷版規格](https://www.japanmotors.com/yamaha/media/brochures/DT125%20brochure.pdf#page=3)與下表腳發片。遊戲保留電門聲，跟著一次踩發。[1983 LC](https://www.youtube.com/watch?v=ZilykcMAIOQ)為不同版本，未用來校準音色。 |
| Honda XR650L | 按鈕＋電發 | 130 | [起動馬達拆解](https://www.youtube.com/watch?v=cQ_-LRWeQU8)與下表冷車片。大單缸採較低沉的長帶轉，略去失敗重試。 |
| GASGAS EC 300 | 按鈕＋電發 | 56 | [2024 EC 300 起動](https://www.youtube.com/watch?v=87KNPDOrj4M)及[原廠 GP 整備影片](https://www.youtube.com/watch?v=m43FO_23V_Q)。GP 影片只作同系參考。採輕按、短促電發，保留二行程第一拍。 |
| Husqvarna TE 300 | 按鈕＋電發 | 53 | [車型資料](https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html)。遊戲按鈕間距採估值。 |
| KTM 450 Rally | 按鈕＋電發 | 64 | [車型資料](https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual)。遊戲按鈕間距採估值。 |
| Sherco 300 SE Factory | 按鈕＋電發 | 49 | [車型資料](https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86)。遊戲按鈕間距採估值。 |

### 逐車調音紀錄

下表列出遊戲的**熱車重啟帶轉時間**和**停轉後機械聲出現時間**，單位皆為毫秒。後者從騎乘時進入熄火狀態起算，不含熄火前轉速被拖低的時間。停妥進入洗車間時，尾音播放速度依二行程、水平對臥雙缸、四行程單缸分別調為 86%、67%、72%。兩欄都是為了遊戲操作與聽感設定的參數，不能當作實車量測結果。影片連結從事件附近開始，停機、負載熄火、冷車發動與穩定運轉分開判讀。未聽清的停轉依上表的離合器負載示範、該車低轉節拍和引擎結構推估。

| 車款 | 帶轉 | 機械聲 | 影片、限制與遊戲處理 |
| --- | ---: | ---: | --- |
| Honda CRF300L | 382 | 62 | [Rally 版 0:10](https://www.youtube.com/watch?v=Au--DH-6IiU&t=10s) 短促帶轉有幾次快慢起伏。保留壓縮起伏，接火後平順降至怠速。 |
| Yamaha YZ250F | 253 | 51 | [2019 年車 0:17](https://www.youtube.com/watch?v=5xMOEPfAllE&t=17s) 啟動前先有零碎的操作聲，隨後一串較亮的帶轉聲迅速轉為密集排氣。取節奏，保留遊戲 2024 車款的怠速。 |
| KTM 300 EXC | 226 | 46 | [2024 TBI 1:04](https://www.youtube.com/watch?v=QjPc8TSSojo&t=64s) 配樂停止後有短而亮的帶轉聲，接上二行程脈衝和補油。加強第一拍，熄火時較快收尾。 |
| Suzuki DR-Z400S | 416 | 73 | [DR-Z400 原廠管冷車 1:55](https://www.youtube.com/watch?v=bLy2P6uyEz0&t=115s) 開阻風門後有明顯反覆的拖轉與突然接火。保留較重的壓縮感，縮短冷車等待。 |
| Kawasaki KLX230 | 356 | 56 | [2020 年展車 0:29](https://www.youtube.com/watch?v=yz5MOC26rGE&t=29s) 環境音後有幾個明亮、起伏明顯的馬達聲，接著很快穩定下來。拉長帶轉、加深壓縮起伏，縮短抬轉。與[原廠管低轉 1:02](https://www.youtube.com/watch?v=SRZkq1wG07Y&t=62s)交叉核對。 |
| BMW R 1250 GS | 285 | 80 | [原廠管 0:22](https://www.youtube.com/watch?v=j1-a2BNvpaA&t=22s) 接火很快。降低馬達起伏和回彈，低頻逐步交給左右缸交替的排氣聲。 |
| Honda CRF150L | 296 | 54 | [排氣比較 0:05](https://www.youtube.com/watch?v=uQZNhSI2CcY&t=5s) 先有開關聲和一段空隙，再有短促的馬達聲，接火後才補油。縮短帶轉，保留小單缸清脆的第一拍。 |
| Yamaha XG250 Tricker | 318 | 61 | [噴射版約 0:39](https://www.youtube.com/watch?v=VFFK9eUjWPE&t=39s) 持續的高音停止後有一段空隙，接著短促帶轉、清脆的機械聲、接火與補油。熱車重啟省去開電門準備，縮短帶轉並突出接火前的短響。參照 [DG32J 低轉](https://www.youtube.com/watch?v=0jpRKInHFGA&t=121s) 回穩。[DG16J 2:09](https://www.youtube.com/watch?v=TIuGhE6S9xw&t=129s) 運轉中切入配樂，停轉仍採推估。 |
| Honda XR400R | 284 | 78 | [實車示範 0:13](https://www.youtube.com/watch?v=BoiaCetJr9s&t=13s) 操作時有幾聲金屬輕響，踩下後轉為低沉的引擎聲。腳發組中壓縮阻力與接火力度最大。 |
| Yamaha Serow 250 | 367 | 72 | [DG17J 啟動約 0:07](https://www.youtube.com/watch?v=zfgA-bKFgHU&t=7s) 短暫機械聲後再帶轉，前幾拍較弱。[末段約 2:00](https://www.youtube.com/watch?v=zfgA-bKFgHU&t=120s) 收油後脈衝消失，短響分開。拉開回響間距。風噪、操作聲明顯，不能確定停機原因。[YSP 2:26](https://www.youtube.com/watch?v=U_co7Xy8ZXM&t=146s) 用於比對回穩節奏。 |
| Hartford VR150H | 410 | 60 | [電發片段與冷熱車設定](#0059-哈特佛-vr150h-電發)。 [車主標示 VR150H 的近車片](https://www.youtube.com/shorts/ztlgxzTHfD4) 可聽清連續補油間的快速回落和低轉的機械拍點。降低接火抬轉，保留輕微強弱差。[台灣林道 2:03](https://www.youtube.com/watch?v=1Fj-TWhNt9Y&t=123s) 混有配樂和風聲。起停仍依馬達零件圖與 OHV 單缸推估，不能確認兩車的排氣管配置相同。 |
| Yamaha YZ125 | 208 | 38 | [2012 車 0:33](https://www.youtube.com/watch?v=p-PWegVXEFw&t=33s) 可辨踩發及回彈。[0:50](https://www.youtube.com/watch?v=p-PWegVXEFw&t=50s) 低轉強弱拍明顯。縮短腳發行程聲，接火稍抬轉。 |
| KTM 390 Adventure | 319 | 68 | [馬來西亞展示約 2:10](https://www.youtube.com/watch?v=L1b_ySmlNN4&t=130s) 亮而短的齒音過後有數秒平穩怠速，之後才補油。縮短帶轉並減少自動抬轉。[故障車 1:03](https://www.youtube.com/watch?v=gMT3ohqb3wE&t=63s) 僅取停轉頓挫。 |
| Yamaha DT125 | 265 | 45 | [DT125 踩發](https://www.youtube.com/shorts/_Lt2Kik9m9o) 先有操作聲，幾拍不均的排氣後才拉轉。對照 [1975 DT125B](https://www.youtube.com/shorts/YB9BsMt1ExI) 的接火和[低轉近錄](https://www.youtube.com/shorts/aeSaoZKXL50)，前五拍強弱交錯，降低接火抬轉。年份與起動機構可能不同，遊戲氣冷版採腳發，未採用舊車的起動機構聲。 |
| Honda XR650L | 365 | 86 | [冷車約 0:11](https://www.youtube.com/watch?v=Gwdlemfi08E&t=11s) 第一串長帶轉後有間隔，再帶轉才接上重拍。取成功那次的壓縮起伏，省略失敗重試。未確認消音器，配樂不作音色依據。[原廠消音器 0:16](https://www.youtube.com/watch?v=QlwK8Xgq-84&t=16s) 以機械回響收尾，停機原因不明。 |
| GASGAS EC 300 | 243 | 49 | [2024 展示 0:13](https://www.youtube.com/watch?v=87KNPDOrj4M&t=13s) 介紹聲中可辨短促帶轉，接著快速補油，再落到密集低轉。縮短電發，保留首拍回應。 |
| Husqvarna TE 300 | 223 | 47 | [2025 試音段](https://www.youtube.com/watch?v=dA6jYvKE0BY&t=2473s)和 [2024 Pro 冷車](https://www.youtube.com/watch?v=A0O_xj2irNo)可辨識機械短響和接火。標準版熱車時長為估值。 |
| KTM 450 Rally | 354 | 61 | [較早年份 Replica 2:47 起](https://www.youtube.com/watch?v=S3LGkfEnoKs&t=167s) 參考第二次成功發動。2025 年式熱車與停轉採推估。 |
| Sherco 300 SE Factory | 291 | 51 | [2022 年車 2:23 起](https://www.youtube.com/watch?v=u7bsAUsmWgw&t=143s) 參考接火後強弱拍。2025 年式熱車與停轉採推估。 |

**0.0.41 的判讀範圍**　這輪補到 KLX230、Tricker、Serow 250、390 Adventure、DT125 與 XR650L 的起動或接火參考。能辨認起動不代表錄到了負載熄火。VR150H 仍缺可獨立辨認的起停，[台灣 VR150 展車](https://www.youtube.com/shorts/SeQBcQNWC1Q) 也沒有聽清馬達帶轉。因此這款只調整接火後回穩的部分。影片中的補油、失敗重試、背景音樂和剪接都排除。遊戲以熱車一次接火為準，依點火次數調整前幾拍強弱，隨玩家開油逐步交給油門控制。沒有將影片當成精確頻率、音量或毫秒的量測。

**合成與檢查**　[逐車參數](../src/data/voices.js)控制壓縮起伏、馬達齒音、接火力度、抬轉、停轉頓挫與回彈。音效由[遊戲引擎](../src/audio.js)即時計算，沒有重播影片音軌。引擎熄火後仍可聽見車流、風聲和雨聲。執行 `node check.mjs` 會以 44.1 和 48 kHz 檢查 16 款車的停轉、靜音、帶轉、點火、回穩與輸出峰值。

## 如何看影片

連結跳至觀察片段附近。先看鏡頭能否同時拍到排氣口和後方背景，再看油門與聲音的變化。管口在畫面外時，只用聲音判斷節奏。畫面裡看不出煙，只表示在當時光線及背景下無法辨認。遊戲採正常暖車狀態。沒有從影片擷取音檔放進遊戲。

| 車款 | 實車片段和限制 | 遊戲採用方式 |
|---|---|---|
| Honda CRF300L | [Rally 0:14](https://www.youtube.com/watch?v=Au--DH-6IiU&t=14s) 聲音圓而規律，標題畫面看不到出口。[林道 0:31](https://www.youtube.com/watch?v=y3g2V9nIJqw&t=31s) 有明顯風聲。 | 中性近透明。用四行程單缸節奏，保留換檔時的短暫落轉。 |
| Yamaha YZ250F | [原廠管對照 0:02](https://www.youtube.com/watch?v=4-MMMgBSCiY&t=2s) 聲音明亮、節拍快，尾端不完整。 | 中性近透明。高轉加強進氣和流速，與二行程 YZ125 分開。 |
| KTM 300 EXC | [2023 車尾 0:18](https://www.youtube.com/watch?v=RJeUN7et6kM&t=18s) 低轉每拍強弱不一。[2024 TBI 0:26](https://www.youtube.com/watch?v=8Yy6PVl7Tr0&t=26s) 連續補油，側面看不到持續濃煙，管件已改裝。 | 機油泵組，淡藍灰隨負載略增。後一段只比對補油反應。 |
| Suzuki DR-Z400S | [DR-Z400 0:08](https://www.youtube.com/watch?v=-rGHAgbTyb4&t=8s) 原廠管一段可聽怠速、補油、回落，出口周圍沒有明顯長煙柱。 | 中性近透明。保留化油器單缸偏厚的脈衝。 |
| Kawasaki KLX230 | [尾管近拍 1:06](https://www.youtube.com/watch?v=SRZkq1wG07Y&t=66s) 發動段節拍較快，管口旁未見明顯濃霧。 | 中性近透明。發動段的響度不套到熱怠速。 |
| BMW R 1250 GS | [尾管 0:24](https://www.youtube.com/watch?v=864WlhpuiUw&t=24s) 上下兩孔，低頻飽滿，出口輪廓清楚。[車載 1:36](https://www.youtube.com/watch?v=y_qCQporrww&t=96s) 可聽到負載改變。 | 中性近透明。兩缸交替、兩孔分流，總排氣量只計一次。 |
| Honda CRF150L | [手把 0:25](https://www.youtube.com/watch?v=uQZNhSI2CcY&t=25s) 短促兩次補油，沒有尾管視角。 | 中性近透明，煙色依結構推估。保留小排量單缸短脈衝。 |
| Yamaha XG250 Tricker | [2018 DG32J 2:06](https://www.youtube.com/watch?v=0jpRKInHFGA&t=126s) 晴天從車後看得到排氣口，怠速規律，未見持續煙柱。 | 中性近透明。與 Serow 同排量、同怠速，共用霧量，進氣音色各自設定。 |
| Honda XR400R | [側面 0:39](https://www.youtube.com/watch?v=BoiaCetJr9s&t=39s) 原地低轉各拍可辨，無明顯長煙柱。 | 中性近透明。單缸脈衝間隔較長，收油時保留壓縮感。 |
| Yamaha Serow 250 | [YSP 2:31](https://www.youtube.com/watch?v=U_co7Xy8ZXM&t=151s) 機件聲與規律怠速重疊，靠近引擎而非管口。 | 中性近透明，煙色依結構及同系參照。 |
| Hartford VR150H | [VR150 林道 2:03](https://www.youtube.com/watch?v=1Fj-TWhNt9Y&t=123s) 有配樂、戶外雜聲，無乾淨的尾管特寫。 | 中性近透明。OHV 單缸聲、怠速與霧量均屬推估。 |
| Yamaha YZ125 | [2022 冷車 0:54](https://www.youtube.com/watch?v=rfBJMrA42XE&t=54s) 管後短暫出現半透明淡藍灰霧。[1:30](https://www.youtube.com/watch?v=rfBJMrA42XE&t=90s) 聽得到補油，鏡頭已轉向油箱。[2012 冷車 1:11](https://www.youtube.com/watch?v=p-PWegVXEFw&t=71s) 淺色背景對比不足。 | 預混組。只取煙色色系，熱車比冷車淡。[騎乘 1:16](https://www.youtube.com/watch?v=xY5KaNNRmTs&t=76s) 拉轉時節拍迅速變密。 |
| KTM 390 Adventure SW | [373 cc 1:05](https://www.youtube.com/watch?v=WmG3COTVg94&t=65s) 兩次補油升降清楚，鏡頭在前。[車載 0:55](https://www.youtube.com/watch?v=fP775vvdUcU&t=55s) 負載起伏伴隨風聲。 | 中性近透明。依同代單缸推估，保留補油前緣。 |
| Yamaha DT125 | [尾管 0:02](https://www.youtube.com/watch?v=cCKQG2ZK414&t=2s) 中空的脈衝很清楚，管內暗色不能判定煙色。[1980 車載 0:15](https://www.youtube.com/watch?v=ymIVFd9o_uQ&t=15s) 無車後視角。 | 分離潤滑組。藍灰程度介於預混與電子泵組之間，排序是遊戲假設。 |
| Honda XR650L | [換裝前 0:17](https://www.youtube.com/watch?v=QlwK8Xgq-84&t=17s) 後側可聽到低沉脈衝至熄火，無明顯煙柱。 | 中性近透明。排量增加主要反映在氣流距離。 |
| GASGAS EC 300 | [2024 車載 2:44](https://www.youtube.com/watch?v=H-KKUQGTwqY&t=164s) 有拉轉及旁白，看不到車後。 | 依 2025 機油泵規格推估。與 EXC 同組，保留各自的共鳴和轉速設定。 |
| Husqvarna TE 300 | [車型參考](https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html) | TBI 機油泵，短補油顯色。 |
| KTM 450 Rally | [車型參考](https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual) | 四行程，暖車排氣接近透明。 |
| Sherco 300 SE Factory | [車型參考](https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86) | 2% 預混油，怠速積油後補油時浮現較濃的藍灰色。 |

### 加速與換檔

以 [CRF300L 加速測試 0:11](https://www.youtube.com/watch?v=ErfLwXAxekI&t=11s) 對照儀表與聲音，拉轉之間會短暫落轉，再繼續上升。[另一部 CRF300L 加速測試 0:06](https://www.youtube.com/watch?v=6r67zEmbPEY&t=6s) 的片頭混有音樂，只參考儀表。車載鏡頭無法證實換檔時的煙色，也無法把所有音高變化都歸因於換檔。各車換檔後的轉速按該車相鄰齒比計算，短暫斷油和重新接合共用聲浪試聽的時間軸。

## 遊戲中的相對可見度

下表是 0.0.32 的 [exhaustPulse](../src/exhaust.js) 輸出。每個值是**單一出口、單一粒子的基礎不透明度百分比**，尚未套用脈衝、距離、粒子重疊和消散。BMW 數值代表其中一個出口。這組數字用來重現遊戲調校，無法換算成實車煙度或污染物濃度。

| 車款 | 怠速 8 秒 | 首次補油 | 持續加速 | 升檔斷油 |
|---|---:|---:|---:|---:|
| Honda CRF300L | 1.08 | 3.80 | 2.33 | 0.24 |
| Yamaha YZ250F | 1.12 | 3.88 | 2.45 | 0.25 |
| KTM 300 EXC | 3.44 | 10.38 | 8.34 | 0.95 |
| Suzuki DR-Z400S | 1.17 | 3.96 | 2.47 | 0.25 |
| Kawasaki KLX230 | 1.08 | 3.80 | 2.18 | 0.22 |
| BMW R 1250 GS | 0.84 | 2.83 | 1.87 | 0.19 |
| Honda CRF150L | 0.96 | 3.53 | 2.01 | 0.20 |
| Yamaha XG250 Tricker | 1.05 | 3.73 | 2.21 | 0.22 |
| Honda XR400R | 1.13 | 3.89 | 2.41 | 0.25 |
| Yamaha Serow 250 | 1.05 | 3.73 | 2.21 | 0.22 |
| Hartford VR150H | 0.97 | 3.54 | 2.03 | 0.20 |
| Yamaha YZ125 | 8.16 | 17.98 | 12.84 | 1.48 |
| KTM 390 Adventure SW | 1.18 | 3.98 | 2.47 | 0.25 |
| Yamaha DT125 | 5.82 | 13.72 | 9.25 | 1.05 |
| Honda XR650L | 1.26 | 4.10 | 2.55 | 0.26 |
| GASGAS EC 300 | 3.44 | 10.38 | 8.32 | 0.95 |
| Husqvarna TE 300 | 3.44 | 10.38 | 8.33 | 0.95 |
| KTM 450 Rally | 1.32 | 4.19 | 2.57 | 0.27 |
| Sherco 300 SE Factory | 9.05 | 19.98 | 13.62 | 1.58 |

計算時先從零累積 8 秒熱怠速。首次補油取怠速轉速的 2 倍、70% 油門、30% 負載，瞬態係數 0.85，保留先前的累積量。持續加速取各車升檔轉速的 80%、75% 油門、80% 負載，累積量及瞬態係數歸零。最後一欄固定同一個加速狀態，只切換斷油，方便隔離這個變因。實際遊戲中轉速、油門和累積量逐步變化。

## 聲浪、喇叭與方向燈

[三款 2025 年式聲音核對](enduro-2025.md#三車聲音核對) · [喇叭料號與模擬限制](horns.md)

怠速欄是合成器的目標 rpm。每秒脈衝數按工作循環計算，與耳朵聽到的主要音高不同。二行程低負載時有些脈衝較弱，補油後逐漸變得規律。喇叭欄列出遊戲預設基頻估值，點選可回到來源。部分喇叭最響的是高次諧波。錄音增益、風聲、距離和改裝狀態不明，不能由這些影片校準絕對聲壓。

| 車款 | 怠速 rpm | 每秒脈衝 | 預設喇叭 Hz 與依據 | 方向燈聲音依據 |
|---|---:|---:|---|---|
| Honda CRF300L | 1450 | 12.1 | [441](https://www.youtube.com/watch?v=Qw37ef_Q-Mg&t=2s) Rally 共用料號 | 低位撥鍵 |
| Yamaha YZ250F | 2000 | 16.7 | [406](https://www.youtube.com/watch?v=yQsJzRa8Q6s&t=10s) TT250 代用，降低音量 | 無 |
| KTM 300 EXC | 1450 | 24.2 | [465](https://www.youtube.com/watch?v=l4lFy5YI9hU&t=198s) 2018 EXC 跨年式 | 道路套件 |
| Suzuki DR-Z400S | 1500 | 12.5 | [315](https://www.youtube.com/watch?v=adoUAqleqAo&t=7s) DR650SE 代用 | Suzuki 撥鍵 |
| Kawasaki KLX230 | 1800 | 15.0 | [412](https://www.youtube.com/watch?v=ZE8y0LNfjRw&t=55s) 同車系，料號未明 | 跨年式亮滅節奏 |
| BMW R 1250 GS | 1050 | 17.5 | [360](https://www.youtube.com/watch?v=kSZduhEXYBo&t=531s) 畫面標示原車 | 僅選邊及手動取消 |
| Honda CRF150L | 1400 | 11.7 | [413](https://www.youtube.com/watch?v=3v4phiHqqQQ&t=227s) 維修後試鳴 | 低位撥鍵 |
| Yamaha XG250 Tricker | 1400 | 11.7 | [397](https://www.youtube.com/watch?v=_O12HbQ5Hro&t=28s) 噴射版試鳴 | 日規滑鍵 |
| Honda XR400R | 1300 | 10.8 | [441](https://www.youtube.com/watch?v=Qw37ef_Q-Mg&t=2s) 借用 CRF Rally | 無 |
| Yamaha Serow 250 | 1400 | 11.7 | [436](https://www.youtube.com/watch?v=lGmQG3avh3g&t=41s) 調整後短鳴 | 日規滑鍵 |
| Hartford VR150H | 1450 | 12.1 | [430](https://www.youtube.com/watch?v=rtTlvTqgJqE&t=586s) 路試，聲源未確定 | 傳統撥鍵推估 |
| Yamaha YZ125 | 1800 | 30.0 | [406](https://www.youtube.com/watch?v=yQsJzRa8Q6s&t=10s) TT250 代用，降低音量 | 無 |
| KTM 390 Adventure SW | 1680 | 14.0 | [400](https://www.youtube.com/watch?v=dDtWsGbCFDk&t=58s) Adventure 換裝前 | 選單組撥鍵 |
| Yamaha DT125 | 1350 | 22.5 | [431](https://www.youtube.com/watch?v=UNzGSEIKIR8&t=27s) 電裝整理後 | 傳統滑鍵 |
| Honda XR650L | 1300 | 10.8 | [427](https://www.youtube.com/shorts/43g3Lo3dkEw) 賽道試鳴，原件未明 | 傳統撥鍵 |
| GASGAS EC 300 | 1450 | 24.2 | [465](https://www.youtube.com/watch?v=l4lFy5YI9hU&t=198s) 2018 EXC 代用 | 道路套件 |
| Husqvarna TE 300 | 1450 | 24.2 | [418](https://www.youtube.com/watch?v=AegjN-g4FOQ&t=149s) FE 501s 同料號 | 道路套件 |
| KTM 450 Rally | 2250 | 18.8 | [420](https://www.youtube.com/watch?v=C8f0AZ80eDI&t=279s) 500 EXC-F 不同料號代用 | 道路套件 |
| Sherco 300 SE Factory | 2000 | 33.3 | [465](https://www.youtube.com/watch?v=l4lFy5YI9hU&t=198s) 2018 EXC 代用 | 道路套件 |

- **喇叭**　[BMW 8:51](https://www.youtube.com/watch?v=kSZduhEXYBo&t=531s) 有原車字幕，可分開前後兩組試鳴。[Rally 0:02](https://www.youtube.com/watch?v=Qw37ef_Q-Mg&t=2s) 可辨識穩定單音。TE 300 取 FE 501s 換裝前的三段試鳴。Rally 採用 500 EXC-F 六聲短鳴的諧波比例。Sherco 尚無清楚的原廠件試鳴。兩款 YZ 競技車沒有出廠喇叭資料，保留音量較低的 TT250 模擬選項。XR400R、DR-Z400S、EC 300 的預設音也來自其他車款。完整的零件及影片交叉比對見[喇叭紀錄](horns.md)。
- **方向燈**　[GS 左把手 8:24](https://www.youtube.com/watch?v=IyDBPhi7x1o&t=504s) 可對照左右撥動與回中，旁白干擾下無法確認固定繼電器節拍。[Honda 控制示範 0:37](https://www.youtube.com/watch?v=FSLlTiYjOVc&t=37s) 也有解說。GS 僅選邊和手動取消有聲。其他 12 款配備方向燈的車保留較輕的閃爍提示，無法據此認定原廠每次閃爍都會發聲。三款競技設定沒有方向燈，也不播開關聲。
- **回歸測試**　[引擎及方向燈](../check.mjs) 在 44.1 和 48 kHz 檢查點火節奏、波形、加速音量、峰值、撥鍵和提示音，另對照 72 次升檔。用[喇叭測試](../horn-test.cjs) 在瀏覽器逐車合成並比對每次諧波與相對音量，確認程式重現設定。合成測試只能驗證實作，原件可信度仍須查看上表。

## Honda 新車模擬值

| 車型 | 怠速煙量 | 補油 | 穩定 | 斷火 |
|---|---|---|---|---|
| Honda XLR250 | 1.04 | 3.71 | 2.25 | 0.23 |
| Honda CT125 | 0.94 | 3.46 | 1.84 | 0.18 |

| 車型 | 怠速 | 頻率 | 代用喇叭 Hz |
|---|---|---|---|
| Honda XLR250 | 1350 | 11.3 | [441](https://www.youtube.com/watch?v=Qw37ef_Q-Mg&t=2s) |
| Honda CT125 | 1400 | 11.7 | [413](https://www.youtube.com/watch?v=3v4phiHqqQQ&t=227s) |

| 車型 | 發動 ms | 停止 ms | 參數來源 |
|---|---|---|---|
| Honda XLR250 | 284 | 78 | XR400R |
| Honda CT125 | 296 | 54 | CRF150L |

| 車型 | 模式 | 冷暖啟動 | 週期 | 回穩 | 單位 |
|---|---|---|---|---|---|
| [Honda XLR250](https://global.honda/jp/news/1993/2931122.html) | 腳發 | 326 / 284 | 74 / 81 | 1120 / 426 | ms |
| [Honda CT125](https://www.honda.co.jp/CT125/) | 電發 | 558 / 296 | 87 / 83 | 1280 / 344 | ms |
