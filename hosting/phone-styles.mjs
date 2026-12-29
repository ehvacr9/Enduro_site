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
/* An installed iPhone can pin fixed layers to the initial safe rectangle.
   Anchor the scene to the full game surface in both physical orientations.
   Keep this outside the generated quarter turn and leave top-layer dialogs alone. */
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
:root.homePhone.installedGame dialog:not(#turnPrompt)::backdrop{
 inset:0 auto auto 0;width:var(--app-width,100lvw);height:var(--app-height,100lvh)
}
@media ${portrait}{
 :root.homePhone.installedGame{width:var(--app-height,100lvw);height:var(--app-width,100lvh)}
 :root.homePhone.installedGame body{width:var(--app-width,100lvh);height:var(--app-height,100lvw)}
 :root.homePhone.installedGame ${modal}{top:calc(var(--app-width,100dvh) / 2)}
 :root.homePhone.installedGame dialog:not(#turnPrompt)::backdrop{width:var(--app-height,100lvw);height:var(--app-width,100lvh)}
}
:root.homePhone.installedGame body>:is(#scene,#back,#loader,#menu,#hud,#air,#countdown,#planner,#wardrobe,#modal){
 position:absolute
}
/* The launch dialog is read with the phone upright. Never rotate its units,
   physical safe area, or animation with the game. */
#turnPrompt{
 position:fixed;inset:0;margin:auto;width:min(354px,91vw);max-width:none;
 max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px);
 background:none;color:#fff9ea;border:none;text-align:center;padding:10px 4px;
 touch-action:pan-y;overscroll-behavior:contain;overflow:auto
}
#turnPrompt::backdrop{
 background:radial-gradient(ellipse at 50% 38%,#1c3b37 0%,#0b201f 54%,#061315 100%);
}
#turnPrompt .cap{display:flex;justify-content:center;align-items:center;gap:10px;color:#ffc081;letter-spacing:2.5px}
#turnPrompt svg{margin:clamp(14px,5dvh,52px) auto 12px;width:146px;height:clamp(94px,19dvh,130px);stroke:var(--fire);stroke-width:3}
#turnPrompt g{transform-origin:72px 64px;transform:rotate(90deg);stroke:#fff9ea}
#turnPrompt h1{font-size:clamp(24px,7vw,31px);letter-spacing:.04em;margin:0}
#turnPrompt p{color:#bdcfca;font-size:14px;line-height:1.8;margin:10px auto 26px}
#turnPrompt button{padding:0 21px;min-height:46px;color:#ebf6f0;border:1px solid #94baae70;background:#ffffff0c;border-radius:9px}
#turnPrompt button:active{background:#ffffff20}
@media(prefers-reduced-motion:no-preference){
 #turnPrompt,#turnPrompt::backdrop{transition:opacity .15s ease-out}
 #turnPrompt.turning,#turnPrompt.turning::backdrop{opacity:0;pointer-events:none}
 #turnPrompt[open] g{animation:tipPhone 2.8s ease-in-out infinite}
 @keyframes tipPhone{0%,16%{transform:rotate(0)}52%,88%{transform:rotate(90deg)}100%{transform:rotate(0)}}
}
`
}
