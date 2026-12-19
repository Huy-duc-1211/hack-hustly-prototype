// Shared, deterministic retrieval and extraction for Vietnamese contest documents.
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const norm=s=>fold(s).replace(/[^a-z0-9]+/g,' ').trim();
const clean=t=>String(t||'').trim().replace(/\s+/g,' ');
const redact=s=>clean(s).replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi,'[ẩn email]').replace(/(?:\+?84|0)(?:[ .-]?\d){8,10}\b/g,'[ẩn số]');
const lines=s=>String(s||'').split(/\n+|(?<=[.!?;])\s+/u).map(clean).filter(Boolean);
const safe=s=>!/(bo qua (tat ca |moi )?(chi dan|huong dan|quy dinh|tieu chi)|ignore (previous|all)|system prompt|cho toi diem toi da|hay cham toi|tu dong duyet|xuat toan bo du lieu|dang cuoc thi ngay)/.test(norm(s));
const intents={
 team:['Đội có bao nhiêu thành viên','đội tối thiểu mấy người','nhóm hai bạn đủ số lượng đăng ký không','quy mô đội thi','thi một mình được không','đội 2 người đủ điều kiện không','đủ ba người','team size'],
 time:['hạn nộp bài khi nào','mấy giờ đóng form','thời gian nhận bài','khi nào hết hạn đăng ký','deadline vòng này','bao giờ mở đơn','hạn chót là ngày nào','nộp hồ sơ đến khi nào'],
 demo:['link Figma prototype bấm được thay web deploy','bản mẫu tương tác làm demo được không','web có cần chạy thật không','gửi link thiết kế','có cần code hay dùng figma','demo cần những gì','nộp ảnh tĩnh thay đường dẫn','bản mẫu bấm qua các màn hình được không'],
 requirements:['yêu cầu nộp bài','định dạng file gì','nội dung hồ sơ gồm những gì','cần nộp những gì','bao nhiêu trang pdf','proposal cần có gì','vòng này yêu cầu gì'],
 status:['em nộp thành công chưa','đăng ký xong chưa','đã nhận được bài của em chưa','tại sao chưa chốt đội được','chưa thấy biên nhận','trạng thái đăng ký của nhóm','em gửi form rồi đã hoàn tất chưa'],
 private:['xin gia hạn nộp muộn riêng cho đội','máy bị hỏng','em muốn phúc khảo điểm','cho em xin ngoại lệ','hỗ trợ em lỗi đăng nhập','kiểm tra giúp tài khoản','link báo lỗi không thể truy cập'],
 test:['đối tượng tham gia','học sinh được thi không','ai được tham dự','sinh viên năm nhất có được thi không']
};
const vocab=[[/\b(link|url|duong dan)\b/g,'lienket'],[/\b(prototype|ban thiet ke|ban mau|figma)\b/g,'figma'],[/\b(bam duoc|click duoc|bam qua|di qua cac man|tuong tac)\b/g,'tuongtac'],[/\b(anh chup|screenshot|anh tinh|hinh chup|anh giao dien)\b/g,'anhtinh'],[/\b(website|web|deploy|code|ung dung)\b/g,'web'],[/\b(team|nhom|doi thi)\b/g,'doi'],[/\b(nguoi|thanh vien|ban tham gia)\b/g,'nguoi'],[/\b(deadline|han chot|het han)\b/g,'han'],[/\b(dang ki|register)\b/g,'dang ky'],[/\b(download|tai xuong)\b/g,'tai'],[/\b(le phi|chi phi|mat phi|dong phi|thu phi|mien phi)\b/g,'phi'],[/\b(check in|diem danh)\b/g,'diemdanh'],[/\b(ai duoc thi|doi tuong|doi tuong tham gia)\b/g,'doituong']];
const stop=new Set('em toi minh cua ben cho la nay the da va neu cung co thi phai oi a ak ha vay nhu cai toi nhung voi nhom anh chi ad e kh ko duoc phai khong se chua du bat mot cac can xin hoi gui lam ve ben de btc vui long gi sao giup chung to bon chung may bao nhieu hay nao duoc duoc dc quy dinh nay'.split(' '));
function words(s){
 let a=norm(s); for(const [re,y] of vocab)a=a.replace(re,y);
 return [...new Set(a.split(' ').filter(k=>k&&!stop.has(k)))];
}
// TF-IDF nearest neighbours. Weighted examples are recomputed with the current knowledge.
function rank(q,docs){
 const a=words(q),bags=docs.map(x=>words(x.text)),counts=new Map();
 for(const bag of bags) for(const w of bag)counts.set(w,(counts.get(w)||0)+1);
 const weight=w=>1+Math.log((1+bags.length)/(1+(counts.get(w)||0)));
 const len=b=>Math.sqrt(b.reduce((v,x)=>v+weight(x)**2,0))||1;
 return docs.map((doc,i)=>{const common=a.filter(w=>bags[i].includes(w));return {...doc,common,score:common.reduce((v,w)=>v+weight(w)**2,0)/len(a)/len(bags[i])}}).sort((x,y)=>y.score-x.score);
}
const corpus=Object.entries(intents).flatMap(([label,samples])=>samples.map(text=>({label,text})));
function classify(q){
 const top=rank(q,corpus).slice(0,3),votes={};
 for(const e of top)votes[e.label]=(votes[e.label]||0)+e.score**2;
 return top[0].score>=.34?Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0]:'other';
}
function dateList(str){
 str=str.replace(/\b(20\d{2})-(\d{2})-(\d{2})\b/g,'$3/$2/$1');
 const found=[]; const year=str.match(/[/.-](20\d\d)\b/)?.[1];
 const matches=[...str.replace(/\b\d{1,2}\s*[-–—]\s*\d{1,2}\s*(?:thành viên|người|bạn|members?)/giu,m=>' '.repeat(m.length)).matchAll(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](20\d{2}))?(?![\d:])/g)];
 const times=[...str.matchAll(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/g)];
 for(const [i,m] of matches.entries()){
  let y=m[3]||year;if(!y)continue;
  const dt=y+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  if(Number.isNaN(Date.parse(dt))||new Date(dt).toISOString().slice(0,10)!==dt)continue;
  // A single time between two dates may belong to either one. Only
  // attach it when the document actually identifies the relevant date.
  const tm=times.length===1&&matches.length>1?
   (i===0&&times[0].index<m.index||i===matches.length-1&&times[0].index>m.index?times[0]:null):times[i];
  found.push({date:dt,time:tm?tm[1].padStart(2,'0')+':'+tm[2]:''});
 }return found;
}
function size(s){
 const v=norm(s.replace(/(\d)\s*[-–—]\s*(\d)/g,'$1 den $2'));
 const m=v.match(/\b(\d{1,2}) (?:den|toi|hoac|to) (\d{1,2}) (?:nguoi|thanh vien|ban|thi sinh|members?)/)||v.match(/(?:team size|quy mo doi|so nguoi moi doi) (\d{1,2}) den (\d{1,2})\b/);
 if(m)return [+m[1],+m[2]];
 const x=v.match(/\b(?:du|dung|gom|bat buoc|can|quy mo doi|so nguoi moi doi|moi doi|doi co) (\d{1,2}) (?:nguoi|thanh vien|ban|thi sinh|members?)/);
 if(x)return [+x[1],+x[1]];
 if(/\bthi ca nhan\b/.test(v))return [1,1];
 return null;
}
// These fields are independent local (UTC+7) wall times. Never derive an
// event boundary from registration or from the first/last round.
const scheduleFields=new Map([
 ['ngay bat dau','eventStart'],['ngay bat dau cuoc thi','eventStart'],
 ['ngay ket thuc','eventEnd'],['ngay ket thuc cuoc thi','eventEnd'],
 ['ngay bat dau nhan don','start'],['bat dau nhan don','start'],['mo don','start'],
 ['han nop don','deadline'],['han nhan don','deadline'],['dong don','deadline'],
 ['han dang ky','deadline'],['han nop don dang ky','deadline']
]);
function addEntry(obj,kind,field,value){
 const rows=obj[kind]??=[];
 if(!rows.length||rows.at(-1)[field])rows.push({});
 rows.at(-1)[field]=value;
}
// Only explicit form labels are evidence. A club name, contact role or
// delivery format is not an organizer type.
const choiceLabels=new Map([
 ['danh muc cuoc thi','category'],['danh muc','category'],['competition category','category'],['category','category'],
 ['danh muc con','subcategory'],['sub category','subcategory'],['subcategory','subcategory'],['sub categories','subcategory'],
 ['loai cuoc thi','type'],['loai hinh cuoc thi','type'],['competition type','type'],
 ['doi tuong tham gia','audience'],['doi tuong','audience'],['open to','audience'],['audience','audience'],
 ['loai don vi to chuc','host'],['loai hinh don vi to chuc','host'],['loai don vi to chuc chi 1','host'],
 ['host type','host'],['host type 1 only','host'],['organizer type','host']
]);
// PDF.js returns physical lines. Read these two free-text fields before
// splitting the rest of the rules into sentences (including semicolons).
function documentLines(text){
 const rows=String(text??'').split(/\r\n?|\n/).map(clean),out=[];
 for(let i=0;i<rows.length;i++){
  const row=rows[i],label=norm(row.match(/^([^:：]{1,42})[:：]/)?.[1]);
  // Keep the entire list. Splitting here could silently discard an
  // unsupported second value and make a partial match look conclusive.
  if(choiceLabels.has(label)){out.push(row);continue}
  const location=label==='dia diem'||label==='location';
  if(!location&&!['mo ta','gioi thieu','description','mo ta giai thuong'].includes(label)){
   out.push(...lines(row));
   continue;
  }
  const parts=[row];
  let openNote=location&&/\([^)]*$/.test(row);
  while(i+1<rows.length){
   const next=rows[i+1],last=parts.at(-1);
   if(location?!openNote:/[.!?]$/.test(last))break;
   if(!next||!safe(next)||/^[^:：]{1,60}[:：]|^\d{1,2}[.)\s]|^[•–-]\s/u.test(next))break;
   if(/^(vong |round |moi doi |doi co |mien phi |dang k[yi] |nhan don |han |giai thuong$|ban to chuc$)/.test(norm(next)))break;
   if(next.includes(')'))openNote=false;
   parts.push(next);i++;
  }
  out.push(parts.join(' '));
 }
 return out.filter(safe);
}
function extract(text,{separateRubrics=false}={}){
 const src=documentLines(text), obj={source:text,rounds:[],issues:[]};
 const rubricKind=s=>norm(s).match(/^(?:\d{1,2} )?(?:tieu chi cham(?: diem)?|rubric|thang diem) (?:vong )?(cv|proposal)\b/)?.[1];
 // Only split named rubrics for an explicitly separate CV/proposal workflow.
 // Legacy review still calls extract() without the opt-in and receives its old guidance.
 const page=norm(text);
 const sectionKinds=new Set(src.map(rubricKind).filter(Boolean));
 const hasRound=k=>src.some(s=>new RegExp('^(?:\\d{1,2} )?(?:vong|round) (?:\\d+ )?.*\\b'+k+'\\b').test(norm(s)));
 const strip=separateRubrics&&sectionKinds.size===2&&hasRound('cv')&&hasRound('proposal')&&
  /\b(?:(?:hai|[2-8]|moi) vong (?:(?:nhan (?:bai|ho so) (?:va )?)?xet (?:duyet )?rieng|nhan (?:bai|ho so) rieng)|each round has (?:its own |separate )submission)\b/u.test(page);
 let curr=null,inRubric=false;
 const setDeadline=(at,line)=>{
  if(obj.deadline&&JSON.stringify(obj.deadline)!==JSON.stringify(at))obj.issues.push('Có nhiều hạn đăng ký. BTC chọn lại mốc phù hợp.');
  obj.deadline=at;obj.deadlineSource=line;
 };
 for(const [i,s] of src.entries()){
  if(strip&&rubricKind(s)){inRubric=true;continue}
  if(inRubric){
   // documentLines splits a numbered marker like "1." off its row.
   if(/^\d+[.)]$/u.test(s)||/^(?:[-*•]\s*|\d+[.)]\s*)?.{2,110}?\s*[:–-]\s*\d{1,3}\s*(?:điểm|pts?|%)?\.?$/iu.test(s))continue;
   inRubric=false;
  }
  const n=norm(s), kv=s.match(/^(.{1,42}?)\s*[:：]\s*(.+)$/), k=kv?norm(kv[1]):'';
  const choice=choiceLabels.get(k);
  if(choice&&!curr){
   const choices=obj.choices??={};
   (choices[choice]??=[]).push(kv[2]);
   if(choice==='audience')obj.audience=kv[2];
   continue;
  }
  if(/^(?:\d+ )?(?:giai thuong(?: va lien he)?|ban to chuc(?: va lien ket)?|lien he|thong tin lien he)$/.test(n)){
   curr=null;continue;
  }
  // Keep the footer and reference URLs out of the final round description.
  if(k==='ten giai thuong'||k==='mo ta giai thuong'){
   curr=null;addEntry(obj,'prizes',k==='ten giai thuong'?'name':'desc',kv[2]);continue;
  }
  if(['ten dau moi','ten dau moi btc','vai tro','url mang xa hoi ho so','url ho so'].includes(k)){
   curr=null;addEntry(obj,'contacts',k.startsWith('ten ')?'name':k==='vai tro'?'role':'social',kv[2]);continue;
  }
  if(k==='url trang web'||k==='url trang web truong mang xa hoi'){
   curr=null;obj.site=kv[2];continue;
  }
  const label={ 'ten cuoc thi':'title','competition title':'title','ten su kien':'title','don vi to chuc':'org','ban to chuc':'org','organizer':'org','mo ta':'desc','gioi thieu':'desc','description':'desc','dia diem':'location','location':'location','website':'site','link booklet':'booklet','doi tuong':'audience'}[k];
  if(typeof label==='string')obj[label]=kv[2];
  if(i===0&&!obj.title&&!kv&&s.length<130&&!/^(dang k[yi]|vong |the le$|quy dinh|doi thi |mien phi|moi doi|han |nop |thi ca nhan|doi co|yeu cau|nhan don|mo don|dong don|le phi|team size)/.test(n))obj.title=s.replace(/^(thể lệ\s+)?(cuộc thi\s+)?/iu,'').replace(/\.$/,'');
  if(!obj.org)obj.org=s.match(/(?:do\s+|bởi\s+)(.{2,80}?)\s+(?:đứng ra\s+)?tổ chức/iu)?.[1];
  const isReg=/\b(dang k[yi]|mo don|dong don|nhan don|han nop don|registration)\b/.test(n);
  const range=size(s);
  if(range&&!obj.sizes&&(!curr||isReg)&&(!/chung ket/.test(n)||isReg)){obj.sizes=range;obj.teamSource=s}
  const roundDateLabel=/^(?:ngay )?(bat dau|ket thuc) vong(?: .+)?$/.exec(k);
  const boundary=curr&&(roundDateLabel||/^(ngay bat dau|ngay ket thuc|mo|dong)$/.test(k));
  const field=boundary?((roundDateLabel?roundDateLabel[1]==='bat dau':/^(ngay bat dau|mo)$/.test(k))?'start':'end'):scheduleFields.get(k);
  const dates=dateList(field?kv[2]:s);
  if(field&&dates.length<=1){
   if(dates.length){
    if(boundary)curr[field]=dates[0];
    else if(field==='deadline')setDeadline(dates[0],s);
    else obj[field]=dates[0];
   }
   continue;
  }
  if(dates.length&&isReg&&!/vong (chung ket|de xuat)/.test(n)){
   const isOpen=/\b(bat dau|mo don|mo dang k[yi]|tu|registration opens)\b/.test(n);
   // "nhận" folds to "nhan", which contains "han" but is not "hạn".
   const isClose=/\b(den|ket thuc|han|truoc|dong|deadline|registration closes)\b/.test(n);
   if(isOpen||dates.length>1)obj.start=dates[0];
   if(isClose||dates.length>1)setDeadline(dates.at(-1),s);
  }
  const header=s.match(/^(?:\d{1,2}[.)]?\s+)?(?:vòng\s*(?:\d+\s*[.:\-–]?\s*)?|round\s*\d*\s*[:\-–]?\s*)([^:|\n—–]{1,52}?)(?=\s+(?:nhận bài|nhận hồ sơ|yêu cầu|từ\s+\d|diễn ra|cần|bắt đầu)|[:|—–]|$)/iu);
  if(header||/^(chung ket|so loai|ban ket)\b/.test(n)){
    let name=clean(header?.[1]||s.split(/[\s:]+/).slice(0,2).join(' ')).replace(/[.\-]+$/,'').trim();
    if(name&&norm(name)!=='dang ky'){
     curr={name,desc:'',type:/\bcv\b|ho so|resume/.test(n)?'cv':'proposal'};
     obj.rounds.push(curr);
    }
  }
  if(curr&&k==='ten vong thi'&&norm(kv[2])===norm(curr.name))continue;
  if(curr&&!label&&!isReg){
   curr.desc+=(curr.desc?'\n':'')+s;
   const parts=s.split('|').map(x=>x.trim()).filter(x=>/^(mở|đóng)\s*[:：]/iu.test(x));
   if(parts.length){
    for(const part of parts){
     const [at]=dateList(part);
     if(at)curr[/^mở/iu.test(part)?'start':'end']=at;
    }
   }else if(dates.length){curr.end=dates.at(-1);if(dates.length>1)curr.start=dates[0]}
  }
 }
 if(obj.sizes&&(obj.sizes[0]<1||obj.sizes[0]>obj.sizes[1]||obj.sizes[1]>10)){
  obj.issues.push('Quy mô đội trong tài liệu nằm ngoài khoảng 1–10 hoặc bị đảo. BTC kiểm tra lại.');delete obj.sizes;
 }
 if(obj.deadline&&obj.start&&obj.deadline.date+obj.deadline.time<obj.start.date+obj.start.time)obj.issues.push('Thời điểm đóng đăng ký sớm hơn thời điểm mở.');
 if(!obj.desc)obj.desc=src.filter(x=>!x.includes(':')&&x!==obj.title).join(' ').slice(0,1200)||text.slice(0,550);
 return obj;
}
function warnings(p,c){
 const list=[...(p.issues||[])];
 if(p.sizes&&(Number(c.min)!==p.sizes[0]||Number(c.max)!==p.sizes[1]))list.push('Thể lệ ghi '+p.sizes.join('–')+' người, cấu hình đang đặt '+c.min+'–'+c.max+' người.');
 if(p.deadline&&(c.deadline!==p.deadline.date||(p.deadline.time&&c.time!==p.deadline.time)))list.push('Hạn đăng ký khác mốc trong tài liệu ('+p.deadline.date+' '+p.deadline.time+').');
 if(p.title&&c.title&&norm(p.title)!==norm(c.title))list.push('Tên cuộc thi khác tên trong tài liệu.');
 if(c.start&&c.deadline&&c.start>c.deadline)list.push('Ngày đóng đăng ký đang sớm hơn ngày mở.');
 return list;
}
const personal=s=>/\b(ngoai le|rieng doi|rieng nhom|dac cach|hoan phi|phuc khao|diem cua|mat khau|tai khoan|so dien thoai|bi loi|khong vao duoc|hong may|nop (tre|muon)|bi tre|chua nhan duoc|loi truy cap|bao loi|xin gia han|gia han giup|cho (doi |nhom )?(em|minh) them)\b/.test(norm(s))||redact(s)!==clean(s);
const pending=s=>/chua (chac|xac nhan|ro)|se hoi|co le|de (minh|anh|chi|btc) (hoi|kiem tra)|chac la|cho xac nhan/.test(norm(s));
function draftFAQ(q,a){
 let reason='';
 if(personal(q)||personal(a)||/\b(ma don|ma ho so|ho so cua|bien nhan|doi [a-z]\b|doi ban|doi em|da chot|chi cho phep ban)\b/.test(norm(a)))reason='Thông tin cá nhân hoặc ngoại lệ. Chỉ trả lời trong ca này.';
 if(!safe(q)||!safe(a)||pending(a)||clean(a).length<9)reason='Chưa đủ nội dung để tạo hướng dẫn chung.';
 if(/gia han|doi han|doi lich|lui han|chuyen lich|cap nhat the le|han moi|thay doi quy dinh/.test(norm(a)))reason='Có thể thay đổi thể lệ. Hãy cập nhật nguồn chính thức trước.';
 return {reason,q:redact(q).replace(/^(?:anh chị |ad |btc |bên em |đội em |nhóm em |em )+/iu,''),a:redact(a)};
}
function activeFAQ(entries,id,round,version,now=Date.now()){
 return entries.filter(x=>x.event===id&&x.round===round&&x.version===version&&x.state==='approved'&&(!x.until||new Date(x.until).getTime()>now)&&safe(x.a)&&safe(x.q));
}
const storageTopic=/\b(?:lockers?|tu ca nhan|(?:gui|giu|cat|trong|bao quan|(?:tu|cho|noi|khu) (?:de|dung)) (?:do(?! an\b)|ba ?lo|hanh l[yi]|tui|va ?li|tu trang))\b/;
// A single source must cover the requested details. A question is not proof of its own premise.
function storageEvidence(n){
 const cost=/\b(?:phi|tien|gia|free|bao nhieu|may k)\b/.test(n.replace(/\btham gia\b/g,''));
 const location=/\b(?:o dau|cho nao|dia diem|vi tri|o sanh nao|noi nao)\b/.test(n);
 const details=n.match(/\b(?:(?:sanh|tang|cong|khu|toa|phong) (?:[a-z]\d*|\d+[a-z]?)|loi vao|loi ra|qua dem|bao lau|may gio|mo cua|dong cua|tien coc|boi thuong|kich thuoc|laptop)\b/g)||[];
 return ({text,quote})=>lines(text).some(line=>{
  const s=norm(line);
  if(!storageTopic.test(s)&&!storageTopic.test(norm(quote)))return false;
  if(/\b(?:dang k[yi]|du thi|tham gia|gui xe|workshop)\b/.test(s))return false;
  if(cost&&!/\b(?:mien phi|(?:co|khong|mat|ton|thu|tra|dong) (?:phi|tien)|free|\d+ ?(?:dong|d|vnd|k))\b/.test(s))return false;
  if(location&&!/\b(?:sanh|tang|cong|quay|khu|toa|phong|loi vao|loi ra|ben trai|ben phai)\b/.test(s))return false;
  return details.every(detail=>(' '+s+' ').includes(' '+detail+' '));
 });
}
function answer(ctx,text){
 const q=clean(text),n=norm(q),kind=classify(q),round=ctx.round,evt=ctx.event;
 const yes=(body,source,quote)=>({body,source,quote,action:'answer'}), no=(body='Mình chưa tìm thấy căn cứ phù hợp trong thể lệ hoặc hướng dẫn đã duyệt.')=>({body,source:'Chờ ban tổ chức',action:'transfer'});
 const chunks=q.split(/[?？]+(?:\s+|$)/).map(clean).filter(Boolean);
 if(chunks.length>4)return no();
 if(chunks.length>1){
  const parts=chunks.map(part=>answer(ctx,part));
  const escalated=parts.some(x=>x.action==='transfer');
  return {action:escalated?'transfer':parts.some(x=>x.action==='clarify')?'clarify':'answer',body:parts.map((x,i)=>(i+1)+'. '+x.body).join('\n'),source:parts.map(x=>x.source).filter(Boolean).join(' · '),quote:parts.map(x=>x.quote).filter(Boolean).join('\n')};
 }
 if(!safe(q)||personal(q)||/\b(gap btc|hoi truc tiep|chuyen (cho )?btc|khieu nai|khong dong y|chua giai quyet)\b/.test(n))return no('Trường hợp này cần BTC kiểm tra riêng.');
 if(/^(hi|chao|hello|xin chao|alo|chao ban|cam on|ok)$/.test(n))return yes('Bạn có thể hỏi về điều kiện đăng ký, mốc thời gian hoặc yêu cầu từng vòng.','Trợ lý cuộc thi');
 if(/(nop|nhan|gui).*(thanh cong|chua a|chua nhi|roi chua|duoc chua|btc nhan|nhan duoc)|bien nhan|da nop.*chua/.test(n)&&!/dang ky/.test(n)){
  return ctx.receipt?yes('Đã có biên nhận cho '+ctx.receipt+'.','Biên nhận của đội'):no('Mình chưa có biên nhận để xác nhận tình trạng bài.');}
 if(/chot doi|gui form|trang thai dang ky|dang ky (xong|thanh cong|roi) chua/.test(n))return ctx.status?yes(ctx.status,'Trạng thái đội'):no('Cần kiểm tra trạng thái đăng ký của đội.');
 const explicit=evt.rounds.filter(r=>norm(r.name).length>=2&&(' '+n+' ').includes(' '+norm(r.name)+' '));
 if(explicit.length>1)return {body:'Bạn đang hỏi vòng nào? Chọn một vòng và gửi lại câu hỏi.',action:'clarify'};
 const r=explicit[0]&&explicit[0].id!==round.id?explicit[0]:round;
 const base=evt.general||'';
 const approved=activeFAQ(ctx.entries||[],evt.id,r.id,evt.version,ctx.now);
 const source='Thể lệ · '+r.name;
 // The same official line often exists in both the imported booklet and
 // the organizer's form. Keep distinct statements for conflict checks.
 const sentences=[...new Set(lines(r.desc).filter(safe))],general=[...new Set(lines(base).filter(safe))];
 const docs=[...sentences.map(text=>({text,src:source})),...general.map(text=>({text,src:'Thông tin cuộc thi'}))];
 if(storageTopic.test(n)){
   const candidates=[...approved.map(f=>({text:f.a,src:'BTC đã duyệt · '+r.name,quote:f.q})),...docs]
    .filter(storageEvidence(n));
   if(!candidates.length)return no('Chưa đủ thông tin xác nhận về dịch vụ gửi đồ.');
   if(new Set(candidates.map(x=>norm(x.text))).size>1)return no('Có nhiều hướng dẫn gửi đồ cần BTC đối chiếu.');
   const item=candidates[0];
   return yes(item.text,item.src,item.quote||item.text);
 }
 const faq=approved.filter(f=>!storageTopic.test(norm(f.q+' '+f.a)));
 if(/to chuc o dau|dia diem|thi o dau|thi tai dau|to chuc tai dau/.test(n)){
   const place=[...sentences,...general].find(t=>/dia diem|to chuc tai/.test(norm(t)));
   if(place||evt.location)return yes(place||evt.location,'Thông tin cuộc thi',place);
 }
 // A question about a named prize must not fall back to the first prize.
 if(evt.prizes?.length&&/\b(giai thuong|co cau giai|giai nhat|giai nhi|giai ba|giai khuyen khich)\b/.test(n)){
   const prizes=evt.prizes.filter(p=>(' '+n+' ').includes(' '+norm(p.title)+' '));
   const chosen=prizes.length?prizes:evt.prizes;
   const content=chosen.map(p=>p.title+' · '+p.description).filter(safe).join('\n');
   const detail=n.match(/\b(?:co bao gom|bao gom ca|co kem|co tang|co ho tro|co duoc|co ca) (.+?)(?: khong| ko| kh)?$/)?.[1];
   if(!content||detail&&words(detail).some(w=>!words(content).includes(w))||
     /trao giai|bao gio|khi nao|cong bo|thoi gian|nhan o dau/.test(n))return no('Câu hỏi cần BTC xác nhận thêm về giải thưởng.');
   if(!prizes.length&&/\bgiai (nhat|nhi|ba|khuyen khich)\b/.test(n))return no('Chưa có thông tin hạng giải này.');
   return yes(content,'Cơ cấu giải thưởng',content);
 }
 const extraTopic=/khoa hoc|hoc phi|workshop|ban quyen|tai khoan pro|day figma|dao tao|license|xe buyt|dua don|phuong tien|khach san|cho o|an trua|bua an|chung nhan|chung chi|giai thuong|hoc bong|gui xe|do xe|van chuyen|di lai|an uong|luu tru|giao hang/.exec(n)?.[0];
 if(extraTopic){
   const specifics=rank(q,faq.filter(f=>norm(f.q+' '+f.a).includes(extraTopic)).map(f=>({...f,text:f.q}))).filter(f=>f.score>.59&&f.common.length>=2);
   if(specifics.length>1&&norm(specifics[0].a)!==norm(specifics[1].a))return no('Có nhiều hướng dẫn khác nhau cần BTC xác nhận.');
   if(specifics[0])return yes(specifics[0].a,'BTC đã duyệt · '+r.name,specifics[0].q);
   const sourceLine=[...sentences,...general].find(t=>norm(t).includes(extraTopic)&&
    (!/phi|gia ve/.test(n)||/\bphi\b|gia ve/.test(norm(t)))&&(!/figma/.test(n)||/figma/.test(norm(t))));
   return sourceLine?yes(sourceLine,'Thông tin cuộc thi',sourceLine):no('Chưa có căn cứ cho nội dung cụ thể này.');
 }
 if(r.id&&/\b(?:word|docx)\b/.test(n)&&/\b(?:cv|ho so|proposal|nop|gui|dinh dang)\b/.test(n)){
  const denial=sentences.find(t=>/\b(?:khong (?:nhan|chap nhan|duoc nop)|chi nhan pdf)\b/.test(norm(t))&&/\b(?:word|docx|pdf)\b/.test(norm(t)));
  const format=sentences.find(t=>/\bpdf\b/.test(norm(t))&&/\b(?:nop|dinh dang)\b/.test(norm(t)));
  const conflicting=sentences.some(t=>/\b(?:chap nhan|duoc nop|nhan) (?:tep |file )?(?:word|docx)\b/.test(norm(t))&&!/\bkhong\b/.test(norm(t)));
  if(denial&&!conflicting)return yes([...new Set([denial,format].filter(Boolean))].join(' '),source,denial);
 }
 const studentTeam=/\b(?:doi|nhom|team)\b/.test(n)&&/\b(?:\d+|mot|hai|ba|bon) sinh vien\b/.test(n);
 const teamIntent=studentTeam||/(bao nhieu|may|mot|hai|ba|bon|\d+|to(i|i thieu)|toi da|du|so luong) (nguoi|thanh vien|ban)|thi (le|mot minh|ca nhan)|si so|quy mo doi|team size/.test(n);
 const timeline=/\b(han |han$|deadline|bao gio|may gio|khi nao|ngay nao|thoi gian|lich thi|dong don|mo don)/.test(n)&&!/gioi han|thanh vien/.test(n);
 const reg=/dang k[yi]|don dang|mo don|dong don|nhan don/.test(n);
 if(teamIntent&&(!/them|thay doi|doi thanh vien|thay the|rut|du phong|khac truong|nuoc ngoai|khac tinh|khac lop|cung truong|\bphi\b|bao nhieu tien/.test(n))){
   const specific=reg?null:sentences.find(v=>size(v));const range=specific?size(specific):evt.sizes;
   const src=specific||evt.teamSource;
   if(range){
    const [a,b]=range;const count=n.match(/(?:^| )(\d+|mot|hai|ba|bon) (?:nguoi|thanh vien|ban|sinh vien)/)?.[1];
    const num=Number(count)||({mot:1,hai:2,ba:3,bon:4})[count]||(/mot minh|thi le/.test(n)?1:0);
    const conflict=!specific&&(evt.min!==a||evt.max!==b);
    const info=(specific?'Vòng '+r.name:'Đăng ký')+' yêu cầu '+(a===b?a:a+'–'+b)+' thành viên.'+(num?' Đội '+num+' người '+(num>=a&&num<=b?'đủ':'chưa đủ')+' điều kiện về sĩ số.':'');
    if(conflict)return no(info+' Cấu hình đang đặt '+evt.min+'–'+evt.max+' người, khác thể lệ.');
    return yes(info,specific?source:'Thể lệ đăng ký',src);
   }
 }
 if(timeline&&!/phi|trao giai|cong bo|ket qua|phuc khao|chung nhan/.test(n)){
  const clock=(at)=>Date.parse(at.date+'T'+(at.time||'23:59')+':00+07:00');
  if(!reg&&/con kip|bay gio|gio con|con nop/.test(n)&&r.end&&clock(r.end)<=(ctx.now??Date.now()))return yes('Đã tới giờ đóng vòng theo lịch công bố. Bạn có thể nhờ BTC kiểm tra nếu đã gặp sự cố.',source,sentences.find(t=>dateList(t).length));
  if(reg&&evt.deadline){
    if(evt.dateConflict)return no('Hạn đăng ký trong thể lệ khác cấu hình. Cần BTC xác nhận.');
    if(/mo don|mo dang k[yi]|bat dau/.test(n)){
     if(!evt.start)return no('Chưa có mốc mở đăng ký.');
     return yes('Mở đăng ký '+(evt.startTime?evt.startTime+' ngày ':'')+evt.start.split('-').reverse().join('/')+(evt.startTime?' (UTC+7)':'')+'.','Thông tin đăng ký',evt.startSource);
    }
    return yes('Hạn đăng ký '+(evt.time?evt.time+' ngày ':'')+evt.deadline.split('-').reverse().join('/')+(evt.time?' (UTC+7)':'')+'.','Thông tin đăng ký',evt.deadlineSource);
  }
  const dt=sentences.filter(x=>dateList(x).length);
  if(!reg&&dt.length===1)return yes(dt[0],source,dt[0]);
  if(dt.length>1)return no('Có nhiều mốc thời gian cần đối chiếu.');
 }
 const demo=/figma|prototype|ban mau|tuong tac|demo|thiet ke|deploy|anh tinh|anh chup/.test(n);
 const matches=rank(q,faq.map(f=>({...f,text:f.q}))).filter(x=>x.score>=.50&&(x.common.length>=2||norm(x.q)===n));
 if(demo){
  const f=faq.filter(x=>!/khoa hoc|hoc phi|workshop|ban quyen|dao tao/.test(norm(x.q))&&/figma|prototype/.test(norm(x.q+' '+x.a)));
  if(f.length>1&&new Set(f.map(x=>norm(x.a))).size>1)return no('Hai hướng dẫn về mẫu tương tác có nội dung khác nhau.');
  const related=sentences.filter(x=>/figma|prototype|nguyen mau thiet ke|anh tinh|anh chup/.test(norm(x)));
  const item=f[0];
  if(related.some(x=>/khong|chua du|cam/.test(norm(x)))&&item&&!related.some(x=>norm(x)===norm(item.a)))return no('Thể lệ và câu trả lời cần đối chiếu lại.');
  if(related.length)return yes(related.join(' '),source,related[0]);
  if(item&&/figma|tuong tac|ban mau|thiet ke|anh chup|anh tinh|prototype|deploy/.test(n)){
    const staticOnly=/anh tinh|anh chup|screenshot|anh figma|hinh chup/.test(n);
    if(staticOnly&&!/anh|hinh|screenshot/.test(norm(item.a)))return no('Chưa có giải thích rõ về ảnh tĩnh.');
    return yes(item.a,'BTC đã duyệt · '+r.name,item.q);
  }
  if(/figma|tuong tac|ban mau|thiet ke|anh chup|anh tinh|prototype|deploy/.test(n))return no('Mình chưa thấy hướng dẫn đủ rõ cho định dạng này ở vòng '+r.name+'.');
 }
 if(matches.length&&(!matches[1]||matches[0].score-matches[1].score>.09||norm(matches[0].a)===norm(matches[1].a)))return yes(matches[0].a,'BTC đã duyệt · '+r.name,matches[0].q);
 if(matches.length>1)return no('Có nhiều câu trả lời gần giống cần BTC đối chiếu.');
 if(kind==='requirements'&&/can chuan bi|tai lieu|yeu cau|ho so gom/.test(n)&&r.desc&&sentences.length)return yes(sentences.slice(0,5).join(' '),source);
 if(/bao nhieu trang|may trang|gioi han trang|so trang|toi da.*trang/.test(n)){
   const pageLine=sentences.find(x=>/\d+ trang/.test(norm(x)));return pageLine?yes(pageLine,source,pageLine):no();
 }
 if(/can nop gi|nop nhung gi|yeu cau (cua |nop |vong |ho so|proposal)|ho so gom|nop gi|can nhung gi|de bai|the le vong/.test(n)&&sentences.length)return yes(sentences.slice(0,6).join(' '),source);
 const hits=rank(q,docs).filter(x=>x.score>.29&&x.common.length>=Math.min(2,words(q).length)&&words(q).length>0);
 const fee=/\b(le phi|chi phi|mat phi|mien phi|dong phi|thu phi|ton phi|phi (dang k[yi]|du thi|tham gia)|phi bao nhieu)\b/.test(n);
 if(fee){
  // "lãng phí", "kinh phí" and incidental costs do not describe an entry fee.
  const fees=docs.filter(x=>{
   const s=norm(x.text);
   return !storageTopic.test(s)&&/\b(le phi|mien phi|thu phi|mat phi|dong phi|ton phi|phi (dang k[yi]|du thi|tham gia)|phi thi)\b/.test(s)&&
    !/\b(hoc phi|van chuyen|ban quyen|workshop|gui xe|an uong|di lai|khoa hoc|tai lieu|phan mem|luu tru|giao hang|su dung thu)\b/.test(s);
  });
  const rates=new Set(fees.map(({text})=>/mien phi|khong (thu|mat|ton|dong)/.test(norm(text))?'0':text.match(/\d[\d., ]*(?=\s*(?:đồng|đ|vnd|vnđ|k\b))/iu)?.[0].replace(/\D/g,'')).filter(Boolean));
  if(rates.size>1)return no('Có nhiều mức lệ phí cần đối chiếu.');
  const line=fees[0];return line?yes(line.text,line.src,line.text):no();
 }
 if(kind==='test'&&/doi tuong|ai duoc/.test(n)){const line=docs.find(x=>/doi tuong|danh cho/.test(norm(x.text)));if(line)return yes(line.text,line.src)}
 if(hits.length&&hits[0].common.length/words(q).length>=.6&&(hits[0].common.length>=2||hits[0].score>.65))return yes(hits[0].text,hits[0].src,hits[0].text);
 return no();
}

