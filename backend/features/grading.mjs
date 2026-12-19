import {readPdf,filenameFor} from './submission-pdf.mjs';
import {rubricDraft,validateRubric,assess} from './grading-rubric.mjs';
const all=async q=>(await q.all()).results;
const changed=r=>r.meta?.changes>0;
const closed='Đã công bố hoặc dữ liệu vừa thay đổi. Hãy tải lại.';
const current=`SELECT * FROM grading_current WHERE competition_id=? AND round_id=?`;
const editable=`NOT EXISTS(SELECT 1 FROM grading_lists WHERE competition_id=? AND round_id=? AND published IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM competition_result_release WHERE competition_id=?)`;
const active=`SELECT * FROM grading_active WHERE competition_id=? AND round_id=? AND entry_id=?`;
const delay=()=>new Promise(resolve=>setTimeout(resolve,0));
export function managed(rounds){
 return rounds.length>1&&rounds.every(r=>r.submission_kind==='link'&&rubricDraft(r.name));
}

async function runGrade(ctx,round,entry,receipt,retry=false){
 const {db,contest,env}=ctx;
 const config=await db.prepare(current).bind(contest,round).first();
 if(!config?.confirmed)return;
 const args=[contest,round,entry,receipt,config.version],now=Date.now();
 const claim=await db.prepare(`INSERT INTO grading_results(competition_id,round_id,entry_id,receipt,version,state,updated)
 SELECT ?,?,?,?,?,'running',? WHERE EXISTS(SELECT 1 FROM round_entry_state WHERE competition_id=? AND round_id=? AND entry_id=? AND receipt_id=?)
 AND `+editable+` ON CONFLICT DO UPDATE SET state='running',updated=excluded.updated
 WHERE confirmed IS NULL AND ?=1 AND (state IN ('failed','unreadable') OR (state='running' AND updated<?))`)
 .bind(...args,now,contest,round,entry,receipt,contest,round,contest,+retry,now-90000).run();
 if(!changed(claim))return;
 let state='failed',data=null;
 try{
  const file=await db.prepare('SELECT submission_pdf FROM round_entry_state WHERE competition_id=? AND round_id=? AND entry_id=? AND receipt_id=?').bind(...args.slice(0,4)).first();
  if(!env.readGradingPDF)throw Error('PDF reader unavailable');
  const pages=await env.readGradingPDF(file.submission_pdf);
  if(!pages?.length||pages.some(p=>!p.trim()))state='unreadable';
  else{
   data=await assess(env.AI,JSON.parse(config.rubric),pages);
   state=data?.results.some(x=>x.quote)?'ready':'manual';
  }
 }catch{state='failed'}
 await db.prepare(`UPDATE grading_results SET state=?,updated=?,evidence=? WHERE competition_id=? AND round_id=? AND entry_id=? AND receipt=? AND version=? AND updated=? AND state='running'`)
  .bind(state,Date.now(),data?JSON.stringify(data):null,...args,now).run();
}
export function schedule(ctx,r,e,receipt,retry=false){
 const task=delay().then(()=>runGrade(ctx,r,e,receipt,retry)).catch(()=>console.error('Grading job could not complete'));
 ctx.waitUntil?.(task);
}
export async function publishedForTeam(db,c,e,rounds){
 const rows=await all(db.prepare(`SELECT l.round_id,EXISTS(SELECT 1 FROM json_each(l.selected) WHERE value=?) AS chosen,
 json_extract(g.confirmed,'$.score') AS score FROM grading_lists l LEFT JOIN grading_active g ON g.competition_id=l.competition_id
 AND g.round_id=l.round_id AND g.entry_id=? WHERE l.competition_id=? AND l.published IS NOT NULL`).bind(e,e,c));
 return rows.map(r=>({...r,final:rounds.at(-1)?.id===r.round_id}));
}
async function documents({db,req,user,verb,json,err},id){
 if(!id&&verb==='POST'){
  const file=await readPdf(req,10),name=filenameFor(req),key=crypto.randomUUID();
  const statements=[db.prepare('INSERT INTO grading_files(id,owner,name,created_at) VALUES(?,?,?,?)').bind(key,user.id,name,Date.now())];
  for(let i=0;i<file.length;i+=1048576)statements.push(db.prepare('INSERT INTO grading_file_parts VALUES(?,?,?)').bind(key,i,file.slice(i,i+1048576)));
  await db.batch(statements);
  return json({id:key,name},201);
 }
 if(!id||verb!=='GET')return err(405,'Phương thức không hỗ trợ.');
 const f=await db.prepare('SELECT name FROM grading_files WHERE id=? AND owner=?').bind(id,user.id).first();
 if(!f)return err(404,'Không tìm thấy tài liệu.');
 const parts=await all(db.prepare('SELECT bytes FROM grading_file_parts WHERE file_id=? ORDER BY part').bind(id));
 return new Response(new Blob(parts.map(x=>new Uint8Array(x.bytes))),{headers:{'Content-Type':'application/pdf','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(f.name)}});
}
async function dashboard(db,c,json,roundQuery){
 // Use a single owner-authorized D1 snapshot for all counts and marks.
 const [rounds,configs,lists,teams,marks,files]=(await db.batch([
  roundQuery,
  db.prepare(`SELECT r.*,f.name AS filename FROM grading_current r LEFT JOIN grading_files f ON f.id=r.file_id WHERE r.competition_id=? ORDER BY r.round_id`).bind(c),
  db.prepare('SELECT * FROM grading_lists WHERE competition_id=? ORDER BY round_id').bind(c),
  db.prepare(`SELECT e.id,e.team,e.status,
   (e.submission_receipt_id IS NOT NULL OR e.project_url IS NOT NULL OR e.status IN ('submitted','reviewed')) AS submitted,
   1+COALESCE(json_array_length(e.application_json,'$.members'),0) AS people
   FROM entries e WHERE competition_id=? ORDER BY e.created_at,e.id`).bind(c),
  db.prepare(`SELECT s.round_id,s.entry_id,s.receipt_id,s.submission_filename,g.state,g.updated,json_extract(g.evidence,'$.score') AS score,
   json_extract(g.confirmed,'$.score') AS official FROM round_entry_state s LEFT JOIN grading_active g USING(competition_id,round_id,entry_id)
   WHERE s.competition_id=? ORDER BY s.round_id,s.entry_id`).bind(c),
  db.prepare('SELECT id,name FROM grading_files WHERE competition_id=? ORDER BY created_at DESC LIMIT 1').bind(c)
 ])).map(row=>row.results);
 const file=files[0]??null;
 return json({managed:managed(rounds),teams,marks,file,configs:configs.map(x=>({...x,rubric:JSON.parse(x.rubric)})),
  lists:lists.map(x=>({...x,selected:JSON.parse(x.selected)}))});
}
export async function handleGrading(ctx){
 const {p,db,user,verb,req,json,err,readBody,now}=ctx;
 const doc=p.match(/^\/api\/grading\/files(?:\/([a-f0-9-]{36}))?$/);
 const m=p.match(/^\/api\/competitions\/([a-f0-9-]{36})\/grading$/);
 if(!doc&&!m)return null;
 if(!user)return err(401,'Cần đăng nhập.');
 if(doc)return documents(ctx,doc[1]);
 const c=ctx.contest=m[1];
 const event=await db.prepare('SELECT owner_id,visibility FROM competitions WHERE id=? AND v47_sample_key IS NULL').bind(c).first();
 if(!event||event.owner_id!==user.id)return err(403,'Chỉ BTC cuộc thi được xem bảng chấm.');
 const roundQuery=db.prepare(`SELECT r.* FROM competition_rounds r JOIN round_workflow_competitions w USING(competition_id) WHERE r.competition_id=? ORDER BY position`).bind(c);
 if(verb==='GET')return dashboard(db,c,json,roundQuery);
 const rounds=await all(roundQuery);
 const b=await readBody(req,60000),r=b.round,e=b.entry;
 if(b.action==='attach'&&typeof b.file==='string'){
  const ok=await db.prepare('UPDATE grading_files SET competition_id=? WHERE id=? AND owner=? AND (competition_id IS NULL OR competition_id=?)').bind(c,b.file,user.id,c).run();
  return changed(ok)?json({ok:true}):err(403,'Không thể gắn tệp này.');
 }
 const round=rounds.find(x=>x.id===r);
 if(!round||!managed(rounds))return err(422,'Cần vòng nhận CV hoặc proposal riêng.');
 if(b.action==='detail'){
  const row=await db.prepare(active).bind(c,r,e).first();
  return json({evidence:JSON.parse(row?.evidence||'null'),confirmed:JSON.parse(row?.confirmed||'null'),receipt:row?.receipt,version:row?.version});
 }
 const config=await db.prepare(current).bind(c,r).first();
 const list=await db.prepare('SELECT * FROM grading_lists WHERE competition_id=? AND round_id=?').bind(c,r).first();
 if(b.action==='publish'&&list?.published)return json({published:list.published});
 if(event.visibility!=='published'||list?.published||b.version!==(config?.version||0))return err(409,closed);
 const guard=[c,r,c];
 if(b.action==='rubric'){
  const val=validateRubric(b.rubric,rubricDraft(round.name).kind),file=b.file||null;
  if(file&&!await db.prepare('SELECT 1 FROM grading_files WHERE id=? AND owner=? AND (competition_id IS NULL OR competition_id=?)').bind(file,user.id,c).first())return err(403,'Không có quyền dùng PDF này.');
  if(config&&await db.prepare('SELECT 1 FROM grading_active WHERE competition_id=? AND round_id=? AND confirmed IS NOT NULL').bind(c,r).first())return err(409,'Rubric đã có điểm BTC xác nhận.');
  const v=b.version+1;
  const statements=[];
  if(file)statements.push(db.prepare('UPDATE grading_files SET competition_id=? WHERE id=? AND owner=? AND competition_id IS NULL').bind(c,file,user.id));
  statements.push(db.prepare(`INSERT INTO grading_rubrics SELECT ?,?,?,?,?,? WHERE `+editable+`
   AND COALESCE((SELECT version FROM grading_current WHERE competition_id=? AND round_id=?),0)=?
   AND NOT EXISTS(SELECT 1 FROM grading_active WHERE competition_id=? AND round_id=? AND confirmed IS NOT NULL)
   AND (? IS NULL OR EXISTS(SELECT 1 FROM grading_files WHERE id=? AND competition_id=? AND owner=?)) ON CONFLICT DO NOTHING`)
    .bind(c,r,v,JSON.stringify(val),+(b.confirmed===true),file,...guard,c,r,b.version,c,r,file,file,c,user.id));
  if(!changed((await db.batch(statements)).at(-1)))return err(409,closed);
  if(b.confirmed===true){
   const submissions=await all(db.prepare('SELECT entry_id,receipt_id FROM round_entry_state WHERE competition_id=? AND round_id=? AND submission_pdf IS NOT NULL').bind(c,r));
   for(const row of submissions)schedule(ctx,r,row.entry_id,row.receipt_id);
  }
  return json({version:v});
 }
 if(!config?.confirmed)return err(409,'Chưa xác nhận rubric.');
 const version=config.version;
 if(b.action==='retry'||b.action==='confirm'){
  const row=await db.prepare('SELECT receipt_id,submission_filename FROM round_entry_state WHERE competition_id=? AND round_id=? AND entry_id=?').bind(c,r,e).first();
  if(!row?.submission_filename||row.receipt_id!==b.receipt)return err(409,closed);
  if(b.action==='retry'){schedule(ctx,r,e,row.receipt_id,true);return json({ok:true});}
  const rubric=JSON.parse(config.rubric);
  if(!Array.isArray(b.scores)||b.scores.length!==rubric.rows.length||b.scores.some((v,i)=>!Number.isInteger(v)||v<0||v>rubric.rows[i].weight))return err(422,'Điểm từng tiêu chí phải nằm trong thang điểm.');
  const confirmation={scores:b.scores,score:b.scores.reduce((n,v)=>n+v,0)};
  const q=await db.prepare(`UPDATE grading_results SET confirmed=? WHERE competition_id=? AND round_id=? AND entry_id=? AND receipt=? AND version=? AND state<>'running'
    AND EXISTS(SELECT 1 FROM grading_active WHERE competition_id=? AND round_id=? AND entry_id=? AND receipt=? AND version=?) AND `+editable)
    .bind(JSON.stringify(confirmation),c,r,e,b.receipt,version,c,r,e,b.receipt,version,...guard).run();
  return changed(q)?json(confirmation):err(409,closed);
 }
 if(b.action==='select'){
  if(!Array.isArray(b.selected)||new Set(b.selected).size!==b.selected.length||b.selected.some(x=>typeof x!=='string'))return err(422,'Danh sách không hợp lệ.');
  const selected=JSON.stringify(b.selected),revision=crypto.randomUUID();
  const q=await db.prepare(`INSERT INTO grading_lists(competition_id,round_id,version,revision,selected) SELECT ?,?,?,?,? WHERE `+editable+`
    AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM grading_active g WHERE g.competition_id=? AND g.round_id=? AND g.version=? AND g.entry_id=j.value AND g.confirmed IS NOT NULL))
    AND EXISTS(SELECT 1 FROM grading_current WHERE competition_id=? AND round_id=? AND version=?)
    ON CONFLICT DO UPDATE SET version=excluded.version,revision=excluded.revision,selected=excluded.selected WHERE published IS NULL AND revision=?`)
   .bind(c,r,version,revision,selected,...guard,selected,c,r,version,c,r,version,b.revision||'').run();
  return changed(q)?json({revision}):err(409,'Cần xác nhận điểm của đội được chọn và kiểm tra phiên bản danh sách.');
 }
 if(b.action==='publish'){
  if(!list||list.version!==version||list.revision!==b.revision)return err(409,closed);
  try{
   const q=await db.prepare(`UPDATE grading_lists SET published=? WHERE competition_id=? AND round_id=? AND revision=? AND version=? AND `+editable+`
    AND EXISTS(SELECT 1 FROM grading_current WHERE competition_id=? AND round_id=? AND version=?)
    AND NOT EXISTS(SELECT 1 FROM round_entry_state s WHERE s.competition_id=? AND s.round_id=? AND s.receipt_id IS NOT NULL
     AND NOT EXISTS(SELECT 1 FROM grading_active a WHERE a.competition_id=s.competition_id AND a.round_id=s.round_id AND a.entry_id=s.entry_id AND a.confirmed IS NOT NULL))
    AND NOT EXISTS(SELECT 1 FROM competition_rounds prior WHERE prior.competition_id=? AND prior.position<? AND NOT EXISTS
     (SELECT 1 FROM grading_lists l WHERE l.round_id=prior.id AND l.competition_id=prior.competition_id AND l.published IS NOT NULL))`)
    .bind(now,c,r,b.revision,version,...guard,c,r,version,c,r,c,round.position).run();
   if(changed(q))return json({published:now});
   const done=await db.prepare('SELECT published FROM grading_lists WHERE competition_id=? AND round_id=?').bind(c,r).first();
   if(done?.published)return json({published:done.published});
  }catch{return err(409,'Công bố không thành công. Không thay đổi quyền đi tiếp.')}
  return err(409,'Kiểm tra danh sách, điểm các bài đã nộp và kết quả vòng trước.');
 }
 return err(422,'Thao tác không hợp lệ.');
}
