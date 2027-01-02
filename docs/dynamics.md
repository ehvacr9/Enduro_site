# 越野車動態調校

方向鍵左右控制轉向，W 前移、S 後移，觸控沿用移重操作。站姿前移蓄壓，在坡頂放開讓懸吊回伸。加速後移有利抬前輪，抓地充足時前移急煞可抬後輪。滯空時前後移重修正俯仰，左右轉向可讓車身偏轉，落地前反打回正。

## 調整順序

1. 在 [damping.js](../src/data/damping.js) 的 rideTuning.suspension 調前後軸。車款行程由 bikes.js 提供，sag 是靜態下沉比例，stiff 為基準剛度，bumpStart 是末段阻尼開始的行程比例。各車的 support、low、high、rebound 分別控制支撐、低速與高速壓縮、回彈。數值為遊戲估計。
2. rider 控制重心幾何、急煞、空中力矩和預載。lean 控制臨界阻尼回正與傾角上限。長度用公尺，時間用秒，角度用弧度，Hz 結尾的平滑參數為每秒響應率。
3. surfaces 在原有地表基值與天氣之上分別調整驅動、煞車、前後側向抓地、噴濺及震動。比較煞車時需扣除同一表面的滑行阻力，尤其是泥水。
4. 保持 120 Hz 固定步進，每步對輪端再做三次子步。垂直接觸取樣高度場和障礙物，無須遍歷 Three.js 景物網格。這是雙輪近似模型，無法表現任意懸垂面或完整剛體碰撞。

## 回歸

- node qa/dynamics.cjs 比較 60 與 120 Hz 排程、急煞、預載、空中修姿、落地、路面和回正。
- node suspension-ground-test.mjs 檢查前後輪壓縮及回彈。
- node trail-test.mjs 測試實際林道路段與操控。另以 node qa/ct125.cjs 檢查半自動車款。
- node build.mjs --pages 後設定環境變數 QA_FPS=1 並執行 node qa/playtest.cjs 可抽樣水牛坑五秒渲染率。無頭瀏覽器和行動模擬器不能代表實機耗電與持續幀率。

## 設計參考

[Rapier](https://github.com/dimforge/rapier/blob/master/src/control/ray_cast_vehicle_controller.rs) 的輪端分工、[ProjectMOTO](https://thebigsallad.itch.io/projectmoto) 的獨立移重、[Riding Dirty](https://github.com/willtran87/project-riding-dirty) 的天氣與路面回饋，以及 [XMoto](https://github.com/xmoto/xmoto) 與 [Roost](https://github.com/litlabproductions/Roost) 的飛躍操控。ProjectMOTO 和 Roost 僅作玩法參考。專案沿用自訂求解器。
