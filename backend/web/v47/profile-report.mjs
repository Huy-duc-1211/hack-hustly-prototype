/* v47’s existing Home checklist, account dialog and report form share D1 state. */
export default function addProfileReport(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 profile: '+a.slice(0,80));source=source.replace(a,()=>b)};
 once('const [catalog,projects,mine,competitions]=await Promise.all(', 'const [catalog,projects,mine,competitions,profile]=await Promise.all(');
 once("v47Data('/api/projects/mine'),v47Data('/api/competitions')]);","v47Data('/api/projects/mine'),v47Data('/api/competitions'),v47Data('/api/profile').catch(()=>null)]);");
 once("  const samples={competitions:v47SampleRows", "  v47Store.profile=profile?.viewer===v47AccountHandle?profile:null;\n  const samples={competitions:v47SampleRows");
 once(" const profile=card('<h3>✧ &nbsp;Your profile strength",` const pv=v47Store.profile,extra=pv?.profile?.details||{},checks=[extra.birthday,extra.gender,extra.province,extra.tribe,extra.social,extra.university,pv?.profile?.bio,pv?.profile?.skills,pv?.progress?.project,pv?.progress?.competition,extra.cv],count=pv?1+checks.filter(Boolean).length:0,percent=Math.round(count*100/12);
 const profile=card('<h3>✧ &nbsp;Your profile strength`);
 once('<strong>8%</strong><span>1 of 12 complete</span>',"<strong>'+(pv?percent+'%':'—')+'</strong><span>'+(pv?count+' of 12 complete':'')+'</span>");
 once('aria-valuenow="8"',`aria-valuenow="'+percent+'"`);
 once("Array.from({length:12},()=>'<i></i>')", "Array.from({length:12},(_,i)=>'<i'+(i<count?' style=\"background:var(--brand,#d54ba9)\"':'')+'></i>')");
 once("profileItems.map(x=>'<li>'+btn('home-profile:'+profileItems.indexOf(x),'＋ &nbsp;'+x", "profileItems.map((x,i)=>'<li>'+btn('home-profile:'+i,(checks[i]?'✓':'＋')+' &nbsp;'+x");
 once("const {profile}=await v47Data('/api/profile');", "const profileData=await v47Data('/api/profile');if(profileData.viewer!==v47AccountHandle)throw Error('Phiên không hợp lệ.');const {profile}=profileData;v47Store.profile=profileData;");
 once("const data=Object.fromEntries(new FormData(e.target));void v47Write(async()=>{v47Profile=(await v47Data('/api/profile',data)).profile;}", "const data=Object.fromEntries(new FormData(e.target)),details={};for(const key of ['birthday','gender','province','tribe','social','university','cv']){details[key]=data[key];delete data[key];}data.details=details;void v47Write(async()=>{const payload=await v47Data('/api/profile',data);if(payload.viewer!==v47AccountHandle)throw Error('Phiên không hợp lệ.');v47Store.profile=payload;v47Profile=payload.profile;}");
 once("esc(v47Profile.skills)+'\"></label><button class=\"btn primary\">Save",`esc(v47Profile.skills)+'"></label>'+[['birthday','Birthday','date',10],['gender','Gender','text',60],['province','Province','text',100],['tribe','Tribe','text',100],['social','Social link','url',2048],['university','University','text',160],['cv','CV link','url',2048]].map(([key,label,type,limit])=>'<label>'+label+'<input type="'+type+'" name="'+key+'" maxlength="'+limit+'" value="'+esc(v47Profile.details?.[key]||'')+'"></label>').join('')+'<button class="btn primary">Save`);
 once(" if(a==='home-profile'){void v47ProfileOpen();return;}", " if(a==='home-profile'){if(v==='8'){pnew();}else if(v==='9'){dialog='';go('activities');s.activityTab='Competitions';render(false);}else void v47ProfileOpen();return;}");
 once(" else if(a==='report'){toast('Chức năng báo cáo chưa được mở.');return;}", " else if(a==='report'){if(v47ProjectById(v)?.readOnly){v47Readonly();return;}dialog='project:report:'+v;}");
 once(" if(id==='project-report'){toast('Chức năng báo cáo chưa được mở.');return true;}"," if(id==='project-report'){const key=e.target.dataset.projectId,p=v47ProjectById(key);if(!p||p.readOnly){v47Readonly();return true;}const reason=e.target.querySelector('textarea').value.trim();void v47Write(()=>v47Data('/api/projects/'+key+'/reports',{reason}),()=>{dialog='';render(false);toast('Đã ghi nhận báo cáo.');});return true;}");
 return source;
}
