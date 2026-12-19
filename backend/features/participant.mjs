import {prepareRoundAdvance} from './round-workflow.mjs';
const MAX_MEMBERS=9; // Plus the authenticated account holder.
const clean=(input,max,min=0)=>{
 if(typeof input!=='string')return null;
 const s=input.trim();
 return s.length>=min&&s.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s)?s:null;
};
const denied=(status,error)=>({status,data:{error}});
export const participantEntryColumns=',application_json,submission_receipt_id,submitted_at,submission_filename';
export function participantEntry(row){
 if(!row)return null;
 const {application_json,submission_receipt_id,submitted_at,...entry}=row;
 let registration=null;
 if(application_json){
  try{registration=JSON.parse(application_json);}catch{/* Legacy or malformed rows must not break reading the entry. */}
 }
 return {...entry,registration,
  registration_receipt:{id:entry.id,received_at:entry.created_at},
  submission_receipt:submission_receipt_id&&Number.isFinite(submitted_at)?{id:submission_receipt_id,received_at:submitted_at}:null};
}
function parseRegistration(body,account){
 const team=clean(body.team,120,1),note=body.note===undefined?'':clean(body.note,1000);
 if(!team||note===null)return null;
 const slogan=body.slogan===undefined?'':clean(body.slogan,55);
 if(slogan===null)return null;
 const members=body.members===undefined?[]:body.members;
 if(!Array.isArray(members)||members.length>MAX_MEMBERS)return null;
 const names=members.map(x=>clean(x,100,1));
 if(names.some(x=>!x||x.includes('@')))return null;
 const unique=new Set(names.map(x=>x.normalize('NFKC').toLowerCase()));
 if(unique.size!==names.length||unique.has(account.handle.normalize('NFKC').toLowerCase()))return null;
 return {team,note,details:{slogan,leader:account.handle,members:names}};
}
export async function registerParticipant({db,contestId,account,body,now,localAcademicDemo=false}){
 const ids=body.inviteIds;
 const verified=ids!==undefined;
 if(verified&&(!Array.isArray(ids)||ids.length>MAX_MEMBERS||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x))||body.members!==undefined))return denied(422,'Danh sách thành viên chưa hợp lệ.');
 const markers=verified&&ids.length?ids.map(()=>'?').join(','):null;
 const claimable=markers?" FROM competition_team_invites ti JOIN accounts a ON a.id=ti.invitee_id WHERE ti.competition_id=? AND ti.leader_id=? AND ti.status='accepted' AND ti.entry_id IS NULL AND ti.id IN ("+markers+") AND NOT EXISTS (SELECT 1 FROM entries busy WHERE busy.competition_id=ti.competition_id AND busy.account_id=ti.invitee_id) AND NOT EXISTS (SELECT 1 FROM competition_team_invites busy WHERE busy.competition_id=ti.competition_id AND busy.invitee_id=ti.invitee_id AND busy.entry_id IS NOT NULL)":'';
 const qualifiers=markers?[contestId,account.id,...ids]:[];
 const members=markers?(await db.prepare('SELECT a.handle'+claimable+' ORDER BY ti.created_at,ti.id').bind(...qualifiers).all()).results.map(x=>x.handle):[];
 if(verified&&members.length!==ids.length)return denied(409,'Tất cả thành viên phải chấp nhận lời mời và chưa có đội trong cuộc thi.');
 const app=parseRegistration(verified?{...body,members}:body,account);
 if(!app)return denied(422,'Tên đội, khẩu hiệu hoặc danh sách thành viên không hợp lệ.');
 const meta=await db.prepare('SELECT configuration,revision FROM competition_organizer WHERE competition_id=?').bind(contestId).first();
 let conf={};try{conf=JSON.parse(meta?.configuration??'{}');}catch{}
 const size=app.details.members.length+1,min=conf.teamMin??1,max=conf.teamMax??10;
 if(size<min||size>max)return denied(422,'Quy mô đội phải từ '+min+' đến '+max+' người.');
 const qs=Array.isArray(conf.questions)?conf.questions:[];
 const answers=body.answers??[];
 if(!Array.isArray(answers)||answers.length!==qs.length||answers.some(x=>!clean(x,900,1)))return denied(422,'Vui lòng trả lời đủ câu hỏi đăng ký.');
 if(qs.length)app.details.answers=qs.map((question,i)=>({question,answer:clean(answers[i],900,1)}));
 const id=crypto.randomUUID();
 // The deadline and published state are checked in the same statement as the write.
 const insert=db.prepare("INSERT INTO entries(id,competition_id,account_id,team,note,created_at,application_json) SELECT ?,id,?,?,?,?,? FROM competitions WHERE id=? AND visibility='published' AND registration_close>? AND owner_id<>? AND COALESCE((SELECT registration_opens_at FROM competition_organizer WHERE competition_id=competitions.id),0)<=? AND COALESCE((SELECT revision FROM competition_organizer WHERE competition_id=competitions.id),0)=? AND NOT EXISTS (SELECT 1 FROM competition_team_invites ti WHERE ti.competition_id=competitions.id AND ti.invitee_id=? AND ti.entry_id IS NOT NULL)"+(markers?' AND (SELECT COUNT(*)'+claimable+')=?':'')+" ON CONFLICT(competition_id,account_id) DO NOTHING")
   .bind(id,account.id,app.team,app.note,now,JSON.stringify(app.details),contestId,now,account.id,now,meta?.revision??0,account.id,...(markers?[...qualifiers,ids.length]:[]));
 const statements=[insert];
 if(markers){
  const link=db.prepare("UPDATE competition_team_invites SET entry_id=?,updated_at=? WHERE competition_id=? AND leader_id=? AND status='accepted' AND entry_id IS NULL AND id IN ("+markers+") AND EXISTS(SELECT 1 FROM entries WHERE id=?)").bind(id,now,contestId,account.id,...ids,id);
  statements.push(link);
 }
 // This freshly generated ID cannot match an earlier registration. Admission
 // is in the same atomic batch as registration and accepted invitation links.
 if(localAcademicDemo&&verified)statements.push(prepareRoundAdvance({db,contest:contestId,entry:id,now,localAcademicDemo:true}));
 const [result]=statements.length>1?await db.batch(statements):[await insert.run()];
 if(!(result.meta?.changes>0))return denied(409,'Đã đăng ký hoặc đã đóng đăng ký.');
 return {status:201,data:{id,receipt:{id,received_at:now}}};
}
export async function submitParticipantLink({db,contestId,entryId,account,body,now}){
 let link;try{link=new URL(clean(body.url,2048,1)??'');}catch{return denied(422,'Link bài nộp không hợp lệ.');}
 if(link.protocol!=='https:'||link.username||link.password||link.href.length>2048)return denied(422,'Chỉ chấp nhận link HTTPS không chứa thông tin đăng nhập.');
 const id=crypto.randomUUID();
 const result=await db.prepare("UPDATE entries SET status='submitted',project_url=?,submission_receipt_id=?,submitted_at=? WHERE id=? AND competition_id=? AND account_id=? AND status='advanced' AND EXISTS (SELECT 1 FROM competitions WHERE id=? AND visibility='published' AND submission_close>? AND COALESCE((SELECT r.starts_at FROM competition_rounds r JOIN competition_organizer co ON co.competition_id=r.competition_id AND co.revision>0 WHERE r.competition_id=competitions.id AND r.submission_kind='link' LIMIT 1),0)<=?)")
   .bind(link.href,id,now,entryId,contestId,account.id,contestId,now,now).run();
 if(!(result.meta?.changes>0))return denied(409,'Không có quyền nộp hoặc đã qua hạn.');
 return {status:200,data:{ok:true,receipt:{id,received_at:now}}};
}
