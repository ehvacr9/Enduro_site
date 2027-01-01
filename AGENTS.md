# 台灣越野錄發布規則

- 站主要求提交推送時，推送到公開儲存庫 main，確認 Deploy GitHub Pages 執行成功，線上 revision.txt 應對應該次提交。保留其他使用者尚未提交的修改。
- 僅部署到 GitHub Pages。保留原正式版 chatgpt.site 及其資料，不更新或重新部署。不再使用 Beta 站。
- 原創程式碼使用 MIT 授權，第三方圖資、素材保留原授權。

## iPhone 介面回歸檢查

- 每次改動畫面、介面、觸控行為或畫布尺寸，交付前主動執行 `node qa/iphone/check.cjs`。依 [WebKit 檢查指南](qa/iphone/README.md) 查看報告，人工檢視受影響畫面的橫直向截圖，修正問題並重跑。若新增畫面或互動，也要補進檢查流程。
- 完成時說明測試範圍、結果及無法驗證的部分。分清 Playwright WebKit 模擬與實體 iPhone Safari。若環境沒有 WebKit，依指南安裝，不能以 Chrome 改用 iPhone 裝置描述代替。
