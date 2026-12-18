'use strict';
const main=document.querySelector('main'),account=document.querySelector('#account'),msg=document.querySelector('#message');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
const statuses={registered:'Đã đăng ký',advanced:'Qua vòng',submitted:'Đã nộp bài',reviewed:'Đã nhận xét'};
const uuid=/^[0-9a-f-]{36}$/;
const base='/api/competitions';
const v47Mode=document.documentElement.dataset.v47Ui;
const v47Events=new Set(['8f60a53a-24b2-455a-ae02-6346d40142cf','14002697-b0f2-49d3-a7f4-d529bb339753']);
const v47Home=v47Mode==='root'?'/':v47Mode==='stage'?'/v47/':null;
const signalV47Session=()=>{if(v47Home)try{localStorage.setItem('hustly:v47-session-change',Date.now()+'-'+Math.random());}catch{}};
const legacyPrefix=v47Mode==='root'&&/^\/live(?:\/|$)/.test(location.pathname)?'/live':'';
const paths={home:legacyPrefix||'/',login:'/login',signup:'/signup',mine:'/your-activities',profile:'/profile',create:'/create-competition'};
const projectPath=/^\/projects(?:\/(?:new|mine|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(?:\?apply=1)?))?$/;
const route=(name,id)=>name==='org-manage'&&uuid.test(id??'')?'/competitions/'+id+'/manage':name==='projects'&&projectPath.test(id??'')?id:name==='event'&&uuid.test(id??'')?legacyPrefix+'/competitions/'+id:(paths[name]??'/');
function parseRoute(path){
 if(typeof path!=='string')return null;
 path=path.replace(/\/$/,'')||'/';
 if(projectPath.test(path))return {name:'projects',id:path};
 const manage=path.match(/^\/competitions\/([a-f0-9-]{36})\/manage$/);if(manage)return {name:'org-manage',id:manage[1]};
 const event=path.match(/^\/(?:live\/)?competitions\/([a-f0-9-]{36})$/);
 if(event)return {name:'event',id:event[1]};
 const row=Object.entries(paths).find(([,value])=>value===path);
 return row?{name:row[0],id:null}:null;
}
function readReturn(){
 const to=new URLSearchParams(location.search).get('next');
 const v47RouteReturn=/^\/(v47\/)?competitions\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.exec(to??'');
 if(v47RouteReturn&&v47Events.has(v47RouteReturn[2])&&(v47Mode==='root'||(v47Mode==='stage'&&v47RouteReturn[1])))return {name:'event',id:v47RouteReturn[2],href:to};
 if(v47Home&&(to===v47Home||to==='/v47/'||to==='/v47/event-page-draft/'||(v47Mode==='root'&&to==='/event-page-draft/')))return {name:'home',id:null,href:to};
 const legacyReturn=/^\/live\/competitions\/([a-f0-9-]{36})$/.exec(to??'');
 if(v47Mode==='root'&&legacyReturn)return {name:'event',id:legacyReturn[1],href:to};
 const next=parseRoute(to);
 return next&&['event','mine','create','home','profile','projects','org-manage'].includes(next.name)?next:null;
}
const facets={
 status:{label:'Trạng thái',choices:['Sắp diễn ra','Đang mở','Đang diễn ra','Đã kết thúc']},
 competition_type:{label:'Loại cuộc thi',choices:['Hackathon','Thi giải tình huống','Pitch / Khởi nghiệp','Tranh biện / MUN','Nghiên cứu / Bài viết']},
 category:{label:'Danh mục',choices:['Công nghệ & Kỹ thuật','Kinh doanh & Kinh tế','Khoa học & Nghiên cứu','Chính sách, Pháp luật & Xã hội','Y tế & Công nghệ sinh học','Khác']},
 organizer_type:{label:'Loại đơn vị tổ chức',choices:['Tổ chức sinh viên','Doanh nghiệp / Tổ chức / NGO']},
 audience:{label:'Đối tượng tham gia',choices:['Học sinh THPT','Sinh viên đại học','Người đi làm']}
};
let contestList=[],query='',page=1;
let displayTheme='dark';
try{if(localStorage.getItem('hustly-display-theme')==='light')displayTheme='light';}catch{}
function applyTheme(){
 document.documentElement.dataset.theme=displayTheme;
 document.documentElement.classList.toggle('event-light',displayTheme==='light');
 document.querySelectorAll('[data-toggle-theme]').forEach(btn=>{btn.textContent=displayTheme==='light'?'☀':'☾';btn.setAttribute('aria-pressed',String(displayTheme==='light'));});
}
const liveHomeUrl=()=>{const u=HustlyDiscoveryView.url({query,page,selection});return legacyPrefix?legacyPrefix+u.slice(1):u;};
const syncDiscovery=()=>{if(location.pathname===paths.home){const url=liveHomeUrl();if(url!==location.pathname+location.search)history.replaceState(null,'',url);}};
const selection=new Map();
const stateOf=c=>Date.now()<(c.registration_open??0)?'Sắp diễn ra':Date.now()<c.registration_close?'Đang mở':Date.now()<c.submission_close?'Đang diễn ra':'Đã kết thúc';
const facetValue=(c,key)=>key==='status'?stateOf(c):(c[key]??null);
const dateOnly=t=>new Date(t).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
const countdown=t=>Math.max(1,Math.ceil((t-Date.now())/86400000));
const displayDate=c=>dateOnly(c.created_at)+' – '+dateOnly(c.submission_close);
let me=null,current='home',eventId=null,pending=0,authReturn=null;
const post=(path,body={})=>request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
async function request(path,opts){
 const r=await fetch(path,{credentials:'same-origin',...opts});const d=await r.json().catch(()=>null);
 if(!r.ok||!d)throw Error(d?.error??'Không kết nối được máy chủ.');return d;
}
const link=c=>uuid.test(c.id)&&'<a class="btn" href="'+route('event',c.id)+'">Xem cuộc thi</a>';
const title=(h,p='')=>'<h1>'+h+'</h1>'+(p?'<p class="muted">'+p+'</p>':'');
const field=(n,l,attrs)=>'<label>'+l+'<input name="'+n+'" '+attrs+'></label>';
const btn=(label)=>'<button class="btn primary" type="submit">'+label+'</button>';
const brief=c=>'<article class="card stack live-contest"><div class="live-card-head"><div class="live-trophy" aria-hidden="true">✦</div><div><h2>'+esc(c.title)+'</h2><p class="muted small">'+esc(c.organization)+'</p></div></div>'+(c.description?'<p class="live-excerpt">'+esc(c.description)+'</p>':'')+(c.status?'<p class="live-tag">'+statuses[c.status]+'</p>':'')+(c.registration_close?'<p class="live-tag">'+(Date.now()<c.registration_close?'Đang mở đăng ký':'Đã hết hạn đăng ký')+'</p>':'')+(link(c)||'')+'</article>';
function artwork(c){
 const initials=String(c.title??'').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
 const swatch=Number.parseInt(String(c.id).slice(0,2),16)%6||0;
 return '<span class="home-art art-'+swatch+'" aria-hidden="true"><span>'+esc(initials)+'</span></span>';
}
function eventCard(c){
 const state=stateOf(c),open=state==='Đang mở',meta=state==='Sắp diễn ra'?'Sắp mở đăng ký':open?'Còn '+countdown(c.registration_close)+' ngày để đăng ký':state==='Đang diễn ra'?'Đã đóng đăng ký':'Đã kết thúc';
 const tags=Object.keys(facets).slice(1).map(k=>c[k]).filter(Boolean).map(v=>'<span class="badge">'+esc(v)+'</span>').join('');
 return '<a class="eventcard listcard home-listcard" href="'+route('event',c.id)+'" data-home-quick="'+c.id+'" aria-haspopup="dialog">'+artwork(c)+'<span class="pad"><span class="titleline"><strong title="'+esc(c.title)+'">'+esc(c.title)+'</strong><span class="badge home-status '+(open?'good':'is-ongoing')+'">'+state+'</span></span><span class="home-organization">'+esc(c.organization)+'</span><span class="home-meta"><span class="home-deadline '+(open?'is-open':'')+'"><i></i>'+meta+'</span><span>⌑ '+displayDate(c)+'</span></span><span class="home-tags">'+tags+'</span></span></a>';
}
function setFeed(){
 const target=document.querySelector('#live-cards'), paging=document.querySelector('#live-pages'), count=document.querySelector('#live-count');if(!target||!paging||!count)return;
 const search=query.toLocaleLowerCase('vi');
 const rows=contestList.filter(c=>(!search||[c.title,c.organization,c.description,c.category,c.competition_type].some(x=>String(x??'').toLocaleLowerCase('vi').includes(search)))&&[...selection].every(([key,values])=>!values.size||values.has(facetValue(c,key))));
 const max=Math.max(1,Math.ceil(rows.length/10));page=Math.min(page,max);
 count.textContent=rows.length+' cuộc thi';
 target.innerHTML=rows.slice((page-1)*10,page*10).map(eventCard).join('')||'<div class="card">Không có cuộc thi phù hợp.</div>';
 const arrow=(next)=>'<button class="btn ghost" type="button" data-page="'+(page+(next?1:-1))+'" aria-label="'+(next?'Trang sau':'Trang trước')+'" '+((next?page===max:page===1)?'disabled':'')+'>'+(next?'›':'‹')+'</button>';
 paging.innerHTML=max<2?'':arrow(false)+Array.from({length:max},(_,i)=>'<button class="btn '+(page===i+1?'primary':'ghost')+'" type="button" data-page="'+(i+1)+'" '+(page===i+1?'aria-current="page"':'')+'>'+String(i+1)+'</button>').join('')+arrow(true);
}
function home(){
 const open=contestList.filter(c=>stateOf(c)==='Đang mở').sort((a,b)=>a.registration_close-b.registration_close);
 const trend=contestList.filter(c=>Number(c.entry_count)>0).sort((a,b)=>(b.entry_count-a.entry_count)||(b.created_at-a.created_at));
 const group=([key,group])=>'<details open><summary>'+group.label+'</summary>'+group.choices.map(value=>{
  const num=contestList.filter(c=>facetValue(c,key)===value).length,isChecked=selection.get(key)?.has(value);
  return '<label class="home-facet-check"><input type="checkbox" data-facet="'+key+'" value="'+esc(value)+'" '+(isChecked?'checked ':'')+(num||isChecked?'':'disabled')+'><span>'+esc(value)+'</span><small>'+num+'</small></label>';
 }).join('')+'</details>';
 const sideRow=(c,deadline) =>'<a class="trendrow home-trendrow" href="'+route('event',c.id)+'" data-home-quick="'+esc(c.id)+'" aria-haspopup="dialog">'+artwork(c)+'<span><b>'+esc(c.title)+'</b><small>'+(deadline?'Hạn đăng ký '+dateOnly(c.registration_close):Number(c.entry_count)+' đội đã đăng ký')+'</small></span>'+(deadline?'<small class="home-due">'+countdown(c.registration_close)+' ngày</small>':'')+'</a>';
 const sideGroup=(key,items,count,empty,deadline)=>items.length?items.map((c,i)=>'<div'+(i>=count?' hidden data-more-row':'')+'>'+sideRow(c,deadline)+'</div>').join('')+(items.length>count?'<button type="button" class="btn home-side-link" data-sidebar-more="'+key+'" aria-expanded="false">Xem thêm →</button>':''):'<p class="muted small">'+empty+'</p>';
 return '<div class="stack homebody"><h1 class="sr-live">Khám phá cuộc thi</h1><form class="search" id="live-search" role="search"><label class="sr-live" for="q-live">Tìm kiếm cuộc thi</label><input id="q-live" type="search" name="q" placeholder="Tìm theo tên cuộc thi hoặc từ khóa" value="'+esc(query)+'"><button class="btn primary" type="submit">Tìm kiếm</button></form><div class="homegrid"><aside class="card filter"><h3>Bộ lọc</h3>'+Object.entries(facets).map(group).join('')+'<button class="btn ghost home-more" type="button" data-reset-filters>Xóa bộ lọc</button></aside><section class="stack home-results" aria-label="Danh sách cuộc thi"><div class="home-result-count" id="live-count" aria-live="polite"></div><div class="stack home-grid-cards" id="live-cards"></div><nav id="live-pages" class="home-pages" aria-label="Trang"></nav></section><aside class="stack right home-sidebar"><section class="card"><h3>🔥 Đang thịnh hành</h3>'+sideGroup('trending',trend,4,'Chưa có lượt đăng ký.',false)+'</section><section class="card"><h3>⏰ Hạn nộp sắp tới</h3>'+sideGroup('upcoming',open,3,'Chưa có hạn sắp tới.',true)+'</section><section class="card"><h3>🔗 Liên kết nhanh</h3><ul class="live-quick-links"><li><a href="/your-activities">Hoạt động của tôi</a></li><li><a href="/projects">Khám phá dự án</a></li><li><a href="/create-competition">Đăng cuộc thi</a></li></ul></section></aside></div></div>';
}
function selectField(key){
 const {label,choices}=facets[key];
 return '<label>'+label+'<select name="'+key+'"><option value="">Chưa phân loại</option>'+choices.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></label>';
}
const forms={
  auth:(signup)=>{
   const mode=signup?'signup':'login', action=signup?'Tạo tài khoản':'Đăng nhập';
   const label=signup?'Tạo tài khoản':v47Home?'Đăng nhập':'Đăng nhập tài khoản';
   const intro=v47Home?'Vui lòng đăng nhập để tiếp tục.':'Chào mừng bạn đến với hackHustly.';
   const note=v47Home?'Tài khoản thử nghiệm. Không dùng mật khẩu của Hustlyspace gốc.':'Tài khoản riêng của hackHustly. Không dùng mật khẩu Hustlyspace.';
   // screen() has already normalized the protected return URL for this auth page.
   const next=new URLSearchParams(location.search).get('next');
   const alternate=paths[signup?'login':'signup']+(next?'?'+new URLSearchParams({next}).toString():'');
   const eye='<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg>';
   return '<section class="live-auth-page" aria-labelledby="auth-title"><h1 id="auth-title">'+label+'</h1><p class="live-auth-intro">'+esc(intro)+'</p><form class="live-auth-form" data-form="'+mode+'" aria-describedby="auth-note">'+field('handle','Tên đăng nhập','required pattern="[a-zA-Z0-9](?:[a-zA-Z0-9_]|-){2,31}" maxlength="32" placeholder="Nhập tên đăng nhập…" autocomplete="username" autocapitalize="none" spellcheck="false"')+'<label for="live-password">Mật khẩu</label><div class="live-password-field"><input id="live-password" name="password" type="password" required minlength="12" maxlength="128" placeholder="Nhập mật khẩu…" autocomplete="'+(signup?'new-password':'current-password')+'"><button type="button" class="live-eye" data-action="reveal-password" aria-controls="live-password" aria-label="Hiện mật khẩu" aria-pressed="false">'+eye+'</button></div>'+(signup?'<p class="live-auth-hint">Mật khẩu tối thiểu 12 ký tự.</p>':'')+btn(action)+'</form><p class="live-auth-bottom">'+(signup?'Đã có tài khoản?':'Chưa có tài khoản?')+' <a class="live-auth-switch" href="'+esc(alternate)+'" data-view="'+(signup?'login':'signup')+'">'+(signup?'Đăng nhập':'Tạo tài khoản của tôi')+'</a></p><p class="live-auth-hint" id="auth-note">'+esc(note)+'</p></section>';
  },
  create:()=>title('Đăng cuộc thi','Giờ hiển thị theo Việt Nam (UTC+7).')+'<form class="card stack" data-form="create">'+field('title','Tên cuộc thi','required maxlength="160"')+field('organization','Ban tổ chức','required maxlength="160"')+'<div class="live-facet-fields">'+Object.keys(facets).slice(1).map(selectField).join('')+'</div><label>Mô tả<textarea name="description" required maxlength="4000"></textarea></label>'+field('registrationClose','Hạn đăng ký','required type="datetime-local"')+field('submissionClose','Hạn nộp bài','required type="datetime-local"')+btn('Đăng cuộc thi')+'</form>',
  profile:p=>title('Hồ sơ của bạn','Thông tin này chỉ bạn xem được.')+'<form class="card stack" data-form="profile">'+field('display_name','Tên hiển thị','required maxlength="60" value="'+esc(p.display_name)+'"')+'<label>Giới thiệu<textarea name="bio" maxlength="1000">'+esc(p.bio)+'</textarea></label>'+field('skills','Kỹ năng','maxlength="360" value="'+esc(p.skills)+'"')+btn('Lưu hồ sơ')+'</form>',
  register:(saved=false)=>'<section id="participant-register"><button type="button" class="btn primary" data-participant-action="start">'+(saved?'Tiếp tục đăng ký':'Đăng ký')+'</button>'+(saved?'<button type="button" class="btn ghost" data-participant-action="cancel">Xóa bản nháp</button><p class="muted small">Bản nháp chỉ lưu trong thẻ trình duyệt này.</p>':'')+'</section>',
  submit:e=>'<form class="card stack" data-form="submit" data-entry="'+e.id+'"><h3>Nộp bài</h3>'+field('url','Link bài nộp (HTTPS)','type="url" required maxlength="2048"')+'<p class="muted small">Chọn một cách nộp: link HTTPS ở đây hoặc tải PDF bên dưới.</p>'+btn('Nộp bài')+'</form>' + '<form class="card stack" data-form="pdf" data-entry="'+e.id+'"><h3>Tải tệp PDF</h3><label>Tệp PDF (tối đa 1 MB)<input type="file" name="pdf" accept=".pdf,application/pdf" required></label>'+btn('Nộp tệp PDF')+'</form>'
};
const teamLimit=()=>eventInfo?.meta?.teamMax??10;
const teamFloor=()=>eventInfo?.meta?.teamMin??1;
const competitionQuestions=()=>Array.isArray(eventInfo?.meta?.questions)?eventInfo.meta.questions:[];
let participantDraft=null,eventInfo=null;
const draftPrefix='hustly-application-draft:v1:';
const draftAccount=handle=>draftPrefix+encodeURIComponent(handle)+':';
const draftKey=(id,handle)=>draftAccount(handle)+id;
function clearDraft(id,handle){
 if(!handle)return;
 try{sessionStorage.removeItem(draftKey(id,handle));}catch{/* Storage can be unavailable. */}
}
function clearAccountDrafts(handle){
 if(!handle)return;
 try{
  for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith(draftAccount(handle)))sessionStorage.removeItem(key);}
 }catch{/* Storage can be unavailable. */}
}
const limited=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function loadRegistrationDraft(id,handle){
 if(!handle)return null;
 let d;try{d=JSON.parse(sessionStorage.getItem(draftKey(id,handle))??'null');}catch{return null;}
 if(!d||d.id!==id||d.account!==handle)return null;
 const prompts=competitionQuestions();
 const samePrompts=Array.isArray(d.prompts)&&d.prompts.length===prompts.length&&prompts.every((q,i)=>q===d.prompts[i]);
 const members=Array.isArray(d.members)?d.members.slice(0,teamLimit()-1).map(x=>limited(x,100)):[];
 const validMemberStep=members.length+1>=teamFloor()&&members.every(x=>x.trim());
 const step=d.step==='questions'&&(!prompts.length||!validMemberStep)?'members':(['members','questions'].includes(d.step)?d.step:'team');
 const team=limited(d.team,120),slogan=limited(d.slogan,55);
 return {id,account:handle,step:team.trim()&&slogan.trim()?step:'team',team,slogan,note:limited(d.note,1000),members,
  answers:samePrompts&&Array.isArray(d.answers)?d.answers.slice(0,prompts.length).map(x=>limited(x,900)):[],prompts};
}
function saveRegistrationDraft(){
 const d=participantDraft;
 if(!d||d.id!==eventId||d.account!==me)return;
 try{sessionStorage.setItem(draftKey(d.id,d.account),JSON.stringify(d));}catch{/* In-memory Back/Next still works. */}
}
function captureRegistrationDraft(panel){
 const d=participantDraft;
 if(!d||d.id!==eventId||d.account!==me)return;
 if(d.step==='team'){
  for(const key of ['team','slogan','note']){const input=panel.querySelector('[name='+key+']');if(input)d[key]=input.value;}
 }else if(d.step==='members'){
  d.members=collectMemberInput(panel);
 }else if(d.step==='questions'){
  d.answers=[...panel.querySelectorAll('[name=answer]')].map(input=>input.value);
 }
 saveRegistrationDraft();
}
function memberInput(position,name=''){
 return '<div class="apply-member-card live-member-input" data-member-row><label>Thành viên '+position+' <input name="member" maxlength="100" required value="'+esc(name)+'" autocomplete="off"></label><button class="btn ghost" type="button" data-participant-action="remove">Xóa</button></div>';
}
function collectMemberInput(panel){
 return [...panel.querySelectorAll('[name=member]')].map(input=>input.value);
}
function updateMemberInput(panel){
 const members=[...panel.querySelectorAll('[data-member-row]')];
 members.forEach((row,i)=>{row.querySelector('label').firstChild.nodeValue='Thành viên '+(i+2)+' ';});
 const add=panel.querySelector('[data-participant-action=add]');
 const count=panel.querySelector('[data-member-count]');
 if(add)add.disabled=members.length>=teamLimit()-1;
 if(count)count.textContent=(members.length+1)+'/'+teamLimit();
}
function renderRegistration(step){
 const panel=document.querySelector('#participant-register');
 if(!eventInfo||!participantDraft||!panel||participantDraft.id!==eventId||participantDraft.account!==me)return;
 const d=participantDraft;
 d.step=step;
 saveRegistrationDraft();
 const first=step==='team',memberStep=step==='members',qs=competitionQuestions();
 const steps=[['team','Đội của bạn'],['members','Thành viên đội'],...(qs.length?[['questions','Câu hỏi đăng ký']]:[])];
 const stepper='<div class="apply-steps" aria-label="Các bước đăng ký">'+steps.map(([k,label],i)=>'<span class="live-step '+(step===k?'active':'')+'" '+(step===k?'aria-current="step"':'')+'>'+String(i+1)+'. '+label+'</span>').join('')+'</div>';
 const teamFields='<h3>Đội của bạn</h3>'+field('team','Tên đội','required maxlength="120" value="'+esc(d.team)+'"')+field('slogan','Khẩu hiệu','required maxlength="55" value="'+esc(d.slogan)+'"')+'<label>Ghi chú cho ban tổ chức<textarea name="note" maxlength="1000">'+esc(d.note)+'</textarea></label>';
 const leader='<div class="apply-member-card apply-member-person"><span class="apply-member-avatar" aria-hidden="true">'+esc(me.charAt(0).toUpperCase())+'</span><div><strong>'+esc(me)+'</strong> <span class="badge">Đội trưởng</span></div></div>';
 const members='<h3>Thành viên đội</h3><p class="muted">Đội có '+teamFloor()+'–'+teamLimit()+' người. Tên bổ sung chỉ được ghi trong hồ sơ đội.</p><div class="apply-members"><div class="titleline"><b>Thành viên</b><strong class="small apply-member-count" data-member-count>'+String(d.members.length+1)+'/'+teamLimit()+'</strong></div>'+leader+'<div class="stack" data-members-list>'+d.members.map((name,i)=>memberInput(i+2,name)).join('')+'</div><button class="apply-add-member" type="button" data-participant-action="add">＋ Thêm thành viên</button></div>';
 const answerFields='<h3>Câu hỏi đăng ký</h3>'+qs.map((q,i)=>'<label>'+esc(q)+'<textarea name="answer" maxlength="900" required>'+esc(d.answers?.[i]??'')+'</textarea></label>').join('');
 const submission=first?'register-team':memberStep&&qs.length?'register-members':'register';
 const next=first||(memberStep&&qs.length)?'Tiếp tục':'Gửi đăng ký';
 panel.innerHTML='<section class="apply-box live-apply-box"><div class="apply-head stack"><div class="titleline"><div><h2>'+esc(eventInfo.title)+'</h2><p class="muted small">'+esc(eventInfo.organization)+'</p></div><div class="muted small apply-deadline">Hạn đăng ký<br>'+fmt(eventInfo.registration_close)+'</div></div>'+stepper+'</div><form class="apply-fields stack" data-form="'+submission+'">'+(first?teamFields:memberStep?members:answerFields)+'<div class="titleline apply-actions"><button class="btn ghost" type="button" data-participant-action="'+(first?'cancel':'back')+'">'+(first?'Hủy':'Quay lại')+'</button>'+btn(next)+'</div></form></section>';
 if(memberStep)updateMemberInput(panel);
 panel.querySelector('input,button')?.focus();
}
function renderParticipantRounds(data){
 const rounds=Array.isArray(data?.rounds)?data.rounds:[];
 const items=rounds.filter(r=>r&&typeof r.name==='string'&&Number.isFinite(r.starts_at)&&Number.isFinite(r.ends_at));
 if(!items.length)return '';
 return '<section class="card stack"><h2>Vòng thi &amp; nộp bài</h2><ol class="timeline live-round-timeline">'+items.map(r=>'<li><h3>'+esc(r.name)+'</h3><p class="muted small">'+fmt(r.starts_at)+' → '+fmt(r.ends_at)+'</p>'+(r.description?'<p class="live-description">'+esc(r.description)+'</p>':'')+'</li>').join('')+'</ol><p class="muted small">Lịch do ban tổ chức công bố. Bạn chỉ thấy nút nộp bài khi đội đã được duyệt và cuộc thi còn hạn nhận bài.</p></section>';
}

