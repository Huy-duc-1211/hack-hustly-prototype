// Entirely synthetic. Dates are generated in VN time so this suite can be rerun.
const cv='Kinh nghiệm dự án: 40 điểm\nĐóng góp cá nhân: 30 điểm\nKết quả có số liệu: 30 điểm';
const idea='Vấn đề người dùng: 25 điểm\nGiải pháp: 35 điểm\nKế hoạch kiểm chứng: 40 điểm';
const demo='Giải pháp: 40 điểm\nKết quả có số liệu: 35 điểm\nĐường dẫn demo bắt buộc: 25 điểm';
const round=(name,pages,brief,weights=idea,kind='proposal')=>({name,pages,kind,brief,weights});
export const profiles=[
 {
  title:'01 · Bệ phóng thực tập',organization:'Mạng lưới hướng nghiệp Mở',competition_type:'Nghiên cứu / Bài viết',
  category:'Kinh doanh & Kinh tế',audience:'Sinh viên đại học',location:'Trực tuyến',sizes:[1,1],teams:[1,1,1],
  description:'Tuyển tác giả cho chuyên san nghề nghiệp. Mỗi ứng viên chọn một dự án đã làm và giải thích phần việc của mình. Hồ sơ được ẩn thông tin liên hệ trước khi nhận xét.',
  questions:['Bạn muốn viết về ngành nào?','Nêu một việc bạn đã tự thực hiện.'],answers:['Thiết kế sản phẩm','Tự phỏng vấn người dùng thử.'],
  rounds:[round('Hồ sơ',2,'Gửi CV dạng PDF, làm rõ công việc cá nhân và kết quả đo được.',cv,'cv')],
  prize:'Gói cố vấn nghề nghiệp trong 6 tuần',bonus:'Một buổi sửa CV cá nhân',rule:'CV có thể viết bằng tiếng Việt hoặc tiếng Anh.',faq:'Bản ghi buổi hướng dẫn được gửi qua mục thông báo.'
 },
 {
  title:'02 · Thành phố không rác',organization:'Phòng thử nghiệm đô thị Xanh',competition_type:'Hackathon',
  category:'Công nghệ & Kỹ thuật',audience:'Sinh viên đại học',location:'Đà Nẵng',sizes:[2,3],teams:[2,3,2],
  description:'Xây dựng công cụ tìm điểm thu gom pin. Các đội khảo sát khu dân cư, thử nghiệm mô hình trên bản đồ và trình bày trước hội đồng địa phương.',
  questions:['Nhóm chọn địa bàn nào?','Nhóm sẽ đo hiệu quả ra sao?'],answers:['Khu dân cư ven sông','Đếm số lượt tìm điểm thu gom thành công.'],
  rounds:[round('Đề xuất',5,'Mô tả nhu cầu, luồng sử dụng và cách đo tác động.'),round('Sản phẩm',8,'Đính kèm link bản chạy thực tế. Không nhận ảnh tĩnh thay demo.',demo)],
  prize:'10 triệu đồng và kinh phí thử nghiệm',bonus:'3 triệu đồng',rule:'BTC cung cấp bộ dữ liệu bản đồ mẫu ở ngày khai mạc.',faq:'Bản ghi buổi hướng dẫn được đăng trên trang cuộc thi.'
 },
 {
  title:'03 · Cửa hàng số',organization:'Vườn ươm thương mại Ánh Dương',competition_type:'Pitch / Khởi nghiệp',
  category:'Kinh doanh & Kinh tế',audience:'Người đi làm',location:'Hồ Chí Minh',sizes:[3,4],teams:[3,4,3],
  description:'Giúp cửa hàng nhỏ giảm thời gian kiểm kho. Qua ba vòng, nhóm trình bày năng lực, phương án thử nghiệm và bằng chứng về hiệu quả kinh doanh.',
  questions:['Bạn đang phục vụ nhóm khách hàng nào?','Mô hình doanh thu dự kiến?'],answers:['Cửa hàng bán lẻ nhỏ','Thu phí theo số chi nhánh.'],
  rounds:[round('Năng lực',3,'Gộp CV thành viên vào một tệp PDF duy nhất.',cv,'cv'),round('Phương án',6,'Nêu chi phí, giả thuyết và kế hoạch đo lường.'),round('Gọi vốn',10,'Đưa đường dẫn demo và báo cáo kết quả thử nghiệm.',demo)],
  prize:'Suất ươm tạo 3 tháng',bonus:'2 buổi cố vấn tài chính',rule:'Chi phí thử nghiệm do đội tự chi trả.',fee:'Lệ phí đăng ký 120.000 đồng mỗi đội.',faq:'Không phát hành bản ghi buổi hướng dẫn cho cuộc thi này.'
 },
 {
  title:'04 · Tiếng nói học đường',organization:'Câu lạc bộ Nghị trường trẻ',competition_type:'Tranh biện / MUN',
  category:'Chính sách, Pháp luật & Xã hội',audience:'Học sinh THPT',location:'Hà Nội',sizes:[2,2],teams:[2,2,2],
  description:'Mỗi cặp đề xuất giải pháp giảm lãng phí sách giáo khoa, thu thập phản biện và đưa minh chứng vào bài viết. Tác phẩm phải ghi rõ nguồn.',
  questions:['Bạn đại diện cho quan điểm nào?','Hai bạn sẽ phân vai thế nào?'],answers:['Ủng hộ thư viện dùng chung','Một người khảo sát và một người tổng hợp.'],
  rounds:[round('Luận cứ',4,'Nêu một vấn đề thực tế và cách kiểm chứng giải pháp tại trường.','Vấn đề người dùng: 40 điểm\nGiải pháp: 30 điểm\nKết quả có số liệu: 30 điểm')],
  prize:'Bộ sách trị giá 4 triệu đồng',bonus:'Một khóa luyện nói',rule:'Bài viết phải có danh mục tài liệu tham khảo.',faq:'Bản ghi buổi hướng dẫn chỉ dành cho giáo viên phụ trách.'
 },
 {
  title:'05 · Thiết kế dễ tiếp cận',organization:'Xưởng trải nghiệm Cầu Vồng',competition_type:'Thi giải tình huống',
  category:'Công nghệ & Kỹ thuật',audience:'Sinh viên đại học',location:'Huế',sizes:[1,3],teams:[1,2,3],
  description:'Thiết kế lại biểu mẫu đăng ký học phần cho sinh viên dùng trình đọc màn hình. Thí sinh thử nghiệm nguyên mẫu và công bố các điểm còn vướng.',
  questions:['Bạn muốn cải thiện thao tác nào?','Ai sẽ thử giải pháp?'],answers:['Tìm lớp còn chỗ','Sinh viên sử dụng bàn phím.'],
  rounds:[round('Nghiên cứu',3,'Gửi bản tổng hợp phỏng vấn và đề xuất giải pháp.'),round('Nguyên mẫu',7,'Chấp nhận link Figma có tương tác. Ảnh tĩnh không thay thế demo.',demo)],
  prize:'8 triệu đồng và một khóa thiết kế',bonus:'2 triệu đồng',rule:'Cho phép sử dụng bộ biểu tượng nguồn mở.',faq:'Bản ghi buổi hướng dẫn có phụ đề tiếng Việt.'
 }
];
export const day=86400000;
export function date(ms){
 const iso=new Date(ms+7*3600000).toISOString();
 return iso.slice(11,16)+' ngày '+iso.slice(0,10).split('-').reverse().join('/');
}
export function fixture(index,start){
 const f=profiles[index],close=start+(24+index)*3600000;
 const rounds=f.rounds.map((r,i)=>({
  name:r.name,description:r.brief+'\nBài nộp tối đa '+r.pages+' trang.\n'+r.weights,
  starts_at:close+day*i,ends_at:close+day*(i+1),submission_kind:'link'
 }));
 const {title,organization,competition_type,category,audience,location,description,questions}=f;
 const configuration={title,organization,competition_type,category,audience,location,description,questions,
  organizer_type:index===2?'Doanh nghiệp / Tổ chức / NGO':'Tổ chức sinh viên',
  teamMin:f.sizes[0],teamMax:f.sizes[1],registrationOpen:start-day,registrationClose:close,
  submissionClose:rounds.at(-1).ends_at,roundWorkflow:rounds.length>1,rounds,
  contacts:[{name:'Bàn hỗ trợ '+(index+1),role:'Điều phối viên',url:'https://example.test/support/'+(index+1)}],
  prizes:[{title:'Giải nhất',description:f.prize},{title:'Giải khuyến khích',description:f.bonus}]
 };
 const source=['Tên cuộc thi: '+title,'Đơn vị tổ chức: '+organization,'Địa điểm: '+location,'Đối tượng: '+audience,
  'Mô tả: '+description,'Mỗi đội có '+(f.sizes[0]===f.sizes[1]?f.sizes[0]:f.sizes.join('–'))+' thành viên.',
  'Đăng ký từ '+date(configuration.registrationOpen)+' đến '+date(close)+'.',
  f.fee||'Miễn phí tham gia.',f.rule,
  ...rounds.map(r=>'Vòng '+r.name+': từ '+date(r.starts_at)+' đến '+date(r.ends_at)+'.\n'+r.description)
 ].join('\n');
 return {...f,configuration,source};
}
