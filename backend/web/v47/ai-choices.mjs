// Embedded by the v47 adapter. Canonical values always come from the creator,
// including the options that only exist under the selected parent category.
export function fillCreatorChoices(d,choices,options){
 if(!choices)return;
 // The snapshot only translates some of these names in reverse. Accept
 // either displayed label, independent of the currently selected UI locale.
 const vi={
  'Technology & Engineering':'Công nghệ & Kỹ thuật',
  'AI & Machine Learning':'AI & Học máy',
  'Software Development':'Phát triển phần mềm',
  'Data Science':'Khoa học dữ liệu',
  'Cybersecurity':'An ninh mạng',
  'Robotics & Hardware':'Robot và phần cứng',
  'Blockchain & Web3':'Blockchain và Web3',
  'Cloud & DevOps':'Điện toán đám mây và DevOps',
  'IoT & Embedded Systems':'IoT và hệ thống nhúng',
  'Business & Economics':'Kinh doanh & Kinh tế',
  'Marketing':'Tiếp thị',
  'Finance':'Tài chính',
  'Entrepreneurship':'Khởi nghiệp',
  'Business Strategy':'Chiến lược kinh doanh',
  'Other':'Khác',
  'Science & Research':'Khoa học & Nghiên cứu',
  'Research':'Nghiên cứu',
  'Natural Science':'Khoa học tự nhiên',
  'Policy, Law & Society':'Chính sách, Pháp luật & Xã hội',
  'Public Policy':'Chính sách công',
  'Debate':'Tranh biện',
  'Healthcare & Biotech':'Y tế & Công nghệ sinh học',
  'Public Health':'Y tế công cộng',
  'Medicine':'Y học',
  'Creativity & Media':'Sáng tạo & Truyền thông',
  'Visual Arts':'Nghệ thuật thị giác',
  'Design':'Thiết kế',
  'Sustainability & Environment':'Phát triển bền vững & Môi trường',
  'Climate & Energy':'Khí hậu & Năng lượng',
  'Sustainability':'Phát triển bền vững',
  'Entrepreneurship & Innovation':'Khởi nghiệp & Đổi mới sáng tạo',
  'Education & Leadership':'Giáo dục & Lãnh đạo',
  'Education':'Giáo dục',
  'Languages':'Ngôn ngữ',
  'Case Competition':'Thi giải tình huống',
  'Pitch / Startup':'Pitch / Khởi nghiệp',
  'Debate / MUN':'Tranh biện / MUN',
  'Research / Paper':'Nghiên cứu / Bài viết',
  'High School Student':'Học sinh THPT',
  'University Student':'Sinh viên đại học',
  'Professional':'Người đi làm',
  'Student Organization / University':'Tổ chức sinh viên / Đại học',
  'Company / Corporate / NGO':'Doanh nghiệp / Tổ chức / NGO'
 };
 const key=text=>text.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ').replace(/\s*([&/,])\s*/g,'$1');
 function match(values,allowed,multiple=false){
  if(!values?.length)return [];
  const tokens=multiple?values.flatMap(s=>s.split(/[,;|]/)):values;
  const picked=new Set();
  for(const value of tokens){
   const wanted=key(value);
   const hits=allowed.filter(x=>x&&(key(x)===wanted||(vi[x]&&key(vi[x])===wanted)));
   if(hits.length!==1)return [];
   picked.add(hits[0]);
  }
  if(!multiple&&picked.size!==1)return [];
  return allowed.filter(x=>picked.has(x));
 }
 const category=match(choices.category,options.category)[0];
 if(!d.createCategory&&category)d.createCategory=category;
 if(d.createCategory&&(!choices.category||category===d.createCategory)&&
    !d.createSubcategory&&!d.createSubcategories?.length){
  const sub=match(choices.subcategory,options.subcategories(d.createCategory),true);
  if(sub.length){
   d.createSubcategories=sub;
   d.createSubcategory=sub[0];
  }
 }
 if(!d.createType)d.createType=match(choices.type,options.type)[0]||'';
 if(!d.createHost)d.createHost=match(choices.host,options.host)[0]||'';
 if(!d.audience?.length)d.audience=match(choices.audience,options.audience,true);
}
