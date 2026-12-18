/* Turn original v47 renderers into views of the same-origin authenticated Worker. */
export default function addCatalog(source){
 const one=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 catalog: '+a.slice(0,90));source=source.replace(a,()=>b)};
 const line=(prefix,newline)=>{const a=source.split('\n').filter(l=>l.startsWith(prefix));if(a.length!==1)throw Error('v47 catalog line: '+prefix);one(a[0],newline)};
 const span=(a,b,code)=>{const p=source.indexOf(a),q=source.indexOf(b,p);if(p<0||q<p||source.indexOf(a,p+1)!==-1)throw Error('v47 span: '+a);source=source.slice(0,p)+code+source.slice(q)};
 one("const sampleHomeEvents=()=>[...(s.c.published?[homeMain()]:[]),...homeFixtures];",String.raw`const v47Store={catalog:null,publicProjects:[],mine:null,details:new Map,work:null,generation:0,error:false,detailError:false,detailToken:0};
const v47UID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const sampleHomeEvents=()=>v47Store.catalog?.competitions??[];
const v47Message=(again='v47-data-retry')=>v47Store.error?'<div class="card"><p role="status">Không tải được dữ liệu.</p>'+btn(again,'Thử lại')+'</div>':'<p class="muted" role="status">Đang tải…</p>';
async function v47Data(url,body){
 const response=await fetch(url,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',headers:body===undefined?{Accept:'application/json'}:{'Content-Type':'application/json',Accept:'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 if(response.status===401){location.replace('/login?'+new URLSearchParams({next:location.pathname+location.search}));throw Error('Hết phiên đăng nhập.');}
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw Error(typeof result?.error==='string'?result.error:'Không tải được dữ liệu.');
 return result;
}
function v47ProjectRow(r){
 if(!r||!v47UID.test(r.id)||typeof r.title!=='string')throw Error('Dữ liệu dự án không hợp lệ.');
 const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 return {id:r.id,title:r.title,desc:r.description||'',org:r.lead||'',type:r.project_type||'Others',duration:r.duration||'',recruit:r.recruiting?'Open':'Closed',status:r.status==='completed'?'Completed':'Active',private:r.visibility==='private',role:r.role_names||'',members:safe(r.members),max:Math.max(1,safe(r.capacity)),followers:safe(r.followers),shade:0,skills:[],created:r.created_at,updated:r.updated_at,start:r.start_date,end:r.end_date,links:(r.links||[]).map?.(x=>({title:x.title,href:x.url}))||[],applicationStatus:r.application_status||r.viewer_application_status||'',owner:r.lead===v47AccountHandle};
}
function v47SampleRows(rows,type){
 if(!Array.isArray(rows))throw Error('Danh mục không hợp lệ.');
 const unique=new Set;
 return rows.map(item=>{
  const {id,key,display:d}=item||{};
  if(!v47UID.test(id)||typeof key!=='string'||!d||unique.has(key)||!Number.isInteger(d[type==='competitions'?'swatch':'shade']))throw Error('Danh mục không hợp lệ.');
  unique.add(key);
  if(type==='competitions'){
   if(!/^[a-z0-9-]{1,45}$/.test(key)||!['t','o','kind','topic','city','team'].every(k=>typeof d[k]==='string'))throw Error('Thẻ không hợp lệ.');
   return {...d,id:key,sampleId:id,readOnly:true};
  }
  if(typeof d.title!=='string'||typeof d.org!=='string')throw Error('Thẻ không hợp lệ.');
  return {...d,id,key,readOnly:true};
 });
}
function v47MapMine(rows,samples){
 if(!Array.isArray(rows))throw Error();
 return rows.map(r=>{if(!r.v47_sample_key)return v47ProjectRow(r);const p=samples.find(x=>x.id===r.id&&x.key===r.v47_sample_key);if(!p)throw Error('Dữ liệu mẫu không khớp.');return p;});
}
async function v47ListData(reload=false){
 if(v47Store.work&&!reload)return v47Store.work;
 if(v47Store.catalog&&!reload)return true;
 const generation=++v47Store.generation;v47Store.error=false;
 const promise=(async()=>{try{
  const [catalog,projects,mine,competitions]=await Promise.all([v47Data('/api/v47-samples'),v47Data('/api/projects'),v47Data('/api/projects/mine'),v47Data('/api/competitions')]);
  if(generation!==v47Store.generation)return false;
  if(mine.viewer!==v47AccountHandle||!Array.isArray(projects.projects)||!Array.isArray(competitions.competitions))throw Error();
  const samples={competitions:v47SampleRows(catalog.competitions,'competitions'),projects:v47SampleRows(catalog.projects,'projects')}, owned=v47MapMine(mine.owned,samples.projects),applications=v47MapMine(mine.applications,samples.projects),followed=v47MapMine(mine.followed,samples.projects);
  v47Store.publicProjects=projects.projects.filter(r=>!r.v47_sample_key&&!samples.projects.some(p=>p.id===r.id)).map(v47ProjectRow);v47Store.mine={owned,applications,followed};v47Store.catalog=samples;
  const live=competitions.competitions.filter(r=>!r.v47_sample_key&&!samples.competitions.some(p=>p.sampleId===r.id));const order=r=>{const i=v47LiveCompetitionIds.indexOf(r.id);return i<0?2:i};
  v47LiveHomeRows=live.sort((a,b)=>order(a)-order(b)).map(r=>v47AdaptHomeContest(r)).filter(Boolean);
  return true;
 }catch{if(generation===v47Store.generation){v47Store.error=true;v47Store.catalog=null;v47Store.mine=null;v47Store.publicProjects=[];v47Store.details.clear();v47LiveHomeRows=[];}return false;}
 finally{if(generation===v47Store.generation){v47Store.work=null;if(!dialog&&['home','projects','activities','project-detail'].includes(s.page))render(false);}}})();
 v47Store.work=promise;return promise;
}
function v47ProjectById(id){return v47Store.details.get(id)?.card||[...(v47Store.catalog?.projects||[]),...v47Store.publicProjects,...(v47Store.mine?.owned||[]),...(v47Store.mine?.applications||[])].find(p=>p.id===id);}
function v47Applied(id){return !!(v47Store.details.get(id)?.application||v47Store.mine?.applications.some(x=>x.id===id));}
function v47Followed(id){return v47Store.details.get(id)?.followed??v47Store.mine?.followed.some(x=>x.id===id);}
async function v47Detail(id){
 const previous=v47ProjectById(id);if(previous?.readOnly)return previous;
 if(!v47UID.test(id))throw Error('Không tìm thấy dự án.');
 const [detail,thread]=await Promise.all([v47Data('/api/projects/'+id),v47Data('/api/projects/'+id+'/comments')]);
 if(detail.project?.id!==id||!Array.isArray(detail.roles)||!Array.isArray(thread.comments))throw Error('Không tải được dự án.');
 const card=v47ProjectRow(detail.project);card.roles=detail.roles;card.role=detail.roles.map(r=>r.name).join(', ');card.skills=[...new Set(detail.roles.flatMap(r=>r.skills||[]))];card.questions=detail.project.questions;card.owner=!!detail.owner;
 v47Store.details.set(id,{card,application:detail.application,followed:detail.followed,teammates:detail.teammates,comments:thread.comments});return card;
}
const v47DisplayProjects=()=>[...(v47Store.catalog?.projects||[]),...v47Store.publicProjects];
function v47ActivityCatalog(row){const item=sampleHomeEvents().find(x=>x.sampleId===row.id);return item&&row.v47_sample_key===item.id?{c:{actualId:row.id,title:item.t,org:item.o},status:item.status,timing:homeDeadline(item),range:homeRange(item),city:item.city,tags:[item.kind,item.cat,item.topic,item.aud].filter(Boolean),actualId:row.id,sampleKey:item.id}:null;}
`);
 one("const allProjects=()=>[...(s.localProjects||[]),...projectSeed];","const allProjects=()=>v47DisplayProjects();");
 one("const all=homeEvents(), samples=all.filter(e=>!e.real);","if(!v47Store.catalog)return v47Message();\n const all=homeEvents(), samples=all.filter(e=>!e.real);");
 one("function projects(){","function projects(){\n if(!v47Store.catalog)return v47Message();");
 one("!v47LiveCompetitionIds.includes(row.id)||row.visibility", "!v47UID.test(row.id)||row.visibility");
 one("swatch:v47LiveCompetitionIds.indexOf(row.id)","swatch:Math.max(0,v47LiveCompetitionIds.indexOf(row.id))");
 span("async function v47LoadLiveHomeRows(){","function v47OpenLiveHomeContest(id){",`async function v47LoadLiveHomeRows(){
 await v47ListData();
 const pid=params.get('project');
 if(pid&&v47UID.test(pid)){try{await v47Detail(pid);s.projectReturn='projects';s.projectSelected=pid;s.projectDetailsTab='Details';go('project-detail');render(false);}catch(error){toast(error.message);}}
}
`);
 one("function v47ActivityInfo(row){","function v47ActivityInfo(row){\n if(row?.v47_sample_key)return v47ActivityCatalog(row);");
 one(" const stage=location.pathname==='/v47/'||location.pathname.startsWith('/v47/');"," const sample=(v47MyActivity.hosted||[]).find(r=>r.actualId===id&&r.sampleKey);if(sample){dialog='quick-'+sample.sampleKey;render(false);return;}\n const stage=location.pathname==='/v47/'||location.pathname.startsWith('/v47/');");
 if(source.includes("const prefix=v47LiveCompetitionIds.includes(id)?")) one("const prefix=v47LiveCompetitionIds.includes(id)?(stage?'/v47':''):(stage?'':'/live');","const prefix=stage?'/v47':'';");
 one("function activities(){","function activities(){\n if(!v47Store.catalog||!v47Store.mine)return v47Message();");
 line("   const applicationStatus=p=>","   const appStatus=p=>String(p.applicationStatus||'').toLowerCase();");
 line("   panels=section('Your Projects'",`   const owned=v47Store.mine.owned,apps=v47Store.mine.applications;
   const mine=[...owned,...apps.filter(p=>appStatus(p)==='accepted')].filter(p=>fits('mine',p.status)).map(p=>projectCard(p,{lead:owned.some(x=>x.id===p.id)}));
   const applying=apps.filter(p=>['pending','rejected'].includes(appStatus(p))&&fits('applying',appStatus(p)==='pending'?'Pending':'Rejected')).map(p=>projectCard(p,{application:true}));
   panels=section('Your Projects','mine',['All','Active','Completed'],mine,"You haven't joined any projects yet.",'folder')+section("Projects You're Applying To",'applying',['All','Pending','Rejected'],applying,"You haven't applied to any projects yet.",'folder');`);
 one(" const applied=!!(s.projectApplications||{})[p.id], followed=!!(s.projectFollows||{})[p.id];"," const applied=v47Applied(p.id),followed=v47Followed(p.id);");
 source=source.replaceAll("(p.followers+(followed?1:0))","p.followers");
 one("p.recruit==='Open'&&!lead?","p.recruit==='Open'&&!lead&&!p.owner?");
 one("application?'<span class=\"p-chip\">Pending</span>':''","application?'<span class=\"p-chip\">'+(p.applicationStatus==='rejected'?'Rejected':'Pending')+'</span>':''");
 one(" const p=allProjects().find(x=>x.id===s.projectSelected);"," const p=v47ProjectById(s.projectSelected);");
 one("applied=!!(s.projectApplications||{})[p.id],followed=!!(s.projectFollows||{})[p.id],comments=(s.projectComments||{})[p.id]||[]","applied=v47Applied(p.id),followed=v47Followed(p.id),comments=(v47Store.details.get(p.id)?.comments||[]).map(x=>x.body)");
 one("const apply=(name)=>p.recruit==='Open'?","const apply=(name)=>p.recruit==='Open'&&!p.owner?");
 one("const [_,verb,id]=dialog.split(':'),p=allProjects().find(i=>i.id===id);","const [_,verb,id]=dialog.split(':'),p=v47ProjectById(id);");
 one(" const [a,v]=b.dataset.a.split(':');",` const [a,v]=b.dataset.a.split(':');
 if(a==='v47-data-retry'){void v47ListData(true);return;}
 if(dialog.startsWith('quick-')&&sampleHomeEvents().some(x=>x.id===dialog.slice(6))&&!['close-dialog','home-copy','home-language'].includes(a)){toast('Cuộc thi này chỉ để xem.');return;}`);
 one(" const v47Page=params.get('v47-page');"," const v47Page=params.get('v47-page');\n if(!v47Page&&!params.has('project')&&!params.has('creator-event-preview')&&!creatorStandaloneEvent){s.page='home';s.tab='overview';}");
 one("else if(id==='suggest-contest'){toast('Competition suggestion saved in this browser.');s.homeSuggestion=input('contest-suggestion');}",String.raw`else if(id==='suggest-contest'){
  const box=document.querySelector('#contest-suggestion'),button=e.target.querySelector('button[type="submit"],button');
  const suggestion=box?.value?.trim()||'';
  if(!suggestion||suggestion.length>500){toast('Nhập tên hoặc liên kết cuộc thi, tối đa 500 ký tự.');return;}
  if(button?.disabled)return;
  if(button)button.disabled=true;
  fetch('/api/competition-suggestions',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({suggestion})})
   .then(async r=>{const d=await r.json();if(!r.ok||!d.recorded)throw Error(d.error||'Chưa gửi được đề xuất.');if(box.isConnected)box.value='';toast('Đã nhận đề xuất.');})
   .catch(err=>toast(err.message||'Chưa gửi được đề xuất.')).finally(()=>{if(button?.isConnected)button.disabled=false;});
  return;
 }`);
 source=source.replace('Send us the link — we’ll add it within 24h.','Send the name or link as a suggestion.');
 return source;
}
