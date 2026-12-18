# Kiểm thử 5 cuộc thi trên v47

Kết quả ngày 19/12/2026 tại máy thử. Một tài khoản BTC tạo bản nháp rồi xác nhận đăng qua API của Worker. Tài khoản này xử lý tất cả các vòng và công bố kết quả. 12 tài khoản đã tham gia ít nhất một cuộc thi. Bốn tài khoản khách dùng để kiểm tra ngoài đội và thử tiếp qua trình duyệt. Mọi dữ liệu là giả lập.

| Cuộc thi | Quy mô 3 đội | Vòng nhận bài | Bài hợp lệ | Trạng thái để thử tiếp |
| --- | --- | --- | ---: | --- |
| 01 · Bệ phóng thực tập | 1, 1, 1 | Hồ sơ | 3 | Mở đăng ký cá nhân |
| 02 · Thành phố không rác | 2, 3, 2 | Đề xuất, Sản phẩm | 6 | Mở đăng ký đội 2–3 người |
| 03 · Cửa hàng số | 3, 4, 3 | Năng lực, Phương án, Gọi vốn | 9 | Vòng Phương án đang nhận bài |
| 04 · Tiếng nói học đường | 2, 2, 2 | Luận cứ | 3 | Đã công bố 2 giải |
| 05 · Thiết kế dễ tiếp cận | 1, 2, 3 | Nghiên cứu, Nguyên mẫu | 6 | Mở đăng ký, kiểm thử chuyển câu hỏi cho BTC |

Cột bài hợp lệ tính trên lần chạy tự động đến hết cả 5 cuộc thi. Bản mở cho người dùng được tạo lại trên DB thử riêng, dừng ở các giai đoạn ghi trong cột cuối. Các mốc trong bộ tự động được mô phỏng bằng đồng hồ tiến trình QA, không bỏ qua kiểm tra hạn của Worker. Sau khi khởi tạo bản xem thử, giờ hệ thống chạy bình thường.

## Kết quả kiểm tra

- 15 đội, 32 lượt tham gia, gồm 15 trưởng đội và 17 lượt chấp nhận lời mời. Kiểm tra quyền thành viên, người ngoài đội, đăng ký thiếu người, thiếu câu trả lời, đăng ký trùng và nộp quá sớm.
- 9 vòng nhận 18 PDF và 9 link HTTPS, tổng cộng 27 mã biên nhận riêng. BTC thực hiện 18 lượt rà soát PDF theo vòng, 27 lượt nhận xét và gán 10 giải. Kiểm tra chưa công bố, sau công bố, quyền xem giải của đội và cấm thay đổi kết quả đã chốt.
- 336/336 kiểm tra bổ sung đã qua trong lệnh `five-contests.mjs --browser`. Bộ thử có các kiểm tra về nguồn, hồ sơ, giao diện ở độ rộng 390 px, chuyển vòng và xét duyệt của BTC. Cùng một câu hỏi về bản ghi buổi hướng dẫn có năm đáp án riêng. Các con số này chỉ phản ánh bộ dữ liệu thử.
- 103/103 ca `ai-engine` đã qua. Các bộ `ai-api`, `ai-browser`, `ai-d1`, `release-check`, 17 tập lệnh v47 và ba tập lệnh API bổ sung đều qua. `contract.mjs` yêu cầu chế độ legacy vì kỳ vọng trang chủ công khai. Trên v47 mặc định, yêu cầu chưa đăng nhập chuyển về đăng nhập đúng thiết kế.
- Chrome kiểm tra chuyển câu hỏi, phản hồi, duyệt, thu hồi trên cả năm cuộc thi và đọc lại PDF từ giao diện BTC trong cả chín vòng. Tạo, đăng ký, duyệt, nộp bài và trao giải hàng loạt sử dụng API có phiên. Các bài thử trình duyệt riêng kiểm tra từng luồng gốc của v47.
- Bộ 5 cuộc thi dùng SQLite tạm với giao diện D1 của repo. Bộ `ai-d1` chạy Worker và migration trên Miniflare D1 cục bộ. Mô hình Workers AI trực tuyến chưa được gọi. Không có phép đo tải thật, chi phí suy luận hay chất lượng trên CV thật.

## Lỗi đã tái hiện và sửa

