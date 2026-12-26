// Chrome's media-element stream exposes decoded game samples without
// recording a microphone, reading speakers or changing system volume.
module.exports=async function observeIdle(){
 const clip=document.getElementById('firstIdle');
 window.idleTiming={plays:0};
 const t=window.idleTiming;
 const now=()=>Math.round(performance.now()-t.touch);
 const mark=()=>{t.touch=performance.now()};
 window.addEventListener('pointerdown',mark,{once:true,capture:true});
 clip.addEventListener('playing',()=>{t.plays++;t.playing??=now()});
 clip.addEventListener('ended',()=>{t.end=now()});
 clip.addEventListener('pause',()=>{t.paused=now()});
 const stream=clip.captureStream();
 const watch=async track=>{
  const reader=new MediaStreamTrackProcessor({track}).readable.getReader();
  try{
   while(true){
    const {value:frame,done}=await reader.read();
    if(done)break;
    const samples=new Float32Array(frame.numberOfFrames);
    frame.copyTo(samples,{planeIndex:0,format:'f32-planar'});frame.close();
    if(samples.some(v=>Math.abs(v)>.001)){t.wave=now();break}
   }
  }finally{await reader.cancel()}
 };
 const track=stream.getAudioTracks()[0];
 if(track)watch(track);
 else stream.addEventListener('addtrack',e=>watch(e.track),{once:true})
}
