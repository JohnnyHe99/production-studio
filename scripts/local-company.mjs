// Node-only development adapter. The deployed Worker uses the Sites identity and D1.
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync,readdirSync} from 'node:fs';
export function localDB(memory=true){
 if(!memory)mkdirSync('.studio-local',{recursive:true});
 const db=new DatabaseSync(memory?':memory:':'.studio-local/preview.sqlite');
 db.exec('CREATE TABLE IF NOT EXISTS schema_files (name TEXT PRIMARY KEY)');
 for(const name of readdirSync('drizzle').filter(x=>/^\d.*\.sql$/.test(x)).sort()){
  if(!db.prepare('SELECT * FROM schema_files WHERE name=?').get(name)){
   db.exec('BEGIN;'+readFileSync('drizzle/'+name,'utf8'));
   db.prepare('INSERT INTO schema_files VALUES (?)').run(name);db.exec('COMMIT');
  }
 }
 return {
  prepare(sql){return {bind(...args){
   const s=db.prepare(sql);
   const params=args;
   return {first:()=>s.get(...params),all:()=>({results:s.all(...params)}),run:()=>({meta:s.run(...params)})};
  }}},
  batch(stmts){db.exec('BEGIN');try{const rows=stmts.map(s=>s.run());db.exec('COMMIT');return rows;}catch(e){db.exec('ROLLBACK');throw e;}}
 };
}
