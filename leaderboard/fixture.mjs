import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker from './worker.mjs';

// In-memory database per test, never sends traffic to the published service.
export function createSyncService(){
 const db=new DatabaseSync(':memory:');
 const dir=new URL('./drizzle/',import.meta.url);
 for(const file of readdirSync(dir).filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync(new URL(file,dir),'utf8'));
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
 function send(path,body,origin='https://guanghua-enduro.fairaura1.chatgpt.site'){
  const req=new Request(path?'https://local.invalid/v1/'+path:'https://local.invalid/',{method:body?'POST':'GET',headers:{origin},body:body&&JSON.stringify(body)});
  return worker.fetch(req,{DB})
 }
 return {db,send}
}
