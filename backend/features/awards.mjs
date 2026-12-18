import {findTeamEntry} from './engagement.mjs';
const val=(x,max,zero=false)=>typeof x==='string'&&x.trim().length<=max&&(zero||x.trim().length)?x.trim():null;
export async function handleAwards({db,user,now,p,verb,json,err,readBody,req}){
 const m=p.match(/^\/api\/competitions\/([a-f0-9-]{36})\/(prizes|awards|publish-results)$/);
 if(!m)return null;
 const [,id,kind]=m;
 const c=await db.prepare('SELECT owner_id,visibility FROM competitions WHERE id=?').bind(id).first();
 if(!c)return err(404,'Không tìm thấy cuộc thi.');
 const owner=!!user&&c.owner_id===user.id;
 if(!owner&&c.visibility!=='published'){
  // Closed events remain reachable for their registered entrants, as on event detail.
  const entrant=verb==='GET'&&user&&await findTeamEntry(db,id,user.id);
  if(!entrant)return err(404,'Không tìm thấy cuộc thi.');
 }
 const release=await db.prepare('SELECT published_at FROM competition_result_release WHERE competition_id=?').bind(id).first();
 if(verb==='GET'){
  if(kind==='publish-results')return err(404,'Không tìm thấy.');
  const {results:prizes}=await db.prepare('SELECT id,title,details FROM competition_prizes WHERE competition_id=? ORDER BY created_at,id').bind(id).all();
  if(kind==='prizes')return json({prizes});
  if(!owner&&!release)return json({published:false,awards:[]});
  const {results:awards}=await db.prepare('SELECT p.id AS prize_id,p.title,e.team,a.entry_id,e.account_id FROM competition_awards a JOIN competition_prizes p ON p.id=a.prize_id JOIN entries e ON e.id=a.entry_id WHERE a.competition_id=? ORDER BY p.created_at,e.team').bind(id).all();
  const visible=awards.map(({entry_id,account_id,...row})=>owner?{...row,entry_id}:row);
  const ownEntry=!owner&&user&&release?await findTeamEntry(db,id,user.id):null;
  const personal=!owner&&user&&release?{my_awards:awards.filter(w=>w.entry_id===ownEntry?.id).map(w=>w.title)}:{};
  return json({published:!!release,awards:visible,...personal});
 }
 if(!owner)return err(user?403:401,'Chỉ ban tổ chức được cập nhật giải thưởng.');
 if(release)return err(409,'Kết quả đã công bố; không được thay đổi ở màn này.');
 if(kind==='prizes'){
  const b=await readBody(req),title=val(b.title,90),details=val(b.details??'',500,true);
  if(!title||details===null)return err(422,'Tên và mô tả giải thưởng không hợp lệ.');
  const pid=crypto.randomUUID();
  const r=await db.prepare('INSERT INTO competition_prizes (id,competition_id,title,details,created_at) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM competition_result_release WHERE competition_id=?) ON CONFLICT(competition_id,title) DO NOTHING').bind(pid,id,title,details,now,id).run();
  return r.meta?.changes?json({id:pid},201):err(409,'Giải đã tồn tại hoặc kết quả đã công bố.');
 }
 if(kind==='awards'){
  const b=await readBody(req),pid=val(b.prize_id,36),eid=val(b.entry_id,36);
  if(!pid||!eid)return err(422,'Cần chọn giải và đội đạt giải.');
  const write=await db.prepare("INSERT INTO competition_awards(competition_id,prize_id,entry_id,assigned_at) SELECT p.competition_id,p.id,e.id,? FROM competition_prizes p JOIN entries e ON e.competition_id=p.competition_id WHERE p.competition_id=? AND p.id=? AND e.id=? AND e.status='reviewed' AND NOT EXISTS(SELECT 1 FROM competition_result_release WHERE competition_id=p.competition_id) ON CONFLICT DO NOTHING").bind(now,id,pid,eid).run();
  return write.meta?.changes?json({ok:true}):err(409,'Đội chưa được nhận xét, giải đã gán hoặc kết quả đã công bố.');
 }
 const r=await db.prepare('INSERT INTO competition_result_release(competition_id,published_at) SELECT ?,? WHERE EXISTS(SELECT 1 FROM competition_awards WHERE competition_id=?) ON CONFLICT(competition_id) DO NOTHING').bind(id,now,id).run();
 return r.meta?.changes?json({ok:true}):err(409,'Chưa gán giải hoặc kết quả đã công bố.');
}
