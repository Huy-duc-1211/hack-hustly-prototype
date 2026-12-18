import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Only the test harness may use this. Do not run it against hosted records.
export async function seedV47(h){
 assert.equal(new URL(h.url).hostname,'127.0.0.1');
 if(!h.sqlite.prepare('SELECT id FROM accounts WHERE handle=?').get('hustly-btc3')){
  const response=await fetch(h.url+'/api/signup',{method:'POST',headers:{Origin:h.url,'Content-Type':'application/json'},body:JSON.stringify({handle:'hustly-btc3',password:'local-synthetic-v47-owner-2026'})});
  assert.equal(response.status,201);
 }
 h.sqlite.exec(await readFile(new URL('../../seeds/v47-samples.sql',import.meta.url),'utf8'));
}
