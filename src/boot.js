'use strict';
const $=id=>document.getElementById(id);
$('retryLoad').onclick=()=>location.reload();
// 首次初始化和路線載入共用可重試的失敗畫面。
function loadFailed(title,error){
  console.error(error);
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  $('loader').hidden=false;
  $('loader').classList.add('failed');
  $('loadTitle').textContent=title;
  $('loadMeta').textContent='';
  $('status').textContent='請用外部瀏覽器開啟，確認支援 WebGL 且硬體加速已開啟。也可以先關閉其他分頁，再重新載入。';
  $('loadReason').textContent=error?.message||String(error);
  $('loadDetails').hidden=$('retryLoad').hidden=false;
  $('retryLoad').focus()
}
try {
  game(window.THREE);
} catch (e) {
  // 3D 初始化若失敗，停止載入期間先開啟的音訊。
  const early=takePreparedAudio();
  if(early)early.audio.close().catch(()=>{});
  loadFailed('無法建立 3D 畫面',e);
}
