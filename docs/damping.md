# 彈簧率、壓縮與回彈

[車庫操作](guide.md#車庫展示與試聽) · [前後行程、懸吊形式與管徑](suspension.md) · [遊戲調校資料](../src/data/damping.js)

0.0.16 版逐車查核 16 款車，共整理 27 支 YouTube 影片。10 款車的兩端都有參考彈簧率，3 款只有單端，另外 3 款的兩端都缺少可信數字。這些參考值包含同車系及相鄰年式。下表標明各車的適用範圍。

在「規格與曲線」展開「前後避震、腳控與駐車架」，再點「彈簧與阻尼 · 實車試騎」，即可查看參照設定、遊戲倍率與影片。回到車庫側面按「看避震」，每端第一次緩壓，第二次快速施力。注意壓縮深度、放開後是否越過靜止位置，以及多久才穩住。

## 彈簧率資料

單位為 N/mm。前簧按每支計，CRF300L 僅一側有主彈簧。後簧列避震器本體數值，須考慮槓桿作用才能比較輪端支撐。1 kgf/mm 換算為 9.80665 N/mm，轉換後四捨五入至小數後兩位，這只表示換算精度。

| 車型 | 前簧 | 後簧 | 適用範圍 |
| --- | ---: | ---: | --- |
| Honda CRF300L 英規標準版 | 7 | 未核實 | 零件商原車對照 |
| Yamaha YZ250F 2024 | 4.7 | 56 | 2024 試車基準、手冊 |
| KTM 300 EXC 2024 TBI | 4.4 | 69 | 2024 手冊，75–85 kg |
| Suzuki DR-Z400S 2024 美規 | 4.31 | 51.98 | S 版零件商原車對照 |
| Kawasaki KLX230 2020 日規 | 未核實 | 未核實 | 2020 標準版實車評述 |
| BMW R 1250 GS 2019 標準版 | 未核實 | 140 | 後端採 GS 車系參照 |
| Honda CRF150L 印尼版 | 未核實 | 未核實 | 印尼試車評述 |
| Yamaha XG250 Tricker 2018 日規 | 3.8 → 4.6 | 66.7 | 車系維修手冊，前叉雙段 |
| Honda XR400R 1998 日規競技版 | 3.92 | 93.16 | 1999 試車參照 |
| Yamaha Serow 250 2018 日規 | 3.8 | 未核實 | 日規車主紀錄 |
| Hartford VR150H 台規 21 吋高版 | 未核實 | 未核實 | 高版硬體確認，數值推估 |
| Yamaha YZ125 2024 | 4.2 | 48 | 2024 手冊 |
| KTM 390 Adventure SW 2024 美規 | 5.7 | 150 | 2024 手冊與 2023 SW 對照 |
| Yamaha DT125 國際氣冷雙鼓煞版 | 2.94 | 35.79 → 57.27 | 手冊轉載換算，後簧雙段 |
| Honda XR650L 2025 美規 | 4.31 | 102.97 | 零件商原車對照 |
| GASGAS EC 300 2025 TBI | 4.6 | 45 | 2025 手冊，75–85 kg |
| Husqvarna TE 300 | 未確認 | 未確認 | 2025 TBI，直接估支撐 |
| KTM 450 Rally | 6.0 | 60 | 2025 Replica，75–85 kg |
| Sherco 300 SE Factory | 4.2 | 48 | 2025 Factory 規格頁，75–85 kg |

## 如何判讀阻尼

- 高速與低速指避震器伸縮的速度。慢速過陡坎也可能觸發高速壓縮。回彈阻尼負責控制卸載後的伸張速度。
- 不同閥系的旋鈕格數不能直接互相比較。預載調整靜態位置，不能當作彈簧率。兩款 WP 手冊的重量分級在 75 kg 交界，遊戲統一參照含裝備的 75–85 kg 級距。
- 下列影片有些可核對試騎逐字稿，有些只可確認路面、樣車或改裝條件。頭盔相機、防手震和騎士站姿都會改變畫面。沒有把鏡頭晃動換算成阻尼力，也沒有取得全車系同條件的避震器測功曲線。

## 逐車判讀

### Honda CRF300L 英規標準版

零件商列前叉單側一支 7 N/mm。後簧率和兩端阻尼曲線未核實。

Dirt Rider 的 2021 年試騎指出原車偏軟。Skidmate 在 0:55 至 1:14 描述 2025 年車連續過坎時前端易壓深、後端回彈控制不足。只借用改裝前的反應方向。

**遊戲表現**　前叉易下沉，連續凸起後車尾較容易多彈一次。

[原車前簧](https://www.beemershop.com/product/wilbers-zero-friction-linear-fork-spring-crf300l-rally.html) · [2021 試騎](https://www.dirtrider.com/story/tests/2021-honda-crf300l-review/)

YouTube　[連續凸起 0:55](https://www.youtube.com/watch?v=9v0enNsf2Nc&t=55s) · [林道試騎](https://www.youtube.com/watch?v=bdzxxD5pcUI)

### Yamaha YZ250F 2024

Keefer 的 2024 基準為前 4.7、後 56 N/mm。該團隊採後輪騎乘下沉 105 mm，屬試車設定。

MXA 在 8:48 對比兩代車架，試車當天有調整下沉量與旋鈕。12:41 起談的是新車與磨合後的差別。另片 11:52 的額外支撐來自 AHM 改裝，沒有套入原車。

**遊戲表現**　前後都保留較強支撐，落地時可較快收住車身。

[Keefer 基準](https://www.keeferinctesting.com/2024-250-mx-baseline-suspension-settings/) · [後簧表](https://www.manuals.co.uk/yamaha/yz250f-2024/manual?p=155)

YouTube　[MXA 賽道 8:48](https://www.youtube.com/watch?v=OEoKz4j7Sxc&t=528s) · [改裝對照 11:52](https://www.youtube.com/watch?v=miV0KM8yFO4&t=712s)

### KTM 300 EXC 2024 TBI

2024 手冊 75–85 kg 級距。後輪靜態下沉 38 mm，載人 110 mm。前壓縮 15、回彈 17 格。後低速 15 格、高速 2 圈、回彈 15 格。

手冊第 154–155 頁分開列前叉和 PDS 單槍。MidWest MX 在 0:36 評論原車，1:22 已談到更換避震。保留前段順應性，PDS 以較早進入末段緩衝近似。

**遊戲表現**　前端能跟隨碎石，PDS 後端較早增加深行程支撐。

[前叉設定](https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-156) · [彈簧與 PDS](https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-157)

YouTube　[更換前試騎 0:30](https://www.youtube.com/watch?v=qcVYVsQYC84&t=30s)

### Suzuki DR-Z400S 2024 美規

S 版手冊列前壓縮 13、回彈 16 格。後低速 9 格、高速 1¼ 圈、回彈 15 格。

ProCycle 依正立叉版列前 0.44、後 5.3 kgf/mm。越野測試 9:45 說明旋鈕已接近最硬，只用來辨識連續土坡工況。遊戲以手冊基準為參照，排除 SM 倒叉。

**遊戲表現**　前叉初段支撐中等，後端回位較沉穩。

[前簧](https://procycle.us/product/1349?fitment_model=162) · [後簧](https://procycle.us/product/1343-shock-spring?fitment_model=162) · [手冊設定](https://www.notice-facile.com/en/manual/2352373/suzuki%2Bdr-z400s)

YouTube　[土坡與跳躍 9:45](https://www.youtube.com/watch?v=5Ld79BDHnVw&t=585s) · [林道騎乘](https://www.youtube.com/watch?v=yDm-Xse7e7M)

### Kawasaki KLX230 2020 日規

2020 標準版未查到可靠的前後簧率和阻尼曲線。排除 KLX230R 與低座高 S 版。

Cycle News 與 Dirt Rider 都提到原車支撐偏軟。車主影片 9:45 談起伏、跳躍和爬坡，混合車型首試只作版本辨認。前後壓縮阻力都較低。

**遊戲表現**　小起伏較柔和，重落地時較容易用完行程。

[Cycle News](https://www.cyclenews.com/2019/12/article/2020-kawasaki-klx230-review/) · [Dirt Rider](https://www.dirtrider.com/kawasaki-klx230-review-first-ride/)

YouTube　[車主試騎 9:40](https://www.youtube.com/watch?v=NXCsmHmYDIA&t=580s) · [車系首試](https://www.youtube.com/watch?v=bUnYTrjWYlY)

### BMW R 1250 GS 2019 標準版

前中央支柱簧率未核實。後簧 140 N/mm 為車系參照。2019 非 ESA 版單人無行李的後阻尼基準為 8 格。

原廠手冊把單人、載物與雙載分開。14:28 評述土路吸震，27:28 涉及電子模式，排除模式切換。保留幾何抗俯衝係數，避免用過硬的前簧模擬。

**遊戲表現**　Telelever 煞車點頭少，前輪遇到碎石仍可上下作動。

[BMW 手冊](https://manualzz.com/doc/55230161/bmw-r-1250gs---2019-owner-manual) · [後簧參照](https://www.beemershop.com/product/yacugar-progressive-spring-progressive-rear-spring-for-oem-shock-r1200gsgsa-lc.html) · [煞車反應](https://www.autocarindia.com/bike-reviews-amp/bmw-r-1250-gs-review-what-makes-it-so-special-424317)

YouTube　[土路試騎 14:28](https://www.youtube.com/watch?v=TJI-Wv9bewM&t=868s) · [道路對照](https://www.youtube.com/watch?v=DWI0o9TnnNw)

### Honda CRF150L 印尼版

印尼版原廠有前後行程。兩端簧率及阻尼力未核實，採當地實車試騎描述。

GridOto 記錄碎石路的吸震與起伏彎道的搖動，Liputan6 亦提及手把受震較少。兩支印尼試騎影片用於確認樣車與測試情境，沒有可用的阻尼量測。

**遊戲表現**　碎石衝擊緩和，起伏彎道的車身動作較明顯。

[碎石路試騎](https://www.gridoto.com/amp/221004140/keunggulan-suspensi-honda-crf150l-terasa-di-trek-berbatu-enggak-dak-dik-duk) · [場地測試](https://www.liputan6.com/otomotif/read/3164690/ini-hasil-pengujian-honda-crf-150l-di-habitat-aslinya)

YouTube　[TMCBlog](https://www.youtube.com/watch?v=gPftbFOrpBc) · [GridOto](https://www.youtube.com/watch?v=15Jy0SO_OL0)

### Yamaha XG250 Tricker 2018 日規

車系手冊列前叉 114 mm 處由 3.8 轉為 4.6 N/mm。後避震器行程 66 mm，後輪行程 172 mm。

Tricker 試騎 6:09 至 6:19 比較前叉和後端作動。前端採雙段彈簧，後端用 66／172 的平均行程比。後簧雖有支撐，仍保留較輕的壓縮與回彈阻尼。規格取早期車系手冊。

**遊戲表現**　前叉壓深後支撐增加，後輪在小起伏上較活躍。

[XG250 維修手冊](https://en.enduro.team/images/7/7d/Yamaha_XG250_SM.pdf#page=26) · [日規試騎](https://www.bikebros.co.jp/vb/offroad/oimpre/oimpre-20181031/3/)

YouTube　[前後作動 6:09](https://www.youtube.com/watch?v=YqMWZWGBxt0&t=369s) · [林道路況](https://www.youtube.com/watch?v=yly1hZk9aPs)

### Honda XR400R 1998 日規競技版

1999 試車列前 0.40、後 9.5 kgf/mm。日規 1998 僅參照相鄰年式，保留高速壓縮支撐。

Dirt Bike 報導指出兩端高速壓縮有助於通過車轍。Garage2Trail 1:25 可看到林間窄徑，車載畫面只用於確認路面。1999 測試數值不代表 1998 日規已實測。

**遊戲表現**　跨車轍時前後都較有支撐，連續落差後回穩。

[Dirt Bike 車測](https://davestestsandarticles.weebly.com/uploads/4/8/4/5/4845046/_dbikenov99xr400r.pdf#page=6)

YouTube　[林間窄徑 1:25](https://www.youtube.com/watch?v=t1tI8aCBvfg&t=85s)

### Yamaha Serow 250 2018 日規

前簧參照日規車主記錄 3.8 N/mm。後簧和兩端阻尼均待核實。

車主把原車前簧與 TGR 4.6 N/mm 分列。另有美規 XT250 手冊列 3.65 N/mm，這裡取日規參照值。2018 影片 6:10 討論站姿，另以舊款 DG17J 補充林道路況，未從影片推算阻尼力。

**遊戲表現**　前叉初段易動，車尾回位比 Tricker 舒緩。

[原車與改裝](https://serowcustom.com/blog-entry-882.html) · [XT250 對照](https://pdfcoffee.com/xt250-2008-service-manual-pdf-free.html)

YouTube　[2018 試乘 6:10](https://www.youtube.com/watch?v=eVskrgBhpCE&t=370s) · [DG17J 林道](https://www.youtube.com/watch?v=lH4kypTVDXo)

### Hartford VR150H 台規 21 吋高版

高版原廠零件圖只核實硬體。前後彈簧率、阻尼與行程均採模擬。

花蓮野牛林道影片 1:00 可見碎石與淺溝。車主報告把後端偏軟歸因於車齡，故不把老化表現當新車特性。沿用高版連桿模型，兩端以保守估值設定。

**遊戲表現**　以輕型林道車的中低支撐為基準，保留車尾回位控制。

[高版後避震](https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85937fbe) · [老車試騎](https://forum.jorsindo.com/thread-2486685-1-5.html)

YouTube　[野牛林道 1:00](https://www.youtube.com/watch?v=1Fj-TWhNt9Y&t=60s)

### Yamaha YZ125 2024

2024 手冊標準前簧 4.2、後簧 48 N/mm。壓縮與回彈依賽道試車推估。

MXA 4:47 談到車系改款與懸吊沿用，彈簧仍以 2024 手冊為準。Keefer 的較硬替換彈簧建議只適用部分騎士，不直接套用。保留比入門林道車更強的高速壓縮支撐。

**遊戲表現**　車輕且支撐明確，兩端都比同年的 YZ250F 容易壓縮。

[2024 手冊](https://www.notice-facile.com/en/manual/3015937/yamaha%2Byz125-2024) · [試車調校](https://www.keeferinctesting.com/2024-yamaha-yz125-suspension-jetting-specs/) · [同代車測](https://motocrossactionmag.com/mxa-race-test-the-real-test-of-the-2022-yamaha-yz125/)

YouTube　[MXA 試騎 4:42](https://www.youtube.com/watch?v=bDcnc7f7ki0&t=282s) · [賽道對照](https://www.youtube.com/watch?v=CROOWoAR6Pw)

### KTM 390 Adventure SW 2024 美規

[2024 版手冊 §23.7–8](https://www.notice-facile.com/en/manual/3003577/ktm%2B390-adventure-2024) 列前壓縮與回彈各 15 格，後回彈 10 格、預載 3 格。靜態下沉 12 mm，載人 34 mm。

APEX 3343／3446 的標準簧率和阻尼格數與 2023 SW 一致。下沉量供對照，遊戲仍從負重後的平衡位置計算。DriveSpark 2:40 介紹調整範圍，4:34 明說跳躍時調硬過。遊戲保留標準設定的反應方向。

**遊戲表現**　短行程保留初段支撐，快速遇坎時容許車輪退讓。

[SW 技術表](https://ownersmanuals2.com/ktm/390-adventure-spoked-wheels-2023-owners-manual-98213/page-129) · [2024 對照](https://www.teknikmotorsport.com/bike-suspension-parts/ktm/390-adventure/2024/)

YouTube　[SW 與 X 試騎 2:40](https://www.youtube.com/watch?v=WWu1rs8sfCw&t=160s) · [SW 試乘](https://www.youtube.com/watch?v=QP4e-_FPVNs)

### Yamaha DT125 國際氣冷雙鼓煞版

手冊轉載有小數點辨識問題。依前 0.30、後 3.65 → 5.84 kgf/mm 換算，均列為推定。

DT125／175 維修手冊的 DT125 欄列後避震器行程 84 mm，58 mm 處切換彈簧率。取 84／155 的平均行程比。KMD 影片說明列 DT125，年式與煞車版本未核，只用於辨識林道路況。

**遊戲表現**　前端柔軟，斜置後單槍壓到第二段時支撐上升。

[DT 維修手冊](https://www.scribd.com/document/423007930/DT-125-175-pdf) · [車系構造](https://global.yamaha-motor.com/business/omdo/products/dt/feature.html)

YouTube　[菲律賓林道 0:47](https://www.youtube.com/watch?v=w9svkXHCSuM&t=47s)

### Honda XR650L 2025 美規

零件商列前 0.44、後 10.5 kgf/mm。同代 Honda 手冊列前壓縮約 2 格，後回彈約 13–17 格。

2023 原車試騎在 29:03–29:24 說明沒載行李、只過一般凸起，沒有大跳躍。據此保留中等支撐與較穩的回彈。手冊節數為同代參照，未當作 2025 實測曲線。

**遊戲表現**　長行程吸收一般起伏，後端回位稍慢。

[原車彈簧](https://procycle.us/model/honda/xr650l/suspension) · [Honda 前叉](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=72) · [Honda 後避震](https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=73)

YouTube　[原車過坎 29:03](https://www.youtube.com/watch?v=k9S9DeQ6fdc&t=1743s)

### GASGAS EC 300 2025 TBI

2025 手冊 75–85 kg 級距。後輪靜態下沉 40 mm，載人 110 mm。前壓縮與回彈各 15 格。後低速 15 格、高速 2 圈、回彈 15 格。

手冊第 159–160 頁與同代試車分開採用。35 小時長測 2:54 提及改閥，4:55 評論 XPLOR 激烈騎乘的限制。原廠教學 5:31 解釋高速壓縮。連桿後端保留中後段支撐。

**遊戲表現**　前叉在碎石上柔順，快速衝擊時比 300 EXC 更易壓深。

[2025 手冊](https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual) · [Cycle News](https://www.cyclenews.com/2023/08/article/2024-gasgas-ec-300-review/)

YouTube　[長測與改裝 4:55](https://www.youtube.com/watch?v=4Q68SyGpLJg&t=295s) · [原廠阻尼教學 5:31](https://www.youtube.com/watch?v=hMmMeodFImI&t=331s)

### Husqvarna TE 300 2025

2025 標準版前後 300 mm，未核實這版原廠彈簧，採同級連桿車的相對支撐。透過連桿傳遞後輪位移，前後分別估算阻尼。

[規格與手冊](https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html)、[跨年式齒比](https://www.cyclenews.com/2025/08/article/2026-husqvarna-te-150-te-250-te-300-fe-450-specs/)、[試騎介紹](https://www.youtube.com/watch?v=kjtA8Gfo7gQ)、[車款對照](https://www.youtube.com/watch?v=dA6jYvKE0BY)

### KTM 450 Rally 2025

手冊 §22 的 75–85 kg 級距，前 6.0、後 60 N/mm。靜態下沉 46 mm，載人 108 mm。採 WP XACT PRO 7548 與 7750。依手冊下沉量檢查支撐，連桿比為遊戲假設。

[規格與手冊](https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual)、[原廠技術介紹](https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050)、[原廠展示](https://www.youtube.com/watch?v=NJ6kTrETftI)、[車款對照](https://www.youtube.com/watch?v=xuVc8rtf-xI)

### Sherco 300 SE Factory 2025

規格頁 75–85 kg 級距。前壓縮／回彈 12／12 格，後低速 14 格、高速 1.5 圈、回彈 13 格。前後簧率依規格頁，後簧與保養頁標示不同。採 Factory 版閉式前叉。手冊第 88 頁與第 119 頁分別列出 48 和 46 N/mm，採規格表的 48。

[規格與手冊](https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86)、[試騎報導](https://www.dirtrider.com/tests/sherco-300-se-factory-first-ride-review/)、[林道試騎](https://www.youtube.com/watch?v=85sJ_HMu4ZE)、[車款對照](https://www.youtube.com/watch?v=ZBRkRguAWNQ)

以上影片為車型參考連結。遊戲阻尼係數未經實車測功台驗證。

## 遊戲內的比較實驗

下表為 0.50.0 之前的單端模擬輸出。將單端從靜止位置給予 1 m/s 初始壓縮速度，撤去額外負載，以每秒 120 步運算兩秒。峰值列最大壓縮量，回穩時間取最後一次超出 ±1 mm 後的下一步。前／後順序一致。彈簧、阻尼、車重和行程都會影響結果。

| 車型 | 相對支撐 前／後 | 後端行程比 | 峰值 mm 前／後 | 回穩 ms 前／後 |
| --- | ---: | ---: | ---: | ---: |
| Honda CRF300L 英規標準版 | 0.85 / 0.82 | 直接估支撐 | 48 / 48 | 600 / 583 |
| Yamaha YZ250F 2024 | 1.26 / 1.32 | 0.42 | 31 / 28 | 358 / 350 |
| KTM 300 EXC 2024 TBI | 1.16 / 1.11 | 0.35 | 36 / 34 | 358 / 375 |
| Suzuki DR-Z400S 2024 美規 | 1.05 / 1.01 | 0.4 | 38 / 36 | 408 / 408 |
| Kawasaki KLX230 2020 日規 | 0.81 / 0.88 | 直接估支撐 | 49 / 44 | 608 / 383 |
| BMW R 1250 GS 2019 標準版 | 1.18 / 1.26 | 0.3 | 35 / 31 | 417 / 392 |
| Honda CRF150L 印尼版 | 0.88 / 0.92 | 直接估支撐 | 46 / 41 | 400 / 383 |
| Yamaha XG250 Tricker 2018 日規 | 0.96 / 1.24 | 66/172 | 40 / 36 | 383 / 308 |
| Honda XR400R 1998 日規競技版 | 1.01 / 1.08 | 0.3 | 37 / 33 | 400 / 383 |
| Yamaha Serow 250 2018 日規 | 0.95 / 0.96 | 直接估支撐 | 45 / 40 | 383 / 408 |
| Hartford VR150H 台規 21 吋高版 | 0.86 / 0.91 | 直接估支撐 | 45 / 42 | 408 / 392 |
| Yamaha YZ125 2024 | 1.16 / 1.17 | 0.42 | 34 / 33 | 358 / 342 |
| KTM 390 Adventure SW 2024 美規 | 1.31 / 1.26 | 0.27 | 33 / 32 | 367 / 375 |
| Yamaha DT125 國際氣冷雙鼓煞版 | 0.78 / 1.40 | 84/155 | 49 / 33 | 600 / 300 |
| Honda XR650L 2025 美規 | 1.02 / 1.02 | 0.29 | 39 / 36 | 425 / 425 |
| GASGAS EC 300 2025 TBI | 1.20 / 0.94 | 0.4 | 39 / 39 | 350 / 400 |
| Husqvarna TE 300 | 1.02 / 1.01 | 直接估支撐 | 39 / 37 | 392 / 375 |
| KTM 450 Rally | 1.45 / 1.06 | 0.38 | 29 / 34 | 350 / 400 |
| Sherco 300 SE Factory | 1.10 / 0.94 | 0.386 | 39 / 40 | 375 / 408 |

### 計算方式與限制

1. 一般伸縮前叉採兩支並聯。後輪端參考剛度等於彈簧率乘以「避震器位移／輪軸位移」的平方。XG250 與 DT125 採手冊全行程平均比，其餘行程比是遊戲近似值。BMW 前端與缺簧率的車款直接設定相對支撐。
2. 有資料的輪端剛度除以 8.2 N/mm，再乘以 217 kg 與總質量比的平方根，限制在 0.72 至 1.45。這些數字用於平衡遊戲，總質量包含預設 75 kg 騎士。
3. 壓縮速度在 0.24 m/s 以前採低速斜率，超過後只對增加的速度套用高速斜率。伸張另用回彈係數。三者都是依資料調整的模擬參數，無法用來設定實車。
4. 0.50.0 起，騎乘以車款標示行程分配前端 26%、後端 31% 的伸張餘量，其餘作壓縮。這是模擬下沉量。車庫看避震仍使用較小幅度的人力下壓示範。[輪胎與避震聯動](terrain-response.md)另列速度、離地與落地測試。XG250 前叉及 DT125 後簧的分段點按比例映射到這段可用行程。末段緩衝另算，PDS 提早介入。這個模型略去連桿瞬時幾何變化、摩擦與油溫效應。
