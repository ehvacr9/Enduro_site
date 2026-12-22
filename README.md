# 光華坑林道 · Guanghua Enduro 0.0.11

[16 款車的喇叭考證與原廠零件圖](docs/horns.md) · [比較五款實車的合成喇叭聲](https://ehvacr9.github.io/Enduro_site/horns.html)

[開始騎乘](https://ehvacr9.github.io/Enduro_site/) · [官方操作指南](docs/guide.md) · [開發與部署指南](docs/maintenance.md)

在瀏覽器中選擇 16 款越野與多用途機車，從車庫查看輪組、傳動和懸吊，或先飛到路線上空看地形，再進入林道騎乘。

**0.0.11**　騎乘時輕按 C 或點喇叭圖示，左手拇指會按下按鈕再收回。長按可持續鳴笛，靜音時仍看得到手部動作。遊戲會依騎乘幀率自動調整 3D 解析度。

**0.0.10**　依[光華坑實騎影片](docs/guide.md#林道植被與實騎對照)調整路肩草高與蕨葉伸展範圍，讓土色輪跡更容易辨認。沿著輪跡騎乘可避開草叢阻力，偏離路面仍會碰到植被。

**0.0.9**　在車庫點「規格與曲線」可試聽喇叭。五款車依實車影片合成音色，其餘 11 款使用加裝喇叭。起跑前顯示全圖建置進度，倒數燈轉綠即可出發。騎乘時按住 C 鳴笛。

**第一次玩**可選 Honda CRF300L，按 N 選「新手主線」，按「確認路線」回到車庫，再按「開始騎乘」。用 W 起步、A 和 D 轉向、S 煞車。按 Esc 可暫停並查閱操作說明。

騎乘時可在右上角查看 FPS。車庫會在背景運算地形。首次騎乘或飛行前會建好全圖，之後在同一頁換車或重新出發可沿用場景。

## 在自己的電腦開啟

建議使用 Node.js 22 和支援 WebGL 的 Chrome 或 Edge。在儲存庫根目錄執行以下指令，基本建置無須安裝套件。

```sh
node check.mjs
node build.mjs
```

用瀏覽器開啟 `dist/index.html`。若要離線使用，請複製整個 `dist` 資料夾。原本單一 HTML 的版本保留在 [03a8498](https://github.com/ehvacr9/Enduro_site/tree/03a8498)。

## 資料來源與範圍

- 道路與鐵塔改編自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，採 ODbL 1.0。原始路段編號見 [地形資料](src/data/terrain.js)。
- 高程取自內政部 [2024 年版 20 公尺網格數值地形模型](https://data.gov.tw/dataset/169807) 桃園市資料，依政府資料開放授權條款第 1 版使用，經座標轉換與取樣。
- [Three.js r160](vendor/three.min.js) © 2010–2023 Three.js Authors，MIT 授權全文保留於 [HTML](src/index.html)。
- 車輛參考來源見 [車款資料](src/data/bikes.js)。遊戲包含推估值、合成音效與地形調整，僅供模擬體驗。實地通行與車輛設定請另查正式資料。
