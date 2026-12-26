'use strict';
const $=id=>document.getElementById(id);
$('retryLoad').onclick=()=>location.reload();
try {
  game(window.THREE);
} catch (e) {
  // 3D 初始化若失敗，停止載入期間先開啟的音訊。
  const early=$('soundUnlock').takeOutput?.();
  if(early)early.audio.close().catch(()=>{});
  console.error(e);
  $("retryLoad").hidden = false;
  $("loader").hidden = false;
  $("status").textContent = "無法建立 3D 畫面。請以支援 WebGL 的新版 Chrome 或 Edge 開啟。 " + e.message;
}
