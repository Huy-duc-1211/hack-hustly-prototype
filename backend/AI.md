# Thử luồng AI trên v47

Nhánh `codex/ai-contest-workflows` dựa trên `feature/shared-web` tại `9c1792ae99f9a4516da3c2012eefb87e7bb18ffa`. Chạy các lệnh dưới đây ở thư mục gốc của repo. Khi clone trên Windows, dùng `git -c core.autocrlf=false clone …` để giữ nguyên checksum LF của snapshot. Dùng Node có `node:sqlite`. Bản kiểm thử dùng Node 26.

## Xem thử tại máy

```sh
node backend/scripts/qa/ai-preview.mjs
```

Mở URL in trong terminal. Dữ liệu riêng của bản xem thử nằm trong SQLite tạm qua bộ mô phỏng D1 của repo. Máy chủ chỉ lắng nghe ở 127.0.0.1. Mỗi lần chạy tạo một phiên và URL mới. Dừng bằng Ctrl+C. Không dùng dữ liệu cá nhân thật.

| Tài khoản thử | Thao tác |
| --- | --- |
| `demo-btc` | Mở **Câu hỏi thí sinh**, trả lời câu hỏi về xe buýt đã có sẵn. Mở **Duyệt cho câu hỏi tương tự** để kiểm tra trước khi duyệt dùng chung. |
| `demo-ts` | Mở **Hỏi về cuộc thi** để đọc phản hồi riêng. Chọn **Hồ sơ** rồi hỏi “CV tối đa mấy trang?”. |
| `demo-ts2` | Hỏi “Xe buýt đưa đón có không?” trong phạm vi toàn cuộc thi. Thử lại sau khi BTC thu hồi. |

Ba tài khoản chỉ dùng ở máy này có mật khẩu `QA-only-passphrase-24`. Dùng các hồ sơ trình duyệt riêng để thử cùng lúc. Nếu dùng chung trình duyệt, đăng xuất rồi mở lại liên kết bằng tài khoản tiếp theo.

### Tạo và rà soát cuộc thi

Mở chức năng tạo cuộc thi, bấm **Auto-fill competition details** và thử dán nội dung bên dưới. Sau đó đổi số người tối đa thành 4. Cảnh báo đối chiếu không khóa nút đăng. Các quy tắc kiểm tra biểu mẫu cũ vẫn áp dụng. BTC quyết định dùng nội dung nào làm nguồn công khai và xác nhận đăng trên màn hình có sẵn.

```text
Tên cuộc thi: Ngày hội ý tưởng sinh viên
Đơn vị tổ chức: CLB Sáng tạo
Mô tả: Tìm giải pháp giúp sinh viên làm dự án cùng nhau.
Địa điểm: Hà Nội
Mỗi đội có 1–3 thành viên.
Miễn phí tham gia.
```

Có thể nhập PDF có lớp chữ, DOCX, TXT hoặc MD. Giới hạn mỗi lần nhập là 3 tệp, 10 MB mỗi tệp, tối đa 80 trang mỗi PDF và 110.000 ký tự tổng cộng. Không có OCR hay đọc liên kết ngoài. Mở **Đối chiếu thể lệ** để sửa hoặc xóa nguồn đã lưu, chọn đúng phạm vi trước khi lưu. Chỉ lưu thông tin được phép công khai. Nếu cuộc thi đã đăng nhưng lưu nguồn thất bại, giao diện báo để BTC nhập lại nguồn. Hai thao tác này độc lập.

### Rà soát theo vòng

Trong màn hình quản lý đội, mở **Rà soát bài nộp**. Chọn vòng và loại tài liệu. BTC có thể dùng PDF đã nộp hoặc thử một tài liệu riêng. Mỗi tiêu chí nên ở một dòng, ví dụ `Kinh nghiệm dự án: 40 điểm`. Nếu không ghi trọng số, hệ thống gợi ý từ mô tả. Với vòng Hồ sơ, thử dán “Dự án giảm thời gian chờ. Tôi thiết kế màn hình đăng ký. Thời gian chờ giảm 30%.”

