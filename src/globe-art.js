// 四條路線各有一枚金屬徽章和一景剪影，小球與大圖共用。沿用車庫預覽，無須額外 WebGL 場景。
const globeArt=(()=>{
 const emblems=[
  'M6 29l10-16 6 9 4-6 8 13H6zm6-9 4 1 3-2m4 5 3 1 3-2M24 12h.1',
  'M7 29l6-6 4 1 8-11 8 16H7zm7 0 10-8 3 1 2-1M10 18l5-5m-5 0h5v5',
  'M12 12 7 21h3l-4 5h12l-4-5h3zM12 26v3m13-18-5 8h3l-4 5h12l-4-5h3zM25 24v2m-9 4q4-3 8-1t7-1',
  'M7 26l6-10 5 7 8-11 7 12M13 30l12-5-5-1 4-4m-4 4h-3'
 ];
 function badge(route){
  return '<svg class="trailBadge" viewBox="0 0 40 44" aria-hidden="true">'+
   '<path fill="currentColor" fill-opacity=".13" d="M20 1 38 11v21L20 43 2 32V11Z"/>'+
   '<path opacity=".5" stroke-width="1" d="M6 15v-2l14-8 14 8v2M7 31l13 7 13-7"/>'+
   '<path d="'+emblems[route]+'"/></svg>'
 }
 // 側邊林冠與車輪下的路面分層，晴雨與夜色由每顆球的色盤決定。
 const pine='M0 0 5-13 2-12 5-21 3-20 7-33 11-20 9-21 12-12 9-13 14 0Z';
 const trees=Array.from({length:17},(_,j)=>{
  const h=[28,38,25,19,14,18,12,11,15,12,9,16,24,21,29,39,27][j];
  return '<path transform="translate('+(6*j-5)+' 68) scale(.86 '+(h/33).toFixed(2)+')" d="'+pine+'"/>'
 }).join('');
 const landmarks=[
  '<path d="M1 70V30L7 24 12 31 14 40 10 46 9 70ZM91 72l-1-20-6-10 3-11 10-9 6 2v47Z"/><path fill="none" stroke="var(--woods)" stroke-width="1.1" d="M9 47q7-11 15-13M92 56l-12-16"/>',
  '<path d="M0 18 13 30 14 36 28 44 43 51 60 51 69 44 86 26 100 20V78H0Z"/><path d="M0 24 15 39 22 51 4 46ZM100 28 88 39 75 60 99 43Z" opacity=".54" fill="var(--ridge)"/>',
  '<path stroke="var(--woods)" stroke-width="1.4" fill="none" d="M2 80 12 16M9 79 18 10M9 44l15-15M13 80 22 21M99 80 87 18M94 80 80 10M89 57 77 28M86 81 84 20"/><path d="M6 34Q20 21 30 26L17 30 27 31 11 36ZM7 48l20-11-6 5 8-1-14 5ZM92 31 70 19l5 6-12-2 19 8-7-1 16 9Z"/>',
  '<path fill="none" stroke="var(--woods)" stroke-width="1" d="M68 55 76 16 84 55M71 42l10-7-7-6 5-5M81 42l-10-7 7-6-5-5M67 24h18l-9-4zM65 30h22l-11-4Z"/><path fill="none" stroke="var(--woods)" stroke-width=".5" d="M0 18Q46 38 67 24M0 25Q50 45 65 30M85 24Q96 29 100 28M87 30l13 5"/>'
 ];
 const forest='<path fill="var(--ridge)" d="M0 52 8 36 16 38 27 28 31 29 40 21 53 32 59 30 72 40 89 28 100 37V77H0Z"/>'+
  '<path fill="var(--woods)" opacity=".6" d="M0 37 19 46 36 42 45 48 70 35 85 43 100 31V78H0Z"/>';
 const scenes=landmarks.map((mark,j)=>'<svg class="miniLand" viewBox="0 0 100 100" aria-hidden="true">'+forest+
  '<g fill="var(--woods)">'+trees+mark+'<path d="M0 62 29 66 54 59 90 63 100 58V82H0Z"/></g>'+
  '<path fill="var(--soil)" d="M0 68Q28 64 57 68T100 63V100H0Z"/>'+
  '<path fill="var(--dust)" d="M55 68Q87 72 48 77T21 96H83Q34 84 65 78T55 68Z"/>'+
  '<path opacity=".32" fill="var(--woods)" d="M0 74 8 72 17 75 24 76 15 78 3 78ZM84 73 89 70 96 74 89 76ZM74 84l6-3 5 2-4 2Z"/>'+
  (j===2?'<path fill="#a2e5ff" opacity=".6" d="M0 81Q18 85 32 82T73 83L95 81V90H0Z"/>':'')+'</svg>');
 const shadows=landmarks.map(mark=>'<svg class="glassShadow" viewBox="0 0 100 100" aria-hidden="true">'+forest+
  '<g fill="var(--woods)">'+mark+'<path d="M0 49 30 60 49 68 100 45V100H0Z"/></g></svg>');
 return {badge,scene:route=>scenes[route],shadow:route=>shadows[route]}
})();
