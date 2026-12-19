import A from './ai-engine.mjs';
import {managed,publishedForTeam} from './grading.mjs';

const yes=(body,source,quote)=>({action:'answer',body,source,quote});
const handoff=body=>({action:'transfer',body});
const clarify=body=>({action:'clarify',body});
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23',day:'2-digit',month:'2-digit',year:'numeric'});
const stamp=t=>fmt.format(t).replace(',','')+' (UTC+7)';
const safeLine=line=>A.safe(line)&&!A.personal(line);
const regStatus=/\b(?:da dang k[yi]|da nop don|trang thai (?:don|dang k[yi])|dang k[yi] (?:xong|thanh cong|roi|chua)|chot doi|da duoc duyet)\b/;
const receipt=/\b(?:bien nhan|da (?:gui|nop) .{0,55}chua|(?:nop|gui) .{0,45}(?:thanh cong|roi chua)|btc (?:da )?nhan (?:duoc )?(?:bai|cv|proposal))\b/;
const personalScore=/\b(?:may diem|bao nhieu diem|diem (?:so |cua )?(?:doi|nhom|em|minh|toi|cv|proposal|bai)|xem diem|duoc cham)\b/;
const award=/\b(?:dat|doat|thang|nhan|duoc) giai\b/;
const outcome=/\b(?:qua vong|qua (?:cv|proposal)|di tiep|truot|do vong|duoc chon|ket qua|vong cuoi|vao vong sau)\b/;
const myTeam=/\b(?:doi|nhom) (?:cua )?(?:em|minh|toi|bon em|chung em|chung toi|tui)\b/;
const ability=/\b(?:(?:co the|duoc|cho phep) (?:gui|nop)|(?:gui|nop) .*(?:bay gio|hien tai|duoc chua))\b/;
const replace=/\b(?:nop lai|gui lai|thay (?:doi )?(?:bai|file|tep)|sua bai|doi (?:bai|file)|nop bo sung)\b/;
const late=/\b(?:gia han|nop (?:\w+ ){0,4}(?:tre|muon)|doi (?:lich|han|thoi gian)|xin them|qua han)\b/;
const formatIntent=/\b(?:\d+ trang|bao nhieu trang|may trang|gioi han trang|so trang|toi da.*trang|dung luong|kich thuoc (?:tep|file)|\w+ (?:mb|kb|gb)|dinh dang|(?:file|tep) (?:gi|nao|pdf|word)|pdf hay|word hay|cv cua ai|ai (?:can |phai )?nop cv)\b/;

export function privateTopic(text){
 const n=A.norm(text);
 return regStatus.test(n)||receipt.test(n)||personalScore.test(n)||myTeam.test(n)&&
  (outcome.test(n)||award.test(n)||ability.test(n))||/\b(?:ket qua cua|xem ho so|diem rieng|doi khac)\b/.test(n);
}
export const prerequisite=n=>/\b(?:khong|chua) (?:qua|dat) (?:vong )?.*nop\b|\bnop .* truoc vong\b/.test(n);

