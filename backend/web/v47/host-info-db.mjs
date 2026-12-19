import {ROUND_DESCRIPTION_MAX} from '../../features/organizer-limits.mjs';
/** Bind native organizer information tabs to the revisioned Worker. */
export default function addHostInfoDb(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 organizer information anchor: '+a.slice(0,85));source=source.replace(a,()=>b);};
 const span=(a,b,text)=>{const p=source.indexOf(a),q=source.indexOf(b,p+a.length);if(p<0||q<=p||source.indexOf(a,p+1)!==-1)throw Error('v47 organizer information span: '+a);source=source.slice(0,p)+text+source.slice(q);};
 once("  const allowedBasic = new Set(['hostCompTitle','hostCompOrg','hostCompDesc']);",String.raw`  const basicFields=new Set(['hostCompTitle','hostCompOrg','hostCompDesc','createLocation','create-location-find','createCategory','createType','createBooklet']);
  // Labels remain the prototype's labels; only supported choices map to D1 enums.
  const categories=[['Technology & Engineering','Công nghệ & Kỹ thuật'],['Business & Economics','Kinh doanh & Kinh tế'],['Science & Research','Khoa học & Nghiên cứu'],['Policy, Law & Society','Chính sách, Pháp luật & Xã hội'],['Healthcare & Biotech','Y tế & Công nghệ sinh học'],['Others','Khác']];
  const types=[['Hackathon','Hackathon'],['Case Competition','Thi giải tình huống'],['Pitch / Startup','Pitch / Khởi nghiệp'],['Debate / MUN','Tranh biện / MUN'],['Research / Paper','Nghiên cứu / Bài viết']];
  const owners=[['Student Organization / University','Tổ chức sinh viên'],['Company / Corporate / NGO','Doanh nghiệp / Tổ chức / NGO']];
  const audiences=[['High School Student','Học sinh THPT'],['University Student','Sinh viên đại học'],['Professional','Người đi làm']];
  const ui=(pairs,value)=>pairs.find(x=>x[1]===value)?.[0]??'';
  const db=(pairs,value,fallback)=>{
   if(!value)return null;
   const item=pairs.find(x=>x[0]===value);
   if(item)return item[1];
   if(value===fallback)return fallback;
   throw statusError(422,'Phân loại này chưa được hỗ trợ.');
  };
   const roundDescriptionMax=${ROUND_DESCRIPTION_MAX};
   const layouts={hostCompTitle:160,hostCompOrg:160,hostCompDesc:4000,createBooklet:1024};
  const limits=id=>layouts[id]??(id.startsWith('cRoundName')?120:id.startsWith('cRoundDesc')?roundDescriptionMax:id.startsWith('cPrizeName')?120:id.startsWith('cPrizeDesc')?400:id.startsWith('cContactName')?100:id.startsWith('cContactRole')?80:id.startsWith('cContactSocial')?1024:0);
  const localTime=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000-25200000?new Date(n+25200000).toISOString().slice(0,16).split('T'):['',''];
  function apiTime(date,time,original){
   const [existing,h]=localTime(original);
   if(date===existing&&time===h)return original;
   const actual=creatorDateMoment(date,time);
   if(!Number.isSafeInteger(actual)||localTime(actual)[0]!==date)throw statusError(422,'Điền ngày và giờ hợp lệ cho các vòng thi.');
   return actual;
  }
  function editConfig(snapshot,v){
   const original=snapshot.configuration,d=v.details||{},old=d.v47Raw||{};
   const text=(x,max,required=false)=>{if(typeof x!=='string'||x.trim().length>max||required&&!x.trim())throw statusError(422,'Kiểm tra các trường bắt buộc và giới hạn độ dài.');return x.trim();};
   const https=x=>{const value=text(x??'',1024);if(!value)return '';try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname)return u.href;}catch{}throw statusError(422,'Liên kết phải dùng HTTPS và không chứa thông tin đăng nhập.');};
   const registrationOpen=!snapshot.calendarLocked?(d.createAppStart?apiTime(d.createAppStart,d.createAppStartTime,original.registrationOpen):0):original.registrationOpen;
   const registrationClose=!snapshot.calendarLocked?apiTime(d.createAppEnd,d.createAppEndTime,original.registrationClose):original.registrationClose;
   const submissionClose=!snapshot.calendarLocked?apiTime(d.createDateEnd,d.createDateEndTime,original.submissionClose):original.submissionClose;
   const rounds=v.rounds.map((r,i)=>{
    const prior=original.rounds.find(x=>x.id===r.id);
    if(!prior&&snapshot.calendarLocked)throw statusError(409,'Không thể thêm vòng khi đã có đội đăng ký.');
    const final=prior?.submission_kind==='link'&&original.rounds.filter(x=>x.submission_kind==='link').length===1;
     const description=r.desc??'';
     if(typeof description==='string'&&description.trim().length>roundDescriptionMax)throw statusError(422,'Mô tả vòng '+(i+1)+' chỉ được tối đa '+roundDescriptionMax.toLocaleString('vi-VN')+' ký tự.');
     const data={id:prior?.id??null,name:text(r.name??'',120,true),description:text(description,roundDescriptionMax),starts_at:prior?.starts_at,ends_at:prior?.ends_at,submission_kind:prior?.submission_kind??'none'};
    if(final){data.starts_at=registrationClose;data.ends_at=submissionClose;}
    else if(!snapshot.calendarLocked){
     data.starts_at=apiTime(r['cRoundStart'+i],r['cRoundStart'+i+'Time'],prior?.starts_at);
     data.ends_at=apiTime(r['cRoundEnd'+i],r['cRoundEnd'+i+'Time'],prior?.ends_at);
    }
    return data;
   });
   if(!createPreviewSizeValid(v.min,v.max))throw statusError(422,'Quy mô đội phải nằm trong khoảng 1–10 người.');
   if((d.audience?.length||0)>1)throw statusError(422,'Chỉ chọn được một nhóm đối tượng.');
   return {...original,title:text(v.title,160,true),organization:text(v.org,160,true),description:text(v.desc,4000,true),
    registrationOpen,registrationClose,submissionClose,teamMin:v.min,teamMax:v.max,location:text(d.createLocation??'',160),booklet:https(d.createBooklet),
    competition_type:db(types,d.createType,old.type),category:db(categories,d.createCategory,old.category),
    organizer_type:db(owners,d.createHost,old.host),audience:db(audiences,d.audience?.[0],old.audience),
    rounds,prizes:v.prizes.map(p=>({title:text(p.name??'',120,true),description:text(p.desc??'',400)})),
    contacts:v.contacts.map(c=>({name:text(c.name??'',100,true),role:text(c.role??'',80),url:https(c.social)}))};
  }`);
 span("    // The public model may not carry administrative display-only fields.","  function decorate(bridge) {",String.raw`    // Use organizer configuration, not public/inferred entries or stand-alone award records.
    const d=contest.details;
    contest.v47Registration={min:info.teamMin,max:info.teamMax,questions:(Array.isArray(info.questions)?info.questions:[]).filter(q=>typeof q==='string'&&q.trim())};
    d.createBooklet=info.booklet||'';
    d.createLocation=info.location||'';
    d.createCategory=ui(categories,info.category)||info.category||'';
    d.createType=ui(types,info.competition_type)||info.competition_type||'';
    d.createHost=ui(owners,info.organizer_type)||info.organizer_type||'';
    d.audience=info.audience?[ui(audiences,info.audience)||info.audience]:[];
    d.v47Raw={type:info.competition_type,category:info.category,host:info.organizer_type,audience:info.audience};
    [d.createAppStart,d.createAppStartTime]=localTime(info.registrationOpen);
    [d.createAppEnd,d.createAppEndTime]=localTime(info.registrationClose);
    [d.createDateEnd,d.createDateEndTime]=localTime(info.submissionClose);
    contest.min=info.teamMin??1;contest.max=info.teamMax??10;
    contest.rounds=info.rounds.map((r,i)=>{
     const [a,t]=localTime(r.starts_at),[b,u]=localTime(r.ends_at);
     return {id:r.id,kind:r.submission_kind,name:r.name,desc:r.description,['cRoundStart'+i]:a,['cRoundStart'+i+'Time']:t,['cRoundEnd'+i]:b,['cRoundEnd'+i+'Time']:u};
    });
    contest.prizes=(info.prizes||[]).map(p=>({name:p.title,desc:p.description}));
    contest.contacts=(info.contacts||[]).map(p=>({name:p.name,role:p.role,social:p.url}));
    contest.v47CalendarLocked=!!state.get(bridge)?.snapshot?.calendarLocked;
    contest.v47PrizesLocked=!!bridge.model?.results?.published;
  }
`);
 span("      for (const node of form.querySelectorAll('input,select,textarea')) {","      const button=document.querySelector('#host-info-save');",String.raw`      const {configuration,calendarLocked}=snapshot||{},model=bridge.model;
      const readOnly=locked||!!busy,snapshotRows=new Map((configuration?.rounds||[]).map(r=>[r.id,r]));
      const editor=hostInfoDraft(),published=model.results.published;
      const globalDate=id=>!readOnly&&!calendarLocked&&/^create(?:AppStart|AppEnd|DateEnd)(?:Text|Time)?$/.test(id);
      const schedule=i=>!readOnly&&!calendarLocked&&(model.roundWorkflow||snapshotRows.get(editor.rounds[i]?.id)?.submission_kind!=='link');
      for(const node of form.querySelectorAll('input,select,textarea')){
       const id=node.id,n=node.name,end=id.match(/^cRound(?:Start|End)(\d+)(?:Text|Time)?$/);
       const supported=basicFields.has(id)||n==='createHost'||n==='createAudience'||globalDate(id)||
        (/^setting(Min|Max)$/.test(id)&&!calendarLocked)||/^cRound(Name|Desc)\d+$/.test(id)||
        (end&&schedule(+end[1]))||(/^cPrize(Name|Desc)\d+$/.test(id)&&!published)||/^cContact(Name|Role|Social)\d+$/.test(id);
       node.disabled=readOnly||!supported;
       const max=limits(id);
       if(max&&('maxLength'in node)){node.maxLength=max;node.parentElement?.querySelector('[data-count-for="'+id+'"]')?.replaceChildren(node.value.length+'/'+max);}
       if(n==='createAudience')node.type='radio';
       if(id==='createCategory')for(const row of node.options)row.disabled=!!row.value&&!categories.some(c=>c[0]===row.value)&&!row.selected;
       if(id==='createType')for(const row of node.options)row.disabled=!!row.value&&!types.some(c=>c[0]===row.value)&&!row.selected;
      }
      for(const node of form.querySelectorAll('button[data-a]:not([data-a="host-info-discard"])')){
       const [a,v]=node.dataset.a.split(':'),[group,i]=String(v).split('.');
       let supported=false;
       if(a==='create-location')supported=true;
       if(a==='create-calendar'){const m=v.match(/^cRound(?:Start|End)(\d+)$/);supported=globalDate(v)||!!m&&schedule(+m[1]);}
       if(a==='host-info-add')supported=group==='contacts'&&editor.contacts.length<8||group==='rounds'&&!calendarLocked&&editor.rounds.length<8||group==='prizes'&&!published&&editor.prizes.length<8;
       if(a==='host-info-drop'){supported=group==='prizes'&&!published||group==='contacts'||group==='rounds'&&schedule(+i);}
       if(a==='host-info-move'){supported=schedule(+group)&&schedule(+i)&&+i>=0&&+i<editor.rounds.length;}
       node.disabled=readOnly||!supported;
      }
      for(const node of form.querySelectorAll('[data-host-round-drag]')){
       if(schedule(+node.dataset.hostRoundDrag))continue;
       node.removeAttribute('draggable');node.setAttribute('aria-disabled','true');
      }
      if(!form.querySelector('.v47-editor-note')){
       const note=document.createElement('p');
       note.className='small muted v47-editor-note';
       const en=document.documentElement.lang==='en',pane=hostInfoPane();
       note.textContent=({
        basic:en?'Editing banners, subcategories, social links and the separate start date is not available here.':'Chưa hỗ trợ chỉnh ảnh bìa, phân loại phụ, mạng xã hội hoặc ngày bắt đầu riêng.',
        team:calendarLocked?(en?'Team limits are locked because people have registered.':'Đã có đội đăng ký nên không đổi được quy mô đội.'):'',
        rounds:calendarLocked?(en?'Dates and round order are locked after registration.':'Đã khóa lịch và thứ tự vòng vì có đội đăng ký.'):(en?'The final submission round follows the registration and submission deadlines.':'Vòng nộp bài cuối dùng hạn đăng ký và hạn nộp bài ở Thông tin chung.'),
        prizes:en?'Organizer photos cannot be uploaded here.':'Chưa hỗ trợ tải ảnh ban tổ chức.'
       })[pane]||'';
       if(note.textContent)form.querySelector('.host-info-actions')?.before(note);
      }
      if(readOnly){const trigger=form.querySelector('#create-location-trigger');trigger?.setAttribute('aria-disabled','true');}
`);
 once("    if(action==='host-info'||action==='host-info-discard') {",String.raw`    const organizerActions=['host-info','host-info-discard','create-location','create-calendar','host-info-add','host-info-drop','host-info-move'];
    if(organizerActions.includes(action)&&bridge.session.tab==='info') {
      const tracker=state.get(bridge);
      if(tracker?.busy||(action!=='host-info'&&tracker?.snapshot?.configuration?.visibility!=='published'))return true;`);
 span("    const edit=bridge.withContext(()=>{","    return true;\n  }\n\n  window.hustlyV47Organizer=",String.raw`    const edit=bridge.withContext(()=>hostInfoRead());
    if(!hostInfoChanged())return true;
    let payload;
    try{
      if([...form.querySelectorAll('[data-create-date-text]:not(:disabled)')].some(n=>n.value.trim()&&!creatorDateISO(n.value)))throw statusError(422,'Kiểm tra ngày bắt đầu và kết thúc.');
      payload=editConfig(tracker.snapshot,edit);
    }catch(error){notify(bridge,error.message);return true;}
    tracker.busy=true;
    decorate(bridge);
    (async()=>{
      let wrote=false;
      try{
       const response=await request(endpoint(id,'organizer'),'POST',{revision:tracker.snapshot.revision,configuration:payload});
       if(response?.ok!==true)throw statusError(502,'Chưa xác nhận được dữ liệu đã lưu.');
       wrote=true;
       if(!current(bridge,id)||state.get(bridge)!==tracker)return;
       tracker.snapshot=await load(id);
       if(await bridge.reload()===false)throw statusError(502,'Không tải lại được cuộc thi.');
       loaded(bridge);
       bridge.withContext(()=>{hostInfoEdit=null;});
       notify(bridge,'Changes saved.');
      }catch(error){if(wrote)tracker.snapshot=null;notify(bridge,wrote?'Đã lưu. Tải lại trang để tiếp tục chỉnh sửa.':error.message);}
      finally{tracker.busy=false;if(current(bridge,id)){if(wrote)bridge.render();else{bridge.withContext(()=>hostInfoSync());bridge.decorate();}}}
    })();
`);
 once("    if(action==='htab'&&value==='info'){\n      bridge.navigate('host','info');", "    if(action==='htab'&&['info','registration'].includes(value)){\n      bridge.navigate('host',value);");
 once("function hostRegistrationEditor(){",String.raw`function hostPublishedRegistration(contest){
  const config=contest.v47Registration,t=hostRegT;
  const heading='<div class="host-ops-head"><div><h2>'+t('Registration method','Phương thức đăng ký')+'</h2></div></div>';
  if(!config)return '<section class="host-ops stack">'+heading+'<p class="muted" role="status">'+t('Registration settings are unavailable. Reload the competition to try again.','Không tải được cấu hình đăng ký. Hãy tải lại cuộc thi để thử lại.')+'</p></section>';
  const size=Number.isInteger(config.min)&&Number.isInteger(config.max)?'<p>'+t('Team size: ','Quy mô đội: ')+config.min+(config.max===config.min?'':'–'+config.max)+'</p>':'';
  const questions=config.questions.length?'<ol>'+config.questions.map(q=>'<li data-no-i18n>'+esc(q)+'</li>').join('')+'</ol>':'<p class="muted">'+t('No additional questions have been configured.','Chưa có câu hỏi bổ sung.')+'</p>';
  return '<section class="host-ops stack" data-persisted-registration>'+heading+
   card('<h3>'+t('On-platform registration form','Biểu mẫu đăng ký trên Hustly')+'</h3>'+size,'stack')+
   card('<h3>'+t('Additional questions','Câu hỏi bổ sung')+'</h3>'+questions,'stack')+
   '<p class="small muted">'+t('Showing saved settings. Changing the method or editing questions is not available on this screen.','Đang hiển thị cấu hình đã lưu. Màn này chưa hỗ trợ đổi phương thức hoặc chỉnh sửa câu hỏi.')+'</p></section>';
 }
function hostRegistrationEditor(){
 if(s.c?.actualId)return hostPublishedRegistration(s.c);`);
 once("const hostInfoRoundsLocked=()=>!!(", "const hostInfoRoundsLocked=()=>s.c?.actualId?!!s.c.v47CalendarLocked:!!(");
 once(" if(action==='add'&&group!=='banners'&&list.length<30){list.push({});return true;}",String.raw` if(s.c.actualId){
  const final=list.findIndex(x=>x.kind==='link');
  if(group==='rounds'&&(s.c.v47CalendarLocked||action!=='add'&&(index===final||to===final)))return false;
  if(group==='prizes'&&s.c.v47PrizesLocked)return false;
  if(action==='add'&&group!=='banners'){
   if(list.length>=8)return false;
   if(group==='rounds'&&final>=0){for(let i=list.length-1;i>=final;i--)list[i]=hostInfoReindex(list[i],i,i+1);list.splice(final,0,{});}else list.push({});
   return true;
  }
 }
 if(action==='add'&&group!=='banners'&&list.length<30){list.push({});return true;}`);
 once("hostInfoChoice('createHost','Host Type',[['Student Organization / University'","hostInfoChoice('createHost','Host Type',[['','Unspecified'],['Student Organization / University'");
 once("hostInfoChoice('createAudience','Open To',audiences.map(x=>[x,x]),selected,'checkbox')","hostInfoChoice('createAudience','Open To',s.c.actualId?[['','No restriction'],...audiences.map(x=>[x,x])]:audiences.map(x=>[x,x]),s.c.actualId&&!selected.length?['']:selected,'checkbox')");
 once("const cat=[...new Set([...createCategoryIDs(d.createCategory),d.createCategory].filter(Boolean))]", "const cat=[...new Set([...createCategoryIDs(d.createCategory),...(s.c.actualId?['Others']:[]),d.createCategory].filter(Boolean))]");
 once("+'<p class=\"small muted\">A social link is required.</p></section>'","+'<p class=\"small muted\">'+(s.c.actualId?'Optional HTTPS link.':'A social link is required.')+'</p></section>'");
 return source;
}
