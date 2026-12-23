import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from './worker.mjs';

// In-memory database per test, never sends traffic to the published service.
export function createBoard(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./drizzle/0000_rank.sql',import.meta.url),'utf8'));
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
 function send(path,body,origin='https://ehvacr9.github.io'){
  const req=new Request('https://local.invalid/v1/'+path,{method:body?'POST':'GET',headers:{origin},body:body&&JSON.stringify(body)});
  return worker.fetch(req,{DB})
 }
 return {db,send}
}