// Current-user questions never use fuzzy document search or another team's record.
// Read published results through the same projection as the participant rounds page.
export async function teamAnswer(ctx,q){
 const n=A.norm(q),{db,id,base,rounds,entry,now,current}=ctx;
 const isScore=personalScore.test(n)&&!/\b(?:tieu chi|rubric|toi da|thang diem|trong so)\b/.test(n);
 const isOutcome=outcome.test(n)&&!prerequisite(n)&&
  (myTeam.test(n)||/\b(?:em|toi|minh|da|co duoc|ket qua cua)\b/.test(n));
 const isPrize=award.test(n)&&!/\b(?:tung|bat buoc|kinh nghiem|tieu chi|le trao)\b/.test(n)&&(myTeam.test(n)||/\b(?:em|toi|minh|co dat)\b/.test(n));
 const wantsReceipt=receipt.test(n)&&!/\b(?:dang k[yi]|nop don)\b/.test(n);
 const canSubmit=ability.test(n)&&!formatIntent.test(n)&&!prerequisite(n)&&!replace.test(n)&&!late.test(n)&&!/\b(?:tre|muon|link|figma|video|thay|qua han)\b/.test(n);
 const registration=regStatus.test(n)&&!isScore&&!isPrize&&!isOutcome;
 if(!(isScore||isOutcome||isPrize||wantsReceipt||registration||canSubmit))return;
 if(/\b(?:doi khac|nhom khac|nguoi khac|cac doi|doi ban|doi thu)\b/.test(n)||
   (/\b(?:doi|nhom) \w+/.test(n)&&!myTeam.test(n)&&!/\b(?:doi truong|chot doi|doi da|doi co|doi duoc)\b/.test(n)))
  return handoff('Mình chỉ tra cứu được hồ sơ của đội bạn.');
 const own=body=>yes(body,'Trạng thái đội');
 if(!entry)return registration?own('Tài khoản của bạn chưa có đơn đăng ký đã xác nhận cho cuộc thi này.'):
  handoff('Chưa tìm thấy đội đã đăng ký của tài khoản này để kiểm tra.');
 if(registration&&!wantsReceipt){
  if(base.multi){
   const row=await db.prepare('SELECT 1 FROM round_entry_state WHERE competition_id=? AND entry_id=? AND round_id=?').bind(id,entry,rounds[0]?.id||'').first();
   return own('Đội đã đăng ký.'+(row?' Đội đã được vào vòng '+rounds[0].name+'.':' Chưa có xác nhận vào vòng đầu tiên.'));
  }
  return own(ctx.status||'Đội đã đăng ký.');
 }
 if(!base.multi&&wantsReceipt)return ctx.receipt?yes('Đã có biên nhận cho '+ctx.receipt+'.','Biên nhận của đội'):
  handoff('Chưa tìm thấy biên nhận cho bài nộp này.');
 if(!base.multi&&!isPrize)return handoff('Cần BTC xác nhận kết quả hoặc quyền nộp bài của đội.');
 const results=managed(rounds)?await publishedForTeam(db,id,entry,rounds):[];
 const selected=rounds.find(r=>r.id===current?.id);
 const resultFor=r=>results.find(x=>x.round_id===r.id);
 if(isPrize){
  const awardRow=await db.prepare(`SELECT p.title FROM competition_result_release l
    LEFT JOIN competition_awards a ON a.competition_id=l.competition_id AND a.entry_id=?
    LEFT JOIN competition_prizes p ON p.id=a.prize_id AND p.competition_id=l.competition_id
    WHERE l.competition_id=?`).bind(entry,id).all();
  if(!awardRow.results.length)return own('BTC chưa công bố danh sách giải thưởng. Được chọn ở vòng cuối chưa xác nhận đội đạt giải.');
  const prizes=awardRow.results.map(x=>x.title).filter(Boolean);
  return own(prizes.length?'Giải thưởng đã công bố của đội bạn gồm '+prizes.join(', ')+'.':'Đội bạn không có tên trong danh sách đạt giải đã công bố.');
 }
 if(isScore||isOutcome){
  const choices=selected?[selected]:/\b(?:vong cuoi|chung ket)\b/.test(n)?rounds.slice(-1):
   /\b(?:di tiep|vong sau)\b/.test(n)&&rounds.length===2?rounds.slice(0,1):rounds;
  if(!choices.length)return handoff('Chưa có vòng thi để kiểm tra kết quả.');
  return own(choices.map(r=>{
   const item=resultFor(r);
   if(!item)return r.name+' — BTC chưa công bố kết quả.';
   const label=item.chosen?(item.final?'Được chọn ở vòng cuối':'Được đi tiếp'):'Không được chọn';
   return r.name+' — '+label+(Number.isFinite(item.score)?' · '+item.score+'/100':isScore?' · chưa có điểm công bố':'')+'.';
  }).join('\n'));
 }
 const records=(await db.prepare('SELECT round_id,status,receipt_id FROM round_entry_state WHERE competition_id=? AND entry_id=?').bind(id,entry).all()).results;
 const record=r=>records.find(x=>x.round_id===r.id);
 if(wantsReceipt){
  const choices=selected?[selected]:rounds.filter(r=>r.submission_kind==='link');
  if(!choices.length)return handoff('Chưa xác định được vòng nhận bài.');
  return yes(choices.map(r=>record(r)?.receipt_id?r.name+' — Đã có biên nhận cho bài nộp · '+record(r).receipt_id+'.':
   r.name+' — Chưa có biên nhận nộp bài.').join('\n'),'Biên nhận của đội');
 }
 const r=selected||(rounds.length===1?rounds[0]:null);
 if(!r)return clarify('Bạn muốn kiểm tra quyền nộp bài ở vòng nào?');
 const row=record(r);
 if(row?.receipt_id)return own('Đội đã nộp bài vòng '+r.name+'. Không thể tự nộp lần hai.');
 if(r.submission_kind!=='link')return own('Vòng '+r.name+' không nhận bài nộp trên web.');
 if(base.visibility!=='published'||now>=r.ends_at||resultFor(r)||await db.prepare('SELECT 1 FROM competition_result_release WHERE competition_id=?').bind(id).first())
  return own('Vòng '+r.name+' đã đóng nhận bài.');
 const schedule='Lịch nhận bài vòng '+r.name+' từ '+stamp(r.starts_at)+' đến trước '+stamp(r.ends_at)+'.';
 if(row?.status!=='advanced')return own('Đội chưa được vào vòng '+r.name+'. '+schedule);
 if(!ctx.leader)return own('Chỉ trưởng đội được nộp bài. '+schedule);
 if(now<r.starts_at)return own('Chưa mở nhận bài. '+schedule);
 return own('Bạn có thể nộp bài ngay. '+schedule);
}

