import {teamAnswer,ruleAnswer,prerequisite,privateTopic} from './chat-answers.mjs';
import A from './ai-engine.mjs';
import {parseRules,matchSource,review} from './ai-model.mjs';
import {rememberAnswer,evidenceWrite,ruleImpact,lastChange,updates,acknowledge,roundGuidance} from './ai-impact.mjs';

const uuid='[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}';
const route=new RegExp('^/api/competitions/('+uuid+')/ai/(inbox|rules|ask|reply|approve|revoke|review|scores|impact|apply-change|acknowledge)$');
const localTime=ms=>{
 if(!ms)return null;
 const [date,time]=new Date(ms+7*3600000).toISOString().slice(0,16).split('T');
 return {date,time};
};
const stamp=at=>at.date.split('-').reverse().join('/')+' '+at.time;
const sameTime=(a,b)=>!a||!!b&&a.date===b.date&&(!a.time||a.time===b.time);
const isPrivate=x=>A.personal(x)||!A.safe(x)||/\b(cccd|cmnd|stk|ma sinh vien|ma so|ho ten|email cua|ten that|dia chi nha|mat khau|dien thoai|zalo|lien he toi|chi rieng|doi cua em|ma doi|doi cua minh)\b/.test(A.norm(x))||/\d{7,}|@\w|https?:\/\//i.test(x);
const sensitive=x=>/\b(ngay sinh|nam sinh|tuoi|gioi tinh|dan toc|chung toc|quoc tich|ton giao|hon nhan|khu yet tat|khuyet tat|ngoai hinh|gioi nam|gioi nu|gender|religion|age|ethnicity)\b/.test(A.norm(x));
const privacyReason=(q,a)=>privateTopic(q)||isPrivate(q)||isPrivate(a)||/diem (doi|nhom|bai|em)|ket qua (cua )?(doi|nhom) (em|minh)|nhan xet (bai|cho)|da nhan duoc (cv|bai)|trang thai (dang ky|ho so)|ho so cua|bien nhan/.test(A.norm(q+' '+a))?'Thông tin riêng hoặc nhạy cảm. Không chia sẻ.':A.draftFAQ(q,a).reason;

