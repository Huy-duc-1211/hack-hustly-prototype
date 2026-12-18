'use strict';
const main=document.querySelector('main'),account=document.querySelector('#account'),msg=document.querySelector('#message');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
const statuses={registered:'Đã đăng ký',advanced:'Qua vòng',submitted:'Đã nộp bài',reviewed:'Đã nhận xét'};
const uuid=/^[0-9a-f-]{36}$/;
const base='/api/competitions';
const paths={home:'/',login:'/login',signup:'/signup',mine:'/your-activities',create:'/create-competition'};
const route=(name,id)=>name==='event'&&uuid.test(id??'')?'/competitions/'+id:(paths[name]??'/');
function parseRoute(path){
 if(typeof path!=='string')return null;
 path=path.replace(/\/$/,'')||'/';
 const event=path.match(/^\/competitions\/([a-f0-9-]{36})$/);
 if(event)return {name:'event',id:event[1]};
 const row=Object.entries(paths).find(([,value])=>value===path);
 return row?{name:row[0],id:null}:null;
}
function readReturn(){
 const next=parseRoute(new URLSearchParams(location.search).get('next'));
 return next&&['event','mine','create','home'].includes(next.name)?next:null;
}
let contestList=[],query='',filter='all';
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
function setFeed(){
 const target=document.querySelector('#live-cards');if(!target)return;
 const now=Date.now(),search=query.toLocaleLowerCase('vi');
 const rows=contestList.filter(c=>(!search||[c.title,c.organization,c.description].some(x=>String(x??'').toLocaleLowerCase('vi').includes(search)))&&(filter==='all'||(filter==='open'?now<c.registration_close:now>=c.registration_close)));
 target.innerHTML=rows.map(brief).join('')||'<div class="card stack"><p>Không có cuộc thi phù hợp.</p></div>';
}
function home(){
 const open=contestList.filter(c=>Date.now()<c.registration_close).sort((a,b)=>a.registration_close-b.registration_close).slice(0,3);
 return '<div class="live-home-heading"><h1>Khám phá cuộc thi</h1><form id="live-search" role="search"><label class="sr-live" for="q-live">Tìm kiếm cuộc thi</label><input id="q-live" type="search" name="q" placeholder="Tìm cuộc thi hoặc ban tổ chức" value="'+esc(query)+'"><button class="btn primary" type="submit">Tìm kiếm</button></form></div><div class="live-home-grid"><aside class="card stack live-filters"><h2>Bộ lọc</h2><label>Trạng thái<select id="status-live" aria-label="Trạng thái"><option value="all"'+(filter==='all'?' selected':'')+'>Tất cả</option><option value="open"'+(filter==='open'?' selected':'')+'>Đang mở đăng ký</option><option value="closed"'+(filter==='closed'?' selected':'')+'>Đã hết hạn đăng ký</option></select></label></aside><section id="live-cards" class="stack" aria-label="Danh sách cuộc thi"></section><aside class="card stack live-deadlines"><h2>Hạn nộp sắp tới</h2>'+(open.length?open.map(c=>'<div><a href="'+route('event',c.id)+'">'+esc(c.title)+'</a><p class="small muted">'+fmt(c.registration_close)+'</p></div>').join(''):'<p>Chưa có hạn sắp tới.</p>')+'</aside></div>';
}
const forms={
  auth:(signup)=>{
   const mode=signup?'signup':'login', action=signup?'Tạo tài khoản':'Đăng nhập';
   const label=signup?'Tạo tài khoản':'Đăng nhập tài khoản';
   const eye='<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg>';
   return '<section class="live-auth-page" aria-labelledby="auth-title"><h1 id="auth-title">'+label+'</h1><p class="live-auth-intro">Chào mừng bạn đến với hackHustly.</p><form class="live-auth-form" data-form="'+mode+'" aria-describedby="auth-note">'+field('handle','Tên đăng nhập','required pattern="[a-zA-Z0-9](?:[a-zA-Z0-9_]|-){2,31}" maxlength="32" placeholder="Nhập tên đăng nhập…" autocomplete="username" autocapitalize="none" spellcheck="false"')+'<label for="live-password">Mật khẩu</label><div class="live-password-field"><input id="live-password" name="password" type="password" required minlength="12" maxlength="128" placeholder="Nhập mật khẩu…" autocomplete="'+(signup?'new-password':'current-password')+'"><button type="button" class="live-eye" data-action="reveal-password" aria-controls="live-password" aria-label="Hiện mật khẩu" aria-pressed="false">'+eye+'</button></div>'+(signup?'<p class="live-auth-hint">Mật khẩu tối thiểu 12 ký tự.</p>':'')+btn(action)+'</form><p class="live-auth-bottom">'+(signup?'Đã có tài khoản?':'Chưa có tài khoản?')+' <a class="live-auth-switch" href="'+paths[signup?'login':'signup']+'" data-view="'+(signup?'login':'signup')+'">'+(signup?'Đăng nhập':'Tạo tài khoản của tôi')+'</a></p><p class="live-auth-hint" id="auth-note">Tài khoản riêng của hackHustly. Không dùng mật khẩu Hustlyspace.</p></section>';
  },
  create:()=>title('Đăng cuộc thi','Giờ hiển thị theo Việt Nam (UTC+7).')+'<form class="card stack" data-form="create">'+field('title','Tên cuộc thi','required maxlength="160"')+field('organization','Ban tổ chức','required maxlength="160"')+'<label>Mô tả<textarea name="description" required maxlength="4000"></textarea></label>'+field('registrationClose','Hạn đăng ký','required type="datetime-local"')+field('submissionClose','Hạn nộp bài','required type="datetime-local"')+btn('Đăng cuộc thi')+'</form>',
  register:()=>'<form class="card stack" data-form="register"><h2>Đăng ký</h2>'+field('team','Tên đội','required maxlength="120"')+'<label>Ghi chú<textarea name="note" maxlength="1000"></textarea></label>'+btn('Gửi đăng ký')+'</form>',
  submit:e=>'<form class="card stack" data-form="submit" data-entry="'+e.id+'">'+field('url','Link bài nộp (HTTPS)','type="url" required maxlength="2048"')+btn('Nộp bài')+'</form>'
};
function urlLink(link){
 try{const u=new URL(link);if(u.protocol==='https:'&&!u.username&&!u.password)return '<a target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">Mở bài nộp</a>';}catch{}return '';
}
function entryCard(e,owner){
 if(!uuid.test(e.id))return '';
 const stage=statuses[e.status]??'';
 let next='';
 if(owner&&e.status==='registered')next='<form data-form="advance" data-entry="'+e.id+'">'+btn('Duyệt qua vòng')+'</form>';
 if(owner&&e.status==='submitted')next='<form class="stack" data-form="review" data-entry="'+e.id+'"><label>Nhận xét<textarea name="review" required maxlength="2000"></textarea></label>'+btn('Gửi nhận xét')+'</form>';
 return '<article class="card stack"><h3>'+esc(e.team)+'</h3><p>'+stage+'</p>'+(e.note?'<p class="live-description">'+esc(e.note)+'</p>':'')+urlLink(e.project_url)+(e.review?'<p class="live-description">'+esc(e.review)+'</p>':'')+next+'</article>';
}
async function screen(screenName,id,{replace=false}={}){
 const mine=++pending;current=screenName;eventId=id??null;msg.textContent='';
 const isAuth=screenName==='login'||screenName==='signup';
 document.body.classList.toggle('live-auth-mode',isAuth);
 const next=isAuth&&authReturn?new URLSearchParams({next:route(authReturn.name,authReturn.id)}).toString():'';
 const path=route(screenName,id)+(next?'?'+next:'');
 if(replace)history.replaceState(null,'',path);else if(path!==location.pathname+location.search)history.pushState(null,'',path);
 try{
  me=(await request('/api/me')).handle;
  if(mine!==pending)return;
  account.innerHTML=me?'<div class="live-row"><a class="live-handle" href="/your-activities" data-view="mine">'+esc(me)+'</a><button class="btn" data-view="logout">Đăng xuất</button></div>':'<a class="btn" href="/login" data-view="login">Đăng nhập</a>';
  let html='';
  if(screenName==='login'||screenName==='signup'){document.title='hackHustly · '+(screenName==='signup'?'Tạo tài khoản':'Đăng nhập');html=forms.auth(screenName==='signup');}
  else document.title='hackHustly · Cuộc thi';
  if(screenName==='create')html=me?forms.create():title('Đăng cuộc thi')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
  else if(screenName==='mine'){
   if(!me)html=title('Hoạt động')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
   else{const d=await request('/api/mine');html=title('Hoạt động')+'<h2>Cuộc thi bạn tổ chức</h2><div class="live-grid">'+(d.organized.map(brief).join('')||'<p>Chưa có cuộc thi.</p>')+'</div><h2>Cuộc thi bạn tham gia</h2><div class="live-grid">'+(d.enrolled.map(brief).join('')||'<p>Chưa đăng ký cuộc thi.</p>')+'</div>';}
  }else if(screenName==='event'&&uuid.test(id)){
   const state=await request(base+'/'+id);
   const c=state.competition;if(!c)throw Error('Không tìm thấy cuộc thi.');
   html=title(esc(c.title),esc(c.organization))+'<section class="card stack"><p class="live-description">'+esc(c.description)+'</p><p>Hạn đăng ký: '+fmt(c.registration_close)+'</p><p>Hạn nộp: '+fmt(c.submission_close)+'</p></section>';
   if(state.owner){
    const d=await request(base+'/'+id+'/entries');
    html+='<h2>Đội thi</h2>'+(d.entries.map(e=>entryCard(e,true)).join('')||'<p>Chưa có đội đăng ký.</p>');
    if(c.visibility==='published')html+='<form data-form="close">'+btn('Đóng cuộc thi')+'</form>';
   }else if(state.entry){
    html+=entryCard(state.entry,false);
    if(state.entry.status==='advanced'&&c.visibility==='published'&&Date.now()<c.submission_close)html+=forms.submit(state.entry);
   }else if(c.visibility==='published'&&Date.now()<c.registration_close)html+=me?forms.register():'<button class="btn primary" data-view="login">Đăng nhập để đăng ký</button>';
  }else if(screenName!=='login'&&screenName!=='signup'){
   const d=await request(base);contestList=d.competitions;html=home();
  }
  if(mine===pending){main.innerHTML='<div class="stack">'+html+'</div>';if(screenName==='home')setFeed();}
 }catch(e){if(mine===pending){main.textContent='';msg.textContent=e.message;}}
}
function initial(){
 const currentRoute=parseRoute(location.pathname)??{name:'home',id:null};
 authReturn=readReturn();
 screen(currentRoute.name,currentRoute.id,{replace:true});
}
document.addEventListener('click',async e=>{
 const reveal=e.target.closest('button[data-action=reveal-password]');
 if(reveal){const input=document.getElementById('live-password');if(input){const show=input.type==='password';input.type=show?'text':'password';reveal.setAttribute('aria-label',show?'Ẩn mật khẩu':'Hiện mật khẩu');reveal.setAttribute('aria-pressed',String(show));}return;}
 const b=e.target.closest('[data-view]');if(!b||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(b.dataset.view==='logout'){try{await post('/api/logout');await screen('home');}catch(e){msg.textContent=e.message;}return;}
 if(b.dataset.view==='login'&&current!=='signup')authReturn={name:current,id:eventId};
 screen(b.dataset.view);
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='live-search'){e.preventDefault();query=String(new FormData(e.target).get('q')??'').trim();setFeed();return;}
 const form=e.target.closest('form[data-form]');if(!form)return;
 e.preventDefault();const data=Object.fromEntries(new FormData(form)),action=form.dataset.form,button=form.querySelector('button[type=submit]'),entry=form.dataset.entry;
 if(button.disabled)return;button.disabled=true;msg.textContent='';
 try{
  if(action==='login'||action==='signup'){
   await post('/api/'+action,data);const back=authReturn;authReturn=null;await screen(back?.name==='login'||!back?'home':back.name,back?.id);return;
  }
  if(action==='create'){
   for(const field of ['registrationClose','submissionClose'])data[field]=Date.parse(data[field]+'+07:00');
   const d=await post(base,data);await screen('event',d.id);msg.textContent='Đã đăng cuộc thi.';return;
  }
  const api=base+'/'+eventId;
  if(action==='register')await post(api+'/entries',data);
  if(action==='close'){if(!confirm('Đóng đăng ký và nộp bài cho cuộc thi này?'))return;await post(api+'/close');}
  if(['advance','submit','review'].includes(action)&&uuid.test(entry))await post(api+'/entries/'+entry+'/'+action,data);
  await screen('event',eventId);msg.textContent='Đã lưu vào cơ sở dữ liệu.';
 }catch(e){msg.textContent=e.message;}finally{button.disabled=false;}
});
document.addEventListener('change',e=>{if(e.target.id==='status-live'){filter=e.target.value;setFeed();}});
addEventListener('popstate',initial);
initial();
