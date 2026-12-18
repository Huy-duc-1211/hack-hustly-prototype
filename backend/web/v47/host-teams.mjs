/** Use the original organizer Team tab for real roster reads and entry actions. */
export default function addHostTeams(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 teams hook changed: '+a.slice(0,75));source=source.replace(a,()=>b);};
 once("function hostRosterMetrics(q,t=s.team){","function hostRosterMetrics(q,t=s.team){\n if(s.c?.actualId&&v47HostTeams.active())return v47HostTeams.metrics(q);");
 once("function hostRosterResults(q){","function hostRosterResults(q){\n if(s.c?.actualId&&v47HostTeams.active())return v47HostTeams.results(q);");
 once("}else if(tab==='teams'&&multiPhases(c)){","}else if(tab==='teams'&&!c.actualId&&multiPhases(c)){");
 once("const phase=hostRoundWorkflowMarkup(q,segment);","const phase=c.actualId&&v47HostTeams.active()?v47HostTeams.workflow(segment):hostRoundWorkflowMarkup(q,segment);");
 once(" if(model.owner&&window.hustlyV47Organizer?.click?.(args))return true;"," if(model.owner&&v47HostTeams.click(bridge,action,value))return true;\n if(model.owner&&window.hustlyV47Organizer?.click?.(args))return true;");
 once(" if(model.owner&&window.hustlyV47Organizer?.submit?.(args))return true;"," if(model.owner&&v47HostTeams.submit(bridge,event))return true;\n if(model.owner&&window.hustlyV47Organizer?.submit?.(args))return true;");
 once("function renderModal(){","function renderModal(){\n if(s.c?.actualId&&dialog.startsWith('v47-host-')&&v47HostTeams.modal())return;");
 once("const v47EventBridge = (() => {",String.raw`const v47HostTeams=(()=>{
 const db={bridge:null,rows:[],prizes:[],release:false,loading:false,busy:false,error:'',picked:'',intent:'',epoch:0};
 const text=x=>typeof x==='string'?x:'';
 const calls=(tail,body)=>db.bridge.request(db.bridge.api+tail,body===undefined?{}:{body});
 const validId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
 function active(){return db.bridge?.model?.owner===true&&db.bridge.model.id===s.c?.actualId;}
 const memberCount=r=>1+(Array.isArray(r.registration?.members)?r.registration.members.length:0);
 const entered=(r,q)=>['all','reg'].includes(q)||r.status!=='registered';
 const visible=q=>db.rows.filter(r=>entered(r,q)&&(q!=='all'||s.statusFilter!=='pending')&&(!s.teamSearch||hostRosterFold(r.team).includes(hostRosterFold(s.teamSearch))));
 const selected=()=>db.rows.find(r=>r.id===db.picked);
 async function load(bridge){
  const epoch=++db.epoch;db.bridge=bridge;db.loading=true;db.error='';
  bridge.render();
  try{
   const [r,p,a]=await Promise.all([calls('/entries'),calls('/prizes'),calls('/awards')]);
   if(epoch!==db.epoch)return;
   if(!Array.isArray(r.entries)||!Array.isArray(p.prizes)||!Array.isArray(a.awards))throw Error('Không tải được dữ liệu đội.');
   db.rows=r.entries.filter(e=>validId.test(e?.id??''));db.prizes=p.prizes;db.release=a.published===true;
  }catch(error){if(epoch===db.epoch){db.error=error?.message||'Không tải được dữ liệu đội.';db.rows=[];db.prizes=[];}}
  finally{if(epoch===db.epoch){db.loading=false;bridge.render();}}
 }
 async function write(tail,body){
  if(db.busy)return;db.busy=true;db.bridge.render();
  try{await calls(tail,body);dialog='';db.picked='';db.intent='';await load(db.bridge);toast('Đã lưu dữ liệu.');}
  catch(error){toast(error?.message||'Chưa lưu được.');}
  finally{db.busy=false;db.bridge.render();}
 }
 function details(r){
  const names=Array.isArray(r.registration?.members)?r.registration.members:[];
  return '<h2>Team info</h2><b data-no-i18n>'+esc(r.team)+'</b><p>'+memberCount(r)+' participants</p>'+ (names.length?'<ul>'+names.map(n=>'<li data-no-i18n>'+esc(n)+'</li>').join('')+'</ul>':'')+
   (r.review?'<h3>Nhận xét</h3><p data-no-i18n>'+esc(r.review)+'</p>':'')+btn('close-dialog','Close');
 }
 function modal(){
  let body='';const r=selected();
  if(dialog==='v47-host-team'&&r)body=details(r);
  if(dialog==='v47-host-review'&&r)body='<h2>Review submission</h2><form id="v47-host-review"><label>Nhận xét<textarea name="review" required maxlength="2000"></textarea></label><div class="actions">'+btn('close-dialog','Cancel')+'<button class="btn primary" type="submit" '+(db.busy?'disabled':'')+'>Save review</button></div></form>';
  if(dialog==='v47-host-advance'&&r)body='<h2>Advance team</h2><p data-no-i18n>'+esc(r.team)+'</p><div class="actions">'+btn('close-dialog','Cancel')+btn('v47-host-confirm-advance','Advance','primary',db.busy)+'</div>';
  if(dialog==='v47-host-award'&&r)body='<h2>Awards</h2><form id="v47-host-award"><label>Award<select name="prize_id" required><option value="">Choose an award</option>'+db.prizes.filter(p=>validId.test(p?.id??'')).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.title)+'</option>').join('')+'</select></label><div class="actions">'+btn('close-dialog','Cancel')+'<button class="btn primary" type="submit" '+(db.busy?'disabled':'')+'>Save award</button></div></form>';
  if(dialog==='v47-host-release')body='<h2>Publish results</h2><p>Participants will be able to see the results after you publish them.</p><div class="actions">'+btn('close-dialog','Cancel')+btn('v47-host-confirm-release','Publish','primary',db.busy)+'</div>';
  if(!body)return false;
  $('#dialog').innerHTML='<div class="modalback"><div class="card modal stack" role="dialog" aria-modal="true">'+body+'</div></div>';return true;
 }
 function click(bridge,a,v){
  if(!bridge.model?.owner)return false;
  if(a==='htab'&&v==='teams'){
   dialog='';db.bridge=bridge;db.rows=[];db.loading=true;bridge.navigate('host','teams');void load(bridge);return true;
  }
  if(!active()||s.page!=='host'||s.tab!=='teams')return false;
  if(a==='host-refresh'){void load(bridge);return true;}
  if(a==='hround'&&['all','reg','build'].includes(v)){s.hostRound=v;bridge.render();return true;}
  if(a==='team-filter'&&['all','registered','pending'].includes(v)){s.statusFilter=v;bridge.render();return true;}
  if(a==='team-view'&&['names','list'].includes(v)){s.teamView=v;bridge.render();return true;}
  if(a==='close-dialog'&&dialog.startsWith('v47-host-')){dialog='';bridge.render();return true;}
  if(a==='v47-host-open-release'){dialog='v47-host-release';bridge.render();return true;}
  if(a==='v47-host-confirm-release'&&dialog==='v47-host-release'){void write('/publish-results',{});return true;}
  if(a==='v47-host-confirm-advance'&&dialog==='v47-host-advance'&&selected()?.status==='registered'){void write('/entries/'+db.picked+'/advance',{});return true;}
  if(['v47-host-team','v47-host-review','v47-host-advance','v47-host-award','v47-host-file'].includes(a)){
   const r=db.rows.find(x=>x.id===v);if(!r)return true;db.picked=r.id;
   if(a==='v47-host-file'){
    if(r.submission_filename){location.assign(bridge.api+'/entries/'+r.id+'/pdf');return true;}
    if(typeof r.project_url==='string'){try{const u=new URL(r.project_url);if(u.protocol==='https:'&&!u.username&&!u.password)window.open(u,'_blank','noopener,noreferrer');}catch{}}
    return true;
   }
   dialog=a;bridge.render();return true;
  }
  if(['host-export','announcement-new'].includes(a)){toast('Chức năng này chưa được nối trong màn hình này.');return true;}
  return false;
 }
 function submit(bridge,event){
  if(!active()||s.page!=='host'||s.tab!=='teams')return false;
  const form=event.target,data=new FormData(form);
  if(form.id==='participant-search'){event.preventDefault();s.teamSearch=text(data.get('teamSearch')).slice(0,120);bridge.render();return true;}
  const r=selected();
  if(form.id==='v47-host-review'&&r?.status==='submitted'){event.preventDefault();void write('/entries/'+r.id+'/review',{review:data.get('review')});return true;}
  if(form.id==='v47-host-award'&&r?.status==='reviewed'&&!db.release){event.preventDefault();void write('/awards',{entry_id:r.id,prize_id:data.get('prize_id')});return true;}
  return false;
 }
 function metrics(q){
  const rows=db.rows.filter(r=>entered(r,q)),people=rows.reduce((n,r)=>n+memberCount(r),0);
  return '<div class="host-roster-counts" aria-label="Participants &amp; teams">'+[[people,'participants'],[rows.length,'teams'],[rows.length,'teams registered']].map(([n,label])=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>').join('')+'</div>';
 }
 function results(q){
  if(db.loading)return '<p class="muted" role="status">Đang tải…</p>';
  if(db.error)return '<p class="muted" role="alert">'+esc(db.error)+'</p>';
  const items=visible(q), names=s.teamView==='names';
  return '<p class="small muted" aria-live="polite">Showing '+items.length+' groups · '+items.reduce((n,r)=>n+memberCount(r),0)+' participants</p>'+
   (items.length?items.map(r=>card('<div class="titleline"><div><b data-no-i18n>'+esc(r.team)+'</b>'+(names?'':'<p class="muted small">'+memberCount(r)+' participants</p>'+badge(r.status==='registered'?'Registered':r.status==='advanced'?'Advanced':r.status==='submitted'?'Submitted':'Reviewed','good'))+'</div><div class="row">'+(names?'':btn('v47-host-team:'+r.id,'Team info')+ (r.project_url||r.submission_filename?btn('v47-host-file:'+r.id,'Submission'):'')+ (r.status==='registered'&&db.bridge.model.contest.reg?btn('v47-host-advance:'+r.id,'Advance'):'')+(r.status==='submitted'?btn('v47-host-review:'+r.id,'Review'):'')+(r.status==='reviewed'&&!db.release&&db.prizes.length?btn('v47-host-award:'+r.id,'Awards'):'') )+'</div></div>')).join(''):card('<p class="quiet-center muted">No participants or teams match.</p>'));
 }
 function workflow(segment){
  return segment+(!db.release&&db.rows.some(r=>r.status==='reviewed')?'<div class="row">'+btn('v47-host-open-release','Publish results')+'</div>':'');
 }
 return {active,click,submit,modal,metrics,results,workflow};
})();
const v47EventBridge = (() => {`);
 return source;
}
