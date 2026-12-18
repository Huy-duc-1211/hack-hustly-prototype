const route=/^\/api\/competitions\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/banner$/;
/** One immutable same-origin cover for a completed, authorized creator publication. */
export async function handleCompetitionBanner({db,user,p,verb,err}){
 const id=route.exec(p)?.[1];if(!id)return null;
 if(verb!=='GET')return err(405,'Ảnh bìa chỉ được lưu khi đăng cuộc thi.');
 if(!user)return err(401,'Hãy đăng nhập để xem ảnh bìa.');
 const row=await db.prepare(`SELECT b.content_type,b.bytes FROM competition_banners b
  JOIN competitions c ON c.id=b.competition_id
  WHERE c.id=? AND c.v47_sample_key IS NULL AND
  (c.visibility='published' OR c.owner_id=? OR EXISTS(SELECT 1 FROM entries e
    WHERE e.competition_id=c.id AND (e.account_id=? OR EXISTS(SELECT 1 FROM competition_team_invites i WHERE i.competition_id=e.competition_id AND i.entry_id=e.id AND i.invitee_id=?))))`).bind(id,user.id,user.id,user.id).first();
 if(!row)return err(404,'Không tìm thấy ảnh bìa.');
 return new Response(new Uint8Array(row.bytes),{headers:{
  'Content-Type':row.content_type,'Cache-Control':'private, no-store',Vary:'Cookie',
  'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
  'Content-Security-Policy':"sandbox; default-src 'none'"
 }});
}
