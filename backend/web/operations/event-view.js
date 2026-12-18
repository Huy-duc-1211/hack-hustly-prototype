/* Live adapter for the saved v47 competitionEvent/eventOverview template.
 * Every displayed entity is from the current API; role-specific forms are
 * supplied by live.js after it has verified the session/event permission. */
(() => {
 'use strict';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const validDate=t=>typeof t==='number'&&Number.isFinite(t)&&t>0;
 const dateTime=t=>validDate(t)?new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'';
 const dateParts=t=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(new Date(t)).map(p=>[p.type,p.value]));
 const links=[['about','Tổng quan'],['rounds','Vòng thi'],['prizes','Giải thưởng'],['organizers','Ban tổ chức'],['updates','Cập nhật']];
 const enabledIds=new Set(links.map(([id])=>id));
 function highlightHash(root=document){
   const nav=root.querySelector('[data-event-jump]');
   if(!nav)return;
   const hash=location.hash.slice(4);
   const id=enabledIds.has(hash)?hash:hash?'':'about';
   for(const a of nav.querySelectorAll('[data-event-section]')){
     if(a.dataset.eventSection===id)a.setAttribute('aria-current','location');
     else a.removeAttribute('aria-current');
   }
 }
 addEventListener('hashchange',()=>highlightHash());
 const badge=(s,v='')=>'<span class="badge '+v+'">'+esc(s)+'</span>';
 const section=(id,title,content)=>'<section class="event-section" id="ev-'+id+'"><h2 tabindex="-1">'+title+'</h2>'+content+'</section>';
 const card=(content,cls='')=>'<section class="card '+cls+'">'+content+'</section>';
 const dateTile=t=>{if(!validDate(t))return '';const p=dateParts(t);return '<span class="day-tile" aria-hidden="true"><small>TH '+esc(p.month)+'</small><b>'+esc(p.day)+'</b><small>'+esc(p.year)+'</small></span>';};
 const kicker=(s)=>'<p class="small muted event-app-label">'+s+'</p>';
 function statuses(c,now){
   const soon=c.visibility==='published'&&Number(c.registration_open)>now;
   const open=!soon&&c.visibility==='published'&&c.registration_close>now;
   return {open,soon,label:soon?'Sắp diễn ra':open?'Đang mở':c.visibility==='closed'||c.submission_close<=now?'Đã kết thúc':'Đang diễn ra'};
 }
 function countdown(t,now){
   let n=Math.max(0,Math.ceil((t-now)/60000));
   if(n===0)return 'Dưới 1 phút';
   const days=Math.floor(n/1440);n%=1440;const hours=Math.floor(n/60),minutes=n%60;
   return (days?days+' ngày ':'')+(hours?hours+' giờ ':'')+(!days&&minutes?minutes+' phút':'');
 }
 function roundsMarkup(c){
   const custom=Array.isArray(c.rounds)?c.rounds.filter(r=>r&&typeof r==='object'&&(r.title||r.name)):[];
   const rs=custom.length?custom:[
    {name:'Đăng ký',close:c.registration_close,prefix:'Hạn đăng ký'},
    {name:'Nộp bài',close:c.submission_close,prefix:'Hạn nộp'}
   ];
   return rs.map(r=>{
    const start=r.opens_at??r.starts_at??r.start_at??r.open,close=r.closes_at??r.ends_at??r.end_at??r.close;
    const info=(validDate(start)?'<p class="muted small">Mở: '+esc(dateTime(start))+'</p>':'')+
      (validDate(close)?'<p class="muted small">'+esc(r.prefix||'Kết thúc')+': '+esc(dateTime(close))+'</p>':'');
    return card(dateTile(validDate(start)?start:close)+'<div><h4>'+esc(r.name??r.title)+'</h4>'+info+(r.description?'<p class="muted small live-description">'+esc(r.description)+'</p>':'')+'</div>','event-round');
   }).join('');
 }
 function itemsMarkup(rows,empty){
   if(!Array.isArray(rows)||!rows.length)return card('<p class="muted">'+esc(empty)+'</p>');
   return rows.map(x=>card('<div class="event-prize-row"><div><b>'+esc(x.name??x.title)+'</b>'+(x.description||x.body?'<p class="small muted live-description">'+esc(x.description??x.body)+'</p>':'')+'</div></div>')).join('');
 }
 function render({state,competition:c,me,workflow=''}) {
   const now=Date.now(),availability=statuses(c,now),signedIn=!!me,owner=state.owner,entry=state.entry;
   const crumbs='<div class="event-utility live-event-toolbar"><a class="navlink" href="/" data-view="home">← Quay lại hackHustly</a><div class="row"><button type="button" class="head-icon" data-toggle-theme aria-label="Đổi giao diện sáng tối">☾</button>'+(signedIn?'<a class="navlink" href="/your-activities">Hoạt động</a><button class="navlink" type="button" data-view="logout">Đăng xuất</button>':'<a class="navlink" href="/login" data-view="login">Đăng nhập</a>')+'</div></div>';
   const shellTitle='<div class="event-title"><div class="event-swatch" aria-hidden="true"><span>'+esc(String(c.title??'').trim().slice(0,1).toUpperCase()||'H')+'</span></div><div>'+badge(availability.label,availability.open?'good':'event-ongoing')+'<h1>'+esc(c.title)+'</h1><p class="muted">'+esc(c.organization)+'</p></div></div>';
   const identity='<div class="event-contact"><span class="avatar" aria-hidden="true">'+esc(String(c.organization??'').trim().slice(0,1).toUpperCase()||'O')+'</span><span><b>'+esc(c.organization)+'</b><small>Ban tổ chức</small></span></div>';
   const nav='<nav class="event-jump" data-event-jump="event" aria-label="Các mục của cuộc thi">'+links.map(([key,label],i)=>'<a href="#ev-'+key+'" data-event-section="'+key+'"'+(i===0?' aria-current="location"':'')+'>'+label+'</a>').join('')+'</nav>';
   const link=(x,label)=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password?'<a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>':'';}catch{return '';}};
   const overview=section('about','Giới thiệu cuộc thi',card('<p class="live-description">'+esc(c.description)+'</p>'+(c.meta?.booklet?link(c.meta.booklet,'Xem thể lệ cuộc thi'):'')));

   const schedule=section('rounds','Các vòng và lịch trình',roundsMarkup(c));
   const prizes=section('prizes','Giải thưởng',itemsMarkup(c.prizes,'Ban tổ chức chưa công bố giải thưởng.'));
   const contact=section('organizers','Ban tổ chức',identity+(Array.isArray(c.meta?.contacts)?c.meta.contacts.map(x=>card('<b>'+esc(x.name)+'</b><p>'+esc(x.role)+'</p>'+link(x.url,'Mở liên kết'))).join(''):''));
   const updates=section('updates','Cập nhật',globalThis.hustlyEngagement?.eventMarkup??itemsMarkup(c.announcements,'Chưa có thông báo được công bố.'));
   const actions=workflow?section('workflow',owner?'Quản lý cuộc thi':entry?'Đội của bạn':'Đăng ký cuộc thi',workflow):'';
   const when=availability.soon?kicker('MỞ ĐĂNG KÝ')+'<h2>'+esc(dateTime(c.registration_open))+'</h2>':availability.open?kicker('ĐĂNG KÝ KẾT THÚC SAU')+'<strong class="deadline" data-live-deadline="'+c.registration_close+'">'+countdown(c.registration_close,now)+'</strong>':kicker('ĐĂNG KÝ')+'<h2>Đăng ký đã đóng</h2>';
   const cta=owner||entry||availability.open
     ?'<a href="#ev-workflow" class="btn primary">'+(owner?'Quản lý đội':entry?'Đội của bạn':signedIn?'Đăng ký':'Đăng ký')+'</a>' 
     :'<p class="small muted closed-hint">Bạn vẫn có thể xem thông tin và các vòng của cuộc thi.</p>';
   const teamRange=Number.isInteger(c.meta?.teamMin)&&Number.isInteger(c.meta?.teamMax)?c.meta.teamMin+' – '+c.meta.teamMax:'';
   const fields=[['Quy mô đội',teamRange],['Hạn đăng ký',dateTime(c.registration_close)],['Hạn nộp bài',dateTime(c.submission_close)],['Địa điểm',c.meta?.location],['Đối tượng',c.audience],['Loại cuộc thi',c.competition_type],['Danh mục',c.category]].filter(([,v])=>v).map(([name,value])=>'<dt>'+name+'</dt><dd>'+esc(value)+'</dd>').join('');
   const registration=card(when+'<div class="stack tight">'+cta+'</div><div class="divider"></div><dl>'+fields+'</dl>','registration-side'+(availability.open?'':' event-closed'));
   const share=card('<div class="titleline"><span class="share-link-icon" aria-hidden="true">↗</span><span class="small muted">Chia sẻ đường dẫn để bạn bè tìm thấy cuộc thi này.</span><button type="button" class="head-icon" data-dismiss-live-share aria-label="Ẩn chia sẻ">×</button></div><button type="button" class="btn primary" data-copy-live-event>Sao chép liên kết</button><input type="text" data-share-value hidden readonly aria-label="Đường dẫn cuộc thi"><p class="small muted" data-event-copy-status role="status"></p>','event-share');
   const footer='<footer class="competition-footer"><a class="live-logo" href="/">hack<span>Hustly</span></a><nav aria-label="Điều hướng chân trang cuộc thi"><a href="/">Cuộc thi</a><a href="/projects">Dự án</a><a href="/your-activities">Hoạt động</a></nav></footer>';
   return '<div class="event-page live-event-shell">'+crumbs+shellTitle+'<div class="event-layout"><div class="event-main">'+nav+overview+schedule+prizes+contact+updates+actions+'</div><aside class="event-aside stack">'+registration+share+'</aside></div>'+footer+'</div>';
 }
 function mount(root){
   const shell=root.querySelector('.live-event-shell');if(!shell)return;
   highlightHash(shell);
   shell.querySelector('[data-dismiss-live-share]').addEventListener('click',()=>{
    shell.querySelector('.event-share').hidden=true;
    shell.querySelector('.registration-side a, .event-utility a')?.focus();
   });
   shell.querySelector('[data-copy-live-event]').addEventListener('click',async()=>{
    const url=new URL(location.pathname,location.origin).href,input=shell.querySelector('[data-share-value]'),status=shell.querySelector('[data-event-copy-status]');
    try{
     if(!navigator.clipboard?.writeText)throw Error();
     await navigator.clipboard.writeText(url);
     input.hidden=true;status.textContent='Đã sao chép liên kết.';
    }catch{
     input.value=url;input.hidden=false;input.focus();input.select();status.textContent='Sao chép đường dẫn trong ô này.';
    }
   });
 }
 globalThis.HustlyEventView={render,mount};
})();
