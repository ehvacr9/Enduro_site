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

[RevZilla 的起輪力矩說明](https://www.revzilla.com/common-tread/understanding-why-motorcycles-wheelie)與 [Full Control 第 40 頁](https://www.motorcycleminds.org/virtuallibrary/ridersafety/IN_CONTROL_low%20res.pdf#page=40)解釋重心位置及加速負荷轉移。[Bosch 的機車穩定控制介紹](https://www.bosch-mobility.com/en/solutions/braking-systems/motorcycle-stability-control/)提供加速、煞車及傾角下抓地限制的背景。遊戲採用簡化的後輪接地點力矩模型。以下數值均為遊戲設定，未經逐車實測。

- **前後輪承重**　從各車軸距、座高、整車質量和 75 公斤騎士估算合成重心。前後移動改變重心相對後軸的水平距離，再依坡度和加減速計算負荷轉移。起輪後把承重逐步移到後輪。這些值用於模擬，沒有逐車實測重心位置。
- **後輪滑移**　以後輪承重、地面抓地和轉向需求限制傳到地面的推力。超出的扭矩提高後輪周速，影響引擎轉速、後輪動畫、聲音、噴濺和彎中側滑。周速與車速之差除以後輪周速得到顯示值，分母至少 1.4 m/s，避免剛起步時劇烈跳動。滑移率超過 17% 且周速差超過 0.37 m/s 時亮起，回到 8.5% 以下或周速差縮小時解除。
- **抬輪**　以各車引擎曲線、檔位減速比、傳動效率、後輪半徑及人車質量求推力，再以輪胎抓地力限幅。將可用縱向加速度乘合成重心高度，與重力法向分量乘重心至後輪的水平距離比較。坐姿後移、站姿後移與高轉速差下接合離合器會分別改變力矩或可用扭矩。煞車、懸空、過度側傾或打滑時不啟動。

## 騎乘時如何判斷速度

- 起步為 N 檔，拉空白鍵搭配 ↑ 或 ↓ 逐檔換檔。一檔低速時再降檔回 N。車速低於 0.16 m/s、離合器已接合並持續約 0.42 秒會熄火。按 I 發動，入檔時須先拉離合器。沒有鎖三檔，也不再用 G 切換自排。
- 在遊戲中，輪胎負荷變橘、車頭向外推或出現失穩提示時，提早收油並減少轉向。若斜壓裸根、連續壓過石緣或在彎中持續超過抓地極限，失穩會累積。回正、減速可讓車身恢復。
- 按住 ← / → 伸左腿或右腿，放開收回。低速大舵角持續傾斜，未支撐或伸錯腳會累積失衡。切換方向時先收腳再換側。支撐從約 16 km/h 開始漸減，到約 25 km/h 消失。起輪、騰空及蹬地後退時不提供支撐。出腿不增加引擎推力，也不能抵銷撞擊。
- 擦過樹幹可保留部分切向速度。正面撞擊、傾斜撞擊或高速撞上未越過的粗倒木可能倒車。倒車後自動救援，受困時也可按 **R**。[倒車與救援](#失去抓地與救援)

### 測試條件

`node trail-test.mjs` 用 120 Hz 固定步進驗證 16 款手排車的各檔切換與過轉保護，另比對乾地、浮土、泥濘、入檔熄火、三種起輪方式和煞車抑制。自駕共用路線與車流資料，透過同一組檢查點判定完騎。

## 失去抓地與救援

| 影片片段 | 可見動作 | 遊戲對應 |
|---|---|---|
| [光華坑楓樹坡 1:39–1:46](https://www.youtube.com/watch?v=SkP7-Q5wqec&t=99s) 與 [1:52](https://www.youtube.com/watch?v=SkP7-Q5wqec&t=112s) | 畫面貼近裸根土面，樹幹斜入畫面。稍後可見倒在坡面的車。 | 低速失衡主要是車身滾轉，跟著坡面側倒。第一人稱視線保留傾角，觸地後回彈。 |
| [Adam Alvarez 碎石下坡 0:03–0:13](https://www.youtube.com/watch?v=IN3jwstI7mE&t=3s) | 路面快速掠過，視線轉向地面，塵土與靴子入鏡，停下後仍可見碎石。 | 高速失去抓地保留移動慣性，滑行時捲起地表顆粒，車身著地才產生衝擊與震動。 |

[輪胎側向力與滑移](https://motochassis.com/Articles/Tyres/TYRES.htm)及[過彎時的抓地分配](https://www.safety.marines.mil/Portals/92/Docs/DCOS/22_Dynamics_of_Cornering_and_Traction_Management_09-12_Rev.pdf#page=8)用作定性參考。遊戲以現有輪胎負載、煞車滑移、後輪空轉及內腳支撐區分失衡、前輪滑脫和後輪外甩。側倒後沿局部坡度分解重力，摩擦消耗滑行速度，樹幹和邊界繼續阻擋車身。影片沒有可靠的測速或輪胎負載資料，摩擦係數、回彈和鏡頭延遲均為遊戲調校值。

手動與自動救援都使用 7 秒遊戲時間。吊起約 0.94 公尺，移回路面後緩降並由前後避震吸收落地。暫停會凍結進度，搬移不累積里程或通過檢查點。自由探索同樣播放救援，但沒有完騎計時。
