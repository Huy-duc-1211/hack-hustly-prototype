import {readPdf,filenameFor} from './submission-pdf.mjs';
import {managed,schedule,publishedForTeam} from './grading.mjs';
const id='[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}';
const route=new RegExp('^/api/competitions/('+id+')/round-workflow(?:/('+id+')/entries/('+id+')/(advance|link|pdf|review))?$');
const privateHeaders={'Cache-Control':'private, no-store',Vary:'Cookie'};
const projection='s.round_id,s.entry_id,s.status,s.receipt_id,s.submitted_at,s.submission_url,s.submission_filename,s.review,s.reviewed_at';
const clean=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=n?x.trim():null;
const checkedURL=x=>{
 try{const v=new URL(clean(x,2048)??'');return v.protocol==='https:'&&!v.username&&!v.password&&v.href.length<=2048?v.href:null;}catch{return null;}
};
// Both paths create the same round admission and update the same entry summary.
// The local demo still requires the authentic organizer and exact two-round template.
export function prepareRoundAdvance({db,contest,round,entry,owner,now,localAcademicDemo=false}){
 const gate=localAcademicDemo?
  " AND x.position=1 AND x.name='Hồ sơ và CV' AND x.submission_kind='link' AND c.title='Academic AI Hackathon 2026' AND EXISTS(SELECT 1 FROM accounts a WHERE a.id=c.owner_id AND a.handle='btc-lab') AND EXISTS(SELECT 1 FROM competition_rounds proposal WHERE proposal.competition_id=c.id AND proposal.position=2 AND proposal.name='Nộp proposal' AND proposal.submission_kind='link') AND (SELECT COUNT(*) FROM competition_rounds all_rounds WHERE all_rounds.competition_id=c.id)=2"
  :" AND x.id=? AND c.owner_id=?";
 return db.prepare("INSERT INTO round_entry_state(competition_id,round_id,entry_id,status,advanced_at) SELECT x.competition_id,x.id,e.id,'advanced',? FROM competition_rounds x JOIN competitions c ON c.id=x.competition_id JOIN round_workflow_competitions w ON w.competition_id=c.id JOIN entries e ON e.competition_id=x.competition_id AND e.id=? WHERE x.competition_id=? AND c.visibility='published' AND NOT EXISTS(SELECT 1 FROM competition_result_release WHERE competition_id=c.id) AND (x.position=1 OR EXISTS(SELECT 1 FROM competition_rounds predecessor JOIN round_entry_state previous ON previous.competition_id=x.competition_id AND previous.round_id=predecessor.id AND previous.entry_id=e.id AND previous.status='reviewed' WHERE predecessor.competition_id=x.competition_id AND predecessor.position=x.position-1))"+gate+" ON CONFLICT DO NOTHING").bind(now,entry,contest,...(localAcademicDemo?[]:[round,owner]));
}
export async function handleRoundWorkflow(ctx){
 const {db,user,p,verb,req,now,readBody,json,err}=ctx;
 const m=route.exec(p);if(!m)return null;
 if(!user)return err(401,'Hãy đăng nhập để xem vòng thi.');
 const [,contest,round,entry,action]=m;
 const event=await db.prepare('SELECT c.owner_id,c.visibility FROM competitions c JOIN round_workflow_competitions f ON f.competition_id=c.id WHERE c.id=? AND c.v47_sample_key IS NULL').bind(contest).first();
 if(!event)return err(404,'Cuộc thi chưa sử dụng luồng nhiều vòng.');
 const owner=event.owner_id===user.id;
 const auth=owner?null:await db.prepare('SELECT e.id,e.account_id FROM entries e WHERE e.competition_id=? AND (e.account_id=? OR EXISTS(SELECT 1 FROM competition_team_invites i WHERE i.competition_id=e.competition_id AND i.entry_id=e.id AND i.invitee_id=?))').bind(contest,user.id,user.id).first();
 if(!owner&&!auth)return err(404,'Không tìm thấy đội trong cuộc thi.');
 const leader=auth?.account_id===user.id;
 if(!round){
  if(verb!=='GET')return err(405,'Chỉ đọc.');
  // Never return registration answers, private notes or stored BLOBs.
  const rounds=(await db.prepare('SELECT id,position,name,description,starts_at,ends_at,submission_kind FROM competition_rounds WHERE competition_id=? ORDER BY position').bind(contest).all()).results;
  const query='SELECT '+projection+' FROM round_entry_state s WHERE s.competition_id=?'+(owner?'':' AND s.entry_id=?')+' ORDER BY s.advanced_at DESC LIMIT 800';
  const rows=(await db.prepare(query).bind(contest,...(owner?[]:[auth.id])).all()).results;
  const results=!owner&&managed(rounds)?await publishedForTeam(db,contest,auth.id,rounds):[];
  return json({viewer:user.handle,owner,leader,rounds,entries:rows,results},200,privateHeaders);
 }
 if(!owner&&entry!==auth?.id)return err(404,'Không tìm thấy đội trong vòng thi.');
 if(action==='pdf'&&verb==='GET'){
  const f=await db.prepare('SELECT submission_pdf,submission_filename FROM round_entry_state WHERE competition_id=? AND round_id=? AND entry_id=?').bind(contest,round,entry).first();
  if(!f?.submission_pdf)return err(404,'Không tìm thấy bài PDF của vòng này.');
  const name=encodeURIComponent(f.submission_filename||'bai-nop.pdf').replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  return new Response(new Uint8Array(f.submission_pdf),{headers:{...privateHeaders,'Content-Type':'application/pdf','Content-Disposition':"attachment; filename=bai-nop.pdf; filename*=UTF-8''"+name,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"}});
 }
 if(verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 const stages=(await db.prepare('SELECT id,name,submission_kind FROM competition_rounds WHERE competition_id=? ORDER BY position').bind(contest).all()).results;
 const graded=managed(stages);
 if(graded){
  if(action==='link')return err(422,'Vòng này nhận một PDF.');
  if(action==='review'||action==='advance'&&round!==stages[0].id)return err(owner?409:403,'Dùng bảng điểm và công bố kết quả vòng thi.');
  if(await db.prepare('SELECT 1 FROM grading_lists WHERE competition_id=? AND round_id=? AND published IS NOT NULL').bind(contest,round).first()){
   // An outstanding upload can reset the connection before the browser gets the
   // rejection. Finish reading the leader's bounded PDF, without ever storing it.
   if(action==='pdf'&&leader)await readPdf(req);
   return err(409,'Đã công bố kết quả.');
  }
 }
 if(action==='advance'){
  if(!owner)return err(403,'Chỉ ban tổ chức được chuyển vòng.');
  const r=await prepareRoundAdvance({db,contest,round,entry,owner:user.id,now}).run();
  return r.meta?.changes?json({ok:true},201):err(409,'Chưa hoàn thành vòng trước hoặc đội đã vào vòng này.');
 }
 if(action==='review'){
  if(!owner)return err(403,'Chỉ ban tổ chức được nhận xét.');
  const input=clean((await readBody(req)).review,2000);
  if(!input)return err(422,'Nhập nhận xét từ 1 đến 2.000 ký tự.');
  const r=await db.prepare("UPDATE round_entry_state SET status='reviewed',review=?,reviewed_at=? WHERE competition_id=? AND round_id=? AND entry_id=? AND NOT EXISTS(SELECT 1 FROM competition_result_release WHERE competition_id=?) AND (status='submitted' OR (status='advanced' AND EXISTS(SELECT 1 FROM competition_rounds WHERE competition_id=? AND id=? AND submission_kind='none' AND ends_at<=?)))").bind(input,now,contest,round,entry,contest,contest,round,now).run();
  return r.meta?.changes?json({ok:true}):err(409,'Chưa có bài hợp lệ hoặc vòng không nhận bài chưa kết thúc.');
 }
 if(!leader)return err(403,'Chỉ trưởng đội được nộp bài.');
 const isPdf=action==='pdf', bytes=isPdf?await readPdf(req):null,filename=isPdf?filenameFor(req):null;
 const url=isPdf?null:checkedURL((await readBody(req)).url);
 if(!isPdf&&!url)return err(422,'Chỉ nhận liên kết HTTPS hợp lệ.');
 const receipt=crypto.randomUUID();
 const r=await db.prepare("UPDATE round_entry_state SET status='submitted',receipt_id=?,submitted_at=?,submission_url=?,submission_pdf=?,submission_filename=? WHERE competition_id=? AND round_id=? AND entry_id=? AND status='advanced' AND EXISTS(SELECT 1 FROM competition_rounds x JOIN competitions c ON c.id=x.competition_id JOIN entries e ON e.id=? AND e.competition_id=c.id AND e.account_id=? WHERE x.competition_id=? AND x.id=? AND x.submission_kind='link' AND x.starts_at<=? AND x.ends_at>? AND c.visibility='published' AND NOT EXISTS(SELECT 1 FROM competition_result_release WHERE competition_id=c.id)) AND NOT EXISTS(SELECT 1 FROM grading_lists WHERE competition_id=? AND round_id=? AND published IS NOT NULL)").bind(receipt,now,url,bytes,filename,contest,round,entry,entry,user.id,contest,round,now,now,contest,round).run();
 if(r.meta?.changes&&graded&&isPdf)schedule({...ctx,contest},round,entry,receipt);
 return r.meta?.changes?json({ok:true,receipt:{id:receipt,received_at:now}},201):err(409,'Chưa thể nộp bài cho vòng này.');
}