Điểm là tỉ lệ trọng số của các tiêu chí tìm thấy bằng chứng, chuẩn hóa về 100. Cần đọc lại bằng chứng và kiểm tra chất lượng. PDF đọc thiếu không có điểm tổng. Đây là dữ liệu hỗ trợ BTC, không làm thay đổi nhận xét, trạng thái hay kết quả thí sinh. Khi rà một PDF trong hệ thống, D1 chỉ lưu thêm điểm gợi ý và cờ kiểm tra theo biên nhận và phiên bản nguồn. Hồ sơ thử không lưu điểm. Nội dung văn bản được xử lý trên Worker, không ghi thêm bản CV vào D1. Đường dẫn bài nộp không được tự mở. Bản v47 này chưa có bài kiểm tra IQ.

Khi BTC ghi “Đường dẫn demo bắt buộc” thành một dòng không có điểm, hệ thống vẫn đối chiếu điều kiện này riêng. Điểm gợi ý giữ nguyên theo các mục có trọng số. Nếu không tìm thấy minh chứng, báo cáo hiện **Chưa đủ bằng chứng bắt buộc** và danh sách hồ sơ hiện **Cần xem lại**, kể cả khi điểm đạt 100/100.

Để kiểm tra, dùng tiêu chí “Đường dẫn demo bắt buộc: 25 điểm”. Thử lần lượt “Tài liệu tham khảo: https://example.org/paper.pdf” và “Demo tương tác: https://example.org/app”. Chỉ dòng thứ hai có căn cứ về demo. Việc nhận diện dựa trên nhãn và dạng URL. Hệ thống không mở liên kết. BTC vẫn cần kiểm tra quyền xem, nội dung và khả năng tương tác. Các vòng có tiêu chí demo hoặc yêu cầu bắt buộc cần rà lại nếu điểm được lưu từ bản cũ.

### Kho trả lời và giới hạn

