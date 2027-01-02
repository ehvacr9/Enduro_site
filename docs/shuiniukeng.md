# 林口水牛坑的場地重建

從西口集結地往東是採掘區和海岸稜線，往南經溪橋岔口、南側林徑和林間草嶺，到溪谷岔路再往東南可抵達蝙蝠洞。遊戲內這段約 1.64 公里。也可直接選「蝙蝠洞」，從離拱口約 28 公尺的礫灘出發。

![遊戲中從蝙蝠洞起點看向礫灘、淺溪與混凝土拱口](screenshots/shuiniukeng-cave.png)

全場有 12 處起點、17 段相連道路，中心線加總約 4.44 公里，包含分岔與回接。三維場景全由程式生成，未打包外部影像。以下資料用於遊戲重建，無法用於實地導航。

## 海岸與峽谷

- [新北市觀光旅遊網](https://newtaipei.travel/zh-tw/attractions/detail/403490)與[公民新聞的採訪](https://www.peopo.org/news/498750)說明採掘地景、放牧與海岸風機的關係。遊戲保留臨海道路、風機、牛群和集結地。
- [13 的幸福食光實景照片](https://13blog.tw/taipei-tourism-200404/)可見碎石扇、淺溝、尖峰、草覆圓堡和低矮坡地。圓堡放在海側草坡，僅作景觀參照。
- 影片僅比對公開封面及預覽影格。[林口水牛坑越野場地](https://www.youtube.com/watch?v=Wo142YciIks)可見池邊車轍、褐色壁面水平礫層與海岸。[RideHolics 022](https://www.youtube.com/watch?v=ZbYyBE6J_aY)呈現坡腳到坡頂的草帶。[秘境中的秘境 Part.2](https://www.youtube.com/watch?v=fOxQsKSK_ag)可見坡地短草、林下窄路和向海的視野。
- [H&P family 空拍](https://www.youtube.com/watch?v=0N0YhMaQcEA)的封面與預覽影格中，谷地兩側可見並行高低便道。山側草坡有多條切上階地的短車轍，谷底泥水窪則沿長軸延伸。

## 林徑、溪床與蝙蝠洞

- [林口蝙蝠洞 1.55 公里騎乘紀錄](https://www.youtube.com/watch?v=zRaAPi9oT2Q)的公開預覽出現路線示意、紅色建築、金屬欄杆及開闊草坡。[林道騎乘視角](https://www.youtube.com/watch?v=feV2BUaobI8)提供林下窄徑、落葉和草地交界的參考。遊戲用西側坡道銜接林道，在稜線保留部分開闊草地。
- [洞前騎乘影像](https://www.youtube.com/watch?v=OknoiY_GEUU)可辨認灰色混凝土拱口、長苔的擋牆、垂藤、溪石和淺水。遊戲中溪水橫過洞前，水面與輪胎涉水共用高度。洞內只做可見的暗段，進入後須原路折返。
- 比對[國土測繪圖資服務雲](https://maps.nlsc.gov.tw/)的臺灣通用電子地圖及正射影像，參考坡地、林緣與嘉寶溪水系的相對位置。這些影像僅用於目視比對。沒有取得原始騎乘 GPX、洞口實測座標或完整洞內測量。溪谷最後一段接線、洞口位置與朝向、涵洞尺寸、小廟與護欄的位置均為推估。遊戲與影片的起訖點和路線長度可能不同。

## 地形與路網資料

- [內政部 2026 年版 20 公尺數值地形模型](https://data.gov.tw/dataset/178729)依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。從[林口區域資料](../world/README.md)裁切出 [49 × 53 點高程格網](../prototypes/shuiniukeng/elevation.js)，單位為分米。格網呈現山谷的大尺度起伏。格網解析度以下的土脊、沖溝、泥窪、路寬與坡腳依影像和騎乘測試調整，1.25 公尺的遊戲網格間距不代表測量精度。
- [道路資料](../prototypes/shuiniukeng/tracks.js)來自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。擷取 9 條 way 的平面座標，取部分路段，平滑髮夾彎並補上連接段。採掘區車轍仍包含依影像推估的路段。
- 在專案根目錄執行 `node world/shuiniukeng.cjs` 可從既有離線圖層分別產生高程與道路資料。

## 檢查

執行 `node prototypes/shuiniukeng/terrain.test.cjs` 檢查各路段、涉水、避讓牛群和倒退。執行 `node build.mjs --pages` 後，以 `node qa/coast-geometry.cjs` 驗證主遊戲的座標與起點。安裝 [Playwright](../qa/iphone/README.md) 和 Edge 後，可用 `node qa/coast-cave.cjs` 測試場地圖、飛行與試騎。
