// Local workerd + D1. No live configuration, API credentials or remote persistence.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {makeTester} from './contract.mjs';
const root=new URL('../../',import.meta.url);
const {Miniflare}=createRequire(new URL('.wrangler/qa-tools/package.json',root))('miniflare');
const mf=new Miniflare({
 modules:true,scriptPath:fileURLToPath(new URL('worker.mjs',root)),modulesRoot:fileURLToPath(root),
 compatibilityDate:'2026-06-01',host:'127.0.0.1',port:0,d1Databases:['DB'],d1Persist:false,
 bindings:{AUTH_PEPPER:'synthetic-local-test-secret-only-v1'}
});
try{
 const db=await mf.getD1Database('DB');
 const dir=new URL('migrations/',root);
 for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort()){
  // These migrations terminate each statement on its own line. Keep
  // trigger bodies together and never split text literals on a semicolon.
  const content=await readFile(new URL(file,dir),'utf8');
  let statement='';
  for(const line of content.split(/\r?\n/)){
   if(!line.trim()||line.trimStart().startsWith('--'))continue;
   statement+=line+'\n';
   if(!line.trim().endsWith(';')||(/^CREATE TRIGGER/i.test(statement)&&line.trim()!=='END;'))continue;
   await db.prepare(statement).run();
   statement='';
  }
  assert.equal(statement,'',file);
 }
 const {call,signup,create}=await makeTester({url:(await mf.ready).origin});
 const owner=await signup('local-d1-owner'),user=await signup('local-d1-player'),other=await signup('local-d1-another');
 const c=await create(owner);
 const send=async(u,path,body,code=200)=>(await call(c.path+'/ai/'+path,code,{body,session:u.session})).data;
 const question='Có dịch vụ đưa đón bằng xe buýt không?';
 await send(owner,'rules',{source:'Miễn phí tham gia.'});
 assert.match((await send(user,'ask',{question:'Có mất phí không?'})).body,/Miễn phí/);
 assert.equal((await send(user,'ask',{question})).queued,true);
 const [row]=(await send(owner,'inbox')).items;
 assert.equal((await send(other,'inbox')).items.length,0);
 await send(other,'reply',{id:row.id,reply:'Không hợp lệ.'},403);
 await send(owner,'reply',{id:row.id,reply:'Xe buýt đưa đón tại cổng chính.'});
 await send(owner,'approve',{id:row.id});
 assert.match((await send(other,'ask',{question})).body,/cổng chính/);
 await send(owner,'revoke',{id:row.id});
 assert.equal((await send(other,'ask',{question})).queued,true);
 const version=(await send(owner,'rules',{})).version;
 const draft={source:'Lệ phí tham gia 50.000 đồng.',version};
 const plan=await send(owner,'impact',draft);
 assert.deepEqual(plan.rows.map(x=>x.handle),[user.handle]);
 const change={...draft,key:plan.key,message:plan.message,recipients:plan.rows.map(p=>p.account)};
 assert.equal((await send(owner,'apply-change',change)).sent,1);
 await send(owner,'apply-change',change,409);
 const [update]=(await send(user,'inbox')).updates;
 assert.equal((await send(other,'inbox')).updates.length,0);
 await send(other,'acknowledge',{id:update.id},404);
 await send(user,'acknowledge',{id:update.id});
 assert.equal((await send(owner,'rules',{})).lastChange.confirmed,1);
 console.log('PASS local workerd + D1 migrations, owner and two participants, knowledge and private inbox.');
}finally{await mf.dispose()}
