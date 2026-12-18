// Overlay the native v47 bell/settings without changing its normal markup or labels.
export default function patchNotificationPreferences(source){
 function span(a,b,value){
  const start=source.indexOf(a), end=source.indexOf(b,start+1);
  if(start<0||source.indexOf(a,start+1)!==-1||end<0)throw Error('v47 notices hook changed: '+a);
  source=source.slice(0,start)+value+source.slice(end);
 }
 function once(a,value){
  if(source.split(a).length!==2)throw Error('v47 notices hook changed: '+a);
  source=source.replace(a,()=>value);
 }
 span('function nbPrefs(){','function nbQuiet(',String.raw`const nbReal={pref:null,rows:null,revision:0,prefError:false,inboxError:false,prefFlight:0,inboxFlight:0,saving:false,reading:false,tick:0};
const nbUuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const nbCopy=value=>JSON.parse(JSON.stringify(value));
function nbPrefs(){return nbCopy(nbReal.pref||nbDefaults());}
async function nbRequest(path,body){
 const headers={Accept:'application/json','X-Hustly-Viewer':v47AccountHandle};
 if(body!==undefined)headers['Content-Type']='application/json';
 const r=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers,body:body===undefined?undefined:JSON.stringify(body)});
 if(r.status===401){location.replace('/login?'+new URLSearchParams({next:location.pathname}));throw Error('Phiên đăng nhập đã hết hạn.');}
 if(!r.ok){const e=Error(r.status===409?'Cài đặt hoặc tài khoản đã thay đổi. Hãy thử lại.':'Không thể liên hệ máy chủ. Hãy thử lại.');e.status=r.status;throw e;}
 return r.json();
}
function nbAdopt(data){
 if(data?.viewer!==v47AccountHandle||!Number.isSafeInteger(data.revision)||data.revision<0||!nbKinds.every(([k])=>['email','inApp'].every(c=>typeof data.preferences?.channels?.[k]?.[c]==='boolean'))||![1,3,7].includes(data.preferences.days)||typeof data.preferences.digest!=='boolean'||typeof data.preferences.quiet!=='boolean')throw Error('Dữ liệu cài đặt không hợp lệ.');
 nbReal.pref=data.preferences;nbReal.revision=data.revision;nbReal.prefError=false;
}
function nbPaint(){if(s.page==='notification-settings')render(false);else nbRefresh();}
async function nbFetchPrefs(){
 if(nbReal.prefFlight||nbReal.saving)return;
 nbReal.prefFlight=1;
 try{nbAdopt(await nbRequest('/api/notification-preferences'));}
 catch{nbReal.prefError=true;nbReal.pref=null;}
 finally{nbReal.prefFlight=0;nbPaint();}
}
async function nbStore(prefs,emailHint){
 if(!nbReal.pref||nbReal.saving||nbReal.prefFlight)return;
 nbReal.saving=true;
 try{
  nbAdopt(await nbRequest('/api/notification-preferences',{viewer:v47AccountHandle,revision:nbReal.revision,preferences:prefs}));
  if(emailHint)toast('Đã lưu tùy chọn. Web này chưa gửi email.');
 }catch(e){toast(e.message);nbReal.pref=null;nbReal.prefError=true;}
 finally{nbReal.saving=false;nbPaint();if(nbReal.prefError)void nbFetchPrefs();}
}
async function nbFetchInbox(){
 if(nbReal.inboxFlight||nbReal.reading)return;
 const token=++nbReal.tick;
 nbReal.inboxFlight=1;
 try{
  const data=await nbRequest('/api/notifications');
  if(token!==nbReal.tick)return;
  if(data.viewer!==v47AccountHandle||!Array.isArray(data.notifications))throw Error('Dữ liệu thông báo không hợp lệ.');
  nbReal.rows=data.notifications.map(n=>{
   if(!nbUuid.test(n.id)||!nbUuid.test(n.competition_id)||typeof n.title!=='string'||typeof n.message!=='string')throw Error('Thông báo không hợp lệ.');
   return {id:n.id,contest:n.competition_id,title:n.title,message:n.message,kind:n.kind==='team_invite'?'application':'pool',teamInvite:n.kind==='team_invite',sendAt:n.publish_at,createdAt:n.created_at,unread:n.unread===true};
  });nbReal.inboxError=false;
 }catch{if(token===nbReal.tick){nbReal.rows=null;nbReal.inboxError=true;}}
 finally{nbReal.inboxFlight=0;if(token===nbReal.tick)nbRefresh();}
}
function nbAvailableRows(){return (nbReal.rows||[]).filter(n=>nbReal.pref?.channels[n.kind]?.inApp);}
const nbUnread=row=>row.unread;
async function nbMarkServer(kind,value){
 if(nbReal.reading||!nbReal.rows)return;
 const row=kind==='read'?nbAvailableRows().find(n=>n.id===value):null;
 if(kind==='read'&&!row)return;
 nbReal.reading=true;nbReal.tick++;
 try{
  await nbRequest(row?'/api/notifications/'+row.id+'/read':'/api/notifications/read-all',{});
  if(row){
   const base=location.pathname.startsWith('/v47/')?'/v47':'';
   location.assign(base+'/competitions/'+row.contest+'?'+new URLSearchParams(row.teamInvite?{'v47-team-invite':row.id}:{'v47-notice':row.id}));return;
  }
  nbReal.rows=nbReal.rows.map(n=>({...n,unread:false}));
 }catch(e){toast(e.message);}
 finally{nbReal.reading=false;nbRefresh();}
}
function nbStatus(label){return '<p class="muted" role="status">'+esc(label)+'</p>';}
function nbRetry(){return '<button type="button" class="btn" '+nbAction('server-retry')+'>Thử lại</button>';}
queueMicrotask(()=>{void nbFetchPrefs();void nbFetchInbox();});
setInterval(()=>{if(!document.hidden)void nbFetchInbox();},60000);
`);
 once('const p=nbPrefs(), row=(label,detail,content)=>',`if(!nbReal.pref){return '<section class="nb-settings"><h1 id="nb-settings-title">'+nbI18n('Notification settings')+'</h1>'+nbStatus(nbReal.prefError?'Không tải được cài đặt.':'Đang tải cài đặt…')+(nbReal.prefError?nbRetry():'')+'</section>';}
 const p=nbPrefs(), row=(label,detail,content)=>`);
 once("+(rows.length?'<div class=\"nb-list\">'",`+((!nbReal.rows||!nbReal.pref)?nbStatus(nbReal.prefError||nbReal.inboxError?'Không tải được thông báo.':'Đang tải thông báo…')+((nbReal.prefError||nbReal.inboxError)?nbRetry():''):rows.length?'<div class="nb-list">'`);
 once(" if(a==='toggle'){if(nbOpen)"," if(a==='server-retry'){void nbFetchPrefs();void nbFetchInbox();return;}\n if(a==='toggle'){if(!nbOpen)void nbFetchInbox();if(nbOpen)");
 span(" if(a==='read'||a==='all-read'){"," const p=nbPrefs();",` if(a==='read'||a==='all-read'){void nbMarkServer(a,v);return;}
 if(!nbReal.pref||nbReal.saving||nbReal.prefFlight)return;
`);
 once(' nbStore(p);render();',' void nbStore(p,channel===\'email\'||a===\'digest\');render(false);');
 once("    window.hustlyV47Organizer?.loaded?.(bridge);",String.raw`    const notice=params.get('v47-notice');
    if(notice&&nbUuid.test(notice)&&model.notices.some(n=>n.id===notice)){
     session.page='event';session.tab='announcements';session.noticeFocus=notice;
     const next=new URL(location.href);next.searchParams.delete('v47-notice');history.replaceState(null,'',next);
    }
    window.hustlyV47Organizer?.loaded?.(bridge);`);
 return source;
}
