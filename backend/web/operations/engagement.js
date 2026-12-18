(() => {
 const parseId=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
 const toLocal=t=>new Date(t+7*3600000).toISOString().slice(0,16);
 const valid=n=>parseId.test(n?.id??'');
 const inbox='/api/notifications';
 const labels={public:'Công khai',participants:'Tất cả đội đã đăng ký',team:'Chỉ đội đã chọn'};
 const bellIcon='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-11 12a2 2 0 0 0 4 0"/></svg>';
 const listPath=id=>'/api/competitions/'+id+'/announcements';
 async function http(path,body){
  const opts={credentials:'same-origin',cache:'no-store'};
  if(body!==undefined)Object.assign(opts,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const r=await fetch(path,opts);
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data)throw Error(data?.error??'Không tải được thông báo.');
  return data;
 }
 let member=null,bellSequence=0,activeEvent=null,bellData={notifications:[],unread:0},bellLoading=false;
 let bellNode=null,bellHome=null;
 function bellSlot(){
  if(!bellNode){
   bellNode=document.getElementById('hh-engagement-bell');
   bellHome=bellNode?.parentElement;
  }
  return bellNode;
 }
 function mountBell(){
  const slot=bellSlot();if(!slot)return null;
  const toolbar=document.body.dataset.screen==='event'?document.querySelector('.live-event-toolbar > .row'):null;
  const destination=toolbar??bellHome;
  if(destination&&slot.parentElement!==destination)destination.append(slot);
  return slot;
 }
 const eventSlot=()=>document.querySelector('[data-hh-event-notices]');
 const errorMessage=e=>e?.message??'Không thực hiện được thao tác.';
 function makeBell(slot){
  if(slot.querySelector('.hh-bell'))return;
  slot.innerHTML='<details class="nb-wrap hh-bell"><summary class="head-icon public-head-icon nb-trigger" aria-label="Thông báo">'+bellIcon+'<span class="nb-count hh-bell-count" hidden></span></summary><div class="nb-popover hh-bell-panel" aria-label="Thông báo"><div class="nb-top"><h3>Thông báo</h3><button type="button" class="btn ghost hh-read-all" hidden>Đọc tất cả</button></div><div class="hh-bell-list"></div><p class="hh-notice-error" role="status"></p></div></details>';
  const details=slot.firstElementChild;
  details.addEventListener('toggle',()=>{if(details.open)void refreshBell();});
  details.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&details.open){details.open=false;details.querySelector('summary')?.focus();e.preventDefault();}
  });
  slot.querySelector('.hh-read-all').addEventListener('click',async e=>{
   const button=e.currentTarget;button.disabled=true;
   try{await http(inbox+'/read-all',{});await refreshBell();if(activeEvent)void refreshEvent(activeEvent);}
   catch(error){slot.querySelector('.hh-notice-error').textContent=errorMessage(error);}
   finally{button.disabled=false;}
  });
 }
 function paintBell(slot){
  const data=bellData;
  const count=slot.querySelector('.hh-bell-count'),summary=slot.querySelector('summary'),list=slot.querySelector('.hh-bell-list'),all=slot.querySelector('.hh-read-all');
  count.hidden=!data.unread;count.textContent=data.unread>99?'99+':String(data.unread);
  summary.setAttribute('aria-label',data.unread?'Thông báo, '+data.unread+' chưa đọc':'Thông báo');
  all.hidden=!data.unread;
  list.innerHTML=data.notifications.filter(n=>valid(n)&&parseId.test(n.competition_id??'')).map(n=>'<article class="hh-bell-item'+(n.unread?' is-unread':'')+'"><a class="hh-bell-event" href="/competitions/'+n.competition_id+'#ev-updates"><b>'+esc(n.title)+'</b><span>'+esc(n.competition_title)+'</span><small>'+esc(date(n.publish_at))+'</small></a>'+(n.unread?'<button type="button" class="btn ghost" data-inbox-read="'+n.id+'">Đã đọc</button>':'')+'</article>').join('')||'<p class="muted small">'+(bellLoading?'Đang tải…':'Chưa có thông báo.')+'</p>';
  list.querySelectorAll('[data-inbox-read]').forEach(button=>button.addEventListener('click',async ()=>{
   button.disabled=true;
   try{await http(inbox+'/'+button.dataset.inboxRead+'/read',{});await refreshBell();if(activeEvent)void refreshEvent(activeEvent);}
   catch(error){slot.querySelector('.hh-notice-error').textContent=errorMessage(error);}
   finally{button.disabled=false;}
  }));
 }
 async function refreshBell(){
  const slot=bellSlot();if(!slot||!member)return;
  makeBell(slot);const sequence=++bellSequence;
  bellLoading=true;paintBell(slot);
  try{
   const data=await http(inbox);
   if(sequence!==bellSequence)return;
   bellData={notifications:Array.isArray(data.notifications)?data.notifications:[],unread:Number(data.unread)||0};
   slot.querySelector('.hh-notice-error').textContent='';
  }catch(e){
   if(sequence===bellSequence)slot.querySelector('.hh-notice-error').textContent=errorMessage(e);
  }finally{
   if(sequence===bellSequence&&member){bellLoading=false;paintBell(slot);}
  }
 }
 function renderComposer(model,editing=null){
  const slot=model.slot,host=slot.querySelector('[data-composer]');
  if(!host||!model.manage)return;
  const locked=!!editing&&Date.now()>=editing.publish_at;
  const audience=editing?.audience??'public';
  const options=Object.entries(labels).map(([k,label])=>'<option value="'+k+'" '+(k===audience?'selected':'')+'>'+label+'</option>').join('');
  const teams=model.roster.filter(valid).map(e=>'<option value="'+e.id+'" '+(editing?.target_entry_id===e.id?'selected':'')+'>'+esc(e.team)+'</option>').join('');
  host.hidden=false;
  host.innerHTML='<form class="card stack hh-notice-compose"><h3>'+(editing?'Chỉnh sửa thông báo':'Đăng thông báo mới')+'</h3>'
   +'<label>Tiêu đề<input name="title" maxlength="120" required value="'+esc(editing?.title)+'"></label>'
   +'<label>Nội dung<textarea name="message" maxlength="4000" rows="4" required>'+esc(editing?.message)+'</textarea></label>'
   +'<label>Đối tượng<select name="audience" '+(locked?'disabled':'')+'>'+options+'</select></label>'
   +'<label data-target-label '+(audience==='team'?'':'hidden')+'>Đội<select name="targetEntryId" '+(locked?'disabled':'')+'><option value="">Chọn đội</option>'+teams+'</select></label>'
   +'<label>Thời điểm đăng (giờ Việt Nam)<input type="datetime-local" name="publishAt" value="'+(editing&&!locked?esc(toLocal(editing.publish_at)):'')+'" '+(locked?'disabled':'')+'></label>'
   +(locked?'<p class="muted small">Không thể đổi đối tượng và thời điểm sau khi đã đăng.</p>':'<p class="muted small">Để trống để đăng ngay. Chỉ gửi trong ứng dụng, không gửi email.</p>')
   +'<label class="hh-check"><input type="checkbox" name="pinned" '+(editing?.pinned?'checked':'')+'> Ghim thông báo</label><div class="row"><button class="btn primary" type="submit">'+(editing?'Lưu thay đổi':'Đăng thông báo')+'</button><button class="btn ghost hh-cancel-notice" type="button">Hủy</button></div><p class="hh-notice-error" role="status"></p></form>';
  const form=host.firstElementChild,a=form.elements.audience,target=form.elements.targetEntryId;
  a.addEventListener('change',()=>{form.querySelector('[data-target-label]').hidden=a.value!=='team';target.required=a.value==='team';});
  target.required=audience==='team'&&!locked;
  form.querySelector('.hh-cancel-notice').addEventListener('click',()=>{host.hidden=true;host.innerHTML='';slot.querySelector('[data-compose-notice]')?.focus();});
  form.addEventListener('submit',async e=>{
   e.preventDefault();
   const data=new FormData(form),message=form.querySelector('.hh-notice-error'),button=form.querySelector('[type=submit]');
   const payload={title:data.get('title'),message:data.get('message'),pinned:form.elements.pinned.checked};
   if(!locked){
    payload.audience=data.get('audience');
    if(payload.audience==='team')payload.targetEntryId=data.get('targetEntryId');
    const scheduled=data.get('publishAt');
    if(scheduled){payload.publishAt=Date.parse(scheduled+'+07:00');if(!Number.isFinite(payload.publishAt)){message.textContent='Thời điểm không hợp lệ.';return;}}
    else if(editing)payload.publishAt=Date.now();
   }
   button.disabled=true;message.textContent='';
   try{
    await http(listPath(model.eventId)+(editing?'/'+editing.id:''),payload);
    await refreshEvent(model,{success:editing?'Đã lưu thông báo.':'Đã tạo thông báo.'});
   }catch(e){message.textContent=errorMessage(e);}
   finally{button.disabled=false;}
  });
  form.elements.title.focus();
 }
 function paintEvent(model,notice,status=''){
  const {slot,items,manage,unreadOnly}=model;
  const displayed=items.filter(n=>valid(n)&&(!unreadOnly||n.unread));
  const unread=items.filter(n=>n.unread).length;
  slot.innerHTML='<section class="pool-notices stack" aria-labelledby="hh-event-notices-title"><div class="titleline"><div><h2 id="hh-event-notices-title">Thông báo</h2><p class="muted small">Cập nhật từ ban tổ chức.</p></div>'
   +(manage?'<button type="button" class="btn primary" data-compose-notice>＋ Đăng thông báo</button>':'')+'</div>'
   +(member&&!manage?'<div class="pool-pills"><button class="btn ghost" type="button" data-notice-filter="all" aria-pressed="'+!unreadOnly+'">Tất cả</button><button class="btn ghost" type="button" data-notice-filter="unread" aria-pressed="'+unreadOnly+'">Chưa đọc · '+unread+'</button></div>':'')
   +'<div data-composer hidden></div><p class="hh-notice-error" role="status">'+esc(notice??'')+'</p><p class="muted hh-notice-status" role="status">'+esc(status)+'</p>'
   +(displayed.length?displayed.map(n=>'<article class="card stack notice-event-record" id="announcement-'+n.id+'"><div class="notice-card-head"><b>'+esc(n.title)+(n.pinned?' <span class="badge">Đã ghim</span>':'')+'</b><span class="muted small">'+esc(date(n.publish_at))+'</span></div>'
    +(manage?'<p class="small muted">'+esc(labels[n.audience]??'')+(n.target_team?' · '+esc(n.target_team):'')+(n.publish_at>Date.now()?' · Đã hẹn giờ':'')+'</p>':'')
    +'<p class="notice-card-copy">'+esc(n.message)+'</p><div class="row">'
    +(manage?'<button type="button" class="btn ghost" data-edit-notice="'+n.id+'">Chỉnh sửa</button><button type="button" class="btn ghost" data-delete-notice="'+n.id+'">Xóa</button>':n.unread?'<button type="button" class="btn ghost" data-event-read="'+n.id+'">Đánh dấu đã đọc</button>':'')+'</div></article>').join(''):'<p class="pool-empty muted">'+(unreadOnly?'Không có thông báo chưa đọc.':'Chưa có thông báo.')+'</p>')+'</section>';
  slot.querySelector('[data-compose-notice]')?.addEventListener('click',()=>renderComposer(model));
  slot.querySelectorAll('[data-notice-filter]').forEach(b=>b.addEventListener('click',()=>{model.unreadOnly=b.dataset.noticeFilter==='unread';paintEvent(model);slot.querySelector('[data-notice-filter="'+b.dataset.noticeFilter+'"]')?.focus();}));
  slot.querySelectorAll('[data-edit-notice]').forEach(b=>b.addEventListener('click',()=>renderComposer(model,items.find(n=>n.id===b.dataset.editNotice))));
  slot.querySelectorAll('[data-delete-notice]').forEach(b=>b.addEventListener('click',async ()=>{
   if(!confirm('Xóa thông báo này khỏi cuộc thi?'))return;
   b.disabled=true;try{await http(listPath(model.eventId)+'/'+b.dataset.deleteNotice+'/delete',{});await refreshEvent(model,{success:'Đã xóa thông báo.'});}
   catch(e){slot.querySelector('.hh-notice-error').textContent=errorMessage(e);}finally{b.disabled=false;}
  }));
  slot.querySelectorAll('[data-event-read]').forEach(b=>b.addEventListener('click',async ()=>{
   b.disabled=true;try{await http(inbox+'/'+b.dataset.eventRead+'/read',{});await refreshEvent(model);void refreshBell();}
   catch(e){slot.querySelector('.hh-notice-error').textContent=errorMessage(e);}finally{b.disabled=false;}
  }));
 }
 async function refreshEvent(model,{success=''}={}){
  if(!model?.slot?.isConnected)return;
  try{
   const data=await http(listPath(model.eventId));
   if(!model.slot.isConnected||activeEvent!==model)return;
   model.manage=!!data.canManage;
   model.items=Array.isArray(data.announcements)?data.announcements:[];
   paintEvent(model,'',success);
  }catch(e){
   if(model.slot.isConnected&&activeEvent===model)paintEvent(model,errorMessage(e));
  }
 }
 const mounted=({handle,eventId,roster=[]}={})=>{
  const slot=mountBell(),changed=member!==(handle||null);
  member=handle||null;
  if(changed){bellSequence++;bellData={notifications:[],unread:0};bellLoading=false;if(slot)slot.innerHTML='';}
  if(slot){
   slot.hidden=!member;
   if(member){makeBell(slot);if(changed)void refreshBell();}
  }
  const event=eventSlot();
  activeEvent=event&&parseId.test(eventId??'')?{slot:event,eventId,roster:Array.isArray(roster)?roster:[],manage:false,items:[],unreadOnly:false}:null;
  if(activeEvent)void refreshEvent(activeEvent);
 };
 document.addEventListener('visibilitychange',()=>{if(member&&!document.hidden)void refreshBell();});
 window.hustlyEngagement=Object.freeze({mounted,eventMarkup:'<div data-hh-event-notices><p class="muted small">Đang tải thông báo…</p></div>'});
})();
