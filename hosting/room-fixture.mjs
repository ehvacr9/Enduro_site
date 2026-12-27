import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
// Exercise the same room code the Sites build embeds. Never contact a live room.
const src=readFileSync(new URL('./room.mjs',import.meta.url),'utf8');
const {room}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {room};').toString('base64'));
function createRoom(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./drizzle/0000_room.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('./drizzle/0001_room_extra.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('./drizzle/0002_room_chat.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('./drizzle/0003_room_kit.sql',import.meta.url),'utf8'));
 // A full room executes the same few statements hundreds of times per second.
 // Bound the local SQLite fixture's statement count during extended browser tests.
 const statements=new Map();
 const DB={
  prepare(text){
   let q=statements.get(text);
   if(!q){q=db.prepare(text);statements.set(text,q)}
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
export {room,createRoom};
