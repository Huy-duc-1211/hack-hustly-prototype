(() => {
  const KEY='hustlyspace-ui-language';
  let current='en';
  try { if(localStorage.getItem(KEY)==='vi') current='vi'; } catch {}
  const entries=`
Details|Chi tiết
(optional)|(không bắt buộc)
Address: Hanoi, Vietnam|Địa chỉ: Hà Nội, Việt Nam
Project photo|Ảnh dự án
Apply now|Ứng tuyển ngay
Applied|Đã ứng tuyển
Follow|Theo dõi
Following|Đang theo dõi
Copy project link|Sao chép liên kết dự án
Report|Báo cáo
Timeline|Dòng thời gian
Project details|Chi tiết dự án
Project started|Dự án bắt đầu
Running for|Đã chạy được
Last active|Hoạt động gần nhất
No milestones yet. The lead hasn’t started the timeline.|Chưa có cột mốc nào. Trưởng dự án chưa bắt đầu dòng thời gian.
Search members…|Tìm thành viên…
Search members by name…|Tìm thành viên theo tên…
No members match your search.|Không tìm thấy thành viên phù hợp.
1-2 weeks|1-2 tuần
1-3 months|1-3 tháng
3-6 months|3-6 tháng
6+ months|6+ tháng
Custom dates|Tuỳ chỉnh ngày
Most active|Hoạt động nhiều nhất
Closest deadline|Hạn gần nhất
Most people joining|Nhiều người tham gia nhất
No projects found.|Không tìm thấy dự án.
Roles filled|Đã đủ vai trò
Applying takes less than a minute.|Ứng tuyển chỉ mất chưa đến một phút.
Roles needed|Vai trò cần tuyển
Add a comment…|Thêm bình luận…
No comments yet. Be the first to say something.|Chưa có bình luận. Hãy là người đầu tiên lên tiếng.
Create a project|Tạo dự án
Discard this project?|Huỷ dự án này?
Everything you have filled in will be lost. Nothing is saved until you create the project.|Thông tin bạn đã điền sẽ bị mất. Dự án chỉ được lưu khi bạn tạo.
Discard|Huỷ
Title|Tiêu đề
Description|Mô tả
What are you building? Who is it for?|Bạn đang xây dựng gì? Dành cho ai?
e.g. StudyBuddy App|Ví dụ: Ứng dụng StudyBuddy
Project type|Loại dự án
Duration|Thời lượng
Privacy|Quyền riêng tư
Recruitment|Tuyển thành viên
Public|Công khai
Private|Riêng tư
Open now|Mở ngay
Not yet|Chưa mở
Cover image (1:1)|Ảnh bìa (1:1)
Gallery photos|Ảnh thư viện
Related links|Liên kết liên quan
Link title|Tiêu đề liên kết
Link URL|URL liên kết
Add link|Thêm liên kết
Next: Recruiting|Tiếp theo: Tuyển thành viên
Not looking for teammates? Skip this. Adding roles helps people know how they can join.|Nếu không tuyển thành viên, bạn có thể bỏ qua. Thêm vai trò giúp mọi người biết cách tham gia.
Role name|Tên vai trò
Open seats|Số vị trí còn trống
Remove role|Xoá vai trò
Skills needed for this role|Kỹ năng cần cho vai trò này
Type a skill and press Enter|Nhập kỹ năng rồi nhấn Enter
+ Add role|+ Thêm vai trò
Custom questions|Câu hỏi tuỳ chỉnh
Custom question|Câu hỏi tuỳ chỉnh
(optional, max 10)|(không bắt buộc, tối đa 10)
+ Add question|+ Thêm câu hỏi
Team size target|Quy mô đội dự kiến
Set automatically from your roles:|Tự tính theo các vai trò:
= every open seat plus you as the lead.|= tổng số vị trí còn trống cộng thêm bạn là trưởng nhóm.
Role you’re applying for|Vai trò bạn ứng tuyển
Choose a role|Chọn vai trò
Relevant skills|Kỹ năng liên quan
Why do you want to join?|Vì sao bạn muốn tham gia?
A sentence or two is fine|Một hoặc hai câu là đủ
Submit your profile|Gửi hồ sơ của bạn
Report project|Báo cáo dự án
Reason|Lý do
Submit report|Gửi báo cáo
Application submitted|Đã gửi đơn ứng tuyển
Your Projects|Dự án của bạn
Projects You're Applying To|Dự án bạn đang ứng tuyển
You haven't joined any projects yet.|Bạn chưa tham gia dự án nào.
You haven't applied to any projects yet.|Bạn chưa ứng tuyển dự án nào.
Activity type|Loại hoạt động
Edit, pin, or delete competition announcements.|Sửa, ghim hoặc xoá các thông báo của cuộc thi.
Post new announcement|Đăng thông báo mới
No sent announcements.|Chưa có thông báo nào được gửi.
Edit announcement|Sửa thông báo
Delete announcement?|Xoá thông báo?
Announcement deleted.|Đã xoá thông báo.
Announcement updated.|Đã cập nhật thông báo.
Updating this announcement does not send it again.|Cập nhật nội dung không gửi lại thông báo.
Sent|Đã gửi
Pin|Ghim
Unpin|Bỏ ghim
Save changes|Lưu thay đổi
Quick guide|Hướng dẫn nhanh
Dismiss guide|Ẩn hướng dẫn
No final-round teams yet.|Chưa có đội vào vòng cuối.
Registration status|Trạng thái đăng ký
Helper text (optional)|Văn bản gợi ý (tuỳ chọn)
Instant notification to organizers|Thông báo ngay cho ban tổ chức.
Per-person questions are answered by each teammate from their own account.|Câu hỏi mỗi người do từng thành viên tự trả lời bằng tài khoản của họ.
Default — cannot be deleted|Mặc định — không thể xoá
Up to 5 images. The first is the main image.|Tối đa 5 ảnh. Ảnh đầu tiên là ảnh chính.
Minimum team size|Quy mô đội tối thiểu
Maximum team size|Quy mô đội tối đa
Drag to reorder round|Kéo để sắp xếp vòng thi
Move round up|Chuyển vòng lên
Move round down|Chuyển vòng xuống
Booklet URL (optional)|URL booklet (tuỳ chọn)
Role (optional)|Vai trò (tuỳ chọn)
A name and a social link are required for each organizer.|Mỗi thành viên ban tổ chức cần có tên và link mạng xã hội.
Choose a PNG, JPG, WEBP or GIF image under 750 KB.|Chọn ảnh PNG, JPG, WEBP hoặc GIF dưới 750 KB.
Rounds with activity cannot be removed or reordered.|Không thể xoá hoặc đổi thứ tự vòng thi đã có hoạt động.
Complete the required fields.|Hãy điền đủ các ô bắt buộc.
Competition management|Quản lý cuộc thi
Expand menu|Mở rộng menu
Collapse menu|Thu gọn menu
Team matching On|Ghép đội · On
Refresh|Tải lại
View details →|Xem chi tiết →
Still competing|Còn thi
Stopped|Đã dừng
Stopped here|Dừng ở vòng này
In competition|Đang thi
Search teams or participants...|Tìm đội hoặc thí sinh...
Teams · participants|Đội · thí sinh
No matching teams.|Không có đội phù hợp.
open days|ngày mở đơn
in filled teams|ở đội đủ người
In filled teams|Thí sinh ở đội đã đủ
In unfilled teams|Thí sinh ở đội chưa đủ
One-person teams|Đội mới có 1 người
Average time to form a team|Thời gian ghép đội trung bình
Team status|Tình trạng đội
full|đủ người
Filled|Đủ người
Not filled|Chưa đủ
Demographics|Nhân khẩu học
Save demo invitation|Lưu lời mời thử
Invitations stay in this browser. No email is sent and no access is granted.|Lời mời chỉ lưu trong trình duyệt. Không gửi email và không cấp quyền.
This email is already on the list.|Email này đã có trong danh sách.
Demo invitation saved. Nothing was sent.|Đã lưu lời mời thử. Chưa gửi gì đi.
Owner|Chủ sở hữu
participants not registered|thí sinh chưa đăng ký
teams advanced|đội đi tiếp
teams advancing|đội đi tiếp
Competition rounds|Các vòng thi
No participants or teams match your filters.|Không có thí sinh hay đội thi phù hợp với bộ lọc.
One row per person, filter by round, status, tribe|Danh sách cá nhân, lọc theo vòng, trạng thái, tribe
One row per team, with its members|Mỗi đội một dòng, gồm các thành viên
Submissions per round, optionally with files|Danh sách bài nộp theo vòng, có thể kèm file
Round results|Kết quả vòng
Teams advanced, stopped and awards|Đội đi tiếp, dừng lại và giải thưởng
Registration answers|Câu trả lời đăng ký
Every form answer, one column per question|Toàn bộ câu trả lời form, mỗi câu hỏi một cột
Email list|Danh sách email
Email outside hustly or import into other tools|Gửi mail ngoài hustly hoặc import vào công cụ khác
Pick a data type, filter it, then download.|Chọn loại dữ liệu, lọc rồi tải xuống.
Team's current round|Đội đang ở vòng
Included info|Thông tin kèm theo
Name & email|Họ tên & email
Phone number|Số điện thoại
School & major|Trường & ngành
Year of study|Năm học
Team & role|Đội & vai trò
Social links|Link mạng xã hội
Application answers|Câu trả lời ứng tuyển
Organizer notes|Ghi chú của BTC
Format|Định dạng
No data for this field|Chưa có dữ liệu cho trường này
No participants match these filters|Không có thí sinh nào khớp bộ lọc
No email addresses in this demo.|Bản demo không có địa chỉ email.
Download|Tải xuống
Your Activity|Hoạt động của bạn
No matching activities.|Không có hoạt động phù hợp.
First Prize|Giải Nhất
Second Prize|Giải Nhì
Third Prize|Giải Ba
Outstanding individual|Cá nhân xuất sắc
Team awards|Giải đội
Individual awards|Giải cá nhân
Award name|Tên giải
Not selected|Chưa chọn
+ Pick team|+ Chọn đội
+ Pick participant|+ Chọn người
+ Add award|+ Thêm giải
+ Add individual award|+ Thêm giải cá nhân
No matching teams|Không có đội phù hợp
No matching participants|Không có thí sinh phù hợp
Assign awards to teams in the list below.|Chọn giải cho từng đội trong danh sách bên dưới
Awards without recipients are not displayed.|Giải chưa có người nhận sẽ không hiển thị
The entire team receives the award.|Cả đội cùng nhận giải.
Recognize a participant without changing the team ranking.|Vinh danh thành viên nổi bật, không ảnh hưởng thứ hạng đội.
Search teams by name...|Tìm theo tên đội...
Advance|Đi tiếp
How do teams advance?|Thí sinh đi tiếp thế nào?
Everyone advances|Tất cả đi tiếp
Organizer picks|BTC chọn
Cancel selection|Huỷ chọn
Selection mode|Cách chọn
Assign award|Trao giải
By team|Theo đội
By individual|Theo cá nhân
This demo advances the whole team together.|Bản thử chuyển tiếp cả đội cùng nhau.
Contact us|Liên hệ
The platform built to connect, build, and grow is now at your fingertips.|Nền tảng giúp bạn kết nối, xây dựng và phát triển giờ đã nằm trong tầm tay.
Home|Trang chủ
Projects|Dự án
Your Activities|Hoạt động
Post a competition|Đăng cuộc thi
Create Project|Tạo dự án
Create project|Tạo dự án
Explore competitions|Khám phá cuộc thi
Competitions|Cuộc thi
Search|Tìm kiếm
Search by hackathon title or keyword|Tìm theo tên cuộc thi hoặc từ khoá
Search projects…|Tìm dự án…
Filters|Bộ lọc
Status|Trạng thái
Competition Type|Loại cuộc thi
Categories|Danh mục
Host Type|Loại đơn vị tổ chức
Open To|Đối tượng tham gia
Open to|Đối tượng tham gia
Upcoming|Sắp diễn ra
Open|Đang mở
Ongoing|Đang diễn ra
Completed|Đã kết thúc
Draft|Bản nháp
Drafts|Bản nháp
Your drafts|Bản nháp của bạn
Unfinished competitions save here automatically. Posting one removes it from drafts.|Cuộc thi chưa hoàn tất sẽ tự lưu tại đây. Sau khi đăng, cuộc thi sẽ được xóa khỏi bản nháp.
This action cannot be undone.|Không thể hoàn tác thao tác này.
Delete draft?|Xóa bản nháp?
Delete draft|Xóa bản nháp
Untitled draft|Bản nháp chưa có tên
＋ New draft|＋ Bản nháp mới
No drafts yet.|Chưa có bản nháp.
All|Tất cả
High School Student|Học sinh THPT
University Student|Sinh viên đại học
Professional|Người đi làm
Technology & Engineering|Công nghệ & Kỹ thuật
Business & Economics|Kinh doanh & Kinh tế
Science & Research|Khoa học & Nghiên cứu
Case Competition|Thi giải tình huống
Research / Paper|Nghiên cứu / Bài viết
Student Organization|Tổ chức sinh viên
Company / Corporate / NGO|Doanh nghiệp / Tổ chức / NGO
Can’t find your competition?|Không thấy cuộc thi bạn quan tâm?
Suggest a competition|Gửi link cho chúng tôi — sẽ thêm trong 24h
Paste a link or competition name|Dán link hoặc tên cuộc thi
Submit|Gửi
Trending Now|Đang thịnh hành
Upcoming Deadlines|Hạn nộp sắp tới
Your profile strength|Độ hoàn thiện hồ sơ
Quick Links|Liên kết nhanh
Everything you’re involved in, competitions and projects, in one place.|Mọi thứ bạn đang tham gia — cuộc thi và dự án, trong một trang.
Competitions You’ve Joined|Cuộc thi bạn đã tham gia
Competitions You’ve Hosted|Cuộc thi bạn đã tổ chức
You haven’t joined any competitions yet.|Bạn chưa tham gia cuộc thi nào.
You haven’t hosted any competitions yet.|Bạn chưa tổ chức cuộc thi nào.
View competition|Xem cuộc thi
Continue application|Tiếp tục đăng ký
Dashboard|Trang quản trị
Overview|Tổng quan
Rounds|Vòng thi
Prizes|Giải thưởng
Organizers|Ban tổ chức
Updates|Cập nhật
Registration|Đăng ký
Register|Đăng ký
Register closed|Đã đóng đăng ký
Find teams|Tìm đồng đội
Find teammates|Tìm đồng đội
Your team|Đội của bạn
Your Team|Đội của bạn
Team Members|Thành viên
Rounds & submissions|Vòng thi & nộp bài
Rounds & submit|Vòng thi & nộp bài
Results|Kết quả
Discussion|Thảo luận
About event|Giới thiệu sự kiện
About the competition|Giới thiệu cuộc thi
Applications close in|Thời gian còn lại để đăng ký
Applications closed|Đã đóng đăng ký
Team size|Quy mô đội
Location|Địa điểm
Type|Loại
Copy link|Sao chép liên kết
View results|Xem kết quả
View submission|Xem bài nộp
Application submitted|Đã gửi đơn đăng ký
Team name|Tên đội
Cover|Ảnh bìa
Team slogan|Slogan đội
Team cover picture|Ảnh bìa đội
Your answer|Câu trả lời của bạn
Add teammate|Thêm đồng đội
Competing|Đang thi
Out|Đã dừng
Passed round|Đã qua vòng
Stopped at this round|Dừng tại vòng này
Team · participants|Đội · thí sinh
Result|Kết quả
now in Round|hiện ở Vòng
with|với
Competition feedback|Góp ý cuộc thi
Send a short form so participants can rate the competition. Only organizers see the results.|Gửi biểu mẫu ngắn để thí sinh đánh giá cuộc thi. Chỉ ban tổ chức xem được kết quả.
Prizes & certificates|Giải thưởng và chứng nhận
Send certificates to participants after the competition — each person gets one, based on their result.|Gửi chứng nhận sau cuộc thi. Mỗi thí sinh nhận một chứng nhận dựa trên kết quả.
Send certificates in 3 steps|Gửi chứng nhận trong 3 bước
Got it, hide this|Đã hiểu, ẩn hướng dẫn
Upload a PNG or PDF in section 1.|Tải mẫu PNG hoặc PDF ở mục 1.
Match each group to a template below.|Chọn mẫu chứng nhận cho từng nhóm ở bên dưới.
Pick a channel and time, then confirm below.|Chọn kênh và thời gian gửi, rồi xác nhận bên dưới.
Edit the competition's general info and its rounds (description, dates) here.|Chỉnh sửa thông tin chung và các vòng của cuộc thi tại đây.
Up to 5 images. The first one is the main image.|Tối đa 5 ảnh. Ảnh đầu tiên là ảnh chính.
Available after the team leader completes their profile.|Có thể thêm đồng đội khi trưởng nhóm đã hoàn tất hồ sơ.
Remove|Xóa
Cancel|Hủy
Back|Quay lại
Continue|Tiếp tục
Submit application|Gửi đơn đăng ký
Save|Lưu
Close|Đóng
Share|Chia sẻ
Create competition|Tạo cuộc thi
Competition Info|Thông tin cuộc thi
Competition information|Thông tin cuộc thi
Competition info|Thông tin cuộc thi
Basic Information|Thông tin cơ bản
Basic info|Thông tin cơ bản
Competition Title|Tên cuộc thi
Organization|Đơn vị tổ chức
Description|Mô tả
Banner Image|Ảnh bìa
Team & conditions|Đội và điều kiện
Prizes & organizers|Giải thưởng và ban tổ chức
Participants & teams|Quản lí thí sinh/đội thi
Participants & Teams|Quản lí thí sinh/đội thi
Registration method|Phương thức đăng ký
Registration Method|Phương thức đăng ký
Feedback|Feedback
Certificate|Certificate
Announcements|Thông báo
User guide|Hướng dẫn sử dụng
Delete Competition|Xoá cuộc thi
Competition timeline|Timeline cuộc thi
Team overview|Toàn cảnh đội thi
View details|Xem chi tiết
Registered|Đã đăng ký
Not registered|Chưa đăng ký
Registration open|Đang mở đơn
Registration closed|Đã đóng đăng ký
All participants & teams|Tất cả thí sinh & đội
Rules & submissions|Thể lệ & nhận bài
Rules|Thể lệ
Accept submissions|Nhận bài nộp
No submissions|Chưa có bài nộp
Awards|Trao giải
Publish results|Công bố kết quả
Publish|Công bố
Team size must be a whole number from 1 to 10.|Số thành viên phải là số nguyên từ 1 đến 10.
Minimum team size cannot exceed maximum team size.|Số thành viên tối thiểu không thể lớn hơn số tối đa.
Round info|Thông tin vòng
Set up|Thiết lập
Export data|Xuất dữ liệu
Post announcement|Đăng thông báo
New announcement|Thông báo mới
Search locations|Tìm địa điểm
Suggestions|Gợi ý
Clear location|Xóa địa điểm
No matching locations|Không tìm thấy địa điểm
Team names only|Chỉ tên team
Full list|Danh sách đầy đủ
Preview as applicant|Xem như thí sinh
Save questions|Lưu câu hỏi
Add question|Thêm câu hỏi
Additional Questions|Câu hỏi thêm
hustly form|hustly form
External link|Link ngoài
Enter a valid HTTP or HTTPS registration URL.|Nhập URL đăng ký bắt đầu bằng HTTP hoặc HTTPS.
Next: Create Registration Form|Tiếp: Tạo form đăng ký
Create Registration Form|Tạo biểu mẫu đăng ký
Registration Form|Biểu mẫu đăng ký
Review & create|Xem trước và tạo
Back to event page|Quay lại trang cuộc thi
Search topics|Tìm chủ đề
Most active topics|Sôi nổi
Rules Q&A|Hỏi đáp thể lệ
Experiences|Kinh nghiệm
General chat|Trò chuyện
Topic category|Loại chủ đề
No topics yet.|Chưa có chủ đề.
Remove image|Xóa ảnh
Registration not yet open|Chưa mở đăng ký
Applications not yet open|Chưa mở đăng ký
Submission form|Biểu mẫu nộp bài
Event page|Trang cuộc thi
Back to editing|Quay lại chỉnh sửa
Ready to publish?|Bạn đã sẵn sàng đăng?
Publish Competition|Đăng cuộc thi
Submission|Bài nộp
Preview|Xem trước
Menu|Danh mục
Uploaded by|Người đăng
About your project|Giới thiệu dự án
Active projects|Dự án đang hoạt động
Open roles right now|Vai trò đang mở
Teams still forming|Đội đang tuyển thành viên
Recruiting|Tuyển thành viên
Detailed|Chi tiết
Compact|Rút gọn
Grid|Lưới
Newest|Mới nhất
Team info|Thông tin đội
View|Xem
No announcements yet|Chưa có thông báo
Online|Trực tuyến
Contestant|Thí sinh
Organizer|Ban tổ chức
Switch role|Đổi vai mô phỏng
Reset|Đặt lại
Open AI assistant|Mở trợ lý AI
AI assistant · Simulated|Trợ lý AI · Mô phỏng
Ask AI assistant|Hỏi trợ lý AI
Review using AI|Rà minh chứng với trợ lý
Ask about this competition|Hỏi về cuộc thi này
View rules, team status, or report an issue to the organizer.|Xem thể lệ, trạng thái đội hoặc nộp báo vướng để BTC xử lý.
Support queue|Hàng chờ hỗ trợ
Check registration requirements|Rà điều kiện đăng ký
Rehearse the competition|Diễn tập cuộc thi
Verify rules|Đối chiếu thể lệ
Review submissions against criteria|Rà bài theo tiêu chí
Save feedback|Lưu góp ý
Confirm registration|Xác nhận đăng ký
Confirm team|Xác nhận đội
Submit an entry|Nộp bài
Select a PDF file.|Chọn một tệp PDF mẫu.
No matching competitions.|Không có cuộc thi phù hợp.
No competitions found.|Không tìm thấy cuộc thi nào.
No competitions match your filters.|Không có cuộc thi nào phù hợp với bộ lọc.
Showing 0 competitions|Hiển thị 0 cuộc thi
Clear filters|Xóa bộ lọc
Back to competitions|Về danh sách cuộc thi
Competition details|Thông tin cuộc thi
Your team has registered.|Đội đã chốt đăng ký.
Your team hasn't confirmed registration.|Đội chưa chốt đăng ký.
Registration successful.|Đăng ký thành công.
Results and feedback|Kết quả và phản hồi
The organizer hasn’t published the result for your team.|BTC chưa công bố giải cho đội.
Add feedback for next season|Góp ý cho mùa sau
Do not enter personal information|Không nhập dữ liệu cá nhân
Add a new topic|Chủ đề mới
There are no announcements.|Chưa có thông báo.
This is a private demo link.|Đây là link demo riêng tư.
No reply yet|Chưa có phản hồi
Report an issue|Gửi báo vướng
Answer|Câu trả lời
Contest rules|Thể lệ đang áp dụng
Progress|Xem tiến độ
Ready for Build|Đã vào vòng Build
Waiting for the organizer to open submissions.|Chưa mở nhận bài
Submissions are open|Đang nhận bài
Round schedule|Lịch các vòng
Pick teams|Chọn đội
Next round|Vòng tiếp theo
Change language|Đổi ngôn ngữ
Notifications|Thông báo
Pitch / Startup|Pitch / Khởi nghiệp
Debate / MUN|Tranh biện / MUN
Policy, Law & Society|Chính sách, Pháp luật & Xã hội
Healthcare & Biotech|Y tế & Công nghệ sinh học
Can't find your competition?|Không thấy cuộc thi bạn quan tâm?
Send us the link — we'll add it within 24h.|Gửi link cho chúng tôi — sẽ thêm trong 24h
Prize fund|Quỹ giải thưởng
Hosted by|Tổ chức bởi
Register your team or find teammates first.|Đăng ký đội thi hoặc tìm đồng đội trước.
Rounds & timeline|Các vòng thi & mốc thời gian
Back to hustly.space|Về hustly.space
Toggle theme|Đổi giao diện
Sections of this competition|Các mục của cuộc thi
Contact Organizers|Liên hệ ban tổ chức
APPLICATIONS|ĐĂNG KÝ
Applicants|Số đơn
Team Size|Quy mô đội
Dismiss|Bỏ qua
Missed it? Follow the rounds live in the pool and get notified when the next season opens.|Lỡ mất rồi? Theo dõi các vòng thi trong pool và nhận thông báo khi mùa tiếp theo mở.
Follow in the pool|Theo dõi trong pool
Copy the link and share it with your friends to help more people find this competition.|Sao chép liên kết và chia sẻ cho bạn bè để nhiều người biết đến cuộc thi này hơn.
Community|Cộng đồng
Pool sections|Các mục của pool
Teams|Các team
Coming soon|Sắp ra mắt
Settings|Cài đặt
Current round|Vòng hiện tại
CURRENT ROUND|VÒNG HIỆN TẠI
MY TEAM|TEAM CỦA TÔI
ANNOUNCEMENTS|THÔNG BÁO
See all|Xem tất cả
You’re viewing as a visitor|Bạn đang xem với tư cách khách
Registration is closed. You can follow teams, rounds and announcements, but can’t join a team or submit.|Đã đóng đăng ký. Bạn có thể theo dõi các team, vòng thi và thông báo, nhưng không thể vào team hay nộp bài.
Search teams|Tìm team
Filter|Lọc
Layout|Bố cục
Team matching|Ghép đội
Total participants|Tổng số người tham gia
Teams filled|Đội đã đăng ký
Teams not filled|Đội chưa đăng ký
Remaining|Còn lại
Event page views|Lượt xem trang cuộc thi
Compared to similar competitions|So sánh với cuộc thi cùng lĩnh vực
Not enough data to compare yet|Chưa đủ dữ liệu để so sánh
Participants per day|Số người tham gia theo ngày
No data yet|Chưa có dữ liệu
Search participants...|Tìm thí sinh...
No members have joined yet.|Chưa có thành viên nào tham gia.
Participants see: rules only|Thí sinh thấy: chỉ thể lệ
No submissions · rules only|Không nhận bài · thí sinh chỉ xem thể lệ
No award given yet|Chưa trao giải nào
Some awards have no team|Còn giải chưa trao
Results time — set it so participants know|Giờ công bố kết quả — chọn để thí sinh biết
Send results & certificates to participants|Gửi kết quả & chứng nhận cho thí sinh
No results time set|Chưa đặt giờ công bố
Entry|Vào vòng
Automatic|Tự động
Needs review|Cần duyệt
STEP 1|Bước 1
STEP 2|Bước 2
STEP 3|Bước 3
Optional|Tuỳ chọn
APPLICANTS REGISTER VIA|Thí sinh đăng ký qua
START FROM A TEMPLATE|Bắt đầu từ mẫu
FORM SETTINGS|Cài đặt form
One application per team|Mỗi đội một đơn
Team competition|Thi theo đội
Individual competition|Thi cá nhân
Freestyle|Tự do
Team-level details, asked once alongside the team name.|Thông tin chung của đội, hỏi một lần cùng tên đội.
The competition questions, answered once for the team as a whole.|Câu hỏi của cuộc thi, cả đội trả lời chung một lần.
Choose category|Chọn danh mục
Select category|Chọn danh mục
Select category first|Chọn danh mục trước
Select competition type|Chọn loại cuộc thi
Select city|Chọn thành phố
Competition Category|Danh mục cuộc thi
Subcategory|Danh mục con
Start Date|Ngày bắt đầu
Start date|Ngày bắt đầu
End Date|Ngày kết thúc
End date|Ngày kết thúc
Application Start|Ngày bắt đầu nhận đơn
Application Start Date|Ngày bắt đầu nhận đơn
Application Deadline|Hạn nộp đơn
Application deadline must be later than the application start.|Hạn nộp đơn phải sau thời điểm bắt đầu nhận đơn.
Application End Date|Hạn nộp đơn
Booklet URL|URL booklet
Social Media|Mạng xã hội
Team & Conditions|Đội thi & Điều kiện
Rounds & Timeline|Vòng thi & Lịch trình
Round Name|Tên vòng thi
Round name|Tên vòng thi
Add Round|Thêm vòng thi
Add round|Thêm vòng thi
Prize Name|Tên giải thưởng
Prize name|Tên giải thưởng
Prize Description|Mô tả giải thưởng
Prize description|Mô tả giải thưởng
Add Prize|Thêm giải thưởng
Add prize|Thêm giải thưởng
Add contact|Thêm liên hệ
Name|Tên
Role|Vai trò
Social / profile URL|URL mạng xã hội / hồ sơ
LIVE PREVIEW — WHAT APPLICANTS SEE|XEM TRƯỚC — THÍ SINH SẼ THẤY GÌ
Your competition title|Tên cuộc thi của bạn
Your organization|Tổ chức của bạn
Dates TBD|Ngày thi chưa xác định
Start → End date|Ngày bắt đầu → kết thúc
Location TBD|Địa điểm chưa xác định
Drop a file here to auto-fill|Thả file vào đây để tự động điền
Tell us about your competition. This fills the live preview as you type.|Cho chúng tôi biết về cuộc thi của bạn — nội dung này sẽ hiện ở khung xem trước bên phải khi bạn gõ.
Make your profile stronger|Làm hồ sơ nổi bật hơn
Complete profile|Hoàn thiện hồ sơ
No quick links yet.|Chưa có liên kết nhanh nào.
See more|Xem thêm
The platform built to connect, build, and grow is now at your fingertips.|Nền tảng giúp bạn kết nối, xây dựng và phát triển giờ đã nằm trong tầm tay.
Contact us|Liên hệ
Closed|Đã đóng
Active|Đang hoạt động
Any duration|Mọi thời lượng
Have an idea? Start a project.|Có ý tưởng? Hãy bắt đầu một dự án.
Define the roles you need and invite people to join from anywhere.|Chọn các vai trò bạn cần và mời mọi người tham gia từ bất cứ đâu.
Pick the roles you need and invite people to join from anywhere.|Chọn các vai trò bạn cần và mời mọi người tham gia từ bất cứ đâu.
Trending Projects|Dự án thịnh hành
Search team|Tìm team
All teams in the pool|Tất cả team trong pool
Submission deadline|Hạn nộp bài
days|ngày
hrs|giờ
min|phút
sec|giây
Hidden rounds|Vòng thi đã ẩn
Loading...|Đang tải...
Your competition details go here|Mô tả cuộc thi
POSTED|Đã đăng
Posted|Đã đăng
Registration round: everyone who joins the competition takes part in this round.|Registration round: everyone who joins the competition takes part in this round.
1:1|1:1
Short answer|Câu trả lời ngắn
Default|Mặc định
Pick a template on the right, or add questions to each step below — exactly what applicants will see.|Chọn mẫu bên phải, hoặc thêm câu hỏi vào từng nhóm bên dưới — đúng các bước thí sinh sẽ thấy.
Reset form|Đặt lại form
Reset the whole form?|Đặt lại toàn bộ biểu mẫu?
Finish Competition Info first|Hoàn tất thông tin cuộc thi trước
Complete the required information before moving to Registration.|Điền đủ thông tin bắt buộc trước khi sang phần Đăng ký.
Back to Competition Info|Quay lại thông tin cuộc thi
Title is required|Vui lòng nhập tên cuộc thi
Organization is required|Vui lòng nhập đơn vị tổ chức
Description is required|Vui lòng nhập mô tả
This field is required|Mục này là bắt buộc
Every field and question will be cleared and your saved draft replaced. This can’t be undone.|Mọi trường và câu hỏi sẽ bị xóa, và bản nháp đã lưu sẽ được thay thế. Không thể hoàn tác.
Keep editing|Tiếp tục chỉnh sửa
Close preview|Đóng bản xem trước
Show live preview|Hiện bản xem trước
Event page is locked|Trang cuộc thi đang khóa
Finish Competition Info first, then choose hustly’s form at Registration to unlock your event page.|Hoàn tất thông tin cuộc thi rồi chọn biểu mẫu Hustly ở bước Đăng ký để mở trang cuộc thi.
Finish Competition Info|Hoàn tất thông tin cuộc thi
Choose hustly’s form at Registration|Chọn biểu mẫu Hustly ở bước Đăng ký
Click to upload|Tải ảnh lên
Upload image|Tải ảnh lên
Notification settings|Cài đặt thông báo
You're all caught up|Bạn đã xem hết thông báo
New invites and team activity will show up here.|Lời mời và hoạt động mới của đội sẽ xuất hiện ở đây.
Unread|Chưa đọc
Mark all as read|Đánh dấu tất cả là đã đọc
Choose what reaches you, and where. Notices about your account's security and removals from a team or competition always reach you.|Chọn thông báo bạn muốn nhận và nơi nhận. Bạn luôn nhận được thông báo bảo mật tài khoản và thông báo bị xóa khỏi đội hoặc cuộc thi.
Activity|Hoạt động
In-app|Trong ứng dụng
New competitions|Cuộc thi mới
Matching your interests and locations.|Phù hợp với sở thích và địa điểm của bạn.
Registration deadlines|Hạn đăng ký
Before saved or applied competitions close.|Trước khi các cuộc thi đã lưu hoặc đã đăng ký đóng đơn.
Teammate invites|Lời mời vào đội
When someone invites you to a team.|Khi có người mời bạn vào đội.
Pool messages|Tin nhắn trong pool
Mentions and organizer announcements.|Lượt nhắc đến bạn và thông báo của ban tổ chức.
Application updates|Cập nhật hồ sơ đăng ký
Reviewed, approved or not selected.|Đã xem xét, được chấp nhận hoặc không được chọn.
Remind me before deadlines|Nhắc tôi trước hạn đăng ký
For competitions you saved or applied to.|Dành cho các cuộc thi bạn đã lưu hoặc đã đăng ký.
1 day|1 ngày
3 days|3 ngày
7 days|7 ngày
Weekly digest|Bản tin hằng tuần
A Monday email with the best new competitions for you.|Email thứ Hai giới thiệu những cuộc thi mới phù hợp với bạn.
Quiet hours|Giờ yên lặng
Pause in-app alerts from 22:00 to 07:00.|Tạm dừng thông báo trong ứng dụng từ 22:00 đến 07:00.
Contest rounds|Các vòng thi
Schedule|Thời gian
Opens|Mở
Ends|Kết thúc
Submission deadline|Hạn nộp bài
Time left to submit|Thời gian còn lại
Round rules|Thể lệ vòng
No rules published for this round.|Vòng này chưa có thể lệ.
Competition booklet|Booklet cuộc thi
Live|Đang diễn ra
`.trim().split('\n').map(line=>line.split('|'));
  const toVI=new Map(entries),toEN=new Map(entries.map(([a,b])=>[b,a]));
  // Vietnamese reference aliases; app data is intentionally not an alias.
  const exactVIAliases=new Map([
  [
    "Send us the link — we’ll add it within 24h.",
    "Gửi link cho chúng tôi — sẽ thêm trong 24h"
  ],
  [
    "Everything you're involved in — competitions and projects, in one place.",
    "Mọi thứ bạn đang tham gia — cuộc thi và dự án, trong một trang."
  ],
  [
    "Competitions You've Joined",
    "Cuộc thi bạn đã tham gia"
  ],
  [
    "Competitions You've Hosted",
    "Cuộc thi bạn đã tổ chức"
  ],
  [
    "You haven't joined any competitions yet.",
    "Bạn chưa tham gia cuộc thi nào."
  ],
  [
    "You haven't hosted any competitions yet.",
    "Bạn chưa tổ chức cuộc thi nào."
  ],
  [
    "Pick the roles you need and pull people in from anywhere.",
    "Chọn các vai trò bạn cần và mời mọi người tham gia từ bất cứ đâu."
  ],
  [
    "Tell us about your competition — this fills the live preview on the right as you type.",
    "Cho chúng tôi biết về cuộc thi của bạn — nội dung này sẽ hiện ở khung xem trước bên phải khi bạn gõ."
  ],
  [
    "PDF, DOCX or image with your competition details — we’ll crawl it and fill the fields below",
    "PDF, DOCX hoặc ảnh chứa thông tin cuộc thi — hệ thống sẽ đọc và tự điền các trường bên dưới"
  ],
  [
    "Sub-category",
    "Danh mục con"
  ],
  [
    "Pick a category first",
    "Chọn danh mục trước"
  ],
  [
    "Add Contact",
    "Thêm liên hệ"
  ],
  [
    "Social / Profile URL",
    "URL mạng xã hội / hồ sơ"
  ],
  [
    "**At least 1/3 social media is required**",
    "**Cần ít nhất 1/3 mạng xã hội**"
  ],
  [
    "**A social link is required**",
    "**Bắt buộc có link mạng xã hội**"
  ],
  [
    "Team & Eligibility",
    "Đội thi & Điều kiện"
  ],
  [
    "Team Size Min",
    "Tối thiểu"
  ],
  [
    "Min",
    "Tối thiểu"
  ],
  [
    "Max",
    "Tối đa"
  ],
  [
    "Define team requirements and who can participate",
    "Xác định yêu cầu đội thi và ai có thể tham gia"
  ],
  [
    "Host Type (1 only)",
    "Loại đơn vị tổ chức (chỉ 1)"
  ],
  [
    "Student Organization / University",
    "Tổ chức sinh viên / Đại học"
  ],
  [
    "Define the competition rounds",
    "Xác định các vòng thi"
  ],
  [
    "Set up prize tiers for your competition",
    "Thiết lập các hạng mục giải thưởng cho cuộc thi"
  ],
  [
    "Prize Title",
    "Tên giải thưởng"
  ],
  [
    "Add people behind the competition",
    "Thêm những người phụ trách cuộc thi"
  ],
  [
    "Upload a 1:1 banner image to see it here",
    "Tải ảnh banner tỉ lệ 1:1 để xem trước"
  ],
  [
    "Hosted by Your organization",
    "Hosted by Tổ chức của bạn"
  ],
  [
    "Team 1 (solo)",
    "Đội 1 người (cá nhân)"
  ],
  [
    "Applications open",
    "Đang mở đăng ký"
  ],
  [
    "Your description will appear here as you type it on the left — this is exactly what applicants will read.",
    "Mô tả sẽ hiện ở đây khi bạn gõ ở bên trái — đây chính xác là những gì thí sinh sẽ đọc."
  ],
  [
    "Step 1",
    "Bước 1"
  ],
  [
    "Step 2",
    "Bước 2"
  ],
  [
    "Step 3",
    "Bước 3"
  ],
  [
    "Shown in the team pool",
    "Hiển thị team trong pool"
  ],
  [
    "Short answer text",
    "Câu trả lời ngắn"
  ],
  [
    "Asked of every member — only ask what their hustly profile doesn’t already cover.",
    "Hỏi từng thành viên — chỉ hỏi những gì hồ sơ hustly chưa có."
  ],
  [
    "Applicants register via",
    "Thí sinh đăng ký qua"
  ],
  [
    "Applicants register on hustly. You manage every answer and team here.",
    "Thí sinh đăng ký trên hustly. Bạn quản lí mọi câu trả lời và đội tại đây."
  ],
  [
    "Start from a template",
    "Bắt đầu từ mẫu"
  ],
  [
    "Fills every step — edit anything after.",
    "Điền sẵn mọi bước — chỉnh sửa tuỳ ý sau đó."
  ],
  [
    "Personal details per member, team info, and team questions.",
    "Thông tin từng thành viên, thông tin đội và câu hỏi cho đội."
  ],
  [
    "About you, then the competition questions.",
    "Thông tin cá nhân, sau đó là câu hỏi cuộc thi."
  ],
  [
    "Blank form — add only the questions you want, in any order.",
    "Form trống — tự thêm câu hỏi theo thứ tự bạn muốn."
  ],
  [
    "Form settings",
    "Cài đặt form"
  ],
  [
    "Always on — duplicate team submissions are blocked.",
    "Luôn bật — đơn trùng của cùng một đội sẽ bị chặn."
  ],
  [
    "Email me each submission",
    "Email cho tôi mỗi khi có đơn"
  ],
  [
    "Not available yet — no email is sent.",
    "Chưa khả dụng — hệ thống chưa gửi email."
  ],
  [
    "Expand",
    "Mở rộng"
  ],
  [
    "Pick your tribe",
    "Chọn tribe của bạn"
  ],
  [
    "Add your university",
    "Thêm trường của bạn"
  ],
  [
    "Write your About me",
    "Viết phần Giới thiệu"
  ],
  [
    "Add a joined or hosted competition",
    "Thêm cuộc thi đã tham gia hoặc tổ chức"
  ],
  [
    "Show all",
    "Xem tất cả"
  ],
  [
    "See all",
    "Xem tất cả"
  ],
  [
    "participants",
    "thí sinh"
  ],
  [
    "teams",
    "đội"
  ],
  [
    "participants in the competition",
    "thí sinh toàn cuộc thi"
  ],
  [
    "teams in round",
    "đội trong vòng"
  ],
  [
    "teams registered",
    "đội đã đăng ký"
  ],
  [
    "teams not registered",
    "đội chưa đăng ký"
  ],
  [
    "participants not registered",
    "thí sinh chưa đăng ký"
  ],
  [
    "Entry ⓘ",
    "Vào vòng"
  ],
  [
    "Team status",
    "Trạng thái đội"
  ]
]);
  for(const [from,to] of exactVIAliases)toVI.set(from,to);
  for(const [from,to] of [["Footer", "Chân trang"], ["Website", "Trang web"], ["Announcements and changes from the organizers, newest first.", "Thông báo và thay đổi từ ban tổ chức, mới nhất trước."], ["No updates yet — check back closer to the deadline.", "Chưa có cập nhật. Vui lòng quay lại gần hạn chót."], ["This competition is not available", "Cuộc thi này chưa khả dụng"], ["Contest info", "Thông tin cuộc thi"], ["Support", "Hỗ trợ"], ["Your own brand color", "Màu thương hiệu riêng"], ["Filter teams", "Lọc đội"], ["STATUS", "TRẠNG THÁI"], ["LOOKING FOR", "ĐANG TÌM"], ["Looking for", "Đang tìm"], ["TEAM SIZE", "QUY MÔ ĐỘI"], ["OPEN SPOTS", "CHỖ CÒN TRỐNG"], ["SORT BY", "SẮP XẾP THEO"], ["Any", "Tất cả"], ["Solo", "Cá nhân"], ["Recommended", "Đề xuất"], ["Most open spots", "Nhiều chỗ trống nhất"], ["Name A-Z", "Tên A–Z"], ["List", "Danh sách"], ["No teams match your search or filters.", "Không có team phù hợp với tìm kiếm hoặc bộ lọc."], ["Filter announcements", "Lọc thông báo"], ["In development", "Đang phát triển"], ["Documents", "Tài liệu"], ["Rules, guides and templates will be collected here.", "Thể lệ, hướng dẫn và biểu mẫu sẽ được tập hợp tại đây."], ["Project library", "Thư viện dự án"], ["Browse past winning projects for inspiration.", "Tham khảo các dự án đã đoạt giải để tìm ý tưởng."], ["TEAM MATCHING", "GHÉP TEAM"], ["Team up & apply", "Lập team & đăng ký"], ["Registration closes", "Đóng đăng ký"], ["Find your team", "Tìm đội của bạn"], ["Create team", "Tạo đội"], ["View team", "Xem đội"], ["or", "hoặc"], ["browse files", "chọn tệp"], ["TEAM LEADER", "ĐỘI TRƯỞNG"], ["Team leader:", "Đội trưởng:"], ["Draft saved · just now", "Đã lưu bản nháp · vừa xong"], ["Competition rounds", "Các vòng thi"], ["Not open yet", "Chưa mở"], ["In progress", "Đang diễn ra"], ["Submissions closed", "Đã đóng nhận bài"], ["No rules yet.", "Chưa có thể lệ cho vòng này."], ["Guide file", "Tệp hướng dẫn"], ["Format", "Định dạng"], ["Size", "Dung lượng"], ["Submitted", "Đã nộp"], ["No submissions yet.", "Chưa có bài nộp."], ["Choose an image.", "Chọn một ảnh."], ["Please answer all required questions.", "Vui lòng trả lời tất cả câu hỏi bắt buộc."], ["Enter your team name and slogan.", "Nhập tên đội và slogan."], ["Choose a team cover picture.", "Chọn ảnh bìa đội."], ["Check your team details.", "Kiểm tra lại thông tin đội."], ["Please check all required answers before submitting.", "Kiểm tra câu trả lời bắt buộc trước khi gửi."], ["Enter your team slogan.", "Nhập slogan của đội."], ["Link copied", "Đã sao chép liên kết"], ["Could not copy link", "Không thể sao chép liên kết"], ["Average team size", "Quy mô đội trung bình"], ["Average time", "Thời gian trung bình"], ["Birth year", "Năm sinh"], ["By university", "Theo trường đại học"], ["City", "Thành phố"], ["Field of study", "Ngành học"], ["Gender", "Giới tính"], ["On", "Bật"], ["Team Settings", "Cài đặt đội thi"], ["Team card", "Thẻ đội"], ["cover, team name*, slogan*", "ảnh bìa, tên đội*, khẩu hiệu*"], ["See what hustly already collects", "Xem thông tin hustly đã thu thập"], ["Edit the competition’s general info and its rounds here.", "Chỉnh sửa thông tin chung và các vòng thi tại đây."], ["Close registration", "Đóng đăng ký"], ["Open registration", "Mở đăng ký"], ["Add question below", "Thêm câu hỏi bên dưới"], ["Answer type", "Kiểu câu trả lời"], ["Duplicate", "Nhân bản"], ["Helper text", "Văn bản hướng dẫn"], ["Click through the form as an applicant would. Nothing here is saved or sent.", "Thử từng bước trong biểu mẫu như một thí sinh. Không lưu hay gửi thông tin ở đây."], ["Add your profile", "Thêm hồ sơ của bạn"], ["No profile", "Chưa có hồ sơ"], ["Not signed up yet", "Chưa đăng ký"], ["The first member is the team leader — that's you. Sign up before adding teammates.", "Bạn là thành viên đầu tiên và là đội trưởng. Hãy đăng ký trước khi thêm đồng đội."], ["Your details will fill this application automatically.", "Thông tin của bạn sẽ tự điền vào đơn đăng ký."], ["Applicants register outside hustly.", "Thí sinh đăng ký bên ngoài hustly."], ["Edit → Competition info", "Chỉnh sửa → Thông tin cuộc thi"], ["Round name", "Tên vòng thi"], ["Starts", "Bắt đầu"], ["Ends", "Kết thúc"], ["All teams", "Tất cả các đội"], ["Applies to", "Áp dụng cho"], ["Collapse", "Thu gọn"], ["Discard changes", "Bỏ thay đổi"], ["Guide file URL", "Liên kết tệp hướng dẫn"], ["Participants see the saved version.", "Thí sinh sẽ thấy bản đã lưu."], ["Rule items shown on the competition page — one per line", "Các điều khoản hiện trên trang cuộc thi, mỗi mục một dòng"], ["Rules & submissions setup", "Cài đặt thể lệ và nhận bài"], ["Rules file link (https, optional)", "Liên kết tệp thể lệ (HTTPS, không bắt buộc)"], ["Save setup", "Lưu cài đặt"], ["Select team", "Chọn đội"], ["Submission guide", "Hướng dẫn nộp bài"], ["Submission instructions", "Hướng dẫn nộp bài"], ["Advance to", "Chuyển vào"], ["Save award", "Lưu giải thưởng"], ["Award saved", "Đã lưu giải thưởng"], ["Publish results?", "Công bố kết quả?"], ["Results will be visible to participants.", "Thí sinh sẽ thấy kết quả sau khi công bố."], ["Participants will be able to see the results after you publish them.", "Thí sinh sẽ thấy kết quả sau khi công bố."], ["Changes saved.", "Đã lưu thay đổi."], ["Team advanced.", "Đã chuyển đội vào vòng tiếp theo."], ["Award saved.", "Đã lưu giải thưởng."], ["Results published.", "Đã công bố kết quả."], ["Results time saved.", "Đã lưu giờ công bố kết quả."], ["Enter a valid HTTPS guide URL.", "Nhập liên kết HTTPS hợp lệ cho tệp hướng dẫn."], ["Registration opened.", "Đã mở đăng ký."], ["Registration closed.", "Đã đóng đăng ký."], ["Submissions are open.", "Đã mở nhận bài."], ["Submissions are closed.", "Đã đóng nhận bài."], ["Scheduled", "Đã lên lịch"], ["No announcements yet.", "Chưa có thông báo."], ["No scheduled announcements.", "Chưa có thông báo nào được lên lịch."], ["No recipients to pick yet.", "Chưa có người nhận để chọn."], ["6 images max · JPG, PNG", "Tối đa 6 ảnh · JPG, PNG"], ["Add image", "Thêm ảnh"], ["Also emails the recipients", "Đồng thời gửi email cho người nhận"], ["Always shown at the top (3 max)", "Luôn hiện ở đầu (tối đa 3 thông báo)"], ["By round", "Theo vòng thi"], ["By status", "Theo trạng thái"], ["Channel", "Kênh gửi"], ["E.g. The semi-final brief is out", "Ví dụ: Đã công bố đề bài vòng bán kết"], ["Everyone", "Tất cả mọi người"], ["Image", "Hình ảnh"], ["Message", "Nội dung"], ["Now", "Gửi ngay"], ["Pick participants", "Chọn thí sinh"], ["Pin announcement", "Ghim thông báo"], ["Send time", "Thời gian gửi"], ["Send to", "Gửi đến"], ["Shows in the Updates tab and the notification bell", "Hiện trong mục Cập nhật và ở chuông thông báo"], ["Write the announcement...", "Nhập nội dung thông báo..."], ["hustly only", "Chỉ trên hustly"], ["Schedule announcement", "Lên lịch thông báo"], ["Send at", "Gửi lúc"], ["Time zone: Asia/Bangkok (GMT+7)", "Múi giờ: Asia/Bangkok (GMT+7)"], ["Will reach", "Sẽ gửi đến"], ["Email is not sent by this preview.", "Bản xem trước này không gửi email."], ["Enter a title (up to 200 characters).", "Nhập tiêu đề (tối đa 200 ký tự)."], ["Enter a message (up to 5000 characters).", "Nhập nội dung (tối đa 5.000 ký tự)."], ["Choose who receives this announcement.", "Chọn đối tượng nhận thông báo."], ["Select who receives this announcement.", "Chọn người nhận thông báo."], ["Only 3 announcements can be pinned.", "Chỉ có thể ghim tối đa 3 thông báo."], ["Choose a future send time.", "Chọn thời gian gửi trong tương lai."], ["Announcement scheduled.", "Đã lên lịch thông báo."], ["Announcement posted.", "Đã đăng thông báo."], ["Competition feedback", "Góp ý về cuộc thi"], ["Submit feedback", "Gửi góp ý"], ["Feedback submitted.", "Đã gửi góp ý."], ["Enter at least one response.", "Nhập ít nhất một câu trả lời."], ["Enter a question…", "Nhập câu hỏi…"], ["Long answer", "Câu trả lời dài"], ["Short answer", "Câu trả lời ngắn"], ["No feedback yet.", "Chưa có góp ý."], ["Options, separated by commas", "Các lựa chọn, ngăn cách bằng dấu phẩy"], ["Participants type their answer", "Thí sinh tự nhập câu trả lời"], ["Questions", "Câu hỏi"], ["Remove question", "Xóa câu hỏi"], ["Responses", "Câu trả lời"], ["Scale 1–5", "Thang điểm 1–5"], ["Collecting feedback", "Đang thu feedback"], ["Not collecting feedback", "Không thu thập góp ý"], ["Schedule send", "Lên lịch gửi"], ["Sent automatically after the final results are announced", "Tự động gửi sau khi công bố kết quả chung kết"], ["Via hustly", "Qua hustly"], ["Via hustly + Email", "Qua hustly + Email"], ["Via Hustly", "Qua hustly"], ["Via Hustly + Email", "Qua hustly + Email"], ["When the competition ends", "Khi cuộc thi kết thúc"], ["When to send", "Thời điểm gửi"], ["hustly notification + email — response rates are usually higher", "Thông báo hustly và email thường có tỷ lệ phản hồi cao hơn"], ["Feedback delivery recorded in this browser. No email was sent.", "Đã ghi nhận việc gửi góp ý trên trình duyệt này. Không có email nào được gửi."], ["Add valid questions before scheduling.", "Thêm câu hỏi hợp lệ trước khi lên lịch."], ["No registered participants.", "Chưa có thí sinh đăng ký."], ["Saved here only. No email was sent.", "Chỉ lưu trên trình duyệt này. Không có email nào được gửi."], ["Certificate templates", "Mẫu chứng nhận"], ["Who gets which template", "Phân mẫu theo đối tượng"], ["Add group", "Thêm nhóm"], ["Add template", "Thêm mẫu"], ["All participants", "Tất cả thí sinh"], ["Certificate template", "Mẫu chứng nhận"], ["Check who gets which template", "Kiểm tra ai nhận mẫu nào"], ["Choose how to send", "Chọn cách gửi"], ["Each participant gets 1 certificate from the first matching group, top down.", "Mỗi thí sinh nhận 1 chứng nhận từ nhóm phù hợp đầu tiên, tính từ trên xuống."], ["Go to awards", "Đến mục Trao giải"], ["Group", "Nhóm"], ["Move down", "Chuyển xuống"], ["Move up", "Chuyển lên"], ["Publish the final round’s results to send now", "Công bố kết quả vòng chung kết để gửi ngay"], ["Remove group", "Xóa nhóm"], ["See what each team gets", "Xem mỗi đội nhận mẫu nào"], ["Select template", "Chọn mẫu"], ["Send certificates", "Gửi chứng nhận"], ["Send now", "Gửi ngay"], ["Send via", "Gửi qua"], ["Template name", "Tên mẫu"], ["The competition hasn’t ended — you can prepare now; groups update from the final ranking.", "Cuộc thi chưa kết thúc. Bạn có thể chuẩn bị trước; các nhóm sẽ cập nhật theo xếp hạng cuối cùng."], ["Untitled", "Chưa có tiêu đề"], ["Unused", "Chưa dùng"], ["Upload template (PNG/PDF)", "Tải mẫu lên (PNG/PDF)"], ["Upload the templates", "Tải mẫu chứng nhận lên"], ["When", "Thời điểm gửi"], ["Won any award", "Đã đạt giải"], ["No eligible teams with an uploaded template", "Chưa có đội đủ điều kiện có mẫu đã tải lên"], ["No template assigned", "Chưa chỉ định mẫu"], ["No teams yet.", "Chưa có đội nào."], ["1 eligible team", "1 đội đủ điều kiện"], ["Delivery recorded in this browser. No email or certificate was sent.", "Đã ghi nhận việc gửi trên trình duyệt này. Không có email hay chứng nhận nào được gửi."], ["Choose a PNG or PDF up to 10 MB.", "Chọn tệp PNG hoặc PDF tối đa 10 MB."], ["Saved here only. No email or certificate was sent.", "Chỉ lưu trên trình duyệt này. Không có email hay chứng nhận nào được gửi."]])if(!toVI.has(from))toVI.set(from,to);
  for(const [from,to] of [["Software Development", "Phát triển phần mềm"], ["AI & Machine Learning", "AI & Học máy"], ["Data Science", "Khoa học dữ liệu"], ["Cybersecurity", "An ninh mạng"], ["Engineering", "Kỹ thuật"], ["Other", "Khác"], ["Marketing", "Tiếp thị"], ["Finance", "Tài chính"], ["Entrepreneurship", "Khởi nghiệp"], ["Business Strategy", "Chiến lược kinh doanh"], ["Research", "Nghiên cứu"], ["Natural Science", "Khoa học tự nhiên"], ["Public Policy", "Chính sách công"], ["Debate", "Tranh biện"], ["Public Health", "Y tế công cộng"], ["Medicine", "Y học"], ["Creativity & Media", "Sáng tạo & Truyền thông"], ["Visual Arts", "Nghệ thuật thị giác"], ["Design", "Thiết kế"], ["Sustainability & Environment", "Phát triển bền vững & Môi trường"], ["Climate & Energy", "Khí hậu & Năng lượng"], ["Sustainability", "Phát triển bền vững"], ["Entrepreneurship & Innovation", "Khởi nghiệp & Đổi mới sáng tạo"], ["Education & Leadership", "Giáo dục & Lãnh đạo"], ["Education", "Giáo dục"], ["Languages", "Ngôn ngữ"], ["Select sub-category", "Chọn danh mục con"], ["Pick a category first", "Chọn danh mục trước"], ["e.g., Bản Linh Marketer 11", "Ví dụ: Bản Linh Marketer 11"], ["e.g., National Economics University", "Ví dụ: Đại học Kinh tế Quốc dân"], ["Describe your competition...", "Mô tả cuộc thi của bạn..."], ["Your competition title", "Tên cuộc thi của bạn"], ["Hosted by Your organization", "Tổ chức bởi đơn vị của bạn"], ["Your description will appear here as you type it on the left — this is exactly what applicants will read.", "Mô tả bạn nhập bên trái sẽ hiện ở đây, đúng như thí sinh sẽ thấy."], ["Location TBD", "Chưa xác định địa điểm"], ["Dates TBD", "Chưa xác định ngày"], ["Facebook URL", "URL Facebook"], ["Instagram URL", "URL Instagram"], ["Website URL", "URL trang web"], ["Change image", "Đổi ảnh"], ["Registration URL", "URL đăng ký"], ["Set up team details and add questions for the team.", "Thiết lập thông tin đội thi và thêm câu hỏi dành cho cả đội."], ["Choose what each team member needs to provide.", "Chọn thông tin từng thành viên cần cung cấp."], ["Form and event page reviewed", "Đã xem trước biểu mẫu và trang cuộc thi"], ["Review again", "Xem lại"], ["Question", "Câu hỏi"], ["Question type", "Loại câu hỏi"], ["Required", "Bắt buộc"], ["Options", "Các lựa chọn"], ["One option per line", "Mỗi lựa chọn trên một dòng"], ["Paragraph", "Đoạn văn"], ["Multiple choice", "Một lựa chọn"], ["Checkboxes", "Nhiều lựa chọn"], ["Dropdown", "Danh sách thả xuống"], ["Yes / No", "Có / Không"], ["Number", "Số"], ["Date", "Ngày"], ["Linear scale", "Thang điểm"], ["File upload", "Tải tệp lên"], ["TBD", "Chưa xác định"], ["No rounds added", "Chưa thêm vòng thi"], ["No prizes added", "Chưa thêm giải thưởng"], ["No updates yet.", "Chưa có cập nhật."], ["External registration", "Đăng ký qua liên kết ngoài"], ["Good to go ✓", "Đã xem xong ✓"], ["Closes in", "Thời gian còn lại để đăng ký"], ["Name your team and answer the team-level details.", "Đặt tên đội và trả lời các câu hỏi dành cho cả đội."], ["e.g., The Brandsmiths", "Ví dụ: The Brandsmiths"], ["e.g., Small team, loud ideas", "Ví dụ: Đội nhỏ, ý tưởng lớn"], ["Shown on your team card · 1:1 square", "Hiển thị trên thẻ đội · Ảnh vuông 1:1"], ["Drop a team cover photo", "Thả ảnh bìa của đội vào đây"], ["or browse files", "hoặc chọn tệp"], ["Profiles come across automatically — only the organizer questions need answering.", "Hồ sơ được điền tự động. Bạn chỉ cần trả lời câu hỏi của ban tổ chức."], ["Members", "Thành viên"], ["You", "Bạn"], ["Team leader", "Đội trưởng"], ["Select an option", "Chọn một mục"], ["At least 1/3 social media is required.", "Cần ít nhất 1 trong 3 liên kết mạng xã hội."], ["End date must be on or after the start date.", "Ngày kết thúc phải bằng hoặc sau ngày bắt đầu."], ["A social link is required.", "Bắt buộc có link mạng xã hội."], ["Clear every field and start over", "Xóa mọi trường và bắt đầu lại"], ["Your competition will be submitted for review. The review can take up to 12 hours; you’ll receive an email once it’s approved.", "Cuộc thi sẽ được gửi để xét duyệt. Quá trình duyệt có thể mất tới 12 giờ; bạn sẽ nhận được email khi được phê duyệt."], ["I agree to the", "Tôi đồng ý với"], ["Privacy Policy", "Chính sách quyền riêng tư"], ["Terms and Conditions", "Điều khoản và điều kiện"], [". I confirm the information is accurate, may be made public, and I’m authorized to publish this competition.", ". Tôi xác nhận thông tin là chính xác, có thể công khai và tôi có quyền đăng cuộc thi này."], ["Go Back", "Quay lại"], ["Got it", "Đã hiểu"], ["Basics", "Thông tin cơ bản"], ["Upload to Auto-fill", "Tải lên để tự động điền"], ["Drop in your poster, info PDF, Facebook post link, or paste your announcement. AI will extract the details so you only need to review.", "Tải lên poster hoặc PDF thông tin, nhập liên kết bài viết Facebook hoặc dán nội dung thông báo. AI sẽ trích xuất chi tiết để bạn kiểm tra lại."], ["Drag & drop posters or PDFs, or browse", "Kéo thả poster, PDF hoặc chọn tệp"], ["Images (PNG/JPG) and PDFs · up to 6 images + 3 PDFs", "Ảnh (PNG/JPG) và PDF · tối đa 6 ảnh + 3 PDF"], ["Facebook post or page URL", "URL bài viết hoặc trang Facebook"], ["Or paste announcement text", "Hoặc dán nội dung thông báo"], ["Paste the competition announcement, rules, timeline...", "Dán thông báo, thể lệ, lịch trình cuộc thi..."], ["AI extraction can be imperfect — you’ll be able to review and edit every field before publishing.", "Kết quả trích xuất AI có thể chưa hoàn hảo. Bạn có thể kiểm tra và chỉnh sửa từng trường trước khi đăng."], ["Skip — fill manually", "Bỏ qua — điền thủ công"], ["Auto-fill & Continue", "Tự động điền & Tiếp tục"], ["Publish the competition to copy its event link.", "Đăng cuộc thi để sao chép liên kết."], ["This is a preview. No application was sent.", "Đây là bản xem trước. Chưa có đơn đăng ký nào được gửi."], ["Competition submitted for review.", "Đã gửi cuộc thi để xét duyệt."], ["This policy applies on the live site.", "Chính sách này áp dụng trên trang chính thức."], ["Could not extract competition details. Please enter them manually.", "Không thể trích xuất thông tin cuộc thi. Vui lòng nhập thủ công."], ["Please choose an image under 1.5 MB.", "Vui lòng chọn ảnh dưới 1,5 MB."], ["Choose a PNG, JPG, WEBP or GIF image.", "Chọn ảnh PNG, JPG, WEBP hoặc GIF."]])if(!toVI.has(from))toVI.set(from,to);
  for(const [en,vi] of [["No topics yet.", "Chưa có chủ đề."], ["Enter your message", "Nhập nội dung"], ["Post topic", "Đăng chủ đề"], ["Application submitted · Team not yet confirmed", "Đã gửi form · Chưa chốt đội"], ["Your application was saved. Team confirmation is a separate step.", "Form đã được ghi. Trạng thái đội được xác nhận ở bước riêng."], ["Action", "Thao tác"], ["Your team was not selected for this round", "Đội chưa được chọn vào vòng"], ["Submissions are not available yet.", "Chưa thể nộp bài."], ["Your team advanced to this round", "Đội đã vào vòng"], ["PDF file", "Tệp PDF"], ["Only the filename is saved in this browser.", "Chỉ lưu tên tệp trên trình duyệt này."], ["Sample submissions for trying the AI assistant", "Hồ sơ có sẵn để thử trợ lý AI"], ["Memo with sufficient evidence", "Memo đủ minh chứng"], ["Memo with missing evidence", "Memo thiếu minh chứng"], ["File contents are not saved.", "Không lưu nội dung tệp."], ["Submission received.", "Đã nhận bài nộp."], ["Round schedule", "Lịch các vòng"], ["Results and feedback", "Kết quả và phản hồi"], ["The organizer has not announced an award for your team.", "BTC chưa công bố giải cho đội."], ["Rehearse the competition workflow", "Diễn tập luồng thi"], ["Rehearse submission access", "Diễn tập quyền nộp bài"], ["Rules check", "Đối chiếu thể lệ"], ["Handle issues", "Xử lý vướng mắc"], ["Check supporting evidence", "Rà minh chứng"], ["Post-competition summary", "Tổng kết sau cuộc thi"], ["Ask about the competition", "Hỏi về cuộc thi"], ["Review submissions against criteria", "Rà bài theo tiêu chí"], ["Support queue", "Hàng chờ hỗ trợ"], ["Team slogan", "Slogan đội"], ["Reset data?", "Đặt lại dữ liệu?"], ["Clear this browser’s test data and restore the original sample competition.", "Xóa dữ liệu thử trong trình duyệt này và trở về cuộc thi mẫu ban đầu."], ["Confirm reset", "Xác nhận đặt lại"], ["Preview issue report", "Xem trước báo vướng"], ["Share only the sample team status and this question. Nothing is sent externally.", "Chỉ gửi trạng thái đội mẫu và câu hỏi này. Không gửi thật."], ["Send to organizers", "Đồng ý gửi BTC"], ["No slogan entered", "chưa ghi"], ["No answer entered", "chưa điền"], ["Team members", "Thành viên"], ["Opens soon", "Sắp mở"], ["None", "Không có"], ["Pagination", "Phân trang"], ["Photo", "Ảnh"], ["Filter", "Bộ lọc"], ["Avatar", "Ảnh đại diện"], ["Copy Link", "Sao chép liên kết"], ["Tips for Winning Hackathons", "Mẹo thi hackathon"], ["Learn the top strategies from past winners to boost your chances in upcoming competitions.", "Tham khảo cách làm của các đội đã thắng để chuẩn bị tốt hơn cho cuộc thi sắp tới."], ["Read more", "Đọc thêm"], ["No quick links yet.", "Chưa có liên kết nhanh."], ["Digital Media", "Truyền thông số"], ["Neuroscience & Cognitive Science", "Khoa học thần kinh và nhận thức"], ["ESG & Green Business", "ESG và kinh doanh xanh"], ["Social Entrepreneurship", "Khởi nghiệp xã hội"], ["At least 1/3 social media is required", "Cần ít nhất một trong ba liên kết mạng xã hội"], ["A social link is required", "Bắt buộc có một liên kết mạng xã hội"], ["E.g. Each team submits one entry before the deadline. Late entries are not scored. Criteria: idea 40%, feasibility 30%, presentation 30%...", "Ví dụ: Mỗi đội nộp một bài trước hạn. Bài muộn không được chấm. Tiêu chí: ý tưởng 40%, khả thi 30%, trình bày 30%..."]]){if(!toVI.has(en))toVI.set(en,vi);if(!toEN.has(vi))toEN.set(vi,en);}
  for(const [en,vi] of [['Home page','Trang chính'],['New topic','Chủ đề mới'],['View rounds','Xem các vòng'],['Your team','Đội của bạn'],['Leadership','Lãnh đạo'],['Teamwork','Làm việc nhóm'],['Communication','Giao tiếp'],['Negotiation','Đàm phán'],['Presentation','Thuyết trình'],['Pitching','Trình bày ý tưởng'],['Storytelling','Kể chuyện'],['gray','Xám'],['pink','Hồng'],['purple','Tím'],['blue','Xanh dương'],['cyan','Xanh lơ'],['green','Xanh lá'],['yellow','Vàng'],['orange','Cam'],['red','Đỏ']]){if(!toVI.has(en))toVI.set(en,vi);if(!toEN.has(vi))toEN.set(vi,en);}
  for(const [en,vi] of [["Go to dashboard", "Vào trang quản trị"], ["Manage access", "Quản lý quyền truy cập"], ["Pool theme", "Màu giao diện khu vực đội"], ["Registration round: everyone who joins the competition takes part in this round.", "Vòng đăng ký dành cho mọi người tham gia cuộc thi."], ["Submit your work before the round deadline.", "Hãy nộp bài trước hạn của vòng thi."], ["Contact the organizer", "Liên hệ ban tổ chức"], ["Video · 3 min", "Video · 3 phút"], ["Founder Memo · A4", "Bản đề xuất · A4"], ["Logo Takeover", "Hiển thị logo nổi bật"], ["Certificate of Participation", "Giấy chứng nhận tham gia"], ["Free Workshop", "Buổi hướng dẫn miễn phí"], ["Judge Feedback", "Nhận xét từ giám khảo"], ["Registration form not yet submitted.", "Chưa gửi form đăng ký."], ["Organizer feedback:", "Nhận xét BTC:"], ["Organizer has responded", "BTC đã phản hồi"], ["Team up & apply", "Lập team & đăng ký"], ["Your own brand color", "Màu thương hiệu riêng"], ["Pinned", "Đã ghim"], ["Mark as read", "Đánh dấu là đã đọc"], ["Announcement", "Thông báo"], ["Announcement image", "Ảnh thông báo"], ["Add up to 6 JPG or PNG images.", "Thêm tối đa 6 ảnh JPG hoặc PNG."], ["Use up to 6 JPG or PNG images (250 KB each in this preview).", "Dùng tối đa 6 ảnh JPG hoặc PNG (mỗi ảnh tối đa 250 KB trong bản xem trước)."], ["No unread announcements.", "Không có thông báo chưa đọc."], ["Lead", "Trưởng nhóm"], ["LEAD", "TRƯỞNG NHÓM"], ["Pending", "Đang chờ"], ["Rejected", "Bị từ chối"], ["Show less", "Thu gọn"], ["Add your birthday", "Thêm ngày sinh"], ["Add your gender", "Thêm giới tính"], ["Add your province", "Thêm tỉnh/thành phố"], ["Pick your tribe", "Chọn nhóm cộng đồng"], ["Add a social link", "Thêm liên kết mạng xã hội"], ["Add your university", "Thêm trường đại học"], ["Write your About me", "Viết giới thiệu bản thân"], ["Show your skillsets", "Thêm kỹ năng"], ["Add a project", "Thêm dự án"], ["Add a joined or hosted competition", "Thêm cuộc thi đã tham gia hoặc tổ chức"], ["Add your CV", "Thêm CV"], ["Blockchain & Web3", "Blockchain và Web3"], ["Consulting", "Tư vấn"], ["Business Development", "Phát triển kinh doanh"], ["Sociology & Social Studies", "Xã hội học và nghiên cứu xã hội"], ["Biomedical Engineering", "Kỹ thuật y sinh"], ["Graphic & UI Design", "Thiết kế đồ họa và giao diện"], ["Renewable Energy", "Năng lượng tái tạo"], ["Product Innovation", "Đổi mới sản phẩm"], ["Delete", "Xoá"], ["Results time", "Giờ công bố kết quả"], ["hustly fills these in", "hustly tự điền các thông tin này"], ["Full name", "Họ và tên"], ["Date of birth", "Ngày sinh"], ["Province", "Tỉnh/thành phố"], ["Tribe", "Nhóm cộng đồng"], ["Invite people to the organizing team and set their permissions", "Mời người vào ban tổ chức và đặt quyền truy cập"], ["Invite an organizer", "Mời thành viên ban tổ chức"], ["Email address", "Địa chỉ email"], ["Admin", "Quản trị"], ["Write", "Chỉnh sửa"], ["Read", "Chỉ xem"], ["Send invite", "Gửi lời mời"], ["Roles", "Vai trò"], ["Account", "Tài khoản"], ["Simulated AI assistant", "Trợ lý AI mô phỏng"], ["Handle issues reported by multiple teams", "Xử lý khi nhiều đội báo vướng"], ["Group incidents without automatically confirming submissions or sending reminders.", "Gom tình huống, không tự xác nhận bài nộp hay gửi lời nhắc."], ["Summarize feedback", "Tóm tắt phản hồi"], ["Review evidence and approve follow-ups; no automatic claims about trends.", "Thấy bằng chứng và duyệt việc cần theo dõi; không tự tuyên bố xu hướng."], ["Answer:", "Câu trả lời:"], ["Not provided", "chưa điền"]]){if(!toVI.has(en))toVI.set(en,vi);if(!toEN.has(vi))toEN.set(vi,en);}
  for(const [en,vi] of [['Team size not set','Chưa đặt quy mô đội'],['Enter the question text.','Nhập nội dung câu hỏi.'],['Add at least two different options.','Thêm ít nhất hai lựa chọn khác nhau.']]){toVI.set(en,vi);toEN.set(vi,en);}
  for(const [en,vi] of [['This demo can fill fields from pasted text only. File and link extraction are not connected.','Bản này chỉ điền được từ văn bản dán vào. Chưa kết nối trích xuất tệp hoặc liên kết.'],['No empty fields matched the pasted text.','Văn bản dán vào không khớp ô trống nào.'],['Fields filled from pasted text. Review them before continuing.','Đã điền từ văn bản dán vào. Kiểm tra lại trước khi tiếp tục.']]){toVI.set(en,vi);toEN.set(vi,en);}
  toVI.set('e.g., Ideation Round','Ví dụ: Vòng ý tưởng');toVI.set('Describe this round...','Mô tả vòng thi này...');
  toVI.set('Completed step','Bước đã hoàn thành');
  for(const [en,vi] of [['Applications open in','Mở đăng ký sau'],['Contact','Liên hệ']]){if(!toVI.has(en))toVI.set(en,vi);}
  for(const [en,vi] of [['Select sub-categories','Chọn danh mục con'],['Robotics & Hardware','Robot và phần cứng'],['Cloud & DevOps','Điện toán đám mây và DevOps'],['IoT & Embedded Systems','IoT và hệ thống nhúng']])toVI.set(en,vi);
  toVI.set('e.g., Organizer','Ví dụ: Ban tổ chức');
  for(const [en,vi] of [
    ['Application Form','Form đăng ký'],['Customize event page','Tuỳ chỉnh trang cuộc thi'],['New question','Câu hỏi mới'],['Edit question','Chỉnh sửa câu hỏi'],['Default','Mặc định'],
    ['hustly form — applicants register directly on hustly. Answers, members and invitations are collected here. Choose a template on the right or add questions below.','hustly form — thí sinh đăng ký ngay trên hustly. Câu trả lời, thành viên và lời mời đều được thu thập tại đây. Chọn một mẫu bên phải hoặc thêm câu hỏi bên dưới.'],
    ['*Required: add at least one question below, or switch to an external link.','* Bắt buộc: thêm ít nhất 1 câu hỏi bên dưới, hoặc chuyển sang link ngoài.'],
    ['Required: add at least one question below, or switch to an external link.','Bắt buộc: thêm ít nhất 1 câu hỏi bên dưới, hoặc chuyển sang link ngoài.'],
    ['Add at least one question, or switch to an external link.','Thêm ít nhất một câu hỏi hoặc chuyển sang link ngoài.'],
    ['Applicants visit your event page first. Update your cover, title and description to make it yours.','Thí sinh sẽ vào trang sự kiện của bạn trước khi đăng ký. Bạn có thể đổi ảnh bìa, tiêu đề và phần giới thiệu.'],
    ['Use an external registration link. Applicants complete their form outside hustly.','Dùng link đăng ký ngoài. Thí sinh điền biểu mẫu bên ngoài hustly.'],
    ['No email is sent by this demo.','Bản demo không gửi email.'],['Check how applicants will see it first','Xem trước giao diện dành cho thí sinh']
  ])toVI.set(en,vi);
  toVI.set('This is a draft. Team matching is not open in this preview.','Đây là bản nháp. Xem trước không mở chức năng ghép đội.');
  toVI.set('Why are you applying?','Vì sao bạn đăng ký?');
  toVI.set('What do you want to build as a team?','Đội bạn muốn xây dựng điều gì?');
  for(const [en,vi] of [["Edit event page", "Chỉnh sửa trang sự kiện"], ["Appearance & colors", "Giao diện & màu sắc"], ["Accent color", "Màu chủ đạo"], ["Change cover", "Đổi ảnh bìa"], ["Upload cover", "Tải ảnh bìa lên"], ["Remove cover", "Gỡ ảnh bìa"], ["Heading font", "Phông chữ tiêu đề"], ["Sans serif", "Chữ không chân"], ["Serif", "Chữ có chân"], ["Monospace", "Chữ đều nét"], ["Entrance effect", "Hiệu ứng xuất hiện"], ["Fade", "Hiện dần"], ["Lift", "Trượt lên"], ["Background effect", "Hiệu ứng nền"], ["Plain", "Trơn"], ["Color glow", "Ánh màu"], ["Grid pattern", "Họa tiết lưới"], ["Draft appearance saved.", "Đã lưu giao diện bản nháp."], ["Enter a competition title and description.", "Nhập tên và mô tả cuộc thi."], ["This draft changed in another tab. Reload before editing again.", "Bản nháp đã đổi ở tab khác. Tải lại trước khi chỉnh sửa tiếp."], ["Could not save changes in this browser.", "Không thể lưu thay đổi trong trình duyệt này."], ["Could not read this image.", "Không thể đọc ảnh này."], ["Choose a PNG, JPG, WEBP or GIF image under 900 KB.", "Chọn ảnh PNG, JPG, WEBP hoặc GIF dưới 900 KB."], ["Open this draft in a new tab to customize it.", "Mở bản nháp trong tab mới để tùy chỉnh."]]){toVI.set(en,vi);if(!toEN.has(vi))toEN.set(vi,en);}
  for(const [en,vi] of [["One line of text", "Một dòng văn bản"], ["A longer written answer", "Câu trả lời viết dài hơn"], ["Pick one option", "Chọn một phương án"], ["Pick more than one option", "Chọn nhiều phương án"], ["Pick from a dropdown list", "Chọn từ danh sách thả xuống"], ["A yes or no answer", "Câu trả lời có hoặc không"], ["A numeric answer", "Câu trả lời dạng số"], ["Choose a date", "Chọn một ngày"], ["Choose a point on a scale", "Chọn một mức trên thang điểm"], ["CV, portfolio, slides", "CV, hồ sơ năng lực, bản trình chiếu"]])toVI.set(en,vi);
  for(const [en,vi] of [['Paste an announcement to fill matching fields. File and link extraction are not connected in this demo.','Dán nội dung thông báo để điền các ô phù hợp. Bản demo chưa đọc tệp hoặc liên kết.'],['Review any filled fields before continuing. Existing values are kept.','Hãy kiểm tra các ô được điền trước khi tiếp tục. Dữ liệu đã nhập được giữ nguyên.'],['Auto-fill competition details','Tự điền thông tin cuộc thi'],['Paste announcement text to fill matching fields.','Dán nội dung thông báo để điền các ô phù hợp.']])toVI.set(en,vi);
  toVI.set('Calendar','Lịch');toVI.set('Enter a valid date in dd/mm/yyyy format.','Nhập ngày hợp lệ theo dạng dd/mm/yyyy.');
  const bareText=value=>value.replace(/\u00a0/g,' ').normalize('NFC');
  function translate(value,element){
    if(!value)return value;
    const parts=value.match(/^(\s*(?:[♜⊞🔥⏰✦♧▧▥▤♙⚙☾‹↗＋➕←→✓🟢🔗✧☰▣ⓘ↓⚐·]\uFE0F?\s*)*)(.*?)(\s*(?:[→↗▾⌄›«*│·]\uFE0F?\s*)*)$/su);
    if(!parts)return value;
    const [,before,rawCore,after]=parts;
    const core=bareText(rawCore);
    const table=current==='vi'?toVI:toEN;
    let result=table.get(core);
    if(result===undefined&&core.startsWith('+ ')){const rest=table.get(core.slice(2));if(rest!==undefined)result='+ '+rest;}
    if(current==='vi'&&element){
      if(element.closest('.host-info-editor')){
        const infoCopy={'Competition information sections':'Các mục thông tin cuộc thi','Basic info':'Thông tin cơ bản','Team & conditions':'Đội & điều kiện','Rounds':'Vòng thi','Prizes & organizers':'Giải thưởng & BTC','Team Settings':'Cài đặt đội','Min Team Size':'Quy mô đội tối thiểu','Max Team Size':'Quy mô đội tối đa','Host Type':'Loại đơn vị tổ chức','Student Org':'CLB/Tổ chức sinh viên','Company':'Doanh nghiệp','Open To':'Đối tượng tham gia','High School Student':'Học sinh THPT','University Student':'Sinh viên đại học','Professional':'Người đi làm'};
        if(Object.hasOwn(infoCopy,core))result=infoCopy[core];
      }
      if(element.closest('.hosthead,.admin-grid,.adminnav,#dialog')&&['Feedback','Certificate'].includes(core))result=core==='Feedback'?'Góp ý':'Chứng nhận';
      if(element.closest('.host-timeline,.host-overview-metrics,.host-matrix,.host-share-modal')){
        const hostNumbers=[
          [/^(\d+\/\d+) teams submitted$/,m=>m[1]+' đội đã nộp bài'],
          [/^(\d+) days?$/,m=>m[1]+' ngày'],
          [/^(\/ \d+) teams?$/,m=>m[1]+' đội'],
          [/^(\d+) page views$/,m=>m[1]+' lượt xem trang'],
          [/^Organizers · (\d+)$/,m=>'Thành viên BTC · '+m[1]],
        ];
        for(const [re,format] of hostNumbers){const m=core.match(re);if(m){result=format(m);break;}}
      }
      const projectArea=element.closest('.project-explorer,.project-detail-shell,.project-form,.project-form-head,.activity-page');
      if(projectArea){
        const glossary={'Compact':'Thu gọn','Apply':'Ứng tuyển','Applied':'Đã ứng tuyển','Team':'Đội nhóm','Team members':'Thành viên','views':'lượt xem','comments':'bình luận','followers':'người theo dõi','Led by':'Dẫn dắt bởi','Post':'Đăng'};
        if(Object.hasOwn(glossary,core))result=glossary[core];
        if(element.closest('[data-project-choice="type"],[data-p^="draft-type:"],.project-tags')){
          const types={Product:'Sản phẩm',Volunteer:'Tình nguyện',Research:'Nghiên cứu',Creative:'Sáng tạo',Others:'Khác'};
          if(Object.hasOwn(types,core))result=types[core];
        }
      }
      if(core==='Grid'&&element.closest('.pool-page'))result='Lưới';
      if(core==='Organizer'&&element.closest('.event-contact'))result='Ban tổ chức';
      if(core==='Event page'&&element.closest('.creator-header'))result='Trang cuộc thi';
      if(core==='and'&&element.closest('.creator-term'))result='và';
      if(core==='Submission form'&&element.closest('.creator-review-bar'))result='Form đăng ký';
      if(core==='Avatar'&&element.closest('#create-basic'))result='Ảnh đại diện';
      if(core==='Open to'&&element.closest('.registration-side'))result='Đối tượng';
      else if(core==='Type'&&element.closest('.registration-side'))result='Loại hình';
      else if(core==='Find teams'&&element.closest('.tabs,.pool-tabs'))result='Các team';
      else if(core==='Completed'&&element.closest('.project-explorer'))result='Đã hoàn thành';
      else if(core==='Completed'&&element.closest('.participant-round-list,.participant-round-banner'))result='Đã xong';
      else if(core==='Upcoming'&&element.closest('.participant-round-list,.participant-round-banner'))result='Sắp tới';
      else if(core==='Event page'&&element.closest('.host-top'))result='Trang sự kiện';
    }

    if(result===undefined&&current==='vi'){
      const eventColor=core.match(/^Select color (#[a-f0-9]{6})$/i);
      if(eventColor)result='Chọn màu '+eventColor[1];
      if(element?.id==='preview-dates'&&core.includes(' → ')){
        const weekdays={Mon:'Thứ Hai',Tue:'Thứ Ba',Wed:'Thứ Tư',Thu:'Thứ Năm',Fri:'Thứ Sáu',Sat:'Thứ Bảy',Sun:'Chủ nhật'};
        const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const localized=core.split(' → ').map(x=>x==='TBD'?'Chưa xác định':x.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun),? (\d+) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?: (\d{4}))?$/,(m,w,n,c,y)=>weekdays[w]+', '+n+' thg '+(months.indexOf(c)+1)+(y?', '+y:'')));
        if(localized.join(' → ')!==core)result=localized.join(' → ');
      }
      const patterns=[
        [/^(TBD|\d{1,2}\/\d{1,2}\/\d{4}) → (TBD|\d{1,2}\/\d{1,2}\/\d{4})$/,m=>m.slice(1).map(x=>x==='TBD'?'Chưa xác định':x).join(' → ')],
        [/^Closes (\d{1,2}\/\d{1,2}\/\d{4})$/,m=>'Đóng ngày '+m[1]],
        [/^(Expand|Collapse) (.+)$/,m=>(m[1]==='Expand'?'Mở rộng':'Thu gọn')+' '+(toVI.get(m[2])||m[2])],
        [/^● Team matching · open$/,()=> '● Ghép đội · đang mở'],
        [/^Step (\d+) of (\d+)(?: · (.+))?$/,m=>'Bước '+m[1]+'/'+m[2]+(m[3]?' · '+(toVI.get(m[3])||m[3]):'')],
        [/^(\d+) teams?$/,m=>m[1]+' đội'],
        [/^([\d.,]+[KM]?) views ・ (\d+) in team matching$/,m=>m[1]+' lượt xem · '+m[2]+' đang ghép đội'],
        [/^(\d+)d left$/,m=>'Còn '+m[1]+' ngày'],
        [/^(\d+)d (\d+)h$/,m=>m[1]+' ngày '+m[2]+' giờ'],
        [/^(\d+)h (\d+)m$/,m=>m[1]+' giờ '+m[2]+' phút'],
        [/^(\d+)m$/,m=>m[1]+' phút'],
        [/^(\d+) of (\d+) complete$/,m=>'Hoàn thành '+m[1]+' / '+m[2]],
        [/^([\d.,]+) page views$/,m=>m[1]+' lượt xem trang'],
        [/^(\d+) submitted$/,m=>m[1]+' đã nộp'],
        [/^(\d+)% of teams$/,m=>m[1]+'% số đội'],
        [/^Open Round (\d+)$/,m=>'Mở vòng '+m[1]],
        [/^Round (\d+): (.+)$/,m=>'Vòng '+m[1]+': '+(toVI.get(m[2])||m[2])],
        [/^(Start|End): (.+)$/,m=>(m[1]==='Start'?'Bắt đầu':'Kết thúc')+': '+m[2]],
        [/^(\d+[\d., ]*) VND Cash Prize$/,m=>m[1]+' VND tiền thưởng'],
        [/^(\d+) members?$/,m=>m[1]+' thành viên'],
        [/^(\d+) (?:person|people)$/,m=>m[1]+' người'],
        [/^(\d+)\/(\d+) added$/,m=>'Đã thêm '+m[1]+'/'+m[2]],
        [/^Teammate (\d+)(:)?$/,m=>'Đồng đội '+m[1]+(m[2]||'')],
        [/^See (\d+) teams?$/,m=>'Xem '+m[1]+' team'],
        [/^of (\d+) teams?$/,m=>'trong '+m[1]+' team'],
        [/^Progress: step (\d+) of (\d+)$/,m=>'Tiến độ: bước '+m[1]+'/'+m[2]],
        [/^(· )?team size ([0-9–-]+)$/,m=>(m[1]||'')+'quy mô đội '+m[2]],
        [/^(\d+) bytes$/,m=>m[1]+' byte'],
        [/^(\d+) questions?$/,m=>m[1]+' câu hỏi'],
        [/^(\d+) questions? · about (\d+) min$/,m=>m[1]+' câu hỏi · khoảng '+m[2]+' phút'],
        [/^(\d+) per-person · (\d+) team questions?$/,m=>m[1]+' câu hỏi mỗi người · '+m[2]+' câu hỏi cho đội'],
        [/^A (\d+)-person team fills (\d+) answers in total, ~(\d+) min each\. Per-person questions are answered by each teammate from their own account\.$/,m=>'Đội '+m[1]+' người có tổng cộng '+m[2]+' câu trả lời, khoảng '+m[3]+' phút mỗi người. Mỗi thành viên tự trả lời câu hỏi cá nhân trên tài khoản của mình.'],
        [/^Send to (\d+) participants?$/,m=>'Gửi đến '+m[1]+' thí sinh'],
        [/^(\d+) submissions?$/,m=>m[1]+' bài nộp'],
        [/^(\d+) teams submitted$/,m=>m[1]+' đội đã nộp'],
        [/^(\d+) participants in the competition$/,m=>m[1]+' thí sinh trong cuộc thi'],
        [/^Participants & teams · Round (\d+)$/,m=>'Quản lí thí sinh/đội thi · Vòng '+m[1]],
        [/^Registration (open|closed) · (\d+) participants?$/,m=>(m[1]==='open'?'Đang mở đăng ký':'Đã đóng đăng ký')+' · '+m[2]+' thí sinh'],
        [/^Reached (.+) \(R(\d+)\)$/,m=>'Đã vào '+m[1]+' (Vòng '+m[2]+')'],
        [/^Hosted by (.+)$/,m=>'Tổ chức bởi '+m[1]],
        [/^(● .+) · in progress$/,m=>m[1]+' · đang diễn ra']
      ];
      for(const [re,format] of patterns){const m=core.match(re);if(m){result=format(m);break;}}
    }
    if(result===undefined&&current==='vi'){
      let n;
      n=core.match(/^Step (\d+) of (\d+)(?: · (.+))?$/);if(n)result='Bước '+n[1]+'/'+n[2]+(n[3]?' · '+(toVI.get(n[3])||n[3]):'');
      if(element?.closest('.project-explorer,.project-detail-shell,.project-form,.project-form-head,.activity-page')){
        const patterns=[
          [/^(\d+\/\d+) members? · (\d+) followers?$/,m=>m[1]+' thành viên · '+m[2]+' người theo dõi'],
          [/^(\d+) followers?$/,m=>m[1]+' người theo dõi'],
          [/^(\d+) roles? open$/,m=>m[1]+' vai trò đang mở'],
          [/^(TEAM|Team) \((\d+)\)$/,m=>(m[1]==='TEAM'?'ĐỘI NHÓM':'Đội nhóm')+' ('+m[2]+')'],
          [/^Milestones \((\d+)\)$/,m=>'Cột mốc ('+m[1]+')'],
          [/^Comments \((\d+)\)$/,m=>'Bình luận ('+m[1]+')'],
          [/^(\d+) days? ago$/,m=>m[1]+' ngày trước'],
          [/^(\d+) days?$/,m=>m[1]+' ngày'],
          [/^(\d+\/\d+) filled$/,m=>m[1]+' vị trí đã có người'],
          [/^Open roles: (.+)$/,m=>'Vai trò đang mở: '+m[1]],
          [/^Apply to (.+)$/,m=>'Ứng tuyển vào '+m[1]],
          [/^Step (\d+) of (\d+)(?: · (.+))?$/,m=>'Bước '+m[1]+'/'+m[2]+(m[3]?' · '+(toVI.get(m[3])||m[3]):'')],
          [/^(Type|Any duration) \((\d+)\)$/,m=>(toVI.get(m[1])||m[1])+' ('+m[2]+')'],
          [/^You’re logged in — this is what (.+) will see with your application\.$/,m=>m[1]+' sẽ thấy thông tin này khi nhận đơn ứng tuyển của bạn.'],
          [/^(.+) \((\d+) spot\)$/,m=>m[1]+' ('+m[2]+' vị trí)']
        ];
        for(const [re,format] of patterns){const m=core.match(re);if(m){result=format(m);break;}}
      }
      n=core.match(/^Showing (\d+) of (\d+) competitions?$/);
      if(n)result='Hiển thị '+(Number(n[1])?'1–'+n[1]:'0')+' trong số '+n[2]+' cuộc thi';
      n=core.match(/^Showing (\d+)[–-](\d+) of (\d+) competitions?$/);if(n)result='Hiển thị '+n[1]+'–'+n[2]+' trong số '+n[3]+' cuộc thi';
      n=core.match(/^Showing (\d+) to (\d+) of (\d+) entries$/);if(n)result='Hiển thị '+n[1]+' đến '+n[2]+' trong số '+n[3]+' mục';
      n=core.match(/^Showing (\d+)[–-](\d+) of (\d+) projects$/);if(n)result='Hiển thị '+n[1]+'–'+n[2]+' trong số '+n[3]+' dự án';
      n=core.match(/^Showing (\d+) groups? · (\d+) participants?$/);if(n)result='Hiển thị '+n[1]+' nhóm · '+n[2]+' thí sinh';

      n=core.match(/^(\d+) teams selected · (\d+) participants$/);if(n)result=n[1]+' đội đã chọn · '+n[2]+' thí sinh';
      n=core.match(/^(\d+) teams checked · select from the list below$/);if(n)result='Đã chọn '+n[1]+' đội · chọn trong danh sách bên dưới';
      n=core.match(/^(\d+)\/(\d+) teams · (none chosen|1 advanced)$/);if(n)result=n[1]+'/'+n[2]+' đội · '+(n[3]==='none chosen'?'chưa chọn':'1 đội đi tiếp');
      n=core.match(/^Advance to (.+) \((\d+)\)$/);if(n)result='Chuyển lên '+n[1]+' ('+n[2]+')';
      n=core.match(/^(\d+) finalists · (\d+)\/(\d+) awards assigned$/);if(n)result=n[1]+' đội chung kết · '+n[2]+'/'+n[3]+' giải đã chọn';
      n=core.match(/^(\d+) new$/);if(n)result=n[1]+' mới';
      n=core.match(/^(\d+) unread$/);if(n)result=n[1]+' chưa đọc';
      n=core.match(/^Round (\d+)$/);if(n)result='Vòng '+n[1];
      n=core.match(/^Round (\d+) · (.+)$/);if(n)result='Vòng '+n[1]+' · '+n[2];
      n=core.match(/^Show more \((\d+)\)$/);if(n)result='Xem thêm ('+n[1]+')';
      n=core.match(/^Drafts (\d+)$/);if(n)result='Bản nháp '+n[1];
      n=core.match(/^Posted (\d+)$/);if(n)result='Đã đăng '+n[1];
      n=core.match(/^Announcements, (\d+) unread$/);if(n)result='Thông báo, '+n[1]+' chưa đọc';
      n=core.match(/^(\d+)d left to apply$/);if(n)result='Còn '+n[1]+' ngày để ứng tuyển';
      n=core.match(/^Showing (\d+) to (\d+) of (\d+) items$/);if(n)result='Hiển thị '+n[1]+' đến '+n[2]+' trong số '+n[3]+' mục';
      n=core.match(/^(Open|Closed|Active|Completed) (\d+)$/);if(n&&element?.closest('.project-explorer'))result=(n[1]==='Completed'?'Đã hoàn thành':toVI.get(n[1]))+' '+n[2];
      n=core.match(/^Time — (Start Date|End Date|Application Start Date|Application Deadline)$/);if(n)result='Giờ — '+toVI.get(n[1]);
      if((element?.closest('.day-tile')||element?.closest('.creator-calendar-face'))){
        const monthIndex=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'].indexOf(core);
        if(monthIndex>=0)result='THG '+(monthIndex+1);
      }

      n=core.match(/^(\d+) teams? in this round$/);if(n)result=n[1]+' team trong vòng';
      n=core.match(/^(\d+) participants?$/);if(n)result=n[1]+' thí sinh';
      n=core.match(/^(\d+) rounds?$/);if(n)result=n[1]+' vòng';
      n=core.match(/^Team (\d+)\s*[–-]\s*(\d+)$/);if(n)result='Đội '+n[1]+'–'+n[2]+' người';
      n=core.match(/^Hosted by\s*$/);if(n)result='Tổ chức bởi';
    }
    if(result===undefined&&current==='en'){
      let mixed=core.match(/^Điều kiện theo cấu hình: (.+) người\.$/);if(mixed)result='Team size requirement: '+mixed[1]+' people.';
      mixed=core.match(/^Đã nhận (.+)$/);if(mixed)result='Received '+mixed[1];
      mixed=core.match(/^Đội (.+) nhận giải (.+)\.$/);if(mixed)result=mixed[1]+' won '+mixed[2]+'.';
      mixed=core.match(/^BTC (.+)$/);if(mixed&&mixed[1]==='chưa công bố giải cho đội.')result='The organizer has not announced an award for your team.';

      let n=core.match(/^(\d+) thành viên$/);if(n)result=n[1]+' members';
      n=core.match(/^(\d+) người$/);if(n)result=n[1]+' people';
    }
    if(result===undefined&&core.includes(' · ')) {
      const chunks=core.split(' · '), translated=chunks.map(c=>translate(c,element));
      if(translated.some((c,i)=>c!==chunks[i]))result=translated.join(' · ');
    }
    return result===undefined?value:before+result+after;
  }
  const originals=new WeakMap(), originalAttrs=new WeakMap();
  const attributes=['aria-label','placeholder','title','alt'];
  function localize(root){
    if(!root)return;
    const exempt='script,style,svg,.source,[data-nb-content],[data-no-i18n],.project-byline,.project-trend-row b,[contenteditable],.eventcard strong,.listcard strong,.event-title h1,.hero h1,.trendrow b,.quick-back h2,.quick-title,.event-round h4,.pool-contest-title h1,.home-organization,.project-title,.project-role-title,.host-top .row>div>b,[data-language-control],[data-language-menu]';
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(node){const p=node.parentElement;return !p||p.closest('textarea')||(p.closest(exempt)&&!p.closest('.project-detail-byline'))||p.closest('[data-no-i18n]')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}
    });
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      const old=originals.get(n); const original=old&&old.rendered===n.nodeValue?old.original:n.nodeValue;
      const v=translate(original,n.parentElement);
      const option=n.parentElement;
      if(v!==n.nodeValue&&option?.tagName==='OPTION'&&!option.hasAttribute('value'))option.setAttribute('value',option.value);
      originals.set(n,{original,rendered:v});if(v!==n.nodeValue)n.nodeValue=v;
    }
    for(const n of root.querySelectorAll('[aria-label],[placeholder],[title],[alt]')){
      if((n.closest(exempt)&&!n.closest('.project-detail-byline'))||n.closest('[data-no-i18n]')||n.matches('.quick-back [role=dialog]'))continue;
      for(const a of attributes){
        const v=n.getAttribute(a);if(v){const values=originalAttrs.get(n)||{};const old=values[a];const original=old&&old.rendered===v?old.original:v;const out=translate(original,n);values[a]={original,rendered:out};originalAttrs.set(n,values);if(out!==v)n.setAttribute(a,out);}
      }
    }
  }
  const label=()=>current==='vi'?'Đổi ngôn ngữ':'Change language';
  function customize(button){
    button.dataset.languageControl='';
    button.setAttribute('aria-label',label());
    button.setAttribute('title',label());
    button.removeAttribute('aria-expanded');
    button.removeAttribute('aria-haspopup');
    button.textContent=current==='vi'?'VI':'EN';
  }
  function sync(only){
    if(only){localize(document.querySelector(only));return;}
    document.documentElement.lang=current;
    for(const el of document.querySelectorAll('.head-icon,[data-a="home-language"],[data-a="create-language"],[data-a="pool-language"],[data-a="event-language"],[data-a="htab-lang"]')){
      if(!['EN','VI'].includes(el.textContent.trim()))continue;
      if(el.tagName==='BUTTON'){customize(el);continue;}
      const button=document.createElement('button');button.type='button';button.className=el.className+' language-trigger';customize(button);el.replaceWith(button);
    }
    const creator=document.querySelector('.creator-header .wrap > .row:last-child');
    if(creator&&!creator.querySelector('[data-language-control]')){
      const button=document.createElement('button');button.type='button';button.className='head-icon language-trigger';customize(button);creator.prepend(button);
    }
    const legacyEvent=document.querySelector('body[data-screen="event"] .event-hero .actions');
    if(!document.querySelector('[data-language-control]')&&legacyEvent){
      const button=document.createElement('button');button.type='button';button.className='head-icon language-trigger';customize(button);legacyEvent.append(button);
    }
    for(const selector of ['#header','#content','#demobar','#assistant','#dialog','#toast','.foot'])localize(document.querySelector(selector));
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-language-control]');
    if(!button)return;
    e.preventDefault();e.stopImmediatePropagation();
    current=current==='vi'?'en':'vi';
    try{localStorage.setItem(KEY,current);}catch{}
    sync();
  },true);
  window.hustlyLanguage={sync,translate,get locale(){return current;}};
})();
