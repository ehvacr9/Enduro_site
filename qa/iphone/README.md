# iPhone 介面檢查

## 操作指南

設定 `QA_GUIDE_ONLY=1` 後執行 `node qa/iphone/check.cjs`，會以 GitHub Pages 模式建置，檢查四組裝置的橫直向章節連結、表格寬度與「鍵盤速查」跳轉。檢視 `test-results/iphone/guide/index.html`，確認連結文字不斷行，按鍵和動作可以同時看見。

清除 `QA_GUIDE_ONLY` 後，設定 `QA_OFFROAD=1` 並執行 `node qa/iphone/check.cjs --only=se`。檢視 `offroad-coast`、`coast-cave`、`coast-flight` 與 `coast-riding` 的橫直向截圖，確認從水牛坑選擇蝙蝠洞、飛行返回、騎乘與顯示全圖時仍能找到洞口。這一輪也會進入車庫，核對手排車與 CT125 的「操作說明」內容和完整指南連結。檢視 `ct125-help` 的橫直向截圖。

設定 `QA_PLANNER_ONLY=1` 後跑 `node qa/iphone/check.cjs --only=se` 可單獨驗證場地選擇、起點、滿版縮放下限、天氣與雨量。連續縮小應維持原取景與出發點，並停留在場地詳圖。檢視 `forest-detail` 的地標是否重複、`offroad-forest` 的底圖是否延伸到四角，以及 `weather` 的套用按鈕在橫直向是否都能點按。

設定 `QA_FOREST_FLIGHT_ONLY=1` 後執行 `node qa/iphone/check.cjs --only=se`，檢查光華坑的 3D 飛行、垂直俯瞰與返回場地。檢視 `test-results/iphone/forest-flight/index.html`，確認路網外的林地自然銜接遠山。

用 Playwright 的 WebKit 載入本機建置的遊戲，檢查不同可視範圍中的布局與觸控。每次修改畫面都要看實際截圖。測試不會登入、提交成績或連進真人房間。

檢視 routes 時，短螢幕還要比對點開摘要後的 route-description。比對 ride 與 folded、trail 與 trail-folded 時，確認收合後按鈕仍可觸控、教學保留當下提示，且能直接由地圖圖示進入大地圖。

檢視 `trail-folded` 與 `launch-cue` 時，收合後不應提示已隱藏的自動駕駛。發動後的起步提示應位於操作區之間，使用離合器和升檔的觸控名稱。

檢視 `trail` 和 `launch-cue` 時，地名、路況與檢查點應對準螢幕中央，和兩排工具留有間距。測試會在畫面外觀不變的情況下，用一份隱藏的資訊欄測量長地名、路況與轉彎指引是否增加行數。

檢視 `headlight` 時，發動後的大燈按鈕應位於原本發動鍵的左半格，右半格沒有按鈕。測試會點亮大燈，輕點右半格確認燈號不變，再點大燈還原。

iPhone 12 瀏覽器情境另取 `kids-face` 和 `kids-spur` 兩張第一人稱畫面。直上線應看得見雙轍，右側繞樹線只留一條土徑。比對地名、坡頂視線與觸控區，直向時仍可操作。另可在專案根目錄執行 `node kids-hill-test.mjs` 檢查兩線的坡度與接地。

## 第一次安裝

在專案根目錄使用 Node.js 24 和 npm。測試依賴只裝在本目錄，遊戲和部署不需要安裝瀏覽器。

```sh
npm --prefix qa/iphone install
npm --prefix qa/iphone run install-browser
```

已提供 Playwright 的開發環境也可使用現有的 `NODE_PATH`。此時以同一套 Playwright 的 CLI 安裝 WebKit。若引擎存放於專案根目錄的 `node_modules/.pw-browsers`，檢查程式會自動選用該目錄。已明確指定的 `PLAYWRIGHT_BROWSERS_PATH` 優先。

## 修改畫面後

流程包含左右轉向與前後重心兩個校正畫面。測試用合成重力向量模擬橫握與回正，在第二步取消後改用左右鍵進入教學。檢查洗車流程名稱是否維持單行，並在飛行地圖實際切換「全圖」與「本路線」。

