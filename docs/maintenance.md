# 開發與部署指南

[玩家指南](guide.md) · [專案首頁](../README.md) · [部署紀錄](https://github.com/ehvacr9/Enduro_site/actions)

## 修改前先找對檔案

| 要修改的內容 | 檔案 | 連動檢查 |
| --- | --- | --- |
| 畫面結構、樣式 | src/index.html、src/styles.css | 保留程式依賴的元素 ID，檢查窄螢幕 |
| 入口、場景及共用狀態 | src/boot.js、core.js、state.js、main.js | 啟動、切換場景、快捷鍵與更新迴圈 |
| 車款、齒比及扭力 | src/data/bikes.js、src/powertrain.js | 車庫圖表、轉速、換檔與實際騎乘 |
| 車身、車輪、避震與儀表 | src/model/ | 部件動畫、第一人稱及車庫特寫 |
| 車庫與規格表 | src/garage.js、src/specs.js | 切換車款、試聽及規格視窗 |
| 聲音 | src/data/voices.js、src/audio.js | 使用相同車款代號，檢查怠速與加速 |
| 地形與路線 | src/data/terrain.js、src/terrain.js、src/scenery.js、src/navigation.js | 高度場、道路、旗門與沿線物件 |
| 行前地圖、飛行與即時地圖 | src/planner.js、src/flight.js、src/map.js | 取消與確認選路、視角和朝向 |
| 騎乘與環境 | src/physics.js、src/camera.js、src/weather.js | 固定步長 1/120 秒，檢查乾濕路面及鏡頭 |
| 操作說明 | src/help.js、docs/guide.md | 快捷鍵改動時同步更新兩處 |

## 建置方式

在根目錄執行以下指令。檢查與建置只使用 Node.js 內建功能。

```sh
node check.mjs
node build.mjs
```

第一步比對車款代號、聲音、扭力曲線、齒比與地形格網。第二步依 [order.json](../src/order.json) 順序檢查各檔語法，組裝到同一個 game(T) 函式內，再檢查整體語法。車款、地形與音色資料分別由工廠函式提供。其餘功能檔仍共用遊戲作用域，新增頂層變數時要避免重名。新檔必須在清單中加入一次，初始化運算依賴的資料需先建立。

輸出為 dist/index.html、styles.css、three.min.js 與 game.js。直接開啟 dist/index.html 預覽。修改原始碼後要重新建置。dist 由 Git 忽略，請勿直接編輯。Three.js 隨站點提供，遊戲啟動無須 CDN，外部文件與參考影片仍需網路。

## 範例：調整一台車的扭力

1. 在 [bikes.js](../src/data/bikes.js) 依 code 找到 calibrations 中的車款。curve 各點為 [rpm, Nm]，轉速必須遞增。車架尺寸用 mm，輪胎半徑用 m。
2. 修改對應取樣點，更新資料來源或推估說明。沿用現有車款順序，模型與部分外觀資料透過索引配對。
3. 執行檢查和建置，先看車庫曲線，再以同一路線、天氣試騎。若新增車種，還需補齊車系、聲音、模型和測試中的車數。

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
3. 查看 [Deploy to GitHub Pages](https://github.com/ehvacr9/Enduro_site/actions/workflows/pages.yml)。工作流程用 Node.js 22 檢查並建置，僅發布 dist。Markdown 文件在 GitHub 閱讀，可從遊戲操作說明開啟。
4. 部署成功後開啟[正式網站](https://ehvacr9.github.io/Enduro_site/)，確認本次變更。若仍看到舊版，可用 Ctrl + F5 重新載入。
5. 若新版本異常，先查失敗步驟。需要回復時，在 History 對有問題的提交選 Revert changes in commit，檢查後再推送。這會建立回復提交並重新部署。
