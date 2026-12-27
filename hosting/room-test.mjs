import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {room,createRoom} from './room-fixture.mjs';
import {readFileSync} from 'node:fs';
import {releaseHosts} from './release.mjs';

const home=releaseHosts.beta;
const {db,DB}=createRoom();
const get=(path,opts)=>room(new Request(home+path,opts),DB);
const post=(body,origin=home)=>get('/v1/room',{method:'POST',headers:{'Content-Type':'application/json','cf-connecting-ip':'192.0.2.1',origin},body:JSON.stringify(body)});
const join={type:'join',name:'測試甲',bike:1};
assert.equal((await post(join,'https://wrong.invalid')).status,403);
assert.equal((await post({...join,name:'<svg>'})).status,400);
const outfit='1'+'70'.repeat(9);
assert.equal((await post({...join,kit:'bad-format'})).status,400);
const seats=[];
for(let i=0;i<50;i++){
 const result=await post({...join,bike:i%19,kit:i===0||i===49?outfit:undefined});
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
 assert.equal(state.kits[i],i===0||i===49?outfit:null);
 if(i===49){
  const cached=await (await post({type:'sync',ticket,pose,looks:state.looks})).json();
  assert.equal(cached.kits,undefined);assert.equal(cached.looks,state.looks)
 }
 assert.equal(state.poses[i][14],state.time);
 if(i===1)assert.equal(state.horns.length,1);
 assert.ok(!JSON.stringify(state).includes(ticket))
}
assert.equal((await lobby()).players.length,50);
assert.ok(!(await lobby()).poses);
const parked={type:'sync',ticket:seats[49],pose:[99,...pose.slice(1),-7]};
assert.equal((await post({...parked,ear:[0]})).status,400);
assert.equal((await post({...parked,pose:[...pose,1.2]})).status,400);
assert.equal((await (await post(parked)).json()).horns.length,0);
const flying=await (await post({...parked,ear:[3,-12]})).json();
assert.equal(flying.horns.length,1);
assert.deepEqual(flying.poses.at(-1).slice(14),[flying.time,-7]);
assert.equal(flying.poses.at(-1)[1],99);
for(const i of [0,49]){
 const update={type:'sync',ticket:seats[i],pose};
 assert.equal((await post({...update,name:'***'})).status,400);
 const changed=await (await post({...update,name:'車友'+i})).json();
 assert.equal(changed.players[i][1],'車友'+i);
 assert.equal((await (await post(update)).json()).players[i][1],'車友'+i)
}
const chat=async(i,text)=>await (await post({type:'chat',ticket:seats[i],text,name:'偽造名稱'})).json();
assert.equal((await chat(49,'等等我')).lines[0].name,'車友49');
assert.equal((await chat(49,'重送')).limited,true);
assert.deepEqual((await chat(0)).lines.map(l=>l.body),['等等我']);
assert.equal((await post({type:'chat',ticket:seats[0],text:'a'.repeat(81)})).status,400);
assert.equal((await lobby()).lines,undefined);
db.exec('UPDATE beta_room_chat SET sent=0');
assert.equal((await chat(0)).lines.length,0);
await post({type:'leave',ticket:seats[0]});
assert.equal((await post({type:'chat',ticket:seats[0]})).status,409);
assert.equal((await lobby()).players.length,49);
assert.equal((await post({type:'sync',ticket:seats[0],pose})).status,409);
assert.equal((await lobby()).limit,50);
assert.equal((await (await post(join)).json()).seat,0);
await post({type:'leave',ticket:seats[49]});
// Drive the actual HTTPS client over a local D1 fixture, including the last extra seat.
const channelCode=readFileSync(new URL('../src/room-channel.js',import.meta.url),'utf8');
let release;
const channel=runInNewContext(channelCode+'\nnew SiteChannel()',{
 document:{hidden:false},AbortSignal,performance,setTimeout(){},clearTimeout(){},
 fetch(path,opts){
  const result=get(path,{...opts,headers:{...opts.headers,origin:home}});
  if(opts.keepalive)release=result;
  return result
 }
});
const events=[];
channel.onmessage=e=>events.push(JSON.parse(e.data));
await channel.next();
assert.equal(events[0].limit,50);
channel.send(JSON.stringify(join));await channel.next();
assert.equal(events.at(-1).seat,49);
channel.send(JSON.stringify(pose));await channel.next();
assert.equal(events.at(-1).type,'frame');
channel.send(JSON.stringify({type:'rename',name:'林道五十'}));await channel.next();
assert.equal((await lobby()).players.at(-1)[1],'林道五十');
await channel.send(JSON.stringify({type:'chat',text:'集合！'}));
assert.equal(events.at(-1).lines[0].name,'林道五十');
channel.close();await release;
assert.equal((await lobby()).full,false);
assert.equal((await post({type:'sync',ticket:seats[49],pose})).status,409);
db.exec('UPDATE beta_room SET expires=0; UPDATE beta_room_extra SET expires=0');
assert.equal((await lobby()).players.length,0);
assert.equal((await (await post(join)).json()).seat,0);
db.close();
console.log('Verified 50 seats, presence, poses, horn, expiry and leave');
