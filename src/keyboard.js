// 104 鍵 ANSI 配置。每一列的數字為鍵帽寬度，數字區跨列鍵另由 CSS 處理。
const keyLayout=[
 ['Esc _1 F1 F2 F3 F4 _.5 F5 F6 F7 F8 _.5 F9 F10 F11 F12','PrtSc ScrLk Pause',''],
 ['~ 1 2 3 4 5 6 7 8 9 0 - = Back:2','Ins Home PgUp','Num ÷ × Num-'],
 ['Tab:1.5 Q W E R T Y U I O P [ ] ＼:1.5','Del End PgDn','7n 8n 9n Num+'],
 ['Caps:1.75 A S D F G H J K L ; ’ Enter:2.25','','4n 5n 6n _1'],
 ['ShiftLeft:2.25 Z X C V B N M , . / Shift:2.75','_1 ↑ _1','1n 2n 3n NumEnter'],
 ['ControlLeft:1.25 Win:1.25 Alt:1.25 Space:6.25 Alt:1.25 Win:1.25 Menu:1.25 Ctrl:1.25','← ↓ →','0n:2 Num. _1']
];
const keyMaps=[
 ['騎乘','自由探索載入後，在 N 檔按 E 發動。按住空白鍵，再按左 Shift 入一檔。按 ↑ 補油並放開空白鍵。停車請拉離合器，一檔低速時按左 Ctrl 回 N。',
  {'↑':'油門','←':'左轉','↓':'煞車','→':'右轉',W:'前傾',S:'後傾',C:'站立',R:'救援',J:'牽車'},
  {Space:'離合器',ShiftLeft:'升檔',ControlLeft:'降檔',A:'左腿',D:'右腿',E:'發動',U:'自駕'},
  {Q:'喇叭',L:'車燈',Z:'左燈',X:'右燈',V:'視角',G:'擦拭',B:'聲音',F:'飛行',M:'地圖',H:'朝向',K:'說明',Esc:'暫停'}],
 ['車庫','用滑鼠拖曳旋轉、滾輪縮放。選好車款後，按 Enter 返回主頁。',
  {A:'前車',D:'後車','←':'前車','→':'後車',V:'儀表',Enter:'返回主頁'},
  {K:'說明',Esc:'返回',B:'聲音'}],
 ['行前地圖','拖曳平移、滾輪縮放。騎乘中按 M 開啟的暫停地圖另用 H 切換朝向，M 或 Esc 關閉。',
  {'←':'向左','→':'向右','↑':'向上','↓':'向下',Q:'左轉',E:'右轉',N:'北向'},
  {'0':'全圖','=':'放大','-':'縮小','Num+':'放大','Num-':'縮小',M:'展開'},
  {Enter:'確認',Esc:'返回',F:'飛行',T:'天氣'}],
 ['自由飛行','點畫面鎖定滑鼠，移動滑鼠轉向。滾輪拉近或拉遠。飛行可越過騎乘邊界約 400 公尺。',
  {W:'前進',A:'左移',S:'後退',D:'右移',ShiftLeft:'加速',Shift:'加速',Space:'上升',Q:'下降',E:'上升'},
  {'←':'左看','→':'右看','↑':'仰視','↓':'俯視','=':'拉近','-':'拉遠','Num+':'拉近','Num-':'拉遠'},
  {F:'離開',Esc:'游標',M:'地圖',G:'導引',T:'俯瞰',R:'復位'}]
];
const ridingTips={
 '↑':'按住加速，鬆開收油。拉住離合器可原地補油。','↓':'按住煞車。停穩後空檔可直接按住 ↓ 後退，入檔須同時按住空白鍵拉離合器。把手轉向哪一側，就從那一側回頭看。',
 '←':'輕點微調，按住向左轉向與壓車。','→':'輕點微調，按住向右轉向與壓車。',
 W:'重心前傾，爬坡或前輪抬起時可增加前輪負重。',
 S:'重心後移。低檔加速可形成動力孤輪，站姿後移可站姿抬輪，手排車可拉離合器補油後快速放開抬輪。依扭力及抓地力判定。',
 C:'按一下站上腳踏，屈膝吸收顛簸。再按一次回座。出腿時會暫時坐下。',
 E:'自行騎乘先按 E 發動引擎。電發車按啟動鈕，腳發車踩踏桿。熄火後按 E 重新發動。入檔時要先拉住離合器。',U:'自動駕駛會協助發動、入檔，再沿道路行駛。再按一次接手。',
 A:'長按伸左腿，放開收回腳踏。低速左彎可幫助平衡，右急彎伸左腿可能加重失衡。',
 D:'長按伸右腿，放開收回腳踏。低速右彎可幫助平衡，左急彎伸右腿可能加重失衡。',
 ShiftLeft:'按住空白鍵，再輕按左 Shift 升檔，放開空白鍵接合離合器。從 N 檔起步時可排入一檔。',
 ControlLeft:'按住空白鍵，再輕按左 Ctrl 降檔，放開空白鍵接合離合器。轉速過高時須先減速。一檔低速時再按左 Ctrl 回空檔。',
 J:'手動自由探索停穩後按 J，方向鍵前牽、後退或側移，E 熄火。摔車後按住空白鍵扶車。再按 J 回車上。',R:'呼叫救援，時間依車重與坡度調整。原檔位會保留，N 檔按 E 發動，入檔時按住空白鍵再按 E。高檔起步較難。自動駕駛會自行起步。',M:'暫停並展開地圖。按 M 或 Esc 返回騎乘或飛行。',H:'在車頭朝上和北方朝上之間切換。',Q:'鳴笛提醒前方的電腦騎士讓行。',V:'切換視角。按住滑鼠左鍵拖曳，第一人稱可轉頭、抬頭及低頭，第三人稱可繞車 360°、滾輪調整遠近。雙擊回正並還原鏡距。',G:'第一人稱擦拭護目鏡。',F:'暫停騎乘並進入自由飛行，再按 F 返回。',Z:'依配備開啟左方向燈，再按一次取消。',X:'依配備開啟右方向燈，再按一次取消。'
};
function showKeys(){
 pauseRide();
 function guides(link){
  const add=(id,label,tour=false)=>{
   const button=document.createElement('button');
   button.id=id;button.textContent=label;
   button.onclick=()=>orientationGuide.replay(tour);
   link.before(button)
  };
  if(mode==='garage'){
   add('introReplay','重看新手導覽');
   add('garageReplay','車庫導覽',true)
  }else if(mode==='pause'&&plan.lesson&&check<plan.targets.length)add('introReplay','重看關卡說明')
 }
 showBox('操作說明','<div id="keyGuide"><div class="keyTabs">'+keyMaps.map(([label],i)=>'<button data-page="'+i+'">'+label+'</button>').join('')+
  '</div><div class="keyScroll"><div class="keyBoard" aria-label="完整鍵盤"></div></div><div id="keyTip" aria-live="polite"></div><div id="keyNotes"></div><a class="keyManual" href="guide.html" target="_blank" rel="noopener">完整操作指南 ↗</a></div>',mode==='pause'?'繼續騎乘':'返回車庫',hideBox);
 if(touchRide){
  const turnHelp=mode==='garage'?'可用左右鍵轉向、前後傾按鈕移動重心，也可在起步時開啟陀螺儀。':
   !tiltSteering.enabled?'按住左轉或右轉，放開回正。按住前傾或後傾移動重心。暫停時可開啟陀螺儀。':
   '左右傾斜手機轉向。'+($('padLean').hidden?'以校正的握姿為準，稍微放平是前傾，稍微立起是後傾。':'按住前傾或後傾按鈕移動重心。')+'暫停時可重新校正和調整靈敏度。';
  const training=mode==='pause'&&plan.lesson;
  const recovery=training?'教學中摔倒會自動救援，也可點救援圖示。':
   '自由探索時先接手並停穩，點「牽車與救援」可熄火、前牽、後退、側移或呼叫救援。摔倒後按住扶車，再回車上。';
  const restart=b.semiAuto?'CT125 熄火後先回 N 再發動。':'若在檔內熄火，按住離合器底部再發動。';
  const pages=[
   ['騎乘',
    ...(b.semiAuto?[
     ['半自動四檔','空檔發動，點升檔入一檔，上推油門起步。完全收油後點升檔或降檔，鬆開按鍵再補油。'],
     ['停車與空檔','收油煞停會自動分離。停穩放開煞車後可從一檔降回 N，或從四檔升回 N。']
    ]:[
     ['發動與換檔','點發動，按住左側離合器底部，點升檔入一檔。輕補油，上推到橘色帶，車動後放手。行進間收油、按住底部、換檔，再放開離合器。降檔前先減速。'],
     ['半離合控車','從滑軌下拉可微調，按住維持，放手接合。離合器滑桿與檔位旁的燈同步變色，白色為分離、橘色為半離合、綠色為接合。']
    ]),
    ['油門與煞車','右側滑桿上推加油、下拉煞車。停在上半段可含住油門，放開回中滑行。'],
    ['轉向與平衡',turnHelp],
    ['後退與救援','停穩後持續下拉煞車可後退。'+(b.semiAuto?'':'入檔時須同時按住離合器底部。')+recovery+restart],
    training?['關卡說明','點「關卡說明」可暫停並重看本段動作示範。完訓後可選單段練習。']:
     ['自由探索','點「收起」讓出視野，點「展開」恢復工具列。靠近道路時可開啟自動駕駛，再點一次接手。'],
    ['視角與騎姿','點視角切換。第一人稱放手回正。第三人稱拖曳環繞，放手保留角度，雙指縮放，連點兩下重設。點左側「站立」或「坐下」切換騎姿。'],
    ['彎內腳支撐','低速轉彎時，長按方向燈下方的左腿或右腿，伸出彎內腳幫助平衡。車身扶正就放手，腳會自動收回。極慢速急轉時，內側腿鍵會亮框提示。'],
    ['燈號與喇叭','按住左側喇叭鳴笛。依車款配備點左燈或右燈，再點一次取消。發動後點大燈圖示開關車燈。']],
   ['車庫',['選車','左右切換車款，拖曳旋轉，雙指縮放。看儀表可進入座艙。'],['行前準備','在場地地圖選擇騎乘環境，確認後回主頁開始騎乘。'],['穿裝備','挑選款式和原廠配色，儲存後套用到騎乘。'],['去洗車','依車況選擇清潔或保養，完成後點去越野回到車庫。']],
   ['地圖',['台灣地圖','從主頁「選擇場地」進入光華坑、水牛坑或龜山中坑。點地標或從清單選起點，套用天候後確認選擇。'],['查看地圖','點小地圖展開，單指平移、雙指縮放，點羅盤切換朝向。關閉後回到騎乘。']],
   ['3D 飛行',['移動','拖曳左側搖桿移動。輕推慢飛，推過外圈加速，放手懸停。'],['升降與視角','長按右側的上升或下降，放手停在目前高度。滑動畫面環顧，雙指縮放。'],['定位','點小地圖移動到指定位置，或從選單飛往地標。飛行只移動鏡頭，點返回結束飛行。']]
  ];
  const guide=$('keyGuide');
  guide.className='touchGuide';
  guide.innerHTML='<div class="keyTabs">'+pages.map(([label])=>'<button>'+label+'</button>').join('')+'</div><div class="touchScroll"><div class="touchLessons"></div><a class="keyManual" href="guide.html" target="_blank" rel="noopener">完整操作指南 ↗</a></div>';
  const list=guide.querySelector('.touchScroll'),tabs=[...guide.querySelectorAll('.keyTabs button')];
  bindTurnedScroll(list);
  guides(list.querySelector('a'));
  tabs.forEach((tab,i)=>tab.onclick=()=>{
   tabs.forEach(t=>t.setAttribute('aria-pressed',t===tab));
   list.querySelector('.touchLessons').innerHTML=pages[i].slice(1).map(([title,body])=>'<article><b>'+title+'</b>'+body+'</article>').join('');
   list.scrollTop=0
  });
  tabs[mode==='garage'?1:0].click();return
 }
 const el=$('keyGuide'),board=el.querySelector('.keyBoard'),tabs=el.querySelectorAll('[data-page]');
 guides(el.querySelector('.keyManual'));
 function show(index){
  const [,note,...groups]=keyMaps[index],all=Object.assign({},...groups);
  const training=!index&&mode==='pause'&&plan.lesson;
  if(training){delete all.U;delete all.J;all.I='關卡說明'}
  const semi=!index&&b.semiAuto;
  if(semi)delete all.Space;
  const intro=(semi?'N 檔按 E 發動，左 Shift 入一檔。收油後左 Shift 升檔、左 Ctrl 降檔，放開換檔鍵再補油。':
   training?'按住空白鍵拉離合器，左 Shift 升檔、左 Ctrl 降檔。':note)+(training?' 按 I 查看當前示範，教學不開放自動駕駛。':'');
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index));
  function block(row){
   if(!row)return '<div></div>';
   return '<div>'+row.split(' ').map(key=>{
    const [id,span]=key.split(':');
    if(id.startsWith('_'))return '<i style="flex:'+id.slice(1)+'"></i>';
    const label=all[id],type=training&&id==='I'?3:groups.findIndex(g=>g[id])+1;
    const name=id==='ShiftLeft'?'左 Shift':id==='ControlLeft'?'左 Ctrl':id.replace(/^(\d)n$/,'$1').replace(/^Num(?=.)/,'');
    const attrs='style="flex:'+(span||1)+'" data-key="'+id+'" class="keyCap tone'+type+'"';
    return label?'<button '+attrs+'><b>'+name+'</b><small>'+label+'</small></button>':'<span '+attrs+'>'+name+'</span>'
   }).join('')+'</div>'
  }
  board.innerHTML=keyLayout.flatMap(row=>row.map(block)).join('');
  $('keyTip').textContent=intro;
  $('keyNotes').innerHTML=index?'選取彩色鍵帽可查看功能。':'<span><b>環顧</b> V 切換視角。第一人稱左鍵拖曳，放開回正。第三人稱滾輪縮放，雙擊回正。</span><span><b>壓車</b> 低速左轉長按 A，右轉長按 D。內腳幫助平衡，放開就收回腳踏。</span><span><b>站姿</b> 按 C 切換。出腿時暫時回座。</span><span><b>後退</b> 停穩後按住 ↓ 後退，入檔須同時按住空白鍵。</span>';
  if(semi)$('keyNotes').innerHTML=$('keyNotes').innerHTML.replace('，入檔須同時按住空白鍵','');
  for(const key of board.querySelectorAll('button')){
   key.onclick=()=>{
    const id=key.dataset.key;
    const semiTip=semi&&({
     E:'CT125 只能在 N 檔發動。停穩後從一檔降回 N，或從四檔升回 N。',
     ShiftLeft:'先收油再按左 Shift 升檔，放開後再補油。四檔停穩後再升一次回 N。',
     ControlLeft:'收油減速後按左 Ctrl 降檔，放開後再補油。一檔停穩後可降回 N。',
     '↓':'收油煞停後自動分離，持續按住 ↓ 可蹬地後退。',
     '↑':'放開換檔鍵再按 ↑ 補油，離合器會自動接合。',
     R:'救援保留檔位。CT125 熄火後，先回 N 再按 E 發動。'
    })[id];
    const tip=semiTip||training&&id==='I'&&intro||!index&&(ridingTips[id]||(id==='Space'&&'按住空白鍵拉離合器，後輪動力中斷，可補油或換檔。放開後逐步接合。'));
    $('keyTip').textContent=tip||key.querySelector('b').textContent+'　'+all[id]+'　·　'+intro
   }
  }
 }
 tabs.forEach((tab,i)=>tab.onclick=()=>show(i));show(0)
}
