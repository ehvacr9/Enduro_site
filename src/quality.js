const qualityModes={
 high:{scale:1,shadow:1536,brush:99,details:99,terrain:99},
 balanced:{scale:.85,shadow:1024,brush:52,details:45,terrain:42},
 performance:{scale:.7,shadow:768,brush:32,details:26,terrain:28}
};
const qualityPicker=$('quality');
let quality=qualityModes.balanced;
function setQuality(key){
 if(!Object.hasOwn(qualityModes,key))key='balanced';
 qualityPicker.value=key;
 quality=qualityModes[key];
 $('hud').classList.toggle('opaqueGauges',key!=='high');
 const shadow=shadowLight.shadow;
 shadow.mapSize.set(quality.shadow,quality.shadow);
 shadow.map?.setSize(quality.shadow,quality.shadow);
 try{localStorage.setItem('enduro-quality',key)}catch{}
}
let preferred;
try{preferred=localStorage.getItem('enduro-quality')}catch{}
setQuality(preferred);
qualityPicker.onchange=()=>setQuality(qualityPicker.value);
let fpsStart=0,fpsFrames=0;
function updateFPS(time){
 if(mode!=='ride'||document.hidden){fpsStart=fpsFrames=0;return}
 if(!fpsStart){fpsStart=time;$('fps').textContent='— FPS';return}
 fpsFrames++;
 const duration=time-fpsStart;
 if(duration<500)return;
 $('fps').textContent=round(1000*fpsFrames/duration)+' FPS';
 fpsStart=time;fpsFrames=0
}
