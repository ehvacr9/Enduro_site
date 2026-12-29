// Keep a single authored layout. Mobile WebViews can refuse an orientation lock.
// Generate its quarter-turn equivalent so CSS and the WebGL viewport agree even
// in local file previews, where reading CSSStyleSheet.cssRules can be blocked.
export function phoneStyles(css){
 const portrait='(orientation:portrait) and (any-pointer:coarse) and (max-width:600px)';
 // Only the interactive layers inherit cutout padding. Keep the canvas full bleed.
 css=css.replace(/env\(safe-area-inset-(left|right|top|bottom)\)/g,'var(--cut-$1,0px)');
 const cutouts=(turn,selector=':root')=>{
  const sides=['top','right','bottom','left'];
  const rules=sides.map((side,i)=>{
   const physical=sides[(i+turn)%4];
   return '--cut-'+side+':max(env(safe-area-inset-'+physical+',0px),env(safe-area-max-inset-'+physical+',0px))'
  }).join(';');
  return '@media (any-pointer:coarse){'+selector+'{'+rules+'}}'
 };
 const modal=':is(#introGuide:not([data-task],[data-phase=tips]),#steeringChoice,#atlas,#airAtlas,#actionConfirm,#graphicsDialog,#homeGuide,#riderEntry,#namePad)[open]';
 const rotated=css
  .replace(/@media[^{]+/g,query=>query
   .replace(/(min|max)-aspect-ratio:\s*(\d+)\/(\d+)/g,(_,limit,x,y)=>
     (limit==='min'?'max':'min')+'-aspect-ratio:'+y+'/'+x)
   .replace(/(min|max)-(width|height)/g,(_,limit,axis)=>limit+'-'+(axis==='width'?'height':'width'))
   .replace(/orientation:\s*(portrait|landscape)/g,(_,axis)=>'orientation:'+(axis==='portrait'?'landscape':'portrait')))
  // Legacy vh includes the space under mobile browser bars. Match the visible
  // game width on browsers that implement dynamic viewport units.
  .replace(/(\d*\.?\d+)([dsl]?)v(w|h)\b/g,(_,n,kind,axis)=>
   !kind&&axis==='w'?'calc('+n+' * var(--game-vw))':n+kind+'v'+(axis==='w'?'h':'w'));
 return `@media not all and ${portrait}{
${css}
${cutouts(0)}
${cutouts(2,':root.rideFlipped')}
:root.rideFlipped body{position:fixed;inset:0;width:var(--app-width,100vw);height:var(--app-height,100dvh);transform:rotate(180deg)}
:root.rideFlipped ${modal}{transform:rotate(180deg)}
}
@media ${portrait}{
${rotated}
${cutouts(1)}
${cutouts(3,':root.rideFlipped')}
:root{--game-rotated:1;--game-vw:1vh;overflow:hidden;background:#0a1919}
@supports (width:1dvh){:root{--game-vw:1dvh}}
body{position:fixed;inset:0 auto auto 0;width:100vh;width:var(--app-width,100dvh);height:var(--app-height,100vw);transform-origin:0 0;transform:translateX(var(--app-height,100vw)) rotate(90deg)}
/* display.js handles swipes in the rotated game's coordinates. */
.lessonGrid{touch-action:none}
#list,#list .choice,#roomList,#washStation{touch-action:none}
#list{scroll-snap-type:none}
#routeScroll,#kitPanel,.touchScroll,.rankScroll,#rankOptions,#shelfMenu,#introGuide #introCopy,.lessonNotes,.routeOverview,.routeSections,#weatherControls,.dialog:has(#bikeReport),.dialog:has(#profilePanel),.dialog:has(#collection){touch-action:none}
/* Only modal guides leave the rotated body. Garage tips and room previews rotate with it. */
${modal}{position:fixed;inset:50% auto auto 50%;margin:0;transform:translate(-50%,-50%) rotate(90deg);max-width:100dvh;max-height:100vw}
#introGuide[open],#namePad[open]{width:100dvh;height:100vw}
:root.rideFlipped body{transform:translateY(100vh) rotate(-90deg);transform:translateY(var(--app-width,100dvh)) rotate(-90deg)}
:root.rideFlipped ${modal}{transform:translate(-50%,-50%) rotate(-90deg)}
}
`
}
