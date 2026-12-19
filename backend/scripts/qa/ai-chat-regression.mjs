import assert from 'node:assert/strict';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';

// Independent of the demo booklet, wall clock, result scores and team sizes.
const h=await startHarness(process.argv[2]);
try{
 await seedV47(h);
 const {signup,call,create}=await makeTester(h);
 const [btc,player,other]=await Promise.all(['qa-chat-host','qa-chat-lead','qa-chat-peer'].map(signup));
 const c=await create(btc),now=Date.now();
 const sql=(q,...args)=>h.sqlite.prepare(q).run(...args);
 const ask=async(q,who=player)=> (await call(c.path+'/ai/ask',200,{session:who.session,body:{question:q}})).data;
 const r1=crypto.randomUUID(),r2=crypto.randomUUID();
 const first='Nộp CV dưới dạng PDF, tối đa 4 trang và 2 MB.';
 const last='Chỉ đội đã qua vòng CV được nộp proposal PDF, tối đa 7 trang và 6 MB.';
 for(const [id,i,name,details] of [[r1,1,'Hồ sơ và CV',first],[r2,2,'Nộp proposal',last]]){
  sql('INSERT INTO competition_rounds(id,competition_id,position,name,description,starts_at,ends_at,submission_kind) VALUES(?,?,?,?,?,?,?,?)',id,c.id,i,name,details,now+(i-1.5)*3600000,now+(i-0.5)*3600000,'link');
 }
 sql('INSERT INTO round_workflow_competitions VALUES(?,?)',c.id,now);
 const source=['Địa điểm: Thái Nguyên','04 Vòng 1: Hồ sơ và CV',first,'05 Vòng 2: Nộp proposal',last,'07 Tiêu chí chấm CV (100 điểm)'].join('\n');
 await call(c.path+'/ai/rules',200,{session:btc.session,body:{scope:'',source}});
 assert.match((await ask('Còn được đăng ký không?')).body,/Đang mở đăng ký/);
 const limit=await ask('Nộp CV 7 trang được không?');
 assert.match(limit.body,/vượt giới hạn.*4 trang/);
 assert.doesNotMatch(limit.body,/proposal/i);
 assert.match((await ask('File CV tối đa bao nhiêu MB?')).body,/2 MB/);
 assert.match((await ask('Giới hạn dung lượng proposal?')).body,/6 MB/);
 const mixed=await ask('Hạn nộp CV? Có xe buýt đưa đón không?');
 assert(mixed.queued&&mixed.partial&&mixed.source.includes('Hồ sơ và CV'));
 assert.match(mixed.body,/Hạn nộp/);
 const location=await ask('Địa điểm dự phòng khi mất điện ở đâu?');
 assert(location.queued);assert.doesNotMatch(location.body,/Thái Nguyên/);
 assert.equal((await ask('Tiêu chí chấm CV là gì?')).action,'transfer');
 const register=async (user,team)=>(await call(c.path+'/entries',201,{session:user.session,body:{team,note:'TEST'}})).data.id;
 const entry=await register(player,'TEST North'),second=await register(other,'TEST South');
 const rubric={kind:'cv',rows:[{label:'Dự án',weight:60},{label:'Minh chứng',weight:40}]};
 sql('INSERT INTO grading_rubrics VALUES(?,?,?,?,?,NULL)',c.id,r1,1,JSON.stringify(rubric),1);
 assert.match((await ask('Tiêu chí chấm CV là gì?')).body,/Dự án.*60.*\n.*Minh chứng.*40/);
 const receipt=crypto.randomUUID();
 sql("INSERT INTO round_entry_state(competition_id,round_id,entry_id,status,advanced_at,receipt_id,submitted_at,submission_url) VALUES(?,?,?,'submitted',?,?,?,?)",c.id,r1,entry,now,receipt,now,'https://example.org/test');
 sql("INSERT INTO grading_results(competition_id,round_id,entry_id,receipt,version,state,updated,confirmed) VALUES(?,?,?,?,1,'ready',?,?)",c.id,r1,entry,receipt,now,JSON.stringify({score:74}));
 sql('INSERT INTO grading_lists VALUES(?,?,?,?,?,NULL)',c.id,r1,1,'one',JSON.stringify([entry]));
 const score='Đội em được mấy điểm CV?';
 assert.match((await ask(score)).body,/chưa công bố/);
 assert(!(await ask(score)).body.includes('74'));
 sql('UPDATE grading_lists SET published=? WHERE competition_id=? AND round_id=?',now,c.id,r1);
 assert.match((await ask(score)).body,/74\/100/);
 assert.doesNotMatch((await ask(score,other)).body,/74\/100|Được đi tiếp/);
 assert.doesNotMatch((await ask('Đội TEST North được mấy điểm CV?',other)).body,/74\/100/);
 assert(!(await ask('Em đã nộp CV chưa?',other)).body.includes(receipt));
 assert((await ask('Em đã nộp CV chưa?')).body.includes(receipt));
 const prize=crypto.randomUUID();
 sql('INSERT INTO competition_prizes VALUES(?,?,?,?,?)',prize,c.id,'Giải kiểm thử','TEST',now);
 sql('INSERT INTO competition_awards VALUES(?,?,?,?)',c.id,prize,entry,now);
 const won='Đội em có đạt giải không?';
 assert.match((await ask(won)).body,/chưa công bố/);
 sql('INSERT INTO competition_result_release VALUES(?,?)',c.id,now);
 assert.match((await ask(won)).body,/Giải kiểm thử/);
 assert.match((await ask(won,other)).body,/không có tên/);
 assert.notEqual(entry,second);
 console.log('PASS alternate limits, mixed answers, ticket routing, private receipts, two teams, score and award publication gates.');
}finally{await h.close()}
