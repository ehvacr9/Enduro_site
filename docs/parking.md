# 光華坑停車場與周邊道路 · 0.0.62

起點從停車土坪沿路往後移約 18 公尺，設在丁字路口的柏油路面上。車頭朝南，正對停車場入口。在「自由探索」可從這裡左轉往東走沿南牆的直路，或右轉往西再順牆角往北。繞回路口往南，有一段淺色鋪面，通過樹蔭下的停車區就會看到白色板牆。遊戲主線從兩片白板間的開口進入林道。

## 圍牆內的地景

[桃園市林口特定區計畫](https://urplanning.tycg.gov.tw/tycgfiles/Plans/Final/PF000002000932.pdf#page=24)與[頂湖路口報導](https://n.yam.com/Article/20230225189297)把這一帶的圍牆對應到頂湖超高壓變電所。從起點轉頭可看見牆角支承和構架。用車庫的「3D 飛行」升高後，可看見整片場地和外環道路的相對位置。

- [國土測繪中心北段航照](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/16/28057/54861)可辨認淺灰褐色空地、長條排列的構架和靠北側的平頂建物。場景用低樓與較小的附屬量體表現，保留樓間空地。
- [南段航照](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/16/28058/54861)與 [76 巷一帶](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/17/56116/109723)可分辨牆內開闊地、牆外林帶與巷道另一側的淺色屋頂。遊戲縮減牆內隨機高樹，沿西、南牆保留窄綠帶。

0.0.62 再次對照上列南北航照和 [76 巷轉角航照](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/17/56116/109723)。場景區分北側平頂樓群、中央分列的灰色構架與淺色橫向通道，南段留出樹帶、褐色地坪和碎石空地。沿東南折角保留綠帶與巷外廠房的間隔。航照可以辨識配置與色塊，無法從中讀出立面高度。場內鋪面顏色、屋頂尺寸、構架數量及植栽為目視近似，僅供遠景辨識。遊戲沒有加入場內騎乘路線。

## 停車場外環

0.0.43 以既有入口為起算基準，對齊 [OpenStreetMap 的沿牆西段](https://www.openstreetmap.org/way/787966996)、[頂湖六街](https://www.openstreetmap.org/way/540313269)、[頂湖路](https://www.openstreetmap.org/way/25439948)及[頂湖路 76 巷](https://www.openstreetmap.org/way/577759080)。[變電所圍牆與路口報導](https://n.yam.com/Article/20230225189297)也提到頂湖六街與頂湖路交會。教學從入口西北側起步，循北牆往東、右轉上頂湖路，再轉入 76 巷回到南牆與停車場。

道路幾何參考 © [OpenStreetMap 貢獻者](https://www.openstreetmap.org/copyright)，依 ODbL 授權。[外環中心線資料](../src/routes.js)保留路口與彎道，與既有路面接合時做了平滑調整。教學模型約 1.49 公里。原高程格網以外的坡度、牆面、植栽、路燈及廠房以遊戲比例模擬。外環也可在自由探索中騎乘。

### 0.0.46 街景與實騎比對

2025 年 11 月街景顯示，環線上的兩個右轉口相差很大。從六街看過去有號誌和黃網，轉進 76 巷則要找右側高牆的末端。以下連結固定拍攝點和朝向，方便重查。標線、建物和車輛由遊戲繪製，沒有把影像嵌入遊戲。

**遊戲場景預覽**　以下從車手高度取景，隱藏儀表和車身，方便和下表拍攝方向對照。

| 沿牆往東 | 右轉上頂湖路 |
| --- | --- |
| ![北側藍頂裝卸棚、貨車與排水柵](dinghu/warehouse.jpg) | ![六街號誌與黃網線](dinghu/crossing.jpg) |
| **頂湖路南向外側車道** | **右轉進 76 巷** |
| ![雙黃線、50 標字與紅色人行道](dinghu/avenue.jpg) | ![黃白廠房、窄巷短柱及高牆](dinghu/lane76.jpg) |

| 循教學方向 | 影像可辨認的特徵與場景處理 |
| --- | --- |
| [西牆北行](https://www.google.com/maps/@?api=1&map_action=pano&pano=2FVMbf42-MiKyLAwBnwQzA&heading=2&pitch=-7) → [西北角](https://www.google.com/maps/@?api=1&map_action=pano&pano=Dl-wcObwPg1mJBb6uBMmow&heading=50&pitch=-7) | 樹叢和高牆把中段夾窄，左側低擋牆在接近轉角時變成分開的水泥塊。出彎可看到藍色鋼梁裝卸棚。移除這段的虛線。 |
| [北牆貨櫃](https://www.google.com/maps/@?api=1&map_action=pano&pano=pkRwf4uoy7P_9-4-QT-XhA&heading=90&pitch=-7) → [車列](https://www.google.com/maps/@?api=1&map_action=pano&pano=kXjOv-SSa5t_7MWWY5RMTA&heading=89&pitch=-7) → [接近路口](https://www.google.com/maps/@?api=1&map_action=pano&pano=ZIcUD9xqfxEe_hYcDbAnTg&heading=64&pitch=-7) | 靠牆有長條排水柵，另一側先是停放的白色貨櫃，向東逐漸變寬。加入兩側貨車、牆後鋼塔與路面圓蓋，路口前保留視距。 |
| [六街往東](https://www.google.com/maps/@?api=1&map_action=pano&pano=OQXzG5H-5t0a3OvRq4CBcw&heading=65&pitch=-7) ↔ [頂湖路往南](https://www.google.com/maps/@?api=1&map_action=pano&pano=dZEaWYElUAF9aBvpMppZiw&heading=155&pitch=-7) | 對面兩間廠房中間有巷口，兩旁樓高和屋頂顏色不同。路面依影像分開畫黃網線、三面行穿線、停止線、綠色轉角和紅線，另有橫向號誌及藍色直式招牌。 |
| [剛右轉](https://www.google.com/maps/@?api=1&map_action=pano&pano=DjGkLNlgNWzmeGmWEyUixg&heading=160&pitch=-7) → [頂湖路中段](https://www.google.com/maps/@?api=1&map_action=pano&pano=hpR5SB3pa8cTpADvzsborQ&heading=154&pitch=-7) | 雙黃線兩側各有兩車道，南向兩車道都畫有黃色「50」。外側白線旁有車格、紅褐色人行道、弧形路燈。東側有玻璃窗帶與鐵皮廠房。教學箭頭沿南向外側車道通過。 |
| [接近 76 巷](https://www.google.com/maps/@?api=1&map_action=pano&pano=7Py7rIzgFBYnptImizrbaA&heading=201&pitch=-7) ↔ [由對街看入口](https://www.google.com/maps/@?api=1&map_action=pano&pano=ZmKK5TCPPnXEWNsELRQWPg&heading=265&pitch=-7) | 黃白色廠房、縮減車道警告牌、高牆和短柱可作為辨識點。移除原有行穿線，將路緣與停車格截斷，幹道的雙黃線繼續往南，白色「慢」字留在幹道上。 |
| [巷內向西南](https://www.google.com/maps/@?api=1&map_action=pano&pano=t3UAGejkfy0lSMXn5nEZUQ&heading=245&pitch=-7) → [廠房側門](https://www.google.com/maps/@?api=1&map_action=pano&pano=fdFGadvbX1SeL2OssmqeBg&heading=217&pitch=-7) → [林側](https://www.google.com/maps/@?api=1&map_action=pano&pano=q8uWuNaSqYEEpV1t_STIVw&heading=199&pitch=-7) → [南牆](https://www.google.com/maps/@?api=1&map_action=pano&pano=IiuSZCMsbrVqTsl_Fu2Msg&heading=274&pitch=-7) | 巷內沒有中央標線。左側依序安排路錐、樹蔭、廠區伸縮門、溝蓋和分離護塊。右側牆分成深色基座、淺色砌塊與上方護網，往南牆逐漸降低。 |

**交叉核對**　這次以 YouTube 進度列的公開預覽判讀順序。[宏太 0:10](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=10s) 可見幹道白色車道線，[0:22](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=22s) 可見路側車格和轉角後方的黃白廠房，[0:32](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=32s) 到 [1:02](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=62s) 轉為右側高牆、左側林木的無標線窄路，[1:12](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=72s) 轉入林蔭。另看了[謝小胖停車場出發段](https://www.youtube.com/watch?v=pQAQDQ-rf7c&t=11s)，只用來比對林緣植被。[NK 的桃 11 鄉道騎乘](https://www.youtube.com/watch?v=ONXYIsEBmLU)片段無法確定是這兩個路口，未用來定位標線。

[獨步山林間 2011 年的紀錄及照片](https://www.waytogo.cc/user/kenny/2011/w1060/index2.htm)顯示 109 號旁的白色門片、樹帶和電塔。[地方社團照片經桃園電子報轉載](https://n.yam.com/Article/20230225189297)可辨認深色牆腳、分段牆柱和上緣護網。照片中的臨時堆置物未列為固定障礙，舊照的門片也不當作今天的巷口。

**模型範圍**　街景和影片用於判讀外觀與相對位置。路幅、坡度、號誌燈色、停車數量與立面尺寸是遊戲設定，沒有實測。號誌為靜態地標，未模擬交通時相。幹道兩端與對面小巷只作遠景，教學仍限制在原來的 12 個練習點內。縮小轉入 76 巷的圓弧後，模型里程約 1,485 公尺。

### 0.0.45 分段比對

參考國土測繪中心 PHOTO2 正射影像與上列道路中心線。圖磚僅供比對，遊戲不載入航照當材質。

| 區段 | 航照判讀與場景調整 |
| --- | --- |
| [西側與北側](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/16/28057/54861) | 西側有連續林帶。轉向東後，路北側有成排屋頂與停車空間，減少西側廠房並在北側加入車列。 |
| [頂湖六街接頂湖路](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/17/56115/109723) | 兩邊的廠房之間可見較寬的南北向道路。保留幹道在路口向外延伸的視線，路口前後讓出標線空間。 |
| [頂湖路轉入 76 巷](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/17/56116/109724)及[回到南側](https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/EPSG:3857/17/56116/109723) | 回程沿彎曲窄路經過淺色屋頂與林地，逐步收回幹道的標線與廠房密度。 |

影像能判讀路幅變化和建築分布。模型的牆高、停車數量、標線細節、路口延伸長度和個別植栽均為近似。0.0.62 將北側地形向外延長 32 公尺，東側延長 64 公尺。頂湖路教學邊界涵蓋兩側路幅、六街對向巷口與 76 巷以南的延伸段，教學目標仍是原本的環線。未細建的北側空地以林木填補，保留道路和裝卸區。這部分是場景補景，不能用來判讀當地實際土地利用。

## 如何對齊路口

[MTB101 公開的停車點](https://www.yoato.com/tw/video/94)在 25.033748、121.361296。以此為原點，用[衛星圖與街景覆蓋線](https://www.google.com/maps/@25.03422,121.36118,174m/data=!3m1!1e3)先找出圍牆轉角，再沿藍線取景。部分地點的街景全頁顯示無影像，Google 地圖「分享 → 嵌入地圖」的公開預覽可以查看。下表列出拍攝點和朝向，方便比對。

| 街景拍攝點 | 朝向及可見細節 | 遊戲處理 |
| --- | --- | --- |
| 25.0344631, 121.3612877 | [頂湖六街往南](https://www.google.com/maps/@?api=1&map_action=pano&pano=YhQBKk3XAVWeGdItDNyqJg&heading=181&pitch=0)，左邊是高牆和網線，右邊有樹叢與一排分離的水泥塊 | 道路西側留植被和低護塊，東側為分段水泥牆、護網和排水邊溝 |
| 25.0340782, 121.3613010 | [轉角向南](https://www.google.com/maps/@?api=1&map_action=pano&pano=Y8XA91HrRevjgqI_EZzdBg&heading=169&pitch=-8)與[抬頭看牆角](https://www.google.com/maps/@?api=1&map_action=pano&pano=Y8XA91HrRevjgqI_EZzdBg&heading=107&pitch=14)，近路口牆面較淺，牆後有圓柱及向外延伸的混凝土梁，對面接樹蔭 | 將牆身轉折與柏油彎道分開建模，補上牆頂網線及柱梁，保留轉彎淨空 |
| 25.0339678, 121.3618604 | [南牆往西](https://www.google.com/maps/@?api=1&map_action=pano&pano=vEvd1tBZaZSMRW-jUSiBYw&heading=268&pitch=-8)和[反向往東](https://www.google.com/maps/@?api=1&map_action=pano&pano=vEvd1tBZaZSMRW-jUSiBYw&heading=81&pitch=14)，牆腳深色、上半部色淺，林側有藍灰及紅色車輛，牆後可見鋼塔 | 補上往東的柏油路。林側路肩停兩輛車，中央留通行空間，林木枝葉向車道伸展 |
| 25.0338087, 121.3613194 | [土坪向北](https://www.google.com/maps/@?api=1&map_action=pano&pano=sghQlJew-OqxuIHeXjzybA&heading=357&pitch=-8)及[入口右上方](https://www.google.com/maps/@?api=1&map_action=pano&pano=sghQlJew-OqxuIHeXjzybA&heading=36&pitch=14)，正前方是牆面，路口鋪面較亮，有方形排水蓋與路邊樹木 | 加入鋪面轉換、方蓋與入口兩側的分叉樹。由東往西抵達路口，向左轉進入停車區 |
| 25.0337146, 121.3613235 | [停車區向北](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=352&pitch=-8)和[向南](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=171&pitch=-8)，兩側樹冠交疊，中央較平整，邊緣有落葉、根系和土坡 | 林下停車帶兩側配置車輛，路中央調成深色壓實面，保留露根及落葉 |

## 停車場另一端

從[停車場西向街景](https://www.google.com/maps/@?api=1&map_action=pano&pano=TzXYr0YmxDJr8DaNydKjvg&heading=255.02&pitch=-10.85)可看到金屬伸縮門、兩側深色矮牆與門前兩方一圓的蓋板。從同一個位置[轉向南面](https://www.google.com/maps/@?api=1&map_action=pano&pano=TzXYr0YmxDJr8DaNydKjvg&heading=170&pitch=-10.85)才是白色板牆和窄徑。[朝北看](https://www.google.com/maps/@?api=1&map_action=pano&pano=TzXYr0YmxDJr8DaNydKjvg&heading=350&pitch=-10.85)則是通往路口的樹蔭通道。為保留遊戲主線與既有檢查點，伸縮門靠西側配置，位置依遊戲停車區縮放。

從停車區向外右轉，沿[較東側的街景](https://www.google.com/maps/@?api=1&map_action=pano&pano=LUfTlsnxGxq29VjX_mw-FA&heading=91&pitch=-10.85)仍能看見圍牆、樹蔭和分段護塊。這段延伸約 62 公尺，地圖只畫道路與圍牆，不再額外掛上街名。

## 不同日期的實拍對照

- [宏太 0:44–1:14](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=44s) 往西時圍牆在右手邊。到轉角後左轉，越過方蓋才進停車區。[1:42–1:54](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=102s) 前車從右側匯入，短暫落腳再收腿，沿灰色門旁入林。這個角度看不清他是否穿過白板缺口。
- [MTB101 0:21–0:54](https://www.youtube.com/watch?v=ilxFIggY-to&t=21s) 車輛沿兩側並排，邊坡有短土線，0:51 可看到兩片白色板牆和中間的開口。對照 [Pinkbike 車友拍的入口](https://ep1.pinkbike.org/p4pb20862602/p4pb20862602.jpg)與[林下窄徑](https://ep1.pinkbike.org/p4pb20862603/p4pb20862603.jpg)，在板牆加入褪色箭頭、雨鏽和粉紫色花叢。移除原本入口的網格鐵門、錐筒和大型路牌。
- [RideHolics 0:20–0:37](https://www.youtube.com/watch?v=OjZ9vn9CRQU&t=20s) 能看到白色廂型車、落葉地和機車。對照 [KTM 車友活動照片](https://www.supermoto8.com/articles/7067)，保留成排停放的機車和中央通道。集會當天的人車數量不固定。
- [謝小胖 0:04–0:19](https://www.youtube.com/watch?v=pQAQDQ-rf7c&t=4s) 林下窄線旁可見蕨類、鋼架與牆面。遊戲保留既有的林道走向及檢查點。

## 從起點到岔口，再從林緣回到終點

| 位置 | 交叉比對 | 0.0.34 的處理 |
|---|---|---|
| 停車土坪 | [宏太 1:39–1:45](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=99s) 可見落葉、淺色板牆和花叢。[MTB101 0:48–0:54](https://www.youtube.com/watch?v=ilxFIggY-to&t=48s) 可看到主通道旁另有上坡土線。[入口照片](https://ep1.pinkbike.org/p4pb20862602/p4pb20862602.jpg) 可辨認兩片白板間的裸土。 | 由開闊土坪逐漸收窄，導引線經過兩片白板之間，保留旁邊的土線與分隔土肩。由柏油路起點沿線到開口約 43 公尺，開口處的模型路面寬約 1.7 公尺。 |
| 入林 | [宏太 1:45](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=105s) 可見鋼架與基腳，至 [2:05](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=125s) 能看到牆面。[林下照片](https://ep1.pinkbike.org/p4pb20862603/p4pb20862603.jpg) 可辨識較淡的單轍、兩側蕨類和樹幹。 | 留出中央裸土，蕨類放在路肩。鋼架與四座基腳依影像相對位置估放，並未量得塔位或線路。出板後轉向既有岔口。 |
| 回程 | [MTB101 10:38–10:59](https://www.youtube.com/watch?v=ilxFIggY-to&t=638s) 約在 10:41 從林內切到停車區，汽車和廂型車後方有板牆、低土肩和樹冠。[RideHolics 0:20](https://www.youtube.com/watch?v=OjZ9vn9CRQU&t=20s) 可比對車群與林蔭空地的關係。 | 這兩段用來確認車輛和樹列。回程走法另比對下方兩段連續畫面。土坪上只設遊戲計時線，沒有桁架。 |

## 兒童坡的兩條上坡線

新手主線 CP 32 到 CP 33 這一段，先看橫徑和坡肩兩個接點，再看車友在中間怎麼選線。

| 影像依據 | 可以對上的地貌 | 遊戲內的處理 |
| --- | --- | --- |
| [羅傑濕滑版 26:15–26:21](https://www.youtube.com/watch?v=wVlt8ubs0NI&t=1575s) | 下切段一棵細樹分開兩條土痕。越過橫徑可見左岸斜枝、右側窄徑及坡頂樹根。 | 保留坡前樹島和橫切線。斜枝從左側伸到路面上方，直上線留淨空，樹根由兩側向轍內變細。 |
| [Pongo’s Flow 36:21–36:32](https://www.youtube.com/watch?v=Eu36-luZzT8&t=2181s) | 紅土上有並行淺轍和中間的土脊，越過兩樹之間後視野打開。 | 雙轍從坡腳逐漸分開，在坡肩前收合。胎印、輪胎接觸面和濕地抓地判定共用同一組轍線。右側小徑沿自己的長度分配爬升，在內側留土肩。 |
| [謝小胖賽前練習 29:43–29:51](https://www.youtube.com/watch?v=pQAQDQ-rf7c&t=1783s)及[跟拍 34:51–35:06](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2091s) | 坡頂短暫展寬，樹叢讓前方再度分線，出林前縮為草間單轍。 | 橫徑及坡頂減少地面遮蔭，落葉聚在坡面邊緣。樹島和左岸補低蕨，回程單轍旁放盾形闊葉。 |

[Pinkbike 車友照片](https://ep1.pinkbike.org/p4pb20862603/p4pb20862603.jpg)和[光華坑活動照片](https://forum.jorsindo.com/thread-2555574-1-1.html)用於比對林下植被、土色和落葉。無法以照片判定這一坡的精確樹位。影片多沿直上線騎，右繞全程的彎半徑、坡角和土肩高度仍屬推估。

### 如何驗證坡度

[內政部 20 公尺網格地形資料](https://data.gov.tw/dataset/178729)可比對整段山勢。直上線水平長度只有約 18.1 公尺，比一格還短。遊戲保留既有坡腳、坡頂與檢查點，依影片調整兩端之間的縱坡。以下數字是重建後的遊戲值，沒有現場測量精度。

| 走法 | 平面路長 | 地面高差 | 連續 10 公尺最大平均坡度 |
| --- | ---: | ---: | ---: |
| 過橫徑直上 | 18.11 m | 7.33 m | 50.1% |
| 從右側繞樹 | 24.74 m | 7.33 m | 39.6% |

執行 `node kids-hill-test.mjs` 直接取樣半公尺三角網格。每隔 25 公分比較一公尺和十公尺的高差，坡度以高差除以水平路長計算。另檢查岔口接縫、雨後雙轍和 19 款車前後輪在 2、4 m/s 沿轍經過裸根的反應。這是固定速度的接地測試，不評估騎士油門或爬坡能力。

## 從兒童坡回到土坪

[Pongo’s Flow 領騎](https://www.youtube.com/watch?v=Eu36-luZzT8&t=2185s)和[謝小胖跟拍](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2093s)都記錄 2025 越野新手村活動的新手組路線。領騎視角方便看前方分線，跟拍能看到前車選轍和起身的時機。兩片可能來自同一場活動，無法判定平日每個岔口都走這一線。

| 路段 | 影片中的定位線索 | 遊戲重建 |
| --- | --- | --- |
| 坡頂接近樹島 | [領騎 36:25–36:33](https://www.youtube.com/watch?v=Eu36-luZzT8&t=2185s) 上坡後可見樹幹和草叢把裸土分開。[跟拍 34:53–35:03](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2093s) 前車上紅土坡，從中央偏右的兩棵樹間穿過。 | 重畫進彎線，留出樹島旁的另一條淡土痕。從 CP 33 開始沿中間單轍先向右，再向左繞樹。 |
| 林下單轍 | [領騎 36:37–36:39](https://www.youtube.com/watch?v=Eu36-luZzT8&t=2197s) 樹幹之間有成片低矮植物。[跟拍 35:03–35:07](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2103s) 前車沿單一車轍接近林緣。 | 距終點約 22–12 公尺處保留約 1.3–1.6 公尺寬的裸土，兩側用闊葉和蕨類遮住部分停車區。 |
| 短落差與出林 | [跟拍 35:07–35:15](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2107s) 前車屈膝起身，細根旁接短下坡。右側有低分叉大樹，出林才看清右前方的藍色廂型車和停車列。[領騎 36:44–36:48](https://www.youtube.com/watch?v=Eu36-luZzT8&t=2204s) 片尾字卡遮住部分畫面，仍可看見闊葉和左側白色車輛。 | 露根放在坡唇附近，距終點約 10 至 4 公尺之間下降約 1.5 公尺，最後約 6 公尺才展寬接土坪。停車列留在兩旁，中央可通行。 |

[Pinkbike 車友的林下照片](https://ep1.pinkbike.org/p4pb20862603/p4pb20862603.jpg)用來比對單轍、樹距和蕨類。[SUPERMOTO8 活動紀錄](https://www.supermoto8.com/articles/7067)的[集結照](https://img.supermoto8.com/images/data/2_DSCF8949.jpg)和[休息照](https://img.supermoto8.com/images/data/2_DSCF8941.jpg)可見樹根、落葉碎石地及斜停的機車。照片只能佐證場地特徵，無法定位到同一株樹或同一天的車位。

原先約 22 公尺的末段重排後，CP 33 到 CP 34 沿遊戲中心線約 26 公尺。長度、高差、樹位和計時線均為遊戲估算，目前沒有這段的實測軌跡或固定終點座標。

## 同場騎士

從[宏太 1:41–1:51](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=101s)採用起步時單腳落地、加速後收腿的動作。從[跟拍 35:01–35:11](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2101s)採用入窄轍減速、屈膝越過坡唇和出林回座的順序。各車的跟車間隔、停留時間和回到出發線的繞行方式由遊戲設定，沒有從影像推算個別車手的速度。

### 0.0.35 的地形、出腿與聲浪

| 片段 | 畫面或音軌的線索 | 遊戲中的反應 |
| --- | --- | --- |
| [Pongo’s Flow 龜兔坡 16:43–17:02](https://www.youtube.com/watch?v=Eu36-luZzT8&t=1003s) | 前車到橫根時速度降低、靴子離開腳踏，之後沿上坡車轍繼續前進。引擎聲有短促拉高又回落的變化。 | 依近、遠兩段的高差前移重心。預先減速，根階前卸載，緩行失衡時出腳，通過後回收並補油。 |
| [謝小胖 7:02–7:37](https://www.youtube.com/watch?v=qC-eynA1sfY&t=422s) | 樹間下切，前車隨轉向進出視野，接著在林下停留，音軌混有人聲及配樂。 | 下坡收油、臀部後移。入彎前減速，低速向彎內伸腳，停車落腳、回到怠速。 |
| [謝小胖 35:07–35:15](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2107s) | 前車在短落差前屈膝起身，前後輪相繼越過根階。 | 依石塊和木段的接觸高度分開抬升兩輪。腿部吸收上下位移，出彎逐漸回座。 |
| [楓樹坡 1:52](https://www.youtube.com/watch?v=SkP7-Q5wqec&t=112s) | 側倒車輛旁可見裸土與不平整的坡面。 | 用來核對坡面障礙的情境，無法從這一幕推算速度或檔位。 |

另對照下表的阿華坡側拍與宏太跟騎。影片能辨識動作順序、聲音起伏與路面關係。車載麥克風會同時錄到攝影車、前車及其他聲源，無法可靠分離各車轉速或讀出當下檔位。遊戲沿用各車齒比與點火節奏即時合成，爬坡加重負載、升檔短暫斷油、退檔短補油，左腳與打檔桿和聲音共用同一個換檔事件。未取用影片的音檔。

鳴笛讓車是遊戲互動。前方約 27 公尺內、方向和高差相符的騎士會尋找可停靠路肩。先留出反應時間，再確認停靠位置及前方煞停距離。橫移有速度和加速度限制，車把、前輪、車架和肩膀跟著改線。停讓時亮煞車燈，身體微傾並伸腳支撐，等玩家通過再起步。自駕依同一路線的里程及橫向間距檢查通道，靠邊的車仍保留碰撞。若玩家未通過，會在等待約 7.5 秒後解除停讓。靜音只關閉聲音，仍能請求讓車。

### 0.0.34 的跟車與平衡動作

| 參照片段 | 可辨識的動作 | 遊戲處理 |
| --- | --- | --- |
| [謝小胖 15:32](https://www.youtube.com/watch?v=qC-eynA1sfY&t=932s) | 前方兩車沿樹側同一條窄轍前進，後車靠近前車。 | 進彎先收油，跟車時依距離減速。路面夠寬才移向路側。 |
| [宏太 8:34–8:41](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=514s) | 草間窄徑有前車，車距隨速度和轉彎改變。 | 沿著路線預看彎道，分別控制車頭、上身和車身傾角。 |
| [阿華坡側拍 0:13–0:16](https://www.youtube.com/watch?v=0ai-imN9_rU&t=13s) | 車身傾斜，騎士腿部伸出，上身較車架直立。 | 低速時選擇支撐側，隨速度收腿，過起伏時屈膝。 |
| [兒童坡跟拍 34:27–34:30](https://www.youtube.com/watch?v=qC-eynA1sfY&t=2067s) | 前車在高草間沿小徑繞過樹幹。 | 限制窄徑的橫向位移，前車減速時亮煞車燈。 |

近距離保持車身可見。碰撞在前輪、車身、後輪分區檢查，依接觸方向與相對速度處理。各車根據遊戲車種齒比、油門和坡度推算轉速與換檔，聲浪經合成後按鏡頭方向、遠近及接近速度混音。這些參數由遊戲設定，未從影片辨識逐車檔位或量測聲壓。

停車土坪新增白色小貨車和淺色箱型車，搭配原有的藍色廂型車。貨斗、工具箱、綁帶和車位是依集結區用途設計的場景細節，現場車種與停放位置會變動。

## 停車區近景（本機開發中）

沿用[宏太的入口記錄](https://www.youtube.com/watch?v=lhTdqe_3Tx8)與[車友的停車點](https://www.yoato.com/tw/video/94)作為場地定位參考。停車場仍是林下土坪，未加劃路邊停車格。中間保留通行與迴轉空間，四輛機車斜停，藍、淺灰兩輛廂型車留在回程線旁。車種、裝備和停車角度用來呈現車友集結情境，並非某天現場的逐車重建。

- 小貨車與廂型車參考[台灣得利卡手冊第 75 頁](https://www.mitsubishi-motors.com.tw/cmcpublished/download/DELICA.pdf#page=75)的車身比例，貨車軸距 2.47 m、廂車 2.435 m。車頭、輪拱、車窗、門把、輪圈、貨斗和卸車斜板由遊戲自行生成。掀背車採通用造型。
- 造型參考包含 [CGTrader 的 L300 平斗貨車](https://www.cgtrader.com/3d-models/vehicle/truck/pick-up-flat-deck-colt-delica-l300-pickup-car-truck-carry-triton)、[Sketchfab 的 Hiace](https://sketchfab.com/3d-models/toyota-hiace-passenger-van-l2h3-glx-2020-ec15323d57f04ba4976f0e758298b25c)與 [Meshy 商用廂車](https://www.meshy.ai/posts/white-commercial-cargo-van-01a1ee32-87d9-7540-830b-80c1bebbfea0)。林床參考 [Quixel Forest Path](https://quixel.com/megascans/home?assetId=xdnscag)。專案未內嵌這些平台的模型或貼圖。
- 桌機與兒童坡共用[樹皮、蕨葉與土壤素材](../art/kids-hill/README.md)。兩區各自烘焙樹影和車轍遮罩，裝在同一組貼圖。玻璃反光以視角、樹葉與天空近似。地表接觸陰影依輪距與車位計算。車輛遠景和手機維持簡化模型。
- 先執行 `node build.mjs` 再執行 `node qa/parking.cjs`。Chrome 會取樣騎乘、入口、各種車身、林道口、雨天、日落與俯視角度，檢查陰影更新前後的畫面差異和 WebGL 錯誤。檢視 `test-results/parking/current` 內的截圖與 `check.json`。加上 `fallback --basic` 可在同一桌機檢查未載入細節素材的情況。

## 模型的取捨

遊戲道路長度從模型中心線計算。從丁字路口中心到土坪約 7 公尺，其中靠路口約 4 公尺為柏油過渡段，靠停車區約 3 公尺為入口土坪。西側彎道約 68 公尺、南側直路約 146 公尺，兩側柏油路的標稱路寬約 5.6 公尺。牆高、坡度、護塊間距、車輛位置和柱梁尺寸均從畫面估算。兩段的末端現在透過外環相連。遊戲使用程式繪製模型，沒有內嵌街景或車友影像。

[查看分段路書](branches.md) · [查看騎乘操作](guide.md) · [場景程式](../src/parking.js)
