// A marker at the next RAF closes each interval. Use its actual timestamp,
// not navigationStart or Date.now(), to correlate browser threads.
async function traceRides(page,light=false){
 const session=await page.context().newCDPSession(page);
 const names=new Map(),markers=[],events=[];
 session.on('Tracing.dataCollected',({value})=>{
  for(const e of value){
   if(e.name==='thread_name')names.set(e.tid,e.args.name);
   if(e.name.startsWith('rideGap-')&&e.cat.includes('user_timing'))markers.push(e);
   if(e.ph==='X'&&e.dur>=4000)events.push({name:e.name,tid:e.tid,start:e.ts,end:e.ts+e.dur,thread:e.tdur})
  }
 });
 return {
  async start(){
   events.length=markers.length=0;
   const categories=light?'-*,blink.user_timing,v8,disabled-by-default-v8.gc':process.argv.includes('--gpu-events')?
    '-*,blink.user_timing,devtools.timeline,v8,disabled-by-default-v8.gc,gpu,disabled-by-default-gpu.service,disabled-by-default-gpu.decoder,toplevel':
    '-*,blink.user_timing,devtools.timeline,disabled-by-default-devtools.timeline,v8,disabled-by-default-v8.gc,toplevel';
   await session.send('Tracing.start',{categories,options:'record-as-much-as-possible'})
  },
  async stop(){
   const finished=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
   await session.send('Tracing.end');
   const {dataLossOccurred}=await finished;
   const ms=us=>Math.round(us/100)/10;
   const gaps=markers.map(mark=>{
    const [,frame,duration]=mark.name.split('-'),start=mark.ts-Number(duration)*1000;
    // Browser events can nest or start in the preceding frame. Report the
    // intersection separately from the full duration, never add them up.
    const work=[];
    for(const e of events){
     if(e.start>=mark.ts||e.end<=start)continue;
     const overlap=ms(Math.min(e.end,mark.ts)-Math.max(e.start,start));
     if(overlap<4||e.name==='ThreadControllerImpl::RunTask'||e.name==='ThreadPool_RunTask')continue;
     const thread=e.tid===mark.tid?'main':names.get(e.tid);
     if(thread==='GpuVSyncThread'||thread==='CrGpuMain'&&e.name==='RunTask')continue;
     work.push({thread,name:e.name,offset:ms(e.start-start),elapsed:ms(e.end-e.start),overlap,
      threadTime:e.thread==null?null:ms(e.thread)})
    }
    work.sort((a,b)=>b.overlap-a.overlap);
    return {i:Number(frame),gap:Number(duration),tasks:work.slice(0,process.argv.includes('--gpu-events')?24:8)}
   }).sort((a,b)=>b.gap-a.gap);
   console.log('Trace',JSON.stringify({dataLossOccurred,gaps:gaps.filter((g,i)=>i<3||g.gap>100)}))
  }
 }
}
module.exports=traceRides;
