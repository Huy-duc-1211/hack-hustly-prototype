// Reuse the authenticated dashboard, not the organizer's own participant slot.
export function overviewCounts(snapshot,rounds,workflow,min){
 const teams=snapshot.teams;
 const total=teams.length;
 let people=0,filled=0,filledPeople=0,solo=0;
 for(const team of teams){
  people+=team.people;
  if(team.people>=min){filled++;filledPeople+=team.people}
  if(team.people===1)solo++;
 }
 const percent=(n,d)=>Math.round(d?100*n/d:0)+'%';
 const stages=new Map([['reg',{entered:total,submitted:total}]]);
 const byId=new Map();
 rounds.forEach((round,i)=>{
  const key=i===0?'build':'round-'+(i+2);
  const count={entered:0,submitted:0};
  stages.set(key,count);
  byId.set(round.id,count);
  if(!workflow){
   for(const team of teams){
    if(team.status!=='registered')count.entered++;
    if(team.submitted&&round.submission_kind==='link')count.submitted++;
   }
  }
 });
 if(workflow){
  for(const state of snapshot.marks){
   const count=byId.get(state.round_id);
   if(count){count.entered++;if(state.receipt_id)count.submitted++}
  }
 }
 return {total,people,filled,filledPeople,solo,percentage:percent(filled,total),
  matching:percent(filledPeople,people),stages};
}

export default function addHostOverview(source){
 const once=(a,b)=>{
  if(source.split(a).length!==2)throw Error('Unexpected v47 overview hook: '+a.slice(0,80));
  source=source.replace(a,()=>b);
 };
 const declaration='function hostOverviewMarkup(c,t,now=Date.now()){';
 once(declaration,overviewCounts.toString()+'\n'+declaration);
 const totals=" const people=t.form?t.size:0,total=+t.form,registered=+(t.form&&t.registered),unregistered=total-registered,filled=+(t.form&&t.size>=c.min),openPeople=filled?0:people,percentage=filled&&people?'100%':'0%';";
 once(totals,` const connected=c.actualId&&v47EventBridge?.model?.owner===true;
 const snapshot=connected&&grading.snapshot();
 const live=snapshot&&overviewCounts(snapshot,v47EventBridge.model.rounds,v47EventBridge.model.roundWorkflow,c.min);
 const show=(value,fallback)=>connected?(live?value:'—'):fallback;
 const people=show(live?.people,t.form?t.size:0),total=show(live?.total,+t.form);
 const filled=show(live?.filled,+(t.form&&t.size>=c.min));
 const unfilled=connected&&!live?'—':total-filled;
 const openPeople=live?people-live.filledPeople:filled?0:people;
 const percentage=show(live?.percentage,filled&&people?'100%':'0%');
 const stageValue=(r,key)=>{
  if(connected)return live?.stages.get(r.key)?.[key]??'—';
  if(key==='entered')return r.key==='reg'?total:+phaseEntered(r,t);
  return r.key==='reg'?+(t.form&&t.registered):+!!phaseReceipt(r,t);
 };`);
 once("['Teams not filled',total-filled,","['Teams not filled',unfilled,");
 once("((r.key==='reg'?total:+phaseEntered(r,t)))+' teams',receipt:(r.key==='reg'?registered:+!!phaseReceipt(r,t))+'/'+(r.key==='reg'?total:+phaseEntered(r,t))",
      "stageValue(r,'entered')+' teams',receipt:stageValue(r,'submitted')+'/'+stageValue(r,'entered')");
 once("block('Team matching','<p class=\"host-stat-summary\"><b>'+percentage+","block('Team matching','<p class=\"host-stat-summary\"><b>'+show(live?.matching,percentage)+");
 once("['In filled teams',filled?people:0]","['In filled teams',show(live?.filledPeople,filled?people:0)]");
 once("['In unfilled teams',openPeople]","['In unfilled teams',show(openPeople,openPeople)]");
 once("['One-person teams',+(t.form&&t.size===1)]","['One-person teams',show(live?.solo,+(t.form&&t.size===1))]");
 once("Not filled</span> <b>'+(total-filled)+","Not filled</span> <b>'+unfilled+");
 return source;
}
