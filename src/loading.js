let loadedPercent=0,sceneLoad=null;
// 只在這個分頁保留最近一次未完成的載入。內嵌瀏覽器重載時不一定會觸發任何離頁事件。
const sceneLoadKey='ghk/scene-load';
function showInterruptedLoad(){
 if(!handheld)return;
 try{
  const saved=sessionStorage.getItem(sceneLoadKey);
  if(!saved)return;
  sessionStorage.removeItem(sceneLoadKey);
  const {at,flying,percent}=JSON.parse(saved);
  if(!Number.isFinite(at)||Date.now()-at>600000||!Number.isInteger(percent)||percent<1||percent>=100)return;
  $('loadMeta').textContent='上次'+(flying?'飛行':'騎乘')+'載入停在 '+percent+'%。若持續中斷，請改用系統瀏覽器開啟。'
 }catch{}
}
function rememberSceneLoad(percent){
 if(!sceneLoad||percent===sceneLoad.percent)return;
 try{
  if(percent===100){
   sceneLoad=null;sessionStorage.removeItem(sceneLoadKey)
  }else{
   sceneLoad.percent=percent;
   sessionStorage.setItem(sceneLoadKey,JSON.stringify(sceneLoad))
  }
 }catch{sceneLoad=null}
}
function startLoading(flying=false){
 loadedPercent=0;
 if(handheld)sceneLoad={at:Date.now(),flying};
 $('loader').hidden=$('loadBike').hidden=$('stages').hidden=false;
 $('loadBike').src='previews/'+selected+'.webp';
 $('loadTitle').textContent=flying?'自由飛行':plan.short;
 $('loadMeta').textContent=[b.make+' '+b.name,flying?'空中勘景':kmText(plan),weatherText(wx)].join('　·　');
 $('stages').lastElementChild.textContent=flying?'起飛':'就位';
 setLoading(1,worldReady?'套用場景設定':'準備場景')
}
function setLoading(percent,title){
 if(percent<loadedPercent)return;
 if(title!==undefined&&$('status').textContent!==title)$('status').textContent=title;
 if(percent===loadedPercent)return;
 loadedPercent=percent;
 rememberSceneLoad(percent);
 const label=percent+'%';
 $('loadPct').textContent=label;
 $('loadRail').setAttribute('aria-valuenow',percent);
 $('loadBar').style.width=label;
 const phase=percent<18?0:percent<86?1:percent<94?2:3;
 Array.from($('stages').children).forEach((step,i)=>{
  const state=i<phase||percent===100?'done':i===phase?'current':'';
  if(step.className!==state)step.className=state
 })
}
function checkDrawingContext(){
 if(renderer.getContext().isContextLost())throw Error('繪圖資源已中斷')
}
function paintLoading(percent,title){
 checkDrawingContext();
 setLoading(percent,title);
 // Yield through paint before starting the next CPU-intensive slice.
 return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
}
