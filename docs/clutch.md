# 19 款車的半離合設定與查證

## 如何讀滑桿

- **快拉與起步**　按住離合器底部會立即拉到底。點升檔入一檔，輕補油，左拇指往上推到橘色斜紋帶。車動後放手，拉桿會依目前的接合速度回彈。
- **微調**　碰上方滑軌會接住當時的拉桿位置。往下拉減少傳力，往上推增加傳力。滑過摩擦區時需要較長的指程，方便穩住半離合。手指橫向滑出仍控制原拉桿，不會切到旁邊的燈號、伸腿或喇叭。
- **看燈號**　檔位旁和拉桿同步顯示狀態。白色代表已分離，可換檔與帶檔發動。橘色表示半離合，綠色表示已接合。支援震動的手機在手動進入摩擦區時會短震一次。
- **彈離合器**　遊戲內低檔拉住底部補油，原位快速放手可以產生瞬間扭力。能否抬輪還要看重心、轉速差、車款及當下抓地力。主動上推接合、滑出按鍵容差後放手或系統取消觸控都會取消這次蓄力。

下表的 0% 代表拉到底，100% 代表拉桿回到頂端。19 款車的分離界線介於 18% 至 32%，例如 CRF300L 為 22%，YZ125 為 32%。行程在橘色帶下緣或更低才可換檔。

