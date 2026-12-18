import assert from 'node:assert/strict';
import { startHarness } from './harness.mjs';
import { makeTester } from './contract.mjs';
const h=await startHarness(process.argv[2]);
try{
 const {signup,create,call}=await makeTester(h);
 const owners=[],players=[];
 for(const [name,destination] of [['btc-a',owners],['btc-b',owners],['thi-1',players],['thi-2',players],['thi-3',players],['thi-4',players]]){
  const account=await signup('local-hustly-'+name);
  const logged=await call('/api/login',200,{body:{handle:account.handle,password:account.password}});
  assert.match(logged.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await call('/api/me',200,{session:logged.session})).data.handle,account.handle);
  destination.push({...account,session:logged.session});
 }
 const contests=await Promise.all(owners.map((o,i)=>create(o,{title:['QA Hustly Alpha','QA Hustly Beta'][i]})));
 for(const [i,c] of contests.entries()){
  const session=owners[i].session, foreign=owners[1-i].session, [first,second]=players.slice(i*2,i*2+2).map(z=>z.session);
  const fixture=2*i+1, roster=c.path+'/entries';
  const id=(await call(roster,201,{session:first,body:{team:'QA team '+fixture,slogan:'QA role flow'}})).data.id;
  const queued=(await call(roster,201,{session:second,body:{team:'QA team '+(fixture+1),slogan:'QA pending flow'}})).data.id;
  await call(roster,403,{session:foreign});
  await call(roster,403,{session:first});
  await call(roster+'/'.concat(queued,'/submit'),409,{session:second,body:{url:'https://example.test/pending'}});
  await call(roster+'/'.concat(id,'/advance'),200,{session,body:{}});
  await call(roster+'/'.concat(id,'/submit'),200,{session:first,body:{url:'https://example.test/qa-'+fixture}});
  await call(roster+'/'.concat(id,'/review'),200,{session,body:{review:'QA private review '+fixture}});
  const reviewed=(await call(c.path,200,{session:first})).data.entry;
  assert.equal(reviewed.status,'reviewed');
  assert.equal(reviewed.review,'QA private review '+fixture);
  assert.equal(reviewed.registration_receipt.id.length,36);
  assert.equal(reviewed.submission_receipt.id.length,36);
  const pending=(await call(c.path,200,{session:second})).data.entry;
  assert.equal(pending.status,'registered');
  assert.equal(pending.review,null);
  assert.equal((await call(c.path,200,{session:players[2*(1-i)].session})).data.entry,null);
  const records=(await call(roster,200,{session})).data.entries;
  assert.equal(records.length,2);
  assert.deepEqual(records.map(r=>r.status).sort(),['registered','reviewed']);
 }
 const cross=await call(contests[1].path+'/entries',201,{session:owners[0].session,body:{team:'Same account contextual role',slogan:'Organizer elsewhere'}});
 assert.ok(cross.data.id);
 const activity=(await call('/api/mine',200,{session:owners[0].session})).data;
 assert.deepEqual(activity.organized.map(x=>x.id),[contests[0].id]);
 assert.deepEqual(activity.enrolled.map(x=>x.id),[contests[1].id]);
 for(const a of [...owners,...players]){
  await call('/api/logout',200,{session:a.session,body:{}});
  assert.equal((await call('/api/me',200,{session:a.session})).data.handle,null);
 }
 console.log('PASS six isolated synthetic accounts, 2 distinct contests, 4 participant signups, 2 end-to-end submissions/reviews and 2 queued, private cross-contest access, one account performs both contextual roles, independent logout.');
}finally{await h.close();}
