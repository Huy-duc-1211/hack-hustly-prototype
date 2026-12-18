const trim=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
const fields={birthday:10,gender:60,province:100,tribe:100,social:2048,university:160,cv:2048};
function readFields(input,now){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const out={};
 for(const [name,value] of Object.entries(input)){
  if(!Object.hasOwn(fields,name))return null;
  const v=trim(value,fields[name]);if(v===null)return null;
  if(v&&name==='birthday'){
   const ms=Date.parse(v+'T00:00:00Z');
   if(!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==v||ms>now)return null;
  }
  if(v&&['social','cv'].includes(name)){
   try{const u=new URL(v);if(u.protocol!=='https:'||!u.hostname||u.username||u.password)return null;}catch{return null;}
  }
  out[name]=v;
 }
 return out;
}
const privateHeaders={'Cache-Control':'private, no-store',Vary:'Cookie'};
export async function handleProfile({db,user,now,p,verb,json,err,readBody,req}){
 if(p!=='/api/profile')return null;
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 if(verb!=='GET'&&verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 if(verb==='POST'){
  const b=await readBody(req),name=trim(b.display_name,60),bio=trim(b.bio,1000),skills=trim(b.skills,360),extra=readFields(b.details??{},now);
  if(!name||bio===null||skills===null||!extra)return err(422,'Thông tin hồ sơ chưa hợp lệ. Liên kết cần dùng HTTPS.');
  await db.prepare('INSERT INTO account_profile(account_id,display_name,bio,skills,details,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET display_name=excluded.display_name,bio=excluded.bio,skills=excluded.skills,details=json_patch(account_profile.details,excluded.details),updated_at=excluded.updated_at').bind(user.id,name,bio,skills,JSON.stringify(extra),now).run();
 }
 const row=await db.prepare('SELECT display_name,bio,skills,details FROM account_profile WHERE account_id=?').bind(user.id).first();
 const {details:raw,...rest}=row??{display_name:user.handle,bio:'',skills:'',details:'{}'},details=JSON.parse(raw);
 const flags=await db.prepare(`SELECT
 (EXISTS(SELECT 1 FROM projects WHERE owner_id=?) OR EXISTS(SELECT 1 FROM project_applications WHERE applicant_id=? AND status='accepted')) AS project,
 (EXISTS(SELECT 1 FROM competitions WHERE owner_id=?) OR EXISTS(SELECT 1 FROM entries WHERE account_id=?)) AS competition`).bind(user.id,user.id,user.id,user.id).first();
 return json({profile:{...rest,details},progress:{project:!!flags.project,competition:!!flags.competition},viewer:user.handle},200,privateHeaders);
}