// Prefer explicit facts scoped to the selected round. If the document is
// silent on an exception, a generic place, date or title cannot confirm it.
export async function ruleAnswer(ctx,q){
 const {base,now,rounds,round,current,event,entries,db,id}=ctx,n=A.norm(q);
 const official=(text,source='Thông tin cuộc thi')=>yes(text,source,text);
 const source='Thể lệ · '+round.name;
 const entriesHere=A.activeFAQ(entries,id,round.id,event.version,now);
 const noEvidence=msg=>{
  const exact=entriesHere.filter(f=>A.norm(f.q)===n);
  return exact.length&&new Set(exact.map(f=>A.norm(f.a))).size===1?
   yes(exact[0].a,'BTC đã duyệt · '+round.name,exact[0].q):handoff(msg);
 };
 if(late.test(n))return noEvidence('Nộp muộn hoặc gia hạn cần BTC xác nhận.');
 if(replace.test(n)){
  if(base.multi&&managed(rounds))return yes('Mỗi đội chỉ nộp một PDF cho mỗi vòng. Sau khi có biên nhận, bạn không thể tự thay bài. Hãy liên hệ BTC nếu cần hỗ trợ.','Quy định nộp bài trên hệ thống');
  return noEvidence('Việc thay bài cần BTC xác nhận.');
 }
 if(/\b(?:dia diem|to chuc o dau|thi o dau|o dau|thi tai dau)\b/.test(n)&&
    /\b(?:du phong|mat dien|khan cap|doi dia diem|thay the|trong truong hop|neu|mat mang|mua bao)\b/.test(n)){
  const matches=A.lines(event.general).filter(x=>safeLine(x)&&/\b(?:dia diem|tai|phong)\b/.test(A.norm(x))&&
    ['du phong','mat dien','mat mang','mua bao','khan cap','thay the'].some(k=>n.includes(k)&&A.norm(x).includes(k))&&
    (!n.includes('mat dien')||A.norm(x).includes('mat dien')));
  return matches.length===1?official(matches[0]):noEvidence('Chưa có xác nhận về địa điểm thay thế trong trường hợp này.');
 }
 if(/\b(?:con (?:duoc |co the )?dang k[yi]|dang k[yi] (?:con |duoc )?(?:kip|bay gio)|da dong don)\b/.test(n)&&!/\b(?:nguoi|thanh vien|doi \d+|hoc sinh|sinh vien)\b/.test(n)){
  if(event.dateConflict)return handoff('Mốc đăng ký trong các nguồn chưa khớp.');
  const status=base.registration_opens_at>now?'Chưa mở đăng ký.':base.visibility!=='published'||now>=base.registration_close?'Đã đóng đăng ký.':'Đang mở đăng ký.';
  return yes(status+' Hạn đăng ký '+stamp(base.registration_close)+'.','Thông tin đăng ký');
 }
 if(/\b(?:han (?:chot )?nop don|han gui don|deadline nop don)\b/.test(n)){
  if(event.dateConflict)return handoff('Mốc đăng ký trong các nguồn chưa khớp.');
  return yes('Hạn đăng ký '+stamp(base.registration_close)+'.','Thông tin đăng ký',event.deadlineSource);
 }
 if(/\bcuoc thi\b.*\bket thuc\b/.test(n)&&base.submission_close){
  const ended=now>=base.submission_close||base.visibility==='closed';
  return yes((ended?'Cuộc thi đã kết thúc. ':'Cuộc thi chưa kết thúc. ')+'Mốc kết thúc theo lịch là '+stamp(base.submission_close)+'.','Lịch thi');
 }
 if(/\b(?:co|gom|bao gom|thi) (?:nhung |cac |bao nhieu |may )?vong (?:thi )?(?:nao|gi)\b|\b(?:danh sach cac vong|bao nhieu vong|may vong thi)\b/.test(n)){
  return rounds.length?official(rounds.map((r,i)=>(i+1)+'. '+r.name).join('\n'),'Lịch thi'):noEvidence('Chưa có danh sách vòng thi.');
 }
 if(/\b(?:lien he (?:voi )?(?:btc|ban to chuc)|dau moi (?:btc|lien he))\b/.test(n)){
  const contacts=JSON.parse(base.configuration||'{}').contacts||[];
  const named=contacts.filter(x=>x?.name&&A.safe(x.name)&&A.safe(x.role)).map(x=>[x.name,x.role,
   /^https?:\/\//i.test(x.url||'')&&!/^https?:\/\/(?:www\.)?example\.(?:com|org|net)(?:[/?#]|$)/i.test(x.url)?x.url:''].filter(Boolean).join(' · '));
  return named.length?official(named.join('\n'),'Liên hệ ban tổ chức'):noEvidence('Chưa có thông tin đầu mối liên hệ.');
 }
 if(/\b(?:hinh thuc thi|online hay offline|offline hay online|truc tiep hay truc tuyen|thi online|thi offline|thi truc tuyen)\b/.test(n)&&!/\b(?:huong dan|workshop|buoi|duoc phep)\b/.test(n)){
  const mode=A.lines(event.general).find(s=>safeLine(s)&&/^hinh thuc (?:thi |to chuc )?(?:truc tuyen|truc tiep|online|offline|ket hop|hybrid)\b/.test(A.norm(s)));
  return mode?official(mode):noEvidence('Cần BTC xác nhận hình thức thi.');
 }
 const criteria=/\b(?:tieu chi cham|tieu chi (?:cv|proposal)|rubric|thang diem|trong so|cach cham diem)\b/.test(n);
 const opens=/\b(?:mo vong|vong \d+ .*mo|khi nao (?:bat dau|mo)|bat dau|mo nhan bai|bao gio mo|may gio mo|mo (?:luc|khi|may gio))\b/.test(n)&&!/\b(?:dang k[yi]|mo don|nhan don|huong dan|le khai mac)\b/.test(n);
 if(!current&&(criteria||formatIntent.test(n)||opens)&&rounds.length>1)return clarify('Bạn muốn hỏi vòng nào? Hãy ghi tên vòng trong câu hỏi.');
 if(!current)return;
 if(opens){
  if(ctx.startConflict||!current.starts_at)return noEvidence('Cần BTC xác nhận giờ mở vòng.');
  return official('Vòng '+current.name+' mở lúc '+stamp(current.starts_at)+'.','Lịch thi · '+current.name);
 }
 if(criteria){
  const row=await db.prepare('SELECT rubric FROM grading_current WHERE competition_id=? AND round_id=? AND confirmed=1').bind(id,current.id).first();
  const rows=row?JSON.parse(row.rubric).rows:[];
  if(!rows?.length||!rows.every(x=>safeLine(x.label)))return noEvidence('Chưa có bảng tiêu chí đã xác nhận cho vòng này.');
  const text=rows.map(x=>x.label+' · '+x.weight+' điểm').join('\n');
  return official(text,'Tiêu chí BTC đã xác nhận · '+current.name);
 }
 if(prerequisite(n)){
  const requirement=A.lines(round.desc).find(x=>safeLine(x)&&/\b(?:chi doi da qua|phai qua|can vuot qua|chi nhung doi)\b/.test(A.norm(x)));
  if(requirement)return yes(requirement,source,requirement);
  return noEvidence('Cần xác nhận điều kiện chuyển vòng.');
 }
 if(!formatIntent.test(n))return;
 const docs=A.lines(round.desc).filter(safeLine);
 const pages=/\b(?:trang|so trang)\b/.test(n);
 const size=/\b(?:dung luong|kich thuoc|mb|kb|gb)\b/.test(n);
 const who=/\b(?:cv cua ai|ai (?:can |phai )?nop cv)\b/.test(n);
 const fileType=/\b(?:dinh dang|file gi|tep gi|file nao|file pdf|pdf hay|word hay)\b/.test(n);
 const flags=[pages&&/\b\d+ trang\b/,size&&/\b\d+\s*(?:mb|kb|gb)\b/,who&&/\b(?:doi truong|truong doi|thanh vien)\b/,
   fileType&&/\b(?:pdf|docx?|pptx?|zip|word|lien ket)\b/].filter(Boolean);
 if(!flags.length)return;
 const evidence=flags.map(pattern=>docs.find(line=>pattern.test(A.norm(line))));
 if(evidence.some(x=>!x))return noEvidence('Chưa có đủ căn cứ về yêu cầu tệp của vòng này.');
 const text=[...new Set(evidence)].join(' ');
 const limits=[...new Set(docs.flatMap(s=>[...A.norm(s).matchAll(/\b(?:toi da|khong qua|khong vuot qua) (\d+) trang\b/g)].map(m=>Number(m[1]))))];
 if(pages&&limits.length>1)return handoff('Có các giới hạn số trang khác nhau, cần BTC xác nhận.');
 const requested=n.match(/\b(\d+) trang\b/);
 const excess=pages&&requested&&limits.length===1&&+requested[1]>limits[0];
 return yes((excess?'Không. '+requested[1]+' trang vượt giới hạn của vòng này. ':'')+text,source,text);
}
