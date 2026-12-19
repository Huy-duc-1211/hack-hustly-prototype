// Participant-only v47 presentation. Round selection, gates, rules and PDF handling stay with the existing flow.
const styles=`
.v47-rounds{--vr-card:#1e1f23;--vr-border:#33343a;--vr-label:#a6a7ad;--vr-accent:#ff8f88;--vr-ink:#f3f3f5;box-sizing:border-box;display:grid;grid-template-columns:minmax(230px,325px) minmax(0,1fr);gap:26px;width:min(1530px,calc(100vw - 56px));position:relative;left:50%;transform:translateX(-50%);margin:6px 0 32px;color:var(--vr-ink)}
.v47-rounds [data-v47-copy=vi],:root[lang=vi] .v47-rounds [data-v47-copy=en]{display:none}:root[lang=vi] .v47-rounds [data-v47-copy=vi]{display:inline}
.v47-rounds__rail,.v47-rounds__detail,.v47-rounds__rail nav{display:grid;min-width:0;gap:12px;align-content:start}
.v47-rounds__rail h2,.v47-rounds__card h3{font-size:13px;letter-spacing:.075em;font-weight:720;margin:0;color:var(--vr-label)}
.v47-rounds__rail h2{margin:7px 0 2px}
.v47-rounds__tile{display:flex;align-items:center;gap:11px;min-width:0;min-height:70px;background:transparent;color:inherit;text-align:left;border:1px solid transparent;border-radius:17px;padding:11px 12px;cursor:pointer;font:inherit}
.v47-rounds__tile:hover,.v47-rounds__tile[aria-pressed=true]{background:var(--vr-card);border-color:var(--vr-border)}
.v47-rounds__tile:focus-visible{outline:2px solid var(--vr-accent);outline-offset:2px}
.v47-rounds__marker{display:grid;place-items:center;flex:0 0 29px;width:29px;height:29px;border:1px solid var(--vr-border);border-radius:50%;font-size:12px;font-weight:730;color:var(--vr-label);background:#ffffff09}
.v47-rounds__tile[data-state=done] .v47-rounds__marker{color:#7cdbab;background:#80d5ab23;border-color:transparent}.v47-rounds__tile[data-state=live] .v47-rounds__marker{color:var(--vr-accent);border-color:#ff8f8855;background:#ff8f8814}
.v47-rounds__line{display:grid;gap:4px;min-width:0;flex:1}.v47-rounds__line b,.v47-rounds__card p,.v47-rounds__headline h2{overflow-wrap:anywhere}.v47-rounds__line small{color:var(--vr-label);font-size:12px}
.v47-rounds__tag{display:inline-flex;align-items:center;color:var(--vr-label);border-radius:999px;background:#ffffff0d;padding:4px 8px;white-space:nowrap;font-size:11px;font-weight:700}.v47-rounds__tag[data-state=done]{color:#7cdbab;background:#80d5ab1b}.v47-rounds__tag[data-state=live]{color:var(--vr-accent);background:#ff8f881e}
.v47-rounds__detail{gap:16px}.v47-rounds__headline{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-width:0}.v47-rounds__headline h2{font-size:32px;line-height:1.16;margin:0}
.v47-rounds__overview{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.v47-rounds__card{min-width:0;border:1px solid var(--vr-border);border-radius:20px;background:var(--vr-card);padding:17px 20px}.v47-rounds__card p{margin:10px 0 0}.v47-rounds__card > .btn,.v47-rounds__card > .submission-receipt{margin-top:10px}.v47-rounds__card .submission-receipt{min-width:0}
.v47-rounds__schedule{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin:12px 0 0}.v47-rounds__schedule dt{color:var(--vr-label);font-size:12px}.v47-rounds__schedule dd{margin:4px 0 0;font-size:14px;font-weight:680;overflow-wrap:anywhere}
.v47-rounds__result{display:flex;align-items:flex-start;gap:9px;font-weight:680}.v47-rounds__result[data-positive=true]{color:#7cdbab}
.v47-rounds__rules{border-top:3px solid var(--vr-accent)}.v47-rounds__rules p{white-space:pre-wrap}
.event-light .v47-rounds,:root[data-theme=light] .v47-rounds{--vr-card:#fbfbfc;--vr-border:#d6d6dc;--vr-label:#5b5f68;--vr-accent:#ad3d3c;--vr-ink:#25252b}.event-light .v47-rounds__tag[data-state=done],.event-light .v47-rounds__result[data-positive=true],.event-light .v47-rounds__tile[data-state=done] .v47-rounds__marker,:root[data-theme=light] .v47-rounds__tag[data-state=done],:root[data-theme=light] .v47-rounds__result[data-positive=true],:root[data-theme=light] .v47-rounds__tile[data-state=done] .v47-rounds__marker{color:#13603a}
@media(max-width:1080px){.v47-rounds{grid-template-columns:minmax(230px,265px) minmax(0,1fr);width:100%;left:auto;transform:none;gap:18px}}
@media(max-width:760px){.v47-rounds,.v47-rounds__overview{grid-template-columns:minmax(0,1fr);gap:13px}.v47-rounds__rail nav{gap:5px}.v47-rounds__tile{min-height:53px}.v47-rounds__headline h2{font-size:24px}.v47-rounds__card{padding:14px}}
`;

