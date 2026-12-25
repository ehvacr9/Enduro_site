let loadedPercent=0;
function startLoading(flying=false){
 loadedPercent=0;
 $('loader').hidden=$('loadBike').hidden=$('stages').hidden=false;
 $('loadBike').src='previews/'+selected+'.webp';
 $('loadTitle').textContent=flying?'自由飛行':plan.short;
 $('loadMeta').textContent=[b.make+' '+b.name,flying?'空中勘景':kmText(plan),weatherText(wx)].join('　·　');
 $('stages').lastElementChild.textContent=flying?'起飛':'就位';
 setLoading(1,worldReady?'套用場景設定':'準備場景')
}
function setLoading(percent,title){
 if(percent<loadedPercent)return;
 loadedPercent=percent;
 $('loadPct').textContent=percent+'%';
 if(title!==undefined)$('status').textContent=title;
 $('loadRail').setAttribute('aria-valuenow',percent);
 $('loadBar').style.transform='scaleX('+(percent/100)+')';
 const phase=percent<18?0:percent<86?1:percent<94?2:3;
 Array.from($('stages').children).forEach((step,i)=>step.className=i<phase||percent===100?'done':i===phase?'current':'')
}
function paintLoading(percent,title){
 setLoading(percent,title);
 // Yield through paint before starting the next CPU-intensive slice.
 return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
}
