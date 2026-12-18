const trimmed=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
export async function handleProfile({db,user,now,p,verb,json,err,readBody,req}){
 if(p!=='/api/profile')return null;
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 if(verb==='GET'){
  const row=await db.prepare('SELECT display_name,bio,skills FROM account_profile WHERE account_id=?').bind(user.id).first();
  return json({profile:row??{display_name:user.handle,bio:'',skills:''}});
 }
 if(verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 const b=await readBody(req),name=trimmed(b.display_name,60),bio=trimmed(b.bio,1000),skills=trimmed(b.skills,360);
 if(!name||bio===null||skills===null)return err(422,'Tên hiển thị, giới thiệu hoặc kỹ năng không hợp lệ.');
 await db.prepare('INSERT INTO account_profile(account_id,display_name,bio,skills,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET display_name=excluded.display_name,bio=excluded.bio,skills=excluded.skills,updated_at=excluded.updated_at').bind(user.id,name,bio,skills,now).run();
 return json({profile:{display_name:name,bio,skills}});
}
