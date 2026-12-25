// Standalone ES module Worker. The game has no database credentials.
const game='https://guanghua-enduro.fairaura1.chatgpt.site';
const tracks=[[34,4843],[19,3783],[17,3741],[13,2796]];
const bikeCount=19,collectionSlots=bikeCount*tracks.length*4;
const lifetime=86400000;
const requests=new Map();
function limit(request,now){
 const ip=request.headers.get('cf-connecting-ip');
 if(!ip)return;
 const window=Math.floor(now/60000);
 const bucket=requests.get(ip);
 if(!bucket||bucket.window!==window){
  if(requests.size>=2048)requests.clear();
  requests.set(ip,{window,count:1})
 }else if(++bucket.count>90)fail('busy',429)
}
function fail(error,status=400){throw new Response(JSON.stringify({error}),{status})}
function integer(n,lo,hi){return Number.isInteger(n)&&n>=lo&&n<=hi}
function division({route,weather,rain}){
 if(!integer(route,0,tracks.length-1)||!integer(weather,0,3)||!integer(rain,0,100)||rain%5||
  (weather===1?rain<10:weather!==3&&rain!==0))fail('division');
 return [route,weather,rain].join('/')
}
function nameOf(raw){
 const name=typeof raw==='string'?raw.normalize('NFKC').trim().replace(/ +/g,' '):'';
 if(!/^[\p{L}\p{N}_. -]{1,14}$/u.test(name)||!/[\p{L}\p{N}]/u.test(name))fail('nickname');
 return name
}
async function digest(code){
 if(typeof code!=='string'||!/^[a-f0-9]{32}$/.test(code))fail('code');
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
}
async function board(db,url){
 const q=url.searchParams;
 const group=division(Object.fromEntries(['route','weather','rain'].map(k=>[k,q.get(k)?Number(q.get(k)):null])));
 const lookup=q.get('name')?nameOf(q.get('name')).toLowerCase():'';
 const {results}=await db.prepare(`WITH ranked AS (
  SELECT ROW_NUMBER() OVER (ORDER BY score,finished,player) AS place,
   nickname AS name, bike, score AS time,
   date(finished/1000,'unixepoch','+8 hours') AS date, lookup=? AS focus
   FROM best JOIN players ON best.player=players.id WHERE division=?
 ), target AS (SELECT place AS anchor FROM ranked WHERE focus=1)
 SELECT * FROM ranked WHERE place<=10 OR ABS(place-(SELECT anchor FROM target))<=1 ORDER BY place`).bind(lookup,group).all();
 return {rows:results}
}
// 私人收藏不參與公開排名。每個裝置只回報自己累積的次數，重試不重複加總。
function checkSlot(slot){
 if(!integer(slot,0,collectionSlots-1))fail('slot')
}
function validDate(n){return integer(n,1,8640000000000000)}
async function collection(db,player,b){
 const {device,entries}=b;
 if(!/^[0-9a-f]{32}$/.test(device)||typeof device!=='string'||!Array.isArray(entries)||entries.length>collectionSlots)fail('library');
 const seen=new Set();
 for(const row of entries){
  if(!Array.isArray(row)||row.length!==3)fail('library');
  const [slot,first,here]=row;
  checkSlot(slot);
  if(seen.has(slot)||!validDate(first)||!integer(here,0,100000000))fail('library');
  seen.add(slot)
 }
 const [_,rows]=await db.batch([
  db.prepare(`INSERT INTO completions(player,device,slot,earned,rides)
    SELECT ?,?,json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]')
    FROM json_each(?) WHERE 1
    ON CONFLICT(player,device,slot) DO UPDATE SET earned=min(earned,excluded.earned),rides=max(rides,excluded.rides)
    WHERE earned>excluded.earned OR rides<excluded.rides`).bind(player,device,JSON.stringify(entries)),
  db.prepare(`SELECT c.slot, min(c.earned) AS first,sum(c.rides) AS total,
    sum(CASE WHEN c.device=? THEN c.rides ELSE 0 END) AS own, j.summary
    FROM completions c LEFT JOIN journeys j ON j.player=c.player AND j.slot=c.slot
    WHERE c.player=? GROUP BY c.slot`).bind(device,player)
 ]);
 return {entries:rows.results.map(({slot,first,total,own,summary})=>({slot,first,total,own,best:summary?JSON.parse(summary):null}))}
}
async function journey(db,player,b,upload){
 const {slot,best,path}=b;
 checkSlot(slot);
 if(!upload){
  const row=await db.prepare('SELECT summary,trace FROM journeys WHERE player=? AND slot=?').bind(player,slot).first();
  if(!row)fail('missing',404);
  return {best:JSON.parse(row.summary),path:row.trace}
 }
 if(!best||typeof best!=='object')fail('ride');
 const {time,date,metres,peak,falls,rescues,rain,splits}=best;
 const route=(slot>>2)&3,weather=slot&3;
 division({route,weather,rain});
 if(!integer(time,1,4294967295)||!validDate(date)||!Number.isFinite(metres)||metres<0||metres>1e8||
    !Number.isFinite(peak)||peak<0||peak>1200||!integer(falls,0,1e6)||!integer(rescues,0,1e6)||
    !Array.isArray(splits)||splits.length!==tracks[route][0]||splits.at(-1)!==time||
    !splits.every((n,i)=>integer(n,0,time)&&(!i||n>=splits[i-1])))fail('ride');
 if(typeof path!=='string'||path.length>1750000)fail('path');
 let data;
 try{data=atob(path)}catch{fail('path')}
 if(!data.length||data.length%20||!(data.charCodeAt(10)&16))fail('path');
 let prev=0;
 for(let i=4;i<data.length;i+=20){
  const t=data.charCodeAt(i)+256*data.charCodeAt(i+1)+65536*data.charCodeAt(i+2)+16777216*data.charCodeAt(i+3);
  if(t<prev||t>time)fail('path');
  prev=t
 }
 if(prev!==time)fail('path');
 const summary=JSON.stringify({time,date,metres,peak,falls,rescues,rain,splits,rev:crypto.randomUUID()});
 // 單一更新配對路徑與時間。相同百分秒採先收到的紀錄。
 const [,row]=await db.batch([
  db.prepare(`INSERT INTO journeys(player,slot,score,summary,trace)
    SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM completions WHERE player=? AND slot=?)
    ON CONFLICT(player,slot) DO UPDATE SET score=excluded.score,summary=excluded.summary,trace=excluded.trace
    WHERE excluded.score<journeys.score`).bind(player,slot,time,summary,path,player,slot),
  db.prepare('SELECT summary FROM journeys WHERE player=? AND slot=?').bind(player,slot)
 ]);
 if(!row.results[0])fail('missing',409);
 return {best:JSON.parse(row.results[0].summary),accepted:summary===row.results[0].summary}
}
async function readBody(request,max){
 if(Number(request.headers.get('content-length'))>max||!request.body)fail('body');
 const reader=request.body.getReader(),decoder=new TextDecoder();
 let len=0,s='';
 for(;;){
  const {value,done}=await reader.read();
  if(done)break;
  if((len+=value.length)>max){await reader.cancel();fail('body')}
  s+=decoder.decode(value,{stream:true})
 }
 let body;
 try{body=JSON.parse(s+decoder.decode())}catch{fail('body')}
 if(!body||typeof body!=='object'||Array.isArray(body))fail('body');
 return body
}
async function handle(request,db,url){
 const path=url.pathname,now=Date.now();
 if(request.method==='GET'&&path==='/v1/board')return board(db,url);
 if(request.method!=='POST'||!['/v1/player','/v1/restore','/v1/start','/v1/cancel','/v1/finish','/v1/collection','/v1/journey','/v1/record'].includes(path))fail('endpoint',404);
 limit(request,now);
 const b=await readBody(request,path==='/v1/record'?1800000:path==='/v1/collection'?24576:4096);
 const sql=(query,...args)=>db.prepare(query).bind(...args);
 if(path==='/v1/start'){
  if(!integer(b.bike,0,bikeCount-1))fail('bike');
  const ticket=crypto.randomUUID();
  await db.batch([sql('DELETE FROM runs WHERE started<?',now-lifetime),
   sql('INSERT INTO runs(ticket,division,bike,started) VALUES(?,?,?,?)',ticket,division(b),b.bike,now)]);
  return {ticket}
 }
 if(path==='/v1/cancel'){
  if(typeof b.ticket!=='string')fail('ticket');
  await sql('DELETE FROM runs WHERE ticket=? AND player IS NULL',b.ticket).run();
  return {ok:true}
 }
 const hash=await digest(b.code);
 if(path==='/v1/player'){
  const name=nameOf(b.name),key=name.toLowerCase();
  // One statement covers simultaneous claims. A conflict cannot transfer an identity.
  await sql(`INSERT OR IGNORE INTO players(digest,nickname,lookup) VALUES(?,?,?)
   ON CONFLICT(digest) DO UPDATE SET nickname=excluded.nickname,lookup=excluded.lookup
   WHERE NOT EXISTS(SELECT 1 FROM players WHERE lookup=? AND digest<>?)`,hash,name,key,key,hash).run();
  const claimed=await sql('SELECT id,nickname FROM players WHERE digest=?',hash).first();
  if(claimed?.nickname!==name)fail('taken',409);
  return {name,uid:claimed.id}
 }
 const player=await sql('SELECT id,nickname FROM players WHERE digest=?',hash).first();
 if(!player)fail('code',403);
 if(path==='/v1/restore')return {name:player.nickname,uid:player.id};
 if(path==='/v1/collection')return collection(db,player.id,b);
 if(path==='/v1/record'||path==='/v1/journey')return journey(db,player.id,b,path==='/v1/record');
 const {ticket,time,splits,rescues}=b;
 if(typeof ticket!=='string'||ticket.length!==36)fail('ticket');
 const run=await sql('SELECT * FROM runs WHERE ticket=? AND started>=?',ticket,now-lifetime).first();
 if(!run)fail('ticket');
 const [gates,length]=tracks[Number(run.division.split('/')[0])];
 if(b.assisted!==false||!integer(rescues,0,12000)||!integer(time,Math.floor(length*100/45),Math.floor((now-run.started)/10)+500)||
    time<rescues*700||!Array.isArray(splits)||splits.length!==gates||splits.at(-1)!==time||
    !splits.every((v,i)=>integer(v,1,time)&&(!i||v>splits[i-1])))fail('ride');
 // Atomically consume a ticket. Only an identical retry can reuse it, even after a lost response.
 const [,claim,pb]=await db.batch([
  sql('UPDATE runs SET player=?,score=?,finished=? WHERE ticket=? AND player IS NULL',player.id,time,now,ticket),
  sql(`INSERT INTO best(division,player,bike,score,finished)
   SELECT division,player,bike,score,finished FROM runs WHERE ticket=? AND player=? AND score=?
   ON CONFLICT(division,player) DO UPDATE SET score=excluded.score,bike=excluded.bike,finished=excluded.finished
   WHERE excluded.score<best.score`,ticket,player.id,time),
  sql('SELECT player,score FROM runs WHERE ticket=?',ticket)
 ]);
 if(pb.results[0]?.player!==player.id||pb.results[0]?.score!==time)fail('ticket',409);
 return {name:player.nickname,improved:!!claim.meta.changes}
}
export default {
 async fetch(request,env){
  const origin=request.headers.get('origin'),url=new URL(request.url);
  const headers={'Access-Control-Allow-Origin':game,'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
   'Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Vary':'Origin','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(url.pathname==='/'&&request.method==='GET')return Response.redirect(game+'/',302);
  try{
   if(request.method==='POST'&&origin!==game)fail('origin',403);
   return new Response(JSON.stringify(await handle(request,env.DB,url)),{headers})
  }catch(e){
   if(e instanceof Response)return new Response(e.body,{status:e.status,headers});
   return new Response('{"error":"offline"}',{status:503,headers})
  }
 }
};