function receiptLine(receipt,label){
 if(!receipt||!uuid.test(receipt.id??'')||!Number.isFinite(receipt.received_at))return '';
 return '<div class="live-receipt"><strong>'+label+'</strong><dl><dt>Mã biên nhận</dt><dd><code>'+esc(receipt.id)+'</code></dd><dt>Thời gian ghi nhận</dt><dd>'+fmt(receipt.received_at)+'</dd></dl></div>';
}
function registrationDetails(registration){
 if(!registration)return '';
 const answers=Array.isArray(registration.answers)?registration.answers:[];
 const members=Array.isArray(registration.members)?registration.members:[];
 return '<div class="live-participant-meta">'+(registration.slogan?'<p><strong>Khẩu hiệu:</strong> '+esc(registration.slogan)+'</p>':'')+(registration.leader?'<p><strong>Đội trưởng:</strong> '+esc(registration.leader)+'</p>':'')+(members.length?'<p><strong>Thành viên:</strong> '+members.map(esc).join(', ')+'</p>':'')+(answers.length?'<dl>'+answers.map(a=>'<dt>'+esc(a.question)+'</dt><dd>'+esc(a.answer)+'</dd>').join('')+'</dl>':'')+'</div>';
}

function urlLink(link){
 try{const u=new URL(link);if(u.protocol==='https:'&&!u.username&&!u.password)return '<a target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">Mở bài nộp</a>';}catch{}return '';
}
function entryCard(e,owner,canAdvance=true){
 if(!uuid.test(e.id))return '';
 const stage=statuses[e.status]??'';
 let next='';
 if(owner&&canAdvance&&e.status==='registered')next='<form data-form="advance" data-entry="'+e.id+'">'+btn('Duyệt qua vòng')+'</form>';
 if(owner&&e.status==='submitted')next='<form class="stack" data-form="review" data-entry="'+e.id+'"><label>Nhận xét<textarea name="review" required maxlength="2000"></textarea></label>'+btn('Gửi nhận xét')+'</form>';
 return '<article class="card stack"><h3>'+esc(e.team)+'</h3><p>'+stage+'</p>'+(e.note?'<p class="live-description">'+esc(e.note)+'</p>':'')+registrationDetails(e.registration)+receiptLine(e.registration_receipt,'Biên nhận đăng ký')+urlLink(e.project_url)+(e.submission_filename&&uuid.test(eventId??'')?'<a href="'+base+'/'+eventId+'/entries/'+esc(e.id)+'/pdf" download>Tải PDF: '+esc(e.submission_filename)+'</a>':'')+receiptLine(e.submission_receipt,'Biên nhận nộp bài')+(e.review?'<p class="live-description">'+esc(e.review)+'</p>':'')+next+'</article>';
}
function awardsMarkup(state,prizes,release,roster){
 const rows=release.awards??[];
 const results=rows.length?'<ul>'+rows.map(a=>'<li>'+esc(a.title)+' · '+esc(a.team)+'</li>').join('')+'</ul>':'<p>Chưa có kết quả được công bố.</p>';
 if(!state.owner)return release.published?'<section class="card stack" id="event-awards"><h2>Kết quả</h2>'+results+'</section>':'';
 const teams=roster.filter(e=>e.status==='reviewed');
 const opts=(list,k)=>list.map(x=>'<option value="'+esc(x.id)+'">'+esc(x[k])+'</option>').join('');
 return '<section class="card stack" id="event-awards"><h2>Giải thưởng và kết quả</h2>'+results+(release.published?'<p>Đã công bố kết quả.</p>':
 '<form class="stack" data-form="prize">'+field('title','Tên giải thưởng','maxlength="90" required')+'<label>Mô tả<textarea name="details" maxlength="500"></textarea></label>'+btn('Thêm giải')+'</form>'+
 (prizes.length&&teams.length?'<form class="stack" data-form="award"><label>Giải thưởng<select name="prize_id">'+opts(prizes,'title')+'</select></label><label>Đội thi<select name="entry_id">'+opts(teams,'team')+'</select></label>'+btn('Gán giải')+'</form>':'')+
 (rows.length?'<form data-form="publish-results">'+btn('Công bố kết quả')+'</form>':''))+'</section>';
}
async function resultSections(id,state,roster=[]){
 if(!state.owner&&!state.entry)return '';
 const api=base+'/'+id;
 const [survey,feedback,accredit]=await Promise.all([
  request(api+'/survey'),
  request(api+'/feedback'),
  request(api+'/certificates')
 ]);
 if(state.owner){
  const issued=new Set(accredit.certificates.map(x=>x.entry_id));
  const available=roster.filter(e=>e.status==='reviewed'&&!issued.has(e.id));
  const answers=Array.isArray(feedback.answers)?feedback.answers:[];
  return '<section id="event-feedback" class="card stack"><h2>Khảo sát phản hồi</h2><form data-form="survey" class="stack"><label>Câu hỏi<textarea name="question" maxlength="350" required>'+esc(survey.question??'')+'</textarea></label>'+btn('Lưu câu hỏi phản hồi')+'</form>'+
  (answers.length?'<ul>'+answers.map(x=>'<li class="live-description">'+esc(x.answer)+'</li>').join('')+'</ul>':'<p class="muted">Chưa nhận được phản hồi.</p>')+
  '</section><section class="card stack" id="event-certificates"><h2>Chứng nhận</h2><p>Chứng nhận hiển thị trong hồ sơ đội. Không gửi email tự động.</p>'+
  (accredit.certificates.length?'<ul>'+accredit.certificates.map(x=>'<li>'+esc(x.team)+' · '+esc(x.label)+'</li>').join('')+'</ul>':'<p class="muted">Chưa cấp chứng nhận.</p>')+
  available.map(x=>'<form class="stack" data-form="certificate" data-entry="'+esc(x.id)+'"><b>'+esc(x.team)+'</b>'+field('label','Tên chứng nhận','required maxlength="100" value="Chứng nhận tham gia"')+btn('Cấp chứng nhận')+'</form>').join('')+'</section>';
 }
 const question=survey.question;
 const cert=accredit.certificate;
 return (question?'<section class="card stack" id="event-feedback"><h2>Khảo sát phản hồi</h2><form class="stack" data-form="feedback"><label>'+esc(question)+'<textarea name="answer" required maxlength="2000">'+esc(feedback.answer??'')+'</textarea></label>'+btn('Gửi phản hồi')+'</form></section>':'')+
 (cert?'<section id="live-cert-print" class="card stack" aria-label="Chứng nhận"><h2>'+esc(cert.label)+'</h2><p><b>'+esc(cert.team)+'</b></p><p>'+esc(cert.competition)+'</p><p>Đơn vị cấp: '+esc(cert.issuer)+'</p><p>Ngày cấp: '+dateOnly(cert.issued_at)+'</p><button type="button" class="btn" data-print-cert>In chứng nhận</button></section>':'');
}
async function screen(screenName,id,{replace=false,draftId=null}={}){
 const mine=++pending;current=screenName;eventId=id??null;msg.textContent='';
 const isAuth=screenName==='login'||screenName==='signup';
 document.body.classList.toggle('live-auth-mode',isAuth);
 document.body.classList.toggle('v47-auth',isAuth&&!!v47Home);
 document.body.dataset.screen=['home','event'].includes(screenName)?screenName:'live';
 if(screenName==='event')document.body.dataset.eventLayout='public';else delete document.body.dataset.eventLayout;
 const next=isAuth&&authReturn?new URLSearchParams({next:authReturn.href??route(authReturn.name,authReturn.id)}).toString():'';
 const hash=screenName==='event'&&location.pathname===route(screenName,id)&&/^#ev-(about|rounds|prizes|organizers|updates|workflow)$/.test(location.hash)?location.hash:'';
 const path=screenName==='home'?liveHomeUrl():route(screenName,id)+(next?'?'+next:(screenName==='create'&&uuid.test(draftId??'')?'?'+new URLSearchParams({draft:draftId}):''))+hash;
 if(replace)history.replaceState(null,'',path);else if(path!==location.pathname+location.search+location.hash)history.pushState(null,'',path);
 try{
  me=(await request('/api/me')).handle;
  if(mine!==pending)return;
  if(document.querySelector('[data-create-project]'))document.querySelector('[data-create-project]').href=me?'/projects/new':'/login?next=%2Fprojects%2Fnew';
  account.innerHTML=me?'<div class="live-row"><a class="live-handle" href="/profile" data-view="profile">'+esc(me)+'</a><button class="btn" data-view="logout">Đăng xuất</button></div>':'<a class="btn" href="/login" data-view="login">Đăng nhập</a>';
  let html='',engagementRoster=[];
  if((screenName==='create'||screenName==='org-manage')&&globalThis.hustlyOrganizer){
   if(me){document.title=(screenName==='org-manage'?'Chỉnh sửa cuộc thi':'Đăng cuộc thi')+' · hackHustly';globalThis.hustlyOrganizer.mount(main,{mode:screenName==='org-manage'?'edit':'create',id,initialDraft:draftId});window.hustlyEngagement?.mounted({handle:me});return;}
   if(screenName==='org-manage'){main.innerHTML=title('Chỉnh sửa cuộc thi')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';return;}
  }
  if(screenName==='login'||screenName==='signup'){document.title=(v47Home?'':'hackHustly · ')+(screenName==='signup'?'Tạo tài khoản':'Đăng nhập');html=forms.auth(screenName==='signup');}
  else document.title='hackHustly · Cuộc thi';
  if(screenName==='create')html=me?forms.create():title('Đăng cuộc thi')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
  else if(screenName==='profile'){
   if(!me)html=title('Hồ sơ của bạn')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
   else html=forms.profile((await request('/api/profile')).profile);
  }else if(screenName==='mine'){
   if(!me)html=title('Hoạt động')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
   else{const d=await request('/api/mine');html=title('Hoạt động')+'<div class="row"><a class="btn primary" href="/your-activities">Cuộc thi</a><a class="btn" href="/projects/mine">Dự án</a></div><h2>Cuộc thi bạn tổ chức</h2><div class="live-grid">'+(d.organized.map(brief).join('')||'<p>Chưa có cuộc thi.</p>')+'</div><h2>Cuộc thi bạn tham gia</h2><div class="live-grid">'+(d.enrolled.map(brief).join('')||'<p>Chưa đăng ký cuộc thi.</p>')+'</div>';}
  }else if(screenName==='event'&&uuid.test(id)){
   const state=await request(base+'/'+id);
   const c=state.competition;if(!c)throw Error('Không tìm thấy cuộc thi.');
   if(mine!==pending)return;
   eventInfo=c;
   if(participantDraft&&(participantDraft.id!==c.id||participantDraft.account!==me||state.entry))participantDraft=null;
   const timeline=await request(base+'/'+id+'/rounds').catch(()=>null);
   if(mine!==pending)return;
   if(Array.isArray(timeline?.rounds))c.rounds=timeline.rounds;
   if(timeline?.event)c.meta=timeline.event;
   const now=Date.now();
   const canRegister=c.visibility==='published'&&now<c.registration_close&&now>=(c.registration_open??0);
   if(me&&(state.owner||state.entry||!canRegister)){clearDraft(c.id,me);participantDraft=null;}
   let workflow='';
   if(state.owner){
    const d=await request(base+'/'+id+'/entries');engagementRoster=d.entries;
    workflow='<div class="row"><a class="btn" href="'+route('org-manage',id)+'">Chỉnh sửa cuộc thi</a></div>'+(d.entries.map(e=>entryCard(e,true,c.visibility==='published')).join('')||'<p class="muted">Chưa có đội đăng ký.</p>');
    if(c.visibility==='published')workflow+='<form class="live-close-event" data-form="close">'+btn('Đóng cuộc thi')+'</form>';
   }else if(state.entry){
    workflow=entryCard(state.entry,false);
    if(state.entry.status==='advanced'&&c.visibility==='published'&&Date.now()<c.submission_close&&Date.now()>=(c.submission_open??0))workflow+=forms.submit(state.entry);
   }else if(canRegister)workflow=me?forms.register(!!loadRegistrationDraft(c.id,me)):'<button class="btn primary" data-view="login">Đăng nhập để đăng ký</button>';
   workflow+=await resultSections(id,state,engagementRoster);
   const [prizes,awards]=await Promise.all([request(base+'/'+id+'/prizes'),request(base+'/'+id+'/awards')]);
   const configured=Array.isArray(c.meta?.prizes)?c.meta.prizes:[];
   c.prizes=[...configured,...prizes.prizes.filter(x=>!configured.some(y=>x.title===y.title)).map(x=>({...x,description:x.details}))];
   workflow+=awardsMarkup(state,prizes.prizes,awards,engagementRoster);
   document.title=c.title+' · hackHustly';
   html=HustlyEventView.render({state,competition:c,me,workflow});
  }else if(screenName!=='login'&&screenName!=='signup'){
   const d=await request(base);contestList=d.competitions;html=home();
  }
  if(mine===pending){
   main.innerHTML='<div class="stack">'+html+'</div>';if(screenName==='home')setFeed();
   if(screenName==='event'){applyTheme();HustlyEventView.mount(main);if(hash)requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView());}
   window.hustlyEngagement?.mounted({handle:me,eventId:screenName==='event'?id:null,roster:engagementRoster});
  }
 }catch(e){if(mine===pending){main.textContent='';msg.textContent=e.message;}}
}
function initial(){
 const currentRoute=parseRoute(location.pathname)??{name:'home',id:null};
 authReturn=readReturn();
 if(currentRoute.name==='home'){
  const saved=HustlyDiscoveryView.read(location.search,facets);
  query=saved.query;page=saved.page;selection.clear();
  for(const [key,items] of saved.selection)selection.set(key,items);
 }
 screen(currentRoute.name,currentRoute.id,{replace:true,draftId:new URLSearchParams(location.search).get('draft')});
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-print-cert]')){window.print();return;}
 const participantAction=e.target.closest('button[data-participant-action]');
 if(participantAction){
  const panel=participantAction.closest('#participant-register');
  if(!panel||!eventInfo||eventInfo.id!==eventId||!me)return;
  const action=participantAction.dataset.participantAction;
  if(action==='start'){
   participantDraft=loadRegistrationDraft(eventId,me)??{id:eventId,account:me,team:'',slogan:'',note:'',members:[],answers:[],prompts:competitionQuestions(),step:'team'};
   renderRegistration(participantDraft.step);
  }else if(action==='cancel'){
   clearDraft(eventId,me);participantDraft=null;panel.outerHTML=forms.register();document.querySelector('[data-participant-action=start]')?.focus();
  }else if(participantDraft&&participantDraft.id===eventId&&participantDraft.account===me){
   if(action==='back'){captureRegistrationDraft(panel);renderRegistration(participantDraft.step==='questions'?'members':'team');}
   if(action==='add'&&panel.querySelectorAll('[name=member]').length<teamLimit()-1){
    panel.querySelector('[data-members-list]').insertAdjacentHTML('beforeend',memberInput(1));
    updateMemberInput(panel);captureRegistrationDraft(panel);[...panel.querySelectorAll('[name=member]')].at(-1)?.focus();
   }
   if(action==='remove'){participantAction.closest('[data-member-row]')?.remove();updateMemberInput(panel);captureRegistrationDraft(panel);panel.querySelector('[data-participant-action=add]')?.focus();}
  }
  return;
 }
 const quick=e.target.closest('a[data-home-quick]');
 if(quick&&current==='home'&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
  const event=contestList.find(x=>x.id===quick.dataset.homeQuick);
  if(event&&HustlyDiscoveryView.openQuick(event,quick)){e.preventDefault();return;}
 }
 const expand=e.target.closest('button[data-sidebar-more]');
 if(expand){const open=expand.getAttribute('aria-expanded')!=='true';expand.setAttribute('aria-expanded',String(open));expand.textContent=open?'Thu gọn ↑':'Xem thêm →';expand.parentElement.querySelectorAll('[data-more-row]').forEach(row=>{row.hidden=!open});return;}
 const more=e.target.closest('button[data-page]');
 if(more){page=Number(more.dataset.page)||1;setFeed();syncDiscovery();return;}
 if(e.target.closest('button[data-reset-filters]')){selection.clear();page=1;document.querySelectorAll('[data-facet]').forEach(x=>{x.checked=false});setFeed();syncDiscovery();return;}
 if(e.target.closest('[data-toggle-theme]')){displayTheme=displayTheme==='dark'?'light':'dark';try{localStorage.setItem('hustly-display-theme',displayTheme);}catch{}applyTheme();return;}
 const reveal=e.target.closest('button[data-action=reveal-password]');
 if(reveal){const input=document.getElementById('live-password');if(input){const show=input.type==='password';input.type=show?'text':'password';reveal.setAttribute('aria-label',show?'Ẩn mật khẩu':'Hiện mật khẩu');reveal.setAttribute('aria-pressed',String(show));}return;}
 const b=e.target.closest('[data-view]');if(!b||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(b.dataset.view==='logout'){const handle=me;try{await post('/api/logout');signalV47Session();clearAccountDrafts(handle);participantDraft=null;await screen('home');}catch(e){msg.textContent=e.message;}return;}
 if(b.dataset.view==='login'&&current!=='signup')authReturn={name:current,id:eventId};
 screen(b.dataset.view);
});
document.addEventListener('input',e=>{
 const panel=e.target.closest('#participant-register');
 if(panel)captureRegistrationDraft(panel);
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='live-search'){e.preventDefault();query=String(new FormData(e.target).get('q')??'').trim().slice(0,160);page=1;setFeed();syncDiscovery();return;}
 const form=e.target.closest('form[data-form]');if(!form)return;
 e.preventDefault();const data=Object.fromEntries(new FormData(form)),action=form.dataset.form,button=form.querySelector('button[type=submit]'),entry=form.dataset.entry;
 if(button.disabled)return;button.disabled=true;msg.textContent='';
 try{
  if(action==='login'||action==='signup'){
   await post('/api/'+action,data);signalV47Session();const back=authReturn;authReturn=null;if(back?.href||(!back&&v47Home)){location.assign(back?.href??v47Home);return;}if(back?.name==='projects'){location.assign(route('projects',back.id));return;}await screen(back?.name==='login'||!back?'home':back.name,back?.id);return;
  }
  if(action==='profile'){
   await post('/api/profile',data);await screen('profile');msg.textContent='Đã lưu hồ sơ.';return;
  }
  if(action==='create'){
   for(const field of ['registrationClose','submissionClose'])data[field]=Date.parse(data[field]+'+07:00');
   const d=await post(base,data);await screen('event',d.id);msg.textContent='Đã đăng cuộc thi.';return;
  }
  const actionEvent=eventId,api=base+'/'+actionEvent,actionAccount=me;
  if(action==='register-team'){
   if(!participantDraft||participantDraft.id!==eventId||participantDraft.account!==me)return;
   Object.assign(participantDraft,{team:data.team.trim(),slogan:data.slogan.trim(),note:data.note});
   if(!participantDraft.team||!participantDraft.slogan){msg.textContent='Vui lòng nhập tên đội và khẩu hiệu.';return;}
   renderRegistration('members');return;
  }
  if(action==='register'||action==='register-members'){
   if(!participantDraft||participantDraft.id!==eventId||participantDraft.account!==me)return;
   const {team,slogan,note}=participantDraft, fd=new FormData(form);
   const members=participantDraft.step==='members'?fd.getAll('member').map(x=>String(x).trim()):participantDraft.members;
   if(members.some(x=>!x)){msg.textContent='Vui lòng nhập tên hoặc xóa ô thành viên còn trống.';return;}
   if(members.length+1<teamFloor()||members.length+1>teamLimit()){msg.textContent='Đội cần '+teamFloor()+'–'+teamLimit()+' thành viên.';return;}
   if(action==='register-members'){participantDraft.members=members;renderRegistration('questions');return;}
   const answers=participantDraft.step==='questions'?fd.getAll('answer').map(x=>String(x).trim()):[];
   if(answers.some(x=>!x)){msg.textContent='Vui lòng trả lời đầy đủ câu hỏi đăng ký.';return;}
   await post(api+'/entries',{team,slogan,note,members,answers});
   clearDraft(actionEvent,actionAccount);
   if(participantDraft?.id===actionEvent&&participantDraft?.account===actionAccount)participantDraft=null;
  }
  if(action==='pdf'&&uuid.test(entry)){
   const f=data.pdf;
   if(!(f instanceof File)||!f.size||f.size>1024*1024){msg.textContent='Chọn một tệp PDF tối đa 1 MB.';return;}
   await request(api+'/entries/'+entry+'/pdf',{method:'POST',headers:{'Content-Type':'application/pdf','X-Hustly-Filename':encodeURIComponent(f.name)},body:f});
  }
  if(action==='survey'||action==='feedback')await post(api+'/'+action,data);
  if(action==='certificate'&&uuid.test(entry))await post(api+'/certificates/'+entry,data);
  if(action==='prize')await post(api+'/prizes',data);
  if(action==='award')await post(api+'/awards',data);
  if(action==='publish-results'){if(!confirm('Công bố tên đội và giải thưởng trên trang cuộc thi?'))return;await post(api+'/publish-results');}
  if(action==='close'){if(!confirm('Đóng đăng ký và nộp bài cho cuộc thi này?'))return;await post(api+'/close');}
  if(['advance','submit','review'].includes(action)&&uuid.test(entry))await post(api+'/entries/'+entry+'/'+action,data);
  if(current==='event'&&eventId===actionEvent){await screen('event',actionEvent);msg.textContent='Đã lưu vào cơ sở dữ liệu.';}
 }catch(e){msg.textContent=e.message;}finally{button.disabled=false;}
});
document.addEventListener('change',e=>{
 const k=e.target.dataset.facet;if(!k||!facets[k])return;
 if(!selection.has(k))selection.set(k,new Set());
 if(e.target.checked)selection.get(k).add(e.target.value);else selection.get(k).delete(e.target.value);
 page=1;setFeed();syncDiscovery();
});
addEventListener('popstate',()=>{
 const to=parseRoute(location.pathname);
 if(current==='event'&&to?.name==='event'&&to.id===eventId&&main.querySelector('.live-event-shell'))return;
 initial();
});
applyTheme();initial();
