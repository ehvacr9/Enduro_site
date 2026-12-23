# 光華坑的集結區與林道路況

[操作指南](guide.md) · [場景模型](../src/parking.js) · [地面與障礙](../src/terrain.js) · [車輛動態](../src/physics.js)

## 停車場怎麼定位

0.0.29 的[街景、影片和車友照片對照](parking.md)補充沿牆道路的兩個方向、路口與林下板牆。

[MTB101 在 YOATO 公布的停車點](https://www.yoato.com/tw/video/94)是北緯 25.033748、東經 121.361296。遊戲沿用這個原點。鄰近的 [Google 街景](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=352&pitch=0)位於 25.0337146、121.3613235，與原點相距約 4.6 公尺。

| 影像 | 能辨認的細節 | 遊戲中的處理 |
| --- | --- | --- |
| [街景朝北](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=352)與[朝南](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=171) | 北端有淺色牆面，兩側粗樹幹低處分叉，枝葉向路心延伸 | 保留南向起步及獨立回程線，北側增設水泥牆，起點兩側建立拱形樹冠 |
| [街景朝西](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=260)與[朝東](https://www.google.com/maps/@?api=1&map_action=pano&pano=XE5gutyhrVOZhn85ASuNAQ&heading=83) | 土坡、露根和林下窄徑，主通道比兩側林床平整 | 加深路肩土色，增加落葉和放射狀樹根 |
| [宏太 1:06–1:52](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=66s) | 經過圍牆後轉入樹蔭，機車停在樹旁，再從樹間進入小徑 | 減少大型路牌、三角錐與入口電桿，保留遊戲導航，移除終點門架，北側新增[沿牆道路](branches.md) |
| [RideHolics 0:20–0:34](https://www.youtube.com/watch?v=OjZ9vn9CRQU&t=20s)及 [SUPERMOTO8 活動照片](https://www.supermoto8.com/articles/7067) | 集合時可見白色廂型車、成排機車與樹下空地 | 一輛廂型車、一輛小客車與四輛越野車分停兩側，沿牆路肩另有兩輛小客車。樹幹、車輛和牆面都有碰撞範圍 |
| [Yiyinlu 的光華坑林道照片](https://www.trailforks.com/photo/20862603/)與[謝小胖實騎 0:19–0:54](https://www.youtube.com/watch?v=pQAQDQ-rf7c&t=19s) | 彎曲土徑、蕨類、落葉和貼近車轍的樹木 | 在部分窄徑配置斜根、短枯枝和單側碎石，保留可選的通行線 |

照片與影片來自不同日期。樹距、牆高、停車數量、車種與每個障礙的位置均為場景設計值。遊戲以程式建模，不附街景圖、車友照片或影片音軌。

## 前後輪負荷與驅動滑移

[Cycle World 的重心與起輪說明](https://www.cycleworld.com/blogs/ask-kevin/chassis-squat-explained-motogp/)說明重心高度對加速時前輪離地的影響。[Bosch 的機車穩定控制介紹](https://www.bosch-mobility.com/en/solutions/braking-systems/motorcycle-stability-control/)提供加速、煞車及傾角下抓地限制的背景。遊戲用 0.0.28 的抬輪操作與俯仰計算，並保留前後輪負荷和驅動滑移。

- **前後輪承重**　從各車軸距、座高、整車質量和 75 公斤騎士估算合成重心。前後移動改變重心相對後軸的水平距離，再依坡度和加減速計算負荷轉移。起輪後把承重逐步移到後輪。這些值用於模擬，沒有逐車實測重心位置。
- **後輪滑移**　以後輪承重、地面抓地和轉向需求限制傳到地面的推力。超出的扭矩提高後輪周速，影響引擎轉速、後輪動畫、聲音、噴濺和彎中側滑。周速與車速之差除以後輪周速得到顯示值，分母至少 1.4 m/s，避免剛起步時劇烈跳動。滑移率超過 17% 且周速差超過 0.37 m/s 時亮起，回到 8.5% 以下或周速差縮小時解除。
- **抬輪**　空白鍵與左右 Shift 使用相同輸入。行進速度超過 1.15 m/s，車輪接地、未煞車且未處於失控或落地恢復時，可觸發抬輪。短暫衝刺只在按鍵剛按下時觸發，持續按住不會重複補充。起輪後仍受車重、重心、坡度、抓地及油門影響。

## 騎乘時如何判斷速度

- 車輛仍按各自的齒比、轉速和可用推力換檔。路窄、車轍深或碎石多時，高速通過會消耗更多動能，輪胎也較易失去抓地。寬路和下坡仍可能進四檔以上。
- 在遊戲中，輪胎負荷變橘、車頭向外推或出現失穩提示時，提早收油並減少轉向。若斜壓裸根、連續壓過石緣或在彎中持續超過抓地極限，失穩會累積。回正、減速可讓車身恢復。
- 低速壓車達 12° 自動伸出彎內腳，回到 7° 以下收回。切換方向時先收腳再換側。支撐從約 16 km/h 開始漸減，到約 25 km/h 消失。起輪、騰空及蹬地後退時不提供支撐。出腿不增加引擎推力，也不能抵銷撞擊。
- 擦過樹幹可保留部分切向速度。正面撞擊、傾斜撞擊或高速撞上未越過的粗倒木可能倒車。遊戲會自動扶正，也可按 **R** 救援。

### 測試條件

`node trail-test.mjs` 以 120 Hz 計算，固定乾地、零縱坡，比較竹林迴圈 39% 處與起點的地面參數。16 款車各連續加速 12 秒，各車在窄徑達到的最高檔介於一至三檔，寬地使用四至六檔。另測試控制油門、左右出腿、連續轉彎、撞樹與倒木。這組測試隔離了路面阻力，未模擬沿途變化的坡度或實地車速。所有失穩門檻與速度都只用於遊戲。
