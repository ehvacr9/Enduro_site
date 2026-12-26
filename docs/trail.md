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

- 起步為 N 檔，↑ 補油、↓ 煞車，按住空白鍵搭配左 Shift 或左 Ctrl 逐檔換檔。一檔低速時再降檔回 N。車速低於 0.16 m/s、離合器已接合並持續約 0.42 秒會熄火。按 E 發動，入檔時須先拉離合器。沒有鎖三檔，也不再用 G 切換自排。
- 在遊戲中，輪胎負荷變橘、車頭向外推或出現失穩提示時，提早收油並減少轉向。若斜壓裸根、連續壓過石緣或在彎中持續超過抓地極限，失穩會累積。回正、減速可讓車身恢復。
- 輕按 A 或 D 就能伸腿再收回。左彎按住 A、右彎按住 D 可維持伸腿，放開收回。騎士從腳踏抬靴、向前送腳，保留膝蓋彎曲，臀部略向前、向外移，外側腳留在腳踏。換側會先收腳。靴底參照腳跟、腳尖及腳掌下的地面高度，接近停車時下探，慢速迴轉或濕滑路段也可能短暫點地。
- 伸腿姿勢參考 [Motocross Action 的彎道分解](https://motocrossactionmag.com/the-fine-art-of-cornering/)及 [Transmoto 的越野彎道示範](https://transmoto.com.au/how-to-enduro-masterclass/)。[雙腳留在腳踏的過彎方式](https://motocrossactionmag.com/ten-things-about-the-most-popular-new-riding-technique/)也適用於遊戲中的一般緩彎。
- 遊戲依伸腿幅度、舵角、傾角、速度和騎士占人車總重比例估算低速失衡的減輕程度。內腳與轉彎方向一致時，髖部最多前移約 4 公分，略增加前輪負重。約 16 km/h 起，平衡效果逐漸減弱，約 25 km/h 歸零，伸腿動作仍可維持。低速大舵角時，伸外腳會小幅放大原有失衡，幅度最多為同一狀態下內腳減輕量的 22%。直行、抬輪、騰空或蹬退都不提供過彎支撐。滑胎與撞擊獨立判定。角度、距離、速度門檻及負重係數均為遊戲模擬值。
- 光華坑實拍中，[上班止癢 11:52–11:57](https://www.youtube.com/watch?v=CdHAyd5zOl4&t=712s) 可見前車在樹間慢行時把靴子移到車側。[RideHolics 22:58–23:05](https://www.youtube.com/watch?v=OjZ9vn9CRQU&t=1378s) 可見左靴在車轍旁落地，起步後收回。[宏太 1:24](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=84s) 的入口土坪與 [5:42](https://www.youtube.com/watch?v=lhTdqe_3Tx8&t=342s) 的窄徑用來對照可轉向的空間。
- 輕按 A 或 D 伸腿後自動收回，按住則持續前伸。低速小迴轉看舵角和傾斜方向，泥地另看側滑、後輪空轉和煞車滑移。腳落地時在路面上保留一個短暫支點，車身前移後會提靴。鞋底踩空、碰到大石或倒木時無法穩定承重。支點只減緩向內傾倒的速度和低速失衡，泥水越深效果越弱。影片能辨認動作順序，無法量出靴底受力、角速度或連彎換腳間隔，這些數值由遊戲模擬。
- 擦過樹幹可保留部分切向速度。正面撞擊、傾斜撞擊或高速撞上未越過的粗倒木可能倒車。倒車後自動救援，受困時也可按 **R**。[倒車與救援](#失去抓地與救援)

### 測試條件

`node trail-test.mjs` 用 120 Hz 固定步進驗證 19 款手排車的各檔切換與過轉保護，另比對乾地、浮土、泥濘、入檔熄火、三種起輪方式和煞車抑制。自駕共用路線與車流資料，透過同一組檢查點判定完騎。

## 失去抓地與救援

| 影片片段 | 可見動作 | 遊戲對應 |
|---|---|---|
| [光華坑阿華坡 0:12–0:15](https://www.youtube.com/watch?v=0ai-imN9_rU&t=12s) | 側拍可見車身已傾斜，騎士軀幹較直，一隻靴子伸向地面。 | 低速失衡時先讓身體抵銷部分傾角，內腳探地並短暫減慢側倒，支撐不足才繼續翻向地面。 |
| [光華坑七仙女第一關 4:42–4:50](https://www.youtube.com/watch?v=rknQ3YxV5VY&t=282s) | 樹旁騎士屈膝、上身前移，車輛沿窄土面通過。 | 讓髖部、肩膀和手肘各自調整。利用這一段的近距離姿勢作對比。 |
| [光華坑龜兔坡 16:43–16:52](https://www.youtube.com/watch?v=Eu36-luZzT8&t=1003s) | 前車接近橫根時雙腿離開腳踏，短暫向外伸，車尾在窄轍裡偏擺，之後繼續爬坡。 | 觀察騎士的修正動作。後輪外甩時車頭短暫反打，肩髖扭轉，外側膝蓋回收，視線較晚跟著旋轉。 |
| [光華坑楓樹坡 1:39–1:46](https://www.youtube.com/watch?v=SkP7-Q5wqec&t=99s) 與 [1:52](https://www.youtube.com/watch?v=SkP7-Q5wqec&t=112s) | 扶車時可見手套、輪胎與裸根，畫面貼近地面，樹幹斜入畫面。 | 僅用來校對倒地後的視野和手部位置。觸地後讓手肘彎曲，視線從地面稍微抬起。 |
| [Adam Alvarez 碎石下坡 0:03–0:13](https://www.youtube.com/watch?v=IN3jwstI7mE&t=3s) | 路面快速掠過，視線轉向地面，塵土與靴子入鏡，停下後仍可見碎石。 | 高速失去抓地保留移動慣性，滑行時捲起地表顆粒，車身著地才產生衝擊與震動。 |

**倒車判斷**　以上光華坑片段能看見支撐、修正和倒地姿勢，無法逐幀證明哪一輪先滑。遊戲在失穩累積到臨界點後，分別依低速失衡程度、煞車滑移、後輪空轉和側滑角挑選動作。前輪先滑會向彎外偏移，前叉先壓縮、把手內折、騎士前俯。後輪先滑會先甩尾再反打。低速失衡仍可在失穩前按左右方向鍵支撐，超過臨界點後伸出的腳只屬於倒車動作。

第一人稱的左右轉頭範圍參考[頸椎主動活動角度研究](https://pubmed.ncbi.nlm.nih.gov/19680100/)，俯仰上限考量安全帽、坐姿與車把視野後調校。數值只用於遊戲鏡頭。

[輪胎側向力與滑移](https://motochassis.com/Articles/Tyres/TYRES.htm)及[過彎時的抓地分配](https://www.safety.marines.mil/Portals/92/Docs/DCOS/22_Dynamics_of_Cornering_and_Traction_Management_09-12_Rev.pdf#page=8)用作定性參考。遊戲以現有輪胎負載、煞車滑移、後輪空轉及內腳支撐區分失衡、前輪滑脫和後輪外甩。側倒後沿局部坡度分解重力，摩擦消耗滑行速度，樹幹和邊界繼續阻擋車身。影片沒有可靠的測速或輪胎負載資料，摩擦係數、回彈和鏡頭延遲均為遊戲調校值。

手動與自動救援都使用 7 秒遊戲時間。吊起約 0.94 公尺，移回路面後緩降並由前後避震吸收落地。暫停會凍結進度，搬移不累積里程或通過檢查點。救援前若開啟自動駕駛，落地後從靜止狀態繼續跟隨原本的路線。自由探索同樣播放救援，但沒有完騎計時。