量測人偶旁九個裝備標籤的實際觸控高度，點選邊緣確認類別同步切換。逐一換上含較長品名的裝備，檢查每個品牌與型號的文字邊界，並在測試用的獨立瀏覽器儲存這套穿搭。比對 `kit`、`kit-long` 與 `kit-guide` 的橫直向截圖，確認字樣完整、標籤避開人偶和視角列。

主畫面啟動與 SE 小螢幕情境也涵蓋第 9 關的彈離合示範、教學飛行道具、試穿導覽提示與第 13、14 步確認光華坑自由探索。請一併檢視 `clutch-lift` 與 `route-confirm` 截圖，確認導覽摘要與確認鍵同時可見。

```sh
node qa/iphone/check.cjs
```

測試會以本機測試編號重新建置 `dist/`。網頁請求由 Playwright 攔截，靜態資源只從該目錄讀取，房間使用測試資料，完騎後檢查結算與個人設定。保留 Blob Worker、Three.js 和正常遊戲迴圈。請讓這次檢查跑完再做其他建置。自動發布會重新建置符合實際版本的檔案。

### 車庫右側面板

車庫或字級變更時，建置後另跑 `node qa/iphone/garage-panel.cjs`。需安裝桌面 Chrome，並沿用上方的 Playwright WebKit。開啟 `test-results/garage-panel/index.html` 可看各組截圖及按鈕位置。同目錄的 `report.json` 記錄瀏覽器、裝置設定、寬高、安全區、行距及失敗項目。`summary` 依序為規格面板頂端與底端、開始騎乘頂端與底端、選車列頂端的 CSS 像素座標。