[MSF 的摩擦區練習](https://msf-usa.org/wp-content/uploads/2021/07/MO-6-pdf.pdf#page=24)將半離合描述為一段可以調節傳動的拉桿行程。拉桿放回一半時，實際傳遞的動力還會隨負荷變動。[MathWorks 離合器模型](https://www.mathworks.com/help/sdl/ug/how-a-clutch-works.html)說明摩擦傳動與兩側轉速差、壓緊力、滑動及鎖定的關係。遊戲用簡化的連續曲線模擬這些差異。

## 手機換檔操作

- **快速升檔**　收油、拉至分離區、點一下升檔，放開離合器再接油。兩指落下時可有些微先後。若離合器只拉到半程，檔位會維持不變。
- **連續降檔**　減速並拉住離合器，每降一檔點一下。前一檔尚在切換時，遊戲最多暫存下一次點按，執行前會再檢查車速。長按不會自動連跳，也不會從一檔連退到空檔。
- **降檔補油**　選好較低檔後，可在放回離合器前短推油門再放開，觀察轉速表。轉速接近低檔所需轉速，接合時的反拖就較小。這項動作由玩家控制，教學不要求補油。
- **教學判定**　從拉住離合器換檔到接合算一次。四檔連降到二檔記為降檔。二檔升到三檔，在接合前又回二檔，這次不記升檔、升三檔或降檔。

遊戲每秒讀取 120 次輸入，依觸控時間分配滑桿和檔鍵事件。檔鍵先到時最多等約 42 毫秒，期間離合器必須到達全分離。放手時升檔回彈較快，降檔則留較多時間接合。手指持續操作時仍按實際滑桿位置計算。這些時間是遊戲手感設定。

## 教學如何區分起步與換檔

- **起步**　從 N 入一檔，先輕補油再藉摩擦區建立牽引力。此時輪速很低，手機提示才會引導玩家逐步推入橘色帶。[MSF 摩擦區練習](https://msf-usa.org/wp-content/uploads/2021/07/MO-6-pdf.pdf#page=24)
- **行進間升檔**　收油與拉離合器可以連貫進行，選好檔位後平順接回並補油。練習的重點是協調，熟練後動作可以很快。遊戲中可以直接放手，滑桿會自動回彈，傳動模型會經過該車的摩擦區。[MSF 騎乘手冊](https://msf-usa.org/wp-content/uploads/2023/02/motorcycle-operator-manual.pdf#page=12)、[ICBC 騎乘訓練教材](https://www.icbc.com/assets/en/2nBJD8qnSbXrAqKd9nXIO1/tuningup-riders-full-mv2941.pdf#page=48)
- **降檔**　低檔需要較高引擎轉速，先確認速度合適再降檔，接合時避免後輪突然承受過大的反拖。進階騎士可用短促補油縮小轉速差。遊戲保留過轉保護，基礎教學不要求補油對轉。[MSF 基礎騎士課程手冊](https://gatewayct.edu/images/Departments/CE/BRCHandbook.pdf#page=17)、[愛達荷州機車手冊](https://itd.idaho.gov/wp-content/uploads/2025/03/motorcycle_manual.pdf#page=34)

行進間完成選檔、拉桿離開全分離位置且壓緊程度達到該車的完全接合點，就會記錄練習成果。滑桿到達 100% 代表完全放手。無論操作快慢，停在摩擦區內仍在滑磨。遊戲的自動回彈具有過渡時間，實車操作請依車主手冊及教練指示。

## 逐車設定

原廠資料可查到結構、操作方式或同系設計，未取得可直接對應這 19 款實車的拉桿位置與傳遞扭矩實測曲線。下表所有百分比、接合快慢及反拖減幅均為遊戲調校值，不能作為實車調整基準。相同作動形式也會因車型、年式、零件磨耗及拉桿設定而有差異。

| 車型 | 遊戲橘色帶（行程 %） | 結構依據與遊戲手感 | 查證來源 |
| --- | --- | --- | --- |
| Honda CRF300L | 22–79 | 輔助滑動式，放回初段較快帶起，強反拖時減少引擎煞車。 | [Honda 規格](https://www.honda.co.uk/motorcycles/range/adventure/crf300l/specifications.html) |
| Yamaha YZ250F | 31–73 | 濕式多片，設定較集中的接合帶，保留起步拉轉的時間。 | [Yamaha 2024](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ250F/Factsheets/2024-YZ250F_en.pdf#page=4) |
| KTM 300 EXC | 19–81 | 濕式 DDS、Brembo 液壓，預留較長的低速控車行程。 | [KTM 2024](https://www.ktm.com/es-mx/models/enduro/2-tiempos/2024-ktm-300-exc/especificaciones-tecnicas.html) |
| Suzuki DR-Z400S | 26–77 | 濕式多片，拉索操控，中段平順接合。 | [Suzuki 2024](https://suzukicycles.com/dualsport/2024/dr-z400s) |
| Kawasaki KLX230 | 20–82 | 濕式多片，拉索操控，較早開始帶動，緩放行程長。 | [BikeBros 車型資料](https://www.bikebros.co.jp/catalog/4/999_95/14106/)、[Kawasaki 零件圖](https://www.kawasaki.com/en-us/ownercenter/downloaddiagrampdf/263257?modelcode=klx230bnsnn&modelyear=2022#page=2) |
| BMW R 1250 GS | 25–82 | 油浴式防跳離合器，考量車重與大扭力，初段放慢，高轉收油降低反拖。 | [BMW 原廠資料](https://www.press.bmwgroup.com/italy/article/attachment/T0285082IT/608167#page=12) |
| Honda CRF150L | 22–80 | 手動濕式多片，小排量起步保留補油空間。 | [Astra Honda 型錄](https://www.astra-honda.com/brochures/Brochure-CRF150L-1-Oktober-2018.pdf#page=1) |
| Yamaha XG250 Tricker | 19–80 | 濕式多片，低速均勻增加牽引。 | [Yamaha 2018](https://global.yamaha-motor.com/jp/news/2018/0828/tricker.html) |
| Honda XR400R | 26–78 | 濕式多片、螺旋彈簧，接合後較快帶起低轉扭力。 | [Honda NE03](https://global.honda/jp/news/1997/2970703.html) |
| Yamaha SEROW 250 | 18–82 | 濕式多片，慢速爬行留最多調節行程。 | [Yamaha 2018](https://www.yamaha-motor.co.jp/mc/lineup/pdf/Catalog_serow_2018.pdf#page=6) |
| 哈特佛 VR150H | 25–81 | 依分離機構與拉索固定座辨認操控形式。初段留較多轉速餘裕，沿用原有配齒和大油門起步設定。 | [哈特佛 E3](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-857e77bc)、[E8](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-8581bc8f) |
| Yamaha YZ125 | 32–75 | 濕式多片，高轉二行程，初段較晚帶動，中後段集中接合。 | [Yamaha 2024](https://cdn2.yamaha-motor.eu/prod/product-assets/2024/YZ125LC/Factsheets/2024-YZ125LC_en-GB.pdf#page=4) |
| KTM 390 Adventure | 23–77 | 參考 373 cc 版機械作動 PASC，收油高轉時限制反拖。 | [KTM 發表資料](https://press.ktm.com/news-ktm-north-america-announces-details-for-ktm-390-adventure?id=104524&l=north+america&menueid=6521)、[2024 經銷規格](https://www.bbmotorcycles.com.au/spec/sheet/419-KTM-390-ADVENTURE-2024) |
| Yamaha DT125 | 26–80 | 早期 DT125MX 濕式多片資料作同系參照。年式未確定，採較緩的二行程初段設定。 | [1980 DT125MX 歷史型錄](https://davesbikebrochures.weebly.com/uploads/4/8/4/5/4845046/dt125mx1980brochure.pdf#page=4) |
| Honda XR650L | 27–81 | 原廠手冊可確認拉索及自由行程設計。大單缸初段保留少量空程，再逐漸帶動。 | [Honda 2025 手冊](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.amgw2525omen.pdf#page=1)、[2022 拉索說明](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=67) |
| GASGAS EC 300 | 20–83 | DDS、BRAKTEC 液壓，長行程控制低速循跡。 | [GASGAS 2025](https://www.gasgas.com/en-jp/models/enduro/2-stroke/ec-300-2025.html) |
| Husqvarna TE 300 | 19–82 | Brembo 液壓，DDS 結構參照同年 Heritage 版，低轉初段略提早。 | [Husqvarna 2025](https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html)、[Heritage](https://www.husqvarna-motorcycles.com/en-int/models/enduro/heritage/te-300-heritage-2025.html) |
| KTM 450 Rally Replica | 26–76 | 參照 2025 強化離合器與濕式液壓規格，較集中、接近對稱的接合帶。 | [KTM 2025 發表](https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050)、[經銷規格](https://www.wagnermotorsport.com/showroom/specs/2025/ktm/rally-replica-450) |
| Sherco 300 SE Factory | 21–79 | 濕式多片、液壓作動，接合帶比另三款 300 級二行程林道車稍短。 | [Sherco 2025 手冊](https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86) |

## 遊戲如何計算

1. 依車型把放回行程映射至摩擦區。低於起點時不傳動，高於終點時完全接合。中間用平滑曲線再調整初段斜率，避免跨過某個固定百分比就突然起步。
2. 以當前引擎扭矩曲線、油門、輪速與轉速差估算負荷，將上坡阻力依車重、輪徑和當前總減速比換算到曲軸。摩擦區內，大負荷時同一行程通常會滑得更多，實際推力還受到輪胎抓地力限制。
3. 動力、轉速、引擎煞車、起步拖轉及引擎聲浪使用同一接合結果。輔助滑動或防跳設計只在高轉收油時額外減弱反拖。未模擬片溫、磨耗或油品變化。
4. 設定在 `src/powertrain.js` 的 `clutchProfiles`，物理更新在 `src/physics.js`。以 `node trail-test.mjs` 逐車掃描 101 個滑桿位置與三種坡度，並測試帶油起步、半離合持續傳動及放手回彈。加上 `--traffic` 會另跑五條路線各 20 分鐘的車流模擬。
5. 建置後執行 `node mobile-shifts-test.cjs`，用 Chrome 手機模擬逐車觸控一檔起步、半離合控車、彈離合器、升二檔、升三檔、連降兩檔與降檔補油。`node mobile-guides-test.cjs` 另驗證 12 關的按鍵提示和教學視窗。
6. 執行 `node trail-test.mjs --clutch` 可在遊戲柏油起點以站姿後移，對每款車測試 5 種初速、5 種拉住補油時間和 3 種油門開度。分開統計彈離合衝量及前輪抬升超過 9 度的次數。這是遊戲物理測試，未包含落地判定。
