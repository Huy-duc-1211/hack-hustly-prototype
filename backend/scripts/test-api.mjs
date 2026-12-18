import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from '../worker.mjs';
const d=mkdtempSync(join(tmpdir(),'hustly-sqlite-')),dbPath=join(d,'db');
let local=new DatabaseSync(dbPath);
local.exec(readFileSync(new URL('../migrations/0001_initial.sql',import.meta.url),'utf8'));
const DB={prepare(sql){
 const inner=local.prepare(sql);
 const wrap=(...args)=>({bind:wrap,first:async()=>inner.get(...args)??null,all:async()=>({results:inner.all(...args)}),run:async()=>({meta:inner.run(...args)})});
 return wrap();
},batch:async stmts=>Promise.all(stmts.map(s=>s.run()))};
const origin='https://local.example';
const env={DB,AUTH_PEPPER:'a-local-test-value-not-for-deployment',ASSETS:{fetch:async r=>new Response('asset:'+new URL(r.url).pathname)}};
const headers=(token,orig)=>({'Content-Type':'application/json','Origin':orig??origin,'CF-Connecting-IP':'192.0.2.10',...(token?{Cookie:token}:{})});
async function req(path,status,body,token,orig){
 const response=await worker.fetch(new Request(origin+path,{method:body===undefined?'GET':'POST',headers:headers(token,orig),body:body===undefined?undefined:JSON.stringify(body)}),env);
 const data=await response.json();assert.equal(response.status,status,JSON.stringify({path,data}));return [data,response.headers.get('Set-Cookie')];
}
async function session(handle){
 const [,cookie]=await req('/api/signup',201,{handle,password:'test-only-passphrase-123'});
 assert.match(cookie,/HttpOnly; Secure; SameSite=Lax/);
 return cookie.split(';')[0];
}
try {
 await req('/api/health',200);
 const old=await worker.fetch(new Request(origin+'/operations/?view=login'),env);
 assert.equal(old.status,302);assert.equal(old.headers.get('Location'),'/login');
 for(const path of ['/login','/signup','/your-activities','/create-competition']){
  const page=await worker.fetch(new Request(origin+path),env);
  assert.equal(await page.text(),'asset:/');
 }
 await req('/api/competitions',403,{},null,'https://cross-origin.example');
 await req('/api/competitions',401,{});
 const owner=await session('organizer'),participant=await session('participant'),other=await session('someone_else');
 await req('/api/login',401,{handle:'participant',password:'wrong-only-passphrase'});
 const [,login]=await req('/api/login',200,{handle:'participant',password:'test-only-passphrase-123'});
 assert.notEqual(login.split(';')[0],participant);
 const [contest]=await req('/api/competitions',201,{title:'Synthetic test',organization:'Org',description:'Dummy contest',registrationClose:Date.now()+30000,submissionClose:Date.now()+60000},owner);
 const path='/api/competitions/'+contest.id, list=path+'/entries';
 local.close();local=new DatabaseSync(dbPath);
 const [result]=await req('/api/competitions',200);
 assert.equal(result.competitions[0].id,contest.id);
 await req(list,403,{team:'Not eligible',note:''},owner);
 const [entry]=await req(list,201,{team:'Team A',note:''},participant);
 const [guest]=await req(path,200);
 assert.equal(guest.entry,null);assert.equal(guest.owner,false);
 assert.ok(!Object.hasOwn(guest.competition,'owner_id'));
 const [second]=await req('/api/competitions',201,{title:'Second role test',organization:'Org 2',description:'Dummy',registrationClose:Date.now()+30000,submissionClose:Date.now()+60000},participant);
 const secondPath='/api/competitions/'+second.id;
 const [ownerRole]=await req(secondPath,200,undefined,participant);
 assert.equal(ownerRole.owner,true);
 const [participantRole]=await req(path,200,undefined,participant);
 assert.equal(participantRole.owner,false);assert.equal(participantRole.entry.id,entry.id);
 await req(secondPath+'/entries',403,undefined,owner);
 await req(secondPath+'/entries',201,{team:'Other contest team',note:''},owner);
 const direct=await worker.fetch(new Request(origin+'/competitions/'+contest.id),env);
 assert.equal(await direct.text(),'asset:/');
 await req(list,409,{team:'Duplicate',note:''},participant);
 await req(list,403,undefined,participant);
 await req(list,200,undefined,owner);
 const ep=list+'/'+entry.id;
 await req(ep+'/advance',403,{},other);
 await req(ep+'/submit',409,{url:'https://example.com/work'},participant);
 await req(ep+'/advance',200,{},owner);
 await req(ep+'/submit',422,{url:'javascript:alert(1)'},participant);
 await req(ep+'/submit',409,{url:'https://example.com/work'},other);
 await req(ep+'/submit',200,{url:'https://example.com/work'},participant);
 await req(ep+'/review',403,{review:'Unauthorized'},other);
 await req(ep+'/review',200,{review:'Approved'},owner);
 const [mine]=await req(path,200,undefined,participant);
 assert.equal(mine.entry.review,'Approved');
 const [stranger]=await req(path,200,undefined,other);
 assert.equal(stranger.entry,null);
 await req(path+'/close',403,{},other);
 await req(path+'/close',200,{},owner);
 await req(list,409,{team:'Late entrant',note:''},other);
 await req(path,404,undefined,other);
 await req('/api/logout',200,{},participant);
 const [loggedOut]=await req('/api/me',200,undefined,participant);
 assert.equal(loggedOut.handle,null);
 const [expiredContest]=await req('/api/competitions',201,{title:'Time gate',organization:'Org',description:'Dummy',registrationClose:Date.now()+30000,submissionClose:Date.now()+60000},owner);
 const epath='/api/competitions/'+expiredContest.id;
 local.prepare('UPDATE competitions SET registration_close=? WHERE id=?').run(Date.now()-1000,expiredContest.id);
 await req(epath+'/entries',409,{team:'Late entrant',note:''},other);
 console.log('PASS: canonical routes, persisted SQLite, contextual roles, authenticated sessions, authorization, state transitions, deadline, cross-origin, input validation');
}finally{local.close();rmSync(d,{recursive:true,force:true});}
