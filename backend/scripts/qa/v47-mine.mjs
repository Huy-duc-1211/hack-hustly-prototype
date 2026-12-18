import assert from 'node:assert/strict';
import { startHarness } from './harness.mjs';
import { makeTester } from './contract.mjs';

const h=await startHarness(process.argv[2]);
try{
 const {signup,create,call}=await makeTester(h);
 const accounts=[];
 for(const role of ['btc-1','btc-2','ts-1','ts-2','ts-3','ts-4'])accounts.push(await signup('mine-qa-'+role));
 const [owner1,owner2,...participants]=accounts;
 const now=Date.now(), registrationOpen=now-7200000;
 const fields={registrationClose:now+86400000,submissionClose:now+3*86400000,competition_type:'Hackathon',
  category:'Công nghệ & Kỹ thuật',organizer_type:'Tổ chức sinh viên',audience:'Sinh viên đại học'};
 const [a,b]=await Promise.all([create(owner1,{title:'Synthetic Alpha',...fields}),create(owner2,{title:'Synthetic Beta',...fields})]);
 h.sqlite.prepare('INSERT INTO competition_organizer(competition_id,registration_opens_at,updated_at) VALUES(?,?,?)').run(a.id,registrationOpen,now);
 const getRows=async(a)=>{
  const {data,headers}=await call('/api/mine',200,{session:a.session});
  assert.equal(data.viewer,a.handle,'viewer must identify only the authorized account');
  assert.equal(headers.get('cache-control'),'private, no-store');
  assert.equal(headers.get('vary'),'Cookie');
  assert.doesNotMatch(JSON.stringify(data),/"(?:owner_id|account_id|team|note|review|project_url|registration_receipt|password_hash|configuration|questions)"\s*:/);
  return data;
 };
 await call('/api/mine',401);
 for(const p of participants)assert.deepEqual(await getRows(p),{viewer:p.handle,organized:[],enrolled:[]});
 await call(a.path+'/entries',403,{session:owner1.session,body:{team:'Not allowed'}});
 const entries=[];
 for(const [i,p] of participants.entries()){
  const c=i<2?a:b;
  const row=await call(c.path+'/entries',201,{session:p.session,body:{team:'Private test team '+i,note:'not sent to activities',slogan:'Local test'}});
  entries.push(row.data.id);
 }
 const cross=await call(b.path+'/entries',201,{session:owner1.session,body:{team:'Organizer elsewhere',slogan:'Mixed roles'}});
 await call(a.path+'/entries/'+entries[0]+'/advance',200,{session:owner1.session,body:{}});
 for(const [i,p] of participants.entries()){
  const rows=await getRows(p),c=i<2?a:b;
  assert.deepEqual(rows.organized,[]);
  assert.equal(rows.enrolled.length,1);
  const [r]=rows.enrolled;
  assert.equal(r.id,c.id);assert.equal(r.title,c.title);
  assert.equal(r.entry_id,entries[i]);assert.equal(r.status,i===0?'advanced':'registered');
  assert.equal(r.registration_open,i<2?registrationOpen:0);
  assert.equal(r.registration_close,fields.registrationClose);assert.equal(r.submission_close,fields.submissionClose);
  assert.equal(r.visibility,'published');assert.ok(Number.isSafeInteger(r.created_at));
  assert.equal(r.competition_type,fields.competition_type);assert.equal(r.category,fields.category);
  assert.equal(r.organizer_type,fields.organizer_type);assert.equal(r.audience,fields.audience);
  assert.equal('description' in r,false);
 }
 const roleA=await getRows(owner1),roleB=await getRows(owner2);
 assert.deepEqual(roleA.organized.map(r=>r.id),[a.id]);
 assert.equal(roleA.organized[0].description,'Local synthetic test only','legacy organizer shape preserved');
 assert.equal(roleA.organized[0].registration_open,registrationOpen);
 assert.deepEqual(roleA.enrolled.map(r=>[r.id,r.entry_id]),[[b.id,cross.data.id]]);
 assert.deepEqual(roleB.organized.map(r=>r.id),[b.id]);
 assert.deepEqual(roleB.enrolled,[]);
 await call(a.path+'/close',200,{session:owner1.session,body:{}});
 assert.equal((await getRows(owner1)).organized[0].visibility,'closed');
 assert.equal((await getRows(participants[0])).enrolled[0].visibility,'closed','participant activity retains historical records');
 assert.equal((await getRows(participants[0])).enrolled[0].status,'advanced','closure does not overwrite entry stage');
 await call(a.path,404,{session:participants[2].session});
 await call('/api/logout',200,{session:owner1.session,body:{}});
 await call('/api/mine',401,{session:owner1.session});
 assert.equal((await getRows(participants[2])).enrolled[0].id,b.id,'logout of one account does not affect another');
 console.log('PASS /api/mine six accounts: ownership, enrollment, mixed roles, viewer/cache, dates/status/closed records, no private details, independent logout');
}finally{await h.close();}
