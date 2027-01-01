# 光華坑兒童坡桌機示範區

這批素材用於光華坑網頁版兒童坡。遊戲的一般起點、選車、計時、路線與碰撞資料來源維持原設定。要快速試騎，可在專案根目錄執行以下兩行，再用桌機 Chrome 開啟 `test-results/kids/index.html`，按「開始騎乘」。要讓遊戲自行走直上線可按 U。

```powershell
node build.mjs
node qa/kids-preview.cjs
```

## P0　素材與離線載入

`children.glb` 是已建好的遊戲素材。正常建置只需要此檔，毋須安裝 Blender 或連線素材庫。`build.mjs` 將其壓縮為延後載入的 `dist/children.js`，以便從 file:// 直接開啟。車庫不要求這份資產。騎乘及飛行初次建場與高度場並行準備。

讀取器只支援這份資料的 glTF 2.0 靜態三角網格、獨立連續屬性與預先套用的變換。WebP 頁面的索引在 `extras.hillPages`，由遊戲材質組裝。一般 glTF 檢視器只會看到幾何與頂點遮蔽。要調整模型，使用 `model.py` 及其匯出的 Blender 原檔。可開啟 `test-results/kids/children-studio.blend` 檢視有貼圖的模型樣本。

目前是桌機優先。手持裝置、缺少 WebGL 2 或解壓能力的瀏覽器，或無法取得素材時，保留現有林相。示範區之外維持舊版場景。素材初次讀入後共用，不隨車種或換天氣重建。

## P1　地表

實騎畫面、路線對應與估計限制見[兒童坡兩條上坡線](../../docs/parking.md#兒童坡的兩條上坡線)。中心附近的地表混合範圍約為 72 × 40 公尺，邊界漸淡。用同一條中心線、半路寬、雙轍距離與坡肩展寬計算每公尺八格的材質控制貼圖。四通道分別是裸土覆蓋率、車轍磨耗、接觸遮蔽與溝壁方向。土壤微表面及苔石選用實拍素材，植被與坡側裸根按原高度場落地。車輪仍取樣原地形網格，微小石粒與葉片只影響外觀。

## P2　林相

Blender 建模包含有樹皮起伏的主幹、曲枝、根系、盾形葉叢與多層樹冠。使用局部 BVH 對每個烘焙頂點投射 20 條半球射線，保留環境遮蔽。載入後依原本樹幹端點、分枝和坡肩標記設定長度、朝向及粗細。蕨類使用兩款掃描網格，九公尺內保留原網格，較遠切成各 195 個三角形。植被依空間和種類做實例化，輪胎靠近會壓低植株。

素材庫使用 [Poly Haven CC0](https://polyhaven.com/license)。下面的素材代表外觀，未用來認定光華坑的植物物種或岩石種類。

| 原始資產 | 遊戲用途 |
| --- | --- |
| [Fern 02](https://polyhaven.com/a/fern_02) | 兩株蕨類、遮罩、法線及表面資料 |
| [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) | 苔岩模型與紋理 |
| [Red Dirt Mud 01](https://polyhaven.com/a/red_dirt_mud_01) | 紅土及泥地 |
| [Forest Leaves 03](https://polyhaven.com/a/forest_leaves_03) | 林床落葉 |
| [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) | 樹幹、枝條與裸根 |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | 葉片色彩和透明遮罩，重新組成兩組疏密不同的枝葉 |

桌機林相保留地形階段決定的碰撞樹位。坡腳左岸的橫枝、坡肩兩株主幹和既有外露板根的主樹共用樹皮與近地苔色。林下點綴小喬木、灌木、長草、貼幹葉與枯葉。落葉依土坡的局部法線偏轉，距離較遠時先略過細草與枯葉。這些新增的細節只改變外觀，沒有新增會攔住通過線的碰撞體。

## P3　光影與天氣

沿用遊戲的 PCF 柔影、天光與太陽方向，加入風動枝葉、透光、樹下接觸遮蔽及林冠投影。紅土與腐植層共用一個地面渲染通道。紋理保留法線 XY 與粗糙度，雨勢和轍線控制濕膜反射，日落與夜晚沿用現有天氣。未加入全螢幕後製或第二次場景反射渲染。

建場時依樹冠的位置和橢球半徑生成一張 512 × 512 的 RGBA 貼圖。四個通道依序記錄天光可見度、白天透光、日落透光與地表相對高度。日照方向須與 `src/forest-light.js` 同步。樹冠和灌木按頂點計算受光，近處樹皮、蕨類和地表逐像素取樣，陰影偏冷，日照處偏暖。陰影投射與主視角各自維護實例順序，避免更新陰影後的第一幀讀到錯誤的矩陣。

## P4　桌機驗收

```powershell
node kids-hill-test.mjs
node suspension-ground-test.mjs
node qa/kids-hill.cjs --base --perf-only
node qa/kids-hill.cjs
```

Chrome 測試借用既有 Playwright 套件，使用桌機 1920 × 1080 視窗與實際自適應渲染比例。沿直上及右繞兩線固定取樣，記錄呈現間隔、CPU 回呼、Draw Call、三角形與 WebGL 錯誤。這項測試固定相機路徑以便比對，不代表實際車速。下切、兩條爬坡線、坡頂、日落、雨天、雨後、夜間、恢復晴天及低空飛行都會截圖。在每個位置固定相機、風和時間，比較更新陰影當幀與後兩幀的像素。可加 `--perf-only` 略過天氣和飛行，或加 `--base` 對照同一版本的基本林相。

## 重製素材

僅重製素材時需連線下載。原始下載網址和雜湊值在 `sources.json`。Blender 與圖檔中間產物放在 `test-results/kids`，遊戲只會讀取封裝後的檔案。下列命令已使用 Blender 5.3 的背景模式。

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
node art/kids-hill/sources.mjs
& $blender --background --factory-startup -t 3 --python-exit-code 1 --python art/kids-hill/model.py
node art/kids-hill/pack.cjs
& $blender --background --factory-startup -t 3 --python-exit-code 1 --python art/kids-hill/studio.py
node build.mjs
```
