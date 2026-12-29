# 光華坑林道發布規則

- 站主要求「提交、推送」時，將本次變更推送到私人儲存庫的 `main`，確認 Deploy Beta 自動執行及 Beta 站版本。毋須重複推送。保留其他使用者尚未提交的修改。
- 正式站僅在站主明確確認要發布的 Beta 版本後，依[發布指南](docs/maintenance.md#用-github-desktop-發布)使用 Release Production。一般推送、測試或更新 Beta 都不代表同意發布正式站。
- 首次啟用正式站多人服務時須保留正式站現有遊戲檔與排行榜。測試站的資料和憑證不可搬到正式站。

## iPhone 介面回歸檢查

- 每次改動畫面、介面、觸控行為或畫布尺寸，交付前主動執行 `node qa/iphone/check.cjs`。依 [WebKit 檢查指南](qa/iphone/README.md) 查看報告，人工檢視受影響畫面的橫直向截圖，修正問題並重跑。若新增畫面或互動，也要補進檢查流程。
- 完成時說明測試範圍、結果及無法驗證的部分。分清 Playwright WebKit 模擬與實體 iPhone Safari。若環境沒有 WebKit，依指南安裝，不能以 Chrome 改用 iPhone 裝置描述代替。
