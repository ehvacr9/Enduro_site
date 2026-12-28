# 0.50.0 騎乘物理與手機入口驗證

## 孤輪有沒有額外幫助

有。比對版本紀錄後，找到三個會改變起輪難度的條件。它們在共用騎乘邏輯中生效，影響範圍包含一般林道。這幾處改動沒有重寫 19 款車的馬力、扭力、重量或齒比，無法從程式推論原作者的用意。

| 版本與提交 | 原本效果 | 本版處理 |
| --- | --- | --- |
| 0.40.0 · dfdaf91 | 彈離合時，前叉卸載會在後輪推力之外，再給起輪比值最高 0.46 的加成 | 移除額外加成，保留懸吊本身的伸縮 |
| 0.48.0 · b3bd8a9 | 靜止彈離合再加 0.19 | 移除這項預載獎勵 |
| 0.48.0 · b3bd8a9 | 靜止彈離合的起輪速度門檻降到 0.08 m/s | 彈離合統一採 0.21 m/s，從靜止釋放後再判斷 |

[前輪離地的受力條件](https://www.revzilla.com/common-tread/understanding-why-motorcycles-wheelie)和[單軌車輛的抬輪辨識研究](https://skoge.folk.ntnu.no/prost/proceedings/ecc-2013/data/papers/0193.pdf#page=1)提供判斷依據。遊戲在 `src/terrain.js` 比較輪胎傳出的推力與重心、坡度所需的起輪門檻。`src/physics.js` 保留引擎轉差、離合器接合所產生的短暫驅動力與抓地限制。轉動慣量、重心和門檻仍是遊戲近似值。教學只檢查這次動作是否從靜止開始、前輪是否真的越木及落地，玩家可繞行。

- `node practice-test.mjs` 會比對教學與林道的彈離合反應。相同輸入下有 18 款車從靜止越木。BMW R 1250 GS 未達標，測試也檢查了偏離橫木時不會取得動作判定。
- `node mobile-wheelie-test.cjs` 在手機模擬環境測 19 款車各三種動作，45 組成功落地，12 組在測試輸入下未達標。另有 95 組誤判防護測試。這些結果不能推論實車可否完成某種特技。

## 輪胎、避震與地形

[機車垂直動力學模型](https://repository.unitbv.ro/server/api/core/bitstreams/d0528384-2ebf-4ec5-bfac-460186bd7684/content#page=4)及 [BulTrans 機車動力學論文](https://bultrans.org/files/proceedings/bultrans-2020.pdf#page=98)分開描述車體、前後輪、路面和車身俯仰。遊戲採前後兩個獨立的垂直支點，將支點高度合成車架升沉與俯仰，省略完整多剛體求解。車款差異沿用[各車的行程、彈簧與阻尼考證](damping.md)，例如 [Honda CRF300L 規格](https://powersports.honda.com/motorcycle/dual-sport/crf300l/2025/crf300l)前後行程均為 10.2 英吋。

1. 前後輪依軸距分別取樣，輪胎半徑影響越過尖脊時的支撐高度。壓過可通行的橫木時，地形只驅動輪胎一次，移除重複的向上速度脈衝。
2. `src/suspension.js` 每秒做 120 次物理更新，每步再分三段。輪胎壓縮提供非負支撐力，彈簧與阻尼依輪組和車體的相對位移、速度傳力。壓縮分低速與高速，回彈獨立計算。觸底與伸張極限共用兩端質量加權後的速度。
3. 離地與重新接觸跨步記錄。前輪卸載影響轉向，後輪卸載影響推進，煞車也會受接地狀態影響。輪組位置、視角、接地陰影和水花使用相同的接地資料。
4. 前後靜態配重暫估 47／53，靜態下沉占行程 26%／31%，輪胎靜態變形 9／12 mm。以總重 217 kg 為基準，前後簧下質量分別估 11／15 kg，隨總質量平方根變動。這些參數缺少逐車量測，仍未涵蓋胎壓、油溫、前叉摩擦及連桿瞬時幾何變化。

### 可重現的垂直反應測試

執行 `node suspension-ground-test.mjs`。以下為 19 款車前後共 38 個輪端的獨立模擬，峰值從靜態下沉後的位置算起。輸入是共用路面高度曲線，沒有加入操作或騎士姿勢變化。

| 路面輸入 | 峰值壓縮範圍 |
| --- | --- |
| 46 mm 減速丘，1.4 m/s | 前後合計範圍 5.5～10.7 mm |
| 同一減速丘，7 m/s | 前 23.5～31.3 mm，後 22.7～30.6 mm |
| 路面突然下降 280 mm | 前後合計範圍 62.7～96.3 mm |

另檢查靜態平衡、連續起伏後回穩、荷重轉移、觸底及未觸底兩種極限反應。`practice-test.mjs` 也重播 19 款車的定時輸入，對照 60、120、144、240 Hz 及中途換幀率的物理狀態。

## 回望、導覽與主畫面

- 參考[眼球、頭部和軀幹共同轉向研究](https://pubmed.ncbi.nlm.nih.gov/20198364/)，大角度回望時讓肩膀、頭部和視點分擔轉動。左右各 132°、合計 264° 是遊戲取景選擇。研究對象與騎車情境不同，角度不代表頸部活動極限。
- `departure-test.cjs` 和 `mobile-display-test.cjs` 檢查回庫導覽、桌機滑鼠與橫向手機觸控。一般點擊和焦點切換不會關掉提示。
- 依 [WebKit 全螢幕配置](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)與 [Apple 網頁 App 狀態列規格](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html)讓畫面滿版，按鍵保留安全邊距。安裝模式啟動初期重新比對可用視窗，避免沿用暫時縮小的視埠。
- [LINE 外部瀏覽器參數](https://developers.line.biz/en/docs/line-login/using-line-url-scheme)只用於一般 LINE 內建瀏覽器，另提供手動開啟與複製網址。外部瀏覽器依 [iPhone](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27) 或 [Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en) 顯示加入主畫面的步驟。支援安裝事件時才顯示直接安裝按鈕。已安裝模式與桌面版略過提示。
- `node home-screen-test.cjs` 在 Chromium 模擬 LINE、一般瀏覽器與主畫面開啟，包含初始可見寬度 750 px、佈局寬度 844 px 的案例。尚未在實體 iPhone 或 LINE App 驗證。
