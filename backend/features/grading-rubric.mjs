import engine from './ai-engine.mjs';
import {review} from './ai-model.mjs';

// Also embedded in v47. Read only an explicitly labelled, matching block.
// Unweighted CV requirements get a visibly separate, editable draft.
export function rubricDraft(name,source='',pages=[]){
 const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/\s+/g,' ').trim();
 const title=fold(name);
 const cv=/\b(cv|resume)\b/.test(title),proposal=/\bproposal\b/.test(title);
 if(cv===proposal)return null;
 const kind=cv?'cv':'proposal';
 const notes={
  'van de va nguoi dung':'Nêu người dùng, nhu cầu và tình huống cụ thể.',
  'thiet ke ai tra loi co nguon':'Cách dẫn nguồn, kiểm tra căn cứ và chuyển người phụ trách.',
  'phuong phap kiem thu':'Ca kiểm thử, tiêu chí đánh giá và giới hạn của thử nghiệm.',
  'tinh kha thi':'Nguồn lực, phạm vi, tiến độ hoặc prototype.',
  'trinh bay va minh bach du lieu':'Trình bày rõ và ghi nguồn, dữ liệu giả lập hoặc giới hạn.'
 };
 const rows=[];
 let active=false;
 for(const line of source.split(/\r?\n|;\s*|(?<=\d)\.\s+/)){
  const n=fold(line);
  const header=n.match(/^(?:\d+[.)]?\s*)?(?:tieu chi cham(?: diem)?|rubric|thang diem)\s*(?:vong\s*)?(cv|proposal)\b/);
  if(header){active=header[1]===kind;continue}
  if(!active)continue;
  const m=line.trim().match(/^(?:[-*•]\s*|\d+[.)]\s*)?(.{2,110}?)\s*[:–-]\s*(\d{1,3})\s*(?:điểm|pts?|%)?\.?$/iu);
  if(!m){if(n)active=false;continue}
  const label=m[1].trim(),key=fold(label);
  const page=pages.findIndex(p=>fold(p).includes(fold(line)));
  rows.push({label,weight:Number(m[2]),description:notes[key]||'Đối chiếu nội dung và dẫn chứng trong bài nộp.',page:page<0?null:page+1});
 }
 if(rows.length)return {kind,rows,proposed:false,confirmed:false};
 const sample=cv?[
  ['Dự án liên quan',40,'Dự án về AI, dữ liệu hoặc thiết kế sản phẩm.'],
  ['Phần việc cá nhân',35,'Vai trò cụ thể và công việc do ứng viên thực hiện.'],
  ['Đầu ra và minh chứng',25,'Sản phẩm, phát hiện hoặc tài liệu minh họa. Không yêu cầu giải thưởng.']
 ]:[];
 return {kind,proposed:true,confirmed:false,rows:sample.map(([label,weight,description])=>({label,weight,description,page:null}))};
}

export function validateRubric(input,kind){
 const rows=input?.rows;
 if(!kind||input.kind!==kind||!Array.isArray(rows)||!rows.length||rows.length>15||
  rows.some(r=>typeof r?.label!=='string'||!r.label.trim()||r.label.length>120||
   typeof r.description!=='string'||!r.description.trim()||r.description.length>400||
   !Number.isInteger(r.weight)||r.weight<1||r.weight>100||
   /ngay sinh|gioi tinh|ton giao|dan toc|quoc tich|ngoai hinh|tinh trang hon nhan/.test(engine.norm(r.label+' '+r.description)))||
  new Set(rows.map(r=>engine.norm(r.label))).size!==rows.length||
  rows.reduce((n,r)=>n+r.weight,0)!==100)throw [422,'Mỗi tiêu chí cần tên riêng, mô tả và điểm nguyên dương. Tổng phải bằng 100.'];
 return {kind,proposed:!!input.proposed,rows:rows.map(r=>({label:r.label.trim(),description:r.description.trim(),weight:r.weight,
  page:Number.isInteger(r.page)&&r.page>0&&r.page<=80?r.page:null}))};
}

