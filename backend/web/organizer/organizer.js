(() => {
'use strict';
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blankRound=(start=null,end=null)=>({id:null,name:'',description:'',starts_at:start,ends_at:end,submission_kind:'none'});
const newDraft=()=>({title:'',organization:'',description:'',location:'',booklet:'',teamMin:1,teamMax:10,questions:[],registrationOpen:Date.now(),registrationClose:null,submissionClose:null,
 competition_type:'',category:'',organizer_type:'',audience:'',rounds:[],prizes:[],contacts:[]});
const safeId=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id??'');
const fmt=t=>Number.isFinite(t)&&t>0?new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(t):'Chưa đặt';
const toLocal=t=>Number.isFinite(t)&&t>0?new Date(t+7*3600000).toISOString().slice(0,16):'';
const fromLocal=x=>{
 if(typeof x!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x))return null;
 const y=Date.parse(x+':00+07:00');
 return Number.isFinite(y)?y:null;
};
// Same display choices as current discovery facets.
const facetChoices={
 competition_type:['Hackathon','Thi giải tình huống','Pitch / Khởi nghiệp','Tranh biện / MUN','Nghiên cứu / Bài viết'],
 category:['Công nghệ & Kỹ thuật','Kinh doanh & Kinh tế','Khoa học & Nghiên cứu','Chính sách, Pháp luật & Xã hội','Y tế & Công nghệ sinh học','Khác'],
 organizer_type:['Tổ chức sinh viên','Doanh nghiệp / Tổ chức / NGO'],
 audience:['Học sinh THPT','Sinh viên đại học','Người đi làm']
};
const labels={competition_type:'Loại cuộc thi',category:'Danh mục',organizer_type:'Loại đơn vị tổ chức',audience:'Đối tượng tham gia'};
const validWindow=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a<b;
const btn=(action,label,kind='',attrs='')=>'<button type="button" class="btn '+kind+'" data-org-action="'+action+'" '+attrs+'>'+label+'</button>';
const date=(k,label,t,locked,required=false)=>'<label class="stack org-field" for="'+k+'"><span class="label">'+label+'</span><input id="'+k+'" name="'+k+'" type="datetime-local" value="'+toLocal(t)+'" '+(locked?'readonly ':'')+(required?'required':'')+'></label>';
const field=(k,label,v,attrs='')=>'<label class="stack org-field" for="'+k+'"><span class="label">'+label+'</span><input id="'+k+'" name="'+k+'" value="'+esc(v)+'" '+attrs+'></label>';
const area=(k,label,v,max,req=false)=>'<label class="stack org-field" for="'+k+'"><span class="label">'+label+'</span><textarea id="'+k+'" name="'+k+'" maxlength="'+max+'" rows="3" '+(req?'required':'')+'>'+esc(v)+'</textarea></label>';
const select=(name,value)=>'<label class="stack org-field" for="'+name+'"><span class="label">'+labels[name]+'</span><select id="'+name+'" name="'+name+'"><option value="">Chưa phân loại</option>'+facetChoices[name].map(v=>'<option '+(value===v?'selected ':'')+'value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></label>';
const section=(h,desc,content,extra='')=>'<section class="card stack create-form-section '+extra+'"><h2>'+h+'</h2>'+(desc?'<p class="muted">'+desc+'</p>':'')+content+'</section>';
async function api(path,body){
 const r=await fetch(path,body===undefined?{credentials:'same-origin'}:{credentials:'same-origin',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>null);
 if(!r.ok||!d)throw new Error(d?.error??'Không thể tải dữ liệu ban tổ chức.');
 return d;
}
function humanRound(r){return r?.name?.trim()||'Chưa đặt tên';}
function roundHTML(r,i,editLocked){
 const k='round-'+i+'-';
 return '<div class="card creator-round-card"><div class="titleline"><b class="creator-round-heading"><span class="creator-round-index">'+(i+1)+'</span><span>'+esc(humanRound(r))+'</span></b><div class="row org-round-actions">'+
 (editLocked?'':btn('move-up:'+i,'↑','icon','aria-label="Dời vòng '+(i+1)+' lên"')+btn('move-down:'+i,'↓','icon','aria-label="Dời vòng '+(i+1)+' xuống"')+btn('remove-round:'+i,'×','icon','aria-label="Xóa vòng '+(i+1)+'"'))+'</div></div>'+
 '<div class="form-grid date-grid">'+date(k+'start','Ngày bắt đầu',r.starts_at,editLocked,true)+date(k+'end','Ngày kết thúc',r.ends_at,editLocked,true)+'</div>'+
 '<div class="creator-round-details">'+field(k+'name','Tên vòng',r.name,'maxlength="120" required')+area(k+'desc','Mô tả',r.description,600)+
 '<label class="stack org-field"><span class="label">Hình thức nộp</span><select name="'+k+'kind" '+(editLocked?'disabled':'')+'><option value="none" '+(r.submission_kind==='none'?'selected':'')+'>Không nhận bài</option><option value="link" '+(r.submission_kind==='link'?'selected':'')+'>Nộp link HTTPS hoặc tệp PDF tối đa 1 MB</option></select></label></div></div>';
}
function snapshot(v){
 const events=(v.rounds??[]).map((r,i)=>'<div class="org-preview-round"><span class="creator-round-index">'+(i+1)+'</span><div><b>'+esc(humanRound(r))+'</b><small>'+esc(fmt(r.starts_at))+' → '+esc(fmt(r.ends_at))+'</small></div></div>').join('');
 return '<aside class="stack creator-live-panel" aria-label="Xem trước" id="org-preview"><section class="card stack"><h3>Xem trước cuộc thi</h3><div class="creator-live-cover"><span aria-hidden="true">✦</span></div><h2>'+esc(v.title||'Tên cuộc thi')+'</h2><p class="muted">'+esc(v.organization||'Đơn vị tổ chức')+'</p><div class="badge">'+esc(v.competition_type||'Cuộc thi')+'</div><p class="muted org-multiline">'+esc(v.description||'Mô tả cuộc thi sẽ hiện ở đây.')+'</p></section><section class="card stack creator-live-registration"><h3>Đăng ký</h3><small>Mở: '+esc(fmt(v.registrationOpen))+'</small><small>Hạn: '+esc(fmt(v.registrationClose))+'</small></section>'+(events?'<section class="card stack"><h3>Các vòng thi</h3>'+events+'</section>':'')+'</aside>';
}
function preview(v){
 const p=(v.prizes??[]).map(x=>'<li><b>'+esc(x.title)+'</b><p class="muted org-multiline">'+esc(x.description)+'</p></li>').join('');
 const c=(v.contacts??[]).map(x=>'<li><b>'+esc(x.name)+'</b><p class="muted">'+esc(x.role)+'</p></li>').join('');
 return section('Xem trước trước khi đăng','Hãy kiểm tra thông tin công khai và lịch các vòng.', '<dl class="org-review-dl"><dt>Tên cuộc thi</dt><dd>'+esc(v.title||'Chưa đặt')+'</dd><dt>Đơn vị tổ chức</dt><dd>'+esc(v.organization||'Chưa đặt')+'</dd><dt>Địa điểm</dt><dd>'+esc(v.location||'Chưa đặt')+'</dd><dt>Mở đăng ký</dt><dd>'+esc(fmt(v.registrationOpen))+'</dd><dt>Hạn đăng ký</dt><dd>'+esc(fmt(v.registrationClose))+'</dd><dt>Hạn nộp bài</dt><dd>'+esc(fmt(v.submissionClose))+'</dd></dl>'+
  (p?'<h3>Giải thưởng</h3><ul>'+p+'</ul>':'')+(c?'<h3>Ban tổ chức</h3><ul>'+c+'</ul>':'')+'<p class="org-review-note muted small">Sau khi đăng, trang sẽ công khai ngay trên hackHustly. Không có vòng duyệt hay thư xác nhận tự động.</p>');
}
function createContent(v,{locked=false,editing=false}={}){
 const basic=section('Thông tin cơ bản','Hãy giới thiệu cuộc thi của bạn.',field('title','Tên cuộc thi *',v.title,'required maxlength="160" placeholder="Ví dụ: Product Sprint"')+
  field('organization','Đơn vị tổ chức *',v.organization,'required maxlength="160"')+area('description','Mô tả *',v.description,4000,true)+
  '<div class="form-grid creator-category-grid">'+select('category',v.category)+select('competition_type',v.competition_type)+'</div>'+
  field('booklet','Đường dẫn thể lệ',v.booklet,'type="url" maxlength="1024" placeholder="https://"'));
 const eligibility=section('Đối tượng và đơn vị tổ chức','Chọn thông tin hiển thị để thí sinh dễ tìm.',select('organizer_type',v.organizer_type)+field('location','Địa điểm',v.location,'maxlength="160"')+select('audience',v.audience),'creator-team-section');
 const registration=section('Hình thức đăng ký','Đăng ký trong hackHustly. Có thể thêm tối đa 6 câu hỏi, ghi mỗi câu một dòng. Mọi câu hỏi đã thêm đều bắt buộc.', '<div class="form-grid">'+
  field('teamMin','Số thành viên tối thiểu',String(v.teamMin??1),'type="number" min="1" max="10" '+(locked?'disabled':''))+
  field('teamMax','Số thành viên tối đa',String(v.teamMax??10),'type="number" min="1" max="10" '+(locked?'disabled':''))+'</div>'+
  '<label class="stack org-field"><span class="label">Câu hỏi đăng ký</span><textarea name="questions" maxlength="1030" '+(locked?'disabled':'')+'>'+esc((v.questions??[]).join('\n'))+'</textarea></label>','creator-team-section');
 const prizes=section('Giải thưởng','Thông tin các giải sẽ được hiển thị công khai.',v.prizes.map((x,i)=>'<div class="card creator-prize-card"><div class="titleline"><b>Giải '+(i+1)+'</b>'+btn('remove-prize:'+i,'×','icon','aria-label="Xóa giải '+(i+1)+'"')+'</div>'+field('prize-'+i+'-title','Tên giải',x.title,'maxlength="120" required')+area('prize-'+i+'-description','Mô tả giải',x.description,400)+'</div>').join('')+btn('add-prize',v.prizes.length>=8?'Đã đủ 8 giải':'＋ Thêm giải','',v.prizes.length>=8?'disabled':''),'prize-fields');
 const contacts=section('Ban tổ chức','Chỉ nhập thông tin bạn có quyền công khai.',v.contacts.map((x,i)=>'<div class="card creator-contact-card"><div class="titleline"><b>Liên hệ '+(i+1)+'</b>'+btn('remove-contact:'+i,'×','icon','aria-label="Xóa liên hệ '+(i+1)+'"')+'</div>'+field('contact-'+i+'-name','Tên',x.name,'maxlength="100" required')+field('contact-'+i+'-role','Vai trò',x.role,'maxlength="80"')+field('contact-'+i+'-url','Trang liên hệ công khai',x.url,'type="url" maxlength="1024" placeholder="https://"')+'</div>').join('')+btn('add-contact',v.contacts.length>=8?'Đã đủ 8 liên hệ':'＋ Thêm liên hệ','',v.contacts.length>=8?'disabled':''));
 return basic+eligibility+registration+prizes+contacts;
}
function calendarContent(v,locked){
 return section('Thông tin đăng ký','Giờ hiển thị theo Việt Nam (UTC+7).', '<div class="form-grid date-grid">'+date('registrationOpen','Mở đăng ký',v.registrationOpen,locked)+date('registrationClose','Hạn đăng ký *',v.registrationClose,locked,true)+date('submissionClose','Hạn nộp bài *',v.submissionClose,locked,true)+'</div>'+
  (locked?'<p class="muted small">Đã có đội đăng ký. Không thể đổi lịch hoặc thứ tự vòng thi.</p>':''))+
 section('Vòng thi và thời gian','Các vòng được lưu theo thứ tự hiển thị. Hiện tại chỉ vòng cuối nhận một link HTTPS hoặc tệp PDF tối đa 1 MB của mỗi đội đủ điều kiện.',v.rounds.map((r,i)=>roundHTML(r,i,locked)).join('')+(locked?'':btn('add-round','＋ Thêm vòng trước vòng nộp bài')));
}
function mount(target,{mode='create',id=null,initialDraft=null}={}){
 const app=document.createElement('div');app.id='organizer-app';app.className='stack';
 target.replaceChildren(app);
 document.body.dataset.screen='create';
 document.body.dataset.tab='overview';
 let draftId=null,revision=0,v=newDraft(),step=0,working=false,locked=false,drafts=[],notice='',error=false;
 let savedSignature=JSON.stringify(v);
 const editing=mode==='edit'&&safeId(id);
 const saveNotice=(message,isError=false)=>{notice=message;error=isError;const n=app.querySelector('#org-status');if(n){n.textContent=message;n.classList.toggle('org-error',isError);n.setAttribute('role',isError?'alert':'status');}};
 const detachGuard=()=>!app.isConnected;
 const navigate=url=>window.location.assign(url);
 const draftMenu=()=>drafts.length?'<label class="org-drafts"><span class="label">Bản nháp đã lưu</span><select id="org-draft-select"><option value="">Chọn bản nháp</option>'+drafts.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===draftId?'selected':'')+'>'+esc(x.title||'Bản nháp chưa có tên')+'</option>').join('')+'</select></label>':'';
 const render=()=>{
  if(detachGuard())return;
  app.innerHTML='<div class="titleline org-topline"><h1>'+(editing?'Chỉnh sửa cuộc thi':'Đăng cuộc thi')+'</h1>'+(editing?'<a class="btn" href="/competitions/'+id+'">Trang cuộc thi</a>':draftMenu())+'</div><div class="create-steps" aria-label="Các bước tạo cuộc thi">'+['Thông tin cuộc thi','Đăng ký và vòng thi','Xem trước'].map((label,i)=>btn('step:'+i,'<span class="creator-step-mark">'+(i+1)+'</span><span>'+label+'</span>','step '+(i===step?'current':''),(i===step?'aria-current="step"':'')+(i>step?' disabled':''))).join('')+'</div>'+
   '<div class="cols create-cols"><form id="create-basic" class="stack" novalidate>'+(step===0?createContent(v,{locked,editing}):step===1?calendarContent(v,locked):preview(v))+'<div class="actions create-next">'+(step?btn('back','Quay lại','ghost'):'')+(!editing?btn('save-draft','Lưu bản nháp','ghost'):'')+
   (step<2?btn('next',step===0?'Tiếp: Đăng ký và vòng thi':'Xem trước cuộc thi','primary'):btn(editing?'save-edit':'publish',editing?'Lưu thay đổi':'Đăng cuộc thi','primary'))+'</div><p class="small org-status'+(error?' org-error':'')+'" id="org-status" role="'+(error?'alert':'status')+'" aria-live="polite">'+esc(notice)+'</p></form>'+snapshot(v)+'</div>';
 };
 function capture(){
  const form=app.querySelector('form');
  if(!form||step===2)return;
  const fd=new FormData(form);
  const pull=(k)=>fd.has(k)?String(fd.get(k)??''):v[k];
  if(step===0){
   for(const k of ['title','organization','description','location','booklet',...Object.keys(facetChoices)])v[k]=pull(k);
   for(const k of ['teamMin','teamMax'])if(fd.has(k))v[k]=Number(fd.get(k));
   if(fd.has('questions'))v.questions=String(fd.get('questions')).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   v.prizes=v.prizes.map((x,i)=>({title:String(fd.get('prize-'+i+'-title')??x.title),description:String(fd.get('prize-'+i+'-description')??x.description)}));
   v.contacts=v.contacts.map((x,i)=>({name:String(fd.get('contact-'+i+'-name')??x.name),role:String(fd.get('contact-'+i+'-role')??x.role),url:String(fd.get('contact-'+i+'-url')??x.url)}));
  }else{
   for(const k of ['registrationOpen','registrationClose','submissionClose']){
    if(fd.has(k)&&!locked){
     // Preserve existing sub-minute precision when the input value was not edited.
     const displayed=String(fd.get(k)??'');
     v[k]=displayed===toLocal(v[k])?v[k]:fromLocal(displayed);
    }
   }
   v.rounds=v.rounds.map((r,i)=>{
    const k='round-'+i+'-';
    const at=(f,old)=>String(fd.get(k+f)??'')===toLocal(old)?old:fromLocal(fd.get(k+f));
    return {...r,name:String(fd.get(k+'name')??r.name),description:String(fd.get(k+'desc')??r.description),
     starts_at:locked?r.starts_at:at('start',r.starts_at),ends_at:locked?r.ends_at:at('end',r.ends_at),submission_kind:locked?r.submission_kind:String(fd.get(k+'kind')??r.submission_kind)};
   });
  }
 }
 function refreshDraftList(){return api('/api/organizer/drafts').then(x=>{drafts=x.drafts??[]});}
 async function loadDraft(newId){
  if(!safeId(newId))return;
  const {draft}=await api('/api/organizer/drafts/'+newId);
  draftId=draft.id;revision=draft.revision;v={...newDraft(),...draft.configuration};
  // Unselected API facets are null; native selects display them as empty strings.
  for(const key of Object.keys(facetChoices))v[key]??='';
  savedSignature=JSON.stringify(v);
  const url=new URL(location.href);url.searchParams.set('draft',draftId);
  history.replaceState(history.state,'',url.pathname+url.search);
  step=0;notice='Đã mở bản nháp.';error=false;render();
 }
 async function saveDraft(){
  // Capture the saved payload before sending, so edits typed while the request
  // is pending don't get mistaken for data already persisted to this draft.
  const signature=JSON.stringify(v);
  const data=await api('/api/organizer/drafts'+(draftId?'/'+draftId:''),{revision,configuration:JSON.parse(signature)});
  draftId=data.id;revision=data.revision;savedSignature=signature;
  const url=new URL(location.href);url.searchParams.set('draft',draftId);
  history.replaceState(history.state,'',url.pathname+url.search);
  return data;
 }
 function initializeRounds(){
  if(v.rounds.length)return;
  v.rounds=[{...blankRound(v.registrationClose,v.submissionClose),name:'Nộp bài',submission_kind:'link'}];
 }
 function navigateStep(newStep){
  if(newStep===1)initializeRounds();
  step=newStep;notice='';error=false;render();
 }
 app.addEventListener('input',e=>{
  if(!e.target.closest('form'))return;
  const lastClose=v.registrationClose,lastSubmit=v.submissionClose;
  capture();
  if(!locked&&['registrationClose','submissionClose'].includes(e.target.name)){
   const i=v.rounds.findIndex(r=>r.submission_kind==='link');
   if(i>=0){
    const r=v.rounds[i];
    if(e.target.name==='registrationClose'&&(r.starts_at===null||r.starts_at===lastClose)){
     r.starts_at=v.registrationClose;
     const input=app.querySelector('#round-'+i+'-start');if(input)input.value=toLocal(r.starts_at);
    }
    if(e.target.name==='submissionClose'&&(r.ends_at===null||r.ends_at===lastSubmit)){
     r.ends_at=v.submissionClose;
     const input=app.querySelector('#round-'+i+'-end');if(input)input.value=toLocal(r.ends_at);
    }
   }
  }
  const side=app.querySelector('#org-preview');
  if(side)side.outerHTML=snapshot(v);
 });
 app.addEventListener('change',async e=>{
  const picker=e.target;
  if(picker.id!=='org-draft-select')return;
  const nextId=picker.value,previousId=draftId??'';
  if(working||!safeId(nextId)||nextId===previousId){picker.value=previousId;return;}
  capture();
  if(JSON.stringify(v)!==savedSignature&&!window.confirm('Bạn có thay đổi chưa lưu. Bỏ thay đổi và mở bản nháp khác?')){
   picker.value=previousId;return;
  }
  working=true;app.inert=true;
  try{await loadDraft(nextId)}catch(error){picker.value=previousId;saveNotice(error.message,true)}
  finally{app.inert=false;working=false;}
 });
 app.addEventListener('submit',e=>{e.preventDefault();});
 app.addEventListener('click',async e=>{
  const button=e.target.closest('[data-org-action]');
  if(!button||working)return;
  const action=button.dataset.orgAction,[kind,idx]=action.split(':'),index=Number(idx);
  const form=app.querySelector('form');capture();
  if(action==='next'){
   if(!form?.reportValidity())return;
   navigateStep(Math.min(step+1,2));return;
  }
  if(action==='back'||kind==='step'){navigateStep(action==='back'?Math.max(0,step-1):Math.min(step,index));return;}
  if(!locked&&action==='add-round'){
   if(v.rounds.length>=8){saveNotice('Tối đa 8 vòng thi.',true);return;}
   const at=Math.max(0,v.rounds.length-1);v.rounds.splice(at,0,blankRound(v.registrationOpen||null,v.registrationClose));render();return;
  }
  if(!locked&&['remove-round','move-up','move-down'].includes(kind)&&Number.isInteger(index)&&index>=0&&index<v.rounds.length){
   const j=kind==='move-up'?index-1:index+1;
   if(kind==='remove-round')v.rounds.splice(index,1);
   else if(j>=0&&j<v.rounds.length)[v.rounds[index],v.rounds[j]]=[v.rounds[j],v.rounds[index]];
   render();return;
  }
  if(action==='add-prize'&&v.prizes.length<8){v.prizes.push({title:'',description:''});render();return;}
  if(action==='add-contact'&&v.contacts.length<8){v.contacts.push({name:'',role:'',url:''});render();return;}
  if(kind==='remove-prize'&&Number.isInteger(index)){v.prizes.splice(index,1);render();return;}
  if(kind==='remove-contact'&&Number.isInteger(index)){v.contacts.splice(index,1);render();return;}
  if(!['save-draft','publish','save-edit'].includes(action))return;
  if((action==='publish'||action==='save-edit')&&(!v.title.trim()||!v.organization.trim()||!v.description.trim()||!validWindow(v.registrationClose,v.submissionClose)&&v.registrationClose!==v.submissionClose)){
   saveNotice('Hãy điền đủ thông tin và kiểm tra lịch đăng ký, nộp bài.',true);return;
  }
  if(action==='publish'&&!window.confirm('Đăng cuộc thi này công khai trên hackHustly?'))return;
  if(action==='save-edit'&&!window.confirm('Lưu thay đổi lên trang cuộc thi?'))return;
  working=true;button.disabled=true;saveNotice('Đang lưu…');
  try{
   if(action==='save-edit'){
    const response=await api('/api/competitions/'+id+'/organizer',{revision,configuration:v});
    revision=response.revision;navigate('/competitions/'+id);return;
   }
   await saveDraft();
   if(action==='publish'){
    const result=await api('/api/organizer/drafts/'+draftId+'/publish',{revision});
    navigate('/competitions/'+result.id);return;
   }
   await refreshDraftList();notice=JSON.stringify(v)===savedSignature?'Đã lưu bản nháp.':'Đã lưu bản nháp. Bạn có thay đổi mới chưa lưu.';error=false;render();
  }catch(e){saveNotice(e.message,true)}
  finally{working=false;button.disabled=false;}
 });
 (async()=>{
  app.innerHTML='<p role="status">Đang tải cấu hình…</p>';
  try{
   if(editing){
    const data=await api('/api/competitions/'+id+'/organizer');
    revision=data.revision;locked=data.calendarLocked;v={...newDraft(),...data.configuration};
    if(v.visibility==='closed'){
     app.innerHTML='<p role="status">Cuộc thi đã đóng và không còn chỉnh sửa được.</p><a class="btn" href="/competitions/'+id+'">Trang cuộc thi</a>';
     return;
    }
    render();return;
   }
   await refreshDraftList();
   const saved=initialDraft??new URLSearchParams(location.search).get('draft');
   if(safeId(saved)){
    try {await loadDraft(saved);return;} catch(e) {notice=e.message;error=true;}
   }
   render();
  }catch(e){app.innerHTML='<p role="alert">'+esc(e.message)+'</p>';}
 })();
 return app;
}
window.hustlyOrganizer={mount};
})();
