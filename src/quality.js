// 單一設定。只調整 3D 繪圖範圍，保留 HUD 解析度與固定步長的物理計算。
const quality={scale:.85,minScale:.61,brush:32,details:30,terrain:28};
let rideScale=quality.scale,rideFrameMs=1000/60;
// 低幀率時若只看毫秒，每幀都可能重畫第二個視角。以近期的幀間隔錯開工作。
function secondaryPeriod(base,frames,limit){
 return mode==='ride'?clamp(frames*rideFrameMs,base,limit):base
}
// Changing the drawing buffer while riding reallocates GPU attachments.
// Instead, draw into the lower-left viewport and let the compositor scale it.
function setRideViewport(riding,scale=rideScale){
 const ratio=riding?scale/quality.scale:1;
 renderer.setViewport(0,0,innerWidth*ratio,innerHeight*ratio);
 renderer.domElement.style.transformOrigin='left bottom';
 renderer.domElement.style.transform=ratio===1?'none':'scale('+(1/ratio)+')'
}
let fpsStart=0,fpsFrames=0,slowWindows=0,fastWindows=0;
function tuneFrameRate(fps){
 slowWindows=fps<54?slowWindows+1:0;
 fastWindows=fps>58?fastWindows+1:0;
 if(slowWindows<2&&fastWindows<10)return;
 const scale=clamp(rideScale+(slowWindows>=2?-.08:.04),quality.minScale,quality.scale);
 slowWindows=fastWindows=0;
 if(abs(rideScale-scale)<.001)return;
 rideScale=scale;
 setRideViewport(true)
}
function updateFPS(time){
 if(mode!=='ride'||document.hidden){rideFrameMs=1000/60;fpsStart=fpsFrames=slowWindows=fastWindows=0;return}
 if(!fpsStart){fpsStart=time;$('fps').textContent='— FPS';return}
 fpsFrames++;
 const duration=time-fpsStart;
 if(duration<500)return;
 const fps=1000*fpsFrames/duration;
 if(duration<1000)rideFrameMs=mix(rideFrameMs,duration/fpsFrames,.55);
 $('fps').textContent=round(fps)+' FPS';
 if(duration<1000)tuneFrameRate(fps)
 fpsStart=time;fpsFrames=0
}
