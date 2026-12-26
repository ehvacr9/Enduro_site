# 光華坑線上計時榜

[正式遊戲](https://guanghua-enduro.fairaura1.chatgpt.site/) 的 J 面板呼叫 [排行榜 API](https://guanghua-enduro-ranks.fairaura1.chatgpt.site/v1/board?route=0&weather=0&rain=0)。成績由獨立的 Sites Worker 寫入 D1。推送遊戲 `main` 只會更新 Beta 遊戲前端。Beta 查詢同源的 `/v1/` 並使用獨立資料庫。正式排行榜 Worker 須獨立部署。

## 執行和部署

1. 在專案根目錄用 Node.js 24 執行 `node leaderboard/test.mjs`。測試使用記憶體 SQLite，不會寫入正式資料庫。`node ride-test.cjs` 透過 Playwright 將請求攔截到相同的測試環境。
2. 修改服務後，將 `worker.mjs` 同步至排行榜服務原始碼的 `worker/index.js`，同步 `drizzle/`。保留原專案與 DB 綁定。資料表變更一律新增有序 migration，勿覆寫已部署的 SQL。
3. 在服務專案執行 `npm run build` 與 `npm run validate`，發佈包含 `server/index.js`、`.openai/hosting.json` 和 `drizzle/` 的版本。部署後從遊戲網域驗證公開查榜及跨來源請求。變更路線、檢查點數量、車款索引或雨量階距前同步更新驗證和測試。

## 排名與身分

`GET /v1/board` 的前十名與查詢名次鄰位都帶有 `date`。服務將既有 `best.finished` 的 Unix 毫秒轉為台灣日期 `YYYY-MM-DD`，不公開時分秒。只有更快的完騎才會改寫最佳成績與日期，舊紀錄不需搬移。

- `GET /v1/board?route=0&weather=0&rain=0&name=...` 只傳回前十名與指定暱稱的鄰位。每組依百分之一秒、第一次達成該成績的伺服器時間及玩家編號排序。
- `POST /v1/player` 登記或更新公開暱稱。`POST /v1/restore` 以同步碼取回暱稱。瀏覽器以隨機 UUID 產生同步碼，服務端只保存 SHA-256 摘要。同步碼等同身分憑證，避免在網址、範例或日誌記錄。瀏覽器只保存目前使用的身分，失去同步碼無法單靠暱稱取回寫入權。
- `POST /v1/start` 簽發單輪憑證，固定路線、天氣和車款。`POST /v1/cancel` 撤銷自駕場次。`POST /v1/finish` 驗證時間、檢查點數量與順序、救援下限及自駕旗標。以資料庫批次消耗憑證和更新個人最佳，同一筆完騎可安全重試。憑證 24 小時後失效，在後續出發時清除。接收 JSON 請求正文，遊戲使用簡單跨來源請求。
- 這是休閒遊戲的成績檢查。遊戲模擬仍在瀏覽器執行，無法完整防止修改客戶端、另建身分或偽造分段資料。虛擬車流不會發出計時請求。
## 水晶球與私人最佳紀錄

`0001_collection.sql` 新增 `completions` 和 `journeys`，不修改原榜單。以下請求都用 POST，在正文帶入原玩家的同步碼，伺服器驗證後依玩家 ID 查詢。私人紀錄不影響公開排行。

- `/v1/collection` 接受裝置識別和最多 304 格（19 款車，每車 16 格，舊車編號不變）的首次時間與本機累計。每台裝置只認單調遞增的次數。回傳各格的首次日期、完騎總次數、該裝置已記次數與最佳摘要。
- `/v1/record` 接受單格的統計與 Base64 編碼軌跡，檢查分段與終點時間。只有時間嚴格較短時才能原子替換整筆紀錄。舊水晶球可以只有日期，沒有時間或軌跡。
- `/v1/journey` 按需取得一格的最佳時間和完整路線。同步碼不放在網址或公開榜資料中。
- 使用 `node leaderboard/test.mjs` 驗證資料庫權限及重送。先建置遊戲，再用 `node sync-test.cjs` 測試跨瀏覽器傳送。兩者均使用記憶體資料庫。
