/* Do not allow the original local handlers to claim successful writes. */
export default function addProjectWrites(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 project hook: '+a.slice(0,80));source=source.replace(a,()=>b)};
 const line=(start,replace)=>{const match=source.split('\n').filter(l=>l.startsWith(start));if(match.length!==1)throw Error(start);once(match[0],replace)};
 once("let projectDraft,projectApply;",String.raw`let projectDraft,projectApply;
let v47ProjectBusy=false,v47ProjectNavigate=0,v47Profile=null;
const v47Readonly=()=>toast('Dữ liệu mẫu chỉ để xem.');
async function v47Write(work,after){
 if(v47ProjectBusy)return;v47ProjectBusy=true;
 let changed=false;
 try{await work();changed=true;await after?.();}
 catch(error){toast(changed?'Đã lưu. Tải lại trang để xem dữ liệu mới.':error.message);}
 finally{v47ProjectBusy=false;}
}
function v47OpenProject(id,mode){
 const token=++v47ProjectNavigate,previous=s.page;
 if(mode==='apply'&&v47ProjectById(id)?.readOnly){v47Readonly();return;}
 (async()=>{try{
  const p=await v47Detail(id);
  if(token!==v47ProjectNavigate||s.page!==previous)return;
  if(mode==='apply'){
   if(p.owner||p.readOnly||p.recruit!=='Open'||v47Applied(id))return;
   projectApply={step:1,role:'',note:'',skills:[],answers:[]};dialog='project:apply:'+id;
  }else{s.projectReturn=s.page;go('project-detail');s.projectSelected=id;s.projectDetailsTab='Details';s.projectMemberQueries={};window.scrollTo(0,0);}
  render(false);
 }catch(error){toast(error.message);}})();
}
function v47RefreshProject(id){
 return Promise.all([v47ListData(true),v47Detail(id)]).then(([ok])=>{if(!ok)throw Error('Không tải được dự án.');render(false);});
}
async function v47ProfileOpen(){const which=++v47ProjectNavigate;dialog='home-profile';v47Profile=null;render(false);
 try{const {profile}=await v47Data('/api/profile');if(which!==v47ProjectNavigate||dialog!=='home-profile')return;
 if(typeof profile?.display_name!=='string')throw Error('Không tải được hồ sơ.');
 v47Profile=profile;render(false);
 }catch(error){if(dialog==='home-profile'){dialog='';render(false);toast(error.message);}}}
`);
 line(" else if(a==='detail'){s.projectReturn=", " else if(a==='detail'){v47OpenProject(v,'detail');return;}");
 line(" else if(a==='apply'&&!(s.projectApplications", " else if(a==='apply'){v47OpenProject(v,'apply');return;}");
 line(" else if(a==='follow'){const f=s.projectFollows",` else if(a==='follow'){const p=v47ProjectById(v);if(!p||p.readOnly){v47Readonly();return;}
 void v47Write(()=>v47Data('/api/projects/'+v+'/follow',{follow:!v47Followed(v)}),()=>v47RefreshProject(v));return;}`);
 line(" else if(a==='report')dialog=", " else if(a==='report'){toast('Chức năng báo cáo chưa được mở.');return;}");
 line(" if(id==='project-form-two'&&projectDraft){const d=projectDraft,p=",` if(id==='project-form-two'&&projectDraft){
 const d=projectDraft,roles=d.roles.filter(r=>r.name.trim()).map(r=>({name:r.name,seats:r.count,skills:r.skills||[]}));
 const body={title:d.title,description:d.desc,type:d.type||'Others',duration:d.duration,startDate:d.start||null,endDate:d.end||null,visibility:d.privacy==='Private'?'private':'public',recruiting:d.recruit==='Open now',roles,questions:d.questions,links:d.links.map(x=>({title:x.title,url:x.href}))};
 void v47Write(()=>v47Data('/api/projects',body),async()=>{dialog='';projectDraft=null;go('activities');s.activityTab='Projects';await v47ListData(true);render(false);});return true;}`);
 line(" if(id==='project-comment'){const msg=",` if(id==='project-comment'){const key=e.target.dataset.projectId,p=v47ProjectById(key);if(!p||p.readOnly){v47Readonly();return true;}
 const body=$('#project-comment-content').value.trim();void v47Write(()=>v47Data('/api/projects/'+key+'/comments',{body}),()=>v47RefreshProject(key));return true;}`);
 line(" if(id==='project-report'){s.reportedProjects=", " if(id==='project-report'){toast('Chức năng báo cáo chưa được mở.');return true;}");
 line(" if(id==='project-apply-one'&&projectApply){if(!projectApply.role)",` if(id==='project-apply-one'&&projectApply){projectApply.role=$('#p-apply-role').value;projectApply.note=$('#p-apply-note').value;
 projectApply.answers=Array.from(e.target.querySelectorAll('[data-apply-q]'),x=>x.value.trim());if(!projectApply.role||projectApply.answers.some(x=>!x))return true;projectApply.step=2;render(false);return true;}`);
 line(" if(id==='project-apply'){s.projectApplications=",` if(id==='project-apply'){const key=e.target.dataset.projectId,d=projectApply,p=v47ProjectById(key);if(!d||!p||p.readOnly){v47Readonly();return true;}
 void v47Write(()=>v47Data('/api/projects/'+key+'/applications',{roleId:d.role,skills:d.skills,note:d.note,answers:d.answers}),async()=>{dialog='';projectApply=null;await v47RefreshProject(key);});return true;}`);
 once("function projectSubmit(e){\n const id=e.target.id;","function projectSubmit(e){\n const id=e.target.id;\n if(id==='v47-profile-form'){const data=Object.fromEntries(new FormData(e.target));void v47Write(async()=>{v47Profile=(await v47Data('/api/profile',data)).profile;},()=>{dialog='';render(false);toast('Đã lưu hồ sơ.');});return true;}");
 once("if(id==='project-form-one'&&projectDraft){if(!projectDraft.duration)", "if(id==='project-form-one'&&projectDraft){if([...e.target.querySelectorAll('input[type=file]')].some(x=>x.files.length)){toast('Chưa hỗ trợ lưu ảnh dự án. Bỏ ảnh trước khi tiếp tục.');return true;}if(!projectDraft.duration)");
 once(`<option '+(d.role?'selected':'')+' value="'+esc(p.role||p.type)+'">'+esc(p.role||p.type)+' ('+Math.max(1,p.max-1)+' spot)</option>`,`'+(p.roles||[]).filter(r=>r.seats>r.filled).map(r=>'<option value="'+esc(r.id)+'" '+(d.role===r.id?'selected':'')+'>'+esc(r.name)+' ('+(r.seats-r.filled)+' spot)</option>').join('')+'`);
 once("esc(d.note)+'</textarea></label><div class=\"project-form-foot\"><button class=\"btn primary\">Continue", "esc(d.note)+'</textarea></label>'+(p.questions||[]).map((q,i)=>'<label>'+esc(q)+'<input data-apply-q required maxlength=\"500\" value=\"'+esc(d.answers?.[i]||'')+'\"></label>').join('')+'<div class=\"project-form-foot\"><button class=\"btn primary\">Continue");
 once("<span>P</span><p><b>Project Applicant</b><small>applicant@example.org</small></p>", "<span>'+esc(v47AccountHandle[0])+'</span><p><b>'+esc(v47AccountHandle)+'</b></p>");
 once(" if(a==='v47-data-retry'){"," if(a==='home-profile'){void v47ProfileOpen();return;}\n if(a==='v47-data-retry'){");
 line(" if(dialog==='home-profile')x=",` if(dialog==='home-profile')x='<h2>Your profile</h2>'+(v47Profile?'<form id="v47-profile-form" class="project-form"><label>Display name<input name="display_name" required maxlength="60" value="'+esc(v47Profile.display_name)+'"></label><label>About me<textarea name="bio" maxlength="1000">'+esc(v47Profile.bio)+'</textarea></label><label>Skills<input name="skills" maxlength="360" value="'+esc(v47Profile.skills)+'"></label><button class="btn primary">Save</button></form>':'<p class="muted" role="status">Đang tải…</p>');`);
 once("const member=id=>p.org.toLowerCase().includes(query(id).toLowerCase())?",`const member=id=>!p.readOnly?[{handle:p.org,role:'Lead'},...(v47Store.details.get(p.id)?.teammates||[])].filter(x=>x.handle.toLowerCase().includes(query(id).toLowerCase())).map(x=>'<div class="p-member"><span>'+esc(x.handle.charAt(0))+'</span><p><b>'+esc(x.handle)+'</b><small>'+esc(x.role)+'</small></p></div>').join('')||'<p class="muted">No members match your search.</p>':p.org.toLowerCase().includes(query(id).toLowerCase())?`);
 once("['Project started|Dec 17, 2026','Running for|0 days','Last active|0 days ago'].map(", `(p.readOnly?['Project started|Dec 17, 2026','Running for|0 days','Last active|0 days ago']:['Project started|'+(p.start||new Date(p.created).toLocaleDateString('en-GB')),'Running for|'+Math.max(0,Math.floor((Date.now()-p.created)/86400000))+' days','Last active|'+Math.max(0,Math.floor((Date.now()-p.updated)/86400000))+' days ago']).map(`);
 return source;
}
