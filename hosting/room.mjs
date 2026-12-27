// A single D1 room across Worker isolates. Public IDs and private seat tickets are distinct.
const bounds=[1500,1500,3.15,110,2,1,1,1,1,1,20000,1,1.6];
// An optional signed ignition sequence follows the original 13 fields. Positive = cold.
function legalPose(v){
 return Array.isArray(v)&&(v.length===13||v.length===14&&Number.isInteger(v[13])&&Math.abs(v[13])<=65535)&&
  bounds.every((limit,i)=>Number.isFinite(v[i])&&Math.abs(v[i])<=limit)&&
  [6,9,10,11,12].every(i=>v[i]>=0)
}
const validRoomName=name=>typeof name==='string'&&/^[\p{L}\p{N} ._-]{1,14}$/u.test(name)&&/[\p{L}\p{N}]/u.test(name);
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const invalid=(status=400)=>reply({error:'room'},status);
// Keep existing reservations and the original seat constraint during a rolling update.
const roomLimit=50,firstBank=24;
const slots=(start,end)=>Array.from({length:end-start},(_,i)=>'('+(i+start)+')').join(',');
const primarySlots=slots(0,firstBank),extraSlots=slots(firstBank,roomLimit);
const activity=new Map();
function allow(req,now,joining){
 const ip=req.headers.get('cf-connecting-ip');
 if(!ip)return true;
 if(activity.size>=3072)activity.clear();
 let a=activity.get(ip);
 if(!a||now-a.start>10000){
  a={start:now,total:0,joins:0};activity.set(ip,a)
 }
 return ++a.total<=roomLimit*75&&(!joining||++a.joins<=roomLimit+8)
}
async function room(req,db){
 const now=Date.now();
 const sql=(text,...args)=>db.prepare(text).bind(...args);
 const list=()=>sql('SELECT seat,rider,name,bike,pose,horn,expires,kit FROM beta_room WHERE expires>? UNION ALL '+
  'SELECT seat,rider,name,bike,pose,horn,expires,kit FROM beta_room_extra WHERE expires>? ORDER BY seat',now,now);
 function summary(rows,auth=false,known){
  const active=rows.filter(r=>r.pose!==null);
  const data={players:active.map(r=>[r.rider,r.name,r.bike]),full:rows.length>=roomLimit,limit:roomLimit};
  if(auth){
   // The lease is renewed only by a pose write. Repeated reads keep the original sample time.
   // Only changed rosters carry outfits. A seat keeps the same kit until it leaves.
   let tag=0;
   for(const r of active)tag=(Math.imul(tag,31)+r.rider)>>>0;
   data.looks=tag;
   if(known!==tag)data.kits=active.map(r=>r.kit);
   data.time=now;
   data.poses=active.map(r=>{
    const pose=JSON.parse(r.pose);
    pose.splice(13,0,r.expires-18000);
    return [r.rider,...pose]
   });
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
  if(m.kit!==undefined&&(typeof m.kit!=='string'||!/^1(?:[0-7][0-9a-z]){9}$/.test(m.kit)))return invalid();
  if(!validRoomName(m.name)||
     !Number.isInteger(m.bike)||m.bike<0||m.bike>=19)return invalid();
  const ticket=crypto.randomUUID(),id=crypto.getRandomValues(new Uint32Array(1))[0]+1;
  // Both inserts run in one transaction. The second only runs if the first bank is full.
  const reserve=(table,seats,extended=false)=>sql('WITH slots(n) AS (VALUES '+seats+
   ') INSERT INTO '+table+'(seat,session,rider,name,bike,expires,kit) SELECT n,?,?,?,?,?,? FROM slots '+
   'WHERE n NOT IN (SELECT seat FROM '+table+') '+
   (extended?'AND NOT EXISTS (SELECT 1 FROM beta_room WHERE session=?) ':'')+'ORDER BY n LIMIT 1 RETURNING seat',
   ticket,id,m.name.trim(),m.bike,now+180000,m.kit??null,...(extended?[ticket]:[]));
  const [,,first,extra]=await db.batch([
   sql('DELETE FROM beta_room WHERE expires<=?',now),
   sql('DELETE FROM beta_room_extra WHERE expires<=?',now),
   reserve('beta_room',primarySlots),
   reserve('beta_room_extra',extraSlots,true)
  ]);
  const result=first.results?.length?first:extra;
  if(!result.results?.length)return reply({type:'full'});
  return reply({type:'accepted',seat:result.results[0].seat,id,ticket:result===extra?'x'+ticket:ticket})
 }
 if(typeof m.ticket!=='string')return invalid(403);
 const expanded=m.ticket.startsWith('x'),table=expanded?'beta_room_extra':'beta_room';
 const ticket=expanded?m.ticket.slice(1):m.ticket;
 if(ticket.length!==36)return invalid(403);
 if(m.type==='leave'){
  await sql('DELETE FROM '+table+' WHERE session=?',ticket).run();
  return reply({left:true})
 }
 if(m.type==='chat'){
  // Poll separately while the panel is open. Identity comes from the current seat, never the message.
  const text=typeof m.text==='string'?m.text.trim():'';
  if(m.text!==undefined&&(!text||[...text].length>80||/[\p{Cc}\p{Cf}]/u.test(text)))return invalid();
  const active=' FROM '+table+' WHERE session=? AND expires>? AND pose IS NOT NULL';
  const queries=[sql('SELECT rider'+active,ticket,now)];
  if(text)queries.push(
   sql('INSERT INTO beta_room_chat(rider,name,sent,body) SELECT rider,name,?,?'+active+
    ' AND NOT EXISTS (SELECT 1 FROM beta_room_chat AS msg WHERE msg.rider='+table+'.rider AND msg.sent>?) RETURNING id',now,text,ticket,now,now-1800),
   sql('DELETE FROM beta_room_chat WHERE sent<=? OR id NOT IN (SELECT id FROM beta_room_chat ORDER BY id DESC LIMIT 20)',now-300000)
  );
  queries.push(sql('SELECT id,name,sent,body FROM beta_room_chat WHERE sent>? AND EXISTS (SELECT 1'+active+') ORDER BY id',now-300000,ticket,now));
  const results=await db.batch(queries);
  if(!results[0].results.length)return invalid(409);
  return reply({type:'chat',posted:!!text,lines:results.at(-1).results,limited:!!text&&!results[1].results.length})
 }
 if(m.ear!==undefined&&(!Array.isArray(m.ear)||m.ear.length!==2||!m.ear.every(v=>Number.isFinite(v)&&Math.abs(v)<=2500)))return invalid();
 if(m.type!=='sync'||!legalPose(m.pose)||m.name!==undefined&&!validRoomName(m.name))return invalid();
 const [write,view]=await db.batch([
  sql('UPDATE '+table+' SET pose=?,expires=?,name=coalesce(?,name),horn=CASE WHEN ?=1 AND horn<? THEN ? ELSE horn END WHERE session=? AND expires>? RETURNING rider,horn',
    JSON.stringify(m.pose),now+18000,m.name?.trim()??null,m.horn===true?1:0,now-2000,now,ticket,now),
  list()
 ]);
 const own=write.results[0];
 if(!own)return invalid(409);
 // A flying listener keeps the parked bike's position. Never store the camera.
 const [x,z]=m.ear||m.pose;
 for(const r of view.results)if(r.pose&&r.horn>now-1200){
  const a=JSON.parse(r.pose);
  if(r.rider===own.rider||Math.hypot(x-a[0],z-a[1])>=32)r.horn=0
 }
 return summary(view.results,true,m.looks)
}
