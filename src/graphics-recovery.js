// 不把瀏覽器切到背景當成繪圖中斷。只有實際失去 WebGL context 才停下遊戲。
// 保留原來的 mode，避免關閉地圖、暫停視窗或教學示範後誤啟騎乘。
(()=>{
 const panel=$('graphicsDialog'),title=$('graphicsTitle'),message=$('graphicsText');
 const resume=$('graphicsResume'),retry=$('graphicsRetry');
 let generation=0,timer;
 panel.oncancel=e=>e.preventDefault();
 retry.onclick=()=>location.reload();
 window.addEventListener('keydown',e=>{
  // 一次性按鈕不接受作業系統重送的 Enter。油門、離合器等按住操作不受影響。
  if(e.repeat&&e.key==='Enter'&&e.target.closest?.('button')){
   e.preventDefault();e.stopImmediatePropagation();return
  }
  if(!graphicsPaused)return;
  e.stopImmediatePropagation();
  if(!panel.contains(e.target)||!['Enter','Space','Tab'].includes(e.code))e.preventDefault()
 },true);
 function resetClock(){
  last=performance.now();pendingRender=pendingScene=accum=0;
  frameRate.reset();hudTimer=0;lastChoice=-1
 }
 function failed(){
  title.textContent='畫面還沒恢復';
  message.textContent='遊戲已暫停。可以繼續等候，或重新載入回到車庫。重新載入會結束本趟騎乘。';
  retry.hidden=false
 }
 renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  // 初始化與建場尚未完成時由原載入流程處理，不在半成品上執行重繪。
  if(!garageReady||mode==='loading')return;
  ++generation;clearTimeout(timer);
  graphicsPaused=true;
  title.textContent='畫面暫時中斷';
  message.textContent='遊戲已暫停，正在恢復 3D 畫面…';
  resume.hidden=retry.hidden=true;
  if(!panel.open)panel.showModal();
  timer=setTimeout(failed,12000);
  loseFocus();mouse=null;spin=0;
  if(mode==='countdown'){$('countdown').hidden=true;countNumber=3;nextBeat=0}
  if(publicRoom.active)publicRoom.transmit();
  soundSet()
 });
 renderer.domElement.addEventListener('webglcontextrestored',async()=>{
  gpuProbe=gpuSampler();
  if(!graphicsPaused)return;
  const token=generation;
  try{
   await new Promise(requestAnimationFrame);
   if(token!==generation)return;
   renderer.resetState();renderer.setRenderTarget(null);
   renderer.shadowMap.needsUpdate=true;camReset=true;
   if(crystalViewer.active)crystalViewer.frame(0,performance.now());
   else if(mode==='garage')displayGarage(0);
   else if(mode==='fly'){
    await aerial.prepare();
    if(token!==generation)return;
    flight.dirty=true;flyFrame(0,performance.now())
   }else if(['ride','pause','atlas','countdown','done'].includes(mode)){
    await prepareRidePrograms();
    if(token!==generation)return;
    if(publicRoom.active)publicRoom.frame(performance.now());
    view(0);drawRideFrame(0,performance.now())
   }else renderer.render(world,camera);
   await settleStartView();
   if(token!==generation||renderer.getContext().isContextLost())return;
   clearTimeout(timer);
   title.textContent='畫面已恢復';
   message.textContent='準備好再繼續。';
   retry.hidden=true;resume.hidden=false;
   resume.textContent=mode==='ride'?'繼續騎乘':mode==='fly'?'繼續飛行':'繼續';
   resume.focus()
  }catch(error){
   if(token!==generation)return;
   console.warn('WebGL recovery',error);clearTimeout(timer);failed()
  }
 });
 resume.onclick=()=>{
  if(!graphicsPaused||resume.hidden||renderer.getContext().isContextLost())return;
  clearKeys();resetClock();panel.close();graphicsPaused=false;
  if(mode==='countdown')nextBeat=0;
  if(publicRoom.active)publicRoom.transmit();
  resumeSound(true);soundSet()
 }
})();