- API dùng phiên, kiểm tra tài khoản, nguồn yêu cầu và quyền theo cuộc thi của Worker. Các bản mẫu giữ nguyên chế độ xem.
- Nguồn gồm cấu hình, lịch, mô tả, thể lệ theo vòng, thông báo công khai đã phát hành và phản hồi đã duyệt. Trạng thái và biên nhận chỉ lấy từ đội đã xác thực của người hỏi. Thông báo riêng không được dùng chung.
- Khi thiếu căn cứ hoặc thấy mâu thuẫn, hệ thống chuyển câu hỏi cho BTC, gộp câu trùng đang chờ theo người hỏi và phạm vi. Khi không rõ vòng, người hỏi được nhắc chọn vòng. Bấm **Tải lại** để xem phản hồi mới trong hộp thư. Không gửi email.
- BTC trả lời riêng trước, duyệt dùng chung sau. Các trường hợp có thông tin riêng, ngoại lệ hoặc thay đổi quy định sẽ bị loại theo quy tắc. BTC vẫn cần kiểm tra lại bản nháp. Hướng dẫn đã duyệt dùng trong 30 ngày theo mặc định, theo từng cuộc thi, vòng và phiên bản nguồn. BTC có thể thu hồi.
- Phiên bản cục bộ dùng bộ phân loại láng giềng gần nhất và tìm kiếm TF-IDF tiếng Việt kết hợp quy tắc trích xuất. Đây là tìm kiếm theo văn bản, có thể bỏ sót diễn đạt mới hoặc hiểu nhầm tài liệu nhiều cột.
- Bản dựng mặc định không gửi nội dung đến mô hình ngoài. Biến **lúc build** `HUSTLY_WORKERS_AI=1` thêm [binding AI](https://developers.cloudflare.com/workers-ai/configuration/bindings/) cho [Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/). Khi bật, mô hình có thể nhận văn bản khi tự điền hoặc câu hỏi cùng các đoạn được chọn. Đối với bài nộp, cần thêm lựa chọn của BTC để gửi các đoạn đã lọc. Hệ thống chỉ dùng trích dẫn có trong nguồn. Gợi ý bổ sung của mô hình không tự cộng điểm. Khi mô hình lỗi hoặc quá 8 giây sẽ dùng xử lý cục bộ. Chưa kiểm thử dịch vụ suy luận thật hoặc chi phí.
- Migration `0022_contest_ai.sql` chỉ tạo thêm bảng và chỉ mục. Không chạy trên production khi chưa được duyệt.

## Khi BTC đổi hướng dẫn

Mở **Đối chiếu thể lệ**, chọn phạm vi, sửa nguồn rồi bấm **Xem ai bị ảnh hưởng**. BTC xem câu cũ và mới, lý do theo người, quyết định xử lý bài đã nộp, chọn tài khoản và sửa nội dung trước khi gửi. Có thể chỉ lưu thể lệ. Phần này cập nhật nguồn hỏi đáp và rà bài của vòng. Các mốc trên lịch, cấu hình đăng ký và kết quả chính thức vẫn do BTC quản lý riêng.

Thí sinh mở **Hỏi về cuộc thi** để xem cập nhật, bấm **Tải lại** nếu đang ở trong hộp thư và chọn **Đã hiểu**. BTC mở lại đúng phạm vi để xem số xác nhận gần nhất. Hộp thư này hoạt động cho cả tài khoản chưa đăng ký ở cuộc thi đang công khai.

Nguồn đối chiếu gồm các phiếu, lần trả lời tự động gần nhất theo chủ đề trong 90 ngày, đội và thành viên đã nhận lời, biên nhận và tín hiệu từ lần BTC rà PDF thật. Nhật ký tự động giữ mã nguồn, người nhận, chủ đề, phiên bản và thời điểm. Không lưu toàn văn câu hỏi tự động hay bản sao CV. Chưa có bằng chứng cho người chỉ xem trang hoặc câu trả lời tự động trước migration. Việc chọn người dùng quy tắc theo chủ đề và so khớp văn bản cục bộ, có thể bỏ sót cách diễn đạt mới. BTC kiểm tra trước khi gửi.

Migration 0023_rule_impact.sql thêm bảng riêng. Chỉ chạy trên DB thử khi chưa có duyệt triển khai. Dùng pdf-lib cho dữ liệu demo và Playwright với Chromium cho kiểm thử giao diện.

```sh
node backend/scripts/qa/ai-impact.mjs
node backend/scripts/qa/ai-impact.mjs --browser
node backend/scripts/qa/ai-impact.mjs --serve
```

Lệnh cuối tạo một phiên local độc lập. Dùng hai cửa sổ đăng nhập riêng với `thu-btc` và `thu-an`, mật khẩu thử ở trên. Tại vòng Nguyên mẫu, thay nội dung cũ bằng “Bắt buộc nộp đường dẫn demo tương tác. Không chấp nhận ảnh tĩnh.” Bản xem trước có 8 tài khoản, gợi ý 6 người. Sau khi BTC duyệt gửi, An xác nhận. BTC có thể rà PDF Mây xanh theo nguồn mới. Khởi động lại lệnh để tạo dữ liệu demo mới.

## Kiểm tra

Chạy tuần tự vì các bài kiểm thử trình duyệt dùng chung thư mục build. Các lệnh không cần gửi yêu cầu đến web đang chạy.

```sh
node backend/scripts/release-check.mjs
node --test backend/scripts/qa/ai-engine.mjs
node backend/scripts/qa/ai-api.mjs .
node backend/scripts/qa/ai-browser.mjs .
node backend/scripts/qa/ai-d1.mjs
```

Bài trình duyệt dùng `playwright`, `pdf-lib`, `docx` trong đường dẫn module Node và Chrome qua `HH_CHROMIUM_PATH`. Bài D1 cục bộ dùng Miniflare 4 cùng workerd, không có thông tin xác thực Cloudflare. Có thể cài riêng bằng `npm install --prefix backend/.wrangler/qa-tools miniflare@4`. Các ca của mô hình dùng kết quả giả lập để kiểm tra lỗi, chỉ số ngoài nguồn và trích dẫn bịa.

Trình đọc PDF được tải khi cần từ `web/v47/pdfjs/`. Hai mô-đun PDF.js 5.6.205 được phân phối kèm [giấy phép Apache 2.0](web/v47/pdfjs/PDFjs-LICENSE.txt). Không thay đổi tệp trong `prototype/`.
