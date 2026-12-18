const idRx='([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})';
const eventRx=new RegExp('^/api/competitions/'+idRx+'/announcements(?:/'+idRx+'(?:/(delete))?)?$');
const readRx=new RegExp('^/api/notifications/'+idRx+'/read$');
const validId=new RegExp('^'+idRx+'$');
const compact=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=n?v.trim():null;
const fields='a.id,a.competition_id,a.title,a.message,a.audience,a.pinned,a.publish_at,a.created_at,a.updated_at';
const eligible="(a.audience IN ('public','participants') OR (a.audience='team' AND a.target_entry_id=e.id))";
const inboxJoin=' FROM entries e JOIN announcements a ON a.competition_id=e.competition_id JOIN competitions c ON c.id=a.competition_id ';
export const teamAccess='(e.account_id=? OR EXISTS(SELECT 1 FROM competition_team_invites i WHERE i.competition_id=e.competition_id AND i.entry_id=e.id AND i.invitee_id=?))';
export const findTeamEntry=(db,contest,account)=>db.prepare('SELECT e.id FROM entries e WHERE e.competition_id=? AND '+teamAccess).bind(contest,account,account).first();
const inboxWhere=' WHERE '+teamAccess+' AND c.v47_sample_key IS NULL AND a.publish_at<=? AND '+eligible;
const capRows=100;
const inviteInboxWhere="i.invitee_id=? AND i.status='pending' AND i.entry_id IS NULL AND c.visibility='published' AND c.v47_sample_key IS NULL AND c.registration_close>?";
const inviteInboxSource=" FROM competition_team_invites i JOIN competitions c ON c.id=i.competition_id JOIN accounts lead ON lead.id=i.leader_id ";

