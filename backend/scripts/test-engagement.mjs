import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from '../worker.mjs';
const folder=mkdtempSync(join(tmpdir(),'hustly-engagement-')),dbPath=join(folder,'test.sqlite');
let sqlite=new DatabaseSync(dbPath);
const migrations=new URL('../migrations/',import.meta.url);
for(const name of readdirSync(migrations).filter(x=>/^\d+.*\.sql$/.test(x)).sort()){
 sqlite.exec(readFileSync(new URL(name,migrations),'utf8'));
}
const DB={
 prepare(sql){const stmt=sqlite.prepare(sql);
  const bind=(...args)=>({bind,first:async()=>stmt.get(...args)??null,all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:stmt.run(...args)})});
  return bind();
 },
 batch:async stmts=>Promise.all(stmts.map(s=>s.run()))
};
const origin='https://hustly-engagement.test';
const env={DB,AUTH_PEPPER:'TEST-only-engagement-unsafe-for-production'};
async function request(path,status,body,cookie,{otherOrigin,method}={}){
 const headers={'content-type':'application/json','Origin':otherOrigin??origin,'CF-Connecting-IP':'192.0.2.10',...(cookie?{Cookie:cookie}:{})};
 const r=await worker.fetch(new Request(origin+path,{method:method??(body===undefined?'GET':'POST'),headers,body:body===undefined?undefined:JSON.stringify(body)}),env);
 const out=await r.json();assert.equal(r.status,status,JSON.stringify({path,out}));
 return [out,r.headers.get('Set-Cookie')?.split(';')[0]];
}
const make=async h=>(await request('/api/signup',201,{handle:h,password:'TEST-only-not-a-real-credential'}))[1];
const at=Date.now();
const notice=(title,audience='public',extra={})=>({title,message:'Nội dung TEST, không gửi email.',audience,...extra});
const contest=t=>({title:t,organization:'TEST',description:'Dữ liệu giả',registrationClose:at+3600000,submissionClose:at+7200000});
const titles=ns=>ns.map(n=>n.title).sort();
try {
 const host=await make('test-host'),one=await make('test-team-one'),two=await make('test-team-two'),other=await make('test-visitor');
 const [a]=await request('/api/competitions',201,contest('TEST A'),host);
 const [b]=await request('/api/competitions',201,contest('TEST B'),other);
 const path='/api/competitions/'+a.id, notices=path+'/announcements';
 const path2='/api/competitions/'+b.id;
 const [entry1]=await request(path+'/entries',201,{team:'TEST One',note:''},one);
 await request(path+'/entries',201,{team:'TEST Two',note:''},two);
 const [otherEntry]=await request(path2+'/entries',201,{team:'Other contest',note:''},one);
 await request(notices,401,notice('Unauthenticated'));
 await request(notices,403,notice('Not owner'),one);
 await request(notices,403,notice('Cross-origin'),host,{otherOrigin:'https://other.test'});
 await request('/api/notifications',401);
 await request(notices,422,notice('Incorrect team','team',{targetEntryId:otherEntry.id}),host);
 await request(notices,422,{title:' ',message:'hi'},host);
 const [common]=await request(notices,201,notice('01 Public post'),host);
 const [entrant]=await request(notices,201,notice('02 Registered participants','participants',{pinned:true}),host);
 const [target]=await request(notices,201,notice('03 Team post','team',{targetEntryId:entry1.id}),host);
 const [future]=await request(notices,201,notice('04 Scheduled post','participants',{publishAt:at+900000}),host);
 const [ownerView]=await request(notices,200,undefined,host);
 assert.equal(ownerView.canManage,true);
 assert.equal(ownerView.announcements[0].id,entrant.id);
 assert.deepEqual(titles(ownerView.announcements),['01 Public post','02 Registered participants','03 Team post','04 Scheduled post']);
 assert.equal(ownerView.announcements.find(n=>n.id===target.id).target_team,'TEST One');
 const [guest]=await request(notices,200);
 assert.deepEqual(titles(guest.announcements),['01 Public post']);
 assert.equal(guest.announcements[0].unread,false);
 assert.ok(!Object.hasOwn(guest.announcements[0],'target_entry_id'));
 const [outsider]=await request(notices,200,undefined,other);
 assert.deepEqual(titles(outsider.announcements),['01 Public post']);
 assert.equal((await request('/api/notifications',200,undefined,other))[0].unread,0);
 const getInbox=async w=>(await request('/api/notifications',200,undefined,w))[0];
 assert.deepEqual(titles((await getInbox(one)).notifications),['01 Public post','02 Registered participants','03 Team post']);
 assert.deepEqual(titles((await getInbox(two)).notifications),['01 Public post','02 Registered participants']);
 assert.equal((await getInbox(host)).unread,0);
 await request('/api/notifications/'+target.id+'/read',404,{},two);
 await request('/api/notifications/'+target.id+'/read',404,{},other);
 await request('/api/notifications/'+common.id+'/read',200,{},one);
 assert.equal((await getInbox(one)).unread,2);
 assert.equal((await getInbox(two)).unread,2);
 await request('/api/notifications/read-all',200,{},one);
 assert.equal((await getInbox(one)).unread,0);
 assert.equal((await getInbox(two)).unread,2);
 await request(notices+'/'+common.id,422,notice('No widening','participants'),host);
 await request(notices+'/'+common.id,200,{title:'01 Edited public post',message:'Edited content',pinned:true},host);
 await request(notices+'/'+future.id,200,notice('04 Rescheduled','participants',{publishAt:at+1200000}),host);
 sqlite.prepare('UPDATE announcements SET publish_at=? WHERE id=?').run(Date.now()-1000,future.id);
 assert.equal((await getInbox(one)).unread,1);
 await request(notices+'/'+future.id+'/delete',403,{},two);
 await request(notices+'/'+future.id+'/delete',200,{},host);
 assert.equal((await getInbox(one)).unread,0);
 await request(path+'/close',200,{},host);
 await request(notices,404);
 await request(notices,200,undefined,one);
 sqlite.close();sqlite=new DatabaseSync(dbPath);
 assert.equal((await getInbox(one)).unread,0);
 assert.equal((await getInbox(two)).unread,2);
 await request('/api/notifications/read-all',200,{},two);
 assert.equal((await getInbox(two)).unread,0);
 console.log('PASS: real notice posting, scoped access, scheduling, pin/edit/delete, row-isolated reads, mark-all, and persisted notifications');
}finally{sqlite.close();rmSync(folder,{recursive:true,force:true});}