// Only content for the selected round enters retrieval. Use the current
// competition configuration on every request, including legacy competitions.
async function knowledge({db,id,base,rounds,scope,digest,now}){
 const meta=JSON.parse(base.configuration||'{}');
 const rows=(await db.prepare("SELECT scope,source,updated_at FROM ai_rules WHERE competition_id=? AND scope IN ('',?) ORDER BY scope").bind(id,scope).all()).results;
 const general=rows.find(x=>!x.scope)?.source||'';
 const supplement=scope?rows.find(x=>x.scope===scope)?.source||'':'';
 const current=rounds.find(r=>r.id===scope);
 const notices=(await db.prepare("SELECT title,message FROM announcements WHERE competition_id=? AND audience='public' AND publish_at<=? ORDER BY publish_at DESC,id LIMIT 10").bind(id,now).all()).results;
 const records=(await db.prepare('SELECT title,details AS description FROM competition_prizes WHERE competition_id=? ORDER BY created_at,id').bind(id).all()).results;
 const prizes=[...(meta.prizes||[]),...records.filter(x=>!(meta.prizes||[]).some(p=>p.title===x.title))];
 const version=await digest(JSON.stringify([base,rounds,rows,scope,notices,prizes]));
 const parsed=A.extract(general,{separateRubrics:true});
 const start=localTime(base.registration_opens_at),end=localTime(base.registration_close);
 const min=meta.teamMin||1,max=meta.teamMax||10;
 const matched=parsed.rounds.find(x=>A.norm(x.name)===A.norm(current?.name));
 const src=roundGuidance(current?.description,matched?.desc,supplement);
 const extra=A.extract(supplement);
 const roundEnd=localTime(current?.ends_at);
 const ownDeadline=A.lines(supplement).filter(s=>/han nop|het han|deadline|nhan bai den/.test(A.norm(s)))
  .flatMap(line=>A.dateList(line).slice(-1));
 const roundConflict=!!current&&(!sameTime(matched?.end,roundEnd)||!sameTime(extra.rounds[0]?.end,roundEnd)||ownDeadline.some(at=>!sameTime(at,roundEnd)));
 const cut=x=>{
  const lines=String(x||'').split(/\r?\n/);
  // Imported booklets can prefix headings with a section number ("04 Vòng 1").
  // Keep event-level facts, never a different round's limits or rubric heading.
  const at=lines.findIndex(line=>/^(?:\d+ )?(?:(?:vong|round) \d+\b|ten vong thi\b|tieu chi cham\b|rubric\b)/.test(A.norm(line))||
   /^(?:\d+[.)]?\s+)?(?:vòng|round)\s+\S+.*:/iu.test(line.trim()));
  return lines.slice(0,at<0?lines.length:at).filter(line=>!sectionHeading(line)).join('\n');
 };
 const event={id,version,min,max,prizes,sizes:parsed.sizes||[min,max],location:meta.location,
  teamSource:parsed.teamSource||'Cấu hình đội thi · '+min+'–'+max+' thành viên',
  start:start?.date,startTime:start?.time,startSource:start?stamp(start)+' (UTC+7)':undefined,
  deadline:end.date,time:end.time,deadlineSource:parsed.deadlineSource||stamp(end)+' (UTC+7)',
  dateConflict:!sameTime(parsed.deadline,end)||!sameTime(parsed.start,start)||parsed.issues.length>0,
  general:[base.title,base.organization,cut(base.description),base.audience&&'Đối tượng: '+base.audience,
   cut(general),...prizes.map(p=>'Giải thưởng '+p.title+' '+p.description),
   ...notices.map(n=>n.title+' · '+n.message)].filter(Boolean).join('\n'),
  rounds:rounds.map(r=>({id:r.id,name:r.name}))};
 const round={id:scope,name:current?.name||'Toàn cuộc thi',desc:src,end:roundEnd};
 const warnings=general?A.warnings(parsed,{min,max,title:base.title,deadline:end.date,time:end.time,start:start?.date}):[];
 if(!sameTime(parsed.start,start))warnings.push('Ngày mở đăng ký khác tài liệu.');
 if(roundConflict)warnings.push('Hạn vòng thi khác tài liệu.');
 const comparison=general?{title:parsed.title,org:parsed.org,sizes:parsed.sizes,issues:parsed.issues,
  start:parsed.start,deadline:parsed.deadline,rounds:parsed.rounds.map(({name,start,end})=>({name,start,end}))}:null;
 return {event,round,current,version,source:scope?supplement:general,roundConflict,startConflict:!!current&&!sameTime(matched?.start,localTime(current.starts_at)),warnings,comparison};
}

async function participantState(db,id,user,scope,base){
 const row=await db.prepare("SELECT e.id,e.account_id,e.status,e.submission_receipt_id FROM entries e WHERE e.competition_id=? AND (e.account_id=? OR EXISTS(SELECT 1 FROM competition_team_invites i WHERE i.competition_id=e.competition_id AND i.entry_id=e.id AND i.invitee_id=? AND i.status='accepted'))").bind(id,user.id,user.id).first();
 if(!row)return {};
 let receipt=row.submission_receipt_id;
 if(base.multi){
  receipt=scope?(await db.prepare('SELECT receipt_id FROM round_entry_state WHERE competition_id=? AND round_id=? AND entry_id=?').bind(id,scope,row.id).first())?.receipt_id:null;
 }else if(scope&&!await db.prepare("SELECT 1 FROM competition_rounds WHERE competition_id=? AND id=? AND submission_kind='link'").bind(id,scope).first())receipt=null;
 return {entry:row.id,leader:row.account_id===user.id,receipt:receipt?'bài nộp · '+receipt:null,status:'Đội đã đăng ký. '+({registered:'Đang chờ xét duyệt.',advanced:'Đã qua bước duyệt.',submitted:'Đã nộp bài.',reviewed:'Đã có nhận xét.'}[row.status]||'')};
}