const publicShape=row=>({...row,pinned:!!row.pinned,unread:!!row.unread});
const validConfig=(body,now,original=null)=>{
 const title=compact(body.title,120),message=compact(body.message,4000);
 const audience=body.audience??original?.audience??'public';
 const pinned=body.pinned??(original?!!original.pinned:false);
 const publish=body.publishAt??original?.publish_at??now;
 const target=audience==='team'?(body.targetEntryId??original?.target_entry_id??null):null;
 if(!title||!message||!['public','participants','team'].includes(audience)||typeof pinned!=='boolean')return null;
 if(!Number.isSafeInteger(publish)||publish<0||publish>now+366*86400000)return null;
 if(audience==='team'&&(typeof target!=='string'||!validId.test(target)))return null;
 if(audience!=='team'&&body.targetEntryId!==undefined&&body.targetEntryId!==null&&body.targetEntryId!=='')return null;
 if(original&&original.publish_at<=now&&(original.audience!==audience||original.publish_at!==publish||original.target_entry_id!==target))return null;
 return {title,message,audience,pinned:Number(pinned),publish,target};
};
async function contestAccess(db,id,user){
 const c=await db.prepare('SELECT owner_id,visibility FROM competitions WHERE id=?').bind(id).first();
 if(!c)return null;
 const owner=!!user&&c.owner_id===user.id;
 const entry=user?await findTeamEntry(db,id,user.id):null;
 return {owner,entry,visibility:c.visibility};
}
/** Worker hook. Return null when the route is not owned by this feature. */
export async function handleEngagement({db,user,now,p,verb,req,json,err,readBody}){
 const evt=p.match(eventRx), singleRead=p.match(readRx);
 const inbox=p==='/api/notifications', readAll=p==='/api/notifications/read-all';
 if(!evt&&!singleRead&&!inbox&&!readAll)return null;
 const expected=req.headers.get('X-Hustly-Viewer');
 if(expected!==null&&(!user||expected!==user.handle))return err(user?409:401,'Tài khoản đang đăng nhập đã thay đổi.');
 if(!evt){
  if(!user)return err(401,'Hãy đăng nhập để xem thông báo.');
  if(inbox&&verb==='GET'){
   const {results}=await db.prepare('SELECT '+fields+',c.title AS competition_title,(r.read_at IS NULL) AS unread '+inboxJoin+'LEFT JOIN announcement_reads r ON r.announcement_id=a.id AND r.account_id=?'+inboxWhere+' ORDER BY a.publish_at DESC,a.created_at DESC LIMIT ?').bind(user.id,user.id,user.id,now,capRows).all();
   const invites=await db.prepare("SELECT i.id,i.competition_id,'Lời mời vào đội' AS title,lead.handle||' mời bạn tham gia đội.' AS message,'team_invite' AS kind,i.created_at AS publish_at,i.created_at,c.title AS competition_title,(i.invite_seen_at IS NULL) AS unread"+inviteInboxSource+" WHERE "+inviteInboxWhere+" ORDER BY i.created_at DESC,i.id DESC LIMIT ?").bind(user.id,now,capRows).all();
   const notifications=[...results,...invites.results].sort((a,b)=>b.publish_at-a.publish_at||b.created_at-a.created_at||a.id.localeCompare(b.id)).slice(0,capRows).map(publicShape);
   return json({viewer:user.handle,notifications,unread:notifications.filter(n=>n.unread).length},200,{'Cache-Control':'private, no-store',Vary:'Cookie'});
  }
  if((readAll||singleRead)&&verb==='POST'){
   const list='SELECT a.id,?,?'+inboxJoin+inboxWhere+(singleRead?' AND a.id=?':'')+' ORDER BY a.publish_at DESC,a.created_at DESC LIMIT ?';
   const args=[user.id,now,user.id,user.id,now,...(singleRead?[singleRead[1]]:[]),capRows];
   const changes=await db.prepare('INSERT INTO announcement_reads(announcement_id,account_id,read_at) '+list+' ON CONFLICT(announcement_id,account_id) DO UPDATE SET read_at=excluded.read_at').bind(...args).run();
   const invites=(!singleRead||!changes.meta?.changes)
    ? await db.prepare('UPDATE competition_team_invites SET invite_seen_at=COALESCE(invite_seen_at,?) WHERE id IN (SELECT i.id'+inviteInboxSource+' WHERE '+inviteInboxWhere+(singleRead?' AND i.id=?':'')+' ORDER BY i.created_at DESC,i.id DESC LIMIT ?)').bind(now,user.id,now,...(singleRead?[singleRead[1]]:[]),capRows).run()
    : null;
   if(singleRead&&!changes.meta?.changes&&!invites?.meta?.changes)return err(404,'Không tìm thấy thông báo.');
   return json({ok:true});
  }
  return err(405,'Phương thức không hỗ trợ.');
 }
 const [,contestId,noticeId,action]=evt;
 const access=await contestAccess(db,contestId,user);
 if(!access||(!access.owner&&!access.entry&&access.visibility!=='published'))return err(404,'Không tìm thấy cuộc thi.');
 if(!noticeId&&verb==='GET'){
  if(access.owner){
   const {results}=await db.prepare('SELECT '+fields+',a.target_entry_id,e.team AS target_team,0 AS unread FROM announcements a LEFT JOIN entries e ON e.id=a.target_entry_id WHERE a.competition_id=? ORDER BY a.pinned DESC,a.publish_at DESC,a.created_at DESC LIMIT ?').bind(contestId,capRows).all();
   const count=await db.prepare('SELECT COUNT(*) AS n FROM entries WHERE competition_id=?').bind(contestId).first();
   return json({announcements:results.map(publicShape),canManage:true,recipient_count:count.n},200,{'Cache-Control':'private, no-store',Vary:'Cookie'});
  }
  const reader=user?.id??null,entryId=access.entry?.id??null;
  const {results}=await db.prepare("SELECT "+fields+",CASE WHEN ? IS NOT NULL AND r.read_at IS NULL THEN 1 ELSE 0 END AS unread FROM announcements a LEFT JOIN announcement_reads r ON r.announcement_id=a.id AND r.account_id=? WHERE a.competition_id=? AND a.publish_at<=? AND (a.audience='public' OR (? IS NOT NULL AND (a.audience='participants' OR (a.audience='team' AND a.target_entry_id=?)))) ORDER BY a.pinned DESC,a.publish_at DESC,a.created_at DESC LIMIT ?").bind(entryId,reader,contestId,now,entryId,entryId,capRows).all();
  return json({announcements:results.map(publicShape),canManage:false});
 }
 if(verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 if(!user)return err(401,'Hãy đăng nhập để quản lý thông báo.');
 if(!access.owner)return err(403,'Chỉ ban tổ chức cuộc thi được quản lý thông báo.');
 if(noticeId&&action==='delete'){
  const r=await db.prepare('DELETE FROM announcements WHERE id=? AND competition_id=?').bind(noticeId,contestId).run();
  return r.meta?.changes?json({ok:true}):err(404,'Không tìm thấy thông báo.');
 }
 const original=noticeId?await db.prepare('SELECT audience,target_entry_id,pinned,publish_at FROM announcements WHERE id=? AND competition_id=?').bind(noticeId,contestId).first():null;
 if(noticeId&&!original)return err(404,'Không tìm thấy thông báo.');
 const input=validConfig(await readBody(req),now,original);
 if(!input)return err(422,'Thông báo không hợp lệ. Thông báo đã gửi không thể đổi đối tượng hoặc thời điểm.');
 if(input.target&&!await db.prepare('SELECT id FROM entries WHERE id=? AND competition_id=?').bind(input.target,contestId).first())return err(422,'Đội phải thuộc cuộc thi này.');
 if(noticeId){
  const r=await db.prepare('UPDATE announcements SET title=?,message=?,audience=?,target_entry_id=?,pinned=?,publish_at=?,updated_at=? WHERE id=? AND competition_id=? AND (publish_at>? OR (audience=? AND target_entry_id IS ? AND publish_at=?)) AND (?=0 OR (SELECT COUNT(*) FROM announcements WHERE competition_id=? AND pinned=1 AND id<>?)<3)').bind(input.title,input.message,input.audience,input.target,input.pinned,input.publish,now,noticeId,contestId,now,input.audience,input.target,input.publish,input.pinned,contestId,noticeId).run();
  return r.meta?.changes?json({ok:true}):err(409,'Thông báo đã thay đổi hoặc đủ 3 thông báo ghim.');
 }
 const id=crypto.randomUUID();
 const r=await db.prepare('INSERT INTO announcements (id,competition_id,title,message,audience,target_entry_id,pinned,publish_at,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM announcements WHERE competition_id=?)<? AND (?=0 OR (SELECT COUNT(*) FROM announcements WHERE competition_id=? AND pinned=1)<3)').bind(id,contestId,input.title,input.message,input.audience,input.target,input.pinned,input.publish,now,now,contestId,capRows,input.pinned,contestId).run();
 return r.meta?.changes?json({id},201):err(409,'Cuộc thi đã có 100 thông báo hoặc đủ 3 thông báo ghim.');
}
