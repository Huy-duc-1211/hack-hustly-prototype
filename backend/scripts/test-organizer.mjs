import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from '../worker.mjs';
const directory=mkdtempSync(join(tmpdir(),'hustly-organizer-test-'));
const file=join(directory,'data.sqlite');
let sqlite=new DatabaseSync(file);
sqlite.exec('PRAGMA foreign_keys=ON');
let beforeBatch;
const DB={
 prepare(sql){
  const statement=sqlite.prepare(sql);
  const wrap=(...bindings)=>({bind:wrap,first:async()=>statement.get(...bindings)??null,
    all:async()=>({results:statement.all(...bindings)}),run:async()=>({meta:statement.run(...bindings)})});
  return wrap();
 },
 async batch(statements){
  const inject=beforeBatch;beforeBatch=undefined;
  if(inject)await inject();
  sqlite.exec('BEGIN');
  try{
   const response=[];
   for(const stmt of statements)response.push(await stmt.run());
   sqlite.exec('COMMIT');return response;
  }catch(e){sqlite.exec('ROLLBACK');throw e;}
 },
};
const env={DB,AUTH_PEPPER:'for-synthetic-test-only-PEPPER-0000',ASSETS:{fetch:async req=>new Response('asset:'+new URL(req.url).pathname)}};
const now=Date.now();
const realNow=Date.now;
const origin='https://local.test';
const m=(num)=>now+num*60000;
const migration=(name)=>readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8');
const teams=['owner_test','other_test','team_test'];
let sessions={};
const json=async(path,expected,{body,cookie,from=origin}={})=>{
 const req=new Request(origin+path,{method:body===undefined?'GET':'POST',
  headers:{'Content-Type':'application/json','Origin':from,...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const response=await worker.fetch(req,env);
 const data=await response.json();
 assert.equal(response.status,expected,JSON.stringify({path,data}));
 return [data,response.headers.get('Set-Cookie')?.split(';')[0]];
};
function body(extra={}){return {title:'TEST robust organizer',organization:'TEST synthetic',description:'Standalone test data only',
 registrationOpen:m(1),registrationClose:m(3),submissionClose:m(5),competition_type:'Hackathon',category:'Công nghệ & Kỹ thuật',
 teamMin:2,teamMax:3,questions:['Nhóm bạn đang giải quyết vấn đề gì?'],
 location:'Trực tuyến',booklet:'https://example.test/rules',prizes:[{title:'Giải TEST',description:'Synthetic'}],contacts:[{name:'TEST contact',role:'BTC',url:'https://example.test/contact'}],
 rounds:[
  {name:'Đăng ký',description:'Synthetic',starts_at:m(1),ends_at:m(2),submission_kind:'none'},
  {name:'Chốt đội',description:'Synthetic',starts_at:m(2),ends_at:m(3),submission_kind:'none'},
  {name:'Nộp bài',description:'Synthetic',starts_at:m(3),ends_at:m(5),submission_kind:'link'}
 ],...extra};}
try{
 sqlite.exec(migration('0001_initial.sql'));
 sqlite.exec(migration('0002_competition_facets.sql'));
 for(const handle of teams){
  const [,token]=await json('/api/signup',201,{body:{handle,password:'synthetic-passphrase-test-123'}});
  sessions[handle]=token;
 }
 const O=sessions.owner_test,U=sessions.other_test,T=sessions.team_test;
 // One predecessor row with legacy deadlines and no new organizer configuration.
 const [legacy]=await json('/api/competitions',201,{cookie:O,body:{title:'TEST old',organization:'TEST',description:'TEST',registrationClose:m(7),submissionClose:m(9)}});
 sqlite.exec(migration('0003_organizer.sql'));
 for(const name of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>/^(?:000[4-9]|00[1-9][0-9]).*\.sql$/.test(x)).sort())sqlite.exec(migration(name));
 const [before]=await json('/api/competitions/'+legacy.id+'/rounds',200);
 assert.equal(before.rounds.length,1);
 assert.equal(before.rounds[0].starts_at,m(7));
 assert.equal(before.rounds[0].ends_at,m(9));
 await json('/api/organizer/drafts',401);
 const draftPath='/api/organizer/drafts';
 const duplicatePrizes=[{title:'Giải A',description:'First'},{title:' giải a ',description:'Duplicate normalized'}];
 const [duplicate]=await json(draftPath,422,{cookie:O,body:{configuration:{prizes:duplicatePrizes}}});
 assert.match(duplicate.error,/không được trùng/);

 const [draft]=await json(draftPath,201,{cookie:O,body:{configuration:{title:'Incomplete TEST'}}});
 const dr=draftPath+'/'+draft.id;
 await json(dr,404,{cookie:U});
 await json(dr,404,{cookie:U,body:{revision:draft.revision,configuration:body()}});
 await json(dr+'/publish',422,{cookie:O,body:{revision:1}});
 await json('/api/competitions/'+draft.id,404);
 const [save]=await json(dr,200,{cookie:O,body:{revision:1,configuration:body()}});
 assert.equal(save.revision,2);
 await json(dr,409,{cookie:O,body:{revision:1,configuration:body()}});
 await json(dr+'/publish',403,{cookie:O,from:'https://other.test',body:{revision:2}});
 const [publication]=await json(dr+'/publish',201,{cookie:O,body:{revision:2}});
 assert.equal(publication.id,draft.id);
 await json(dr+'/publish',409,{cookie:O,body:{revision:2}});
 await json(dr,404,{cookie:O});
 const [visibleDrafts]=await json(draftPath,200,{cookie:O});
 assert.equal(visibleDrafts.drafts.length,0);
 const base='/api/competitions/'+publication.id, manage=base+'/organizer';
 const [guestRounds]=await json(base+'/rounds',200);
 assert.deepEqual(guestRounds.rounds.map(r=>[r.position,r.name,r.status]),
  [[1,'Đăng ký','upcoming'],[2,'Chốt đội','upcoming'],[3,'Nộp bài','upcoming']]);
 assert.ok(!('owner_id' in guestRounds));
 assert.equal(guestRounds.event.prizes[0].title,'Giải TEST');
 assert.deepEqual(guestRounds.event.questions,['Nhóm bạn đang giải quyết vấn đề gì?']);
 const beforeIds=guestRounds.rounds.map(r=>r.id);
 const [visible]=await json(base,200);
 assert.equal(visible.competition.registration_open,m(1));
 assert.equal(visible.competition.submission_open,m(3));
 await json(manage,401);
 await json(manage,403,{cookie:U});
 await json(manage,403,{cookie:U,body:{revision:1,configuration:body()}});
 const [initial]=await json(manage,200,{cookie:O});assert.equal(initial.revision,1);
 assert.equal(initial.calendarLocked,false);
 const overlap={...initial.configuration,rounds:initial.configuration.rounds.map((r,i)=>i===1?{...r,starts_at:m(1.5)}:r)};
 await json(manage,422,{cookie:O,body:{revision:1,configuration:overlap}});
 const invalidUrl={...initial.configuration,booklet:'javascript:alert(1)'};
 await json(manage,422,{cookie:O,body:{revision:1,configuration:invalidUrl}});
 const stable={...initial.configuration,title:'TEST edited title',rounds:initial.configuration.rounds.map((r,i)=>i===1?{...r,name:'Xác nhận đội'}:r)};
 const [edit]=await json(manage,200,{cookie:O,body:{revision:1,configuration:stable}});
 assert.equal(edit.revision,2);
 await json(manage,409,{cookie:O,body:{revision:1,configuration:stable}});
 sqlite.close();sqlite=new DatabaseSync(file);sqlite.exec('PRAGMA foreign_keys=ON');
 const [saved]=await json(manage,200,{cookie:O});
 assert.equal(saved.configuration.title,'TEST edited title');
 assert.deepEqual(saved.configuration.rounds.map(r=>r.id),beforeIds);
 assert.deepEqual(saved.configuration.rounds.map(r=>r.position),[1,2,3]);
 assert.equal(saved.configuration.rounds[1].name,'Xác nhận đội');
 const application={team:'TEST team',note:'',members:['Local Member'],answers:['Synthetic answer']};
 await json(base+'/entries',409,{cookie:T,body:application});
 Date.now=()=>m(1.1);
 await json(base+'/entries',422,{cookie:T,body:{...application,members:[]}});
 await json(base+'/entries',422,{cookie:T,body:{...application,answers:[]}});
 const [entry]=await json(base+'/entries',201,{cookie:T,body:application});
 const [registered]=await json(base,200,{cookie:T});
 assert.equal(registered.entry.registration.answers[0].answer,'Synthetic answer');
 await json(base+'/entries/'+entry.id+'/advance',200,{cookie:O,body:{}});
 await json(base+'/entries/'+entry.id+'/submit',409,{cookie:T,body:{url:'https://example.test/demo'}});
 const changed={...saved.configuration,rounds:saved.configuration.rounds.map((r,i)=>i===0?{...r,ends_at:m(1.9)}:r)};
 await json(manage,409,{cookie:O,body:{revision:2,configuration:changed}});
 assert.equal((await json(manage,200,{cookie:O}))[0].calendarLocked,true);
 const basic={...saved.configuration,description:'Edited after a registration without changing the calendar.'};
 await json(manage,200,{cookie:O,body:{revision:2,configuration:basic}});
 Date.now=()=>m(3.1);
 await json(base+'/entries/'+entry.id+'/submit',200,{cookie:T,body:{url:'https://example.test/demo'}});
 await json(base+'/entries/'+entry.id+'/review',200,{cookie:O,body:{review:'Synthetic review'}});
 const [standalonePrize]=await json(base+'/prizes',201,{cookie:O,body:{title:'Giải riêng',details:'Standalone award'}});
 await json(manage,422,{cookie:O,body:{revision:3,configuration:{...basic,prizes:duplicatePrizes}}});
 const duplicateStandalone={...basic,title:'Should not save on conflict',prizes:[{title:'Giải riêng',description:'Must not overwrite standalone'}]};
 const [conflict]=await json(manage,409,{cookie:O,body:{revision:3,configuration:duplicateStandalone}});
 assert.match(conflict.error,/đã tồn tại/);
 let [afterRejected]=await json(base+'/prizes',200,{cookie:O});
 assert.deepEqual(afterRejected.prizes.find(x=>x.id===standalonePrize.id).details,'Standalone award');
 const raceTitle='Giải tạo cùng lúc';
 beforeBatch=async()=>{await json(base+'/prizes',201,{cookie:O,body:{title:raceTitle,details:'Manual write won the race'}});};
 const [raced]=await json(manage,409,{cookie:O,body:{revision:3,configuration:{...basic,title:'Must not partially update',prizes:[{title:raceTitle,description:'Wizard write must be blocked'}]}}});
 assert.match(raced.error,/đã tồn tại/);
 const [afterRace]=await json(manage,200,{cookie:O});
 assert.equal(afterRace.revision,3);
 assert.equal(afterRace.configuration.title,basic.title);
 assert.deepEqual(afterRace.configuration.prizes,basic.prizes);
 [afterRejected]=await json(base+'/prizes',200,{cookie:O});
 assert.ok(afterRejected.prizes.some(x=>x.title===raceTitle&&x.details==='Manual write won the race'));
 assert.ok(afterRejected.prizes.some(x=>x.id===standalonePrize.id));
 console.log('PASS duplicate wizard prize names rejected; standalone title protected, including direct creation racing organizer edit');
 const withRevisedPrize={...basic,prizes:[{title:'Giải đổi tên',description:'Updated configuration'}]};
 await json(manage,200,{cookie:O,body:{revision:3,configuration:withRevisedPrize}});
 const [afterRename]=await json(base+'/prizes',200,{cookie:O});
 assert.deepEqual(afterRename.prizes.map(p=>p.title).sort(),['Giải riêng',raceTitle,'Giải đổi tên'].sort());
 await json(base+'/awards',200,{cookie:O,body:{prize_id:afterRename.prizes.find(p=>p.title==='Giải đổi tên').id,entry_id:entry.id}});
 await json(manage,409,{cookie:O,body:{revision:4,configuration:{...withRevisedPrize,prizes:[]}}});
 await json(base+'/publish-results',200,{cookie:O,body:{}});
 await json(manage,409,{cookie:O,body:{revision:4,configuration:{...withRevisedPrize,prizes:[{title:'Thêm giải',description:''}]}}});
 await json(manage,200,{cookie:O,body:{revision:4,configuration:{...withRevisedPrize,description:'Editing description does not alter published prizes.'}}});
 console.log('PASS award rename removes obsolete unassigned option; standalone and assigned prizes are preserved; published results stay frozen');
 const page=await worker.fetch(new Request(origin+'/competitions/'+publication.id+'/manage'),env);
 assert.equal(await page.text(),'asset:/');
 console.log('PASS legacy preservation, draft isolation, owner gate, validation/HTTPS, chronological rounds, revision conflicts, real persistence, calendar lock, registration/submission windows, edit route');
}finally{Date.now=realNow;sqlite.close();rmSync(directory,{recursive:true,force:true});}