export default function addV47ParticipantRounds(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 participant rounds anchor changed: '+a);source=source.replace(a,()=>b);};
 once('function phaseParticipantView(){',`
const v47ParticipantRoundsStyle=${JSON.stringify(styles)};
function v47ParticipantRounds(c,t){
 if(!document.getElementById('v47-participant-rounds-style')){
  const node=document.createElement('style');node.id='v47-participant-rounds-style';node.textContent=v47ParticipantRoundsStyle;document.head.append(node);
 }
 const tx=(v,e)=>'<span data-no-i18n data-v47-copy="vi" lang="vi">'+esc(v)+'</span><span data-no-i18n data-v47-copy="en" lang="en">'+esc(e)+'</span>';
 const displayName=p=>p.key==='reg'?tx('Đăng ký','Registration'):esc(p.name);
 const nav=tx('CÁC VÒNG THI','CONTEST ROUNDS');
 const reg=hostWorkflowRound('reg',c);
 const list=[reg,...authoredPhases(c)];
 const selected=s.partRound==='reg'?reg:participantPhase()||reg;
 const registration=selected.key==='reg';
 const dateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'});
 const timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const fullFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric'});
 const valid=x=>Number.isFinite(x)&&x>0;
 const stamp=(x,k)=>valid(x)?'<time datetime="'+new Date(x).toISOString()+'">'+esc(fullFormat.format(x)+(k?' · '+timeFormat.format(x):''))+'</time>':'–';
 const now=Date.now();
 const state=(start,end)=>valid(end)&&end<=now?'done':valid(start)&&start>now?'upcoming':valid(start)&&valid(end)?'live':'unknown';
 const label=k=>k==='done'?tx('Đã xong','Completed'):k==='live'?tx('Đang diễn ra','Ongoing'):k==='upcoming'?tx('Sắp diễn ra','Upcoming'):tx('Chưa có lịch','Not scheduled');
 const badge=k=>'<span class="v47-rounds__tag" data-state="'+k+'">'+label(k)+'</span>';
 const items=list.map(p=>{
  const a=phaseStart(p),b=phaseEnd(p),k=state(a,b);
  const range=[a,b].filter(valid).map(x=>dateFormat.format(x)).join(' – ');
  return '<button class="v47-rounds__tile" type="button" data-a="part-round:'+p.key+'" data-state="'+k+'" aria-pressed="'+String(p.key===selected.key)+'" aria-controls="v47-round-selected">'+
   '<span class="v47-rounds__marker" aria-hidden="true">'+(k==='done'?'✓':p.n)+'</span><span class="v47-rounds__line"><b data-no-i18n>'+displayName(p)+'</b>'+(range?'<small>'+esc(range)+'</small>':'')+'</span>'+badge(k)+'</button>';
 }).join('');
 const start=phaseStart(selected),end=phaseEnd(selected),current=state(start,end);
 const receipt=registration?null:phaseReceipt(selected),entered=registration?t.registered:phaseEntered(selected);
 const released=!registration&&v47RealRounds.result(selected);
 const positive=released?!!released.chosen:Boolean(entered||receipt);
 const result=released?((released.chosen?(released.final?tx('Được chọn ở vòng cuối','Selected in final round'):tx('Được đi tiếp','Advanced')):tx('Không được chọn','Not selected'))+(released.score!=null?' · '+released.score+'/100':'')):registration?(t.registered?tx('Đã xác nhận đăng ký','Registration confirmed'):tx('Chưa xác nhận đăng ký','Registration not confirmed')):receipt?.review?tx('BTC đã gửi nhận xét','Organizer feedback available'):receipt?tx('Đã nộp bài','Submitted'):entered?tx('Đội đã vào vòng','Team admitted'):tx('Đội chưa được chọn vào vòng','Team not admitted');
 const noRules='<p>'+tx('Vòng này chưa có thể lệ.','No rules for this round yet.')+'</p>';
 let proof, rules;
 if(registration){
  proof='<p>'+ (t.registered?tx('Đội đã chốt đăng ký.','Your team registration is confirmed.'):tx('Chưa có hồ sơ đăng ký đã xác nhận.','No confirmed team entry.'))+'</p>';
  rules=c.roundGuideURL?hostRoundRuleDetails({roundGuideURL:c.roundGuideURL},true):noRules;
 }else{
  proof=receipt?'<div class="submission-receipt">'+note(tx('Đã nhận ','Received ')+esc(receipt.file),'good')+btn('phase-view-sub:'+selected.key,tx('Xem bài nộp','View submission'))+'</div>':phaseCanSubmit(selected)?btn('phase-submit-open:'+selected.key,tx('Nộp bài','Submit'),'primary'):'<p>'+ (current==='done'?tx('Vòng thi đã kết thúc.','This round has ended.'):entered?tx('Chưa thể nộp bài.','Submissions are not available yet.'):tx('Đội chưa được chọn vào vòng.','Your team has not been admitted to this round.'))+'</p>';
  if(receipt?.review&&!released)proof+='<p><b>'+tx('Nhận xét của BTC:','Organizer feedback:')+'</b> <span data-no-i18n>'+esc(receipt.review)+'</span></p>';
  const config=phaseConfig(selected);
  rules=config.roundInstructions||config.roundGuideURL||config.roundRuleItems?phaseRulesView(selected):noRules;
 }
 const panel=(title,body,cls='')=>'<section class="v47-rounds__card '+cls+'"><h3>'+title+'</h3>'+body+'</section>';
 const schedule='<dl class="v47-rounds__schedule"><div><dt>'+tx('Mở vòng','Opens')+'</dt><dd>'+stamp(start,true)+'</dd></div><div><dt>'+ (registration?tx('Hạn đăng ký','Registration deadline'):tx('Hạn nộp bài','Submission deadline'))+'</dt><dd>'+stamp(end,true)+'</dd></div></dl>';
 return '<div class="v47-rounds">'+
  '<aside class="v47-rounds__rail"><h2 id="v47-rounds-nav">'+nav+'</h2><nav aria-labelledby="v47-rounds-nav">'+items+'</nav></aside>'+
  '<section class="v47-rounds__detail" id="v47-round-selected" aria-labelledby="v47-round-title"><div class="v47-rounds__headline"><h2 id="v47-round-title" data-no-i18n>'+displayName(selected)+'</h2>'+badge(current)+'</div>'+
  '<div class="v47-rounds__overview">'+panel(tx('LỊCH TRÌNH','SCHEDULE'),schedule)+panel(tx('KẾT QUẢ','RESULT'),'<p class="v47-rounds__result" data-positive="'+positive+'">'+(positive?'<span aria-hidden="true">✓</span>':'')+result+'</p>')+'</div>'+
  panel(tx('BÀI NỘP CỦA TEAM','TEAM SUBMISSION'),proof)+panel(tx('THỂ LỆ VÒNG','ROUND RULES'),rules,'v47-rounds__rules')+'</section></div>';
}
function phaseParticipantView(){`);
 once('if(multiPhases(c))return eventPool(t,c,phaseParticipantView());','if(c.actualId&&s.role===\'participant\'&&multiPhases(c))return eventPool(t,c,v47ParticipantRounds(c,t));\n  if(multiPhases(c))return eventPool(t,c,phaseParticipantView());');
 return source;
}
