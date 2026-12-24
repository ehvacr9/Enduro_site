# 開發與部署指南

## 騎乘與地圖測試

`node tutorial-test.cjs` 驗證車庫預設、佈局圖、直接進入教學、N 檔待發動、按 E 起動、一檔拉離合器蹬退、升三檔後降檔，以及行進間通過第 12 點即完成教學。`node trail-test.mjs` 另驗證 16 款車從 N 到最高檔拉住離合器時，↓ 先煞車，停穩後持續按住 0.425 秒才蹬退，鬆開即停。教學只在選單排第一，`trails` 和 `garageRoutes` 的編號保持不變，避免影響已同步的排行、軌跡與水晶球。測試計時路線時先確認 `data-route="0"`。

- `src/field.js` 定義可騎邊界。變更路網時，以 `node trail-test.mjs` 核對淨空、正撞、擦邊、角落和蹬退。碰撞在 `src/physics.js` 處理，`src/boundary.js` 依接觸時間顯示光紋。另以 `node ride-test.cjs` 核對兩種視角、淡出、救援次數和 M 地圖文字。

- `node trail-test.mjs` 使用專案內的 Three.js 及 120 Hz 物理函式，比較全車系在窄徑與寬地的換檔、傾倒和出腿反應。驗證 16 款車以空白鍵控制離合器、左 Shift / 左 Ctrl 換檔、↑ 油門與 ↓ 煞車、← / → 轉向、W / S 前後傾和 A / D 出腿、排入 N 檔、熄火與發動、三種孤輪及右側修飾鍵不換檔，另測煞車、重複輸入、前後輪負荷、滑移和收油恢復。同步驗證 34 段路況與道路位置、16 款車的晴雨泥檔位範圍、雙轍和滾阻。調整分段資料後請一併更新[主線路書](field-study.md)與[支線路書](branches.md)。測試條件見[場景說明](trail.md)。
- 建置後執行 `node ride-test.cjs`，檢查停車場通道和兩側路面淨空、離合器、熄火重啟、左右腳姿態、行進中按 M 暫停、橫豎螢幕尺寸、音訊休眠與恢復。開啟時使用原生對話框隔離焦點，`atlas` 模式只更新地圖，不進入物理迴圈。收起時重設計時基準。
- `src/parking.js` 在場景建置階段合併靜態物件。`src/terrain.js` 的 `scatterTrailObstacles` 產生各路段障礙，渲染與碰撞共用相同位置。增減障礙後請再跑 `node regions-test.cjs`。

執行 `node planner-test.cjs` 檢查五種視窗尺寸的取景、路線提示、滾輪雙向縮放、手動旋轉、展開與減少動態效果。六條路線都用 `scout.boundsNodes` 計算取景，包含整份林道路網與教學環線。選路時清掉手動旋轉、縮放及定位狀態，再直接繪製北向全圖。預設比例 `scout.fit` 與手動縮放上下限分開，滾輪、按鍵與雙指共用範圍。

## 車庫展示測試

[排氣資料與校正方法](exhaust.md)對應 `src/exhaust.js`。執行 `node check.mjs` 檢查 16 款車的行程型式、補油、收油和 72 次升檔。建置後以 `node garage-fx-test.cjs` 檢查 16 款車的排氣口、色調、氣流距離、車體固定、鏡頭繞行、牆面設備命中、四面清洗、音效、中途續洗與 64 個保養點。`src/garage-fx.js` 管理排氣與洗車粒子，`src/model/exhaust.js` 定位排氣口，`src/weather.js` 負責車身的泥污、泡沫與水膜。

執行 `node check.mjs` 可檢查 16 款車的 72 次升檔，包括斷油標記、轉速保留率、實際合成波形與頭燈分組。接著執行 `node suspension-test.mjs` 驗證懸吊反應及考證文件連結。改動齒比、燈具或簧率時同步核對 [逐車資料](fleet.md)。

`data/equipment.js` 依車型代碼記錄燈具、參考來源及喇叭零件。`weather.js` 建車時把光色寫入 `m.beam`，供車庫和騎乘共用。新增喇叭資料時，把原廠配備和實際影片車的證據分開寫。每組音色保存基頻、相對振幅及影片連結，加裝與跨年式參照請標清楚。

`data/horns.js` 的 `hornMenus` 列出車款選項，第一項決定預設。無選單時依 `code` 查找 `primaryHorns`。跨車型借用要標出參照來源，已知改裝件放在選項裡。`option` 可為車款代號、`exc` 或 `kit`。S70 位於陣列最後，供手動選用。`hornChoices` 只在這次開啟網頁期間記錄選擇。修改後先建置，再依次執行 `node horn-test.cjs` 及 `node horn-listen-test.cjs`，驗證諧波、換車、按鍵和試聽頁。

