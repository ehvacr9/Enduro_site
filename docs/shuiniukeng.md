# 林口水牛坑的場地重建

這是供遊戲騎乘的局部重建。沒有實測 GPS 軌跡、測量斷面或同一時期的正射影像。路寬、高度、坡度與接點是推估值，不能作為實地導航。畫面由程式生成，沒有打包照片或影片。

## 比對依據

- [新北旅遊網](https://newtaipei.travel/zh-tw/diary/detail/4079)與[公民新聞的採訪](https://www.peopo.org/news/498750)說明採掘地景、放牧與海岸風機的關係。遊戲保留臨海道路、風機、牛群和集結地。
- [13 的幸福食光實景照片](https://13blog.tw/taipei-tourism-200404/)可見碎石扇、淺溝、尖峰、草覆圓堡和低矮坡地。圓堡放在海側草坡，僅作景觀參照。
- 影片僅比對公開封面及預覽影格。[林口水牛坑越野場地](https://www.youtube.com/watch?v=Wo142YciIks)可見池邊車轍、褐色壁面水平礫層與海岸。[RideHolics 022](https://www.youtube.com/watch?v=ZbYyBE6J_aY)呈現坡腳到坡頂的草帶。[秘境中的秘境 Part.2](https://www.youtube.com/watch?v=fOxQsKSK_ag)可見坡地短草、林下窄路和向海的視野。

- [H&P family 空拍](https://www.youtube.com/watch?v=0N0YhMaQcEA)的封面與預覽影格中，谷地兩側可見並行高低便道。山側草坡有多條切上階地的短車轍，谷底泥水窪則沿長軸延伸。

## 可騎範圍

保留七個起點、環線、峰下三道爬坡、山腰與階地。從西口沿礫灘切進谷地、在池南側轉入並行車轍、從山腰沿灌叢回集結地，再加上南側草坎兩條短上坡，五條新增支線都接回原路網。草坡與沖溝在路床外起伏，池塘邊緣保留長草。車轍通行、支線匯入與牛群避讓由 node prototypes/shuiniukeng/terrain.test.cjs 驗證，主遊戲投影由 node qa/coast-geometry.cjs 驗證。
