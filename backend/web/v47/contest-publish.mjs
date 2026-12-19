import {ROUND_DESCRIPTION_MAX} from '../../features/organizer-limits.mjs';
/** Connect the existing creator wizard's final confirmation to actual D1 publication. */
export default function addV47ContestPublish(source){
 const roundField="createText('cRoundDesc'+i,'Description',r.desc,{max:";
 if(source.split(roundField+'5000,').length!==3)throw Error('Unexpected round description fields.');
 source=source.replaceAll(roundField+'5000,',()=>roundField+ROUND_DESCRIPTION_MAX+',');
 function once(needle,replacement){
  if(source.split(needle).length!==2)throw Error('V47 creator hook changed: '+needle);
  source=source.replace(needle,()=>replacement);
 }
 once(" const chosen=bridge=>ids.has(bridge?.model?.id)&&", " const chosen=bridge=>uuid.test(bridge?.model?.id??'')&&");
  once('function createAction(a,v,b){',String.raw`const v47PublishedDrafts=new Map();
let v47PublishPending=false;
 function v47ContestPayload(value){
  const roundDescriptionMax=${ROUND_DESCRIPTION_MAX};
 const d=value.details||{};
 const start=creatorDateMoment(d.createAppStart,d.createAppStartTime), close=creatorDateMoment(d.createAppEnd,d.createAppEndTime);
 const end=creatorDateMoment(d.createDateEnd,d.createDateEndTime);
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(close)||!Number.isSafeInteger(end)||start>=close||end<=close)throw Error('Kiểm tra lại ngày mở đăng ký, hạn đăng ký và hạn nộp bài.');
 if(value.method==='external')throw Error('Chưa thể đăng cuộc thi dùng form ngoài. Bạn có thể chọn form đăng ký trên web này.');
 if(value.emailSubmissions)throw Error('Gửi thông báo hồ sơ qua email chưa được kết nối. Hãy tắt tuỳ chọn này để đăng.');
 const kind=['Hackathon','Thi giải tình huống','Pitch / Khởi nghiệp','Tranh biện / MUN','Nghiên cứu / Bài viết'][catalog.indexOf(d.createType)]||null;
 const theme=(homeCategories.findIndex(x=>x[0]===d.createCategory));
 const category=['Công nghệ & Kỹ thuật','Kinh doanh & Kinh tế','Khoa học & Nghiên cứu','Chính sách, Pháp luật & Xã hội','Y tế & Công nghệ sinh học'][theme]||(!d.createCategory?null:'Khác');
 const organization=['Tổ chức sinh viên','Doanh nghiệp / Tổ chức / NGO'][homeHostTypes.indexOf(d.createHost)]||null;
 const audience=['Học sinh THPT','Sinh viên đại học','Người đi làm'][homeOpenTo.indexOf(d.audience?.length===1?d.audience[0]:null)]||null;
 const allQs=(value.questions||[]).filter(x=>x.text?.trim());
 if(allQs.some(x=>!['team','extra'].includes(x.group)||!['Short answer','Paragraph'].includes(x.type)))throw Error('Bản này chỉ hỗ trợ câu hỏi văn bản ở mục đội hoặc câu hỏi bổ sung.');
 const rows=(value.rounds||[]).flatMap((row,i)=>{
  const a=row['cRoundStart'+i],b=row['cRoundEnd'+i];
  if(!row.name?.trim()&&!a&&!b)return [];
  const starts_at=creatorDateMoment(a,row['cRoundStart'+i+'Time']);
  const ends_at=creatorDateMoment(b,row['cRoundEnd'+i+'Time']);
  if(!row.name?.trim()||!Number.isSafeInteger(starts_at)||!Number.isSafeInteger(ends_at)||ends_at<=starts_at)throw Error('Mỗi vòng thi phải có tên và thời gian hợp lệ.');
   const description=row.desc||'';
   if(description.trim().length>roundDescriptionMax)throw Error('Mô tả vòng '+(i+1)+' chỉ được tối đa '+roundDescriptionMax.toLocaleString('vi-VN')+' ký tự.');
   return [{name:row.name,description,starts_at,ends_at,submission_kind:'none'}];
 });
 const roundWorkflow=value.roundWorkflow===true;
 if(roundWorkflow){
  if(rows.length<2||rows.some(r=>r.starts_at<close))throw Error('Cần từ hai vòng sau hạn đăng ký.');
  for(const r of rows)r.submission_kind='link';
 }else if(!rows.length)rows.push({name:'Nộp bài',description:'',starts_at:close,ends_at:end,submission_kind:'link'});
 else {
  const final=rows.at(-1);
  if(final.starts_at!==close||final.ends_at!==end)throw Error('Vòng cuối nhận bài phải bắt đầu đúng hạn đăng ký và kết thúc vào ngày kết thúc cuộc thi.');
  final.submission_kind='link';
 }
 if(roundWorkflow&&rows.some(r=>r.ends_at>end))throw Error('Vòng thi không được kết thúc sau ngày kết thúc cuộc thi.');
 return {title:value.title,organization:value.org,description:value.desc,location:d.createLocation||'',booklet:d.createBooklet||'',registrationOpen:start,registrationClose:close,submissionClose:end,competition_type:kind,category,organizer_type:organization,audience,teamMin:value.min,teamMax:value.max,...(roundWorkflow?{roundWorkflow:true}:{}),questions:allQs.map(q=>q.text.trim()),rounds:rows,prizes:(value.prizes||[]).filter(p=>p.name?.trim()).map(p=>({title:p.name,description:p.desc||''})),contacts:(value.contacts||[]).filter(c=>c.name?.trim()).map(c=>({name:c.name,role:c.role||'',url:c.social||''}))};
}
async function v47ContestPublishRequest(path,body){
 const options={credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}};
 if(body!==undefined){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
 const response=await fetch(path,options);
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data)throw Object.assign(new Error(data?.error||'Không kết nối được máy chủ.'),{status:response.status});
 return data;
}
async function v47PublishContest(button,value){
 if(v47PublishPending)return;
 v47PublishPending=true;button.disabled=true;
 try{
  const payload=v47ContestPayload(value),key=s.creatorDraftId||'pending',want=JSON.stringify(payload);
  let record=v47PublishedDrafts.get(key);
  if(!record){
   record=await v47ContestPublishRequest('/api/organizer/drafts',{configuration:payload});
   record.signature=want;v47PublishedDrafts.set(key,record);
  }else if(record.signature!==want){
   const updated=await v47ContestPublishRequest('/api/organizer/drafts/'+record.id,{revision:record.revision,configuration:payload});
   record.revision=updated.revision;record.signature=want;
  }
  let id;
  try{id=(await v47ContestPublishRequest('/api/organizer/drafts/'+record.id+'/publish',{revision:record.revision})).id;}
  catch(error){
   if(error?.status!==409)throw error;
   const check=await v47ContestPublishRequest('/api/competitions/'+record.id).catch(()=>null);
   if(check?.owner!==true||check?.competition?.visibility!=='published')throw error;
   id=record.id;
  }
  if(!v47ActivityUuid.test(id))throw Error('Không xác nhận được cuộc thi đã đăng.');
  v47PublishedDrafts.delete(key);creatorRemoveDraft(s.creatorDraftId);clearCreateTransient();s.draft=null;s.tab='overview';s.page='home';dialog='';save();
  location.assign((location.pathname.startsWith('/v47/')?'/v47':'')+'/competitions/'+id);
 }catch(error){toast(error?.message||'Không đăng được cuộc thi.');}
 finally{v47PublishPending=false;const current=document.querySelector('[data-a="create-publish-confirm"]');if(current)current.disabled=!s.createTerms;}
}
function createAction(a,v,b){`);
 const begin=source.indexOf('  const previous={competition:s.c,team:s.team};');
 const end=source.indexOf("  go('host','info');toast('Competition submitted for review.');",begin);
 if(begin<0||end<0||source.indexOf('  const previous={competition:s.c,team:s.team};',begin+1)!==-1)throw Error('Missing simulated publish block.');
 source=source.slice(0,begin)+'  void v47PublishContest(b,s.draft);return true;'+source.slice(end+"  go('host','info');toast('Competition submitted for review.');".length);
 source=source.replace('Your competition will be submitted for review. The review can take up to 12 hours; you’ll receive an email once it’s approved.','Your competition will be published when you confirm.');
 return source;
}
