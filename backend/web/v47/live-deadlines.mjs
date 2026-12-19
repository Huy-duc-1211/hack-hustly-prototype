// Reuse the v47 clock tick. Only repaint the participant panel on a boundary
// or a change in the signed-in team's server state. Leave dialogs and drafts alone.
export default function addLiveDeadlines(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('V47 deadline hook changed: '+a);source=source.replace(a,()=>b);};
 once('function v47ParticipantRounds(c,t){',String.raw`function v47UpdateRoundPanel(){
  const root=document.querySelector('.v47-rounds[data-next-change]');
  if(!root||!phaseParticipant())return;
  const focused=root.contains(document.activeElement)?document.activeElement.getAttribute('data-a'):null;
  const temp=document.createElement('template');
  temp.innerHTML=v47ParticipantRounds(s.c,s.team);
  const updated=temp.content.firstElementChild;
  root.replaceWith(updated);
  window.hustlyLanguage?.sync('.v47-rounds');
  if(focused)Array.from(updated.querySelectorAll('[data-a]')).find(b=>b.dataset.a===focused)?.focus({preventScroll:true});
 }
 function v47ParticipantRounds(c,t){`);
 once("return '<div class=\"v47-rounds\">'+",String.raw`const nextChange=Math.min(...list.flatMap(p=>[phaseStart(p),phaseEnd(p)]).filter(x=>valid(x)&&x>now));
 return '<div class="v47-rounds" data-next-change="'+(Number.isFinite(nextChange)?nextChange:0)+'">'+`);
 once('const hostPdfCount=scope=>db.bridge',String.raw`let lastCheck=0,checking=false;
 async function refreshParticipant(now,boundary){
  const bridge=db.bridge;
  if(!bridge?.model?.entry||bridge.model.owner||db.busy||db.state!=='ready'||checking||(!boundary&&now-lastCheck<8000))return;
  const epoch=db.epoch;
  lastCheck=now;checking=true;
  try{
   const feed=await bridge.request(bridge.api+path);
   if(db.bridge!==bridge||epoch!==db.epoch||db.busy||feed.viewer!==v47AccountHandle||feed.owner!==false||!Array.isArray(feed.entries))return;
   if(JSON.stringify([db.states,db.results])===JSON.stringify([feed.entries,feed.results]))return;
   db.states=feed.entries;db.results=feed.results;
   v47UpdateRoundPanel();
  }catch{/* Keep the last verified permissions until the next successful read. */}
  finally{checking=false;}
 }
 const hostPdfCount=scope=>db.bridge`);
 once('return {is,settings,entered,receipt,observe,hostRows,','return {refreshParticipant,is,settings,entered,receipt,observe,hostRows,');
 once('function v47TickRegistrationClock(){',String.raw`function v47ClockIcon(size){
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2.5"/></svg>';
 }
 function v47CardTimes(open,close,end,closed=false){
  return {opens:Number(open)||0,closes:Number(close)||0,ends:Number(end)||0,closed};
 }
 function v47CardTimeText(t,now){
  const vi=document.documentElement.lang==='vi';
  if(t.closed||(t.ends>0&&t.ends<=now))return ['Completed',vi?'Đã kết thúc':'Completed'];
  const upcoming=t.opens>now;
  if(!upcoming&&t.closes<=now)return ['Ongoing',vi?'Đã đóng đăng ký':'Registration closed'];
  const n=Math.ceil(((upcoming?t.opens:t.closes)-now)/1000);
  const days=Math.floor(n/86400);
  const hms=[Math.floor(n%86400/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
  const time=(days?days+(vi?' ngày ':'d '):'')+hms;
  return upcoming?['Upcoming',(vi?'Mở sau ':'Opens in ')+time]:['Open',vi?'Còn '+time+' để ứng tuyển':time+' left to apply'];
 }
 function v47CardTimer(t){
  const [status,label]=v47CardTimeText(t,Date.now());
  return '<span data-no-i18n data-v47-card-clock="'+[t.opens,t.closes,t.ends,+t.closed].join(',')+'" data-status="'+status+'" style="font-variant-numeric:tabular-nums">'+esc(label)+'</span>';
 }
 function v47TickLiveDates(){
  if(document.hidden)return;
  const now=Date.now();
  for(const node of document.querySelectorAll('[data-v47-card-clock]')){
   const [open,close,end,closed]=node.dataset.v47CardClock.split(',').map(Number);
   const [status,label]=v47CardTimeText(v47CardTimes(open,close,end,closed),now);
   if(node.textContent!==label)node.textContent=label;
   if(node.dataset.status!==status){
    node.dataset.status=status;
    node.closest('.home-deadline')?.classList.toggle('is-open',status==='Open');
    const statusBadge=node.closest('.home-listcard')?.querySelector('.home-status');
    if(statusBadge){statusBadge.outerHTML=homeStatusBadge({status});window.hustlyLanguage?.sync('.home-status');}
   }
  }
  const panel=document.querySelector('.v47-rounds[data-next-change]');
  if(!panel||!phaseParticipant())return;
  const due=Number(panel.dataset.nextChange);
  const boundary=due>0&&now>=due;
  if(boundary)v47UpdateRoundPanel();
  if(v47RealRounds.is())void v47RealRounds.refreshParticipant(now,boundary);
 }
 document.addEventListener('visibilitychange',v47TickLiveDates);
 window.addEventListener('pageshow',v47TickLiveDates);
 function v47TickRegistrationClock(){
  v47TickLiveDates();`);
 once("days:accepted?Math.max(1,Math.ceil((row.registration_close-now)/86400000)):0,","cardTimes:v47CardTimes(row.registration_open,row.registration_close,row.submission_close),days:accepted?Math.ceil((row.registration_close-now)/86400000):0,");
 once("const homeDeadline=e=>e.status===","const homeDeadline=e=>e.real&&e.cardTimes?v47CardTimer(e.cardTimes):e.status===");
 once("const timing=status==='Open'?Math.max(1,Math.ceil((close-now)/86400000))+'d left to apply':status==='Upcoming'?'Opens soon':status==='Ongoing'?'Registration closed':'Completed';",
 "const cardTimes=v47CardTimes(opened,close,end,row.visibility==='closed'),timing=v47CardTimeText(cardTimes,now)[1];");
 once('},status,timing,range:[date(opened),date(end)]','},status,timing,cardTimes,range:[date(opened),date(end)]');
 once("'+esc(timing)+'</span>'+[city,range]","'+(info.cardTimes?v47CardTimer(info.cardTimes):esc(timing))+'</span>'+[city,range]");
 once('<i aria-hidden="true"></i>\'+(info.cardTimes?', '\'+(info.cardTimes?v47ClockIcon(14):\'<i aria-hidden="true"></i>\')+(info.cardTimes?');
 once('<i aria-hidden="true"></i>\'+homeDeadline(e)+\'</span>\'+(!e.real', '\'+(e.cardTimes?v47ClockIcon(14):\'<i aria-hidden="true"></i>\')+homeDeadline(e)+\'</span>\'+(!e.real');
 once(":'<span>'+esc(c.title.trim().split",":info.cardTimes?v47ClockIcon(56):'<span>'+esc(c.title.trim().split");
 return source;
}
