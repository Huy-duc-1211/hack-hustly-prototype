// Inject into the assembled v47 interface only when the demo workflow is enabled.
const marker = '/* hustly-local-film-v1 */';

export function renderFilm(source) {
 if (source.includes(marker)) return source;
 function once(needle, replacement) {
  const index = source.indexOf(needle);
  if (index < 0 || source.indexOf(needle, index + needle.length) >= 0)
   throw new Error('Unexpected recording build near ' + needle.slice(0, 65));
  source = source.slice(0,index) + replacement + source.slice(index+needle.length);
 }
 const timeline = `
function filmDate(target,key,ms){
 const [date,time]=new Date(ms+7*3600000).toISOString().slice(0,16).split('T');
 target[key]=date;
 target[key+'Time']=time;
}
function filmTimeline(v){
 const rows=(v.rounds||[]).map((row,i)=>({row,i})).filter(({row})=>row.name?.trim());
 const minute=60000, t=Math.floor(Date.now()/minute)*minute;
 const begin=t-5*minute, deadline=t+60*minute;
 const finish=deadline+60*minute*Math.max(1,rows.length);
 const d=v.details;
 filmDate(d,'createDateStart',begin);
 filmDate(d,'createDateEnd',finish);
 filmDate(d,'createAppStart',begin);
 filmDate(d,'createAppEnd',deadline);
 for(const [i,row] of (v.rounds||[]).entries()){
  if(!row.name?.trim()&&!row.desc?.trim()){
   row['cRoundStart'+i]='';row['cRoundEnd'+i]='';
  }
 }
 rows.forEach(({row,i},j)=>{
  const last=j===rows.length-1;
  const start=v.roundWorkflow?deadline+(60*j+1)*minute:last?deadline:begin+j*2*minute;
  const end=last?finish:v.roundWorkflow?deadline+(j+1)*60*minute:start+minute;
  filmDate(row,'cRoundStart'+i,start);
  filmDate(row,'cRoundEnd'+i,end);
 });
 v.ends=createDateLabel(d.createAppEnd)+' · '+d.createAppEndTime;
}
// Native required/date validation runs before submit. Keep all non-date fields intact.
document.addEventListener('click',event=>{
 const form=event.target.closest?.('#create-basic .create-next button')?.form;
 if(!form)return;
 const v=createReadBasic();
 filmTimeline(v);
 for(const field of form.querySelectorAll('[data-create-date-text]')){
  const id=field.dataset.createDateText;
  const index=id.match(/^cRound(?:Start|End)([0-9]+)$/);
  const row=index?v.rounds[Number(index[1])]:v.details;
  if(!row||!(id in row))continue;
  field.value=creatorDateText(row[id]);
  field.setCustomValidity('');
  form.querySelector('#'+id).value=row[id];
  const clock=form.querySelector('#'+id+'Time');
  if(clock)clock.value=row[id+'Time']||'';
 }
 creatorShowRegistrationWindowError(v.details);
},true);
`;
 once('function createBasicValid(v){',timeline+'function createBasicValid(v){\n filmTimeline(v);');
 once('function v47ContestPayload(value){',`function v47ContestPayload(value){
  value=structuredClone(value);
  filmTimeline(value);`);
 once('Define the competition rounds</p><label><input id="v47-round-workflow"', 'Quay nhanh · Lịch tự đặt khi bấm Tiếp. Nộp CV ngay sau đăng ký, mở vòng sau khi BTC công bố.</p><label><input id="v47-round-workflow"');
 once('now-lastCheck<8000','now-lastCheck<1000');
 once('let lastCheck=0,checking=false;',`function filmSync(bridge,feed){
  for(const actual of feed.rounds||[]){
   const row=bridge.model.rounds.find(r=>r.id===actual.id);
   if(!row)continue;
   row.starts_at=actual.starts_at;
   row.ends_at=actual.ends_at;
   const i=actual.position-1;
   const display=bridge.model.contest?.rounds?.[i];
   if(display){
    filmDate(display,'cRoundStart'+i,actual.starts_at);
    filmDate(display,'cRoundEnd'+i,actual.ends_at);
   }
  }
 }
 let lastCheck=0,checking=false;`);
 once('db.states=feed.entries;db.results=feed.results;db.roster=', 'filmSync(bridge,feed);db.states=feed.entries;db.results=feed.results;db.roster=');
 once('db.states=feed.entries;db.results=feed.results;\n   v47UpdateRoundPanel();','filmSync(bridge,feed);db.states=feed.entries;db.results=feed.results;\n   v47UpdateRoundPanel();');
 return marker+'\n'+source;
}
