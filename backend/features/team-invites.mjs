const id='[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}';
const route=new RegExp('^/api/competitions/('+id+')/team-invites(?:/('+id+')/(accept|decline|cancel))?$');
const handle=/^[a-z0-9][a-z0-9_-]{2,31}$/;
const privateHeaders={'Cache-Control':'private, no-store',Vary:'Cookie'};
const liveWindow="c.visibility='published' AND c.v47_sample_key IS NULL AND c.registration_close>? AND COALESCE(co.registration_opens_at,0)<=?";
const bystander="NOT EXISTS(SELECT 1 FROM entries WHERE competition_id=c.id AND account_id=?) AND NOT EXISTS(SELECT 1 FROM competition_team_invites WHERE competition_id=c.id AND invitee_id=? AND entry_id IS NOT NULL)";
export async function handleTeamInvites({db,user,p,verb,req,json,err,readBody,now,cap}){
 const match=route.exec(p);
 if(!match)return null;
 if(!user)return err(401,'Hãy đăng nhập để dùng lời mời.');
 const expected=req.headers.get('X-Hustly-Viewer');
 if(expected!==null&&expected!==user.handle)return err(409,'Tài khoản đã thay đổi.');
 const [,contest,invite,action]=match;
 const event=await db.prepare('SELECT c.owner_id,c.visibility,c.registration_close,COALESCE(co.registration_opens_at,0) AS opens FROM competitions c LEFT JOIN competition_organizer co ON co.competition_id=c.id WHERE c.id=? AND c.v47_sample_key IS NULL').bind(contest).first();
 if(!event)return err(404,'Không tìm thấy cuộc thi.');
 if(event.owner_id===user.id)return err(403,'Ban tổ chức không tham gia cuộc thi của mình.');
 if(!invite&&verb==='GET'){
  const activity=await db.prepare("SELECT i.id,CASE WHEN i.leader_id=? THEN 'outgoing' ELSE 'incoming' END AS direction,CASE WHEN i.leader_id=? THEN peer.handle ELSE lead.handle END AS handle,i.status,i.updated_at FROM competition_team_invites i JOIN accounts lead ON lead.id=i.leader_id JOIN accounts peer ON peer.id=i.invitee_id WHERE i.competition_id=? AND (i.leader_id=? OR i.invitee_id=?) AND i.entry_id IS NULL ORDER BY i.updated_at DESC,i.id LIMIT 50").bind(user.id,user.id,contest,user.id,user.id).all();
  return json({viewer:user.handle,open:event.visibility==='published'&&event.registration_close>now&&event.opens<=now,invites:activity.results},200,privateHeaders);
 }
 if(verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 if(!invite){
  if(!await cap(db,'team-invite:'+user.id,15,now))return err(429,'Bạn đã đạt giới hạn lời mời.');
  const b=await readBody(req),target=typeof b.handle==='string'?b.handle.trim().toLowerCase():'';
  if(!handle.test(target)||target===user.handle)return err(422,'Nhập tên đăng nhập của một tài khoản khác.');
  const r=await db.prepare("INSERT INTO competition_team_invites(id,competition_id,leader_id,invitee_id,status,created_at,updated_at) SELECT ?,c.id,?,a.id,'pending',?,? FROM competitions c JOIN accounts a ON a.handle=? LEFT JOIN competition_organizer co ON co.competition_id=c.id WHERE c.id=? AND c.owner_id<>? AND c.owner_id<>a.id AND "+liveWindow+" AND "+bystander+" AND NOT EXISTS(SELECT 1 FROM entries WHERE competition_id=c.id AND account_id=a.id) AND NOT EXISTS(SELECT 1 FROM competition_team_invites WHERE competition_id=c.id AND invitee_id=a.id AND entry_id IS NOT NULL) AND (SELECT COUNT(*) FROM competition_team_invites WHERE competition_id=c.id AND leader_id=? AND entry_id IS NULL AND status<>'declined')<9 ON CONFLICT(competition_id,leader_id,invitee_id) DO NOTHING").bind(crypto.randomUUID(),user.id,now,now,target,contest,user.id,now,now,user.id,user.id,user.id).run();
  return r.meta?.changes?json({ok:true},201):err(409,'Không thể mời tài khoản này. Kiểm tra tên đăng nhập, thời hạn hoặc lời mời đã có.');
 }
 if(action==='cancel'){
  const r=await db.prepare('DELETE FROM competition_team_invites WHERE id=? AND competition_id=? AND leader_id=? AND entry_id IS NULL').bind(invite,contest,user.id).run();
  return r.meta?.changes?json({ok:true}):err(404,'Không tìm thấy lời mời.');
 }
 if(action==='decline'){
  const r=await db.prepare("UPDATE competition_team_invites SET status='declined',updated_at=? WHERE id=? AND competition_id=? AND invitee_id=? AND entry_id IS NULL AND status<>'declined'").bind(now,invite,contest,user.id).run();
  return r.meta?.changes?json({ok:true}):err(404,'Không tìm thấy lời mời.');
 }
 const r=await db.prepare("UPDATE competition_team_invites SET status='accepted',updated_at=? WHERE id=? AND competition_id=? AND invitee_id=? AND entry_id IS NULL AND status='pending' AND EXISTS (SELECT 1 FROM competitions c LEFT JOIN competition_organizer co ON co.competition_id=c.id WHERE c.id=competition_team_invites.competition_id AND "+liveWindow+" AND "+bystander+")").bind(now,invite,contest,user.id,now,now,user.id,user.id).run();
 return r.meta?.changes?json({ok:true}):err(409,'Không thể chấp nhận lời mời.');
}
