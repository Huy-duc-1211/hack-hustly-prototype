# HACK@HUSTLY · Prototype web

Bản nền tương tác phục vụ bài thi HACK@HUSTLY 2026. Đây là prototype độc lập, không phải trang chính thức hoặc mã nguồn của Hustlyspace. Bản hiện tại mô phỏng các luồng cuộc thi của thí sinh và ban tổ chức; chưa phải bản Enhance hoàn chỉnh.

## Chạy trên máy

Không cần cài thư viện, thiết lập cơ sở dữ liệu hoặc khai báo khóa API. Cần Python 3 và trình duyệt.

1. Clone repo hoặc tải ZIP rồi giải nén. Mở terminal tại thư mục chứa README này.
2. Chạy:

   ```sh
   python -m http.server 8000 --directory dist
   ```

   Trên Windows có thể dùng `py -m http.server 8000 --directory dist` nếu lệnh `python` không có.
3. Mở [http://localhost:8000](http://localhost:8000). Không mở `index.html` trực tiếp qua `file://`.

## Luồng để thử

- **Ban tổ chức:** [mở trang quản trị mẫu](http://localhost:8000/?scenario=rounds&role=organizer). Có thể mở **Hướng dẫn sử dụng**, quản lý đội, vòng thi và giải thưởng.
- **Thí sinh:** [mở cuộc thi mẫu](http://localhost:8000/?scenario=rounds&role=participant). Thử xem thể lệ và đăng ký với dữ liệu giả. Sau khi thao tác ở vai khác, tải lại trang để đọc trạng thái đã lưu.
- **Tạo cuộc thi:** trên trang chủ chọn **Đăng cuộc thi**, điền thông tin, tạo form và xem trước. Xác nhận chỉ mô phỏng gửi duyệt.

Dữ liệu demo lưu cục bộ theo trình duyệt. Không dùng hồ sơ thật, không kết nối với tài khoản Hustlyspace, không gửi email/chứng nhận thật và không gọi mô hình AI thật.

## Tệp chính

- `dist/index.html`, `dist/app.js`: giao diện và luồng thao tác.
- `dist/style.css`, `dist/language.js`: giao diện và nhãn Việt/Anh.
- `dist/event-page-draft/`: trang xem/chỉnh sự kiện.
- `dist/fonts/OFL.txt`: giấy phép của phông Inter đi kèm.