執行 `node build.mjs` 後，以安裝了 Playwright 和 Chrome 的環境執行 `node garage-test.cjs`。測試會核對 16 款車打檔桿的移動方向與回位、前後避震行程、燈具配備和左右方向燈，再實際播放聲浪和展示，檢查四個播放鍵的圖示和字色、同鍵停止、換車、靜音、座艙切換、全車鏡頭位置與不同寬度的操作提示。

車庫使用同一個引擎合成器播放怠速、試聽與騎乘音效。`syncGarageIdle` 在音訊就緒、換車或試聽結束時傳送當前車款的怠速轉速與零油門。洗車間由車輪停妥和離場事件觸發斷電與發動，詳見[過場音效](validation.md#洗車間進出場)。`node garage-audio-test.cjs` 也檢查這段期間的主音量波形和靜音切換。車庫和規格頁的「聽聲浪」從 `marks[1]` 補油段開始，手動選取怠速仍從 `marks[0]` 開始。執行 `node garage-audio-test.cjs` 可核對主音量輸出的波形、儀表、試聽起點、換車、靜音、選路與播放結束的行為。

`audio.js` 的 `buildDemo` 以每秒 120 格記錄試聽。正常播放與跳播共用 `marks`。第 0 段為怠速，1 為補油，2 為一檔，後續依 `gearSet` 逐檔建立，`coast = count + 2` 為收油。切換車型時保留收油的語意，選擇的檔位超過最高檔則播放最高檔。`showcase.js` 的 `animateShifter` 依音訊時鐘計算踏桿位置。`advanceTour` 只更新車模與播放按鈕，由 `garage.js` 的 `displayGarage` 依目前視角繪製座艙或全車。展示使用 `pose` 和 `illuminateAft` 驅動原車模，並按 `tail.lens` 和 `tail.kit.kind` 略過缺少的燈具。

`node signal-test.cjs` 在 Chrome 實際騎乘，檢查切換方向與取消時的拇指接觸、儀表、HUD、前後燈具、音訊事件，以及暫停、靜音與未配備車款。

`src/data/signals.js` 依車型代碼記錄開關位置、行程或轉角、定位方式、聲音組別及資料來源。更動資料時同步更新[逐車考證](signals.md)。`node check.mjs` 會檢查 13 款車的配備、連結格式、44.1 與 48 kHz 合成波形及 GS 取消條件。

`src/signals.js` 的 `driveSignal` 使用展示段落時間或騎乘中的 `signalAge` 同步撥桿、前後方向燈及操作聲。`signalGesture` 另外處理 GS 按住與放開的手勢。預設亮滅各 350 毫秒，KLX230 採用 610 毫秒週期。第三次熄燈後展示取消動作，右側播完後自動停止。進入燈號展示或開始騎乘時，先合成本車會用到的短音。配備方向燈的車在燈號展示中保持音訊時鐘運作。騎乘時在按鍵事件中呼叫 `driveSignal`，首聲與燈態立即觸發，下一幀只在狀態改變時發聲。左手優先操作喇叭。車庫只在開關移動或燈態改變時重畫靜止的車模。

## 前後避震

在 `src/data/bikes.js` 維護行程 `fTravel`、`rTravel`（毫米）。`src/data/suspension.js` 依車型代碼記錄前叉形式、管徑、前後結構和來源。`tubeEstimated` 標記參照油封內徑推定的模型管徑。變更資料時同步更新[逐車考證](suspension.md)。

`src/data/damping.js` 記錄參考簧率、遊戲阻尼倍率、來源與影片。`src/suspension.js` 先以 `suspensionAxis` 計算輪端支撐及阻尼參數。`physics.js` 與 `showcase.js` 共用 `advanceSuspension`。車庫在第一次展示時預先計算兩種施力的反應，後續播放只需依時間取樣。

- `node check.mjs` 核對 16 個車型代碼、兩端資料、阻尼方向及行程限制。
- `node suspension-test.mjs` 以平地測試煞車、加速、離地、落地及回穩，也會核對[模擬對照表](damping.md#遊戲內的比較實驗)和來源連結。調整簧率、質量或阻尼後，一併更新實驗數據。
- 建置後以 `node garage-test.cjs` 檢查前叉、後連桿、兩次按壓、規格連結、切換回位，以及 1600 與 1601 像素的操作提示。

## 喇叭回歸測試

獨立試聽頁使用根目錄的 `horns.html`，建置時將 `src/data/horns.js` 分別嵌入試聽頁與遊戲，兩者均可離線使用。修改 `hornProfiles` 前先核對 [影片與量測紀錄](horns.md)。`code` 是參照音色的車款代號。`bike` 是從零開始的車庫圖檔編號，`hz` 是試聽基頻，`amps` 依序從基音列到各次諧波的相對振幅。兩台 YZ 共用 TT250 參照音。`trim` 為線性音量倍率，預設為 1。調整時請同步測試車庫、騎乘與試聽室，確認重播音量一致。保留來源連結，請勿把影片音軌打包進遊戲。

執行 `node build.mjs` 後，以 `node horn-listen-test.cjs` 檢查試聽頁。此測試需要 Playwright 和 Chrome，會驗證車圖、手機與桌面寬度、播放順序及停止功能。更動車款或頻率時，同步更新測試預期值。`node check.mjs` 另會核對 16 款車的音色、縮圖編號及諧波振幅。

執行 `node build.mjs` 後，使用已安裝 Playwright 與 Chrome 的環境執行 `node horn-test.cjs`。測試會在車庫主畫面和規格頁逐車試聽，並實際進入騎乘核對七款車的合成音與一組共用音。另以 `OfflineAudioContext` 實際合成 KLX230 與 390 Adventure 的聲音，在穩定發聲的 250 毫秒內檢查前 11 個諧波的相對振幅。測試會檢查 16 款車的拇指指節與按鍵對位，另確認 CRF300L 在按鍵重複、轉向、鍵盤與滑鼠同時按住、觸控輕點、靜音和暫停時能正確啟停。

`model/cockpit.js` 將按鈕接觸點轉到左握把的局部座標。按鈕行程 4 mm 與指節長度是遊戲動畫參數。修改開關位置時用 `camera.js` 的 `poseHorn` 檢查指腹與按鈕的距離。`horn.js` 分開處理輸入、動畫與聲音，短按保留一次完整行程，暫停、回車庫或視窗失焦時直接復位。聽喇叭或展示配有方向燈的車款燈號時會降低怠速音量。關閉音效或離開車庫時，若需讓音訊休眠，會等最後一聲喇叭觸發 `onended` 才安排休眠。

[玩家指南](guide.md) · [專案首頁](../README.md) · [部署紀錄](https://github.com/ehvacr9/Enduro_site/actions)

## 修改前先找對檔案

| 要修改的內容 | 檔案 | 連動檢查 |
| --- | --- | --- |
| 畫面結構、樣式 | src/index.html、src/styles.css | 保留程式依賴的元素 ID，檢查窄螢幕 |
| 入口、場景及共用狀態 | src/boot.js、core.js、state.js、loading.js、main.js | 啟動、切換場景、快捷鍵與更新迴圈 |
| 車款、齒比及扭力 | src/data/bikes.js、src/powertrain.js | 車庫圖表、轉速、換檔與實際騎乘 |
| 前後避震資料 | src/data/suspension.js、src/data/damping.js、src/suspension.js、src/data/bikes.js | 前叉、輪軸、座艙上蓋、展示壓縮量及規格來源 |
| 車身、車輪、避震與儀表 | src/model/ | 部件動畫、第一人稱及車庫全車展示 |
| 車庫與規格表 | src/garage.js、src/showcase.js、src/specs.js | 切換車款、試聽、避震與燈號展示及規格視窗 |
| 聲音 | src/data/voices.js、src/audio.js、src/data/horns.js、src/horn.js | 使用相同車款代號，檢查怠速與加速 |
| 地形與路線 | src/data/terrain.js、src/routes.js、src/field.js、src/data/trail.js、src/terrain.js、src/regions.js、src/scenery.js、src/navigation.js | 高度場、道路、旗門與沿線物件 |
| 行前地圖、飛行與暫停地圖 | src/planner.js、src/flight.js、src/map.js | 取消與確認選路、視角和朝向 |
| 騎乘與環境 | src/physics.js、src/camera.js、src/weather.js | 固定步長 1/120 秒，檢查乾濕路面及鏡頭 |
| 操作說明 | src/help.js、docs/guide.md | 快捷鍵改動時同步更新兩處 |

## 建置方式

在根目錄執行以下指令。檢查與建置只使用 Node.js 內建功能。

```sh
node check.mjs
node build.mjs
```

第一步比對車款代號、聲音、扭力曲線、齒比與地形格網。第二步依 [order.json](../src/order.json) 順序檢查各檔語法，組裝到同一個 game(T) 函式內，再檢查整體語法。車款、地形與音色資料分別由工廠函式提供。其餘功能檔仍共用遊戲作用域，新增頂層變數時要避免重名。新檔必須在清單中加入一次，初始化運算依賴的資料需先建立。

輸出為 dist/index.html、styles.css、three.min.js、game.js 與 previews/。直接開啟 dist/index.html 預覽。修改原始碼後要重新建置。dist 由 Git 忽略，請勿直接編輯。Three.js 隨站點提供，遊戲啟動無須 CDN，外部文件與參考影片仍需網路。

## 範例：調整一台車的扭力

1. 在 [bikes.js](../src/data/bikes.js) 依 code 找到 calibrations 中的車款。curve 各點為 [rpm, Nm]，轉速必須遞增。車架尺寸用 mm，輪胎半徑用 m。
2. 修改對應取樣點，更新資料來源或推估說明。沿用現有車款順序，模型與部分外觀資料透過索引配對。
3. 執行檢查和建置，先看車庫曲線，再以同一路線、天氣試騎。若新增車種，還需補齊車系、聲音、模型和測試中的車數。

## 排氣、聲音與起終點回歸

先執行 `node build.mjs`。執行 `node check.mjs` 核對怠速節奏、升檔、尾氣累積、峰值與方向燈遠近。用 `node trail-test.mjs` 驗證四條計時路線的出發和完賽判定，再用 `node ride-test.cjs` 檢查實際場景中的樹幹、車輛及通行空間。改動排氣參數時同步檢查[固定工況表](validation.md)。

### 自駕與計時成績

- `pilot.js` 共用 `traffic.js` 的路線預讀和換檔。騎乘接管狀態放在 `p.pilot`，取消排名則記在 `record.assisted`，只有新一趟出發才清除。自駕使用導引線跟隨，仍更新地形接觸、聲音與檢查點。
- `traffic.js` 的 `readLine` 依前方彎度、坡度與障礙收回提速，積水及停車區不加速。自駕巡航目標最多提高 16%，慢速陪騎者也會略為加快。用 `node trail-test.mjs` 比較固定視距的目標速度。要比較實際進度，可讓 CRF300L 在晴天從第一條路線起點自駕 90 秒，記錄 `p.pilot.d`，再清除車流重跑。跟車距離、煞車與待避都會影響結果。
- `standings.js` 在起跑後立即非同步取憑證。`navigation.js` 在各關卡記下分段時間。啟用自駕會撤銷憑證，完騎也再次檢查資格。排行榜由獨立的 [Worker 和 D1](../leaderboard/README.md) 提供，GitHub Pages 只發布遊戲前端。
- `main.js` 在視窗失焦時釋放操作鍵。騎乘分頁隱藏時，計時器接替繪圖迴圈呼叫 `advanceRide`，兩者共用同一個時鐘。單次背景補算上限為 1.25 秒，避免電腦喚醒時一次模擬整段休眠時間。
- `recovery.js` 以 120 Hz 更新滑行、觸地與救援。倒車期間保留 `p.pilot`，先執行滑行及救援，落地才恢復路線跟隨。自動救援和 R 救援共用這段流程。`record.assisted` 排除公開榜及個人最佳，仍可累計完騎。修改時長時同步核對服務端的救援時間下限、鍵盤提示與測試。用 `node trail-test.mjs` 對照失衡、前滑與後滑，再用 `node ride-test.cjs` 核對第一人稱及榜單。

### 視角、車流與失衡測試

- `camera.js` 中的 `rideLook` 處理拖曳及第三人稱滾輪。追尾鏡頭依半徑與仰角定位，只在地形阻擋時抬高，樹幹和牆面共用局部遮擋材質。切換視角重設偏角，雙擊一併還原鏡距，暫停時釋放指標。`recovery.js` 的 `fallPose` 用相同的側倒時間和觸地時間驅動鏡頭與 `model/assembly.js` 的手腳。
- 飛行入口呼叫一次 `trailTraffic.update(airCam.position, a.beacons)`。每位騎士沿用一個已預建的模型，飛行時暫停車流模擬，回到騎乘才依距離隱藏遠車。新手教學的車隊陣列為空，飛行與返回仍保留進度。
- `globes.js` 在 `complete()` 通過完騎條件後讀取出發時的 `runConfig`。收藏依車碼、路線索引與天氣索引分別存進 `ghk/globes-v1/`，數值為首次完騎日期的毫秒時間戳。重排路線或天氣前須遷移舊鍵。以 `node globes-test.cjs` 核對 256 種組合、空位、預覽、持久性與無儲存權限的情形。
- `ride-history.js` 沿用每格的收藏鍵，將統計卡與最佳軌跡分存於 IndexedDB `ghk/ride-history` 的 `cards` 和 `paths`。每次完騎在同一筆讀寫交易中讀舊成績、累加次數，只有自行完騎且百分秒嚴格更快時才一併更新時間與路徑。開架只讀統計卡，開圖才同時讀取該格統計與軌跡。無法寫入時退回本頁記憶體。私人同步與公開榜的計時驗證分開處理。
- `map.js` 的 `recordTrip()` 共用騎乘座標與累計距離。直線約每 0.6 公尺取樣，另記轉彎、檢查點、倒車及救援。救援落地後另起一段。每點 20 位元組，以 10 個 Int16 依序記錄 X、Z（分米）、百分秒低位及高位、時速（0.1 km/h）、檔位與旗標、航向、側傾、俯仰（毫弧度）和高度（分米）。低四位是檔位，位元 4 到 7 依序為新段、倒車、救援、站立。更動格式時須處理舊紀錄。自由探索不建立軌跡，啟用自動駕駛立即丟棄本輪取樣。
- `library-sync.js` 沿用 `standings.js` 的身分。每格的編號是車款索引 × 16 加路線索引 × 4 加天氣索引。修改順序要遷移舊資料。用 `node sync-test.cjs` 核對兩個獨立瀏覽器環境的合併、下載與身分隔離。前端發布前先更新[排行榜服務](../leaderboard/README.md)。
- `field.js` 的 `dinghu` 座標以雙黃線為基準，`t` 往南，`d` 往右。`loopWidth` 控制教學路線的半寬，`dinghu.edge` 控制幹道及路口的鋪面。`dinghu.js` 把標線、牆、建築及停車合併為靜態場景，沿用騎乘與飛行的區塊。路口照片及各段取捨見[外環比對](parking.md#0046-街景與實騎比對)。
- `tutorial.js` 使用獨立的 `lessonRoute`，沿 31、33、32 號道路繞回入口，與四條計時路線分開。沿牆與 76 巷仍用 `lessonShoulder` 的 0.55 公尺路肩，頂湖路則由 `dinghuMargin()` 取完整路幅與東側巷口的聯集。兩套邊界相交時取最短的修正向量。用 `node tutorial-test.cjs` 驗證選路、路面連續性、起步、空氣牆與整圈實際物理步進，檢查幹道橫坡及路面材質、引導線是否在外側車道、是否從兩處人行道開口出入、單步位移、12 / 12 提示、返回車庫和成就排除。新增地形時保留舊地塊的隨機種子。
- `wash.js` 控制進場、選槍、拖曳與旋轉。覆蓋圖由下至上分別記錄右側、車尾、左側與車頭，每面用 RGBA 四通道記錄水分、泡沫、洗淨量和吹水方向。`weather.js` 依車身局部座標取樣，`garage-fx.js` 沿用粒子批次呈現水柱和水滴。
- `ride-chart.js` 使用現有地形底圖與規劃路線繪製 2D 地圖。建置後用 `node history-test.cjs` 測試舊收藏、資格與同分、跨分頁更新、救援斷點、地圖縮放、手機排版和暫存模式。另以 `node ride-test.cjs` 驗證騎乘、結算、收藏架與排行榜的串接。
- `node trail-test.mjs` 測左右三種滑倒、八處路段的停讓與通過、遠端信標和里程。建置後用 `node ride-test.cjs` 測實際滑鼠拖曳、縮放、回正、起點與林地繞車時的鏡距、16 款車的坐站握把和屈膝狀態、車庫與騎乘飛行、回到騎乘和排行榜資格。

### 手排、姿勢與車流聲音

- `data/voices.js` 的 `starts` 依車款設定熄火與接火音色。修改後用 `node check.mjs` 核對兩種取樣率的啟動時序和回穩，並同步更新[逐車調音紀錄](validation.md#逐車調音紀錄)。
- `main.js` 依按鍵時間排序處理油門、離合器、手動換檔和出腿。`physics.js` 的 `manualShift` 檢查離合器、換檔時間與轉速，和自動駕駛共用 `selectGear` 的斷油、踏桿與音效。站姿參與輪荷與失穩計算，另在 `model/assembly.js` 和 `camera.js` 更新肢體和眼位。
- `keyboard.js` 的 `keyLayout`、`keyMaps` 和 `ridingTips` 決定完整鍵盤和說明。改按鍵時一併更新遊戲事件、標註及玩家指南。`help.js` 的暫停和操作說明共用 `pauseRide`，但各有獨立畫面。
- `traffic.js` 在物理步進內處理車流、碰撞和動力，每幀更新一次模型。`traffic-audio.js` 依鏡頭方向、距離、相對速度和引擎狀態控制合成器。音源接到現有主音量與壓縮器。`ride-test.cjs` 用 OfflineAudioContext 比較左右聲道、車距、補油和換檔，另測遊戲暫停時停用近車音源。

### 起點、車流與飛行邊界

- `launchS` 是外圍路網的柏油起點，`start` 仍是停車土坪內的地形基準。`navigation.js` 先反向走 31 號道路的一小段，再接到主線。改起點時一併確認救援方向、地圖、飛行地標和 CP 01 里程。
- `traffic.js` 依計時路線與土坪迴轉曲線推進每位騎士。土坪的頭尾以軸距取樣車頭方向，越過接縫時保留多走的里程。`model/trail-rider.js` 用同一位車友的模型完成上下車、步行、坐下和補水。`offBike` 控制側柱、抓握、跨腿和落座，`gaze` 控制迴轉及起步前的視線，`drink` 讓腕部和咬嘴追隨護顎。停車休息的車輛沒有引擎聲，[三處休息點](branches.md#騎士休息點)各有兩個停車位，固定以主線地標定位。`planBreaks` 依路線方向整理可用位置。`seekBreak` 預留空位，`rollToBay` 沿曲線進出，`takeBreak` 檢查車流。回到車轍才釋放停車位。停車時先避開同伴的車身和坐點，再檢查輪胎、坐點和靴子與相鄰車轍的間距，再比較坡度和地面落差。車頭角度用於顯示和碰撞，臀部、手掌及靴子依地形取高。休息中的呼吸、視線和鳴笛回應隨車流時鐘推進，切回騎乘模型時重設頭部和側柱。對話以安全帽中心加上垂直間距，投影到目前相機畫面。模型被回收、車友在鏡頭外或倒車救援時隱藏氣泡。氣泡沿用車流時鐘，淡入 0.24 秒、停留 1.88 秒、淡出 0.43 秒，暫停時一併停止。遠處降低更新頻率。車流只隨騎乘更新，離開騎乘回車庫時釋放模型占用。
- `flightBounds` 由 `rideBounds` 向四側各擴 400 公尺。騎乘和飛行共用 `edgeContact` 和兩片蜂巢牆，各自保存撞擊時間。飛行依鏡頭高度顯示牆面，另在俯視畫面標示撞擊方向。跳轉地標時只限制位置。
- `node trail-test.mjs` 另測全車種升降檔、五種路線的車流接點、土坪迴轉及清場。`node ride-test.cjs` 用實際瀏覽器檢查起點救援、地圖暫停車流、飛行兩個對角的撞牆及淡出，並確認返回時車輛與時鐘沒有改變。

## 回歸測試

可選用已安裝的 Chrome 和 Playwright 做瀏覽器測試。第一次使用且尚未安裝 Playwright 時，執行第一行。

```sh
npm install --no-save --package-lock=false playwright
node smoke.cjs
```

測試會換車、確認路線、進入騎乘、開關地圖、暫停並回車庫。也可用 `node smoke.cjs https://ehvacr9.github.io/Enduro_site/` 測試線上版。發布前另以人工檢查改動涉及的功能，例如飛行、試聽或雨天視野。

## 用 GitHub Desktop 發布

1. 選 Enduro_site 和 main，先 Fetch origin，若有遠端更新先同步。
2. 檢查 Changes，只提交相關原始碼、文件、測試與部署設定。填寫摘要，按 Commit to main，再按 Push origin。
3. 查看 [Deploy to GitHub Pages](https://github.com/ehvacr9/Enduro_site/actions/workflows/pages.yml)。`build` 工作以 Node.js 22 檢查、建置並上傳 dist。`deploy` 會等待 `build` 成功後才部署同次的 github-pages 封裝檔。只有發布工作可寫入 Pages。Markdown 文件在 GitHub 閱讀，可從遊戲操作說明開啟。
4. 部署成功後開啟[正式網站](https://ehvacr9.github.io/Enduro_site/)，確認本次變更。若仍看到舊版，可用 Ctrl + F5 重新載入。
5. 若新版本異常，先查失敗步驟。需要回復時，在 History 對有問題的提交選 Revert changes in commit，檢查後再推送。這會建立回復提交並重新部署。

## 效能與車款縮圖

車庫從 previews 載入 WebP 縮圖，第一次選取車款才建立 3D 模型。同一頁再次選取會沿用模型。修改車身外觀、塗裝或車款順序後，請使用上節的 Chrome 和 Playwright 重新產生縮圖，並一起提交 previews。

```sh
node build.mjs
node capture-previews.cjs
node build.mjs
node measure.cjs
```

measure.cjs 使用 1280 × 720 的無頭 Chrome，記錄車庫與起跑準備時間（毫秒）、騎乘頭兩幀的間隔，以及略過前 20 幀後的 100 個更新間隔。ms 依序顯示中位數、第 95 百分位與最大值。fps 為動畫回呼的平均頻率。若要比較其他版本，可在命令後附上該版本的本機 index.html 路徑。建議同一台電腦、同一視窗尺寸分次執行，避免同時跑兩個測試。實際遊玩結果會受 GPU、背景負載和天氣影響。

## 分區、畫質和版本

版本號來自根目錄 VERSION，格式為 0.0.x。發布時遞增末位，更新 README 與玩家指南後重建。建置會將版本寫入頁面標題與車庫。

- build.mjs 將 math、datum、field、data/trail 合成 Web Worker 並內嵌於 game.js。車庫開啟後開始計算全圖高度、最近路段里程與距離。完成後轉移三個陣列並結束 Worker。若無法啟動則由主執行緒計算。
- 從 0.0.6 起，prepare 會等待 buildAllRegions 建好全部地塊和道路區段（0.0.62 擴為 39 × 59 個地塊），包括林木、車轍及碰撞索引。首次騎乘和飛行共用這道載入程序。建置中分批更新進度，騎乘時依距離調整細節。
- 0.0.61 起 `prepareFlight()` 在首次載入時用 8 × 8 視口預繪全圖和最多 46 位車友。`setAirScene(true)` 開啟所有區塊和路標，還原地形原始索引。飛行保留視錐剔除，以霧濃度設定遠裁切面。只有騎乘範圍外另外建立山景與樹林。回到騎乘時清除剔除位置快取，讓 `cull()` 重新計算。
- 0.0.62 起北側空白地塊也執行 `foliageFloor`，`northClearing` 讓開建築和道路。既有地塊仍用舊座標對應的亂數種子。飛行遠山由 2 公尺邊線往外逐圈降低密度。場內依投影格距重用三組地形索引，保留相同邊線與近景頂點。草葉和碎石也在載入時準備遠景索引，只在投影小於一像素的距離省去細小三角形。近地及返回騎乘後恢復完整索引，樹冠與車模不替換。飛行依連續幀耗時獨立調整視口，回到騎乘恢復原比例。
- 飛行按 M 使用 `airAtlas`，以北朝上顯示相機及車輛，和騎乘的 `atlasState` 分開。開關地圖、解除指標鎖定、視窗失焦時清除速度、滾輪餘量與按鍵。`tutorial-test.cjs` 比對 M 與 Esc 返回前後的相機座標、角度及進度，`regions-test.cjs` 比對全圖和地標的模型與近地索引。
- 0.0.9 起樹冠、石塊與樹幹共用同一物件內的重複頂點。位置維持浮點精度，顏色、靜態物件法線和葉片彎曲量使用正規化的 8 位元屬性。以 64 公尺方格先排除遠處物件，再對近處物件按包圍球判斷。飛行開啟時須解除方格隱藏，返回騎乘再重算。後視鏡共用一張貼圖，鏡中省略細草與車轍貼花。
- 0.0.10 起，`vergeSize` 依最近道路、單雙轍及葉尖半徑限制貼路植物大小。`brushContact` 由場景和騎乘物理共用。改短草分布時保留每株亂數取樣次數，避免改變後段樹木位置。`node mesh-test.cjs` 每 0.5 公尺檢查中心線、路內輪跡與路肩，確認輪跡暢通且路旁仍有植被阻力。
- 改變天氣時以乾燥地面為基準更新對應頂點和碰撞高度。執行 node mesh-test.cjs 可驗證地塊接縫，以及乾地、泥地再回乾地的高度一致性。
- 0.0.11 起，`quality.js` 統一管理畫質，不再讀寫舊的畫質偏好。騎乘從 85% 繪圖比例起步，連續兩個半秒區間低於 45 FPS 時降低 8 個百分點，最低 61%。連續十個區間高於 55 FPS 時回升 4 個百分點，最高 85%。只縮放繪圖範圍，避免反覆配置顯示記憶體。雨天的風鏡背景與折射取樣也要同步縮放。
- 0.0.19 起，遠處密集地塊使用兩級簡化索引，兩級都保留完整邊界與碰撞高度。水花、落葉和塵土共用一個可容納 115 個實例的 `InstancedMesh`，各實例獨立更新姿態和透明度。
- 保留 1024 × 1024 陰影與水面倒影。騎乘中以不同間隔更新陰影、後視鏡及水面倒影。第一人稱的車上儀表數字約每 50 毫秒更新一次，檔位及燈號變化立即更新。物理以每秒 120 步計算，小地圖最多每秒更新 30 次。
- 安裝上述測試工具後執行 `node regions-test.cjs`，檢查背景運算、自動調整繪圖比例、雨天風鏡、FPS、第一次倒數前的完整建置、騎乘與飛行時的場景重用。

## 水坑與風鏡

晴天起跑也要先繪製水面倒影與風鏡水滴。倒影使用 384 × 216 貼圖，並以倒影相機的斜近裁切面排除水下物件，避免切換整個場景的裁切著色器。騎乘時只在 29 公尺內有水面進入視野時更新，盡量與後視鏡錯開。

手動與自駕透過 `trailForces` 呼叫 `wheelWater`，依前後輪位置分開累積水滴。水面材質保留最近八個入水點，和倒影一起繪製擴散波紋。第三人稱仍有輪胎水花，只有第一人稱繪製風鏡。起跑前先上傳騎士背號貼圖。

建置後執行 `node water-test.cjs`。測試在晴天起跑，靠近第一個水坑，檢查倒影、風鏡折射、背對水面、滿載粒子、前後輪進出水的先後及第三人稱手動和自駕水花。測試用像素讀回等待繪圖完成，遊戲本身不讀回。判定依據是首次倒影及水花都沒有新增著色器程式或貼圖，滿載粒子只多一次繪製。毫秒數供同機比較。

## 起跑倒數

建置進度由 loading.js 顯示。首次乾地不建立濕地車轍對照表。先以 Three.js 的 compileAsync 並行準備螢幕、離屏貼圖與風鏡著色器，再繪製倒影、後視鏡和風鏡。晴天清除準備用的水滴，雨天保留第一滴雨水。完成後進入 countdown 狀態，逐秒顯示 3、2、1，再切換到 ride 並顯示 GO。倒數不執行騎乘物理或累加成績。提示音使用 Web Audio 合成，遵循遊戲靜音設定。建置後執行 `node countdown-test.cjs` 可檢查載入百分比、三盞起跑燈、一般與靜音起跑、提示音與畫面同步，以及倒數期間的計時。

## 洗車效果與素材

`src/wash-room.js` 把正、負 Z 兩側牆壁分成門柱和門楣，捲門各自烘焙，僅在過場平移。車尾通過入口後才關門。出口完全開啟且接火後至少 130 毫秒，才讓車輪起步。進場時要求返回會先走完進場路徑。啟用「減少動態效果」時省略移車和長鏡頭，保留起動順序。

`washYard` 在每次進場時套用當下的 `wx`，兩端分別顯示路面、樹林、護欄、積水與夜燈。靜態景物合併幾何，雨絲只在門開啟、牆面可見且有降雨時更新。門關妥即隱藏整組外景。Sound 製作的 `shutter-down.mp3` 與 `shutter-up.mp3` 隨門開始移動各觸發一次，重設場景時不播放。

`src/garage-start.js` 用車款代碼選擇按鈕間隔、音量及播放速率，讀取 `voiceFor(b).ignition` 的 `meshHz` 和 `spinMs` 決定電發或腳發及接火時刻。靜音和切到背景時停止短音效。解碼未完成時保留原有引擎的帶轉聲，不會稍後補播。建置後執行 `node wash-transition-test.cjs`，逐車檢查模型前後緣和門片淨空、開關動作、實際播放的音檔與提前返回。另測試兩端外景、雨量、夜燈以及從雨夜換回晴天。

`src/wash.js` 在進場時依泥量建立流程，以低壓水槍開場，15% 起加泡沫和高壓沖淨。45% 起每面低壓預沖由 2.15 秒延長至 3.25 秒。水槍和泡沫槍按時間推進三趟往復軌跡，四面遮罩依右、尾、左、頭排列，各自保存水分、泡沫和清潔量。離場時回寫泥量，同頁再次進入時還原該車的步驟、掃過的區域和已完成的保養點。下一次騎乘該車時呼叫 `washBay.depart()` 清除該筆流程。

`src/air-dry.js` 依車模尺寸預算四面的吹水軌跡、乾燥遮罩與水珠初始位置。每面 3.65 秒，依作業時間計算飛行、阻力及下落，沿用洗車粒子緩衝區。執行 `node garage-fx-test.cjs` 核對槍架顯示、四面飛沫、遮罩與續洗。影片對照見[風槍吹水](care.md#風槍吹水)。

`src/wash-room.js` 建立牆面、固定槍架及點擊區。車子僅在進出場時移動。作業期間 `src/garage.js` 移動鏡頭，手動拖曳或選取視角可接管這一步的自動跟隨。啟用減少動態效果時，關閉自動跟隨並縮短進出場。

`src/data/care.js` 按車款代碼回傳兩組[保養位置](care.md)。由零件局部座標投影螢幕標記，點選標記與點選清單共用同一作業。車模變更後應檢查下鏈段和後齒盤的鏈節、輻條頭、彈簧、鎖芯和黃油嘴，並確認軸傳車沒有鏈條作業。

[GasGas 450 實車清洗](https://www.youtube.com/watch?v=nzEhRMjE-Ts)的時間軸預覽可比對 [0:33 的泡沫罐](https://www.youtube.com/watch?v=nzEhRMjE-Ts&t=33s)、[1:04 的車身近景](https://www.youtube.com/watch?v=nzEhRMjE-Ts&t=64s)與 [1:30 的後輪和地面殘泡](https://www.youtube.com/watch?v=nzEhRMjE-Ts&t=90s)。另參考 [Ninja 400 雪泡清洗](https://www.youtube.com/watch?v=5DYsna1TsMY)和[壓縮空氣吹乾示範](https://www.youtube.com/watch?v=37dNLt3eQ_U)的公開文字說明，確認清洗順序和設備用途。噴幅、流速、泥水濃度和附著時間依遊戲手感調整。

既有水槍、泡沫、吹氣、潤滑與防護音檔由 Sound 生成，剪取連續片段並交疊淡化循環接縫。高低壓水槍共用水聲，低壓降低播放速度和音量。防護只在開始時短暫播放施劑聲，乾擦不播放。建置時將 `src/wash-audio/` 的單聲道 MP3 內嵌至遊戲，進入洗車間才解碼。開關、電發、腳發也是由 Sound 獨立生成的單次音效，分別為 `switch.mp3`、`starter.mp3`、`kick.mp3`。影片原聲與畫面均未收錄在遊戲內。
