// Reuse the original Feedback and Certificate tabs and participant Results view.
export default function addV47ResultTools(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 results hook changed: '+a.slice(0,75));source=source.replace(a,()=>b);};
 once('function setupFeedbackView(){','function setupFeedbackView(){\n if(s.c?.actualId)return v47ResultTools.ownerSurvey();');
 once('function setupCertificateView(){','function setupCertificateView(){\n if(s.c?.actualId)return v47ResultTools.ownerCertificates();');
 const marker=source.split('\n').find(line=>line.includes("main=card('<h2>Kết quả và phản hồi</h2>")&&line.includes('fbInvitationReady()?fbParticipantView()'));
 if(!marker)throw Error('v47 participant result panel not found.');
 once(marker,marker.replace("+(fbInvitationReady()?fbParticipantView():","+(c.actualId?v47ResultTools.participantView():fbInvitationReady()?fbParticipantView():"));
 once(" const tabs=poolTabs.map("," const tabs=(c.actualId&&v47ResultTools.hasParticipantPanel()?[...poolTabs,['results','Results']]:poolTabs).map(");
 once("(s.role==='organizer'?btn('go:host','Edit Event Page'):'')",
  "(s.role==='organizer'?btn('go:host','Edit Event Page'):c.actualId&&v47ResultTools.hasParticipantPanel()?btn('etab:results','View results'):'')");
 once(" if(model.owner&&v47HostNotices.click(bridge,action,value))return true;",
  " if(v47ResultTools.click(bridge,action,value))return true;\n if(model.owner&&v47HostNotices.click(bridge,action,value))return true;");
 once(" if(model.owner&&v47HostNotices.submit(bridge,event))return true;",
  " if(v47ResultTools.submit(bridge,event))return true;\n if(model.owner&&v47HostNotices.submit(bridge,event))return true;");
 once('bridge.decorate=()=>{if(model){','bridge.decorate=()=>{if(model){v47ResultTools.observe(bridge);');
 once("const v47EventBridge = (() => {",String.raw`const v47ResultTools=(()=>{
 const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
 const db={bridge:null,mode:'',query:'',answer:'',answers:[],cert:null,certs:[],teams:[],loadState:'idle',error:'',saving:false,ticket:0,visited:false};
 const active=()=>Boolean(db.bridge?.model&&db.bridge.model.id===s.c?.actualId);
 const hasParticipantPanel=()=>active()&&!!db.bridge.model.entry&&(!!db.query||!!db.cert);
 const text=x=>typeof x==='string'?x:'';
 async function call(tail,body){
  const headers={Accept:'application/json','X-Hustly-Viewer':v47AccountHandle};
  if(body!==undefined)headers['Content-Type']='application/json';
  const r=await fetch(db.bridge.api+tail,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers,body:body===undefined?undefined:JSON.stringify(body)});
  if(r.status===401){location.replace('/login?'+new URLSearchParams({next:location.pathname}));throw Error('Phiên đăng nhập đã hết hạn.');}
  let data;try{data=await r.json();}catch{throw Error('Không đọc được phản hồi máy chủ.');}
  if(!r.ok)throw Error(data.error||'Không thể thực hiện.');
  return data;
 }
 async function load(bridge,mode){
  db.bridge=bridge;db.mode=mode;db.loadState='busy';db.error='';const token=++db.ticket;
  try{
   if(mode==='certificate'){
    const [certs,teams]=await Promise.all([call('/certificates'),call('/entries')]);if(token!==db.ticket)return;
    if(!Array.isArray(certs.certificates)||!Array.isArray(teams.entries))throw Error();
    db.certs=certs.certificates.filter(c=>uuid.test(c?.entry_id??'')&&typeof c.label==='string');
    db.teams=teams.entries.filter(t=>uuid.test(t?.id??'')&&typeof t.team==='string'&&t.status==='reviewed');
   }else{
    const [q,r,c]=await Promise.all([call('/survey'),call('/feedback'),mode==='entrant'?call('/certificates'):null]);if(token!==db.ticket)return;
    db.query=text(q.question);
    if(mode==='entrant'){
     db.answer=text(r.answer);db.cert=typeof c.certificate?.label==='string'&&typeof c.certificate.team==='string'?c.certificate:null;
    }else{
     if(!Array.isArray(r.answers))throw Error();
     db.answers=r.answers.filter(x=>typeof x?.answer==='string');
    }
   }
   db.loadState='ready';db.error='';
  }catch(e){if(token===db.ticket){db.loadState='error';db.error=e.message||'Không tải được dữ liệu.';}}
  if(token===db.ticket)bridge.render();
 }
 function observe(bridge){
  if(!bridge.model.owner&&bridge.model.entry&&!db.visited){db.visited=true;void load(bridge,'entrant');}
 }
 const status=(mode)=>db.mode!==mode||db.loadState==='busy'?'<p class="muted" role="status">Đang tải…</p>':db.loadState==='error'?'<p class="muted" role="alert">'+esc(db.error)+'</p>'+btn('v47-results-retry','Thử lại'):'';
 const h=(group,title,desc,contents)=>'<section class="host-ops setup-admin host-ops-'+group+'"><div class="host-ops-head"><div><h2>'+title+'</h2><p>'+desc+'</p></div></div>'+contents+'</section>';
 const attrs=()=>db.saving?' disabled':'';
 function ownerSurvey(){
  if(!db.bridge?.model.owner)return '';
  const head='Thu phản hồi trong trang Kết quả của đội đã đăng ký; không gửi email hay đặt lịch.';
  const pending=status('survey');if(pending)return h('feedback','Feedback cuộc thi',head,pending);
  return h('feedback','Feedback cuộc thi',head,
   card('<h3>Câu hỏi</h3><form id="v47-real-survey" class="stack"><label for="v47-survey-question">Câu hỏi khảo sát</label><textarea id="v47-survey-question" name="question" maxlength="350" required'+(db.answers.length?' readonly':'')+'>'+esc(db.query)+'</textarea>'+
    '<p class="small muted">'+(db.answers.length?'Đã có phản hồi, không thể đổi câu hỏi.':'Mỗi cuộc thi có một câu hỏi trả lời bằng văn bản.')+'</p><div class="actions"><button type="submit" class="btn primary"'+attrs()+(db.answers.length?' disabled':'')+'>'+(db.query?'Lưu câu hỏi':'Mở khảo sát')+'</button></div></form>','stack host-feedback-questions')+
   card('<h3>Phản hồi</h3>'+(db.answers.length?'<ul>'+db.answers.map(a=>'<li data-no-i18n>'+esc(a.answer)+'</li>').join('')+'</ul>':'<p class="muted">Chưa có phản hồi.</p>'),'stack host-feedback-responses'));
 }
 function ownerCertificates(){
  if(!db.bridge?.model.owner)return '';
  const head='Cấp một chứng nhận trong web cho mỗi đội đã được nhận xét; không gửi email hoặc hẹn giờ.';
  const pending=status('certificate');if(pending)return h('certificate','Giải thưởng &amp; chứng nhận',head,pending);
  const teams=db.teams.filter(t=>!db.certs.some(c=>c.entry_id===t.id));
  return h('certificate','Giải thưởng &amp; chứng nhận',head,
   card('<h3>Cấp chứng nhận</h3>'+(teams.length?'<form id="v47-real-certificate" class="stack"><label for="v47-cert-team">Đội nhận chứng nhận</label><select id="v47-cert-team" name="team" required><option value="">Chọn đội</option>'+teams.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.team)+'</option>').join('')+'</select><label for="v47-cert-label">Tên chứng nhận</label><input id="v47-cert-label" name="label" maxlength="100" required><div class="actions"><button class="btn primary" type="submit"'+attrs()+'>Cấp chứng nhận</button></div></form>':'<p class="muted">Không còn đội đã được nhận xét cần cấp chứng nhận.</p>'),'stack host-ops-foot')+
   card('<h3>Chứng nhận đã cấp</h3>'+(db.certs.length?'<ul>'+db.certs.map(c=>'<li data-no-i18n>'+esc(c.team)+' · '+esc(c.label)+'</li>').join('')+'</ul>':'<p class="muted">Chưa cấp chứng nhận.</p>'),'stack host-cert-map'));
 }
 function participantView(){
  if(!db.bridge?.model.entry)return '<p class="muted">Chỉ đội đã đăng ký mới xem phản hồi hoặc chứng nhận.</p>';
  const pending=status('entrant');if(pending)return pending;
  const survey=db.query?'<form class="stack" id="v47-real-feedback"><h3>Phản hồi cuộc thi</h3><label for="v47-real-answer" data-no-i18n>'+esc(db.query)+'</label><textarea id="v47-real-answer" name="answer" maxlength="2000" required>'+esc(db.answer)+'</textarea><div class="actions"><button type="submit" class="btn primary"'+attrs()+'>'+(db.answer?'Cập nhật phản hồi':'Gửi phản hồi')+'</button></div></form>':'';
  const cert=db.cert?'<div class="stack" data-certificate><h3>Chứng nhận</h3><b data-no-i18n>'+esc(db.cert.label)+'</b><p data-no-i18n>'+esc(db.cert.team)+' · '+esc(db.cert.competition)+'</p><p data-no-i18n>'+esc(db.cert.issuer)+'</p>'+btn('v47-print-cert','In chứng nhận')+'</div>':'';
  return survey+cert||'<p class="muted">Chưa có khảo sát hoặc chứng nhận cho đội.</p>';
 }
 function print(){
  const c=db.cert;if(!c)return;
  // A same-origin, temporary frame prints only this authenticated team's actual certificate.
  const frame=document.createElement('iframe');frame.title='Chứng nhận';frame.style.cssText='position:fixed;width:1px;height:1px;border:0;left:-100px;';
  frame.srcdoc='<!doctype html><meta charset="utf-8"><title>Chứng nhận</title><main style="font:20px system-ui;text-align:center;padding:50px;border:2px solid #171717"><h1>'+esc(c.label)+'</h1><p>'+esc(c.team)+'</p><p>'+esc(c.competition)+'</p><p>'+esc(c.issuer)+'</p></main>';
  frame.onload=()=>{frame.contentWindow?.addEventListener('afterprint',()=>frame.remove(),{once:true});frame.contentWindow?.focus();frame.contentWindow?.print();};
  document.body.append(frame);setTimeout(()=>frame.remove(),120000);
 }
 function click(bridge,a,v){
  if(bridge.model.owner&&a==='htab'&&['survey','certificate'].includes(v)){
   dialog='';void load(bridge,v);bridge.navigate('host',v);return true;
  }
  if(a==='v47-results-retry'&&db.bridge){void load(bridge,db.mode);bridge.render();return true;}
  if(a==='v47-print-cert'&&!bridge.model.owner&&s.page==='event'&&s.tab==='results'){print();return true;}
  return false;
 }
 async function write(tail,body,mode,ok,form){
  if(db.saving)return;db.saving=true;
  const button=form.querySelector('button[type=submit]');if(button)button.disabled=true;
  try{
   await call(tail,body);
   db.saving=false;
   if(db.mode===mode)await load(db.bridge,mode);
   toast(ok);
  }catch(e){
   db.saving=false;
   if(button?.isConnected)button.disabled=false;
   toast(e.message);
  }
 }
 function submit(bridge,event){
  const form=event.target,id=form?.id;
  if(!['v47-real-survey','v47-real-certificate','v47-real-feedback'].includes(id))return false;
  if(db.saving||db.loadState!=='ready')return true;
  const fd=new FormData(form);
  if(id==='v47-real-survey'&&bridge.model.owner&&s.tab==='survey')void write('/survey',{question:fd.get('question')},'survey','Đã lưu khảo sát.',form);
  const team=fd.get('team');
  if(id==='v47-real-certificate'&&bridge.model.owner&&s.tab==='certificate'&&db.teams.some(t=>t.id===team))void write('/certificates/'+team,{label:fd.get('label')},'certificate','Đã cấp chứng nhận.',form);
  if(id==='v47-real-feedback'&&bridge.model.entry&&s.tab==='results'&&db.query)void write('/feedback',{answer:fd.get('answer')},'entrant','Đã lưu phản hồi.',form);
  return true;
 }
 return {observe,hasParticipantPanel,participantView,ownerSurvey,ownerCertificates,click,submit};
})();
const v47EventBridge = (() => {`);
 return source;
}
