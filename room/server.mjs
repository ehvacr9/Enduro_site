// One process owns the one public room. Only transient game coordinates are kept.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {WebSocketServer,WebSocket} from 'ws';

const limit=50;
const validName=name=>typeof name==='string'&&/^[\p{L}\p{N} ._-]{1,14}$/u.test(name)&&/[\p{L}\p{N}]/u.test(name);
const mime={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp'};
// The local play server must never expose the working directory, source or .git.
async function serve(req,res,game){
 const path=req.url.split('?')[0],file=path==='/'?'index.html':path.slice(1);
 if(game&&req.method==='GET'&&/^(?:index\.html|styles\.css|game\.js|three\.min\.js|previews\/\d+\.webp)$/.test(file)){
  try{
   const body=await readFile(new URL('../dist/'+file,import.meta.url));
   res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-store'});
   return res.end(body)
  }catch{}
 }
 res.writeHead(404);res.end()
}

// x, z, yaw, speed, lean, steering, stand, leg, weight, brake, rpm, throttle, lift.
// Discard additional data and reject impossible values before relaying a pose.
const bounds=[1500,1500,3.15,110,2,1,1,1,1,1,20000,1,1.6];
// An optional signed ignition sequence follows the original 13 fields. Positive = cold.
function validPose(v){
 return Array.isArray(v)&&(v.length===13||v.length===14&&Number.isInteger(v[13])&&Math.abs(v[13])<=65535)&&
  bounds.every((limit,i)=>Number.isFinite(v[i])&&Math.abs(v[i])<=limit)&&
  [6,9,10,11,12].every(i=>v[i]>=0)
}
function send(socket,message){
 if(socket.readyState!==WebSocket.OPEN)return;
 if(socket.bufferedAmount>256*1024)return socket.terminate();
 socket.send(message)
}
export function createRoom({origin,game=false}={}){
 const server=createServer((req,res)=>serve(req,res,game));
 const wss=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false});
 const seats=new Map(),lines=[];
 let messageId=0;
 let serial=0;
 server.on('upgrade',(req,socket,head)=>{
  const local='http://127.0.0.1:'+server.address().port;
  if(req.url!=='/v1/room'||req.headers.origin!==(origin||local)||wss.clients.size>=128){
   socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
 });
 function roster(){
  const players=[];
  for(const c of seats.values())if(c.pose)players.push(c.kit?[c.id,c.name,c.bike,c.kit]:[c.id,c.name,c.bike]);
  return JSON.stringify({type:'room',players,limit,full:seats.size>=limit})
 }
 function announce(){
  const message=roster();
  for(const client of wss.clients)send(client,message)
 }
 wss.on('connection',ws=>{
  const c=ws.session={ws,seat:-1,heartbeat:true,quota:40};
  ws.on('error',()=>ws.terminate());
  ws.on('pong',()=>{c.heartbeat=true});
  ws.on('close',()=>{if(seats.delete(c.seat))announce()});
  ws.on('message',(data,binary)=>{
   if(binary||--c.quota<0)return ws.close(1008,'limit');
   let packet;
   try{packet=JSON.parse(data.toString())}catch{return ws.close(1007)}
   if(c.seat<0){
    if(packet?.type!=='join'||!Number.isInteger(packet.bike)||packet.bike<0||packet.bike>=19||
     !validName(packet.name)||packet.kit!==undefined&&(typeof packet.kit!=='string'||!/^1(?:[0-7][0-9a-z]){9}$/.test(packet.kit)))return ws.close(1008,'profile');
    if(seats.size>=limit)return send(ws,'{"type":"full"}');
    let slot=0;
    while(seats.has(slot))slot++;
    Object.assign(c,{id:++serial,seat:slot,name:packet.name.trim(),bike:packet.bike,kit:packet.kit,started:Date.now()});
    seats.set(slot,c);
    send(ws,JSON.stringify({type:'accepted',id:c.id,seat:slot}));
    if(seats.size===limit)announce();
    return
   }
   if(packet?.type==='rename'&&validName(packet.name)){
    c.name=packet.name.trim();announce();return
   }
   // Transmit only a brief greeting to nearby riders. Never relay arbitrary text.
   if(packet?.type==='chat'&&c.pose){
    const now=Date.now(),body=typeof packet.text==='string'?packet.text.trim():'';
    if(packet.text!==undefined&&(!body||[...body].length>80||/[\p{Cc}\p{Cf}]/u.test(body)))return;
    const limited=!!body&&now-(c.chatted||0)<1800;
    if(body&&!limited){c.chatted=now;lines.push({id:++messageId,name:c.name,body,sent:now})}
    while(lines.length>20||lines[0]?.sent<=now-300000)lines.shift();
    send(ws,JSON.stringify({type:'chat',posted:!!body,lines,limited}));return
   }
   if(packet?.type==='listen'){
    if(packet.ear!==null&&(!Array.isArray(packet.ear)||packet.ear.length!==2||!packet.ear.every(v=>Number.isFinite(v)&&Math.abs(v)<=2500)))return ws.close(1008,'listener');
    c.ear=packet.ear;return
   }
   if(packet?.type==='horn'&&c.pose){
    if(Date.now()-(c.hornAt||0)<2000)return;
    c.hornAt=Date.now();
    const beep=JSON.stringify({type:'horn',id:c.id});
    for(const peer of seats.values()){
     if(peer!==c&&peer.pose&&Math.hypot((peer.ear||peer.pose)[0]-c.pose[0],(peer.ear||peer.pose)[1]-c.pose[1])<32)send(peer.ws,beep)
    }
    return
   }
   if(!validPose(packet))return ws.close(1008,'pose');
   const first=!c.pose;
   c.pose=packet;c.last=Date.now();
   if(first)announce()
  });
  send(ws,roster())
 });
 // Send one bounded snapshot to active riders, never to people browsing the lobby.
 const tick=setInterval(()=>{
  const poses=[];
  for(const c of seats.values())if(c.pose){
    const pose=c.pose.slice();pose.splice(13,0,c.last);poses.push([c.id,...pose])
   }
  if(!poses.length)return;
  const message=JSON.stringify({type:'frame',time:Date.now(),poses});
  for(const c of seats.values())if(c.pose)send(c.ws,message)
 },67);
 const refill=setInterval(()=>{
  for(const ws of wss.clients)ws.session.quota=40
 },1000);
 const heartbeat=setInterval(()=>{
  for(const ws of wss.clients){
   const c=ws.session;
   if(!c.heartbeat||(c.seat>=0&&Date.now()-(c.last||c.started)>(c.pose?35000:180000)))ws.terminate();
   else{c.heartbeat=false;ws.ping()}
  }
 },10000);
 server.once('close',()=>{clearInterval(tick);clearInterval(heartbeat);clearInterval(refill);wss.close()});
 return {server,close(){
  for(const ws of wss.clients)ws.terminate();
  return new Promise(resolve=>server.close(resolve))
 }}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {HOST='127.0.0.1',PORT='8787',GAME_ORIGIN}=process.env;
 if(HOST!=='127.0.0.1'&&!GAME_ORIGIN)throw Error('Set GAME_ORIGIN to the allowed game origin');
 const room=createRoom({origin:GAME_ORIGIN,game:process.argv.includes('--game')});
 room.server.listen(Number(PORT),HOST,()=>console.log('Public room listening on '+HOST+':'+room.server.address().port))
}