- `garage-viewports.cjs` 從 Playwright 取得 iPhone、Pixel、Galaxy 的裝置設定，包含部分摺疊機內外螢幕。每組連續改變三次可用高度，模擬瀏覽器工具列收放。另測不綁機型的斷點前後、極矮視窗、左右不等的安全區及不同顯示密度常見的寬高。裝置名稱與尺寸清單只用於測試。
- 選樣參考台灣手機王的 [2024 年度熱門榜](https://www.sogi.com.tw/articles/data_report_2024/6263890)、[2025 年銷售榜](https://www.sogi.com.tw/articles/jyes/6267861)及 [2026 年 11 月熱門榜](https://www.sogi.com.tw/articles/report-smartphone/6270267)。依 [iHateBugs](https://ihatebugs.dev/devices) 與 [1440px](https://1440px.com/screen-sizes/android-phones/) 的資料補測 Galaxy S／A 系列、小米、Redmi、POCO、OPPO、vivo、Xperia 等常見視窗尺寸。同一尺寸可能對應多款手機，同一手機也可能有數種尺寸，不能據此推定個別實機已驗證。
- 使用建置後的 HTML、樣式、實際視窗量測和 19 款車的規格與縮圖。在正常及加大行距下檢查面板、選車列、工具與操作按鈕的範圍、文字溢出和觸控命中。極矮視窗可收起規格條，但「規格與曲線」必須仍可用。各手機設定另在 XG250 Tricker 上點按「開始騎乘」和「線上模式」，用測試回呼確認收到點按。
- 這項掃描只載入車庫介面。另用上方的 WebKit 流程確認直向及橫向遊戲操作，用 `node garage-flip-test.cjs` 和 `node android-display-test.cjs` 確認 Chrome 的翻面、觸控及進場行為。兩種模擬都不能取代實機測試。

| 代號 | 裝置 | 橫向可視範圍 | 直向可視範圍 | 模擬條件 |
| --- | --- | --- | --- | --- |
| se | iPhone SE 第三代 | 667 × 295 | 375 × 548 | 小螢幕、瀏覽器工具列展開 |
| iphone12 | iPhone 12 | 844 × 304 | 390 × 664 | 橫向兩側各 47、底部 21 |
| max | iPhone 15 Pro Max | 932 × 380 | 430 × 739 | 橫向兩側各 59、底部 21 |
| app | iPhone 12 主畫面啟動 | 844 × 390 | 390 × 797 → 390 × 844 | 橫向同 iPhone 12，直向頂部 47、底部 34 |

主畫面模式會模擬系統先保留 47 點高度再恢復完整視窗。直向、橫向都能直接看到邀請與按鈕。

計時路線的完騎檢查使用本機模擬憑證，直接將里程推進至終點。確認水晶球展示時沒有第二個對話框，點「查看成績」後比對 `finish-name`。SE 點「稍後再說」，其他分頁檢查 `score-profile` 的名稱欄和登錄按鈕，返回成績時不得重複提示。

分頁與主畫面都要核對畫布、觸控位置和安全區。

主畫面與 SE 的 `eight` 和 `clutch-lift` 截圖分別檢查 8 字迴轉與孤輪的練習提示。測試會模擬完騎，檢查 `handoff` 中的兩個選項，實際點「開始介面導覽」後檢查 `garage-tips`。飛行應能看見全程三組減速丘。

尺寸和邊距以 CSS 像素表示。這些是可重現的測試條件。實際 Safari 工具列高度會隨系統版本與使用情境改變。程式以扣除工具列後的視口測試，並把模擬邊距提供給樣式表的 `env()` 讀取處。實際旋轉方向、邊距換算、彈窗布局及觸控座標仍交給遊戲處理。

進入遊戲後轉直不應暫停或遮住原畫面。手動暫停與已開啟的對話框應保留，移動中的車輛應繼續計時。

- 開啟 `test-results/iphone/index.html`。預覽依遊戲方向顯示，點圖片可看原方向 PNG。`report.json` 記錄每個畫面的邊距、觸控次數和異常。輸出不進 Git 或網站。
- 騎乘時另模擬工具列收合，保持方向不變，橫向增加 40 個 CSS 像素，截圖後還原並再次檢查按鍵位置。主畫面模式不做工具列伸縮。
- 逐一查看改動相關的橫直向畫面，包括文字換行、下拉選單對比、視角、3D 物件與控制列間距。確認可捲動內容確實能到達末項。在 Windows 上，WebKit 的截圖工具可能略過 WebGL 合成層，測試只在截圖時把原本的繪圖緩衝區複製到同位置的透明觸控穿透圖層。測試結束會移除圖層。
- 檢查器會標記缺少的必要控制項、越界、重疊、點按中心被遮住、按鈕內容溢出、畫布尺寸不符、非預期請求、執行錯誤及流程逾時。可捲動清單中尚未捲入的項目會略過，必要控制項另行檢查。若失敗會回傳非零結束碼。
- 除錯時可跑 `node qa/iphone/check.cjs --only=se`，代號依上表替換。單一條件的報告在同名子目錄。改完後再跑完整檢查。新增功能時，把實際點按和畫面加入 `exercise()`，以 `shot()` 宣告操作區與必要元件。
- 若涉及多指、陀螺儀、音訊或瀏覽器尺寸變化，另跑相關的 `mobile-*-test.cjs`。這套 WebKit 測試以真實瀏覽器觸控事件檢查點按及放開，不量測實機觸控延遲、FPS、溫度、實體鍵盤或感測器。

[Playwright 的 WebKit](https://playwright.dev/docs/browsers#webkit) 和 iPhone 上的 Safari 在系統整合及媒體能力上仍有差異。可用實機時請再驗證瀏海與動態島、工具列收放、系統鍵盤、手勢和聲音。安全區處理可參照 [WebKit 的全螢幕與安全區指南](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)。

## 虛擬訓練場

執行 `node qa/iphone/check.cjs --academy`，以 WebKit 模擬 iPhone SE，檢查選路、起步、地圖、八字廣場和定點煞停。報告在 `test-results/iphone/academy/index.html`。橫向要看得見橘框及教學提示，直向應暫停並提示旋轉。

水牛坑整合檢查使用 `node qa/iphone/check.cjs --maps`，涵蓋選圖、騎乘、地圖與飛行返回。只檢查小螢幕時，在 PowerShell 設定 `$env:QA_COAST="1"` 再執行 `node qa/iphone/check.cjs`。

## 越野場地入口

在 PowerShell 設定 $env:QA_OFFROAD='1'，再執行 node qa/iphone/check.cjs --only=se。檢視首次選場、台灣地圖、兩處場地的詳細地圖及騎乘地圖。重新整理後檢查繼續騎乘與重新選場。QA_FOREST=1 另檢查導覽、飛行與自由探索。QA_LINKOU=1 僅供離線地理底圖研究工具使用。
