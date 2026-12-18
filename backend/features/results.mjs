const clean=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=max?x.trim():null;
export async function handleResults({db,user,now,p,verb,json,err,readBody,req}){
 const m=p.match(/^\/api\/competitions\/([a-f0-9-]{36})\/(survey|feedback|certificates)(?:\/([a-f0-9-]{36}))?$/);
 if(!m)return null;
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 const expected=req.headers.get('X-Hustly-Viewer');
 if(expected!==null&&expected!==user.handle)return err(409,'Tài khoản đang đăng nhập đã thay đổi.');
 const [,id,kind,entryId]=m;
 const contest=await db.prepare('SELECT id,owner_id,title,organization FROM competitions WHERE id=?').bind(id).first();
 if(!contest)return err(404,'Không tìm thấy cuộc thi.');
 const owner=contest.owner_id===user.id;
 const entry=owner?null:await db.prepare('SELECT id,team,status FROM entries WHERE competition_id=? AND account_id=?').bind(id,user.id).first();
 if(!owner&&!entry)return err(403,'Chỉ ban tổ chức và đội đã đăng ký mới xem được.');
 if(kind!=='certificates'&&entryId)return err(404,'Không tìm thấy.');
 if(kind==='survey'){
  if(verb==='GET'){
   const question=await db.prepare('SELECT question FROM competition_survey WHERE competition_id=?').bind(id).first();
   return json({question:question?.question??null});
  }
  if(!owner)return err(403,'Chỉ ban tổ chức được đặt câu hỏi.');
  const b=await readBody(req),question=clean(b.question,350);
  if(!question)return err(422,'Câu hỏi phải có từ 1 đến 350 ký tự.');
  const current=await db.prepare('SELECT question FROM competition_survey WHERE competition_id=?').bind(id).first();
  if(current){
   const answers=await db.prepare('SELECT 1 AS found FROM competition_feedback WHERE competition_id=? LIMIT 1').bind(id).first();
   if(answers&&current.question!==question)return err(409,'Đã có phản hồi; không thể đổi câu hỏi của khảo sát này.');
  }
  const saved=await db.prepare('INSERT INTO competition_survey(competition_id,question,updated_at) VALUES(?,?,?) ON CONFLICT(competition_id) DO UPDATE SET question=excluded.question,updated_at=excluded.updated_at WHERE competition_survey.question=excluded.question OR NOT EXISTS (SELECT 1 FROM competition_feedback WHERE competition_id=competition_survey.competition_id)').bind(id,question,now).run();
  return saved.meta?.changes?json({ok:true}):err(409,'Đã có phản hồi; không thể đổi câu hỏi.');
 }
 if(kind==='feedback'){
  if(verb==='GET'){
   if(owner){
    const rows=await db.prepare('SELECT f.answer,f.updated_at FROM competition_feedback f WHERE f.competition_id=? ORDER BY f.updated_at DESC LIMIT 150').bind(id).all();
    return json({answers:rows.results});
   }
   const row=await db.prepare('SELECT answer FROM competition_feedback WHERE competition_id=? AND entry_id=?').bind(id,entry.id).first();
   return json({answer:row?.answer??null});
  }
  if(owner)return err(403,'Ban tổ chức không gửi phản hồi với tư cách đội thi.');
  const b=await readBody(req),answer=clean(b.answer,2000);
  if(!answer)return err(422,'Phản hồi phải có từ 1 đến 2.000 ký tự.');
  const write=await db.prepare('INSERT INTO competition_feedback (competition_id,entry_id,answer,updated_at) SELECT competition_id,?,?,? FROM competition_survey WHERE competition_id=? ON CONFLICT(competition_id,entry_id) DO UPDATE SET answer=excluded.answer,updated_at=excluded.updated_at').bind(entry.id,answer,now,id).run();
  return write.meta?.changes?json({ok:true}):err(409,'Cuộc thi chưa mở khảo sát.');
 }
 if(verb==='GET'){
  if(entryId)return err(404,'Không tìm thấy.');
  if(owner){
   const rows=await db.prepare('SELECT c.id,c.entry_id,c.label,c.issued_at,e.team FROM competition_certificates c JOIN entries e ON e.id=c.entry_id WHERE c.competition_id=? ORDER BY c.issued_at DESC').bind(id).all();
   return json({certificates:rows.results});
  }
  const certificate=await db.prepare('SELECT id,label,issued_at FROM competition_certificates WHERE competition_id=? AND entry_id=?').bind(id,entry.id).first();
  return json({certificate:certificate?{...certificate,team:entry.team,competition:contest.title,issuer:contest.organization}:null});
 }
 if(!owner)return err(403,'Chỉ ban tổ chức được cấp chứng nhận.');
 if(!entryId)return err(422,'Chưa chọn đội thi.');
 const b=await readBody(req),label=clean(b.label,100);
 if(!label)return err(422,'Tên chứng nhận không hợp lệ.');
 const issued=crypto.randomUUID();
 const result=await db.prepare("INSERT INTO competition_certificates (id,competition_id,entry_id,label,issued_at) SELECT ?,competition_id,id,?,? FROM entries WHERE id=? AND competition_id=? AND status='reviewed' ON CONFLICT(competition_id,entry_id) DO NOTHING").bind(issued,label,now,entryId,id).run();
 return result.meta?.changes?json({id:issued},201):err(409,'Đội cần được nhận xét trước hoặc đã có chứng nhận.');
}
