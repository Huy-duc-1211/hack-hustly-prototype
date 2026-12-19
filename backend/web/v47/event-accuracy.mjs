/** Keep original event screens and show the true state/timeline of connected events. */
export default function addEventAccuracy(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 event data anchor changed: '+a.slice(0,100));source=source.replace(a,()=>b);};
 const missed='<p class="small muted closed-hint">Missed it? Follow the rounds live in the pool and get notified when the next season opens.</p>';
 once(missed,"'+(t.registered?'':'"+missed+"')+'");
 once("ends:endLabel(raw.registration_close),","ends:endLabel(raw.registration_close),actualRegistrationClose:Number(raw.registration_close),actualSubmissionEnds:endLabel(raw.submission_close),actualSubmissionClose:Number(raw.submission_close),");

 once("function competitionEvent(t,c,main){",String.raw`function v47RegistrationClock(deadline,now=Date.now()){
  const total=Math.max(0,Math.ceil((deadline-now)/1000));
  const days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60),seconds=total%60;
  return [days&&days+'d',(days||hours)&&hours+'h',minutes+'m',seconds+'s'].filter(Boolean).join(' ');
 }
 function v47TickRegistrationClock(){
  const clock=$('[data-v47-registration-deadline]');
  if(!clock)return;
  const deadline=Number(clock.getAttribute('data-v47-registration-deadline'));
  if(!Number.isSafeInteger(deadline)||deadline<=0)return;
  const label=v47RegistrationClock(deadline);
  if(clock.textContent!==label)clock.textContent=label;
 }
 function competitionEvent(t,c,main){`);
 once(String.raw`'<p class="small muted">Applications close in</p><strong class="deadline">'+(time[0]?time[0]+'d '+time[1]+'h':time[1]?time[1]+'h '+time[2]+'m':time[2]+'m '+time[3]+'s')+'</strong>'`,
      String.raw`'<p class="small muted">Applications close in</p><strong class="deadline"'+(Number.isSafeInteger(c.actualRegistrationClose)&&c.actualRegistrationClose>0?' data-v47-registration-deadline="'+c.actualRegistrationClose+'"':'')+'>'+(Number.isSafeInteger(c.actualRegistrationClose)&&c.actualRegistrationClose>0?v47RegistrationClock(c.actualRegistrationClose):time[0]?time[0]+'d '+time[1]+'h':time[1]?time[1]+'h '+time[2]+'m':time[2]+'m '+time[3]+'s')+'</strong>'`);
 once("setInterval(()=>{const clocks=[$('[data-pool-clock]')","setInterval(()=>{v47TickRegistrationClock();const clocks=[$('[data-pool-clock]')");

 once("function eventPool(t,c,main){",String.raw`function v47PoolTime(value){
  const n=Number(value);
  return Number.isSafeInteger(n)&&n>0&&n<=8640000000000000-25200000?n:0;
 }
 function v47PoolRound(c,now=Date.now()){
  const model=window.v47RealEvent?.model;
  if(!c?.actualId||model?.id!==c.actualId)return null;
  const rounds=(model.rounds||[]).filter(r=>v47PoolTime(r.starts_at)&&v47PoolTime(r.ends_at)>v47PoolTime(r.starts_at))
   .slice().sort((a,b)=>Number(a.starts_at)-Number(b.starts_at));
  const started=rounds.filter(r=>Number(r.starts_at)<=now);
  return started.filter(r=>Number(r.ends_at)>now).at(-1)||started.at(-1)||rounds[0]||null;
 }
 function v47PoolClockParts(deadline,now=Date.now()){
  if(!v47PoolTime(deadline))return ['--','--','--','--'];
  const n=Math.max(0,Math.ceil((deadline-now)/1000));
  return [Math.floor(n/86400),Math.floor(n%86400/3600),Math.floor(n%3600/60),n%60];
 }
 function v47PoolDeadlineText(deadline){
  if(!v47PoolTime(deadline))return '-';
  const [date,time]=new Date(deadline+25200000).toISOString().slice(0,16).split('T');
  return date.split('-').reverse().join('/')+' '+time;
 }
 function eventPool(t,c,main){`);
 once("round=authoredRoundName(c,'Build Phase'), appDeadline=String(c.ends||'').replace(' · ',' '), countdown=inRound?eventCountdown({...c,details:null}):eventCountdown(c)",
      "poolRound=inRound&&c.actualId?v47PoolRound(c):null, round=poolRound?.name||authoredRoundName(c,'Build Phase'), poolDeadline=c.actualId?v47PoolTime(inRound?(poolRound?poolRound.ends_at:c.actualSubmissionClose):c.actualRegistrationClose):0, appDeadline=c.actualId?v47PoolDeadlineText(poolDeadline):String(c.ends||'').replace(' · ',' '), countdown=c.actualId?v47PoolClockParts(poolDeadline):inRound?eventCountdown({...c,details:null}):eventCountdown(c)");
 once(String.raw`data-pool-clock>'+countdown.map`,
      String.raw`data-pool-clock'+(c.actualId?' data-v47-pool-deadline="'+(poolDeadline||'')+'"':'')+'>'+countdown.map`);
 once("eventCountdown(chosen).forEach((n,i)=>","(clock.hasAttribute('data-v47-pool-deadline')?v47PoolClockParts(Number(clock.getAttribute('data-v47-pool-deadline'))):eventCountdown(chosen)).forEach((n,i)=>");
 once("+(t.form?'<p class=\"muted\">Form đã được ghi. Trạng thái đội được xác nhận ở bước riêng.</p>'","+(t.registered&&c.actualId?'<p class=\"muted\">Đội đã xác nhận đăng ký.</p>':t.form?'<p class=\"muted\">Form đã được ghi. Trạng thái đội được xác nhận ở bước riêng.</p>'");
 once("if(kind==='round-info'){",String.raw`if(kind==='round-info'){
  if(c.actualId&&s.page==='event'){
   const source=v47EventBridge?.model?.rounds||[];
   const active=source.find(r=>r.submission_kind==='link')||source.at(-1);
   const stamp=t=>Number.isSafeInteger(t)&&t>0?new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
   if(!active)return '<h2>Rules</h2><p>Chưa công bố thể lệ vòng nộp bài.</p>';
   return '<h2><span data-no-i18n>'+esc(active.name)+'</span> info</h2><dl class="round-info-details"><dt>Round name</dt><dd data-no-i18n>'+esc(active.name)+'</dd><dt>Description</dt><dd data-no-i18n>'+esc(active.description||'—')+'</dd><dt>Starts</dt><dd>'+esc(stamp(active.starts_at))+'</dd><dt>Ends</dt><dd>'+esc(stamp(active.ends_at))+'</dd></dl>';
  }`);
 once("if(['notice-open','notice-read','pool-mark-read'].includes(action))","if(action==='round-help'){dialog='round-info';bridge.render();return true;}\n  if(['notice-open','notice-read','pool-mark-read'].includes(action))");
 once("state.page='event';state.tab='overview';state.role='participant';","state.page='event';state.tab=eventHistoryInitial?.view==='pool'&&poolIsTab(eventHistoryInitial.tab)?eventHistoryInitial.tab:'overview';state.role='participant';");
 return source;
}