const sectionHeading=line=>/^(?:ten vong thi |(?:\d+ )?(?:tieu chi cham|lich dang k[yi] va cuoc thi|thong tin co ban|giai thuong va lien he)\b)/.test(A.norm(line));
const chatTargets=(rounds, question)=>{
 const n=A.norm(question);
 const cv=/\b(?:cv|resume|ho so va cv)\b/.test(n);
 const proposal=/\b(?:proposal|de xuat)\b/.test(n);
 const matched=rounds.filter((r,i)=>{
  const name=A.norm(r.name);
  return name.length>1&&(' '+n+' ').includes(' '+name+' ')||new RegExp('\\bvong '+(i+1)+'\\b').test(n)||
   cv&&/\b(?:cv|resume)\b/.test(name)||proposal&&/\b(?:proposal|de xuat)\b/.test(name);
 });
 if(matched.length>1&&proposal&&cv&&prerequisite(n)){
  const target=matched.filter(r=>/\b(?:proposal|de xuat)\b/.test(A.norm(r.name)));
  if(target.length===1)return target;
 }
 return matched;
};
const clarification={action:'clarify',body:'Bạn muốn hỏi vòng nào? Bạn có thể ghi tên vòng ngay trong câu hỏi.'};
const chatParts=question=>{
 // Two named targets may share the same predicate ("Hạn nộp CV và proposal...?").
 const shared=question.trim().match(/^(hạn nộp|deadline|hạn chót|giới hạn số trang|tiêu chí chấm)\s+(CV|proposal)\s+(?:và|lẫn|&)\s+(CV|proposal)([^?？;]*[?？]?)$/iu);
 if(shared)return [shared[2],shared[3]].map(k=>shared[1]+' '+k+shared[4]);
 const pair=question.trim().match(/^(CV|proposal)\s+(?:và|lẫn|&)\s+(CV|proposal)\s+(.+)$/iu);
 if(pair&&/bao nhieu trang|may trang|gioi han trang|toi da.*trang|dinh dang/.test(A.norm(pair[3]))&&!/[?？;].+\S/.test(pair[3]))
  return [pair[1]+' '+pair[3],pair[2]+' '+pair[3]];
 return question.split(/[?？;]+|\s+và\s+(?=(?:được\s+)?(?:nộp\s+(?:tối đa|tối thiểu)|tối đa|tối thiểu|bao nhiêu trang|mấy trang|(?:hạn\s+)?nộp\s+(?:CV|proposal)\b)|(?:team|đội|nhóm)\s+(?:\d+|một|hai|ba|có|bao nhiêu)\b|(?:CV|proposal)\s+(?:cần|phải|nộp|tối đa|giới hạn|bao nhiêu|mấy trang))/iu)
  .map(x=>x.trim().replace(/^và\s+/iu,'')).filter(Boolean)
  .reduce((out,part,i,array)=>{
   if(i>0&&/\b(dinh dang|file gi|tep gi)\b/.test(A.norm(array[i-1]))&&
      /^(?:duoc )?(?:nop )?(?:toi da |toi thieu )?(?:bao nhieu|may|\d+) trang\b/.test(A.norm(part)))out[out.length-1]+=' và '+part;
   else out.push(part);
   return out;
  },[]);
};
const wantsContents=n=>/\b(?:can (?:co |neu |viet )?(?:nhung |cac )?(?:muc|noi dung) (?:gi|nao)|gom (?:nhung |cac )?(?:muc|noi dung) (?:gi|nao)|gom nhung gi|noi dung can co)\b/.test(n);

