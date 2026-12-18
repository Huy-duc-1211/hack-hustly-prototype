'use strict';
const main=document.querySelector('main'),account=document.querySelector('#account'),msg=document.querySelector('#message');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
const statuses={registered:'Đã đăng ký',advanced:'Qua vòng',submitted:'Đã nộp bài',reviewed:'Đã nhận xét'};
const uuid=/^[0-9a-f-]{36}$/;
const base='/api/competitions';
let me=null,current='home',eventId=null,pending=0,authReturn=null;
const post=(path,body={})=>request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
async function request(path,opts){
 const r=await fetch(path,{credentials:'same-origin',...opts});const d=await r.json().catch(()=>null);
 if(!r.ok||!d)throw Error(d?.error??'Không kết nối được máy chủ.');return d;
}
const link=c=>uuid.test(c.id)&&'<a class="btn" href="?id='+c.id+'">Xem cuộc thi</a>';
const title=(h,p='')=>'<h1>'+h+'</h1>'+(p?'<p class="muted">'+p+'</p>':'');
const field=(n,l,attrs)=>'<label>'+l+'<input name="'+n+'" '+attrs+'></label>';
const btn=(label)=>'<button class="btn primary" type="submit">'+label+'</button>';
const brief=c=>'<article class="card stack"><h2>'+esc(c.title)+'</h2><p>'+esc(c.organization)+'</p>'+(c.status?'<p>'+statuses[c.status]+'</p>':'')+(link(c)||'')+'</article>';
const forms={
  auth:(signup)=>{
   const mode=signup?'signup':'login', heading=signup?'Tạo tài khoản':'Đăng nhập';
   return '<div class="live-auth-layout"><section class="live-auth-side"><a class="live-auth-back" href="/">← Về trang chủ</a><div><span class="live-auth-eyebrow">hackHustly</span><h1>Cuộc thi của bạn,<br>chung một nơi.</h1><p>Tổ chức, tham gia và theo dõi bài nộp với một tài khoản hackHustly.</p></div></section><section class="live-auth-card" aria-labelledby="auth-title"><h2 id="auth-title">'+heading+'</h2><p class="muted">Đây là tài khoản riêng của hackHustly. Không dùng mật khẩu Hustlyspace hoặc mật khẩu bạn đã dùng ở nơi khác.</p><form class="stack" data-form="'+mode+'">'+field('handle','Tên đăng nhập','required pattern="[a-zA-Z0-9](?:[a-zA-Z0-9_]|-){2,31}" maxlength="32" autocomplete="username" autocapitalize="none" spellcheck="false"')+'<label>Mật khẩu<input id="live-password" name="password" type="password" required minlength="12" maxlength="128" autocomplete="'+(signup?'new-password':'current-password')+'"></label><button type="button" class="live-auth-switch" data-action="reveal-password" aria-controls="live-password">Hiện mật khẩu</button>'+(signup?'<p class="muted small">Mật khẩu tối thiểu 12 ký tự.</p>':'')+btn(heading)+'</form><p class="live-auth-bottom">'+(signup?'Đã có tài khoản?':'Chưa có tài khoản?')+' <button class="live-auth-switch" data-view="'+(signup?'login':'signup')+'">'+(signup?'Đăng nhập':'Tạo tài khoản')+'</button></p></section></div>';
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
 const path=screenName==='event'?'?id='+id:screenName==='home'?location.pathname:'?view='+screenName;
 if(replace)history.replaceState(null,'',path);else if(path!==location.search&&path!==location.pathname)history.pushState(null,'',path);else if(screenName==='home'&&location.search)history.pushState(null,'',path);
 try{
  me=(await request('/api/me')).handle;
  if(mine!==pending)return;
  account.innerHTML=me?'<div class="live-row"><span>'+esc(me)+'</span><button class="btn" data-view="logout">Đăng xuất</button></div>':'<button class="btn" data-view="login">Đăng nhập</button>';
  let html='';
  if(screenName==='login'||screenName==='signup'){document.title='hackHustly · '+(screenName==='signup'?'Tạo tài khoản':'Đăng nhập');html=forms.auth(screenName==='signup');}
  else document.title='hackHustly · Cuộc thi';
  if(screenName==='create')html=me?forms.create():title('Đăng cuộc thi')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
  else if(screenName==='mine'){
   if(!me)html=title('Hoạt động')+'<button class="btn primary" data-view="login">Đăng nhập để tiếp tục</button>';
   else{const d=await request('/api/mine');html=title('Hoạt động')+'<h2>Cuộc thi bạn tổ chức</h2><div class="live-grid">'+(d.organized.map(brief).join('')||'<p>Chưa có cuộc thi.</p>')+'</div><h2>Cuộc thi bạn tham gia</h2><div class="live-grid">'+(d.enrolled.map(brief).join('')||'<p>Chưa đăng ký cuộc thi.</p>')+'</div>';}
  }else if(screenName==='event'&&uuid.test(id)){
   const all=(await request(base)).competitions;
   const state=me?await request(base+'/'+id):{competition:all.find(x=>x.id===id)};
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
   const d=await request(base);
   html=title('Cuộc thi','Khám phá cuộc thi đang mở đăng ký.')+'<div class="live-grid">'+(d.competitions.map(brief).join('')||'<p>Chưa có cuộc thi được đăng.</p>')+'</div>';
  }
  if(mine===pending)main.innerHTML='<div class="stack">'+html+'</div>';
 }catch(e){if(mine===pending){main.textContent='';msg.textContent=e.message;}}
}
function initial(){
 const q=new URLSearchParams(location.search),id=q.get('id'),v=q.get('view');
 if(uuid.test(id??''))return screen('event',id,{replace:true});
 screen(['login','signup','mine','create'].includes(v)?v:'home',null,{replace:true});
}
document.addEventListener('click',async e=>{
 const reveal=e.target.closest('button[data-action=reveal-password]');
 if(reveal){const input=document.getElementById('live-password');if(input){const show=input.type==='password';input.type=show?'text':'password';reveal.textContent=show?'Ẩn mật khẩu':'Hiện mật khẩu';}return;}
 const b=e.target.closest('button[data-view]');if(!b)return;
 if(b.dataset.view==='logout'){try{await post('/api/logout');await screen('home');}catch(e){msg.textContent=e.message;}return;}
 if(b.dataset.view==='login'&&current!=='signup')authReturn={name:current,id:eventId};
 screen(b.dataset.view);
});
document.addEventListener('submit',async e=>{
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
addEventListener('popstate',initial);
initial();
