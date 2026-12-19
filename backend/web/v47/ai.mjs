// Inserted into the existing v47 closure, after its checksum has been verified.
export default function addContestAI(source){
 function once(from,to){
  if(source.split(from).length!==2)throw Error('Unexpected v47 AI integration point: '+from.slice(0,55));
  source=source.replace(from,()=>to);
 }
 once("function createAction(a,v,b){","const contestAI=("+install.toString()+")();\nfunction createAction(a,v,b){");
 once(" assist();modal();nbRefresh();"," if(!contestAI.keepOpen())assist();modal();nbRefresh();");
 once("v47EventBridge?.decorate();","v47EventBridge?.decorate();contestAI.decorate();");
 once("  v47PublishedDrafts.delete(key);","  const sourceSaved=await contestAI.published(id,value);\n  v47PublishedDrafts.delete(key);");
 once("+'/competitions/'+id);\n }catch(error){toast", "+'/competitions/'+id+(sourceSaved?'':'?rules-retry=1'));\n }catch(error){toast");
 once('Paste announcement text to fill matching fields.','AI đọc thể lệ từ tài liệu hoặc văn bản.');
 once('Paste an announcement to fill matching fields. File and link extraction are not connected in this demo.','AI điền các mục còn trống. Kiểm tra thông tin trước khi đăng.');
 once('Drag &amp; drop posters or PDFs, or browse','Chọn tài liệu thể lệ');
 once('Images (PNG/JPG) and PDFs · up to 6 images + 3 PDFs','PDF có lớp chữ, DOCX, TXT hoặc MD · tối đa 10 MB/tệp');
 once('accept="image/png,image/jpeg,.pdf" multiple','accept=".pdf,.docx,.txt,.md" multiple');
 const from=source.indexOf("+createText('createImportURL'");
 const to=source.indexOf("+createText('createImportText'",from);
 if(from<0||to<0)throw Error('Missing creator import fields');
 source=source.slice(0,from)+source.slice(to);
 once('Review any filled fields before continuing. Existing values are kept.</p>',
 'Tài liệu chỉ được dùng để trả lời thí sinh sau khi bạn đăng cuộc thi.</p><label><input type="checkbox" id="ai-use-source" checked> Dùng thể lệ này làm nguồn trả lời công khai</label><small id="ai-import-state" role="status"></small>');
 const begin=source.indexOf(" if(a==='create-import-go'){");
 const end=source.indexOf('\n render();',begin);
 if(begin<0||end<0)throw Error('Missing creator import action');
 return source.slice(0,begin)+" if(a==='create-import-go'){void contestAI.importDraft(b);return true;}"+source.slice(end);
}

function install(){
 const panel=()=>document.getElementById('assistant');
 const field=id=>document.getElementById('ai-'+id);
 const button=(action,label,key='',style='')=>'<button type="button" data-ai="'+action+'" data-key="'+esc(key)+'" class="btn '+style+'">'+label+'</button>';
 const para=(str,cls='')=>'<p data-no-i18n class="'+cls+'" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(str||'')+'</p>';
 const small=v=>para(v,'small muted');
 const section=body=>'<section class="card stack">'+body+'</section>';
 const api=async(path,body)=>{
  const res=await v47AccountFetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data)throw Error(data?.error||'Không kết nối được máy chủ. Hãy thử lại.');
  return data;
 };
 const call=(action,b)=>api(v47EventBridge.api+'/ai/'+action,b);
 const fileBox='<input type="file" id="ai-file" accept=".txt,.md,.pdf,.docx" aria-label="Chọn tệp"><small class="muted">PDF có chữ, DOCX, TXT hoặc MD · tối đa 10 MB</small>';