async function resolveQuestion(ctx,question,model){
 const {event,round,current,entries,roundConflict}=ctx;
 const n=A.norm(question);
 const no=body=>({action:'transfer',body});
 if(isPrivate(question)||/gap btc|chuyen (cho )?btc|khieu nai|hoi truc tiep/.test(n))return no('Trường hợp này cần BTC kiểm tra riêng.');
 const intended=event.rounds.filter((r,i)=>(' '+n+' ').includes(' '+A.norm(r.name)+' ')||new RegExp('\\bvong '+(i+1)+'\\b').test(n));
 if(!prerequisite(n)&&intended.some(r=>r.id!==round.id))return {action:'clarify',body:'Bạn ghi tên vòng cần hỏi ngay trong câu hỏi nhé.'};
 const team=await teamAnswer(ctx,question);
 if(team)return team;
 const fact=await ruleAnswer(ctx,question);
 if(fact)return fact;
 const timeline=/\b(han nop|deadline|nop.*(khi nao|may gio|bao gio|ngay nao)|dong vong|het han|han chot)/.test(n)&&!/dang k[yi]|dong don/.test(n);
 if(timeline&&/\b(gia han|nop tre|nop muon|doi lich|doi han|doi thoi gian|xin them|qua han)\b/.test(n))return no('Thay đổi thời hạn cần BTC xác nhận.');
 if(timeline&&roundConflict)return no('Hạn vòng thi và thể lệ chưa khớp.');
 if(timeline&&!round.end&&event.rounds.length>1)return {action:'clarify',body:'Bạn muốn hỏi hạn nộp của vòng nào? Bạn ghi tên vòng cần hỏi nhé.'};
 if(timeline&&round.end&&!/[?？].+\S/.test(question)&&!/\b(gia han|muon|tre|gia tri|ket qua)\b/.test(n)){
  return {action:'answer',source:'Lịch thi · '+round.name,body:'Hạn nộp '+stamp(round.end)+' (UTC+7).',quote:stamp(round.end)};
 }
 if(round.id&&wantsContents(n)&&A.safe(current?.description)){
  const requirements=A.lines(String(current?.description||'').replace(/\s+/g,' '))
   .filter(line=>/\b(?:neu|mo ta|trinh bay|co it nhat|ghi ro|phai co|bat buoc|co vi du)\b/.test(A.norm(line))&&
    !/\b(?:khong bat buoc|khong mac dinh|khong can|da qua|neu co thay doi)\b/.test(A.norm(line)));
  if(requirements.length){
   const quote=requirements.slice(0,5).join(' ');
   return {action:'answer',body:quote,quote,source:'Thể lệ · '+round.name};
  }
 }
 const answer=A.answer(ctx,question);
 if(answer.action==='answer'&&sectionHeading(answer.body)&&!answer.body.includes('\n'))return no('Cần BTC xác nhận thêm thông tin cho câu hỏi này.');
 if(answer.action!=='transfer'||!model||!/^Mình chưa (tìm thấy|thấy hướng dẫn)/.test(answer.body)||/[?？].+\S/.test(question))return answer;
 // Only offer prefiltered, attributed material. Never use the model's free text.
 const candidates=A.rank(question,[
  ...entries.map(f=>({text:f.q+' '+f.a,body:f.a,source:'BTC đã duyệt · '+round.name})),
  ...A.lines(round.desc).map(text=>({text,body:text,source:'Thể lệ · '+round.name})),
  ...A.lines(event.general).map(text=>({text,body:text,source:'Thông tin cuộc thi'}))
 ].filter(x=>x.text.length<=900&&A.safe(x.text)&&!sectionHeading(x.text))).filter(x=>x.common.length>=2&&x.score>=.25);
 const match=await matchSource(model,question,candidates);
 return match?{action:'answer',body:match.body,quote:match.text,source:match.source}:answer;
}

