/** Keep original event screens and show the true state/timeline of connected events. */
export default function addEventAccuracy(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 event data anchor changed: '+a.slice(0,100));source=source.replace(a,()=>b);};
 once("ends:endLabel(raw.registration_close),","ends:endLabel(raw.registration_close),actualSubmissionEnds:endLabel(raw.submission_close),");
 once("appDeadline=String(c.ends||'').replace(' · ',' '), countdown=inRound?eventCountdown({...c,details:null})","appDeadline=String(c.actualId?c.actualSubmissionEnds:c.ends||'').replace(' · ',' '), countdown=inRound?eventCountdown({...c,details:null,ends:c.actualId?c.actualSubmissionEnds:c.ends})");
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
