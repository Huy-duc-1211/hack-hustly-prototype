import {handleAI} from './features/ai.mjs';
import {handleRoundWorkflow} from './features/round-workflow.mjs';
import {handleGrading} from './features/grading.mjs';
import {handleCompetitionBanner} from './features/competition-banner.mjs';
import {handleTeamInvites} from './features/team-invites.mjs';
import {handleNotificationPreferences} from './features/notification-preferences.mjs';
import {handleSampleBoundary} from './features/sample-boundary.mjs';
import {handleV47Samples} from './features/v47-samples.mjs';
import {handlePdf} from './features/submission-pdf.mjs';
import {handleOrganizer} from './features/organizer.mjs';
import {projectsApi} from './features/projects.mjs';
import {participantEntryColumns,participantEntry,registerParticipant,submitParticipantLink} from './features/participant.mjs';
import {handleEngagement} from './features/engagement.mjs';
import {handleAwards} from './features/awards.mjs';
import {handleResults} from './features/results.mjs';
import {handleProfile} from './features/profile.mjs';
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
const readBody=async(request,limit=16384)=>{
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw [415,'Chỉ nhận JSON.'];
 const reader=request.body?.getReader();if(!reader)throw [400,'Thiếu dữ liệu.'];
 let size=0,raw='';const dc=new TextDecoder();
 for(;;){const {value:bytes,done}=await reader.read();if(done)break;size+=bytes.byteLength;if(size>limit){await reader.cancel();throw [413,'Dữ liệu quá lớn.'];}raw+=dc.decode(bytes,{stream:true});}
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
const record='id,title,organization,description,registration_close,submission_close,visibility,created_at,competition_type,category,organizer_type,audience';
const facetChoices={
 competition_type:['Hackathon','Thi giải tình huống','Pitch / Khởi nghiệp','Tranh biện / MUN','Nghiên cứu / Bài viết'],
 category:['Công nghệ & Kỹ thuật','Kinh doanh & Kinh tế','Khoa học & Nghiên cứu','Chính sách, Pháp luật & Xã hội','Y tế & Công nghệ sinh học','Khác'],
 organizer_type:['Tổ chức sinh viên','Doanh nghiệp / Tổ chức / NGO'],
 audience:['Học sinh THPT','Sinh viên đại học','Người đi làm']
};
const entryRecord='id,team,note,project_url,status,review,created_at'+participantEntryColumns;
async function api(req,env,url,execution){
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
 // A document opened before a same-browser account switch must not act as the newer account.
 const viewer=req.headers.get('X-Hustly-Viewer');
 if(viewer!==null&&viewer!==user?.handle)return json({error:'Tài khoản đã thay đổi, hãy tải lại trang.'},409,{'Cache-Control':'private, no-store','X-Hustly-Viewer-Mismatch':'1',Vary:'Cookie'});

 if(p==='/api/me'&&verb==='GET')return json({handle:user?.handle??null});
 if(p==='/api/logout'&&verb==='POST'){
  if(token)await db.prepare('DELETE FROM sessions WHERE digest=?').bind(await digest(token)).run();
  return json({ok:true},200,{'Set-Cookie':secureCookie('',0)});
 }
 const catalog=await handleV47Samples({db,user,p,verb,json,err});
 if(catalog)return catalog;
 const sample=await handleSampleBoundary({db,user,p,verb,json,err});
 if(sample)return sample;
 const contestBanner=await handleCompetitionBanner({db,user,p,verb,err});
 if(contestBanner)return contestBanner;
 if(p==='/api/competitions'&&verb==='GET'){
  const rows=await db.prepare('SELECT '+record+', COALESCE((SELECT registration_opens_at FROM competition_organizer WHERE competition_id=competitions.id),0) AS registration_open, (SELECT COUNT(*) FROM entries WHERE competition_id=competitions.id) AS entry_count, EXISTS(SELECT 1 FROM competition_banners b WHERE b.competition_id=competitions.id) AS has_banner FROM competitions WHERE visibility=? AND v47_sample_key IS NULL ORDER BY created_at DESC LIMIT 100').bind('published').all();
  return json({competitions:rows.results});
 }
 const roundsContext={db,user,p,verb,req,now,json,err,readBody,env,waitUntil:execution?.waitUntil?.bind(execution)};
 const grading=await handleGrading(roundsContext);
 if(grading)return grading;
 const roundFlow=await handleRoundWorkflow(roundsContext);
 if(roundFlow)return roundFlow;
 const pdf=await handlePdf({db,user,now,p,verb,req,json,err});
 if(pdf)return pdf;
 const organizer=await handleOrganizer({db,user,now,p,verb,req,json,err,readBody,cap,quickFilm:env.HUSTLY_QUICK_FILM==='1'});
 if(organizer)return organizer;
 const teamInvites=await handleTeamInvites({db,user,now,p,verb,req,json,err,readBody,cap});
 if(teamInvites)return teamInvites;
 const prefs=await handleNotificationPreferences({db,user,p,verb,req,readBody,json,err});
 if(prefs)return prefs;
 const engagement=await handleEngagement({db,user,now,p,verb,req,json,err,readBody});
 if(engagement)return engagement;
 if(p==='/api/projects'||p.startsWith('/api/projects/'))return projectsApi(req,{db,user,readBody,json,err,cap,now});
 const awards=await handleAwards({db,user,now,p,verb,json,err,readBody,req});
 if(awards)return awards;
 const results=await handleResults({db,user,now,p,verb,json,err,readBody,req});
 if(results)return results;
 const profile=await handleProfile({db,user,now,p,verb,json,err,readBody,req});
 if(profile)return profile;
 const publicDetail=p.match(/^\/api\/competitions\/([a-f0-9-]{36})$/);
 if(publicDetail&&verb==='GET'){
  const id=publicDetail[1];
  const contest=await db.prepare(`SELECT owner_id,${record},
 COALESCE((SELECT registration_opens_at FROM competition_organizer WHERE competition_id=competitions.id),0) AS registration_open,
 COALESCE((SELECT r.starts_at FROM competition_rounds r JOIN competition_organizer o ON o.competition_id=r.competition_id AND o.revision>0 WHERE r.competition_id=competitions.id AND r.submission_kind='link' LIMIT 1),0) AS submission_open, EXISTS(SELECT 1 FROM competition_banners b WHERE b.competition_id=competitions.id) AS has_banner FROM competitions WHERE id=?`).bind(id).first();
  if(!contest)return err(404,'Không tìm thấy cuộc thi.');
  const owner=!!user&&contest.owner_id===user.id;
  const entry=user?await db.prepare('SELECT '+entryRecord+' FROM entries WHERE competition_id=? AND account_id=?').bind(id,user.id).first():null;
  const joined=!entry&&user?await db.prepare("SELECT e.id,e.team,e.status,e.review,e.project_url,e.created_at,e.application_json,e.submission_receipt_id,e.submitted_at,e.submission_filename FROM entries e JOIN competition_team_invites i ON i.entry_id=e.id AND i.competition_id=e.competition_id WHERE e.competition_id=? AND i.invitee_id=?").bind(id,user.id).first():null;
  if(!owner&&!entry&&!joined&&contest.visibility!=='published')return err(404,'Không tìm thấy cuộc thi.');
  const {owner_id,...view}=contest;
  const shared=participantEntry(joined);
  if(shared?.registration)delete shared.registration.answers;
  return json({competition:view,owner,entry:entry?participantEntry(entry):shared,...(shared?{entry_role:'member'}:{})});
 }
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 const ai=await handleAI({db,user,now,p,verb,req,json,err,readBody,cap,digest,value,model:env.AI});
 if(ai)return ai;
 if(p==='/api/competition-suggestions'&&verb==='POST'){
  if(!await cap(db,'competition-suggestion:'+user.id,8,now))return err(429,'Bạn đã đạt giới hạn gửi đề xuất.');
  const body=await readBody(req),suggestion=value(body.suggestion,500);
  if(!suggestion)return err(422,'Nhập tên hoặc liên kết cuộc thi, tối đa 500 ký tự.');
  await db.prepare('INSERT INTO competition_suggestions(id,account_id,suggestion,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),user.id,suggestion,now).run();
  return json({recorded:true},201);
 }
 if(p==='/api/competitions'&&verb==='POST'){
  if(!await cap(db,'create:'+user.id,10,now))return err(429,'Đã đạt giới hạn tạo cuộc thi.');
  const b=await readBody(req),title=value(b.title,160),org=value(b.organization,160),description=value(b.description,4000);
  const reg=b.registrationClose,sub=b.submissionClose;
  if(!title||!org||!description||!Number.isSafeInteger(reg)||!Number.isSafeInteger(sub)||reg<=now||sub<reg||sub>now+366*86400000)return err(422,'Vui lòng nhập đủ thông tin và hạn đăng ký/nộp hợp lệ.');
  const facets=Object.keys(facetChoices).map(k=>b[k]===undefined||b[k]===null||b[k]===''?null:(facetChoices[k].includes(b[k])?b[k]:false));
  if(facets.includes(false))return err(422,'Thông tin phân loại cuộc thi không hợp lệ.');
  const id=crypto.randomUUID();
  await db.prepare('INSERT INTO competitions(id,owner_id,title,organization,description,registration_close,submission_close,created_at,competition_type,category,organizer_type,audience) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,user.id,title,org,description,reg,sub,now,...facets).run();
  return json({id},201);
 }
 if(p==='/api/mine'&&verb==='GET'){
  // These are the signed-in account's contest summaries. Entry status and
  // contest timeline are distinct, so archived activities can still be shown.
  const fields='c.id,c.title,c.organization,c.registration_close,c.submission_close,c.visibility,c.created_at,c.competition_type,c.category,c.organizer_type,c.audience,COALESCE(o.registration_opens_at,0) AS registration_open,EXISTS(SELECT 1 FROM competition_banners b WHERE b.competition_id=c.id) AS has_banner';
  const config='LEFT JOIN competition_organizer o ON o.competition_id=c.id';
  const own=await db.prepare(`SELECT ${fields},c.description,c.v47_sample_key FROM competitions c ${config} WHERE c.owner_id=? ORDER BY c.created_at DESC,c.id DESC LIMIT 100`).bind(user.id).all();
  const enrolled=await db.prepare(`SELECT ${fields},e.id AS entry_id,e.status FROM entries e JOIN competitions c ON c.id=e.competition_id ${config} WHERE (e.account_id=? OR EXISTS(SELECT 1 FROM competition_team_invites ti WHERE ti.competition_id=e.competition_id AND ti.entry_id=e.id AND ti.invitee_id=?)) AND c.v47_sample_key IS NULL ORDER BY e.created_at DESC,e.id DESC LIMIT 100`).bind(user.id,user.id).all();
  return json({viewer:user.handle,organized:own.results,enrolled:enrolled.results},200,{'Cache-Control':'private, no-store',Vary:'Cookie'});
 }
 const match=p.match(/^\/api\/competitions\/([a-f0-9-]{36})(?:\/(entries|close)(?:\/([a-f0-9-]{36})\/(advance|submit|review))?)?$/);
 if(!match)return err(404,'Không tìm thấy.');
 const [,id,scope,entryId,action]=match;
 const contest=await db.prepare(`SELECT owner_id,${record},
 COALESCE((SELECT registration_opens_at FROM competition_organizer WHERE competition_id=competitions.id),0) AS registration_open,
 COALESCE((SELECT r.starts_at FROM competition_rounds r JOIN competition_organizer o ON o.competition_id=r.competition_id AND o.revision>0 WHERE r.competition_id=competitions.id AND r.submission_kind='link' LIMIT 1),0) AS submission_open FROM competitions WHERE id=?`).bind(id).first();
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
  return json({entries:rows.results.map(participantEntry)});
 }
 if(!entryId&&verb==='POST'){
  if(owner)return err(403,'Ban tổ chức không tự đăng ký cuộc thi của mình.');
  // Never auto-admit an entry in a historical contest, even if its title matches.
  const loopback=env.HUSTLY_LOCAL_DEMO_AUTO_APPROVE==='academic-ai-cv'&&url.protocol==='http:'&&url.hostname==='127.0.0.1';
  const localAcademicDemo=contest.title==='Academic AI Hackathon 2026'&&(loopback||
   (env.HUSTLY_QUICK_FILM==='1'&&!!await db.prepare('SELECT 1 FROM film_contests WHERE competition_id=?').bind(id).first()));
  const {status,data}=await registerParticipant({db,contestId:id,account:user,body:await readBody(req),now,localAcademicDemo});
  return json(data,status);
 }
 if(!entryId||verb!=='POST')return err(404,'Không tìm thấy.');
 if(await db.prepare('SELECT 1 FROM round_workflow_competitions WHERE competition_id=?').bind(id).first())return err(409,'Hãy thực hiện trong đúng vòng thi.');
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
  const {status,data}=await submitParticipantLink({db,contestId:id,entryId,account:user,body:await readBody(req),now});
  return json(data,status);
 }
 return err(404,'Không tìm thấy.');
}
// Read-only asset routing. The v47 HTML keeps its original relative URLs byte-for-byte.
const exactUuid='[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const exactEvent=new RegExp('^/competitions/('+exactUuid+')(/?)$');
const legacyEvent=new RegExp('^/live/competitions/'+exactUuid+'/?$');
const v47Assets=/^(?:app\.js|style\.css|language\.js|hack-hustly-cover\.png|fonts\/(?:Manrope\.ttf|OFL-Manrope\.txt|OFL\.txt|inter-bold\.woff|inter-regular\.woff))$/;
const asset=(env,req,origin,path)=>env.ASSETS.fetch(new Request(new URL(path,origin),req));
// Assets canonicalize /login-v47.html to /login-v47 on Cloudflare. Keep the
// public browser URL on /login (and its original return query).
async function v47AuthDocument(req,env,url,path){
 let res=await asset(env,req,url.origin,path+'.html');
 if([301,302,307,308].includes(res.status)){
  const location=res.headers.get('Location');
  if(!location||new URL(location,url.origin).href!==new URL(path,url.origin).href) return new Response(null,{status:502});
  res=await asset(env,req,url.origin,path);
 }
 if(res.status!==200)return new Response('Không tải được trang đăng nhập.',{status:503,headers:{'Cache-Control':'no-store','Content-Type':'text/plain;charset=UTF-8'}});
 const headers=new Headers(res.headers);headers.set('Cache-Control','no-store');
 return new Response(res.body,{status:200,headers});
}

async function v47Document(req,env,url,path){
 const next=url.pathname;
 const token=cookie(req);
 const toAuth=()=>new Response(null,{status:302,headers:{
  Location:'/login?'+new URLSearchParams({next}),'Cache-Control':'private, no-store',Vary:'Cookie'
 }});
 if(!token)return toAuth();
 try{
  if(!await findAccount(env.DB,token,Date.now()))return toAuth();
  const view=await asset(env,req,url.origin,path);
  const headers=new Headers(view.headers);
  headers.set('Cache-Control','private, no-store');
  headers.append('Vary','Cookie');
  return new Response(view.body,{status:view.status,statusText:view.statusText,headers});
 }catch(error){
  console.error('V47 document binding failed:',error?.name||'Error');
  return new Response('Tạm thời không xác minh được phiên đăng nhập.',{status:503,headers:{'Cache-Control':'no-store','Content-Type':'text/plain;charset=UTF-8'}});
 }
}
function v47Route(req,env,url){
 const root=env.HUSTLY_V47_UI==='root';
 if(!root&&env.HUSTLY_V47_UI!=='stage')return null;
 const pathname=url.pathname, stage=pathname==='/v47'||pathname.startsWith('/v47/');
 if(!stage&&!root)return null;
 const path=stage?pathname.slice(4):pathname;
 if(path==='')return new Response(null,{status:308,headers:{Location:'/v47/'+url.search,'Cache-Control':'no-store'}});
 if(path==='/')return v47Document(req,env,url,'/v47/');
 const event=exactEvent.exec(path);
 if(event){
  // A trailing slash would resolve v47's "./app.js" in a different directory.
  if(event[2])return new Response(null,{status:308,headers:{Location:pathname.slice(0,-1)+url.search,'Cache-Control':'no-store'}});
  return v47Document(req,env,url,'/v47/');
 }
 if(/^\/event-page-draft\/?$/.test(path)){
  if(!path.endsWith('/'))return new Response(null,{status:308,headers:{Location:pathname+'/'+url.search,'Cache-Control':'no-store'}});
  return v47Document(req,env,url,'/v47/event-page-draft/');
 }
 const file=path.replace(/^\/(?:competitions\/)?/,'');
 if(stage&&/^pdfjs\/(?:pdf(?:\.worker)?\.min\.mjs|PDFjs-LICENSE\.txt)$/.test(file))return asset(env,req,url.origin,'/v47/'+file);
 if(v47Assets.test(file))return asset(env,req,url.origin,'/v47/'+file+url.search);
 // Stage-only old operations pages are explicitly linked to canonical routes, never arbitrary path rewrites.
 if(stage)return new Response('Không tìm thấy.',{status:404,headers:{'Content-Type':'text/plain;charset=UTF-8','Cache-Control':'no-store'}});
 return null;
}
export default {async fetch(req,env,execution){
 const url=new URL(req.url);
 if(!url.pathname.startsWith('/api/')){
  if(req.method==='GET'||req.method==='HEAD'){
   if((env.HUSTLY_V47_UI==='root'||env.HUSTLY_V47_UI==='stage')&&/^\/(login|signup)\/?$/.test(url.pathname)){
    return v47AuthDocument(req,env,url,url.pathname.replace(/\/$/,'')+'-v47');
   }
   const optionalV47=v47Route(req,env,url);
   if(optionalV47)return optionalV47;
   if(env.HUSTLY_V47_UI==='root'&&(/^\/live\/?$/.test(url.pathname)||legacyEvent.test(url.pathname))){
    return asset(env,req,url.origin,'/');
   }
   if(url.pathname==='/operations'||url.pathname==='/operations/'){
    const id=url.searchParams.get('id'),view=url.searchParams.get('view'),views={login:'/login',signup:'/signup',mine:'/your-activities',create:'/create-competition'};
    const path=/^[a-f0-9-]{36}$/.test(id??'')?'/competitions/'+id:(Object.hasOwn(views,view)?views[view]:'/');
    return new Response(null,{status:302,headers:{Location:path,'Cache-Control':'no-store'}});
   }
   if(/^\/projects(?:\/(?:new|mine|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}))?\/?$/.test(url.pathname)){
    return env.ASSETS.fetch(new Request(new URL('/projects/',url.origin),req));
   }
   if(/^\/(?:login|signup|create-competition|your-activities|profile|competitions\/[a-f0-9-]{36}(?:\/manage)?)\/?$/.test(url.pathname)){
    return env.ASSETS.fetch(new Request(new URL('/',url.origin),req));
   }
  }
  return env.ASSETS.fetch(req);
 }
 try{return await api(req,env,url,execution);}catch(e){
  if(Array.isArray(e))return err(e[0],e[1]);
  console.error('Backend request failed:',e?.name||'Error');
  return err(503,'Tạm thời không truy cập được dữ liệu.');
 }
}};
