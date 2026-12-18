/* Bind the original project photo inputs, photos and Timeline pane to the Worker. */
export default function addProjectContent(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 project content anchor: '+a.slice(0,100));source=source.replace(a,()=>b);};
 const span=(a,b,replacement)=>{const p=source.indexOf(a),q=source.indexOf(b,p+a.length);if(p<0||q<=p||source.indexOf(a,p+1)!==-1)throw Error('v47 project content section: '+a);source=source.slice(0,p)+replacement+source.slice(q);};
 once('async function v47Data(url,body){','async function v47Data(url,body){\n const multipart=body instanceof FormData;');
 once("headers:body===undefined?{Accept:'application/json'}:{'Content-Type':'application/json',Accept:'application/json'},body:body===undefined?undefined:JSON.stringify(body)", "headers:body===undefined||multipart?{Accept:'application/json'}:{'Content-Type':'application/json',Accept:'application/json'},body:body===undefined||multipart?body:JSON.stringify(body)");
 once("shade:0,skills:[],created:r.created_at", "shade:0,skills:[],coverId:v47UID.test(r.cover_id??'')?r.cover_id:null,created:r.created_at");
 once("applications,comments:thread.comments","applications,comments:thread.comments,media:Array.isArray(detail.media)?detail.media:[],milestones:Array.isArray(detail.milestones)?detail.milestones:[]");
 once("const projectImage=(p,mini=false)=>",String.raw`function v47MediaURL(project,id){return v47UID.test(project)&&v47UID.test(id)?'/api/projects/'+project+'/media/'+id:'';}
function v47ImageTag(p,id,label){const url=v47MediaURL(p.id,id);return url?'<img src="'+esc(url)+'" loading="lazy" decoding="async" alt="'+esc(label)+'" style="display:block;width:100%;height:100%;object-fit:cover">':'';}
const projectImage=(p,mini=false)=>`);
 once("(mini?'Photo':projectIcon('image')+'<span>Project photo</span>')","(v47ImageTag(p,p.coverId??'','Ảnh bìa: '+p.title)||(mini?'Photo':projectIcon('image')+'<span>Project photo</span>'))");
 span("const details=tab==='Timeline'?","tab==='Team'?", "const details=tab==='Timeline'?v47Timeline(p):");
 once("esc(p.desc)+'</p>'+(p.role?'<div class=\"project-open-roles\">","esc(p.desc)+'</p>'+v47Gallery(p)+(p.role?'<div class=\"project-open-roles\">");
 once('let projectDraft,projectApply;',String.raw`let projectDraft,projectApply,v47Milestone=null;
const v47PhotoLimit=384*1024;
function v47MediaField(d){
 const file=(kind,label,vals)=>'<div><label>'+label+'<input type="file" data-project-photo="'+kind+'" accept="image/png,image/jpeg,image/webp" '+(kind==='gallery'?'multiple':'')+'></label>'+(vals.length?'<p class="small muted">'+vals.map(x=>esc(x.name)).join(', ')+' '+projectControl('clear-photo',kind,'Remove',false)+'</p>':'')+'</div>';
 return '<div>'+file('cover','Cover image (1:1)',d.cover?[d.cover]:[])+file('gallery','Gallery photos (optional)',d.gallery||[])+'<p class="small muted">PNG, JPEG, WebP · tối đa 384 KB/ảnh, 4 ảnh thư viện.</p></div>';
}
function v47Gallery(p){
 if(p.readOnly)return '';
 const photos=(v47Store.details.get(p.id)?.media||[]).filter(x=>x.slot>0&&v47UID.test(x.id??''));
 if(!photos.length)return '';
 return '<h2>Gallery photos</h2><div class="project-tags">'+photos.map(x=>'<a class="project-photo" style="min-width:110px;max-width:190px;aspect-ratio:1" href="'+v47MediaURL(p.id,x.id)+'" target="_blank" rel="noopener">'+v47ImageTag(p,x.id,'Ảnh dự án '+x.slot)+'</a>').join('')+'</div>';
}
function v47MilestoneList(p){return v47Store.details.get(p.id)?.milestones||[];}
function v47Timeline(p){
 const count=(n,label)=>'<div class="project-stat"><p>'+label+'</p><b>'+esc(String(n))+'</b></div>';
 const all=v47MilestoneList(p),startValue=p.start?Date.parse(p.start+'T00:00:00+07:00'):p.created,prettyDate=n=>Number.isFinite(n)?new Date(n).toLocaleDateString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
 const elapsed=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?Math.max(0,Math.floor((b-a)/86400000))+' days':'—';
 const metrics=p.readOnly?[['Dec 17, 2026','Project started'],['0 days','Running for'],['0 days ago','Last active']]:[[prettyDate(startValue),'Project started'],[elapsed(startValue,Date.now()),'Running for'],[elapsed(p.updated,Date.now())+' ago','Last active']];
 return '<div class="project-stats">'+metrics.map(([n,label])=>count(n,label)).join('')+'</div><h2>Milestones ('+all.length+')</h2>'+
 (all.length?all.map(m=>'<div class="project-role-fields" data-milestone="'+esc(m.id)+'"><div class="titleline"><b data-no-i18n>'+esc(m.title)+'</b><span class="p-chip '+(m.completed_at?'good':'')+'">'+(m.completed_at?'Completed':'Upcoming')+'</span></div><time datetime="'+esc(m.due_date)+'">'+esc(m.due_date.split('-').reverse().join('/'))+'</time>'+(m.description?'<p data-no-i18n>'+esc(m.description)+'</p>':'')+(p.owner?'<div class="row">'+projectControl('milestone-edit',m.id,'Edit',false)+projectControl(m.completed_at?'milestone-reopen':'milestone-complete',m.id,m.completed_at?'Reopen':'Mark completed',false)+projectControl('milestone-remove',m.id,'Remove',false)+'</div>':'')+'</div>').join(''):'<p class="project-empty">No milestones yet. The lead hasn’t started the timeline.</p>')+
 (p.owner&&!p.readOnly?projectControl('milestone-new','','+ Add milestone',true):'');
}
function v47RenderMilestone(){
 const d=v47Milestone;if(dialog!=='project:milestone'||!d)return false;
 const removing=d.action==='remove',title=removing?'Remove milestone?':d.action==='edit'?'Edit milestone':'Add milestone', item=d.item||{};
 const fields=removing?'<p data-no-i18n>'+esc(item.title)+'</p>':'<label>Title<input name="title" required maxlength="100" value="'+esc(item.title||'')+'"></label><label>Milestone date<input name="due" type="date" required min="1900-01-01" max="2200-01-01" value="'+esc(item.due_date||'')+'"></label><label>Description<textarea name="description" maxlength="500">'+esc(item.description||'')+'</textarea></label>';
 $('#dialog').innerHTML='<div class="modalback project-modalback"><section class="card modal project-modal" role="dialog" aria-label="'+title+'" aria-modal="true"><div class="project-form-head"><h2>'+title+'</h2>'+projectControl('close','','×',false)+'</div><form class="project-form" id="v47-milestone">'+fields+'<div class="project-form-foot">'+projectControl('close','','Cancel',false)+'<button class="btn primary" type="submit">'+(removing?'Remove':'Save')+'</button></div></form></section></div>';
 return true;
}
function v47MilestoneClick(a,id){
 const p=v47ProjectById(s.projectSelected);if(p?.readOnly||!p?.owner)return;
 const item=v47MilestoneList(p).find(x=>x.id===id),action=a.slice('milestone-'.length);
 if(action!=='new'&&!item)return;
 if(['complete','reopen'].includes(action)){void v47SaveMilestone(p,action,item);return;}
 v47Milestone={id:p.id,action:action==='new'?'create':action,item};dialog='project:milestone';render(false);
}
async function v47SaveMilestone(p,action,item,fields={}){
 await v47Write(()=>v47Data('/api/projects/'+p.id+'/milestones'+(item?'/'+item.id:''),{action,revision:item?.revision,...fields}),
 async()=>{v47Milestone=null;dialog='';await v47RefreshProject(p.id);});
}
document.addEventListener('change',e=>{
 const kind=e.target?.dataset?.projectPhoto,d=projectDraft;
 if(!d||!['cover','gallery'].includes(kind))return;
 const files=Array.from(e.target.files||[]);
 if(files.length>(kind==='cover'?1:4)||files.some(f=>!f.size||f.size>v47PhotoLimit||!['image/png','image/jpeg','image/webp'].includes(f.type))){e.target.value='';toast('Chỉ nhận PNG, JPEG, WebP, tối đa 384 KB/ảnh và 4 ảnh thư viện.');return;}
 d[kind]=kind==='cover'?files[0]:files;render(false);
});
`);
 span('<div><label>Cover image (1:1)<input type="file" accept="image/*">','<div>Related links ', "'+v47MediaField(d)+'");
 once("function projectModal(){\n let content", "function projectModal(){\n if(v47RenderMilestone())return;\n let content");
 once(" if(a.startsWith('real-')){", " if(a.startsWith('milestone-')){v47MilestoneClick(a,v);return;}\n if(a==='clear-photo'&&d&&['cover','gallery'].includes(v)){delete d[v];render(false);return;}\n if(a.startsWith('real-')){");
 once("function projectSubmit(e){\n const id=e.target.id;",String.raw`function projectSubmit(e){
 const id=e.target.id;
 if(id==='v47-milestone'){
  const d=v47Milestone,p=v47ProjectById(d?.id);if(!d||!p?.owner||p.readOnly)return true;
  const values=new FormData(e.target);
  void v47SaveMilestone(p,d.action,d.item,d.action==='remove'?{}:{title:values.get('title'),dueDate:values.get('due'),description:values.get('description')});return true;
 }`);
 once("if([...e.target.querySelectorAll('input[type=file]')].some(x=>x.files.length)){toast('Chưa hỗ trợ lưu ảnh dự án. Bỏ ảnh trước khi tiếp tục.');return true;}","");
 once(" void v47Write(()=>v47Data('/api/projects',body),async()=>",String.raw` let upload=body;
 if(d.cover||d.gallery?.length){upload=new FormData;upload.set('configuration',JSON.stringify(body));if(d.cover)upload.set('cover',d.cover);for(const f of d.gallery||[])upload.append('gallery',f);}
 void v47Write(()=>v47Data('/api/projects',upload),async()=>`);
 return source;
}
