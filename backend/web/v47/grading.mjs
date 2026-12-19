// Compiled into the v47 closure. Only the authenticated competition bridge
// supplies the current round, roster, submission URLs and publish permissions.
export function installGrading(rubricDraft){
 const base='/api/grading/files';
 const $id=id=>document.getElementById(id);
 const btn=(op,label,key='',primary=false,disabled=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" data-grade="'+op+'" data-ref="'+esc(key)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 const original=f=>f?btn('original','Xem thể lệ PDF',f.id||f.file_id):'';
 const total=rows=>rows.reduce((n,r)=>n+Number(r.weight),0);
 const parse=(rounds,text,pages)=>rounds.map(r=>rubricDraft(r.name,text,pages));
 function valid(r){
  return r?.rows.length>0&&total(r.rows)===100&&r.rows.every(x=>x.label.trim()&&x.description.trim()&&Number.isInteger(x.weight)&&x.weight>0&&x.weight<=100)&&new Set(r.rows.map(x=>x.label.trim().toLowerCase())).size===r.rows.length;
 }
 const api=(body)=>v47EventBridge.request(v47EventBridge.api+'/grading',body?{body}:undefined);
 async function upload(file){
  const res=await v47AccountFetch(base,{method:'POST',credentials:'same-origin',body:file,headers:{'Content-Type':'application/pdf','X-Hustly-Filename':encodeURIComponent(file.name)}});
  const data=await res.json();if(!res.ok)throw Error(data.error||'Không lưu được PDF gốc.');
  return data;
 }
 async function published(path,v,call){
  const {file,rubrics}=v.aiRules;
  if(file)await call(path+'/grading',{action:'attach',file:file.id});
  if(!v.roundWorkflow||!rubrics?.length)return;
  const {rounds}=await call(path+'/rounds');
  if(!rounds.every(r=>rubricDraft(r.name)))return;
  for(const [i,r] of rounds.entries()){
   const rubric=rubrics[i];
   if(valid(rubric)&&rubric.kind===rubricDraft(r.name).kind&&v.rounds[i].name===r.name)
    await call(path+'/grading',{action:'rubric',round:r.id,version:0,rubric,confirmed:rubric.confirmed,file:file?.id});
  }
 }
 const styles=document.createElement('style');
 styles.textContent=`
 .grade-editor{display:grid;gap:10px;min-width:0;border-top:1px solid var(--roster-border,#8884);padding-top:14px}
 .grade-line{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 68px 36px;gap:8px;align-items:start}
 .grade-editor .grade-line :is(input,textarea){width:100%;min-width:0;font:inherit;font-size:13px;padding:7px;resize:vertical}
 .grade-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 .grade-modal{width:min(900px,96vw);max-height:90dvh;overflow:auto;border:1px solid #81899166;padding:0;border-radius:16px;background:var(--card,#202226);color:var(--text,#fafafa);overscroll-behavior:contain}
 .grade-modal::backdrop{background:#0009}
 .grade-modal>.grade-header{position:sticky;z-index:1;top:0;padding:16px;border-bottom:1px solid #8885;background:inherit;display:flex;align-items:center;flex-wrap:wrap;gap:8px}
 .grade-header b{margin-right:auto;overflow-wrap:anywhere}
 .grade-content{padding:18px;display:grid;gap:16px;min-width:0;overflow-wrap:anywhere}
 .grade-content canvas{width:100%;height:auto;background:white}
 .grade-content blockquote{margin:8px 0;padding-left:12px;border-left:3px solid #64af8e;white-space:pre-line}
 .grade-content input[type=number]{max-width:85px}
 .grade-content input[type=checkbox]{width:18px;height:18px}
 .grade-content .grade-evidence{border-top:1px solid #8885;padding-top:12px}
 .grade-modal [role=alert],[data-field-diff],.grade-editor [role=alert]{color:#d48639;font-size:13px}
 .grade-editor .btn,.v47-host-round-frame [data-grade]{white-space:normal;max-width:100%;height:auto;overflow-wrap:anywhere}
 .grade-team{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;padding:14px 4px;border-bottom:1px solid #8884}
 .grade-team>div{display:grid;gap:4px;overflow-wrap:anywhere}
 @media(max-width:660px){.grade-line{grid-template-columns:minmax(0,1fr) 68px 36px}.grade-line textarea{grid-column:1/-1;grid-row:2}.grade-line .grade-desc{display:none}.grade-content{padding:12px}}
 `;
 document.head.append(styles);
 function popup(title,html,extra=''){
  const d=document.createElement('dialog');
  d.className='grade-modal';d.setAttribute('data-no-i18n','');d.setAttribute('aria-label',title);
  d.innerHTML='<div class="grade-header"><b>'+esc(title)+'</b>'+extra+btn('close','Đóng')+'</div><div class="grade-content">'+html+'<div role="alert"></div></div>';
  document.body.append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});
  d.showModal();
  return d;
 }
 async function preview(url,name){
  const d=popup(name,'<div class="grade-pages stack">Đang mở PDF…</div>');
  const area=d.querySelector('.grade-pages');
  let blobURL;
  d.addEventListener('close',()=>{if(blobURL)URL.revokeObjectURL(blobURL)},{once:true});
  try{
   const response=await v47AccountFetch(url,{credentials:'same-origin',cache:'no-store'});
   if(!response.ok||!response.headers.get('Content-Type')?.includes('application/pdf'))throw Error('Không thể mở PDF. Kiểm tra quyền truy cập.');
   const blob=await response.blob();if(!d.open)return;
   blobURL=URL.createObjectURL(blob);
   const link=document.createElement('a');link.href=blobURL;link.download=name;link.textContent='Tải về';link.className='btn';
   d.querySelector('[data-grade=close]').before(link);
   const pdf=await import('/v47/pdfjs/pdf.min.mjs');
   pdf.GlobalWorkerOptions.workerSrc='/v47/pdfjs/pdf.worker.min.mjs';
   const job=pdf.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false});
   try{
    const doc=await job.promise;area.replaceChildren();
    const pages=[];
    const observer=new IntersectionObserver(entries=>{
     for(const event of entries)if(event.isIntersecting&&d.open){
      const canvas=event.target;observer.unobserve(canvas);
      const {page,viewport}=pages[Number(canvas.dataset.index)];
      page.render({canvasContext:canvas.getContext('2d'),viewport}).promise.catch(()=>{if(d.open)canvas.replaceWith('Không hiển thị được trang này. Hãy tải PDF để xem.')});
     }
    },{root:d,rootMargin:'250px'});
    d.addEventListener('close',()=>{observer.disconnect();void job.destroy()},{once:true});
    for(let i=1;d.open&&i<=Math.min(doc.numPages,80);i++){
     const page=await doc.getPage(i),size=page.getViewport({scale:1});
     const viewport=page.getViewport({scale:Math.min(1250/size.width,1800/size.height)});
     const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
     canvas.dataset.index=pages.push({page,viewport})-1;
     canvas.setAttribute('aria-label','Trang '+i);
     area.append(canvas);observer.observe(canvas);
    }
   }catch(e){await job.destroy();throw e}
  }catch{if(d.open)area.textContent=blobURL?'Không thể xem trước. Hãy chọn Tải về để mở bản gốc.':'Không lấy được PDF. Hãy kiểm tra quyền hoặc tải lại.'}
 }
 const editors=new WeakMap();
 function editor(el,data,onSave,onEdit,locked=false){
  const r=structuredClone(data);
  editors.set(el,{r,onSave,onEdit,draw});
  function draw(){
   const off=locked?' disabled':'';
   el.innerHTML='<div class="grade-actions"><b>Rubric '+(r.kind==='cv'?'CV':'proposal')+'</b><small>'+(r.proposed?'Đề xuất · BTC tự quyết định thang điểm':'Từ thể lệ · BTC kiểm tra nội dung')+'</small></div>'+
    '<div class="grade-line small muted"><b>Tiêu chí</b><b class="grade-desc">Mô tả</b><b>Tối đa</b></div>'+
    r.rows.map((x,i)=>'<div class="grade-line" data-index="'+i+'"><div><input aria-label="Tiêu chí '+(i+1)+'" data-prop="label" maxlength="120" value="'+esc(x.label)+'"'+off+'>'+(x.page?'<small>Trang '+x.page+'</small>':'')+'</div>'+
     '<textarea aria-label="Mô tả '+(i+1)+'" data-prop="description" rows="2" maxlength="400"'+off+'>'+esc(x.description)+'</textarea>'+
     '<input aria-label="Điểm tối đa '+(i+1)+'" data-prop="weight" value="'+x.weight+'" type="number" min="1" max="100"'+off+'>'+btn('remove','×',String(i),false,locked)+'</div>').join('')+
    '<div class="grade-actions"><b data-total></b>'+btn('add','Thêm tiêu chí','',false,locked||r.rows.length>=15)+btn('confirm-rubric','Xác nhận rubric','',true,locked)+'</div><small data-saved></small><span role="alert"></span>';
   status(el);
  }
  draw();
 }
 function status(el){
  const {r}=editors.get(el);
  el.querySelector('[data-total]').textContent='Tổng '+total(r.rows)+'/100';
  el.querySelector('[data-saved]').textContent=r.confirmed?'Đã xác nhận':'Chưa xác nhận · chưa dùng để chấm';
  el.querySelector('[role=alert]').textContent=valid(r)?'':!r.rows.length?'Chưa có rubric. BTC cần thêm tiêu chí.':'Điền đủ tên riêng, mô tả và điểm nguyên dương, tổng đúng 100.';
  el.querySelector('[data-grade="confirm-rubric"]').disabled=r.confirmed||!valid(r);
 }
 function change(el){
  const x=editors.get(el);x.r.confirmed=false;x.onEdit?.(x.r);status(el);
 }
 document.addEventListener('input',e=>{
  const t=e.target,el=t.closest('.grade-editor');
  if(!el||!t.dataset.prop)return;
  e.stopImmediatePropagation();
  const item=editors.get(el).r.rows[Number(t.closest('[data-index]').dataset.index)];
  item[t.dataset.prop]=t.type==='number'?Number(t.value):t.value;
  change(el);
 },true);
 function creator(){
  const v=s.draft,source=v?.aiRules,form=$id('create-basic');
  if(!source||!form)return;
  if(source.file&&!form.querySelector('[data-grade=original]'))$id('v47-round-workflow')?.parentElement.insertAdjacentHTML('afterend','<div class="grade-actions">'+original(source.file)+'</div>');
  for(const [i,r] of (source.rubrics||[]).entries()){
   const container=$id('cRoundName'+i)?.closest('.creator-round-card');
   if(!r||!container||container.querySelector('.grade-editor'))continue;
   const el=document.createElement('div');el.dataset.noI18n='';el.className='grade-editor';container.append(el);
   const persist=r=>{
    const draft=s.draft=createReadBasic();
    draft.aiRules.rubrics[i]=structuredClone(r);save();
   };
   editor(el,r,persist,persist);
  }
 }
 function warn(v,p){
  document.querySelectorAll('[data-field-diff]').forEach(el=>el.remove());
  const mark=(id,str)=>{
   const node=$id(id+'Text')||$id(id)||document.querySelector('[name="'+id+'"]');
   if(node)node.insertAdjacentHTML('afterend','<small data-field-diff data-no-i18n>'+esc(str)+'</small>');
  };
  const diff=(o,k,d)=>{
   if(d&&(o?.[k]!==d.date||d.time&&o?.[k+'Time']!==d.time))mark(k,'Thể lệ ghi '+d.date.split('-').reverse().join('/')+' '+d.time);
  };
  for(const [key,value] of Object.entries({createAppStart:p.start,createAppEnd:p.deadline,createDateStart:p.eventStart,createDateEnd:p.eventEnd}))diff(v.details,key,value);
  if(p.title&&v.title!==p.title)mark('newTitle','Thể lệ ghi '+p.title);
  if(p.org&&v.org!==p.org)mark('newOrg','Thể lệ ghi '+p.org);
  if(p.location&&v.details?.createLocation!==p.location)mark('createLocation','Thể lệ ghi '+p.location);
  if(p.sizes)for(const [i,k] of ['newMin','newMax'].entries())if(v[i?'max':'min']!==p.sizes[i])mark(k,'Thể lệ ghi '+p.sizes[i]);
  for(const [i,row] of p.rounds.entries()){
   const r=v.rounds[i];if(!r)continue;
   if(r.name!==row.name)mark('cRoundName'+i,'Thể lệ ghi '+row.name);
   diff(r,'cRoundStart'+i,row.start);diff(r,'cRoundEnd'+i,row.end);
  }
 }

 let data=null,loading=false,failed=false,seq=0,poll,lastView='',needsRefresh=false;
 const currentView=()=>s.page==='host'&&v47EventBridge?.model?.owner&&
  (s.tab==='overview'||s.tab==='teams')?s.tab+':'+(s.tab==='teams'?s.hostRound:''):'';
 const paused=()=>document.hidden||document.querySelector('dialog[open],.modalback [role="dialog"]')||document.activeElement?.closest('#participant-search');
 const scheduleRefresh=()=>{
  clearTimeout(poll);
  if(!currentView()||document.hidden)return;
  const active=s.tab==='teams'&&v47EventBridge.model.roundWorkflow;
  poll=setTimeout(checkForUpdates,failed?4500:active?1000:3600);
 };
 function checkForUpdates(){
  if(!currentView())return;
  if(paused()){needsRefresh=true;scheduleRefresh();return}
  if(loading){needsRefresh=true;return}
  void refresh();
 }
 function resume(){
  if(!currentView()||document.hidden)return;
  checkForUpdates();
 }
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('focus',resume);
 window.addEventListener('pageshow',resume);
 document.addEventListener('close',()=>{if(needsRefresh&&!loading)resume()},true);
 const config=r=>data?.configs.find(c=>c.round_id===r.id);
 const list=r=>data?.lists.find(c=>c.round_id===r.id);
 const file=r=>config(r)?.file_id?{id:config(r).file_id,name:config(r).filename}:data?.file;
 const mark=(r,e)=>data?.marks.find(x=>x.round_id===r.id&&x.entry_id===e);
 const final=r=>r.id===v47EventBridge.model.rounds.at(-1).id;
 const endpoint=(r,e)=>v47EventBridge.api+'/round-workflow/'+r.id+'/entries/'+e+'/pdf';
 const eligible=r=>r&&v47EventBridge?.model?.roundWorkflow&&v47EventBridge.model.rounds.every(x=>x.submission_kind==='link'&&rubricDraft(x.name));
 const version=r=>config(r)?.version||0;
 const selected=(r,e)=>list(r)?.selected.includes(e);
 const fmt=n=>n==null?'—':n+'/100';
 const waiting=x=>x?.state==='running'&&Date.now()-x.updated<90000;
 function label(r,x){
  if(!x?.receipt_id)return 'Chưa nộp';
  if(!config(r)?.confirmed)return 'Thiếu rubric';
  if(waiting(x))return 'Đang rà';
  return ({ready:'Có gợi ý',unreadable:'Không đọc được PDF',failed:'Rà thất bại',running:'Rà thất bại',manual:'Cần xem thủ công'})[x.state]||'Đã nộp';
 }
 async function refresh(redraw=false){
  clearTimeout(poll);
  const n=++seq;loading=true;needsRefresh=false;
  try{
   const next=await api();if(n!==seq)return;
   // Never interrupt an edit or replace a page the organizer has left.
   if(!redraw&&(!currentView()||paused())){needsRefresh=true;return}
   const changed=failed||JSON.stringify(next)!==JSON.stringify(data);
   data=next;failed=false;
   if(currentView()&&(redraw||changed))v47EventBridge.render();
  }catch{
   if(n===seq){
    const firstFailure=!failed;failed=true;
    if(currentView()&&(redraw||firstFailure)&&!paused())v47EventBridge.render();
   }
  }finally{
   if(n===seq){
    loading=false;
    if(needsRefresh&&currentView()&&!paused())void refresh();
    else scheduleRefresh();
   }
  }
 }
 function observe(){
  const next=currentView();
  if(next===lastView)return;
  lastView=next;
  clearTimeout(poll);
  if(next)checkForUpdates();
 }
 function stages(r,guidance,item){
  const c=config(r),l=list(r),done=!!l?.published;
  return item(1,'Thể lệ &amp; nhận bài',guidance+'<div class="grade-actions" data-no-i18n>'+btn('rubric',c?.confirmed?'Rubric · v'+c.version:'Thiết lập rubric',r.id)+original(file(r))+'</div>')+
   item(2,final(r)?'Kết quả cuối':'Đi tiếp','<p class="small muted">'+(done?'Đã công bố':l?'Bản nháp':'Chưa chọn')+' · '+(l?.selected.length||0)+' đội</p>'+btn('select','Chọn đội',r.id,false,done||!c?.confirmed))+
   item(3,'Công bố kết quả','<p class="small muted">'+(done?'Đã công bố cho từng đội.':'Thí sinh chưa thấy điểm hoặc danh sách nháp.')+'</p>'+btn('publish',done?'Đã công bố':'Xem trước',r.id,true,done||!l||l.version!==c?.version));
 }
 function roster(r){
  if(!data)return failed?btn('reload','Tải lại'): '<p>Đang tải bảng chấm…</p>';
  const results=data.teams.filter(t=>!s.teamSearch||hostRosterFold(t.team).includes(hostRosterFold(s.teamSearch)));
  return (failed?'<p role="alert">Chưa tải được thay đổi. '+btn('reload','Tải lại')+'</p>':'')+results.map(t=>{
   const x=mark(r,t.id),confirmed=x?.official!=null;
   const first=r.id===v47EventBridge.model.rounds[0].id;
   return '<div class="grade-team" data-no-i18n data-entry="'+t.id+'"><div><b>'+esc(t.team)+'</b><span class="small muted">'+label(r,x)+(x?.receipt_id?' · Đã nộp':'')+'</span></div>'+
    '<div><span>AI gợi ý · '+fmt(x?.score)+'</span><small>'+(confirmed?'Đã xác nhận · '+fmt(x.official):'Chưa xác nhận')+'</small></div>'+
    '<div class="grade-actions">'+(!x&&first&&!list(r)?.published?'<button class="btn" data-a="v47-round-advance:'+t.id+'">Duyệt vào vòng</button>':'')+
    (selected(r,t.id)?'<small>'+(list(r).published?'Đã chọn':'Nháp · đã chọn')+'</small>':'')+btn('detail','Chi tiết',t.id)+'</div></div>';
  }).join('')||'<p class="muted">Chưa có đội trong danh sách.</p>';
 }
 const current=()=>v47RealRounds.current();
 function editRound(r){
  const c=config(r),locked=!!list(r)?.published||data.marks.some(x=>x.round_id===r.id&&x.official!=null);
  const existing=file(r);
  let doc=existing;
  const d=popup(r.name+' · Thể lệ & nhận bài','<div class="grade-actions">'+original(existing)+'<button type="button" class="btn" data-grade="sources">Nguồn trả lời & thay đổi</button></div>'+
   (locked?'<p>Đã có điểm xác nhận. Rubric đã khóa.</p>':'<label>Nhập lại thể lệ gốc cho vòng này<input type="file" accept="application/pdf" data-rules-pdf></label>')+
   '<div class="grade-editor"></div>');
  const el=d.querySelector('.grade-editor');
  const show=rubric=>editor(el,rubric,async item=>{
   await api({action:'rubric',round:r.id,version:c?.version||0,file:doc?.id,rubric:item,confirmed:true});
   d.close();await refresh(true);
  },null,locked);
  show(c?{...c.rubric,confirmed:!!c.confirmed}:rubricDraft(r.name,r.description));
  d.querySelector('[data-rules-pdf]')?.addEventListener('change',async e=>{
   const pdf=e.target.files[0];if(!pdf)return;
   const out=d.querySelector('.grade-content > [role=alert]');out.textContent='Đang đọc PDF…';el.inert=true;
   try{
    const read=await contestAI.readFile(pdf);
    if(read.partial||!read.pages)throw Error('Cần PDF đủ lớp chữ.');
    doc=await upload(pdf);
    show(rubricDraft(r.name,read.text,read.pageTexts));
    out.textContent='Đã đọc '+doc.name+'. Xác nhận rubric để gắn tệp này.';
   }catch(error){out.textContent=error.message}
   finally{el.inert=false}
  });
 }
 function choose(r,publishing){
  const l=list(r),teams=data.teams;
  const allowed=teams.filter(t=>mark(r,t.id)?.official!=null);
  const chosen=allowed.filter(t=>selected(r,t.id));
  const pending=teams.filter(t=>mark(r,t.id)?.receipt_id&&mark(r,t.id)?.official==null);
  const d=popup(publishing?'Xem trước công bố · '+r.name:final(r)?'Chọn đội vòng cuối':'Chọn đội đi tiếp',
   publishing?'<b>'+chosen.length+' / '+teams.length+' đội được chọn</b><p>'+esc(chosen.map(t=>t.team).join(', ')||'Không chọn đội nào')+'</p>'+
    '<p>Mỗi đội chỉ xem kết quả của mình. '+(final(r)?'Đây là vòng cuối.':'Đội được chọn chỉ nộp bài khi vòng sau mở.')+' Không thể sửa sau công bố.</p>'+
    (pending.length?'<p>Còn '+pending.length+' bài chưa xác nhận điểm.</p>':'')+btn('release','Xác nhận công bố',r.id,true,pending.length>0):
    '<p>Chỉ đội có điểm được BTC xác nhận mới chọn được. Lưu nháp chưa cấp quyền nộp bài.</p>'+
    teams.map(t=>'<label class="grade-actions"><input type="checkbox" value="'+t.id+'" '+(allowed.includes(t)?'':'disabled ')+(selected(r,t.id)?'checked':'')+'> '+esc(t.team)+' · '+fmt(mark(r,t.id)?.official)+'</label>').join('')+
    btn('save-list','Lưu danh sách nháp',r.id,true));
  d.commit=async()=>{
   const selected=[...d.querySelectorAll('input:checked')].map(el=>el.value);
   await api({action:publishing?'publish':'select',round:r.id,version:version(r),revision:l?.revision,selected});
   await refresh(true);d.close();
   toast(publishing?'Đã công bố kết quả vòng thi.':'Đã lưu nháp.');
  };
 }
 async function detail(r,e){
  const x=mark(r,e),c=config(r),released=list(r)?.published;
  const info=await api({action:'detail',round:r.id,entry:e});
  if(current()?.id!==r.id)return;
  const ev=info.evidence,has=!!x?.submission_filename;
  const scores=info.confirmed?.scores;
  const ready=c?.confirmed&&has&&info.receipt===x.receipt_id&&info.version===c.version&&!waiting(x);
  const d=popup(data.teams.find(t=>t.id===e).team+' · '+r.name,
   '<div class="grade-actions">'+original(file(r))+(has?btn('submission',x.submission_filename,e):'')+btn('rubric','Rubric',r.id)+'</div>'+
   '<b>'+label(r,x)+' · '+(c?.confirmed?'Rubric v'+c.version:'Chờ BTC xác nhận rubric')+'</b>'+
   (ev?'<p>'+(ev.usedModel?'Mô hình hỗ trợ tìm đoạn liên quan. ':'')+'Bộ rà theo quy tắc · 50% khi có một dấu hiệu, 80% khi khớp hai dấu hiệu, 90% nếu có thêm đoạn cùng hỗ trợ. BTC kiểm tra và quyết định điểm.</p>':'')+
   '<div class="grade-actions"><b>AI gợi ý · '+fmt(ev?.score)+'</b><b>BTC xác nhận · '+fmt(info.confirmed?.score)+'</b></div>'+
   (c?.rubric.rows||[]).map((row,i)=>{
    const result=ev?.results[i],value=scores?.[i]??result?.points??'';
    return '<section class="grade-evidence"><div class="grade-actions"><b>'+esc(row.label)+' · '+(result?.points??'—')+'/'+row.weight+'</b>'+
     (ready?'<label>BTC <input type="number" min="0" max="'+row.weight+'" step="1" data-score="'+i+'" value="'+value+'" '+(released?'disabled':'')+'></label>':'')+'</div>'+
     '<p class="small muted">'+esc(row.description)+(row.page?' · Thể lệ tr. '+row.page:'')+'</p>'+
     (result?'<p>'+esc(result.note)+'</p>'+(result.quote?'<blockquote>'+esc(result.quote)+'</blockquote><small>'+esc(x.submission_filename)+(result.sourcePage?' · tr. '+result.sourcePage:'')+'</small>':''):'')+'</section>';
   }).join('')+
   (!released&&has&&c?.confirmed&&!waiting(x)&&(!ev||x.state==='manual')?btn('retry','Thử lại',e):'')+
   (ready&&!released?'<div class="grade-actions"><b data-sum></b>'+btn('confirm','Xác nhận điểm',e,true)+'</div>':''));
  const fields=[...d.querySelectorAll('[data-score]')];
  const read=()=>fields.map(el=>el.value===''?null:Number(el.value));
  function sum(){const node=d.querySelector('[data-sum]');if(node)node.textContent=read().includes(null)?'Cần điền đủ điểm':'Tổng BTC '+read().reduce((a,b)=>a+b,0)+'/100'}
  d.addEventListener('input',sum);sum();
  d.commit=async action=>{
   await api({action,round:r.id,entry:e,version:c.version,receipt:x.receipt_id,scores:read()});
   d.close();await refresh(true);toast(action==='retry'?'Đã yêu cầu rà lại.':'Đã xác nhận điểm.');
  };
 }
 async function act(b){
  const op=b.dataset.grade,key=b.dataset.ref,d=b.closest('dialog');
  if(op==='close')return d.close();
  if(op==='original'){
   const f=s.page==='create'?s.draft.aiRules.file:file(current());
   return preview(base+'/'+key,f?.name||'the-le.pdf');
  }
  const el=b.closest('.grade-editor');
  if(el){
   const {r,draw,onSave}=editors.get(el);
   if(op==='confirm-rubric'){
    if(!valid(r))return;
    await onSave({...r,confirmed:true});r.confirmed=true;status(el);return;
   }
   if(op==='remove')r.rows.splice(Number(key),1);
   if(op==='add'&&r.rows.length<15)r.rows.push({label:'',description:'',weight:1});
   change(el);draw();return;
  }
  if(op==='reload')return refresh(true);
  const r=current();if(!r)return;
  if(op==='sources'){d.close();return contestAI.open('rules',b)}
  if(op==='submission')return preview(endpoint(r,key),mark(r,key).submission_filename);
  if(op==='detail')return detail(r,key);
  if(op==='rubric'||op==='select'||op==='publish'){
   if(!data)await refresh();
   if(!data||key!==current()?.id)throw Error('Hãy tải lại danh sách.');
   if(d)d.close();
   if(op==='rubric')return editRound(r);
   return choose(r,op==='publish');
  }
  if(d?.commit)await d.commit(op);
 }
 document.addEventListener('click',event=>{
  const b=event.target.closest('[data-grade]');if(!b||b.disabled)return;
  event.preventDefault();event.stopImmediatePropagation();b.disabled=true;
  act(b).catch(error=>{
   const out=b.closest('.grade-editor')?.querySelector('[role=alert]')||b.closest('dialog')?.querySelector('.grade-content > [role=alert]');
   if(out)out.textContent=error.message;else toast(error.message);
  }).finally(()=>{b.disabled=false;const el=b.closest('.grade-editor');if(el)status(el)});
 },true);
 const teams=()=>data?.teams;
 const snapshot=()=>data;
 return {creator,parse,upload,published,preview,observe,stages,roster,eligible,warn,refresh,teams,snapshot};
}
