import assert from 'node:assert/strict';
import { startHarness } from './harness.mjs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function makeTester(harness){
 const origin=harness.url;
 if(new URL(origin).hostname!=='127.0.0.1')throw Error('Test writes are localhost only.');
 async function call(path,status,{body,session,method,originValue=origin,raw=false}={}){
  const headers={Origin:originValue,'Content-Type':'application/json'};
  if(session)headers.Cookie=session;
  const res=await fetch(origin+path,{method:method??(body===undefined?'GET':'POST'),headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
  const type=res.headers.get('content-type')??'';
  const rawText=await res.text();
  assert.equal(res.status,status,`${path}: expected ${status} got ${res.status} ${rawText.slice(0,160)}`);
  const data=raw||!type.includes('json')?rawText:JSON.parse(rawText);
  return {data,headers:res.headers,session:res.headers.get('set-cookie')?.split(';')[0]};
 }
 const password='QA-only-passphrase-24';
 async function signup(handle) {
  const result=await call('/api/signup',201,{body:{handle,password}});
  assert.equal(result.data.handle,handle);assert.match(result.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);
  return {handle,password,session:result.session};
 }
 async function create(owner,{title='Synthetic QA Competition',...fields}={}){
  const body={title,organization:'QA fixture private to localhost',description:'Local synthetic test only',registrationClose:Date.now()+86400000,submissionClose:Date.now()+86400000*3,...fields};
  const result=await call('/api/competitions',201,{body,session:owner.session});
  assert.match(result.data.id,/^[a-f0-9-]{36}$/);
  return {id:result.data.id,path:'/api/competitions/'+result.data.id,title};
 }
 return {call,signup,create,password};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
const h=await startHarness(process.argv[2]);
try{
 const {call,signup,create}=await makeTester(h);
 await call('/api/health',200);console.log('PASS local Worker health and migrations: '+h.migrations.join(', '));
 const root=await call('/',200,{raw:true});
 assert.match(root.data,/hackHustly/i);
 assert.doesNotMatch(root.data,/Cuộc thi dùng chung|Hustlyspace.*(mật khẩu|password)/i);
 for(const path of ['/login','/signup','/create-competition','/your-activities']){
  const page=await call(path,200,{raw:true});assert.match(page.headers.get('content-type'),/^text\/html/);
 }
 const redirect=await call('/operations/?view=login',302);assert.equal(redirect.headers.get('location'),'/login');
 await call('/api/competitions',403,{originValue:'https://not-the-hackhustly-origin.example',body:{}});
 await call('/api/competitions',401,{body:{}});
 const owners=await Promise.all([signup('qa-owner-1'),signup('qa-owner-2')]), competitors=await Promise.all([signup('qa-team-1'),signup('qa-team-2')]);
 const competitions=await Promise.all(owners.map((owner,i)=>create(owner,{title:'Synthetic QA Competition '+(i+1),competition_type:i===0?'Hackathon':'Nghiên cứu / Bài viết'})));
 const list=await call('/api/competitions',200);
 assert.deepEqual(list.data.competitions.map(c=>c.id).sort(),competitions.map(c=>c.id).sort());
 assert.ok(list.data.competitions.every(c=>c.entry_count===0),'empty accounts must not create fixture attendance metrics');
 assert.equal(list.data.competitions.find(x=>x.id===competitions[0].id).competition_type,'Hackathon');
 console.log('PASS canonical pages, session privacy and public data/facets from actual SQLite rows');

 for(let i=0;i<2;i++){
  const c=competitions[i],owner=owners[i].session,team=competitors[i].session,outsider=owners[1-i].session;
  const direct=await call(c.path.replace('/api',''),200,{raw:true});assert.match(direct.headers.get('content-type'),/^text\/html/);
  const publicInfo=(await call(c.path,200)).data;assert.equal(publicInfo.owner,false);assert.equal(publicInfo.entry,null);assert.equal(Object.hasOwn(publicInfo.competition,'owner_id'),false);
  const myInfo=(await call(c.path,200,{session:owner})).data;assert.equal(myInfo.owner,true);
  await call(c.path+'/entries',403,{session:owner,body:{team:'Owner cannot enter',note:''}});
  const entry=(await call(c.path+'/entries',201,{session:team,body:{team:'QA team '+(i+1),note:'private local team note '+i}})).data.id;
  await call(c.path+'/entries',409,{session:team,body:{team:'Duplicate QA team',note:''}});
  await call(c.path+'/entries',403,{session:team});
  await call(c.path+'/entries',403,{session:outsider});
  const action=c.path+'/entries/'+entry;
  await call(action+'/submit',409,{session:team,body:{url:'https://example.com/submission'}});
  await call(action+'/advance',403,{session:outsider,body:{}});
  await call(action+'/advance',200,{session:owner,body:{}});
  await call(action+'/submit',200,{session:team,body:{url:'https://example.com/submission'}});
  await call(action+'/review',403,{session:outsider,body:{review:'Not the owner'}});
  await call(action+'/review',200,{session:owner,body:{review:'Synthetic QA result'}});
  const forTeam=(await call(c.path,200,{session:team})).data;
  assert.equal(forTeam.entry.review,'Synthetic QA result');
  assert.equal(forTeam.entry.status,'reviewed');
  assert.equal((await call(c.path,200,{session:outsider})).data.entry,null);
 }
 const aggregate=await call('/api/competitions',200);
 assert.ok(aggregate.data.competitions.every(c=>c.entry_count===1));
 assert.doesNotMatch(JSON.stringify(aggregate.data),/private local team note|Synthetic QA result|password_hash|owner_id/);
 const cross=await call(competitions[1].path+'/entries',201,{session:owners[0].session,body:{team:'Same account, different role',note:''}});
 assert.ok(cross.data.id);
 assert.equal((await call(competitions[1].path,200,{session:owners[0].session})).data.owner,false);
 const activities=(await call('/api/mine',200,{session:owners[0].session})).data;
 assert.deepEqual(activities.organized.map(x=>x.id),[competitions[0].id]);
 assert.deepEqual(activities.enrolled.map(x=>x.id),[competitions[1].id]);
 await call('/api/logout',200,{session:owners[0].session,body:{}});
 assert.equal((await call('/api/me',200,{session:owners[0].session})).data.handle,null);
 console.log('PASS both real local contest lifecycles, owner/participant in same account, role boundaries, persisted aggregation and sign-out');
}finally{await h.close();}
}
