// rate、second 是參考彈簧率（N/mm）。前叉每支計，單側彈簧另標 count。
// motionRatio 為避震器行程 / 輪行程，除手冊可換算的兩款外皆為模型估值。
// 缺簧率時直接給相對支撐 support。low、high、rebound 是遊戲倍率，來源及限制見 docs/damping.md。
const suspensionTuning={
 'CRF':{
  front:{rate:7,count:1,low:0.85,high:0.68,rebound:0.84},
  rear:{support:0.82,low:0.82,high:0.66,rebound:0.76},
  settings:'零件商列前叉單側一支 7 N/mm。後簧率和兩端阻尼曲線未核實。',
  feel:'前叉易下沉，連續凸起後車尾較容易多彈一次。',
  refs:[
   ['原車前簧','https://www.beemershop.com/product/wilbers-zero-friction-linear-fork-spring-crf300l-rally.html'],
   ['2021 試騎','https://www.dirtrider.com/story/tests/2021-honda-crf300l-review/']
  ],
  videos:[
   ['連續凸起','https://www.youtube.com/watch?v=9v0enNsf2Nc&t=55s'],
   ['林道試騎','https://www.youtube.com/watch?v=bdzxxD5pcUI']
  ]
 },
 'YZ':{
  front:{rate:4.7,low:1.19,high:1.07,rebound:1.06},
  rear:{rate:56,motionRatio:0.42,low:1.16,high:1.08,rebound:1.11},
  settings:'Keefer 的 2024 基準為前 4.7、後 56 N/mm。該團隊採後輪騎乘下沉 105 mm，屬試車設定。',
  feel:'前後都保留較強支撐，落地時可較快收住車身。',
  refs:[
   ['Keefer 基準','https://www.keeferinctesting.com/2024-250-mx-baseline-suspension-settings/'],
   ['後簧表','https://www.manuals.co.uk/yamaha/yz250f-2024/manual?p=155']
  ],
  videos:[
   ['MXA 賽道','https://www.youtube.com/watch?v=OEoKz4j7Sxc&t=528s'],
   ['改裝對照','https://www.youtube.com/watch?v=miV0KM8yFO4&t=712s']
  ]
 },
 'EXC':{
  front:{rate:4.4,low:1.04,high:0.89,rebound:1.01},
  rear:{rate:69,motionRatio:0.35,low:1.02,high:0.92,rebound:1.07,progressStart:0.42},
  settings:'2024 手冊 75–85 kg 級距。後輪靜態下沉 38 mm，載人 110 mm。前壓縮 15、回彈 17 格。後低速 15 格、高速 2 圈、回彈 15 格。',
  feel:'前端能跟隨碎石，PDS 後端較早增加深行程支撐。',
  refs:[
   ['前叉設定','https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-156'],
   ['彈簧與 PDS','https://ownersmanuals2.com/ktm/300-exc-2024-owners-manual-98006/page-157']
  ],
  videos:[
   ['更換前試騎','https://www.youtube.com/watch?v=qcVYVsQYC84&t=30s']
  ]
 },
 'DR-Z':{
  front:{rate:4.31,low:1.03,high:0.91,rebound:1.06},
  rear:{rate:51.98,motionRatio:0.4,low:1.08,high:0.93,rebound:1.1},
  settings:'S 版手冊列前壓縮 13、回彈 16 格。後低速 9 格、高速 1¼ 圈、回彈 15 格。',
  feel:'前叉初段支撐中等，後端回位較沉穩。',
  refs:[
   ['前簧','https://procycle.us/product/1349?fitment_model=162'],
   ['後簧','https://procycle.us/product/1343-shock-spring?fitment_model=162'],
   ['手冊設定','https://www.notice-facile.com/en/manual/2352373/suzuki%2Bdr-z400s']
  ],
  videos:[
   ['土坡與跳躍','https://www.youtube.com/watch?v=5Ld79BDHnVw&t=585s'],
   ['林道騎乘','https://www.youtube.com/watch?v=yDm-Xse7e7M']
  ]
 },
 'KLX':{
  front:{support:0.81,low:0.87,high:0.68,rebound:0.91},
  rear:{support:0.88,low:0.9,high:0.73,rebound:0.97},
  settings:'2020 標準版未查到可靠的前後簧率和阻尼曲線。排除 KLX230R 與低座高 S 版。',
  feel:'小起伏較柔和，重落地時較容易用完行程。',
  refs:[
   ['Cycle News','https://www.cyclenews.com/2019/12/article/2020-kawasaki-klx230-review/'],
   ['Dirt Rider','https://www.dirtrider.com/kawasaki-klx230-review-first-ride/']
  ],
  videos:[
   ['車主試騎','https://www.youtube.com/watch?v=NXCsmHmYDIA&t=580s'],
   ['車系首試','https://www.youtube.com/watch?v=bUnYTrjWYlY']
  ]
 },
 'GS':{
  front:{support:1.18,low:1.12,high:0.88,rebound:1.13},
  rear:{rate:140,motionRatio:0.3,low:1.14,high:0.94,rebound:1.16},
  settings:'前中央支柱簧率未核實。後簧 140 N/mm 為車系參照。2019 非 ESA 版單人無行李的後阻尼基準為 8 格。',
  feel:'Telelever 煞車點頭少，前輪遇到碎石仍可上下作動。',
  refs:[
   ['BMW 手冊','https://manualzz.com/doc/55230161/bmw-r-1250gs---2019-owner-manual'],
   ['後簧參照','https://www.beemershop.com/product/yacugar-progressive-spring-progressive-rear-spring-for-oem-shock-r1200gsgsa-lc.html'],
   ['煞車反應','https://www.autocarindia.com/bike-reviews-amp/bmw-r-1250-gs-review-what-makes-it-so-special-424317']
  ],
  videos:[
   ['土路試騎','https://www.youtube.com/watch?v=TJI-Wv9bewM&t=868s'],
   ['道路對照','https://www.youtube.com/watch?v=DWI0o9TnnNw']
  ]
 },
 '150':{
  front:{support:0.88,low:0.91,high:0.74,rebound:0.97},
  rear:{support:0.92,low:0.92,high:0.79,rebound:1},
  settings:'印尼版原廠有前後行程。兩端簧率及阻尼力未核實，採當地實車試騎描述。',
  feel:'碎石衝擊緩和，起伏彎道的車身動作較明顯。',
  refs:[
   ['碎石路試騎','https://www.gridoto.com/amp/221004140/keunggulan-suspensi-honda-crf150l-terasa-di-trek-berbatu-enggak-dak-dik-duk'],
   ['場地測試','https://www.liputan6.com/otomotif/read/3164690/ini-hasil-pengujian-honda-crf-150l-di-habitat-aslinya']
  ],
  videos:[
   ['TMCBlog','https://www.youtube.com/watch?v=gPftbFOrpBc'],
   ['GridOto','https://www.youtube.com/watch?v=15Jy0SO_OL0']
  ]
 },
 'XG':{
  front:{rate:3.8,second:4.6,transition:114/180,low:1.03,high:0.85,rebound:0.98},
  rear:{rate:66.7,motionRatio:66/172,low:0.9,high:0.75,rebound:0.93},
  settings:'車系手冊列前叉 114 mm 處由 3.8 轉為 4.6 N/mm。後避震器行程 66 mm，後輪行程 172 mm。',
  feel:'前叉壓深後支撐增加，後輪在小起伏上較活躍。',
  refs:[
   ['XG250 維修手冊','https://en.enduro.team/images/7/7d/Yamaha_XG250_SM.pdf#page=26'],
   ['日規試騎','https://www.bikebros.co.jp/vb/offroad/oimpre/oimpre-20181031/3/']
  ],
  videos:[
   ['前後作動','https://www.youtube.com/watch?v=YqMWZWGBxt0&t=369s'],
   ['林道路況','https://www.youtube.com/watch?v=yly1hZk9aPs']
  ]
 },
 'XR':{
  front:{rate:3.92,low:1.01,high:1,rebound:1.03},
  rear:{rate:93.16,motionRatio:0.3,low:1.06,high:1.02,rebound:1.08},
  settings:'1999 試車列前 0.40、後 9.5 kgf/mm。日規 1998 僅參照相鄰年式，保留高速壓縮支撐。',
  feel:'跨車轍時前後都較有支撐，連續落差後回穩。',
  refs:[
   ['Dirt Bike 車測','https://davestestsandarticles.weebly.com/uploads/4/8/4/5/4845046/_dbikenov99xr400r.pdf#page=6']
  ],
  videos:[
   ['林間窄徑','https://www.youtube.com/watch?v=t1tI8aCBvfg&t=85s']
  ]
 },
 'SEROW':{
  front:{rate:3.8,low:0.88,high:0.72,rebound:0.96},
  rear:{support:0.96,low:0.94,high:0.78,rebound:1.06},
  settings:'前簧參照日規車主記錄 3.8 N/mm。後簧和兩端阻尼均待核實。',
  feel:'前叉初段易動，車尾回位比 Tricker 舒緩。',
  refs:[
   ['原車與改裝','https://serowcustom.com/blog-entry-882.html'],
   ['XT250 對照','https://pdfcoffee.com/xt250-2008-service-manual-pdf-free.html']
  ],
  videos:[
   ['2018 試乘','https://www.youtube.com/watch?v=eVskrgBhpCE&t=370s'],
   ['DG17J 林道','https://www.youtube.com/watch?v=lH4kypTVDXo']
  ]
 },
 'VR':{
  front:{support:0.86,low:0.93,high:0.78,rebound:0.98},
  rear:{support:0.91,low:0.94,high:0.77,rebound:1.01},
  settings:'高版原廠零件圖只核實硬體。前後彈簧率、阻尼與行程均採模擬。',
  feel:'以輕型林道車的中低支撐為基準，保留車尾回位控制。',
  refs:[
   ['高版後避震','https://www.hartfordbuy.com.tw/zh-TW/part/part-part-detail?pk=11ef-6349-a458-0242ac110003-85937fbe'],
   ['老車試騎','https://forum.jorsindo.com/thread-2486685-1-5.html']
  ],
  videos:[
   ['野牛林道','https://www.youtube.com/watch?v=1Fj-TWhNt9Y&t=60s']
  ]
 },
 'YZ125':{
  front:{rate:4.2,low:1.11,high:0.98,rebound:1.01},
  rear:{rate:48,motionRatio:0.42,low:1.07,high:0.95,rebound:1.02},
  settings:'2024 手冊標準前簧 4.2、後簧 48 N/mm。壓縮與回彈依賽道試車推估。',
  feel:'車輕且支撐明確，兩端都比同年的 YZ250F 容易壓縮。',
  refs:[
   ['2024 手冊','https://www.notice-facile.com/en/manual/3015937/yamaha%2Byz125-2024'],
   ['試車調校','https://www.keeferinctesting.com/2024-yamaha-yz125-suspension-jetting-specs/'],
   ['同代車測','https://motocrossactionmag.com/mxa-race-test-the-real-test-of-the-2022-yamaha-yz125/']
  ],
  videos:[
   ['MXA 試騎','https://www.youtube.com/watch?v=bDcnc7f7ki0&t=282s'],
   ['賽道對照','https://www.youtube.com/watch?v=CROOWoAR6Pw']
  ]
 },
 '390':{
  front:{rate:5.7,low:1.13,high:0.87,rebound:1.08},
  rear:{rate:150,motionRatio:0.27,low:1.12,high:0.89,rebound:1.12},
  settings:'2024 手冊 §23.7–8 列前壓縮與回彈各 15 格，後回彈 10 格、預載 3 格。靜態下沉 12 mm，載人 34 mm。',
  feel:'短行程保留初段支撐，快速遇坎時容許車輪退讓。',
  refs:[
   ['2024 手冊 §23','https://www.notice-facile.com/en/manual/3003577/ktm%2B390-adventure-2024'],
   ['SW 技術表','https://ownersmanuals2.com/ktm/390-adventure-spoked-wheels-2023-owners-manual-98213/page-129'],
   ['2024 對照','https://www.teknikmotorsport.com/bike-suspension-parts/ktm/390-adventure/2024/']
  ],
  videos:[
   ['SW 與 X 試騎','https://www.youtube.com/watch?v=WWu1rs8sfCw&t=160s'],
   ['SW 試乘','https://www.youtube.com/watch?v=QP4e-_FPVNs']
  ]
 },
 'DT125':{
  front:{rate:2.94,low:0.88,high:0.71,rebound:0.93},
  rear:{rate:35.79,second:57.27,transition:58/84,motionRatio:84/155,low:0.92,high:0.78,rebound:0.98},
  settings:'手冊轉載有小數點辨識問題。依前 0.30、後 3.65 → 5.84 kgf/mm 換算，均列為推定。',
  feel:'前端柔軟，斜置後單槍壓到第二段時支撐上升。',
  refs:[
   ['DT 維修手冊','https://www.scribd.com/document/423007930/DT-125-175-pdf'],
   ['車系構造','https://global.yamaha-motor.com/business/omdo/products/dt/feature.html']
  ],
  videos:[
   ['菲律賓林道','https://www.youtube.com/watch?v=w9svkXHCSuM&t=47s']
  ]
 },
 'XR650L':{
  front:{rate:4.31,low:1.03,high:0.84,rebound:1.08},
  rear:{rate:102.97,motionRatio:0.29,low:1.06,high:0.88,rebound:1.12},
  settings:'零件商列前 0.44、後 10.5 kgf/mm。同代 Honda 手冊列前壓縮約 2 格，後回彈約 13–17 格。',
  feel:'長行程吸收一般起伏，後端回位稍慢。',
  refs:[
   ['原車彈簧','https://procycle.us/model/honda/xr650l/suspension'],
   ['Honda 前叉','https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=72'],
   ['Honda 後避震','https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2022_xr650l_owner_s_manual.pdf#page=73']
  ],
  videos:[
   ['原車過坎','https://www.youtube.com/watch?v=k9S9DeQ6fdc&t=1743s']
  ]
 },
 'EC300':{
  front:{rate:4.6,low:0.92,high:0.71,rebound:0.98},
  rear:{rate:45,motionRatio:0.4,low:0.99,high:0.84,rebound:1.04,progressStart:0.5},
  settings:'2025 手冊 75–85 kg 級距。後輪靜態下沉 40 mm，載人 110 mm。前壓縮與回彈各 15 格。後低速 15 格、高速 2 圈、回彈 15 格。',
  feel:'前叉在碎石上柔順，快速衝擊時比 300 EXC 更易壓深。',
  refs:[
   ['2025 手冊','https://manualzz.com/doc/81301004/gasgas-ec-250-2025-owner-s-manual'],
   ['Cycle News','https://www.cyclenews.com/2023/08/article/2024-gasgas-ec-300-review/']
  ],
  videos:[
   ['長測與改裝','https://www.youtube.com/watch?v=4Q68SyGpLJg&t=295s'],
   ['原廠阻尼教學','https://www.youtube.com/watch?v=hMmMeodFImI&t=331s']
  ]
 },
 'TE300':{
  front:{support:1.022,low:1.01,high:.87,rebound:1.03},
  rear:{support:1.015,low:1,high:.85,rebound:1.03,progressStart:.49},
  settings:'2025 標準版前後 300 mm，未核實這版原廠彈簧，採同級連桿車的相對支撐。',
  feel:'前後支撐接近，連續越過樹根時可觀察後輪回彈。',
  refs:[["規格與手冊","https://www.husqvarna-motorcycles.com/en-za/models/enduro/2-stroke/te-300-2025.html"],["跨年式齒比","https://www.cyclenews.com/2025/08/article/2026-husqvarna-te-150-te-250-te-300-fe-450-specs/"]],videos:[["試騎介紹","https://www.youtube.com/watch?v=kjtA8Gfo7gQ"],["車款對照","https://www.youtube.com/watch?v=dA6jYvKE0BY"]]
 },
 'RALLY':{
  front:{rate:6,low:1.14,high:1.04,rebound:1.09},
  rear:{rate:60,motionRatio:.38,low:1.11,high:.98,rebound:1.11,progressStart:.47},
  settings:'手冊 §22 的 75–85 kg 級距，前 6.0、後 60 N/mm。靜態下沉 46 mm，載人 108 mm。',
  feel:'重煞時前叉支撐較強，連續急轉需要預留換向時間。',
  refs:[["規格與手冊","https://manualzz.com/doc/81264872/ktm-450-rally-replica-bike-2025-owner-manual"],["原廠技術介紹","https://press.ktm.com/news-the-2025-ktm-450-rally-replica-brings-major-updates-to-the-dunes?id=198290&l=international&menueid=3050"]],videos:[["原廠展示","https://www.youtube.com/watch?v=NJ6kTrETftI"],["車款對照","https://www.youtube.com/watch?v=xuVc8rtf-xI"]]
 },
 'SE300':{
  front:{rate:4.2,low:.97,high:.78,rebound:1.01},
  rear:{rate:48,motionRatio:.386,low:.98,high:.82,rebound:1.05,progressStart:.52},
  settings:'規格頁 75–85 kg 級距。前壓縮／回彈 12／12 格，後低速 14 格、高速 1.5 圈、回彈 13 格。前後簧率依規格頁，後簧與保養頁標示不同。',
  feel:'長後輪行程吸收落差，深壓縮時漸進增加支撐。',
  refs:[["規格與手冊","https://www.sherco.com/wp-content/uploads/OWNER_MANUAL_250-300_SE-2025.pdf#page=86"],["試騎報導","https://www.dirtrider.com/tests/sherco-300-se-factory-first-ride-review/"]],videos:[["林道試騎","https://www.youtube.com/watch?v=85sJ_HMu4ZE"],["車款對照","https://www.youtube.com/watch?v=ZBRkRguAWNQ"]]
 }
};

