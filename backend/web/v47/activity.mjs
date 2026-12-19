/* Use only account-scoped server records in the original Competition activity panel. */
export default function addV47Activity(source){
 function once(needle,replacement){
  if(source.split(needle).length!==2)throw Error('V47 activity hook changed: '+needle);
  source=source.replace(needle,()=>replacement);
 }
 once('function activityEventInfo(c=s.c){',String.raw`const v47MyActivity={state:'idle',joined:[],hosted:[],request:0};
const v47ActivityUuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
function v47ReadActivity(again=false){
 if(!again&&v47MyActivity.state!=='idle')return;
 const request=++v47MyActivity.request;
 v47MyActivity.state='loading';v47MyActivity.joined=[];v47MyActivity.hosted=[];
 (async()=>{
  try{
   const response=await fetch('/api/mine',{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
   if(request!==v47MyActivity.request)return;
   if(response.status===401){location.replace('/login?'+new URLSearchParams({next:location.pathname}));return;}
   if(!response.ok)throw Error();
   const data=await response.json();
   if(request!==v47MyActivity.request)return;
   if(data.viewer!==v47AccountHandle||!Array.isArray(data.enrolled)||!Array.isArray(data.organized))throw Error();
   v47MyActivity.joined=data.enrolled.map(v47ActivityInfo).filter(Boolean);
   v47MyActivity.hosted=data.organized.map(v47ActivityInfo).filter(Boolean);
   v47MyActivity.state='ready';
  }catch{if(request===v47MyActivity.request)v47MyActivity.state='error';}
  if(request===v47MyActivity.request&&s.page==='activities'&&(s.activityTab||'Competitions')==='Competitions')render(false);
 })();
}
function v47ActivityInfo(row){
 if(!row||!v47ActivityUuid.test(row.id)||typeof row.title!=='string'||!row.title.trim()||typeof row.organization!=='string')return null;
 const now=Date.now(),opened=Number(row.registration_open)||0,close=Number(row.registration_close)||0,end=Number(row.submission_close)||0;
 const status=row.visibility==='closed'||(end>0&&end<=now)?'Completed':opened>now?'Upcoming':close>now?'Open':'Ongoing';
 const timing=status==='Open'?Math.max(1,Math.ceil((close-now)/86400000))+'d left to apply':status==='Upcoming'?'Opens soon':status==='Ongoing'?'Registration closed':'Completed';
 const date=n=>n>0?new Date(n).toLocaleDateString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'';
 return {c:{actualId:row.id,title:row.title,org:row.organization},status,timing,range:[date(opened),date(end)].filter(Boolean).join(' – '),city:'',tags:[row.competition_type,row.category,row.audience].filter(x=>typeof x==='string'&&x),actualId:row.id};
}
function v47OpenActivityContest(id,hosted){
 const list=hosted?v47MyActivity.hosted:v47MyActivity.joined;
 if(!v47ActivityUuid.test(id)||!list.some(info=>info.actualId===id))return;
 const stage=location.pathname==='/v47/'||location.pathname.startsWith('/v47/');
 const prefix=stage?'/v47':'';
 location.assign(prefix+'/competitions/'+id+(hosted?'?v47-page=host':''));
}
function v47ClearHostedPage(){
 const url=new URL(location.href);
 if(url.searchParams.get('v47-page')!=='host')return;
 url.searchParams.delete('v47-page');
 history.replaceState(history.state,'',url);
}
function activityEventInfo(c=s.c){`);
 once("const host=s.role==='organizer',f=s.activityFilters||{},tab=s.activityTab||'Competitions',info=activityEventInfo(),statusNow=info.status;","const f=s.activityFilters||{},tab=s.activityTab||'Competitions';");
 const marker=source.split('\n').find(line=>line.includes('panels=section("Competitions You\'ve Joined"')&&line.includes("activityContestCard(info,true)"));
 if(!marker)throw Error('Missing v47 competition panel anchor');
 once(marker,`   v47ReadActivity();\n   const joined=v47MyActivity.joined.filter(row=>fits('joined',row.status)).map(row=>activityContestCard(row,false));\n   const hosted=v47MyActivity.hosted.filter(row=>fits('hosted',row.status)).map(row=>activityContestCard(row,true));\n   panels=section("Competitions You've Joined",'joined',filters,joined,"You haven't joined any competitions yet.",'cup',true)+section("Competitions You've Hosted",'hosted',filters,hosted,"You haven't hosted any competitions yet.",'cup',true);\n   if(v47MyActivity.state==='loading')panels='<p class="muted" role="status">Đang tải hoạt động…</p>';\n   if(v47MyActivity.state==='error')panels='<div class="activity-empty"><span>Không tải được hoạt động.</span>'+btn('v47-activity-retry','Thử lại')+'</div>';`);
 once("(host?'go:host':'activity-quick')","(info.actualId?(host?'v47-activity-host:':'v47-activity-contest:')+info.actualId:host?'go:host':'activity-quick')");
 once("+(host?'':' aria-haspopup=\"dialog\"')+'>'+activityEventArtwork(info)","+(host||info.actualId?'':' aria-haspopup=\"dialog\"')+'>'+activityEventArtwork(info)");
 once("function go(p,t='overview'){","function go(p,t='overview'){if(p==='activities'&&s.page!=='activities'){v47MyActivity.state='idle';v47MyActivity.request++;v47MyActivity.joined=[];v47MyActivity.hosted=[];}");
 once(" const [a,v]=b.dataset.a.split(':');"," const [a,v]=b.dataset.a.split(':');\n if(a==='v47-activity-contest'||a==='v47-activity-host'){v47OpenActivityContest(v,a==='v47-activity-host');return;}\n if(a==='v47-activity-retry'){v47ReadActivity(true);render(false);return;}");

 // Treat the URL as navigation intent only. Reuse the organizer loader, including
 // its server-side permission check and configuration ID check, before rendering.
 once("function beginOwner(bridge,{refresh=false}={})", "function beginOwner(bridge,{refresh=false,dashboard=false}={})");
 once("      activate(bridge,'host');", "      if(dashboard)bridge.navigate('host','overview');\n      else activate(bridge,'host');");
 once("      if(current(bridge,id))notify(bridge,error.message);",String.raw`      if(current(bridge,id)){
        if(dashboard){v47ClearHostedPage();bridge.navigate('event','overview');}
        notify(bridge,error.message);
      }`);
 once("Object.freeze({load,saveBasic,click,submit,decorate,loaded})",
      "Object.freeze({load,saveBasic,click,submit,decorate,loaded,openDashboard:bridge=>beginOwner(bridge,{dashboard:true})})");
 once(" const directRoot=prefix+'/';", " const directRoot=prefix+'/';\n let openHostedPage=params.get('v47-page')==='host'&&!params.has('v47-notice');");
 once("    window.hustlyV47Organizer?.loaded?.(bridge);",String.raw`    if(openHostedPage){
     openHostedPage=false;
     if(model.owner){window.hustlyV47Organizer.openDashboard(bridge);return true;}
     v47ClearHostedPage();
    }
    window.hustlyV47Organizer?.loaded?.(bridge);`);
 once("      activate(bridge,'event');", "      v47ClearHostedPage();\n      activate(bridge,'event');");
 return source;
}
