const tc = new TextEncoder();
const hex = (buffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2,'0')).join('');
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const digest = async (val) => hex(await crypto.subtle.digest('SHA-256', tc.encode(val)));
const hash = async (password, salt, pepper) => {
 const key = await crypto.subtle.importKey('raw', tc.encode(pepper+'\0'+password), 'PBKDF2', false, ['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:tc.encode(salt),iterations:100000},key,256));
};
const fixedEqual = (a,b) => { if(a.length!==b.length) return false; let v=0; for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i); return v===0; };
const ttl=7*86400;
const secureCookie=(token,age=ttl)=>'__Host-hustly_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const err=(status,error)=>json({error},status);
const value=(val,max,min=1)=>typeof val==='string'&&val.trim().length>=min&&val.trim().length<=max?val.trim():null;
const cookie=(request)=>request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-hustly_session=([a-f0-9]{64})(?:;|$)/)?.[1];
const readBody=async(request)=>{
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw [415,'Chỉ nhận JSON.'];
 const reader=request.body?.getReader();if(!reader)throw [400,'Thiếu dữ liệu.'];
 let size=0,raw='';const dc=new TextDecoder();
 for(;;){const {value:bytes,done}=await reader.read();if(done)break;size+=bytes.byteLength;if(size>16384){await reader.cancel();throw [413,'Dữ liệu quá lớn.'];}raw+=dc.decode(bytes,{stream:true});}
 let data;try{data=JSON.parse(raw+dc.decode());}catch{throw [400,'JSON không hợp lệ.'];}
 if(!data||typeof data!=='object'||Array.isArray(data))throw [400,'Dữ liệu không hợp lệ.'];
 return data;
};
const findAccount=async(db,token,now)=>token?db.prepare('SELECT a.id,a.handle FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.digest=? AND s.expires_at>?').bind(await digest(token),now).first():null;
const cap=async(db,bucket,cap,now)=>{
 const expiry=(Math.floor(now/900000)+1)*900000;
 const row=await db.prepare('INSERT INTO attempts(bucket,hits,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN expires_at<=? THEN 1 ELSE MIN(hits+1,1000) END, expires_at=excluded.expires_at RETURNING hits').bind(bucket,expiry,now).first();
 return row.hits<=cap;
};
const changed=(row)=>row.meta?.changes>0;
const record='id,title,organization,description,registration_close,submission_close,visibility,created_at';
const entryRecord='id,team,note,project_url,status,review,created_at';
async function api(req,env,url){
 const db=env.DB, now=Date.now(), p=url.pathname, verb=req.method;
 if(!db)return err(503,'Chưa cấu hình cơ sở dữ liệu.');
 if(!['GET','POST'].includes(verb))return err(405,'Phương thức không hỗ trợ.');
 if(verb==='POST'&&req.headers.get('Origin')!==url.origin)return err(403,'Nguồn yêu cầu không hợp lệ.');
 if(p==='/api/health'&&verb==='GET'){await db.prepare('SELECT id FROM competitions LIMIT 1').first();return json({ok:true});}
 if(['/api/signup','/api/login'].includes(p)&&verb==='POST'){
  if(typeof env.AUTH_PEPPER!=='string'||env.AUTH_PEPPER.length<32)return err(503,'Đăng nhập chưa được cấu hình.');
  const ip=req.headers.get('CF-Connecting-IP')??'unknown';
  if(!await cap(db,'auth:ip:'+await digest(ip),100,now))return err(429,'Bạn thử lại sau ít phút.');
  const b=await readBody(req),handle=value(b.handle,32,3)?.toLowerCase(),password=b.password;
  if(!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(handle??'')||typeof password!=='string'||password.length<12||password.length>128)return err(422,'Tên đăng nhập 3–32 ký tự; mật khẩu từ 12–128 ký tự.');
  if(!await cap(db,'auth:name:'+await digest(handle),10,now))return err(429,'Bạn thử lại sau ít phút.');
  let user=await db.prepare('SELECT id,handle,salt,password_hash FROM accounts WHERE handle=?').bind(handle).first();
  if(p.endsWith('signup')){
   if(user)return err(409,'Tên đăng nhập đã được sử dụng.');
   const salt=rand(32), id=crypto.randomUUID(), h=await hash(password,salt,env.AUTH_PEPPER);
   const result=await db.prepare('INSERT INTO accounts(id,handle,salt,password_hash,created_at) VALUES(?,?,?,?,?) ON CONFLICT(handle) DO NOTHING').bind(id,handle,salt,h,now).run();
   if(!changed(result))return err(409,'Tên đăng nhập đã được sử dụng.');
   user={id,handle};
  }else{
   const h=await hash(password,user?.salt??'0'.repeat(64),env.AUTH_PEPPER);
   if(!user||!fixedEqual(h,user.password_hash))return err(401,'Tên đăng nhập hoặc mật khẩu không đúng.');
  }
  const token=rand(32);
  await db.prepare('INSERT INTO sessions(digest,account_id,expires_at) VALUES(?,?,?)').bind(await digest(token),user.id,now+ttl*1000).run();
  await db.batch([db.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(now),db.prepare('DELETE FROM attempts WHERE expires_at<=?').bind(now)]);
  return json({handle:user.handle},p.endsWith('signup')?201:200,{'Set-Cookie':secureCookie(token)});
 }
 const token=cookie(req), user=await findAccount(db,token,now);
 if(p==='/api/me'&&verb==='GET')return json({handle:user?.handle??null});
 if(p==='/api/logout'&&verb==='POST'){
  if(token)await db.prepare('DELETE FROM sessions WHERE digest=?').bind(await digest(token)).run();
  return json({ok:true},200,{'Set-Cookie':secureCookie('',0)});
 }
 if(p==='/api/competitions'&&verb==='GET'){
  const rows=await db.prepare('SELECT '+record+' FROM competitions WHERE visibility=? ORDER BY created_at DESC LIMIT 100').bind('published').all();
  return json({competitions:rows.results});
 }
 const publicDetail=p.match(/^\/api\/competitions\/([a-f0-9-]{36})$/);
 if(publicDetail&&verb==='GET'){
  const id=publicDetail[1];
  const contest=await db.prepare('SELECT owner_id,'+record+' FROM competitions WHERE id=?').bind(id).first();
  if(!contest)return err(404,'Không tìm thấy cuộc thi.');
  const owner=!!user&&contest.owner_id===user.id;
  const entry=user?await db.prepare('SELECT '+entryRecord+' FROM entries WHERE competition_id=? AND account_id=?').bind(id,user.id).first():null;
  if(!owner&&!entry&&contest.visibility!=='published')return err(404,'Không tìm thấy cuộc thi.');
  const {owner_id,...view}=contest;
  return json({competition:view,owner,entry:entry??null});
 }
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 if(p==='/api/competitions'&&verb==='POST'){
  if(!await cap(db,'create:'+user.id,10,now))return err(429,'Đã đạt giới hạn tạo cuộc thi.');
  const b=await readBody(req),title=value(b.title,160),org=value(b.organization,160),description=value(b.description,4000);
  const reg=b.registrationClose,sub=b.submissionClose;
  if(!title||!org||!description||!Number.isSafeInteger(reg)||!Number.isSafeInteger(sub)||reg<=now||sub<reg||sub>now+366*86400000)return err(422,'Vui lòng nhập đủ thông tin và hạn đăng ký/nộp hợp lệ.');
  const id=crypto.randomUUID();
  await db.prepare('INSERT INTO competitions(id,owner_id,title,organization,description,registration_close,submission_close,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,user.id,title,org,description,reg,sub,now).run();
  return json({id},201);
 }
 if(p==='/api/mine'&&verb==='GET'){
  const own=await db.prepare('SELECT '+record+' FROM competitions WHERE owner_id=? ORDER BY created_at DESC LIMIT 100').bind(user.id).all();
  const enrolled=await db.prepare('SELECT c.id,c.title,c.organization,e.id AS entry_id,e.status FROM entries e JOIN competitions c ON e.competition_id=c.id WHERE e.account_id=? ORDER BY e.created_at DESC LIMIT 100').bind(user.id).all();
  return json({organized:own.results,enrolled:enrolled.results});
 }
 const match=p.match(/^\/api\/competitions\/([a-f0-9-]{36})(?:\/(entries|close)(?:\/([a-f0-9-]{36})\/(advance|submit|review))?)?$/);
 if(!match)return err(404,'Không tìm thấy.');
 const [,id,scope,entryId,action]=match;
 const contest=await db.prepare('SELECT owner_id,'+record+' FROM competitions WHERE id=?').bind(id).first();
 if(!contest)return err(404,'Không tìm thấy cuộc thi.');
 const owner=contest.owner_id===user.id;
 if(scope==='close'&&!entryId&&verb==='POST'){
  if(!owner)return err(403,'Chỉ người tổ chức mới được đóng cuộc thi.');
  await db.prepare("UPDATE competitions SET visibility='closed' WHERE id=? AND owner_id=?").bind(id,user.id).run();
  return json({ok:true});
 }
 if(scope!=='entries')return err(404,'Không tìm thấy.');
 if(!entryId&&verb==='GET'){
  if(!owner)return err(403,'Không có quyền xem danh sách.');
  const rows=await db.prepare('SELECT '+entryRecord+' FROM entries WHERE competition_id=? ORDER BY created_at DESC LIMIT 100').bind(id).all();
  return json({entries:rows.results});
 }
 if(!entryId&&verb==='POST'){
  if(owner)return err(403,'Ban tổ chức không tự đăng ký cuộc thi của mình.');
  const b=await readBody(req),team=value(b.team,120), note=b.note===''?'':value(b.note,1000);
  if(!team||note===null)return err(422,'Tên đội và ghi chú không hợp lệ.');
  const eid=crypto.randomUUID();
  const ins=await db.prepare("INSERT INTO entries(id,competition_id,account_id,team,note,created_at) SELECT ?,id,?,?,?,? FROM competitions WHERE id=? AND visibility='published' AND registration_close>? ON CONFLICT(competition_id,account_id) DO NOTHING").bind(eid,user.id,team,note,now,id,now).run();
  return changed(ins)?json({id:eid},201):err(409,'Đã đăng ký hoặc đã đóng đăng ký.');
 }
 if(!entryId||verb!=='POST')return err(404,'Không tìm thấy.');
 if(action==='advance'){
  if(!owner)return err(403,'Chỉ ban tổ chức được duyệt qua vòng.');
  const r=await db.prepare("UPDATE entries SET status='advanced' WHERE id=? AND competition_id=? AND status='registered' AND EXISTS (SELECT 1 FROM competitions WHERE id=? AND visibility='published')").bind(entryId,id,id).run();
  return changed(r)?json({ok:true}):err(409,'Không thể chuyển vòng ở trạng thái hiện tại.');
 }
 if(action==='review'){
  if(!owner)return err(403,'Chỉ ban tổ chức được duyệt bài.');
  const b=await readBody(req),review=value(b.review,2000);
  if(!review)return err(422,'Vui lòng nhập nhận xét.');
  const r=await db.prepare("UPDATE entries SET status='reviewed',review=? WHERE id=? AND competition_id=? AND status='submitted'").bind(review,entryId,id).run();
  return changed(r)?json({ok:true}):err(409,'Chưa có bài để duyệt.');
 }
 if(action==='submit'){
  const b=await readBody(req);let link;try{link=new URL(value(b.url,2048)??'');}catch{return err(422,'Link bài nộp không hợp lệ.');}
  if(link.protocol!=='https:'||link.username||link.password)return err(422,'Chỉ chấp nhận link HTTPS không chứa thông tin đăng nhập.');
  const r=await db.prepare("UPDATE entries SET status='submitted',project_url=? WHERE id=? AND competition_id=? AND account_id=? AND status='advanced' AND EXISTS (SELECT 1 FROM competitions WHERE id=? AND visibility='published' AND submission_close>?)").bind(link.href,entryId,id,user.id,id,now).run();
  return changed(r)?json({ok:true}):err(409,'Không có quyền nộp hoặc đã qua hạn.');
 }
 return err(404,'Không tìm thấy.');
}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(!url.pathname.startsWith('/api/')){
  if(req.method==='GET'||req.method==='HEAD'){
   if(url.pathname==='/operations'||url.pathname==='/operations/'){
    const id=url.searchParams.get('id'),view=url.searchParams.get('view'),views={login:'/login',signup:'/signup',mine:'/your-activities',create:'/create-competition'};
    const path=/^[a-f0-9-]{36}$/.test(id??'')?'/competitions/'+id:(Object.hasOwn(views,view)?views[view]:'/');
    return new Response(null,{status:302,headers:{Location:path,'Cache-Control':'no-store'}});
   }
   if(/^\/(?:login|signup|create-competition|your-activities|competitions\/[a-f0-9-]{36})\/?$/.test(url.pathname)){
    return env.ASSETS.fetch(new Request(new URL('/',url.origin),req));
   }
  }
  return env.ASSETS.fetch(req);
 }
 try{return await api(req,env,url);}catch(e){
  if(Array.isArray(e))return err(e[0],e[1]);
  console.error('Backend request failed:',e?.name||'Error');
  return err(503,'Tạm thời không truy cập được dữ liệu.');
 }
}};
