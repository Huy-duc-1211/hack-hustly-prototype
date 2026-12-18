# HACK@HUSTLY · Prototype web

Bản nền tương tác phục vụ bài thi HACK@HUSTLY 2026. Đây là prototype độc lập, không phải trang chính thức hoặc mã nguồn của Hustlyspace. Bản hiện tại mô phỏng các luồng cuộc thi của thí sinh và ban tổ chức; chưa phải bản Enhance hoàn chỉnh.

## Chạy trên máy

Không cần cài thư viện, thiết lập cơ sở dữ liệu hoặc khai báo khóa API. Cần Python 3 và trình duyệt.

1. Clone repo hoặc tải ZIP rồi giải nén. Mở terminal tại thư mục chứa README này.
2. Chạy:

   ```sh
   python -m http.server 8000 --directory prototype
   ```

   Trên Windows có thể dùng `py -m http.server 8000 --directory prototype` nếu lệnh `python` không có.
3. Mở [http://localhost:8000](http://localhost:8000). Không mở `index.html` trực tiếp qua `file://`.

## Luồng để thử

- **Ban tổ chức:** [mở trang quản trị mẫu](http://localhost:8000/?scenario=rounds&role=organizer). Có thể mở **Hướng dẫn sử dụng**, quản lý đội, vòng thi và giải thưởng.
- **Thí sinh:** [mở cuộc thi mẫu](http://localhost:8000/?scenario=rounds&role=participant). Thử xem thể lệ và đăng ký với dữ liệu giả. Sau khi thao tác ở vai khác, tải lại trang để đọc trạng thái đã lưu.
- **Tạo cuộc thi:** trên trang chủ chọn **Đăng cuộc thi**, điền thông tin, tạo form và xem trước. Xác nhận chỉ mô phỏng gửi duyệt.

Dữ liệu demo lưu cục bộ theo trình duyệt. Không dùng hồ sơ thật, không kết nối với tài khoản Hustlyspace, không gửi email/chứng nhận thật và không gọi mô hình AI thật.

## Cấu trúc repo

- `prototype/index.html`: trang chính, mở khi truy cập bản chạy thử.
- `prototype/app.js`: các luồng cho thí sinh và ban tổ chức.
- `prototype/style.css`: bố cục, màu sắc và giao diện.
- `prototype/language.js`: nhãn và nội dung giao diện Việt/Anh.
- `prototype/event-page-draft/index.html`: trang xem trước và chỉnh trang cuộc thi.
- `prototype/prototype-cover.svg`: ảnh bìa mẫu.
- `prototype/fonts/`: phông Inter và tệp giấy phép `OFL.txt`.
