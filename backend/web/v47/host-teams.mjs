/** Use the original organizer Team tab for real roster reads and entry actions. */
export default function addHostTeams(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 teams hook changed: '+a.slice(0,75));source=source.replace(a,()=>b);};
 once("function hostRosterMetrics(q,t=s.team){","function hostRosterMetrics(q,t=s.team){\n if(s.c?.actualId&&v47HostTeams.active())return v47HostTeams.metrics(q);");
 once("function hostRosterResults(q){","function hostRosterResults(q){\n if(s.c?.actualId&&v47HostTeams.active())return v47HostTeams.results(q);");
 once("}else if(tab==='teams'&&multiPhases(c)){","}else if(tab==='teams'&&!c.actualId&&multiPhases(c)){");
 once("main=hostRosterMetrics(q)+card(phase,'round-panel stack')+hostRosterView(q);","main=hostRosterMetrics(q)+(c.actualId&&v47HostTeams.active()?v47HostTeams.frame(q,segment,phase):card(phase,'round-panel stack'))+hostRosterView(q);");
 once("const phase=hostRoundWorkflowMarkup(q,segment);","const phase=c.actualId&&v47HostTeams.active()?v47HostTeams.workflow(segment):hostRoundWorkflowMarkup(q,segment);");
 once(" if(model.owner&&window.hustlyV47Organizer?.click?.(args))return true;"," if(model.owner&&v47HostTeams.click(bridge,action,value))return true;\n if(model.owner&&window.hustlyV47Organizer?.click?.(args))return true;");
 once(" if(model.owner&&window.hustlyV47Organizer?.submit?.(args))return true;"," if(model.owner&&v47HostTeams.submit(bridge,event))return true;\n if(model.owner&&window.hustlyV47Organizer?.submit?.(args))return true;");
 once("action('host-export','Export data','download')","(s.c?.actualId?(q==='all'?'':action('host-export','Xuất CSV vòng này','download')):action('host-export','Export data','download'))");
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

const csvCell=value=>{
   const string=String(value??'');
   const lead=string.normalize('NFKC').replace(/^[\u0000-\u0020\u007f\s\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]+/u,'');
   const safe=/^[=+\-@]/u.test(lead)||/^[\t\r\n]/u.test(string)?"'"+string:string;
   return '"'+safe.replace(/"/g,'""')+'"';
  };
  function exportScore(n){return typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100?n:'';}
  async function exportRound(bridge){
   const q=s.hostRound||'all',model=bridge.model,contest=model.id;
   if(!active()||s.page!=='host'||s.tab!=='teams'||q==='all')return;
   const registration=q==='reg',index=q==='build'?0:/^round-(?:[3-9]|10)$/.test(q)?Number(q.slice(6))-2:-1;
   const round=registration?null:model.rounds[index];
   if(!round&&!registration)return;
   const gradingOn=Boolean(round&&grading.eligible(round));
   const get=scope=>bridge.request(bridge.api+scope);
   const [roster,flow,grades]=await Promise.all([get('/entries'),
    round&&model.roundWorkflow?get('/round-workflow'):null,gradingOn?get('/grading'):null]);
   if(!active()||bridge.model.id!==contest||s.page!=='host'||s.tab!=='teams'||s.hostRound!==q)return;
   if(!Array.isArray(roster?.entries)||model.roundWorkflow&&round&&(!flow?.owner||!Array.isArray(flow.entries))||
    gradingOn&&(!grades?.managed||!Array.isArray(grades.marks)||!Array.isArray(grades.lists)))throw Error('Không tải được kết quả vòng này.');
   const entries=roster.entries.filter(e=>validId.test(e?.id??''));
   const states=new Map(flow?.entries.filter(x=>x.round_id===round.id).map(x=>[x.entry_id,x])||[]);
   const marks=new Map(grades?.marks.filter(x=>x.round_id===round.id).map(x=>[x.entry_id,x])||[]);
   const released=grades?.lists.find(l=>l.round_id===round.id&&l.published&&Array.isArray(l.selected));
   const label=registration?'Đăng ký':round.name;
   const legacySubmission=!!round&&!model.roundWorkflow&&model.rounds.find(x=>x.submission_kind==='link')?.id===round.id;
   const contents=[['Vòng thi','Tên đội','Trạng thái nộp / đăng ký','Trạng thái rà soát','Điểm AI gợi ý (/100)','Điểm BTC xác nhận (/100)','Kết quả đã công bố']];
   for(const e of entries){
    const row=states.get(e.id);
    if(flow&&!row||legacySubmission&&e.status==='registered')continue;
    const m=marks.get(e.id),posted=!!(row?.receipt_id||legacySubmission&&e.submission_receipt);
    const state=posted?(m?.receipt_id===row?.receipt_id?m?.state:null):null;
    const evaluated=state==='running'?'Đang rà':state==='ready'?'Có gợi ý':state==='unreadable'?'Không đọc được PDF':state==='manual'?'Cần xem thủ công':state==='failed'?'Rà thất bại':(!gradingOn&&(row?.status==='reviewed'||legacySubmission&&e.status==='reviewed'))?'Đã rà soát':'';
    const usesScores=!!m?.receipt_id&&m.receipt_id===row?.receipt_id;
    const published=released?(released.selected.includes(e.id)?(round.id===model.rounds.at(-1)?.id?'Được chọn vòng cuối':'Được chọn đi tiếp'):'Không được chọn'):'';
    const submission=registration?'Đã đăng ký':posted?'Đã nộp':row?(round.submission_kind==='link'?'Chưa nộp':'Đã vào vòng'):legacySubmission?'Chưa nộp':'';
    contents.push([label,e.team,submission,evaluated,usesScores?exportScore(m.score):'',usesScores?exportScore(m.official):'',published]);
   }
   const bytes='\uFEFF'+contents.map(line=>line.map(csvCell).join(',')).join('\r\n')+'\r\n';
   const url=URL.createObjectURL(new Blob([bytes],{type:'text/csv;charset=utf-8'}));
   const anchor=document.createElement('a');
   const slug=label.toLowerCase().normalize('NFKD').replace(/đ/g,'d').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55);
   anchor.href=url;anchor.download='ket-qua-vong-'+(registration?'1':index+2)+(slug?'-'+slug:'')+'.csv';
   anchor.hidden=true;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }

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
  if(a==='htab'&&v==='overview'&&s.page==='host'){dialog='';bridge.navigate('host','overview');return true;}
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
  if(a==='host-export'){void exportRound(bridge).catch(error=>toast(error.message||'Không thể xuất CSV.'));return true;}
   if(a==='announcement-new'){toast('Chức năng này chưa được nối trong màn hình này.');return true;}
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
  const graded=grading.eligible(v47RealRounds.current())&&grading.teams();
  const rows=graded||db.rows.filter(r=>entered(r,q)),people=rows.reduce((n,r)=>n+(r.people||memberCount(r)),0);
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

 function frame(q,segment,phase){
  const unframed=()=>card(phase,'round-panel stack');
  if(q==='all')return unframed();
  const model=db.bridge?.model,registration=q==='reg';
  const index=q==='build'?0:/^round-(?:[3-9]|10)$/.test(q)?Number(q.slice(6))-2:-1;
  const round=registration?null:model?.rounds?.[index];
  if(!model||(!registration&&!round))return unframed();
  const safeDate=t=>Number.isSafeInteger(Number(t))&&Number(t)>0?Number(t):null;
  const opening=safeDate(registration?(model.raw?.registration_open||creatorDateMoment(model.contest?.details?.createAppStart,model.contest?.details?.createAppStartTime)):round.starts_at);
  const closing=safeDate(registration?model.raw?.registration_close:round.ends_at);
  const name=registration?'Registration':round.name;
  const now=Date.now();
  const state=opening&&opening>now?'Upcoming':closing&&closing<=now?'Completed':'In progress';
  const fmt=t=>t?new Intl.DateTimeFormat(document.documentElement.lang==='vi'?'vi-VN':'en-GB',{
   timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false
  }).format(t):'–';
  const ordinal=registration?1:index+2;
  const legacyActions=(registration||!model.roundWorkflow)&&phase.startsWith(segment)?phase.slice(segment.length):'';
  const finalRound=!registration&&index===model.rounds.length-1;
  const statusCopy=finalRound&&model.results?.published===true?'Competition results are published.':'No round-specific results action on this screen.';
  const guidance=registration?'<p class="small muted">Applications are collected during the registration window.</p>'
   :'<p class="small muted">'+(round.submission_kind==='link'?'Submissions follow the schedule for this round.':'This round does not collect a submission.')+'</p>'+
    (round.description?'<details><summary>Round info</summary><p class="host-round-guide" data-no-i18n>'+esc(round.description)+'</p></details>':'');
  const item=(n,label,body)=>card('<h3><span>'+n+'</span> '+label+'</h3>'+body,'round-box');
  return '<section class="card stack v47-host-round-frame" style="padding:16px;border:1px solid var(--roster-border);border-radius:12px;background:var(--roster-panel);min-width:0">'+
   '<div class="titleline host-workflow-title"><div class="row"><h3>Round '+ordinal+' · <span data-no-i18n>'+esc(name)+'</span></h3>'+
   '<small class="muted">'+esc(fmt(opening)+' – '+fmt(closing))+'</small>'+badge(state,state==='In progress'?'good':state==='Upcoming'?'warn':'')+'</div></div>'+
   segment+'<div class="stage-grid workflow">'+
   (grading.eligible(round)?grading.stages(round,guidance,item):item(1,'Rules &amp; submissions',guidance)+
   item(2,'Advance','<p class="small muted">Review the roster below to see which teams can advance.</p>')+
   item(3,'Publish results',legacyActions||'<p class="small muted">'+statusCopy+'</p>'))+'</div></section>';
 }
 return {active,click,submit,modal,metrics,results,workflow,frame};
})();
const v47EventBridge = (() => {`);
 return source;
}
