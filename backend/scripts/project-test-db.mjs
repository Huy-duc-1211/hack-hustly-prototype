import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';

export function createProjectTestDb(filename=':memory:'){
 let local=new DatabaseSync(filename);
 for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>/^\d+.*\.sql$/.test(x)).sort()){
  local.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
 }
 const DB={prepare(sql){
  const st=local.prepare(sql);
  function wrap(...args){const sync=()=>({meta:st.run(...args)});return {bind:wrap,first:async()=>st.get(...args)??null,all:async()=>({results:st.all(...args)}),run:async()=>sync(),sync};}
  return wrap();
 },batch:async statements=>{
  local.exec('BEGIN IMMEDIATE');
  try{const rows=statements.map(s=>s.sync());local.exec('COMMIT');return rows;}catch(e){local.exec('ROLLBACK');throw e;}
 }};
 return {DB,close(){local.close();},reopen(){local.close();local=new DatabaseSync(filename);}};
}