async function readFile(f){
 if(!f||f.size>10*1024*1024)throw Error('Chọn một tệp dưới 10 MB.');
 let text='',pages=0,partial=false;
 if(/\.pdf$/i.test(f.name)){
   const pdf=await import('/v47/pdfjs/pdf.min.mjs');
   pdf.GlobalWorkerOptions.workerSrc=new URL('/v47/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
   const doc=await pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;
   try{
    pages=doc.numPages;if(pages>80)throw Error('Tệp quá dài, giới hạn 80 trang.');
    for(let i=1;i<=pages;i++){
     const p=await doc.getPage(i),data=await p.getTextContent();
     const page=data.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();if(!page)partial=true;
     text+=page+'\n';
    }
   }finally{await doc.destroy()}
 }else if(/\.docx$/i.test(f.name)){
    const b=new DataView(await f.arrayBuffer()),u=new Uint8Array(b.buffer),int=i=>b.getUint32(i,true),sh=i=>b.getUint16(i,true);
    let at=u.length-22;
    while(at>=0&&int(at)!==0x06054b50)at--;
    if(at<0)throw Error('DOCX không hợp lệ.');
    let offset=int(at+16);
    for(let i=0;i<sh(at+10);i++){
     const name=new TextDecoder().decode(u.slice(offset+46,offset+46+sh(offset+28)));
     if(name==='word/document.xml'){
      const local=int(offset+42),start=local+30+sh(local+26)+sh(local+28),size=int(offset+20);
      if(int(offset+24)>12000000)throw Error('Tài liệu quá dài.');
      let stream=new Blob([u.slice(start,start+size)]).stream();
      if(sh(offset+10)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
      const reader=stream.getReader(),decoder=new TextDecoder();let xml='';
      for(;;){const a=await reader.read();if(a.done)break;xml+=decoder.decode(a.value,{stream:true});if(xml.length>12000000){reader.cancel();throw Error('Tài liệu quá dài.')}}
      const dom=new DOMParser().parseFromString(xml+decoder.decode(),'application/xml');
      text=[...dom.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n');
      break;
     }
     offset+=46+sh(offset+28)+sh(offset+30)+sh(offset+32);
    }
 }else if(/\.(txt|md)$/i.test(f.name))text=await f.text();
 else throw Error('Chọn PDF, DOCX, TXT hoặc MD.');
 if(!text.trim())throw Error('Không đọc được chữ. Hãy dùng tài liệu có lớp chữ hoặc dán văn bản.');
 if(text.length>110000)throw Error('Văn bản dài hơn 110.000 ký tự. Hãy tách phần cần đọc.');
 return {text:text.trim(),pages,partial,name:f.name};
}

 async function importDraft(b){
  const status=field('import-state');
  if(!status||b.disabled)return;
  const files=Array.from($('#createImportFiles').files), share=field('use-source').checked;
  const parts=[$('#createImportText').value.trim()];
  b.disabled=true;status.textContent='Đang đọc thể lệ…';
  try{
   if(files.length>3)throw Error('Chọn tối đa 3 tài liệu mỗi lần.');
   for(const f of files){
    const page=await readFile(f);
    if(page.partial)throw Error('Có trang không đọc được. Vui lòng dán phần chữ đầy đủ trước khi nhập.');
    parts.push(page.text);
   }
   const text=parts.filter(Boolean).join('\n');
   if(!text||text.length>110000)throw Error('Chọn tệp hoặc nhập tối đa 110.000 ký tự.');
   const parsed=await api('/api/ai/extract',{text});
   if(!status.isConnected)return;
   createEditBase();
   const draft=s.draft||emptyCompetitionDraft();
   const v=createApplyPastedText(draft,text).values,d=v.details;
   for(const k of ['title','org','desc'])if(!v[k]&&parsed[k])v[k]=parsed[k].slice(0,k==='desc'?4000:160);
   if(!d.createLocation&&parsed.location)d.createLocation=parsed.location.slice(0,160);
   if(parsed.sizes&&!d.createTeamSizeEdited&&v.min===1&&v.max===1){
    [v.min,v.max]=parsed.sizes;d.createTeamSizeEdited=true;
   }
   const date=(target,key,at)=>{
    if(!at||target[key])return;
    target[key]=at.date;if(at.time)target[key+'Time']=at.time;
   };
   date(d,'createAppStart',parsed.start);date(d,'createAppEnd',parsed.deadline);
   date(d,'createDateStart',parsed.start);date(d,'createDateEnd',parsed.rounds.at(-1)?.end);
   if(parsed.rounds.length&&!v.rounds.some((r,i)=>r.name||r.desc||r['cRoundStart'+i]||r['cRoundEnd'+i])){
    v.rounds=parsed.rounds.slice(0,8).map((r,i)=>{
     const x={name:r.name,desc:r.desc.slice(0,600)};
     date(x,'cRoundStart'+i,r.start);date(x,'cRoundEnd'+i,r.end);return x;
    });
   }
   v.aiRules={source:share?text:'',parsed};
   s.draft=v;s.createImportText='';s.createImportURL='';dialog='';render();
   toast('Đã điền các mục tìm thấy. BTC kiểm tra trước khi đăng.');
  }catch(e){status.textContent=e.message}
  finally{b.disabled=false}
 }
 async function published(id,v){
  if(!v.aiRules?.source)return true;
  try{await api('/api/competitions/'+id+'/ai/rules',{source:v.aiRules.source});return true}
  catch{return false}
 }
 let comparison;
 function warn(){
  const host=s.page==='host'&&s.tab==='info'&&$('#host-info-form');
  if(!host&&s.page!=='create')return;
  const v=host?hostInfoDraft():s.draft,p=host?comparison:v?.aiRules?.parsed;
  if(!p){field('warnings')?.remove();return}
  const anchor=host?host.firstElementChild:$('#create-basic .upload-slot')||$('#content .creator-review')||$('#content .card');
  if(!anchor)return;
  const lines=[...p.issues],d=v.details||{};
  if(p.sizes&&(v.min!==p.sizes[0]||v.max!==p.sizes[1]))lines.push('Đội theo thể lệ có '+p.sizes.join('–')+' người. Bạn chọn '+v.min+'–'+v.max+'.');
  if(p.title&&p.title!==v.title)lines.push('Tên theo thể lệ là '+p.title+'.');
  if(p.org&&p.org!==v.org)lines.push('Đơn vị theo thể lệ là '+p.org+'.');
  const compare=(target,key,x,label)=>{
   if(x&&(x.date!==target[key]||(x.time&&x.time!==target[key+'Time'])))lines.push(label+' trong tài liệu là '+x.date.split('-').reverse().join('/')+' '+x.time+'.');
  };
  compare(d,'createAppStart',p.start,'Ngày mở đăng ký');compare(d,'createAppEnd',p.deadline,'Hạn đăng ký');
  for(const [i,r] of p.rounds.entries()){
   const row=v.rounds[i];
   if(!row||row.name!==r.name)lines.push('Vòng '+(i+1)+' trong thể lệ là '+r.name+'.');
   if(row){compare(row,'cRoundStart'+i,r.start,'Ngày mở '+r.name);compare(row,'cRoundEnd'+i,r.end,'Hạn '+r.name)}
  }
  if(!field('warnings'))anchor.insertAdjacentHTML('afterend','<div id="ai-warnings" aria-live="polite" data-no-i18n></div>');
  const out=field('warnings');
  out.innerHTML=lines.length?'<div class="note warn"><b>Khác thể lệ</b>'+para(lines.join('\n'))+small('Bạn vẫn có thể giữ cấu hình đã chọn.')+'</div>':small('Đã đối chiếu các trường đọc được. Hãy kiểm tra lại trước khi đăng.');
 }

 let mode='',view='',scope='',kind='cv',version='',items=[],files=[],ticket=0,origin;
 let impact=null,impactRequest=0,unread=null;
 function badge(updates){
  unread=updates.filter(x=>!x.acknowledged_at).length;
  const b=document.querySelector('[data-ai="ask"]');
  if(b)b.textContent='Hỏi về cuộc thi'+(unread?' · '+unread+' cập nhật':'');
 }
 const model=()=>v47EventBridge?.model;
 const name=id=>model().rounds.find(x=>x.id===id)?.name||(id?'Vòng đã thay đổi':'Toàn cuộc thi');
 const keepOpen=()=>!!mode&&view===s.page+'-'+s.tab&&!panel().hidden;
 function close(){
  mode='';ticket++;panel().hidden=true;panel().replaceChildren();
  if(origin?.isConnected)origin.focus();
 }
 function decorate(){
  if(s.page==='create'){warn();return}
  const m=model();
  if(!m||!m.handle||!['host','event'].includes(s.page))return;
  if(m.owner&&s.page==='host'&&s.tab==='info'&&$('#host-info-form')){
   if(comparison===undefined){
    comparison=null;
    call('rules',{scope:'',compareOnly:true}).then(k=>{comparison=k.comparison;warn()}).catch(()=>{comparison=undefined});
   }else warn();
  }
  if(!keepOpen())mode='';
  const target=$('.admin-work')||$('.event-assistant-actions')||$('.apply-head')||$('.pool-tab-panel')||$('.registration-side');
  if(!target||target.querySelector('[data-ai]'))return;
  const owner=m.owner;
  const actions=owner?
   (s.tab==='teams'?button('review','Rà soát bài nộp'):'')+
    button('rules','Đối chiếu thể lệ')+button('inbox','Câu hỏi thí sinh'):
   button('ask','Hỏi về cuộc thi');
  target.insertAdjacentHTML(target.matches('.admin-work,.pool-tab-panel')?'afterbegin':'beforeend','<div class="row" data-no-i18n style="flex-wrap:wrap">'+actions+'</div>');
  if(!owner){
   if(unread===null){
    unread=0;
    const request=inboxRequest;
    call('inbox').then(data=>{if(request===inboxRequest)badge(data.updates||[])}).catch(()=>{unread=null});
   }else if(unread)target.querySelector('[data-ai="ask"]').textContent+=' · '+unread+' cập nhật';
  }
  if(owner&&new URLSearchParams(location.search).has('rules-retry')){
   toast('Đã đăng cuộc thi. Chưa lưu được thể lệ, hãy nhập lại ở mục Đối chiếu thể lệ.');
   history.replaceState(null,'',location.pathname);
  }
 }
 function options(all){
  return '<label>Phạm vi<select id="ai-scope">'+(all?'<option value="">Toàn cuộc thi</option>':'')+
   model().rounds.map(r=>'<option value="'+esc(r.id)+'" '+(scope===r.id?'selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select></label>';
 }
 function shell(title,html){
  const el=panel();
  el.innerHTML='<div class="stack" data-no-i18n><div class="titleline"><h2>'+title+'</h2>'+button('close','Đóng')+'</div>'+
   html+'<p class="small" id="ai-state" aria-live="polite"></p></div>';
  el.hidden=false;el.scrollTop=0;
 }
 const state=t=>{if(field('state'))field('state').textContent=t};
 function historyHTML(rows){
  return rows.map(item=>{
   const {id,question,reply,faq}=item;
   let body=small((item.handle?'@'+item.handle+' · ':'')+name(item.scope))+
     '<b style="overflow-wrap:anywhere">'+esc(question)+'</b>';
   if(reply)body+=para('BTC · '+reply);
   if(!model().owner)return section(body+(reply?'':small('Đang chờ BTC phản hồi.')));
   if(!reply)return section(body+'<textarea maxlength="1800" id="ai-'+id+'" aria-label="Phản hồi riêng" placeholder="Phản hồi riêng cho người hỏi"></textarea>'+button('reply','Gửi phản hồi',id,'primary'));
   if(item.revoked_at)return section(body+small('Đã thu hồi khỏi kho trả lời.'));
   if(item.approved_at)return section(body+small('Đã duyệt đến '+new Date(item.expires_at).toLocaleDateString('vi-VN')+' nếu thể lệ còn hiệu lực.')+button('revoke','Thu hồi',id));
   if(faq?.reason)return section(body+small(faq.reason));
   return section(body+'<details><summary>Duyệt cho câu hỏi tương tự</summary>'+para(faq.q)+para(faq.a)+small('Chỉ duyệt thông tin dùng chung, không có tên đội hoặc dữ liệu riêng. Hiệu lực 30 ngày trong phạm vi này.')+button('approve','Duyệt dùng chung',id)+'</details>');
  }).join('')||small('Chưa có câu hỏi chuyển tới BTC.');
 }
 let inboxRequest=0;
 async function refresh(){
  const out=field('history'),request=++inboxRequest;
  const data=await call('inbox');
  if(!out?.isConnected||request!==inboxRequest)return;
  // Preserve drafts typed while another response or refresh was in flight.
  // Only restore the same still-open ticket in this signed-in panel.
  const drafts=new Map([...out.querySelectorAll('textarea')].map(el=>[el.id,el.value]));
  const focus=out.contains(document.activeElement)?document.activeElement.id:null;
  const notices=data.updates||[];
  if(!model().owner)badge(notices);
  const inbox=field('updates');
  if(inbox)inbox.innerHTML=notices.map(x=>section(
   '<b>Cập nhật từ BTC · '+esc(name(x.scope))+'</b>'+small(new Date(x.created_at).toLocaleString('vi-VN'))+
   para(x.message)+small(x.guidance)+(x.acknowledged_at?small('Bạn đã xác nhận.'):button('ack','Đã hiểu',x.id,'primary')))).join('');
  items=data.items;out.innerHTML=historyHTML(items);
  for(const el of out.querySelectorAll('textarea')){
   if(drafts.has(el.id))el.value=drafts.get(el.id);
   if(el.id===focus)el.focus({preventScroll:true});
  }
 }
 async function open(which,b){
  origin=b;mode=which;view=s.page+'-'+s.tab;
  const m=model(),i=s.hostRound==='build'?0:Number(s.hostRound?.split('-')[1])-2;
  scope=(s.page==='host'&&s.tab==='teams'?m.rounds[i]?.id:!m.owner&&s.tab==='rounds'?v47RealRounds.selected()?.id:'')||'';
  if(mode==='review'&&!scope)scope=m.rounds.find(r=>r.submission_kind==='link')?.id||m.rounds[0]?.id||'';
  kind='';
  if(which==='ask'||which==='inbox'){
   const ask=which==='ask';
   shell(ask?'Hỏi về cuộc thi':'Câu hỏi thí sinh',
    (ask?'<div id="ai-updates" class="stack"></div>'+options(true)+'<textarea id="ai-question" rows="3" maxlength="800" aria-label="Câu hỏi" placeholder="Ví dụ, đội 3 người có đủ điều kiện không?"></textarea>'+
     small('Câu chưa rõ được chuyển cho BTC cùng tên tài khoản. Hệ thống ghi nhận chủ đề AI đã trả lời để báo lại khi có thay đổi. Không nhập thông tin nhạy cảm.')+
     button('send','Gửi câu hỏi','','primary')+'<div id="ai-result" aria-live="polite"></div>':'')+
     '<div class="titleline"><h3>'+(ask?'Phản hồi từ BTC':'Hộp thư')+'</h3>'+button('refresh','Tải lại')+'</div><div class="stack" id="ai-history"></div>');
   (field('question')||panel().querySelector('button')).focus();
   await refresh();return;
  }
  await toolsView();
 }
 function clearImpact(){
  ++impactRequest;impact=null;
  if(field('impact'))field('impact').replaceChildren();
  const save=panel().querySelector('[data-ai="save"]');
  if(save)save.textContent='Lưu nguồn trả lời';
 }
 function selectedAccounts(){
  return [...field('impact').querySelectorAll('[data-recipient]:checked')].map(el=>el.value);
 }
 function updateCount(){
  const apply=field('impact')?.querySelector('[data-ai="apply-change"]');
  if(!apply)return;
  for(const group of field('impact').querySelectorAll('[data-audience]')){
   group.querySelector('small').textContent=group.querySelectorAll('[data-recipient]:checked').length+
    '/'+group.querySelectorAll('[data-recipient]').length+' đã chọn';
  }
  const n=selectedAccounts().length;
  apply.disabled=!n||!field('message').value.trim();
  apply.textContent='Lưu và gửi cho '+n+' người';
 }
 async function analyzeChange(policy='preserve'){
  const box=field('impact'),source=field('source').value,request=++impactRequest;
  const chosen=impact?new Set(selectedAccounts()):null,edited=field('message')?.value;
  impact=null;box.innerHTML=small('Đang đối chiếu hướng dẫn, tài khoản và biên nhận…');
  const data=await call('impact',{scope,source,version,policy}).catch(e=>{if(request===impactRequest)box.innerHTML=small(e.message);throw e});
  if(request!==impactRequest||!box.isConnected||source!==field('source').value)return;
  if(!data.diff.length){box.innerHTML=small('Chưa phát hiện thay đổi nội dung. Không gửi thông báo.');return}
  impact={...data,source};
  panel().querySelector('[data-ai="save"]').textContent='Chỉ lưu, không gửi';
  const changes=data.diff.map(d=>section('<b>'+esc(d.label)+(d.scope&&d.scope!==scope?' · '+esc(name(d.scope)):'')+'</b>'+
   (d.before?small('Trước đây · '+d.before):'')+para(d.after?'Bản mới · '+d.after:'Đã bỏ khỏi nguồn.'))).join('');
  const contact=p=>'<label style="display:flex;align-items:flex-start;gap:10px;overflow-wrap:anywhere">'+
    '<input style="width:auto;flex:none;margin-top:4px" type="checkbox" data-recipient value="'+esc(p.account)+'" '+
    ((chosen?chosen.has(p.account):p.selected)?'checked':'')+'><span><b>@'+esc(p.handle)+'</b> · '+
    esc(p.team||'Chưa đăng ký')+'<br><span class="small muted">'+esc(p.reasons.join(' '))+'</span></span></label>';
  const order=['guidance','review','registered','waiting','unknown','covered'];
  const contacts=order.map(g=>{
   const rows=data.rows.filter(p=>p.group===g);
   if(!rows.length)return '';
   return '<details data-audience="'+g+'" '+(g==='guidance'||data.rows.length<4?'open':'')+'>'+
    '<summary>'+esc(rows[0].groupLabel)+' · <small class="muted"></small></summary>'+
    '<div class="stack" style="padding-top:8px">'+rows.map(contact).join('')+'</div></details>';
  }).join('');
  box.style.scrollMarginTop='12px';
  box.innerHTML='<h3>Ai có thể bị ảnh hưởng?</h3>'+small('Đang xem trước. Chưa lưu thể lệ hoặc gửi thông báo.')+
   changes+para(data.rows.length+' tài khoản · '+data.teamCount+' đội · '+data.outside+' người chưa đăng ký')+
   (data.rows.length?
    (data.rows.some(p=>p.submitted)?'<label>Bài đã có biên nhận<select id="ai-policy"><option value="preserve">Giữ hướng dẫn cũ cho bài đã nộp</option><option value="review" '+
     (policy==='review'?'selected':'')+'>BTC đối chiếu trước khi yêu cầu bổ sung</option></select></label>':'')+
    contacts+
    small('Mỗi tài khoản nhận tối đa một cập nhật trong Hỏi về cuộc thi. Giữ nguyên bài nộp và quyết định của BTC.')+
    '<label>Nội dung gửi chung<textarea id="ai-message" rows="4" maxlength="1800">'+esc(edited??data.message)+'</textarea></label>'+
    '<details><summary>Lời nhắn thêm theo tình trạng</summary>'+[...new Set(data.rows.map(p=>p.guidance))].map(t=>small(t)).join('')+'</details>'+
    button('apply-change','Lưu và gửi','','primary'):
    small('Chưa tìm thấy người liên quan trong dữ liệu hiện có. BTC có thể lưu thể lệ hoặc đăng thông báo chung.'))+
    small('Đối chiếu theo dữ liệu đã lưu. Không xác định được người chỉ xem trang hoặc nhận câu trả lời tự động trước khi có nhật ký.');
  updateCount();
  box.scrollIntoView({block:'nearest'});
 }
 async function toolsView(){
  clearImpact();
  const t=++ticket;
  const rules=mode==='rules';
  shell(rules?'Đối chiếu thể lệ':'Rà soát bài nộp',options(rules)+'<div class="stack" id="ai-tools">Đang đọc tiêu chí…</div>');
  if(!rules&&!scope){field('tools').textContent='Cần tạo vòng thi trước khi rà soát.';return}
  const kb=await call('rules',{scope});
  if(t!==ticket||!field('tools'))return;
  version=kb.version;
  if(rules){
   field('tools').innerHTML=small('Thể lệ dùng để trả lời thí sinh. Nội dung riêng của vòng cũng là tiêu chí rà soát bài. Chỉ lưu tài liệu công khai.')+
    fileBox+'<textarea id="ai-source" rows="8" maxlength="110000" placeholder="Dán thể lệ hoặc mô tả yêu cầu, mỗi tiêu chí một dòng. Ví dụ, Kinh nghiệm dự án 40 điểm">'+esc(kb.source)+'</textarea>'+
    '<div class="row" style="flex-wrap:wrap">'+button('impact','Xem ai bị ảnh hưởng')+button('save','Lưu nguồn trả lời','','primary')+'</div>'+
    '<div class="stack" id="ai-impact" aria-live="polite"></div>'+
    (kb.lastChange?small('Lần gửi gần nhất · '+kb.lastChange.confirmed+'/'+kb.lastChange.sent+' người đã xác nhận.'): '')+
    (kb.warnings.length?section('<b>Khác thể lệ</b>'+para(kb.warnings.join('\n'))+small('BTC vẫn có thể giữ cấu hình đang dùng.')):small(kb.source?'Chưa thấy sai khác ở các trường đọc được.':'Chưa có tài liệu bổ sung. AI vẫn dùng thông tin cuộc thi.'))+
    (scope?button('review-scope','Rà soát bài vòng này'):'');
   return;
  }
  if(!kind){
   const brief=(name(scope)+' '+kb.description).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
   const cv=/\b(cv|resume|curriculum vitae|so yeu ly lich)\b/.test(brief);
   const proposal=/\b(proposal|de xuat|giai phap|nguyen mau|ke hoach|phuong an|demo|luan cu|pitch|goi von)\b/.test(brief);
   kind=proposal&&!cv?'proposal':'cv';
  }
  const data=await call('scores',{scope,kind});
  if(t!==ticket||!field('tools'))return;
  files=data.list;
  field('tools').innerHTML='<label>Loại hồ sơ<select id="ai-kind"><option value="cv">CV</option><option value="proposal" '+(kind==='proposal'?'selected':'')+'>Proposal</option></select></label>'+
   '<details><summary>Tiêu chí vòng thi</summary>'+para(kb.description||'Chưa có tiêu chí.')+button('rules-scope','Bổ sung thể lệ')+'</details>'+
   (files.length?'<label>Điểm gợi ý tối thiểu<input type="number" min="0" max="100" id="ai-min" placeholder="Tất cả"></label><div class="stack" id="ai-files"></div>':'')+
   '<details '+(files.length?'':'open')+'><summary>Kiểm tra một tài liệu riêng</summary>'+small('Chỉ BTC xem được. Kết quả thử không ghi vào hồ sơ.')+fileBox+'<textarea id="ai-text" rows="4" placeholder="Hoặc dán nội dung"></textarea>'+button('check','Rà soát tài liệu')+'</details>'+
   (kb.model?'<label><input type="checkbox" id="ai-semantic"> Gửi các đoạn đã lọc sang Workers AI để tìm thêm bằng chứng</label>':'')+
   '<div id="ai-report" class="stack" aria-live="polite"></div>'+small('Điểm phản ánh mức độ tìm thấy bằng chứng. BTC kiểm tra tài liệu gốc và tự quyết định duyệt đội.');
  renderFiles();
 }
 function renderFiles(){
  if(!field('files'))return;
  const floor=field('min').value;
  field('files').innerHTML=files.filter(x=>!floor||(x.score!=null&&x.score>=Number(floor))).map(x=>
   '<div class="titleline"><span>'+esc(x.team)+' · '+(x.score==null?'Chưa có điểm':x.score+'/100')+(x.manual?' · Cần xem lại':'')+'</span>'+
   (x.filename?button('check','Rà PDF',x.id):'<small>Bài dạng link</small>')+'</div>').join('')||small('Không có bài phù hợp.');
 }
 async function check(id){
  const out=field('report'),row=files.find(x=>x.id===id);
  let file=field('file').files[0],text=field('text').value.trim(),partial=false,pages;
  out.textContent='Đang đọc bài…';
  if(row){
   const location=v47EventBridge.api+(model().roundWorkflow?'/round-workflow/'+scope:'')+'/entries/'+id+'/pdf';
   const res=await v47AccountFetch(location,{credentials:'same-origin',cache:'no-store'});
   if(!res.ok)throw Error('Không mở được bản nộp.');
   file=new File([await res.blob()],'submission.pdf');
  }
  if(file)({text,partial,pages}=await readFile(file));
  if(!out.isConnected)return;
  const report=await call('review',{scope,kind,version,text,partial,pages,semantic:!!field('semantic')?.checked,entryId:row?.id,receipt:row?.receipt});
  if(!out.isConnected)return;
  if(row){row.score=report.score;row.manual=report.manual;renderFiles()}
  const missing=report.results.filter(x=>x.mandatory&&!x.found);
  const summary=report.score!==null?'Điểm gợi ý '+report.score+'/100'+(report.manual?' · Cần xem lại':''):
   report.results.some(x=>x.weight)?'Tài liệu chưa đọc đủ. BTC kiểm tra thủ công.':'Kiểm tra điều kiện bắt buộc, không tính điểm.';
  out.innerHTML='<h3>'+esc(row?.team||'Kết quả rà soát')+'</h3>'+
   (missing.length?'<div class="note warn"><b>Chưa đủ bằng chứng bắt buộc</b>'+para(missing.map(x=>x.label).join(' · '))+'</div>':'')+
   para(summary)+report.results.map(x=>section('<b>'+esc(x.label)+' · '+
    (x.weight?(report.score===null?'—':x.points)+'/'+x.weight:(x.found?'Có bằng chứng':'Cần xem lại'))+'</b>'+para(x.quote||x.suggestion)+small(x.note))).join('');
  out.scrollIntoView({block:'nearest'});
 }

 async function act(action,key,b){
  if(action==='close'){close();return}
  if(['rules','review','inbox','ask'].includes(action))return open(action,b);
  if(action==='refresh')return refresh();
  if(action==='ack'){await call('acknowledge',{id:key});return refresh()}
  if(action==='impact')return analyzeChange();
  if(action==='apply-change'){
   if(!impact||impact.source!==field('source').value)throw Error('Hãy phân tích lại bản vừa sửa.');
   const current=ticket;
   const result=await call(action,{scope,source:impact.source,policy:impact.policy,key:impact.key,version,
    message:field('message').value,recipients:selectedAccounts()});
   if(current!==ticket||!keepOpen())return;
   comparison=undefined;
   await toolsView();
   if(!scope){comparison=(await call('rules',{scope:'',compareOnly:true})).comparison;warn()}
   state('Đã lưu thể lệ và gửi cập nhật cho '+result.sent+' người.');
   return;
  }
  if(action==='save'){
   const current=ticket;
   const saved=await call('rules',{scope,source:field('source').value,version});
   comparison=saved.comparison;warn();
   if(current!==ticket||!keepOpen())return;
   await toolsView();state('Đã lưu nguồn trả lời.');return;
  }
  if(action==='review-scope'||action==='rules-scope'){mode=action.split('-')[0];return toolsView()}
  if(action==='check')return check(key);
  if(action==='send'){
   const question=field('question').value.trim(),out=field('result'),current=ticket;
   out.textContent='Đang tra cứu…';
   const a=await call('ask',{scope,question});
   if(!out.isConnected)return;
   if(current!==ticket){if(a.queued)await refresh();return}
   out.innerHTML=section(para(a.body)+
    (a.queued?small(a.duplicate?'Đã có câu hỏi này trong hàng chờ.':'Đã chuyển tới BTC.'):a.source?small('Nguồn · '+a.source):'')+
    (a.quote&&a.quote!==a.body?'<details><summary>Xem căn cứ</summary>'+para(a.quote)+'</details>':''));
   if(a.queued){if(field('question').value.trim()===question)field('question').value='';await refresh()}
   return;
  }
  if(['reply','approve','revoke'].includes(action)){
   const item=items.find(q=>q.id===key);
   await call(action,{id:key,scope:item.scope,reply:field(key)?.value});
   await refresh();
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ai]');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(b.disabled)return;
  b.disabled=true;state('');
  void act(b.dataset.ai,b.dataset.key,b).catch(error=>{
   const out=field(b.dataset.ai==='check'?'report':'result');
   if(out)out.textContent=error.message;else state(error.message);
   toast(error.message);
  }).finally(()=>{b.disabled=false});
 },true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&keepOpen()){e.stopImmediatePropagation();close()}
 },true);
 document.addEventListener('input',e=>{
  if(e.target.closest('#create-basic,#host-info-form'))setTimeout(warn,0);
  if(e.target.id==='ai-min')renderFiles();
  if(e.target.id==='ai-source')clearImpact();
  if(e.target.id==='ai-message')updateCount();
 });
 document.addEventListener('change',async e=>{
  try{
   const id=e.target.id;
   if(e.target.matches('[data-recipient]')){updateCount();return}
   if(id==='ai-policy'){await analyzeChange(e.target.value);return}
   if(e.target.closest('#create-basic,#host-info-form'))setTimeout(warn,0);
   if(id==='ai-scope'){
    scope=e.target.value;kind='';ticket++;
    if(mode==='ask'){field('result').replaceChildren();return}
    await toolsView();
   }
   if(id==='ai-kind'){kind=e.target.value;await toolsView()}
   if(id==='ai-file'&&mode==='rules'&&e.target.files.length){
    clearImpact();
    const area=field('source'),save=panel().querySelector('[data-ai="save"]');
    save.disabled=true;state('Đang đọc tệp…');
    try{
     const data=await readFile(e.target.files[0]);
     if(data.partial)throw Error('Có trang không đọc được. Hãy kiểm tra và dán lại đủ nội dung.');
     if(area.isConnected){clearImpact();area.value=data.text;state('Đã đọc tệp. Kiểm tra trước khi lưu.')}
    }finally{save.disabled=false}
   }
  }catch(error){state(error.message)}
 });
 return {decorate,published,importDraft,keepOpen};
}
