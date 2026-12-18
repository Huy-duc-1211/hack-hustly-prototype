import {readProjectCreate,mediaStatements,listProjectMedia,listMilestones,contentRoute,projectContent} from './project-content.mjs';
const UUID='[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const uuid=new RegExp('^'+UUID+'$');
const urlPattern=new RegExp('^/api/projects/('+UUID+')(?:/(applications|settings|follow|comments|reports|withdraw)(?:/('+UUID+')/decide)?)?$');
const TYPES=['Product','Volunteer','Research','Creative','Others'];
const DURATIONS=['1-2 weeks','1-3 months','3-6 months','6+ months','Custom dates'];
const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
const shortList=(xs,max,length)=>Array.isArray(xs)&&xs.length<=max&&xs.every(x=>str(x,1,length))?[...new Set(xs.map(x=>x.trim()))]:null;
const plainObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const changed=v=>Number(v.meta?.changes)>0;
const day=(value)=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const t=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value?value:null;
};
const safeLink=v=>{
 if(!str(v,1,2048))return null;
 try{const u=new URL(v.trim());return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname?u.href:null;}catch{return null;}
};
const baseFields=`p.id,p.title,p.description,p.project_type,p.duration,p.start_date,p.end_date,p.visibility,p.recruiting,p.status,p.links,p.questions,p.created_at,p.updated_at,o.handle AS lead,
  (SELECT id FROM project_media m WHERE m.project_id=p.id AND m.slot=0) AS cover_id,
  (SELECT COUNT(*) FROM project_follows f WHERE f.project_id=p.id) AS followers,
  (SELECT COUNT(*) FROM project_applications a WHERE a.project_id=p.id AND a.status='accepted')+1 AS members,
  (SELECT COALESCE(SUM(r.seats),0) FROM project_roles r WHERE r.project_id=p.id)+1 AS capacity,
  (SELECT COUNT(*) FROM project_comments c WHERE c.project_id=p.id) AS comment_count`;
const listShare=`p.id,p.title,p.description,p.project_type,p.duration,p.start_date,p.end_date,p.visibility,p.recruiting,p.status,p.created_at,p.updated_at,o.handle AS lead,
  (SELECT id FROM project_media m WHERE m.project_id=p.id AND m.slot=0) AS cover_id,
  (SELECT COUNT(*) FROM project_follows f WHERE f.project_id=p.id) AS followers,
  (SELECT COUNT(*) FROM project_applications a WHERE a.project_id=p.id AND a.status='accepted')+1 AS members,
  (SELECT COALESCE(SUM(r.seats),0) FROM project_roles r WHERE r.project_id=p.id)+1 AS capacity`;
const listProjection=`SELECT ${listShare},
  (SELECT COALESCE(GROUP_CONCAT(r.name,' '),'') FROM project_roles r WHERE r.project_id=p.id) AS role_names,
  (SELECT COUNT(*) FROM project_roles r WHERE r.project_id=p.id AND r.seats>(SELECT COUNT(*) FROM project_applications a WHERE a.role_id=r.id AND a.status='accepted')) AS open_roles`;
const roleList=`SELECT r.id,r.name,r.seats,r.skills,(SELECT COUNT(*) FROM project_applications a WHERE a.role_id=r.id AND a.status='accepted') AS filled
 FROM project_roles r WHERE r.project_id=? ORDER BY r.display_order ASC`;
const ownApplication=`SELECT a.id,a.role_id,r.name AS role,a.skills,a.note,a.answers,a.status,a.created_at,a.updated_at
 FROM project_applications a JOIN project_roles r ON r.id=a.role_id WHERE a.project_id=? AND a.applicant_id=?`;
