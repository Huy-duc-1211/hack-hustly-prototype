import A from './ai-engine.mjs';

// Shared topic extraction for public answers, organizer messages and rule drafts.
// Do not infer a read from a delivery or retain free-text questions here.
const labels={
 storage:'Gửi đồ',demo:'Demo và nguyên mẫu',pages:'Giới hạn trang',size:'Sĩ số đội',
 fee:'Lệ phí tham gia',registration:'Thời hạn đăng ký',deadline:'Hạn nộp',
 venue:'Địa điểm',eligibility:'Đối tượng tham gia',format:'Định dạng bài',
 recording:'Bản ghi',transport:'Đưa đón',other:'Nội dung khác'
};
const teamTopics=new Set(['size','demo','pages','deadline','format','venue','fee','eligibility']);
const perRound=new Set(['demo','pages','deadline','format']);
const maxAge=90*86400000;
// A new round-specific instruction supersedes the equivalent guidance in
// the imported booklet. Keep unrelated clauses and scoring weights intact.
export function roundGuidance(...sources){
 const selected=[],seen=new Set();
 for(const source of sources.reverse()){
  const own=new Set();
  for(const line of A.lines(source).filter(A.safe)){
   const n=A.norm(line);
   const weighted=/\d+\s*(%|điểm|pts?)/iu.test(line);
   const clause=/\b(anh tinh|figma|demo|prototype|tuong tac)\b/.test(n)?(weighted?'demoWeight':'demo'):
    /\b\d+ trang\b/.test(n)?'pages':'';
   if(clause&&seen.has(clause))continue;
   if(clause)own.add(clause);
   selected.push(line);
  }
  own.forEach(x=>seen.add(x));
 }
 return [...new Set(selected)].join('\n');
}
function topics(text){
 const n=A.norm(text),out=[];
 if(A.storageTopic.test(n))return ['storage'];
 if(/\b(demo|figma|prototype|nguyen mau|ban mau|anh tinh|tuong tac|anh chup)\b/.test(n))out.push('demo');
 if(/\btrang\b/.test(n)&&/\b(\d+|gioi han|may|toi da|bao nhieu) trang\b/.test(n))out.push('pages');
 if(A.size(text)||/\b(si so|team size|quy mo doi|so luong thanh vien|doi may nguoi|doi \d+ (ban|nguoi|thanh vien))\b/.test(n))out.push('size');
 if(/\b(le phi|mien phi|phi (thi|dang ky|du thi|tham gia)|mat phi|dong phi|thu phi)\b/.test(n)&&
    !/\b(gui xe|workshop|khoa hoc|hoc phi|van chuyen)\b/.test(n))out.push('fee');
 if(/\b(han|deadline|ngay|gio|dong don|mo don|tu \d+)\b/.test(n)){
  if(/\bdang k[yi]\b|mo don|dong don/.test(n))out.push('registration');
  else if(/\bnop\b|deadline/.test(n))out.push('deadline');
 }
 if(/\b(dia diem|to chuc tai|thi o dau|noi to chuc)\b/.test(n))out.push('venue');
 if(/\b(doi tuong|dieu kien tham gia|ai duoc thi|sinh vien nam|hoc sinh)\b/.test(n))out.push('eligibility');
 if(/\b(pdf|docx|word|dinh dang|tep zip)\b/.test(n))out.push('format');
 if(/\b(ban ghi|ghi hinh|recording|xem lai buoi)\b/.test(n))out.push('recording');
 if(/\b(xe buyt|dua don|xe trung chuyen)\b/.test(n))out.push('transport');
 return out;
}
export async function rememberAnswer({db,id,scope,now,digest},account,version,question,out){
 if(out.action!=='answer'||!out.source||/Trạng thái|Biên nhận|Trợ lý/.test(out.source)||A.personal(question))return;
 const tags=topics(question);
 if(!tags.length)tags.push(...topics(out.body));
 if(!tags.length)return;
 const key=await digest(JSON.stringify([out.source,out.quote||out.body]));
 await db.prepare('INSERT INTO ai_answer_receipts(competition_id,scope,account_id,topic,version,source_key,sent_at) '+
  'SELECT ?,?,?,value,?,?,? FROM json_each(?) WHERE 1 ON CONFLICT(competition_id,scope,account_id,topic) DO UPDATE SET version=excluded.version,source_key=excluded.source_key,sent_at=excluded.sent_at')
  .bind(id,scope,account,version,key,now,JSON.stringify(tags)).run();
}
export function evidenceWrite(db,id,scope,entry,receipt,text,partial,pages){
 const count=Number.isInteger(pages)&&pages>0&&pages<=80?pages:null;
 const demo=partial?null:Number(A.evaluate([{label:'Đường dẫn demo',weight:1}],text).results[0].found);
 return db.prepare('INSERT INTO ai_submission_evidence(competition_id,scope,entry_id,receipt,demo,pages) VALUES(?,?,?,?,?,?) '+
  'ON CONFLICT(competition_id,scope,entry_id) DO UPDATE SET receipt=excluded.receipt,demo=excluded.demo,pages=excluded.pages')
  .bind(id,scope,entry,receipt,demo,count);
}
function clauses(text,scope,rounds){
 const map=new Map();
 let current=scope;
 for(const original of A.lines(text).filter(A.safe)){
  let line=original;
  if(!scope&&/^vong /.test(A.norm(line))){
   const match=rounds.find(r=>(' '+A.norm(line)+' ').startsWith(' vong '+A.norm(r.name)+' '));
   current=match?.id||'';
   if(match)line=line.replace(/^vòng\s+[^:]+:\s*/iu,'');
  }
  if(!A.norm(line))continue;
  const tags=topics(line);
  for(const topic of tags.length?tags:['other']){
   const round=scope||(perRound.has(topic)?current:'');
   const key=round+'|'+topic;
   if(!map.has(key))map.set(key,new Map());
   map.get(key).set(A.norm(line),line);
  }
 }
 return map;
}
export function compareRules(oldText,newText,scope,rounds){
 const left=clauses(oldText,scope,rounds),right=clauses(newText,scope,rounds),diff=[];
 for(const key of new Set([...left.keys(),...right.keys()])){
  const [round,topic]=key.split('|');
  const changed=(a,b)=>[...(a.get(key)||[])].filter(([k])=>!b.get(key)?.has(k)).map(([,v])=>v);
  const before=changed(left,right),after=changed(right,left);
  if(!before.length&&!after.length)continue;
  diff.push({topic,scope:round,label:labels[topic],before:before.join('\n').slice(0,600),after:after.join('\n').slice(0,600)});
 }
 return diff;
}
function relevant(d,scope){return !d.scope||d.scope===scope}
function matchMessage(diff,row){
 const text=[row.question,row.reply].filter(Boolean).join(' ');
 const tags=topics(text);
 const candidates=diff.filter(d=>relevant(d,row.scope));
 const direct=candidates.find(d=>tags.includes(d.topic));
 if(direct)return direct;
 if(tags.length||!A.safe(text)||A.personal(text))return null;
 const [best]=A.rank(text,candidates.filter(d=>d.topic==='other').map(d=>({...d,text:d.before||d.after})));
 return best?.common.length>=3&&best.score>=.58?best:null;
}
function teamImpact(change,team,state){
 const {topic,after,before}=change;
 if(!teamTopics.has(topic))return;
 if(topic==='size'){
  const from=A.size(before),to=A.size(after),n=team.members.length;
  const fits=range=>range&&n>=range[0]&&n<=range[1];
  if(to&&fits(to)&&(!from||fits(from)))return;
  if(from&&to&&fits(from)===fits(to))return;
  return ['registered','Đội có '+n+' thành viên. '+(to&&fits(to)?'Sĩ số hiện phù hợp.':'Kiểm tra lại điều kiện sĩ số.')];
 }
 if(!perRound.has(topic))return ['registered','Đội đã đăng ký · '+change.label.toLowerCase()+ ' thay đổi.'];
 if(!state?.receipt)return ['registered','Chưa có biên nhận vòng này. Kiểm tra yêu cầu mới trước khi nộp.'];
 const old='Có biên nhận trước thay đổi. ';
 if(topic==='deadline')return ['covered',old+'Không yêu cầu nộp lại chỉ vì đổi hạn.'];
 if(topic==='demo'){
  const n=A.norm(after);
  if(!after||/\b(khong bat buoc|khong can demo|cho phep anh tinh)\b/.test(n)||
     (/\bchap nhan anh tinh\b/.test(n)&&!/\b(khong|chua) chap nhan anh tinh\b/.test(n))){
   return ['covered',old+'Chưa cần bổ sung khi yêu cầu demo được nới lỏng.'];
  }
  if(state.demo===1)return ['covered',old+'Đã thấy link demo. BTC vẫn cần kiểm tra tương tác.'];
  if(state.demo===0)return ['review',old+'Chưa thấy link demo khi rà bài.'];
 }
 if(topic==='pages'&&state.pages){
  const limit=Number(A.norm(after).match(/\b(\d+) trang\b/)?.[1]);
  if(limit)return [state.pages>limit?'review':'covered',old+'PDF có '+state.pages+' trang, giới hạn mới '+limit+'.'];
 }
 return ['unknown',old+'Chưa đủ bằng chứng. BTC cần mở bài gốc.'];
}
export const groups={
 review:'Cần rà lại bài',unknown:'Chưa đủ bằng chứng',guidance:'Đã nhận hướng dẫn',registered:'Đã đăng ký',
 waiting:'Đang chờ phản hồi',covered:'Chưa cần nộp lại'
};
function guidanceFor(person,policy){
 if(person.submitted)return policy==='preserve'?'BTC giữ nguyên biên nhận đã có. Bạn chưa cần nộp lại.':
  'BTC sẽ đối chiếu bài đã nộp và liên hệ nếu cần bổ sung. Biên nhận của bạn vẫn được giữ.';
 if(person.team)return 'Hãy đối chiếu yêu cầu mới trước khi nộp bài.';
 return 'Bạn có thể xem lại thể lệ và hỏi BTC ngay cả khi chưa đăng ký.';
}
async function participants(db,id){
 const rows=(await db.prepare('WITH members(entry,account) AS ('+
   'SELECT id,account_id FROM entries WHERE competition_id=? UNION SELECT entry_id,invitee_id FROM competition_team_invites '+
   "WHERE competition_id=? AND status='accepted' AND entry_id IS NOT NULL) "+
   'SELECT e.id,e.team,e.submission_receipt_id receipt,a.id account,a.handle FROM members m JOIN entries e ON e.id=m.entry '+
   'JOIN accounts a ON a.id=m.account WHERE e.competition_id=? ORDER BY e.id,a.id').bind(id,id,id).all()).results;
 const teams=new Map(),byAccount=new Map();
 for(const row of rows){
  if(!teams.has(row.id))teams.set(row.id,{id:row.id,team:row.team,receipt:row.receipt,members:[]});
  const team=teams.get(row.id);
  team.members.push(row);byAccount.set(row.account,team);
 }
 return {teams,byAccount};
}
async function analyze(ctx,kb,source,policy){
 const {db,id,scope,rounds,base,now,digest}=ctx;
 const diff=compareRules(kb.source,source,scope,rounds);
 const {teams,byAccount}=await participants(db,id);
 const people=new Map(),priority=Object.keys(groups);
 function add(account,handle,group,reason,submitted=false){
  const team=byAccount.get(account);
  let p=people.get(account);
  if(!p){
   p={account,handle,group,team:team?.team||'',entry:team?.id||'',reasons:[],submitted:false};
   people.set(account,p);
  }
  if(priority.indexOf(group)<priority.indexOf(p.group))p.group=group;
  if(!p.reasons.includes(reason))p.reasons.push(reason);
  if(submitted)p.submitted=true;
 }
 if(diff.length){
  const history=(await db.prepare('SELECT q.requester account,a.handle,q.scope,q.question,q.reply FROM ai_questions q JOIN accounts a ON a.id=q.requester '+
   "WHERE q.competition_id=? AND (?='' OR q.scope=?) ORDER BY q.created_at,q.id").bind(id,scope,scope).all()).results;
  for(const row of history){
   const d=matchMessage(diff,row);
   if(d)add(row.account,row.handle,row.reply?'guidance':'waiting',
    (row.reply?'BTC từng trả lời về ':'Đang hỏi về ')+d.label.toLowerCase()+'.');
  }
  const answers=(await db.prepare('SELECT r.*,a.handle FROM ai_answer_receipts r JOIN accounts a ON a.id=r.account_id '+
   "WHERE r.competition_id=? AND (?='' OR r.scope=?) AND r.sent_at>=? ORDER BY r.account_id,r.scope,r.topic")
   .bind(id,scope,scope,now-maxAge).all()).results;
  for(const row of answers){
   const d=diff.find(x=>relevant(x,row.scope)&&x.topic===row.topic);
   if(d)add(row.account_id,row.handle,'guidance','AI từng trả lời về '+d.label.toLowerCase()+'.');
  }
  const states=new Map(),evidence=new Map();
  if(base.multi)for(const row of (await db.prepare('SELECT entry_id,round_id,receipt_id FROM round_entry_state WHERE competition_id=?').bind(id).all()).results){
   states.set(row.entry_id+'/'+row.round_id,row);
  }
  for(const row of (await db.prepare('SELECT * FROM ai_submission_evidence WHERE competition_id=?').bind(id).all()).results){
   evidence.set(row.entry_id+'/'+row.scope,row);
  }
  for(const team of teams.values())for(const d of diff){
   const key=team.id+'/'+d.scope,roundState=states.get(key);
   const round=rounds.find(r=>r.id===d.scope);
   if(round&&base.multi&&!roundState&&round!==rounds[0])continue;
   const receipt=base.multi?roundState?.receipt_id:(!round||round.submission_kind==='link')?team.receipt:null;
   const info=evidence.get(key);
   const signal=receipt&&info?.receipt===receipt?info:{receipt};
   const impact=teamImpact(d,team,signal);
   if(!impact)continue;
   for(const p of team.members)add(p.account,p.handle,impact[0],(round?round.name+' · ':'')+impact[1],!!receipt&&perRound.has(d.topic));
  }
 }
 const rows=[...people.values()].map(p=>({...p,groupLabel:groups[p.group],guidance:guidanceFor(p,policy),
  selected:!['unknown','covered'].includes(p.group)})).sort((a,b)=>priority.indexOf(a.group)-priority.indexOf(b.group)||a.handle.localeCompare(b.handle));
 const key=await digest(JSON.stringify([id,scope,kb.version,source,policy,rows]));
 const summary=diff.map(d=>d.after||('Đã bỏ mục '+d.label.toLowerCase()+'.')).filter(x=>A.safe(x)&&!A.personal(x));
 const message='BTC cập nhật '+(kb.current?'vòng '+kb.current.name:'thể lệ cuộc thi')+'.\n'+
  ([...new Set(summary)].join('\n')||'Vui lòng xem lại hướng dẫn mới nhất.');
 return {diff,rows,key,policy,message:message.length<=1500?message:'BTC vừa cập nhật thể lệ. Vui lòng xem lại hướng dẫn mới nhất.',
  teamCount:new Set(rows.map(p=>p.entry).filter(Boolean)).size,outside:rows.filter(p=>!p.entry).length};
}
export async function ruleImpact(ctx,kb,b,action,json,err){
 const {db,id,scope,now}=ctx;
 const source=typeof b.source==='string'?b.source.trim():null;
 const policy=b.policy??'preserve';
 if(source===null||source.length>110000||!['preserve','review'].includes(policy))return err(422,'Bản thay đổi không hợp lệ.');
 if(b.version!==kb.version)return err(409,'Nguồn đã thay đổi. Mở lại thể lệ trước khi phân tích.');
 const plan=await analyze(ctx,kb,source,policy);
 if(action==='impact')return json(plan);
 if(!plan.diff.length||b.key!==plan.key)return err(409,'Danh sách hoặc nguồn đã đổi. Hãy phân tích lại.');
 const message=typeof b.message==='string'?b.message.trim():'';
 if(!message||message.length>1800||!Array.isArray(b.recipients)||!b.recipients.length)return err(422,'Kiểm tra thông báo và người nhận.');
 const chosen=new Set(b.recipients);
 const targets=plan.rows.filter(row=>chosen.has(row.account)).map(({account,guidance})=>({account,guidance}));
 if(targets.length!==chosen.size)return err(422,'Có người nhận ngoài danh sách đã đối chiếu.');
 // Revalidate the previous source inside the same D1 batch as the deliveries.
 const change=crypto.randomUUID();
 const committed=await db.batch([
  db.prepare('INSERT INTO ai_rule_changes(id,competition_id,scope,preview_key,previous_version,changes,message,policy,created_at) '+
    "SELECT ?,?,?,?,?,?,?,?,? WHERE COALESCE((SELECT source FROM ai_rules WHERE competition_id=? AND scope=?),'')=? "+
    'ON CONFLICT(competition_id,scope,preview_key) DO NOTHING')
    .bind(change,id,scope,plan.key,kb.version,JSON.stringify(plan.diff),message,policy,now,id,scope,kb.source),
  db.prepare('INSERT INTO ai_rules(competition_id,scope,source,updated_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM ai_rule_changes WHERE id=?) '+
    'ON CONFLICT(competition_id,scope) DO UPDATE SET source=excluded.source,updated_at=excluded.updated_at')
    .bind(id,scope,source,now,change),
  db.prepare("INSERT INTO ai_rule_deliveries(change_id,account_id,guidance) SELECT ?,json_extract(value,'$.account'),json_extract(value,'$.guidance') "+
    'FROM json_each(?) WHERE EXISTS(SELECT 1 FROM ai_rule_changes WHERE id=?)').bind(change,JSON.stringify(targets),change)
 ]);
 if(!committed[0].meta.changes)return err(409,'Thể lệ vừa thay đổi. Mở lại trước khi gửi.');
 return json({sent:committed[2].meta.changes,change});
}
export async function lastChange(db,id,scope){
 return db.prepare('SELECT c.id,c.created_at,c.message,c.policy,count(*) AS sent,count(d.acknowledged_at) AS confirmed '+
  'FROM ai_rule_changes c JOIN ai_rule_deliveries d ON c.id=d.change_id WHERE c.competition_id=? AND c.scope=? '+
  'GROUP BY c.id ORDER BY c.created_at DESC LIMIT 1').bind(id,scope).first();
}
export async function updates(db,id,account){
 return (await db.prepare('SELECT c.id,c.scope,c.created_at,c.message,d.guidance,d.acknowledged_at '+
  'FROM ai_rule_deliveries d JOIN ai_rule_changes c ON c.id=d.change_id WHERE c.competition_id=? AND d.account_id=? '+
  'ORDER BY c.created_at DESC LIMIT 50').bind(id,account).all()).results;
}
export async function acknowledge(db,id,account,change,now){
 const result=await db.prepare('UPDATE ai_rule_deliveries SET acknowledged_at=COALESCE(acknowledged_at,?) WHERE change_id=? AND account_id=? '+
  'AND EXISTS(SELECT 1 FROM ai_rule_changes WHERE id=? AND competition_id=?)').bind(now,change,account,change,id).run();
 return result.meta.changes;
}