// Rule matches indicate coverage, not the truth of claims or measured quality.
export async function assess(model,rubric,pages){
 // Join continuations, never headers/footers or separate pages.
 const lines=pages.flatMap((p,i)=>engine.lines(p.replace(/[ \t]*\n[ \t]*(?=[\p{Ll}])/gu,' ')).map(text=>({text,page:i+1,n:engine.norm(text)})))
  .filter(x=>x.text!==x.text.toUpperCase()&&!/^\d+\s*\/\s*\d+/.test(x.text))
  .filter(x=>x.text.length>=16&&engine.safe(x.text)&&!engine.personal(x.text)&&!/@|giới tính|ngày sinh|tôn giáo|dân tộc/i.test(x.text));
 if(!lines.length)return null;
 const text=lines.map(x=>x.text).join('\n');
 const base=await review(model,rubric.rows,text,false);
 let usedModel=false;
 const results=rubric.rows.map((r,i)=>{
  const k=engine.norm(r.label),test=/kiem thu|kiem chung|thu nghiem/.test(k);
  const patterns=/du an|kinh nghiem/.test(k)?[/du an|prototype|nghien cuu/,/thiet ke|du lieu|kiem thu|phan mem|\bai\b/]:
   /ca nhan|phan viec|vai tro/.test(k)?[/phu trach|dam nhiem|toi da|ca nhan/,/chuan hoa|xay dung|thiet ke|trien khai|kiem thu/]:
   /dau ra|minh chung/.test(k)?[/phat hien|prototype|lap bang|soan|bao cao/,/\d+ (ca|man)|kiem tra|kiem thu|figma/]:
   /van de|nguoi dung/.test(k)?[/sinh vien|nguoi dung|hoc vien/,/kho |nham|mat thoi gian|khong tim|van de|nhu cau|tra cuu/]:
   /tra loi co nguon|thiet ke ai/.test(k)?[/nguon|trich dan|dieu khoan|doan trich/,/tra loi|trich dan|muc |chuyen|kiem tra/]:
   test?[/kiem thu|thu nghiem|\d+ ca|kiem chung/,/\d+ ca|ky vong|tieu chi|ti le|ty le/]:
   /kha thi/.test(k)?[/\d+ (ngay|tuan)|nhan su|nguon luc|trien khai/,/nhom|phan cong|xay dung|prototype|doi truong/]:
   /minh bach|trinh bay/.test(k)?[/gia lap|du lieu mau|du lieu that|an danh/,/du lieu|tai lieu|thong tin/]:[];
  const match=base.results[i];
  const hits=lines.map(x=>{
   const count=patterns[0]&&!patterns[0].test(x.n)?0:patterns.filter(p=>p.test(x.n)).length;
   const exact=match.quote&&x.text.includes(match.quote);
   const plan=test&&/\b(du kien|ke hoach|muc tieu|se thu|chua chay)\b/.test(x.n);
   const specific=/tra loi co nguon|thiet ke ai/.test(k)?/kiem tra ma nguon|kiem tra.{1,22}trich dan|chuyen can bo|doan trich/.test(x.n):
    /minh bach/.test(k)?/deu la gia lap|khong dung du lieu that/.test(x.n):
    /dau ra|minh chung/.test(k)?/\d+ (man|ca)|phat hien/.test(x.n):
    /kha thi/.test(k)?/xay dung|trien khai/.test(x.n):false;
   return {...x,count,plan,rank:count*2+(exact&&!patterns.length?1:0)+(count&&specific?1:0)+(plan&&count&&/\d+ ca/.test(x.n)?4:0)};
  }).filter(x=>x.rank>0&&x.n!==k&&!/khong co (du an|kinh nghiem)|se bo sung|chua co (ke hoach|du an)/.test(x.n)).sort((a,b)=>b.rank-a.rank);
  const best=hits[0]||lines.find(x=>x.text===match.suggestion);
  if(!best)return {...r,points:null,quote:'',sourcePage:null,note:'Chưa thấy căn cứ trong phần chữ. BTC cần xem PDF.'};
  if(!hits.length)usedModel=true;
  const plan=best.plan;
  const quote=engine.redact(best.text).slice(0,480);
  const corroborated=best.count>=2&&hits.some(x=>x.n!==best.n&&x.count>=2);
  const points=hits.length?Math.round(r.weight*(corroborated?0.9:best.count>=2?0.8:0.5)):null;
  const note=plan?'Kế hoạch kiểm thử dự kiến, chưa phải kết quả thực nghiệm.':
   points==null?'Mô hình gợi ý đoạn liên quan. BTC kiểm tra.':best.count<2?'Chỉ có căn cứ một phần. BTC đối chiếu thêm.':
   /du an/.test(k)?'Có dự án và nội dung chuyên môn. Xem mức độ liên quan.':
   /ca nhan|phan viec/.test(k)?'Nêu công việc cá nhân. Cần phân biệt với kết quả nhóm.':
   /dau ra/.test(k)?'Có mô tả đầu ra. Chưa xác minh độc lập.':
   /van de/.test(k)?'Có đối tượng và tình huống sử dụng. Cần kiểm chứng nhu cầu.':
   /thiet ke ai/.test(k)?'Nêu cách kiểm tra nguồn. Cần thử trường hợp nguồn xung đột.':
   /kha thi/.test(k)?'Có kế hoạch triển khai. BTC xem tính thực tế của nguồn lực.':
   /minh bach/.test(k)?'Nêu dữ liệu giả lập. Kiểm tra phạm vi áp dụng.':'Tìm thấy căn cứ, cần BTC xác minh.';
  return {...r,points,quote,sourcePage:best.page,note};
 });
 const complete=results.every(x=>x.points!==null);
 return {results,score:complete?results.reduce((n,x)=>n+x.points,0):null,usedModel,pages:pages.length};
}
