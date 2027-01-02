# 龜山中坑場勘與建模紀錄

從台灣地圖選「龜山中坑」，可由練功場、茶園、電塔及南北林徑共 11 處起步。兩條練習線共用一塊土坪，A 線有兩道原木和水泥管，B 線是波浪土丘。可從側面繞過障礙，經東側開口直接騎入稜線。主環線約 2.77 公里，全場線段合計約 5.65 公里，路線網格高程約 198 至 252 公尺。其中約 4.33 公里依公開道路及小徑線形改編，其餘約 1.32 公里為重建路段。這些數字由遊戲取樣計算。

場內有私有地，活動路線依年份與天候變動。本圖供虛擬騎乘，不能用來導航或判定通行權。

## 考證與取捨

| 參考 | 使用範圍 | 限制 |
|---|---|---|
| [宏太《初探龜山中坑林道》影片說明](https://www.youtube.com/watch?v=kS5_3D5uRRg) 和 [2022 阿季盃活動簡章](https://www.photou.com.tw/zh/activity/activity_desc.php?activity=98) | 比對入口及門前廠房，分別約 25.032620、121.348031 與 25.032613、121.347893。簡章記載雙人 A、B 障礙線 | 導航點相隔約 14 公尺，無法據此定位場內每項設施 |
| [國土測繪中心 PHOTO2 航照](https://maps.nlsc.gov.tw/) 與 [中坑茶園現地紀錄](https://ych2013.pixnet.net/blog/posts/9576770692) | 比對廠房、入口左側茶園、往前右方練習區、南段大片茶園、林緣和輸電走廊 | 僅目視參考。林冠下的細節不可判讀，場內未使用航照貼圖 |
| [TORRA 2025 賽事資料](https://torra-x-kenda-zhongkenglindaonailisai.webnode.tw/關於我們/) 和 [Jarvis 活動紀錄](https://forum.jorsindo.com/thread-2570855-1-1.html) | 樹林、溪床、陡緩坡、障礙場及大型水泥管 | 障礙尺寸和間距、A/B 線位置、棚架及路標為遊戲調校 |
| [東森新聞賽道報導](https://news.ebc.net.tw/news/living/405787) 和 [TVBS 實騎報導](https://news.tvbs.com.tw/local/2398736) | 連續波浪、泥濘、狹窄山腰路徑與陡降 | 報導的 5.5 公里指當屆比賽。未取得該屆完整 GPX，不以總長接近推定路線相同 |

## 可重建的圖資

- 以 TWD97 / TM2 121 分帶東距 285120、北距 2769440 公尺為原點，遊戲中為 x = −8000、z = 0，東、南為正方向。站號 80 至 94 各自計距。場地獨立載入，不會打通其他地圖。
- [高程資料](../src/data/zhongkeng-dtm.js) 來自內政部 [2026 年 20 公尺網格數值地形模型](https://data.gov.tw/dataset/178729)，依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。裁切後以分米存放，內插至 1 公尺碰撞網格。局部整平、開路、車轍、波浪、溪溝和碎石為程序生成，精度仍受原始格網限制。
- [路網摘錄](../src/data/zhongkeng-tracks.js) 由 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 提供，依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 授權。詳見[原始圖磚](../world/README.md)。在專案根目錄執行 `node world/zhongkeng.cjs` 可重建兩份資料。地圖相關衍生資料延續各自授權。
- [路線組合](../src/zhongkeng.js) 中，主環線採 775716907、787966993、935390337、935390571 片段。南稜內環採 940574831，東側及茶園支路另含 787966992、775716906、1435258016。公開資料中的「楓樹坑越野道」沿用原名。多條線在同一岔口相接，遊戲略微平滑折角並依坡面調寬。
- 編號 9 至 14 的溪床、東林連絡徑、茶園邊徑、練功場雙線及出口依地勢與練習需求推估。溪水為局部淺水效果，未使用水文測量。遊戲用地名不代表所有車友的慣用稱呼。

## 驗證

`node qa/zhongkeng.cjs` 檢查出發點、道路投影、主環線閉合、端點連通與坡度。建置 `node build.mjs --pages` 後，`node qa/zhongkeng-play.cjs` 在離線 Edge 測試選場、起步、地圖、3D 飛行、離場及續騎。行動介面依 [WebKit 指南](../qa/iphone/README.md) 測試。設定 QA_OFFROAD=1 與 QA_ZHONGKENG_ONLY=1 後執行 `node qa/iphone/check.cjs --only=se` 可單獨驗證中坑。
