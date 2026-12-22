const qualityModes={
 high:{scale:1,minScale:1,shadow:1536,brush:99,details:99,terrain:99},
 balanced:{scale:.85,minScale:.65,shadow:1024,brush:52,details:45,terrain:42},
 performance:{scale:.7,minScale:.55,shadow:0,brush:32,details:26,terrain:28}
};
const qualityPicker=$('quality');
let quality=qualityModes.balanced,rideScale=quality.scale;
function setQuality(key){
 if(!Object.hasOwn(qualityModes,key))key='balanced';
 qualityPicker.value=key;
 quality=qualityModes[key];
 $('hud').classList.toggle('opaqueGauges',key!=='high');
 const shadow=shadowLight.shadow;
 rideScale=quality.scale;
 if(quality.shadow){
  shadow.mapSize.set(quality.shadow,quality.shadow);
  shadow.map?.setSize(quality.shadow,quality.shadow)
 }
 try{localStorage.setItem('enduro-quality',key)}catch{}
}
let preferred;
try{preferred=localStorage.getItem('enduro-quality')}catch{}
setQuality(preferred);
qualityPicker.onchange=()=>setQuality(qualityPicker.value);
// Only adjust the WebGL buffer, never the CSS layout or physics step.
let fpsStart=0,fpsFrames=0,slowWindows=0,fastWindows=0;
function tuneFrameRate(fps){
 if(quality.minScale===quality.scale)return;
 slowWindows=fps<32?slowWindows+1:0;
 fastWindows=fps>54?fastWindows+1:0;
 if(slowWindows<3&&fastWindows<10)return;
 const scale=clamp(rideScale+(slowWindows>=3?-.1:.05),quality.minScale,quality.scale);
 slowWindows=fastWindows=0;
 if(abs(rideScale-scale)<.001)return;
 rideScale=scale;
 renderer.setDrawingBufferSize(innerWidth,innerHeight,pixel*rideScale)
}
function updateFPS(time){
 if(mode!=='ride'||document.hidden){fpsStart=fpsFrames=slowWindows=fastWindows=0;return}
 if(!fpsStart){fpsStart=time;$('fps').textContent='— FPS';return}
 fpsFrames++;
 const duration=time-fpsStart;
 if(duration<500)return;
 const fps=1000*fpsFrames/duration;
 $('fps').textContent=round(fps)+' FPS';
 if(duration<1000)tuneFrameRate(fps)
 fpsStart=time;fpsFrames=0
}
