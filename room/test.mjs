import assert from 'node:assert/strict';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {createRoom} from './server.mjs';

const room=createRoom();
room.server.listen(0,'127.0.0.1');
await once(room.server,'listening');
const origin='http://127.0.0.1:'+room.server.address().port;
const url=origin.replace('http:','ws:')+'/v1/room';
const pose=[-3,8,.2,16,0,-.2,1,0,0,0,4000,.5,0];
function until(ws,check){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('timeout '+check)),3500);
  function message(data){
   const value=JSON.parse(data);
   if(!check(value))return;
   clearTimeout(timer);ws.off('message',message);resolve(value)
  }
  ws.on('message',message)
 })
}
async function connect(){
 const ws=new WebSocket(url,{origin});
 const info=await until(ws,m=>m.type==='room');
 return {ws,info}
}
async function join(ws,bike,kit){
 ws.send(JSON.stringify({type:'join',name:'越野車友',bike,kit,code:'never broadcast'}));
 return until(ws,m=>m.type==='accepted'||m.type==='full')
}
try{
 assert.equal((await fetch(origin+'/.git/config')).status,404);
 const foreign=new WebSocket(url,{origin:'https://invalid.example'});
 const [,res]=await once(foreign,'unexpected-response');
 assert.equal(res.statusCode,403);res.destroy();
 const {ws:watch,info}=await connect();
 assert.equal(info.players.length,0);assert.equal(info.limit,50);
 const {ws:a}=await connect();
 const kit='1'+'10'.repeat(9);
 const first=await join(a,8,kit);
 const {ws:b,info:reserved}=await connect();
 assert.equal(reserved.players.length,0);
 const second=await join(b,18);
 assert.notEqual(first.seat,second.seat);
 a.send(JSON.stringify(pose));b.send(JSON.stringify(pose));
 const roster=await until(watch,m=>m.players?.length===2);
 assert.deepEqual(roster.players,[[first.id,'越野車友',8,kit],[second.id,'越野車友',18]]);
 a.send(JSON.stringify({type:'rename',name:'林道車友'}));
 await until(watch,m=>m.players?.some(([id,name])=>id===first.id&&name==='林道車友'));
 pose[0]=112;b.send(JSON.stringify([...pose,5]));
 await until(a,m=>m.poses?.some(v=>v[0]===second.id&&v[1]===112&&v[15]===5));
  b.send(JSON.stringify({type:'listen',ear:[-3,8]}));
  const ping=once(b,'pong');b.ping();await ping;
 const signals=[];
 b.on('message',data=>{
  const msg=JSON.parse(data);
  if(msg.type==='horn')signals.push(msg.id)
 });
 a.send(JSON.stringify({type:'horn',id:second.id}));
 a.send(JSON.stringify({type:'horn'}));
 await until(b,m=>m.type==='horn');
 await until(b,m=>m.type==='frame');
 assert.deepEqual(signals,[first.id],'sender id is server-owned, repeats are rate limited');
 const departed=until(watch,m=>m.players?.length===1);
 b.send(JSON.stringify([9000,...pose.slice(1)]));
 assert.equal((await once(b,'close'))[0],1008);
 await departed;
 const {ws:bad}=await connect();
 bad.send(JSON.stringify({type:'join',name:'<svg>',bike:1}));
 assert.equal((await once(bad,'close'))[0],1008);
 const ids=new Set([first.seat]);
 for(let i=1;i<info.limit;i++){
  const {ws}=await connect(),reply=await join(ws,i%19);
  ids.add(reply.seat);
  ws.send(JSON.stringify(pose))
 }
 assert.equal(ids.size,info.limit);
 const {ws:extra,info:full}=await connect();
 assert.equal(full.full,true);
 assert.equal((await join(extra,1)).type,'full');
 a.close();
 await until(extra,m=>m.full===false);
 assert.equal((await join(extra,1)).seat,first.seat);
 console.log('PASS: real sockets, origins, roster, poses, horn rate limit, validation, capacity and slot reuse')
}finally{await room.close()}
