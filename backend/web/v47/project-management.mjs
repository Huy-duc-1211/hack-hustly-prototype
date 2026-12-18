/** Reuse the original detail header and Team tab, surfacing only actions allowed by the live project. */
export default function addProjectManagement(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 project management: '+a.slice(0,80));source=source.replace(a,()=>b)};
 once("v47Store.details.set(id,{card,application:detail.application,followed:detail.followed,teammates:detail.teammates,comments:thread.comments});return card;",`const applications=detail.owner?(await v47Data('/api/projects/'+id+'/applications')).applications:[];
 if(!Array.isArray(applications))throw Error('Không tải được danh sách hồ sơ.');
 v47Store.details.set(id,{card,application:detail.application,followed:detail.followed,teammates:detail.teammates||[],applications,comments:thread.comments});return card;`);
 once("const v47Readonly=()=>toast('Dữ liệu mẫu chỉ để xem.');",`const v47Readonly=()=>toast('Dữ liệu mẫu chỉ để xem.');
const v47ProjectControls=p=>{
 const d=v47Store.details.get(p.id);if(p.readOnly||!d)return '';
 if(p.owner){
  const recruit=p.private||p.max<=1||p.status==='Completed'?'':projectControl('real-recruit',p.id,p.recruit==='Open'?'Close recruitment':'Open recruitment',false);
  return recruit+projectControl('real-status',p.id,p.status==='Active'?'Mark completed':'Reopen project',false);
 }
 return d.application?.status==='pending'?projectControl('real-withdraw',p.id,'Withdraw application',false):'';
};
function v47Roster(p){
 const d=v47Store.details.get(p.id);if(p.readOnly||!p.owner||!d)return '';
 const rows=d.applications.map(x=>'<div class="project-role-fields"><b>'+esc(x.applicant)+'</b><span>'+esc(x.role)+' · '+esc(x.status)+'</span>'+(x.note?'<p>'+esc(x.note)+'</p>':'')+(x.answers||[]).map((a,i)=>'<p>'+esc(p.questions[i]||'')+': '+esc(a)+'</p>').join('')+(x.status==='pending'?'<div>'+projectControl('real-accept',x.id,'Accept',true)+projectControl('real-reject',x.id,'Reject',false)+'</div>':'')+'</div>').join('');
 return '<h2>Applications ('+d.applications.length+')</h2>'+rows;
}
function v47ManageProject(a,v){
 const p=v47ProjectById(s.projectSelected),d=v47Store.details.get(s.projectSelected);if(!p||p.readOnly||!d)return;
 const base='/api/projects/'+p.id+'/';
 let route,body;
 if(a==='real-withdraw'&&v===p.id&&d.application?.status==='pending'){route='withdraw';body={};}
 if(a==='real-status'&&v===p.id&&p.owner){route='settings';body={status:p.status==='Active'?'completed':'active',recruiting:false};}
 if(a==='real-recruit'&&v===p.id&&p.owner){route='settings';body={recruiting:p.recruit!=='Open'};}
 if((a==='real-accept'||a==='real-reject')&&p.owner&&v47UID.test(v)&&d.applications.some(x=>x.id===v&&x.status==='pending')){route='applications/'+v+'/decide';body={status:a==='real-accept'?'accepted':'rejected'};}
 if(!route)return;void v47Write(()=>v47Data(base+route,body),()=>v47RefreshProject(p.id));
}`);
 once(" if(projectMultiKeys.includes(a)){const f=", " if(a.startsWith('real-')){v47ManageProject(a,v);return;}\n if(projectMultiKeys.includes(a)){const f=");
 once("projectControl('report',p.id,'Report',false)+'</div></div><div class=\"project-detail-stats\">","projectControl('report',p.id,'Report',false)+v47ProjectControls(p)+'</div></div><div class=\"project-detail-stats\">");
 once("search('p-team-search','Search members by name…')+member('p-team-search'):","search('p-team-search','Search members by name…')+member('p-team-search')+v47Roster(p):");
 // Same v47 card, use real filled seats when the server knows it; six archival cards stay identical.
 once("esc(p.role)+' 0/'+Math.max(1,p.max-1)","esc(p.role)+' '+Math.max(0,p.members-1)+'/'+Math.max(1,p.max-1)");
 once("esc(p.role)+'</b><span>0/'+Math.max(1,p.max-1)","esc(p.role)+'</b><span>'+Math.max(0,p.members-1)+'/'+Math.max(1,p.max-1)");
 once("project-detail-stats\"><span><b>0</b> views", "project-detail-stats\"><span><b>'+(p.readOnly?'0':'—')+'</b> views");
 return source;
}