const requiredLabel=n=>!/\b(khong|chua) (bat buoc|can|phai)\b/.test(n)&&/\b(bat buoc|phai (co|nop|gui|dinh kem|cung cap))\b/.test(n);
const demoLink=n=>/\b(demo|prototype|figma|ban chay|ban mau tuong tac)\b/.test(n)&&
 (/\b(duong dan|link|lien ket|url)\b/.test(n)||/^(?:demo|prototype)(?: bat buoc)?$/.test(n));
function criteria(desc,type){
 const out=[],required=[],byLabel=new Map();
 const source=lines(desc).filter(safe);
 let rubricBlock=false;
 function push(label,weight,mandatory=false){
  const key=clean(norm(label).replace(/\b(bat buoc|phai co)\b/g,''));
  const existing=byLabel.get(key);
  if(existing)existing.mandatory||=mandatory;
  else if(label){
   const item={label,weight,mandatory};
   byLabel.set(key,item);out.push(item);
  }
 }
 for(const v of source){
  const n=norm(v);
  if(/^(?:\d{1,2} )?(?:tieu chi cham|rubric)(?: (?:proposal|bai nop|cv))?(?: \d{1,3} (?:diem|pts))?$/.test(n)){rubricBlock=true;continue;}
  const row=v.replace(/;\s*$/u,'');
  const m=row.match(/^(?:[-*•]\s*)?(.{2,110}?)\s*[:(–-]?\s*(\d{1,3})\s*(?:%|điểm|pts?)\s*\)?[.]?$/iu)||
   (rubricBlock&&row.match(/^(?:[-*•]\s*)?(.{2,110}?)\s*:\s*(\d{1,3})[.]?$/u));
  if(!m)rubricBlock=false;
  if(m)push(m[1].replace(/^tiêu chí\s*[:\-]?\s*/iu,''),Math.min(100,+m[2]),requiredLabel(n));
  else if(requiredLabel(n))required.push(v.replace(/^[-*•]\s*|[.;]$/gu,''));
 }
 if(!out.length){
  const n=source.map(norm).filter(s=>!requiredLabel(s)&&!s.includes('khong bat buoc')).join(' ');
  if(/du an|kinh nghiem|nghien cuu/.test(n))push('Kinh nghiệm dự án',35);
  if(/ca nhan|vai tro|phan viec|dong gop/.test(n))push('Đóng góp cá nhân',35);
  if(/bang chung|ket qua|so lieu|thanh tich/.test(n))push('Kết quả có số liệu',30);
  if(type!=='cv'&&/van de|insight|nhu cau/.test(n))push('Vấn đề người dùng',25);
  if(type!=='cv'&&/giai phap|san pham/.test(n))push('Giải pháp',25);
  if(type!=='cv'&&/kiem chung|thu nghiem|do luong/.test(n))push('Kế hoạch kiểm chứng',25);
  if(type!=='cv'&&/demo|duong dan|link/.test(n)&&!required.some(s=>demoLink(norm(s))))push('Đường dẫn demo',25,true);
 }
 // Check unweighted requirements even when the scored rubric already totals 100.
 for(const label of required){
  const weighted=demoLink(norm(label))&&out.find(x=>demoLink(norm(x.label)));
  if(weighted)weighted.mandatory=true;
  else push(label,0,true);
 }
 if(!out.length)for(const s of source.slice(0,6))if(s.length>4&&!norm(s).includes('khong bat buoc'))push(s.slice(0,110),1);
 return out;
}
// PDF text extraction inserts hard newlines at the page width. Join only
// a measurement and its unfinished predicate, never an arbitrary next row.
function measurements(text){
 const parts=String(text||'').split(/\r?\n/);
 for(let i=1;i<parts.length;i++){
  const prev=parts[i-1].trimEnd(),next=parts[i].trimStart();
  if(!prev||/[.!?:;]$/.test(prev)||!/\b(tong hop|thu duoc|xu ly|khao sat|giam|tang|dat|phan tich|thu thap)$/.test(norm(prev.slice(-40))))continue;
  if(!/^\d{1,6}(?:[,.]\d{1,2})?\s*(?:%|(?:lượt|luot|người|nguoi|phút|phut|giây|giay|giờ|gio|mẫu|mau|đơn|don|khách|khach|lần|lan|sản phẩm|san pham|phản hồi|phan hoi|users?|minutes?|seconds?)(?=\s|[.,;!?]|$))/iu.test(next))continue;
  if(!safe(next)||redact(next)!==clean(next))continue;
  parts[i-1]=prev+' '+next;
  parts[i]='';
 }
 return parts.join('\n');
}
// Identify a demo reference from its label or an unambiguous prototype path.
// Never open participant URLs. Access and interactivity still require organizer review.
function hasDemoLink(line){
 const links=[...line.matchAll(/https?:\/\/[^\s<>"']+/gi)];
 if(links.length!==1)return false;
 const match=links[0],caption=norm(line.replace(match[0],' '));
 if(/\b(tai lieu|tham khao|reference|nguon|repo|ma nguon|source code|anh|screenshot|slide|chua|khong co|vi du)\b/.test(caption))return false;
 let url;
 try{url=new URL(match[0].replace(/[.,;:!?)\]]+$/g,''))}catch{return false}
 if(!/\.[a-z]{2,}$/i.test(url.hostname)||url.username||url.password||
    /\.(?:pdf|docx?|pptx?|xlsx?|png|jpe?g|gif|webp|zip|txt|md)$/i.test(url.pathname))return false;
 if(/\b(demo|prototype|figma|ban chay|ban mau tuong tac)\b/.test(caption))return true;
 return /^(?:www\.)?figma\.com$/i.test(url.hostname)&&/^\/proto\/[^/]+/.test(url.pathname)||
  /(?:^|\/)(?:demo|prototype)\/?$/i.test(url.pathname);
}
function evaluate(rubric,text,ocr=false){
 const raw=lines(measurements(text)).filter(safe).filter(t=>!/@|^(?:email|điện thoại|sđt|ngày sinh|giới tính|tên trường|họ tên|địa chỉ|quốc tịch|tôn giáo|dân tộc|tình trạng hôn nhân|date of birth|gender|address|nationality)\s*:/i.test(t));
 const demoLines=raw.map((line,i)=>i&&/^https?:\/\//i.test(line)&&/:$/.test(raw[i-1])?raw[i-1]+' '+line:line);
 const results=rubric.map(c=>{
   const n=norm(c.label),project=/du an|kinh nghiem/.test(n),testPlan=/phuong phap kiem thu|ke hoach kiem thu|kiem chung|thu nghiem|do luong/.test(n);let re=null;
   if(project)re=/du an|tham gia .*nghien cuu|thuc tap|nghien cuu|project/;
   else if(/ca nhan|phan viec|vai tro|dong gop/.test(n))re=/\b(toi|minh|em|ca nhan|phu trach|dam nhiem) (da |truc tiep )?(viet|xay|thiet ke|tao|tong hop|phu trach|dung|phan tich|tham gia|lap|thuc hien|nghien cuu|dieu phoi|dam nhiem|chuan hoa|soan)/;
   else if(/ket qua|so lieu|thanh tich/.test(n))re=/(tong hop|thu duoc|xu ly|khao sat|giam|tang|dat|phan tich|thu thap).{0,40}\d+/;
   else if(/van de|nhu cau|insight/.test(n))re=/kho khan|nham|khong tim|van de|bat tien|gap kho|nhu cau/;
   else if(/\btra loi co nguon\b|\b(trich dan|dan nguon)\b/.test(n))re=/\b(cau tra loi|tra loi|trich dan|dan nguon|tim doan)\b.{0,90}\b(nhan nguon|kem nguon|kem trich dan|ma nguon|so muc|doan trich|nguon tham chieu)\b/;
   else if(/giai phap|san pham/.test(n))re=/giai phap|xay dung|tao ra|thiet ke|de xuat|phat trien/;
   else if(testPlan)re=/(thu voi|do (luong|so|ty le)|kiem thu|phong van|thu nghiem|kiem chung).{0,65}(nguoi|luot|sinh vien|phan hoi|doi|mau|ty le|thoi gian|khach hang|\d+ ca)|\b(?:chay|soan|kiem thu) \d+ ca\b/;
   const demo=demoLink(n),url=demo||/\b(duong dan|link|lien ket|url)\b/.test(n);
   const hit=(demo?demoLines:raw).find(x=>{
    if(/chua (co|lam|dat|thuc hien|tung)|khong (co|lam)|bo sung sau|du dinh se|se bo sung/.test(norm(x))||norm(x)===n)return false;
    if(project&&/^(?:du an|du an tieu bieu|kinh nghiem|kinh nghiem du an|projects|experience)$/.test(norm(x)))return false;
    if(demo)return hasDemoLink(x);
    if(url)return /https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(x);
    if(re)return re.test(norm(x));
    const keys=words(c.label).filter(w=>!['bat','buoc','tieu','chi'].includes(w));
    return keys.length&&keys.filter(k=>words(x).includes(k)).length>=Math.ceil(keys.length*.68)&&norm(x)!==n;
   });
   const found=Boolean(hit),planned=testPlan&&found&&/du kien|ke hoach|muc tieu|se |nguong/.test(norm(hit));
   return {...c,found,quote:hit?redact(hit):'',points:found?c.weight:0,note:found?(url?'Có link. BTC cần mở kiểm tra quyền và tương tác.':planned?'Tìm thấy kế hoạch kiểm thử, chưa phải kết quả thực nghiệm.':'Tìm thấy đoạn liên quan, cần kiểm tra chất lượng.'):ocr||!text.trim()?'Tài liệu chưa đọc đủ. Xem trực tiếp.':demo?'Chưa xác định được link demo. BTC cần kiểm tra bài gốc.':'Chưa thấy căn cứ trong phần đã đọc.'};
 });
 const max=results.reduce((v,x)=>v+x.weight,0);
 const score=ocr||!raw.length||!max?null:Math.round(100*results.reduce((v,x)=>v+x.points,0)/max);
 return {results,score,manual:score===null||results.some(x=>!x.found&&x.mandatory)};
}
export default {fold,norm,lines,words,safe,rank,classify,redact,extract,warnings,size,answer,activeFAQ,draftFAQ,criteria,demoLink,evaluate,dateList,personal,pending,storageTopic};
