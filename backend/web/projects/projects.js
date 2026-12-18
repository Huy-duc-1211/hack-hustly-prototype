'use strict';
(()=>{
const D=document,M=D.querySelector('#content'),A=D.querySelector('#projects-account'),dialog=D.querySelector('#projects-modal'),output=D.querySelector('#projects-alert');
const base='/api/projects',uuid=/^[0-9a-f]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const html=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const path=id=>'/projects/'+(uuid.test(id??'')?id:'');
const login=(next=location.pathname)=>'/login?next='+encodeURIComponent(next);
const viewDate=(d)=>d?new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(d)):'Chưa đặt';
const mediateLink=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
const tMap={Product:'Sản phẩm',Volunteer:'Tình nguyện',Research:'Nghiên cứu',Creative:'Sáng tạo',Others:'Khác'};
const durationMap={'1-2 weeks':'1–2 tuần','1-3 months':'1–3 tháng','3-6 months':'3–6 tháng','6+ months':'Trên 6 tháng','Custom dates':'Tùy chọn ngày'};
const applicationState={pending:'Đang chờ duyệt',accepted:'Đã chấp nhận',rejected:'Đã từ chối',withdrawn:'Đã rút hồ sơ'};
const fmtStatus=p=>p.status==='active'?'Đang hoạt động':'Đã hoàn thành';
const fmtRecruit=p=>p.recruiting?'Đang tuyển':'Đã đóng tuyển';
const chip=(label,cls='')=>'<span class="p-chip '+cls+'">'+html(label)+'</span>';
const count=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
const button=(a,label,pressed=false,value='')=>'<button type="button" class="project-control" data-act="'+a+'" data-val="'+html(value)+'" aria-pressed="'+pressed+'">'+html(label)+'</button>';
const link=(href,label,kind='project-control')=>'<a class="'+kind+'" href="'+html(href)+'">'+html(label)+'</a>';
const avatar=(title,classes='')=>'<span class="project-photo '+classes+'" aria-hidden="true"><strong>'+html(Array.from(String(title??'').trim())[0]?.toUpperCase()??'P')+'</strong></span>';
const glyph=(kind)=>'<svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(kind==='search'?'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>':'<path d="M9 18h6m-5 3h4m-4-6c0-2-2-2-2-5a4 4 0 0 1 8 0c0 3-2 3-2 5"/>')+'</svg>';
let me=null,dataset=[],current=null,comments=[],applications=[],tab='details',draft=null,projectApply=null,noticeTimer;
const filters={q:'',types:[],durations:[],recruit:'',status:'',sort:'new',view:'detailed',page:1,trend:false};
const pagesize=10;
async function request(url,body){
 const init={credentials:'same-origin',cache:'no-store'};
 if(body!==undefined)Object.assign(init,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const r=await fetch(url,init), data=await r.json().catch(()=>null);
 if(!r.ok||!data)throw Error(data?.error??'Không kết nối được máy chủ.');
 return data;
}
function announce(text,error=false){
 clearTimeout(noticeTimer);
 const inline=dialog.querySelector('[data-project-modal-alert]'),target=dialog.open&&inline?inline:output;
 if(target===inline)output.hidden=true;else if(inline)inline.hidden=true;
 target.textContent=text;target.style.borderColor=error?'#c26172':'';target.hidden=false;
 if(target===output)noticeTimer=setTimeout(()=>{output.hidden=true;},4000);
}
const option=(name,label,selected)=>'<option value="'+html(name)+'" '+(selected===name?'selected':'')+'>'+html(label)+'</option>';
function projectCard(p,{owned=false,mine=false}={}){
 const title=html(p.title),detail=path(p.id),max=Math.max(1,count(p.capacity)),members=Math.max(1,count(p.members));
 return '<article class="project-entry">'+avatar(p.title)+'<div class="project-entry-main"><div class="project-entry-top"><h3><a class="project-title" href="'+detail+'">'+title+'</a>'+(owned?' '+chip('PHỤ TRÁCH','lead'):'')+'</h3><div class="project-badges">'+(p.visibility==='private'?chip('Riêng tư'):'')+chip(fmtStatus(p),p.status==='active'?'good':'')+chip(fmtRecruit(p),p.recruiting?'blue':'')+(mine?chip(applicationState[p.application_status]??''):'')+'</div></div><p class="project-byline">'+html(p.lead)+'</p><p class="project-summary">'+html(p.description)+'</p><div class="project-tags">'+chip(tMap[p.project_type]??'Khác')+chip(durationMap[p.duration]??p.duration,'secondary')+(mine&&p.applied_role?chip(p.applied_role):'')+'</div><div class="project-progress"><progress value="'+members+'" max="'+max+'" aria-label="Số thành viên"></progress><span>'+members+'/'+max+' thành viên · '+count(p.followers)+' người theo dõi</span></div></div><div class="project-entry-actions">'+link(detail,'Xem dự án')+(!mine&&!owned&&p.lead!==me&&!p.viewer_application_status&&p.status==='active'&&p.recruiting&&count(p.open_roles)>0?link(detail+'?apply=1','Ứng tuyển','project-control projects-apply-link'):'')+'</div></article>';
}
function dropdown(name,values,selected,label){
 const len=selected.length;
 return '<details class="project-choice" data-filter-menu="'+name+'"><summary>'+html(len===1?values[selected[0]]:len?label+' ('+len+')':label)+' <span aria-hidden="true">⌄</span></summary><div role="group" aria-label="'+html(label)+'">'+Object.entries(values).map(([v,l])=>'<label class="project-multi-choice"><input type="checkbox" data-filter="'+name+'" value="'+html(v)+'" '+(selected.includes(v)?'checked':'')+'> '+html(l)+'</label>').join('')+'</div></details>';
}
const metric=(n,label)=>'<div class="project-stat"><strong>'+n+'</strong><p>'+html(label)+'</p></div>';
function results(){
 const term=filters.q.toLocaleLowerCase('vi');
 const rs=dataset.filter(p=>(!term||[p.title,p.description,p.lead,p.role_names,tMap[p.project_type]].join(' ').toLocaleLowerCase('vi').includes(term))
 &&(!filters.types.length||filters.types.includes(p.project_type))&&(!filters.durations.length||filters.durations.includes(p.duration))
 &&(!filters.recruit||(filters.recruit==='open')===!!p.recruiting)&&(!filters.status||filters.status===p.status));
 if(filters.sort==='follow')rs.sort((a,b)=>b.followers-a.followers||b.created_at-a.created_at);
 if(filters.sort==='members')rs.sort((a,b)=>b.members-a.members||b.created_at-a.created_at);
 if(filters.sort==='soon'){
  const deadline=p=>p.end_date&&Date.parse(p.end_date+'T23:59:59+07:00')>Date.now()?Date.parse(p.end_date):Infinity;
  rs.sort((a,b)=>deadline(a)-deadline(b)||b.created_at-a.created_at);
 }
 return rs;
}
function fillProjects(){
 const rs=results(),max=Math.max(1,Math.ceil(rs.length/pagesize));filters.page=Math.min(filters.page,max);
 const visible=rs.slice((filters.page-1)*pagesize,filters.page*pagesize);
 D.querySelector('#project-result-count').textContent=rs.length?'Hiển thị '+((filters.page-1)*pagesize+1)+'–'+Math.min(filters.page*pagesize,rs.length)+' / '+rs.length+' dự án':'Không có dự án';
 const grid=D.querySelector('#project-result-grid');grid.className='project-results project-'+filters.view;grid.innerHTML=visible.map(p=>projectCard(p)).join('')||'<div class="project-empty">Không tìm thấy dự án phù hợp.</div>';
 const pg=D.querySelector('#project-page');
 pg.innerHTML=max<=1?'':Array.from({length:max},(_,i)=>button('page',String(i+1),filters.page===i+1,String(i+1))).join(' ');
 M.querySelectorAll('[data-act="view"]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.val===filters.view)));
 M.querySelectorAll('[data-act="recruit"],[data-act="status"]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.val===filters[x.dataset.act])));
}
function renderExplorer(){
 const opened=D.activeElement?.closest?.('details[data-filter-menu]')?.dataset.filterMenu;
 const group=(label,id,items,check)=>'<div class="project-filter-group"><span>'+html(label)+'</span>'+items.map(([v,l])=>button(id,l+' '+dataset.filter(p=>check(p,v)).length,filters[id]===v,v)).join('')+'</div>';
 const trending=[...dataset].filter(p=>p.followers>0||p.members>1).sort((a,b)=>b.followers-a.followers||b.members-a.members||b.created_at-a.created_at);
 M.innerHTML='<div class="project-explorer"><section class="project-explorer-main" aria-label="Khám phá dự án"><div class="project-stats">'+metric(dataset.filter(x=>x.status==='active').length,'Dự án đang hoạt động')+metric(dataset.reduce((n,x)=>n+(x.recruiting?count(x.open_roles):0),0),'Vai trò đang tuyển')+metric(dataset.filter(x=>x.recruiting&&count(x.open_roles)>0).length,'Nhóm đang hình thành')+'</div><div class="project-toolbar"><form id="project-search" role="search">'+glyph('search')+'<input id="project-query" type="search" name="q" aria-label="Tìm dự án" placeholder="Tìm dự án…" value="'+html(filters.q)+'"></form>'+dropdown('types',tMap,filters.types,'Loại dự án')+group('Tuyển thành viên','recruit',[['open','Đang mở'],['closed','Đã đóng']],(p,v)=>!!p.recruiting===(v==='open'))+group('Trạng thái','status',[['active','Đang hoạt động'],['completed','Đã hoàn thành']],(p,v)=>p.status===v)+dropdown('durations',durationMap,filters.durations,'Thời lượng')+'</div><div class="project-cta"><span class="project-tip">'+glyph('idea')+'</span><div><b>Có ý tưởng? Bắt đầu một dự án.</b><p>Chọn vai trò bạn cần và tìm người cùng làm.</p></div>'+link(me?'/projects/new':login('/projects/new'),'Tạo dự án →','btn')+'</div><div class="project-results-head"><span id="project-result-count" aria-live="polite"></span><div><div class="project-view">'+[['detailed','Chi tiết'],['compact','Thu gọn'],['grid','Lưới']].map(([k,l])=>button('view',l,filters.view===k,k)).join('')+'</div><label class="projects-sort"><span class="sr-live">Sắp xếp</span><select id="projects-sort" aria-label="Sắp xếp">'+[['new','Mới nhất'],['follow','Nhiều người theo dõi'],['soon','Gần hạn nhất'],['members','Đông thành viên']].map(([v,l])=>option(v,l,filters.sort)).join('')+'</select></label></div></div><div id="project-result-grid"></div><nav id="project-page" class="project-pagination" aria-label="Phân trang"></nav></section><aside class="project-trending"><h2>🔥 Dự án thịnh hành</h2>'+(trending.length?trending.slice(0,filters.trend?trending.length:5).map(p=>'<a class="project-trend-row" href="'+path(p.id)+'">'+avatar(p.title,'mini-photo')+'<span><b>'+html(p.title)+'</b><small>'+count(p.followers)+' người theo dõi · '+(p.recruiting?count(p.open_roles):0)+' vai trò mở</small></span></a>').join(''):'<p>Chưa có dự án thịnh hành.</p>')+(trending.length>5?button('trend',filters.trend?'Xem ít hơn ↑':'Xem thêm →'):'')+'</aside></div>';
 if(opened){const el=M.querySelector('[data-filter-menu="'+opened+'"]');if(el)el.open=true;}
 fillProjects();
}
function renderMine(data){
 const section=(title,rows,options)=>'<section class="activity-section"><div class="activity-section-head"><h2>'+html(title)+' <span>'+rows.length+'</span></h2></div><div class="activity-entries">'+(rows.map(p=>projectCard(p,options)).join('')||'<div class="project-empty">Chưa có dự án.</div>')+'</div></section>';
 M.innerHTML='<div class="activity-page"><h1>Hoạt động của bạn</h1><p>Dự án và hồ sơ bạn đang theo dõi.</p><nav class="project-activity-actions">'+link('/your-activities','Cuộc thi','btn')+link('/projects/mine','Dự án','btn primary')+'</nav>'+section('Dự án của bạn',data.owned,{owned:true})+section('Dự án bạn ứng tuyển',data.applications,{mine:true})+section('Dự án đang theo dõi',data.followed,{})+'</div>';
}
function renderDetail(){
 if(!current)return;
 const {project:p,roles,application,owner,followed,teammates,member}=current;
 const openRoles=roles.filter(r=>r.seats>r.filled);
 const canApply=!owner&&!application&&p.recruiting&&p.status==='active'&&openRoles.length;
 const offer=canApply?(me?button('apply','Ứng tuyển ngay',true):link(login(path(p.id)+'?apply=1'),'Đăng nhập để ứng tuyển')):'';
 const available=roles.map(r=>'<div class="project-role-fields"><b>'+html(r.name)+'</b><span>'+count(r.filled)+'/'+count(r.seats)+' đã nhận</span><div class="project-tags">'+r.skills.map(v=>chip(v)).join('')+'</div></div>').join('');
 const own=application?'<p>'+chip(applicationState[application.status])+' '+html(application.role)+'</p>'+(application.status==='pending'?'<form data-form="withdraw"><button class="btn" type="submit">Rút hồ sơ</button></form>':''):'';
 const team=()=>'<div class="p-member"><span>'+html(p.lead[0])+'</span><p><b>'+html(p.lead)+'</b><small>Phụ trách dự án</small></p></div>'+(member?teammates.map(m=>'<div class="p-member"><span>'+html(m.handle[0])+'</span><p><b>'+html(m.handle)+'</b><small>'+html(m.role)+'</small></p></div>').join(''):'');
 const tabs=[['details','Chi tiết'],['timeline','Dòng thời gian'],['team','Nhóm'],...(owner?[['applications','Hồ sơ ứng tuyển']]:[])];
 const links=p.links.filter(x=>mediateLink(x.url)).map(x=>'<li><a href="'+html(mediateLink(x.url))+'" target="_blank" rel="noopener noreferrer">'+html(x.title)+'</a></li>').join('');
 const details='<h2>Chi tiết dự án</h2><p class="project-summary">'+html(p.description)+'</p>'+(links?'<h2>Liên kết liên quan</h2><ul class="project-link-list">'+links+'</ul>':'')+(offer?'<div class="project-open-roles"><div><b>Vai trò đang mở</b><p>Chọn vai trò phù hợp và gửi hồ sơ.</p></div>'+offer+'</div>':'')+(available?'<h2>Vai trò cần tuyển</h2>'+available:'')+own+'<h2>Bình luận ('+count(p.comment_count)+')</h2>'+(me?'<form id="project-comment" data-form="comment"><input name="body" required maxlength="600" aria-label="Bình luận" placeholder="Viết bình luận…"><button class="btn" type="submit">Đăng</button></form>':link(login(path(p.id)),'Đăng nhập để bình luận'))+(comments.length?comments.map(c=>'<article class="project-comment"><strong>'+html(c.author)+'</strong> <small class="muted">'+viewDate(c.created_at)+'</small><p>'+html(c.body)+'</p></article>').join(''):'<p class="muted project-comment">Chưa có bình luận.</p>');
 const timeline='<h2>Dòng thời gian</h2><div class="project-stats">'+[['Ngày tạo',p.created_at],['Ngày bắt đầu',p.start_date],['Ngày kết thúc',p.end_date]].map(([label,date])=>'<div class="project-stat"><p>'+label+'</p><b>'+viewDate(date)+'</b></div>').join('')+'</div>';
 const roster='<h2>Nhóm ('+count(p.members)+')</h2>'+team()+(member?'':'<p class="muted">Danh sách thành viên chỉ hiển thị trong nhóm.</p>');
 const management='<h2>Hồ sơ ứng tuyển</h2><form class="project-form" data-form="settings"><h3>Trạng thái dự án</h3><label>Trạng thái<select name="status">'+option('active','Đang hoạt động',p.status)+option('completed','Đã hoàn thành',p.status)+'</select></label><label><input type="checkbox" name="recruiting" '+(p.recruiting?'checked':'')+'> Mở tuyển thành viên</label><div><button class="btn" type="submit">Lưu</button></div></form>'+(applications.length?applications.map(a=>'<article class="project-applicant"><h3>'+html(a.applicant)+' · '+html(a.role)+'</h3>'+chip(applicationState[a.status])+(a.skills.length?'<p>Kỹ năng: '+a.skills.map(html).join(', ')+'</p>':'')+(a.note?'<p class="project-summary">'+html(a.note)+'</p>':'')+(a.answers.length?'<ol class="project-answers">'+a.answers.map((v,i)=>'<li><b>'+html(p.questions[i]??'Câu hỏi')+'</b><br>'+html(v)+'</li>').join('')+'</ol>':'')+(a.status==='pending'?'<form data-form="decide" data-id="'+html(a.id)+'"><button type="submit" class="btn primary" name="decision" value="accepted">Chấp nhận</button><button type="submit" class="btn" name="decision" value="rejected">Từ chối</button></form>':'')+'</article>').join(''):'<p class="project-empty">Chưa có hồ sơ ứng tuyển.</p>');
 M.innerHTML='<div class="project-detail-shell"><header class="project-detail-hero">'+link('/projects','‹ Quay lại','project-control project-detail-back')+'<div class="project-tags">'+chip(fmtStatus(p),'good')+chip(fmtRecruit(p),'blue')+chip(tMap[p.project_type]??'Khác')+(p.visibility==='private'?chip('Riêng tư'):'')+'</div><h1>'+html(p.title)+'</h1><p class="project-summary">'+html(p.description)+'</p><p class="project-byline project-detail-byline">'+html(durationMap[p.duration])+' · Phụ trách bởi '+html(p.lead)+'</p><div class="project-detail-actions">'+offer+(me?button('follow',followed?'Đang theo dõi':'Theo dõi',followed):link(login(path(p.id)),'Đăng nhập để theo dõi'))+button('copy','Sao chép liên kết')+'</div></header><div class="project-detail-stats"><span><b>'+count(p.comment_count)+'</b> bình luận</span><span><b>'+count(p.followers)+'</b> người theo dõi</span><span><b>'+count(p.members)+'</b> thành viên</span></div><nav class="project-detail-nav" aria-label="Trang dự án">'+tabs.map(([v,l])=>button('tab',l,tab===v,v)).join('')+'</nav><div class="project-detail-main"><aside>'+avatar(p.title)+'<h2>NHÓM ('+count(p.members)+')</h2>'+team()+'</aside><section>'+({details,timeline,team:roster,applications:management}[tab]??details)+'</section></div></div>';
}
async function refreshDetail(){
 const id=current.project.id;
 const [next,discussion]=await Promise.all([request(base+'/'+id),request(base+'/'+id+'/comments')]);
 current=next;comments=discussion.comments;
 if(current.owner&&tab==='applications')applications=(await request(base+'/'+id+'/applications')).applications;
 renderDetail();
}
function modal(title,step,body){
 dialog.innerHTML='<header class="project-form-head"><div><h2>'+html(title)+'</h2><p>'+html(step)+'</p></div><button type="button" class="project-control" data-act="close" aria-label="Đóng">×</button></header><p class="project-modal-alert" data-project-modal-alert role="status" aria-live="polite" hidden></p>'+body;
 dialog.setAttribute('aria-label',title);if(!dialog.open)dialog.showModal();
}
const input=(name,label,attrs='',value='')=>'<label>'+html(label)+'<input name="'+name+'" value="'+html(value)+'" '+attrs+'></label>';
const textArea=(name,label,max,value='',required=false)=>'<label>'+html(label)+'<textarea name="'+name+'" maxlength="'+max+'" rows="3" '+(required?'required':'')+'>'+html(value)+'</textarea></label>';
const select=(name,label,choices,selected,placeholder='')=>'<label>'+html(label)+'<select name="'+name+'" required>'+ (placeholder?option('',placeholder,selected):'')+Object.entries(choices).map(([v,l])=>option(v,l,selected)).join('')+'</select></label>';
const actionFoot=(left,right)=>'<div class="project-form-foot">'+left+'<button class="btn primary" type="submit">'+html(right)+'</button></div>';
const split=(v,n)=>String(v??'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,n);
function create(){
 if(!draft)draft={step:1,title:'',description:'',type:'Others',duration:'',startDate:'',endDate:'',visibility:'public',recruiting:false,roles:[],questions:[],links:[]};
 const d=draft;
 if(d.step===1){
  modal('Tạo dự án','Bước 1/2 · Giới thiệu dự án','<form class="project-form" data-form="create-one">'+input('title','Tên dự án *','maxlength="80" required',d.title)+textArea('description','Mô tả *',1000,d.description,true)+select('type','Loại dự án',tMap,d.type)+select('duration','Thời lượng *',durationMap,d.duration,'Chọn thời lượng')+'<div class="project-form-columns">'+input('startDate','Ngày bắt đầu','type="date"',d.startDate)+input('endDate','Ngày kết thúc','type="date"',d.endDate)+'</div>'+select('visibility','Quyền riêng tư',{public:'Công khai',private:'Riêng tư'},d.visibility)+'<label><input type="checkbox" name="recruiting" '+(d.recruiting?'checked':'')+'> Mở tuyển thành viên</label><div><b>Liên kết liên quan</b>'+d.links.map((l,i)=>'<div class="project-role-fields project-link-fields" data-link-index="'+i+'">'+input('linkTitle','Tiêu đề liên kết','maxlength="60" required',l.title)+input('linkUrl','URL (HTTPS)','type="url" required',l.url)+button('remove-link','Xóa liên kết',false,String(i))+'</div>').join('')+(d.links.length<6?button('add-link','+ Thêm liên kết'):'')+'</div>'+actionFoot(button('close','Hủy'),'Tiếp theo: Tuyển thành viên →')+'</form>');
  return;
 }
 modal('Tạo dự án','Bước 2/2 · Tuyển thành viên','<form class="project-form" data-form="create-two"><h3>Vai trò cần tuyển</h3><p class="muted">Nếu mở tuyển, thêm ít nhất một vai trò.</p>'+
 d.roles.map((r,i)=>'<fieldset class="project-role-fields" data-role-index="'+i+'"><legend>Vai trò '+(i+1)+'</legend><div class="project-form-columns">'+input('roleName','Tên vai trò','maxlength="60" required',r.name)+input('roleSeats','Số vị trí','type="number" min="1" max="10" required',r.seats)+'</div>'+input('roleSkills','Kỹ năng, phân cách bằng dấu phẩy','maxlength="300"',r.skills)+button('remove-role','Xóa vai trò',false,String(i))+'</fieldset>').join('')+
 (d.roles.length<8?button('add-role','+ Thêm vai trò'):'')+'<h3>Câu hỏi riêng</h3>'+d.questions.map((q,i)=>'<div class="project-role-fields" data-question-index="'+i+'">'+input('question','Câu hỏi '+(i+1),'maxlength="200" required',q)+button('remove-question','Xóa câu hỏi',false,String(i))+'</div>').join('')+(d.questions.length<10?button('add-question','+ Thêm câu hỏi'):'')+'<p class="muted">Quy mô nhóm = 1 người phụ trách + tổng số vị trí.</p>'+actionFoot(button('create-back','← Quay lại'),'Tạo dự án')+'</form>');
}
function captureCreate(){
 const form=dialog.querySelector('form');if(!form||!draft)return;
 const f=new FormData(form),d=draft;
 if(d.step===1){
  for(const k of ['title','description','type','duration','startDate','endDate','visibility'])d[k]=String(f.get(k)??'');
  d.recruiting=f.has('recruiting');
  d.links=[...form.querySelectorAll('[data-link-index]')].map(el=>({title:el.querySelector('[name=linkTitle]').value,url:el.querySelector('[name=linkUrl]').value}));
 }else{
  d.roles=[...form.querySelectorAll('[data-role-index]')].map(el=>({name:el.querySelector('[name=roleName]').value,seats:el.querySelector('[name=roleSeats]').value,skills:el.querySelector('[name=roleSkills]').value}));
  d.questions=f.getAll('question').map(String);
 }
}
function apply(){
 if(!projectApply)projectApply={step:1,roleId:'',note:'',skills:'',answers:[]};
 const a=projectApply,{project:p,roles}=current;
 if(a.step===1){
  modal('Ứng tuyển: '+p.title,'Bước 1/2 · Vai trò và câu hỏi','<form class="project-form" data-form="apply-one">'+select('roleId','Vai trò *',Object.fromEntries(roles.filter(x=>x.seats>x.filled).map(x=>[x.id,x.name+' ('+(x.seats-x.filled)+' chỗ)'])),a.roleId,'Chọn vai trò')+input('skills','Kỹ năng liên quan, phân cách bằng dấu phẩy','maxlength="300"',a.skills)+textArea('note','Vì sao bạn muốn tham gia?',500,a.note)+p.questions.map((q,i)=>textArea('answer',q,500,a.answers[i],true)).join('')+actionFoot(button('close','Hủy'),'Tiếp tục →')+'</form>');
  return;
 }
 const role=roles.find(r=>r.id===a.roleId);
 modal('Xác nhận hồ sơ','Bước 2/2 · Kiểm tra trước khi gửi','<form class="project-form" data-form="apply-two"><div class="p-member"><span>'+html(me[0])+'</span><p><b>'+html(me)+'</b><small>Ban tổ chức chỉ nhận tên đăng nhập, vai trò và nội dung bạn điền.</small></p></div><p><b>Vai trò:</b> '+html(role?.name)+'</p>'+(a.skills?'<p><b>Kỹ năng:</b> '+html(a.skills)+'</p>':'')+(a.note?'<p><b>Ghi chú:</b> '+html(a.note)+'</p>':'')+a.answers.map((v,i)=>'<p><b>'+html(p.questions[i])+'</b><br>'+html(v)+'</p>').join('')+actionFoot(button('apply-back','← Quay lại'),'Gửi hồ sơ')+'</form>');
}
async function init(){
 try{
  me=(await request('/api/me')).handle;
  const here=location.pathname.replace(/\/$/,'');
  A.innerHTML=(me?link('/projects/mine','Hoạt động dự án','btn')+button('logout','Đăng xuất'):link(login(here||'/projects'),'Đăng nhập','btn'))+link(me?'/projects/new':login('/projects/new'),'Tạo dự án','btn primary');
  if(here==='/projects/new'){
   if(!me){location.replace(login('/projects/new'));return;}
   dataset=(await request(base)).projects;renderExplorer();create();return;
  }
  if(here==='/projects/mine'){
   if(!me){location.replace(login('/projects/mine'));return;}
   D.body.dataset.screen='activities';renderMine(await request(base+'/mine'));return;
  }
  const id=here.split('/')[2];
  if(uuid.test(id??'')){
   D.body.dataset.screen='project-detail';
   const [next,discussion]=await Promise.all([request(base+'/'+id),request(base+'/'+id+'/comments')]);
   current=next;comments=discussion.comments;D.title='hackHustly · '+next.project.title;renderDetail();
   if(new URLSearchParams(location.search).get('apply')==='1'&&!next.owner&&!next.application&&next.project.recruiting&&next.roles.some(r=>r.seats>r.filled)){if(me)apply();else location.replace(login(path(id)+'?apply=1'));}
   return;
  }
  dataset=(await request(base)).projects;renderExplorer();
 }catch(e){M.innerHTML='<div class="project-empty">'+html(e.message)+' '+link('/projects','Về danh sách')+'</div>';}
}
function closeDialog(){
 dialog.close();
 projectApply=null;
 if(location.pathname.replace(/\/$/,'')==='/projects/new'){
  draft=null;history.replaceState(null,'','/projects');
 }
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog();});
D.addEventListener('input',e=>{
 if(e.target.id==='project-query'){filters.q=e.target.value;filters.page=1;fillProjects();}
});
D.addEventListener('change',e=>{
 const target=e.target;
 if(target.matches('[data-filter]')){
  const k=target.dataset.filter;
  if(!['types','durations'].includes(k))return;
  filters[k]=target.checked?[...new Set([...filters[k],target.value])]:filters[k].filter(v=>v!==target.value);filters.page=1;
  const menu=target.closest('details');const map=k==='types'?tMap:durationMap;const label=k==='types'?'Loại dự án':'Thời lượng';
  menu.querySelector('summary').innerHTML=html(filters[k].length===1?map[filters[k][0]]:filters[k].length?label+' ('+filters[k].length+')':label)+' <span aria-hidden="true">⌄</span>';
  fillProjects();
 }
 if(target.id==='projects-sort'){filters.sort=target.value;filters.page=1;fillProjects();}
});
D.addEventListener('click',async e=>{
 const el=e.target.closest('button[data-act]');if(!el)return;
 const act=el.dataset.act,val=el.dataset.val;
 try{
  if(['recruit','status'].includes(act)){filters[act]=filters[act]===val?'':val;filters.page=1;fillProjects();return;}
  if(act==='page'){filters.page=Math.max(1,Number(val)||1);fillProjects();return;}
  if(act==='view'){if(['detailed','compact','grid'].includes(val)){filters.view=val;fillProjects();}return;}
  if(act==='trend'){filters.trend=!filters.trend;renderExplorer();return;}
  if(act==='close'){closeDialog();return;}
  if(act==='apply'){apply();return;}
  if(act==='apply-back'){projectApply.step=1;apply();return;}
  if(act==='tab'){
   if(!current||!['details','timeline','team','applications'].includes(val)||val==='applications'&&!current.owner)return;
   if(val==='applications')applications=(await request(base+'/'+current.project.id+'/applications')).applications;
   tab=val;renderDetail();return;
  }
  if(act==='follow'){await request(base+'/'+current.project.id+'/follow',{follow:!current.followed});await refreshDetail();return;}
  if(act==='copy'){await navigator.clipboard.writeText(location.origin+path(current.project.id));announce('Đã sao chép liên kết.');return;}
  if(act==='logout'){await request('/api/logout',{});location.replace('/projects');return;}
  if(['add-role','remove-role','add-question','remove-question','add-link','remove-link','create-back'].includes(act)){
   captureCreate();const i=Number(val);
   if(act==='add-role'&&draft.roles.length<8)draft.roles.push({name:'',seats:'1',skills:''});
   if(act==='remove-role')draft.roles.splice(i,1);
   if(act==='add-question'&&draft.questions.length<10)draft.questions.push('');
   if(act==='remove-question')draft.questions.splice(i,1);
   if(act==='add-link'&&draft.links.length<6)draft.links.push({title:'',url:''});
   if(act==='remove-link')draft.links.splice(i,1);
   if(act==='create-back')draft.step=1;
   create();
  }
 }catch(err){announce(err.message,true);}
});
D.addEventListener('submit',async e=>{
 const form=e.target;
 if(form.id==='project-search'){e.preventDefault();filters.q=new FormData(form).get('q')??'';filters.page=1;fillProjects();return;}
 const action=form.dataset.form;if(!action)return;
 e.preventDefault();
 if(action==='create-one'){
  captureCreate();if(draft.visibility==='private'&&draft.recruiting){announce('Dự án riêng tư không tuyển công khai.',true);return;}
  if(draft.duration==='Custom dates'&&(!draft.startDate||!draft.endDate)){announce('Chọn cả ngày bắt đầu và kết thúc.',true);return;}
  if(draft.startDate&&draft.endDate&&draft.startDate>draft.endDate){announce('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.',true);return;}
  draft.step=2;create();return;
 }
 if(action==='apply-one'){
  const f=new FormData(form);projectApply={step:2,roleId:f.get('roleId'),skills:f.get('skills'),note:f.get('note'),answers:f.getAll('answer')};apply();return;
 }
 const submitter=e.submitter??form.querySelector('button[type=submit]');
 if(form.dataset.pending==='true')return;form.dataset.pending='true';if(submitter)submitter.disabled=true;
 try{
  if(action==='create-two'){
   captureCreate();const d=draft;
   const payload={...d,roles:d.roles.map(r=>({name:r.name,seats:Number(r.seats),skills:split(r.skills,12)}))};
   const {id}=await request(base,payload);location.assign(path(id));return;
  }
  const id=current.project.id,data=new FormData(form);
  if(action==='apply-two'){const a=projectApply;await request(base+'/'+id+'/applications',{roleId:a.roleId,skills:split(a.skills,12),note:a.note,answers:a.answers});closeDialog();announce('Đã gửi hồ sơ ứng tuyển.');}
  if(action==='comment'){await request(base+'/'+id+'/comments',{body:data.get('body')});announce('Đã đăng bình luận.');}
  if(action==='withdraw'){await request(base+'/'+id+'/withdraw',{});announce('Đã rút hồ sơ.');}
  if(action==='settings'){await request(base+'/'+id+'/settings',{status:data.get('status'),recruiting:data.has('recruiting')&&data.get('status')==='active'});announce('Đã lưu trạng thái dự án.');}
  if(action==='decide'&&uuid.test(form.dataset.id??'')){await request(base+'/'+id+'/applications/'+form.dataset.id+'/decide',{status:submitter?.value});announce('Đã cập nhật hồ sơ.');}
  await refreshDetail();
 }catch(err){announce(err.message,true);}
 finally{form.dataset.pending='false';if(submitter)submitter.disabled=false;}
});
init();
})();
