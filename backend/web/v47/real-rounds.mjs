// Add opt-in independent submissions to the exact v47 creator and rounds panes.
export default function addV47RealRounds(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 round workflow hook changed: '+a.slice(0,75));source=source.replace(a,()=>b);};
 once("<p class=\"muted\">Define the competition rounds</p>'+rounds.map",
  "<p class=\"muted\">Define the competition rounds</p><label><input id=\"v47-round-workflow\" type=\"checkbox\"'+(v.roundWorkflow?' checked':'')+'> Mỗi vòng nhận bài và xét duyệt riêng</label>'+rounds.map");
 once("return {...v,title:value('newTitle'),org:value('newOrg')", "return {...v,roundWorkflow:!!f.querySelector('#v47-round-workflow')?.checked,title:value('newTitle'),org:value('newOrg')");
 once("const phaseEntered=(p,t=s.team)=>Boolean(","const phaseEntered=(p,t=s.team)=>v47RealRounds.is()&&s.role==='participant'?v47RealRounds.entered(p):Boolean(");
 once("const phaseReceipt=(p,t=s.team)=>p?.key==='build'?", "const phaseReceipt=(p,t=s.team)=>v47RealRounds.is()&&s.role==='participant'?v47RealRounds.receipt(p):p?.key==='build'?");
 once("const phaseConfig=(p,c=s.c)=>p.key==='build'?", "const phaseConfig=(p,c=s.c)=>v47RealRounds.is()&&s.role==='participant'?v47RealRounds.settings(p):p.key==='build'?");
 once("if(s.c?.actualId&&v47HostTeams.active())return v47HostTeams.results(q);", "if(v47RealRounds.is()&&s.role==='organizer'&&!['reg','all'].includes(q))return v47RealRounds.hostRows(q);\n if(s.c?.actualId&&v47HostTeams.active())return v47HostTeams.results(q);");
 once(" const phase=c.actualId&&v47HostTeams.active()?v47HostTeams.workflow(segment):hostRoundWorkflowMarkup(q,segment);",
 " const phase=v47RealRounds.is()&&!['reg','all'].includes(q)?v47RealRounds.hostHead(segment,q):c.actualId&&v47HostTeams.active()?v47HostTeams.workflow(segment):hostRoundWorkflowMarkup(q,segment);");
 once(" if(s.c?.actualId&&dialog.startsWith('v47-host-')&&v47HostTeams.modal())return;",
 " if(v47RealRounds.is()&&dialog==='v47-round-review'&&v47RealRounds.modal())return;\n if(s.c?.actualId&&dialog.startsWith('v47-host-')&&v47HostTeams.modal())return;");
 once("if(v47RealTeams.click(bridge,action,value))return true;","if(v47RealRounds.click(bridge,action,value))return true;\n if(v47RealTeams.click(bridge,action,value))return true;");
 once("if(v47ResultTools.submit(bridge,event))return true;","if(v47RealRounds.submit(bridge,event))return true;\n if(v47ResultTools.submit(bridge,event))return true;");
 once("v47RealTeams.observe(bridge);if(model.entryRole", "v47RealTeams.observe(bridge);v47RealRounds.observe(bridge);if(model.entryRole");
 once("entryRole,rounds,configuration:meta","entryRole,rounds,roundWorkflow:roundData.round_workflow===true,configuration:meta");
 once("   const active=source.find(r=>r.submission_kind==='link')||source.at(-1);","   const active=(v47RealRounds.is()&&v47RealRounds.selected())||source.find(r=>r.submission_kind==='link')||source.at(-1);");
 once('const v47EventBridge = (() => {',String.raw`const v47RealRounds=(()=>{
 const db={bridge:null,states:[],roster:[],state:'idle',error:'',busy:false,picked:null,epoch:0};
 const is=()=>window.v47RealEvent?.model?.roundWorkflow===true;
 const id=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
 const path='/round-workflow';
 const keyToIndex=key=>key==='build'?0:/^round-[3-9]$/.test(key||'')?Number(key.slice(6))-2:(key==='round-10'?8:-1);
 const round=p=>db.bridge?.model?.rounds?.[keyToIndex(typeof p==='string'?p:p?.key)];
 const entry=p=>db.states.find(row=>row.round_id===round(p)?.id&&row.entry_id===db.bridge?.model?.entry?.id);
 const entered=p=>!!entry(p);
 const receipt=p=>{
  const r=entry(p);return r?.receipt_id?{id:r.receipt_id,file:r.submission_filename||r.submission_url,review:r.review}:null;
 };
 const settings=p=>{
  const r=round(p),now=Date.now(),model=window.v47RealEvent?.model;
  return {open:r?.submission_kind==='link'&&r.starts_at<=now&&r.ends_at>now&&model?.entryRole==='leader',roundInstructions:r?.description||'',roundGuideURL:model?.contest?.roundGuideURL||'',roundRuleItems:''};
 };
 function endpoint(r,e,action){return db.bridge.api+path+'/'+r.id+'/entries/'+e+'/'+action;}
 async function load(bridge){
  db.bridge=bridge;const n=++db.epoch;db.state='loading';db.error='';
  try{
   const gets=[bridge.request(bridge.api+path)];if(bridge.model.owner)gets.push(bridge.request(bridge.api+'/entries'));
   const [feed,roster]=await Promise.all(gets);if(n!==db.epoch)return;
   if(feed.viewer!==v47AccountHandle||!Array.isArray(feed.entries)||feed.owner!==bridge.model.owner)throw Error('Không tải được trạng thái vòng thi.');
   db.states=feed.entries;db.results=feed.results;db.roster=Array.isArray(roster?.entries)?roster.entries:[];db.state='ready';
  }catch(e){if(n!==db.epoch)return;db.states=[];db.roster=[];db.state='error';db.error=e.message||'Không tải được dữ liệu vòng thi.';}
  bridge.render();
 }
 function observe(bridge){
  if(bridge.model.owner)grading.observe();
  if(!bridge.model.roundWorkflow)return;
  db.bridge=bridge;
  if(db.state==='idle'&&(bridge.model.owner||bridge.model.entry))void load(bridge);
 }
 function hostHead(segment,q){
  const r=round(q);return segment+(r?'<h3 data-no-i18n>'+esc(r.name)+'</h3><p class="muted">Bài nộp và nhận xét riêng của vòng này.</p>':'');
 }
 function hostRows(q){
  if(grading.eligible(round(q)))return grading.roster(round(q));
  if(db.state==='loading'||db.state==='idle')return '<p class="muted" role="status">Đang tải đội…</p>';
  if(db.state==='error')return '<p role="alert">'+esc(db.error)+'</p>'+btn('v47-rounds-reload','Tải lại');
  const r=round(q);if(!r)return '';
  const previous=db.bridge.model.rounds.find(p=>p.position===r.position-1);
  const all=db.roster.filter(e=>id.test(e.id)&&(!s.teamSearch||hostRosterFold(e.team).includes(hostRosterFold(s.teamSearch))));
  return all.map(e=>{
   const row=db.states.find(x=>x.round_id===r.id&&x.entry_id===e.id);
   const prerequisite=!previous||db.states.some(x=>x.round_id===previous.id&&x.entry_id===e.id&&x.status==='reviewed');
   const eligible=row?.status==='submitted'||(row?.status==='advanced'&&r.submission_kind==='none'&&r.ends_at<=Date.now());
   const file=row?.submission_filename?'<a class="btn" href="'+esc(endpoint(r,e.id,'pdf'))+'">PDF</a>':row?.submission_url?'<a class="btn" href="'+esc(row.submission_url)+'" target="_blank" rel="noopener noreferrer">Link bài nộp</a>':'';
   return card('<div class="titleline"><div><b data-no-i18n>'+esc(e.team)+'</b> '+badge(row?.status==='reviewed'?'Reviewed':row?.status==='submitted'?'Submitted':row?.status==='advanced'?'Advanced':'Registered')+'</div><div class="row">'+
    (!row&&prerequisite?btn('v47-round-advance:'+e.id,'Advance','',db.busy):'')+file+(eligible?btn('v47-round-review:'+e.id,'Review','',db.busy):'')+'</div></div>'+(row?.review?'<p data-no-i18n>'+esc(row.review)+'</p>':''));
  }).join('')||'<p class="muted">No participants or teams match.</p>';
 }
 function modal(){
  if(!db.picked)return false;
  $('#dialog').innerHTML='<div class="modalback"><div class="card modal stack" role="dialog" aria-modal="true"><h2>Review submission</h2><form id="v47-round-review-form" class="stack"><label for="v47-round-review-text">Nhận xét</label><textarea id="v47-round-review-text" required maxlength="2000"></textarea><div class="actions">'+btn('close-dialog','Cancel')+'<button type="submit" class="btn primary"'+(db.busy?' disabled':'')+'>Save review</button></div></form></div></div>';return true;
 }
 async function write(target,body,verb='json'){
  if(db.busy)return;db.busy=true;
  try{
   if(verb==='pdf'){
    const resp=await v47AccountFetch(target,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/pdf','X-Hustly-Filename':encodeURIComponent(body.name)},body});
    const data=await resp.json().catch(()=>({}));if(!resp.ok)throw Error(data.error||'Không thể nộp PDF.');
   }else await db.bridge.request(target,{body});
   dialog='';db.picked=null;await load(db.bridge);
   if(db.bridge.model.owner&&v47HostTeams.active()){v47HostTeams.click(db.bridge,'host-refresh','');void grading.refresh(true);}
   toast(verb==='pdf'?'Đã nộp PDF.':'Đã lưu dữ liệu vòng thi.');
  }catch(e){toast(e.message||'Không thể lưu.');}
  finally{db.busy=false;db.bridge.render();}
 }
 function click(bridge,a,v){
  if(!bridge.model.roundWorkflow)return false;
  if(a==='v47-rounds-reload'){void load(bridge);return true;}
  if(a==='htab'&&v==='teams'){void load(bridge);return false;}
  if(a==='hround'&&round(v)&&bridge.model.owner){s.hostRound=v;bridge.render();return true;}
  if(a==='close-dialog'&&dialog==='v47-round-review'){dialog='';db.picked=null;bridge.render();return true;}
  if(a==='phase-view-sub'&&bridge.model.entry){
   const r=round(v),row=entry(v);if(!r||!row?.receipt_id)return true;
   if(row.submission_filename)void grading.preview(endpoint(r,bridge.model.entry.id,'pdf'),row.submission_filename);
   else if(typeof row.submission_url==='string')window.open(row.submission_url,'_blank','noopener,noreferrer');
   return true;
  }
  if(bridge.model.owner&&['v47-round-advance','v47-round-review'].includes(a)){
   const r=round(s.hostRound),team=db.roster.find(x=>x.id===v);if(!r||!team)return true;
   if(a==='v47-round-advance')void write(endpoint(r,team.id,'advance'),{});
   else{db.picked={team:team.id,round:r.id};dialog='v47-round-review';bridge.render();}
   return true;
  }
  return false;
 }
 function submit(bridge,event){
  if(!bridge.model.roundWorkflow)return false;
  const form=event.target;
  if(form?.id==='phase-submit'){
   const r=round(participantPhase()),file=form.querySelector('#phase-file')?.files?.[0];
   if(!r||bridge.model.entryRole!=='leader'||!file){toast('Chọn tệp PDF của vòng thi.');return true;}
   if(file.size<1||file.size>1048576||!/\.pdf$/i.test(file.name)){toast('Chọn đúng tệp PDF, tối đa 1 MB.');return true;}
   void write(endpoint(r,bridge.model.entry.id,'pdf'),file,'pdf');return true;
  }
  if(form?.id==='v47-round-review-form'){
   const record=db.picked;
   if(record&&bridge.model.owner)void write(endpoint({id:record.round},record.team,'review'),{review:form.querySelector('#v47-round-review-text')?.value});
   return true;
  }
  return false;
 }
 const hostPdfCount=scope=>db.bridge?.model?.owner&&db.state==='ready'?
  db.states.filter(row=>row.round_id===scope&&row.receipt_id&&row.submission_filename).length:null;
 return {is,settings,entered,receipt,observe,hostRows,hostHead,hostPdfCount,click,submit,modal,selected:()=>round(participantPhase()?.key),
  current:()=>round(s.hostRound),result:p=>db.results?.find(x=>x.round_id===round(p)?.id)};
})();
const v47EventBridge = (() => {`);
 return source;
}
