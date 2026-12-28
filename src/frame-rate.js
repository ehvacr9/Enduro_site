// Browser callback cadence, presentation deadlines and the 120 Hz physics clock
// are deliberately independent. This clock never discards simulation time.
function createFrameRate(){
 const key='ghk/frame-rate/1',intervals=new Float32Array(60);
 let preference=60,hz=0,count=0,previous=-1,scene='',dueAt=0,period=0;
 let overloaded=0,retryAt=0,lastSample=0,slowHz=0;
 try{if(localStorage.getItem(key)==='120')preference=120}catch{}
 const state={
  get preference(){return preference},
  get hz(){return hz},
  get limited(){return !!retryAt},
  get target(){return Math.min(preference,hz||60,retryAt?60:120)},
  get budget(){return 1000/state.target},
  get fast(){return state.target>65},
  frames:0,lastFPS:0,pressure:0,work:0,gpu:0,
  choose(value){
   if(value!==60&&value!==120)return false;
   if(preference!==value){
    preference=value;state.reset(false);state.lastFPS=0
   }
   try{localStorage.setItem(key,String(value));return true}catch{return false}
  },
  reset(probe=true){
   scene='';dueAt=period=overloaded=retryAt=lastSample=0;
   state.pressure=state.work=state.gpu=0;
   if(probe){previous=-1;count=slowHz=hz=0}
  },
  pulse(time,mode){
   const dt=time-previous;
   if(previous>=0&&dt>=2&&dt<45){
    intervals[count++]=dt;
    if(count===intervals.length){
     // A short interval percentile rejects occasional missed vsyncs. Do not
     // mistake a briefly overloaded 120 Hz scene for a permanent device cap.
     intervals.sort();count=0;
     // Average the cluster around the fast percentile. A single rounded
     // 6.9 ms interval would incorrectly label a 144 Hz screen as 145 Hz.
     let total=0,n=0;
     for(let i=0;i<intervals.length;i++)if(Math.abs(intervals[i]-intervals[12])<.38){
      total+=intervals[i];n++
     }
     const rate=Math.round(n*1000/total);
     if(rate>=hz-2||mode==='pause'||mode==='garage'||++slowHz>=6){
      slowHz=0;hz=rate;
      if(hz<=65)retryAt=0
     }
    }
   }
   previous=time;
   if(retryAt&&time>=retryAt){retryAt=overloaded=0;state.pressure=1}
   if(mode!==scene){
    scene=mode;dueAt=0;overloaded=lastSample=0;
    state.work=state.pressure=0
   }
   // Keep the fractional remainder even on 144 Hz displays. Only submit
   // one frame after a missed deadline, never a burst of catch-up renders.
   const cap=retryAt?60:preference,span=1000/cap;
   if(!dueAt||span!==period||time<dueAt-period-1||time-dueAt>250){
    period=span;dueAt=time+span;return true
   }
   const early=hz>cap+2?Math.min(1000/hz*.48,span*.36):.7;
   if(time<dueAt-early)return false;
   // Re-lock near an integer divider (e.g. 119.88/60). Avoid a
   // periodic missed vsync from 0.1 ms clock quantisation or drift.
   if(hz&&hz%cap===0&&Math.abs(time-dueAt)<.7)dueAt=time+span;
   else dueAt+=Math.max(1,Math.floor((time+early-dueAt)/span)+1)*span;
   return true
  },
  account(ms){
   state.work=state.work?state.work*.94+ms*.06:ms;
   state.frames++
  },
  feedback(now,uneven,steady,atFloor){
   const elapsed=lastSample?Math.min(700,now-lastSample):0;lastSample=now;
   if(uneven)state.pressure=Math.min(3,state.pressure+1);
   else if(steady)state.pressure=Math.max(0,state.pressure-.25);
   // Only use the temporary 60 cap after distance, effects and resolution
   // have all been reduced. Re-probe periodically; never change storage.
   overloaded=state.fast&&uneven&&atFloor?overloaded+elapsed:0;
   if(overloaded>=3000){retryAt=now+20000;overloaded=0}
  }
 };
 return state
}
const frameRate=createFrameRate();

// Timing queries are opt-in diagnostics. Never wait for the GPU or queue an
// unbounded series on devices where results are delayed or unavailable.
function gpuSampler(){
 if(typeof location==='undefined'||!new URLSearchParams(location.search).has('frameStats'))return;
 const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 if(!ext)return;
 let pending=false,active=false;
 const query=gl.createQuery();
 if(!query)return;
 return {
  begin(){
   if(pending){
    if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return;
    if(!gl.getParameter(ext.GPU_DISJOINT_EXT))frameRate.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
    pending=false
   }
   if(frameRate.frames%16||gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return;
   gl.beginQuery(ext.TIME_ELAPSED_EXT,query);active=true
  },
  end(){
   if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);pending=true;active=false}
  }
 }
}
const gpuProbe=gpuSampler();