// Reuse baseline component settings. Travel and chassis dimensions come from the individual calibrations.
suspensionTuning.XLR={...suspensionTuning.SEROW};
suspensionTuning.CT={
 ...suspensionTuning[150],
 front:{support:1.20,low:1.04,high:1.16,rebound:1.09},
 rear:{support:1.32,low:1.10,high:1.28,rebound:1.14},
 settings:'JA65 短行程前叉、雙槍後避震。阻尼及支撐為遊戲估算。',
 feel:'小起伏保留順應性，大衝擊時末段阻尼迅速增加。'
};

// Shared dynamics in SI units. Axis travel comes from data/bikes, spring multipliers above.
const rideTuning={
 hz:120,gravity:9.81,
 suspension:{
  front:{stiff:154,sag:.26,share:.47,unsprung:11,tyreSag:.009},
  rear:{stiff:169,sag:.31,share:.53,unsprung:15,tyreSag:.012},
  referenceMass:217,referenceRate:8.2,minSupport:.72,maxSupport:1.45,
  tyreDamping:.30,compression:1.12,rebound:1.55,knee:.24,cushion:.82,
  substeps:3,maxRoadSpeed:12,penetration:.032,maxExit:6,clearance:.006,
  bumpStart:.48,bumpDamping:18,shortTravel:.17,shortBoost:2.8,
  loadLimit:1.65,unloadHz:45,loadHz:24,tyreReach:.42
 },
 lean:{gravityScale:.765,max:.79,turnSlow:19.5,turnFast:15.8,returnSlow:23.5,returnFast:21,
  inertia:.84,looseResponse:.84,airDrag:3,airLimit:.88,airTorque:3.4},
 rider:{massHeight:.53,seatHeight:.60,standingHeight:.16,offset:.08,reach:.28,hip:.23,
  wheelieOffset:.054,wheelieStand:.055,wheelieHz:8.7,standOffset:.026,leanOffset:.035,footOffset:.04,
  rearBias:.51,shiftHz:8,slopeBias:1.75,transfer:.0048,travel:.025,
  brakeStart:4,brakeFull:8,noseLimit:.29,brakeMoment:1.65,brakeDamping:4,
  airTorque:2.8,airLimit:.55,airDamping:1.9,whip:1.4,whipLimit:.43,
  preload:.017,releaseHz:18,compressHz:7},
 // Longitudinal drive/braking and lateral front/rear response, then roost and chassis feedback.
 surfaces:{
  hard:{drive:1,brake:1,front:1,rear:1,spray:1,buzz:.025},
  gravel:{drive:.97,brake:.96,front:.93,rear:.82,spray:1.13,buzz:.13},
  mud:{drive:.94,brake:.90,front:.86,rear:.73,spray:1.24,buzz:.045},
  rock:{drive:.96,brake:.97,front:.94,rear:.89,spray:.28,buzz:.19},
  verge:{drive:1,brake:1,front:.96,rear:.92,spray:1,buzz:.06}
 },
 tyre:{rockMin:.009,rockFull:.045,sideLimit:12.5,frontBias:.7,brake:11.7,drum:9.12,
  sideFloor:1.25,unloadedGrip:.56,spinSlide:.29,feedbackHz:16,roostLimit:92}
};
