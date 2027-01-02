# 台灣越野錄 · Taiwan Enduro

開發版 **0.1.1**　·　[版本號](VERSION)

**[立即遊玩](https://ehvacr9.github.io/Enduro_site/)**　·　[操作指南](docs/guide.md)　·　[聽車款喇叭](https://ehvacr9.github.io/Enduro_site/horns.html)　·　[版本紀錄](CHANGELOG.md)

《台灣越野錄》是一款以台灣林道和海岸為舞台的單人 3D 越野機車遊戲。從 21 款機車挑一台，在台灣地圖選好出發位置與天氣，就能自由探索。想先看看坡度和岔路，可以在場地地圖開啟 **3D 飛行**，從空中找一條想騎的路。

手機直向、橫向和電腦瀏覽器都能玩。建議使用支援 WebGL 的瀏覽器，並開啟硬體加速。

## 今天想去哪裡騎？

| [光華坑林道](docs/field-study.md) | [林口水牛坑](docs/shuiniukeng.md) | [中坑](docs/zhongkeng.md) |
| --- | --- | --- |
| ![光華坑林間停車場的第一人稱起步畫面](docs/screenshots/guanghuakeng.png) | ![從第三人稱視角看水牛坑的牛群與黃土坡](docs/screenshots/shuiniukeng.png) | ![中坑林下溪床的淺水與碎石](docs/screenshots/zhongkeng.png) |
| 從停車場進入竹林和溪谷，在樹根、車轍與陡坡之間練習選線。 | 12 處起點，約 4.44 公里路網。翻過黃土峽谷，或沿南側林徑、草嶺與溪床探訪蝙蝠洞。 | 11 處起點，約 5.65 公里路網。練完原木、水泥管與波浪坡，可直接騎入茶園和林道。 |

**第一次騎打檔車？** 在「選擇場地」點「新手教學」，進入獨立的[虛擬訓練場](docs/guide.md#新手教學)。九段練習包含起步換檔、繞錐、八字迴轉、站姿過丘、越障和定點煞停。

## 從首頁到起步

1. **選擇場地**　預設從光華坑出發。想換地點，先點台灣地圖上的場地，再點地標或從清單選起點。按「騎乘環境」調整天氣，按「確認選擇」回首頁。
2. **車庫**　預設車款是 Honda CRF150L。在車庫可以換車、換裝、試聽聲浪，或觀察前後避震作動。按左上角箭頭返回首頁。
3. **開始騎乘**　核對車款、起點和天氣後出發。下次回來可按「繼續騎乘」，從上次儲存的位置接著騎。

### 怎麼發動？

- **手動離合器車款**　空檔按 `E` 發動，按住空白鍵拉離合器，按左 `Shift` 入一檔。輕按 `↑` 補油，同時放開空白鍵。手機可用[離合器滑桿](docs/clutch.md)控制接合。
- **Honda CT125**　使用[半自動四檔](docs/guide.md#ct125-半自動四檔)。空檔發動後，直接升入一檔、輕補油就能起步。換檔前先收油，放開換檔鍵再補油，不必拉離合器。

### 常用操作

| 動作 | 鍵盤 |
| --- | --- |
| 油門、煞車、左右轉向 | `↑`、`↓`、`←`、`→` |
| 升檔、降檔 | 左 `Shift`、左 `Ctrl` |
| 重心前移、後移、切換站姿 | `W`、`S`、`C` |
| 切換視角、開啟地圖、3D 飛行 | `V`、`M`、`F` |
| 牽車與扶車、呼叫救援 | `J`、`R` |
| 操作說明、暫停 | `K`、`Esc` |

手機操作會隨車款調整，詳見[手機觸控騎乘](docs/guide.md#手機觸控騎乘)。切換手機方向時遊戲會繼續運行，換手前可先暫停。

騎乘中按 `K` 或點「操作說明」可暫停查看按鍵。需要脫困時，參考[倒車與救援](docs/guide.md#倒車與救援)。想練習移重、過彎與落地，參考[騎乘姿勢](docs/guide.md#騎乘姿勢)。

### 騎乘日記與存檔

結束自由騎乘後，回首頁打開「騎乘日記」查看場地、車款、里程和爬升，也可以補寫心得或刪除紀錄。**存檔與日記保存在目前瀏覽器**，清除網站資料可能會使紀錄消失。GitHub Pages 版不提供跨裝置同步，也不會自動匯入[舊正式版](https://guanghua-enduro.fairaura1.chatgpt.site/)的存檔。

## 本機建置與測試

使用 **Node.js 24**，在儲存庫根目錄執行下列指令。基本建置不需要額外安裝套件。

```sh
node check.mjs
node build.mjs --pages
```

用瀏覽器開啟 `dist/index.html`，或將 `dist/` 設為靜態網站根目錄。離線遊玩請保留整個資料夾。

| 想驗證的項目 | 指令或文件 |
| --- | --- |
| 首次進入與續騎 | `node qa/entry.cjs` |
| 21 款車的加速、煞停、飛躍落地與壓車 | `node qa/dynamics.cjs` |
| 前後輪懸吊與接地 | `node suspension-ground-test.mjs` |
| 水牛坑與中坑的路網及起點 | `node qa/coast-geometry.cjs`、`node qa/zhongkeng.cjs` |
| 水牛坑車轍、溪床與洞口 | `node prototypes/shuiniukeng/terrain.test.cjs`、`node qa/coast-cave.cjs`（需安裝 Edge 及 Playwright） |
| 手機橫直向與觸控 | [Playwright WebKit 檢查指南](qa/iphone/README.md) |

推送到 `main` 後，[GitHub Actions](.github/workflows/pages.yml) 會自動測試、建置並發布至 GitHub Pages。可比對[線上 revision.txt](https://ehvacr9.github.io/Enduro_site/revision.txt) 與 `git rev-parse HEAD` 確認版本，詳見[維護與發布指南](docs/maintenance.md)。

## 車輛、地形與授權

遊戲使用 Three.js 和自訂雙輪物理。物理以 120 Hz 固定步進運算，畫面更新率依裝置與設定而定。前後懸吊、車手移重及輪胎抓地參數集中在 [damping.js](src/data/damping.js)。詳見[物理調校指南](docs/dynamics.md)、[車款資料](src/data/bikes.js)及[喇叭考證](docs/horns.md)。

場地參考公開地形、路網與實騎紀錄。部分林徑、練習設施和障礙物依地勢推估，遊戲地圖僅供模擬，不能用來導航或判定實地通行權。

- 原創程式碼採 [MIT 授權](LICENSE)。第三方程式、商標、圖資、圖片、模型和音效保留各自權利。[Three.js r160](vendor/three.min.js) © 2010–2023 Three.js Authors，MIT 授權全文保留於 [HTML](src/index.html)。
- 道路與鐵塔改編自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，衍生路網依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。可查閱[光華坑資料](src/data/terrain.js)、[水牛坑路網](prototypes/shuiniukeng/tracks.js)、[中坑路網](src/data/zhongkeng-tracks.js)及[地理資料建置方式](world/README.md)。
- 光華坑騎乘地形採用內政部 [2024 年版 20 公尺數值地形模型](https://data.gov.tw/dataset/169807)。[水牛坑高程](prototypes/shuiniukeng/elevation.js)、[中坑高程](src/data/zhongkeng-dtm.js)與區域底圖採用[2026 年版](https://data.gov.tw/dataset/178729)，依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用，經座標轉換、裁切與取樣。
- 虛擬訓練場的位置為示意。舊版[台灣本島等高線產圖工具](hosting/taiwan-relief.cjs)採用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)（[來源與授權](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)），目前遊戲不載入此圖。
