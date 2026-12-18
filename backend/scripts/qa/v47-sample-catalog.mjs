import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
const file=(p)=>read(new URL('../../'+p,import.meta.url),'utf8');
const seed=file('seeds/v47-samples.sql'),migration=file('migrations/0012_v47_seed_existing_owner.sql');
const expectedContests=JSON.parse(file('seeds/competition-display-v47.json')),expectedProjects=JSON.parse(file('seeds/project-display-v47.json'));
const h=await startHarness(process.argv[2]);
const sql=h.sqlite;
function transact(s){sql.exec('SAVEPOINT v47_catalog_qa');try{sql.exec(s);sql.exec('RELEASE v47_catalog_qa');}catch(e){sql.exec('ROLLBACK TO v47_catalog_qa; RELEASE v47_catalog_qa');throw e}}
try{
 const {call,signup,create}=await makeTester(h);
 await call('/api/v47-samples',401);
 const a=await signup('qa-btc1'),b=await signup('qa-btc2');
 const participants=[];
 for(let i=0;i<4;i++)participants.push(await signup('qa-ts'+(i+1)));
 const aContest=await create(a,{title:'Product Sprint'}),bContest=await create(b,{title:'Idea Challenge'});
 for(const [index,p] of participants.entries())await call((index<2?aContest:bContest).path+'/entries',201,{session:p.session,body:{team:'QA '+index,note:'App fixture',slogan:'Local only'}});
 const existing=()=>Object.fromEntries(['accounts','competitions','projects','entries','competition_organizer','competition_rounds','project_roles','project_applications','project_follows','project_comments','announcements','competition_certificates','competition_awards'].map(t=>[t,sql.prepare('SELECT * FROM '+t+(t==='accounts'?" WHERE handle <> 'hustly-btc3'":['competitions','projects'].includes(t)?' WHERE v47_sample_key IS NULL':'')+' ORDER BY rowid').all()]));
 const before=existing();
 await call('/api/v47-samples',503,{session:a.session}); // authenticated but not provisioned (read-only)
 assert.throws(()=>transact(seed),/NOT NULL constraint failed: competitions.owner_id/);
 assert.deepEqual(existing(),before);
 const third=await signup('hustly-btc3');
 transact(migration); // same path used by live D1 migrations against an existing owner
 const nchanges=()=>sql.prepare('SELECT total_changes() AS n').get().n;
 const afterFirst=nchanges();
 transact(seed);transact(migration);
 assert.equal(nchanges(),afterFirst,'re-runs are zero-write no-ops');
 assert.deepEqual(existing(),before,'original users, contests and authentic participation unchanged');
 const list=await call('/api/v47-samples',200,{session:a.session});
 assert.equal(list.headers.get('cache-control'),'private, no-store');assert.equal(list.headers.get('vary'),'Cookie');
 assert.deepEqual(list.data.competitions.map(x=>x.display),expectedContests);
 assert.deepEqual(list.data.projects.map(x=>x.display),expectedProjects);
 for(const rows of Object.values(list.data))for(const row of rows){
  assert.deepEqual(Object.keys(row).sort(),['display','id','key']);
  assert.equal(row.key,row.display.id);assert.match(row.id,/^[a-f0-9-]{36}$/);
 }
 assert.equal(new Set([...list.data.competitions,...list.data.projects].map(x=>x.id)).size,19);
 await call('/api/v47-samples',405,{session:third.session,body:{}});
 const tkt=third.session;
 for(const {session} of [a,b,...participants,third]){
  const [mine,mpro]=await Promise.all([call('/api/mine',200,{session}),call('/api/projects/mine',200,{session})]);
  for(const resp of [mine,mpro]){assert.equal(resp.headers.get('vary'),'Cookie');assert.equal(resp.headers.get('cache-control'),'private, no-store');}
  assert.equal(mine.data.viewer,mpro.data.viewer);
  if(session===tkt){
   assert.deepEqual(mine.data.organized.map(x=>x.v47_sample_key).sort(),expectedContests.map(x=>x.id).sort());
   assert.deepEqual(mpro.data.owned.map(x=>x.v47_sample_key).sort(),expectedProjects.map(x=>x.id).sort());
  }else{
   assert.ok(mine.data.organized.every(x=>!x.v47_sample_key));assert.deepEqual(mpro.data.owned,[]);
   if(session===a.session||session===b.session)assert.deepEqual(mine.data.organized.map(x=>x.id),[session===a.session?aContest.id:bContest.id]);
  }
 }
 const anon=await call('/api/competitions',200);assert.deepEqual(anon.data.competitions.map(x=>x.id).sort(),[aContest.id,bContest.id].sort());
 assert.deepEqual((await call('/api/projects',200)).data.projects,[]);
 assert.deepEqual((await call('/api/notifications',200,{session:third.session})).data.notifications??[],[]);
 // Strict sample-only route coverage via regular owner/participant/guest roles; no probes against live hosts.
 for(const [kind,subpath] of [['competitions','/entries'],['projects','/applications']]){
  for(const row of list.data[kind]){
   const path='/api/'+kind+'/'+row.id;
   const preview=await call(path,200,{session:tkt});
   assert.equal(preview.data.read_only,true);assert.deepEqual(preview.data.sample,row);
   await call(path,404);await call(path,404,{session:a.session});
   await call(path+subpath,404,{session:a.session,body:{}});
   await call(path+subpath,409,{session:tkt,body:{}});
  }
 }
 assert.deepEqual(existing(),before);
 // Mismatched row ID/content/controller causes an explicit error and leaves other rows unchanged.
 sql.exec('SAVEPOINT simulate_drift');
 const sample=list.data.projects[0];
 sql.prepare('UPDATE projects SET owner_id=(SELECT id FROM accounts WHERE handle=?) WHERE id=?').run(b.handle,sample.id);
 assert.throws(()=>transact(seed),/NOT NULL constraint failed: projects.owner_id/);
 assert.equal(sql.prepare('SELECT a.handle FROM projects p JOIN accounts a ON a.id=p.owner_id WHERE p.id=?').get(sample.id).handle,b.handle);
 sql.exec('ROLLBACK TO simulate_drift; RELEASE simulate_drift');
 assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);
 await call('/api/logout',200,{session:tkt,body:{}});
 await call('/api/projects/mine',401,{session:tkt});
 await call('/api/v47-samples',401,{session:tkt});
 console.log('PASS: 13+6 exact ordered original displays; seed/upgrade owner validation + 0 updates on rerun + collision rejection; six old accounts/two events/private entries unchanged; seven authenticated activity views, no-store, anonymous exclusion, read-only owner previews, no application or public writes.');
}finally{await h.close();}
