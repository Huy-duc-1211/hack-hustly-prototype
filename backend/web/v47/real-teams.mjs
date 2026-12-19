// Binder for real, consented teammates in the original Team Members step.
export default function addV47RealTeams(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 real teams hook changed: '+a.slice(0,75));source=source.replace(a,()=>b);};
 // A team can register without a cover. The hidden picker and preview still work.
 const coverLabel='Team cover picture <span class="apply-required">*</span>';
 if(source.split(coverLabel).length!==3)throw Error('v47 cover labels changed.');
 source=source.replaceAll(coverLabel,'Team cover picture <small class="muted">Optional</small>');
 once("const coverName=teamCoverPreview?.name||s.applyDraft?.coverName;if(!coverName)return toast('Choose a team cover picture.');",
  "const coverName=teamCoverPreview?.name||s.applyDraft?.coverName||'';");
 once("!d?.name||!d.slogan||!d.coverName||!teamSizeInRange(size)","!d?.name||!d.slogan||!teamSizeInRange(size)");
 const from=source.indexOf('  // v47 exposes unnamed slots,'),to=source.indexOf('   .then(r=>({written:true,receipt:r.receipt}));',from);
 if(from<0||to<0)throw Error('Registration bridge not found.');
 source=source.slice(0,from)+
 `  const inviteIds=v47RealTeams.inviteIds();
  if(inviteIds.length!==n-1)throw Error('Thành viên cần chấp nhận lời mời trước khi đăng ký.');
  return post(api(bridge,'/entries'),{team:name,slogan,note:text(team.answer,1000),inviteIds,answers})
`+source.slice(to);
 once('const applicantTeamSize=()=>s.applyDraft?.size??Math.min(s.c.max,s.c.min===1?1:s.team.size);',
  'const applicantTeamSize=()=>s.c?.actualId?v47RealTeams.inviteIds().length+1:(s.applyDraft?.size??Math.min(s.c.max,s.c.min===1?1:s.team.size));');
 once('const members=!preview?Array.from',
  'const members=!preview&&c.actualId?v47RealTeams.outgoing():!preview?Array.from');
 once("'Edit Event Page'):c.actualId&&v47ResultTools.hasParticipantPanel()?btn('etab:results','View results'):'')+'</div>';",
  "'Edit Event Page'):c.actualId&&v47ResultTools.hasParticipantPanel()?btn('etab:results','View results'):'')+'</div>'+(c.actualId?v47RealTeams.incoming():'');");
 once(" const entries=detail.entry&&validId.test(detail.entry.id??'')?detail.entry:null;",
  " const entries=detail.entry&&validId.test(detail.entry.id??'')?detail.entry:null;\n const entryRole=detail.entry_role==='member'?'member':entries?'leader':null;");
 once("return {id,raw,owner:detail.owner===true,entry:entries,rounds,","return {id,raw,owner:detail.owner===true,entry:entries,entryRole,rounds,");
 once(" if(v47ResultTools.click(bridge,action,value))return true;",
  " if(v47RealTeams.click(bridge,action,value))return true;\n if(v47ResultTools.click(bridge,action,value))return true;");
 once("bridge.decorate=()=>{if(model){v47ResultTools.observe(bridge);",
  "bridge.decorate=()=>{if(model){v47RealTeams.observe(bridge);if(model.entryRole!=='member')v47ResultTools.observe(bridge);");
 once("if(model.owner||model.entry?.status!=='advanced'||state.page", "if(model.owner||model.entryRole==='member'||model.entry?.status!=='advanced'||state.page");
 once("if(!chosen(bridge))return;\n  // This sentence", "if(!chosen(bridge))return;\n  if(bridge.model.entryRole==='member')document.querySelectorAll('[data-a^=\"phase-submit-open\"], [data-a=\"submit-open\"]').forEach(b=>b.remove());\n  // This sentence");
 once("const v47EventBridge = (() => {",String.raw`const v47RealTeams=(()=>{
 const token=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
 const db={bridge:null,rows:[],available:false,status:'idle',busy:false,open:false,seq:0,error:''};
 const route='/team-invites';
 const outgoingRows=()=>db.rows.filter(i=>i.direction==='outgoing'&&i.status!=='declined');
 const inviteIds=()=>outgoingRows().filter(i=>i.status==='accepted').map(i=>i.id);
 const incomingRows=()=>db.rows.filter(i=>i.direction==='incoming'&&i.status!=='declined');
 function progress(r){
  if(r.status==='accepted')return 'Đã chấp nhận';
  return 'Chờ xác nhận';
 }
 async function load(bridge){
  db.bridge=bridge;db.status='load';db.error='';const seq=++db.seq;
  try{
   const fresh=await bridge.request(bridge.api+route);if(seq!==db.seq)return;
   if(fresh.viewer!==v47AccountHandle||!Array.isArray(fresh.invites))throw Error('Không tải được lời mời.');
   db.rows=fresh.invites.filter(x=>token.test(x?.id??'')&&typeof x.handle==='string');
   db.available=fresh.open===true;db.status='ready';
   const focus=params.get('v47-team-invite');
   if(focus&&token.test(focus)&&db.rows.some(i=>i.id===focus&&i.direction==='incoming')){
    const next=new URL(location.href);next.searchParams.delete('v47-team-invite');history.replaceState(null,'',next);
    bridge.session.page='event';bridge.session.tab='overview';
    queueMicrotask(()=>document.getElementById('v47-incoming-team')?.scrollIntoView({block:'center'}));
   }
  }catch(e){if(seq!==db.seq)return;db.status='error';db.rows=[];db.error=e.message||'Không tải được lời mời.';}
  // Finish loading invitations for the next step without resetting the team form.
  if(bridge.session.tab==='apply'&&document.getElementById('apply-team'))return;
  bridge.render();
 }
 function observe(bridge){
  if(bridge.model.owner||bridge.model.entry)return;
  if(db.status==='idle')void load(bridge);
 }
 function outgoing(){
  if(db.status==='load'||db.status==='idle')return '<p class="muted" role="status">Đang tải lời mời…</p>';
  return outgoingRows().map(r=>card('<div class="apply-member-person"><span class="apply-member-avatar">@</span><div><b data-no-i18n>'+esc(r.handle)+'</b><p class="small muted">'+progress(r)+'</p></div>'+btn('v47-team-cancel:'+r.id,'Remove','',db.busy)+'</div>','apply-member-card')).join('')+
   (db.open&&db.available?'<div class="apply-member-card stack"><label for="v47-invite-handle">Tên đăng nhập của thành viên</label><div class="row"><input id="v47-invite-handle" maxlength="32" autocomplete="off" pattern="[a-z0-9][a-z0-9_-]{2,31}">'+btn('v47-team-send','Gửi lời mời','',db.busy)+'</div><p class="small muted">Thành viên đăng nhập và mở cuộc thi này để chấp nhận.</p></div>':'')+
   (db.error?'<p class="muted" role="alert">'+esc(db.error)+'</p>':'')+
   (outgoingRows().length||db.error?btn('v47-team-reload','Tải lại lời mời','',db.busy):'');
 }
 function incoming(){
  if(!db.bridge?.model||db.bridge.model.entry||!incomingRows().length)return '';
  return card('<h3 id="v47-incoming-team">Lời mời vào đội</h3>' +incomingRows().map(r=>'<div class="row"><b data-no-i18n>'+esc(r.handle)+'</b><span class="muted">'+progress(r)+'</span>'+
   (r.status==='pending'&&db.available?btn('v47-team-accept:'+r.id,'Chấp nhận','primary',db.busy):'')+btn('v47-team-decline:'+r.id,'Từ chối','',db.busy)+'</div>').join('')+btn('v47-team-reload','Tải lại lời mời','',db.busy),'stack');
 }
 async function write(bridge,tail,body){
  if(db.busy)return;db.busy=true;bridge.render();
  try{
   await bridge.request(bridge.api+route+tail,{body});
   db.open=false;
   await load(bridge);toast('Đã cập nhật lời mời.');
  }catch(e){toast(e.message||'Không cập nhật được lời mời.');}
  finally{db.busy=false;bridge.render();}
 }
 function click(bridge,a,v){
  if(bridge.model.owner)return false;
  if(bridge.model.entryRole==='member'&&['submit-open','phase-submit-open'].includes(a)){
   toast('Chỉ trưởng đội được nộp bài.');return true;
  }
  if(a==='v47-team-reload'){if(!db.busy)void load(bridge);return true;}
  if(bridge.model.entry)return false;
  if(a==='apply-add-member'&&s.tab==='members'){
   if(db.available&&outgoingRows().length<s.c.max-1){db.open=true;bridge.render();$('#v47-invite-handle')?.focus();}
   else toast('Đội đã đủ thành viên đang chờ hoặc cuộc thi đã đóng đăng ký.');
   return true;
  }
  if(a==='v47-team-send'&&s.tab==='members'&&db.open){
   const handle=$('#v47-invite-handle')?.value.trim().toLowerCase();
   if(!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(handle||'')){toast('Nhập đúng tên đăng nhập của thành viên.');return true;}
   void write(bridge,'',{handle});return true;
  }
  const method=a.slice('v47-team-'.length);
  if(a.startsWith('v47-team-')&&['cancel','accept','decline'].includes(method)){
   const own=(method==='cancel'?outgoingRows():incomingRows()).find(x=>x.id===v);
   if(own)void write(bridge,'/'+own.id+'/'+method,{});
   return true;
  }
  return false;
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target?.id==='v47-invite-handle'){e.preventDefault();document.querySelector('[data-a="v47-team-send"]')?.click();}
 });
 return {inviteIds,incoming,outgoing,observe,click};
})();
const v47EventBridge = (() => {`);
 return source;
}
