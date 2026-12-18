
const params=new URLSearchParams(typeof location==='undefined'?'':location.search);
const enhancementOn=params.get('enhance')==='1';
const $=q=>document.querySelector(q);
const $$=q=>Array.from(document.querySelectorAll(q));
const rule=[
  'Đội đăng ký gồm 2–3 người. Yêu cầu đủ 3 người chỉ áp dụng tại vòng Chung kết.',
  'Đội đăng ký gồm 2–3 người. Ngoại lệ tại bước đăng ký: đội thi trực tiếp phải có đủ 3 người.'
];
const teamSizeFloor=1, teamSizeCeiling=10;
const teamSettingsInput='type="number" min="'+teamSizeFloor+'" max="'+teamSizeCeiling+'" step="1" required';
const teamSizeInRange=n=>Number.isInteger(n)&&n>=teamSizeFloor&&n<=teamSizeCeiling;
const blankTeam=()=>({name:'First Merge',size:2,slogan:'',form:false,registered:false,advanced:false,submitted:null,review:'',awarded:false});
const template=()=>({title:'HACK@HUSTLY',org:'Hustly',desc:'Một thử thách thiết kế sản phẩm dành cho sinh viên. Cải thiện trải nghiệm tham gia và tổ chức cuộc thi trên Hustlyspace.',min:3,max:3,rule:0,ends:'19/12/2026 · 21:00',published:true,reg:true,roundOpen:false,question:'Vì sao đội muốn tham gia?'});
const qaApprovalEnabled=params.get('qa')==='1'&&params.get('scenario')==='registration';
function authoredRoundStartAt(c){
 const rounds=Array.isArray(c.rounds)?c.rounds:[];
 const i=rounds.findIndex((r,j)=>r?.name||r?.['cRoundStart'+j]||r?.['cRoundEnd'+j]);
 if(i<0)return null;
 const r=rounds[i],date=String(r['cRoundStart'+i]||''),time=String(r['cRoundStart'+i+'Time']||'00:00');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
 const check=Date.parse(date+'T00:00:00Z');
 if(!Number.isFinite(check)||new Date(check).toISOString().slice(0,10)!==date)return null;
 const start=Date.parse(date+'T'+time+':00+07:00');
 return Number.isFinite(start)?start:null;
}
const authoredRoundHasStarted=(c,now=Date.now())=>{const start=authoredRoundStartAt(c);return start===null||now>=start;};
const authoredRoundName=(c,fallback='Build')=>(c.rounds||[]).find(r=>r.name)?.name||c.details?.createRoundName||fallback;
function authoredRoundSchedule(c){
 const rounds=Array.isArray(c.rounds)?c.rounds:[];
 const i=rounds.findIndex((r,j)=>r?.name||r?.['cRoundStart'+j]||r?.['cRoundEnd'+j]);
 if(i<0)return c.ends||'';
 const r=rounds[i], iso=(value,time)=>{
   const d=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
   return d?d[3]+'/'+d[2]+'/'+d[1]+(time?' '+String(time):''):'';
 };
 return [iso(r['cRoundStart'+i],r['cRoundStart'+i+'Time']),iso(r['cRoundEnd'+i],r['cRoundEnd'+i+'Time'])].filter(Boolean).join(' – ')||c.ends||'';
}
const authoredPrizeName=(c,fallback='First Prize')=>(c.prizes||[]).find(p=>p.name)?.name||c.details?.createPrize||fallback;
const referenceMode=!['registration','rounds'].includes(params.get('scenario'))&&!enhancementOn;
const referenceRules=[
 ['2026-11-29','Registration','Registration round: everyone who joins the competition takes part in this round.'],
 ['2026-12-16','Build Phase','Các đội phát triển giải pháp và chuẩn bị phần trình bày trong 72 giờ sau kickoff. Có thể sử dụng AI, công cụ no-code hoặc cách làm phù hợp. Xem yêu cầu nộp bài trong tài liệu chính thức.'],
 ['2026-12-20','Demo day','Tám đội được chọn sẽ trình bày giải pháp trực tuyến và trả lời câu hỏi của ban giám khảo. Sau phần trình bày sẽ công bố kết quả và trao giải.']
];
const referencePrizes=[
 ['Winner',['2.000.000 VND Cash Prize','hustly Logo Takeover','Connection Day with hustly']],
 ['2nd Prize',['1.000.000 VND Cash Prize','Connection Day with hustly']],
 ['3rd Prize',['500.000 VND Cash Prize','Connection Day with hustly']],
 ['All Participants',['Certificate of Participation','Featured on hustly','Free Workshop','Judge Feedback']]
];
const referenceAbout=[
 'HACK@HUSTLY là cuộc thi dành cho những bạn trẻ muốn biến ý tưởng công nghệ thành sản phẩm có thể dùng thử. Các đội chọn một bài toán, làm việc trong thời gian giới hạn và trình bày kết quả ở Demo Day.',
 'Bài thi không chỉ là hoàn thiện sản phẩm nhanh. Các đội cần cho thấy mình hiểu người dùng, giải thích cách phối hợp trong đội và chứng minh giải pháp có giá trị thực tế.',
 'Dù bạn học lập trình, thiết kế hay kinh doanh, đây là dịp để làm việc cùng các bạn có chuyên môn khác và thử biến một ý tưởng thành sản phẩm.',
 'One idea. One team. One challenge.'
];
const phaseSample=params.get('scenario')==='rounds';
const phaseSampleDate=n=>new Date(Date.now()+7*3600000+n*86400000).toISOString().slice(0,10);
const phaseSampleSeed=()=>({...template(),title:'Thử thách thiết kế sản phẩm',org:'Câu lạc bộ Sáng tạo',min:1,max:3,questions:[],ends:createPhaseSampleDeadline(),details:{createAppStart:phaseSampleDate(-4),createAppEnd:phaseSampleDate(3),createAppEndTime:'23:59',createLocation:'Hà Nội',audience:['University Student']},rounds:[
 {name:'Vòng Sơ loại',desc:'Nộp bản mô tả ý tưởng dưới dạng PDF.',cRoundStart0:phaseSampleDate(-1),cRoundStart0Time:'00:00',cRoundEnd0:phaseSampleDate(7),cRoundEnd0Time:'23:59'},
 {name:'Vòng Chung kết',desc:'Nộp hồ sơ chung kết dưới dạng PDF.',cRoundStart1:phaseSampleDate(-1),cRoundStart1Time:'00:00',cRoundEnd1:phaseSampleDate(14),cRoundEnd1Time:'23:59'}
],prizes:[{name:'Giải Nhất'}]});
function createPhaseSampleDeadline(){const d=phaseSampleDate(3).split('-');return d.reverse().join('/')+' · 23:59';}
const newContestSeed=()=>phaseSample?phaseSampleSeed():referenceMode?{...template(),reg:false,min:2,max:3,publicReference:true,org:'hustly.space',details:{createLocation:'Hà Nội',createAudience0:true,createAudience1:true,createAudience2:true}}:template();
const initial=()=>({role:'participant',page:'home',tab:'overview',c:newContestSeed(),team:blankTeam(),tag:'All',query:'',ticket:null,notices:[],feedback:[],comments:[],audit:false,rehearsal:null,plan:false,help:false});
const fixtureStorageKey=phaseSample?'hustly-rounds-sample-v1':qaApprovalEnabled?'hustlyspace-isolated-qa-v1':referenceMode?'hustly-reference-v1':'hustlyspace-preview-workspace-v1';
function fixtureRead(){try{return JSON.parse(localStorage.getItem(fixtureStorageKey));}catch{return null;}}
let s=initial();
const fixtureSaved=fixtureRead();if(fixtureSaved?.c?.title)s={...s,...fixtureSaved,help:false};
delete s.previewReg;delete s.previewMember;
const sharedFixtureFields=['c','team','announcements','noticeRead','notificationPrefs','notices','comments','feedback','ticket'];
const snapshotValue=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const fixtureSample=(value=s)=>Object.fromEntries(sharedFixtureFields.map(k=>[k,snapshotValue(value[k])]));
let fixtureBaseline=fixtureSample(), forceFixtureReset=false;
const fixtureEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fixtureRecord=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
function fixtureMerge(base,local,remote,depth=0){
 if(fixtureEqual(base,local))return remote;
 if(fixtureEqual(base,remote)||fixtureEqual(local,remote))return local;
 if(depth<5&&fixtureRecord(local)&&fixtureRecord(remote)&&(fixtureRecord(base)||base===undefined)){
   const entries=[];
   for(const k of new Set([...Object.keys(base||{}),...Object.keys(local),...Object.keys(remote)])){
     if(['__proto__','constructor','prototype'].includes(k))continue;
     entries.push([k,fixtureMerge(base?.[k],local[k],remote[k],depth+1)]);
   }
   return Object.fromEntries(entries.filter(([,v])=>v!==undefined));
 }
 return local;
}
function fixturePull(remote=fixtureRead()){
 if(!remote?.c?.title||forceFixtureReset)return false;
 let changed=false;
 for(const k of sharedFixtureFields){
   if(!Object.hasOwn(remote,k)&&fixtureBaseline[k]===undefined)continue;
   let next;
   if(k==='announcements'&&Array.isArray(remote[k])&&Array.isArray(s[k])&&!fixtureEqual(fixtureBaseline[k],s[k])&&!fixtureEqual(fixtureBaseline[k],remote[k])){
     const ids=new Set(s[k].map(n=>n?.id)), base=new Set((fixtureBaseline[k]||[]).map(n=>n?.id));
     next=[...s[k],...remote[k].filter(n=>n?.id&&!ids.has(n.id)&&!base.has(n.id))];
   }else next=fixtureMerge(fixtureBaseline[k],s[k],remote[k]);
   if(!fixtureEqual(s[k],next)){s[k]=snapshotValue(next);changed=true;}
   fixtureBaseline[k]=snapshotValue(remote[k]);
 }
 return changed;
}

if(params.get('role')==='organizer'){s.page='host';s.role='organizer';s.tab='overview';}
else if(params.get('role')==='participant'){s.page='event';s.role='participant';s.tab='overview';}
const creatorEditDraftId=params.get('draft')||'';
const creatorCustomizeMode=params.get('mode')==='edit'&&/^[a-zA-Z0-9-]{1,90}$/.test(creatorEditDraftId);
const creatorFindDraft=(state,id)=>state?.creatorDraftId===id?state.draft:state?.creatorDrafts?.find(x=>x.id===id)?.data;
const creatorEditKey=id=>fixtureStorageKey+'-event-draft-edit-'+id;
function creatorPendingEdit(id){try{return id?JSON.parse(localStorage.getItem(creatorEditKey(id))):null;}catch{return null;}}
function creatorEditableFields(v){
 const look=v?.eventAppearance||{};
 return {title:String(v?.title||''),desc:String(v?.desc||''),banner:String(v?.banner||''),eventAppearance:{
  color:/^#[a-f0-9]{6}$/i.test(look.color||'')&&String(look.color).toLowerCase()!=='#7c5ce0'?look.color:'#ffffff',
  font:['sans','serif','mono'].includes(look.font)?look.font:'sans',
  entrance:['none','fade','lift'].includes(look.entrance)?look.entrance:'none',
  backdrop:['plain','glow','grid'].includes(look.backdrop)?look.backdrop:'plain'
 }};
}
const creatorEditTarget=creatorCustomizeMode?creatorFindDraft(fixtureSaved,creatorEditDraftId):null;
const creatorStandaloneEvent=!!creatorEditTarget||(params.get('creator-event-preview')==='1'&&!!s.draft?.title);
if(creatorStandaloneEvent){
 if(creatorEditTarget)s.draft={...snapshotValue(creatorEditTarget),...creatorEditableFields(creatorPendingEdit(creatorEditDraftId)?.fields||creatorEditTarget)};
 s.page='create';s.tab='create-review';s.createReviewTab='event';s.createApplyTab='team';
}
let creatorCustomizeBuffer=null,creatorCustomizeLoading=false,creatorCustomizeError='',creatorCustomizeApplied=null,creatorCustomizeUploadVersion=0;
function creatorApplyPendingEventEdit(){
 if(creatorStandaloneEvent||s.page!=='create'||!s.draft||!s.creatorDraftId)return;
 const id=s.creatorDraftId,queued=creatorPendingEdit(id);if(!queued?.fields)return;
 const fields=creatorEditableFields(queued.fields),previous=creatorEditableFields(s.draft);
 if(!fields.title.trim()||!fields.desc.trim()||fields.title.length>255||fields.desc.length>5000)return;
 if(fields.banner&&!/^data:image\/(png|jpeg|gif|webp);base64,[a-zA-Z0-9+/=]+$/.test(fields.banner))return;
 if(!fixtureEqual(fields,previous)){
  const previouslyComplete=s.createInfoSignature===creatorInfoSignature(s.draft);
  s.draft={...s.draft,...fields};s.createReviewed=false;s.createReviewedSignature='';
  if(previouslyComplete)s.createInfoSignature=creatorInfoSignature(s.draft);
 }
 creatorCustomizeApplied={id,token:queued.token};
}
let assistantKind='', answer=null, dialog='', toastTimer;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const creatorStoredKeys=['creatorDrafts','creatorDraftId','draft','createReviewed','createReviewedSignature','createPreviewHidden','createInfoSignature'];
const creatorStored=(state=s)=>Object.fromEntries(creatorStoredKeys.map(k=>[k,state?.[k]]));
let creatorStoredBaseline=JSON.stringify(creatorStored());
function creatorAdoptUnchanged(){
 const remote=fixtureRead();if(!remote||JSON.stringify(creatorStored())!==creatorStoredBaseline)return;
 Object.assign(s,snapshotValue(creatorStored(remote)));
 for(const k of creatorStoredKeys)if(!Object.hasOwn(remote,k))delete s[k];
 creatorStoredBaseline=JSON.stringify(creatorStored());
}
const save=()=>{
 if(creatorStandaloneEvent)return;
 try{
  fixturePull();
  if(s.page!=='create'&&!forceFixtureReset)creatorAdoptUnchanged();
  creatorApplyPendingEventEdit();
  creatorSyncDraft(true);
  localStorage.setItem(fixtureStorageKey,JSON.stringify({...s,previewReg:undefined,previewMember:undefined}));
  if(creatorCustomizeApplied&&creatorPendingEdit(creatorCustomizeApplied.id)?.token===creatorCustomizeApplied.token){
   localStorage.removeItem(creatorEditKey(creatorCustomizeApplied.id));creatorCustomizeApplied=null;
  }
  creatorStoredBaseline=JSON.stringify(creatorStored());fixtureBaseline=fixtureSample();forceFixtureReset=false;
 }catch{}
};
const btn=(a,x,kind='',off=false)=>!enhancementOn&&a.startsWith('ai:')?'':'<button type="button" class="btn '+kind+'" data-a="'+a+'"'+(off?' disabled':'')+'>'+x+'</button>';
const badge=(v,kind='')=>'<span class="badge '+kind+'">'+v+'</span>';
const note=(v,kind='')=>'<div class="notice '+kind+'">'+v+'</div>';
const card=(v,k='')=>'<section class="card '+k+'">'+v+'</section>';
const link=(a,n,on=false)=>'<button type="button" class="navlink '+(on?'active':'')+'" data-a="'+a+'">'+n+'</button>';
const head=(k,title,desc='')=>'<div class="stack tight"><p class="small muted">'+k+'</p><h1>'+title+'</h1>'+(desc?'<p class="muted">'+desc+'</p>':'')+'</div>';
const field=(id,n,val,attr='')=>'<label for="'+id+'" class="label">'+n+'</label><input id="'+id+'" value="'+esc(val)+'" '+attr+'>';
const area=(id,n,val,ph='')=>'<label for="'+id+'" class="label">'+n+'</label><textarea id="'+id+'" placeholder="'+esc(ph)+'" maxlength="900">'+esc(val)+'</textarea>';
const guide=(kind,title,desc)=>enhancementOn?card('<div class="stack tight">'+badge('Trợ lý AI · Mô phỏng','ai')+'<h3>'+title+'</h3><p class="small muted">'+desc+'</p><div>'+btn('ai:'+kind,'Mở trợ lý AI','ghost')+'</div></div>'):'';
const status=()=>s.team.registered?'Registered':s.team.form?'Đã gửi form · Chưa chốt đội':'Chưa đăng ký';
function toast(t){const n=$('#toast');if(!n)return;n.hidden=false;n.textContent=t;window.hustlyLanguage?.sync('#toast');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,3400);}
function go(p,t='overview'){if(p==='create'&&s.page!=='create')creatorAdoptUnchanged();if(s.previewReg&&(p!=='host'||t!=='registration'))clearHostPreview();if(s.page==='create'&&p!=='create')creatorDraftMenuOpen=false;s.page=p;s.tab=t;assistantKind='';answer=null;dialog='';}
function ruleMin(){return s.c.rule===1?3:2;}
const homeIcons={
 search:'M10.5 18A7.5 7.5 0 1 0 10.5 3a7.5 7.5 0 0 0 0 15Zm5-2 5.5 5.5',
 bell:'M18 8a6 6 0 1 0-12 0c0 6-2 7-2 8h16c0-1-2-2-2-8m-8 11a2 2 0 0 0 4 0',
 trophy:'M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v6m-4 2h8',
 folder:'M3 6h7l2 2h9v11H3V6Zm9 5v5m-2.5-2.5h5',
 calendar:'M4 5h16v15H4V5Zm4-2v4m8-4v4M4 10h16',
 globe:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0 0c4-4 4-14 0-18-4 4-4 14 0 18ZM3 12h18',
 pin:'M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
 chain:'m10 13 4-4m-7 6-2 2a3 3 0 0 0 4 4l4-4a3 3 0 0 0 0-4m4-4 2-2a3 3 0 0 0-4-4l-4 4a3 3 0 0 0 0 4',
 user:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
 clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2'
};
const homeIcon=(key,size=16)=>'<svg class="home-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+homeIcons[key]+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const publicBrand=()=>'<button class="brand" data-a="go:home" aria-label="hustly.space home"><svg width="50" height="40" viewBox="0 0 50 40" aria-hidden="true"><path d="M3 36 14 4l34 9c-8 15-24 24-45 23ZM8 33 16 7l26 7M8 32 18 8l18 13M11 32 22 9l8 16M16 30 26 10l-1 16M22 28 30 11l-7 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>hustly<br>space</span></button>';
function publicFooter(){
 const f=document.querySelector('footer.foot');if(!f)return;
 f.innerHTML='<div class="public-foot-top"><div>'+publicBrand()+'<p>The platform built to connect, build, and grow is now at your fingertips.</p></div><div><h3>Contact us</h3><p>contact@hustly.example</p><p>Address: Hanoi, Vietnam</p></div><nav aria-label="Footer">'+link('go:home','Home')+link('go:projects','Projects')+link('go:activities','Your Activities')+'</nav></div><div class="public-foot-bottom"><p>© Copyright 2023, hustlyspace, all rights reserved.</p><span aria-label="Social links" class="public-social"><span aria-label="Facebook">f</span><span aria-label="Instagram">◎</span></span></div>';
}

// Notification bell and local notification preferences.
// This fragment shares the single-page app's state and never transmits data.
const nbKinds=[
 ['new','New competitions','Matching your interests and locations.',true],
 ['deadline','Registration deadlines','Before saved or applied competitions close.',true],
 ['invite','Teammate invites','When someone invites you to a team.',false],
 ['pool','Pool messages','Mentions and organizer announcements.',false],
 ['application','Application updates','Reviewed, approved or not selected.',true],
];
const nbDefaults=()=>({
 channels:Object.fromEntries(nbKinds.map(([id,,,email])=>[id,{inApp:true,email}])),
 days:3,digest:true,quiet:false
});
let nbOpen=false;
function nbPrefs(){
 const defaults=nbDefaults();
 const source=s.notificationPrefs?.[s.role]||{};
 for(const [id] of nbKinds){
   for(const channel of ['inApp','email']){
     if(typeof source.channels?.[id]?.[channel]==='boolean')defaults.channels[id][channel]=source.channels[id][channel];
   }
 }
 if([1,3,7].includes(source.days))defaults.days=source.days;
 if(typeof source.digest==='boolean')defaults.digest=source.digest;
 if(typeof source.quiet==='boolean')defaults.quiet=source.quiet;
 return defaults;
}
function nbStore(prefs){
 s.notificationPrefs={...(s.notificationPrefs||{}),[s.role]:prefs};
 save();
}
function nbAvailableRows(){
 if(typeof noticeVisible!=='function')return [];
 const prefs=nbPrefs();
 return (noticeVisible()||[]).filter(row=>{
   const known=nbKinds.some(([id])=>id===row.kind);
   return prefs.channels[known?row.kind:'pool'].inApp;
 });
}
const nbUnread=row=>typeof noticeUnread==='function'&&noticeUnread(row);
function nbQuiet(now=Date.now()){
 if(!nbPrefs().quiet)return false;
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',hourCycle:'h23'}).format(now));
 return hour>=22||hour<7;
}
function nbI18n(value){return esc(window.hustlyLanguage?.translate(value)??value);}
function nbAction(action,value='',channel=''){
 return 'data-nb-action="'+action+'"'+(value? ' data-nb-value="'+esc(value)+'"':'')+(channel?' data-nb-channel="'+channel+'"':'');
}
function nbBell(){
 const unread=nbQuiet()?0:nbAvailableRows().filter(nbUnread).length;
 return '<span class="nb-wrap"><button type="button" class="head-icon public-head-icon nb-trigger" id="nb-trigger" aria-label="Notifications" aria-haspopup="dialog" aria-expanded="false" '+nbAction('toggle')+'>'+homeIcon('bell',20)+(unread?'<span class="nb-count" aria-hidden="true">'+Math.min(unread,99)+(unread>99?'+':'')+'</span>':'')+'</button><span id="nb-panel"></span></span>';
}
function nbGear(){
 return '<svg class="nb-gear" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15c-.2.5-.1 1.1.2 1.4l.1.1-2 2-.1-.1c-.3-.3-.9-.4-1.4-.2-.5.2-.9.7-.9 1.2v.1h-2.8v-.1c0-.5-.4-1-.9-1.2s-1.1-.1-1.4.2l-.1.1-2-2 .1-.1c.3-.3.4-.9.2-1.4-.2-.5-.7-.9-1.2-.9h-.1v-2.8h.1c.5 0 1-.4 1.2-.9s.1-1.1-.2-1.4l-.1-.1 2-2 .1.1c.3.3.9.4 1.4.2.5-.2.9-.7.9-1.2v-.1h2.8v.1c0 .5.4 1 .9 1.2s1.1.1 1.4-.2l.1-.1 2 2-.1.1c-.3.3-.4.9-.2 1.4s.7.9 1.2.9h.1v2.8h-.1c-.5 0-1 .4-1.2.9Z" transform="translate(-.65 -.65)"/></svg>';
}
function nbNotificationDate(n){
 const t=new Date(n.sendAt||n.createdAt||0);
 if(!Number.isFinite(t.getTime())||t.getTime()<=0)return '';
 return new Intl.DateTimeFormat(document.documentElement.lang==='vi'?'vi-VN':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(t);
}
function nbPanel(){
 const rows=nbAvailableRows(), unread=rows.some(nbUnread);
 return '<div class="nb-popover" role="dialog" aria-labelledby="nb-heading" tabindex="-1"><div class="nb-top"><h3 id="nb-heading">'+nbI18n('Notifications')+'</h3><a class="nb-icon" href="#notification-settings" aria-label="'+nbI18n('Notification settings')+'" title="'+nbI18n('Notification settings')+'" '+nbAction('settings')+'>'+nbGear()+'</a></div>'
 +(rows.length?'<div class="nb-list">'+rows.map(n=>{
      const dated=nbNotificationDate(n), fresh=nbUnread(n);
      return '<button type="button" class="nb-row'+(fresh?' nb-unread':'')+'" '+nbAction('read',String(n.id))+'><span><strong data-nb-content>'+esc(n.title||'')+'</strong>'+(n.message?'<span class="nb-summary" data-nb-content>'+esc(n.message)+'</span>':'')+(dated?'<small>'+esc(dated)+'</small>':'')+'</span>'+(fresh?'<i aria-label="'+nbI18n('Unread')+'"></i>':'')+'</button>';
    }).join('')+'</div>'+(unread?'<button type="button" class="nb-read-all" '+nbAction('all-read')+'>'+nbI18n('Mark all as read')+'</button>':'')
   :'<div class="nb-empty">'+homeIcon('bell',25)+'<p>'+nbI18n("You're all caught up")+'</p><p>'+nbI18n('New invites and team activity will show up here.')+'</p></div>')+'</div>';
}
function nbBadgeSync(trigger=$('#nb-trigger')){
 if(!trigger)return;
 const unread=nbQuiet()?0:nbAvailableRows().filter(nbUnread).length;
 const label=unread>99?'99+':String(unread);
 const badge=trigger.querySelector?.('.nb-count');
 if(!unread){badge?.remove?.();return;}
 if(badge){if(badge.textContent!==label)badge.textContent=label;return;}
 trigger.insertAdjacentHTML?.('beforeend','<span class="nb-count" aria-hidden="true">'+label+'</span>');
}
let nbPanelRowsKey='';
const nbRowsKey=()=>JSON.stringify(nbAvailableRows().map(n=>[n.id,n.sendAt,nbUnread(n)]));
function nbPoll(){
 if(nbOpen&&nbRowsKey()!==nbPanelRowsKey){
  const active=document.activeElement, action=active?.dataset?.nb;
  nbRefresh();
  if(action)Array.from(document.querySelectorAll('[data-nb]')).find(e=>e.dataset.nb===action)?.focus();
 }else nbBadgeSync();
}
setInterval(nbPoll,1000);
window.addEventListener?.('focus',nbPoll);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)nbPoll();});
function nbRefresh(){
 const panel=$('#nb-panel'),trigger=$('#nb-trigger');if(!panel||!trigger){nbOpen=false;return;}
 nbBadgeSync(trigger);
 panel.innerHTML=nbOpen?nbPanel():'';
 nbPanelRowsKey=nbOpen?nbRowsKey():'';
 trigger.setAttribute('aria-expanded',String(nbOpen));
 if(nbOpen)trigger.setAttribute('aria-controls','nb-panel');else trigger.removeAttribute('aria-controls');
}
function nbClose(focus){
 nbOpen=false;nbRefresh();if(focus)$('#nb-trigger')?.focus();
}
function nbSwitch(label,checked,verb,value='',channel=''){
 return '<button type="button" class="nb-switch" role="switch" aria-label="'+nbI18n(label)+'" aria-checked="'+checked+'" '+nbAction(verb,value,channel)+'><span></span></button>';
}
function nbSettings(){
 const p=nbPrefs(), row=(label,detail,content)=>'<div class="nb-setting-row"><div><p><b>'+nbI18n(label)+'</b></p><p>'+nbI18n(detail)+'</p></div>'+content+'</div>';
 return '<section class="nb-settings" aria-labelledby="nb-settings-title"><h1 id="nb-settings-title">'+nbI18n('Notification settings')+'</h1><p>'+nbI18n("Choose what reaches you, and where. Notices about your account's security and removals from a team or competition always reach you.")+'</p>'
 +'<div class="nb-pref-table"><div class="nb-pref-head"><b>'+nbI18n('Activity')+'</b><span>'+nbI18n('In-app')+'</span><span>Email</span></div>'
 +nbKinds.map(([key,kind,description])=>row(kind,description,nbSwitch(kind+' · In-app',p.channels[key].inApp,'channel',key,'inApp')+nbSwitch(kind+' · Email',p.channels[key].email,'channel',key,'email'))).join('')
 +'</div><div class="nb-other-prefs">'
 +row('Remind me before deadlines','For competitions you saved or applied to.','<div class="nb-day-choices" aria-label="'+nbI18n('Remind me before deadlines')+'">'+[1,3,7].map(day=>'<button type="button" aria-pressed="'+(p.days===day)+'" '+nbAction('days',String(day))+'>'+nbI18n(day===1?'1 day':day+' days')+'</button>').join('')+'</div>')
 +row('Weekly digest','A Monday email with the best new competitions for you.',nbSwitch('Weekly digest',p.digest,'digest'))
 +row('Quiet hours','Pause in-app alerts from 22:00 to 07:00.',nbSwitch('Quiet hours',p.quiet,'quiet'))
 +'</div></section>';
}
function nbClick(e){
 const b=e.target.closest?.('[data-nb-action]');
 if(!b){
   if(nbOpen&&!e.target.closest?.('.nb-wrap'))nbClose(false);
   return;
 }
 e.preventDefault();e.stopImmediatePropagation();
 const {nbAction:a,nbValue:v,nbChannel:channel}=b.dataset;
 if(a==='toggle'){if(nbOpen)nbClose(true);else{nbOpen=true;nbRefresh();$('.nb-popover')?.focus();}return;}
 if(a==='settings'){nbClose(false);go('notification-settings');render();$('#nb-settings-title')?.scrollIntoView?.({block:'start'});return;}
 if(a==='read'||a==='all-read'){
   const ids=nbAvailableRows().filter(row=>a==='all-read'?nbUnread(row):String(row.id)===v).map(row=>row.id);
   if(!ids.length)return;
   if(typeof noticeMark==='function')for(const id of ids)noticeMark(id);
   if(a==='read'){
     nbClose(false);
     if(!noticeOpen(v))return;
     render();
     const target=$$('[data-notice-id]').find(e=>e.dataset.noticeId===String(v));
     if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
     else window.scrollTo(0,0);
   }else{render();$('.nb-popover')?.focus();}
   return;
 }
 const p=nbPrefs();
 if(a==='channel'&&Object.hasOwn(p.channels,v)&&['inApp','email'].includes(channel))p.channels[v][channel]=!p.channels[v][channel];
 else if(a==='days'&&['1','3','7'].includes(v))p.days=Number(v);
 else if(a==='digest'||a==='quiet')p[a]=!p[a];
 else return;
 nbStore(p);render();
 // Moving focus to the replacement control keeps keyboard or screen-reader navigation in place.
 const selector='[data-nb-action="'+a+'"]'+(v?'[data-nb-value="'+v+'"]':'')+(channel?'[data-nb-channel="'+channel+'"]':'');
 $(selector)?.focus();
}
document.addEventListener('click',nbClick,true);
document.addEventListener('keydown',e=>{if(nbOpen&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();nbClose(true);}},true);

const modeKey='hustly-display-theme';
let displayTheme='dark';
try{if(localStorage.getItem(modeKey)==='light')displayTheme='light';}catch{}
const sunIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
const themeGlyph=()=>displayTheme==='light'?sunIcon:eventIcons.moon;
const themeButton=(cls='head-icon')=>'<button type="button" class="'+cls+'" aria-label="Toggle theme" data-a="event-theme">'+themeGlyph()+'</button>';
function applyDisplayTheme(){
 const root=document.documentElement;
 if(!root)return;
 if(root.dataset)root.dataset.theme=displayTheme;
 root.classList?.toggle('event-light',displayTheme==='light');
 document.querySelector?.('meta[name="theme-color"]')?.setAttribute?.('content',displayTheme==='light'?'#ffffff':'#14161a');
}
function flipDisplayTheme(){
 displayTheme=displayTheme==='dark'?'light':'dark';
 try{localStorage.setItem(modeKey,displayTheme);}catch{}
 applyDisplayTheme();
 for(const button of document.querySelectorAll('[data-a="event-theme"]'))button.innerHTML=themeGlyph();
}
window.addEventListener?.('storage',function(e){
 if(e.key!==modeKey)return;
 displayTheme=e.newValue==='light'?'light':'dark';applyDisplayTheme();
 for(const button of document.querySelectorAll('[data-a="event-theme"]'))button.innerHTML=themeGlyph();
});
function header(){
 $('#header').className='header '+(s.page==='create'?'creator-header':'');
 applyDisplayTheme();
 if(s.page==='host'){
   $('#header').className='hosthead';
 }
 const nav=link('go:home','Home',s.page==='home')+link('go:projects','Projects',s.page==='projects')+link('go:activities','Your Activities',s.page==='activities');
 const brand=publicBrand();
 $('#header').innerHTML='<div class="wrap">'+(s.page==='create'?createHeader(brand):brand+'<nav class="links" aria-label="Trang chính">'+nav+'</nav><div class="row head-actions">'+btn('go:create',homeIcon('trophy')+'Post a competition','post')+btn('pnew',homeIcon('folder')+'Create Project','primary')+nbBell()+themeButton('head-icon public-head-icon')+'<button type="button" class="head-icon public-head-icon" aria-label="Change language / Đổi ngôn ngữ" data-a="home-language">EN</button><button type="button" class="avatar public-avatar" aria-label="Avatar" data-a="workspace-controls">'+homeIcon('user',24)+'</button></div>')+'</div>';
 if(s.page==='host')$('#header').innerHTML=hostTopMarkup();
 publicFooter();
 $('#demobar').className='demo-controls';
 $('#demobar').hidden=!enhancementOn;
 $('#demobar').innerHTML='<div class="demo-body"><div class="switch" aria-label="Đổi vai mô phỏng">'+['participant','organizer'].map((r,i)=>'<button type="button" data-a="role:'+r+'" aria-pressed="'+(s.role===r)+'">'+['Thí sinh','Ban tổ chức'][i]+'</button>').join('')+'</div>'+btn('reset-confirm','Đặt lại')+'</div>';
}
const homeStatus=['Upcoming','Open','Ongoing','Completed'];
const catalog=['Hackathon','Case Competition','Pitch / Startup','Debate / MUN','Research / Paper'];
const homeHostTypes=['Student Organization','Company / Corporate / NGO'];
const homeOpenTo=['High School Student','University Student','Professional'];
const homeCategories=[
 ['Technology & Engineering','Software Development','AI & Machine Learning','Blockchain & Web3'],
 ['Business & Economics','Marketing','Consulting','Business Development'],
 ['Science & Research','Neuroscience & Cognitive Science','Data Science'],
 ['Policy, Law & Society','Public Policy','Sociology & Social Studies'],
 ['Healthcare & Biotech','Public Health','Biomedical Engineering'],
 ['Creativity & Media','Graphic & UI Design','Digital Media'],
 ['Sustainability & Environment','Renewable Energy','ESG & Green Business'],
 ['Entrepreneurship & Innovation','Social Entrepreneurship','Product Innovation'],
 ['Education & Leadership','Leadership','Education']
];
const homeFixtures=[
 ['next','Product Challenge','CLB Đổi mới','Upcoming',1,1,2,0,'Hà Nội'],
 ['design','Design Sprint','Studio Sáng tạo','Completed',2,5,1,1,'Đà Nẵng'],
 ['research','Young Research Forum','Nhóm Nghiên cứu Trẻ','Open',4,2,1,0,'Hồ Chí Minh'],
 ['green','Green Business Challenge','CLB Kinh doanh Xanh','Open',2,6,1,0,'Hà Nội'],
 ['network','Community Innovation Cup','CLB Cộng đồng','Open',2,7,0,1,'Hồ Chí Minh'],
 ['data','Data Sprint','CLB Phân tích','Open',0,2,1,0,'Hà Nội'],
 ['policy','Youth Policy Forum','CLB Chính sách','Open',3,3,0,0,'Đà Nẵng'],
 ['future','Future City Challenge','CLB Thiết kế Đô thị','Ongoing',1,6,0,0,'Hà Nội'],
 ['debate','Campus Debate Cup','CLB Tranh biện','Ongoing',3,3,1,0,'Đà Nẵng'],
 ['lead','Leadership Lab','CLB Lãnh đạo Trẻ','Completed',1,8,2,1,'Hà Nội'],
 ['venture','Venture Studio Cup','Nhóm Khởi nghiệp','Completed',2,7,2,0,'Hồ Chí Minh'],
 ['health','Health Design Lab','CLB Sức khoẻ','Upcoming',0,4,1,1,'Hà Nội']
].map(([id,t,o,status,ki,ci,oi,hi,city],i)=>({id,t,o,status,kind:catalog[ki],cat:homeCategories[ci][0],topic:homeCategories[ci][1+(i%2)],aud:homeOpenTo[oi],host:homeHostTypes[hi],city,team:'2–4',days:i+2,swatch:i%6,buddy:i%3===1,views:(2+(i%3)*1.1).toFixed(1)+'K',desc:'A competition for teams to explore new ideas and present their solutions.'}));
const homeMain=()=>({id:'main',t:s.c.title,o:s.c.org,status:registrationAvailability(s.c)==='open'?'Open':registrationAvailability(s.c)==='upcoming'?'Upcoming':'Ongoing',kind:'Hackathon',cat:homeCategories[0][0],topic:'Software Development',aud:homeOpenTo[1],host:homeHostTypes[0],city:'Hà Nội',team:'2–3',days:1,swatch:0,buddy:true,main:true,views:'5.4K',desc:s.c.desc});
const homeEvents=()=>[...(s.c.published?[homeMain()]:[]),...homeFixtures];
const homeRange=e=>e.main?'17/12/2026 – 20/12/2026':(17+e.swatch)+'/12/2026 – 09/01/2027';
const homeDeadline=e=>e.status==='Open'?e.days+'d left to apply':e.status==='Upcoming'?'Opens soon':e.status==='Ongoing'?'Registration closed':'Completed';
const homeArtwork=(e,cls='')=>'<span class="home-art art-'+e.swatch+' '+cls+'" aria-hidden="true"><span>'+esc(e.main?'H':e.t.split(' ').slice(0,2).map(x=>x[0]).join(''))+'</span></span>';
const homeBuddy=()=>'<span class="home-buddy"><i aria-hidden="true">✦</i> hustly buddy <span aria-hidden="true">ⓘ</span></span>';
const homeStatusBadge=e=>badge(esc(e.status),'home-status '+({Open:'good',Upcoming:'is-upcoming',Ongoing:'is-ongoing',Completed:'is-completed'}[e.status]||''));
function home(){
 const all=homeEvents();
 const matches=(list,key,e)=>!list?.length||list.includes(e[key]);
 const events=all.filter(e=>matches(s.filters,'status',e)&&matches(s.types,'kind',e)&&matches(s.hostTypes,'host',e)&&matches(s.openTo,'aud',e)&&(!s.categories?.length||s.categories.includes(e.cat)||s.categories.includes(e.topic))&&[e.t,e.o,e.kind,e.topic].some(x=>x.toLowerCase().includes(s.query.toLowerCase())));
 const perPage=10,totalPages=Math.max(1,Math.ceil(events.length/perPage)), page=Math.min(Math.max(1,s.homePage||1),totalPages), shown=events.slice((page-1)*perPage,page*perPage);
 const check=(label,key,prop)=>{const count=all.filter(e=>e[prop]===label).length;return '<label class="home-facet-check"><input type="checkbox" data-list="'+key+'" data-home-filter value="'+esc(label)+'" '+(s[key]?.includes(label)?'checked ':'')+(count||s[key]?.includes(label)?'':'disabled')+'><span title="'+esc(label)+'">'+esc(label)+'</span><small>'+count+'</small></label>';};
 const group=(title,items,key,prop)=>'<details data-home-panel="'+key+'"'+(s.homeClosed?.includes(key)?'':' open')+'><summary>'+title+'</summary>'+items.map(x=>check(x,key,prop)).join('')+'</details>';
 const categories='<details data-home-panel="categories"'+(s.homeClosed?.includes('categories')?'':' open')+'><summary>Categories</summary>'+homeCategories.slice(0,s.homeShowCategories?undefined:5).map(([name,...topics],i)=>'<div class="home-facet-category"><div><button type="button" class="home-facet-arrow" aria-label="'+(s.homeCategoryOpen?.includes(i)?'Collapse':'Expand')+' '+esc(name)+'" aria-expanded="'+!!s.homeCategoryOpen?.includes(i)+'" data-a="home-facet:'+i+'">›</button>'+check(name,'categories','cat')+'</div>'+(s.homeCategoryOpen?.includes(i)?'<div class="home-facet-topics">'+topics.map(x=>check(x,'categories','topic')).join('')+'</div>':'')+'</div>').join('')+btn('home-more',s.homeShowCategories?'Show less':'Show more (4)','home-more')+'</details>';
 const listCard=e=>'<button type="button" class="eventcard listcard home-listcard" data-a="quick:'+e.id+'">'+homeArtwork(e)+'<span class="pad"><span class="titleline"><strong>'+esc(e.t)+'</strong>'+homeStatusBadge(e)+'</span><span class="home-organization">'+esc(e.o)+'</span><span class="home-meta"><span class="home-deadline '+(e.status==='Open'?'is-open':'')+'"><i aria-hidden="true"></i>'+homeDeadline(e)+'</span><span>'+homeIcon('globe')+' '+esc(e.city)+'</span><span>'+homeIcon('calendar')+' '+homeRange(e)+'</span></span><span class="home-tags">'+(e.buddy?homeBuddy():'')+badge(esc(e.kind))+badge(esc(e.topic))+badge('+2','home-extra-tag')+'</span></span></button>';
 const trending=(xs,due=false)=>xs.map((e,i)=>'<button type="button" class="trendrow home-trendrow" data-a="quick:'+e.id+'">'+homeArtwork(e)+'<span><b>'+esc(e.t)+'</b><small>'+(due?'Closes '+String(18+e.days).padStart(2,'0')+'/12/2026':esc(e.views)+' views ・ '+((i%2)+1)+' in team matching')+'</small></span>'+(due?'<small class="home-due d'+i+'">'+e.days+'d left</small>':'')+'</button>').join('');
 const profileItems=['Add your birthday','Add your gender','Add your province','Pick your tribe','Add a social link','Add your university','Write your About me','Show your skillsets','Add a project','Add a joined or hosted competition','Add your CV'];
 const profile=card('<h3>✧ &nbsp;Your profile strength</h3><div class="home-profile-value"><strong>8%</strong><span>1 of 12 complete</span></div><div class="home-profile-meter" role="progressbar" aria-label="Your profile strength" aria-valuenow="8" aria-valuemin="0" aria-valuemax="100">'+Array.from({length:12},()=>'<i></i>').join('')+'</div><b>Make your profile stronger</b><ul>'+profileItems.map(x=>'<li>'+btn('home-profile:'+profileItems.indexOf(x),'＋ &nbsp;'+x,'home-side-link')+'</li>').join('')+'</ul>'+btn('home-profile:0','Complete profile','home-side-link'),'home-profile');
 const sidebar='<aside class="stack right home-sidebar">'+card('<h3>🔥 Trending Now</h3>'+trending(all.slice(0,s.homeMoreTrending?8:4))+btn('home-trending',s.homeMoreTrending?'See less ↑':'See more →','home-side-link'))+card('<h3>⏰ Upcoming Deadlines</h3>'+trending(all.filter(e=>e.status==='Open').slice(0,s.homeMoreDeadlines?8:3),true)+btn('home-deadlines',s.homeMoreDeadlines?'See less ↑':'See more →','home-side-link'))+profile+card('<h3>Tips for Winning Hackathons</h3><p class="muted">Learn the top strategies from past winners to boost your chances in upcoming competitions.</p>'+btn('home-article','Read more →','home-side-link'),'home-article')+card('<h3>🔗 Quick Links</h3><p class="muted">No quick links yet.</p>'+btn('home-quick-links','See more →','home-side-link'))+'</aside>';
 const pagination='<nav class="home-pages" aria-label="pagination">'+btn('home-page:'+(page-1),'‹','ghost',page===1)+Array.from({length:totalPages},(_,i)=>btn('home-page:'+(i+1),String(i+1),page===i+1?'primary':'ghost')).join('')+btn('home-page:'+(page+1),'›','ghost',page===totalPages)+'</nav>';
 return '<div class="stack homebody"><form class="search" id="search"><input id="query" value="'+esc(s.query)+'" type="search" placeholder="Search by hackathon title or keyword" aria-label="Search by hackathon title or keyword"><button class="btn primary">Search</button></form><div class="homegrid"><aside class="card filter"><h3>Filters</h3>'+group('Status',homeStatus,'filters','status')+group('Competition Type',catalog,'types','kind')+categories+group('Host Type',homeHostTypes,'hostTypes','host')+group('Open To',homeOpenTo,'openTo','aud')+'</aside><div class="stack home-results"><div class="card suggest"><span class="suggest-icon">'+homeIcon('search',20)+'</span><div><b>Can’t find your competition?</b><p class="small muted">Send us the link — we’ll add it within 24h.</p></div><form id="suggest-contest"><input id="contest-suggestion" aria-label="Paste a link or competition name" placeholder="Paste a link or competition name" required><button class="btn primary">Submit</button></form></div><p class="home-result-count">'+(events.length?'Showing '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,events.length)+' of '+events.length+(events.length===1?' competition':' competitions'):'Showing 0–0 of 0 competitions')+'</p><div class="home-grid-cards">'+shown.map(listCard).join('')+'</div>'+(events.length?pagination:card('<p>No competitions match your filters.</p>'+btn('clear-search','Clear filters')) )+'</div>'+sidebar+'</div></div>';
}
const projectTypes=['Product','Volunteer','Research','Creative','Others'];
const projectDurations=['1-2 weeks','1-3 months','3-6 months','6+ months','Custom dates'];
const projectSorts=['Newest','Most active','Closest deadline','Most people joining'];
const projectSeed=[
 ['Canopy','Product','1-3 months','Open','Active','A shared space for organizing student projects.','Backend Dev'],
 ['Studio Notes','Creative','1-3 months','Closed','Active','A simple visual notebook for creative teams.',''],
 ['Campus Lab','Research','1-2 weeks','Open','Active','A directory of student research opportunities.','Research Assistant'],
 ['Study Desk','Product','3-6 months','Closed','Active','Tools to manage group study sessions.',''],
 ['Neighborhood Kit','Volunteer','1-3 months','Closed','Active','An open guide for volunteer teams.',''],
 ['Signal Index','Others','6+ months','Closed','Completed','A collection of community learning resources.','']
].map(([title,type,duration,recruit,status,desc,role],i)=>({id:String(i+1),title,type,duration,recruit,status,desc,role,org:'Project Team',members:1,max:role?2:1,followers:0,shade:i}));
const allProjects=()=>[...(s.localProjects||[]),...projectSeed];
const projectIcon=(name)=>'<svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(name==='cup'?'<path d="M8 21h8m-4-4v4M7 4h10v7a5 5 0 0 1-10 0V4Zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>':name==='folder'?'<path d="M3 6h6l2 2h10v12H3zM8 12v4m4-2v2m4-5v5"/>':name==='bulb'?'<path d="M9 18h6m-5 3h4m-4-6c0-2-2-2-2-5a4 4 0 0 1 8 0c0 3-2 3-2 5"/>':name==='search'?'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>':'<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-4 3 2 3-4 5 5"/>')+'</svg>';
const projectControl=(a,v,title,on)=>'<button type="button" class="project-control" aria-pressed="'+!!on+'" data-p="'+a+':'+esc(v)+'">'+title+'</button>';
const projectMultiKeys=['type','duration'];
const projectSelectedValues=v=>Array.isArray(v)?v:v?[v]:[];
let keepProjectChoice='';
const projectChoice=(key,choices,current,placeholder)=>{
 const multi=projectMultiKeys.includes(key), selected=projectSelectedValues(current);
 return '<details class="project-choice" data-project-choice="'+key+'"'+(keepProjectChoice===key?' open':'')+'><summary>'+esc(selected.length>1?placeholder+' ('+selected.length+')':selected[0]||placeholder)+' <span aria-hidden="true">⌄</span></summary><div'+(multi?' role="group" aria-label="'+esc(placeholder)+'"':'')+'>'+choices.map(v=>multi?('<label class="project-multi-choice"><input type="checkbox" data-p="'+key+':'+esc(v)+'"'+(selected.includes(v)?' checked':'')+'> '+esc(v)+'</label>'):projectControl(key,v,esc(v),v===current)).join('')+'</div></details>';
};
const projectImage=(p,mini=false)=>'<span class="project-photo photo-'+(p.shade??0)+(mini?' mini-photo':'')+'">'+(mini?'Photo':projectIcon('image')+'<span>Project photo</span>')+'</span>';
function projectCard(p,{lead=false,application=false}={}){
 const applied=!!(s.projectApplications||{})[p.id], followed=!!(s.projectFollows||{})[p.id];
 const links=p.links||[];
 return '<article class="project-entry">'+projectImage(p)+'<div class="project-entry-main"><div class="project-entry-top"><h3><button type="button" class="project-title" data-p="detail:'+esc(p.id)+'">'+esc(p.title)+'</button>'+(lead?' <span class="p-chip lead">LEAD</span>':'')+'</h3><div class="project-badges">'+(p.private?'<span class="p-chip">♧ Private</span>':'')+'<span class="p-chip '+(p.status==='Active'?'good':'')+'">'+esc(p.status)+'</span><span class="p-chip '+(p.recruit==='Open'?'blue':'')+'">'+esc(p.recruit)+'</span>'+(application?'<span class="p-chip">Pending</span>':'')+'</div></div><p class="project-byline">'+esc(p.org)+'</p><p class="project-summary" data-no-i18n>'+esc(p.desc)+'</p><div class="project-tags"><span class="p-chip">'+esc(p.type)+'</span><span class="p-chip secondary">'+esc(p.duration)+'</span>'+(p.role?'<span class="p-chip">'+esc(p.role)+' 0/'+Math.max(1,p.max-1)+'</span>':'')+'</div><div class="project-progress"><progress value="'+p.members+'" max="'+p.max+'" aria-label="Team members"></progress><span>'+p.members+'/'+p.max+' members · '+(p.followers+(followed?1:0))+' followers</span></div></div><div class="project-entry-actions">'+(p.recruit==='Open'&&!lead?projectControl('apply',p.id,applied?'Applied':'Apply',true):'')+projectControl('follow',p.id,followed?'Following':'Follow',false)+'</div></article>';
}
function projects(){
 const all=allProjects(),f=s.projectFilters||{},term=(f.query||'').toLowerCase();
 const count=(k,v)=>all.filter(p=>p[k]===v).length;
 let results=all.filter(p=>(!term||[p.title,p.desc,p.role,p.org].join(' ').toLowerCase().includes(term))&&['type','recruit','status','duration'].every(k=>!projectSelectedValues(f[k]).length||projectSelectedValues(f[k]).includes(p[k])));
 const sort=f.sort||'Newest';if(sort==='Most active')results=results.slice().sort((a,b)=>b.followers-a.followers);if(sort==='Closest deadline')results=results.slice().sort((a,b)=>projectDurations.indexOf(a.duration)-projectDurations.indexOf(b.duration));if(sort==='Most people joining')results=results.slice().sort((a,b)=>b.members-a.members);
 const metric=(n,label)=>'<div class="project-stat"><strong>'+n+'</strong><p>'+label+'</p></div>';
 const filterGroup=(title,key,vs)=>'<div class="project-filter-group"><span>'+title+'</span>'+vs.map(v=>projectControl(key,v,esc(v)+' '+count(key,v),f[key]===v)).join('')+'</div>';
 const view=f.view||'Detailed';
 const trending=all.slice(0,s.projectTrendAll?all.length:5).map(p=>'<button type="button" data-p="detail:'+p.id+'" class="project-trend-row">'+projectImage(p,true)+'<span><b>'+esc(p.title)+'</b><small>'+p.followers+' followers · '+(p.recruit==='Open'?'1 role open':'Roles filled')+'</small></span></button>').join('');
 return '<div class="project-explorer"><div class="project-explorer-main"><div class="project-stats">'+metric(count('status','Active'),'Active projects')+metric(all.filter(p=>p.recruit==='Open'&&p.role).length,'Open roles right now')+metric(count('recruit','Open'),'Teams still forming')+'</div><div class="project-toolbar"><form id="project-search" role="search">'+projectIcon('search')+'<input id="project-query" type="search" aria-label="Search projects…" placeholder="Search projects…" value="'+esc(f.query)+'"></form>'+projectChoice('type',projectTypes,f.type,'Type')+filterGroup('Recruiting','recruit',['Open','Closed'])+filterGroup('Status','status',['Active','Completed'])+projectChoice('duration',projectDurations,f.duration,'Any duration')+'</div><div class="project-cta"><span class="project-tip">'+projectIcon('bulb')+'</span><div><b>Have an idea? Start a project.</b><p>Pick the roles you need and pull people in from anywhere.</p></div>'+btn('pnew','Create Project →')+'</div><div class="project-results-head"><span>Showing '+(results.length?'1–'+results.length:'0–0')+' of '+results.length+' projects</span><div><div class="project-view">'+['Detailed','Compact','Grid'].map(v=>projectControl('view',v,v,view===v)).join('')+'</div>'+projectChoice('sort',projectSorts,sort,'Newest')+'</div></div><div class="project-results project-'+view.toLowerCase()+'">'+(results.length?results.map(p=>projectCard(p)).join(''):'<div class="project-empty">No projects found.</div>')+'</div><nav class="project-pagination" aria-label="Pagination"><span aria-current="page">1</span></nav></div><aside class="project-trending"><h2>🔥 Trending Projects</h2>'+trending+projectControl('trending','all',s.projectTrendAll?'See less ↑':'See more →',false)+'</aside></div>';
}
function activityEventInfo(c=s.c){
 const d=c.details||{},now=Date.now(),available=registrationAvailability(c,now),end=creatorDateMoment(d.createDateEnd,d.createDateEndTime);
 const status=Number.isFinite(end)&&now>=end?'Completed':available==='open'?'Open':available==='upcoming'?'Upcoming':'Ongoing';
 const dates=[d.createDateStart,d.createDateEnd].map(createDateLabel).filter(Boolean);
 const deadline=creatorDateMoment(d.createAppEnd,d.createAppEndTime);
 const timing=status==='Open'?(Number.isFinite(deadline)?Math.max(1,Math.ceil((deadline-now)/86400000))+'d left to apply':'Applications open'):status==='Upcoming'?'Opens soon':status==='Ongoing'?'Registration closed':'Completed';
 return {c,d,status,timing,range:dates.length?dates.join(' – '):c.publicReference?'29/11/2026 – 20/12/2026':c.ends||'',city:eventLocation(c),
  tags:[eventType(c),d.createCategory,...(d.createSubcategories?.length?d.createSubcategories:[d.createSubcategory]),...(createPreviewSizeValid(c.min,c.max)?[creatorAboutTeam(c.min,c.max)]:[]),...eventAudience(c).split(' · ')].filter(Boolean)};
}
function activityEventArtwork(info){
 const c=info.c,src=c.banner||(eventHasCover(c)?'hack-hustly-cover.png':'');
 return '<span class="home-art activity-art" aria-hidden="true">'+(src?'<img src="'+esc(src)+'" alt="">':'<span>'+esc(c.title.trim().split(/\s+/).slice(0,2).map(x=>x.charAt(0)).join('').toUpperCase())+'</span>')+'</span>';
}
function activityContestCard(info,host){
 const {c,status,timing,range,city,tags}=info;
 return '<button type="button" class="eventcard listcard home-listcard activity-contest" data-a="'+(host?'go:host':'activity-quick')+'"'+(host?'':' aria-haspopup="dialog"')+'>'+activityEventArtwork(info)+'<span class="pad"><span class="titleline"><strong data-no-i18n>'+esc(c.title)+'</strong>'+homeStatusBadge(info)+'</span><span class="home-organization" data-no-i18n>'+esc(c.org)+'</span><span class="home-meta"><span class="home-deadline '+(status==='Open'?'is-open':'')+'"><i aria-hidden="true"></i>'+esc(timing)+'</span>'+[city,range].map((v,i)=>v?'<span>'+homeIcon(i?'calendar':'globe')+' '+esc(v)+'</span>':'').join('')+'</span><span class="home-tags">'+tags.map(k=>badge(esc(k))).join('')+'</span></span></button>';
}
function activityJoinedPreview(){
 const info=activityEventInfo(),{c,status,timing,range,city,tags}=info;
 const hasEntry=!!s.team.form;
 return '<div class="quick-head">'+homeStatusBadge(info)+'<div class="quick-toolbar">'+btn('close-dialog','×','icon-only close-quick').replace('data-a="close-dialog"','data-a="close-dialog" aria-label="Close"')+'</div></div>'+activityEventArtwork(info)+'<h2 class="quick-title" data-no-i18n>'+esc(c.title)+'</h2><p class="home-organization" data-no-i18n>'+esc(c.org)+'</p><div class="home-meta"><span>'+esc(timing)+'</span><span>'+homeIcon('globe')+' '+esc(city)+'</span>'+ (range?'<span>'+homeIcon('calendar')+' '+esc(range)+'</span>':'')+'</div><div class="home-tags">'+tags.map(k=>badge(esc(k))).join('')+'</div><p class="activity-quick-description" data-no-i18n>'+esc(c.desc||'')+'</p><div class="stack tight">'+(hasEntry?btn('activity-open:application',s.team.registered?'View application':'Continue application','primary'):status==='Open'?applicantCTA(c):'')+btn('activity-open:info','View competition')+'</div>';
}
function activities(){
 const host=s.role==='organizer',f=s.activityFilters||{},tab=s.activityTab||'Competitions',info=activityEventInfo(),statusNow=info.status;
 const fits=(k,v)=>!f[k]||f[k]==='All'||f[k]===v;
 const filters=['All','Open','Upcoming','Ongoing','Completed'];
 const section=(title,key,values,rows,empty,icon,isContest=false)=>{
   const active=f[key]||'All',id='activity-'+key+'-title';
   const header='<div class="activity-section-head"><h2 id="'+id+'">'+projectIcon(icon)+esc(title)+(rows.length?' <span>'+rows.length+'</span>':'')+'</h2><div class="activity-status" role="group" aria-labelledby="'+id+'">'+values.map(v=>projectControl('act-'+key,v,v,active===v)).join('')+'</div></div>';
   return '<section class="activity-section">'+header+(rows.length?'<div class="activity-entries"><p>Showing 1 to '+rows.length+' of '+rows.length+' entries</p><div class="activity-cards">'+rows.join('')+'</div></div>':'<div class="activity-empty'+(isContest?' is-competition':'')+'">'+(isContest?projectIcon(icon):'')+'<span>'+esc(active!=='All'?'No matching activities.':empty)+'</span></div>')+'</section>';
 };
 const tabs='<div class="activity-tabs" role="tablist" aria-label="Activity type">'+['Competitions','Projects'].map((v,i)=>'<button type="button" id="activity-tab-'+i+'" role="tab" aria-controls="activity-panel" aria-selected="'+(v===tab)+'" data-p="activity-tab:'+v+'">'+v+'</button>').join('')+'</div>';
 let panels='';
 if(tab==='Competitions'){
   panels=section("Competitions You've Joined",'joined',filters,s.team.form&&fits('joined',statusNow)?[activityContestCard(info,false)]:[],"You haven't joined any competitions yet.",'cup',true)+section("Competitions You've Hosted",'hosted',filters,host&&fits('hosted',statusNow)?[activityContestCard(info,true)]:[],"You haven't hosted any competitions yet.",'cup',true);
 }else{
   const applicationStatus=p=>{const entry=(s.projectApplications||{})[p.id];return entry?entry.status==='Rejected'||entry.status==='rejected'?'Rejected':'Pending':''};
   panels=section('Your Projects','mine',['All','Active','Completed'],(s.localProjects||[]).filter(p=>fits('mine',p.status)).map(p=>projectCard(p,{lead:true})),"You haven't joined any projects yet.",'folder')+section("Projects You're Applying To",'applying',['All','Pending','Rejected'],allProjects().filter(p=>applicationStatus(p)&&fits('applying',applicationStatus(p))).map(p=>projectCard(p,{application:true})),"You haven't applied to any projects yet.",'folder');
 }
 return '<div class="activity-page"><h1><span>Your Activity</span></h1><p>Everything you\'re involved in — competitions and projects, in one place.</p>'+tabs+'<div id="activity-panel" role="tabpanel" aria-labelledby="activity-tab-'+(tab==='Competitions'?0:1)+'">'+panels+'</div></div>';
}
function projectDetail(){
 const p=allProjects().find(x=>x.id===s.projectSelected);
 if(!p)return projects();
 const tab=s.projectDetailsTab||'Details',applied=!!(s.projectApplications||{})[p.id],followed=!!(s.projectFollows||{})[p.id],comments=(s.projectComments||{})[p.id]||[];
 const query=id=>s.projectMemberQueries?.[id]||'';
 const member=id=>p.org.toLowerCase().includes(query(id).toLowerCase())?'<div class="p-member"><span>'+esc(p.org.charAt(0))+'</span><p><b>'+esc(p.org)+'</b><small>Lead</small></p></div>':'<p class="muted">No members match your search.</p>';
 const search=(id,ph)=>'<form id="'+id+'" role="search"><input type="search" placeholder="'+ph+'" aria-label="'+ph+'" value="'+esc(query(id))+'"></form>';
 const apply=(name)=>p.recruit==='Open'?(applied?'<span class="p-chip">Application submitted</span>':projectControl('apply',p.id,name,true)):'';
 const details=tab==='Timeline'?'<div class="project-stats">'+['Project started|Dec 17, 2026','Running for|0 days','Last active|0 days ago'].map(a=>'<div class="project-stat"><p>'+a.split('|')[0]+'</p><b>'+a.split('|')[1]+'</b></div>').join('')+'</div><h2>Milestones (0)</h2><p class="project-empty">No milestones yet. The lead hasn’t started the timeline.</p>':tab==='Team'?'<h2>Team ('+p.members+')</h2>'+search('p-team-search','Search members by name…')+member('p-team-search'):'<h2>Project details</h2><p class="project-summary" data-no-i18n>'+esc(p.desc)+'</p>'+(p.role?'<div class="project-open-roles"><div><b>Open roles: '+esc(p.role)+'</b><p>Applying takes less than a minute.</p></div>'+apply('Apply now')+'</div><h2>Roles needed</h2><div class="project-role-fields"><b>'+esc(p.role)+'</b><span>0/'+Math.max(1,p.max-1)+' filled</span><div class="project-tags">'+(p.skills||['React','Python']).map(v=>'<span class="p-chip">'+esc(v)+'</span>').join('')+'</div></div>':'')+'<h2>Comments ('+comments.length+')</h2><form id="project-comment" data-project-id="'+p.id+'"><input id="project-comment-content" placeholder="Add a comment…" aria-label="Add a comment…" maxlength="600" required><button class="btn">Post</button></form>'+(comments.length?comments.map(q=>'<p class="project-comment" data-no-i18n>'+esc(q)+'</p>').join(''):'<p class="muted project-comment">No comments yet. Be the first to say something.</p>');
 return '<div class="project-detail-shell"><div class="project-detail-hero">'+projectControl('back-list','','‹ Back',false)+'<div class="project-tags"><span class="p-chip good">'+esc(p.status)+'</span><span class="p-chip blue">'+esc(p.recruit)+'</span><span class="p-chip">'+esc(p.type)+'</span></div><h1 data-no-i18n>'+esc(p.title)+'</h1><p data-no-i18n>'+esc(p.desc)+'</p><p class="project-byline project-detail-byline"><span>'+esc(p.duration)+'</span> · <span>Led by</span> <span data-no-i18n>'+esc(p.org)+'</span></p><div class="project-detail-actions">'+apply('Apply now')+projectControl('follow',p.id,followed?'Following':'Follow',false)+projectControl('share',p.id,'Copy project link',false)+projectControl('report',p.id,'Report',false)+'</div></div><div class="project-detail-stats"><span><b>0</b> views</span><span><b>'+comments.length+'</b> comments</span><span><b>'+(p.followers+(followed?1:0))+'</b> followers</span></div><div class="project-detail-nav">'+['Details','Timeline','Team'].map(v=>projectControl('detail-tab',v,v,tab===v)).join('')+'</div><div class="project-detail-main"><aside>'+projectImage(p)+'<h2>TEAM ('+p.members+')</h2>'+search('p-side-search','Search members…')+member('p-side-search')+'</aside><section>'+details+'</section></div></div>';
}
let projectDraft,projectApply;
function pnew(){projectDraft={title:'',desc:'',type:'',duration:'',start:'',end:'',privacy:'Public',recruit:'Open now',roles:[{name:'',count:1,skills:[]}],questions:[],links:[],step:1};dialog='project-new';render();$('#p-title')?.focus();}
function projectModal(){
 let content='', title='';
 if(dialog==='project:discard'&&projectDraft){title='Discard this project?';content='<div class="project-form-head"><h2>'+title+'</h2></div><div class="project-form"><p>Everything you have filled in will be lost. Nothing is saved until you create the project.</p><div class="project-form-foot">'+projectControl('keep-draft','','Cancel',false)+projectControl('discard','','Discard',true)+'</div></div>';}
 else if(dialog==='project-new'&&projectDraft){
   const d=projectDraft,main=d.step===1,name=main?'About your project':'Recruiting';
   title='Create a project';content='<div class="project-form-head"><div><h2>'+title+'</h2><p>Step '+d.step+' of 2 · '+name+'</p></div>'+projectControl('close','','×',false)+'</div><form id="'+(main?'project-form-one':'project-form-two')+'" class="project-form"><h3>'+name+'</h3>'+
   (main?'<label>Title*<input id="p-title" maxlength="80" required placeholder="e.g. StudyBuddy App" data-pdraft="title" value="'+esc(d.title)+'"></label><label>Description*<textarea id="p-desc" rows="3" maxlength="1000" required placeholder="What are you building? Who is it for?" data-pdraft="desc">'+esc(d.desc)+'</textarea><small id="p-desc-count">'+d.desc.length+'/1000</small></label><div>Project type <span class="muted">(optional)</span><div class="project-form-choices">'+projectTypes.map(v=>projectControl('draft-type',v,v,d.type===v)).join('')+'</div></div><div>Duration*<div class="project-form-choices">'+projectDurations.map(v=>projectControl('draft-duration',v,v,d.duration===v)).join('')+'</div></div><div class="project-form-columns"><label>Start date<input type="date" data-pdraft="start" value="'+esc(d.start)+'"></label><label>End date<input type="date" data-pdraft="end" value="'+esc(d.end)+'"></label></div><div class="project-form-columns"><div>Privacy*<div class="project-form-choices">'+['Public','Private'].map(v=>projectControl('draft-privacy',v,v,d.privacy===v)).join('')+'</div></div><div>Recruitment*<div class="project-form-choices">'+['Open now','Not yet'].map(v=>projectControl('draft-recruit',v,v,d.recruit===v)).join('')+'</div></div></div><div><label>Cover image (1:1)<input type="file" accept="image/*"></label><label>Gallery photos <span class="muted">(optional)</span><input type="file" accept="image/*" multiple></label></div><div>Related links <span class="muted">(optional)</span><div class="project-form-columns"><input id="p-link-title" placeholder="Title" aria-label="Link title"><input id="p-link-href" placeholder="https://…" aria-label="Link URL"></div>'+projectControl('draft-link','','Add link',false)+d.links.map((v,i)=>'<p>'+esc(v.title)+' '+projectControl('remove-link',i,'Remove',false)+'</p>').join('')+'</div><div class="project-form-foot">'+projectControl('close','','Cancel',false)+'<button class="btn primary">Next: Recruiting →</button></div>'
   :'<div>Roles needed <span class="muted">(optional)</span><p class="muted">Not looking for teammates? Skip this. Adding roles helps people know how they can join.</p>'+d.roles.map((r,i)=>'<div class="project-role-fields"><div class="project-form-columns"><input placeholder="e.g. Backend Dev" aria-label="Role name" data-pdraft="role-name-'+i+'" value="'+esc(r.name)+'"><input type="number" min="1" max="10" aria-label="Open seats" data-pdraft="role-count-'+i+'" value="'+r.count+'"></div>'+projectControl('role-remove',i,'Remove role',false)+'<label>Skills needed for this role<input placeholder="Type a skill and press Enter" data-project-skill="'+i+'"></label><div class="project-form-choices">'+[...new Set([...r.skills,'Figma','React','Node.js','Python','PostgreSQL','UI/UX Design','Copywriting','Digital Marketing','Data Analysis','TypeScript','Pitching'])].map(v=>projectControl('skill-'+i,v,(r.skills.includes(v)?'✓ ':'+ ')+esc(v),r.skills.includes(v))).join('')+'</div></div>').join('')+projectControl('new-role','','+ Add role',false)+'</div><div>Custom questions <span class="muted">(optional, max 10)</span>'+d.questions.map((q,i)=>'<div class="project-form-columns"><input aria-label="Custom question" data-pdraft="question-'+i+'" value="'+esc(q)+'">'+projectControl('remove-question',i,'Remove',false)+'</div>').join('')+projectControl('new-question','','+ Add question',false)+'</div><label>Team size target*<input type="number" id="p-team-total" value="'+projectTeamSize()+'" readonly></label><p class="muted">Set automatically from your roles: <span id="p-team-hint">'+projectTeamSize()+'</span> = every open seat plus you as the lead.</p><div class="project-form-foot">'+projectControl('draft-back','','← Back',false)+'<button class="btn primary">Create project</button></div>')+'</form>';
 }else{
   const [_,verb,id]=dialog.split(':'),p=allProjects().find(i=>i.id===id);
   if(p){title=verb==='apply'?'Apply to '+p.title:p.title;content='<div class="project-form-head"><div><h2>'+esc(title)+'</h2><p>'+esc(p.org)+'</p></div>'+projectControl('close','','×',false)+'</div>';
   if(verb==='apply'&&projectApply){
     const d=projectApply,skills=[...new Set([...(p.skills||[]),'Figma','React','Node.js','Python','Docker','PostgreSQL','UI/UX Design','Copywriting','Marketing','Data Analysis','Excel','Pitching'])],main=d.step===1;
     if(!main)title='Submit your profile';
     content='<div class="project-form-head"><div><h2>'+esc(title)+'</h2><p>Step '+d.step+' of 2</p></div>'+projectControl('close','','×',false)+'</div><form id="'+(main?'project-apply-one':'project-apply')+'" data-project-id="'+p.id+'" class="project-form">'+(main?'<label>Role you’re applying for*<select id="p-apply-role" required><option value="">Choose a role</option><option '+(d.role?'selected':'')+' value="'+esc(p.role||p.type)+'">'+esc(p.role||p.type)+' ('+Math.max(1,p.max-1)+' spot)</option></select></label><div>Relevant skills <span class="muted">(optional)</span><div class="project-form-choices">'+skills.map(v=>projectControl('apply-skill',v,esc(v),d.skills.includes(v))).join('')+'</div></div><label>Why do you want to join? <span class="muted">(optional)</span><textarea id="p-apply-note" placeholder="A sentence or two is fine" maxlength="500">'+esc(d.note)+'</textarea></label><div class="project-form-foot"><button class="btn primary">Continue →</button></div>'
        :'<p>You’re logged in — this is what '+esc(p.org)+' will see with your application.</p><div class="p-member"><span>P</span><p><b>Project Applicant</b><small>applicant@example.org</small></p></div><div class="project-form-foot">'+projectControl('apply-back','','← Back',false)+'<button class="btn primary">Submit application</button></div>')+'</form>';
   } else if(verb==='report'){
     title='Report project';content='<div class="project-form-head"><h2>'+title+'</h2>'+projectControl('close','','×',false)+'</div><form id="project-report" data-project-id="'+p.id+'" class="project-form"><label>Reason<textarea maxlength="500" required></textarea></label><div class="project-form-foot">'+projectControl('close','','Cancel',false)+'<button class="btn primary">Submit report</button></div></form>';
   }
   }
 }
 $('#dialog').innerHTML=content?'<div class="modalback project-modalback"><section class="card modal project-modal" role="dialog" aria-label="'+esc(title)+'" aria-modal="true">'+content+'</section></div>':'';
}
const projectTeamSize=()=>1+projectDraft.roles.filter(r=>r.name.trim()).reduce((n,r)=>n+r.count,0);
document.addEventListener('input',e=>{
 const key=e.target.dataset.pdraft;
 if(e.target.id==='p-apply-note'&&projectApply)projectApply.note=e.target.value;
 if(e.target.id==='p-apply-role'&&projectApply)projectApply.role=e.target.value;
 if(e.target.id==='project-query'){
   const value=e.target.value,pos=e.target.selectionStart;s.projectFilters={...(s.projectFilters||{}),query:value};render();const now=$('#project-query');if(now){now.focus();try{now.setSelectionRange(pos,pos);}catch{}}return;
 }
 if(!key||!projectDraft)return;
 if(key.startsWith('role-')){const [,p,i]=key.split('-');projectDraft.roles[i][p]=p==='count'?Math.max(1,Math.min(10,Number(e.target.value)||1)):e.target.value;const n=$('#p-team-total'),h=$('#p-team-hint');if(n)n.value=projectTeamSize();if(h)h.textContent=projectTeamSize();}
 else if(key.startsWith('question-'))projectDraft.questions[key.split('-')[1]]=e.target.value;
 else{projectDraft[key]=e.target.value;if(key==='desc')$('#p-desc-count').textContent=e.target.value.length+'/1000';}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.dataset.projectSkill!==undefined){e.preventDefault();const v=e.target.value.trim(),r=projectDraft.roles[e.target.dataset.projectSkill];if(v&&!r.skills.includes(v))r.skills.push(v);render();}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-p]');if(!b)return;
 const [a,...tokens]=b.dataset.p.split(':'),v=tokens.join(':'), d=projectDraft;
 if(projectMultiKeys.includes(a)){const f=s.projectFilters||{}, current=projectSelectedValues(f[a]);keepProjectChoice=a;s.projectFilters={...f,[a]:current.includes(v)?current.filter(x=>x!==v):[...current,v]};}
 else if(['status','recruit','view','sort'].includes(a)){const f=s.projectFilters||{};keepProjectChoice='';s.projectFilters={...f,[a]:f[a]===v&&!['view','sort'].includes(a)?'':v};}
 else if(a==='activity-tab')s.activityTab=v;
 else if(a.startsWith('act-'))s.activityFilters={...(s.activityFilters||{}),[a.slice(4)]:v};
 else if(a==='trending')s.projectTrendAll=!s.projectTrendAll;
 else if(a==='close'){if(dialog==='project-new'&&projectDraft&&(projectDraft.title||projectDraft.desc||projectDraft.duration)){dialog='project:discard';}else{dialog='';projectDraft=null;projectApply=null;}}
 else if(a==='discard'){dialog='';projectDraft=null;}
 else if(a==='keep-draft')dialog='project-new';
 else if(a==='apply-back')projectApply.step=1;
 else if(a==='apply-skill'&&projectApply){projectApply.skills=projectApply.skills.includes(v)?projectApply.skills.filter(k=>k!==v):[...projectApply.skills,v];}
 else if(a==='detail'){s.projectReturn=s.page;go('project-detail');s.projectSelected=v;s.projectDetailsTab='Details';s.projectMemberQueries={};window.scrollTo(0,0);}
 else if(a==='apply'&&!(s.projectApplications||{})[v]){projectApply={step:1,role:'',note:'',skills:[]};dialog='project:apply:'+v;}
 else if(a==='detail-tab'){s.projectDetailsTab=v;}
 else if(a==='back-list'){go(s.projectReturn==='activities'?'activities':'projects');window.scrollTo(0,0);}
 else if(a==='share'){const u=new URL(location.href);u.searchParams.set('project',v);navigator.clipboard?.writeText(u.toString()).then(()=>toast('Project link copied.')).catch(()=>{});return;}
 else if(a==='report')dialog='project:report:'+v;
 else if(a==='follow'){const f=s.projectFollows||{};s.projectFollows={...f,[v]:!f[v]};}
 else if(a==='new-role'&&d)d.roles.push({name:'',count:1,skills:[]});
 else if(a==='role-remove'&&d)d.roles.splice(+v,1);
 else if(a==='new-question'&&d&&d.questions.length<10)d.questions.push('');
 else if(a==='remove-question'&&d)d.questions.splice(+v,1);
 else if(a==='remove-link'&&d)d.links.splice(+v,1);
 else if(a==='draft-link'&&d){const name=$('#p-link-title').value.trim(),href=$('#p-link-href').value.trim();if(name&&/^https?:\/\//i.test(href))d.links.push({title:name,href});else return;}
 else if(a==='draft-back'&&d)d.step=1;
 else if(a.startsWith('skill-')&&d){const r=d.roles[a.slice(6)];r.skills=r.skills.includes(v)?r.skills.filter(x=>x!==v):[...r.skills,v];}
 else if(a.startsWith('draft-')&&d)d[a.slice(6)]=v;
 render();
 if(projectMultiKeys.includes(a)){[...document.querySelectorAll('.project-multi-choice input')].find(el=>el.dataset.p===a+':'+v)?.focus();}
});
function projectSubmit(e){
 const id=e.target.id;
 if(id==='project-search'){s.projectFilters={...(s.projectFilters||{}),query:$('#project-query').value};render();return true;}
 if(id==='project-form-one'&&projectDraft){if(!projectDraft.duration){toast('Select a duration.');return true;}projectDraft.step=2;render();return true;}
 if(id==='project-form-two'&&projectDraft){const d=projectDraft,p={id:'local-'+Date.now(),title:d.title,desc:d.desc,org:'Project Team',type:d.type||'Others',duration:d.duration,recruit:d.recruit==='Open now'?'Open':'Closed',status:'Active',private:d.privacy==='Private',role:d.roles.find(r=>r.name.trim())?.name||'',members:1,max:projectTeamSize(),skills:d.roles.find(r=>r.name.trim())?.skills||[],followers:0,shade:0,links:d.links};s.localProjects=[p,...(s.localProjects||[])];go('activities');s.activityTab='Projects';projectDraft=null;render();return true;}
 if(id==='p-team-search'||id==='p-side-search'){(s.projectMemberQueries??={})[id]=String(e.target.querySelector('input').value).slice(0,160);render();return true;}
 if(id==='project-comment'){const msg=$('#project-comment-content').value.trim(),key=e.target.dataset.projectId,c=s.projectComments||{};if(msg)s.projectComments={...c,[key]:[...(c[key]||[]),msg]};render();return true;}
 if(id==='project-report'){s.reportedProjects={...(s.reportedProjects||{}),[e.target.dataset.projectId]:true};dialog='';toast('Report submitted.');render();return true;}
 if(id==='project-apply-one'&&projectApply){if(!projectApply.role)return true;projectApply.step=2;render();return true;}
 if(id==='project-apply'){s.projectApplications={...(s.projectApplications||{}),[e.target.dataset.projectId]:true};dialog='';projectApply=null;render();return true;}
 return false;
}
const eventTabs=[['overview','Overview'],['teams','Find teams'],['team','Your team'],['rounds','Rounds & submissions'],['discussion','Discussion'],['results','Results']];
function tabs(items,prefix){
 return '<nav class="tabs" aria-label="Các mục">'+items.map(([a,n])=>'<button type="button" class="tab" data-a="'+prefix+':'+a+'" '+(s.tab===a?'aria-current="page"':'')+'>'+n+'</button>').join('')+'</nav>';
}
const evSections=[['overview','Overview'],['rounds','Rounds'],['prizes','Prizes'],['organizers','Organizers'],['updates','Updates']];
// The event overview and creator preview use the same section navigation.
let draftEventFocus='overview';
function eventSectionNavigation(isDraft=false,initial='overview'){
 const mode=isDraft?'draft':'event';
 const prefix=isDraft?'create-event-jump:':'evjump:';
 return '<nav class="event-jump" data-event-jump="'+mode+'" aria-label="Sections of this competition">'+evSections.map(([key,label],i)=>'<button type="button" data-a="'+prefix+(isDraft?i:key)+'" data-event-section="'+key+'"'+(key===initial?' aria-current="location"':'')+'>'+label+(!isDraft&&key==='updates'?eventUnreadBadge():'')+'</button>').join('')+'</nav>';
}
function eventNavTarget(mode,key){
 if(mode==='draft'){
  const i=evSections.findIndex(([id])=>id===key);
  return i<0?null:$('#create-review-section-'+i)?.closest?.('.event-section');
 }
 return $('#ev-'+(key==='overview'?'about':key));
}
function eventNavActive(nav,key){
 for(const button of nav.querySelectorAll('[data-event-section]')){
  if(button.dataset.eventSection===key)button.setAttribute('aria-current','location');
  else button.removeAttribute('aria-current');
 }
}
function eventNavTop(nav){
 const bar=nav.closest?.('.creator-review')?.querySelector?.('.creator-review-bar');
 return Math.max(72,(bar?.getBoundingClientRect?.().height||0)+12);
}
function eventNavVisibleSection(nav){
 const mode=nav.dataset.eventJump;
 if(mode==='event'&&s.eventFocus==='updates'||mode==='draft'&&draftEventFocus==='updates')return 'updates';
 if(eventNavSelection?.nav===nav)return eventNavSelection.key;
 const y=window.scrollY||0, height=document.documentElement?.scrollHeight||0;
 if(y<=4)return 'overview';
 const atEnd=height>0&&y+(window.innerHeight||0)>=height-3;
 const offset=eventNavTop(nav)+(atEnd?48:4);
 let key='overview';
 for(const [id] of evSections){
  const el=eventNavTarget(mode,id);
  if(el&&el.getBoundingClientRect().top<=offset)key=id;
 }
 return key;
}
function syncEventNav(){
 const nav=$('[data-event-jump]');
 if(nav?.dataset?.eventJump)eventNavActive(nav,eventNavVisibleSection(nav));
}
let eventNavFrame=0,eventNavSelection=null;
const eventNavUseScroll=()=>{eventNavSelection=null;};
for(const type of ['wheel','touchstart','pointerdown'])window.addEventListener?.(type,eventNavUseScroll,{passive:true,capture:true});
window.addEventListener?.('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','End','Home',' '].includes(e.key))eventNavUseScroll();},{capture:true});
function queueEventNav(){
 if(eventNavFrame)return;
 if(typeof window.requestAnimationFrame!=='function'){syncEventNav();return;}
 eventNavFrame=window.requestAnimationFrame(()=>{eventNavFrame=0;syncEventNav();});
}
window.addEventListener?.('scroll',queueEventNav,{passive:true});
window.addEventListener?.('resize',queueEventNav);
function jumpEventSection(mode,key){
 if(!evSections.some(([id])=>id===key))return;
 const nav=$('[data-event-jump]');
 if(nav?.dataset?.eventJump!==mode)return;
 const target=eventNavTarget(mode,key);
 eventNavSelection={nav,key};
 if(key==='overview'||key==='updates')window.scrollTo({top:0,behavior:'auto'});
 else if(target)window.scrollTo({top:Math.max(0,(window.scrollY||0)+target.getBoundingClientRect().top-eventNavTop(nav)),behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});
 eventNavActive(nav,key);
}
function dayTile(d,m='DEC',y='2026',inline=false){
 const tag=inline?'span':'div';
 return '<'+tag+' class="day-tile"><small>'+esc(m)+'</small><b>'+esc(d)+'</b><small>'+esc(y)+'</small></'+tag+'>';
}
const eventSection=(id,title,content)=>'<section class="event-section" id="ev-'+id+'"><h2>'+title+'</h2>'+content+'</section>';
let teamCoverPreview=null;
const takingPart=()=>s.role==='participant'&&s.page==='event';
/* Match the configured organizer method and questions without posting to a real service. */
const applicantNativeRegistration=c=>c.method!=='external';
function registrationAvailability(c,now=Date.now()){
 if(!c.published||!c.reg)return 'closed';
 if(!c.authoredRegistrationSchedule)return 'open';
 const d=c.details||{},start=creatorDateMoment(d.createAppStart,d.createAppStartTime),end=creatorDateMoment(d.createAppEnd,d.createAppEndTime);
 return Number.isFinite(start)&&now<start?'upcoming':Number.isFinite(end)&&now>=end?'closed':'open';
}
function applicantCTA(c,label='Register',style='primary',disabled=false){
 disabled ||= registrationAvailability(c)!=='open';
 if(applicantNativeRegistration(c))return btn('etab:apply',label,style,disabled);
 const href=!disabled&&c.published&&c.reg?hostRegLink(c.external):'';
 return href?'<a class="btn '+style+'" data-applicant-external href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>':btn('etab:apply',label,style,true);
}
const applicantCustomQuestions=c=>Array.isArray(c.questions);
// Keep existing drafts intact after a host edit so no member answers are discarded.
const applicantTeamSize=()=>s.applyDraft?.size??Math.min(s.c.max,s.c.min===1?1:s.team.size);
function applicantQuestions(c,group,size){
 if(!applicantCustomQuestions(c))return [];
 return c.questions.flatMap((q,i)=>{
  if(!q||q.group!==group||!String(q.text||'').trim())return [];
  const members=group==='members'?Array.from({length:size},(_,m)=>m):[null];
  return members.map(m=>({q,type:hostRegTypes.includes(q.type)?q.type:'Short answer',id:'app-q-'+i+(m===null?'':'-'+m),member:m}));
 });
}
const applicantOptions=q=>q.type==='Yes / No'?['Yes','No']:q.type==='Linear scale'?['1','2','3','4','5']:Array.from(new Set(String(q.options||'').split('\n').map(x=>x.trim()).filter(Boolean)));
const applicantQuestionVersion=c=>JSON.stringify(applicantCustomQuestions(c)?c.questions:null);
const applicantFileAnswers=new Map();
let applicantFileVersion='';
const applicantPriorAnswers=c=>s.applyDraft?.questionsVersion===applicantQuestionVersion(c)?s.applyDraft.questionAnswers||{}:{};
function applicantQuestionHTML(item,answers){
 const {q,type,id,member}=item, value=answers[id], options=applicantOptions(q), checked=x=>Array.isArray(value)?value.includes(x):x===value, attr='data-app-question="'+id+'"', required=q.required?' required':'';
 const question='<span'+(q.templateKey?'':' data-no-i18n')+'>'+esc(q.text)+'</span>'+(q.required?' <span class="apply-required">*</span>':'');
 const title=member===null?'':(member===0?'Team leader: ':'Teammate '+member+': ');
 const name=title+question, helper=(q.helper?'<small class="muted" data-no-i18n>'+esc(q.helper)+'</small>':'')+(q.image&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(q.image)?'<img class="creator-question-image" alt="Question image" src="'+esc(q.image)+'">':'');
 let field;
 if(['Checkboxes','Multiple choice','Yes / No','Linear scale'].includes(type)){
  const choice=type==='Checkboxes'?'checkbox':'radio';
  return '<fieldset class="stack tight"><legend>'+name+'</legend>'+helper+options.map((o,i)=>'<label class="small" for="'+id+'-'+i+'"><input id="'+id+'-'+i+'" name="'+id+'" type="'+choice+'" value="'+esc(o)+'" '+attr+(checked(o)?' checked':'')+(choice==='radio'?required:'')+'><span data-no-i18n> '+esc(o)+'</span></label>').join('')+'</fieldset>';
 }
 if(type==='Dropdown')field='<select id="'+id+'" '+attr+required+'><option value="">Select an option</option>'+options.map(o=>'<option value="'+esc(o)+'"'+(checked(o)?' selected':'')+' data-no-i18n>'+esc(o)+'</option>').join('')+'</select>';
 else if(type==='Paragraph')field='<textarea id="'+id+'" '+attr+required+' rows="3" maxlength="2000">'+esc(value||'')+'</textarea>';
 else if(type==='File upload'){
  const file=value?.name;
  field='<input id="'+id+'" '+attr+' type="file"'+(!file?required:'')+'>'+(file?'<small class="muted" data-no-i18n>'+esc(file)+'</small>':'');
 }else{
  const htmlType=({'Number':'number','Date':'date','Email':'email','URL':'url'})[type]||'text';
  field='<input id="'+id+'" '+attr+required+' type="'+htmlType+'" maxlength="1000" value="'+esc(value||'')+'">';
 }
 return '<div class="stack tight"><label class="label" for="'+id+'">'+name+'</label>'+helper+field+'</div>';
}
function applicantReadAnswer(item,form){
 const {q,type,id}=item;
 if(['Checkboxes','Multiple choice','Yes / No','Linear scale'].includes(type)){
  const options=applicantOptions(q), selected=[...(form?.querySelectorAll('input[name="'+id+'"]:checked')||[])].map(el=>el.value).filter(x=>options.includes(x));
  return type==='Checkboxes'?[...new Set(selected)]:(selected[0]||'');
 }
 const el=form?.querySelector('#'+id);
 if(type==='File upload'){
  const f=el?.files?.[0];
  if(f){const record={name:String(f.name).slice(0,255),bytes:Number(f.size)||0};applicantFileAnswers.set(id,record);return record;}
  return applicantFileVersion===applicantQuestionVersion(s.c)?applicantFileAnswers.get(id)||null:null;
 }
 const value=String(el?.value||'').trim().slice(0,2000);
 if(el?.validity?.valid===false||type==='Dropdown'&&!applicantOptions(q).includes(value))return '';
 return value;
}
function applicantStageAnswers(form,group,size,validate=false){
 const {c}=s, version=applicantQuestionVersion(c), answers={...applicantPriorAnswers(c)};
 if(applicantFileVersion!==version){applicantFileAnswers.clear();applicantFileVersion=version;}
 for(const item of applicantQuestions(c,group,size)){
  const value=applicantReadAnswer(item,form);
  if(validate&&item.q.required&&(!value||Array.isArray(value)&&!value.length)){toast('Please answer all required questions.');return null;}
  answers[item.id]=value;
 }
 return {questionsVersion:version,questionAnswers:answers};
}
function applicantClearAttachments(){
 applicantFileAnswers.clear();applicantFileVersion='';
}
function applicantClearTemporaryMedia(){
 applicantClearAttachments();
 if(teamCoverPreview?.url)URL.revokeObjectURL(teamCoverPreview.url);
 teamCoverPreview=null;
}
function participantAuthoredRules(c){
 if(!c.roundInstructions&&!c.roundGuideURL&&!c.roundRuleItems)return '';
 return card('<h2>Round rules</h2>'+hostRoundRuleDetails(c),'participant-round-rules-card');
}
function applicantCollectAnswers(c,size){
 const answers=applicantPriorAnswers(c), all=['team','members','extra'].flatMap(group=>applicantQuestions(c,group,size));
 const entries=[];
 for(const {q,id,type,member} of all){
  const value=answers[id];
  if(q.required&&(!value||Array.isArray(value)&&!value.length||type==='File upload'&&!applicantFileAnswers.has(id)))return null;
  if(value&&(type!=='File upload'||applicantFileAnswers.has(id)))entries.push({question:q.text,member,value});
 }
 return entries;
}
function applicantAnswersHTML(t){
 if(!Array.isArray(t.customAnswers)||!t.customAnswers.length)return '';
 const text=v=>typeof v==='string'?v:Array.isArray(v)?v.join(', '):v?.name||'';
 return '<div class="stack tight">'+t.customAnswers.map(v=>'<div data-no-i18n><b>'+esc(v.question)+'</b>'+(v.member===null?'':v.member===0?' · Team leader':' · Teammate '+v.member)+'<p>'+esc(text(v.value))+'</p></div>').join('')+'</div>';
}
const mayStartApplication=()=>takingPart()&&registrationAvailability(s.c)==='open'&&applicantNativeRegistration(s.c)&&!s.team.form;
const mayConfirmApplication=()=>takingPart()&&s.c.published&&s.c.reg&&s.team.form&&applicantNativeRegistration(s.c)&&!s.team.registered;
const maySubmitEntry=()=>!multiPhases()&&takingPart()&&s.tab==='rounds'&&s.c.published&&s.team.form&&s.team.registered&&s.team.advanced&&s.c.roundOpen&&authoredRoundHasStarted(s.c)&&!s.team.submitted;
function setTeamCover(f){
 if(!f||!f.type.startsWith('image/'))return toast('Choose an image.');
 if(teamCoverPreview?.url)URL.revokeObjectURL(teamCoverPreview.url);
 teamCoverPreview={name:f.name,url:URL.createObjectURL(f)};
 const cover=$('[data-team-cover]');if(cover){
   const img=document.createElement('img');img.src=teamCoverPreview.url;img.alt='Team cover picture';
   cover.replaceChildren(img);
 }
}
let hostPreviewStep='team';
let hostPreviewValues=Object.create(null);
const hostCanPreview=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='registration';
function clearHostPreview(){s.previewReg=false;s.previewMember=false;hostPreviewStep='team';hostPreviewValues=Object.create(null);}
function hostPreviewQuestions(c,group){return applicantQuestions(c,group,1).map(item=>({...item,id:'preview-'+item.id}));}
function hostPreviewCapture(form){
 if(!form)return;
 for(const el of form.querySelectorAll?.('input,textarea,select')||[]){
  if(el.disabled||!el.id||el.type==='hidden')continue;
  const id=el.dataset?.appQuestion||el.id;
  if(el.type==='checkbox'||el.type==='radio'){
   const chosen=Array.from(form.querySelectorAll('input[name="'+el.name+'"]:checked')).map(i=>i.value);
   hostPreviewValues[id]=el.type==='radio'?(chosen[0]||''):chosen;
  }else if(el.type==='file'){
   if(el.files?.[0])hostPreviewValues[id]={name:String(el.files[0].name).slice(0,255)};
  }else hostPreviewValues[id]=String(el.value??'');
 }
}
function hostPreviewMove(next,form){
 if(!hostCanPreview()||!s.previewReg||hostRegDraft().method==='external')return;
 const hasExtra=hostRegDraft().questions.some(q=>q.group==='extra'&&q.text.trim());
 if(!['team','members',...(hasExtra?['extra']:[])].includes(next))return;
 hostPreviewCapture(form);
 hostPreviewStep=next;s.previewMember=next==='members';render(false);
}
function previewClosesIn(c){
 const end=Date.parse(eventDeadline(c));
 if(!Number.isFinite(end))return c.ends||'—';
 const minutes=Math.max(0,Math.floor((end-Date.now())/60000));
 if(!minutes)return 'Closed';
 const hours=Math.floor(minutes/60),days=Math.floor(hours/24);
 return days?days+'d '+(hours%24)+'h':hours?hours+'h '+(minutes%60)+'m':minutes+'m';
}
function registrationSteps(preview=false,previewConfig=null){
 const t=s.team,c=preview?(previewConfig||s.c):s.c, step=(preview?hostPreviewStep==='members':s.tab==='members'), a=preview?{}:s.applyDraft||{};
 const memberCount=preview?1:applicantTeamSize(), memberLimit=c.max;
 const extra=applicantQuestions(c,'extra',memberCount).length>0, extraStage=preview?hostPreviewStep==='extra':s.tab==='app-extra';
 const questionBlock=group=>{
  if(preview)return hostPreviewQuestions(c,group).map(item=>applicantQuestionHTML(item,hostPreviewValues)).join('');
  const answers={...applicantPriorAnswers(c)};
  if(applicantFileVersion!==applicantQuestionVersion(c))for(const item of applicantQuestions(c,group,memberCount))if(item.type==='File upload')delete answers[item.id];
  return applicantQuestions(c,group,memberCount).map(item=>applicantQuestionHTML(item,answers)).join('');
 };
 const leader='<div class="apply-member-person"><span class="apply-member-avatar">T</span><div><b>You</b> '+badge(preview?'Team leader':'TEAM LEADER')+(preview?'<p class="small muted">Not signed up yet</p>':'')+'</div>'+(preview?badge('No profile','warn'):'')+'</div>';
 const profile=preview?'<div class="apply-member-profile"><div><b>Add your profile</b><p class="small muted">Your details will fill this application automatically.</p></div>'+btn('preview-profile','Add your profile','primary')+'</div>':'';
 const members=!preview?Array.from({length:Math.max(0,memberCount-1)},(_,i)=>card('<div class="apply-member-person"><span class="apply-member-avatar">'+(i+1)+'</span><b>Teammate '+(i+1)+'</b>'+btn('apply-remove-member:'+(i+1),'Remove')+'</div>','apply-member-card')).join(''):'';
 const memberForm='<h3>Team Members</h3><p class="muted">Profiles come across automatically — only the organizer questions need answering.</p><div class="apply-members"><div class="titleline"><b>Members <span class="muted">· team size '+c.min+'–'+memberLimit+'</span></b><strong class="small apply-member-count">'+memberCount+'/'+memberLimit+' added</strong></div>'+(preview?'<p class="small muted">The first member is the team leader — that\'s you. Sign up before adding teammates.</p>':'')+card(leader+profile,'apply-member-card'+(preview?' apply-member-warning':''))+members+(preview?'<div class="apply-add-member preview-add-teammate" aria-disabled="true"><span class="preview-teammate-label"><span aria-hidden="true">＋</span> <span>Add teammate</span></span><small>'+hostRegT('Available once the team leader’s profile is set up','Dùng được khi đội trưởng đã có hồ sơ')+'</small></div>':'<button type="button" class="apply-add-member" data-a="apply-add-member" '+(memberCount>=memberLimit?'disabled':'')+'><span>＋ Add teammate</span></button>')+'<input id="teamSize" type="hidden" value="'+memberCount+'"></div>';
 const coverIcon='<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.4"/><path d="m3 17 6-6 4 3 3-3 5 5"/></svg>';
 const coverContent=!preview&&teamCoverPreview?'<img src="'+esc(teamCoverPreview.url)+'" alt="Team cover picture">':coverIcon+'<b>'+(!preview&&a.coverName?esc(a.coverName):'Drop a team cover photo')+'</b><span>or '+btn('apply-cover','browse files','cover-link',preview)+'</span>';
 const teamForm='<h3>Your Team</h3><p class="muted">Name your team and answer the team-level details.</p>'+field(preview?'prevName':'teamName','Team name <span class="apply-required">*</span>',preview?(hostPreviewValues.prevName||''):(a.name||t.name),'placeholder="e.g., The Brandsmiths" maxlength="50"'+(preview?'':' required'))+field(preview?'prevSlogan':'teamDraftSlogan','Team slogan <span class="apply-required">*</span>',preview?(hostPreviewValues.prevSlogan||''):(a.slogan||t.slogan),'placeholder="e.g., Small team, loud ideas" maxlength="55"'+(preview?'':' required'))+'<div><span class="label">Team cover picture <span class="apply-required">*</span></span><p class="small muted">Shown on your team card · 1:1 square</p><input type="file" id="teamCover" accept="image/*" hidden '+(preview?'disabled':'')+'><div class="banner-placeholder team-cover muted" data-team-cover>'+coverContent+'</div></div>'+(!preview&&!applicantCustomQuestions(c)?area('application',esc(c.question),a.answer||'','Your answer'):questionBlock('team'));
 const steps=[['team','Your Team'],['members','Team Members'],...(extra?[['extra','Additional Questions']]:[])];
 const stepIndex=Math.max(0,steps.findIndex(([key])=>key===hostPreviewStep));
 const previewStepTrack='<ol class="apply-steps host-preview-step-list" aria-label="Application steps">'+steps.map(([key,label],index)=>'<li><button type="button" class="host-preview-step'+(index<=stepIndex?' is-started':'')+'" data-a="preview-step:'+key+'"'+(index===stepIndex?' aria-current="step"':'')+'><span class="host-preview-step-bar" aria-hidden="true"></span><span class="host-preview-step-title"><span>'+label+'</span><span class="host-preview-step-arrow" aria-hidden="true">›</span></span></button></li>').join('')+'</ol>';
 return '<section class="apply-box"><div class="apply-head stack"><div class="titleline"><div class="row"><span class="host-thumb"></span><div><h1>'+esc(c.title)+'</h1><p class="muted small">'+esc(preview?(c.details?.createLocation&&c.details.createLocation!=='Select city'?c.details.createLocation:c.org):c.org)+'</p></div></div><div class="muted small apply-deadline">Closes in<br>'+badge(preview?esc(previewClosesIn(c)):c.reg?esc(c.ends):'Closed','warn')+'</div></div>'+(preview?previewStepTrack:'<div class="apply-steps"><button type="button" data-a="apply-back" class="done '+(!step&&!extraStage?'active':'')+'">Your Team <span aria-hidden="true">›</span></button><button type="button" data-a="apply-jump" class="'+(step?'active':'')+'">Team Members <span aria-hidden="true">›</span></button>'+(extra?'<button type="button" data-a="apply-extra-jump" class="'+(extraStage?'active':'')+'">Additional Questions <span aria-hidden="true">›</span></button>':'')+'</div>')+'</div><form id="'+(preview?'preview-form':extraStage?'apply-extra':step?'apply':'apply-team')+'"'+(preview?' novalidate':'')+' class="apply-fields stack">'+(extraStage?'<h3>Additional Questions</h3>'+questionBlock('extra'):step?memberForm+questionBlock('members'):teamForm)+'<div class="titleline apply-actions">'+btn(preview?(extraStage?'preview-step:members':step?'preview-step:team':'preview-close'):(extraStage?'apply-back-members':step?'apply-back':'etab:overview'),step||extraStage?'Back':'Cancel')+'<div class="apply-next">'+(preview?'<span class="small muted" role="status">Draft saved · just now</span>':a.savedAt?'<span class="small muted">Draft saved · just now</span>':'')+'<button class="btn primary" '+(!c.reg&&!preview?'disabled':'')+'>'+(extraStage||step&&!extra?(preview?hostRegT('Submit application','Nộp đơn'):'Submit application'):'Continue')+'</button></div></div></form></section>';
}
const eventMonth=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const eventDeadline=c=>{
 const d=c.details||{}, parts=String(c.ends||'').match(/(\d{2})\/(\d{2})\/(\d{4}).*?(\d{2}):(\d{2})/);
 return d.createAppEnd?d.createAppEnd+'T'+(d.createAppEndTime||'23:59')+':00+07:00':parts?parts[3]+'-'+parts[2]+'-'+parts[1]+'T'+parts[4]+':'+parts[5]+':00+07:00':'';
};
const eventCountdown=c=>{
 let n=Math.max(0,Math.floor((new Date(eventDeadline(c)).getTime()-Date.now())/1000))||0;
 return [Math.floor(n/86400),Math.floor(n%86400/3600),Math.floor(n%3600/60),n%60];
};
const eventLocation=c=>{const v=c.details?.createLocation;return v&&v!=='Select city'?v:'Trực tuyến';};
const eventType=c=>{const v=c.details?.createType;return v&&v!=='Select competition type'?v:'Hackathon';};
const eventAudience=c=>{const labels=['High School Student','University Student','Professional'];return (Array.isArray(c.details?.audience)&&c.details.audience.length?c.details.audience:labels.filter((_,i)=>c.details?.['createAudience'+i])).join(' · ')||'University Student';};
const eventDate=(value, fallback)=>{
 const m=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})/);
 return m?dayTile(m[3],eventMonth[Number(m[2])-1],m[1]):dayTile(fallback);
};
const poolIsTab=k=>['teams','team','rounds','announcements','discussion','coming','results'].includes(k);
// Record only Event Overview ↔ Pool in native history; leave the actual route untouched.
const eventHistoryKey='hustlyEventNavigationV1';
const eventHistoryAPI=()=>!creatorStandaloneEvent&&window.history;
function eventHistoryRead(state=eventHistoryAPI()?.state){
 const mark=state?.[eventHistoryKey];
 if(mark?.workspace!==fixtureStorageKey||!['organizer','participant'].includes(mark.role))return null;
 if(mark.view==='overview'&&['overview','updates'].includes(mark.focus))return mark;
 if(mark.view==='pool'&&poolIsTab(mark.tab))return mark;
 if(mark.view==='role')return mark;
 return null;
}
function eventHistoryWrite(method,mark){
 const api=eventHistoryAPI();
 if(typeof api?.[method]!=='function')return false;
 const state={...(api.state&&typeof api.state==='object'?api.state:{})};
 if(mark)state[eventHistoryKey]=mark;
 else delete state[eventHistoryKey];
 try{api[method](state,'');return true;}catch{return false;}
}
const eventHistoryOverview=()=>({workspace:fixtureStorageKey,role:s.role,view:'overview',focus:s.eventFocus==='updates'?'updates':'overview'});
const eventHistoryPool=(tab)=>({workspace:fixtureStorageKey,role:s.role,view:'pool',tab});
function eventHistoryApply(mark){
 s.role=mark.role;
 s.eventFocus=mark.view==='overview'?mark.focus:'overview';
 go(mark.view==='role'&&mark.role==='organizer'?'host':'event',mark.view==='pool'?mark.tab:'overview');
}
const eventHistoryInitial=eventHistoryRead();
if(eventHistoryInitial){s.role=eventHistoryInitial.role;s.page=eventHistoryInitial.view==='role'&&eventHistoryInitial.role==='organizer'?'host':'event';s.tab=eventHistoryInitial.view==='pool'?eventHistoryInitial.tab:'overview';s.eventFocus=eventHistoryInitial.view==='overview'?eventHistoryInitial.focus:'overview';}
let eventHistoryGoingBack=false;
function eventHistorySync(){
 const mark=eventHistoryRead();if(!mark)return;
 if(mark.view==='role'&&s.role===mark.role&&s.page===(s.role==='organizer'?'host':'event')&&s.tab==='overview')return;
 if(s.page==='event'&&s.role===mark.role&&mark.view==='pool'&&poolIsTab(s.tab)){
  if(mark.tab!==s.tab)eventHistoryWrite('replaceState',eventHistoryPool(s.tab));
 }else if(s.page==='event'&&s.role===mark.role&&mark.view==='overview'&&s.tab==='overview'){
  if(mark.focus!==s.eventFocus)eventHistoryWrite('replaceState',eventHistoryOverview());
 }else eventHistoryWrite('replaceState',null);
}
function eventHistoryNavigate(tab){
 if(s.page!=='event'||creatorStandaloneEvent)return false;
 if(s.tab==='overview'&&poolIsTab(tab)){
  if(eventHistoryWrite('replaceState',eventHistoryOverview()))eventHistoryWrite('pushState',eventHistoryPool(tab));
  return false;
 }
 const api=eventHistoryAPI();
 if(tab==='overview'&&poolIsTab(s.tab)&&eventHistoryRead()?.view==='pool'&&typeof api?.back==='function'){
  if(eventHistoryGoingBack)return true;
  eventHistoryGoingBack=true;
  try{api.back();return true;}catch{eventHistoryGoingBack=false;}
 }
 return false;
}
window.addEventListener?.('popstate',event=>{
 if(creatorStandaloneEvent)return;
 const mark=eventHistoryRead(event.state), wasBack=eventHistoryGoingBack;
 eventHistoryGoingBack=false;
 if(!mark){
  // A neutral SPA slot may have been repurposed since the Pool entry was made.
  if(wasBack){s.eventFocus='overview';go('event','overview');render();window.scrollTo(0,0);}
  return;
 }
 eventHistoryApply(wasBack?{...mark,view:'overview',focus:'overview'}:mark);
 render();
 window.scrollTo(0,0);
});

const eventIcon=(name,icon,action)=>'<button type="button" class="event-icon" aria-label="'+name+'" data-a="'+action+'">'+icon+'</button>';
const eventIcons={
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M20.9 13.36A9 9 0 0 1 10.64 3.1 9 9 0 1 0 20.9 13.36Z"/></svg>',
 back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m14.5 6-6 6 6 6"/></svg>',
 link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m10 13 4-4m-5 6-1.5 1.5a3 3 0 0 1-4.2-4.2l3.3-3.3a3 3 0 0 1 4.2 0m2.4-.2 1.5-1.5a3 3 0 1 1 4.2 4.2l-3.3 3.3a3 3 0 0 1-4.2 0"/></svg>',
 bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8m-11 11a2 2 0 0 0 4 0"/></svg>'
};
const eventLink=(href)=>{try {const u=new URL(href);return u.protocol==='https:'||u.protocol==='http:'?esc(u.href):'';}catch{return '';}};
function eventFooter(){
 return '<footer class="competition-footer"><button type="button" data-a="go:home" aria-label="hustly.space"><svg width="20" height="17" viewBox="0 0 46 40" aria-hidden="true"><path d="M3 35 13 4l30 7c-10 18-22 24-40 24Z M5 34 15 7l24 6 M7 33 18 8l15 14 M12 32 21 9l6 19 M17 31 23 10" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><nav aria-label="Footer">'+link('go:home','Competitions')+link('go:projects','Projects')+'<a href="https://www.hustlyspace.com/community" target="_blank" rel="noopener noreferrer">Community</a>'+link('go:activities','Your Activities')+'</nav><div class="competition-social"><a href="https://www.facebook.com/hhhustly.space" aria-label="Facebook" target="_blank" rel="noopener noreferrer">f</a><a href="https://www.instagram.com/hustly.space" aria-label="Instagram" target="_blank" rel="noopener noreferrer">◎</a><a href="mailto:hustly.space@gmail.com" aria-label="Email">✉</a></div></footer>';
}
const eventHasCover=c=>/^HACK@HUSTLY(?:\s|$)/i.test(c.title||'');
/* Announcements shown in Updates, the pool, and the main inbox share one local record. */
function noticeAll(){
  const old=(s.notices||[]).filter(x=>typeof x==='string').map((message,i)=>({id:'legacy-'+i,title:'Announcement',message,audience:'everyone',target:'',channel:'hustly',createdAt:'',sendAt:'',pinned:false}));
  return [...old,...(Array.isArray(s.announcements)?s.announcements.filter(n=>n&&typeof n.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(n.id)):[])];
}
function noticeAudience(record){
  const t=s.team||{};
  if(record.audience==='everyone')return true;
  if(!t.form)return false;
  if(record.audience==='round')return record.target==='reg'||(record.target==='build'?!!t.advanced:phaseEntered(phaseByKey(record.target),t));
  if(record.audience==='status')return record.target==='registered'?!!t.registered:record.target==='not-registered'&&!t.registered;
  if(record.audience==='teams')return record.target==='team';
  if(record.audience==='participants')return record.target==='participant';
  return false;
}
function noticeVisible(at=Date.now()){
  return noticeAll().filter(n=>(!n.sendAt||Number.isFinite(Date.parse(n.sendAt))&&Date.parse(n.sendAt)<=at)&&noticeAudience(n)).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
}
function noticeUnread(record){
  return !s.noticeRead?.[s.role]?.[record.id];
}
function noticeMark(id){
  if(!noticeVisible().some(n=>n.id===id))return false;
  const role=s.role;
  s.noticeRead={...s.noticeRead,[role]:{...s.noticeRead?.[role],[id]:true}};
  save();return true;
}
function noticeMarkAll(){
  for(const n of noticeVisible())noticeMark(n.id);
}
function noticeDate(a){
  const d=new Date(a.sendAt||a.createdAt);
  if(!Number.isFinite(d.getTime()))return '';
  const locale=window.hustlyLanguage?.locale==='vi'?'vi-VN':'en-GB';
  return new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(d);
}
function noticeCard(n){
  const imgs=(n.images||[]).map(i=>typeof i==='string'?i:i?.data||i?.dataUrl||i?.src||'').filter(i=>/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(i)).slice(0,6);
  return '<div data-notice-id="'+esc(n.id)+'" tabindex="-1">'+card('<div class="notice-card-head"><div><b data-no-i18n>'+esc(n.title)+'</b>'+(n.pinned?' '+badge('Pinned'):'')+'</div><small class="muted">'+esc(noticeDate(n))+'</small></div><p class="notice-card-copy" data-no-i18n>'+esc(n.message)+'</p>'+(imgs.length?'<div class="notice-media">'+imgs.map(i=>'<img alt="Announcement image" src="'+i+'">').join('')+'</div>':'')+(noticeUnread(n)?btn('notice-read:'+n.id,'Mark as read','ghost'):'') ,'notice-event-record')+'</div>';
}
function noticeOpen(id){
  const record=noticeVisible().find(n=>n.id===id);
  if(!record)return false;
  noticeMark(id);
  if(s.page==='event'&&poolIsTab(s.tab))go('event','announcements');
  else{go('event','overview');s.eventFocus='updates';}
  s.noticeFocus=id;s.poolUnread=false;return true;
}

const eventUnread=()=>noticeVisible().filter(noticeUnread).length;
const eventUnreadBadge=()=>eventUnread()?'<span class="event-unread">'+eventUnread()+'</span>':'';
function competitionEvent(t,c,main){
 const focus=s.eventFocus||'overview', d=c.details||{}, time=eventCountdown(c), loc=eventLocation(c);
 const cover=eventHasCover(c);
 const editedCover=/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(c.banner||'')?c.banner:'';
 const contestSocial=[['Facebook',d.createFB,'f'],['Instagram',d.createIG||(cover?'https://www.instagram.com/hustly.space':''),'◎'],['Website',d.createSite||(cover?'https://www.hustlyspace.com/':''),'⊕']].filter(([,u])=>eventLink(u)).map(([n,u,i])=>'<a class="event-icon" href="'+eventLink(u)+'" aria-label="'+n+'" target="_blank" rel="noopener noreferrer">'+i+'</a>').join('');
 const nav=eventSectionNavigation(false,focus==='updates'?'updates':'overview');
 const availability=registrationAvailability(c),closed=availability==='closed',upcoming=availability==='upcoming', applicantCount=c.publicReference&&closed?159:t.form?t.size:0, isApplicant=s.role==='participant';
 const workflow=!isApplicant?'':t.registered?btn('etab:team','Your team',closed?'':'primary'):t.form&&c.reg&&applicantNativeRegistration(c)?btn('confirm-open','Continue application','primary'):closed?btn('etab:apply','Register closed','',true):upcoming?btn('etab:apply','Registration not yet open','',true):applicantCTA(c);
 const applicationLabel=upcoming?'<p class="small muted event-app-label">APPLICATIONS</p><h2>Applications not yet open</h2>':closed?'<p class="small muted event-app-label">APPLICATIONS</p><h2>Applications closed</h2><p class="small muted closed-hint">Missed it? Follow the rounds live in the pool and get notified when the next season opens.</p>'+(applicantCount?'<p class="small participants-count">'+applicantCount+' participants</p>':''):'<p class="small muted">Applications close in</p><strong class="deadline">'+(time[0]?time[0]+'d '+time[1]+'h':time[1]?time[1]+'h '+time[2]+'m':time[2]+'m '+time[3]+'s')+'</strong>';
 const registration=card(applicationLabel+'<div class="stack tight">'+(closed?btn('etab:teams','Follow in the pool →','primary')+workflow:workflow+btn('etab:teams','Find teammates'))+'</div><div class="divider"></div><dl>'+(applicantCount?'<dt>Applicants</dt><dd>'+applicantCount+'</dd>':'')+'<dt>Team size</dt><dd>'+esc(c.min)+' – '+esc(c.max)+'</dd><dt>Location</dt><dd>'+esc(loc)+'</dd><dt>Open to</dt><dd>'+esc(eventAudience(c))+'</dd><dt>Type</dt><dd>'+esc(eventType(c))+'</dd></dl>','registration-side'+(closed?' event-closed':''));
 const share=s.hideShare?'':card('<div class="titleline"><span class="share-link-icon" aria-hidden="true">'+eventIcons.link+'</span><span class="small muted">Copy the link and share it with your friends to help more people find this competition.</span>'+eventIcon('Dismiss','×','dismiss-share')+'</div>'+btn('event-share','Copy link','primary'),'event-share');
 const actions='<div class="row event-assistant-actions">'+btn('ai:participant','✦ Hỏi trợ lý AI','ghost')+(s.role==='organizer'?btn('go:host','Edit Event Page'):'')+'</div>';
 return '<div class="event-page'+(cover?' event-branded':'')+(c.publicReference?' event-reference':'')+'"><div class="event-utility">'+(s.role==='organizer'?'':link('go:home','← Back to hustly.space'))+'<span class="event-utility-end">'+eventIcon('Toggle theme',themeGlyph(),'event-theme')+btn('event-language','EN','head-icon language-trigger')+contestSocial+'</span></div><div class="event-title"><div class="event-swatch">'+(cover||editedCover?'<img src="'+esc(editedCover||'./hack-hustly-cover.png')+'" alt="'+esc(c.title)+'" width="208" height="208">':'<span>'+esc(c.title.trim().charAt(0).toUpperCase()||'H')+'</span>')+'</div><div>'+badge(upcoming?'Upcoming':closed?'Ongoing':'Open',availability==='open'?'good':'event-ongoing')+'<h1>'+esc(c.title)+'</h1><p class="muted">'+esc(c.org)+'</p></div></div><div class="event-layout"><div class="event-main">'+nav+main+'</div><aside class="event-aside stack">'+registration+share+actions+(s.ticket?.reply?card('<h3>BTC đã phản hồi</h3><p class="small">'+esc(s.ticket.reply)+'</p>'):'')+'</aside></div>'+eventFooter()+'</div>';
}
function eventOrganizerRow(p,org){
 const link=eventLink(p.social), name=p.name||org||'';
 const picture=/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(p.avatar||'')?'<img src="'+esc(p.avatar)+'" alt="">':esc(name.slice(0,1).toUpperCase());
 const row='<span class="avatar" aria-hidden="true">'+picture+'</span><span><b data-no-i18n>'+esc(name)+'</b><small'+(p.role?' data-no-i18n':'')+'>'+esc(p.role||'Organizer')+'</small></span>'+(link?'<span aria-hidden="true">›</span>':'');
 return link?'<a class="event-contact" href="'+link+'" target="_blank" rel="noopener noreferrer">'+row+'</a>':'<div class="event-contact">'+row+'</div>';
}
function eventOverview(c,t){
 const d=c.details||{}, roundLabel=authoredRoundName(c), firstPrize=authoredPrizeName(c);
 const organizerInitial=esc(c.org.trim().charAt(0).toUpperCase()||'O'), contact=eventLink(d.createFB)||eventLink(d.createSite);
 const contactRow='<span class="avatar">'+organizerInitial+'</span><span><b>'+esc(c.org)+'</b><small>Organizer</small></span><span aria-hidden="true">›</span>';
 const organizer=contact?'<a class="event-contact" href="'+contact+'" target="_blank" rel="noopener noreferrer">'+contactRow+'</a>':'<div class="event-contact">'+contactRow+'</div>';
 if(s.eventFocus==='updates')return eventSection('updates','Updates','<p class="muted event-updates-intro">Announcements and changes from the organizers, newest first.</p>'+(noticeVisible().length?noticeVisible().map(noticeCard).join(''):card('<p class="muted">No updates yet — check back closer to the deadline.</p>')));
 if(c.publicReference){
 const about=card(referenceAbout.map(p=>'<p>'+esc(p)+'</p>').join(''),'reference-about');
 const rounds=referenceRules.map(([d,n,p])=>card(eventDate(d,17)+'<div><h4>'+esc(n)+'</h4><p class="muted small">'+esc(p)+'</p></div>','event-round')).join('');
 const prizes=referencePrizes.map(([n,values],i)=>card('<div class="event-prize-row"><span>'+(i+1)+'.</span><div><b>'+esc(n)+'</b><ul>'+values.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></div></div>','reference-prizes event-prize-card')).join('');
 return eventSection('about','About the competition',about)+eventSection('rounds','Rounds &amp; timeline',rounds)+eventSection('prizes','Prizes',prizes)+eventSection('organizers','Contact Organizers',organizer);
 }
 const createdRounds=(c.rounds||[]).map((r,i)=>({...r,i})).filter(r=>r.name||r.desc);
 const createdPrizes=(c.prizes||[]).filter(p=>p.name||p.desc);
 const createdContacts=(c.contacts||[]).filter(p=>p.name||p.role||p.social);
 if(createdRounds.length||createdPrizes.length||createdContacts.length){
   const roundTile=(r,i)=>card(eventDate(r['cRoundStart'+r.i],17+i)+'<div><h4 data-no-i18n>'+esc(r.name||('Round '+(i+1)))+'</h4><p class="small muted" data-no-i18n>'+esc(r.desc||'')+'</p></div>','event-round');
   const prizeTile=(p,i)=>card('<div class="event-prize-row"><span>'+(i+1)+'.</span><div><b data-no-i18n>'+esc(p.name||firstPrize)+'</b><p class="small muted" data-no-i18n>'+esc(p.desc||'')+'</p></div></div>','event-prize-card');
   return eventSection('about','About the competition',card('<p data-no-i18n>'+esc(c.desc)+'</p>'))+
     eventSection('rounds','Rounds &amp; timeline',createdRounds.length?createdRounds.map(roundTile).join(''):card('No rounds added'))+
     eventSection('prizes','Prizes',createdPrizes.length?createdPrizes.map(prizeTile).join('')+(t.awarded?btn('etab:results','View results'):''):'<p class="muted">No prizes added</p>')+
     eventSection('organizers','Contact Organizers',createdContacts.length?createdContacts.map(p=>eventOrganizerRow(p,c.org)).join(''):organizer);
 }
 return eventSection('about','About the competition',card('<p>'+esc(c.desc)+'</p>'))+
 eventSection('rounds','Rounds &amp; timeline',card(eventDate(d.createAppStart,17)+'<div><h4>Registration</h4><p class="muted small">Registration round: everyone who joins the competition takes part in this round.</p></div>','event-round')+card(eventDate(d.createDateEnd,19)+'<div><h4>'+esc(roundLabel)+'</h4><p class="muted small">'+esc(d.createRoundDesc||'Nộp memo PDF · '+c.ends)+'</p></div>','event-round'))+
 eventSection('prizes','Prizes',card('<div class="event-prize-row"><span>1.</span><div><b>'+esc(firstPrize)+'</b><p class="muted small">'+esc(d.createPrizeDesc||'None')+'</p>'+(t.awarded?btn('etab:results','View results'):'')+'</div></div>'))+
 eventSection('organizers','Contact Organizers',organizer);
}

const poolColors={gray:'#929292',pink:'#ec4899',purple:'#8b5cf6',blue:'#3b82f6',cyan:'#06b6d4',green:'#22c55e',yellow:'#eab308',orange:'#f97316',red:'#ef4444'};
const poolVi={
 'Back':'Quay lại','Teams':'Các team','Rounds & submit':'Vòng thi & nộp bài','Announcements':'Thông báo','Discussion':'Thảo luận','Coming soon':'Sắp ra mắt','Toggle theme':'Đổi giao diện','Settings':'Cài đặt','Pool theme':'Màu chủ đề pool','Your own brand color':'Màu thương hiệu riêng','You are viewing as the organizer':'Bạn đang xem với quyền Ban tổ chức','Participants can’t see this panel':'Thí sinh không thấy khu vực này','＋ Post announcement':'Đăng thông báo','Go to dashboard':'Đi tới Dashboard','Manage access':'Quản lý quyền truy cập','Teams in pool':'Team trong pool','Registered':'Đã đăng ký','Registration closes':'Đóng đăng ký','Registration closed':'Đã đóng đăng ký','All teams created':'Tất cả team đã tạo','Members across teams':'Thành viên các team','Team up & apply':'Lập team & đăng ký','TEAM MATCHING':'GHÉP TEAM','ANNOUNCEMENTS':'THÔNG BÁO','See all →':'Xem tất cả →','No announcements yet':'Chưa có thông báo','All':'Tất cả','Not registered':'Chưa đăng ký','Search teams':'Tìm team','Filter':'Bộ lọc','All teams in the pool':'Tất cả team trong pool','No teams match your search or filters.':'Không có team phù hợp với tìm kiếm hoặc bộ lọc.','Support':'Hỗ trợ','In development':'Đang phát triển','Documents':'Tài liệu','Project library':'Thư viện dự án'
};
const pp=x=>x;
const poolTabs=[['teams','Teams'],['rounds','Rounds & submit'],['announcements','Announcements'],['discussion','Discussion'],['coming','Coming soon']];
const poolCircle=(label,icon,action)=>'<button class="pool-circle" type="button" aria-label="'+pp(label)+'" data-a="'+action+'">'+icon+'</button>';
const poolChoice=(a,v,n,on)=>'<button type="button" data-a="'+a+':'+v+'" aria-pressed="'+String(on)+'">'+pp(n)+'</button>';
function poolMatches(t){
 const current=s.poolStatus||'all', q=(s.poolQuery||'').toLowerCase(), on=!!t.form, filter=s.poolFilters||{};
 return on&&(current==='all'||(current==='registered')===!!t.registered)&&(!q||t.name.toLowerCase().includes(q))&&(!filter.kind||filter.kind==='any'||filter.kind===(t.size===1?'solo':'team'))&&(!filter.size||filter.size==='any'||Number(filter.size)===t.size)&&(!filter.open||filter.open==='any'||Math.max(0,s.c.max-t.size)>=Number(filter.open))&&(!filter.skill||filter.skill==='any');
}
function poolTeams(t){
 const count=Number(!!t.form), shown=poolMatches(t), status=s.poolStatus||'all', layout=s.poolLayout||'grid', filter=s.poolFilters||{};
 const options=(k,rows)=>'<div class="pool-pills">'+rows.map(([v,n])=>'<button type="button" data-a="pool-filter:'+k+'/'+v+'" aria-pressed="'+String((filter[k]||rows[0][0])===v)+'">'+pp(n)+'</button>').join('')+'</div>';
 const sizeRows=[['any','Any'],...Array.from({length:teamSizeInRange(s.c.min)&&teamSizeInRange(s.c.max)?Math.max(0,s.c.max-s.c.min+1):0},(_,i)=>{const n=s.c.min+i;return [String(n),n+(n===1?' person':' people')];})];
 const popup=s.poolFilterOpen?'<section class="pool-filter-pop" aria-label="Filter teams"><div class="titleline"><b>Filter teams</b>'+btn('pool-filter-reset','Reset')+'</div><h4>STATUS</h4>'+options('kind',[['any','Any'],['team','Team'],['solo','Solo']])+'<h4>LOOKING FOR</h4><input type="search" aria-label="Looking for" placeholder="Looking for" data-pool-skill-query>'+options('skill',[['any','Any'],['leadership','Leadership'],['teamwork','Teamwork'],['communication','Communication'],['negotiation','Negotiation'],['presentation','Presentation'],['pitching','Pitching'],['storytelling','Storytelling'],['research','Research']])+'<h4>TEAM SIZE</h4>'+options('size',sizeRows)+'<h4>OPEN SPOTS</h4>'+options('open',[['any','Any'],['1','1+'],['2','2+'],['3','3+']])+'<h4>SORT BY</h4>'+options('sort',[['recommended','Recommended'],['open','Most open spots'],['name','Name A-Z']])+btn('pool-filter-open','See '+Number(shown)+' teams','primary')+'</section>':'';
 return '<section class="pool-teams"><div class="pool-list-head"><div><h2>'+pp('All teams in the pool')+'</h2><p class="muted small"><span data-pool-count>'+Number(shown)+'</span> of '+count+' teams</p></div><div class="pool-list-controls"><label class="pool-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="'+pp('Search teams')+'" aria-label="'+pp('Search teams')+'" data-pool-query value="'+esc(s.poolQuery||'')+'"></label><div class="pool-pills" aria-label="Team status">'+poolChoice('pool-status','all','All',status==='all')+poolChoice('pool-status','registered','Registered',status==='registered')+poolChoice('pool-status','not','Not registered',status==='not')+'</div><div class="pool-filter-anchor"><button class="pool-filter-button" type="button" data-a="pool-filter-open" aria-expanded="'+String(!!s.poolFilterOpen)+'">☰ &nbsp; '+pp('Filter')+'</button>'+popup+'</div><div class="pool-pills" aria-label="Layout"><button type="button" data-a="pool-layout:grid" aria-label="Grid" aria-pressed="'+(layout==='grid')+'">⊞</button><button type="button" data-a="pool-layout:list" aria-label="List" aria-pressed="'+(layout==='list')+'">☷</button></div></div></div><div class="pool-team-result" data-pool-team-result>'+poolTeamResult(t)+'</div></section>';
}
function poolTeamResult(t){
 return poolMatches(t)?'<div class="pool-team-'+(s.poolLayout||'grid')+'">'+card('<div class="titleline"><div><h3>'+esc(t.name)+'</h3><p class="small muted">'+esc(t.size)+' members</p></div>'+badge(t.registered?'Registered':'Not registered',t.registered?'good':'')+'</div>'+btn('etab:team','View team'))+'</div>':'<p class="muted pool-empty">'+pp('No teams match your search or filters.')+'</p>';
}
function eventPool(t,c,main){
 const i=poolTabs.find(([k])=>k===s.tab)||poolTabs[0], organizer=s.role==='organizer';
 const date=eventDeadline(c), m=date.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
 const deadlines=m?{ date:m[3]+'/'+m[2], long:m[3]+'/'+m[2]+'/'+m[1], time:m[4] }:{ date:'—',long:'—',time:''};
 const inRound=!c.reg, round=authoredRoundName(c,'Build Phase'), appDeadline=String(c.ends||'').replace(' · ',' '), countdown=inRound?eventCountdown({...c,details:null}):eventCountdown(c), registerText=c.reg?pp('Registration closes'):pp('Registration closed');
 const tabs=poolTabs.map(([k,n])=>'<button type="button" role="tab" data-a="etab:'+k+'" aria-selected="'+String(k===i[0])+'">'+pp(n)+(k==='announcements'?eventUnreadBadge():'')+'</button>').join('');
 const management=organizer?'<section class="pool-organizer"><div class="titleline"><div class="row"><span class="pool-shield">♧</span><div><b>'+pp('You are viewing as the organizer')+'</b><p class="muted small">'+pp('Participants can’t see this panel')+'</p></div></div><div class="row">'+btn('htab:notices',pp('＋ Post announcement'),'primary')+btn('go:host',pp('Go to dashboard'))+btn('pool-access',pp('Manage access'))+'</div></div><dl>'+[['Teams in pool',Number(!!t.form),'All teams created'],['Registered',Number(!!t.registered),(t.registered?'100':'0')+'% of teams'],['Participants',t.form?t.size:0,'Members across teams'],[registerText,deadlines.date,deadlines.time]].map(([l,v,h])=>'<div><dt>'+l+'</dt><dd><strong>'+v+'</strong><small>'+h+'</small></dd></div>').join('')+'</dl></section>':'';
 const notices=noticeVisible();
 const stepCount=inRound?4:3;
 const roundCard='<section class="pool-stage"><div class="titleline"><b>'+pp(inRound?'CURRENT ROUND':'TEAM MATCHING')+'</b><span class="pool-steps" role="img" aria-label="Progress: step '+(inRound?'3 of 4':'1 of 3')+'">'+('<i></i>'.repeat(stepCount))+'</span></div><h2>'+esc(inRound?round:pp('Team up & apply'))+'</h2><p class="muted small">'+(inRound?'Submission deadline · '+esc(appDeadline):registerText+' · '+deadlines.long+' '+deadlines.time)+'</p><div class="pool-clock" data-pool-clock>'+countdown.map((n,j)=>'<div><b>'+String(n).padStart(2,'0')+'</b><small>'+['days','hrs','min','sec'][j]+'</small></div>').join('')+'</div>'+(inRound?btn('round-help','Rules'):'')+'</section>';
 const memberCard=organizer?'':'<section class="pool-my-team"><b>MY TEAM</b><div class="pool-my-card">'+(t.form?'<h3>'+esc(t.name)+'</h3><p class="muted small">'+esc(t.size)+' members</p>'+btn(t.registered?'etab:team':'confirm-open',t.registered?'View team':'Continue application','primary',!t.registered&&!c.reg):inRound?'<h3>You’re viewing as a visitor</h3><p class="muted small">Registration is closed. You can follow teams, rounds and announcements, but can’t join a team or submit.</p>':'<h3>Find your team</h3>'+applicantCTA(c,applicantNativeRegistration(c)?'Create team':'Register'))+'</div></section>';
 const noticeCard='<section class="pool-announcement-brief"><div class="titleline"><b>'+pp('ANNOUNCEMENTS')+'</b>'+btn('etab:announcements',pp('See all →'))+'</div>'+(notices.length?'<ul>'+notices.slice(0,3).map(n=>'<li data-no-i18n>'+btn('notice-open:'+n.id,esc(n.title))+'</li>').join('')+'</ul>':'<p class="muted small">'+pp('No announcements yet')+'</p>')+'</section>';
 const brief='<div class="pool-summary'+(!organizer?' three-up':'')+(inRound?' in-round':'')+'">'+roundCard+memberCard+noticeCard+'</div>';
 const visitor=inRound&&!organizer&&!t.form?card('<b>You’re viewing as a visitor</b><p class="muted small">Registration is closed. You can follow teams, rounds and announcements, but can’t join a team or submit.</p>','pool-visitor'):'';

 const palette=s.poolSettings?'<div class="pool-color-panel"><b>'+pp('Pool theme')+'</b><div role="radiogroup" aria-label="'+pp('Pool theme')+'">'+Object.entries(poolColors).map(([k,color])=>'<button type="button" role="radio" aria-label="'+k+'" aria-checked="'+String((s.poolColor||'gray')===k)+'" data-a="pool-color:'+k+'" style="--swatch:'+color+'"></button>').join('')+'<label title="'+pp('Your own brand color')+'"><input type="color" aria-label="'+pp('Your own brand color')+'" data-pool-color value="'+(s.poolCustom||'#8b5cf6')+'"></label></div></div>':'';
 const poolColor=poolColors[s.poolColor]||(s.poolColor==='custom'&&/^#[0-9a-f]{6}$/i.test(s.poolCustom||'')?s.poolCustom:poolColors.gray);
 const metadata='<div class="pool-contest-title"><p class="small muted">● '+(inRound?esc(round)+' · in progress':'Team matching · open')+'</p><h1>'+esc(c.title.toUpperCase())+' '+poolCircle('Contest info','ⓘ','etab:overview')+'</h1></div>';
 return '<div class="pool-page" style="--pool-accent:'+poolColor+'"><div class="pool-nav-shell"><div class="pool-nav-inner">'+poolCircle('Back',eventIcons.back,'etab:overview')+'<nav class="pool-tabs" aria-label="Pool sections" role="tablist">'+tabs+'</nav><div class="pool-global-actions">'+poolCircle('Announcements, '+eventUnread()+' unread',eventIcons.bell,'etab:announcements')+poolCircle('Toggle theme',themeGlyph(),'event-theme')+poolCircle('Change language / Đổi ngôn ngữ',s.poolLanguage==='vi'?'VI':'EN','pool-language')+poolCircle('Settings','⚙','pool-settings')+palette+'</div></div></div><div class="pool-wrap">'+management+metadata+brief+'<section class="pool-tab-panel" role="tabpanel" aria-label="'+pp(i[1])+'">'+visitor+main+'</section></div><div class="pool-support">'+poolCircle('Support','◯','ai:participant')+'</div></div>';
}
function poolAnnouncements(){
 const notices=noticeVisible(), only=!!s.poolUnread, unread=notices.filter(noticeUnread).length, list=only?notices.filter(noticeUnread):notices;
 return '<section class="pool-notices"><div class="titleline"><h2>Announcements</h2>'+btn('pool-mark-read','Mark all as read','',!unread)+'</div><div class="pool-pills" aria-label="Filter announcements">'+poolChoice('pool-notices','all','All',!only)+poolChoice('pool-notices','unread','Unread · '+unread,only)+'</div>'+(list.length?list.map(noticeCard).join(''):'<p class="pool-empty muted">No announcements yet</p>')+'</section>';
}
const publicRoundFixtures=[
 {id:'reg',name:'Registration',opens:'29/11/2026',ends:'13/12/2026',short:'29/11 – 13/12',state:'Completed',copy:referenceRules[0][2]},
 {id:'build',name:'Build Phase',opens:'16/12/2026',ends:'19/12/2026 · 21:00',short:'16/12 – 19/12',state:'Ongoing',copy:referenceRules[1][2]},
 {id:'demo',name:'Demo day',opens:'20/12/2026',ends:'20/12/2026',short:'20/12 – 20/12',state:'Upcoming',copy:referenceRules[2][2]}
];
function publicRoundView(c,t){
 const round=publicRoundFixtures.find(r=>r.id===s.publicRoundId)||publicRoundFixtures[1];
 const count=t.form&&((round.id==='reg'&&t.registered)||(round.id==='build'&&t.advanced))?1:0;
 const deadline=round.id==='build'?eventCountdown({...c,details:null}):null;
 const contestRounds='<aside class="card participant-round-list"><h2>'+pp('Contest rounds')+'</h2><nav aria-label="'+pp('Contest rounds')+'">'+publicRoundFixtures.map(r=>'<button type="button" data-a="public-round:'+r.id+'" aria-pressed="'+String(round.id===r.id)+'"><span><b>'+esc(r.name)+'</b><small>'+esc(r.short)+'</small></span>'+badge(pp(r.state),r.state==='Ongoing'?'good':'')+'</button>').join('')+'</nav></aside>';
 const roundInfo=card('<div class="titleline"><div><h2 data-no-i18n>'+esc(round.name)+'</h2>'+badge(pp(round.state==='Ongoing'?'Live':round.state),round.state==='Ongoing'?'good':'')+'</div>'+btn('etab:teams',count+' '+pp(count===1?'team in this round':'teams in this round')+' →')+'</div>','participant-round-banner');
 const schedule=card('<h2>'+pp('Schedule')+'</h2><dl class="participant-round-calendar"><div><dt>'+pp('Opens')+'</dt><dd>'+esc(round.opens)+'</dd></div><div><dt>'+pp(round.id==='build'?'Submission deadline':'Ends')+'</dt><dd>'+esc(round.ends)+'</dd></div></dl>','participant-round-schedule');
 const clock=deadline?card('<h2>'+pp('Time left to submit')+'</h2><div class="pool-clock" data-participant-round-clock>'+deadline.map((n,i)=>'<div><b>'+String(n).padStart(2,'0')+'</b><small>'+pp(['days','hrs','min','sec'][i])+'</small></div>').join('')+'</div>','participant-round-clock'):'';
 const booklet=round.id==='build'?'<p><a href="https://drive.google.com/file/d/1c0gS0M9x1d6NrGTUlyJoeAMXlENXf0Ih/view" target="_blank" rel="noopener noreferrer">'+pp('Competition booklet')+'</a></p><ul class="participant-round-rules"><li>Founder Memo · A4</li><li>Video · 3 min</li></ul>':'';
 const rules=card('<h2>'+pp('Round rules')+'</h2><p>'+esc(round.copy)+'</p>'+booklet,'participant-round-rules-card');
 return '<div class="participant-round-grid">'+contestRounds+'<div class="stack">'+roundInfo+schedule+clock+rules+'</div></div>';
}


function poolComing(){
 return '<div class="pool-summary pool-coming">'+[['Documents','Rules, guides and templates will be collected here.'],['Project library','Browse past winning projects for inspiration.']].map(([a,b])=>card('<p class="muted small">In development</p><h2>'+a+'</h2><p class="muted">'+b+'</p>')).join('')+'</div>';
}
setInterval(()=>{const clocks=[$('[data-pool-clock]'),$('[data-participant-round-clock]')];for(const clock of clocks){if(!clock)continue;const chosen=clock.hasAttribute('data-participant-round-clock')?{...s.c,details:null}:s.c.reg?s.c:{...s.c,details:null};eventCountdown(chosen).forEach((n,i)=>{const el=clock.children[i]?.querySelector('b');if(el)el.textContent=String(n).padStart(2,'0');});}},1000);

const discussionCategories=['All','Rules Q&A','Find teammates','Experiences','General chat'];
const mayPostDiscussion=()=>s.page==='event'&&s.tab==='discussion'&&(s.role==='organizer'||s.role==='participant'&&s.team.registered);
const discussionEntries=()=>s.comments.map((value,index)=>typeof value==='string'?{body:value,category:'General chat',index,replies:0}:{...value,index});
function discussionResults(){
 const category=s.discussionCategory||'All', query=(s.discussionQuery||'').trim().toLocaleLowerCase();
 const entries=discussionEntries().filter(x=>(category==='All'||x.category===category)&&(!query||x.body.toLocaleLowerCase().includes(query)));
 entries.sort((a,b)=>(s.discussionSort==='Active'?Number(b.replies||0)-Number(a.replies||0):0)||b.index-a.index);
 return entries.length?entries.map(x=>'<article class="card stack tight">'+badge(esc(x.category))+'<p class="source" data-no-i18n>'+esc(x.body)+'</p></article>').join(''):'<p class="muted">No topics yet.</p>';
}
function discussView(){
 const toggle=(key,label,active)=>'<button type="button" class="btn" data-a="'+key+'" aria-pressed="'+active+'">'+label+'</button>';
 return '<section class="card stack pool-discussion"><h2>Discussion</h2><div class="row"><input id="discussionSearch" type="search" aria-label="Search topics" placeholder="Search topics" value="'+esc(s.discussionQuery||'')+'">'+['Newest','Active'].map(x=>toggle('discussion-sort:'+x,x==='Active'?'Most active topics':x,(s.discussionSort||'Newest')===x)).join('')+'</div><div class="row">'+discussionCategories.map(x=>toggle('discussion-category:'+x,x,(s.discussionCategory||'All')===x)).join('')+'</div><div class="stack tight" id="discussionResults">'+discussionResults()+'</div>'+(mayPostDiscussion()?'<form id="comment">'+createSelect('discussionNewCategory','Topic category','General chat',discussionCategories.slice(1).map(x=>[x,x]))+area('commentText','Chủ đề mới','','Nhập nội dung')+'<button class="btn primary" style="margin-top:9px">Đăng chủ đề</button></form>':'')+'</section>';
}
function event(){
 if(!s.c.published&&s.role==='participant')return card('<h2>This competition is not available</h2>'+btn('go:home','Back to competitions','primary'));
 let main='';
 const t=s.team,c=s.c;
 if(s.tab==='team'){
 main=card('<h2>Đội của bạn</h2><div class="badges">'+badge(status(),t.registered?'good':'warn')+' '+badge(t.size+' thành viên')+'</div><div class="divider"></div><p><b>'+esc(t.name)+'</b></p>'+(t.form?'<p class="muted">Form đã được ghi. Trạng thái đội được xác nhận ở bước riêng.</p>':'<p class="muted">Chưa gửi form đăng ký.</p>')+'<div class="actions" style="margin-top:10px">'+(t.registered?btn('etab:rounds','Xem các vòng','primary'):t.form&&applicantNativeRegistration(c)?btn('confirm-open','Continue application','primary',!c.reg||s.role!=='participant'):applicantCTA(c,'Register','primary',!c.reg||s.role!=='participant'))+btn('ai:participant','Hỏi trợ lý AI','ghost')+'</div>');
 }else if(['apply','members','app-extra'].includes(s.tab)){
 if(!takingPart())return competitionEvent(t,c,eventOverview(c,t));
 if(!c.reg&&!t.registered||!t.form&&!t.registered&&registrationAvailability(c)!=='open')return competitionEvent(t,c,eventOverview(c,t));
 if(!applicantNativeRegistration(c))return competitionEvent(t,c,eventOverview(c,t));
 return '<div class="apply-page"><div class="row apply-language">'+btn('event-language','EN','head-icon language-trigger')+'</div>'+(t.form?card('<h2>Application submitted</h2>'+btn(t.registered?'etab:team':'confirm-open',t.registered?'Your team':'Continue application','primary')):registrationSteps())+(enhancementOn?'<div class="row apply-ai">'+btn('ai:participant','✦ Hỏi trợ lý AI','ghost')+'</div>':'')+'</div>';
 }else if(s.tab==='rounds'){
 if(c.publicReference&&!t.form&&s.role==='participant')return eventPool(t,c,publicRoundView(c,t));
 if(multiPhases(c))return eventPool(t,c,phaseParticipantView());
 const able=maySubmitEntry();
 main=card('<h2>Lịch các vòng</h2><div class="timeline"><section><h3>01 · Đăng ký</h3><p class="muted">'+(t.registered?'Đội đã chốt đăng ký.':'Đội chưa chốt đăng ký.')+'</p></section><section><h3 data-no-i18n>02 · '+esc(authoredRoundName(c))+'</h3><p class="muted"><span>'+(!authoredRoundHasStarted(c)?'Not open yet':c.roundOpen?'Đang nhận bài':'Chưa mở nhận bài')+'</span> · '+esc(authoredRoundSchedule(c))+'</p><div class="badges">'+badge(t.advanced?'Đội đã vào vòng':'Đội chưa được chọn vào vòng',t.advanced?'good':'warn')+'</div></section></div>'+(t.submitted?'<div class="submission-receipt">'+note('Đã nhận '+esc(t.submitted.file),'good')+btn('view-sub','View submission')+'</div>':(able?btn('submit-open','Nộp bài','primary'):note('Chưa thể nộp bài.','warn')) )+(t.review?'<p><b>Nhận xét BTC:</b> '+esc(t.review)+'</p>':''))+participantAuthoredRules(c);
 }else if(s.tab==='discussion'){
 main=discussView();
 }else if(s.tab==='results'){
 main=card('<h2>Kết quả và phản hồi</h2>'+(t.awarded?note('Đội '+esc(t.name)+' nhận giải '+esc(hostAwardVisibleNames(c).join(' · ')||authoredPrizeName(c))+'.','good'):'<p class="muted">BTC chưa công bố giải cho đội.</p>')+(fbInvitationReady()?fbParticipantView():'<form id="feedback">'+area('feedbackText','Góp ý cho mùa sau','','Không nhập dữ liệu cá nhân')+'<button class="btn primary" style="margin-top:9px">Lưu góp ý</button></form>'));
 }else if(s.tab==='teams'){
 main=poolTeams(t);
 }else if(s.tab==='announcements'){
 main=poolAnnouncements();
 }else if(s.tab==='coming'){
 main=poolComing();
 }else{
 main=eventOverview(c,t);
 }
 return poolIsTab(s.tab)?eventPool(t,c,main):competitionEvent(t,c,main);
}


let createFormGeneration=0;
const createPreviewAnswers=new Map();
function clearCreateTransient(){
 createFormGeneration++;
 createPreviewAnswers.clear();
 for(const key of ['createReviewed','createReviewedSignature','createInfoSignature','createTerms','createPreviewHidden','createReviewTab','createApplyTab','createViewedForm','createViewedEvent','createImportURL','createImportText'])delete s[key];
}
function createPreviewInput(e){
 const el=e.target;
 if(s.page!=='create'||s.tab!=='create-review'||!el.id||el.type==='file'||!el.closest('.creator-apply-review'))return;
 const key=(s.createApplyTab||'team')+':';
 if(el.type==='radio'){
   if(el.checked)createPreviewAnswers.set(key+'radio:'+el.name,el.id);
   return;
 }
 createPreviewAnswers.set(key+el.id,el.type==='checkbox'?el.checked:el.value);
}
function restoreCreatePreviewAnswers(){
 if(s.page!=='create'||s.tab!=='create-review')return;
 for(const el of $$('.creator-apply-review input[id],.creator-apply-review textarea[id],.creator-apply-review select[id]')){
   const key=(s.createApplyTab||'team')+':';
   if(el.type==='radio'){
     if(createPreviewAnswers.has(key+'radio:'+el.name))el.checked=createPreviewAnswers.get(key+'radio:'+el.name)===el.id;
     continue;
   }
   const value=createPreviewAnswers.get(key+el.id);
   if(typeof value==='boolean')el.checked=value;
   else if(typeof value==='string'&&el.type!=='file')el.value=value;
 }
}
const emptyCompetitionDraft=()=>({title:'',org:'',desc:'',min:1,max:1,ends:'19/12/2026 · 21:00',question:'',details:{},rounds:[{}],prizes:[{}],contacts:[{}],questions:[],method:'hustly',external:''});
let creatorDraftMenuOpen=false, creatorDeleteDraftId='';
function creatorDrafts(){return s.creatorDrafts??=[];}
function creatorDraftHasValues(v){
 if(!v)return false;
 const has=x=>typeof x==='string'?!!x.trim():Array.isArray(x)?x.some(has):x&&typeof x==='object'?Object.values(x).some(has):!!x;
 const detail=Object.fromEntries(Object.entries(v.details||{}).filter(([k,x])=>!k.endsWith('Time')||x!=='23:59'));
 const rounds=(v.rounds||[]).map(r=>Object.fromEntries(Object.entries(r).filter(([k,x])=>!k.endsWith('Time')||x!=='23:59')));
 return [v.title,v.org,v.desc,v.banner,v.external,v.question,detail,rounds,v.prizes,v.contacts,v.questions?.length,v.method==='external',v.min!==1,v.max!==1].some(has);
}
function creatorSyncDraft(updateBadge=false){
 const all=creatorDrafts(), active=all.find(x=>x.id===s.creatorDraftId);
 let current=active;
 if(s.draft&&!current&&creatorDraftHasValues(s.draft)){
   const id=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'draft-'+Date.now()+'-'+Math.random().toString(36).slice(2,10);
   current={id,step:'overview'};all.unshift(current);s.creatorDraftId=id;
 }
 if(current&&s.page==='create'){
   current.step=s.tab==='create-review'||s.tab==='registration'?'registration':'overview';
   current.reviewed=!!s.createReviewed;current.signature=s.createReviewedSignature||'';
   current.infoSignature=s.createInfoSignature||'';
   current.previewHidden=!!s.createPreviewHidden;
 }
 if(updateBadge){
   const count=$('.creator-draft-count');if(count)count.textContent=String(all.length);
 }
 return current;
}
function creatorStoreAndSwitch(row){
 const current=creatorSyncDraft();
 if(current&&current.id!==row?.id)current.data=s.draft;
 clearCreateTransient();
 s.creatorDraftId=row?.id||null;
 s.draft=row?.data||null;
 if(row){
   delete row.data;
   if(row.reviewed&&row.signature===createRegistrationSignature(s.draft)){
     s.createReviewed=true;s.createReviewedSignature=row.signature;
   }
   s.createInfoSignature=row.infoSignature||(row.step==='registration'&&s.draft?creatorInfoSignature(s.draft):'');
   s.createPreviewHidden=!!row.previewHidden;
 }
 s.tab=row?.step==='registration'?'registration':'overview';
 creatorDraftMenuOpen=false;creatorDeleteDraftId='';dialog='';
 window.scrollTo(0,0);
}
function creatorRemoveDraft(id){
 const all=creatorDrafts(), i=all.findIndex(x=>x.id===id);
 if(i===-1)return false;
 all.splice(i,1);
 if(s.creatorDraftId===id){
   s.creatorDraftId=null;s.draft=null;clearCreateTransient();s.tab='overview';window.scrollTo(0,0);
 }
 return true;
}
function creatorDraftName(row){return (row.id===s.creatorDraftId?s.draft:row.data)?.title?.trim()||'Untitled draft';}
function creatorDraftMenu(icon){
 creatorSyncDraft();
 const rows=creatorDrafts(), trash='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7"/></svg>';
 const controls='<button type="button" class="btn creator-tool" data-a="create-draft-toggle" aria-expanded="'+creatorDraftMenuOpen+'" aria-controls="creator-draft-menu">'+icon+'<span>Drafts</span><span class="creator-draft-count">'+rows.length+'</span><span aria-hidden="true">▼</span></button>';
 const items=rows.map(row=>{
   const active=row.id===s.creatorDraftId, name=creatorDraftName(row), named=!!(active?s.draft:row.data)?.title?.trim(), id=esc(row.id);
   return '<li class="creator-draft-row"><button type="button" class="creator-draft-restore" data-a="create-draft-restore:'+id+'"'+(active?' aria-current="true"':'')+'><span'+(named?' data-no-i18n':'')+'>'+esc(name)+'</span></button><button type="button" class="creator-draft-delete" data-a="create-draft-delete-open:'+id+'" aria-label="Delete draft" title="Delete draft">'+trash+'</button></li>';
 }).join('');
 return '<div class="creator-draft-anchor">'+controls+(creatorDraftMenuOpen?'<section class="creator-draft-menu" id="creator-draft-menu" aria-label="Drafts"><div class="creator-draft-head"><b>Your drafts</b>'+btn('create-draft-new','＋ New draft','creator-draft-new')+'</div>'+(items?'<ul>'+items+'</ul>':'<p class="small muted">No drafts yet.</p>')+'<p class="creator-draft-note">Unfinished competitions save here automatically. Posting one removes it from drafts.</p></section>':'')+'</div>';
}
function creatorDismissDraftMenu(returnFocus=false){
 if(!creatorDraftMenuOpen)return false;
 creatorDraftMenuOpen=false;
 $('#creator-draft-menu')?.remove?.();
 const button=$('[data-a=create-draft-toggle]');button?.setAttribute('aria-expanded','false');if(returnFocus)button?.focus();
 return true;
}
function creatorFitDraftMenu(){
 if(!creatorDraftMenuOpen)return;
 const menu=$('#creator-draft-menu'), rect=menu?.getBoundingClientRect?.();
 if(!rect||!window.innerWidth)return;
 const offset=Math.max(0,12-rect.left)-Math.max(0,rect.right-window.innerWidth+12);
 if(offset)menu.style.translate=offset+'px 0';
}
const createDateLabel=d=>d?.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')||'';
const createPreviewSizeValid=(min,max)=>teamSizeInRange(min)&&teamSizeInRange(max)&&min<=max;
const creatorLocations=["Hà Nội", "Hà Giang", "Cao Bằng", "Bắc Kạn", "Tuyên Quang", "Lào Cai", "Điện Biên", "Lai Châu", "Sơn La", "Yên Bái", "Hoà Bình", "Thái Nguyên", "Lạng Sơn", "Quảng Ninh", "Bắc Giang", "Phú Thọ", "Vĩnh Phúc", "Bắc Ninh", "Hải Dương", "Hải Phòng", "Hưng Yên", "Thái Bình", "Hà Nam", "Nam Định", "Ninh Bình", "Thanh Hóa", "Nghệ An", "Hà Tĩnh", "Quảng Bình", "Quảng Trị", "Thừa Thiên Huế", "Đà Nẵng", "Quảng Nam", "Quảng Ngãi", "Bình Định", "Phú Yên", "Khánh Hòa", "Ninh Thuận", "Bình Thuận", "Kon Tum", "Gia Lai", "Đắk Lắk", "Đắk Nông", "Lâm Đồng", "Bình Phước", "Tây Ninh", "Bình Dương", "Đồng Nai", "Bà Rịa - Vũng Tàu", "Hồ Chí Minh", "Long An", "Tiền Giang", "Bến Tre", "Trà Vinh", "Vĩnh Long", "Đồng Tháp", "An Giang", "Kiên Giang", "Cần Thơ", "Hậu Giang", "Sóc Trăng", "Bạc Liêu", "Cà Mau", "Others", "Afghanistan", "Albania", "Online", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia (Plurinational State of)", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei Darussalam", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia", "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Cook Islands", "Costa Rica", "Côte d'Ivoire", "Croatia", "Cuba", "Cyprus", "Czechia", "Democratic People's Republic of Korea", "Democratic Republic of the Congo", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran (Islamic Republic of)", "Iraq", "Ireland", "Israel", "Italy", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kuwait", "Kyrgyzstan", "Lao People's Democratic Republic", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Lithuania", "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia (Federated States of)", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "Niue", "North Macedonia", "Norway", "Oman", "Pakistan", "Palau", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar", "Republic of Korea", "Republic of Moldova", "Romania", "Russian Federation", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syrian Arab Republic", "Tajikistan", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Türkiye", "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom of Great Britain and Northern Ireland", "United Republic of Tanzania", "United States of America", "Uruguay", "Uzbekistan", "Vanuatu", "Venezuela (Bolivarian Republic of)", "Yemen", "Zambia", "Zimbabwe"];
const createTeamLabel=(min,max)=>!createPreviewSizeValid(min,max)?'Team size not set':min===1&&max===1?'Team 1 (solo)':min===max?'Team '+min:'Team '+min+'–'+max;
const createRequiredLabel=(label,required=false)=>esc(label.replace(/\s*\*\s*$/,''))+(required?'<span class="required-mark" aria-hidden="true">*</span>':'');
const createText=(id,label,val='',options={})=>{
 const {type='text',required=false,placeholder='',max=0}=options;
 const attr=(required?' required':'')+(max?' maxlength="'+max+'"':'')+' placeholder="'+esc(placeholder)+'"';
 return '<div class="create-text-field"><label for="'+id+'" class="label">'+createRequiredLabel(label,required)+'</label>'+(type==='textarea'?'<textarea id="'+id+'"'+attr+'>'+esc(val)+'</textarea>':'<input id="'+id+'" type="'+type+'" value="'+esc(val)+'"'+attr+'>')+(max?'<small class="field-count muted" data-count-for="'+id+'">'+String(val||'').length+'/'+max+'</small>':'')+'</div>';
};
const createCategories={
 'Technology & Engineering':['AI & Machine Learning','Software Development','Data Science','Cybersecurity','Robotics & Hardware','Blockchain & Web3','Cloud & DevOps','IoT & Embedded Systems'],
 'Business & Economics':['Marketing','Finance','Entrepreneurship','Business Strategy','Other'],
 'Science & Research':['Research','Natural Science','Other'],
 'Policy, Law & Society':['Public Policy','Debate','Other'],
 'Healthcare & Biotech':['Public Health','Medicine','Other'],
 'Creativity & Media':['Visual Arts','Design','Other'],
 'Sustainability & Environment':['Climate & Energy','Sustainability','Other'],
 'Entrepreneurship & Innovation':['Entrepreneurship','Business Strategy','Other'],
 'Education & Leadership':['Education','Languages','Other']
};
const createLegacyCategory={'Arts & Design':'Creativity & Media','Health & Medicine':'Healthcare & Biotech','Education & Languages':'Education & Leadership','Environment & Sustainability':'Sustainability & Environment'};
const createCategoryIDs=selected=>[...Object.keys(createCategories),...(Object.hasOwn(createLegacyCategory,selected)?[selected]:[])];
const createCategoryDetails=selected=>createCategories[selected]||createCategories[createLegacyCategory[selected]]||[];
const createSelect=(id,label,val,options,required=false,disabled=false)=>'<div><label for="'+id+'" class="label">'+createRequiredLabel(label,required)+'</label><select id="'+id+'"'+(required?' required':'')+(disabled?' disabled':'')+'>'+options.map(([code,name])=>'<option value="'+esc(code)+'"'+(code===val?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></div>';
function creatorDateISO(text){
 const m=String(text??'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
 if(!m)return '';
 const [,day,month,year]=m, y=+year, mo=+month, n=+day;
 if(!y||mo<1||mo>12||n<1)return '';
 const leap=y%4===0&&(y%100!==0||y%400===0);
 const max=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][mo-1];
 return n<=max?year+'-'+month+'-'+day:'';
}
function creatorDateText(value){
 const m=String(value??'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 return m?m[3]+'/'+m[2]+'/'+m[1]:'';
}
const creatorDateMessage='Enter a valid date in dd/mm/yyyy format.';
function creatorDateSync(field,nativeChanged=false,inputType=''){
 const id=nativeChanged?field.id:field.dataset.createDateText;
 if(!id)return true;
 const text=nativeChanged?$('#'+id+'Text'):field;
 const native=nativeChanged?field:$('#'+id);
 if(!text||!native)return true;
 if(nativeChanged){text.value=creatorDateText(native.value);native.closest?.('.creator-date-part')?.classList.remove('native-fallback');}
 else{
  const current=text.value.trim();
  if(!String(inputType).startsWith('delete')&&/^\d{3,8}$/.test(current)){
   text.value=[current.slice(0,2),current.slice(2,4),current.slice(4)].filter(Boolean).join('/');
  }else if(!String(inputType).startsWith('delete')&&/^\d{2}\/\d{3,6}$/.test(current)){
   text.value=current.slice(0,5)+'/'+current.slice(5);
  }
  native.value=creatorDateISO(text.value);
 }
 const valid=!text.value.trim()||Boolean(creatorDateISO(text.value));
 text.setCustomValidity?.(valid?'':window.hustlyLanguage?.translate(creatorDateMessage)??creatorDateMessage);
 if(valid){
  if(text.hasAttribute?.('aria-invalid')){
   text.removeAttribute('aria-invalid');text.removeAttribute('aria-describedby');
   $('#error-'+text.id)?.remove?.();
  }
 }
 return valid;
}
function creatorDateFieldsValid(){
 const fields=$$('#create-basic [data-create-date-text]');
 for(const field of fields){
  if(!creatorDateSync(field)||(field.required&&!field.value.trim())){
   if(typeof field.reportValidity==='function')field.reportValidity();
   else toast(creatorDateMessage);
   field.focus?.();
   return false;
  }
 }
 return true;
}
function creatorOpenCalendar(id){
 const field=$('#'+id);
 if(!field?.matches?.('[data-create-date-native]'))return;
 try{if(typeof field.showPicker==='function'){field.showPicker();return;}}catch{}
 field.closest?.('.creator-date-part')?.classList.add('native-fallback');
 field.focus?.();
 field.click?.();
}
const createDate=(id,label,v={},required=false)=>'<div><label class="label" for="'+id+'Text">'+createRequiredLabel(label,required)+'</label><div class="row date-row"><div class="creator-date-part">'+
 '<input id="'+id+'Text" type="text" inputmode="numeric" autocomplete="off" placeholder="dd/mm/yyyy" maxlength="10" data-create-date-text="'+id+'" value="'+esc(creatorDateText(v[id]))+'"'+(required?' required':'')+'>'+
 '<input id="'+id+'" class="creator-date-native" data-create-date-native type="date" tabindex="-1" aria-hidden="true" value="'+esc(v[id]||'')+'">'+
 '<button type="button" class="creator-date-button" data-a="create-calendar:'+id+'" aria-label="Calendar" title="Calendar">'+creatorPreviewIcon('calendar',16)+'</button></div>'+
 '<input id="'+id+'Time" aria-label="Time — '+label+'" type="time" value="'+esc(v[id+'Time']||'23:59')+'"></div>'+(id==='createAppEnd'?'<p class="creator-field-error creator-registration-window-error" id="creator-registration-window-error" role="alert" hidden></p>':'')+'</div>';
const registrationWindowError='Application deadline must be later than the application start.';
function registrationWindowInvalid(d={}){
 const start=creatorDateMoment(d.createAppStart,d.createAppStartTime);
 const end=creatorDateMoment(d.createAppEnd,d.createAppEndTime);
 return Number.isFinite(start)&&Number.isFinite(end)&&end<=start;
}
function creatorShowRegistrationWindowError(d,focus=false){
 const bad=registrationWindowInvalid(d);
 const note=$('#creator-registration-window-error'),field=$('#createAppEndTime');
 if(!note||!field)return bad;
 note.hidden=!bad;
 if(bad){
  note.textContent=registrationWindowError;
  field.setAttribute('aria-invalid','true');
  field.setAttribute('aria-describedby',note.id);
  window.hustlyLanguage?.sync('#'+note.id);
  if(focus)field.focus?.();
 }else if(field.getAttribute('aria-describedby')===note.id){
  field.removeAttribute('aria-describedby');field.removeAttribute('aria-invalid');
 }
 return bad;
}
const createDatePair=(items,v,required=false)=>'<div class="form-grid date-grid">'+items.map(([id,label])=>createDate(id,label,v,required)).join('')+'</div>';
const createChoice=(id,heading,vals,choice,kind)=>'<fieldset class="creator-choice"><legend class="label">'+heading+'</legend><div class="row">'+vals.map((v,i)=>'<label class="choice"><input type="'+kind+'" name="'+id+'" id="'+id+i+'" value="'+esc(v)+'"'+(choice?.includes(v)?' checked':'')+'><span>'+esc(v)+'</span></label>').join('')+'</div></fieldset>';
function creatorInfoSignature(v){
 return v?JSON.stringify([v.title,v.org,v.desc,v.banner,v.min,v.max,v.details,v.rounds,v.prizes,v.contacts]):'';
}
function creatorSteps(basic=s.tab!=='registration'){
 const infoDone=!!(s.draft&&(s.createInfoSignature?creatorInfoSignature(s.draft)===s.createInfoSignature:!basic));
 const parts=[['create-info','Competition Info',basic,infoDone,1],['create-goto-registration','Registration',!basic,!!s.createReviewed,2]];
 return parts.map(([action,label,active,done,index])=>'<button type="button" class="btn step '+(active?'current ':'')+(done?'is-complete':'')+'" data-a="'+action+'"'+(active?' aria-current="step"':'')+'><span class="creator-step-mark" aria-hidden="true">'+(done?'✓':index)+'</span><span>'+label+'</span>'+(done?'<span class="creator-step-sr">Completed step</span>':'')+'</button>').join('');
}
function syncCreatorSteps(){
 const el=$('.create-steps');if(!el)return;
 el.innerHTML=creatorSteps();window.hustlyLanguage?.sync('.create-steps');
}
const creatorLocationValues=()=>['',...creatorLocations.map(x=>x==='Online'?'Trực tuyến':x)];
const creatorLocationFold=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
function createLocationField(selected){
 const values=creatorLocationValues(),current=selected||'';
 return '<div class="creator-location"><label class="label" id="creator-location-label">Location</label><input type="hidden" id="createLocation" value="'+esc(current)+'"><details id="create-location-picker"><summary id="create-location-trigger" aria-labelledby="creator-location-label creator-location-selected"><span id="creator-location-selected">'+esc(current==='Trực tuyến'?'Online':current||'Select city')+'</span><span aria-hidden="true">⌄</span></summary><div class="creator-location-pop"><input id="create-location-find" type="search" autocomplete="off" placeholder="Search locations" aria-label="Search locations"><p class="small muted" id="creator-location-suggestions">Suggestions</p><div class="creator-location-results" role="group" aria-labelledby="creator-location-suggestions">'+values.map((v,i)=>'<button type="button" data-location-option data-a="create-location:'+i+'" aria-pressed="'+(v===current)+'">'+esc(i?creatorLocations[i-1]:'Clear location')+'</button>').join('')+'</div><p id="create-location-empty" hidden>No matching locations</p></div></details></div>';
}
function creatorFilterLocations(input){
 const panel=input.closest('#create-location-picker'), q=creatorLocationFold(input.value), values=creatorLocationValues();
 if(!panel)return;
 let n=0;
 for(const b of panel.querySelectorAll('[data-location-option]')){
  const i=Number(b.dataset.a.split(':')[1]);
  b.hidden=Boolean(q&&(!i||!creatorLocationFold(b.textContent+' '+values[i]).includes(q)));if(!b.hidden)n++;
 }
 panel.querySelector('#create-location-empty').hidden=!!n;
}
document.addEventListener('keydown',e=>{
 const el=e.target, panel=el?.closest?.('#create-location-picker[open]');
 if(!panel||!['Escape','Enter','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
 const input=panel.querySelector('#create-location-find'), nodes=[...panel.querySelectorAll('[data-location-option]:not([hidden])')];
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();panel.open=false;panel.querySelector('summary').focus();return;}
 if(e.key==='Enter'&&el===input){e.preventDefault();if(input.value.trim())nodes[0]?.click();return;}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||el!==input&&!el.hasAttribute('data-location-option'))return;
 e.preventDefault();const n=nodes.indexOf(el),idx=e.key==='Home'?0:e.key==='End'?nodes.length-1:e.key==='ArrowDown'?n+1:n-1;
 if(idx<0)input.focus();else nodes[Math.min(nodes.length-1,idx)]?.focus();
},true);
document.addEventListener('toggle',e=>{
 if(e.target?.id==='create-location-picker'&&e.target.open){
  const input=e.target.querySelector('#create-location-find');if(input){input.value='';creatorFilterLocations(input);input.focus();}
 }
},true);
function createSubcategoryField(d){
 const options=createCategoryDetails(d.createCategory);
 const chosen=(Array.isArray(d.createSubcategories)?d.createSubcategories:[d.createSubcategory]).filter(x=>options.includes(x));
 const title=chosen.length?chosen.map(esc).join(', '):'Select sub-categories';
 if(!options.length)return createSelect('createSubcategory','Sub-category *','',[['','Pick a category first']],true,true);
 return '<div class="creator-subcategory"><label class="label" id="creator-subcategory-label">'+createRequiredLabel('Sub-category',true)+'</label><select id="createSubcategory" required tabindex="-1" class="creator-subcategory-validation" aria-label="Sub-category">'+['',...options].map(x=>'<option value="'+esc(x)+'"'+(x===(chosen[0]||'')?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select><details><summary><span id="creator-subcategory-selected">'+title+'</span><span aria-hidden="true">⌄</span></summary><div class="creator-subcategory-options" role="group" aria-labelledby="creator-subcategory-label">'+options.map((x,i)=>'<label for="creator-subcat-'+i+'"><input type="checkbox" name="createSubcategories" id="creator-subcat-'+i+'" value="'+esc(x)+'"'+(chosen.includes(x)?' checked':'')+'> <span>'+esc(x)+'</span></label>').join('')+'</div></details></div>';
}
function createPage(){
 const v=s.draft||emptyCompetitionDraft(), d=v.details||{}, rounds=v.rounds||[{}], prizes=v.prizes||[{}], contacts=v.contacts||[{}];
 if(s.tab==='create-review')return createReview(v);
 const basic=s.tab!=='registration';
 const basicSections='<section class="card stack create-form-section"><h2>Basic Information</h2><p class="muted">Tell us about your competition — this fills the live preview on the right as you type.</p><div class="upload-slot">'+btn('existing-import','▤　Auto-fill competition details<br><small>Paste announcement text to fill matching fields.</small>')+'</div>'+
 createText('newTitle','Competition Title *',v.title,{max:255,required:true,placeholder:'e.g., Bản Linh Marketer 11'})+createText('newOrg','Organization *',v.org,{max:255,required:true,placeholder:'e.g., National Economics University'})+createText('newDesc','Description *',v.desc,{max:5000,type:'textarea',required:true,placeholder:'Describe your competition...'})+
 '<div class="creator-banner-field"><label class="label" for="newBanner">Banner Image</label><label class="banner-placeholder muted" for="newBanner">▧<br><span id="create-banner-label">'+(v.banner?'Change image':'Upload image')+'</span><input type="file" id="newBanner" accept="image/*" hidden></label></div>'+
 '<div class="form-grid creator-category-grid">'+createSelect('createCategory','Competition Category *',d.createCategory,[['','Select category'],...createCategoryIDs(d.createCategory).map(x=>[x,x])],true)+createSubcategoryField(d)+createSelect('createType','Competition Type *',d.createType,[['','Select competition type'],...catalog.map(x=>[x,x])],true)+'</div>'+
 createDatePair([['createDateStart','Start Date *'],['createDateEnd','End Date *'],['createAppStart','Application Start Date *'],['createAppEnd','Application Deadline *']],d,true)+createText('createBooklet','Booklet URL',d.createBooklet,{type:'url',placeholder:'https://'})+'<div class="social-fields"><b class="label">'+createRequiredLabel('Social Media',true)+'</b>'+[
 ['createFB','https://facebook.com/'],['createIG','https://instagram.com/'],['createSite','https://']
 ].map(([id,ph])=>'<input aria-label="'+({createFB:'Facebook URL',createIG:'Instagram URL',createSite:'Website URL'}[id])+'" id="'+id+'" type="url" value="'+esc(d[id])+'" placeholder="'+ph+'">').join('')+'<p class="muted small">At least 1/3 social media is required.</p></div></section>'+
 '<section class="card stack create-form-section creator-team-section"><h2>Team &amp; Eligibility</h2><p class="muted">Define team requirements and who can participate</p><div class="creator-size-field"><b class="label">Team Size</b><div class="creator-size-row">'+field('newMin','Min',v.min,teamSettingsInput)+'<span aria-hidden="true">—</span>'+field('newMax','Max',v.max,teamSettingsInput)+'</div><p id="create-team-size-error" class="creator-field-error" role="alert" hidden></p></div>'+
 createChoice('createHost','Host Type (1 only)',['Student Organization / University','Company / Corporate / NGO'],[d.createHost],'radio')+
 createLocationField(d.createLocation)+
 createChoice('createAudience','Open To',['High School Student','University Student','Professional'],d.audience,'checkbox')+'</section>'+
 '<section class="card stack create-form-section"><h2>Rounds &amp; Timeline</h2><p class="muted">Define the competition rounds</p>'+rounds.map((r,i)=>card('<div class="titleline"><b class="creator-round-heading"><span class="creator-round-index" aria-hidden="true">'+(i+1)+'</span><span'+(r.name?' data-no-i18n':'')+'>'+esc(r.name||'Round '+(i+1))+'</span></b>'+(i?btn('create-remove:rounds.'+i,'×','icon'):'' )+'</div>'+createDatePair([['cRoundStart'+i,'Start Date'],['cRoundEnd'+i,'End Date']],r)+'<div class="creator-round-details">'+createText('cRoundName'+i,'Round Name',r.name,{max:255,placeholder:'e.g., Ideation Round'})+createText('cRoundDesc'+i,'Description',r.desc,{max:5000,type:'textarea',placeholder:'Describe this round...'})+'</div>','creator-round-card')).join('')+btn('create-add:rounds','＋ Add Round')+'</section>'+
 '<section class="card stack create-form-section prize-fields"><h2>Prizes</h2><p class="muted">Set up prize tiers for your competition</p>'+prizes.map((p,i)=>card((i?btn('create-remove:prizes.'+i,'×','icon'):'')+createText('cPrizeName'+i,'Prize Title',p.name,{max:255})+createText('cPrizeDesc'+i,'Prize Description',p.desc,{max:1500,type:'textarea'}),'creator-prize-card')).join('')+btn('create-add:prizes','＋ Add Prize')+'</section>'+
 '<section class="card stack create-form-section"><h2>Organizers</h2><p class="muted">Add people behind the competition</p>'+contacts.map((c,i)=>'<div class="card creator-contact-card"><div class="titleline"><b>'+(i+1)+'　Contact '+(i+1)+'</b>'+(i?btn('create-remove:contacts.'+i,'×','icon'):'')+'</div><div class="create-contact"><div class="creator-contact-photo"><label class="label" for="cContactPic'+i+'">Avatar</label><div class="avatar creator-avatar">'+(c.avatar?'<img src="'+esc(c.avatar)+'" alt="">':creatorPreviewIcon('camera',19))+'<input type="file" id="cContactPic'+i+'" accept="image/*"></div></div>'+createText('cContactName'+i,'Name',c.name,{max:25,placeholder:'Full name'})+createText('cContactRole'+i,'Role',c.role,{max:40,placeholder:'e.g., Organizer'})+'</div>'+createText('cContactSocial'+i,'Social / Profile URL',c.social,{type:'url',placeholder:'https://linkedin.com/in/...'})+'<p class="small muted">A social link is required.</p></div>').join('')+btn('create-add:contacts','＋ Add Contact')+'</section>';
 if(!basic)return '<div class="stack"><div class="create-steps">'+creatorSteps(false)+'</div>'+createRegistrationPage(v)+'</div>';
 return '<div class="stack"><div class="create-steps">'+creatorSteps(true)+'</div><div class="cols create-cols"><form class="stack" id="create-basic">'+basicSections+'<div class="actions create-next"><button class="btn primary">Next: Create Registration Form</button></div></form>'+createSidePreview(v)+'</div></div>';
}
const creatorQuestionTypeHelp={
 'Short answer':'One line of text','Paragraph':'A longer written answer','Multiple choice':'Pick one option',
 'Checkboxes':'Pick more than one option','Dropdown':'Pick from a dropdown list','Yes / No':'A yes or no answer',
 'Number':'A numeric answer','Date':'Choose a date','Linear scale':'Choose a point on a scale',
 'File upload':'CV, portfolio, slides'
};
function creatorQuestionPicker(id,label,mode,current='',group='',index=''){
 const type=mode==='type';
 const options=creatorRegTypeOptions().map(t=>{
  const value=encodeURIComponent(t);
  const action=type?'create-change-question-type:'+index+'.'+value:'create-add-question:'+group+'.'+value+(index===''?'':'.'+index);
  return '<button type="button" role="option" tabindex="-1" aria-selected="'+(type&&current===t)+'" data-a="'+action+'"><b>'+esc(t)+'</b><small>'+esc(creatorQuestionTypeHelp[t])+'</small></button>';
 }).join('');
 return '<div class="creator-type-picker creator-type-picker-'+mode+'">'+(type?'<label class="label" id="'+id+'-label" for="'+id+'">'+label+'</label>':'')+
 '<button type="button" id="'+id+'" class="btn creator-type-trigger" data-creator-type-open aria-haspopup="listbox" aria-controls="'+id+'-list" aria-expanded="false"'+(type?' aria-labelledby="'+id+'-label '+id+'-value"':'')+'>'+(type?'<span id="'+id+'-value">'+esc(current)+'</span><span aria-hidden="true">⌄</span>':'<span aria-hidden="true">＋</span><span>'+label+'</span>')+'</button>'+
 '<div id="'+id+'-list" class="creator-type-menu" role="listbox" aria-label="'+label+'" hidden>'+options+'</div></div>';
}
function creatorTypeClose(root,restore=false){
 const trigger=root?.querySelector?.('[data-creator-type-open]'),menu=root?.querySelector?.('[role=listbox]');
 if(!trigger||!menu||menu.hidden)return false;
 menu.hidden=true;trigger.setAttribute('aria-expanded','false');
 if(restore)trigger.focus();
 return true;
}
function creatorTypeOpen(root,edge='first'){
 const trigger=root?.querySelector?.('[data-creator-type-open]'),menu=root?.querySelector?.('[role=listbox]');
 if(!trigger||!menu)return;
 for(const other of $$('.creator-type-picker'))if(other!==root)creatorTypeClose(other);
 menu.hidden=false;trigger.setAttribute('aria-expanded','true');
 const options=Array.from(menu.querySelectorAll('[role=option]'));
 (edge==='last'?options.at(-1):options.find(el=>el.getAttribute('aria-selected')==='true')||options[0])?.focus();
}
function creatorPickerClick(e){
 const root=e.target.closest('.creator-type-picker');
 for(const other of $$('.creator-type-picker'))if(other!==root)creatorTypeClose(other);
 const trigger=e.target.closest('[data-creator-type-open]');
 if(!trigger||!root)return false;
 if(!creatorTypeClose(root,true))creatorTypeOpen(root);
 return true;
}
function creatorPickerKey(e){
 const root=e.target?.closest?.('.creator-type-picker');
 const trigger=root?.querySelector?.('[data-creator-type-open]'),menu=root?.querySelector?.('[role=listbox]');
 if(!trigger||!menu)return false;
 const opt=e.target.closest?.('[role=option]');
 if(e.key==='Escape'&&!menu.hidden){e.preventDefault();creatorTypeClose(root,true);return true;}
 if(e.key==='Tab'&&!menu.hidden){if(opt)trigger.focus();creatorTypeClose(root);return false;}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return false;
 e.preventDefault();
 if(menu.hidden){creatorTypeOpen(root,e.key==='ArrowUp'||e.key==='End'?'last':'first');return true;}
 const options=Array.from(menu.querySelectorAll('[role=option]'));
 const current=options.indexOf(opt);
 const next=e.key==='Home'?0:e.key==='End'?options.length-1:e.key==='ArrowDown'?Math.min(options.length-1,current+1):Math.max(0,current-1);
 options[next]?.focus();
 return true;
}
function createRegistrationPage(v){
 const native=v.method!=='external',questions=v.questions||[], count=key=>questions.filter(q=>q.group===key).length;
 const perPerson=count('members'),perTeam=count('team')+count('extra');
 const teamSize=Math.max(1,Number(v.max)||1),total=perTeam+perPerson*teamSize;
 const minutes=Math.max(1,Math.ceil((perPerson+perTeam/teamSize)*0.5));
 const workload='A '+teamSize+'-person team fills '+total+' answers in total, ~'+minutes+' min each.';
 const method=(id,label)=>'<button type="button" data-a="create-method:'+id+'" aria-pressed="'+(native===(id==='hustly'))+'">'+label+'</button>';
 const group=([key,step,name,desc])=>{
  const n=count(key);
  const pick=creatorQuestionPicker('creator-add-'+key,'Add question','add','',key);
  return '<section class="reg-step creator-registration-step"><header><div><span class="creator-reg-kicker">'+step+'</span>'+(key==='extra'?' '+badge('Optional'):'')+'<h2>'+name+'</h2></div><span class="creator-registration-count" data-creator-count="'+key+'">'+n+' '+(n===1?'question':'questions')+'</span></header><p class="muted">'+desc+'</p>'+
   (key==='team'?'<div class="creator-team-card"><span aria-hidden="true">▤</span><div><b>Team card</b> · <span class="creator-team-card-fields"><span>Cover</span>, <span>Team name</span><span class="required-mark" aria-hidden="true">*</span>, <span>Team slogan</span><span class="required-mark" aria-hidden="true">*</span></span><p class="muted">Shown in the team pool</p></div><small>Default</small></div>':'')+
   (key==='members'?btn('creator-reg-profile-hint','See what hustly already collects'):'')+
   questions.map((q,i)=>q.group===key?createQuestion(q,i):'').join('')+pick+'</section>';
 };
 const aside='<aside class="stack creator-registration-rail"><section class="creator-reg-card"><h2>Applicants register via</h2><div class="creator-method-switch" role="group" aria-label="Registration Method">'+method('hustly','✦ hustly form')+method('external','External link')+'</div><p>'+(native?'Applicants register on hustly. You manage every answer and team here.':'Applicants register outside hustly.')+'</p></section>'+
  (native?'<section class="creator-reg-card"><h2>Start from a template</h2><p>Fills every step — edit anything after.</p><div class="creator-templates">'+hostRegTemplates.map(([key,title,desc])=>'<button type="button" data-a="create-template:'+key+'" aria-pressed="'+((v.regTemplate||'team')===key)+'"><span><b>'+title+'</b><small>'+desc+'</small></span><span class="creator-template-mark" aria-hidden="true">'+((v.regTemplate||'team')===key?'✓':'')+'</span></button>').join('')+'</div></section>'+
  '<section class="creator-reg-card"><h2>Form settings</h2><div class="creator-reg-setting"><span><b>One application per team</b><small>Always on — duplicate team submissions are blocked.</small></span><span class="creator-fix-on" aria-hidden="true">✓</span></div><label class="creator-reg-setting"><span><b>Email me each submission</b><small>No email is sent by this demo.</small></span><input type="checkbox" role="switch" id="createEmailSubmissions"'+(v.emailSubmissions?' checked':'')+'></label></section>'+
  '<section class="creator-reg-card creator-reg-summary"><span>'+perPerson+' per-person · '+perTeam+' team questions</span><p>'+esc(workload)+' Per-person questions are answered by each teammate from their own account.</p></section>':'')+'</aside>';
 return '<div class="creator-registration"><header class="creator-registration-intro"><h1>Application Form</h1><p>'+(native?'hustly form — applicants register directly on hustly. Answers, members and invitations are collected here. Choose a template on the right or add questions below.':'Use an external registration link. Applicants complete their form outside hustly.')+'</p>'+(native?'<p id="creator-registration-required" class="creator-registration-warning"'+(questions.length?' hidden':'')+'><span class="required-mark" aria-hidden="true">*</span> <span>Required: add at least one question below, or switch to an external link.</span></p>':'')+'</header>'+
  '<form id="create-registration"><div class="creator-registration-layout"><div class="creator-registration-main"><section class="creator-reg-card creator-reg-customize"><p>Applicants visit your event page first. Update your cover, title and description to make it yours.</p>'+btn('create-customize-event','Customize event page')+'</section>'+
  (native?hostRegGroups.map(group).join(''):'<section class="creator-reg-card"><h2>External link</h2>'+createText('createExternal','Registration URL *',v.external,{type:'url',required:true,placeholder:'https://'})+'</section>')+
  '<footer class="creator-reg-footer create-next">'+btn('create-info','Back')+'<div>'+(s.createReviewed?'<span class="creator-reviewed small">✓ Form and event page reviewed</span>':'<span class="muted small">Check how applicants will see it first</span>')+'<button id="creator-registration-submit" type="submit" class="btn primary">'+(s.createReviewed?'Create competition <span aria-hidden="true">→</span>':'Review &amp; create')+'</button></div></footer></div>'+aside+'</div></form></div>';
}
function createQuestion(q,i){
 const current=s.creatorQuestionOpen===i;
 return '<details class="creator-question creator-question-editor"'+(current?' open':'')+'><summary><span><b data-creator-question-caption'+(q.text&&!q.templateKey?' data-no-i18n':'')+'>'+esc(q.text||'New question')+'</b></span><small>'+esc(q.type||'Short answer')+'</small><span aria-hidden="true">⌄</span></summary><div class="creator-q-fields">'+
  '<div class="creator-q-tools">'+creatorQuestionPicker('creator-add-below-'+i,'Add question below','below','',q.group,i)+btn('create-collapse-question:'+i,'Collapse')+'</div>'+
  '<div class="creator-q-main">'+createText('cQuestion'+i,'Question',q.text,{max:255,required:true,placeholder:'Edit question'})+'<div><input type="hidden" id="cQuestionType'+i+'" value="'+esc(q.type||'Short answer')+'">'+creatorQuestionPicker('creator-answer-type-'+i,'Answer type','type',q.type||'Short answer','',i)+'</div>'+'</div>'+
  '<label class="creator-q-image"><span>Add image</span><input id="cQuestionImage'+i+'" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>'+
  (q.image?'<img class="creator-question-image" src="'+esc(q.image)+'" alt="Question image">'+btn('create-remove-question-image:'+i,'Remove image'):'')+
  createText('cQuestionHelper'+i,'Helper text',q.helper,{max:500,placeholder:'Optional'})+
  (hostRegChoices.has(q.type)?createText('cQuestionOptions'+i,'Options',q.options,{type:'textarea',placeholder:'One option per line',required:true}):'')+
  '<div class="creator-q-controls"><label><input type="checkbox" role="switch" id="cQuestionRequired'+i+'" '+(q.required?'checked':'')+'> Required</label>'+btn('create-duplicate-question:'+i,'Duplicate')+btn('create-remove-question:'+i,'Delete','danger')+'</div></div></details>';
}
const creatorPreviewIcon=(kind,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({
 photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
 camera:'<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 draft:'<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 14h8M8 17h6"/>',
 link:'<path d="m10 13 4-4M8 15l-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m5 1 1-1a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 0" transform="rotate(-90 12 12)"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>'
 }[kind]||'')+'</svg>';
function creatorPreviewDates(d){
 const start=createDateLabel(d.createDateStart),end=createDateLabel(d.createDateEnd);
 return !start&&!end?'Dates TBD':(start||'TBD')+' → '+(end||'TBD');
}
const creatorAboutTeam=(min,max)=>createPreviewSizeValid(min,max)?'Team '+min+'-'+max:'Team size not set';
const creatorDateMoment=(date,time='23:59')=>date&&/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+'T'+(time||'23:59')+':00+07:00'):NaN;
function creatorWaitLabel(target,now=Date.now()){
 const mins=Math.max(0,Math.ceil((target-now)/60000)),days=Math.floor(mins/1440),hours=Math.floor(mins/60)%24;
 return days?days+'d '+hours+'h':hours?hours+'h '+(mins%60)+'m':mins+'m';
}
function creatorPreviewState(v,now=Date.now()){
 const d=v.details||{}, start=creatorDateMoment(d.createAppStart,d.createAppStartTime), end=creatorDateMoment(d.createAppEnd,d.createAppEndTime), eventEnd=creatorDateMoment(d.createDateEnd,d.createDateEndTime);
 if(Number.isFinite(start)&&now<start)return {status:'Upcoming',kind:'upcoming',line:'Applications open in',clock:creatorWaitLabel(start,now)};
 if(Number.isFinite(end)&&now>end)return {status:Number.isFinite(eventEnd)&&now>eventEnd?'Completed':'Ongoing',kind:'closed',line:'Registration closed',clock:''};
 if(Number.isFinite(start)||Number.isFinite(end))return {status:'Open',kind:'open',line:Number.isFinite(end)?'Applications close in':'Applications open',clock:Number.isFinite(end)?creatorWaitLabel(end,now):''};
 return {status:'Draft',kind:'draft',line:'Applications open',clock:''};
}
function creatorMainDates(d){
 const formatter=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const fmt=date=>{if(!date)return '';const t=new Date(date+'T12:00:00Z');return Number.isFinite(+t)?formatter.format(t):'';};
 const a=fmt(d.createDateStart),b=fmt(d.createDateEnd);
 if(!a&&!b)return 'Dates TBD';
 return (a&&b&&d.createDateStart.slice(0,4)===d.createDateEnd.slice(0,4)?a.replace(/ \d{4}$/,''):a||'TBD')+' → '+(b||'TBD');
}
function creatorCalendarMark(date){
 const a=String(date||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!a||!eventMonth[Number(a[2])-1])return creatorPreviewIcon('calendar',23);
 return dayTile(a[3],eventMonth[Number(a[2])-1],a[1],true);
}
function creatorPreviewTags(v){
 const d=v.details||{}, categories=Array.isArray(d.createSubcategories)?d.createSubcategories:[d.createSubcategory];
 const entries=[d.createType,d.createCategory,...categories,...(d.audience||[])].filter(Boolean);
 return [...new Set(entries)].map(x=>badge(esc(x))).join('');
}
function creatorPreviewExtra(v){
 const rounds=(v.rounds||[]).map((r,i)=>[r,i]).filter(([r,i])=>r.name||r.desc||r['cRoundStart'+i]||r['cRoundEnd'+i]);
 const contacts=(v.contacts||[]).filter(r=>r.name||r.role||r.social||r.avatar);
 const external=x=>hostRegLink(x),d=v.details||{};
 const socials=[['Facebook',d.createFB],['Instagram',d.createIG],['Website',d.createSite]].map(([label,url])=>[label,external(url)]).filter(([,url])=>url);
 return (rounds.length?'<section class="creator-live-extra"><h2>Rounds</h2>'+rounds.map(([r,i])=>{
   const begin=r['cRoundStart'+i],end=r['cRoundEnd'+i];
   return '<article class="creator-live-extra-row"><span class="creator-live-extra-symbol">'+creatorCalendarMark(begin)+'</span><div><h3'+(r.name?' data-no-i18n':'')+'>'+esc(r.name||('Round '+(i+1)))+'</h3>'+((begin||end)?'<small>'+esc(creatorPreviewDates({createDateStart:begin,createDateEnd:end}))+'</small>':'')+(r.desc?'<p data-no-i18n>'+esc(r.desc)+'</p>':'')+'</div></article>';
 }).join('')+'</section>':'')+((contacts.length||socials.length)?'<section class="creator-live-extra"><h2>Contact us</h2>'+(socials.length?'<div class="creator-live-socials">'+socials.map(([label,url])=>'<a class="btn" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+creatorPreviewIcon('link',14)+'<span>'+label+'</span></a>').join('')+'</div>':'')+contacts.map(r=>{
   const link=external(r.social);
   return '<article class="creator-live-extra-row"><span class="creator-live-extra-symbol">'+(r.avatar?'<img src="'+esc(r.avatar)+'" alt="">':creatorPreviewIcon('camera',18))+'</span><div><h3 data-no-i18n>'+esc(r.name||r.role||'')+'</h3>'+(r.name&&r.role?'<small data-no-i18n>'+esc(r.role)+'</small>':'')+(link?'<a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Contact</a>':'')+'</div></article>';
 }).join('')+'</section>':'');
}
let creatorClockLast='';
function creatorPreviewClock(v=s.draft){
 const badge=$('#preview-draft-status');
 if(!v||!badge||s.page!=='create')return;
 const value=creatorPreviewState(v), key=JSON.stringify(value);
 if(creatorClockLast===key&&badge.dataset.previewStatus===value.kind)return;
 creatorClockLast=key;
 badge.dataset.previewStatus=value.kind;
 const paint=(sel,txt)=>{const e=$(sel);if(e)e.textContent=txt;};
 paint('#preview-draft-status-text',value.status);
 paint('#preview-registration-label',value.line);
 paint('#preview-registration-clock',value.clock);
 window.hustlyLanguage?.sync('.creator-live-frame');
}
setInterval(()=>creatorPreviewClock(),1000);
function createSidePreview(v){
 const eyebrow='<div class="creator-live-eyebrow"><i aria-hidden="true"></i><b>LIVE PREVIEW — WHAT APPLICANTS SEE</b></div>';
 if(s.createPreviewHidden)return '<aside class="stack preview creator-live-panel">'+eyebrow+btn('create-show-preview','Show live preview')+'</aside>';
 const d=v.details||{}, state=creatorPreviewState(v);
 const icon=(action,title,kind)=>'<button type="button" class="creator-live-tool" data-a="'+action+'" aria-label="'+title+'" title="'+title+'">'+creatorPreviewIcon(kind,16)+'</button>';
 const info=(kind,id,value,detail,detailId='')=>'<div class="creator-live-fact"><span class="creator-live-fact-icon"'+(kind==='calendar'?' id="preview-calendar-tile"':'')+'>'+(kind==='calendar'?creatorCalendarMark(d.createDateStart):creatorPreviewIcon(kind,23))+'</span><div><b id="'+id+'">'+esc(value)+'</b><p'+(detailId?' id="'+detailId+'"':'')+'>'+esc(detail)+'</p></div></div>';
 return '<aside class="stack preview creator-live-panel">'+eyebrow+'<section class="creator-live-frame"><div class="creator-live-topbar"><span id="preview-draft-status" class="creator-live-draft" data-preview-status="'+state.kind+'">'+creatorPreviewIcon(state.kind==='draft'?'draft':'clock',13)+'<span id="preview-draft-status-text">'+esc(state.status)+'</span></span><div class="creator-live-tools">'+icon('create-copy-link','Copy Link','link')+'<i aria-hidden="true"></i>'+icon('create-hide-preview','Close preview','close')+'</div></div><div class="creator-live-content">'+
 '<div class="preview-banner creator-live-banner"><img id="preview-banner-image" alt="" '+(v.banner?'src="'+esc(v.banner)+'"':'hidden')+'><span'+(v.banner?' hidden':'')+'>'+creatorPreviewIcon('photo',32)+'<b>Banner Image</b><small>Upload a 1:1 banner image to see it here</small></span></div>'+
 '<div class="preview-name creator-live-identity"><h1 id="preview-title"'+(v.title?' data-no-i18n':'')+'>'+esc(v.title||'Your competition title')+'</h1><p id="preview-org"><span>Hosted by</span> <span id="preview-organizer-name"'+(v.org?' data-no-i18n':'')+'>'+esc(v.org||'Your organization')+'</span></p></div>'+
 info('calendar','preview-dates',creatorMainDates(d),'Start → End date')+
 info('pin','preview-location',d.createLocation||'Location TBD',createTeamLabel(v.min,v.max),'preview-team')+
 '<div class="creator-live-register-box"><div class="creator-live-register-tag">'+creatorPreviewIcon('clock',16)+'<b>Registration</b></div><div class="creator-live-register-body"><div class="creator-live-register-status"><span>'+creatorPreviewIcon('clock',21)+'</span><div><b><span id="preview-registration-label">'+esc(state.line)+'</span> <span id="preview-registration-clock">'+esc(state.clock)+'</span></b><p>Register your team or find teammates first.</p></div></div>'+btn('preview-draft','Register','primary')+'</div></div>'+
 '<div class="creator-live-about"><h2>About the competition</h2><span id="preview-about-team" class="badge">'+esc(creatorAboutTeam(v.min,v.max))+'</span><span id="preview-creator-tags">'+creatorPreviewTags(v)+'</span><p id="preview-desc"'+(v.desc?' data-no-i18n':'')+'>'+esc(v.desc||'Your description will appear here as you type it on the left — this is exactly what applicants will read.')+'</p></div><div id="preview-creator-extra">'+creatorPreviewExtra(v)+'</div></div></section></aside>';
}
const creatorCustomizeColors=['#ffffff','#2563eb','#0f766e','#b45309','#be185d'];
function creatorCustomizeAttribute(v){
 const a=creatorEditableFields(v).eventAppearance;
 return ' data-creator-look="true" data-creator-font="'+a.font+'" data-creator-entrance="'+a.entrance+'" data-creator-backdrop="'+a.backdrop+'" style="--creator-custom-accent:'+a.color+'"';
}
function creatorCustomizePanel(v){
 const look=creatorEditableFields(v).eventAppearance;
 const options=(selected,rows)=>rows.map(([id,label])=>'<option value="'+id+'"'+(id===selected?' selected':'')+'>'+label+'</option>').join('');
 return '<aside class="creator-customize-drawer" aria-label="Appearance & colors"><h2>Appearance &amp; colors</h2><label for="creator-edit-color">Accent color</label><div class="creator-customize-swatches">'+creatorCustomizeColors.map(c=>'<button class="creator-color-swatch" type="button" title="'+c+'" aria-label="Select color '+c+'" aria-pressed="'+(look.color===c)+'" data-a="creator-customize-color:'+c+'" style="--swatch:'+c+'"></button>').join('')+'</div><input type="color" id="creator-edit-color" value="'+look.color+'"><label for="creator-edit-cover">Upload cover</label><input type="file" id="creator-edit-cover" accept="image/png,image/jpeg,image/webp,image/gif">'+(v.banner?btn('creator-customize-remove','Remove cover'):'')+'<label for="creator-edit-font">Heading font</label><select id="creator-edit-font">'+options(look.font,[['sans','Sans serif'],['serif','Serif'],['mono','Monospace']])+'</select><label for="creator-edit-entrance">Entrance effect</label><select id="creator-edit-entrance">'+options(look.entrance,[['none','None'],['fade','Fade'],['lift','Lift']])+'</select><label for="creator-edit-backdrop">Background effect</label><select id="creator-edit-backdrop">'+options(look.backdrop,[['plain','Plain'],['glow','Color glow'],['grid','Grid pattern']])+'</select>'+(creatorCustomizeError?'<p role="alert">'+esc(creatorCustomizeError)+'</p>':'')+'</aside>';
}
function creatorCaptureEdit(){
 if(!creatorCustomizeBuffer)return;
 const v=creatorCustomizeBuffer, a=v.eventAppearance;
 for(const [id,k] of [['creator-edit-title','title'],['creator-edit-desc','desc']]){const n=$('#'+id);if(n)v[k]=n.value;}
 for(const [id,k] of [['creator-edit-color','color'],['creator-edit-font','font'],['creator-edit-entrance','entrance'],['creator-edit-backdrop','backdrop']]){const n=$('#'+id);if(n)a[k]=n.value;}
}
function creatorCommitCustomization(v){
 if(!creatorEditTarget||creatorCustomizeLoading)return false;
 const fields=creatorEditableFields(v);
 if(!fields.title.trim()||!fields.desc.trim()||fields.title.length>255||fields.desc.length>5000){creatorCustomizeError='Enter a competition title and description.';return false;}
 const latest=creatorPendingEdit(creatorEditDraftId)?.fields||creatorFindDraft(fixtureRead(),creatorEditDraftId);
 if(!latest||!fixtureEqual(creatorEditableFields(latest),creatorEditableFields(s.draft))){creatorCustomizeError='This draft changed in another tab. Reload before editing again.';return false;}
 try{localStorage.setItem(creatorEditKey(creatorEditDraftId),JSON.stringify({fields,token:String(Date.now())+'-'+Math.random()}));}
 catch{creatorCustomizeError='Could not save changes in this browser.';return false;}
 s.draft={...s.draft,...fields};creatorCustomizeError='';return true;
}
function creatorCustomizeAction(a,v){
 if(!creatorEditTarget)return false;
 if(a==='creator-customize-start'){draftEventFocus='overview';creatorCustomizeBuffer=creatorEditableFields(s.draft);creatorCustomizeError='';s.createReviewTab='event';render(false);$('#creator-edit-title')?.focus();return true;}
 if(!creatorCustomizeBuffer)return false;
 if(a==='creator-customize-cancel'){creatorCustomizeUploadVersion++;creatorCustomizeLoading=false;creatorCustomizeBuffer=null;creatorCustomizeError='';render(false);return true;}
 if(a==='creator-customize-save'){creatorCaptureEdit();if(creatorCommitCustomization(creatorCustomizeBuffer)){creatorCustomizeBuffer=null;render(false);toast('Draft appearance saved.');}else render(false);return true;}
 if(a==='creator-customize-color'||a==='creator-customize-remove'){
  creatorCaptureEdit();
  if(a==='creator-customize-color'&&creatorCustomizeColors.includes(v))creatorCustomizeBuffer.eventAppearance.color=v;
  if(a==='creator-customize-remove')creatorCustomizeBuffer.banner='';
  render(false);return true;
 }
 return false;
}
function creatorCustomizeInput(e){
 if(!creatorCustomizeBuffer||!e.target.id?.startsWith('creator-edit-'))return;
 creatorCaptureEdit();
 const target=$('.creator-review-event[data-creator-look]');if(!target)return;
 const a=creatorEditableFields(creatorCustomizeBuffer).eventAppearance;
 target.dataset.creatorFont=a.font;target.dataset.creatorEntrance=a.entrance;target.dataset.creatorBackdrop=a.backdrop;target.style.setProperty('--creator-custom-accent',a.color);
}
function creatorCustomizeCover(e){
 if(!creatorCustomizeBuffer||e.target.id!=='creator-edit-cover')return;
 const f=e.target.files?.[0];if(!f)return;
 creatorCaptureEdit();
 if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)||f.size>900000){creatorCustomizeError='Choose a PNG, JPG, WEBP or GIF image under 900 KB.';render(false);return;}
 const version=++creatorCustomizeUploadVersion,r=new FileReader();
 creatorCustomizeLoading=true;
 const saveButton=$('[data-a=creator-customize-save]');if(saveButton)saveButton.disabled=true;
 r.onload=()=>{if(!creatorCustomizeBuffer||version!==creatorCustomizeUploadVersion)return;
  creatorCustomizeLoading=false;creatorCaptureEdit();
  if(typeof r.result==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(r.result)){creatorCustomizeBuffer.banner=r.result;creatorCustomizeError='';}
  else creatorCustomizeError='Could not read this image.';
  render(false);
 };
 r.onerror=()=>{if(version!==creatorCustomizeUploadVersion)return;creatorCustomizeLoading=false;creatorCustomizeError='Could not read this image.';render(false);};
 r.readAsDataURL(f);
}
function createReview(v){
 const editing=!!creatorCustomizeBuffer, base=v;
 if(editing)v={...v,...creatorCustomizeBuffer};
 const d=base.details||{}, isEvent=s.createReviewTab==='event', seen=s.createViewedEvent&&s.createViewedForm, timing=creatorPreviewState(base);
 const cover=v.banner?'<img src="'+esc(v.banner)+'" alt="">':'<span>'+esc((v.title||'C').slice(0,1))+'</span>';
 const safeRounds=(v.rounds||[]).map((r,i)=>[r,i]).filter(([r,i])=>r.name||r.desc||r['cRoundStart'+i]||r['cRoundEnd'+i]), safePrizes=(v.prizes||[]).filter(r=>r.name||r.desc), safeContacts=(v.contacts||[]).filter(r=>r.name||r.role||r.social);
 const section=(h,body)=>'<section class="event-section"><h2>'+h+'</h2>'+body+'</section>';
 const formPreview=(v.method==='external'?'<section class="apply-box stack"><h2>External registration</h2><p>'+esc(v.external)+'</p></section>':createApplicantForm(v));
 const evt='<div class="event-page creator-review-event"'+creatorCustomizeAttribute(v)+'><div class="event-title"><div class="event-swatch">'+cover+(editing?'<label class="creator-inline-cover" for="creator-edit-cover">Change cover</label>':'')+'</div><div class="creator-event-identity">'+badge(esc(timing.status))+(editing?'<label class="label" for="creator-edit-title">'+createRequiredLabel('Competition Title',true)+'</label><input id="creator-edit-title" aria-required="true" maxlength="255" value="'+esc(v.title)+'">':'<h1 data-no-i18n>'+esc(v.title)+'</h1>')+'<p class="muted" data-no-i18n>'+esc(v.org)+'</p></div></div><div class="event-layout"><div class="event-main">'+eventSectionNavigation(true,draftEventFocus)+(draftEventFocus==='updates'?section('Updates','<p class="muted event-updates-intro">Announcements and changes from the organizers, newest first.</p><p class="muted">No updates yet.</p>'):
 section('About the competition',editing?'<div id="create-review-section-0"><label class="label" for="creator-edit-desc">'+createRequiredLabel('Description',true)+'</label><textarea id="creator-edit-desc" aria-required="true" rows="5" maxlength="5000">'+esc(v.desc)+'</textarea></div>':'<p id="create-review-section-0" data-no-i18n>'+esc(v.desc)+'</p>')+
 section('Rounds &amp; timeline','<div id="create-review-section-1">'+(safeRounds.length?safeRounds.map(([r,i])=>card((r['cRoundStart'+i]?eventDate(r['cRoundStart'+i],17+i):'<span class="creator-round-no-date" aria-label="Dates TBD">'+creatorPreviewIcon('calendar',23)+'</span>')+'<div><h3'+(r.name?' data-no-i18n':'')+'>'+esc(r.name||('Round '+(i+1)))+'</h3><p data-no-i18n>'+esc(r.desc)+'</p></div>','event-round')).join(''):card('No rounds added'))+'</div>')+
 section('Prizes','<div id="create-review-section-2" class="event-draft-list">'+(safePrizes.length?safePrizes.map(r=>'<div class="event-draft-prize"><h3 data-no-i18n>'+esc(r.name)+'</h3><p data-no-i18n>'+esc(r.desc)+'</p></div>').join(''):'<p class="muted">No prizes added</p>')+'</div>')+
 section('Contact Organizers','<div id="create-review-section-3" class="event-draft-list">'+(safeContacts.length?safeContacts.map(r=>eventOrganizerRow(r,v.org)).join(''):eventOrganizerRow({},v.org))+'</div>'))+'</div><aside class="event-aside stack">'+card('<p class="small muted">'+esc(timing.line)+'</p><strong class="deadline">'+esc(timing.clock||timing.status)+'</strong><div class="stack tight">'+btn('create-review-tab:form',timing.kind==='upcoming'?'Registration not yet open':timing.kind==='closed'||timing.kind==='ended'?'Register closed':'Register','primary',timing.kind!=='open')+btn('create-review-teams','Find teammates')+'</div><div class="divider"></div><dl><dt>Team size</dt><dd>'+v.min+' – '+v.max+'</dd><dt>Location</dt><dd>'+esc(d.createLocation||'—')+'</dd><dt>Open to</dt><dd>'+esc((d.audience||[]).join(', ')||'—')+'</dd><dt>Type</dt><dd>'+esc(d.createType||'—')+'</dd></dl>','registration-side')+'</aside></div></div>';
 if(creatorStandaloneEvent)return '<div class="creator-review creator-standalone-review'+(editing?' is-customizing':'')+'"><header class="creator-standalone-tools">'+(!isEvent?btn('create-review-tab:event','Back to event page'):'')+themeButton('btn icon')+btn('event-language','EN','head-icon language-trigger')+(creatorEditTarget?(editing?btn('creator-customize-cancel','Cancel')+btn('creator-customize-save','Save','primary',creatorCustomizeLoading):btn('creator-customize-start','Edit event page','primary')):'')+'</header><div class="creator-review-content">'+(isEvent?evt:formPreview)+(editing?creatorCustomizePanel(v):'')+'</div></div>';
 return '<div class="creator-review"><header class="creator-review-bar"><div class="row">'+btn('create-review-back','‹ Back to editing')+'</div><nav class="row" aria-label="Review &amp; create">'+btn('create-review-tab:form','Submission form',isEvent?'':'primary')+btn('create-review-tab:event','Event page',isEvent?'primary':'')+'</nav><div class="row">'+btn(seen?'create-review-back':isEvent?'create-review-tab:form':'create-review-tab:event','Good to go ✓','primary')+'</div></header><div class="creator-review-content">'+(isEvent?evt:formPreview)+'</div></div>';
}
function createApplicantForm(v){
 const tab=s.createApplyTab||'team', d=v.details||{}, items=(v.questions||[]).filter(q=>q.group===tab);
 const steps=[['team','Your Team'],['members','Team Members'],...((v.questions||[]).some(q=>q.group==='extra')?[['extra','Additional Questions']]:[])];
 const stage=([id,label],index)=>'<button type="button" class="creator-preview-step" data-a="create-preview-applicant:'+id+'"'+(id===tab?' aria-current="step"':'')+'><span class="creator-preview-step-index" aria-hidden="true">'+(index+1)+'</span><span class="creator-preview-step-label">'+esc(label)+'</span></button>';
 const coverIcon='<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.4"/><path d="m3 17 6-6 4 3 3-3 5 5"/></svg>';
 const profile='<div class="apply-members"><div class="titleline"><b>Members <span class="muted">· team size '+v.min+'–'+v.max+'</span></b><strong class="small apply-member-count">1/'+v.max+' added</strong></div><p class="small muted">The first member is the team leader — that\'s you. Sign up before adding teammates.</p><div class="card apply-member-card apply-member-warning"><div class="apply-member-person"><span class="apply-member-avatar" aria-hidden="true">T</span><div><b>You</b> '+badge('Team leader')+'<p class="small muted">Not signed up yet</p></div>'+badge('No profile','warn')+'</div><div class="apply-member-profile"><div><b>Add your profile</b><p class="small muted">Your details will fill this application automatically.</p></div>'+btn('preview-profile','Add your profile','primary')+'</div></div><div class="apply-add-member preview-add-teammate" aria-disabled="true"><span class="preview-teammate-label"><span aria-hidden="true">＋</span> <span>Add teammate</span></span><small>Available after the team leader completes their profile.</small></div></div>';

 return '<section class="apply-box creator-apply-review"><p class="small muted creator-preview-disclaimer">Click through the form as an applicant would. Nothing here is saved or sent.</p><div class="apply-head stack"><div class="titleline"><div class="row"><span class="host-thumb"></span><div><h1>'+esc(v.title)+'</h1><p class="small muted">'+esc(v.org)+'</p></div></div><div class="small muted">Closes in<br>'+badge(esc(Number.isFinite(creatorDateMoment(d.createAppEnd,d.createAppEndTime))?creatorWaitLabel(creatorDateMoment(d.createAppEnd,d.createAppEndTime)):'TBD'),'warn')+'</div></div><nav class="creator-preview-steps" aria-label="Application steps" style="--preview-step-count:'+steps.length+'">'+steps.map(stage).join('')+'</nav></div><div class="apply-fields stack">'+(
 tab==='team'?'<h3>Your Team</h3><p class="muted">Name your team and answer the team-level details.</p><div class="stack">'+field('reviewTeamName','Team name <span class="apply-required">*</span>','','placeholder="e.g., The Brandsmiths"')+field('reviewTeamSlogan','Team slogan <span class="apply-required">*</span>','','placeholder="e.g., Small team, loud ideas"')+'<div><span class="label">Team cover picture <span class="apply-required">*</span></span><p class="small muted">Shown on your team card · 1:1 square</p><input type="file" id="reviewTeamCover" accept="image/*" hidden disabled><div class="banner-placeholder team-cover muted">'+coverIcon+'<b>Drop a team cover photo</b><span>or '+btn('apply-cover','browse files','cover-link',true)+'</span></div></div></div>':tab==='members'?'<h3>Team Members</h3><p class="muted">Profiles come across automatically — only the organizer questions need answering.</p>' + profile:'<h3>Additional Questions</h3>')+
 items.map((q,i)=>applicantQuestionHTML({q,type:q.type,id:'c-applicant-'+i,member:null},{}).replace(/type="file"/g,'type="file" disabled')).join('')+'<div class="titleline apply-actions">'+btn(tab==='team'?(creatorStandaloneEvent?'create-review-tab:event':'create-review-back'):'create-preview-applicant:'+(tab==='members'?'team':'members'),tab==='team'?'Cancel':'Back')+'<div class="apply-next"><span class="small muted" role="status">Draft saved · just now</span>'+btn('create-preview-next',tab==='team'||(tab==='members'&&(v.questions||[]).some(q=>q.group==='extra'))?'Continue':'Submit application','primary')+'</div></div></div></section>';
}
function createApplicantQuestion(q,i){
 const id='c-applicant-'+i, label=q.text||'', options=applicantOptions(q), required=Boolean(q.required);
 if(q.type==='Dropdown')return createSelect(id,label,'',[['','Select an option'],...options.map(o=>[o,o])],required);
 if(['Checkboxes','Multiple choice','Yes / No','Linear scale'].includes(q.type))return createChoice(id,createRequiredLabel(label,required),options,[],q.type==='Checkboxes'?'checkbox':'radio');
 return createText(id,label,'',{type:({'Paragraph':'textarea','Number':'number','Date':'date','Email':'email','URL':'url','File upload':'file'})[q.type]||'text',required});
}
function createReadBasic(){
 const f=$('#create-basic');if(!f)return s.draft;
 for(const field of $$('#create-basic [data-create-date-text]'))creatorDateSync(field,false,'deleteContentBackward');
 const v=s.draft||emptyCompetitionDraft(), old=v.details||{};
 const value=id=>f.querySelector('#'+id)?.value||'';
 const fields=['createCategory','createSubcategory','createType','createDateStart','createDateEnd','createAppStart','createAppEnd','createDateStartTime','createDateEndTime','createAppStartTime','createAppEndTime','createBooklet','createFB','createIG','createSite','createLocation'];
 const details={...old,...Object.fromEntries(fields.map(n=>[n,value(n)])),createHost:f.querySelector('[name=createHost]:checked')?.value||'',audience:[...f.querySelectorAll('[name=createAudience]:checked')].map(x=>x.value)};
 const selection=[...f.querySelectorAll('[name=createSubcategories]:checked')].map(x=>x.value);
 details.createSubcategories=selection.length?selection:details.createSubcategory?[details.createSubcategory]:[];
 const rounds=(v.rounds||[{}]).map((r,i)=>({name:value('cRoundName'+i),desc:value('cRoundDesc'+i),...Object.fromEntries(['cRoundStart','cRoundEnd'].flatMap(n=>[n+i,n+i+'Time']).map(n=>[n,value(n)]))}));
 const endDate=rounds.find(r=>r.cRoundEnd0)?.cRoundEnd0||details.createDateEnd;
 const ends=endDate?createDateLabel(endDate)+' · '+(rounds[0]?.cRoundEnd0Time||details.createDateEndTime||'23:59'):v.ends;
 const prizes=(v.prizes||[{}]).map((p,i)=>({name:value('cPrizeName'+i),desc:value('cPrizeDesc'+i)}));
 const contacts=(v.contacts||[{}]).map((c,i)=>({...c,name:value('cContactName'+i),role:value('cContactRole'+i),social:value('cContactSocial'+i)}));
 return {...v,title:value('newTitle'),org:value('newOrg'),desc:value('newDesc'),min:value('newMin').trim()?Number(value('newMin')):null,max:value('newMax').trim()?Number(value('newMax')):null,ends,details,rounds,prizes,contacts};
}
function createReadRegistration(){
 const v=s.draft||emptyCompetitionDraft(), f=$('#create-registration');if(!f)return v;
 if(v.method==='external')return {...v,external:f.querySelector('#createExternal')?.value.trim()||''};
 const emailSubmissions=!!f.querySelector('#createEmailSubmissions')?.checked;
 const qs=(v.questions||[]).map((q,i)=>{
  const updated={...q,text:f.querySelector('#cQuestion'+i)?.value.trim()??q.text??'',type:f.querySelector('#cQuestionType'+i)?.value||q.type||'Short answer',required:(f.querySelector('#cQuestionRequired'+i)?.checked??Boolean(q.required)),options:f.querySelector('#cQuestionOptions'+i)?.value??q.options??'',helper:f.querySelector('#cQuestionHelper'+i)?.value??q.helper??''};
  if(updated.templateKey&&['text','type','required','options','helper'].some(k=>(updated[k]??'')!==(q[k]??'')))delete updated.templateKey;
  return updated;
 });
 return {...v,emailSubmissions,questions:qs,question:qs.find(q=>q.group==='team'&&q.text)?.text||''};
}
function teamSettingsValid(min,max){
 if(!teamSizeInRange(min)||!teamSizeInRange(max)){toast('Team size must be a whole number from 1 to 10.');return false;}
 if(min>max){toast('Minimum team size cannot exceed maximum team size.');return false;}
 return true;
}
function createBasicValid(v){
 if(!creatorDateFieldsValid())return false;
 const d=v.details;
 if(creatorShowRegistrationWindowError(d,true))return false;
 if(!teamSettingsValid(v.min,v.max)){
  const field=$(!teamSizeInRange(v.min)?'#newMin':'#newMax');
  if(field){
   field.setAttribute('aria-describedby','create-team-size-error');
   const copy=!createPreviewSizeValid(v.min,v.max)&&teamSizeInRange(v.min)&&teamSizeInRange(v.max)?'Minimum team size cannot exceed maximum team size.':'Team size must be a whole number from 1 to 10.';
   field.setAttribute('aria-invalid','true');
   const status=$('#create-team-size-error');
   if(status){status.hidden=false;status.textContent=copy;window.hustlyLanguage?.sync('#create-basic');}
   field.focus?.();
  }
  return false;
 }
 if(!d.createFB&&!d.createIG&&!d.createSite){toast('At least 1/3 social media is required.');return false;}
 const reversed=(start,startTime,end,endTime)=>!!(start&&end&&start+'T'+(startTime||'23:59')>end+'T'+(endTime||'23:59'));
 if(reversed(d.createDateStart,d.createDateStartTime,d.createDateEnd,d.createDateEndTime)||reversed(d.createAppStart,d.createAppStartTime,d.createAppEnd,d.createAppEndTime)||(v.rounds||[]).some((r,i)=>reversed(r['cRoundStart'+i],r['cRoundStart'+i+'Time'],r['cRoundEnd'+i],r['cRoundEnd'+i+'Time']))){toast('End date must be on or after the start date.');return false;}
 if(v.contacts?.some(c=>(c.name||c.role)&&!c.social)){toast('A social link is required.');return false;}
 return true;
}
function createBeginReview(){
 if(!s.draft)return;
 createPreviewAnswers.clear();
 s.tab='create-review';s.createReviewTab='form';s.createApplyTab='team';s.createViewedForm=true;s.createViewedEvent=false;dialog='';
 window.scrollTo(0,0);
}
function createRegistrationSignature(v){return JSON.stringify([v.method,v.external,v.regTemplate,v.emailSubmissions,v.questions]);}
function creatorRegistrationValid(v){
 if(v?.method==='external'&&!hostRegLink(v.external)){toast('Enter a valid HTTP or HTTPS registration URL.');return false;}
 if(v?.method!=='external'){
  if(!(v?.questions||[]).length){toast('Add at least one question, or switch to an external link.');return false;}
  for(const [i,q] of (v?.questions||[]).entries()){
   if(!String(q.text||'').trim()||(hostRegChoices.has(q.type)&&applicantOptions(q).length<2)){
    toast(!String(q.text||'').trim()?'Enter the question text.':'Add at least two different options.');
    const field=$(!String(q.text||'').trim()?'#cQuestion'+i:'#cQuestionOptions'+i);
    const editor=field?.closest?.('.creator-question-editor');
    if(editor)editor.open=true;
    field?.focus?.();
    return false;
   }
  }
 }
 return true;
}
function createSubmitRegistration(){
 creatorApplyPendingEventEdit();s.draft=createReadRegistration();
 if(!creatorRegistrationValid(s.draft))return;
 if(s.createReviewed&&s.createReviewedSignature===createRegistrationSignature(s.draft)){
   s.createTerms=false;dialog='create-publish';
 }else{
   s.createReviewed=false;createBeginReview();
 }
}
function createHeader(brand){
 if(s.tab==='create-review')return '';
 const icon=(path,w=16)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
 const back=icon('<path d="m15 18-6-6 6-6"/>',17);
 const drafts=icon('<path d="M4 8V4h16v4M4 8h16v12H4zM9 12h6"/>',15);
 const reset=icon('<path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V5m0 7h7"/>',15);
 const eye=icon('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>');
 return '<div class="row"><button type="button" class="btn creator-back" data-a="go:home" aria-label="Back" title="Back">'+back+'</button>'+brand+'</div><div class="row creator-head-actions"><button type="button" class="btn icon" data-a="create-language" aria-label="Change language / Đổi ngôn ngữ">EN</button>'+themeButton('btn icon')+
 creatorDraftMenu(drafts)+'<button type="button" class="btn creator-tool" data-a="create-reset-open" title="Clear every field and start over">'+reset+'<span>Reset form</span></button>'+btn('create-open-event-page',eye+'<span>Event page</span>'+(s.tab!=='registration'||s.draft?.method==='external'?'<span aria-hidden="true">🔒</span>':''),'creator-tool creator-tool-preview')+'</div>';
}
function createModal(){
 const v=s.draft;
 if(dialog==='create-publish'){
  const agree=s.createTerms?' checked':'';
  return '<div class="modalback"><div class="card modal creator-modal stack" role="dialog" aria-modal="true" aria-labelledby="create-publish-title"><h2 id="create-publish-title">Ready to publish?</h2><p>Your competition will be submitted for review. The review can take up to 12 hours; you’ll receive an email once it’s approved.</p><label class="creator-term"><input id="createTerms" type="checkbox"'+agree+'> <span>I agree to the <button type="button" class="creator-inline" data-a="create-policy:privacy">Privacy Policy</button> and <button type="button" class="creator-inline" data-a="create-policy:terms">Terms and Conditions</button>. I confirm the information is accurate, may be made public, and I’m authorized to publish this competition.</span></label><div class="actions">'+btn('create-publish-back','Go Back')+btn('create-publish-confirm','Publish Competition','primary',!s.createTerms)+'</div></div></div>';
 }
 if(dialog==='create-preview-teams')return '<div class="modalback"><div class="card modal creator-modal stack" role="dialog" aria-modal="true"><h2>Find teammates</h2><p>This is a draft. Team matching is not open in this preview.</p>'+btn('close-dialog','Back')+'</div></div>';
 if(dialog==='create-event-locked')return '<div class="modalback"><div class="card modal creator-modal stack" role="alertdialog" aria-modal="true" aria-labelledby="creator-event-locked-title"><h2 id="creator-event-locked-title">Event page is locked</h2><p>Finish Competition Info first, then choose hustly’s form at Registration to unlock your event page.</p><ul><li>Finish Competition Info</li><li>Choose hustly’s form at Registration</li></ul><div class="actions">'+btn('close-dialog','Got it','primary')+'</div></div></div>';
 if(dialog==='create-incomplete')return '<div class="modalback"><div class="card modal creator-modal stack" role="alertdialog" aria-modal="true" aria-labelledby="creator-incomplete-title"><h2 id="creator-incomplete-title">Finish Competition Info first</h2><p>Complete the required information before moving to Registration.</p><ul class="creator-incomplete-checklist"><li>Basics</li><li>Team &amp; Eligibility</li><li>Rounds &amp; Timeline</li></ul><div class="actions">'+btn('close-dialog','Back to Competition Info','primary')+'</div></div></div>';
 if(dialog==='create-reset')return '<div class="modalback"><div class="card modal creator-modal stack" role="alertdialog" aria-modal="true" aria-labelledby="create-reset-title" aria-describedby="create-reset-description"><h2 id="create-reset-title">Reset the whole form?</h2><p id="create-reset-description">Every field and question will be cleared and your saved draft replaced. This can’t be undone.</p><div class="actions">'+btn('close-dialog','Keep editing')+btn('create-reset','Reset form','danger')+'</div></div></div>';
 if(dialog==='create-delete-draft'){
   const row=creatorDrafts().find(x=>x.id===creatorDeleteDraftId);
   if(!row)return null;
   return '<div class="modalback"><div class="card modal creator-modal stack" role="alertdialog" aria-modal="true" aria-labelledby="create-delete-draft-title"><h2 id="create-delete-draft-title">Delete draft?</h2><p data-no-i18n>'+esc(creatorDraftName(row))+'</p><p>This action cannot be undone.</p><div class="actions">'+btn('close-dialog','Cancel')+btn('create-draft-delete','Delete draft','danger')+'</div></div></div>';
 }
 if(dialog==='create-import')return '<div class="modalback"><div class="card modal creator-modal creator-import stack" role="dialog" aria-modal="true"><div class="titleline"><h1>Upload to Auto-fill</h1>'+btn('close-dialog','×','icon')+'</div><p>Paste an announcement to fill matching fields. File and link extraction are not connected in this demo.</p><label class="upload-slot creator-import-drop" for="createImportFiles"><b>Drag &amp; drop posters or PDFs, or browse</b><small>Images (PNG/JPG) and PDFs · up to 6 images + 3 PDFs</small><input id="createImportFiles" type="file" accept="image/png,image/jpeg,.pdf" multiple></label>'+createText('createImportURL','Facebook post or page URL',s.createImportURL,{type:'url',placeholder:'https://facebook.com/your-post'})+createText('createImportText','Or paste announcement text',s.createImportText,{type:'textarea',placeholder:'Paste the competition announcement, rules, timeline...'})+'<p class="small muted">Review any filled fields before continuing. Existing values are kept.</p><div class="actions">'+btn('close-dialog','Skip — fill manually')+btn('create-import-go','Auto-fill &amp; Continue','primary',!s.createImportURL&&!s.createImportText)+'</div></div></div>';
 return null;
}
function createApplyPastedText(v,text){
 const values={...v,details:{...v.details}}, labels=new Map([
  ['competition title','title'],['competition name','title'],['title','title'],['tên cuộc thi','title'],
  ['organization','org'],['organizer','org'],['đơn vị tổ chức','org'],['ban tổ chức','org'],
  ['description','desc'],['mô tả','desc'],['giới thiệu','desc'],['booklet url','createBooklet'],['link booklet','createBooklet'],['website','createSite'],
  ['team','teamSize'],['team size','teamSize'],['đội','teamSize'],['quy mô đội','teamSize'],['số người mỗi đội','teamSize'],
  ['location','createLocation'],['địa điểm','createLocation']
 ]);
 const canFillTeam=!v.details?.createTeamSizeEdited&&!v.title&&!v.org&&!v.desc&&(v.min==null&&v.max==null||v.min===1&&v.max===1);
 let count=0;
 for(const line of String(text||'').split(/\r?\n/)){
  const row=line.match(/^\s*([^:：]{1,60})[:：]\s*(\S.*)$/u);if(!row)continue;
  const key=labels.get(row[1].trim().normalize('NFC').toLowerCase());if(!key)continue;
  if(key==='teamSize'){
   if(!canFillTeam||values.details.createTeamSizeEdited)continue;
   const range=row[2].trim().match(/^(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?(?:\s*(?:người|members?|people))?$/iu);
   if(!range)continue;
   const min=Number(range[1]),max=Number(range[2]||range[1]);
   if(teamSizeInRange(min)&&teamSizeInRange(max)&&min<=max){values.min=min;values.max=max;values.details.createTeamSizeEdited=true;count++;}
   continue;
  }
  const target=key.startsWith('create')?values.details:values;
  if(String(target[key]||'').trim())continue;
  let data='';
  if(key==='createLocation'){
   const name=creatorLocationFold(row[2]), hits=creatorLocations.filter(x=>creatorLocationFold(x)===name||x==='Online'&&name==='truc tuyen');
   if(hits.length===1)data=hits[0]==='Online'?'Trực tuyến':hits[0];
  }else data=key.startsWith('create')?hostRegLink(row[2].trim()):row[2].trim().slice(0,key==='desc'?5000:255);
  if(data){target[key]=data;count++;}
 }
 return {values,count};
}
function createEditBase(){if(s.tab==='overview'&&$('#create-basic'))s.draft=createReadBasic();else if(s.tab==='registration'&&$('#create-registration'))s.draft=createReadRegistration();s.createReviewed=false;}
function createAction(a,v,b){
 if(s.page!=='create')return false;
 if(a==='create-calendar'){if(s.tab==='overview')creatorOpenCalendar(v);return true;}
 if(a==='create-location'){
  const input=$('#createLocation'), index=Number(v), values=creatorLocationValues();
  if(s.tab!=='overview'||!input||!Number.isInteger(index)||index<0||index>=values.length)return true;
  input.value=values[index];
  const current=$('#creator-location-selected');if(current)current.textContent=values[index]==='Trực tuyến'?'Online':values[index]||'Select city';
  const picker=$('#create-location-picker');
  picker?.querySelectorAll('[data-location-option]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.a==='create-location:'+index)));
  if(picker)picker.open=false;
  createLiveInput({target:input});
  $('#create-location-trigger')?.focus();return true;
 }
 const actions=new Set(['create-info','create-goto-registration','create-add','create-remove','create-method','create-open-event-page','create-template','create-customize-event','creator-reg-profile-hint','create-duplicate-question','create-remove-question-image','create-collapse-question','create-change-question-type','create-add-question','create-remove-question','create-review-teams','create-review-tab','create-preview-applicant','create-preview-next','create-event-jump','create-review-back','create-reopen-review','create-publish-back','create-publish-confirm','create-policy','create-language','create-theme','create-draft-toggle','create-draft-new','create-draft-restore','create-draft-delete-open','create-draft-delete','create-reset-open','create-reset','create-hide-preview','create-show-preview','create-copy-link','preview-draft','create-draft','existing-import','create-import-go']);
 if(creatorCustomizeAction(a,v))return true;
 if(creatorCustomizeBuffer&&!['event-theme','event-language','create-event-jump'].includes(a))return true;
 if(!actions.has(a))return false;
 if(a==='create-theme'){document.body.classList.toggle('creator-light');return true;}
 if(a==='create-language'){toast('English');return true;}
 if(a==='create-copy-link'){toast('Publish the competition to copy its event link.');return true;}
 if(a==='create-hide-preview'){s.createPreviewHidden=true;}
 if(a==='create-show-preview'){s.createPreviewHidden=false;}
 if(a==='create-info'){if(s.tab==='registration')s.draft=createReadRegistration();s.tab='overview';window.scrollTo(0,0);}
 if(a==='create-goto-registration'){if(s.tab==='overview'){$('#create-basic')?.requestSubmit();return true;}}
 if(a==='create-add'||a==='create-remove'){
  if(!['rounds','prizes','contacts'].includes(v?.split('.')[0]))return true;
  createEditBase();s.draft??=emptyCompetitionDraft();
  const [group,id]=v.split('.');const list=s.draft[group]??=[{}];if(group==='contacts')createFormGeneration++;
  if(a==='create-add')list.push({});
  else if(+id>0&&+id<list.length){
   list.splice(+id,1);
   if(group==='rounds')for(let i=+id;i<list.length;i++)for(const base of ['cRoundStart','cRoundEnd'])for(const suffix of ['','Time']){
    const oldKey=base+(i+1)+suffix,newKey=base+i+suffix;
    if(Object.hasOwn(list[i],oldKey)){list[i][newKey]=list[i][oldKey];delete list[i][oldKey];}
   }
  }
 }
 if(a==='create-method'){createEditBase();s.draft??=emptyCompetitionDraft();s.draft.method=v;}
 if(a==='create-open-event-page'){
  if(s.tab!=='registration'||s.draft?.method==='external'){dialog='create-event-locked';modal();return true;}
  s.draft=createReadRegistration();
  if(!s.draft?.title)return true;
  if(typeof window.open==='function'){
   save();
   const url=new URL(location.href);
   url.searchParams.set('creator-event-preview','1');url.searchParams.delete('role');
   window.open(url.href,'_blank','noopener');
  }else{
   const prior=s.createReviewed&&s.createReviewedSignature===createRegistrationSignature(s.draft);
   createBeginReview();s.createReviewTab='event';s.createViewedEvent=true;s.createViewedForm=prior;render();
  }
  return true;
 }
 if(a==='create-customize-event'){
  if(s.tab!=='registration')return true;
  s.draft=createReadRegistration();
  if(!s.draft?.title)return true;
  save();
  if(!s.creatorDraftId||typeof window.open!=='function'){toast('Open this draft in a new tab to customize it.');return true;}
  const url=new URL('/event-page-draft/',location.href);url.search=location.search;url.searchParams.delete('role');
  url.searchParams.set('mode','edit');url.searchParams.set('draft',s.creatorDraftId);
  window.open(url.href,'_blank','noopener');return true;
 }
 if(a==='creator-reg-profile-hint'){dialog='host-reg-profile-hint';modal();return true;}
 if(a==='create-collapse-question'){
  const row=b?.closest?.('details');if(row)row.open=false;s.creatorQuestionOpen=null;return true;
 }
 if(a==='create-template'&&hostRegTemplates.some(t=>t[0]===v)){
  createEditBase();s.draft??=emptyCompetitionDraft();
  s.draft.regTemplate=v;
  const prior=s.draft.questions||[], custom=prior.filter(q=>!q.templateKey);
  if(prior.some(q=>q.templateKey)||!custom.some(q=>q.text.trim())){
   const starter=v==='free'?null:v==='individual'?{group:'extra',text:'Why are you applying?',type:'Paragraph',required:true,options:''}:{group:'team',text:'What do you want to build as a team?',type:'Paragraph',required:false,options:''};
   s.draft.questions=starter?[{...starter,templateKey:v},...custom.filter(q=>q.text.trim())]:custom;
  }
 }
 if(a==='create-remove-question-image'){
  createEditBase();const q=s.draft?.questions?.[+v];if(q){delete q.image;delete q.templateKey;createFormGeneration++;s.creatorQuestionOpen=+v;}
 }
 if(a==='create-change-question-type'){
  const [index,encoded]=String(v).split('.'),type=decodeURIComponent(encoded||'');
  if(!/^\d+$/.test(index)||!creatorRegTypeOptions().includes(type))return true;
  createEditBase();
  const q=s.draft?.questions?.[+index];if(!q)return true;
  q.type=type;delete q.templateKey;createFormGeneration++;s.creatorQuestionOpen=+index;
  render();
  $('#creator-answer-type-'+index)?.focus();
  return true;
 }
 if(['create-add-question','create-remove-question','create-duplicate-question'].includes(a)){
  createEditBase();s.draft??=emptyCompetitionDraft();
  const questions=s.draft.questions??=[];createFormGeneration++;
  if(a==='create-add-question'){
   const [group,t,after]=String(v).split('.'),type=t?decodeURIComponent(t):'Short answer';
   if(!hostRegGroups.some(g=>g[0]===group)||!creatorRegTypeOptions().includes(type))return true;
   const i=after===undefined?questions.length:+after+1;
   questions.splice(i,0,{group,text:'',type,required:false,options:''});s.creatorQuestionOpen=i;render();$('#cQuestion'+i)?.focus();return true;
  }else if(questions[+v]){
   if(a==='create-duplicate-question'){const copy={...questions[+v]};delete copy.templateKey;questions.splice(+v+1,0,copy);s.creatorQuestionOpen=+v+1;}
   else{questions.splice(+v,1);s.creatorQuestionOpen=null;}
  }
 }
 if(a==='create-review-teams'){dialog='create-preview-teams';modal();return true;}
 if(a==='create-review-tab'){draftEventFocus='overview';s.createReviewTab=v;if(v==='event')s.createViewedEvent=true;if(v==='form')s.createViewedForm=true;window.scrollTo(0,0);}
 if(a==='create-preview-applicant'){s.createApplyTab=v;}
 if(a==='create-preview-next'){
   if(s.createApplyTab==='team')s.createApplyTab='members';
   else if(s.createApplyTab==='members'&&s.draft?.questions?.some(q=>q.group==='extra'))s.createApplyTab='extra';
   else {toast('This is a preview. No application was sent.');return true;}
 }
 if(a==='create-event-jump'){const key=evSections[+v]?.[0];if(!key)return true;const next=key==='updates'?'updates':'overview';if(next!==draftEventFocus){if(creatorCustomizeBuffer)creatorCaptureEdit();draftEventFocus=next;render(false);}jumpEventSection('draft',key);return true;}
 if(a==='create-review-back'){s.createReviewed=!!(s.createViewedEvent&&s.createViewedForm&&((s.draft?.method==='external'&&hostRegLink(s.draft.external))||(s.draft?.method!=='external'&&s.draft?.questions?.some(q=>q.text?.trim()))));s.createReviewedSignature=s.createReviewed?createRegistrationSignature(s.draft):'';s.tab='registration';window.scrollTo(0,0);}
 if(a==='preview-draft'||a==='create-reopen-review'){
   if(a==='preview-draft'&&(s.tab!=='registration'||s.draft?.method==='external')){
    dialog='create-event-locked';modal();$('#dialog [data-a=close-dialog]')?.focus();return true;
   }
   if(s.tab==='registration'){
    if(!$('#create-registration')?.reportValidity())return true;
    s.draft=createReadRegistration();if(!creatorRegistrationValid(s.draft))return true;
    const alreadyReviewed=s.createReviewed&&s.createReviewedSignature===createRegistrationSignature(s.draft);
    createBeginReview();
    s.createViewedEvent=alreadyReviewed||a==='preview-draft';
    if(a==='preview-draft'){s.createReviewTab='event';s.createViewedForm=alreadyReviewed;}
   }
 }
 if(a==='create-publish-back'){dialog='';s.createTerms=false;}
 if(a==='create-publish-confirm'){
  if(dialog!=='create-publish'||s.tab!=='registration'||!s.createTerms||!s.createReviewed||!s.draft||s.createReviewedSignature!==createRegistrationSignature(s.draft)||!creatorRegistrationValid(s.draft))return true;
  if(registrationWindowInvalid(s.draft.details)){dialog='';s.tab='overview';render();creatorShowRegistrationWindowError(s.draft.details,true);return true;}
  const previous={competition:s.c,team:s.team};
  (s.priorCompetitions??=[]).push(previous);
  if(s.priorCompetitions.length>4)s.priorCompetitions.shift();
  applicantClearTemporaryMedia();
  s.c={...template(),...s.draft,authoredRegistrationSchedule:true,published:false,reviewSubmitted:true,reg:false,roundOpen:false};
  if(!s.c.question)s.c.question=template().question;
  creatorRemoveDraft(s.creatorDraftId);
  clearCreateTransient();
  s.team=blankTeam();s.partRound=null;Object.assign(s,{ticket:null,feedback:[],comments:[],notices:[],announcements:[],noticeRead:{},audit:false,rehearsal:null,plan:false,planDraft:'',reviewRun:false,draft:null,applyDraft:null,hostRound:'all',previewReg:false});
  go('host','info');toast('Competition submitted for review.');
 }
 if(a==='create-policy'){toast('This policy applies on the live site.');return true;}
 if(a==='create-draft-toggle'||a==='create-draft'){
   if(dialog)return true;
   if(creatorDismissDraftMenu(true))return true;
   creatorDraftMenuOpen=true;
 }
 if(a==='create-draft-new'){
   if(!creatorDraftMenuOpen)return true;
   creatorStoreAndSwitch(null);
 }
 if(a==='create-draft-restore'){
   const row=creatorDrafts().find(x=>x.id===v);
   if(!creatorDraftMenuOpen||!row)return true;
   if(row.id===s.creatorDraftId){creatorDismissDraftMenu(true);return true;}
   if(!row.data)return true;
   creatorStoreAndSwitch(row);
 }
 if(a==='create-draft-delete-open'){
   const row=creatorDrafts().find(x=>x.id===v);
   if(!creatorDraftMenuOpen||!row)return true;
   creatorDismissDraftMenu();creatorDeleteDraftId=row.id;dialog='create-delete-draft';
 }
 if(a==='create-draft-delete'){
   if(dialog!=='create-delete-draft'||!creatorDeleteDraftId)return true;
   creatorRemoveDraft(creatorDeleteDraftId);
   creatorDeleteDraftId='';dialog='';
 }
 if(a==='create-reset-open'){dialog='create-reset';}
 if(a==='create-reset'){if(dialog!=='create-reset')return true;creatorRemoveDraft(s.creatorDraftId);clearCreateTransient();s.creatorDraftId=null;s.draft=null;dialog='';s.tab='overview';window.scrollTo(0,0);}
 if(a==='existing-import'){dialog='create-import';}
 if(a==='create-import-go'){
  const pasted=String($('#createImportText')?.value||s.createImportText||'').trim();
  if(!pasted){toast('This demo can fill fields from pasted text only. File and link extraction are not connected.');return true;}
  createEditBase();
  const result=createApplyPastedText(s.draft||emptyCompetitionDraft(),pasted);
  if(!result.count){toast('No empty fields matched the pasted text.');return true;}
  s.draft=result.values;s.createImportText='';s.createImportURL='';dialog='';render();
  toast('Fields filled from pasted text. Review them before continuing.');return true;
 }
 render();
 if(a==='create-reset-open'||a==='create-draft-delete-open')$('#dialog [data-a=close-dialog]')?.focus();
 if(a==='create-draft-new')$('#newTitle')?.focus();
 return true;
}
function createLiveInput(e){
 if(s.page!=='create')return;
 const el=e.target, id=el.id;
 if(id==='create-location-find'){creatorFilterLocations(el);return;}
 const count=el.parentElement?.querySelector('[data-count-for="'+id+'"]');if(count)count.textContent=el.value.length+'/'+el.maxLength;
 if(el.closest('#create-basic')){
   if(el.dataset?.createDateText)creatorDateSync(el,false,e.inputType);
   else if(el.hasAttribute?.('data-create-date-native'))creatorDateSync(el,true);
   if(el.name==='createSubcategories'){
    const chosen=$$('#create-basic [name=createSubcategories]:checked').map(e=>e.value);
    const gate=$('#createSubcategory');if(gate)gate.value=chosen[0]||'';
    const label=$('#creator-subcategory-selected');if(label)label.textContent=chosen.join(', ')||'Select sub-categories';
    if(chosen.length){const error=$('#error-createSubcategory');error?.remove?.();gate?.removeAttribute('aria-invalid');}
   }
   const v=s.draft=createReadBasic(), d=v.details;
   if(/^createApp(?:Start|End)(?:Text|Time)?$/.test(id))creatorShowRegistrationWindowError(d);
   if(id==='newMin'||id==='newMax')d.createTeamSizeEdited=true;
   if((id==='newMin'||id==='newMax')&&createPreviewSizeValid(v.min,v.max)){
    for(const selector of ['#newMin','#newMax']){const field=$(selector);field?.removeAttribute('aria-invalid');field?.removeAttribute('aria-describedby');}
    const error=$('#create-team-size-error');if(error)error.hidden=true;
   }
   s.createReviewed=false;
   const set=(q,value,authored=false)=>{const e=$(q);if(e){if(authored)e.setAttribute('data-no-i18n','');else e.removeAttribute('data-no-i18n');e.textContent=value;}};
   set('#preview-title',v.title||'Your competition title',!!v.title);set('#preview-organizer-name',v.org||'Your organization',!!v.org);set('#preview-desc',v.desc||'Your description will appear here as you type it on the left — this is exactly what applicants will read.',!!v.desc);
   set('#preview-team',createTeamLabel(v.min,v.max));set('#preview-about-team',creatorAboutTeam(v.min,v.max));set('#preview-location',d.createLocation||'Location TBD');set('#preview-dates',creatorMainDates(d));
   const tile=$('#preview-calendar-tile');if(tile&&tile.dataset.startValue!==d.createDateStart){tile.dataset.startValue=d.createDateStart;tile.innerHTML=creatorCalendarMark(d.createDateStart);}
   const tags=$('#preview-creator-tags'), tagState=JSON.stringify([d.createCategory,d.createType,d.createSubcategories,d.audience]);
   if(tags&&tags.dataset.previewTags!==tagState){tags.dataset.previewTags=tagState;tags.innerHTML=creatorPreviewTags(v);}
   const extra=$('#preview-creator-extra'), extraState=JSON.stringify([v.rounds,v.contacts,d.createFB,d.createIG,d.createSite]);
   if(extra&&extra.dataset.previewEntries!==extraState){extra.dataset.previewEntries=extraState;extra.innerHTML=creatorPreviewExtra(v);}
   creatorClockLast='';creatorPreviewClock(v);
   syncCreatorSteps();window.hustlyLanguage?.sync('#content');
   if(!$$('#create-basic [data-create-date-text]').some(field=>field.value.trim()&&!creatorDateISO(field.value)))save();
 }else if(el.closest('#create-registration')&&!el.matches('[id^=cQuestionType]')){
   s.draft=createReadRegistration();const review=$('.creator-reviewed');
   if(/^cQuestion\d+$/.test(id)){const q=s.draft?.questions?.[Number(id.slice(9))],caption=el.closest('.creator-question-editor')?.querySelector('[data-creator-question-caption]');if(caption){caption.toggleAttribute('data-no-i18n',!!q?.text&&!q.templateKey);caption.textContent=q?.text||'New question';}}
   if(s.createReviewed&&review){review.remove();const submit=$('#creator-registration-submit');if(submit)submit.textContent='Review & create';$('#create-registration [data-a=create-reopen-review]')?.remove();}
   s.createReviewed=false;syncCreatorSteps();window.hustlyLanguage?.sync('#content');save();
 }else if(id==='createImportURL'||id==='createImportText'){
   s[id]=el.value;const goButton=$('[data-a=create-import-go]');if(goButton)goButton.disabled=!s.createImportURL&&!s.createImportText&&!$('#createImportFiles')?.files?.length;
 }
}
function createLiveChange(e){
 if(s.page!=='create')return;
 const el=e.target,id=el.id;
 if(el.hasAttribute?.('data-create-date-native')){createLiveInput({target:el});return;}
 if(id==='createCategory'){s.draft=createReadBasic();s.draft.details.createSubcategory='';s.draft.details.createSubcategories=[];render();}
 if(id==='createTerms'&&dialog==='create-publish'){s.createTerms=el.checked;const button=$('[data-a=create-publish-confirm]');if(button)button.disabled=!el.checked;}
 if(id==='createImportFiles'){const b=$('[data-a=create-import-go]');if(b)b.disabled=!el.files?.length&&!s.createImportURL&&!s.createImportText;}
 if(id.startsWith('cQuestionType')){s.draft=createReadRegistration();s.createReviewed=false;s.creatorQuestionOpen=Number(id.slice('cQuestionType'.length));render();}
 if(id.startsWith('cQuestionImage')){
  const file=el.files?.[0], i=Number(id.slice('cQuestionImage'.length)),gen=createFormGeneration;
  if(!file)return;
  if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>1500000){toast('Please choose an image under 1.5 MB.');return;}
  const reader=new FileReader();reader.onload=()=>{
   if(s.page!=='create'||s.tab!=='registration'||gen!==createFormGeneration)return;
   const v=createReadRegistration(),data=String(reader.result||'');
   if(!v.questions?.[i]||!/^data:image\/(png|jpeg|webp|gif);base64,/.test(data))return;
   v.questions[i].image=data;delete v.questions[i].templateKey;s.draft=v;s.createReviewed=false;s.creatorQuestionOpen=i;render();
  };reader.readAsDataURL(file);
 }
 if(id==='newBanner'||id.startsWith('cContactPic')){
   const f=el.files?.[0];if(!f||!f.type.startsWith('image/'))return;
   if(f.size>1500000){toast('Please choose an image under 1.5 MB.');return;}
   const generation=createFormGeneration, draftIndex=id==='newBanner'?null:+id.slice('cContactPic'.length);
   const rd=new FileReader();rd.onload=()=>{
    if(generation!==createFormGeneration||s.page!=='create'||s.tab!=='overview')return;
    if(typeof rd.result!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(rd.result)){toast('Choose a PNG, JPG, WEBP or GIF image.');return;}
    s.draft=createReadBasic()||emptyCompetitionDraft();
    if(id==='newBanner'){s.draft.banner=rd.result;const im=$('#preview-banner-image');if(im){im.src=rd.result;im.hidden=false;im.nextElementSibling.hidden=true;}const label=$('#create-banner-label');if(label)label.textContent='Change image';}
    else if(s.draft.contacts?.[draftIndex])s.draft.contacts[draftIndex].avatar=rd.result;
    s.createReviewed=false;save();if(id!=='newBanner')render();else window.hustlyLanguage?.sync('#content');
   };rd.readAsDataURL(f);
 }
}

const hostRegTypes=['Short answer','Paragraph','Multiple choice','Checkboxes','Dropdown','Yes / No','Number','Date','Linear scale','File upload','Email','URL'];
function creatorRegTypeOptions(existing=''){
 const native=hostRegTypes.filter(t=>t!=='Email'&&t!=='URL');
 return ['Email','URL'].includes(existing)?[...native,existing]:native;
}
const hostRegGroups=[
 ['team','Step 1','Your Team','Team-level details, asked once alongside the team name.'],
 ['members','Step 2','Team Members','Asked of every member — only ask what their hustly profile doesn’t already cover.'],
 ['extra','Step 3','Additional Questions','The competition questions, answered once for the team as a whole.']
];
const hostRegTemplates=[
 ['team','Team competition','Personal details per member, team info, and team questions.'],
 ['individual','Individual competition','About you, then the competition questions.'],
 ['free','Freestyle','Blank form — add only the questions you want, in any order.']
];
const hostRegChoices=new Set(['Multiple choice','Checkboxes','Dropdown']);
const hostRegBase=c=>({
 method:c.method==='external'?'external':'hustly', external:String(c.external||''),
 template:hostRegTemplates.some(x=>x[0]===c.regTemplate)?c.regTemplate:'team',
 questions:Array.isArray(c.questions)?c.questions.filter(q=>q&&hostRegGroups.some(x=>x[0]===q.group)).map(q=>({group:q.group,text:String(q.text||''),type:hostRegTypes.includes(q.type)?q.type:'Short answer',required:Boolean(q.required),options:String(q.options||''),...(q.helper?{helper:String(q.helper)}:{}),...(q.image&&/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(q.image)?{image:String(q.image)}:{}),...(q.templateKey?{templateKey:String(q.templateKey)}:{})})):(c.question?[{group:'team',text:c.question,type:'Short answer',required:false,options:''}]:[])
});
let hostRegWorking=null,hostRegActiveContest=null;
function hostRegDraft(){
 if(hostRegActiveContest!==s.c){hostRegActiveContest=s.c;hostRegWorking=null;}
 return hostRegWorking||(hostRegWorking=hostRegBase(s.c));
}
function hostRegChanged(d=hostRegDraft()){return JSON.stringify(d)!==JSON.stringify(hostRegBase(s.c));}
function hostRegLink(v){try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&u.hostname&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function hostRegValid(d=hostRegDraft()){
 if(d.method==='external')return Boolean(hostRegLink(d.external));
 return d.questions.every(q=>q.text.trim()&&q.text.length<=255&&(!hostRegChoices.has(q.type)||applicantOptions(q).length>=2));
}
function hostRegSyncSave(){
 const b=$('#host-reg-save');if(b)b.disabled=!hostRegChanged()||!hostRegValid();
}
function hostRegInput(e){
 const a=e.target?.dataset?.hostRegField;
 if(!a||s.page!=='host'||s.tab!=='registration'||s.previewReg)return;
 const d=hostRegDraft();
 if(a==='external')d.external=e.target.value.trim();
 else{
  const [i,key]=a.split('.'),q=d.questions[Number(i)];
  if(!q||!['text','required','type','options','helper'].includes(key))return;
  q[key]=key==='required'?Boolean(e.target.checked):key==='helper'?String(e.target.value).slice(0,500):e.target.value;
  delete q.templateKey;
 }
 if(a.endsWith('.type'))render(); else hostRegSyncSave();
}
function hostRegQuestionPicker(index,q,group=''){
 const choose=group?'add':'type';
 const id='host-reg-picker-'+(group||index),label=group?'Add question':'Answer type';
 const rows=creatorRegTypeOptions(q?.type).map(type=>'<button type="button" role="option" tabindex="-1" aria-selected="'+(type===q?.type)+'" data-a="host-reg-'+choose+'-type:'+(group||index)+'.'+encodeURIComponent(type)+'"><b>'+esc(type)+'</b><small>'+esc(creatorQuestionTypeHelp[type]||'')+'</small></button>').join('');
 return '<div class="creator-type-picker creator-type-picker-'+choose+'">'+(group?'':'<label class="label" id="'+id+'-label" for="'+id+'">'+label+'</label>')+
 '<button type="button" class="btn creator-type-trigger" id="'+id+'" data-creator-type-open aria-controls="'+id+'-list" aria-expanded="false" aria-haspopup="listbox"'+(group?'':' aria-labelledby="'+id+'-label '+id+'-value"')+'>'+(group?'<span aria-hidden="true">＋</span><span>'+label+'</span>':'<span id="'+id+'-value">'+esc(q.type)+'</span><span aria-hidden="true">⌄</span>')+'</button>'+
 '<div id="'+id+'-list" class="creator-type-menu" role="listbox" aria-label="'+label+'" hidden>'+rows+'</div></div>';
}
function hostRegControl(index,q){
 const open=s.hostRegQuestion===index, name=q.text||'Question', img=String(q.image||'');
 const button='<button class="btn host-reg-question-title" type="button" data-a="host-reg-edit:'+index+'" aria-expanded="'+open+'"'+(!open?' aria-label="'+hostRegT('Edit question: ','Sửa câu hỏi: ')+esc(name)+'"':'')+'><span>'+(open?'Collapse':'<strong data-no-i18n>'+esc(name)+'</strong>'+(q.helper?'<small class="muted" data-no-i18n>'+esc(q.helper)+'</small>':'')+'<small class="muted">'+(q.type==='Short answer'?hostRegT('Short answer text','Câu trả lời ngắn'):esc(q.type))+'</small>')+'</span><span aria-hidden="true">⌄</span></button>';
 if(!open)return '<section class="card stack tight host-reg-question">'+button+'</section>';
 return '<section class="card stack tight host-reg-question"><div class="titleline">'+btn('host-reg-add-below:'+index,'Add question below')+button+'</div>'+
 '<textarea data-host-reg-field="'+index+'.text" aria-label="Question" placeholder="Question" maxlength="255">'+esc(q.text)+'</textarea>'+
 '<label class="row host-reg-image-upload"><span>Add image</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-host-reg-image="'+index+'"></label>'+
 (img?'<div class="row"><img class="host-reg-image-preview" src="'+esc(img)+'" alt="Question image">'+btn('host-reg-remove-image:'+index,'Remove image')+'</div>':'')+
 hostRegQuestionPicker(index,q)+
 '<label class="stack tight"><span class="label">Helper text</span><textarea data-host-reg-field="'+index+'.helper" maxlength="500" placeholder="Helper text (optional)">'+esc(q.helper||'')+'</textarea></label>'+
 (hostRegChoices.has(q.type)?'<label class="stack tight"><span class="label">Options</span><textarea maxlength="3000" data-host-reg-field="'+index+'.options" placeholder="One option per line">'+esc(q.options)+'</textarea></label>':'')+
 '<div class="row host-reg-duplicate-actions">'+btn('host-reg-duplicate:'+index,'Duplicate')+btn('host-reg-remove:'+index,'Delete','danger')+'<label class="small"><input type="checkbox" role="switch" data-host-reg-field="'+index+'.required" '+(q.required?'checked':'')+'> Required</label></div></section>';
}
function hostRegImageChange(e){
 const x=e.target,idx=Number(x?.dataset?.hostRegImage);
 if(!Number.isInteger(idx)||s.role!=='organizer'||s.page!=='host'||s.tab!=='registration'||s.previewReg)return;
 const d=hostRegDraft(),q=d.questions[idx],f=x.files?.[0];if(!q||!f)return;
 const used=d.questions.reduce((sum,r)=>sum+(r===q?0:String(r.image||'').length),0);
 if(!/^image\/(?:png|jpeg|webp|gif)$/.test(f.type)||f.size>750000||used+Math.ceil(f.size*4/3)>1800000){toast('Choose a PNG, JPG, WEBP or GIF image under 750 KB.');return;}
 const rd=new FileReader();
 rd.onload=()=>{if(s.page!=='host'||s.tab!=='registration'||s.previewReg||hostRegDraft()!==d||d.questions[idx]!==q)return;
 if(/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(String(rd.result))){q.image=rd.result;delete q.templateKey;render();}};
 rd.readAsDataURL(f);
}
document.addEventListener('change',hostRegImageChange);

// host-reg-parity-v4 — aligned to the observable organizer registration editor; no persisted state added.
function hostRegVI(){return window.hustlyLanguage?.getLang?.()==='vi'||document.documentElement.lang==='vi';}
function hostRegT(en,vi){return hostRegVI()?vi:en;}
function hostRegistrationEditor(){
 const d=hostRegDraft(), previewMode=Boolean(s.previewReg);
 const qCount=group=>d.questions.filter(q=>q.group===group).length;
 const per=qCount('members'), team=qCount('team')+qCount('extra'), size=Math.max(1,Number(s.c.max)||1), total=per*size+team;
 const mins=Math.max(1,Math.ceil(total/3));
 const t=hostRegT;
 const estimate=t('A '+size+'-person team fills '+total+' answers in total, ~'+mins+' min each. Per-person questions are answered by each teammate from their own account.','Đội '+size+' người điền tổng cộng '+total+' câu trả lời, ~'+mins+' phút. Câu hỏi mỗi người do từng thành viên tự trả lời bằng tài khoản của họ.');
 const summary='<b>'+t(per+' per-person · '+team+' team questions',per+' câu mỗi người · '+team+' câu cho đội')+'</b><p class="small muted host-reg-estimate">'+estimate+'</p>';
 const via=t('Applicants register via','Thí sinh đăng ký qua'), external=t('External link','Link ngoài');
 const radio=(method,title)=>'<label class="host-reg-option"><input type="radio" name="host-reg-method" data-a="host-reg-method:'+method+'" '+(d.method===method?'checked':'')+(previewMode?' disabled':'')+'><span>'+title+'</span></label>';
 const stateSwitch=(label,on)=>'<span class="host-reg-fixed-toggle" data-on="'+on+'" role="img" aria-label="'+label+'"></span>';
 const oneTeam=t('One application per team','Mỗi đội một đơn'), email=t('Email me each submission','Email cho tôi mỗi khi có đơn');
 const setting=(title,text,on,note='')=>'<div class="host-reg-setting"><div><b>'+title+'</b><p class="small muted">'+text+'</p>'+note+'</div>'+stateSwitch(title,on)+'</div>';
 const templates=[
   [t('Team competition','Thi theo đội'),t('Personal details per member, team info, and team questions.','Thông tin từng thành viên, thông tin đội và câu hỏi cho đội.')],
   [t('Individual competition','Thi cá nhân'),t('About you, then the competition questions.','Thông tin cá nhân, sau đó là câu hỏi cuộc thi.')],
   [t('Freestyle','Tự do'),t('Blank form — add only the questions you want, in any order.','Form trống — tự thêm câu hỏi theo thứ tự bạn muốn.')]
 ];
 const aside=card('<b>'+via+'</b><div class="host-reg-method-switch" role="radiogroup" aria-label="'+via+'">'+radio('hustly','<span aria-hidden="true">✦</span> hustly form')+radio('external',external)+'</div><p class="small muted host-reg-method-note">'+(d.method==='hustly'?t('Applicants register on hustly. You manage every answer and team here.','Thí sinh đăng ký trên hustly. Bạn quản lí mọi câu trả lời và đội tại đây.'):t('Applicants register outside hustly.','Thí sinh đăng ký bên ngoài hustly.'))+'</p>','host-reg-panel host-reg-method-panel')+
 (d.method==='hustly'?card('<b>'+t('Start from a template','Bắt đầu từ mẫu')+'</b><p class="muted small">'+t('Fills every step — edit anything after.','Điền sẵn mọi bước — chỉnh sửa tuỳ ý sau đó.')+'</p><div class="host-reg-template-list">'+hostRegTemplates.map(([key],i)=>'<button type="button" class="host-reg-template" data-a="host-reg-template:'+key+'" aria-pressed="'+(key===d.template)+'"'+(previewMode?' disabled':'')+'><span><b>'+templates[i][0]+'</b><small class="muted">'+templates[i][1]+'</small></span><span class="host-reg-template-dot" aria-hidden="true">'+(key===d.template?'✓':'')+'</span></button>').join('')+'</div>','host-reg-panel host-reg-templates-panel')+
 card('<b class="host-reg-setting-heading">'+t('FORM SETTINGS','Cài đặt form')+'</b>'+setting(oneTeam,t('Always on — duplicate team submissions are blocked.','Luôn bật — đơn trùng của cùng một đội sẽ bị chặn.'),true)+setting(email,t('Instant notification to organizers','Thông báo ngay cho ban tổ chức.'),false,'<p class="small muted">'+t('Not available yet — no email is sent.','Chưa khả dụng — hệ thống chưa gửi email.')+'</p>'),'host-reg-panel host-reg-settings-panel')+
 card(summary,'host-reg-panel host-reg-summary-panel'):'');
 const groupNames=[t('Your Team','Đội của bạn'),t('Team Members','Thành viên'),t('Additional Questions','Câu hỏi thêm')];
 const groupDescs=[
   t('Team-level details, asked once alongside the team name.','Thông tin chung của đội, hỏi một lần cùng tên đội.'),
   t('Asked of every member — only ask what their hustly profile doesn’t already cover.','Hỏi từng thành viên — chỉ hỏi những gì hồ sơ hustly chưa có.'),
   t('The competition questions, answered once for the team as a whole.','Câu hỏi của cuộc thi, cả đội trả lời chung một lần.')
 ];
 const body=d.method==='external'?card('<h3>'+external+'</h3><div class="stack tight"><label class="label" for="host-reg-external">'+t('Registration URL','URL đăng ký')+'</label><input id="host-reg-external" type="url" data-host-reg-field="external" placeholder="https://" value="'+esc(d.external)+'"></div>'):'<div class="host-reg-step-list">'+hostRegGroups.map(([key,step],i)=>{
  const items=d.questions.map((q,idx)=>q.group===key?hostRegControl(idx,q):'').join(''), count=qCount(key);
  const pinned='<section class="card pinned-team-card"><div class="host-reg-team-card-content"><span class="host-reg-cover-tile" aria-hidden="true">1:1</span><div><b>'+t('Team card · cover, team name','Team card · cover, tên đội')+'<span class="host-card-required" aria-hidden="true">*</span>, '+t('slogan','slogan')+'<span class="host-card-required" aria-hidden="true">*</span>'+'</b><p class="small muted">'+t('Shown in the team pool','Hiển thị team trong pool')+'</p></div></div><span class="badge" title="'+t('Default — cannot be removed','Mặc định — không thể xoá')+'">'+t('Default','Mặc định')+'</span></section>';
  return '<section class="stack tight reg-step"><div class="titleline"><div><b class="eyebrow">'+t(step,'Bước '+(i+1))+'</b>'+(key==='extra'?' '+badge(t('Optional','Tuỳ chọn')):'')+'<h3>'+groupNames[i]+'</h3></div>'+badge(t(count+' '+(count===1?'question':'questions'),count+' câu hỏi'))+'</div><p class="muted">'+groupDescs[i]+(key==='members'?' '+btn('host-reg-profile-hint',t('See what hustly already collects','Xem hustly đã thu thập những gì'),'host-reg-profile-hint'):'')+'</p>'+
   (key==='team'?pinned:'')+items+hostRegQuestionPicker(null,null,key)+'</section>';
 }).join('')+'</div>';
 const saveButton='<button type="button" id="host-reg-save" class="btn primary" data-a="host-reg-save" '+(!hostRegChanged(d)||!hostRegValid(d)?'disabled':'')+'>'+t('Save questions','Lưu câu hỏi')+'</button>';
 if(previewMode){
  const banner=card('<div class="titleline"><span class="small muted">'+t('Click through the form as an applicant would. Nothing here is saved or sent.','Bấm qua từng bước như một thí sinh. Không có gì được lưu hay gửi đi.')+'</span>'+btn('preview-close',t('Back to editing','Quay lại chỉnh sửa'))+'</div>','host-preview-banner');
  const preview=d.method==='external'?card('<h2>'+t('External registration','Đăng ký qua link ngoài')+'</h2><p>'+esc(hostRegLink(d.external)||d.external)+'</p>'):registrationSteps(true,{...s.c,questions:d.questions});
  return '<div class="reg-grid host-preview-grid host-reg-parity"><div class="stack host-preview-workspace">'+banner+preview+'</div><aside class="host-reg-side">'+aside+'</aside></div>';
 }
 return '<div class="titleline host-reg-heading"><div><h2>'+t('Registration Method','Phương thức đăng ký')+'</h2><p class="muted">'+t('Pick a template on the right, or add questions to each step below — exactly what applicants will see.','Chọn mẫu bên phải, hoặc thêm câu hỏi vào từng nhóm bên dưới — đúng các bước thí sinh sẽ thấy.')+'</p></div>'+btn('preview-open',t('Preview as applicant','Xem như thí sinh'))+'</div><div class="reg-grid host-reg-workspace host-reg-parity"><div class="host-reg-main">'+body+'<div class="actions">'+saveButton+'</div></div><aside class="host-reg-side">'+aside+'</aside></div>';
}

function hostRegAction(a,v){
 if(!a.startsWith('host-reg-')||s.role!=='organizer'||s.page!=='host'||s.tab!=='registration')return false;
 if(s.previewReg)return true;
 const d=hostRegDraft();
 if(a==='host-reg-method'&&['hustly','external'].includes(v))d.method=v;
 if(a==='host-reg-template'&&hostRegTemplates.some(x=>x[0]===v)&&d.template!==v){
  d.template=v;s.hostRegQuestion=null;
  if(v==='free')d.questions=[];
  else if(v==='individual')d.questions=[{group:'extra',text:'Why are you applying?',type:'Paragraph',required:true,options:''}];
  else d.questions=hostRegBase({...s.c,questions:null}).questions;
 }
 if(a==='host-reg-add'&&hostRegGroups.some(x=>x[0]===v)&&d.questions.length<30){d.questions.push({group:v,text:'',type:'Short answer',required:false,options:''});s.hostRegQuestion=d.questions.length-1;}
 if(a==='host-reg-add-type'||a==='host-reg-type-type'){
  const [key,t]=String(v||'').split('.'), type=decodeURIComponent(t||'');
  if(a==='host-reg-add-type'&&hostRegGroups.some(x=>x[0]===key)&&creatorRegTypeOptions().includes(type)&&d.questions.length<30){
   d.questions.push({group:key,text:'',type,required:false,options:''});s.hostRegQuestion=d.questions.length-1;
  }
  if(a==='host-reg-type-type'&&/^\d+$/.test(key||'')&&d.questions[Number(key)]&&creatorRegTypeOptions(d.questions[Number(key)].type).includes(type)){
   d.questions[Number(key)].type=type;delete d.questions[Number(key)].templateKey;s.hostRegQuestion=Number(key);
  }
 }
 if(a==='host-reg-remove-image'&&/^\d+$/.test(String(v))&&d.questions[Number(v)]){delete d.questions[Number(v)].image;delete d.questions[Number(v)].templateKey;}

 if((a==='host-reg-duplicate'||a==='host-reg-add-below')&&d.questions[Number(v)]&&d.questions.length<30){const i=Number(v),q=d.questions[i];d.questions.splice(i+1,0,a==='host-reg-duplicate'?{...q}:{group:q.group,text:'',type:'Short answer',required:false,options:''});s.hostRegQuestion=i+1;}
 if(a==='host-reg-edit'&&d.questions[Number(v)])s.hostRegQuestion=s.hostRegQuestion===Number(v)?null:Number(v);
 if(a==='host-reg-remove'&&d.questions[Number(v)]){d.questions.splice(Number(v),1);s.hostRegQuestion=null;}
 if(a==='host-reg-profile-hint'){dialog='host-reg-profile-hint';}
 if(a==='host-reg-save'){
  if(!hostRegValid(d)||!hostRegChanged(d))return true;
  const questions=d.questions.map(q=>({...q,text:q.text.trim(),options:q.options.trim(),...(q.helper?{helper:q.helper.trim()}:{})}));
  Object.assign(s.c,{method:d.method,external:d.method==='external'?hostRegLink(d.external):'',questions,regTemplate:d.template,question:questions.find(x=>x.group==='team')?.text||''});
  hostRegWorking=null;toast('Questions saved.');
 }
 render();return true;
}
const hostValidResultTime=v=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'+07:00'))&&new Date(Date.parse(v+'Z')).toISOString().slice(0,16)===v;
const hostCanPublish=()=>!multiPhases()&&s.role==='organizer'&&s.page==='host'&&s.tab==='teams'&&s.hostRound==='build'&&s.team.registered&&s.team.advanced&&Boolean(s.team.submitted)&&s.team.awardPicked&&!s.team.awarded&&hostValidResultTime(s.c.resultsAt||'');
function hostResultTimeInput(e){if(e.target?.id==='resultsAt'){const b=$('#host-save-results-time');if(b)b.disabled=!hostValidResultTime(e.target.value)||e.target.value===s.c.resultsAt||s.team.awarded;}}
const hostRoundEditing=()=>hostRoundWorkspace()&&!!hostWorkflowRound()&&!s.team.awarded;
const hostRoundRead=()=>({roundInstructions:input('roundInstructions'),roundGuideURL:input('roundGuideURL'),roundRuleItems:input('roundRuleItems')});
const hostRoundSetupDirty=v=>Object.entries(v).some(([key,value])=>value!==(hostWorkflowCfg(hostWorkflowRound())[key]||''));
const hostRoundSetupValid=v=>v.roundInstructions.length<=2000&&v.roundRuleItems.length<=2000&&(!v.roundGuideURL||/^https:\/\//i.test(v.roundGuideURL)&&Boolean(hostRegLink(v.roundGuideURL)));
function hostRoundSetupInput(e){
 if(!['roundInstructions','roundGuideURL','roundRuleItems'].includes(e.target?.id)||!hostRoundEditing())return;
 const values=hostRoundRead(),dirty=hostRoundSetupDirty(values);
 const save=$('#host-round-save'),cancel=$('#host-round-discard'),count=$('#host-round-count');
 if(save)save.disabled=!dirty||!hostRoundSetupValid(values);
 if(cancel)cancel.disabled=!dirty;
 if(count)count.textContent=($('#roundInstructions')?.value.length||0)+'/2000';
}
function hostRoundSetup(){
 const p=hostWorkflowRound()||hostWorkflowRound('build'), c=hostWorkflowCfg(p), title=p.name;
 return '<form class="stack host-round-setup-form" id="round-setup-form"><div class="titleline"><h3>Rules &amp; submissions setup</h3>'+btn('round-workflow-setup','Collapse','host-workflow-setup')+'</div><div class="titleline"><b>3 · Rules · '+esc(title)+'</b><small class="muted" id="host-round-count">'+String(c.roundInstructions||'').length+'/2000</small></div><fieldset class="host-round-applies"><legend>Applies to</legend><label><input type="radio" name="host-round-applies" checked> All teams</label></fieldset>'+
 '<label class="stack tight"><span class="label">Submission guide</span><textarea id="roundInstructions" maxlength="2000" placeholder="E.g. Each team submits one entry before the deadline. Late entries are not scored. Criteria: idea 40%, feasibility 30%, presentation 30%...">'+esc(c.roundInstructions)+'</textarea></label>'+
 '<label class="stack tight"><span class="label">Guide file</span><input type="url" id="roundGuideURL" value="'+esc(c.roundGuideURL)+'" placeholder="Rules file link (https, optional)"></label>'+
 '<label class="stack tight"><span class="label">Rule items shown on the competition page — one per line</span><textarea id="roundRuleItems" maxlength="2000">'+esc(c.roundRuleItems)+'</textarea></label><p class="small muted">Participants see the saved version.</p><div class="row"><button type="button" id="host-round-discard" class="btn" data-a="round-setup-discard" disabled>Discard changes</button><button id="host-round-save" type="submit" class="btn primary" disabled>Save setup</button></div></form>';
}
function hostRoundRuleDetails(c,enabled=true){
 if(!enabled)return '';
 const href=/^https:\/\//i.test(c.roundGuideURL||'')?hostRegLink(c.roundGuideURL):'';
 const items=String(c.roundRuleItems||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 return '<div class="stack tight"><p class="muted host-round-guide" data-no-i18n>'+esc(c.roundInstructions||'')+'</p>'+
  (href?'<a href="'+esc(href)+'" rel="noopener noreferrer" target="_blank">Guide file</a>':'')+
  (items.length?'<ul>'+items.map(t=>'<li data-no-i18n>'+esc(t)+'</li>').join('')+'</ul>':'')+'</div>';
}

const adminTabs=[['overview','Overview','▥'],['teams','Participants & teams','♧'],['info','Competition info','⚙'],['registration','Registration method','▤'],['survey','Feedback','▤'],['certificate','Certificate','♙'],['notices','Announcements','⚐']];
/* Per-competition browser-only setup for event feedback and certificates. */
const fbTypes=['Scale 1–5','Multiple choice','Checkboxes','Short answer','Long answer'];
const fbChoice=type=>type==='Multiple choice'||type==='Checkboxes';
const fbHere=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='survey';
const certHere=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='certificate';
const fbDefault=()=>({active:true,channel:'both',when:'end',questions:[
 {text:'How would you rate the competition?',type:'Scale 1–5',options:''},
 {text:'Which part was most useful to you?',type:'Multiple choice',options:'Training, Mentoring, Bootcamp, Final'},
 {text:'What could the organizers improve?',type:'Short answer',options:''}
]});
const certDefault=()=>({channel:'both',when:'now',at:'',templates:[
 {id:'award',name:'Chứng nhận Giải thưởng'},{id:'final',name:'Chứng nhận Chung kết'},{id:'all',name:'Chứng nhận Tham gia'}
],groups:[{kind:'award',template:'award'},{kind:'final',template:'final'},{kind:'all',template:'all'}]});
const setupOption=(a,b,on)=>'<option value="'+esc(a)+'"'+(on?' selected':'')+'>'+esc(b)+'</option>';
const setupChoices=(base,picks,current)=>'<div class="row">'+picks.map(([k,n])=>btn(base+':'+k,n,current===k?'primary':'').replace(' data-a=', ' aria-pressed="'+(current===k)+'" data-a=')).join('')+'</div>';
const fbOptions=q=>[...new Set(String(q.options||'').split(',').map(x=>x.trim()).filter(Boolean))];
const fbParticipantHere=()=>s.role==='participant'&&s.page==='event'&&s.tab==='results';
function fbInvitationReady(){
 const d=s.c.feedbackSetup;
 return Boolean(s.team.registered&&d?.active&&d.plan&&(d.plan.when==='now'||s.c.resultsPublishedAt));
}
function fbParticipantView(){
 const d=s.c.feedbackSetup;
 if(!fbInvitationReady())return '';
 if(s.c.feedbackSubmitted)return '<p class="muted">Feedback submitted.</p>';
 return '<form id="fb-response" class="stack"><h3>Competition feedback</h3>'+d.questions.map((q,i)=>{
  const title='<span data-no-i18n>'+esc(q.text)+'</span>', id='fb-answer-'+i;
  if(q.type==='Scale 1–5'||fbChoice(q.type)){
   const list=q.type==='Scale 1–5'?['1','2','3','4','5']:fbOptions(q);
   const kind=q.type==='Checkboxes'?'checkbox':'radio';
   return '<fieldset class="stack tight"><legend>'+title+'</legend><div class="row">'+list.map((opt,j)=>'<label><input type="'+kind+'" name="'+id+'" id="'+id+'-'+j+'" value="'+esc(opt)+'"> <span data-no-i18n>'+esc(opt)+'</span></label>').join('')+'</div></fieldset>';
  }
  return '<div class="stack tight"><label class="label" for="'+id+'">'+title+'</label>'+(q.type==='Long answer'?'<textarea id="'+id+'" name="'+id+'" maxlength="900"></textarea>':'<input id="'+id+'" name="'+id+'" maxlength="900">')+'</div>';
 }).join('')+'<div class="actions"><button class="btn primary">Submit feedback</button></div></form>';
}
function fbParticipantSubmit(form){
 if(!fbParticipantHere()||!fbInvitationReady()||s.c.feedbackSubmitted)return;
 const questions=s.c.feedbackSetup.questions;
 const data=new FormData(form);
 const answers=questions.flatMap((q,i)=>{
  const id='fb-answer-'+i;
  const choices=q.type==='Scale 1–5'?['1','2','3','4','5']:fbOptions(q);
  const input=q.type==='Scale 1–5'||fbChoice(q.type)?data.getAll(id).filter(x=>choices.includes(x)).join(', '):String(data.get(id)||'').trim().slice(0,900);
  return input?[{question:q.text,answer:input}]:[];
 });
 if(!answers.length)return toast('Enter at least one response.');
 s.c.feedbackSubmitted=true;
 (s.c.feedbackAnswers??=[]).push(...answers);
 toast('Feedback submitted.');render();
}
/* host-ops-parity-v5: organizer-only presentation; save and delivery handlers stay intact. */
function hostFeedbackDefault(){
 const d=fbDefault();
 if(hostRegVI()){
  ['Bạn đánh giá cuộc thi bao nhiêu điểm?','Phần nào hữu ích nhất với bạn?','BTC có thể cải thiện điều gì?'].forEach((text,i)=>{if(d.questions[i])d.questions[i].text=text;});
  if(d.questions[1])d.questions[1].options='Training, Mentoring, Bootcamp, Chung kết';
 }
 return d;
}
function setupFeedbackView(){
 const d=s.c.feedbackSetup||hostFeedbackDefault(), tr=hostRegT;
 const title=tr('Competition feedback','Feedback cuộc thi'), active=tr('Collecting feedback','Đang thu feedback'), inactive=tr('Not collecting feedback','Không thu feedback');
 const choiceLabels={'Scale 1–5':'Thang điểm 1–5','Multiple choice':'Trắc nghiệm','Checkboxes':'Chọn nhiều','Short answer':'Trả lời ngắn','Long answer':'Trả lời dài'};
 const qLabel=tr('Enter a question…','Nhập câu hỏi…'),optionsLabel=tr('Options, separated by commas','Các lựa chọn, cách nhau bằng dấu phẩy');
 const questions=d.questions.map((q,i)=>card('<div class="row setup-qrow"><b>'+(i+1)+'</b><input data-fb-field="'+i+'.text" aria-label="'+qLabel+'" placeholder="'+qLabel+'" maxlength="255" value="'+esc(q.text)+'"><select aria-label="'+tr('Question type','Loại câu hỏi')+'" data-fb-field="'+i+'.type">'+fbTypes.map(t=>setupOption(t,tr(t,choiceLabels[t]||t),q.type===t)).join('')+'</select>'+btn('fb-remove:'+i,'×').replace(' data-a=',' aria-label="'+tr('Remove question','Xoá câu hỏi')+'" data-a=')+'</div><div class="host-feedback-detail">'+
  (q.type==='Scale 1–5'?'<div class="row">'+[1,2,3,4,5].map(n=>badge(String(n))).join('')+'</div>':fbChoice(q.type)?'<input aria-label="'+optionsLabel+'" data-fb-field="'+i+'.options" placeholder="'+optionsLabel+'" maxlength="600" value="'+esc(q.options)+'">':'<p class="muted small">'+tr('Participants type their answer','Thí sinh nhập câu trả lời')+'</p>')+'</div>','stack tight setup-question-card')).join('');
 const responses=[...(s.c.feedbackAnswers||[]).map(x=>'<p class="source"><b>'+esc(x.question)+'</b><br>'+esc(x.answer)+'</p>'),...(s.feedback||[]).map(x=>'<p class="source">'+esc(x)+'</p>')].join('');
 const channels=[['hustly',tr('Via hustly','Gửi qua Hustly')],['both',tr('Via hustly + Email','Gửi qua Hustly + Email')]];
 const n=d.questions.length, people=s.team.registered?s.team.size:0;
 return '<section class="host-ops setup-admin host-ops-feedback" data-no-i18n><div class="host-ops-head"><div><h2>'+title+'</h2><p>'+tr('Send a short form so participants can rate the competition. Only organizers see the results.','Gửi một form ngắn để thí sinh đánh giá cuộc thi. Kết quả chỉ BTC xem được.')+'</p></div><button type="button" class="host-feedback-switch" data-a="fb-toggle" role="switch" aria-label="'+title+'" aria-checked="'+d.active+'"><span class="host-feedback-switch-track" aria-hidden="true"><i></i></span><span>'+(d.active?active:inactive)+'</span></button></div>'+
  card('<div class="titleline"><h3>'+tr('Questions','Câu hỏi')+'</h3><span class="host-ops-caption">'+tr(n+(n===1?' question':' questions')+' · about 2 min',n+' câu · khoảng 2 phút')+'</span></div>'+questions+btn('fb-add',tr('+ Add question','+ Thêm câu hỏi'),'host-ops-text'),'stack host-feedback-questions')+
  card('<div class="host-feedback-delivery-row"><div><b>'+tr('Send via','Gửi qua')+'</b><p class="muted small">'+tr('hustly notification + email — response rates are usually higher','Thông báo Hustly + email — tỉ lệ phản hồi thường cao hơn')+'</p></div>'+setupChoices('fb-channel',channels,d.channel)+'</div>'+
  '<div class="host-feedback-delivery-row"><div><b>'+tr('When to send','Thời điểm gửi')+'</b><p class="muted small">'+tr('Sent automatically after the final results are announced','Tự gửi sau khi công bố kết quả chung kết')+'</p></div>'+setupChoices('fb-when',[['end',tr('When the competition ends','Khi cuộc thi kết thúc')],['now',tr('Send now','Gửi ngay')]],d.when)+'</div>'+
  '<div class="titleline"><span class="muted">'+tr('Send to '+people+' participants','Gửi tới '+people+' thí sinh')+'</span>'+btn('fb-plan',d.when==='end'?tr('Schedule send','Lên lịch gửi'):tr('Send now','Gửi ngay'),'primary',!d.active)+'</div>'+
  (d.plan?'<p class="small muted">'+tr('Feedback delivery recorded in this browser. No email was sent.','Đã lưu lịch gửi góp ý trong trình duyệt này. Không gửi email.')+'</p>':''),'stack host-feedback-delivery')+
  (responses?card('<h3>'+tr('Responses','Phản hồi')+'</h3>'+responses,'stack host-feedback-responses'):'')+'</section>';
}
function setupFeedbackChange(e){
 const key=e.target?.dataset?.fbField;
 if(!key||!fbHere())return;
 const [idx,k]=key.split('.');
 const d=s.c.feedbackSetup??=hostFeedbackDefault(), q=d.questions[+idx];
 if(!q||!['text','type','options'].includes(k))return;
 if(k==='type'){if(!fbTypes.includes(e.target.value))return;q.type=e.target.value;render();}
 else{q[k]=String(e.target.value).slice(0,k==='text'?255:600);save();}
}
function setupFeedbackAction(a,v){
 if(!fbHere())return;
 const d=s.c.feedbackSetup??=hostFeedbackDefault();
 if(a==='fb-toggle')d.active=!d.active;
 else if(a==='fb-add'&&d.questions.length<20)d.questions.push({text:'',type:'Short answer',options:''});
 else if(a==='fb-remove'&&/^\d+$/.test(v)&&d.questions[+v])d.questions.splice(+v,1);
 else if(a==='fb-channel'&&['hustly','both'].includes(v))d.channel=v;
 else if(a==='fb-when'&&['end','now'].includes(v))d.when=v;
 else if(a==='fb-plan'){
  if(!d.active||!d.questions.length||d.questions.some(q=>!q.text.trim()||fbChoice(q.type)&&fbOptions(q).length<2))return toast('Add valid questions before scheduling.');
  if(d.when==='now'&&!s.team.registered)return toast('No registered participants.');
  d.plan={when:d.when,at:d.when==='now'?new Date().toISOString():null,channel:d.channel};
  toast('Saved here only. No email was sent.');
 }else return;
 render();
}
function certGroups(){
 const final=phaseFinal(s.c), round=final?.n||2, name=final?.name||authoredRoundName(s.c);
 return [['all','All participants'],['final','Reached '+name+' (R'+round+')'],['award','Won any award']];
}
function certFirstGroup(d,t=s.team){
 return d.groups.find(g=>d.templates.some(x=>x.id===g.template&&x.file)&&(g.kind==='award'?t.awarded:g.kind==='final'?(multiPhases()?phaseEntered(phaseFinal(),t):t.advanced):t.registered));
}
function certReady(d){return Boolean(s.c.resultsPublishedAt&&certFirstGroup(d));}
function setupCertificateView(){
 const d=s.c.certSetup||certDefault(), group=certFirstGroup(d),tr=hostRegT;
 const hasFinal=!!(multiPhases()?phaseEntered(phaseFinal(),s.team):s.team.advanced);
 const people=s.team.registered?Number(s.team.size)||0:0,total=+(!!people);
 // Progress coverage describes mapping; actual sending still requires an uploaded file and published results.
 const configured=g=>d.templates.some(t=>t.id===g.template);
 const qualifies=g=>!!people&&(g.kind==='award'?!!s.team.awarded:g.kind==='final'?hasFinal:true);
 const mapped=d.groups.find(g=>configured(g)&&qualifies(g));
 const templates=d.templates.map((t,i)=>card('<label class="btn setup-upload">'+tr('+ Upload template (PNG/PDF)','+ Tải mẫu (PNG/PDF)')+'<input type="file" data-cert-field="'+i+'.file" aria-label="'+tr('Upload template (PNG/PDF)','Tải mẫu (PNG/PDF)')+'" accept="image/png,application/pdf,.png,.pdf"></label><input aria-label="'+tr('Template name','Tên mẫu')+'" data-cert-field="'+i+'.name" placeholder="'+tr('Untitled','Chưa đặt tên')+'" maxlength="100" value="'+esc(t.name)+'"><div class="titleline">'+(t.file?'<span class="small" data-no-i18n>'+esc(t.file.name)+'</span>':badge(tr('Unused','Chưa dùng')))+btn('cert-remove:'+i,tr('Delete','Xoá'),'host-ops-text host-cert-delete')+'</div>','stack tight')).join('');
 const groupLabels=certGroups().map(([kind,label])=>[kind,kind==='all'?tr(label,'Tất cả thí sinh'):kind==='award'?tr(label,'Có giải bất kỳ'):tr(label,label.replace(/^Reached /,'Đã vào ').replace(/\(R(\d+)\)$/,'(V$1)'))]);
 const groups=d.groups.map((g,i)=>{
  const n=g===mapped?total:0, count=g===mapped?people:0;
  return '<div class="host-cert-group"><div class="host-cert-reorder">'+btn('cert-up:'+i,'↑','host-ops-text',i===0).replace(' data-a=',' aria-label="'+tr('Move up','Lên trên')+'" data-a=')+btn('cert-down:'+i,'↓','host-ops-text',i===d.groups.length-1).replace(' data-a=',' aria-label="'+tr('Move down','Xuống dưới')+'" data-a=')+'</div><select aria-label="'+tr('Group','Nhóm')+'" data-cert-field="'+i+'.kind">'+groupLabels.map(([k,label])=>setupOption(k,label,g.kind===k)).join('')+'</select><span aria-hidden="true" class="host-cert-map-arrow">→</span><select aria-label="'+tr('Certificate template','Mẫu chứng nhận')+'" data-cert-field="'+i+'.template">'+setupOption('',tr('Select template','Chọn mẫu'),!configured(g))+d.templates.map(x=>setupOption(x.id,x.name||tr('Untitled','Chưa đặt tên'),g.template===x.id)).join('')+'</select><span class="host-ops-caption">'+tr(n+' teams · '+count+' participants',n+' đội · '+count+' thí sinh')+'</span>'+btn('cert-group-remove:'+i,'×','host-ops-text').replace(' data-a=',' aria-label="'+tr('Remove group','Xoá nhóm')+'" data-a=')+'</div>';
 }).join('');
 const steps=[
  [tr('Upload the templates','Tải mẫu chứng nhận'),tr('Click an empty box in section 1 to upload a design. Names, awards and more are filled automatically.','Bấm vào ô trống ở mục 1 để tải file thiết kế. Tên, giải... sẽ được điền tự động.'),d.templates.length>0&&d.templates.every(t=>t.file),tr('A template has no file yet','Còn mẫu chưa tải file')],
  [tr('Check who gets which template','Kiểm tra ai nhận mẫu nào'),tr('Participants are grouped by result. Choose a template for each group in section 2.','Thí sinh đã được chia nhóm sẵn theo kết quả. Bạn chỉ cần chọn mẫu cho từng nhóm ở mục 2.'),d.groups.length>0&&d.groups.every(configured),tr('Choose templates for the groups','Chưa chọn mẫu cho tất cả các nhóm')],
  [tr('Choose how to send','Chọn cách gửi'),tr('Send via Hustly (add Email if you like), now or later, then click Send at the bottom.','Gửi qua Hustly (thêm Email nếu muốn), gửi ngay hoặc hẹn giờ, rồi bấm Gửi ở cuối trang.'),!!d.plan,tr('Not sent','Chưa gửi')]
 ];
 const done=tr('Done','Xong'), yes=tr('Delivery recorded for testing','Đã lưu thử lịch gửi');
 return '<section class="host-ops setup-admin host-ops-certificate" data-no-i18n><div class="host-ops-head"><div><h2>'+tr('Prizes & certificates','Giải thưởng & chứng nhận')+'</h2><p>'+tr('Send certificates to participants after the competition — each person gets one, based on their result.','Gửi chứng nhận cho thí sinh sau cuộc thi — mỗi người nhận 1 bản theo thành tích.')+'</p></div></div>'+
  (d.guideHidden?'':card('<div class="titleline setup-guide-title"><h3>'+tr('Send certificates in 3 steps','Gửi chứng nhận trong 3 bước')+'</h3>'+btn('cert-guide-dismiss',tr('Got it, hide this','Đã hiểu, ẩn đi'),'host-ops-text')+'</div><ol class="setup-cert-steps">'+steps.map(([n,copy,ok,status],i)=>'<li><span class="host-cert-number'+(ok?' done':'')+'" aria-hidden="true">'+(ok?'✓':String(i+1))+'</span><b>'+n+'</b><p>'+copy+'</p><span class="host-cert-step-state'+(ok?' done':'')+'">'+(ok?(i===2?yes:done):status)+'</span></li>').join('')+'</ol>','stack setup-guide'))+
  (!s.c.resultsPublishedAt?card('<span aria-hidden="true">ⓘ</span><p>'+tr("The competition hasn't ended — you can prepare now; groups update from the final ranking.",'Cuộc thi chưa kết thúc — bạn có thể chuẩn bị trước, kết quả nhóm sẽ cập nhật theo bảng xếp hạng cuối.')+'</p>','setup-awards-banner host-cert-prep'):'')+
  (!s.c.resultsPublishedAt&&!hasFinal?card('<span aria-hidden="true">ⓘ</span><p>'+tr('No team in the final yet — finish advancing teams in earlier rounds, then give awards in the final.','Chưa có đội vào chung kết — hoàn tất chọn đội đi tiếp ở các vòng trước, sau đó trao giải ở vòng chung kết.')+'</p>'+btn('cert-awards',tr('Go to awards','Đi tới trao giải')+' →','host-ops-text'),'setup-awards-banner host-cert-no-final'):'')+
  card('<div class="titleline"><h3>'+tr('1 · Certificate templates','1 · Mẫu chứng nhận')+'</h3>'+btn('cert-add',tr('+ Add template','+ Thêm mẫu'),'host-ops-text')+'</div><div class="setup-certificate-templates">'+templates+'</div>','stack host-cert-templates')+
  card('<div class="titleline host-cert-map-head"><div><h3>'+tr('2 · Who gets which template','2 · Ai nhận mẫu nào')+'</h3><p class="muted">'+tr('Each participant gets 1 certificate from the first matching group, top down.','Mỗi thí sinh nhận 1 chứng nhận theo nhóm khớp đầu tiên từ trên xuống.')+'</p></div>'+btn('cert-group-add',tr('+ Add group','+ Thêm nhóm'),'host-ops-text')+'</div>'+groups+
  '<div class="titleline host-cert-map-foot"><span class="host-ops-caption">'+(mapped||!total?tr('All '+total+' teams get a certificate','Tất cả '+total+' đội đều có chứng nhận'):tr('1 team has no certificate','1 đội chưa có chứng nhận'))+'</span>'+btn('cert-review',tr('See what each team gets','Xem từng đội nhận gì'),'host-ops-text')+'</div>','stack host-cert-mapping')+
  card('<div class="host-cert-delivery-row"><b>'+tr('Send via','Gửi qua')+'</b>'+setupChoices('cert-channel',[['hustly',tr('Via Hustly','Gửi qua Hustly')],['both',tr('Via Hustly + Email','Gửi qua Hustly + Email')]],d.channel)+'</div><div class="host-cert-delivery-row"><b>'+tr('When','Thời điểm')+'</b>'+setupChoices('cert-when',[['now',tr('Send now','Gửi ngay')],['schedule',tr('Schedule','Hẹn giờ')]],d.when)+'</div>'+
  (d.when==='schedule'?'<input type="datetime-local" aria-label="'+tr('Schedule','Hẹn giờ')+'" data-cert-field="schedule" value="'+esc(d.at)+'">':'')+'<div class="titleline"><span class="muted">'+(!s.c.resultsPublishedAt?tr('Publish the final round’s results to send now','Cần công bố kết quả vòng cuối để gửi ngay'):group?tr('1 eligible team','1 đội đủ điều kiện'):tr('No eligible teams with an uploaded template','Không có đội đủ điều kiện với mẫu đã tải'))+'</span>'+btn('cert-send',tr('Send certificates','Gửi chứng nhận'),'primary',!certReady(d))+'</div>'+
  (d.plan?'<p class="small muted">'+tr('Delivery recorded in this browser. No email or certificate was sent.','Đã lưu lịch gửi trong trình duyệt này. Không gửi email hay chứng nhận.')+'</p>':''),'stack host-ops-foot')+'</section>';
}
function setupCertificateChange(e){
 const el=e.target,key=el?.dataset?.certField;if(!key||!certHere())return;
 const d=s.c.certSetup??=certDefault();
 if(key==='schedule'){d.at=String(el.value).slice(0,16);save();return;}
 const [idx,k]=key.split('.');
 if(k==='name'&&d.templates[+idx]){d.templates[+idx].name=String(el.value).slice(0,100);save();return;}
 if(k==='file'&&d.templates[+idx]){
  const f=el.files?.[0];if(!f)return;
  if(!((f.type==='image/png'&&/\.png$/i.test(f.name))||(f.type==='application/pdf'&&/\.pdf$/i.test(f.name)))||f.size<1||f.size>10*1024*1024)return toast('Choose a PNG or PDF up to 10 MB.');
  d.templates[+idx].file={name:String(f.name).slice(0,160),size:Number(f.size),type:f.type};render();
 }else if(k==='kind'&&d.groups[+idx]&&['all','final','award'].includes(el.value)){d.groups[+idx].kind=el.value;render();}
 else if(k==='template'&&d.groups[+idx]&&(el.value===''||d.templates.some(x=>x.id===el.value))){d.groups[+idx].template=el.value;render();}
}
function setupCertificateAction(a,v){
 if(!certHere())return;
 const d=s.c.certSetup??=certDefault(),i=/^\d+$/.test(v||'')?Number(v):-1;
 if(a==='cert-guide-dismiss')d.guideHidden=true;
 else if(a==='cert-add'&&d.templates.length<12)d.templates.push({id:'tpl-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),name:''});
 else if(a==='cert-remove'&&d.templates[i]){const id=d.templates[i].id;d.templates.splice(i,1);d.groups.forEach(g=>{if(g.template===id)g.template='';});}
 else if(a==='cert-group-add'&&d.groups.length<12)d.groups.push({kind:'all',template:d.templates[0]?.id||''});
 else if(a==='cert-group-remove'&&d.groups[i])d.groups.splice(i,1);
 else if((a==='cert-up'||a==='cert-down')&&d.groups[i]){const j=i+(a==='cert-up'?-1:1);if(d.groups[j])[d.groups[i],d.groups[j]]=[d.groups[j],d.groups[i]];}
 else if(a==='cert-channel'&&['hustly','both'].includes(v))d.channel=v;
 else if(a==='cert-when'&&['now','schedule'].includes(v))d.when=v;
 else if(a==='cert-awards'){s.hostRound=phaseFinal(s.c)?.key||'build';s.statusFilter='all';s.teamSearch='';go('host','teams');hostRoundWorkflowReset();hostWorkflowAwards=s.hostRound;}
 else if(a==='cert-review'){dialog='cert-team-map';}
 else if(a==='cert-send'){
  if(!certReady(d))return;
  const at=d.when==='schedule'?announcementSchedule(d.at):Date.now();
  if(!at||d.when==='schedule'&&at<=Date.now())return toast('Choose a future send time.');
  d.plan={at:new Date(at).toISOString(),when:d.when,channel:d.channel,template:certFirstGroup(d).template};
  toast('Saved here only. No email or certificate was sent.');
 }else return;
 render();
}

/* Multiple authored rounds share controls, not settings or receipts. */
function authoredPhases(c=s.c){
 const rows=(Array.isArray(c.rounds)?c.rounds:[]).flatMap((row,i)=>row&&(row.name||row.desc||row['cRoundStart'+i]||row['cRoundEnd'+i])?[{row,i}]:[]);
 return rows.map(({row,i},j)=>({key:j===0?'build':'round-'+(j+2),n:j+2,name:row.name||'Round '+(j+2),desc:row.desc||'',start:row['cRoundStart'+i]||'',startTime:row['cRoundStart'+i+'Time']||'00:00',end:row['cRoundEnd'+i]||'',endTime:row['cRoundEnd'+i+'Time']||'23:59'}));
}
const multiPhases=(c=s.c)=>authoredPhases(c).length>1;
const phaseByKey=(key,c=s.c)=>authoredPhases(c).find(p=>p.key===key);
const phaseFinal=(c=s.c)=>authoredPhases(c).at(-1);
const phasePrevious=(p,c=s.c)=>authoredPhases(c)[p.n-3];
const phaseNext=(p,c=s.c)=>authoredPhases(c)[p.n-1];
const phaseOrganizer=()=>multiPhases()&&s.page==='host'&&s.tab==='teams'&&s.role==='organizer';
const phaseParticipant=()=>multiPhases()&&s.page==='event'&&s.tab==='rounds'&&s.role==='participant';
const phaseEntered=(p,t=s.team)=>Boolean(p&&(p.key==='build'?t.advanced:t.phases?.[p.key]?.advanced));
const phaseReceipt=(p,t=s.team)=>p?.key==='build'?t.submitted:t.phases?.[p?.key]?.submitted;
const phaseConfig=(p,c=s.c)=>p.key==='build'?{open:!!c.roundOpen,roundInstructions:c.roundInstructions||'',roundGuideURL:c.roundGuideURL||'',roundRuleItems:c.roundRuleItems||''}:c.phaseSettings?.[p.key]||{open:false,roundInstructions:'',roundGuideURL:'',roundRuleItems:''};
function phaseSave(p,values){
 const d={...phaseConfig(p),...values};
 if(p.key==='build')Object.assign(s.c,{roundOpen:d.open,roundInstructions:d.roundInstructions,roundGuideURL:d.roundGuideURL,roundRuleItems:d.roundRuleItems});
 else (s.c.phaseSettings??={})[p.key]=d;
}
function phaseSlot(p){return ((s.team.phases??={})[p.key]??={advanced:false});}
const phaseStart=p=>p.start?announcementSchedule(p.start+'T'+p.startTime):null;
const phaseEnd=p=>p.end?announcementSchedule(p.end+'T'+p.endTime):null;
function phaseTimeStatus(p,now=Date.now()){
 const start=phaseStart(p),end=phaseEnd(p);
 return start&&now<start?'Not open yet':end&&now>end+59000?'Closed':phaseConfig(p).open?'In progress':'Submissions closed';
}
const phaseCanSubmit=p=>!!p&&phaseParticipant()&&s.partRound!=='reg'&&s.c.published&&s.team.registered&&phaseEntered(p)&&!phaseReceipt(p)&&!s.team.awarded&&phaseTimeStatus(p)==='In progress';
const phaseCanAdvance=p=>!!p&&phaseOrganizer()&&s.team.registered&&!s.team.awarded&&!phaseEntered(p)&&(p.key==='build'||phaseEntered(phasePrevious(p))&&Boolean(phaseReceipt(phasePrevious(p))));
const phaseCanAward=p=>!!p&&phaseOrganizer()&&phaseFinal()?.key===p.key&&s.hostRound===p.key&&s.team.registered&&phaseEntered(p)&&!!phaseReceipt(p)&&!s.team.awarded;
const phaseCanPublish=p=>phaseCanAward(p)&&!!s.team.awardPicked&&hostValidResultTime(s.c.resultsAt||'');
const participantPhase=()=>phaseByKey(s.partRound)||authoredPhases().filter(p=>phaseEntered(p)).at(-1)||authoredPhases()[0];
const phaseSchedule=p=>[p.start?createDateLabel(p.start)+' '+p.startTime:'',p.end?createDateLabel(p.end)+' '+p.endTime:''].filter(Boolean).join(' → ')||'—';
function phasePills(phase,role){
 const items=authoredPhases();
 return '<div class="row round-pills phase-nav" aria-label="Competition rounds">'+(role==='host'?btn('hround:all','All',s.hostRound==='all'?'primary':'')+btn('hround:reg','1 · Registration',s.hostRound==='reg'?'primary':''):btn('part-round:reg','1 · Registration',s.partRound==='reg'?'primary':''))+
 items.map(p=>btn(role==='host'?'hround:'+p.key:'part-round:'+p.key,p.n+' · '+esc(p.name),phase?.key===p.key?'primary':'')).join('')+'</div>';
}
function phaseRulesView(p){
 const config=phaseConfig(p);
 return hostRoundRuleDetails(config,true)||'<p class="muted">No rules yet.</p>';
}
function phaseParticipantView(){
 if(s.partRound==='reg')return card('<h2>Lịch các vòng</h2>'+phasePills(null,'participant')+'<h3>Registration</h3><p>'+ (s.team.registered?'Đội đã chốt đăng ký.':'Đội chưa chốt đăng ký.')+'</p>','stack');
 const p=participantPhase(), receipt=phaseReceipt(p), entered=phaseEntered(p);
 const proof=receipt?'<div class="submission-receipt">'+note('Đã nhận '+esc(receipt.file),'good')+btn('phase-view-sub:'+p.key,'View submission')+'</div>':phaseCanSubmit(p)?btn('phase-submit-open:'+p.key,'Nộp bài','primary'):note(entered?'Chưa thể nộp bài.':'Đội chưa được chọn vào vòng','warn');
 return card('<h2>Lịch các vòng</h2>'+phasePills(p,'participant')+
 '<div class="timeline phase-current"><section><h3 data-no-i18n>'+p.n+' · '+esc(p.name)+'</h3><p><span>'+phaseTimeStatus(p)+'</span> · '+esc(phaseSchedule(p))+'</p>'+badge(entered?'Đội đã vào vòng':'Đội chưa được chọn vào vòng',entered?'good':'warn')+'</section></div>'+
 proof+(receipt?.review?'<p>'+esc(receipt.review)+'</p>':''),'stack')+card('<h2>Round rules</h2>'+phaseRulesView(p),'participant-round-rules-card');
}

/* Shared workflow on every organizer round, separate from the roster. */
let hostWorkflowEditor='',hostWorkflowAwards='',hostWorkflowPick={round:'',mode:'team',selected:false};
const hostRoundWorkspace=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='teams';
function hostWorkflowRound(key=s.hostRound,c=s.c){
 if(key==='reg'){
  const d=c.details||{};
  return {key,n:1,name:'Registration',desc:'Registration round: everyone who joins the competition takes part in this round.',start:d.createAppStart||'',startTime:d.createAppStartTime||'23:59',end:d.createAppEnd||'',endTime:d.createAppEndTime||'23:59'};
 }
 return phaseByKey(key,c)||(key==='build'?{key,n:2,name:authoredRoundName(c),desc:'',start:'',startTime:'00:00',end:'',endTime:'23:59'}:null);
}
const hostWorkflowNext=p=>p?.key==='reg'?hostWorkflowRound('build'):p&&phaseNext(p);
const hostWorkflowCfg=(p,c=s.c)=>p.key==='reg'?c.roundWorkflow?.reg||{}:phaseConfig(p,c);
const hostWorkflowMeta=(key,c=s.c)=>c.roundWorkflow?.[key]||{};
const hostWorkflowPatch=(key,next,c=s.c)=>{(c.roundWorkflow??={})[key]={...hostWorkflowMeta(key,c),...next};};
const hostWorkflowSetRules=(p,values)=>p.key==='reg'?hostWorkflowPatch('reg',values):phaseSave(p,values);
function hostWorkflowStatus(p,now=Date.now()){
 const start=phaseStart(p),end=phaseEnd(p);
 return start&&now<start?'Upcoming':end&&now>=end+60000?'Completed':'In progress';
}
const hostRoundPickActive=(q=s.hostRound)=>hostRoundWorkspace()&&q===s.hostRound&&hostWorkflowPick.round===q&&!!hostWorkflowNext(hostWorkflowRound(q));
const hostRoundPickMode=()=>hostWorkflowPick.mode;
const hostRoundPickNextName=()=>hostWorkflowNext(hostWorkflowRound())?.name||'';
function hostRoundPickEligible(q=s.hostRound){
 const p=hostWorkflowRound(q),next=hostWorkflowNext(p), t=s.team;
 if(!hostRoundWorkspace()||s.hostRound!==q||!next||!t.form||!t.registered||t.awarded)return false;
 return multiPhases()?phaseCanAdvance(next):q==='reg'&&!t.advanced;
}
const hostRoundPickSelected=()=>hostRoundPickActive()&&hostRoundPickEligible()&&(hostWorkflowPick.selected||hostWorkflowMeta(s.hostRound).advanceMode==='all');
const hostRoundPickCount=()=>hostRoundPickSelected()?s.team.size:0;
function hostRoundWorkflowReset(){
 hostWorkflowEditor='';hostWorkflowAwards='';hostWorkflowPick={round:'',mode:'team',selected:false};
}
function hostRoundPickToolbar(){
 if(!hostRoundPickActive())return '';
 const selected=hostRoundPickSelected(), count=+selected, people=hostRoundPickCount();
 return '<div class="row host-workflow-pick"><div class="round-pills row" aria-label="Selection mode">'+
 btn('round-roster-mode:team','By team',hostRoundPickMode()==='team'?'primary':'')+
 btn('round-roster-mode:individual','By individual',hostRoundPickMode()==='individual'?'primary':'')+'</div>'+
 '<span class="small muted">'+count+' teams selected · '+people+' participants</span>'+btn('round-roster-advance','Advance to '+esc(hostRoundPickNextName())+' ('+count+')','primary',!selected)+'</div>';
}
function hostRoundPickRowControl(){
 if(!hostRoundPickActive()||!hostRoundPickEligible())return '';
 return '<div class="row host-workflow-pick-row">'+btn('round-roster-pick',hostRoundPickSelected()?'✓ Selected':'Select team',hostRoundPickSelected()?'primary':'',hostWorkflowMeta(s.hostRound).advanceMode==='all')+
 (hostRoundPickMode()==='individual'?'<span class="small muted">This demo advances the whole team together.</span>':'')+'</div>';
}
function hostWorkflowEntry(q){
 if(!hostRoundPickActive(q))return '';
 return '<p class="small muted">'+(+hostRoundPickSelected())+' teams checked · select from the list below</p>';
}
/* Awards editor stays useful before the final has any entrants. */
let hostAwardPicker='';
function hostAwardItems(p){
 const configured=hostWorkflowMeta(p.key).awardEntries;
 if(Array.isArray(configured))return configured;
 const named=(s.c.prizes||[]).filter(x=>x?.name).map(x=>String(x.name));
 const rows=(named.length?named:['First Prize','Second Prize','Third Prize']).map((name,i)=>({id:'team'+i,kind:'team',name,recipient:''}));
 if(s.team.awardPicked)rows[0].recipient='team';
 return [...rows,{id:'member0',kind:'person',name:'Outstanding individual',recipient:''}];
}
function hostAwardCanAssign(p){
 return hostRoundWorkspace()&&!hostWorkflowNext(p)&&s.hostRound===p.key&&s.team.registered&&phaseEntered(p)&&Boolean(phaseReceipt(p))&&!s.team.awarded;
}
function hostAwardCandidates(kind,p){
 if(!hostAwardCanAssign(p))return [];
 return kind==='team'?[['team',s.team.name]]:Array.from({length:Math.max(0,Math.min(10,s.team.size||0))},(_,i)=>['person-'+i,i===0?'Team leader':'Teammate '+(i+1)]);
}
function hostAwardPersist(p,rows){
 const valid=rows.filter(r=>r.name.trim()&&r.recipient);
 hostWorkflowPatch(p.key,{awardEntries:rows});s.team.awardPicked=Boolean(valid.length);
}
function hostAwardEditor(p,canPublish,action){
 const rows=hostAwardItems(p),t=s.team,total=rows.filter(x=>x.kind==='team').length,picked=rows.filter(x=>x.kind==='team'&&x.recipient).length,canAssign=hostAwardCanAssign(p);
 const show=kind=>rows.filter(r=>r.kind===kind).map(r=>{
   const options=hostAwardCandidates(kind,p),person=options.find(([v])=>v===r.recipient)?.[1]||(kind==='team'&&r.recipient==='team'?t.name:''),open=hostAwardPicker===r.id;
   return '<div class="host-workflow-award-row stack tight"><div class="row"><label class="stack tight"><span>Award name</span><input data-award-title="'+r.id+'" value="'+esc(r.name)+'" maxlength="85" '+(t.awarded?'disabled':'')+'></label><div class="stack tight">'+
   '<b '+(person?'data-no-i18n':'')+'>'+esc(person||'Not selected')+'</b><div class="row">'+btn('round-award-picker:'+r.id,open?'Done':kind==='team'?'+ Pick team':'+ Pick participant','',t.awarded)+btn('round-award-remove:'+r.id,'Remove','',t.awarded)+'</div></div></div>'+
   (open?'<div class="stack tight host-award-options"><input data-award-search type="search" placeholder="'+(kind==='team'?'Search teams by name...':'Search participants...')+'" aria-label="'+(kind==='team'?'Search teams by name...':'Search participants...')+'">'+
   options.map(([v,n])=>'<div data-award-option data-award-value="'+esc(n)+'">'+btn('round-award-recipient:'+r.id+'/'+v,esc(n),r.recipient===v?'primary':'')+'</div>').join('')+
   '<p class="small muted" data-award-empty '+(options.length?'hidden':'')+'>'+(kind==='team'?'No matching teams':'No matching participants')+'</p></div>':'')+'</div>';
 }).join('');
 return '<section class="card stack host-workflow-award-panel"><div class="titleline"><div><h3>Awards</h3><p class="small muted">'+(+canAssign)+' finalists · '+picked+'/'+total+' awards assigned</p></div>'+btn('round-workflow-awards','Close')+'</div>'+
 '<div class="host-award-columns"><section class="stack tight"><b>Team awards</b><p class="small muted">The entire team receives the award.</p>'+show('team')+btn('round-award-add:team','+ Add award','',t.awarded||rows.length>=20)+'</section>'+
 '<section class="stack tight"><b>Individual awards</b><p class="small muted">Recognize a participant without changing the team ranking.</p>'+show('person')+btn('round-award-add:person','+ Add individual award','',t.awarded||rows.length>=20)+'</section></div>'+
 '<p class="small muted">Awards without recipients are not displayed.</p>'+btn(action,'Publish results','primary',!canPublish)+'</section>';
}
function hostAwardInput(e){
 const target=e.target,p=hostWorkflowRound();
 if(!p||!hostRoundWorkspace()||hostWorkflowAwards!==p.key||hostWorkflowNext(p)||s.team.awarded)return;
 if(target.matches?.('[data-award-search]')){
  const root=target.closest('.host-award-options'),query=target.value.trim().toLocaleLowerCase();
  const options=Array.from(root?.querySelectorAll?.('[data-award-option]')||[]);
  for(const el of options)el.hidden=!(el.dataset.awardValue||'').toLocaleLowerCase().includes(query);
  const empty=root?.querySelector?.('[data-award-empty]');if(empty)empty.hidden=options.some(el=>!el.hidden);
 }
}
function hostAwardChange(e){
 const target=e.target,id=target?.dataset?.awardTitle,p=hostWorkflowRound();
 if(!id||!p||!hostRoundWorkspace()||hostWorkflowAwards!==p.key||hostWorkflowNext(p)||s.team.awarded)return;
 const rows=hostAwardItems(p),r=rows.find(x=>x.id===id);
 if(!r)return;
 r.name=target.value.trim().slice(0,85);hostAwardPersist(p,rows);render();
}
function hostAwardAction(a,v){
 const p=hostWorkflowRound();if(!p||!hostRoundWorkspace()||hostWorkflowNext(p)||hostWorkflowAwards!==p.key||s.team.awarded)return;
 fixturePull();
 const rows=hostAwardItems(p),i=rows.findIndex(x=>x.id===v);
 if(a==='round-award-add'&&['team','person'].includes(v)&&rows.length<20){
  rows.push({id:'award-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),kind:v,name:'',recipient:''});
  hostAwardPersist(p,rows);render();return;
 }
 if(a==='round-award-remove'&&i>=0){rows.splice(i,1);if(hostAwardPicker===v)hostAwardPicker='';hostAwardPersist(p,rows);render();return;}
 if(a==='round-award-picker'&&i>=0){hostAwardPicker=hostAwardPicker===v?'':v;render();if(hostAwardPicker)$('[data-award-search]')?.focus();return;}
 if(a==='round-award-recipient'){
  const [id,to]=v.split('/'),r=rows.find(x=>x.id===id);
  if(!r||hostAwardPicker!==r.id||!hostAwardCandidates(r.kind,p).some(([v])=>v===to))return;
  r.recipient=r.recipient===to?'':to;hostAwardPicker='';hostAwardPersist(p,rows);render();
 }
}
const hostAwardVisibleNames=c=>{
 const key=phaseFinal(c)?.key||'build';
 return (c.roundWorkflow?.[key]?.awardEntries||[]).filter(r=>r.recipient&&r.name.trim()).map(r=>r.name);
};

function hostRoundWorkflowMarkup(q,segment){
 const p=hostWorkflowRound(q);if(!p)return segment;
 const c=s.c,t=s.team,conf=hostWorkflowCfg(p),meta=hostWorkflowMeta(q),next=hostWorkflowNext(p),last=!next, editing=hostWorkflowEditor===q,awards=hostWorkflowAwards===q,receipt=phaseReceipt(p);
 const ready=hostWorkflowStatus(p), open=!!conf.open&&ready==='In progress', isLegacy=!multiPhases(), band=(n,label,cls='')=>'<h3'+(cls?' class="'+cls+'"':'')+'><span>'+n+'</span> '+label+'</h3>';
 const setup = '<div class="titleline host-workflow-title"><div class="row"><h3>Round '+p.n+' · <span data-no-i18n>'+esc(p.name)+'</span></h3><small class="muted">'+esc(hostRosterRoundSchedule(p))+'</small>'+badge(ready,ready==='In progress'?'good':ready==='Completed'?'':'warn')+'</div>'+btn('round-help','Round info','host-round-info')+'</div>'+
 '<div class="titleline">'+segment+'<div class="row small muted">Entry ⓘ '+badge('Automatic')+badge('Needs review')+'<span>Coming soon</span></div></div>';
 const first=card(band(1,'Rules &amp; submissions')+'<div class="round-switch"><div><b>Accept submissions</b><p class="small muted">Participants see: '+(open?'rules and submissions':'rules only')+'</p></div><button type="button" class="toggle" data-a="round-workflow-toggle" role="switch" aria-label="Accept submissions" aria-checked="'+!!conf.open+'" '+(t.awarded?'disabled':'')+'><i></i></button></div><p class="small muted">'+(receipt?'1 submission':open?'No submissions yet':'No submissions · rules only')+'</p>'+btn('round-workflow-setup',editing?'Collapse':'Set up','host-workflow-setup',t.awarded).replace(' data-a=',' aria-expanded="'+editing+'" aria-controls="round-setup-form" data-a='),'round-box'+(editing?' focused':''));
 const entered=p.key==='reg'?t.registered:phaseEntered(p), advanced=next&&phaseEntered(next);
 
 const awardBox=last?card(band(2,'Awards')+'<p class="small muted">'+(t.awarded?'Published':awards?'Assign awards to teams in the list below.':t.awardPicked?'Team assigned':'No award given yet')+'</p><div class="row">'+btn('round-workflow-awards',awards?'Done':'Awards　→')+
 (!t.awardPicked&&!t.awarded?btn('round-workflow-awards','Some awards have no team','host-workflow-warning'):'')+'</div>','round-box'):
 card(band(2,'Advance')+'<p class="small muted">How do teams advance?</p><div class="row host-workflow-mode" role="radiogroup" aria-label="How do teams advance?">'+
 ['all','pick'].map(mode=>'<button type="button" class="btn" role="radio" aria-checked="'+((meta.advanceMode||'pick')===mode)+'" data-a="round-workflow-method:'+mode+'" '+(t.awarded?'disabled':'')+'>'+ (mode==='all'?'Everyone advances':'Organizer picks')+'</button>').join('')+
 '</div><p class="small muted">'+(+!!advanced)+'/'+(+!!entered)+' teams · '+(advanced?'1 advanced':'none chosen')+'</p>'+hostWorkflowEntry(q)+btn('round-roster-toggle',hostRoundPickActive(q)?'Cancel selection':'Pick teams','host-workflow-advance',t.awarded),'round-box');
 const at=last?c.resultsAt||'':meta.resultsAt||'';
 const finalAction=isLegacy?'results-publish':'phase-publish-open:'+p.key;
 const canPublish=isLegacy?hostCanPublish():phaseCanPublish(p);
 const result=card(band(3,'Publish results')+'<form class="stack tight" id="host-workflow-time"><label for="host-workflow-at"><b>Results time — set it so participants know</b></label><div class="row time-row"><input type="datetime-local" id="host-workflow-at" aria-label="Publish results" value="'+esc(at)+'" required '+(t.awarded?'disabled':'')+'><button id="host-workflow-save" type="submit" class="btn primary" disabled>Save</button></div></form>'+
 (last?'<p class="small muted">Send results &amp; certificates to participants</p>'+btn(finalAction,t.awarded?'Published':'Publish　→','primary',!canPublish):'')+(at?'':btn('round-workflow-focus-time','No results time set','host-workflow-warning',t.awarded)),'round-box');
 const awardForm=awards&&last?hostAwardEditor(p,canPublish,finalAction):'';
 const proof=receipt&&!isLegacy?card('<div class="titleline"><b data-no-i18n>'+esc(receipt.file)+'</b>'+btn('phase-view-sub:'+p.key,'View submission')+'</div>'):'';
 return setup+'<div class="stage-grid workflow">'+first+awardBox+result+'</div>'+(editing?card(hostRoundSetup(),'host-workflow-editor'):'')+awardForm+proof;
}
function hostRoundWorkflowClick(a,v){
 if(!hostRoundWorkspace())return;
 const p=hostWorkflowRound();
 if(!p)return;
 const t=s.team,q=p.key,m=hostWorkflowMeta(q);
 if(a==='round-workflow-focus-time'){$('#host-workflow-at')?.focus();return;}
 if(a==='round-workflow-awards'&&!hostWorkflowNext(p)){hostWorkflowAwards=hostWorkflowAwards===q?'':q;hostAwardPicker='';}
 else if(a==='round-workflow-setup'&&!t.awarded)hostWorkflowEditor=hostWorkflowEditor===q?'':q;
 else if(a==='round-workflow-toggle'&&!t.awarded)hostWorkflowSetRules(p,{open:!hostWorkflowCfg(p).open});
 else if(a==='round-workflow-method'&&hostWorkflowNext(p)&&(['all','pick'].includes(v))&&!t.awarded){hostWorkflowPatch(q,{advanceMode:v});if(v==='all')hostWorkflowPick={round:q,mode:'team',selected:true};else hostWorkflowPick={round:'',mode:'team',selected:false};}
 else if(a==='round-roster-toggle'&&hostWorkflowNext(p)&&!t.awarded)hostWorkflowPick={round:hostRoundPickActive(q)?'':q,mode:'team',selected:false};
 else if(a==='round-roster-mode'&&hostRoundPickActive(q)&&['team','individual'].includes(v))hostWorkflowPick.mode=v;
 else if(a==='round-roster-pick'&&hostRoundPickActive(q)&&hostRoundPickEligible(q)&&m.advanceMode!=='all')hostWorkflowPick.selected=!hostWorkflowPick.selected;
 else if(a==='round-roster-advance'&&hostRoundPickSelected()){
  fixturePull();if(!hostRoundPickEligible(q))return render();
  const next=hostWorkflowNext(p);
  if(next.key==='build')s.team.advanced=true;else phaseSlot(next).advanced=true;
  s.hostRound=next.key;hostRoundWorkflowReset();toast('Team advanced.');
 }
 render();
}
function hostWorkflowTimeInput(e){
 if(e.target?.id!=='host-workflow-at'||!hostRoundWorkspace())return;
 const p=hostWorkflowRound(),save=$('#host-workflow-save');
 if(!p||!save)return;
 const at=hostWorkflowNext(p)?hostWorkflowMeta(p.key).resultsAt:s.c.resultsAt;
 save.disabled=!hostValidResultTime(e.target.value)||e.target.value===(at||'')||s.team.awarded;
}
function hostWorkflowSaveTime(){
 const p=hostWorkflowRound(),v=input('host-workflow-at');
 if(!hostRoundWorkspace()||!p||s.team.awarded||!hostValidResultTime(v))return;
 if(hostWorkflowNext(p))hostWorkflowPatch(p.key,{resultsAt:v});else s.c.resultsAt=v;
 toast('Results time saved.');render();
}

function hostRosterRoundSelector(q){
 const rounds=[hostWorkflowRound('reg'),...(authoredPhases().length?authoredPhases():[hostWorkflowRound('build')])];
 const rlabel=p=>p.n+' · <span data-no-i18n>'+esc(p.name)+'</span>';
 const pill=(key,label)=>btn('hround:'+key,label,'host-roster-round-choice').replace(' data-a=',' aria-pressed="'+(q===key)+'" data-a=');
 return '<div class="row round-segment host-roster-round-picker"><div class="row round-pills" role="group" aria-label="Competition rounds">'+pill('all','All')+rounds.map(p=>pill(p.key,q===p.key?rlabel(p):String(p.n))).join('')+'</div><details class="host-round-popover"><summary class="btn"><span>'+rounds.length+' rounds</span> <span aria-hidden="true">⌄</span></summary><div class="card stack tight">'+pill('all','All')+rounds.map(p=>pill(p.key,rlabel(p))).join('')+'</div></details></div>';
}
function hostRosterRoundSchedule(p){
 const day=(date,time)=>date?date.slice(8,10)+'/'+date.slice(5,7)+' '+time:'';
 return [day(p.start,p.startTime),day(p.end,p.endTime)].filter(Boolean).join(' – ')||'—';
}
function phaseHostView(){
 const q=s.hostRound||'all',p=phaseByKey(q);
 const segment=hostRosterRoundSelector(q);
 return (typeof hostRosterMetrics==='function'?hostRosterMetrics(q):'')+card(hostRoundWorkflowMarkup(q,segment),'round-panel stack')+
 (typeof hostRosterView==='function'?hostRosterView(q):hostRoundPickToolbar()+(
 s.team.form&&(q==='all'||q==='reg'||phaseEntered(p))?card('<b data-no-i18n>'+esc(s.team.name)+'</b>'+hostRoundPickRowControl()):'<p class="muted">No members have joined yet.</p>'));
}
let phaseDialogKey='';
function phaseModal(){
 const p=phaseByKey(phaseDialogKey);
 if(!p||!multiPhases())return null;
 if(dialog==='phase-advance')return '<h2>Pick teams</h2><form id="phase-advance"><label><input type="checkbox" id="phase-pick-team" required> '+esc(s.team.name)+'</label><div class="actions"><button class="btn primary">Advance to <span data-no-i18n>'+esc(p.name)+'</span></button></div></form>';
 if(dialog==='phase-setup'){
  const conf=phaseConfig(p);
  return '<h2>Set up · <span data-no-i18n>'+esc(p.name)+'</span></h2><form id="phase-setup" class="stack">'+area('phase-instructions','Submission instructions',conf.roundInstructions)+field('phase-guide','Guide file URL',conf.roundGuideURL,'type="url" maxlength="350"')+area('phase-rules','Round rules',conf.roundRuleItems)+'<div class="actions"><button class="btn primary">Save setup</button></div></form>';
 }
 if(dialog==='phase-info')return '<h2><span data-no-i18n>'+esc(p.name)+'</span> info</h2><p data-no-i18n>'+esc(p.desc)+'</p><p>'+esc(phaseSchedule(p))+'</p>'+phaseRulesView(p);
 if(dialog==='phase-submit')return '<h2>Nộp bài · <span data-no-i18n>'+esc(p.name)+'</span></h2><form id="phase-submit" class="stack"><label for="phase-file">Tệp PDF</label><input id="phase-file" type="file" accept="application/pdf,.pdf" required><p class="small muted">Chỉ lưu tên tệp trên trình duyệt này.</p><div class="actions"><button class="btn primary">Nộp bài</button></div></form>';
 if(dialog==='phase-receipt'){
  const r=phaseReceipt(p);
  return r?'<h2>Submission · <span data-no-i18n>'+esc(p.name)+'</span></h2><p data-no-i18n>'+esc(r.file)+'</p><dl class="round-info-details"><dt>Format</dt><dd>PDF</dd><dt>Size</dt><dd>'+Number(r.bytes||0)+' bytes</dd><dt>Submitted</dt><dd>'+esc(r.at)+'</dd></dl>':'<p>No submissions yet.</p>';
 }
 if(dialog==='phase-award')return '<h2>Awards · <span data-no-i18n>'+esc(p.name)+'</span></h2><form id="phase-award" class="stack"><label><input type="checkbox" id="phase-pick-award" required> '+esc(s.team.name)+'</label><button class="btn primary">Save award</button></form>';
 if(dialog==='phase-publish')return '<h2>Publish results?</h2><p>Results will be visible to participants.</p>'+btn('phase-publish-confirm:'+p.key,'Publish results','primary');
 return null;
}
function phaseOpenDialog(kind,p){
 phaseDialogKey=p.key;dialog='phase-'+kind;render();$('#dialog button')?.focus();
}
function phaseClick(a,key){
 if(a==='part-round'){
   const p=phaseByKey(key);if(!phaseParticipant()||(!p&&key!=='reg'))return;
   s.partRound=key;dialog='';phaseDialogKey='';render();return;
 }
 if(!a.startsWith('phase-'))return;
 fixturePull();
 const p=phaseByKey(key);
 if(!p||!multiPhases())return;
 if(a==='phase-submit-open'){if(participantPhase()?.key===p.key&&phaseCanSubmit(p))phaseOpenDialog('submit',p);else render();return;}
 if(a==='phase-view-sub'){
   if(phaseReceipt(p)&&(phaseOrganizer()&&s.hostRound===p.key||phaseParticipant()&&participantPhase()?.key===p.key&&phaseEntered(p)))phaseOpenDialog('receipt',p);
   return;
 }
 if(!phaseOrganizer())return;
 if(a==='phase-advance-open'){
   const previous=phasePrevious(p);
   if(s.hostRound===(previous?.key||'reg')&&phaseCanAdvance(p))phaseOpenDialog('advance',p);
   return;
 }
 if(s.hostRound!==p.key)return;
 if(a==='phase-toggle'){if(s.team.awarded)return;phaseSave(p,{open:!phaseConfig(p).open});render();}
 else if(a==='phase-setup-open'){if(!s.team.awarded)phaseOpenDialog('setup',p);}
 else if(a==='phase-info-open')phaseOpenDialog('info',p);
 else if(a==='phase-award-open'&&phaseCanAward(p)&&!s.team.awardPicked)phaseOpenDialog('award',p);
 else if(a==='phase-publish-open'&&phaseCanPublish(p))phaseOpenDialog('publish',p);
 else if(a==='phase-publish-confirm'&&dialog==='phase-publish'&&phaseDialogKey===p.key&&phaseCanPublish(p)){
   s.team.awarded=true;s.c.resultsPublishedAt=new Date().toISOString();dialog='';phaseDialogKey='';toast('Results published.');render();
 }
}
function phaseSubmit(id,e){
 fixturePull();
 const p=id==='phase-result-time'?phaseByKey(s.hostRound):phaseByKey(phaseDialogKey);
 if(!p||!multiPhases())return;
 if(id==='phase-submit'){
   if(dialog!=='phase-submit'||participantPhase()?.key!==p.key||!phaseCanSubmit(p)){dialog='';phaseDialogKey='';toast('Chưa thể nộp bài.');render();return;}
   const f=$('#phase-file')?.files?.[0];
   if(!f||(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf')||(f.type&&f.type!=='application/pdf'))return toast('Chọn một tệp PDF hợp lệ.');
   if(f.size<1||f.size>20*1024*1024)return toast('Tệp PDF tối đa 20 MB.');
   const rec={file:String(f.name).slice(0,255),bytes:Number(f.size),at:new Date().toISOString(),kind:'custom'};
   if(p.key==='build')s.team.submitted=rec;else phaseSlot(p).submitted=rec;
   toast('Đã nhận bài nộp.');
 }else{
   if(!phaseOrganizer())return;
   if(id==='phase-advance'){
     if(dialog!=='phase-advance'||s.hostRound!==(phasePrevious(p)?.key||'reg')||!phaseCanAdvance(p)||!$('#phase-pick-team')?.checked)return;
     if(p.key==='build')s.team.advanced=true;else phaseSlot(p).advanced=true;
     s.hostRound=p.key;toast('Team advanced.');
   }else{
     if(s.hostRound!==p.key||s.team.awarded)return;
     if(id==='phase-setup'&&dialog==='phase-setup'){
       const url=input('phase-guide').trim();
       if(url&&(!/^https:\/\//i.test(url)||!hostRegLink(url)))return toast('Enter a valid HTTPS guide URL.');
       phaseSave(p,{roundInstructions:input('phase-instructions').trim().slice(0,2000),roundGuideURL:url,roundRuleItems:input('phase-rules').trim().slice(0,2000)});toast('Changes saved.');
     }else if(id==='phase-award'&&dialog==='phase-award'&&phaseCanAward(p)&&$('#phase-pick-award')?.checked){s.team.awardPicked=true;toast('Award saved.');}
     else if(id==='phase-result-time'&&phaseFinal()?.key===p.key&&hostValidResultTime(input('phase-results-at'))){s.c.resultsAt=input('phase-results-at');toast('Results time saved.');}
     else return;
   }
 }
 dialog='';phaseDialogKey='';render();
}

/* Organizer roster: one source for visible, detailed, and exported teams. */
const hostRosterScope=(q=s.hostRound||'all',t=s.team)=>Boolean(t.form&&(
 q==='all'||q==='reg'||(q==='build'?t.advanced:phaseEntered(phaseByKey(q),t))
));
const hostRosterFold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
function hostRosterVisible(q=s.hostRound||'all',t=s.team){
 if(!hostRosterScope(q,t))return false;
 const status=s.statusFilter||'all';
 if(q==='all'&&status!=='all'&&(status==='registered')!==!!t.registered)return false;
 const keyword=hostRosterFold(s.teamSearch);
 return !keyword||hostRosterFold(t.name).includes(keyword);
}
function hostRosterReceipt(q=s.hostRound||'all',t=s.team){
 const p=phaseByKey(q);return p?phaseReceipt(p,t):q==='reg'?null:t.submitted;
}
function hostRosterMetrics(q,t=s.team){
 const scope=hostRosterScope(q,t), people=scope?t.size:0, teams=+scope, reg=+(scope&&t.registered);
 const counts=q==='all'?[[people,'participants'],[teams,'teams'],[reg,'teams registered'],[teams-reg,'teams not registered'],[scope&&!t.registered?people:0,'participants not registered']]
 :[[t.form?t.size:0,'participants in the competition'],[teams,'teams in round'],[people,'participants'],...(q==='reg'?[[+(scope&&t.advanced),'teams advancing']]:[])];
 return '<div class="host-roster-counts" aria-label="Participants &amp; teams">'+counts.map(([n,label])=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>').join('')+'</div>';
}
function hostRosterIcon(kind){
 const paths={search:'M21 21l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',list:'M9 6H21M9 12H21M9 18H21M3 6h2M3 12h2M3 18h2',names:'M4 7h16M4 12h12M4 17h16',download:'M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5',notice:'M3 10v4h4l11 4V6L7 10H3Zm4 4 1 5h3',plus:'M12 4v16M4 12h16'};
 return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[kind]+'"/></svg>';
}
function hostRosterResults(q){
 const t=s.team,eligible=hostRosterVisible(q,t),receipt=hostRosterReceipt(q,t),num=q==='reg'?1:q==='build'?2:phaseByKey(q)?.n,names=s.teamView==='names',hasScope=hostRosterScope(q,t);
 const phaseButton=multiPhases()&&phaseByKey(q)?'phase-view-sub:'+q:'view-sub';
 const cardDetails='<div class="row host-roster-badges">'+badge(t.registered?'Registered':'Not registered',t.registered?'good host-roster-badge':'warn host-roster-badge')+(num>1?badge(receipt?'Submitted':'Not submitted',receipt?'good host-roster-badge':'warn host-roster-badge'):'')+'</div>';
 return '<p class="small muted" aria-live="polite">Showing '+(+eligible)+' groups · '+(eligible?t.size:0)+' participants</p>'+
 card(eligible?'<div class="titleline"><div>'+(typeof hostRoundPickRowControl==='function'?hostRoundPickRowControl():'')+'<b data-no-i18n>'+esc(t.name)+'</b>'+(names?'':'<p class="muted small">'+t.size+' participants</p>'+cardDetails)+'</div><div class="row">'+(names?'':btn('team-details','Team info'))+(!names&&receipt?btn(phaseButton,'Submission'):'')+'</div></div>':'<p class="quiet-center muted">'+(hasScope?'No participants or teams match your filters.':'No members have joined yet.')+'</p>','host-roster-card');
}
function hostRosterView(q){
 const num=q==='reg'?1:q==='build'?2:phaseByKey(q)?.n,names=s.teamView==='names';
 const form='<form class="search" id="participant-search" role="search">'+hostRosterIcon('search')+'<input type="search" name="teamSearch" aria-label="Search participants..." placeholder="Search participants..." value="'+esc(s.teamSearch||'')+'"></form>';
 const toggle=(action,label,on,icon)=>btn(action,icon?hostRosterIcon(icon):label,icon?'host-roster-icon':'host-roster-filter-choice').replace(' data-a=',' aria-pressed="'+on+'"'+(icon?' aria-label="'+label+'" title="'+label+'"':'')+' data-a=');
 const status=q==='all'?'<div class="row round-pills host-roster-status" role="group" aria-label="Registration status">'+[['all','All'],['registered','Registered'],['pending','Not registered']].map(([a,n])=>toggle('team-filter:'+a,n,(s.statusFilter||'all')===a)).join('')+'</div>':'';
 const mode='<div class="row round-pills host-roster-mode" role="group" aria-label="View">'+toggle('team-view:list','Full list',!names,'list')+toggle('team-view:names','Team names only',names,'names')+'</div>';
 const announcements=(s.notices||[]).length+announcementStoredRecords().filter(n=>Date.parse(n.sendAt)<=Date.now()).length;
 const action=(key,label,icon,cls='')=>btn(key,hostRosterIcon(icon)+'<span>'+label+'</span>','host-roster-action '+cls);
 return '<section class="stack host-roster-list"><div class="stack tight"><h3 class="round-panel-label">'+(q==='all'?'All participants &amp; teams':'Participants &amp; teams · Round '+num)+'</h3><div class="host-filters">'+form+status+mode+action('host-export','Export data','download')+action('htab:notices','Posted '+announcements,'notice')+action('announcement-new','Post announcement','plus','host-roster-post')+'</div></div>'+(typeof hostRoundPickToolbar==='function'?hostRoundPickToolbar():'')+'<div class="stack tight" id="host-roster-results">'+hostRosterResults(q)+'</div></section>';
}

/* Organizer dashboard reference: overview remains read-only and links to existing tools. */
const hostShellIconPaths={
 back:'m15 18-6-6 6-6', collapse:'M4 5h16v14H4zM10 5v14m6-10-3 3 3 3', expand:'M4 5h16v14H4zM10 5v14m4-10 3 3-3 3',
 overview:'M3 4h8v7H3zM13 4h8v4h-8zM3 13h8v7H3zM13 10h8v10h-8z', teams:'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-7 8v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1M3 10a2 2 0 1 1 3-2m15 2a2 2 0 1 0-3-2',
 info:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-7 2v4',registration:'M6 4h9l3 3v13H6zM9 10h6m-6 4h6m-6 3h4',survey:'M4 5h16v12H8l-4 3zM8 9h8m-8 4h6',
 certificate:'M9 15 7 21l5-2 5 2-2-6m2-5a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',notices:'M3 10v4h4l11 4V6L7 10H3Zm4 4 1 5h3',help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5h.01M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-.8.8-2 1.1-2 2.5',
 delete:'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v6m4-6v6',refresh:'M20 8a8 8 0 1 0 0 8M20 4v4h-4',external:'M14 4h6v6m0-6-9 9m5-2v9H4V8h9',share:'M12 16V3m-4 4 4-4 4 4M7 11H5v10h14V11h-2',
};
function hostShellIcon(key){
 return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+hostShellIconPaths[key]+'"/></svg>';
}
function hostTopMarkup(){
 const c=s.c,info=activityEventInfo(c),count=s.team.form?s.team.size:0,cover=c.banner||(eventHasCover(c)?'hack-hustly-cover.png':'');
 const registrationSummary=info.status==='Upcoming'?'Applications not yet open':info.status==='Open'?'Registration open':'Registration closed';
 return '<div class="host-top"><div class="row host-top-id"><button type="button" class="btn backhost host-square" aria-label="Back" data-a="go:activities">'+hostShellIcon('back')+'</button><span class="host-thumb" aria-hidden="true">'+(cover?'<img src="'+esc(cover)+'" alt="">':'')+'</span><div><div class="host-top-title"><b data-no-i18n>'+esc(c.title)+'</b>'+homeStatusBadge(info)+'</div><p class="small muted"><span>'+registrationSummary+'</span> · <span>'+count+' participants</span></p></div></div><div class="row host-top-actions"><button type="button" class="head-icon host-square" data-a="home-language" aria-label="Change language / Đổi ngôn ngữ">EN</button>'+themeButton('head-icon host-square')+'<button type="button" class="btn host-square host-refresh" data-a="host-refresh" aria-label="Refresh">'+hostShellIcon('refresh')+'</button>'+btn('go:event',hostShellIcon('external')+'<span>Event page</span>','host-event-page')+btn('share-host',hostShellIcon('share')+'<span>Share</span>','share-host')+'</div></div>';
}
function hostNavMarkup(tab){
 const collapsed=!!s.hostCollapsed;
 const menu=(action,icon,label,selected=false,isDanger=false,disabled=false)=>'<button type="button" data-a="'+action+'" class="navlink'+(selected?' active':'')+(isDanger?' host-nav-danger':'')+'" aria-label="'+esc(label)+'"'+(selected?' aria-current="page"':'')+(disabled?' disabled':'')+'>'+hostShellIcon(icon)+'<span class="name">'+label+'</span></button>';
 return '<nav class="adminnav '+(collapsed?'collapsed':'')+'" aria-label="Competition management"><div class="group"><button type="button" class="btn host-menu-button" data-a="host-menu" aria-label="'+(collapsed?'Expand menu':'Collapse menu')+'" aria-expanded="'+(!collapsed)+'"><span class="name">Menu</span>'+hostShellIcon(collapsed?'expand':'collapse')+'</button></div>'+adminTabs.map(([key,label])=>menu('htab:'+key,key,label,tab===key)).join('')+'<div class="admin-bottom">'+menu('host-guide','help','User guide')+'<button type="button" class="navlink host-matching-switch" role="switch" aria-label="Team matching On" aria-checked="true" disabled>'+hostShellIcon('teams')+'<span class="name">Team matching</span><span class="host-matching-label">On</span></button>'+menu('host-delete','delete','Delete Competition',false,true,true)+'</div></nav>';
}
function hostOverviewRounds(c){
 const d=c.details||{},authored=authoredPhases(c);
 return [{key:'reg',n:1,name:'Registration',start:d.createAppStart,end:d.createAppEnd,startTime:d.createAppStartTime,endTime:d.createAppEndTime},...(authored.length?authored:[{key:'build',n:2,name:authoredRoundName(c),start:c.publicReference?'2026-12-16':'',end:c.publicReference?'2026-12-19':'',endTime:c.publicReference?'21:00':''}])];
}
const hostOverviewDateRange=(start,end)=>[start,end].map(x=>createDateLabel(x).slice(0,5)).filter(Boolean).join(' – ');
function hostOverviewRoundStatus(r,now=Date.now()){
 const start=creatorDateMoment(r.start,r.startTime||'00:00'),end=creatorDateMoment(r.end,r.endTime);
 return Number.isFinite(start)&&now<start?'Upcoming':Number.isFinite(end)&&now>=end?'Completed':Number.isFinite(start)&&now>=start?'Ongoing':'';
}
function hostOverviewTeamDialog(){
 const c=s.c,t=s.team,rounds=hostOverviewRounds(c),exists=!!t.form,started=!!t.registered;
 const selected=s.hostMatrixStatus||'all',query=s.hostMatrixQuery||'',stopped=!!(t.withdrawn||t.disqualified),hasRow=exists&&(selected==='all'||selected==='active'&&!stopped||selected==='stopped'&&stopped)&&String(t.name||'').toLowerCase().includes(query.trim().toLowerCase());
 const active=rounds.filter(r=>r.key==='reg'||phaseEntered(r,t)).at(-1),nav=rounds.map(r=>'<th scope="col">'+btn('hround:'+r.key,'<span>V'+r.n+'</span> <b '+(r.key==='reg'?'':'data-no-i18n')+'>'+esc(r.name)+'</b> <small>'+((r.key==='reg'?exists:phaseEntered(r,t))?'1':'—')+'</small>','host-matrix-round')+'</th>').join('');
 const progressRound=rounds.findLast(r=>hostOverviewRoundStatus(r)==='Ongoing')||active||rounds[0];
 const currentCount=progressRound.key==='reg'?+exists:+phaseEntered(progressRound,t);
 const row=hasRow?'<tr><th scope="row"><strong data-no-i18n>'+esc(t.name)+'</strong> · '+t.size+' <span>participants</span></th>'+rounds.map(r=>{const entered=r.key==='reg'?exists:phaseEntered(r,t),isLast=active?.key===r.key,status=!entered?'—':!isLast?'Passed round':stopped?'Stopped at this round':r.key==='reg'&&!started?'Not registered':'Competing';return '<td><span class="host-matrix-status '+(entered&&!stopped?'good':'')+'">'+status+'</span></td>';}).join('')+'<td>'+(t.awarded?'Published':'—')+'</td></tr>':'<tr><td colspan="'+(rounds.length+2)+'" class="host-matrix-empty">'+(exists?'No matching teams.':'No data yet')+'</td></tr>';
 return '<div class="modalback"><section class="card modal host-matrix" role="dialog" aria-modal="true" aria-labelledby="host-matrix-title"><div class="titleline"><div><h2 id="host-matrix-title">Team overview</h2><p class="small muted"><span>'+(+exists)+' teams</span> · <span>'+(exists?t.size:0)+' participants</span> · <span>now in Round</span> '+progressRound.n+' (<span '+(progressRound.key==='reg'?'':'data-no-i18n')+'>'+esc(progressRound.name)+'</span>) <span>with</span> <span>'+currentCount+' teams</span></p></div><button type="button" data-a="close-dialog" class="btn" aria-label="Close">×</button></div><div class="host-matrix-controls"><div class="row" role="group" aria-label="Team status">'+[['all','All',+exists],['active','Competing',+(exists&&!stopped)],['stopped','Out',+(exists&&stopped)]].map(([k,l,n])=>'<button type="button" class="btn '+(selected===k?'primary':'')+'" data-a="host-matrix-filter:'+k+'" aria-pressed="'+(selected===k)+'"><span>'+l+'</span><span class="host-matrix-filter-count">'+n+'</span>'+'</button>').join('')+'</div><form id="host-matrix-search" class="row"><input type="search" id="hostMatrixQuery" aria-label="Search teams or participants..." placeholder="Search teams or participants..." value="'+esc(query)+'"><button type="submit" class="btn host-matrix-submit">Search</button></form></div><p class="host-matrix-legend small"><span>Passed round</span><span>Competing</span><span>Stopped at this round</span></p><div class="host-matrix-table"><table><thead><tr><th scope="col">Team · participants</th>'+nav+'<th scope="col">Result</th></tr></thead><tbody>'+row+'</tbody></table></div></section></div>';
}
function hostOverviewMarkup(c,t,now=Date.now()){
 const d=c.details||{},status=activityEventInfo(c).status,rounds=hostOverviewRounds(c),opened=creatorDateMoment(d.createAppStart,d.createAppStartTime),deadline=creatorDateMoment(d.createAppEnd,d.createAppEndTime);
 const registrationDays=Number.isFinite(opened)?Math.max(0,Math.ceil((Math.min(now,Number.isFinite(deadline)?deadline:now)-opened)/86400000)):null;
 const remaining=Number.isFinite(deadline)?Math.max(0,Math.ceil((deadline-now)/86400000)):null;
 const people=t.form?t.size:0,total=+t.form,registered=+(t.form&&t.registered),unregistered=total-registered,filled=+(t.form&&t.size>=c.min),openPeople=filled?0:people,percentage=filled&&people?'100%':'0%';
 const viewValue=Number.isSafeInteger(c.pageViews)&&c.pageViews>=0?c.pageViews:null;
 const views=viewValue===null?'—':new Intl.NumberFormat(window.hustlyLanguage?.locale==='vi'?'vi-VN':'en-US').format(viewValue);
 const roundState=r=>{
  const timed=hostOverviewRoundStatus(r,now);
  if(timed||r.key!=='reg')return timed;
  if(c.publicReference&&c.title==='HACK@HUSTLY'&&c.reg===false&&status==='Ongoing')return 'Completed';
  return status==='Open'?'Ongoing':status==='Upcoming'?'Upcoming':status==='Completed'?'Completed':'';
 };
 const activeRound=rounds.findLast(r=>roundState(r)==='Ongoing');
 const registrationState=roundState(rounds[0]);
 const timingLabel=status==='Open'||status==='Upcoming'?'Registration':(activeRound?.name||(status==='Completed'?'Completed':'Competition timeline'));
 const dataLine=(start,end)=>{const range=hostOverviewDateRange(start,end);if(!range)return 'Dates TBD';const span=(Date.parse(end)-Date.parse(start));return range+(Number.isFinite(span)&&span>=0?' · <span>'+Math.max(1,Math.ceil(span/86400000))+' days</span>':'');};
 const metrics=[['Total participants',people,registrationDays===null?'':registrationDays+' days'],['Teams filled',filled,'/ '+total+' teams'],['Teams not filled',total-filled,'/ '+total+' teams'],['Remaining',remaining??'—','days'],['Event page views',views,viewValue>0?'CVR '+Math.round(people*100/viewValue)+'%':'']];
 const cards=[{key:'all',name:'Registration',date:dataLine(d.createAppStart,d.createAppEnd),count:people+' participants',state:registrationState,isActive:false},...rounds.map(r=>({key:r.key,name:r.name,date:dataLine(r.start,r.end),count:((r.key==='reg'?total:+phaseEntered(r,t)))+' teams',receipt:(r.key==='reg'?registered:+!!phaseReceipt(r,t))+'/'+(r.key==='reg'?total:+phaseEntered(r,t))+' teams submitted',state:roundState(r),isActive:r===activeRound}))];
 const action=(a,label,cls='')=>btn(a,label,cls);
 const started=state=>state==='Ongoing'||state==='Completed';
 const roundCard=({key,name,date,count,receipt,state,isActive})=>'<button type="button" class="host-stage-card'+(isActive?' is-current':'')+(state==='Completed'?' is-complete':'')+'" data-a="hround:'+key+'"'+(isActive?' aria-current="step"':'')+'><span class="host-stage-top"><strong '+(key==='all'||key==='reg'?'':'data-no-i18n')+'>'+esc(name)+'</strong>'+(state?'<span class="host-stage-state">'+state+'</span>':'')+'</span><small class="host-stage-date">'+date+'</small><span class="host-stage-count"><span>'+count+'</span>'+(receipt?'<span>'+receipt+'</span>':'')+'</span></button>';
 const stageCount=cards.length;
 const stages='<div class="host-stages"><div class="host-stage-inner" style="--host-stage-count:'+stageCount+'"><div class="host-stage-track" aria-hidden="true">'+cards.map(({state})=>'<i'+(started(state)?' class="is-started"':'')+'></i>').join('')+'</div><div class="host-stage-cards">'+cards.map(roundCard).join('')+'</div></div></div>';
 const empty=()=>'<p class="host-overview-empty muted">No data yet</p>';
 const block=(name,body,subtitle='',variant='')=>card('<div class="host-overview-card-head"><h3>'+name+'</h3>'+(subtitle?'<p class="small muted">'+subtitle+'</p>':'')+'</div>'+body,'host-overview-card'+(variant?' is-'+variant:''));
 const metricCards='<div class="hostmetrics host-overview-metrics">'+metrics.map(([name,v,hint])=>card('<h3>'+name+'</h3><strong>'+v+'</strong>'+(hint?'<p class="small muted">'+hint+'</p>':''))).join('')+'</div>';
 return '<section class="host-timeline stack"><div class="titleline"><div class="row"><b>Competition timeline</b><span class="host-timing-label'+(activeRound?' is-current':'')+'">'+esc(timingLabel)+'</span></div><div class="row">'+(viewValue===null?'':'<small class="host-overview-views">'+views+' page views</small>')+action('host-matrix-open','Team overview')+action('host-overview-details','View details →','host-overview-detail')+'</div></div>'+stages+'</section>'+metricCards+
 block('Compared to similar competitions','<p class="host-overview-empty muted">Not enough data to compare yet</p>',esc(d.createSubcategory||d.createCategory||''),'comparison')+
 block('Participants per day',empty(),registrationDays===null?'':registrationDays+' <span>open days</span> · <span>'+people+' participants</span>','participants')+
 '<div class="host-analytics-pair">'+block('Team matching','<p class="host-stat-summary"><b>'+percentage+'</b> <span>in filled teams</span></p><div class="host-matching-kpis">'+[['In filled teams',filled?people:0],['In unfilled teams',openPeople],['One-person teams',+(t.form&&t.size===1)],['Average time to form a team','—']].map(([k,v])=>'<div><p class="small muted">'+k+'</p><strong>'+v+'</strong></div>').join('')+'</div>','','matching')+
 block('Team status','<p class="host-stat-summary"><b>'+percentage+'</b> <span>full</span></p><div class="host-team-bar" style="--filled:'+percentage+'"></div><div class="host-stats-key"><span><i></i> <span>Filled</span> <b>'+filled+'</b></span><span><i></i> <span>Not filled</span> <b>'+(total-filled)+'</b></span></div>','','team-status')+'</div>'+
 block('By university',empty(),'','university')+'<div class="host-overview-profile">'+block('Birth year',empty(),'','profile')+block('Field of study',empty(),'','profile')+
 card('<h3>Demographics</h3><div class="host-overview-demographics"><section><h4>City</h4>'+empty()+'</section><section><h4>Gender</h4>'+empty()+'</section></div>','host-overview-card is-demographics')+'</div>';
}
function hostShareMarkup(){
 const entries=s.c.localOrganizerInvites||[];
 const form='<form id="host-share-form" class="stack"><h3>Invite an organizer</h3><div class="row"><input id="hostShareEmail" type="email" aria-label="Email address" placeholder="Email address" required maxlength="254"><select id="hostShareRole" aria-label="Role"><option>Admin</option><option selected>Write</option><option>Read</option></select><button type="submit" id="hostShareButton" class="btn primary" disabled>Save demo invitation</button></div><p class="small muted">Invitations stay in this browser. No email is sent and no access is granted.</p></form>';
 const organizers='<h3>Organizers · '+(1+entries.length)+'</h3><p><span data-no-i18n>'+esc(s.c.org)+'</span> · <span>Owner</span></p>'+entries.map(x=>'<div class="host-share-entry row"><span data-no-i18n>'+esc(x.email)+'</span> · <span>'+esc(x.role)+'</span> · <span>Pending</span></div>').join('');
 const roles='<h3>Roles</h3><dl><dt>Admin</dt><dd>Full access: edit contest, manage rounds, judge, post announcements and manage access.</dd><dt>Write</dt><dd>Post announcements, pin/moderate discussions, view and score submissions. Can’t change settings or access.</dd><dt>Read</dt><dd>View dashboard, stats and submissions only — no editing.</dd></dl>';
 return '<div class="modalback"><section class="card modal host-share-modal stack" role="dialog" aria-modal="true" aria-labelledby="host-share-title"><div class="titleline"><h2 id="host-share-title">Manage access</h2><button type="button" class="btn" data-a="close-dialog" aria-label="Close">×</button></div><p class="muted">Invite people to the organizing team and set their permissions</p>'+card(form)+card(organizers)+card(roles)+'</section></div>';
}
function hostShareSubmit(){
 if(s.page!=='host'||s.role!=='organizer'||dialog!=='host-share')return;
 const email=input('hostShareEmail').trim(),role=input('hostShareRole');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!['Admin','Write','Read'].includes(role))return;
 const entries=s.c.localOrganizerInvites||[];
 if(entries.some(x=>x.email.toLowerCase()===email.toLowerCase()))return toast('This email is already on the list.');
 s.c.localOrganizerInvites=[...entries,{email,role}];toast('Demo invitation saved. Nothing was sent.');render();
}

const hostInfoPanes=[['basic','Basic info'],['team','Team &amp; conditions'],['rounds','Rounds'],['prizes','Prizes &amp; organizers']];
let hostInfoEdit=null,hostInfoOwner=null,hostInfoBaseline=null,hostInfoDrag=null;
const hostInfoActive=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='info';
const hostInfoPane=()=>hostInfoPanes.some(([k])=>k===s.hostInfo)?s.hostInfo:'basic';
const hostInfoDetailKeys=['createCategory','createSubcategory','createType','createLocation','createDateStart','createDateStartTime','createDateEnd','createDateEndTime','createAppStart','createAppStartTime','createAppEnd','createAppEndTime','createBooklet','createFB','createIG','createSite'];
const hostInfoImages=c=>Array.isArray(c.banners)&&c.banners.length?c.banners.slice(0,5):c.banner?[c.banner]:[];
const hostInfoData=c=>JSON.parse(JSON.stringify({title:c.title||'',org:c.org||'',desc:c.desc||'',min:c.min??null,max:c.max??null,details:c.details||{},banners:hostInfoImages(c),rounds:c.rounds||[],prizes:c.prizes||[],contacts:c.contacts||[]}));
function hostInfoDraft(){if(hostInfoOwner!==s.c){hostInfoOwner=s.c;hostInfoEdit=null;hostInfoBaseline=null;}if(!hostInfoEdit){hostInfoBaseline=hostInfoData(s.c);hostInfoEdit=JSON.parse(JSON.stringify(hostInfoBaseline));}return hostInfoEdit;}
const hostInfoChanged=()=>!fixtureEqual(hostInfoDraft(),hostInfoBaseline);
function hostInfoRead(){
 const f=$('#host-info-form'),v=hostInfoDraft();
 if(!f)return v;
 for(const e of $$('#host-info-form [data-create-date-text]'))creatorDateSync(e,false,'deleteContentBackward');
 const value=(id,alt='')=>f.querySelector('#'+id)?.value??alt, d=v.details;
 if(hostInfoPane()==='basic'){
  v.title=value('hostCompTitle',v.title);v.org=value('hostCompOrg',v.org);v.desc=value('hostCompDesc',v.desc);
  for(const k of hostInfoDetailKeys)if(f.querySelector('#'+k))d[k]=value(k);
  d.createSubcategories=d.createCategory?[...f.querySelectorAll('[name=createSubcategories]:checked')].map(x=>x.value):[];
  if(!d.createSubcategories.length&&d.createSubcategory)d.createSubcategories=[d.createSubcategory];
 }else if(hostInfoPane()==='team'){
  for(const [k,id] of [['min','settingMin'],['max','settingMax']]){const x=value(id,String(v[k]??''));v[k]=x.trim()?Number(x):null;}
  d.createHost=f.querySelector('[name=createHost]:checked')?.value||'';
  d.audience=[...f.querySelectorAll('[name=createAudience]:checked')].map(e=>e.value);
 }else if(hostInfoPane()==='rounds'){
  v.rounds=v.rounds.map((r,i)=>{const x={...r,name:value('cRoundName'+i,r.name||''),desc:value('cRoundDesc'+i,r.desc||'')};for(const k of ['cRoundStart','cRoundEnd'])for(const end of ['','Time']){const id=k+i+end;x[id]=value(id,r[id]||'');}return x;});
 }else{
  v.prizes=v.prizes.map((p,i)=>({...p,name:value('cPrizeName'+i,p.name||''),desc:value('cPrizeDesc'+i,p.desc||'')}));
  v.contacts=v.contacts.map((p,i)=>({...p,name:value('cContactName'+i,p.name||''),role:value('cContactRole'+i,p.role||''),social:value('cContactSocial'+i,p.social||'')}));
 }
 return v;
}
function hostInfoReindex(row,from,to){
 const x={...row};for(const name of ['cRoundStart','cRoundEnd'])for(const suff of ['','Time']){const a=name+from+suff,b=name+to+suff;if(a!==b&&Object.hasOwn(x,a)){x[b]=x[a];delete x[a];}}
 return x;
}
const hostInfoRoundsLocked=()=>!!(s.team.advanced||s.team.submitted||s.team.awarded||Object.keys(s.team.phases||{}).length||Object.keys(s.c.phaseSettings||{}).length||s.c.roundOpen||s.c.roundInstructions||s.c.roundGuideURL||s.c.roundRuleItems);
function hostInfoModify(group,action,index=-1,to=-1){
 if(!['rounds','prizes','contacts','banners'].includes(group))return false;
 const v=hostInfoDraft(),list=v[group];
 if(group==='rounds'&&action!=='add'&&hostInfoRoundsLocked()){toast('Rounds with activity cannot be removed or reordered.');return false;}
 if(action==='add'&&group!=='banners'&&list.length<30){list.push({});return true;}
 if(index<0||index>=list.length)return false;
 if(action==='drop'){
  list.splice(index,1);
  if(group==='rounds')for(let i=index;i<list.length;i++)list[i]=hostInfoReindex(list[i],i+1,i);
  return true;
 }
 if(action==='move'&&group==='rounds'&&to>=0&&to<list.length&&to!==index){
  const indexed=list.map((r,i)=>({r,i})), [hit]=indexed.splice(index,1);indexed.splice(to,0,hit);
  v.rounds=indexed.map(({r,i},pos)=>hostInfoReindex(r,i,pos));return true;
 }
 return false;
}
function hostInfoValidation(v){
 const d=v.details,p=hostInfoPane();
 const inverted=(a,b,at,bt)=>!!(a&&b&&a+'T'+(at||'23:59')>b+'T'+(bt||'23:59'));
 if(p==='basic'&&(!v.title.trim()||!v.org.trim()||!v.desc.trim()))return 'Complete the required fields.';
 if(p==='team'&&!createPreviewSizeValid(v.min,v.max))return teamSizeInRange(v.min)&&teamSizeInRange(v.max)?'Minimum team size cannot exceed maximum team size.':'Team size must be a whole number from 1 to 10.';
 if(registrationWindowInvalid(d))return registrationWindowError;
 if(inverted(d.createDateStart,d.createDateEnd,d.createDateStartTime,d.createDateEndTime)||inverted(d.createAppStart,d.createAppEnd,d.createAppStartTime,d.createAppEndTime)||v.rounds.some((r,i)=>inverted(r['cRoundStart'+i],r['cRoundEnd'+i],r['cRoundStart'+i+'Time'],r['cRoundEnd'+i+'Time'])))return 'End date must be on or after the start date.';
 if([d.createBooklet,d.createFB,d.createIG,d.createSite,...v.contacts.map(c=>c.social)].some(url=>url&&!hostRegLink(url)))return 'Enter a valid HTTP or HTTPS registration URL.';
 if(v.contacts.some(x=>(x.name||x.role||x.social||x.avatar)&&(!String(x.name||'').trim()||!x.social)))return 'A name and a social link are required for each organizer.';
 return '';
}
function hostInfoSave(){
 const f=$('#host-info-form');
 if(f?.reportValidity&&!f.reportValidity())return false;
 const v=hostInfoRead();
 if($$('#host-info-form [data-create-date-text]').some(e=>e.value.trim()&&!creatorDateISO(e.value))){toast(creatorDateMessage);return false;}
 const message=hostInfoValidation(v);if(message){if(message===registrationWindowError)creatorShowRegistrationWindowError(v.details,true);toast(message);return false;}
 if(!hostInfoChanged())return false;
 const published=s.c;
 const merged=fixtureMerge(hostInfoBaseline,v,hostInfoData(published));
 const fields={...merged,title:merged.title.trim(),org:merged.org.trim(),desc:merged.desc.trim(),banner:merged.banners[0]||''};
 const deadlineChanged=['createAppStart','createAppEnd','createAppStartTime','createAppEndTime'].some(k=>(published.details?.[k]||'')!==(fields.details[k]||''));
 if(deadlineChanged)fields.authoredRegistrationSchedule=true;
 const changedEnd=(published.details?.createDateEnd||'')!==(fields.details.createDateEnd||'')||(published.details?.createDateEndTime||'')!==(fields.details.createDateEndTime||'');
 if(changedEnd&&fields.details.createDateEnd)fields.ends=createDateLabel(fields.details.createDateEnd)+' · '+(fields.details.createDateEndTime||'23:59');
 Object.assign(published,fields);
 s.audit=false;s.rehearsal=null;hostInfoEdit=null;toast('Changes saved.');return true;
}
function hostInfoSubcategories(d){
 const native=createCategoryDetails(d.createCategory);
 const selected=[...(d.createSubcategories||[]),d.createSubcategory].filter(Boolean);
 if(!selected.some(x=>!native.includes(x)))return createSubcategoryField(d).replace('id="createSubcategory" required','id="createSubcategory"');
 const values=[...new Set([...native,...selected])];
 return '<div class="creator-subcategory">'+createSelect('createSubcategory','Sub-category *',d.createSubcategory||selected[0],[['','Select sub-categories'],...values.map(x=>[x,x])])+'</div>';
}
function hostInfoChoice(id,heading,choices,selected,kind){
 return '<fieldset class="creator-choice host-info-choice-group"><legend class="label">'+esc(heading)+'</legend><div class="row">'+choices.map(([stored,label],i)=>'<label class="choice"><input type="'+kind+'" name="'+id+'" id="'+id+i+'" value="'+esc(stored)+'"'+(selected?.includes(stored)?' checked':'')+'><span>'+esc(label)+'</span></label>').join('')+'</div></fieldset>';
}
function hostCompetitionInfo(){
 const v=hostInfoDraft(),d=v.details,pane=hostInfoPane();
 const subnav='<nav class="row host-info-tabs" aria-label="Competition information sections">'+hostInfoPanes.map(([k,n])=>'<button type="button" class="btn host-info-tab" data-a="host-info:'+k+'" aria-pressed="'+(pane===k)+'"'+(pane===k?' aria-current="page"':'')+'>'+n+'</button>').join('')+'</nav>';
 const add=(group,label)=>btn('host-info-add:'+group,label,'host-info-add');
 const del=(group,i)=>'<button type="button" class="btn icon host-info-delete" aria-label="Delete" data-a="host-info-drop:'+group+'.'+i+'"'+(group==='rounds'&&hostInfoRoundsLocked()?' disabled':'')+'>×</button>';
 const fieldDate=(rows,val)=>createDatePair(rows,val);
 const link=(id,label,placeholder)=>createText(id,label,d[id],{type:'url',placeholder});
 const title='<div class="host-info-heading"><h2>Competition info</h2><p class="muted">Edit the competition\'s general info and its rounds (description, dates) here.</p></div>';
 let inner='';
 if(pane==='basic'){
  const cat=[...new Set([...createCategoryIDs(d.createCategory),d.createCategory].filter(Boolean))],kind=[...new Set([...catalog,d.createType].filter(Boolean))];
  inner=createText('hostCompTitle','Competition Title',v.title,{max:255,required:true,placeholder:'e.g., Bản Linh Marketer 11'})+createText('hostCompOrg','Organization',v.org,{max:255,required:true,placeholder:'e.g., National Economics University'})+
   createText('hostCompDesc','Description',v.desc,{type:'textarea',max:5000,required:true,placeholder:'Describe your competition...'})+
   '<div class="stack tight"><b class="label">Banner Image</b><div class="host-info-gallery">'+v.banners.map((src,i)=>'<div class="host-info-cover"><img alt="" src="'+esc(src)+'">'+del('banners',i)+'</div>').join('')+
   (v.banners.length<5?'<label class="host-info-gallery-add banner-placeholder" for="hostInfoCover">▧<br><span>Upload image</span><input type="file" id="hostInfoCover" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden></label>':'')+'</div><p class="small muted">Up to 5 images. The first one is the main image.</p></div>'+
   '<div class="form-grid creator-category-grid">'+createSelect('createCategory','Competition Category *',d.createCategory,[['','Select category'],...cat.map(k=>[k,k])])+hostInfoSubcategories(d)+createSelect('createType','Competition Type *',d.createType,[['','Select competition type'],...kind.map(k=>[k,k])])+'</div>'+
   createLocationField(d.createLocation)+fieldDate([['createDateStart','Start Date *'],['createDateEnd','End Date *'],['createAppStart','Application Start Date *'],['createAppEnd','Application Deadline *']],d)+
   link('createBooklet','Booklet URL (optional)','https://')+'<div class="stack tight"><b class="label">Social Media</b>'+link('createFB','Facebook URL','https://facebook.com/')+link('createIG','Instagram URL','https://instagram.com/')+link('createSite','Website URL','https://')+'<p class="small muted">At least 1/3 social media is required.</p></div>';
 }else if(pane==='team'){
  const audiences=['High School Student','University Student','Professional'];
  const selected=d.audience||['createAudience0','createAudience1','createAudience2'].flatMap((x,i)=>d[x]?[audiences[i]]:[]);
  inner='<h3>Team Settings</h3><div class="form-grid">'+field('settingMin','Min Team Size',v.min,teamSettingsInput)+field('settingMax','Max Team Size',v.max,teamSettingsInput)+'</div>'+
  hostInfoChoice('createHost','Host Type',[['Student Organization / University','Student Org'],['Company / Corporate / NGO','Company']],[d.createHost],'radio')+
  hostInfoChoice('createAudience','Open To',audiences.map(x=>[x,x]),selected,'checkbox')+ '<div class="row">'+btn('reg-toggle',s.c.reg?'Close registration':'Open registration')+'</div>';
 }else if(pane==='rounds'){
  const locked=hostInfoRoundsLocked();
  inner='<h3>Rounds</h3>'+v.rounds.map((r,i)=>card('<div class="titleline"><b class="row"><span class="btn icon host-info-grip" tabindex="0" role="button" aria-label="Drag to reorder round" aria-disabled="'+locked+'" '+(locked?'':'draggable="true"')+' data-host-round-drag="'+i+'">⠿</span><span>'+esc('Round '+(i+1))+'</span></b><div class="row">'+
   '<button type="button" class="btn icon" aria-label="Move round up" data-a="host-info-move:'+i+'.'+(i-1)+'"'+(!i||locked?' disabled':'')+'>↑</button><button type="button" class="btn icon" aria-label="Move round down" data-a="host-info-move:'+i+'.'+(i+1)+'"'+(i+1===v.rounds.length||locked?' disabled':'')+'>↓</button>'+del('rounds',i)+'</div></div>'+
   createText('cRoundName'+i,'Round Name',r.name,{max:255,placeholder:'e.g., Ideation Round'})+createText('cRoundDesc'+i,'Description',r.desc,{max:5000,type:'textarea',placeholder:'Describe this round...'})+
   fieldDate([['cRoundStart'+i,'Start Date'],['cRoundEnd'+i,'End Date']],r),'stack creator-round-card host-info-round').replace('<section class="card','<section data-host-round-row="'+i+'" class="card')).join('')+add('rounds','Add Round');
 }else{
  inner='<h3>Prizes</h3>'+v.prizes.map((q,i)=>card(del('prizes',i)+createText('cPrizeName'+i,'Prize Title',q.name,{max:255,placeholder:'e.g., First Prize'})+createText('cPrizeDesc'+i,'Prize Description',q.desc,{max:1500,type:'textarea'}),'stack creator-prize-card')).join('')+add('prizes','Add Prize')+
   '<h3>Organizers</h3><p class="small muted">Add people behind the competition</p>'+v.contacts.map((x,i)=>'<section class="card stack creator-contact-card"><div class="titleline"><b>Contact <span data-no-i18n>'+String(i+1)+'</span></b>'+del('contacts',i)+'</div><div class="create-contact"><div class="creator-contact-photo"><label class="label" for="hostInfoAvatar'+i+'">Avatar</label><label class="avatar creator-avatar" for="hostInfoAvatar'+i+'">'+(x.avatar?'<img src="'+esc(x.avatar)+'" alt="">':creatorPreviewIcon('camera',19))+'<input type="file" id="hostInfoAvatar'+i+'" accept="image/png,image/jpeg,image/webp,image/gif"></label></div>'+createText('cContactName'+i,'Name *',x.name,{max:255,placeholder:'Full name'})+createText('cContactRole'+i,'Role (optional)',x.role,{max:255,placeholder:'e.g., Organizer'})+'</div>'+
   createText('cContactSocial'+i,'Social / Profile URL',x.social,{type:'url',placeholder:'https://linkedin.com/in/...'})+'<p class="small muted">A social link is required.</p></section>').join('')+add('contacts','Add Contact');
 }
 return '<section class="host-info-editor" data-host-info-pane="'+pane+'">'+title+subnav+'<form id="host-info-form" class="stack" novalidate>'+card(inner,'stack host-info-fields')+'<div class="row host-info-actions"><button type="button" class="btn" data-a="host-info-discard"'+(!hostInfoChanged()?' disabled':'')+'>Discard changes</button><button class="btn primary" id="host-info-save" type="submit"'+(!hostInfoChanged()?' disabled':'')+'>Save changes</button></div></form></section>';
}
function hostInfoSync(){
 const dirty=hostInfoChanged(), saveButton=$('#host-info-save'), reset=$('[data-a=host-info-discard]');
 if(saveButton)saveButton.disabled=!dirty;
 if(reset)reset.disabled=!dirty;
}
function hostInfoUpdate(e){
 if(!hostInfoActive()||!e.target?.closest?.('#host-info-form'))return;
 const el=e.target,id=el.id,v=hostInfoDraft(),isCategory=id==='createCategory'&&e.type==='change';
 const files=el.type==='file'&&e.type==='change'?[...(el.files||[])]:[];
 if(files.length){
  const current=s.c,working=v,index=id.startsWith('hostInfoAvatar')?Number(id.slice('hostInfoAvatar'.length)):-1;
  const available=index>=0?1:Math.max(0,5-v.banners.length);
  const used=[...v.banners,...v.contacts.map(c=>c.avatar||'')].reduce((n,x)=>n+String(x).length,0);
  let max=2400000-used;
  Promise.all(files.slice(0,available).map(file=>{
   if(!/^image\/(?:png|jpeg|webp|gif)$/.test(file.type)||file.size>750000||Math.ceil(file.size*4/3)>max)return null;
   max-=Math.ceil(file.size*4/3);
   return new Promise(resolve=>{const read=new FileReader();read.onload=()=>resolve(/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(String(read.result))?read.result:null);read.onerror=()=>resolve(null);read.readAsDataURL(file);});
  })).then(values=>{
   if(!hostInfoActive()||s.c!==current||working!==hostInfoEdit)return;
   const imgs=values.filter(Boolean);hostInfoRead();
   if(index>=0&&v.contacts[index]&&imgs[0])v.contacts[index].avatar=imgs[0];else if(index<0)v.banners.push(...imgs);
   if(imgs.length!==files.length)toast('Choose a PNG, JPG, WEBP or GIF image under 750 KB.');
   render();
  });return;
 }
 if(el.hasAttribute?.('data-create-date-native'))creatorDateSync(el,true);
 else if(el.dataset?.createDateText)creatorDateSync(el,false,e.inputType);
 const fieldCount=el.parentElement?.querySelector?.('[data-count-for="'+id+'"]');if(fieldCount)fieldCount.textContent=el.value.length+'/'+el.maxLength;
 if(el.name==='createSubcategories'){
  const values=$$('#host-info-form [name=createSubcategories]:checked').map(x=>x.value);
  const select=$('#createSubcategory'),caption=$('#creator-subcategory-selected');
  if(select)select.value=values[0]||'';
  if(caption)caption.textContent=values.join(', ')||'Select sub-categories';
 }
 if(id==='create-location-find'){creatorFilterLocations(el);return;}
 hostInfoRead();
 if(/^createApp(?:Start|End)(?:Text|Time)?$/.test(id))creatorShowRegistrationWindowError(v.details);
 if(isCategory){v.details.createSubcategory='';v.details.createSubcategories=[];render();return;}
 hostInfoSync();
}
function hostInfoAction(a,val){
 if(!hostInfoActive())return false;
 if(a==='host-info'&&hostInfoPanes.some(([k])=>k===val)){
  if(hostInfoPane()!==val){hostInfoRead();s.hostInfo=val;render();document.querySelector('.host-info-tabs [data-a="host-info:'+val+'"]')?.focus({preventScroll:true});}
  return true;
 }
 if(a==='host-info-discard'){hostInfoEdit=null;render();return true;}
 if(a==='create-location'){
  const el=$('#createLocation'),i=Number(val),values=creatorLocationValues();if(el&&Number.isInteger(i)&&i>=0&&i<values.length){el.value=values[i];hostInfoRead();render();$('#create-location-trigger')?.focus();}return true;
 }
 if(a==='create-calendar'){creatorOpenCalendar(val);return true;}
 if(a==='host-info-add'||a==='host-info-drop'||a==='host-info-move'){
  const [k,n]=String(val).split('.');
  if(a==='host-info-move')hostInfoModify('rounds','move',+k,+n);
  else hostInfoModify(k,a==='host-info-add'?'add':'drop',+n);
  render();return true;
 }
 return false;
}
document.addEventListener('input',hostInfoUpdate);
document.addEventListener('change',hostInfoUpdate);
document.addEventListener('dragstart',e=>{const grip=e.target?.closest?.('[data-host-round-drag][draggable=true]');if(!hostInfoActive()||!grip||hostInfoRoundsLocked())return;hostInfoDrag=Number(grip.dataset.hostRoundDrag);e.dataTransfer?.setData('text/plain',String(hostInfoDrag));});
document.addEventListener('dragover',e=>{if(hostInfoDrag!==null&&e.target?.closest?.('[data-host-round-row]'))e.preventDefault();});
document.addEventListener('drop',e=>{const row=e.target?.closest?.('[data-host-round-row]');if(hostInfoDrag===null||!row||!hostInfoActive())return;e.preventDefault();const i=hostInfoDrag;hostInfoDrag=null;if(hostInfoModify('rounds','move',i,Number(row.dataset.hostRoundRow)))render();});
document.addEventListener('dragend',()=>{hostInfoDrag=null;});

function host(){
 const c=s.c,t=s.team;
 const tab=adminTabs.some(x=>x[0]===s.tab)?s.tab:'overview';
 let main='',side='';
 if(tab==='overview'){
 main=hostOverviewMarkup(c,t);
 side=btn('ai:rehearse','✦ Diễn tập cuộc thi','ghost');
 }else if(tab==='registration'){
 main=hostRegistrationEditor();
 side=btn('ai:setup','✦ Rà điều kiện đăng ký','ghost');
 }else if(tab==='teams'&&multiPhases(c)){
 main=phaseHostView();
 }else if(tab==='teams'){
 const q=s.hostRound||'all';
 const segment=hostRosterRoundSelector(q);
 const phase=hostRoundWorkflowMarkup(q,segment);
 main=hostRosterMetrics(q)+card(phase,'round-panel stack')+hostRosterView(q);
 side=q==='build'?btn('ai:review','✦ Rà bài theo tiêu chí','ghost')+btn('ai:rehearse','✦ Diễn tập quyền nộp bài','ghost'):btn('ai:support','✦ Hàng chờ hỗ trợ','ghost');
 }else if(tab==='notices'){
 main='<section class="host-ops host-ops-notices"><div class="host-ops-head notice-admin-head"><div><h2>Announcements</h2><p>Edit, pin, or delete competition announcements.</p></div>'+btn('announcement-new',hostRosterIcon('plus')+'<span>Post new announcement</span>','primary')+'</div>'+announcementAdminCards()+'</section>';
 side=guide('support','Xử lý khi nhiều đội báo vướng','Gom tình huống, không tự xác nhận bài nộp hay gửi lời nhắc.');
 }else if(tab==='certificate'){
 main=setupCertificateView();
 }else if(tab==='survey'){
 main=setupFeedbackView();
 side=guide('summary','Tóm tắt phản hồi','Thấy bằng chứng và duyệt việc cần theo dõi; không tự tuyên bố xu hướng.');
 }else{
 main=hostCompetitionInfo();
 side=btn('ai:setup','✦ Đối chiếu thể lệ','ghost')+btn('ai:rehearse','✦ Diễn tập luồng thi','ghost');
 }
 return '<div class="admin-grid">'+hostNavMarkup(tab)+'<div class="stack admin-work host-work-'+tab+'">'+main+(side?'<div class="host-ai row" aria-label="Trợ lý AI mô phỏng">'+side+'</div>':'')+'</div></div>';
}


// Organizer announcement composer. All writes are local to this rehearsal.
let announcementDraft = null;
const announcementAudiences = Object.freeze([
 ['everyone','Everyone'],['round','By round'],['status','By status'],['teams','Pick teams'],['participants','Pick participants']
]);
const announcementStoredRecords = () => Array.isArray(s.announcements) ? s.announcements : [];
const announcementFind=id=>announcementStoredRecords().find(n=>n.id===id);
const announcementHasPosted=n=>Boolean(n&&Date.parse(n.sendAt)<=Date.now());
const announcementAdminHere=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='notices';
let announcementDeleteId='';
function announcementTargets(a, t=s.team, c=s.c) {
 if(a==='round')return [['reg','Registration'],...(multiPhases(c)?authoredPhases(c).map(p=>[p.key,p.name]):[['build',authoredRoundName(c)]])];
 if(a==='status')return [['registered','Registered'],['not-registered','Not registered']];
 if(a==='teams'&&t.form)return [['team',t.name||'Team']];
 if(a==='participants'&&t.form)return [['participant','Team leader']];
 return [];
}
function announcementMatches(a,k,t=s.team) {
 if(!t.form) return false;
 switch(a){
  case 'everyone': return true;
  case 'round': return k==='reg'||(k==='build'?!!t.advanced:phaseEntered(phaseByKey(k),t));
  case 'status': return k==='registered'?!!t.registered:k==='not-registered'&&!t.registered;
  case 'teams': return k==='team';
  case 'participants': return k==='participant';
  default: return false;
 }
}
function announcementReach(d,t=s.team){
 return d.audience==='participants'&&announcementMatches(d.audience,d.target,t)
  ? [1,1]:announcementMatches(d.audience,d.target,t)?[1,t.size]:[0,0];
}
const newAnnouncementDraft = () => ({
 title:'',message:'',audience:'everyone',target:'',channel:'hustly',pinned:false,
 when:'now',sendLocal:'',images:[],error:''
});
function announcementSchedule(local){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(local||''))return NaN;
 const stamp=Date.parse(local+'+07:00');
 if(!Number.isFinite(stamp))return NaN;
 const normalized=new Date(stamp+7*60*60*1000).toISOString();
 return normalized.slice(0,local.length)===local?stamp:NaN;
}
function announcementValidate(d, now=Date.now(), pinned=announcementStoredRecords().filter(x=>x.pinned&&x.id!==d?.editId).length) {
 if(!d||typeof d.title!=='string'||!d.title.trim()||d.title.length>200)return 'Enter a title (up to 200 characters).';
 if(typeof d.message!=='string'||!d.message.trim()||d.message.length>5000)return 'Enter a message (up to 5000 characters).';
 if(!Array.isArray(d.images)||d.images.length>6)return 'Add up to 6 JPG or PNG images.';
 if(d.pinned&&pinned>=3)return 'Only 3 announcements can be pinned.';
 if(d.editId&&Date.parse(announcementFind(d.editId)?.sendAt)<=now)return '';
 if(!announcementAudiences.some(([k])=>k===d.audience))return 'Choose who receives this announcement.';
 if(d.audience!=='everyone'&&!announcementTargets(d.audience).some(([k])=>k===d.target))return 'Select who receives this announcement.';
 if(d.when==='schedule'&&!(announcementSchedule(d.sendLocal)>now))return 'Choose a future send time.';
 return '';
}
function announcementCreate(d, now=Date.now(), id) {
 const error=announcementValidate(d,now);if(error)return {ok:false,error};
 const sharedId=id||(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():'notice-'+now+'-'+Math.random().toString(36).slice(2,10));
 const old=d.editId?announcementFind(d.editId):null;
 if(old&&Date.parse(old.sendAt)<=now)return {ok:true,record:{...old,title:d.title.trim(),message:d.message.trim(),pinned:!!d.pinned,images:d.images.slice()}};
 const sendAt=d.when==='schedule'?announcementSchedule(d.sendLocal):now;
 return {ok:true,record:{id:sharedId,title:d.title.trim(),message:d.message.trim(),audience:d.audience,target:d.audience==='everyone'?'':d.target,channel:d.channel==='email'?'email':'hustly',pinned:!!d.pinned,createdAt:old?.createdAt||new Date(now).toISOString(),sendAt:new Date(sendAt).toISOString(),images:d.images.slice()}};
}
function announcementTab(key,label,on,action){
 return '<button type="button" class="notice-seg" role="tab" aria-selected="'+on+'" data-a="'+action+':'+key+'">'+label+'</button>';
}
// pass6 scoped announcements parity
const noticeVI=(en,vi)=>hostRegVI()?vi:en;
function noticeCountsLabel(teams,participants) {
 return teams+noticeVI(' teams',' đội')+' · '+participants+noticeVI(' participants',' thí sinh');
}
function announcementComposer(){
 if(!announcementDraft)announcementDraft=newAnnouncementDraft();
 const d=announcementDraft, count=announcementReach(d), options=announcementTargets(d.audience), images=d.images;
 const picker=d.audience==='everyone'?'':options.length?'<div class="row notice-targets">'+options.map(([k,v])=>btn('announcement-target:'+k,esc(v),'notice-target').replace(' data-a=',' aria-pressed="'+(k===d.target)+'" data-a=')).join('')+'</div>':'<p class="small muted">No recipients to pick yet.</p>';
 const localNote=d.channel==='email'?'<p class="small muted notice-local-email">Email is not sent by this preview.</p>':'';
 const disabled=announcementValidate(d)?' disabled':'', posted=announcementHasPosted(d.editId&&announcementFind(d.editId));
 return '<form id="notice-composer-form" class="stack">'+(posted?'<p class="small muted">Updating this announcement does not send it again.</p>':'<fieldset class="stack"><legend>'+noticeVI('Send to','Gửi tới')+'</legend><div class="row notice-segments" role="tablist" aria-label="Send to">'+announcementAudiences.map(([k,v])=>announcementTab(k,noticeVI(v,{everyone:'Tất cả',round:'Theo vòng',status:'Theo trạng thái',teams:'Chọn đội',participants:'Chọn thí sinh'}[k]),k===d.audience,'announcement-audience')).join('')+'</div>'+picker+'<p class="small muted notice-reach">'+noticeVI('Will reach','Sẽ gửi tới')+' <strong>'+noticeCountsLabel(...count)+'</strong></p>'+'</fieldset>')+
 '<div><label class="label" for="noticeTitle">Title</label><input id="noticeTitle" name="noticeTitle" type="text" required maxlength="200" value="'+esc(d.title)+'" placeholder="'+noticeVI('E.g. The semi-final brief is out','VD: Đề bài vòng bán kết đã có')+'"><p id="notice-title-count" class="small muted notice-count">'+d.title.length+'/200</p></div>'+
 '<div><label class="label" for="noticeMessage">Message</label><textarea id="noticeMessage" name="noticeMessage" required maxlength="5000" placeholder="'+noticeVI('Write the announcement...','Viết nội dung thông báo...')+'">'+esc(d.message)+'</textarea><p id="notice-message-count" class="small muted notice-count">'+d.message.length+'/5000</p></div>'+
 '<fieldset class="stack"><legend>Image <span class="small muted">'+images.length+'/6</span></legend><div class="notice-images">'+images.map((im,i)=>'<div><img src="'+esc(im)+'" alt="">'+btn('announcement-image-remove:'+i,'×','notice-remove-image')+'</div>').join('')+(!images.length?'':'')+'</div><input id="noticeImages" type="file" accept="image/jpeg,image/png" multiple hidden>'+btn('announcement-image-pick','Add image','',images.length>=6)+'<p class="small muted">6 images max · JPG, PNG</p></fieldset>'+
 (posted?'':'<fieldset class="stack"><legend>Channel</legend><div role="radiogroup" class="notice-channels"><label class="notice-option"><input type="radio" name="noticeChannel" value="hustly"'+(d.channel==='hustly'?' checked':'')+'><span><b>hustly only</b><small class="muted">'+noticeVI('Shows in the Announcements tab and the notification bell','Hiện trong tab Thông báo và chuông thông báo')+'</small></span></label><label class="notice-option"><input type="radio" name="noticeChannel" value="email"'+(d.channel==='email'?' checked':'')+'><span><b>hustly + Email</b><small class="muted">'+noticeVI('Also emails the recipients','Gửi thêm email tới người nhận')+'</small></span></label></div>'+localNote+'</fieldset>')+
 '<fieldset class="stack"><legend>'+noticeVI('Options','Tuỳ chọn')+'</legend><label class="notice-option"><span><b>Pin announcement</b><small class="muted">'+noticeVI('Always shown at the top (3 max)','Luôn hiện ở đầu danh sách (tối đa 3)')+'</small></span><input type="checkbox" name="noticePinned"'+(d.pinned?' checked':'')+'></label></fieldset>'+
 (posted?'':'<fieldset class="stack"><legend>'+noticeVI('Send time','Thời điểm gửi')+'</legend><div class="row notice-segments" role="tablist" aria-label="Send time">'+announcementTab('now','Now',d.when==='now','announcement-when')+announcementTab('schedule',noticeVI('Schedule','Hẹn giờ'),d.when==='schedule','announcement-when')+'</div>'+
 (d.when==='schedule'?'<label class="label" for="noticeSendAt">Send at</label><input id="noticeSendAt" name="noticeSendAt" type="datetime-local" required value="'+esc(d.sendLocal)+'"><p class="small muted">Time zone: Asia/Bangkok (GMT+7)</p>':'')+'</fieldset>')+
 '<p id="notice-error" class="small notice-error" role="status"'+(d.error?'':' hidden')+'>'+esc(d.error)+'</p><div class="row notice-compose-footer">'+btn('announcement-cancel','Cancel')+'<button id="notice-submit" class="btn primary" type="submit"'+disabled+'>'+(d.editId?'Save changes':d.when==='schedule'?'Schedule announcement':'Post announcement')+'</button></div></form>';
}
function announcementDialog(){
 const title=announcementDraft?.editId?noticeVI('Edit announcement','Sửa thông báo'):noticeVI('Post announcement','Đăng thông báo');
 return '<div class="modalback"><div class="card modal notice-composer-modal" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="titleline notice-compose-head"><h2>'+title+'</h2>'+btn('announcement-cancel','×','notice-close').replace(' data-a=',' aria-label="Close" data-a=')+'</div>'+announcementComposer()+'</div></div>';
}
function announcementAdminCards(){
 const all=announcementStoredRecords().slice().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||Date.parse(b.createdAt)-Date.parse(a.createdAt));
 const scheduled=all.filter(n=>!announcementHasPosted(n)), posted=all.filter(announcementHasPosted), state=s.announcementAdminFilter||'all';
 const showing=state==='scheduled'?scheduled:state==='posted'?posted:all;
 const oldNotices=s.notices||[], legacy=state==='scheduled'?[]:oldNotices;
 const counts={all:all.length+oldNotices.length,posted:posted.length+oldNotices.length,scheduled:scheduled.length};
 const tabs='<div class="row notice-admin-tabs" role="tablist" aria-label="Filter announcements">'+[['all','All'],['posted','Sent'],['scheduled','Scheduled']].map(([k,label])=>announcementTab(k,'<span>'+noticeVI(label,{all:'Tất cả',posted:'Đã gửi',scheduled:'Đã lên lịch'}[k])+' · '+counts[k]+'</span>',state===k,'announcement-list-filter')).join('')+'</div>';
 const date=new Intl.DateTimeFormat(window.hustlyLanguage?.locale==='vi'?'vi-VN':'en-GB',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'});
 const records=showing.map(n=>{
   const sent=announcementHasPosted(n), key=esc(n.id), stamp=new Date(n.sendAt), timing=Number.isNaN(stamp.getTime())?'':date.format(stamp);
   return card('<div class="titleline"><h3 data-no-i18n>'+esc(n.title)+'</h3><div class="row">'+badge(sent?'Sent':'Scheduled')+(n.pinned?badge('Pinned'):'')+'</div></div><p class="notice-message" data-no-i18n>'+esc(n.message)+'</p><p class="small muted">'+esc(timing)+' · <span>'+esc(announcementAudiences.find(([k])=>k===n.audience)?.[1]||'Everyone')+'</span></p><div class="row notice-record-actions">'+btn('announcement-admin-edit:'+key,'Edit')+btn('announcement-admin-pin:'+key,n.pinned?'Unpin':'Pin')+btn('announcement-admin-delete:'+key,'Delete','danger')+'</div>','notice-record stack tight');
 });
 return tabs+'<div class="stack">'+(records.length||legacy.length?records.concat(legacy.map(x=>card('<p data-no-i18n>'+esc(x)+'</p>'))).join(''):card('<p class="quiet-center muted">'+(state==='scheduled'?'No scheduled announcements.':state==='posted'?'No sent announcements.':noticeVI('No announcements yet.','Chưa có thông báo nào.'))+'</p>','notice-admin-empty'))+'</div>';
}
function announcementDeleteModal(){
 const record=announcementFind(announcementDeleteId);
 return record&&announcementAdminHere()?'<div class="modalback"><div class="card modal stack" role="alertdialog" aria-modal="true" aria-labelledby="delete-announcement-title"><h2 id="delete-announcement-title">Delete announcement?</h2><p data-no-i18n>'+esc(record.title)+'</p><div class="row">'+btn('close-dialog','Cancel')+btn('announcement-admin-delete-confirm','Delete','danger')+'</div></div></div>':'';
}
function announcementRefresh(){
 if(!announcementDraft)return;
 const d=announcementDraft, title=$('#notice-title-count'), message=$('#notice-message-count'), submit=$('#notice-submit'), error=$('#notice-error');
 if(title)title.textContent=d.title.length+'/200';
 if(message)message.textContent=d.message.length+'/5000';
 if(submit)submit.disabled=!!announcementValidate(d);
 if(error){error.hidden=!d.error;error.textContent=d.error;}
}
function announcementAction(a,v){
 if(a==='announcement-new'&&s.role==='organizer'){
  announcementDraft=newAnnouncementDraft();dialog='announcement-new';render();$('#noticeTitle')?.focus();return true;
 }
 if(a==='announcement-list-filter'&&announcementAdminHere()&&['all','posted','scheduled'].includes(v)){
  s.announcementAdminFilter=v;render();document.querySelector('[data-a="announcement-list-filter:'+v+'"]')?.focus();return true;
 }
 if(a.startsWith('announcement-admin-')){
  if(!announcementAdminHere())return true;
  if(a==='announcement-admin-delete-confirm'){
   if(dialog!=='announcement-delete')return true;
   const id=announcementDeleteId;announcementDeleteId='';dialog='';
   s.announcements=announcementStoredRecords().filter(n=>n.id!==id);toast('Announcement deleted.');render();return true;
  }
  if(dialog)return true;
  const item=announcementFind(v);if(!item)return true;
  if(a==='announcement-admin-delete'){announcementDeleteId=item.id;dialog='announcement-delete';render();$('#dialog button')?.focus();}
  else if(a==='announcement-admin-pin'){
   if(!item.pinned&&announcementStoredRecords().filter(n=>n.pinned).length>=3){toast('Only 3 announcements can be pinned.');return true;}
   s.announcements=announcementStoredRecords().map(n=>n.id===item.id?{...n,pinned:!n.pinned}:n);render();
  }else if(a==='announcement-admin-edit'){
   const posted=announcementHasPosted(item);
   announcementDraft={...newAnnouncementDraft(),...item,images:(item.images||[]).slice(),editId:item.id,when:posted?'now':'schedule',sendLocal:posted?'':new Date(Date.parse(item.sendAt)+7*3600000).toISOString().slice(0,16)};
   dialog='announcement-new';render();$('#noticeTitle')?.focus();
  }
  return true;
 }
 if(dialog!=='announcement-new'||!announcementDraft)return false;
 const d=announcementDraft;
 if(a==='announcement-cancel'){announcementDraft=null;dialog='';render();return true;}
 if(a==='announcement-audience'&&announcementAudiences.some(([k])=>k===v)){d.audience=v;d.target='';}
 else if(a==='announcement-target'&&announcementTargets(d.audience).some(([k])=>k===v)){d.target=d.target===v?'':v;}
 else if(a==='announcement-when'&&(v==='now'||v==='schedule')){d.when=v;}
 else if(a==='announcement-image-pick'){ $('#noticeImages')?.click();return true; }
 else if(a==='announcement-image-remove'){d.images=d.images.filter((x,i)=>i!==Number(v));}
 else return false;
 d.error='';render();document.querySelector('[data-a="'+a+':'+v+'"]')?.focus();return true;
}
function announcementFormSubmit(){
 if(s.role!=='organizer'||dialog!=='announcement-new'||!announcementDraft)return false;
 const id=announcementDraft.editId;
 if(id&&(!announcementAdminHere()||!announcementFind(id)))return false;
 const result=announcementCreate(announcementDraft,Date.now(),id);
 if(!result.ok){announcementDraft.error=result.error;announcementRefresh();return false;}
 const scheduled=announcementDraft.when==='schedule';
 s.announcements=id?announcementStoredRecords().map(n=>n.id===id?result.record:n):announcementStoredRecords().concat(result.record);
 announcementDraft=null;
 dialog='';toast(id?'Announcement updated.':scheduled?'Announcement scheduled.':'Announcement posted.');
 return true;
}
if(typeof document!=='undefined'){
 document.addEventListener('input',e=>{
  if(dialog!=='announcement-new'||!announcementDraft)return;
  const d=announcementDraft;
  if(e.target.id==='noticeTitle')d.title=e.target.value;
  else if(e.target.id==='noticeMessage')d.message=e.target.value;
  else if(e.target.id==='noticeSendAt')d.sendLocal=e.target.value;
  else return;
  d.error='';announcementRefresh();
 });
 document.addEventListener('change',async e=>{
  if(dialog!=='announcement-new'||!announcementDraft)return;
  const d=announcementDraft;
  if(e.target.name==='noticeChannel'){d.channel=e.target.value==='email'?'email':'hustly';render();return;}
  if(e.target.name==='noticePinned'){d.pinned=e.target.checked;d.error='';announcementRefresh();return;}
  if(e.target.id!=='noticeImages')return;
  const incoming=Array.from(e.target.files||[]), capacity=6-d.images.length;
  const allowed=incoming.filter(f=>/^image\/(jpeg|png)$/.test(f.type)&&f.size<=250000).slice(0,capacity);
  const images=await Promise.all(allowed.map(f=>new Promise(resolve=>{
    const r=new FileReader();r.onload=()=>resolve(/^data:image\/(jpeg|png);base64,[a-z0-9+/=]+$/i.test(String(r.result))?String(r.result):null);
    r.onerror=()=>resolve(null);r.readAsDataURL(f);
  })));
  if(announcementDraft!==d||dialog!=='announcement-new')return;
  d.images=d.images.concat(images.filter(Boolean)).slice(0,6);
  d.error=allowed.length<incoming.length||images.some(x=>!x)?'Use up to 6 JPG or PNG images (250 KB each in this preview).':'';
  render();
 });
}


function hostModal(kind,inline=false){
 const c=s.c,t=s.team;
 if(kind==='round-picker')return '<h2>Rounds</h2><div class="row">'+btn('hround:all','All')+btn('hround:reg','1 · Registration')+btn('hround:build','2 · Build')+'</div>';
 if(kind==='round-info'){
  const active=s.page==='host'&&hostWorkflowRound();
  if(active){
   const num=(d,t)=>d?d+'T'+t:'—';
   return '<h2><span data-no-i18n>'+esc(active.name)+'</span> info</h2><dl class="round-info-details"><dt>Round name</dt><dd data-no-i18n>'+esc(active.name)+'</dd><dt>Description</dt><dd data-no-i18n>'+esc(active.desc||'—')+'</dd><dt>Starts</dt><dd>'+esc(num(active.start,active.startTime))+'</dd><dt>Ends</dt><dd>'+esc(num(active.end,active.endTime))+'</dd></dl>'+btn('round-info-edit','Edit → Competition info');
  }
  const build=s.page==='event'||s.hostRound==='build', name=build?authoredRoundName(c):'Registration', dates=c.details||{};
  const idx=(c.rounds||[]).findIndex((r,j)=>r?.name||r?.['cRoundStart'+j]||r?.['cRoundEnd'+j]), r=c.rounds?.[idx]||{};
  const moment=(date,time)=>date?date+'T'+(time||'23:59'):'—';
  const start=build?moment(r['cRoundStart'+idx],r['cRoundStart'+idx+'Time']):moment(dates.createAppStart,dates.createAppStartTime);
  const end=build?moment(r['cRoundEnd'+idx],r['cRoundEnd'+idx+'Time']):moment(dates.createAppEnd,dates.createAppEndTime);
  return '<h2><span data-no-i18n>'+esc(name)+'</span> info</h2><dl class="round-info-details"><dt>Round name</dt><dd data-no-i18n>'+esc(name)+'</dd><dt>Description</dt><dd data-no-i18n>'+esc(build?r.desc||'—':'Registration round: everyone who joins the competition takes part in this round.')+'</dd><dt>Starts</dt><dd>'+esc(start)+'</dd><dt>Ends</dt><dd>'+esc(end)+'</dd></dl>'+hostRoundRuleDetails(c,build)+(s.role==='organizer'&&s.page==='host'?btn('round-info-edit','Edit → Competition info'):'');
 }
 if(kind==='round-setup')return hostRoundSetup();
 if(kind==='award')return (inline?'':'<h2>Awards</h2>')+'<form class="stack" id="award-team-form"><label class="label" for="awardTeam">'+esc(authoredPrizeName(c,'1st place'))+'</label><select id="awardTeam" required><option value="">Select team</option><option value="team" '+(t.awardPicked||t.awarded?'selected':'')+'>'+esc(t.name)+'</option></select><div class="actions"><button class="btn primary">Save</button></div></form>';
 if(kind==='publish-result')return '<h2>Publish results</h2><p>Participants will be able to see the results after you publish them.</p>'+btn('publish-confirm','Publish','primary');
 return '';
}

/* Local organizer exports never contact another service. */
let hostExportState=null;
const hostExportPresets=[
 ['people','Participants','One row per person, filter by round, status, tribe'],
 ['teams','Teams','One row per team, with its members'],
 ['submissions','Submissions','Submissions per round, optionally with files'],
 ['results','Round results','Teams advanced, stopped and awards'],
 ['answers','Registration answers','Every form answer, one column per question'],
 ['emails','Email list','Email outside hustly or import into other tools']
];
const hostExportFields=[
 ['name','Name & email',true],['phone','Phone number',false],['school','School & major',true],['year','Year of study',false],
 ['team','Team & role',true],['social','Social links',false],['answers','Application answers',true],['notes','Organizer notes',true]
];
const hostExportCanOpen=()=>s.role==='organizer'&&s.page==='host'&&s.tab==='teams';
function hostExportRounds(){
 const p=authoredPhases();
 return [['all','All'],['reg','Registration'],...(p.length?p.map(x=>[x.key,x.name]):[['build',authoredRoundName(s.c)]])];
}
function hostExportData(f=hostExportState,t=s.team,c=s.c){
 const answerText=value=>typeof value==='string'?value:Array.isArray(value)?value.join(', '):value?.name||'';
 const answers=Array.isArray(t.customAnswers)?t.customAnswers:[];
 const scoped=hostRosterScope(f.round,t)&&(f.status==='all'||(f.status==='registered')===!!t.registered)&&!f.tribe.length;
 const selectedRound=f.round==='all'?'build':f.round;
 const receipt=hostRosterReceipt(f.round,t);
 const status=t.registered?'Registered':'Not registered';
 const roundName=hostExportRounds().find(([k])=>k===(f.round==='all'?(t.advanced?'build':'reg'):f.round))?.[1]||'';
 const teamAnswers=()=>[...new Set(answers.map(v=>v.question))];
 const answerBy=key=>answers.filter(v=>v.question===key).map(v=>answerText(v.value)).join(' | ');
 let header=[],body=[];
 if(f.preset==='emails'){header=['Email'];}
 if(f.preset==='teams'){header=['Team','Participants','Registration status','Round'];if(scoped)body=[[t.name,t.size,status,roundName]];}
 if(f.preset==='answers'){const qs=teamAnswers();header=['Team',...qs];if(scoped&&qs.length)body=[[t.name,...qs.map(answerBy)]];}
 if(f.preset==='submissions'){
  header=['Team','Round','File','Submitted'];
  const rounds=f.round==='all'?hostExportRounds().map(([k])=>k).filter(k=>!['all','reg'].includes(k)):[f.round];
  if(scoped)body=rounds.map(k=>[k,hostRosterReceipt(k,t)]).filter(([,r])=>r).map(([k,r])=>[t.name,hostExportRounds().find(([v])=>v===k)?.[1]||'',r.file,r.at||r.submittedAt||'']);
 }
 if(f.preset==='results'){
  header=['Team','Round','Submission received','Advanced','Award'];
  if(scoped&&selectedRound!=='reg'){
   const p=phaseByKey(selectedRound,c),next=p&&phaseNext(p,c);
   body=[[t.name,roundName,receipt?'Yes':'No',next?(phaseEntered(next,t)?'Yes':'No'):'',t.awarded&&(!p||phaseFinal(c)?.key===p.key)?authoredPrizeName(c,'1st place'):'']];
  }
 }
 if(f.preset==='people'){
  const cols=[
   ['name','Name',()=> ''],['name','Email',()=> ''],['school','School',()=> ''],['school','Major',()=> ''],
   ['team','Team',()=>t.name],['team','Role',i=>i===0?'Team leader':'Teammate'],
   ['answers','Application answers',i=>answers.filter(v=>v.member===i||v.member===null&&i===0).map(v=>v.question+': '+answerText(v.value)).join(' | ')],
   ['notes','Organizer notes',()=> '']
  ].filter(([k])=>f.fields.includes(k));
  header=['Registration status',...cols.map(([,k])=>k)];
  if(scoped)body=Array.from({length:teamSizeInRange(t.size)?t.size:0},(_,i)=>[status,...cols.map(([,k,value])=>value(i))]);
 }
 return [header,...body];
}
function hostExportOptions(action,items,active){
 return items.map(([key,label])=>btn(action+':'+key,esc(label),active(key)?'primary':'').replace(' data-a=',' aria-pressed="'+active(key)+'" data-a=')).join('');
}
function hostExportView(){
 const f=hostExportState, rows=hostExportData(f),count=rows.length-1;
 const row=(label,body)=>'<fieldset class="host-export-field"><legend>'+label+'</legend><div>'+body+'</div></fieldset>';
 const types='<div class="host-export-presets">'+hostExportPresets.map(([key,title,desc])=>'<button type="button" class="host-export-preset" data-a="host-export-preset:'+key+'" aria-pressed="'+(key===f.preset)+'"><b>'+title+'</b><small>'+desc+'</small></button>').join('')+'</div>';
 const fields=hostExportFields.map(([key,name,enabled])=>'<label'+(!enabled?' title="No data for this field"':'')+'><input type="checkbox" data-host-export-field="'+key+'" '+(f.fields.includes(key)?'checked ':'')+(!enabled?'disabled':'')+'>'+esc(name)+'</label>').join('');
 return '<div class="modalback"><section class="card modal host-export-modal" role="dialog" aria-modal="true" aria-labelledby="host-export-title"><div class="titleline"><h2 id="host-export-title" tabindex="-1">Export data</h2>'+btn('close-dialog','×','').replace(' data-a=',' aria-label="Close" data-a=')+'</div><p class="muted">Pick a data type, filter it, then download.</p>'+types+
 row("Team's current round",hostExportOptions('host-export-round',hostExportRounds(),k=>k===f.round))+
 row('Registration status',hostExportOptions('host-export-status',[['all','All'],['registered','Registered'],['pending','Not registered']],k=>k===f.status))+
 row('Tribe',hostExportOptions('host-export-tribe',['Ferno','Ocea','Jade','Aura'].map(k=>[k,k]),k=>f.tribe.includes(k)))+
 (f.preset==='people'?row('Included info',fields):'')+
 row('Format',hostExportOptions('host-export-format',[['csv','CSV'],['xlsx','Excel (.xlsx)']],k=>k===f.format)+btn('host-export-sheets','Google Sheets','',true))+
 '<div class="host-export-footer"><p class="muted small" aria-live="polite">'+(count?count+' rows ready to export':f.preset==='emails'?'No email addresses in this demo.':'No participants match these filters')+'</p><div class="row">'+btn('close-dialog','Cancel')+btn('host-export-download','Download','primary',!count)+'</div></div></section></div>';
}
function hostExportAction(a,v){
 const f=hostExportState;if(!f||!hostExportCanOpen()||dialog!=='host-export')return;
 if(a==='host-export-preset'&&hostExportPresets.some(([key])=>key===v))f.preset=v;
 else if(a==='host-export-round'&&hostExportRounds().some(([key])=>key===v))f.round=v;
 else if(a==='host-export-status'&&['all','registered','pending'].includes(v))f.status=v;
 else if(a==='host-export-tribe'&&['Ferno','Ocea','Jade','Aura'].includes(v))f.tribe=f.tribe.includes(v)?f.tribe.filter(x=>x!==v):[...f.tribe,v];
 else if(a==='host-export-format'&&['csv','xlsx'].includes(v))f.format=v;
 else if(a==='host-export-download'){exportOrganizerData(f);return;}
 else return;
 modal();
 const key=v&&/^[\w-]+$/.test(v)?a+':'+v:'';
 if(key)$('#dialog [data-a="'+key+'"]')?.focus?.();
}
document.addEventListener('change', e=>{
 const key=e.target?.dataset?.hostExportField;
 const f=hostExportState;if(!f||dialog!=='host-export'||!hostExportFields.some(([k,_n,on])=>on&&k===key))return;
 f.fields=e.target.checked?[...new Set([...f.fields,key])]:f.fields.filter(x=>x!==key);
});
const hostExportCsvCell=value=>{let str=String(value??'');if(/^[\s]*[=+@-]|^[\r\n\t]/.test(str))str="'"+str;return '"'+str.replace(/"/g,'""')+'"';};
function hostExportXlsx(rows){
 const encoder=new TextEncoder(), bytes=s=>encoder.encode(s);
 const xml=val=>String(val??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
 const col=n=>{let out='';for(n++;n>0;n=Math.floor((n-1)/26))out=String.fromCharCode(65+(n-1)%26)+out;return out;};
 const book='http://schemas.openxmlformats.org/spreadsheetml/2006/main', doc='http://schemas.openxmlformats.org/officeDocument/2006/relationships', pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 const sheet=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+col(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join('')+'</row>').join('');
 const entries={
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
  '_rels/.rels':'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+doc+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<workbook xmlns="'+book+'" xmlns:r="'+doc+'"><sheets><sheet name="Hustlyspace" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+doc+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+book+'"><sheetData>'+sheet+'</sheetData></worksheet>'
 };
 const crc=d=>{let x=0xffffffff;for(const b of d){x^=b;for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0xedb88320:0);}return (x^0xffffffff)>>>0;};
 const block=n=>new DataView(new ArrayBuffer(n)), locals=[],central=[];let off=0,clen=0;
 for(const [key,value] of Object.entries(entries)){
  const name=bytes(key), file=bytes('<?xml version="1.0" encoding="UTF-8"?>'+value), cr=crc(file), l=block(30), c=block(46);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(12,33,true);l.setUint32(14,cr,true);l.setUint32(18,file.length,true);l.setUint32(22,file.length,true);l.setUint16(26,name.length,true);
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(14,33,true);c.setUint32(16,cr,true);c.setUint32(20,file.length,true);c.setUint32(24,file.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
  locals.push(l.buffer,name,file);central.push(c.buffer,name);off+=30+name.length+file.length;clen+=46+name.length;
 }
 const e=block(22),n=Object.keys(entries).length;e.setUint32(0,0x06054b50,true);e.setUint16(8,n,true);e.setUint16(10,n,true);e.setUint32(12,clen,true);e.setUint32(16,off,true);
 return new Blob([...locals,...central,e.buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function exportOrganizerData(f){
 const rows=hostExportData(f);if(rows.length<2)return;
 const format=f.format==='xlsx'?'xlsx':'csv';
 const blob=format==='xlsx'?hostExportXlsx(rows):new Blob(['\ufeff', rows.map(r=>r.map(hostExportCsvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hustly-'+f.preset+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}


function assist(){
 const el=$('#assistant');el.hidden=!assistantKind;
 if(!assistantKind){el.innerHTML='';return;}
 const difference=s.c.min!==ruleMin(),x=s.ticket,t=s.team,c=s.c;
 let details='';
 if(assistantKind==='setup'){
 details='<p>Kiểm tra điều khoản của bước đăng ký, không lấy quy định Chung kết để áp nhầm.</p><form id="assistant-rule-form" class="stack tight"><label for="settingRule" class="label">Phiên bản thể lệ</label><select id="settingRule"><option value="0" '+(!c.rule?'selected':'')+'>A · Yêu cầu 3 người chỉ ở Chung kết</option><option value="1" '+(c.rule?'selected':'')+'>B · Đăng ký trực tiếp có ngoại lệ 3 người</option></select><div><button class="btn">Áp dụng phiên bản</button></div></form><div class="actions" style="margin-top:9px">'+btn('analyze','Đối chiếu','primary')+'</div>'+(s.audit?note(difference?'Chưa khớp: thể lệ yêu cầu tối thiểu '+ruleMin()+' người; cấu hình đang đặt '+c.min+'.':'Đã khớp số người tối thiểu với điều khoản đang áp dụng.',difference?'warn':'good')+'<div class="source"><b>Thể lệ đang áp dụng</b><br>'+esc(rule[c.rule])+'</div>'+(difference?btn('apply-fix','BTC duyệt chỉnh cấu hình','primary'):''):'');
 }else if(assistantKind==='rehearse'){
 details='<p>Chạy logic của bản mẫu với đội 1, 2 và 3 người. Không chạy trên hệ thống thật.</p><div class="actions" style="margin-top:9px">'+btn('rehearse','Chạy ca mẫu','primary')+'</div>'+(s.rehearsal?s.rehearsal.map(v=>note('<b>'+v.label+':</b> '+v.text,v.ok?'good':'warn')).join(''):'');
 }else if(assistantKind==='support'){
 details=x?'<p>'+badge('CA-014',x.reply?'good':'warn')+'</p><div class="source"><b>Câu hỏi:</b> '+esc(x.question)+'<br><b>Quan sát:</b> '+esc(x.snapshot)+'<br><b>Căn cứ:</b> '+esc(x.source)+'</div>'+(x.reply?note('Đã phản hồi: '+esc(x.reply),'good'):'<form id="reply-form">'+area('replyText','Xem trước phản hồi','BTC đã nhận báo vướng. Bên mình sẽ đối chiếu trạng thái và cấu hình. Bạn chưa cần gửi lại đơn.')+'<button class="btn primary" style="margin-top:8px">BTC duyệt phản hồi</button></form>'):'<p class="muted">Chưa có báo vướng. Gửi từ vai thí sinh để chuyển qua đây.</p>';
 details+='<div class="divider"></div>'+btn('incident','Xem ca sự cố nhiều đội')+(s.incident?note('Ba báo cáo mẫu: một đội có biên nhận, một đội chưa thấy bản ghi, một đội cần BTC kiểm tra. Không tự gửi hay xác nhận bài nộp.'):'');
 }else if(assistantKind==='review'){
 details=t.submitted?'<p>'+esc(t.submitted.file)+' · Đối chiếu rubric của vòng Build.</p>'+btn('run-review','Tìm minh chứng','primary')+(s.reviewRun?'<div class="divider"></div>'+note('<b>Vấn đề quan sát được:</b> “Đội đủ hai người nhưng không biết cách chốt” · Memo mẫu, mục 1.','good')+(t.submitted.kind==='full'?note('<b>Cách kiểm chứng:</b> “So với trạng thái rõ qua sáu lượt thử giả” · Memo mẫu, mục 2.','good'):t.submitted.kind==='custom'?note('<b>File chọn trên máy:</b> demo chỉ ghi tên tệp, không đọc nội dung. Dùng hồ sơ giả có sẵn để xem minh chứng.','warn'):note('<b>Cách kiểm chứng:</b> chưa thấy minh chứng trong memo mẫu.','warn'))+'<form id="review-form">'+area('reviewText','Nhận xét để BTC duyệt',t.review||'Hãy xem lại minh chứng của tiêu chí cách kiểm chứng. Đây là nhận xét, không phải điểm.')+'<button class="btn primary" style="margin-top:8px">Duyệt nhận xét</button></form>':''):'<p class="muted">Hãy mở nhận bài và nộp hồ sơ thử ở vai thí sinh trước.</p>';
 }else if(assistantKind==='summary'){
 details='<p>'+s.feedback.length+' góp ý mẫu · '+(x?'1':'0')+' ca hỗ trợ · '+(t.submitted?'1':'0')+' bài nộp.</p>'+(s.feedback.length?'<details><summary>Xem phản hồi gốc</summary>'+s.feedback.map(i=>'<p class="source">'+esc(i)+'</p>').join('')+'</details>':'')+btn('draft-plan','Đề xuất việc cho mùa sau','primary',!x&&!s.feedback.length)+(s.planDraft?note(esc(s.planDraft))+btn('approve-plan','BTC duyệt việc này','primary'):'')+(s.plan?note('Đã lưu: '+esc(s.plan),'good'):'');
 }else{
 details='<p>Hỏi theo trạng thái đội hoặc chọn ca thử. Câu trả lời được mô phỏng và không khẳng định chỗ thiếu dữ kiện.</p><form id="ask-form"><label for="askCase" class="label">Tình huống</label><select id="askCase"><option value="live">Theo trạng thái đội hiện tại</option><option value="unknown">Mẫu: chưa có biên nhận dù đã thao tác</option><option value="rule">Mẫu: hỏi điều kiện đội trực tiếp</option><option value="round">Mẫu: hỏi vì sao chưa nộp được</option></select>'+area('askText','Câu hỏi',answer?.question||'','Đội em có hai người rồi, sao chưa chốt được?')+'<button class="btn primary" style="margin-top:8px">Hỏi trợ lý</button></form>'+(answer?note(esc(answer.text),answer.need?'warn':'good')+'<details><summary>Xem căn cứ</summary><p class="source">'+esc(answer.source)+'</p></details>'+(answer.need&&!x?'<div style="margin-top:9px">'+btn('preview-ticket','Xem trước báo vướng')+'</div>':''):'')+(x?note(x.reply?'BTC phản hồi: '+esc(x.reply):'Ca CA-014 đã chuyển cho BTC.','good'):'');
 }
 const heads={setup:'Đối chiếu thể lệ',rehearse:'Diễn tập luồng thi',support:'Xử lý vướng mắc',review:'Rà minh chứng',summary:'Tổng kết sau cuộc thi',participant:'Hỏi về cuộc thi'};
 el.innerHTML='<div class="stack"><div class="titleline">'+badge('TRỢ LÝ AI · MÔ PHỎNG','ai')+btn('close-ai','Đóng')+'</div><h2>'+heads[assistantKind]+'</h2>'+details+'<p class="demo-help">Không gọi mô hình AI thật. Nguồn, dữ liệu và thao tác trong demo đều là giả lập.</p></div>';
}
function homeQuick(e){
 const active=e.status==='Open', action=e.main?(s.team.form?'etab:team':'etab:apply'):'home-other-competition', teams=e.main?'etab:teams':'home-other-competition', place=esc(e.city), name=esc(e.t);
 const round=(number,day,title,desc,start,end)=>'<div class="home-quick-round">'+dayTile(day)+'<div><h4>Round '+number+': '+title+'</h4><p>'+desc+'</p><div class="home-tags">'+badge('Start: '+start)+badge('End: '+end)+'</div></div></div>';
 return '<div class="quick-head"><span class="home-deadline '+(active?'is-open':'')+'"><i aria-hidden="true"></i>'+homeDeadline(e)+'</span>'+(e.buddy?homeBuddy():'')+'<div class="quick-toolbar">'+btn('home-copy',homeIcon('chain'),'icon-only copy-quick').replace('data-a="home-copy"','data-a="home-copy" aria-label="Copy Link"')+btn('close-dialog','×','icon-only close-quick').replace('data-a="close-dialog"','data-a="close-dialog" aria-label="Close"')+'</div></div>'+homeArtwork(e,'quick-art')+'<h2 class="quick-title">'+(e.main?link('go:event',name+' ↗'):name)+'</h2><p class="quick-host muted">Hosted by <b data-no-i18n>'+esc(e.o)+'</b></p><div class="quick-facts"><div>'+dayTile('17')+'<div><strong>'+(e.main?'Thu, 17 Dec → Sun, 20 Dec 2026':homeRange(e))+'</strong><small>Start → End date</small></div></div><div><span class="quick-location-icon">'+homeIcon('pin',24)+'</span><div><strong>'+place+'</strong><small>Vietnam · Team '+esc(e.team)+'</small></div></div></div>'+card('<div class="quick-reg-label">Registration</div><div class="quick-reg-body"><span class="quick-reg-icon">'+homeIcon('clock')+'</span><div><strong>'+(active?'Closes in '+e.days+'d':homeDeadline(e))+'</strong><p>Register your team or find teammates first.</p></div><div class="quick-reg-ctas">'+(e.main&&!s.team.form?applicantCTA(s.c,'Register','primary',!active):btn(action,e.main&&s.team.form?'Continue application':'Register','primary',!active&&!(e.main&&s.team.form)))+btn(teams,'Find teammates')+'</div></div>','quick-reg')+'<section class="quick-section"><h3>About event</h3><div class="home-tags">'+badge(esc(e.kind))+badge(esc(e.topic))+badge('Team '+esc(e.team))+badge(esc(e.aud))+'</div><p data-no-i18n>'+esc(e.desc)+'</p></section>'+round(1,'17','Registration','Registration round: everyone who joins the competition takes part in this round.','17/12/2026','18/12/2026')+round(2,'18',e.main?'Build':'Idea Round','Submit your work before the round deadline.','18/12/2026','19/12/2026')+'<section class="quick-section"><h3>Prize fund</h3><p>1. &nbsp;First Prize</p></section><section class="quick-section"><h3>Organizers</h3><p data-no-i18n>'+esc(e.o)+'</p><p class="muted">Organizer</p></section><section class="quick-section"><h3>Contact us</h3><p>Contact the organizer</p></section>';
}
/* Organizer onboarding: a read-only tour of the current workspace. */
const hostGuideSteps=[
 ['overview','.adminnav','Left menu','Menu bên trái','This is the main menu','Đây là menu chính','Each menu item opens its own page. The one you will use most is Participants & teams.','Mỗi mục mở một trang riêng. Mục bạn dùng thường xuyên nhất là Thí sinh & đội thi.'],
 ['overview','.host-top > .row:last-child','Top right corner','Góc trên bên phải','Preview what participants see & invite people','Xem trang thí sinh thấy & mời người cùng làm','These buttons let you preview the competition and add people to the organizing team.','Dùng các nút này để xem trước cuộc thi và thêm người vào ban tổ chức.'],
 ['setup','.host-timeline','Overview page','Trang tổng quan','See how the competition is doing at a glance','Xem nhanh tình hình cuộc thi','This page is view-only; nothing to set up here.','Trang này chỉ để xem, không cần thiết lập gì.','overview'],
 ['setup','.admin-work','Competition info','Thông tin cuộc thi','Introduce your competition','Giới thiệu cuộc thi','The details you enter here appear on the competition page for participants.','Những thông tin bạn nhập ở đây sẽ hiện trên trang cuộc thi để thí sinh đọc.','info'],
 ['setup','.admin-work','Registration method','Phương thức đăng ký','How do participants register?','Thí sinh đăng ký như thế nào?','Use the hustly form or share your own link, such as a Google Form. With an external form, submissions, grading, advancement and certificates are handled outside hustly.','Dùng biểu mẫu hustly hoặc đường dẫn của bạn, ví dụ Google Forms. Với biểu mẫu ngoài, các bước nộp bài, chấm điểm, chuyển vòng và cấp chứng nhận thực hiện bên ngoài hustly.','registration'],
 ['setup','.admin-work','Feedback questions','Câu hỏi phản hồi','Ask participants how the competition went','Hỏi thí sinh về trải nghiệm cuộc thi','This is optional and is usually set up near the end of the competition.','Phần này không bắt buộc và thường được thiết lập khi cuộc thi sắp kết thúc.','survey'],
 ['setup','.admin-work','Certificate','Chứng nhận','Send certificates','Gửi giấy chứng nhận','After publishing final results, hustly fills the recipient’s name and award automatically. The demo only previews certificates.','Làm khi đã có kết quả cuối cùng. Tên và giải của từng người được điền tự động. Bản demo chỉ xem trước giấy chứng nhận.','certificate'],
 ['round','.workflow','The 3 jobs of a round','Ba việc cần làm trong mỗi vòng','Every round has just 3 jobs','Mỗi vòng thi chỉ có ba việc','Do these 3 jobs in order. When a round is done, repeat the same for the next one.','Làm ba việc theo thứ tự. Khi xong một vòng, lặp lại ở vòng tiếp theo.','teams','reg'],
 ['round','.round-segment,.phase-nav','Round switcher','Bộ chuyển vòng thi','First step: pick a round','Bước đầu tiên: chọn một vòng thi','Whichever round you pick, everything below belongs to that round.','Mọi thứ bên dưới thuộc về vòng thi bạn chọn.','teams','reg'],
 ['round','.round-box:first-child','Job 1 & the Round info button','Việc 1 và nút Thông tin vòng thi','Set the brief and take submissions','Đặt đề bài và nhận bài nộp','Tell participants what to submit and when the deadline is.','Cho thí sinh biết cần nộp gì và hạn nộp là khi nào.','teams','submission',1],
 ['round','.host-filters','Submitted / Not submitted labels','Nhãn Đã nộp / Chưa nộp','Which teams have submitted, and which haven’t?','Đội nào đã nộp, đội nào chưa?','Each team has a green label (submitted) or a yellow one (not submitted).','Mỗi đội có nhãn xanh (đã nộp) hoặc vàng (chưa nộp).','teams','submission',1],
 ['round','[data-a="team-details"]','Team info button','Nút Thông tin đội','Get to know each team','Xem thông tin từng đội','See who is on a team before deciding whether it advances.','Xem thành viên của đội trước khi quyết định cho đội đi tiếp.','teams','reg',2],
 ['round','[data-a="pick-teams"],[data-a^="phase-advance-open:"]','Job 2','Việc 2','Pick the teams that advance','Chọn đội vào vòng tiếp theo','Teams can see the decision only after the organizer announces results.','Các đội chỉ thấy quyết định sau khi ban tổ chức công bố kết quả.','teams','reg',2],
 ['round','.round-box:last-child','Job 3','Việc 3','Announce results','Công bố kết quả','After publishing on hustly, teams get their results and advancing teams move on. The demo does not send emails.','Khi công bố trên hustly, các đội nhận kết quả và đội được chọn sẽ vào vòng tiếp theo. Bản demo không gửi email.','teams','submission',3],
 ['round','.host-filters','Post announcement & Posted buttons','Nút Đăng thông báo và Đã đăng','Message participants','Gửi thông báo cho thí sinh','Use announcements to remind participants about deadlines and schedule changes.','Dùng thông báo để nhắc hạn nộp hoặc báo thay đổi lịch thi.','teams','all'],
 ['round','[data-a="htab:teams"]','Participants & teams','Thí sinh & đội thi','All set! Let’s get started','Sẵn sàng rồi! Bắt đầu thôi','For daily work, start here. You can return to the other sections whenever needed.','Bắt đầu ở đây khi cần quản lý hằng ngày. Bạn có thể quay lại mục khác bất cứ lúc nào.','teams','all']
];
let hostGuideIndex=0;
const hostGuideLocale=()=>window.hustlyLanguage?.locale==='vi'||document.documentElement?.lang==='vi';
function hostGuideTranslate(en,vi){return hostGuideLocale()?vi:en;}
function hostGuideAction(action){
 if(action==='start'){
  if(s.page!=='host'||s.role!=='organizer')return false;
  hostGuideIndex=0;
  if(s.hostCollapsed){s.hostCollapsed=false;render(false);}
 }else{
  if(dialog!=='host-user-tour')return false;
  if(action==='close'||action==='next'&&hostGuideIndex===hostGuideSteps.length-1){
   dialog='';document.body?.classList?.remove('host-guide-active');modal();
   const anchor=$('[data-a="host-guide"]');if(anchor?.getClientRects?.().length)anchor.focus();else $('[data-a="host-guide-mobile"]')?.focus();
   return true;
  }
  if(action==='prev')hostGuideIndex=Math.max(0,hostGuideIndex-1);
  else if(action==='skip')hostGuideIndex=hostGuideSteps.findIndex(r=>r[0]==='round');
  else if(action==='next')hostGuideIndex+=1;
  else return false;
 }
 const [,, , , , , , ,tab,round]=hostGuideSteps[hostGuideIndex];
 if(tab){
  if(round)s.hostRound=round==='submission'?(authoredPhases(s.c)[0]?.key||'build'):round;
  go('host',tab);
 }
 dialog='host-user-tour';render(false);
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>placeHostGuide(true));
 else placeHostGuide(true);
 return true;
}
function renderHostGuide(){
 const [section,,highlight,highlightVi,title,titleVi,description,descriptionVi,,,job]=hostGuideSteps[hostGuideIndex];
 const group=hostGuideSteps.filter(r=>r[0]===section),index=group.indexOf(hostGuideSteps[hostGuideIndex])+1;
 const label=hostGuideTranslate;
 const action=(a,text,classes,off=false)=>btn('host-tour:'+a,text,classes,off);
 const phases=[['overview','Overview','Tổng quan'],['setup','Setup','Cài đặt'],['round','Round','Vòng thi']];
 const jobList=[['Brief & submissions','Đề bài & nộp bài'],['Pick advancing teams','Chọn đội đi tiếp'],['Announce results','Công bố kết quả']];
 document.body?.classList?.add('host-guide-active');
 return '<div class="host-tour-overlay" data-no-i18n><div class="host-tour-spot" aria-hidden="true"></div><section class="host-tour-card" role="dialog" aria-modal="true" aria-labelledby="host-tour-title" aria-describedby="host-tour-description"><header class="host-tour-top"><div class="host-tour-stages">'+phases.map(([name,en,vi])=>'<span '+(name===section?'aria-current="step"':'')+'>'+label(en,vi)+'</span>').join('')+'</div><button type="button" class="host-tour-close" data-a="host-tour:close" aria-label="'+label('Close','Đóng')+'">×</button></header><div class="host-tour-body"><p class="host-tour-highlight">'+label('Highlighted:','Chỗ đang sáng:')+' <strong>'+highlightPick()+'</strong></p><h2 id="host-tour-title">'+esc(label(title,titleVi))+'</h2><p id="host-tour-description">'+esc(label(description,descriptionVi))+'</p>'+(job?'<ol class="host-tour-jobs">'+jobList.map(([en,vi],i)=>'<li '+(i===job-1?'aria-current="step"':'')+'><span>'+(i+1)+'</span>'+esc(label(en,vi))+'</li>').join('')+'</ol>':'')+'</div><footer class="host-tour-foot">'+action('prev',label('← Back','← Trước'),'host-tour-prev',hostGuideIndex===0)+(section==='round'?'':action('skip',label('Skip to the main part','Bỏ qua, xem phần chính'),'host-tour-skip'))+'<span class="host-tour-count" aria-live="polite">'+index+'/'+group.length+'</span>'+action('next',hostGuideIndex===hostGuideSteps.length-1?label('Done','Hoàn tất'):label('Next →','Tiếp →'),'primary host-tour-next')+'</footer></section></div>';
 function highlightPick(){return esc(label(highlight,highlightVi));}
}
function placeHostGuide(focus=false){
 const panel=$('.host-tour-card'),spot=$('.host-tour-spot');
 if(dialog!=='host-user-tour'||!panel||!spot||typeof window.innerWidth!=='number')return;
 const sel=hostGuideSteps[hostGuideIndex][1],specific=$(sel);
 const visible=el=>el&&el.getBoundingClientRect().height>0&&el.getBoundingClientRect().width>0;
 const target=visible(specific)?specific:$('.host-filters')||$('.admin-work');
 const w=window.innerWidth,h=window.innerHeight,gap=12;
 let rect=target?.getBoundingClientRect();
 if(rect&&focus&&(rect.top<0||rect.top>h-72)){
  target.scrollIntoView?.({block:'center',behavior:'instant'});
  rect=target.getBoundingClientRect();
 }
 const pw=panel.offsetWidth,ph=panel.offsetHeight;
 if(rect){
  const left=Math.min(w-12,Math.max(5,rect.left-5)),top=Math.min(h-12,Math.max(5,rect.top-5));
  const right=Math.max(left+7,Math.min(w-5,rect.right+5)),bottom=Math.max(top+7,Math.min(h-5,rect.bottom+5));
  Object.assign(spot.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
  const clamp=(n,lo,hi)=>Math.min(Math.max(n,lo),Math.max(lo,hi));
  const sideRight=right+gap+pw<=w,sideLeft=left-gap-pw>=0,below=bottom+gap+ph<=h,above=top-gap-ph>=0;
  const x=sideRight?right+gap:sideLeft?left-gap-pw:clamp((left+right-pw)/2,gap,w-pw-gap);
  const y=sideRight||sideLeft?clamp(top,gap,h-ph-gap):below?bottom+gap:above?top-gap-ph:h-ph-gap;
  Object.assign(panel.style,{left:clamp(x,gap,w-pw-gap)+'px',top:clamp(y,gap,h-ph-gap)+'px'});
 }
 if(focus)$('[data-a="host-tour:close"]')?.focus({preventScroll:true});
}
window.addEventListener?.('resize',()=>placeHostGuide());
window.addEventListener?.('scroll',()=>placeHostGuide(),{passive:true,capture:true});
document.addEventListener('keydown',e=>{
 if(dialog!=='host-user-tour')return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();hostGuideAction('close');return;}
 if(e.key!=='Tab')return;
 const buttons=$$('.host-tour-card button:not(:disabled)');if(!buttons.length)return;
 const first=buttons[0],last=buttons.at(-1),active=document.activeElement;
 if(e.shiftKey&&(active===first||!buttons.includes(active))){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&(active===last||!buttons.includes(active))){e.preventDefault();first.focus();}
},true);

function modal(){
 try{renderModal();}finally{window.hustlyLanguage?.sync('#dialog');}
}
function renderModal(){
 if(dialog==='host-user-tour'){ $('#dialog').innerHTML=renderHostGuide(); placeHostGuide(); return; }
 if(dialog.startsWith('phase-')){const v=phaseModal();$('#dialog').innerHTML=v?'<div class="modalback"><div class="card modal stack" role="dialog" aria-modal="true">'+v+btn('close-dialog','Close')+'</div></div>':'';return;}
 if(dialog==='host-matrix'){$('#dialog').innerHTML=hostOverviewTeamDialog();return;}
 if(dialog==='host-share'){$('#dialog').innerHTML=hostShareMarkup();return;}
 if(dialog==='cert-team-map'){
  const d=s.c.certSetup||certDefault(), row=certFirstGroup(d);
  const name=d.templates.find(x=>x.id===row?.template)?.name;
  $('#dialog').innerHTML='<div class="modalback"><div class="card modal stack" role="dialog" aria-modal="true" aria-labelledby="certificate-team-map-title"><div class="titleline"><h2 id="certificate-team-map-title">See what each team gets</h2>'+btn('close-dialog','×').replace(' data-a=',' aria-label="Close" data-a=')+'</div>'+(s.team.registered?'<p data-no-i18n>'+esc(s.team.name)+' · '+esc(name||'No template assigned')+'</p>':'<p>No teams yet.</p>')+'</div></div>';return;
 }
 if(dialog==='host-export'){ $('#dialog').innerHTML=hostExportCanOpen()&&hostExportState?hostExportView():'';return; }
 if(dialog==='announcement-new'){ $('#dialog').innerHTML=announcementDialog();return; }
 if(dialog==='announcement-delete'){ $('#dialog').innerHTML=announcementDeleteModal();return; }
 if(s.page==='create'){const markup=createModal();if(markup!==null){$('#dialog').innerHTML=markup;return;}}
 if(dialog==='project-new'||dialog.startsWith('project:')){projectModal();return;}
 let x='';
 if(dialog==='workspace-menu')x='<h2>Account</h2>'+btn('go:activities','Your Activities')+(enhancementOn?btn('role:participant','Thí sinh')+btn('role:organizer','Ban tổ chức')+btn('reset-confirm','Đặt lại'):'');
 if(dialog==='activity-quick'){const info=activityEventInfo();$('#dialog').innerHTML='<div class="modalback quick-back activity-quick-back" data-close-quick><div class="card modal" role="dialog" aria-label="'+esc(info.c.title)+'" aria-modal="true"><div class="quick-main">'+activityJoinedPreview()+'</div></div></div>';return;}
 if(dialog.startsWith('quick-')){
 const e=homeEvents().find(row=>row.id===dialog.slice(6));
 if(e){$('#dialog').innerHTML='<div class="modalback quick-back" data-close-quick><div class="card modal" role="dialog" aria-label="'+esc(e.t)+'" aria-modal="true"><div class="quick-main">'+homeQuick(e)+'</div></div></div>';return;}
 }
 if(dialog==='host-reg-profile-hint')x='<h2>hustly fills these in</h2><ul><li>Full name</li><li>Date of birth</li><li>Gender</li><li>Province</li><li>Tribe</li></ul>'+btn('close-dialog','Got it','primary');
 if(dialog==='home-language')x='<h2>Language</h2><p>English</p>';
 if(dialog==='home-profile')x='<h2>Your profile</h2><p class="muted">No profile details are available here.</p>';
 if(dialog==='home-article')x='<h2>Tips for Winning Hackathons</h2><p>Pick a concrete problem, test your assumptions, and save time to show a working prototype.</p>';
 if(dialog==='home-quick-links')x='<h2>Quick Links</h2><p class="muted">No quick links yet.</p>';

 if(dialog==='reset')x='<h2>Đặt lại dữ liệu?</h2><p>Xóa dữ liệu thử trong trình duyệt này và trở về cuộc thi mẫu ban đầu.</p>'+btn('reset','Xác nhận đặt lại','danger');
 if(dialog==='confirm')x='<h2>Xác nhận đội</h2><form id="confirm-team">'+field('slogan','Slogan đội',s.team.slogan,'required maxlength="55"')+'<p class="muted">Điều kiện theo cấu hình: '+s.c.min+'–'+s.c.max+' người.</p><button class="btn primary" style="margin-top:9px">Xác nhận đăng ký</button></form>';
 if(dialog==='pick')x='<h2>Pick teams</h2><form id="advance-form"><label><input type="checkbox" id="pickTeam" required> '+esc(s.team.name)+'</label><div class="actions" style="margin-top:9px"><button class="btn primary">Advance to <span data-no-i18n>'+esc(authoredRoundName(s.c))+'</span></button></div></form>';
 if(dialog==='submission')x='<h2>Nộp bài · <span data-no-i18n>'+esc(authoredRoundName(s.c))+'</span></h2><form id="submit-form"><label class="label" for="sampleFile">Tệp PDF</label><input type="file" id="sampleFile" accept="application/pdf,.pdf"><p class="small muted">Chỉ lưu tên tệp trên trình duyệt này.</p><div class="actions" style="margin-top:9px"><button type="submit" class="btn primary" value="custom">Nộp bài</button></div>'+(enhancementOn?'<details class="submission-ai-examples"><summary>✦ Hồ sơ có sẵn để thử trợ lý AI</summary><div class="actions"><button class="btn" type="submit" value="full">Memo đủ minh chứng</button><button class="btn" type="submit" value="missing">Memo thiếu minh chứng</button></div></details>':'')+'</form>';
 if(dialog==='sub-view'&&s.team.submitted){
   const rec=s.team.submitted, when=rec.submittedAt?new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'}).format(new Date(rec.submittedAt)):'';
   x='<h2>Submission</h2><p><b>'+esc(rec.file)+'</b> · '+esc(s.team.name)+'</p><p class="muted small">PDF'+(Number.isFinite(rec.bytes)?' · '+Math.max(1,Math.ceil(rec.bytes/1024))+' KB':'')+(when?' · '+esc(when):'')+'</p>'+(rec.kind==='custom'?'<p class="muted">Không lưu nội dung tệp.</p>':'<details><summary>View</summary><p>1. Vấn đề: Đội đủ hai người nhưng không biết cách chốt.</p>'+(rec.kind==='full'?'<p>2. Cách kiểm chứng: Đối chiếu kết quả trước và sau khi làm rõ trạng thái đăng ký.</p>':'')+'</details>')+(s.role==='organizer'?btn('ai:review','Rà minh chứng với trợ lý','ghost'):'');
 }
 if(['round-picker','round-info','round-setup','award','publish-result'].includes(dialog))x=hostModal(dialog);
 if(dialog==='pool-access')x='<h2>Manage access</h2><p class="muted">Invite people to the organizing team and set their permissions</p>'+card('<h3>Invite an organizer</h3><div class="row"><input type="email" placeholder="Email address" aria-label="Email address" disabled><select aria-label="Role"><option>Admin</option><option selected>Write</option><option>Read</option></select>'+btn('pool-invite','Send invite','primary',true)+'</div>')+card('<h3>Organizers · 1</h3><p>'+esc(s.c.org)+'</p>')+card('<h3>Roles</h3><dl><dt>Admin</dt><dd>Full access: edit contest, manage rounds, judge, post announcements and manage access.</dd><dt>Write</dt><dd>Post announcements, pin/moderate discussions, view and score submissions. Can’t change settings or access.</dd><dt>Read</dt><dd>View dashboard, stats and submissions only — no editing.</dd></dl>');
 if(dialog==='team')x='<h2>Team info</h2><p>'+esc(s.team.name)+' · '+s.team.size+' người</p><p>'+status()+' · Slogan: '+esc(s.team.slogan||'chưa ghi')+'</p><p>Câu trả lời: '+esc(s.team.answer||'chưa điền')+'</p>'+applicantAnswersHTML(s.team);
 if(dialog==='report'&&answer)x='<h2>Xem trước báo vướng</h2><p>'+esc(answer.question)+'</p><p class="source">'+esc(answer.source)+'</p><p class="small muted">Chỉ gửi trạng thái đội mẫu và câu hỏi này. Không gửi thật.</p>'+btn('send-ticket','Đồng ý gửi BTC','primary');
 $('#dialog').innerHTML=x?'<div class="modalback '+(dialog.startsWith('quick-')?'quick-back':'')+'"><div class="card modal" role="dialog" aria-label="'+(dialog.startsWith('quick-')?'Competition preview':'Thao tác')+'" aria-modal="true"><div class="stack">'+x+'<div>'+btn('close-dialog','Đóng')+'</div></div></div></div>':'';
}
const pages={home,activities,projects,"notification-settings":nbSettings,"project-detail":projectDetail,create:createPage,host,event};
function render(persist=true){
 fixturePull();creatorApplyPendingEventEdit();
 if(s.page==='home'&&$('#content [data-home-panel]'))s.homeClosed=$$('#content [data-home-panel]:not([open])').map(e=>e.dataset.homePanel);
 header();
 document.body.dataset.enhance=enhancementOn?'on':'off';
 document.body.dataset.screen=s.page;
 document.body.dataset.tab=s.tab;
 document.body.dataset.eventLayout=s.page==='event'?(poolIsTab(s.tab)?'pool':(s.tab==='apply'||s.tab==='members')?'application':'public'):'';
 eventHistorySync();
 const qaReview=qaApprovalEnabled&&s.role==='organizer'&&s.page==='host'&&s.c.reviewSubmitted&&!s.c.published
   ?card('<p>Local QA only: this does not approve or publish anything on hustly.space.</p>'+btn('qa-approve-competition','Approve local fixture','primary'),'qa-review'):'';
 $('#content').innerHTML=qaReview+(pages[s.page]||home)();
 restoreCreatePreviewAnswers();
 syncEventNav();
 creatorFitDraftMenu();
 if(s.page==='create'&&s.tab==='overview'&&s.draft)creatorShowRegistrationWindowError(s.draft.details);
 assist();modal();nbRefresh();window.hustlyLanguage?.sync();if(persist)save();
}
function ask(kind,q){
 const t=s.team,c=s.c,question=q||'Đội em có hai người rồi, sao chưa chốt được?';
 let text,need=false,source=rule[c.rule];
 if(kind==='round'){text=t.advanced&&c.roundOpen?'Đội đã vào vòng và BTC đang nhận bài. Bạn có thể nộp ở Rounds & submissions.':(!t.advanced?'Đội chưa được chọn vào vòng Build.':'Đội đã vào vòng Build nhưng BTC chưa mở nhận bài.');source='Trạng thái vào vòng và cài đặt Accept submissions của bản mẫu.';}
 else if(kind==='unknown'){text='Chưa đủ căn cứ để xác định vì sao đội chưa chốt. Có thể chuyển trạng thái cho BTC để kiểm tra.';source+=' · Ca giả lập chưa có biên nhận.';need=true;}
 else if(kind==='rule'){text='Đội trực tiếp cần tối thiểu '+ruleMin()+' người theo điều khoản tại bước đăng ký.';}
 else if(t.registered){text='Đội đã chốt đăng ký. Xem vòng tiếp theo ở Rounds & submissions.';source='Trạng thái đội: Registered.';}
 else if(!t.form){text='Đội chưa gửi form. Hãy điền và gửi form đăng ký trước.';source='Trạng thái form: chưa nộp.';}
 else if(t.size>=ruleMin()&&t.size<c.min){text='Cấu hình đang đòi nhiều người hơn điều khoản áp dụng. Không cần tự tuyển thêm; chuyển BTC đối chiếu.';source+=' · Cài đặt mẫu: tối thiểu '+c.min+' người.';need=true;}
 else if(t.size<c.min||t.size<ruleMin()){text='Đội chưa đủ số người theo điều kiện áp dụng. Hãy kiểm tra lại danh sách thành viên.';}
 else{text='Form đã gửi, nhưng đội chưa chốt. Đội trưởng cần điền slogan và bấm xác nhận.';source='Trạng thái đội: đã gửi form, chưa xác nhận.';}
 answer={text,need,source,question};
}
const input=(id)=>$('#'+id)?.value?.trim()||'';
document.addEventListener('input',createLiveInput);
document.addEventListener('input',creatorCustomizeInput);
document.addEventListener('change',creatorCustomizeInput);
document.addEventListener('change',creatorCustomizeCover);
document.addEventListener('input',createPreviewInput);
document.addEventListener('change',createPreviewInput);
document.addEventListener('input',e=>{
 if(e.target.name==='teamSearch'&&e.target.form?.id==='participant-search'&&s.page==='host'&&s.tab==='teams'){
  s.teamSearch=e.target.value;const result=$('#host-roster-results');
  if(result){result.innerHTML=hostRosterResults(s.hostRound||'all');window.hustlyLanguage?.sync('#host-roster-results');}
  return;
 }
 if(e.target.id==='discussionSearch'&&s.page==='event'&&s.tab==='discussion'){
  s.discussionQuery=e.target.value;const results=$('#discussionResults');
  if(results){results.innerHTML=discussionResults();window.hustlyLanguage?.sync('#discussionResults');}
 }
 if(e.target.matches('[data-pool-query]')){s.poolQuery=e.target.value;const result=$('[data-pool-team-result]'), count=$('[data-pool-count]');if(result)result.innerHTML=poolTeamResult(s.team);if(count)count.textContent=Number(poolMatches(s.team));save();}
    window.hustlyLanguage?.sync('[data-pool-team-result]');
 if(e.target.matches('[data-pool-color]')){s.poolCustom=e.target.value;s.poolColor='custom';const page=$('.pool-page');if(page)page.style.setProperty('--pool-accent',s.poolCustom);save();}
 if(e.target.matches('[data-pool-skill-query]')){const q=e.target.value.trim().toLowerCase();e.target.nextElementSibling?.querySelectorAll('button').forEach(b=>{b.hidden=!!q&&!b.textContent.toLowerCase().includes(q);});}
});
document.addEventListener('input',e=>{if(!['checkbox','select-one','file'].includes(e.target?.type)){setupFeedbackChange(e);setupCertificateChange(e);}hostRegInput(e);hostResultTimeInput(e);hostWorkflowTimeInput(e);hostRoundSetupInput(e);hostAwardInput(e);});
document.addEventListener('change',e=>{if(['checkbox','select-one'].includes(e.target?.type)){setupFeedbackChange(e);hostRegInput(e);}if(['checkbox','select-one','file'].includes(e.target?.type))setupCertificateChange(e);});
document.addEventListener('dragover',e=>{if(s.page==='event'&&s.tab==='apply'&&e.target.closest('[data-team-cover]'))e.preventDefault();});
document.addEventListener('drop',e=>{if(s.page==='event'&&s.tab==='apply'&&e.target.closest('[data-team-cover]')){e.preventDefault();setTeamCover(e.dataTransfer?.files?.[0]);}});
document.addEventListener('change',e=>{if(e.target.id==='teamCover'&&s.page==='event'&&s.tab==='apply')setTeamCover(e.target.files?.[0]);
 createLiveChange(e);
 if(e.target.dataset.list){const k=e.target.dataset.list,v=e.target.value;if(e.target.hasAttribute('data-home-filter'))s.homePage=1;s[k]=e.target.checked?[...new Set([...(s[k]||[]),v])]:(s[k]||[]).filter(x=>x!==v);render();}});
const creatorRequiredCopy={newTitle:'Title is required',newOrg:'Organization is required',newDesc:'Description is required'};
document.addEventListener('invalid',e=>{
 const target=e.target;
 if(s.page==='create'&&s.tab==='registration'&&target.form?.id==='create-registration'){
  const details=target.closest('.creator-question-editor');if(details)details.open=true;
  return;
 }
 if(s.page!=='create'||s.tab!=='overview'||target.form?.id!=='create-basic')return;
 e.preventDefault();
 if(!target.id)return;
 if(target.id==='newMin'||target.id==='newMax'){
  const status=$('#create-team-size-error');
  if(status){status.hidden=false;status.textContent='Team size must be a whole number from 1 to 10.';window.hustlyLanguage?.sync('#create-basic');}
  target.setAttribute('aria-invalid','true');target.setAttribute('aria-describedby','create-team-size-error');target.focus?.();return;
 }
 const id='error-'+target.id;
 if(!$('#'+id)){
  const msg=document.createElement('small');msg.id=id;msg.className='creator-field-error';
  const copy=target.dataset?.createDateText&&target.value.trim()?creatorDateMessage:creatorRequiredCopy[target.id]||'This field is required';
  msg.textContent=window.hustlyLanguage?.translate(copy)??copy;
  (target.id==='createSubcategory'?(target.closest('.creator-subcategory')?.querySelector('details')||target):target).insertAdjacentElement('afterend',msg);
  target.setAttribute('aria-invalid','true');target.setAttribute('aria-describedby',id);
 }
 if(dialog!=='create-incomplete'){dialog='create-incomplete';modal();$('#dialog [data-a=close-dialog]')?.focus();}
},true);
document.addEventListener('input',e=>{
 const target=e.target, note=target?.id&&$('#error-'+target.id);
 if(note&&target.validity?.valid){note.remove?.();target.removeAttribute?.('aria-invalid');target.removeAttribute?.('aria-describedby');}
});
document.addEventListener('submit',e=>{
 e.preventDefault();if(projectSubmit(e))return;const id=e.target.id;
 if(['apply-team','apply','apply-extra','confirm-team','competition-config','host-info-form','submit-form'].includes(id))fixturePull();
 const c=s.c,t=s.team;
 if(id==='host-workflow-time'){hostWorkflowSaveTime();return;}
 if(id?.startsWith('phase-')){phaseSubmit(id,e);return;}
 if(id==='fb-response'){fixturePull();fbParticipantSubmit(e.target);return;}
 if(id==='notice-composer-form'){if(announcementFormSubmit())render();return;}
 if(id==='results-time'){const v=input('resultsAt');if(s.role!=='organizer'||s.page!=='host'||s.tab!=='teams'||s.hostRound!=='build'||t.awarded||!hostValidResultTime(v))return;c.resultsAt=v;toast('Results time saved.');}
 else if(id==='preview-form'){
  if(!hostCanPreview()||!s.previewReg||hostRegDraft().method==='external')return;
  const hasExtra=hostRegDraft().questions.some(q=>q.group==='extra'&&q.text.trim());
  if(hostPreviewStep==='team')hostPreviewMove('members',e.target);
  else if(hostPreviewStep==='members'&&hasExtra)hostPreviewMove('extra',e.target);
  else {hostPreviewCapture(e.target);toast('This is a preview. No application was sent.');}
  return;
 }
 else if(id==='apply-team'&&mayStartApplication()&&s.tab==='apply'){if(!input('teamName')||!input('teamDraftSlogan'))return toast('Enter your team name and slogan.');const coverName=teamCoverPreview?.name||s.applyDraft?.coverName;if(!coverName)return toast('Choose a team cover picture.');const size=applicantTeamSize(), staged=applicantStageAnswers(e.target,'team',size,true);if(!staged)return;s.applyDraft={name:input('teamName'),slogan:input('teamDraftSlogan'),answer:applicantCustomQuestions(c)?'':input('application'),coverName,size,savedAt:Date.now(),...staged};go('event','members');window.scrollTo(0,0);}
 else if(id==='host-share-form'){hostShareSubmit();return;}
 else if(id==='host-matrix-search'&&dialog==='host-matrix'){s.hostMatrixQuery=input('hostMatrixQuery').trim().slice(0,100);}
 else if(id==='participant-search'&&s.page==='host'&&s.tab==='teams'){s.teamSearch=String(new FormData(e.target).get('teamSearch')||'').trim();}
 else if(id==='suggest-contest'){toast('Competition suggestion saved in this browser.');s.homeSuggestion=input('contest-suggestion');}
 else if(id==='search'){s.query=input('query');s.homePage=1;}
 else if(id==='create-basic'){
  const v=createReadBasic();if(!createBasicValid(v))return;
  const next=creatorInfoSignature(v), keepReview=!!s.createReviewed&&s.createInfoSignature===next&&s.createReviewedSignature===createRegistrationSignature(v);
  s.draft=v;s.createInfoSignature=next;s.createReviewed=keepReview;if(!keepReview)s.createReviewedSignature='';
  go('create','registration');window.scrollTo(0,0);
 }
 else if(id==='create-registration'&&s.page==='create'&&s.tab==='registration'&&s.draft){createSubmitRegistration();}
 else if(((id==='apply'&&s.tab==='members')||(id==='apply-extra'&&s.tab==='app-extra'))&&mayStartApplication()){
   const d=s.applyDraft,size=applicantTeamSize();
   if(!d?.name||!d.slogan||!d.coverName||!teamSizeInRange(size))return toast('Check your team details.');
   if(size>c.max){go('event','members');render();return toast('Check your team details.');}
   const extra=applicantQuestions(c,'extra',size).length>0;
   if(id==='apply-extra'&&!extra)return;
   const staged=applicantStageAnswers(e.target,id==='apply-extra'?'extra':'members',size,true);if(!staged)return;
   s.applyDraft={...d,...staged,savedAt:Date.now()};
   if(id==='apply'&&extra){go('event','app-extra');window.scrollTo(0,0);render();return;}
   const customAnswers=applicantCollectAnswers(c,size);
   if(customAnswers===null){go('event','apply');render();return toast('Please check all required answers before submitting.');}
   Object.assign(t,{form:true,name:d.name,size,answer:d.answer||'',slogan:d.slogan,customAnswers});applicantClearAttachments();go('event','team');toast('Đã gửi form, chưa xác nhận đội.');}
 else if(id==='confirm-team'&&mayConfirmApplication()&&dialog==='confirm'){
   const slogan=input('slogan');if(!slogan)return toast('Enter your team slogan.');
   if(!teamSizeInRange(t.size)||t.size<c.min||t.size>c.max)return toast('Cấu hình đang yêu cầu '+c.min+'–'+c.max+' người.'+(enhancementOn?' Bạn có thể mở trợ lý để kiểm tra.':''));
   t.slogan=slogan;t.registered=true;dialog='';toast('Đăng ký thành công.');}
 else if(id==='host-info-form'){if(!hostInfoActive()||!hostInfoSave())return;}
 else if(id==='host-basic-form'&&s.role==='organizer'&&s.page==='host'&&s.tab==='info'&&(s.hostInfo||'basic')==='basic'){Object.assign(c,{title:input('hostCompTitle'),org:input('hostCompOrg'),desc:input('hostCompDesc')});toast('Changes saved.');}
 else if(id==='competition-config'){
   if(s.role!=='organizer'||s.page!=='host'||s.tab!=='info'||s.hostInfo!=='team')return;
   const min=Number(input('settingMin')),max=Number(input('settingMax'));if(!teamSettingsValid(min,max))return;
   Object.assign(c,{min,max});s.audit=false;s.rehearsal=null;toast('Changes saved.');
 }
 else if(id==='assistant-rule-form'){c.rule=+input('settingRule');s.audit=false;s.rehearsal=null;toast('Đã đổi phiên bản thể lệ.');}
 else if(id==='round-setup-form'&&hostRoundEditing()){const values=hostRoundRead();if(!hostRoundSetupValid(values)||!hostRoundSetupDirty(values))return;hostWorkflowSetRules(hostWorkflowRound(),values);dialog='';toast('Changes saved.');}
 else if(id==='award-team-form'&&s.role==='organizer'&&s.page==='host'&&s.tab==='teams'&&s.hostRound==='build'&&t.registered&&t.advanced&&t.submitted&&!t.awarded&&input('awardTeam')==='team'){t.awardPicked=true;dialog='';toast('Award saved.');}
 else if(id==='question-form'){c.question=input('formQ');toast('Questions saved.');}
 else if(id==='advance-form'&&!multiPhases()&&s.role==='organizer'&&s.page==='host'&&s.tab==='teams'&&s.hostRound==='reg'&&dialog==='pick'&&t.registered&&!t.advanced&&$('#pickTeam')?.checked){t.advanced=true;dialog='';s.hostRound='build';toast('Đã chuyển đội vào vòng Build.');}
 else if(id==='submit-form'&&maySubmitEntry()&&dialog==='submission'){
   const kind=e.submitter?.value||'custom', supplied=$('#sampleFile')?.files?.[0];
   const f=kind==='custom'?supplied:null;
   if(kind==='custom'&&!f)return toast('Chọn một tệp PDF.');
   if(f&&(!/\.pdf$/i.test(f.name)||(f.type&&f.type!=='application/pdf')))return toast('Chọn đúng định dạng PDF.');
   if(kind!=='custom'&&(!enhancementOn||!['full','missing'].includes(kind)))return;
   t.submitted={kind,file:f?f.name:'Founder-Memo-TEST.pdf',submittedAt:new Date().toISOString(),...(f?{bytes:f.size}:{})};dialog='';toast('Đã nộp bài.');
 }
 else if(id==='comment'){
  if(!mayPostDiscussion())return;
  const body=input('commentText').trim().slice(0,1200), category=input('discussionNewCategory');
  if(!body)return;
  s.comments.push({body,category:discussionCategories.slice(1).includes(category)?category:'General chat',replies:0});toast('Đã thêm chủ đề.');
 }
 else if(id==='feedback'&&s.role==='participant'&&s.page==='event'&&s.tab==='results'&&input('feedbackText').trim()){s.feedback.push(input('feedbackText').trim().slice(0,900));toast('Đã lưu góp ý.');}
 else if(id==='ask-form'){ask(input('askCase'),input('askText'));}
 else if(id==='reply-form'&&s.ticket&&input('replyText')){s.ticket.reply=input('replyText');toast('Phản hồi đã xuất hiện ở vai thí sinh.');}
 else if(id==='review-form'&&t.submitted&&input('reviewText')){t.review=input('reviewText');toast('Đã duyệt nhận xét mẫu.');}
 render();
});
document.addEventListener('click',e=>{
 if(creatorPickerClick(e))return;
 if(creatorDraftMenuOpen&&!e.target.closest('.creator-draft-anchor'))creatorDismissDraftMenu();
 if(e.target.matches('[data-close-quick]')){dialog='';render();return;}
 const b=e.target.closest('[data-a]');if(!b)return;
 const [a,v]=b.dataset.a.split(':');
 if(['apply-add-member','apply-remove-member','confirm-open','submit-open'].includes(a))fixturePull();
 const c=s.c,t=s.team;
 if(announcementAction(a,v))return;
 if(createAction(a,v,b))return;
 if(hostInfoAction(a,v))return;
 if(hostRegAction(a,v))return;
 if(a.startsWith('round-award-')){hostAwardAction(a,v);return;}
 if(a.startsWith('round-workflow-')||a.startsWith('round-roster-')){hostRoundWorkflowClick(a,v);return;}
 if(a==='part-round'||a.startsWith('phase-')){phaseClick(a,v);return;}
 if(a.startsWith('fb-')){setupFeedbackAction(a,v);return;}
 if(a.startsWith('cert-')){setupCertificateAction(a,v);return;}
 if(a==='qa-approve-competition'){
   if(qaApprovalEnabled&&s.role==='organizer'&&s.page==='host'&&c.reviewSubmitted&&!c.published){
     c.published=true;c.reviewSubmitted=false;c.reg=true;
     toast('Local fixture approved. No site publication or email was sent.');render();
   }
   return;
 }
 if(a==='pnew'){pnew();return;}
 if(a==='workspace-controls'){dialog='workspace-menu';render();return;}
 if(a==='create-placeholder'){toast('Trường minh họa · bản demo dùng một cấu hình mẫu.');return;}
 if(a==='go'){if(v==='host'||v==='create')s.role='organizer';if(v==='event')s.eventFocus='overview';go(v,'overview');}
 else if(a==='role'){const tracked=!!eventHistoryRead();s.role=v;go(v==='organizer'?'host':'event','overview');if(tracked)eventHistoryWrite('replaceState',{workspace:fixtureStorageKey,role:s.role,view:'role'});}
 else if(a==='htab'){s.role='organizer';go('host',v);}
 else if(a==='etab'){if(eventHistoryNavigate(v))return;const fromPool=poolIsTab(s.tab);if(v==='overview')s.eventFocus='overview';go('event',v);if(poolIsTab(v)!==fromPool)window.scrollTo(0,0);}
 else if(a==='discussion-sort'&&['Newest','Active'].includes(v)){s.discussionSort=v;}
 else if(a==='discussion-category'&&discussionCategories.includes(v)){s.discussionCategory=v;}
 else if(a==='evjump'){const wasUpdates=s.eventFocus==='updates';s.eventFocus=v==='updates'?'updates':'overview';if(v==='updates'||wasUpdates)render();jumpEventSection('event',v);return;}
 else if(a==='event-share'){if(navigator.clipboard?.writeText)navigator.clipboard.writeText(location.href).then(()=>toast('Link copied')).catch(()=>toast('Could not copy link'));else toast('Could not copy link');return;}
 else if(a==='pool-status'){s.poolStatus=v;}
 else if(a==='pool-layout'){s.poolLayout=v;}
 else if(a==='pool-filter-open'){s.poolFilterOpen=!s.poolFilterOpen;}
 else if(a==='pool-filter'){const [k,item]=v.split('/');s.poolFilters={...s.poolFilters,[k]:item};}
 else if(a==='pool-filter-reset'){s.poolFilters={};s.poolStatus='all';s.poolQuery='';}
 else if(a==='pool-notices'){s.poolUnread=v==='unread';}
 else if(a==='pool-mark-read'){noticeMarkAll();}
 else if(a==='notice-read'){noticeMark(v);}
 else if(a==='notice-open'){noticeOpen(v);}
 else if(a==='pool-language'){s.poolLanguage=s.poolLanguage==='vi'?'en':'vi';}
 else if(a==='public-round'&&s.page==='event'&&s.tab==='rounds'&&s.role==='participant'&&c.publicReference&&publicRoundFixtures.some(r=>r.id===v)){s.publicRoundId=v;}
 else if(a==='pool-settings'){s.poolSettings=!s.poolSettings;}
 else if(a==='pool-color'){s.poolColor=v;}
 else if(a==='pool-access'){dialog='pool-access';}
 else if(a==='dismiss-share'){s.hideShare=true;}
 else if(a==='event-theme'){flipDisplayTheme();return;}
 else if(a==='apply-cover'&&s.page==='event'&&s.tab==='apply'){$('#teamCover')?.click();return;}
 else if((a==='apply-add-member'||a==='apply-remove-member')&&mayStartApplication()&&s.tab==='members'){
   const size=applicantTeamSize();
   const staged=applicantStageAnswers($('#apply'),'members',size);
   if(a==='apply-add-member'&&size<Math.min(c.max,teamSizeCeiling))s.applyDraft={...s.applyDraft,...staged,size:size+1,savedAt:Date.now()};
   else if(a==='apply-remove-member'&&size>1){
    const removed=Number(v);
    if(!Number.isInteger(removed)||removed<1||removed>=size)return;
    for(const item of applicantQuestions(c,'members',size)){
     if(item.member<removed)continue;
     const from=item.id,to=from.slice(0,from.lastIndexOf('-')+1)+(item.member-1);
     const value=staged.questionAnswers[from], attachment=applicantFileAnswers.get(from);
     delete staged.questionAnswers[from];applicantFileAnswers.delete(from);
     if(item.member===removed)continue;
     if(value!==undefined)staged.questionAnswers[to]=value;
     if(attachment)applicantFileAnswers.set(to,attachment);
    }
    s.applyDraft={...s.applyDraft,...staged,size:size-1,savedAt:Date.now()};
   }
 }
 else if(a==='apply-back'||a==='apply-back-members'){
  if(!mayStartApplication()||!['members','app-extra'].includes(s.tab))return;
  const group=s.tab==='app-extra'?'extra':'members', id=group==='extra'?'#apply-extra':'#apply';
  const staged=applicantStageAnswers($(id),group,s.applyDraft?.size||t.size);
  s.applyDraft={...s.applyDraft,...staged};
  go('event',group==='extra'&&a==='apply-back-members'?'members':'apply');window.scrollTo(0,0);
 }
 else if(a==='apply-jump'){
  if(!mayStartApplication())return;
  if(s.tab==='apply')$('#apply-team')?.requestSubmit();
  else if(s.tab==='app-extra'){s.applyDraft={...s.applyDraft,...applicantStageAnswers($('#apply-extra'),'extra',applicantTeamSize())};go('event','members');render();}
  return;
 }
 else if(a==='apply-extra-jump'){if(mayStartApplication()&&s.tab==='members')$('#apply')?.requestSubmit();return;}
 else if(a==='preview-open'||a==='preview-close'){
  if(!hostCanPreview()||a==='preview-close'&&!s.previewReg)return;
  clearHostPreview();s.previewReg=a==='preview-open';window.scrollTo(0,0);render(false);return;
 }
 else if(a==='preview-step'){hostPreviewMove(v,$('#preview-form'));return;}
 else if(a==='preview-profile'||a==='form-add'){return;}
 else if(a==='hround'||a==='host-all'){if(v&&!['all','reg','build'].includes(v)&&!phaseByKey(v))return;if(s.hostRound!==(v||'all'))hostRoundWorkflowReset();s.hostRound=v||'all';s.statusFilter='all';s.teamSearch='';go('host','teams');}
 else if(a==='host-info'){s.hostInfo=v;}
 else if(a==='host-menu'){s.hostCollapsed=!s.hostCollapsed;}
 else if(a==='host-refresh'){fixturePull();toast('Đã cập nhật trạng thái.');}
 else if(a==='host-overview-details'&&s.page==='host'){s.hostInfo='basic';go('host','info');window.scrollTo(0,0);}
 else if(a==='host-matrix-open'&&s.page==='host'){s.hostRound='all';s.statusFilter='all';s.teamSearch='';s.hostMatrixStatus='all';s.hostMatrixQuery='';go('host','teams');dialog='host-matrix';window.scrollTo(0,0);}
 else if(a==='host-matrix-filter'&&dialog==='host-matrix'&&['all','active','stopped'].includes(v)){s.hostMatrixStatus=v;}
 else if(a==='host-guide'||a==='host-guide-mobile'){hostGuideAction('start');return;}
 else if(a==='host-tour'){hostGuideAction(v);return;}
 else if(a==='host-export'){if(hostExportCanOpen()){hostExportState={preset:'people',round:s.hostRound||'all',status:'all',tribe:[],fields:['name','school','team'],format:'csv'};dialog='host-export';render();$('#dialog h2')?.focus?.();}return;}
 else if(a.startsWith('host-export-')){hostExportAction(a,v);return;}
 else if(a==='share-host'&&s.page==='host'){dialog='host-share';}
 else if(a==='round-list'){dialog='round-picker';}
 else if(a==='round-setup'&&hostRoundEditing()){dialog='round-setup';}
 else if(a==='round-setup-discard'&&hostRoundEditing()){dialog='';}
 else if(a==='team-view'){s.teamView=v;}
 else if(a==='results-publish'&&hostCanPublish()){dialog='publish-result';}
 else if(a==='publish-confirm'&&dialog==='publish-result'&&hostCanPublish()){t.awarded=true;c.resultsPublishedAt=new Date().toISOString();dialog='';toast('Results published.');}
 else if(a==='round-help'){dialog='round-info';}
 else if(a==='round-info-edit'&&s.role==='organizer'&&s.page==='host'&&dialog==='round-info'){s.hostInfo='rounds';go('host','info');}
 else if(a==='team-filter'){s.statusFilter=v;}
 else if(a==='filter'){s.tag=v;}
 else if(a==='clear-search'){s.filters=[];s.types=[];s.categories=[];s.hostTypes=[];s.openTo=[];s.query='';s.homePage=1;}
 else if(a==='home-page'){s.homePage=Number(v);window.scrollTo(0,0);}
 else if(a==='home-more'){s.homeShowCategories=!s.homeShowCategories;}
 else if(a==='home-facet'){const n=Number(v), selected=s.homeCategoryOpen||[];s.homeCategoryOpen=selected.includes(n)?selected.filter(x=>x!==n):[...selected,n];}
 else if(a==='home-trending'){s.homeMoreTrending=!s.homeMoreTrending;}
 else if(a==='home-deadlines'){s.homeMoreDeadlines=!s.homeMoreDeadlines;}
 else if(a==='home-copy'){navigator.clipboard?.writeText(location.href)?.then(()=>toast('Link copied')).catch(()=>toast('Could not copy the link'));return;}
 else if(a==='home-other-competition'){toast('Registration is not available.');return;}
 else if(['home-language','home-profile','home-article','home-quick-links'].includes(a)){dialog=a;}
 else if(a==='activity-quick'&&s.page==='activities'&&s.team.form){dialog='activity-quick';}
 else if(a==='activity-open'&&dialog==='activity-quick'&&s.team.form&&['info','application'].includes(v)){s.role='participant';s.eventFocus='overview';go('event',v==='application'&&s.team.registered?'team':'overview');if(v==='application'&&mayConfirmApplication())dialog='confirm';}
 else if(a==='quick'){dialog='quick-'+v;}
 else if(a==='create-draft'){toast(s.draft?'Có một bản nháp trên trình duyệt này.':'Chưa có bản nháp.');}
 else if(a==='preview-draft'){$('.preview')?.scrollIntoView({block:'center'});return;}
 else if(a==='sample'){toast('Đây là thẻ minh họa. Mở cuộc thi TEST V1 để thử luồng đầy đủ.');}
 else if(a==='about'||a==='reset-confirm'){dialog=a==='about'?'about':'reset';}
 else if(a==='existing-import'){toast('Đây là tính năng hiện có của Hustlyspace; không tải tài liệu hay chạy trích xuất trong V1.');}
 else if(a==='reset'){applicantClearTemporaryMedia();s=initial();dialog='';answer=null;assistantKind='';}
 else if(a==='close-dialog'){if(dialog==='create-incomplete'||dialog==='create-event-locked'){const locked=dialog==='create-event-locked';dialog='';modal();$(locked?'[data-a=preview-draft]':'#create-basic [aria-invalid=true]')?.focus();return;}if(dialog==='create-delete-draft')creatorDeleteDraftId='';dialog='';}
 else if(a==='ai'&&enhancementOn){assistantKind=v;answer=null;dialog='';}
 else if(a==='close-ai'){assistantKind='';answer=null;}
 else if(a==='analyze'){s.audit=true;}
 else if(a==='apply-fix'&&s.audit){c.min=ruleMin();if(c.max<c.min)c.max=c.min;s.rehearsal=null;toast('BTC đã duyệt chỉnh cấu hình.');}
 else if(a==='rehearse'){s.rehearsal=[1,2,3].map(n=>{const pass=n>=c.min&&n<=c.max, want=n>=ruleMin()&&n<=3;return {label:'Đội '+n+' người',text:(pass?'Chốt được theo cấu hình. ':'Chưa chốt được theo cấu hình. ')+(pass===want?'Khớp thể lệ.':'Khác kỳ vọng theo thể lệ.'),ok:pass===want}});s.rehearsal.push({label:'Nộp bài',text:t.advanced&&c.roundOpen?'Đội hiện có quyền nộp bài.':'Chưa thể nộp: cần vào vòng và mở nhận bài.',ok:true});}
 else if(a==='reg-toggle'&&s.role==='organizer'&&s.page==='host'&&s.tab==='info'&&s.hostInfo==='team'){c.reg=!c.reg;toast(c.reg?'Registration opened.':'Registration closed.');}
 else if(a==='round-toggle'&&s.role==='organizer'&&s.page==='host'&&s.tab==='teams'&&s.hostRound==='build'){c.roundOpen=!c.roundOpen;toast(c.roundOpen?'Submissions are open.':'Submissions are closed.');}
 else if(a==='confirm-open'&&mayConfirmApplication()){dialog='confirm';}
 else if(a==='pick-teams'&&!multiPhases()&&s.role==='organizer'&&s.page==='host'&&s.tab==='teams'&&s.hostRound==='reg'&&t.registered&&!t.advanced){dialog='pick';}
 else if(a==='team-details'&&s.role==='organizer'&&s.page==='host'&&s.tab==='teams'&&hostRosterVisible()){dialog='team';}
 else if(a==='submit-open'&&maySubmitEntry()){dialog='submission';}
 else if(a==='view-sub'&&t.submitted){dialog='sub-view';}
 else if(a==='preview-ticket'&&answer?.need&&!s.ticket){dialog='report';}
 else if(a==='send-ticket'&&answer?.need&&!s.ticket){s.ticket={question:answer.question,source:answer.source,snapshot:t.size+' người · '+status(),reply:''};dialog='';toast('Đã chuyển ca CA-014.');}
 else if(a==='incident'){s.incident=!s.incident;}
 else if(a==='run-review'&&t.submitted){s.reviewRun=true;}
 else if(a==='award-open'&&t.submitted){dialog='award';}
 else if(a==='draft-plan'){s.planDraft=s.ticket?'Chạy lại ca đăng ký CA-014 trước khi mở mùa tới và hướng dẫn rõ cách xác nhận đội.':'Rà góp ý gốc và xác minh điểm vướng trước khi đổi hướng dẫn.';}
 else if(a==='approve-plan'&&s.planDraft){s.plan=s.planDraft;s.planDraft='';toast('Đã lưu việc cho mùa sau.');}
 render();
 if(a==='ai')$('#assistant button')?.focus();else if(a.includes('open')||a==='pick-teams'||a==='round-list'||a==='round-setup'||a==='round-help'||a==='announcement-new'||a==='results-publish'||a==='preview-ticket'||a==='reset-confirm')$('#dialog button')?.focus();else if(['go','etab','htab','role'].includes(a))window.scrollTo(0,0);
});
document.addEventListener('keydown',e=>{if(creatorPickerKey(e))return;if(e.key==='Escape'){if(creatorDismissDraftMenu(true))return;if(dialog==='create-delete-draft')creatorDeleteDraftId='';if(dialog==='project-new'&&projectDraft&&(projectDraft.title||projectDraft.desc||projectDraft.duration))dialog='project:discard';else if(dialog)dialog='';else assistantKind='';render();}});
try{const pid=new URLSearchParams(location.search).get('project');if(pid&&allProjects().some(p=>p.id===pid)){go('project-detail');s.projectSelected=pid;s.projectDetailsTab='Details';}}catch{}
window.addEventListener?.('storage',e=>{
 if(!creatorStandaloneEvent&&s.page==='create'&&s.creatorDraftId&&e.key===creatorEditKey(s.creatorDraftId)&&e.newValue){
  if(s.tab!=='overview'&&!dialog&&!document.activeElement?.closest('input,textarea,select,[contenteditable]'))render();
  return;
 }
 if(e.key!==fixtureStorageKey||!e.newValue)return;
 let remote;try{remote=JSON.parse(e.newValue);}catch{return;}
 if(!fixturePull(remote))return;
 if(dialog||s.page==='create'||document.activeElement?.closest('form,input,textarea,[contenteditable]'))return;
 render(false);
});
render();

document.addEventListener('input',e=>{
 if(e.target?.id==='hostShareEmail'&&dialog==='host-share'){
  const b=$('#hostShareButton');if(b)b.disabled=!e.target.validity.valid||!e.target.value;
 }
});

document.addEventListener('change',hostAwardChange);
