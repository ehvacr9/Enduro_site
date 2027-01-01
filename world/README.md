# 林口台地地理底圖

直接以支援 DecompressionStream 的瀏覽器開啟 [本機預覽](linkou/index.html)。可拖曳、雙指縮放、用滑鼠滾輪或按鈕改變比例。中心十字顯示經緯度與內插高程。3D 採抽樣網格，垂直倍率顯示在下方。全區顯示幹道，視野長邊縮至 11.5 公里以內載入詳細路網。預覽不隨遊戲打包。

## 範圍及資料

參考[水利署對林口台地的說明](https://www.wra.gov.tw/NewsRiverNoun_Content.aspx?n=25142&s=2432)，以 TWD97 TM2 121 分帶（EPSG:3826）東距 270000–300000、北距 2754000–2786000 公尺建立矩形工作區，含周圍地區及部分海域。並未劃定地質邊界。

- 地形由[內政部 2026 年 20 公尺網格數值地形模型](https://data.gov.tw/dataset/178729)裁切及轉碼，依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。高程基準 TWVD2001。20 公尺格網無法描述細小溝坎及橋面，沿岸缺值區也不能當作精確岸線。
- 道路資料 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，由 [Geofabrik 台灣摘錄](https://download.geofabrik.de/asia/taiwan/taiwan-261231.osm.pbf) 2026-12-31 版本篩選、投影及分塊。衍生道路資料庫（roads、arteries.js、restrictions.js、roads.json）依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。發布預覽時保留署名並提供相同授權的衍生資料庫。地形獨立存放。
- 保留 OSM highway 線段，包括步道、樓梯、私道等。未完工及規劃道路不在詳細圖繪出。現有標記可能不完整，不能據此認定機車可通行。僅另行選取一條遊戲騎乘路線。

## 串接方式

src/world-geo.js 的 linkouGeo.project(lon,lat) 將 WGS84 經緯度轉為公尺 x 向東、z 向南，原點為工作區西北角。unproject 為逆轉換。僅供遊戲定位，未處理測量歷元差異。fromScene、toScene 對應既有場景，光華坑使用停車點及局部線性轉換，水牛坑將舊場景西口集結地 (-4090,44) 對齊 OSM 土路節點 7369407640（25.119674°N, 121.317607°E）。這是單點平移校準，場內路線仍為縮繪。

tile(x,z) 回傳 key 與局部公尺 u、v。每塊 2 公里，橫 15、縱 16 塊。圖磚 JS 將 gzip 的 Base64 寫入目前 script 的 dataset.payload，解碼可參照 viewer.js 的 readTile。只載入可信的本機圖磚。

- terrain/{key}.js 為小端有號 32 位公分，北到南逐列，每列由西向東。101 × 101 點共用邊界。sample(cm,u,v) 雙線性取樣回傳公尺，缺值 -2147483648 回傳 null。overview.js 為同一批高程的全區陣列。
- roads/{key}.js 解壓後為 JSON，逐筆 [wayId, tags, [[nodeId,x公分,z公分],…]]。依線段外框分派完整 way，跨塊依 wayId 去重，連通性依 nodeId 判斷。部分節點在區外。restrictions.js 存 [relationId,tags,成員清單]，需再解析方向、限制及區外參照。arteries.js 為整公尺的幹道預覽。

## 光華坑至水牛坑聯絡道

執行 python world/corridor.py 從上列底圖重建 src/data/corridor.js。從頂湖路 76 巷 OSM 節點 5537916991 沿有向圖搜尋至西口。排除高速公路、快速道路、部分受限道路及步道，對便道加權，保留 way ID。未完整處理轉向關係、橋面及時段限制，非公共道路導航。衍生道路資料仍依 ODbL 1.0 提供，地形沿用內政部授權。

原折線約 16.16 公里，平滑後約 16.08 公里。聯絡道場景使用 x = 地圖 x − 36000、z = 地圖 z − 16000。400 公尺圖磚採 21 × 21 個小端 16 位分米，缺值在遠景以海平面繪出。為支援本機離線遊玩，壓縮前約 309 KB 的路線及圖磚字串隨遊戲提供。騎乘時解碼、快取最多 32 塊高程，場上只保留車輛周圍 3 × 3 塊地形與植被。道路網格進入時建立，離開時一併釋放。

## 跨區與補給站

光華坑取停車場外圍往北的道路作為接點，水牛坑使用固定的西口集結地。越過接點時以兩端路面切線旋轉車頭和速度，重新取樣輪胎支撐。三個場景仍各自維護局部座標，接點切換時重設軌跡筆劃，避免把場景原點差算入里程。貼近聯絡道時可預建相鄰地形。

站區中心取自同一版 OSM 的 amenity=fuel 建物範圍頂點平均。北站 [way 1266493880](https://www.openstreetmap.org/way/1266493880) 位於忠義路二段 718 號，南站 [way 1266493879](https://www.openstreetmap.org/way/1266493879) 位於忠義路三段 167 號。站名與地址參考[經濟部能源署](https://www2.moeaea.gov.tw/oil111/Dealer/GasStations)。引道、油泵及停車範圍均為遊戲建模，非測量成果。

快速前往以林道取樣節點間的鄰接關係估算至入口的距離，並按聯絡道里程逐 40 公尺採樣坡度。站區加計引道。油耗沿用 fuelRate，依車款和路況假設巡航速度、油門與轉速。引擎磨耗是快速行程的平衡參數。這些估算不含事故或原地怠速。

## 萬華至光華坑及動態街景

安安工作室以 [康定路 46 巷 OSM way 337923265](https://www.openstreetmap.org/way/337923265) 上的節點 4420689409（25.043141°N，121.5022694°E）作為巷內出發位置。未取得 6 號門牌測量點或可確認的正面照片。門面、招牌、鐵捲門與停車配置是遊戲設計。沿路平滑化後約 19.14 公里，光華坑端沿用遊戲內的頂湖路 76 巷東側接點。

src/data/city.js 的道路、建物及號誌採用與聯絡道相同版本的 OpenStreetMap 資料，按 ODbL 1.0 提供。東側額外高程取自相同的內政部資料。萬華路段場景 x = 地圖 x − 62000、z = 地圖 z − 16000。城市道路與原聯絡道的地形及街景皆以 400 公尺為單位載入，離開時一併釋放號誌、立面和招牌。城市高架橋用橋頭高程內插。沒有樓高的建物依類型推估樓層，資料稀疏區用程序化建物補足。路口細節與交通燈沿 OSM 路段、節點放置，鄰近號誌合併顯示。時相由遊戲模擬，未接即時交通。

文化北路中央分隔島參考[新北市政府景觀廊道資料](https://www.ntpc.gov.tw/ch/home.jsp?dataserno=3560f4aa12e3537f6ad2afde5f974d8c&id=e8ca970cde5c00e1)設計，包含海棗和灌木。支路只作視覺延伸，並未計算現實通行及所有轉向限制。

重建時另安裝 scipy，在完成底圖與聯絡道後，執行 python world/streets.py 產生暫存的 ways.jsonl 和 signals.jsonl，再執行 python world/city.py。用 node qa/city.cjs 驗證主線投影、坡度及圖磚覆蓋。

## 重建與驗證

於專案根目錄使用 Python 3.11 以上，安裝 numpy、pyproj、osmium。將上列來源的桃園市.zip、新北市.zip、臺北市.zip 及 roads.osm.pbf 放在 test-results/geo/。原始 SHA-256 記錄在 terrain.json、roads.json。更新版本時先核對來源與雜湊，再同步調整測試基準。

```powershell
python world/build.py terrain roads
python world/corridor.py
node qa/linkou.cjs
node qa/corridor.cjs
$env:QA_CORRIDOR='1'
node qa/iphone/check.cjs --only=se
Remove-Item Env:QA_CORRIDOR
$env:QA_LINKOU='1'
node qa/iphone/check.cjs --only=se
Remove-Item Env:QA_LINKOU
```

故事路線依序執行 `python world/streets.py --shops` 和 `python world/city.py --shops`。使用同一批 OSM 與地形來源。萬華經華中橋到景平路 428 號最近的道路節點，再到安康路三段起點附近。門市標記及道路為遊戲近似值。

## 大台北與桃園自由探索路網

在根目錄執行 python world/metro.py 產生 src/data/metro.js，需要 osmium、pyproj、numpy、scipy，以及 test-results/geo 下的 roads.osm.pbf 和臺北市、新北市、桃園市三個 20 公尺地形資料壓縮檔。city、corridor、shopping 僅提供校準道路點位。遊戲不載入 shopping 的舊地形檔。

道路源自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 授權。選取萬華所在連通區的幹道、住宅道路、生活街道、部分服務道路。略過私人通道、停車場車道等。快速道路及高速公路以景觀呈現。座標採 TWD97，東距減 270000，北距由 2786000 扣除。內政部 20 公尺地形資料用於道路高程與每 100 公尺取樣的外圍地形。約 16,197 公里為路段長度總和，包含分隔車道與校準線。遊戲簡化為雙向，不區分全部高架、地下道與單行限制，不能用於導航。

再執行 python world/blocks.py，將同一份 OSM 的建築、號誌、行穿線、路燈與公車站轉為 src/blocks 下的 4 公里分區，分區內再按 400 公尺切塊。只採有封閉輪廓的建築，缺少高度時先看樓層，再用類型與穩定亂數估算。窗面、樓頂、墩柱與標線均為模擬。橋隧依 layer、bridge、tunnel 和 6.5 公尺的層間距估計，無法當成實測淨高或保證所有匝道銜接。

執行 node build.mjs 會編碼路網並複製分區至 dist/blocks，執行 node qa/metro.cjs 檢查路段投影、地標互通、高低層分離及跨區移動估算。部署前需確認站台支援 blocks 目錄及新增資料量。
