export function phoneStyles(css){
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
 const modal=':is(#introGuide:not([data-task],[data-phase=tips]),#steeringChoice,#atlas,#airAtlas,#actionConfirm,#graphicsDialog,#homeGuide,#namePad)[open]';
 return `
${css}
${cutouts(0)}
${cutouts(2,':root.rideFlipped')}
:root.rideFlipped body{position:fixed;inset:0;width:var(--app-width,100vw);height:var(--app-height,100dvh);transform:rotate(180deg)}
:root.rideFlipped ${modal}{transform:rotate(180deg)}
:root.homePhone.installedGame{
 width:var(--app-width,100lvw);height:var(--app-height,100lvh)
}
:root.homePhone.installedGame body{
 position:absolute;inset:0 auto auto 0;width:var(--app-width,100%);height:var(--app-height,100%)
}
#viewMeasure{
 box-sizing:border-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)
}
/* Top-layer dialogs use physical axes, independently of the game surface. */
:root.homePhone.installedGame dialog::backdrop{
 inset:0 auto auto 0;width:var(--app-width,100lvw);height:var(--app-height,100lvh)
}
:root.homePhone.installedGame body>:is(#scene,#back,#loader,#menu,#hud,#air,#countdown,#planner,#wardrobe,#modal){
 position:absolute
}
`
}
