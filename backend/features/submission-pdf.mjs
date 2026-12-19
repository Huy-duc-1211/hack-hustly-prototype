export const filenameFor=req=>{
 let name;try{name=decodeURIComponent(req.headers.get('X-Hustly-Filename')??'bai-nop.pdf');}catch{return 'bai-nop.pdf';}
 name=name.replace(/[\x00-\x1f\x7f/\\]/g,'').trim().slice(0,100).replace(/\.pdf$/i,'');
 return (name||'bai-nop')+'.pdf';
};
export async function readPdf(req,megabytes=1){
 const limit=megabytes*1048576;
 const media=req.headers.get('Content-Type')?.split(';')[0].toLowerCase();
 if(media!=='application/pdf')throw [415,'Chỉ nhận tệp PDF.'];
 const declared=Number(req.headers.get('Content-Length')??0);
 if(declared>limit)throw [413,'PDF tối đa '+megabytes+' MB.'];
 const read=req.body?.getReader();if(!read)throw [400,'Chưa có tệp.'];
 const chunks=[];let n=0;
 for(;;){
  const {value,done}=await read.read();if(done)break;
  n+=value.byteLength;
  if(n>limit){await read.cancel();throw [413,'PDF tối đa '+megabytes+' MB.'];}
  chunks.push(value);
 }
 const out=new Uint8Array(n);let cursor=0;
 for(const chunk of chunks){out.set(chunk,cursor);cursor+=chunk.byteLength;}
 if(n<8||String.fromCharCode(...out.slice(0,5))!=='%PDF-')throw [422,'Tệp không có định dạng PDF hợp lệ.'];
 return out;
}
export async function handlePdf({db,user,now,p,verb,req,json,err}){
 const m=p.match(/^\/api\/competitions\/([a-f0-9-]{36})\/entries\/([a-f0-9-]{36})\/pdf$/);
 if(!m)return null;
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 const [,contestId,entryId]=m;
 const check=await db.prepare('SELECT e.account_id,c.owner_id,EXISTS(SELECT 1 FROM competition_team_invites i WHERE i.entry_id=e.id AND i.competition_id=e.competition_id AND i.invitee_id=?) AS member FROM entries e JOIN competitions c ON c.id=e.competition_id WHERE e.id=? AND e.competition_id=?').bind(user.id,entryId,contestId).first();
 if(!check||(!check.member&&![check.account_id,check.owner_id].includes(user.id)))return err(404,'Không tìm thấy bài nộp.');
 if(verb==='GET'){
  const row=await db.prepare('SELECT submission_pdf,submission_filename FROM entries WHERE id=? AND competition_id=?').bind(entryId,contestId).first();
  if(!row?.submission_pdf)return err(404,'Không tìm thấy tệp PDF.');
  const name=encodeURIComponent(row.submission_filename??'bai-nop.pdf').replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  return new Response(new Uint8Array(row.submission_pdf),{headers:{
   'Content-Type':'application/pdf','Content-Disposition':"attachment; filename=bai-nop.pdf; filename*=UTF-8''"+name,
   'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"
  }});
 }
 if(verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 if(check.account_id!==user.id)return err(403,'Chỉ đội thi được nộp bài.');
 if(await db.prepare('SELECT 1 FROM round_workflow_competitions WHERE competition_id=?').bind(contestId).first())return err(409,'Hãy nộp PDF trong đúng vòng thi.');
 const bytes=await readPdf(req),receipt=crypto.randomUUID();
 const r=await db.prepare("UPDATE entries SET status='submitted',submission_pdf=?,submission_filename=?,submission_receipt_id=?,submitted_at=? WHERE id=? AND competition_id=? AND account_id=? AND status='advanced' AND EXISTS (SELECT 1 FROM competitions WHERE id=? AND visibility='published' AND submission_close>? AND COALESCE((SELECT r.starts_at FROM competition_rounds r JOIN competition_organizer co ON co.competition_id=r.competition_id AND co.revision>0 WHERE r.competition_id=competitions.id AND r.submission_kind='link' LIMIT 1),0)<=?)").bind(bytes,filenameFor(req),receipt,now,entryId,contestId,user.id,contestId,now,now).run();
 if(!r.meta?.changes)return err(409,'Không có quyền nộp hoặc cuộc thi chưa mở / đã qua hạn.');
 return json({ok:true,receipt:{id:receipt,received_at:now}});
}
