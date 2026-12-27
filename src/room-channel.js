// Maps the existing room events to same-origin Worker requests. Only the latest pose is queued.
class SiteChannel {
 constructor(){
  this.readyState=0;this.roster=null;this.lastHorn=new Map();this.errors=0;
  this.schedule(0)
 }
 schedule(wait){
  clearTimeout(this.timer);
  if(this.readyState<2)this.timer=setTimeout(()=>this.next(),wait)
 }
 emit(event){
  if(this.readyState!==1)return;
  if(this.onpacket)this.onpacket(event);
  else this.onmessage?.({data:JSON.stringify(event)})
 }
 async chat(text){
  if(!this.ticket)return;
  try{
   const result=await fetch('/v1/room',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'chat',ticket:this.ticket,text}),signal:AbortSignal.timeout(4500)});
   if(!result.ok)throw Error();
   this.emit(await result.json())
  }catch{this.emit({type:'chat',posted:text!==undefined,error:true})}
 }
 send(raw){
  const data=Array.isArray(raw)?raw:JSON.parse(raw);
  if(Array.isArray(data)){
   this.pose=data;
   if(!this.sent)this.schedule(0)
  }else if(data.type==='join'){
   this.join=data;this.schedule(0)
  }else if(data.type==='rename'){
   this.rename=data.name;this.schedule(0)
  }else if(data.type==='chat')return this.chat(data.text);
  else if(data.type==='horn'){
   this.horn=true;this.schedule(0)
  }
 }
 async next(){
  if(this.busy||this.readyState>1)return;
  this.busy=true;
  const start=performance.now();
  const joining=this.join;
  const syncing=!joining&&this.ticket&&this.pose;
  if(syncing){this.sent=true;this.samplePose?.()}
  let wait=1800;
  const request=joining||(syncing?{type:'sync',pose:this.pose,ear:this.ear||undefined,looks:this.looks,ticket:this.ticket,name:this.rename,horn:!!this.horn}:null);
  this.horn=false;
  try{
   const result=await fetch('/v1/room',{method:request?'POST':'GET',credentials:'omit',cache:'no-store',redirect:'error',
    ...(request?{headers:{'Content-Type':'application/json'},body:JSON.stringify(request)}:{}),signal:AbortSignal.timeout(5800)});
   if(!result.ok)throw Error(String(result.status));
   const payload=await result.json();
   if(this.readyState>1){
    if(payload.ticket)this.release(payload.ticket);
    return
   }
   this.errors=0;this.readyState=1;
   if(joining){
    this.join=null;
    this.ticket=payload.ticket;
    this.emit({type:payload.type,id:payload.id,seat:payload.seat});
    if(this.ticket)wait=0
   }else{
    // 快照內的座位表通常不變，直接比對公開欄位，不建立整份 JSON 字串。
    const {players,full,limit}=payload,old=this.roster;
    if(syncing){
     if(payload.kits)this.looks=payload.looks;
     for(let i=0;i<players.length;i++){
      const row=players[i],prev=old?.players[i];
      row[3]=payload.kits?payload.kits[i]:prev?.[0]===row[0]?prev[3]:null;
      if(!payload.kits&&prev?.[0]!==row[0])this.looks=undefined
     }
    }
    if(!old||old.full!==full||old.limit!==limit||old.players.length!==players.length||
     players.some((row,i)=>row[0]!==old.players[i][0]||row[1]!==old.players[i][1]||row[2]!==old.players[i][2]||row[3]!==old.players[i][3])){
     this.roster={type:'room',players,limit,full};this.emit(this.roster)
    }
    if(syncing){
     if(this.rename===request.name)this.rename=undefined;
     this.emit({type:'frame',time:payload.time,poses:payload.poses});
     const horns=new Map(payload.horns);
     for(const [id,stamp] of horns)if(this.lastHorn.get(id)!==stamp&&payload.time-stamp<850)this.emit({type:'horn',id});
     this.lastHorn=horns;
     wait=document.hidden?2500:payload.players.length<2?800:155
    }
   }
  }catch(error){
   if(this.readyState>1)return;
   if(joining||error.message==='409'||++this.errors>1){this.close();this.onclose?.();return}
   wait=500
  }finally{
   this.busy=false;
   if(this.readyState<2&&(!this.ticket||this.pose)){
    if(this.join||this.horn||this.rename)wait=0;
    this.schedule(Math.max(12,wait-(performance.now()-start)))
   }
  }
 }
 release(ticket){
  fetch('/v1/room',{method:'POST',credentials:'omit',redirect:'error',keepalive:true,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'leave',ticket})}).catch(()=>{})
 }
 close(){
  if(this.readyState>1)return;
  this.readyState=3;
  clearTimeout(this.timer);
  if(this.ticket)this.release(this.ticket)
 }
}
