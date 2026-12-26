// A single D1 room across Worker isolates. Public IDs and private seat tickets are distinct.
const bounds=[1500,1500,3.15,110,2,1,1,1,1,1,20000,1,1.6];
function legalPose(v){
 return Array.isArray(v)&&v.length===bounds.length&&v.every((n,i)=>Number.isFinite(n)&&Math.abs(n)<=bounds[i])&&
  [6,9,10,11,12].every(i=>v[i]>=0)
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const invalid=(status=400)=>reply({error:'room'},status);
const seats=Array.from({length:24},(_,n)=>'('+n+')').join(',');
const activity=new Map();
function allow(req,now,joining){
 const ip=req.headers.get('cf-connecting-ip');
 if(!ip)return true;
 if(activity.size>=3072)activity.clear();
 let a=activity.get(ip);
 if(!a||now-a.start>10000){
  a={start:now,total:0,joins:0};activity.set(ip,a)
 }
 return ++a.total<=1900&&(!joining||++a.joins<=32)
}
async function room(req,db){
 const now=Date.now();
 const sql=(text,...args)=>db.prepare(text).bind(...args);
 const list=()=>sql('SELECT seat,rider,name,bike,pose,horn FROM beta_room WHERE expires>? ORDER BY seat',now);
 function summary(rows,auth=false){
  const active=rows.filter(r=>r.pose!==null);
  const data={players:active.map(r=>[r.rider,r.name,r.bike]),full:rows.length>=24,limit:24};
  if(auth){
   data.poses=active.map(r=>[r.rider,...JSON.parse(r.pose)]);
   data.horns=active.filter(r=>r.horn>now-1200).map(r=>[r.rider,r.horn])
  }
  return reply(data)
 }
 if(req.method==='GET'){
  if(!allow(req,now,false))return invalid(429);
  return summary((await list().all()).results)
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return invalid(403);
 if(!req.headers.get('content-type')?.startsWith('application/json')||+req.headers.get('content-length')>768)return invalid(400);
 const reader=req.body?.getReader();
 if(!reader)return invalid();
 let raw='',bytes=0;const decoder=new TextDecoder();
 for(;;){
  const {value,done}=await reader.read();if(done)break;
  if((bytes+=value.byteLength)>768){await reader.cancel();return invalid(413)}
  raw+=decoder.decode(value,{stream:true})
 }
 let m;
 try{m=JSON.parse(raw+decoder.decode())}catch{return invalid()}
 if(!m||!allow(req,now,m.type==='join'))return invalid(429);
 if(m.type==='join'){
  if(typeof m.name!=='string'||!/^[\p{L}\p{N} ._-]{1,14}$/u.test(m.name)||!/[\p{L}\p{N}]/u.test(m.name)||
     !Number.isInteger(m.bike)||m.bike<0||m.bike>=19)return invalid();
  const ticket=crypto.randomUUID(),id=crypto.getRandomValues(new Uint32Array(1))[0]+1;
  // Reservation and assignment are one transaction even on simultaneous joins.
  const [,result]=await db.batch([
   sql('DELETE FROM beta_room WHERE expires<=?',now),
   sql('WITH slots(n) AS (VALUES '+seats+') INSERT INTO beta_room(seat,session,rider,name,bike,expires) SELECT n,?,?,?,?,? FROM slots WHERE n NOT IN (SELECT seat FROM beta_room) ORDER BY n LIMIT 1 RETURNING seat',ticket,id,m.name.trim(),m.bike,now+180000)
  ]);
  if(!result.results?.length)return reply({type:'full'});
  return reply({type:'accepted',seat:result.results[0].seat,id,ticket})
 }
 if(typeof m.ticket!=='string'||m.ticket.length!==36)return invalid(403);
 if(m.type==='leave'){
  await sql('DELETE FROM beta_room WHERE session=?',m.ticket).run();
  return reply({left:true})
 }
 if(m.type!=='sync'||!legalPose(m.pose))return invalid();
 const [write,view]=await db.batch([
  sql('UPDATE beta_room SET pose=?,expires=?,horn=CASE WHEN ?=1 AND horn<? THEN ? ELSE horn END WHERE session=? AND expires>? RETURNING rider,horn',
    JSON.stringify(m.pose),now+18000,m.horn===true?1:0,now-2000,now,m.ticket,now),
  list()
 ]);
 const own=write.results[0];
 if(!own)return invalid(409);
 const [x,z]=m.pose;
 for(const r of view.results)if(r.pose&&r.horn>now-1200){
  const a=JSON.parse(r.pose);
  if(r.rider===own.rider||Math.hypot(x-a[0],z-a[1])>=32)r.horn=0
 }
 return summary(view.results,true)
}
