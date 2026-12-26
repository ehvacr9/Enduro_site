import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {releaseHosts} from './release.mjs';

// Exercise the same room code the Sites build embeds. Never contact a live room.
const src=readFileSync(new URL('./room.mjs',import.meta.url),'utf8');
const {room}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {room};').toString('base64'));
function createRoom(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./drizzle/0000_room.sql',import.meta.url),'utf8'));
 const DB={
  prepare(text){
   const q=db.prepare(text);
   return {bind(...args){
    return {
     first:()=>q.get(...args),all:()=>({results:q.all(...args)}),
     run:()=>q.columns().length?{results:q.all(...args)}:{meta:q.run(...args)}
    }
   }}
  },
  batch(stmts){
   db.exec('BEGIN');
   try{const result=stmts.map(q=>q.run());db.exec('COMMIT');return result}
   catch(error){db.exec('ROLLBACK');throw error}
  }
 };
 return {db,DB}
}
const home=releaseHosts.beta;
const {db,DB}=createRoom();
const get=(path,opts)=>room(new Request(home+path,opts),DB);
const post=(body,origin=home)=>get('/v1/room',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify(body)});
const join={type:'join',name:'測試甲',bike:1};
assert.equal((await post(join,'https://wrong.invalid')).status,403);
assert.equal((await post({...join,name:'<svg>'})).status,400);
const seats=[];
for(let i=0;i<24;i++){
 const result=await post({...join,bike:i%19});
 assert.equal(result.status,200);const row=await result.json();
 assert.equal(row.seat,i);seats.push(row.ticket)
}
assert.equal((await (await post(join)).json()).type,'full');
const lobby=async()=>await (await get('/v1/room')).json();
assert.equal((await lobby()).players.length,0);
const pose=[3,-12,.2,5,0,.1,0,1,0,0,3600,.7,0];
for(const [i,ticket] of seats.entries()){
 const state=await (await post({type:'sync',ticket,pose:[pose[0]+i,...pose.slice(1)],horn:i===0})).json();
 assert.equal(state.poses.length,i+1);
 if(i===1)assert.equal(state.horns.length,1);
 assert.ok(!JSON.stringify(state).includes(ticket))
}
assert.equal((await lobby()).players.length,24);
assert.ok(!(await lobby()).poses);
await post({type:'leave',ticket:seats[0]});
assert.equal((await lobby()).players.length,23);
assert.equal((await post({type:'sync',ticket:seats[0],pose})).status,409);
db.exec('UPDATE beta_room SET expires=0');
assert.equal((await lobby()).players.length,0);
assert.equal((await (await post(join)).json()).seat,0);
db.close();
console.log('Verified 24 seats, presence, poses, horn, expiry and leave');
