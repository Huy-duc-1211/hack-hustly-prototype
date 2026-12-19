import {fillCreatorChoices} from './ai-choices.mjs';
import {rubricDraft} from '../../features/grading-rubric.mjs';
import {installGrading} from './grading.mjs';

// Inserted into the existing v47 closure, after its checksum has been verified.
export default function addContestAI(source){
 function once(from,to){
  if(source.split(from).length!==2)throw Error('Unexpected v47 AI integration point: '+from.slice(0,55));
  source=source.replace(from,()=>to);
 }
 once("function createAction(a,v,b){","const grading=("+installGrading.toString()+")("+rubricDraft.toString()+");\nconst contestAI=("+install.toString()+")("+fillCreatorChoices.toString()+");\nfunction createAction(a,v,b){");
 // Distinguish a missing imported time from v47's untouched 23:59 default.
 once("esc(v[id+'Time']||'23:59')","esc(v[id+'Time']??'23:59')");
 const readBasic="const v=s.draft=createReadBasic(), d=v.details;";
 once(readBasic,readBasic+"\n   if(el.type==='time'&&id)(v.editedTimes??={})[id]=!!el.value;\n   if(el.type==='checkbox'&&id==='v47-round-workflow')v.roundWorkflowEdited=true;");
 once(" assist();modal();nbRefresh();"," if(!contestAI.keepOpen())assist();modal();nbRefresh();");
 once("v47EventBridge?.decorate();","v47EventBridge?.decorate();contestAI.decorate();");
  once("if(action==='etab'&&!['overview','teams','team','rounds','announcements','discussion','coming','results','apply'].includes(value))return true;",
   "if(action==='etab'&&!['overview','teams','team','rounds','announcements','discussion','coming','results','apply'].includes(value)&&!(value==='ai-chat'&&contestAI.canAskInPool()))return true;");
  once("const poolIsTab=k=>['teams','team','rounds','announcements','discussion','coming','results'].includes(k);",
   "const poolIsTab=k=>['teams','team','rounds','announcements','discussion','coming','results','ai-chat'].includes(k);");
  once(" const i=poolTabs.find(([k])=>k===s.tab)||poolTabs[0], organizer=s.role==='organizer';",
   " const shownTabs=contestAI.canAskInPool()?[...poolTabs,['ai-chat','Hỏi đáp']]:poolTabs;\n const i=shownTabs.find(([k])=>k===s.tab)||shownTabs[0], organizer=s.role==='organizer';");
  once("?[...poolTabs,['results','Results']]:poolTabs).map(",
   "?[...shownTabs,['results','Results']]:shownTabs).map(");
  once("+management+metadata+brief+'<section class=\"pool-tab-panel\"",
   "+management+metadata+(i[0]==='ai-chat'?'':brief)+'<section class=\"pool-tab-panel\"");
  once("'+visitor+main+'</section></div><div class=\"pool-support\">",
   "'+(i[0]==='ai-chat'?'':visitor)+main+'</section></div><div class=\"pool-support\">");
  once(" }else if(s.tab==='discussion'){\n main=discussView();",
   " }else if(s.tab==='ai-chat'&&contestAI.canAskInPool()){\n main='<section id=\"ai-workspace\" aria-labelledby=\"ai-chat-title\" data-no-i18n></section>';\n }else if(s.tab==='discussion'){\n main=discussView();");
  const hostTab=" const tab=adminTabs.some(x=>x[0]===s.tab)?s.tab:'overview';";
 once(hostTab," const tab=contestAI.hostInboxActive()?'ai-inbox':adminTabs.some(x=>x[0]===s.tab)?s.tab:'overview';");
 once(" if(tab==='overview'){\n main=hostOverviewMarkup(c,t);",
  " if(tab==='ai-inbox'){main=contestAI.hostInboxMarkup();}\n else if(tab==='overview'){\n main=hostOverviewMarkup(c,t);");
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

function install(fillChoices){
 const field=id=>document.getElementById('ai-'+id);
 const overlay=()=>document.getElementById('assistant');
 const panel=()=>field('workspace')||overlay();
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
 let text='',pages=0,partial=false;const pageTexts=[];
 if(/\.pdf$/i.test(f.name)){
   const pdf=await import('/v47/pdfjs/pdf.min.mjs');
   pdf.GlobalWorkerOptions.workerSrc=new URL('/v47/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
   const doc=await pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;
   try{
    pages=doc.numPages;if(pages>80)throw Error('Tệp quá dài, giới hạn 80 trang.');
    for(let i=1;i<=pages;i++){
     const p=await doc.getPage(i),data=await p.getTextContent();
     const page=data.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();if(!page)partial=true;
     pageTexts.push(page);text+=page+'\n';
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
 return {text:text.trim(),pages,partial,name:f.name,pageTexts};
}

 async function importDraft(b){
  const status=field('import-state');
  if(!status||b.disabled)return;
  const files=Array.from($('#createImportFiles').files), share=field('use-source').checked;
  const parts=[$('#createImportText').value.trim()];
  b.disabled=true;status.textContent='Đang đọc thể lệ…';
  try{
   if(files.length>3)throw Error('Chọn tối đa 3 tài liệu mỗi lần.');
   let original;
   for(const f of files){
    const page=await readFile(f);
    if(page.pages&&!original)original={file:f,pages:page.pageTexts};
    if(page.partial)throw Error('Có trang không đọc được. Vui lòng dán phần chữ đầy đủ trước khi nhập.');
    parts.push(page.text);
   }
   const text=parts.filter(Boolean).join('\n');
   if(!text||text.length>110000)throw Error('Chọn tệp hoặc nhập tối đa 110.000 ký tự.');
   const parsed=await api('/api/ai/extract',{text});
   if(!status.isConnected)return;
   const file=original?await grading.upload(original.file):null;
   if(!status.isConnected)return;
   createEditBase();
   const draft=s.draft||emptyCompetitionDraft();
   const v=createApplyPastedText(draft,text).values,d=v.details;
   for(const k of ['title','org'])if(!v[k]&&parsed[k])v[k]=parsed[k].slice(0,160);
   // The v47 paste helper only sees the first physical line. Complete that
   // prefix from the API only when the field was empty before this import.
   const complete=(before,current,full,limit)=>{
    if(before||!full)return current;
    const prefix=(current||'').trim().replace(/\s+/g,' ');
    return full.startsWith(prefix)?full.slice(0,limit):current;
   };
   v.desc=complete(draft.desc,v.desc,parsed.desc,5000);
   d.createLocation=complete(draft.details?.createLocation,d.createLocation,parsed.location,160);
   const options=selector=>$$('#create-basic '+selector).filter(el=>!el.disabled&&el.value).map(el=>el.value);
   fillChoices(d,parsed.choices,{
    category:options('#createCategory option'),subcategories:createCategoryDetails,
    type:options('#createType option'),host:options('[name=createHost]'),audience:options('[name=createAudience]')
   });
   if(parsed.sizes&&!d.createTeamSizeEdited&&v.min===1&&v.max===1){
    [v.min,v.max]=parsed.sizes;d.createTeamSizeEdited=true;
   }
   const date=(target,key,at)=>{
    const time=key+'Time';
    if(target[key]&&(target[time]||target[key]!==at?.date))return;
    if(at&&!target[key])target[key]=at.date;
    if(v.editedTimes?.[time]||(target[time]&&target[time]!=='23:59'))return;
    target[time]=at?.time||'';
   };
   date(d,'createAppStart',parsed.start);date(d,'createAppEnd',parsed.deadline);
   date(d,'createDateStart',parsed.eventStart);date(d,'createDateEnd',parsed.eventEnd);
   if(!d.createSite&&parsed.site)d.createSite=hostRegLink(parsed.site);
   for(const [i,r] of parsed.rounds.slice(0,8).entries()){
    const x=v.rounds[i]??={};
    if(x.name&&x.name!==r.name)continue;
    x.name||=r.name;x.desc||=r.desc.slice(0,5000);
    date(x,'cRoundStart'+i,r.start);date(x,'cRoundEnd'+i,r.end);
   }
   // A plain list of rounds can still use one final submission. Only apply an
   // explicit rule for separate submissions, never overriding the checkbox.
   const folded=text.normalize('NFD').replace(/[\u0300-\u036f]/gu,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/\s+/gu,' ');
   const separate=/\b(?:(?:hai|[2-8]|moi) vong (?:(?:nhan (?:bai|ho so) (?:va )?)?xet (?:duyet )?rieng|nhan (?:bai|ho so) rieng)|each round has (?:its own |separate )submission)\b/u.test(folded);
   const importedRounds=parsed.rounds.slice(0,8);
   if(separate&&!v.roundWorkflowEdited&&importedRounds.length>=2&&importedRounds.every((r,i)=>v.rounds[i]?.name===r.name))v.roundWorkflow=true;
   for(const [i,p] of (parsed.prizes||[]).entries()){
    const x=v.prizes[i]??={};
    x.name||=p.name?.slice(0,255)||'';x.desc||=p.desc?.slice(0,1500)||'';
   }
   for(const [i,c] of (parsed.contacts||[]).entries()){
    const x=v.contacts[i]??={};
    x.name||=c.name?.slice(0,25)||'';x.role||=c.role?.slice(0,40)||'';
    if(!x.social&&c.social)x.social=hostRegLink(c.social);
   }
   v.aiRules={source:share?text:'',parsed,file,rubrics:grading.parse(v.rounds,text,original?.pages)};
   s.draft=v;s.createImportText='';s.createImportURL='';dialog='';render();
   const close=creatorDateMoment(d.createAppEnd,d.createAppEndTime);
   toast(Number.isFinite(close)&&close<=Date.now()
    ?'Đã điền từ thể lệ. Hạn đăng ký đã qua; hãy cập nhật các mốc trước khi đăng.'
    :'Đã điền các mục tìm thấy. BTC kiểm tra trước khi đăng.');
  }catch(e){status.textContent=e.message}
  finally{b.disabled=false}
 }
 async function published(id,v){
  if(!v.aiRules)return true;
  const path='/api/competitions/'+id;
  const results=await Promise.allSettled([grading.published(path,v,api),v.aiRules.source?api(path+'/ai/rules',{source:v.aiRules.source}):null]);
  return results.every(x=>x.status==='fulfilled');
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
  grading.warn(v,p);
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
 let participantChat=false;
 let impact=null,impactRequest=0,unread=null;
 const launchTitle='Hỏi đáp về cuộc thi';
 const launcher=()=>field('launcher');
 const launchCSS=`
#ai-launcher{position:fixed;z-index:9;right:max(18px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + var(--ai-launch-rise,0px));display:grid;place-items:center;width:54px;height:54px;padding:0;border:1px solid #549775;border-radius:50%;background:#246746;color:#fff;box-shadow:0 5px 18px #0004;cursor:pointer;touch-action:manipulation}
#ai-launcher:hover{background:#1d5739}
#ai-launcher:focus-visible{outline:3px solid #71db9d;outline-offset:3px}
#ai-launcher svg{width:24px;height:24px}
#ai-launch-count{position:absolute;top:-3px;right:-4px;min-width:18px;padding:2px 4px;border-radius:100px;background:#e4f7e8;color:#173624;font:700 10px/14px system-ui,sans-serif;text-align:center}
@media(max-width:640px){#ai-launcher{right:max(12px,env(safe-area-inset-right));bottom:calc(max(14px,env(safe-area-inset-bottom)) + var(--ai-launch-rise,0px));width:46px;height:46px}}
`;
 let placePending=false;
 function scheduleLauncher(){
  if(!launcher()||placePending)return;
  placePending=true;
  requestAnimationFrame(()=>{
   placePending=false;
   const b=launcher();if(!b)return;
   const box=b.getBoundingClientRect();
   const prior=parseFloat(b.style.getPropertyValue('--ai-launch-rise'))||0;
   const bottom=box.bottom+prior,top=box.top+prior;
   let rise=0;
   // Keep a single floating control without sitting on registration or submission actions.
   const controls=[...document.querySelectorAll('#content .apply-actions button,#content .registration-side .primary,#content .pool-my-card .primary,#content [data-a="confirm-open"],#content [data-a="submit-open"],#content [data-a^="phase-submit-open"],#content form button.primary')]
    .map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right+8>box.left&&r.left-8<box.right)
    .sort((a,b)=>b.top-a.top);
   for(const target of controls)if(top-rise<target.bottom+8&&bottom-rise>target.top-8)rise=bottom-target.top+8;
   b.style.setProperty('--ai-launch-rise',Math.max(0,Math.min(rise,top-8))+'px');
  });
 }
 window.addEventListener('scroll',scheduleLauncher,{passive:true});
 window.addEventListener('resize',scheduleLauncher,{passive:true});
 window.visualViewport?.addEventListener('resize',scheduleLauncher,{passive:true});
 function paintLauncher(){
  const b=launcher();if(!b)return;
  const expanded=String(mode==='ask'&&keepOpen());
  b.setAttribute('aria-label',launchTitle+(unread?' · '+unread+' cập nhật':''));
  b.setAttribute('aria-expanded',expanded);
  b.setAttribute('aria-controls',field('workspace')?'ai-workspace':'assistant');
  field('discussion-entry')?.setAttribute('aria-expanded',expanded);
  const badge=field('launch-count');
  badge.hidden=!unread;
  badge.textContent=unread>99?'99+':unread||'';
 }
 function mountLauncher(){
  $('#content').querySelectorAll('.event-assistant-actions [data-a="ai:participant"], .pool-support [data-a="ai:participant"]')
   .forEach(b=>(b.closest('.pool-support')||b).remove());
  if(!launcher()){
   if(!field('launcher-style')){
    const style=document.createElement('style');style.id='ai-launcher-style';style.textContent=launchCSS;
    document.head.append(style);
   }
   document.body.insertAdjacentHTML('beforeend',
    '<button id="ai-launcher" type="button" data-ai="ask" data-no-i18n aria-controls="assistant" title="'+launchTitle+'">'+
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a7.9 7.9 0 0 1-8 7.8c-1 0-2-.2-2.9-.5L5 20l1.3-3.6A7.6 7.6 0 0 1 4 11.5a8 8 0 0 1 16 0Z"/><path d="M8.5 11.7h.1m3.35 0h.1m3.35 0h.1" stroke-width="2.4"/></svg>'+
    '<span id="ai-launch-count" aria-hidden="true" hidden></span></button>');
  }
  paintLauncher();scheduleLauncher();
 }
 function badge(updates){
  unread=updates.filter(x=>!x.acknowledged_at).length;
  paintLauncher();
 }
 const model=()=>v47EventBridge?.model;
 const canAskInPool=()=>s.page==='event'&&s.role==='participant'&&!!model()?.handle&&!model()?.owner;
 const hostInboxActive=()=>s.page==='host'&&s.tab==='ai-inbox'&&!!model()?.owner;
 const name=id=>model().rounds.find(x=>x.id===id)?.name||(id?'Vòng đã thay đổi':'Toàn cuộc thi');
 const reviewKind=label=>{
  const text=(label||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  const cv=/\b(cv|resume|curriculum vitae|so yeu ly lich)\b/.test(text);
  const proposal=/\b(proposal|de xuat|giai phap|nguyen mau|ke hoach|phuong an|demo|luan cu|pitch|goi von)\b/.test(text);
  return cv===proposal?'':cv?'cv':'proposal';
 };
 const reviewLabel=k=>k==='cv'?'Rà CV bằng AI':k==='proposal'?'Rà proposal bằng AI':'Rà soát bài nộp';
 function hostSelectedRound(){
  if(s.page!=='host'||s.tab!=='teams')return null;
  const m=/^round-(\d+)$/.exec(s.hostRound||'');
  const pos=s.hostRound==='build'?1:m?Number(m[1])-1:0;
  return pos?model().rounds.find(r=>r.position===pos)||model().rounds[pos-1]:null;
 }
 const currentView=()=>s.page+'-'+s.tab+(mode==='review'&&s.page==='host'&&s.tab==='teams'?':'+s.hostRound:'');
 const keepOpen=()=>!!mode&&view===currentView()&&!panel().hidden;
 function close(){
  mode='';ticket++;panel().hidden=true;panel().replaceChildren();
  paintLauncher();
  (origin?.isConnected?origin:launcher())?.focus({preventScroll:true});
 }
 function decorate(){
  if(s.page==='create'){launcher()?.remove();grading.creator();warn();return}
  const m=model();
  if(!m||!m.handle||!['host','event'].includes(s.page)){launcher()?.remove();return}
  if(!keepOpen())mode='';
  if(!m.owner){
   if(s.page!=='event'){launcher()?.remove();return}
   const thread=s.tab==='discussion'?$('#content .pool-discussion'):null;
   if(thread&&!field('discussion-entry'))thread.querySelector('h2')?.insertAdjacentHTML('afterend',
    '<div class="row" data-no-i18n><button id="ai-discussion-entry" type="button" class="btn" data-ai="ask" aria-controls="assistant">Hỏi về cuộc thi</button></div>');
   const workspace=field('workspace');
   if(workspace&&!workspace.dataset.ready){
    workspace.dataset.ready='1';
    overlay().hidden=true;overlay().replaceChildren();
    mode='ask';view=currentView();participantChat=true;scope='';ticket++;
    askChat(m,true);
    void refresh().catch(error=>{if(workspace.isConnected)state(error.message)});
   }
   mountLauncher();
   if(unread===null){
    unread=0;
    const request=inboxRequest;
    call('inbox').then(data=>{if(request===inboxRequest)badge(data.updates||[])}).catch(()=>{unread=null});
   }
   return;
  }
  launcher()?.remove();
  if(m.owner&&s.page==='host'&&s.tab==='info'&&$('#host-info-form')){
   if(comparison===undefined){
    comparison=null;
    call('rules',{scope:'',compareOnly:true}).then(k=>{comparison=k.comparison;warn()}).catch(()=>{comparison=undefined});
   }else warn();
  }
  if(s.page==='host'){
   const menu=$('.adminnav'),ref=menu?.querySelector('.admin-bottom');
   if(ref&&!menu.querySelector('[data-ai="inbox"]')){
    const active=hostInboxActive();
    ref.insertAdjacentHTML('beforebegin','<button type="button" class="navlink'+(active?' active':'')+'" data-ai="inbox" aria-label="Câu hỏi thí sinh"'+(active?' aria-current="page"':'')+'>'+hostShellIcon('help')+'<span class="name" data-no-i18n>Câu hỏi thí sinh</span></button>');
   }
   const inboxPane=field('inbox-pane');
   if(inboxPane&&!inboxPane.dataset.ready){
    inboxPane.dataset.ready='1';
    const key=model().id+':'+model().handle;
    if(inboxOwnerKey!==key){inboxOwnerKey=key;inboxSelected='';inboxDrafts.clear();items=[]}
    if(items.length)renderHostInbox();
    void refresh().catch(error=>{if(inboxPane.isConnected)state(error.message)});
   }
   const form=$('#host-info-form');
   if(form&&!form.querySelector('[data-ai="rules"]'))form.insertAdjacentHTML('beforeend',button('rules','Quản lý nguồn thể lệ'));
   const target=$('.v47-host-round-frame');
   if(target&&!m.roundWorkflow&&!target.querySelector('[data-ai="review"]'))target.insertAdjacentHTML('beforeend',button('review','Rà tài liệu'));
  }
  if(new URLSearchParams(location.search).has('rules-retry')){
   toast('Đã đăng cuộc thi. Chưa lưu được thể lệ, hãy nhập lại ở mục Đối chiếu thể lệ.');
   history.replaceState(null,'',location.pathname);
  }
 }
 function options(all,choose=false){
  return '<label>Phạm vi<select id="ai-scope">'+(all?'<option value="">Toàn cuộc thi</option>':choose?'<option value="">Chọn vòng thi</option>':'')+
   model().rounds.map(r=>'<option value="'+esc(r.id)+'" '+(scope===r.id?'selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select></label>';
 }
 function shell(title,html){
  const el=panel();
  el.innerHTML='<div class="stack" data-no-i18n><div class="titleline"><h2>'+title+'</h2>'+button('close','Đóng')+'</div>'+
   html+'<p class="small" id="ai-state" aria-live="polite"></p></div>';
  el.hidden=false;el.scrollTop=0;
 }
 const chatStyles=`<style>
 #assistant:has(.ai-chat-shell){width:min(484px,calc(100vw - 24px));padding:0;overflow:hidden}
 #ai-workspace{width:100%;min-width:0}
 #ai-workspace .ai-chat-shell{height:clamp(340px,68dvh,760px);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.ai-chat-shell{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;text-align:left;--ai-bubble:#34333b;--ai-my-bubble:#23573e;--ai-my-text:#fff;--ai-surface:#24232a;font-size:14px}
:root[data-theme=light] .ai-chat-shell{--ai-bubble:#f0eff2;--ai-my-bubble:#d9f4e4;--ai-my-text:#183e28;--ai-surface:#fff}
.ai-chat-header,.ai-chat-composer{padding:14px 17px;background:var(--ai-surface)}
.ai-chat-header{border-bottom:1px solid var(--line)}
#assistant .ai-chat-header h2{margin:0;font-size:18px}
.ai-chat-header .titleline{flex-wrap:nowrap}
.ai-chat-header .titleline>div{min-width:0;overflow-wrap:anywhere}
.ai-chat-header .btn,.ai-chat-composer .btn{min-height:44px;flex:none}
.ai-chat-scroll{overflow:auto;overscroll-behavior:contain;padding:14px 16px}
.ai-chat-messages{display:grid;gap:10px;min-width:0}
.ai-chat-turn{display:grid;gap:8px}
.ai-chat-bubble{justify-self:start;max-width:94%;min-width:0;width:fit-content;padding:9px 12px;background:var(--ai-bubble);border-radius:14px 14px 14px 4px;overflow-wrap:anywhere}
.ai-chat-bubble.is-user{justify-self:end;border-radius:14px 14px 4px 14px;background:var(--ai-my-bubble);color:var(--ai-my-text)}
.ai-chat-sender{display:block;font-size:11px;font-weight:750;margin-bottom:3px}
.ai-chat-bubble p{font-size:inherit;line-height:1.45}
.ai-chat-bubble .small,.ai-chat-composer .small{font-size:12px}
.ai-chat-bubble details{font-size:12px;margin-top:5px}
.ai-chat-answer:empty,.ai-chat-updates:empty,#ai-state:empty{display:none}
.ai-chat-history{margin-bottom:12px}
.ai-chat-history>summary{padding-block:8px}
.ai-chat-history #ai-history{gap:10px}
.ai-chat-history .btn{justify-self:start}
.ai-chat-composer{border-top:1px solid var(--line)}
.ai-chat-composer>div{display:flex;align-items:flex-end;gap:8px}
.ai-chat-composer textarea{min-height:48px;max-height:120px;margin:0;min-width:0;resize:vertical;padding:10px;font-size:16px}
@media(max-width:560px){#assistant:has(.ai-chat-shell){inset:8px;width:auto}}
</style>`;
 const bubble=(sender,body,own='')=>'<div class="ai-chat-bubble '+own+'"><b class="ai-chat-sender">'+sender+'</b>'+body+'</div>';
 const studentChats=new Map();
 let turnSerial=0;
 function studentTurns(){
  const m=model(),key=m.id+':'+m.handle;
  if(!studentChats.has(key))studentChats.set(key,[]);
  return studentChats.get(key);
 }
 function studentTurnMarkup(turn){
  return '<article class="ai-chat-turn">'+bubble('Bạn',para(turn.question),'is-user')+
   '<div id="ai-turn-'+turn.id+'" class="ai-chat-answer">'+turn.reply+'</div></article>';
 }
 function askChat(m,inline=false){
  const el=panel();
  el.innerHTML=chatStyles+'<div class="ai-chat-shell" data-no-i18n>'+
   '<header class="ai-chat-header"><div class="titleline"><div><h2 id="ai-chat-title">Hỏi về cuộc thi</h2>'+
   small(m.contest?.title||s.c?.title||'Trợ lý cuộc thi')+'</div>'+(inline?'':button('close','Đóng'))+'</div></header>'+
   '<div class="ai-chat-scroll" id="ai-chat-scroll">'+
   '<div id="ai-updates" class="stack ai-chat-updates"></div>'+
   '<details class="ai-chat-history"><summary>Phản hồi từ BTC</summary><div class="stack">'+
   button('refresh','Tải lại')+'<div class="stack" id="ai-history"></div></div></details>'+
   '<div id="ai-chat-messages" class="ai-chat-messages" role="log" aria-label="Cuộc trò chuyện">'+
   bubble('Trợ lý AI',para('Bạn muốn hỏi gì về cuộc thi này? Mình có thể giúp bạn xem thể lệ, hạn đăng ký và cách nộp bài.'))+studentTurns().map(studentTurnMarkup).join('')+
   '</div></div><div class="ai-chat-composer">'+small('Câu hỏi cần xác nhận có thể được gửi đến BTC cùng tên tài khoản. Đừng nhập thông tin nhạy cảm.')+
   '<div><textarea id="ai-question" rows="2" maxlength="800" aria-label="Câu hỏi" placeholder="Nhập câu hỏi…"></textarea>'+
   button('send','Gửi','','primary')+'</div><p class="small" id="ai-state" aria-live="polite"></p></div></div>';
  el.hidden=false;
  const scroll=field('chat-scroll');
  if(scroll)scroll.scrollTop=scroll.scrollHeight;
 }
 const state=t=>{if(field('state'))field('state').textContent=t};
 const inboxStyle=`<style>
.ai-host-inbox{min-width:0;padding:0 0 20px}
.ai-host-inbox-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:20px}
.ai-host-inbox-head h2{font-size:clamp(22px,3vw,32px);margin:0 0 8px}
.ai-host-inbox-head .btn{flex:none}
.ai-host-inbox-grid{display:grid;grid-template-columns:minmax(220px,28%) minmax(0,1fr);gap:16px;align-items:start}
.ai-host-inbox .ai-inbox-list,.ai-host-inbox .ai-inbox-thread{min-width:0;padding:16px;border:1px solid var(--org-line,var(--line));border-radius:16px;background:var(--org-panel,var(--bg))}
.ai-inbox-list h3{margin:0 0 4px}
.ai-inbox-list #ai-inbox-choices{display:grid;gap:7px;overflow:auto;max-height:65dvh;margin-top:12px}
.ai-inbox-choice{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;width:100%;padding:10px 11px;color:inherit;background:transparent;border:1px solid var(--org-line,var(--line));border-radius:10px;text-align:left;font:inherit;cursor:pointer;min-width:0}
.ai-inbox-choice[aria-pressed=true]{background:color-mix(in srgb,currentColor 7%,transparent);border-color:color-mix(in srgb,currentColor 35%,transparent)}
.ai-inbox-choice .ai-inbox-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:720}
.ai-inbox-choice .ai-inbox-label{font-size:11px;white-space:nowrap;color:var(--org-nav-sub,var(--sub))}
.ai-inbox-choice .ai-inbox-preview{grid-column:1/-1;min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:13px;overflow-wrap:anywhere}
.ai-inbox-thread{min-height:320px}
.ai-inbox-thread-head{display:grid;gap:3px;padding-bottom:12px;border-bottom:1px solid var(--org-line,var(--line));margin-bottom:14px}
.ai-inbox-thread-head h3{overflow-wrap:anywhere;font-size:18px}
.ai-inbox-transcript{display:grid;gap:10px;margin-bottom:16px}
.ai-inbox-msg{justify-self:start;max-width:min(85%,680px);background:color-mix(in srgb,currentColor 7%,transparent);border-radius:12px 12px 12px 3px;padding:10px 13px;overflow-wrap:anywhere}
.ai-inbox-msg.is-reply{justify-self:end;border-radius:12px 12px 3px 12px;background:color-mix(in srgb,#31a66b 19%,transparent)}
.ai-inbox-msg b{display:block;font-size:12px;margin-bottom:4px}
.ai-inbox-compose{display:grid;gap:8px}
.ai-inbox-compose textarea{width:100%;min-height:112px}
.ai-inbox-compose .btn{justify-self:start}
.ai-host-inbox #ai-state:empty{display:none}
@media(max-width:760px){.ai-host-inbox-grid{grid-template-columns:minmax(0,1fr)}.ai-inbox-list #ai-inbox-choices{max-height:36dvh}.ai-inbox-msg{max-width:95%}}
</style>`;
 let inboxOwnerKey='',inboxSelected='';
 const inboxDrafts=new Map();
 const requester=item=>typeof item.display_name==='string'&&item.display_name.trim()?item.display_name.trim():item.handle?'@'+item.handle:'Thí sinh';
 function hostInboxMarkup(){
  return inboxStyle+'<section id="ai-inbox-pane" class="ai-host-inbox" aria-labelledby="ai-inbox-title" data-no-i18n>'+
   '<header class="ai-host-inbox-head"><div><h2 id="ai-inbox-title" tabindex="-1">Câu hỏi thí sinh</h2>'+
   small('Hộp thư riêng của ban tổ chức. Chỉ hiện câu hỏi đã chuyển tới BTC.')+'</div>'+button('refresh','Tải lại')+'</header>'+
   '<div class="ai-host-inbox-grid"><aside class="ai-inbox-list"><h3>Danh sách câu hỏi</h3>'+
   '<div id="ai-inbox-count" class="small muted" aria-live="polite"></div>'+
   '<div id="ai-inbox-choices" role="group" aria-label="Câu hỏi đã chuyển"></div></aside>'+
   '<section class="ai-inbox-thread" aria-label="Cuộc trò chuyện riêng"><div id="ai-history" class="stack" aria-busy="true">'+
   small('Đang tải câu hỏi…')+'</div></section></div><p id="ai-state" class="small" aria-live="polite"></p></section>';
 }
 function replyControls(item){
  const {id,reply,faq}=item;
  if(!reply)return '<div class="ai-inbox-compose">'+
   '<textarea maxlength="1800" id="ai-'+id+'" aria-label="Phản hồi riêng" placeholder="Phản hồi riêng cho người hỏi">'+esc(inboxDrafts.get(id)||'')+'</textarea>'+
   button('reply','Gửi phản hồi',id,'primary')+'</div>';
  if(item.revoked_at)return small('Đã thu hồi khỏi kho trả lời.');
  if(item.approved_at)return small('Đã duyệt đến '+new Date(item.expires_at).toLocaleDateString('vi-VN')+' nếu thể lệ còn hiệu lực.')+button('revoke','Thu hồi',id);
  if(faq?.reason)return small(faq.reason);
  if(!faq)return '';
  return '<details><summary>Duyệt cho câu hỏi tương tự</summary>'+para(faq.q)+para(faq.a)+small('Chỉ duyệt thông tin dùng chung, không có tên đội hoặc dữ liệu riêng. Hiệu lực 30 ngày trong phạm vi này.')+button('approve','Duyệt dùng chung',id)+'</details>';
 }
 function renderHostInbox(){
  const out=field('history'),choices=field('inbox-choices'),count=field('inbox-count');
  if(!hostInboxActive()||!out||!choices||!count)return;
  if(!items.some(item=>item.id===inboxSelected))inboxSelected=items[0]?.id||'';
  const item=items.find(x=>x.id===inboxSelected);
  count.textContent=items.filter(x=>!x.reply).length+' đang chờ · '+items.filter(x=>x.reply).length+' đã trả lời';
  const scroll=choices.scrollTop;
  choices.innerHTML=items.map(x=>'<button type="button" class="ai-inbox-choice" data-ai="inbox-ticket" data-key="'+esc(x.id)+
   '" aria-pressed="'+String(x.id===inboxSelected)+'"><span class="ai-inbox-name">'+esc(requester(x))+
   '</span><span class="ai-inbox-label">'+(x.reply?'Đã trả lời':'Đang chờ')+'</span><span class="ai-inbox-preview">'+esc(x.question)+'</span></button>').join('');
  choices.scrollTop=scroll;
  const stamp=item?.created_at?new Date(item.created_at).toLocaleString('vi-VN'):'';
  out.innerHTML=item?'<header class="ai-inbox-thread-head"><h3 id="ai-inbox-thread-title" tabindex="-1">'+esc(requester(item))+'</h3>'+
   small(name(item.scope)+(stamp?' · '+stamp:''))+'</header><div class="ai-inbox-transcript">'+
   '<div class="ai-inbox-msg"><b>'+esc(requester(item))+'</b>'+para(item.question)+'</div>'+
   (item.reply?'<div class="ai-inbox-msg is-reply"><b>Ban tổ chức · Phản hồi riêng</b>'+para(item.reply)+'</div>':'')+
   '</div>'+replyControls(item):small('Chưa có câu hỏi chuyển tới BTC.');
  out.setAttribute('aria-busy','false');
 }
 function historyHTML(rows){
  return rows.map(item=>{
   const {id,question,reply,faq}=item;
   if(participantChat)return '<article class="ai-chat-turn">'+bubble('Bạn',para(question),'is-user')+
    bubble('Ban tổ chức',reply?para(reply):small('Đang chờ BTC phản hồi.'))+'</article>';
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
  if(out.closest('#ai-inbox-pane')&&hostInboxActive()){
   if(data.owner!==true)throw Error('Không có quyền xem hộp thư ban tổ chức.');
   for(const [id,draft] of drafts)inboxDrafts.set(id.slice(3),draft);
   items=data.items;renderHostInbox();
   if(focus)document.getElementById(focus)?.focus({preventScroll:true});
   return;
  }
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
  if(which==='inbox'&&model()?.owner&&s.page==='host'){
   mode='';ticket++;participantChat=false;
   if(!hostInboxActive())v47EventBridge.navigate('host','ai-inbox');
   field('inbox-title')?.focus({preventScroll:true});
   return;
  }
  if(which==='ask'&&mode==='ask'&&keepOpen()){
   origin=b;field('question')?.focus();return;
  }
  origin=b;mode=which;view=currentView();
  const m=model();
  participantChat=which==='ask'&&!m.owner;
  scope=participantChat?'':(m.owner?hostSelectedRound()?.id:s.tab==='rounds'?v47RealRounds.selected()?.id:'')||'';
  kind='';
  if(which==='ask'||which==='inbox'){
   const ask=which==='ask';
   if(participantChat)askChat(m);
   else shell(ask?'Hỏi về cuộc thi':'Câu hỏi thí sinh',
    (ask?'<div id="ai-updates" class="stack"></div>'+options(true)+'<textarea id="ai-question" rows="3" maxlength="800" aria-label="Câu hỏi" placeholder="Ví dụ, đội 3 người có đủ điều kiện không?"></textarea>'+
     small('Câu chưa rõ được chuyển cho BTC cùng tên tài khoản. Hệ thống ghi nhận chủ đề AI đã trả lời để báo lại khi có thay đổi. Không nhập thông tin nhạy cảm.')+
     button('send','Gửi câu hỏi','','primary')+'<div id="ai-result" aria-live="polite"></div>':'')+
     '<div class="titleline"><h3>'+(ask?'Phản hồi từ BTC':'Hộp thư')+'</h3>'+button('refresh','Tải lại')+'</div><div class="stack" id="ai-history"></div>');
   paintLauncher();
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
  const scopeKind=scope?reviewKind(name(scope)):'';
  shell(rules?'Đối chiếu thể lệ':reviewLabel(scopeKind),options(rules,!rules)+'<div class="stack" id="ai-tools">Đang đọc tiêu chí…</div>');
  if(!rules&&!scope){
   field('tools').textContent=model().rounds.length?'Chọn vòng cần rà để xem đúng bài nộp và tiêu chí.':'Cần tạo vòng thi trước khi rà soát.';
   return;
  }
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
  if(!kind)kind=scopeKind||reviewKind(kb.description)||'cv';
  const data=await call('scores',{scope,kind});
  if(t!==ticket||!field('tools'))return;
  files=data.list;
  const hasPdf=files.some(x=>x.filename);
  field('tools').innerHTML='<label>Loại hồ sơ<select id="ai-kind"><option value="cv">CV</option><option value="proposal" '+(kind==='proposal'?'selected':'')+'>Proposal</option></select></label>'+
   '<details><summary>Tiêu chí vòng thi</summary>'+para(kb.description||'Chưa có tiêu chí.')+button('rules-scope','Bổ sung thể lệ')+'</details>'+
   (hasPdf?'':small('Chưa có bài nộp PDF ở vòng đã chọn. Có thể thử rà một tài liệu riêng bên dưới.'))+
   (files.length?'<label>Điểm gợi ý tối thiểu<input type="number" min="0" max="100" id="ai-min" placeholder="Tất cả"></label><div class="stack" id="ai-files"></div>':'')+
   '<details '+(hasPdf?'':'open')+'><summary>Kiểm tra một tài liệu riêng</summary>'+small('Chỉ BTC xem được. Kết quả thử không ghi vào hồ sơ.')+fileBox+'<textarea id="ai-text" rows="4" placeholder="Hoặc dán nội dung"></textarea>'+button('check','Rà soát tài liệu')+'</details>'+
   (kb.model?'<label><input type="checkbox" id="ai-semantic"> Gửi các đoạn đã lọc sang Workers AI để tìm thêm bằng chứng</label>':'')+
   '<div id="ai-report" class="stack" aria-live="polite"></div>'+small('Điểm phản ánh mức độ tìm thấy bằng chứng. BTC kiểm tra tài liệu gốc và tự quyết định duyệt đội.');
  renderFiles();
 }
 function renderFiles(){
  if(!field('files'))return;
  const floor=field('min').value;
  field('files').innerHTML=files.filter(x=>!floor||(x.score!=null&&x.score>=Number(floor))).map(x=>
   '<div class="titleline"><span>'+esc(x.team)+' · '+(x.score==null?'Chưa có điểm':x.score+'/100')+(x.manual?' · Cần xem lại':'')+'</span>'+
   (x.filename?button('check',reviewLabel(kind),x.id):'<small>Bài dạng link</small>')+'</div>').join('')||small('Không có bài phù hợp.');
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
  if(action==='review-scope'||action==='rules-scope'){mode=action.split('-')[0];view=currentView();return toolsView()}
  if(action==='check')return check(key);
  if(action==='send'){
   if(participantChat){
    const input=field('question'),question=input.value.trim();
    if(!question){state('Nhập câu hỏi trước khi gửi.');input.focus();return}
    const log=field('chat-messages'),scroll=field('chat-scroll');
    const turns=studentTurns(),turn={id:++turnSerial,question,reply:bubble('Trợ lý AI',para('Đang tra cứu…'))};
    turns.push(turn);
    if(turns.length>25)turns.shift();
    log.insertAdjacentHTML('beforeend',studentTurnMarkup(turn));
    while(log.children.length>26)log.children[1].remove();
    scroll.scrollTop=scroll.scrollHeight;
    function paintTurn(){
     const out=field('turn-'+turn.id),activeScroll=field('chat-scroll');
     if(!out?.isConnected||!keepOpen())return false;
     out.innerHTML=turn.reply;activeScroll.scrollTop=activeScroll.scrollHeight;
     return true;
    }
    try{
     const a=await call('ask',{scope:'',question});
     const body=a.queued===true&&!a.partial?
      (a.duplicate?'Câu hỏi này đã được gửi tới ban tổ chức trước đó. Bạn có thể xem ở mục Phản hồi từ BTC.':'Mình chưa có đủ thông tin để trả lời câu này. Mình đã chuyển câu hỏi cho ban tổ chức nhé.'):(a.body||'Chưa có câu trả lời. Bạn thử lại nhé.');
     turn.reply=bubble('Trợ lý AI',para(body)+
      (a.source&&(!a.queued||a.partial)?small('Nguồn · '+a.source):'')+
      (a.queued===true?small(a.duplicate?'Đã gửi trước đó':'Đã chuyển tới BTC'):'')+
      (a.quote&&a.quote!==a.body?'<details><summary>Xem căn cứ</summary>'+para(a.quote)+'</details>':''));
     if(input.isConnected&&input.value.trim()===question)input.value='';
     if(paintTurn()&&a.queued===true)await refresh().catch(()=>state('Chưa tải được phản hồi từ BTC. Bạn có thể chọn Tải lại.'));
    }catch(error){
     turn.reply=bubble('Trợ lý AI',para('Chưa xác nhận được việc gửi câu hỏi. '+error.message));
     paintTurn();
    }
    return;
   }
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
  if(action==='inbox-ticket'&&hostInboxActive()&&items.some(q=>q.id===key)){
   inboxSelected=key;renderHostInbox();
   const heading=field('inbox-thread-title');
   heading?.focus({preventScroll:true});
   if(matchMedia('(max-width:760px)').matches)heading?.scrollIntoView({block:'nearest'});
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
   if(e.key==='Escape'&&keepOpen()&&!field('workspace')){e.stopImmediatePropagation();close()}
  if(participantChat&&keepOpen()&&e.target===field('question')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){
   e.preventDefault();e.stopImmediatePropagation();panel().querySelector('[data-ai="send"]').click();
  }
 },true);
 document.addEventListener('input',e=>{
  if(hostInboxActive()&&e.target.matches('#ai-inbox-pane textarea'))inboxDrafts.set(e.target.id.slice(3),e.target.value);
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
return {decorate,published,importDraft,keepOpen,readFile,open,hostInboxActive,hostInboxMarkup,canAskInPool};
}
