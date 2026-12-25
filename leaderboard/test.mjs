import assert from 'node:assert/strict';
import {createBoard} from './fixture.mjs';
const {db,send}=createBoard();
const group={route:0,weather:0,rain:0,bike:2},alice='a'.repeat(32);
const query='board?route=0&weather=0&rain=0';
async function call(path,body,status=200){
 const response=await send(path,body);
 const data=await response.json();
 assert.equal(response.status,status,path+' '+JSON.stringify(data));return data
}
assert.equal((await send('start',group,'https://untrusted.invalid')).status,403);
const redirect=await send('');
assert.equal(redirect.headers.get('Location'),'https://guanghua-enduro.fairaura1.chatgpt.site/');
assert.equal((await send(query)).headers.get('Access-Control-Allow-Origin'),'https://guanghua-enduro.fairaura1.chatgpt.site');
assert.equal((await send('start',group,'https://ehvacr9.github.io')).status,403);
await call('start',{...group,route:4},400);
for(const bike of [16,17,18]){
 const {ticket}=await call('start',{...group,bike});
 await call('cancel',{ticket})
}
await call('start',{...group,bike:19},400);
await call('start',{...group,rain:10},400);
await call('player',{code:alice,name:'<img>'},400);
await call('player',{code:alice,name:'騎士Ａ'});
await call('player',{code:'b'.repeat(32),name:'騎士a'},409);
assert.equal((await call('restore',{code:alice})).name,'騎士A');
await call('restore',{code:'c'.repeat(32)},403);
async function attempt(code,time,accelerate=true){
 const {ticket}=await call('start',group);
 if(accelerate)db.prepare('UPDATE runs SET started=started-2400000 WHERE ticket=?').run(ticket);
 return {code,time,ticket,splits:Array.from({length:34},(_,i)=>Math.round(time*(i+1)/34)),rescues:0,assisted:false}
}
const run=await attempt(alice,120000);
await call('finish',await attempt(alice,120000,false),400);
await call('finish',{...run,assisted:true},400);
await call('finish',{...run,splits:run.splits.slice(1)},400);
await call('finish',{...run,splits:run.splits.map(()=>run.time)},400);
await call('cancel',{ticket:run.ticket});await call('finish',run,400);
assert.deepEqual((await call(query)).rows,[]);
const good=await attempt(alice,119000);
assert.ok((await call('finish',good)).improved);
assert.ok(!(await call('finish',good)).improved);
await call('finish',{...good,time:119001,splits:[...good.splits.slice(0,-1),119001]},409);
// 新舊成績都依台灣日界顯示。較慢的完騎不得更新原紀錄日期。
const setDate=utc=>db.prepare('UPDATE best SET finished=?').run(Date.parse(utc));
setDate('2026-09-30T15:59:59.999Z');
assert.equal((await call(query)).rows[0].date,'2026-09-30');
setDate('2026-09-30T16:00:00.000Z');
assert.ok(!(await call('finish',await attempt(alice,120000))).improved);
assert.equal((await call(query)).rows[0].date,'2026-10-01');
assert.ok((await call('finish',await attempt(alice,118000))).improved);
for(let i=1;i<=15;i++){
 const code=i.toString(16).padStart(32,'0');
 await call('player',{code,name:'車友'+i});
 await call('finish',await attempt(code,104500+i*1000))
}
await call('player',{code:alice,name:'車友5'},409);
await call('player',{code:alice,name:'光華'});
const {rows}=await call(query+'&name=光華');
assert.equal(rows.length,13);assert.deepEqual(rows.slice(-3).map(r=>r.place),[13,14,15]);
const mine=rows.find(r=>r.focus);
assert.equal(mine.time,118000);
const finished=db.prepare('SELECT finished FROM best WHERE score=118000').get().finished;
assert.equal(mine.date,new Date(finished+8*3600000).toISOString().slice(0,10));
assert.ok(rows.every(r=>/^\d{4}-\d\d-\d\d$/.test(r.date)&&!('finished' in r)));
assert.equal((await call(query)).rows.length,10);
assert.equal((await call(query.replace('route=0','route=1'))).rows.length,0);
assert.equal((await call(query.replace('weather=0&rain=0','weather=1&rain=50'))).rows.length,0);
assert.doesNotMatch(JSON.stringify(rows),/digest|ticket|code|player/i);
console.log('Passed nickname ownership, restore, ranking, divisions, assisted cancellation and ticket checks');
const device='d'.repeat(32),second='e'.repeat(32),bob='1'.padStart(32,'0');
const book=(device,entries,code=alice)=>call('collection',{code,device,entries});
await book(device,[[0,250,3],[16,222,0]]);
await book(device,[[0,250,3]]);
await book(second,[[0,120,1]]);
const [cell,legacy]=(await book(device,[[0,270,2]])).entries;
assert.deepEqual(cell,{slot:0,first:120,total:4,own:3,best:null});
assert.equal(legacy.total,0);
assert.equal((await book(device,[],bob)).entries.length,0);
await call('collection',{code:alice,device,entries:[[304,1,1]]},400);
const upload=time=>{
 const bytes=Buffer.alloc(20*9000);bytes[10]=16;bytes.writeUInt32LE(time,bytes.length-16);
 return {code:alice,slot:0,best:{time,date:777,rain:0,metres:4855,peak:49,falls:2,rescues:3,
  splits:Array.from({length:34},(_,i)=>Math.round(time*(i+1)/34))},path:bytes.toString('base64')}
};
const one=upload(180000),two=upload(160010);
await call('record',{...one,path:'bad'},400);
assert.equal((await call('record',one)).accepted,true);
assert.equal((await call('record',two)).accepted,true);
assert.equal((await call('record',one)).accepted,false);
assert.equal((await call('record',two)).accepted,false);
await call('journey',{code:bob,slot:0},404);
const restored=await call('journey',{code:alice,slot:0});
assert.equal(restored.path,two.path);assert.equal(restored.best.time,two.best.time);
assert.deepEqual((await book(second,[])).entries[0].best,restored.best);
assert.deepEqual((await call(query+'&name=光華')).rows,rows);
const all=Array.from({length:304},(_,slot)=>[slot,777,1]);
assert.equal((await book(device,all)).entries.length,304);
assert.equal((await book(second,[])).entries.at(-1).slot,303);
const extra={...two,slot:18*16};
assert.equal((await call('record',extra)).accepted,true);
assert.equal((await call('journey',{code:alice,slot:288})).path,two.path);
console.log('Passed private library, replay-safe counters, legacy awards, faster-only trace and player isolation');
