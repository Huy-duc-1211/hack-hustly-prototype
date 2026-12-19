import {readProjectCreate as readRasterMultipart} from './project-content.mjs';
import {ROUND_DESCRIPTION_MAX} from './organizer-limits.mjs';
/** Organizer-owned drafts and publication configuration. Runtime is Cloudflare D1. */
const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const idRe = new RegExp('^'+ID+'$');
const eventReg = new RegExp('^/api/competitions/('+ID+')/(organizer|rounds)(/publish)?$');
const draftReg = new RegExp('^/api/organizer/drafts(?:/('+ID+')(/publish)?)?$');
const year = 366*86400000;
const maxEpoch = 8640000000000000;
// Eight round descriptions plus bounded UTF-8/JSON-encoded configuration fields.
const organizerConfigBodyMax=320*1024;
const baseColumns = 'id,owner_id,title,organization,description,registration_close,submission_close,visibility,created_at,competition_type,category,organizer_type,audience';
const facetOptions = {
 competition_type:['Hackathon','Thi giải tình huống','Pitch / Khởi nghiệp','Tranh biện / MUN','Nghiên cứu / Bài viết'],
 category:['Công nghệ & Kỹ thuật','Kinh doanh & Kinh tế','Khoa học & Nghiên cứu','Chính sách, Pháp luật & Xã hội','Y tế & Công nghệ sinh học','Khác'],
 organizer_type:['Tổ chức sinh viên','Doanh nghiệp / Tổ chức / NGO'],
 audience:['Học sinh THPT','Sinh viên đại học','Người đi làm']
};
const object = value => value && typeof value==='object' && !Array.isArray(value);
const bad = (m) => {throw [422,m]};
const text=(v,max,label,needed=false)=>{
 if(v===undefined||v===null)v='';
 if(typeof v!=='string'||v.trim().length>max||needed&&!v.trim())bad(label+' không hợp lệ.');
 return v.trim();
};
const roundDescription=(v,i)=>{
 if(typeof v==='string'&&v.trim().length>ROUND_DESCRIPTION_MAX)bad('Mô tả vòng '+(i+1)+' chỉ được tối đa '+ROUND_DESCRIPTION_MAX.toLocaleString('vi-VN')+' ký tự.');
 return text(v,ROUND_DESCRIPTION_MAX,'Mô tả vòng '+(i+1));
};
const url=(v,label)=>{
 v=text(v,1024,label);
 if(!v)return '';
 try { const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname)return u.href; }catch{}
 bad(label+' phải là URL HTTPS và không chứa thông tin đăng nhập.');
};
const time=(v,label,required)=>{
 if(v===null||v===undefined||v===''){if(required)bad('Chưa có '+label.toLowerCase()+'.');return null;}
 if(!Number.isSafeInteger(v)||v<0||v>maxEpoch)bad(label+' không hợp lệ.');
 return v;
};
const optionalList=(v,max,label)=>{
 if(v===null||v===undefined)return [];
 if(!Array.isArray(v)||v.length>max||v.some(x=>!object(x)))bad(label+' không hợp lệ.');
 return v;
};
const resultChanged=(r)=>r?.meta?.changes>0;
const count=(db,id)=>db.prepare('SELECT EXISTS(SELECT 1 FROM entries WHERE competition_id=? LIMIT 1) AS has_entries').bind(id).first();
const getCompetition=(db,id)=>db.prepare('SELECT '+baseColumns+' FROM competitions WHERE id=?').bind(id).first();
const getMeta=(db,id)=>db.prepare('SELECT revision,registration_opens_at,configuration,updated_at FROM competition_organizer WHERE competition_id=?').bind(id).first();
const getRounds=async(db,id)=>(await db.prepare('SELECT id,position,name,description,starts_at,ends_at,submission_kind FROM competition_rounds WHERE competition_id=? ORDER BY position').bind(id).all()).results;
const jsonObject=(s)=>{try{const y=JSON.parse(s??'{}');return object(y)?y:{}}catch{return {}}};
const metadata=(d)=>({location:d.location,booklet:d.booklet,prizes:d.prizes,contacts:d.contacts,teamMin:d.teamMin,teamMax:d.teamMax,questions:d.questions});
const attempts=async(cap,db,key,max,now)=>!cap||await cap(db,key,max,now);
const rev=(n)=>{if(!Number.isSafeInteger(n)||n<0||n>=Number.MAX_SAFE_INTEGER)bad('Phiên bản bản lưu không hợp lệ.');return n};
const defaultRound=(c)=>({id:c.id,position:1,name:'Nộp bài',description:'',starts_at:c.registration_close,ends_at:c.submission_close,submission_kind:'link'});
const roundPublic=(r,now)=>({...r,status:now<r.starts_at?'upcoming':now<r.ends_at?'ongoing':'completed'});
const stableCalendar=(old,current)=>{
 if(!old||old.start!==current.start||old.close!==current.close||old.submit!==current.submit||old.rounds.length!==current.rounds.length)return false;
 return old.rounds.every((r,i)=>{const n=current.rounds[i];return n.id===r.id&&n.start===r.starts_at&&n.end===r.ends_at&&n.kind===r.submission_kind});
};
function clean(v,{draft=false,now,current=null,previousPrizes=null}={}){
 if(!object(v))bad('Thiếu cấu hình cuộc thi.');
 if(v.roundWorkflow!==undefined&&typeof v.roundWorkflow!=='boolean')bad('Chế độ vòng thi không hợp lệ.');
 const details={roundWorkflow:v.roundWorkflow===true,
  title:text(v.title,160,'Tên cuộc thi',!draft),
  organization:text(v.organization,160,'Đơn vị tổ chức',!draft),
  description:text(v.description,4000,'Mô tả',!draft),
  location:text(v.location,160,'Địa điểm'),
  booklet:url(v.booklet,'Đường dẫn thể lệ'),
  start:time(v.registrationOpen,'Ngày mở đăng ký',false)??0,
  close:time(v.registrationClose,'Hạn đăng ký',!draft),
  submit:time(v.submissionClose,'Hạn nộp bài',!draft),
 };
 for(const [k,values] of Object.entries(facetOptions)){
  let selected=v[k];
  if(selected===undefined||selected===null||selected==='')selected=null;
  else if(!values.includes(selected))bad('Phân loại cuộc thi không hợp lệ.');
  details[k]=selected;
 }
 details.teamMin=v.teamMin??1;details.teamMax=v.teamMax??10;
 if(!Number.isInteger(details.teamMin)||!Number.isInteger(details.teamMax)||details.teamMin<1||details.teamMax>10||details.teamMin>details.teamMax)bad('Quy mô đội phải từ 1 đến 10 người.');
 if(v.questions!==undefined&&!Array.isArray(v.questions))bad('Danh sách câu hỏi không hợp lệ.');
 details.questions=(v.questions??[]).map(x=>text(x,170,'Câu hỏi đăng ký',true));
 if(details.questions.length>6||new Set(details.questions.map(x=>x.normalize('NFKC').toLowerCase())).size!==details.questions.length)bad('Tối đa 6 câu hỏi không trùng nhau.');
 details.prizes=optionalList(v.prizes,8,'Danh sách giải thưởng').map(x=>({
  title:text(x.title,120,'Tên giải thưởng',!draft),
  description:text(x.description,400,'Mô tả giải thưởng')
 }));
 const prizeNames=details.prizes.map(x=>x.title.normalize('NFKC').toLowerCase()).filter(Boolean);
 // Allow unrelated edits to old records whose prize list was already duplicated.
 if(new Set(prizeNames).size!==prizeNames.length&&JSON.stringify(previousPrizes)!==JSON.stringify(details.prizes))bad('Tên giải thưởng không được trùng nhau.');
 details.contacts=optionalList(v.contacts,8,'Danh sách liên hệ').map(x=>({
  name:text(x.name,100,'Tên liên hệ',!draft),
  role:text(x.role,80,'Vai trò liên hệ'),
  url:url(x.url,'Liên kết công khai')
 }));
 details.rounds=optionalList(v.rounds,8,'Các vòng thi').map((r,i)=>{
  const id=r.id||null;
  if(id&&(typeof id!=='string'||!idRe.test(id)))bad('Mã vòng thi không hợp lệ.');
  const kind=r.submission_kind??'none';
  if(!['none','link'].includes(kind))bad('Hình thức nộp bài không hợp lệ.');
  const currentRound=current?.rounds.find(x=>x.id===id);
  const start=time(r.starts_at,'Ngày bắt đầu vòng '+(i+1),!draft),end=time(r.ends_at,'Ngày kết thúc vòng '+(i+1),!draft);
  if(!draft&&start>=end&&(!currentRound||start!==currentRound.starts_at||end!==currentRound.ends_at))bad('Vòng '+(i+1)+' phải kết thúc sau khi bắt đầu.');
  return {id,name:text(r.name,120,'Tên vòng '+(i+1),!draft),description:roundDescription(r.description,i),start,end,kind};
 });
 const idList=details.rounds.map(r=>r.id).filter(Boolean);
 if(new Set(idList).size!==idList.length)bad('Có mã vòng thi trùng.');
 if(draft)return details;
 // Existing deadlines may be historical; only a replacement deadline must be in the future.
 if(details.close<=now&&details.close!==current?.close)bad('Hạn đăng ký mới phải ở tương lai.');
 if(details.start>details.close||(details.start===details.close&&details.start!==0))bad('Hạn đăng ký phải sau ngày mở đăng ký.');
 if(details.submit<details.close||((details.submit>now+year)&&(details.submit!==current?.submit)))bad('Hạn nộp bài không hợp lệ.');
 if(details.rounds.length===0)bad('Cần ít nhất một vòng thi.');
 const linkRounds=details.rounds.filter(r=>r.kind==='link');
 if(details.roundWorkflow){
  if(linkRounds.length<2)bad('Cần ít nhất hai vòng nhận bài để bật chế độ nộp riêng.');
  if(details.rounds.some((r,i)=>r.start<details.close&&!(i===0&&current?.rounds[0]?.starts_at===r.start&&current.close===details.close)))bad('Tất cả vòng thi phải bắt đầu sau khi kết thúc đăng ký.');
 }else{
  if(linkRounds.length!==1)bad('Hiện hỗ trợ đúng một vòng nhận nộp link.');
  if(linkRounds[0]!==details.rounds.at(-1))bad('Vòng nhận nộp link phải là vòng cuối.');
  if(linkRounds[0].start!==details.close||linkRounds[0].end!==details.submit)bad('Vòng nhận nộp link phải bắt đầu tại hạn đăng ký và kết thúc tại hạn nộp bài.');
 }
 for(let i=0;i<details.rounds.length;i++){
  const r=details.rounds[i];
  if(i>0&&details.rounds[i-1].end>r.start)bad('Các vòng phải theo thứ tự và không chồng thời gian.');
  if(r.end>details.submit||r.start<details.start)bad('Vòng thi phải nằm trong lịch của cuộc thi.');
 }
 return details;
}
function storedDraft(d){
 // Keep the same field names accepted by the HTTP API on read and later publish.
 return {...metadata(d),...(d.roundWorkflow?{roundWorkflow:true}:{}),title:d.title,organization:d.organization,description:d.description,
  registrationOpen:d.start,registrationClose:d.close,submissionClose:d.submit,
  ...Object.fromEntries(Object.keys(facetOptions).map(k=>[k,d[k]])),
  rounds:d.rounds.map(r=>({id:r.id,name:r.name,description:r.description,starts_at:r.start,ends_at:r.end,submission_kind:r.kind}))
 };
}
function bodyCompetition(base,meta,rounds){
 const {owner_id,...contest}=base;
 return {...contest,registrationOpen:meta?.registration_opens_at??0,registrationClose:base.registration_close,submissionClose:base.submission_close,
  ...jsonObject(meta?.configuration),rounds:rounds.length?rounds:[defaultRound(base)]};
}
async function readDraft(db,id,owner){
 return db.prepare('SELECT id,title,configuration,revision,created_at,updated_at,published_at FROM organizer_drafts WHERE id=? AND owner_id=?').bind(id,owner).first();
}
async function publishDraft({db,user,now,req,json,err,readBody,cap,quickFilm=false},id){
 const saved=await readDraft(db,id,user.id);
 if(!saved)return err(404,'Không tìm thấy bản nháp.');
 if(saved.published_at!==null)return err(409,'Bản nháp đã được đăng.');
 if(!await attempts(cap,db,'organizer-publish:'+user.id,10,now))return err(429,'Vui lòng thử lại sau.');
 const {payload,media}=await readRasterMultipart(req,readBody,{galleryLimit:0});
 const revInput=rev(payload.revision);
 if(revInput!==saved.revision)return err(409,'Bản nháp đã thay đổi. Hãy tải lại trước khi đăng.');
 const d=clean(jsonObject(saved.configuration),{now});
 if(d.rounds.some(r=>r.id))return err(422,'Bản nháp mới không thể chứa mã vòng đã có.');
 const key=crypto.randomUUID(), guard='SELECT 1 FROM organizer_drafts WHERE id=? AND owner_id=? AND publish_token=?';
 const guardArgs=[id,user.id,key];
 const statements=[
  db.prepare('UPDATE organizer_drafts SET published_at=?,publish_token=? WHERE id=? AND owner_id=? AND revision=? AND published_at IS NULL').bind(now,key,id,user.id,revInput),
  db.prepare(`INSERT INTO competitions(id,owner_id,title,organization,description,registration_close,submission_close,created_at,competition_type,category,organizer_type,audience) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS (${guard})`).bind(id,user.id,d.title,d.organization,d.description,d.close,d.submit,now,...Object.keys(facetOptions).map(k=>d[k]),...guardArgs),
  db.prepare(`INSERT INTO competition_organizer(competition_id,registration_opens_at,configuration,revision,updated_at) SELECT ?,?,?,1,? WHERE EXISTS (${guard})`).bind(id,d.start,JSON.stringify(metadata(d)),now,...guardArgs)
 ];
 for(let i=0;i<d.rounds.length;i++){
  const r=d.rounds[i];
  const start=quickFilm&&d.roundWorkflow&&i===0?Math.min(r.start,(Math.floor(now/60000)-1)*60000):r.start;
  statements.push(db.prepare(`INSERT INTO competition_rounds(id,competition_id,position,name,description,starts_at,ends_at,submission_kind) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (${guard})`).bind(crypto.randomUUID(),id,i+1,r.name,r.description,start,r.end,r.kind,...guardArgs));
 }
 if(d.roundWorkflow)statements.push(db.prepare('INSERT INTO round_workflow_competitions(competition_id,created_at) SELECT ?,? WHERE EXISTS ('+guard+')').bind(id,now,...guardArgs));
 if(quickFilm&&d.roundWorkflow)statements.push(db.prepare('INSERT INTO film_contests(competition_id) SELECT ? WHERE EXISTS ('+guard+')').bind(id,...guardArgs));
 for(const prize of d.prizes)statements.push(db.prepare("INSERT INTO competition_prizes(id,competition_id,title,details,created_at) SELECT ?,?,?,?,? WHERE EXISTS ("+guard+") ON CONFLICT(competition_id,title) DO NOTHING").bind(crypto.randomUUID(),id,prize.title,prize.description,now,...guardArgs));
 // Cover and competition are stored together or neither is created.
 if(media.length){const {mime,bytes}=media[0];
  statements.push(db.prepare(`INSERT INTO competition_banners(competition_id,content_type,bytes,created_at)
    SELECT ?,?,?,? WHERE EXISTS (${guard})`).bind(id,mime,bytes,now,...guardArgs));
 }
 const results=await db.batch(statements);
 return resultChanged(results[0])?json({id},201):err(409,'Bản nháp đã thay đổi. Hãy tải lại trước khi đăng.');
}
async function editCompetition({db,user,now,req,json,err,readBody,cap},c,meta,stored){
 if(!await attempts(cap,db,'organizer-edit:'+user.id,35,now))return err(429,'Vui lòng thử lại sau.');
 const input=await readBody(req,organizerConfigBodyMax), revision=rev(input.revision);
 if(revision!==(meta?.revision??0))return err(409,'Dữ liệu đã đổi ở một thiết bị khác. Hãy tải lại.');
 const current={start:meta?.registration_opens_at??0,close:c.registration_close,submit:c.submission_close,rounds:stored.length?stored:[defaultRound(c)]};
 const oldForm=jsonObject(meta?.configuration);
 const oldPrizes=Array.isArray(oldForm.prizes)?oldForm.prizes:[];
 const workflow=!!await db.prepare('SELECT 1 FROM round_workflow_competitions WHERE competition_id=?').bind(c.id).first();
 if(input.configuration?.roundWorkflow!==undefined&&input.configuration.roundWorkflow!==workflow)return err(409,'Không thể đổi chế độ nộp bài sau khi đăng cuộc thi.');
 const d=clean({...input.configuration,roundWorkflow:workflow},{now,current,previousPrizes:oldPrizes});
 if(d.rounds.some(r=>r.id&&!current.rounds.some(x=>x.id===r.id)))return err(422,'Có vòng thi không thuộc cuộc thi này.');
 const formUnchanged=(oldForm.teamMin??1)===d.teamMin&&(oldForm.teamMax??10)===d.teamMax&&JSON.stringify(oldForm.questions??[])===JSON.stringify(d.questions);
 const calendarUnchanged=stableCalendar(current,d)&&formUnchanged;
 if(!calendarUnchanged&&(await count(db,c.id))?.has_entries)return err(409,'Không thể đổi lịch, quy mô đội hoặc câu hỏi sau khi đã có đội đăng ký.');
 const prizesChanged=JSON.stringify(oldPrizes)!==JSON.stringify(d.prizes);
 const previousTitles=new Set(oldPrizes.map(p=>p.title));
 const newTitles=new Set(d.prizes.map(p=>p.title));
 const introduced=[...newTitles].filter(t=>!previousTitles.has(t));
 const removed=[...previousTitles].filter(t=>typeof t==='string'&&!newTitles.has(t));
 const marked=removed.map(()=>'?').join(',');
 const freeze='SELECT 1 FROM competition_result_release WHERE competition_id=?';
 const assigned=`SELECT 1 FROM competition_awards a JOIN competition_prizes p ON p.id=a.prize_id WHERE a.competition_id=? AND p.title IN (${marked})`;
 if(prizesChanged&&await db.prepare(freeze).bind(c.id).first())return err(409,'Không thể đổi giải thưởng sau khi đã công bố kết quả.');
 if(removed.length&&await db.prepare(assigned).bind(c.id,...removed).first())return err(409,'Không thể xóa hoặc đổi tên giải đã gán cho đội.');
 // Existing normalized rows for new wizard titles belong to the separate award form.
 // Check again in the first atomic statement in case that form just created a prize.
 const standalone=`SELECT 1 FROM competition_prizes WHERE competition_id=? AND title IN (${introduced.map(()=>'?').join(',')})`;
 const existsStandalone=()=>introduced.length>0&&db.prepare(standalone).bind(c.id,...introduced).first();
 const standaloneConflict=()=>err(409,'Tên giải đã tồn tại ở mục Giải thưởng và kết quả. Hãy dùng tên khác.');
 if(await existsStandalone())return standaloneConflict();
 const prizeGuards=(prizesChanged?' AND NOT EXISTS ('+freeze+')':'')+(removed.length?' AND NOT EXISTS ('+assigned+')':'')+(introduced.length?' AND NOT EXISTS ('+standalone+')':'');
 const prizeParams=[...(prizesChanged?[c.id]:[]),...(removed.length?[c.id,...removed]:[]),...(introduced.length?[c.id,...introduced]:[])];
 const key=crypto.randomUUID(), g='SELECT 1 FROM competition_organizer WHERE competition_id=? AND write_key=?';
 const gArgs=[c.id,key];
 const guardedEntryCheck=calendarUnchanged?'':' AND NOT EXISTS (SELECT 1 FROM entries WHERE competition_id=competitions.id)';
 const statements=[
  db.prepare(`INSERT INTO competition_organizer(competition_id,registration_opens_at,configuration,revision,write_key,updated_at)
    SELECT id,?,?,1,?,? FROM competitions WHERE id=? AND owner_id=? AND visibility='published'${guardedEntryCheck}
    AND (COALESCE((SELECT revision FROM competition_organizer WHERE competition_id=competitions.id),0)=?)${prizeGuards}
    ON CONFLICT(competition_id) DO UPDATE SET registration_opens_at=excluded.registration_opens_at,configuration=excluded.configuration,
      revision=competition_organizer.revision+1,write_key=excluded.write_key,updated_at=excluded.updated_at
    WHERE competition_organizer.revision=?`).bind(d.start,JSON.stringify(metadata(d)),key,now,c.id,user.id,revision,...prizeParams,revision),
  db.prepare(`UPDATE competitions SET title=?,organization=?,description=?,registration_close=?,submission_close=?,
    competition_type=?,category=?,organizer_type=?,audience=? WHERE id=? AND owner_id=? AND EXISTS (${g})`)
   .bind(d.title,d.organization,d.description,d.close,d.submit,...Object.keys(facetOptions).map(k=>d[k]),c.id,user.id,...gArgs),
  // Shift temporarily to avoid unique-position collisions during same-transaction reordering.
  db.prepare(`UPDATE competition_rounds SET position=position+100 WHERE competition_id=? AND EXISTS (${g})`).bind(c.id,...gArgs)
 ];
 for(let i=0;i<d.rounds.length;i++){
  const r=d.rounds[i];
  statements.push(db.prepare(`INSERT INTO competition_rounds(id,competition_id,position,name,description,starts_at,ends_at,submission_kind)
    SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (${g})
    ON CONFLICT(id) DO UPDATE SET position=excluded.position,name=excluded.name,description=excluded.description,starts_at=excluded.starts_at,
      ends_at=excluded.ends_at,submission_kind=excluded.submission_kind WHERE competition_rounds.competition_id=excluded.competition_id`)
   .bind(r.id??crypto.randomUUID(),c.id,i+1,r.name,r.description,r.start,r.end,r.kind,...gArgs));
 }
 statements.push(db.prepare(`DELETE FROM competition_rounds WHERE competition_id=? AND position>=101 AND EXISTS (${g})`).bind(c.id,...gArgs));
 if(removed.length)statements.push(db.prepare(`DELETE FROM competition_prizes WHERE competition_id=? AND title IN (${marked}) AND EXISTS (${g}) AND NOT EXISTS (SELECT 1 FROM competition_awards WHERE prize_id=competition_prizes.id)`).bind(c.id,...removed,...gArgs));
 for(const prize of d.prizes)statements.push(db.prepare("INSERT INTO competition_prizes(id,competition_id,title,details,created_at) SELECT ?,?,?,?,? WHERE EXISTS ("+g+") AND NOT EXISTS (SELECT 1 FROM competition_result_release WHERE competition_id=?) ON CONFLICT(competition_id,title) DO UPDATE SET details=excluded.details").bind(crypto.randomUUID(),c.id,prize.title,prize.description,now,...gArgs,c.id));

 const r=await db.batch(statements);
 if(resultChanged(r[0]))return json({ok:true,revision:revision+1});
 return await existsStandalone()?standaloneConflict():err(409,'Dữ liệu đã đổi hoặc vừa có đội đăng ký. Hãy tải lại.');
}
export async function handleOrganizer(args){
 const {db,user,now,p,verb,req,json,err,readBody,cap}=args;
 const draftPath=p.match(draftReg);
 const e=p.match(eventReg);
 if(!draftPath&&!e)return null;
 if((e?.[3]||draftPath?.[2])&&verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 if(draftPath){
  if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
  const [,id,publish]=draftPath;
  if(publish)return publishDraft(args,id);
  if(verb==='GET'){
   if(id){
    const draft=await readDraft(db,id,user.id);
    if(!draft||draft.published_at!==null)return err(404,'Không tìm thấy bản nháp.');
    return json({draft:{...draft,configuration:jsonObject(draft.configuration)}});
   }
   const rows=await db.prepare('SELECT id,title,revision,created_at,updated_at FROM organizer_drafts WHERE owner_id=? AND published_at IS NULL ORDER BY updated_at DESC LIMIT 50').bind(user.id).all();
   return json({drafts:rows.results});
  }
  if(verb==='POST'){
   if(!await attempts(cap,db,'organizer-draft:'+user.id,40,now))return err(429,'Vui lòng thử lại sau.');
   const input=await readBody(req,organizerConfigBodyMax), d=clean(input.configuration,{draft:true,now});
   if(d.rounds.some(r=>r.id))return err(422,'Bản nháp mới không thể chứa mã vòng đã có.');
   const stored=JSON.stringify(storedDraft(d));
   if(!id){
    const newId=crypto.randomUUID();
    await db.prepare('INSERT INTO organizer_drafts(id,owner_id,title,configuration,revision,created_at,updated_at) VALUES (?,?,?,?,1,?,?)').bind(newId,user.id,d.title,stored,now,now).run();
    return json({id:newId,revision:1},201);
   }
   const old=await readDraft(db,id,user.id);
   if(!old||old.published_at!==null)return err(404,'Không tìm thấy bản nháp.');
   const revision=rev(input.revision);
   const r=await db.prepare('UPDATE organizer_drafts SET title=?,configuration=?,revision=revision+1,updated_at=? WHERE id=? AND owner_id=? AND revision=? AND published_at IS NULL').bind(d.title,stored,now,id,user.id,revision).run();
   return resultChanged(r)?json({id,revision:revision+1}):err(409,'Bản nháp đã đổi ở một thiết bị khác. Hãy tải lại.');
  }
  return err(405,'Phương thức không hỗ trợ.');
 }
 const [,id,kind,publish]=e;
 if(kind==='rounds'&&verb!=='GET')return err(405,'Phương thức không hỗ trợ.');
 if(kind==='rounds'&&publish)return err(404,'Không tìm thấy.');
 if(kind==='organizer'&&!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 if(kind==='organizer'&&publish)return publishDraft(args,id);
 const c=await getCompetition(db,id);
 if(!c)return err(404,'Không tìm thấy cuộc thi.');
 const owner=!!user&&c.owner_id===user.id;
 if(kind==='organizer'&&!owner)return err(403,'Chỉ người tổ chức mới được chỉnh cuộc thi.');
 if(kind==='rounds'&&!owner&&c.visibility!=='published'){
  const registered=user&&await db.prepare("SELECT 1 FROM entries e WHERE e.competition_id=? AND (e.account_id=? OR EXISTS(SELECT 1 FROM competition_team_invites i WHERE i.competition_id=e.competition_id AND i.entry_id=e.id AND i.invitee_id=?)) LIMIT 1").bind(id,user.id,user.id).first();
  if(!registered)return err(404,'Không tìm thấy cuộc thi.');
 }
 const [meta,stored]=await Promise.all([getMeta(db,id),getRounds(db,id)]);
 if(kind==='rounds'){
  const rounds=stored.length?stored:[defaultRound(c)];
  // Expose only optional public event metadata; never expose owner or draft information.
  const round_workflow=!!await db.prepare('SELECT 1 FROM round_workflow_competitions WHERE competition_id=?').bind(id).first();
  return json({rounds:rounds.map(r=>roundPublic(r,now)),registrationOpen:meta?.registration_opens_at??0,event:jsonObject(meta?.configuration),...(round_workflow?{round_workflow:true}:{})});
 }
 if(verb==='GET'){
  const hasEntries=!!(await count(db,id))?.has_entries;
  return json({configuration:bodyCompetition(c,meta,stored),revision:meta?.revision??0,calendarLocked:hasEntries});
 }
 if(verb==='POST'){
  if(c.visibility!=='published')return err(409,'Cuộc thi đã đóng.');
  return editCompetition(args,c,meta,stored);
 }
 return err(405,'Phương thức không hỗ trợ.');
}
