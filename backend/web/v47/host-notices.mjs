// Use the exact v47 organizer cards, selectors, composer and confirmation dialog.
export default function addHostNotices(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 organizer notice hook changed: '+a.slice(0,75));source=source.replace(a,()=>b);};
 once('const announcementStoredRecords = () => Array.isArray(s.announcements) ? s.announcements : [];',
  'const announcementStoredRecords = () => v47HostNotices.active()?v47HostNotices.rows():Array.isArray(s.announcements) ? s.announcements : [];');
 once("function announcementTargets(a, t=s.team, c=s.c) {","function announcementTargets(a, t=s.team, c=s.c) {\n if(c?.actualId&&v47HostNotices.active())return v47HostNotices.targets(a);");
 once("function announcementReach(d,t=s.team){","function announcementReach(d,t=s.team){\n if(s.c?.actualId&&v47HostNotices.active())return v47HostNotices.reach(d);");
 once(" if(!d||typeof d.title!=='string'"," if(v47HostNotices.active())return v47HostNotices.validate(d,now,pinned);\n if(!d||typeof d.title!=='string'");
 once('function announcementAdminCards(){','function announcementAdminCards(){\n if(v47HostNotices.active()&&v47HostNotices.status())return v47HostNotices.status();');
 once(" const oldNotices=s.notices||[], legacy=state==='scheduled'?[]:oldNotices;", " const oldNotices=v47HostNotices.active()?[]:s.notices||[], legacy=state==='scheduled'?[]:oldNotices;");
 once("const disabled=announcementValidate(d)?","const disabled=(announcementValidate(d)||v47HostNotices.busy())?");
 once("if(submit)submit.disabled=!!announcementValidate(d);","if(submit)submit.disabled=!!announcementValidate(d)||v47HostNotices.busy();");
 once('maxlength="200" value="\'+esc(d.title)', 'maxlength="\'+(v47HostNotices.active()?120:200)+\'" value="\'+esc(d.title)');
 once('maxlength="5000" placeholder="\'+noticeVI(', 'maxlength="\'+(v47HostNotices.active()?4000:5000)+\'" placeholder="\'+noticeVI(');
 for(const [count,value] of [['d.title.length','200'],['d.message.length','5000']]){
  once(count+"+'/"+value+"</p>",count+"+'/'+(v47HostNotices.active()?"+(value==='200'?120:4000)+":"+value+")+'</p>");
  once(count+"+'/"+value+"';",count+"+'/'+(v47HostNotices.active()?"+(value==='200'?120:4000)+":"+value+");");
 }
 once("+'<p class=\"small muted\">6 images max · JPG, PNG</p></fieldset>'+",
  "+'<p class=\"small muted\">'+(v47HostNotices.active()?'Chưa hỗ trợ ảnh trong thông báo.':'6 images max · JPG, PNG')+'</p></fieldset>'+");
 once("btn('announcement-image-pick','Add image','',images.length>=6)", "btn('announcement-image-pick','Add image','',images.length>=6||v47HostNotices.active())");
 once("name=\"noticeChannel\" value=\"email\"'+(d.channel", "name=\"noticeChannel\" value=\"email\"'+(v47HostNotices.active()?' disabled title=\"Chưa hỗ trợ gửi email\"':'')+(d.channel");
 once(" else if(a==='announcement-image-pick'){ $('#noticeImages')?.click();return true; }"," else if(a==='announcement-image-pick'){ if(!v47HostNotices.active())$('#noticeImages')?.click();return true; }");
 once("if(e.target.name==='noticeChannel'){d.channel=", "if(e.target.name==='noticeChannel'){if(v47HostNotices.active())return;d.channel=");
 once("if(e.target.id!=='noticeImages')return;", "if(e.target.id!=='noticeImages'||v47HostNotices.active())return;");
 once(" if(model.owner&&v47HostTeams.click(bridge,action,value))return true;",
  " if(model.owner&&v47HostNotices.click(bridge,action,value))return true;\n if(model.owner&&v47HostTeams.click(bridge,action,value))return true;");
 once(" if(model.owner&&v47HostTeams.submit(bridge,event))return true;",
  " if(model.owner&&v47HostNotices.submit(bridge,event))return true;\n if(model.owner&&v47HostTeams.submit(bridge,event))return true;");
 once("const v47EventBridge = (() => {",String.raw`const v47HostNotices=(()=>{
 const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
 const db={bridge:null,records:[],roster:[],count:0,loading:false,busy:false,error:'',gen:0};
 const active=()=>db.bridge?.model?.owner===true&&db.bridge.model.id===s.c?.actualId;
 const rows=()=>db.records;
 const busy=()=>active()&&db.busy;
 const path='/announcements';
 async function call(tail,body){
  const headers={Accept:'application/json','X-Hustly-Viewer':v47AccountHandle};
  if(body!==undefined)headers['Content-Type']='application/json';
  const r=await fetch(db.bridge.api+tail,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers,body:body===undefined?undefined:JSON.stringify(body)});
  if(r.status===401){location.replace('/login?'+new URLSearchParams({next:location.pathname}));throw Error('Phiên đăng nhập đã hết hạn.');}
  let data;try{data=await r.json();}catch{throw Error('Không đọc được phản hồi máy chủ.');}
  if(!r.ok)throw Error(data.error||'Không thể lưu thông báo.');
  return data;
 }
 function row(n){
  if(!uuid.test(n?.id??'')||typeof n.title!=='string'||typeof n.message!=='string'||!Number.isSafeInteger(n.publish_at)||!Number.isSafeInteger(n.created_at))return null;
  return {id:n.id,title:n.title,message:n.message,pinned:n.pinned===true,createdAt:new Date(n.created_at).toISOString(),sendAt:new Date(n.publish_at).toISOString(),audience:n.audience==='team'?'teams':n.audience==='participants'?'status':'everyone',target:n.audience==='team'?(n.target_entry_id||''):n.audience==='participants'?'registered':'',channel:'hustly',images:[]};
 }
 function status(){
  if(db.loading&&!db.busy)return '<p class="muted" role="status">Đang tải thông báo…</p>';
  return db.error?'<div class="stack"><p class="muted" role="alert">'+esc(db.error)+'</p>'+btn('v47-host-notices-retry','Thử lại')+'</div>':'';
 }
 async function load(bridge,newDialog=false){
  const gen=++db.gen;db.bridge=bridge;db.loading=true;db.error='';bridge.render();
  try{
   const [feed,roster]=await Promise.all([call(path),call('/entries')]);
   if(gen!==db.gen)return;
   if(feed.canManage!==true||!Number.isSafeInteger(feed.recipient_count)||!Array.isArray(feed.announcements)||!Array.isArray(roster.entries))throw Error('Không tải được dữ liệu cuộc thi.');
   db.records=feed.announcements.map(row).filter(Boolean);
   db.roster=roster.entries.filter(x=>uuid.test(x?.id??'')&&typeof x.team==='string');
   db.count=feed.recipient_count;
   if(newDialog&&announcementAdminHere())announcementAction('announcement-new','');
  }catch(e){if(gen===db.gen){db.records=[];db.roster=[];db.count=0;db.error=e.message||'Không tải được thông báo.';}}
  finally{if(gen===db.gen){db.loading=false;bridge.render();if(newDialog&&dialog==='announcement-new')$('#noticeTitle')?.focus();}}
 }
 function targets(a){
  if(a==='round')return [['reg','Registration']];
  if(a==='status')return [['registered','Registered']];
  if(a==='teams')return db.roster.map(r=>[r.id,r.team]);
  if(a==='participants')return db.roster.map(r=>[r.id,r.registration?.leader?r.registration.leader+' · '+r.team:r.team+' · Team leader']);
  return [];
 }
 const reach=d=>['teams','participants'].includes(d.audience)?(db.roster.some(r=>r.id===d.target)?[1,1]:[0,0]):d.audience==='everyone'||d.target?[db.count,db.count]:[0,0];
 function validate(d,now,pinned){
  if(!d||typeof d.title!=='string'||!d.title.trim()||d.title.trim().length>120)return 'Nhập tiêu đề từ 1 đến 120 ký tự.';
  if(typeof d.message!=='string'||!d.message.trim()||d.message.trim().length>4000)return 'Nhập nội dung từ 1 đến 4.000 ký tự.';
  if(d.pinned&&pinned>=3)return 'Chỉ ghim tối đa 3 thông báo.';
  if(d.images?.length||d.channel!=='hustly')return 'Chưa hỗ trợ gửi email hoặc ảnh trong thông báo.';
  if(d.editId&&announcementHasPosted(announcementFind(d.editId)))return '';
  if(d.audience!=='everyone'&&!targets(d.audience).some(([key])=>d.target===key))return 'Hãy chọn đúng người nhận đang có trong hệ thống.';
  if(d.when==='schedule'&&!(announcementSchedule(d.sendLocal)>now))return 'Hãy chọn giờ gửi trong tương lai (GMT+7).';
  return '';
 }
 function payload(d){
  const data={title:d.title.trim(),message:d.message.trim(),pinned:!!d.pinned};
  if(d.editId&&announcementHasPosted(announcementFind(d.editId)))return data;
  data.audience=d.audience==='everyone'?'public':['round','status'].includes(d.audience)?'participants':'team';
  data.targetEntryId=data.audience==='team'?d.target:null;
  if(d.when==='schedule')data.publishAt=announcementSchedule(d.sendLocal);
  // A pending scheduled notice switched to Now must get a new publication stamp.
  else if(d.editId)data.publishAt=Date.now();
  return data;
 }
 async function write(tail,body,success,{close=true}={}){
  if(db.busy)return;db.busy=true;announcementRefresh();
  try{
   await call(tail,body);
   if(close){announcementDraft=null;announcementDeleteId='';dialog='';}
   await load(db.bridge);
   toast(success);
  }catch(e){
   if(announcementDraft&&dialog==='announcement-new'){announcementDraft.error=e.message;announcementRefresh();}
   else toast(e.message);
  }finally{db.busy=false;db.bridge.render();}
 }
 function click(bridge,a,v){
  if(!bridge.model?.owner)return false;
  if((a==='htab'&&v==='notices')||a==='announcement-new'&&!announcementAdminHere()){
   announcementDraft=null;dialog='';db.bridge=bridge;db.loading=true;db.records=[];db.roster=[];db.error='';
   bridge.navigate('host','notices');void load(bridge,a==='announcement-new');return true;
  }
  if(!active()||!announcementAdminHere())return false;
  if(a==='v47-host-notices-retry'){void load(bridge);return true;}
  if(a==='close-dialog'&&(dialog==='announcement-delete'||dialog==='announcement-new')){if(!db.busy){dialog='';announcementDraft=null;announcementDeleteId='';bridge.render();}return true;}
  if(!a.startsWith('announcement-'))return false;
  if(db.busy||db.loading||db.error)return true;
  if(a==='announcement-admin-delete-confirm'){
   const item=dialog==='announcement-delete'&&announcementFind(announcementDeleteId);
   if(item)void write(path+'/'+item.id+'/delete',{},'Đã xóa thông báo.');
   return true;
  }
  if(a==='announcement-admin-pin'){
   const item=announcementFind(v);
   if(item&&!dialog)void write(path+'/'+item.id,{title:item.title,message:item.message,pinned:!item.pinned},item.pinned?'Đã bỏ ghim.':'Đã ghim thông báo.',{close:false});
   return true;
  }
  announcementAction(a,v);return true;
 }
 function submit(bridge,event){
  if(!bridge.model?.owner||event.target?.id!=='notice-composer-form')return false;
  if(!active()||!announcementAdminHere()||!announcementDraft||db.busy)return true;
  const d=announcementDraft,error=announcementValidate(d);
  if(error){d.error=error;announcementRefresh();return true;}
  const body=payload(d),tail=path+(d.editId?'/'+d.editId:'');
  void write(tail,body,d.editId?'Đã cập nhật thông báo.':d.when==='schedule'?'Đã đặt lịch thông báo.':'Đã đăng thông báo.');
  return true;
 }
 return {active,rows,busy,targets,reach,validate,status,click,submit};
})();
const v47EventBridge = (() => {`);
 return source;
}