| Trước khi sửa | Kết quả kiểm tra lại |
| --- | --- |
| Thiếu giờ mở đăng ký, chuyển BTC dù chỉ có một hạn nộp | Dùng mốc theo UTC+7, lấy lịch duy nhất và kiểm tra xung đột tài liệu |
| Nhầm kinh phí, lãng phí, phí gửi xe hoặc sĩ số với phí đăng ký | Đọc đúng lệ phí và chuyển BTC khi không có căn cứ về phụ phí |
| Hỏi giải khuyến khích nhưng nhận thông tin giải nhất | Tra đúng hạng và không khẳng định quyền lợi thiếu căn cứ |
| Hướng dẫn lặp lại khi lấy cùng dòng từ thể lệ và mô tả | Mỗi dòng trùng khớp chỉ xuất hiện một lần, vẫn giữ các phát biểu khác nhau |
| 6 vòng proposal mặc định chọn CV | Dựa vào tên và nội dung từng vòng, BTC vẫn đổi được loại hồ sơ |
| Phản hồi cũ hiện ở vòng mới khi đổi vòng chậm mạng | Bỏ kết quả đến muộn và giữ đúng phạm vi |
| Gửi một phản hồi làm mất bản nháp của câu hỏi khác | Chỉ giữ lại nháp theo đúng ID câu hỏi còn mở trong cùng hộp thư |
| Bốn bài mất 30–35 điểm vì số và động từ bị tách dòng PDF | Đã kiểm tra lại điểm và bộ lọc. Không ghép nhầm số thứ tự, điện thoại hoặc đoạn văn riêng |

## Chạy lại

Từ gốc repo, dùng Node 26 với `pdf-lib`, `playwright` và Chrome. Các mô-đun này đã có trên máy chạy phiên thử. Cấu hình PowerShell trên máy này như sau.

```powershell
$env:NODE_PATH = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
$env:HH_CHROMIUM_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe"
node --test backend/scripts/qa/ai-engine.mjs
node backend/scripts/qa/five-contests.mjs --browser
node backend/scripts/qa/five-contests.mjs --serve
```

Lệnh cuối duy trì phiên chỉ ở 127.0.0.1. Mỗi lần khởi động tạo 5 URL mới, in ra terminal và cập nhật `backend/.wrangler/qa-export/vai-thi-sinh.md` cùng `de-xuat-cua-hang-so.pdf`. Giữ nguyên tiến trình trong lúc chạy cả hai vai. Không chạy lại giữa hai đợt vì câu hỏi và phản hồi nằm trong DB tạm. Các lệnh dựng giao diện khác cũng dùng thư mục .build, nên chạy tuần tự.

## Phối hợp BTC và thí sinh

1. Dùng chat Codex khác trên cùng máy, cùng thư mục. Gửi nội dung tệp `vai-thi-sinh.md`. Dùng phiên trình duyệt độc lập với BTC. Khi chat kia báo xong đợt 1, chuyển báo cáo cho chat chính.
2. BTC dùng tài khoản thử `btc-lab` với mật khẩu `QA-only-passphrase-24`. Mở cuộc thi 05, chọn **Câu hỏi thí sinh** và **Tải lại**. Tìm câu hỏi về tủ gửi balô của `thu-01`. Trả lời riêng trước, kiểm tra câu chung rồi duyệt. Có thể dùng câu “Có tủ gửi balô miễn phí ở sảnh B, bên trái lối vào.” Chỉ trả lời riêng yêu cầu nộp muộn.
3. Nhờ chat thí sinh làm đợt 2 và gửi báo cáo trước khi thu hồi. BTC bấm **Thu hồi** rồi cho thí sinh hỏi lại. Khi chưa có nguồn nào khác, câu hỏi quay về hàng chờ.
4. Tại 03, BTC chọn quản lý đội, vòng Phương án và **Rà soát bài nộp**. Kiểm tra PDF của Bồ công anh 3 sau khi thí sinh nộp, đối chiếu bằng chứng và xác nhận trạng thái bài không bị tự chuyển vòng.

Bản thử không tự gửi tin nhắn giữa các chat. Chỉ các thao tác trong cùng cuộc thi trên cùng máy chủ mới được đồng bộ.