export async function handleAI({db,user,now,p,verb,req,json,err,readBody,cap,digest,value,model}){
 const hit=route.exec(p);
 const extract=p==='/api/ai/extract';
 if(!hit&&!extract)return null;
 const [,id,action]=hit||[];
 if(verb!==(action==='inbox'?'GET':'POST'))return err(405,'Phương thức không hỗ trợ.');
 if(!await cap(db,'ai:'+user.id+':'+(action||'extract'),action==='ask'?60:action==='inbox'?300:50,now))return err(429,'Bạn thao tác quá nhanh. Hãy thử lại sau.');
 const b=verb==='POST'?await readBody(req,['review','rules','impact','apply-change'].includes(action)||extract?460000:16384):{};
 if(extract){
  const text=value(b.text,110000,3);
  if(!text)return err(422,'Cần nội dung thể lệ có thể đọc được.');
  return json(await parseRules(model,text));
 }
 const base=await db.prepare("SELECT c.owner_id,c.title,c.organization,c.description,c.registration_close,c.submission_close,c.audience,c.visibility,o.configuration,o.registration_opens_at,EXISTS(SELECT 1 FROM round_workflow_competitions w WHERE w.competition_id=c.id) AS multi FROM competitions c LEFT JOIN competition_organizer o ON o.competition_id=c.id WHERE c.id=? AND c.v47_sample_key IS NULL").bind(id).first();
 if(!base)return err(404,'Không tìm thấy cuộc thi.');
 const owner=base.owner_id===user.id;
 if(!owner&&!['ask','inbox','acknowledge'].includes(action))return err(403,'Chỉ BTC cuộc thi được thao tác.');
 if(action==='ask'&&owner)return err(403,'BTC trả lời trong hộp câu hỏi.');
 const rounds=(await db.prepare('SELECT id,name,description,starts_at,ends_at,submission_kind FROM competition_rounds WHERE competition_id=? ORDER BY position').bind(id).all()).results;
 const scope=b.scope??'';
 if(scope!==''&&!rounds.some(r=>r.id===scope))return err(422,'Vòng thi không thuộc cuộc thi này.');
 const state=owner?{}:await participantState(db,id,user,scope,base);
 if(!owner&&!state.entry&&base.visibility!=='published')return err(404,'Không tìm thấy cuộc thi.');
 if(action==='acknowledge'){
  if(owner||!await acknowledge(db,id,user.id,value(b.id,36),now))return err(404,'Không tìm thấy cập nhật.');
  return json({ok:true});
 }
 if(action==='inbox'){
  const columns=owner?'q.*,a.handle':'q.id,q.scope,q.question,q.created_at,q.reply,q.replied_at';
  const sql='SELECT '+columns+' FROM ai_questions q JOIN accounts a ON a.id=q.requester WHERE competition_id=?'+(owner?'':' AND requester=?')+' ORDER BY (q.reply IS NULL) DESC,q.created_at DESC LIMIT 200';
  const items=(await db.prepare(sql).bind(id,...(owner?[]:[user.id])).all()).results;
  return json({owner,updates:owner?[]:await updates(db,id,user.id),items:items.map(row=>owner?{...row,faq:row.faq?JSON.parse(row.faq):null}:row)});
 }
 const context={db,id,base,rounds,scope,digest,now};
 if(action==='rules'&&b.source!==undefined){
  if(b.version!==undefined&&b.version!==(await knowledge(context)).version)return err(409,'Nguồn đã thay đổi. Mở lại thể lệ trước khi lưu.');
  const source=typeof b.source==='string'?b.source.trim():null;
  if(source===null||source.length>110000)return err(422,'Thể lệ không hợp lệ.');
  await db.prepare('INSERT INTO ai_rules(competition_id,scope,source,updated_at) VALUES(?,?,?,?) ON CONFLICT(competition_id,scope) DO UPDATE SET source=excluded.source,updated_at=excluded.updated_at WHERE ai_rules.source<>excluded.source').bind(id,scope,source,now).run();
 }
 const kb=await knowledge(context);
 if(action==='impact'||action==='apply-change')return ruleImpact(context,kb,b,action,json,err);
 if(action==='rules')return json({source:b.compareOnly?undefined:kb.source,comparison:kb.comparison,warnings:kb.warnings,version:kb.version,description:kb.round.desc.slice(0,1400),model:!!model,lastChange:b.compareOnly?undefined:await lastChange(db,id,scope)});
 if(action==='ask'){
  const question=value(b.question,800,2);
  if(!question||!A.norm(question))return err(422,'Hãy nhập câu hỏi cụ thể, tối đa 800 ký tự.');
  const privateQuestion=isPrivate(question)||/gap btc|chuyen (cho )?btc|khieu nai|hoi truc tiep/.test(A.norm(question));
  const parts=privateQuestion||scope?[question]:chatParts(question);
  if(parts.length>4)return json({action:'clarify',body:'Bạn gửi tối đa bốn ý mỗi lần để mình đối chiếu từng phần nhé.'});
  const originalTargets=chatTargets(rounds,question);
  const resolved=[];
  for(const part of parts){
   const targets=scope?[]:chatTargets(rounds,part);
   const related=/^(?:toi da|toi thieu|bao nhieu trang|may trang|dinh dang|dung luong|gioi han|nop toi da|nop toi thieu)\b/.test(A.norm(part));
   const implicit=originalTargets.length===1&&related?originalTargets[0].id:
    rounds.length===1&&related?rounds[0].id:'';
   const chosen=scope||targets[0]?.id||implicit;
   if(!privateQuestion&&targets.length>1){
    resolved.push({out:clarification,chosen:''});
    continue;
   }
   const active=chosen===scope?context:{...context,scope:chosen};
   const local=chosen===scope?kb:await knowledge(active);
   const currentState=chosen===scope?state:await participantState(db,id,user,chosen,base);
   const rows=(await db.prepare('SELECT faq FROM ai_questions WHERE competition_id=? AND scope=? AND version=? AND approved_at IS NOT NULL AND revoked_at IS NULL AND expires_at>? ORDER BY approved_at DESC LIMIT 200').bind(id,chosen,local.version,now).all()).results;
   const entries=rows.map(x=>({...JSON.parse(x.faq),event:id,round:chosen,version:local.version,state:'approved'}));
   const onlyRound=!chosen&&rounds.length===1&&/\b(han nop|deadline|het han|han chot|nop.*(khi nao|may gio|bao gio|ngay nao))/.test(A.norm(part))&&!/dang k[yi]|dong don/.test(A.norm(part));
   const calendar=onlyRound?await knowledge({...active,scope:rounds[0].id}):local;
   const out=await resolveQuestion({...active,...local,...currentState,round:onlyRound?{...local.round,end:calendar.round.end,name:calendar.round.name}:local.round,
    roundConflict:calendar.roundConflict,entries,now},part,model);
   if(out.action==='answer'&&!privateQuestion&&!privateTopic(part))await rememberAnswer(active,user.id,local.version,part,out);
   resolved.push({out,chosen,local});
  }
  const transfers=resolved.filter(x=>x.out.action==='transfer');
  const action=transfers.length?'transfer':resolved.some(x=>x.out.action==='clarify')?'clarify':'answer';
  const out=resolved.length===1?resolved[0].out:{action,partial:transfers.length>0&&resolved.some(x=>x.out.action==='answer'),body:resolved.map(({out},i)=>(i+1)+'. '+out.body).join('\n'),
   source:[...new Set(resolved.filter(x=>x.out.action==='answer').map(({out})=>out.source).filter(Boolean))].join(' | '),
   quote:[...new Set(resolved.map(({out})=>out.quote).filter(Boolean))].join('\n')};
  if(!transfers.length)return json(out);
  const ticket=transfers.every(x=>x.chosen===transfers[0].chosen)?transfers[0]:{chosen:'',local:kb};
  const fingerprint=await digest(question.toLowerCase().normalize('NFC').replace(/\s+/g,' '));
  const insert=await db.prepare('INSERT OR IGNORE INTO ai_questions(id,competition_id,scope,requester,version,question,fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),id,ticket.chosen,user.id,ticket.local.version,question,fingerprint,now).run();
  return json({...out,queued:true,duplicate:!insert.meta.changes});
 }
 if(['reply','approve','revoke'].includes(action)){
  const row=await db.prepare('SELECT * FROM ai_questions WHERE competition_id=? AND scope=? AND id=?').bind(id,scope,value(b.id,36)||'').first();
  if(!row)return err(404,'Không tìm thấy câu hỏi.');
  const update=async(set,params,guard)=>{
   const result=await db.prepare('UPDATE ai_questions SET '+set+' WHERE id=? AND competition_id=? AND '+guard).bind(...params,row.id,id).run();
   return result.meta.changes?json({ok:true}):err(409,'Câu hỏi đã thay đổi. Hãy tải lại.');
  };
  if(action==='reply'){
   const reply=value(b.reply,1800);
   if(!reply)return err(422,'Nhập nội dung phản hồi.');
   const draft=A.draftFAQ(row.question,reply);
   draft.reason=privacyReason(row.question,reply);
   return update('reply=?,replied_at=?,faq=?,version=?',[reply,now,JSON.stringify(draft),kb.version],'reply IS NULL');
  }
  if(action==='revoke')return update('revoked_at=?',[now],'approved_at IS NOT NULL AND revoked_at IS NULL');
  if(!row.reply||row.version!==kb.version)return err(409,'Thể lệ đã thay đổi hoặc câu hỏi chưa có phản hồi.');
  const faq=JSON.parse(row.faq);
  if(faq.reason||privacyReason(faq.q,faq.a))return err(422,'Câu trả lời này chỉ dùng riêng.');
  const expires=b.expires??now+30*86400000;
  if(!Number.isSafeInteger(expires)||expires<=now||expires>now+90*86400000)return err(422,'Hạn sử dụng từ hôm nay đến 90 ngày.');
  return update('approved_at=?,expires_at=?',[now,expires],'approved_at IS NULL AND revoked_at IS NULL');
 }
 const kind=b.kind;
 if(!['cv','proposal'].includes(kind)||!kb.current)return err(422,'Chọn vòng thi và loại tài liệu.');
 const rubric=A.criteria(kb.round.desc||kb.source,kind).filter(x=>!sensitive(x.label)&&A.safe(x.label))
  .filter((x,i)=>i<20||x.mandatory);
 // Recheck old demo and mandatory suggestions without invalidating unrelated scores or FAQs.
 const scoreVersion=rubric.some(x=>x.mandatory||A.demoLink(A.norm(x.label)))?'review2:'+kb.version:kb.version;
 const submissions=base.multi?
  'SELECT e.id,e.team,r.receipt_id receipt,r.submission_filename filename FROM entries e JOIN round_entry_state r ON e.id=r.entry_id AND r.competition_id=e.competition_id WHERE e.competition_id=? AND r.round_id=? AND r.receipt_id IS NOT NULL':
  "SELECT e.id,e.team,e.submission_receipt_id receipt,e.submission_filename filename FROM entries e JOIN competition_rounds r ON r.competition_id=e.competition_id AND r.submission_kind='link' WHERE e.competition_id=? AND r.id=? AND e.submission_receipt_id IS NOT NULL";
 if(action==='scores'){
  const list=(await db.prepare('SELECT x.*,s.score,s.manual,s.updated_at FROM ('+submissions+') x LEFT JOIN ai_scores s ON x.id=s.entry_id AND s.competition_id=? AND s.scope=? AND s.kind=? AND s.receipt=x.receipt AND s.version=? ORDER BY s.score DESC,x.team LIMIT 200').bind(id,scope,id,scope,kind,scoreVersion).all()).results;
  return json({list,multi:!!base.multi});
 }
 const text=value(b.text,110000,5);
 if(!text)return err(422,'Chưa đọc được nội dung. BTC cần kiểm tra tài liệu gốc.');
 if(!rubric.length)return err(422,'Hãy bổ sung tiêu chí cho vòng này trước khi rà soát.');
 const result=await review(b.semantic===true?model:null,rubric,text,b.partial===true);
 if(b.entryId){
  const entry=await db.prepare('SELECT * FROM ('+submissions+') WHERE id=?').bind(id,scope,value(b.entryId,36)||'').first();
  if(!entry?.filename||entry.receipt!==b.receipt||b.version!==kb.version)return err(409,'Bài nộp hoặc tiêu chí đã thay đổi.');
  await db.batch([
   db.prepare('INSERT INTO ai_scores(competition_id,scope,entry_id,receipt,version,kind,score,manual,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(competition_id,scope,entry_id,kind) DO UPDATE SET receipt=excluded.receipt,version=excluded.version,score=excluded.score,manual=excluded.manual,updated_at=excluded.updated_at').bind(id,scope,entry.id,entry.receipt,scoreVersion,kind,result.score,Number(result.manual),now),
   evidenceWrite(db,id,scope,entry.id,entry.receipt,text,b.partial===true,b.pages)
  ]);
 }
 return json({...result,kind});
}
