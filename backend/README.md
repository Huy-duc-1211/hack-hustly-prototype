# Web cuộc thi: API và dữ liệu dùng chung

Trang chủ, đăng nhập, đăng cuộc thi, chi tiết cuộc thi và hoạt động là các trang chính của hackHustly. Tất cả dùng D1. Vai trò gắn với từng cuộc thi: người tạo là ban tổ chức, người đăng ký là thí sinh. Không có tuyển vai cố định khi mở tài khoản. Mã prototype chỉ dùng làm tài nguyên giao diện, không được xuất bản trong bản này.

Giao diện bám bản prototype v47 và dùng thương hiệu hackHustly độc lập. Các luồng đã nối dữ liệu thật:
- Khám phá, tìm/lọc, xem nhanh, trang chi tiết và đăng nhập; tài khoản có vai trò theo từng cuộc thi.
- Tạo/lưu/mở lại bản nháp, chỉnh sửa cuộc thi; lịch nhiều vòng và mở/đóng đăng ký; quy mô đội và câu hỏi đăng ký.
- Đăng ký đội và biên nhận; ban tổ chức duyệt; nộp link HTTPS hoặc PDF tối đa 1 MB ở vòng nhận bài; nhận xét và công bố kết quả.
- Thông báo trong web; khảo sát phản hồi; cấp và in chứng nhận; quản lý hồ sơ cá nhân.
- Tạo/tìm dự án, theo dõi/bình luận, ứng tuyển và duyệt theo số chỗ.
Phân quyền và deadline được kiểm tra ở máy chủ. Chưa hỗ trợ nộp độc lập ở từng vòng, vai giám khảo riêng, email, Google/khôi phục mật khẩu hoặc AI. Không dùng mật khẩu Hustlyspace hay tài liệu nhạy cảm trong đợt thử.

## Kiểm tra trước khi deploy

Dùng Node.js 24 trở lên:

```sh
cd backend
node scripts/release-check.mjs
```

Bài test mở lại cùng một cơ sở dữ liệu, dùng ba tài khoản độc lập và kiểm tra trường hợp không có quyền. Đây là SQLite local, không phải kiểm thử dịch vụ D1 đã triển khai.

## Deploy tự động từ GitHub bằng Cloudflare Workers Builds

1. Tạo một database D1 mới tên `hack-hustly-db`; không dùng lại database của phòng TEST. Ghi lại UUID.
2. Tạo Worker tên `hack-hustly-web` và kết nối đúng repo `Huy-duc-1211/hack-hustly-prototype`. Repo root: `backend`; nhánh Cloudflare đang triển khai: `feature/shared-web`. Giữ nguyên `main` và link prototype nộp bài trong lúc thử backend.
3. Trong build variables, đặt `HUSTLY_D1_DATABASE_ID` bằng UUID vừa tạo. Trong runtime secrets, đặt `AUTH_PEPPER` là chuỗi ngẫu nhiên tối thiểu 32 ký tự. Không commit giá trị secret. Phải giữ secret ổn định trên các lần deploy.
4. Nếu nhập UUID trực tiếp trong lệnh build thay vì build variable, thêm `HUSTLY_D1_DATABASE_ID=<uuid>` ngay trước lệnh `node scripts/build.mjs`. Build command: `node scripts/release-check.mjs && node scripts/build.mjs`
5. Deploy command: `npx --yes wrangler@4 d1 migrations apply DB --remote --config wrangler.generated.json && npx --yes wrangler@4 deploy --config wrangler.generated.json`
6. Kiểm tra URL Worker: `/api/health` trả `{"ok":true}`; mở `/` và `/login` và kiểm tra tạo một cuộc thi thử, tiến hành luồng bằng hai tài khoản khác nhau. Không quảng bá URL trước khi kiểm tra xong.

Hướng dẫn [kết nối GitHub trong Cloudflare Workers](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/) và [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/).

## Kiểm thử trình duyệt (dữ liệu giả, không dùng môi trường public)

Chạy từ thư mục gốc repo bằng Node 24, Playwright và Chromium:

```sh
node backend/scripts/qa/contract.mjs .
HH_CHROMIUM_PATH=/path/to/chromium node backend/scripts/qa/browser.mjs .
```

Sau khi ghép các bản sửa, chạy lại cả API và các nhóm trình duyệt trên cùng checkout:

```sh
node backend/scripts/release-check.mjs
node backend/scripts/qa/feature-contract.mjs .
node backend/scripts/qa/six-accounts.mjs .
export HH_CHROMIUM_PATH=/path/to/chromium
HH_QA_PROJECT_APPLY=1 node backend/scripts/qa/account-nav.mjs .
for name in browser upcoming-badge discovery-regression organizer-matrix organizer-edges engagement-browser; do
  node "backend/scripts/qa/$name.mjs" . || exit 1
done
node backend/scripts/qa/participant-browser.mjs
CHROMIUM_BIN="$HH_CHROMIUM_PATH" node backend/scripts/test-projects-browser.cjs
```

Các lệnh tạo dữ liệu giả trong cơ sở dữ liệu riêng; không ghi dữ liệu vào bản Cloudflare.

## Bản dùng lại nguyên giao diện prototype v47

Link gốc của prototype và nhánh `main` giữ nguyên. Worker mặc định phục vụ bản v47 làm giao diện chính ở tên miền mới: khách gặp trang đăng nhập trung tính trước; sau đăng nhập đi thẳng vào ứng dụng v47. Tệp HTML/CSS, ngôn ngữ, ảnh và phông chữ đến từ snapshot `prototype/` không chỉnh sửa. Phần JavaScript bổ sung chỉ ráp khi checksum của snapshot trùng khớp. Các thẻ mẫu giữ nguyên; hai cuộc thi TEST có sẵn sử dụng dữ liệu từ D1.

Để kiểm tra luồng đã phát hành trên dữ liệu giả, dùng:
```sh
node backend/scripts/qa/v47-routes.mjs .
HH_CHROMIUM_PATH=/path/to/chromium node backend/scripts/qa/v47-auth-browser.mjs .
```

`HUSTLY_V47_UI=stage` giữ giao diện đang chạy tại `/` và chỉ bật v47 tại `/v47/`; `HUSTLY_V47_UI=legacy` trở về giao diện Worker trước đó mà không đổi dữ liệu. Các màn còn lại của v47 không được tự động chuyển từ mô phỏng sang quy trình dữ liệu thật; chi tiết/đăng ký và một số thao tác quản lý trên hai cuộc thi TEST đã được nối rõ ràng.

Menu Account của v47 có thêm **Đăng xuất** để kết thúc phiên máy chủ. Các dự án/tuỳ chọn mẫu trên cùng trình duyệt được đọc và lưu theo tài khoản đã xác thực, không tự nhập bản nháp cũ không rõ chủ. Việc này không kết nối các thao tác mẫu với D1; dữ liệu thử của phiên nào không tự đồng bộ sang thiết bị khác.

```sh
HH_CHROMIUM_PATH=/path/to/chromium node backend/scripts/qa/v47-account-browser.mjs .
```
