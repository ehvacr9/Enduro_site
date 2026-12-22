'use strict';
const $=id=>document.getElementById(id);
$('retryLoad').onclick=()=>location.reload();
try {
  game(window.THREE);
} catch (e) {
  console.error(e);
  $("retryLoad").hidden = false;
  $("loader").hidden = false;
  $("status").textContent = "無法建立 3D 畫面。請以支援 WebGL 的新版 Chrome 或 Edge 開啟。 " + e.message;
}