const hydrateApp=(app)=>app?{...app,skills:JSON.parse(app.skills),answers:JSON.parse(app.answers)}:null;
function validateProject(b){
 const title=str(b.title,1,80),description=str(b.description,1,1000),type=b.type??'Others',duration=b.duration;
 const visibility=b.visibility??'public', recruiting=b.recruiting??false;
 if(!title||!description||!TYPES.includes(type)||!DURATIONS.includes(duration)||!['public','private'].includes(visibility)||typeof recruiting!=='boolean')return null;
 const start=b.startDate?day(b.startDate):null,end=b.endDate?day(b.endDate):null;
 if((b.startDate&&!start)||(b.endDate&&!end)||(start&&end&&start>end)||(duration==='Custom dates'&&(!start||!end)))return null;
 const sourceRoles=b.roles??[];
 if(!Array.isArray(sourceRoles)||sourceRoles.length>8)return null;
 const roles=[], names=new Set();
 for(const raw of sourceRoles){
  if(!plainObject(raw))return null;
  const name=str(raw.name,1,60),seats=raw.seats,skills=shortList(raw.skills??[],12,45);
  if(!name||names.has(name.toLowerCase())||!Number.isInteger(seats)||seats<1||seats>10||!skills)return null;
  names.add(name.toLowerCase()); roles.push({name,seats,skills});
 }
 if(recruiting&&(!roles.length||visibility==='private'))return null;
 const questions=shortList(b.questions??[],10,200);
 if(!questions)return null;
 const rawLinks=b.links??[];
 if(!Array.isArray(rawLinks)||rawLinks.length>6)return null;
 const links=[];
 for(const raw of rawLinks){
  if(!plainObject(raw))return null;
  const title=str(raw.title,1,60),url=safeLink(raw.url);
  if(!title||!url)return null;
  links.push({title,url});
 }
 return {title,description,type,duration,start,end,visibility,recruiting,roles,questions,links};
}
export async function projectsApi(req,{db,user,readBody,json,err,cap,now=Date.now()}){
 const url=new URL(req.url),path=url.pathname,method=req.method;
 // Keep this entry-point safe even if used outside the worker's global guards.
 if(!['GET','POST'].includes(method))return err(405,'Phương thức không hỗ trợ.');
 if(method==='POST'&&req.headers.get('Origin')!==url.origin)return err(403,'Nguồn yêu cầu không hợp lệ.');
 if(path==='/api/projects'&&method==='GET'){
  const rs=await db.prepare(`${listProjection},
   (SELECT a.status FROM project_applications a WHERE a.project_id=p.id AND a.applicant_id=?) AS viewer_application_status
   FROM projects p JOIN accounts o ON o.id=p.owner_id WHERE p.visibility='public' AND p.v47_sample_key IS NULL ORDER BY p.created_at DESC,p.id DESC LIMIT 100`).bind(user?.id??null).all();
  return json({projects:rs.results});
 }
 if(path==='/api/projects'&&method==='POST'){
  if(!user)return err(401,'Hãy đăng nhập để tạo dự án.');
  if(!await cap(db,'project-create:'+user.id,10,now))return err(429,'Bạn thử lại sau ít phút.');
  const {payload,media}=await readProjectCreate(req,readBody);const b=validateProject(payload);if(!b)return err(422,'Thông tin dự án chưa hợp lệ. Tuyển thành viên cần dự án công khai và ít nhất một vai trò.');
  const id=crypto.randomUUID();
  const stmts=[db.prepare('INSERT INTO projects(id,owner_id,title,description,project_type,duration,start_date,end_date,visibility,recruiting,links,questions,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,user.id,b.title,b.description,b.type,b.duration,b.start,b.end,b.visibility,+b.recruiting,JSON.stringify(b.links),JSON.stringify(b.questions),now,now)];
  for(const [index,r] of b.roles.entries())stmts.push(db.prepare('INSERT INTO project_roles(id,project_id,name,seats,skills,display_order) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,r.name,r.seats,JSON.stringify(r.skills),index));
  await db.batch([...stmts,...mediaStatements(db,id,media,now)]);
  return json({id},201);
 }
 if(path==='/api/projects/mine'&&method==='GET'){
  if(!user)return err(401,'Hãy đăng nhập để xem hoạt động.');
  const own=await db.prepare(`${listProjection},p.v47_sample_key FROM projects p JOIN accounts o ON o.id=p.owner_id WHERE p.owner_id=? ORDER BY p.created_at DESC,p.id DESC LIMIT 100`).bind(user.id).all();
  const joined=await db.prepare(`${listProjection},a.status AS application_status,r.name AS applied_role FROM project_applications a JOIN projects p ON p.id=a.project_id JOIN accounts o ON o.id=p.owner_id JOIN project_roles r ON r.id=a.role_id WHERE a.applicant_id=? AND p.v47_sample_key IS NULL ORDER BY a.created_at DESC,p.id DESC LIMIT 100`).bind(user.id).all();
  const followed=await db.prepare(`${listProjection} FROM project_follows f JOIN projects p ON p.id=f.project_id JOIN accounts o ON o.id=p.owner_id WHERE f.account_id=? AND p.visibility='public' AND p.v47_sample_key IS NULL ORDER BY f.created_at DESC,p.id DESC LIMIT 100`).bind(user.id).all();
  return json({viewer:user.handle,owned:own.results,applications:joined.results,followed:followed.results},200,{'Cache-Control':'private, no-store',Vary:'Cookie'});
 }
 const mediaOrTimeline=path.match(contentRoute);
 const m=mediaOrTimeline||path.match(urlPattern);
 if(!m)return err(404,'Không tìm thấy dự án.');
 const [,id,area,applicationId]=m;
 if(!mediaOrTimeline&&applicationId&&area!=='applications')return err(404,'Không tìm thấy thao tác.');
 const project=await db.prepare(`SELECT p.owner_id,p.v47_sample_key,${baseFields} FROM projects p JOIN accounts o ON o.id=p.owner_id WHERE p.id=?`).bind(id).first();
 if(!project)return err(404,'Không tìm thấy dự án.');
 const owner=!!user&&project.owner_id===user.id;
 const own=user?await db.prepare(ownApplication).bind(id,user.id).first():null;
 const member=owner||own?.status==='accepted';
 if(project.visibility==='private'&&!member)return err(404,'Không tìm thấy dự án.');
 if(mediaOrTimeline)return projectContent(req,{db,user,readBody,json,err,cap,now,id,area,ref:applicationId,project,owner});
 if(!area&&method==='GET'){
  const roles=(await db.prepare(roleList).bind(id).all()).results.map(r=>({...r,skills:JSON.parse(r.skills)}));
  const followed=user?!!await db.prepare('SELECT 1 FROM project_follows WHERE project_id=? AND account_id=?').bind(id,user.id).first():false;
  // Only the owner and accepted participants can see individual teammate handles.
  const teammates=member?(await db.prepare("SELECT a.handle,r.name AS role FROM project_applications x JOIN accounts a ON a.id=x.applicant_id JOIN project_roles r ON r.id=x.role_id WHERE x.project_id=? AND x.status='accepted' ORDER BY x.updated_at ASC LIMIT 80").bind(id).all()).results:[];
  const {owner_id,v47_sample_key,...view}=project;
  const [media,milestones]=user?await Promise.all([listProjectMedia(db,id),listMilestones(db,id)]):[[],[]];
  return json({project:{...view,links:JSON.parse(view.links),questions:JSON.parse(view.questions)},roles,owner,member,followed,teammates,media,milestones,application:hydrateApp(own)});
 }
 if(area==='comments'&&method==='GET'){
  const rows=await db.prepare('SELECT c.id,c.body,c.created_at,a.handle AS author FROM project_comments c JOIN accounts a ON a.id=c.author_id WHERE c.project_id=? ORDER BY c.created_at DESC,c.id DESC LIMIT 100').bind(id).all();
  return json({comments:rows.results});
 }
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 if(area==='reports'&&method==='POST'){
  if(!await cap(db,'project-report:'+user.id,8,now))return err(429,'Vui lòng thử lại sau.');
  const body=await readBody(req),reason=str(body.reason,1,500);if(!reason)return err(422,'Vui lòng nêu lý do, tối đa 500 ký tự.');
  const inserted=await db.prepare('INSERT INTO project_reports(id,project_id,reporter_id,reason,created_at) VALUES(?,?,?,?,?) ON CONFLICT(project_id,reporter_id) DO NOTHING').bind(crypto.randomUUID(),id,user.id,reason,now).run();
  return changed(inserted)?json({recorded:true},201):err(409,'Bạn đã báo cáo dự án này.');
 }
 if(area==='settings'&&method==='POST'){
  if(!owner)return err(403,'Chỉ người phụ trách mới được chỉnh sửa.');
  const b=await readBody(req),status=b.status??project.status,recruiting=b.recruiting??!!project.recruiting;
  if(!['active','completed'].includes(status)||typeof recruiting!=='boolean'||(recruiting&&(status==='completed'||project.visibility!=='public'||project.capacity===1)))return err(422,'Trạng thái dự án hoặc tuyển thành viên chưa hợp lệ.');
  await db.prepare('UPDATE projects SET status=?,recruiting=?,updated_at=? WHERE id=? AND owner_id=?').bind(status,+recruiting,now,id,user.id).run();
  return json({ok:true});
 }
 if(area==='applications'&&!applicationId&&method==='GET'){
  if(!owner)return err(403,'Chỉ người phụ trách mới xem được hồ sơ.');
  const rows=await db.prepare(`SELECT a.id,a.role_id,r.name AS role,o.handle AS applicant,a.skills,a.note,a.answers,a.status,a.created_at,a.updated_at
  FROM project_applications a JOIN project_roles r ON r.id=a.role_id JOIN accounts o ON o.id=a.applicant_id
  WHERE a.project_id=? ORDER BY a.created_at DESC,a.id DESC LIMIT 100`).bind(id).all();
  return json({applications:rows.results.map(hydrateApp)});
 }
 if(area==='applications'&&!applicationId&&method==='POST'){
  if(owner)return err(403,'Người phụ trách không ứng tuyển vào dự án của mình.');
  if(!await cap(db,'project-apply:'+user.id,25,now))return err(429,'Bạn thử lại sau ít phút.');
  const b=await readBody(req),role=typeof b.roleId==='string'&&uuid.test(b.roleId)?b.roleId:null,skills=shortList(b.skills??[],12,45),note=str(b.note??'',0,500),questions=JSON.parse(project.questions);
  const answers=b.answers??[];
  if(!role||!skills||note===null||!Array.isArray(answers)||answers.length!==questions.length||answers.some(a=>!str(a,1,500)))return err(422,'Vui lòng chọn vai trò và trả lời đầy đủ câu hỏi.');
  const rid=await db.prepare('SELECT 1 FROM project_roles WHERE project_id=? AND id=?').bind(id,role).first();
  if(!rid)return err(422,'Vai trò không thuộc dự án này.');
  const appId=crypto.randomUUID();
  const r=await db.prepare(`INSERT INTO project_applications(id,project_id,role_id,applicant_id,skills,note,answers,created_at,updated_at)
  SELECT ?,p.id,x.id,?,?,?,?,?,? FROM projects p JOIN project_roles x ON x.project_id=p.id
  WHERE p.id=? AND p.owner_id<>? AND p.visibility='public' AND p.status='active' AND p.recruiting=1 AND x.id=?
  AND x.seats>(SELECT COUNT(*) FROM project_applications a WHERE a.role_id=x.id AND a.status='accepted')
  ON CONFLICT(project_id,applicant_id) DO NOTHING`).bind(appId,user.id,JSON.stringify(skills),note,JSON.stringify(answers.map(x=>x.trim())),now,now,id,user.id,role).run();
  return changed(r)?json({id:appId,status:'pending'},201):err(409,'Dự án không còn nhận hồ sơ hoặc bạn đã ứng tuyển.');
 }
 if(area==='applications'&&applicationId&&method==='POST'){
  if(!owner)return err(403,'Chỉ người phụ trách mới được duyệt hồ sơ.');
  const b=await readBody(req),status=b.status;
  if(!['accepted','rejected'].includes(status))return err(422,'Quyết định không hợp lệ.');
  const r=await db.prepare(`UPDATE project_applications
   SET status=?,updated_at=? WHERE id=? AND project_id=? AND status='pending'
   AND EXISTS (SELECT 1 FROM projects p WHERE p.id=project_applications.project_id AND p.owner_id=? AND (p.status='active' OR ?='rejected'))
   AND (?='rejected' OR (SELECT COUNT(*) FROM project_applications x WHERE x.role_id=project_applications.role_id AND x.status='accepted')<(SELECT seats FROM project_roles WHERE id=project_applications.role_id))`)
   .bind(status,now,applicationId,id,user.id,status,status).run();
  return changed(r)?json({ok:true,status}):err(409,'Hồ sơ đã được xử lý, dự án đã kết thúc, hoặc vai trò đã đủ người.');
 }
 if(area==='withdraw'&&method==='POST'){
  const r=await db.prepare("UPDATE project_applications SET status='withdrawn',updated_at=? WHERE project_id=? AND applicant_id=? AND status='pending'").bind(now,id,user.id).run();
  return changed(r)?json({ok:true}):err(409,'Không có hồ sơ đang chờ để rút.');
 }
 if(area==='follow'&&method==='POST'){
  const b=await readBody(req);if(typeof b.follow!=='boolean')return err(422,'Lựa chọn không hợp lệ.');
  if(b.follow)await db.prepare('INSERT INTO project_follows(project_id,account_id,created_at) VALUES(?,?,?) ON CONFLICT(project_id,account_id) DO NOTHING').bind(id,user.id,now).run();
  else await db.prepare('DELETE FROM project_follows WHERE project_id=? AND account_id=?').bind(id,user.id).run();
  return json({ok:true,followed:b.follow});
 }
 if(area==='comments'&&method==='POST'){
  if(!await cap(db,'project-comment:'+user.id,20,now))return err(429,'Bạn thử lại sau ít phút.');
  const b=await readBody(req),body=str(b.body,1,600);if(!body)return err(422,'Bình luận phải có 1 đến 600 ký tự.');
  const commentId=crypto.randomUUID();
  await db.prepare('INSERT INTO project_comments(id,project_id,author_id,body,created_at) VALUES(?,?,?,?,?)').bind(commentId,id,user.id,body,now).run();
  return json({id:commentId},201);
 }
 return err(405,'Phương thức không hỗ trợ.');
}
