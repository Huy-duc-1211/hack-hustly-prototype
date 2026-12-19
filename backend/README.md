# Web cuộc thi: API và dữ liệu dùng chung

[Thử tính năng AI trên v47 và kiểm tra bằng D1 cục bộ](AI.md)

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

## Bản demo 59531

Worker trên nhánh `feature/shared-web` dùng `worker-cloudflare.mjs` để trích văn bản từ PDF đã nộp bằng `unpdf`. Chạy `npm ci` trong `backend` trước khi đóng gói Worker. Giữ nguyên D1 và `AUTH_PEPPER` của Worker hiện có. Các migration 0022 đến 0025 bổ sung bảng, chỉ mục, view và trigger. Không chạy seed hay nhập cơ sở dữ liệu local vào Worker.

Ở giao diện v47, lịch cuộc thi mới được đặt khi bấm Tiếp. Để thử hai vòng, BTC dùng tài khoản `btc-lab` tạo `Academic AI Hackathon 2026` với hai vòng `Hồ sơ và CV` và `Nộp proposal`, bật nộp riêng từng vòng và xác nhận hai thang điểm. Sau khi đăng ký thành công, đội có thể nộp CV. BTC xác nhận điểm, chọn đội, lưu danh sách và công bố để mở proposal. Chỉ đội được chọn mới có quyền nộp tiếp. Cuộc thi đã đăng trước khi nâng cấp không được tự động đưa vào chế độ này.

Đặt biến build `HUSTLY_QUICK_FILM=0` nếu cần tạo cuộc thi mới theo lịch thông thường. Bộ kiểm thử lịch tiêu chuẩn dùng tùy chọn này. Kiểm tra `GET /api/health` trên Worker sau triển khai. Thành công trả HTTP 200 và header `X-Hustly-Build` là `59531` khi bật quay nhanh.

## Deploy tự động từ GitHub bằng Cloudflare Workers Builds

1. Nếu cài đặt lần đầu, tạo một database D1 mới tên `hack-hustly-db`; không dùng lại database của phòng TEST. Ghi lại UUID.
2. Dùng Worker `hackhustly` và kết nối đúng repo `Huy-duc-1211/hack-hustly-prototype`. Repo root: `backend`; nhánh Cloudflare đang triển khai: `feature/shared-web`. Giữ nguyên `main` và link prototype nộp bài trong lúc thử backend.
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

## Dữ liệu thật trong giao diện v47

Bản phát hành này dùng các API hiện có trên cùng tên miền cho danh sách cuộc thi, danh mục mẫu, Hoạt động, Dự án, hồ sơ và chuông/cài đặt thông báo. Luồng tạo cuộc thi từ mẫu form chữ, duyệt đội/nộp PDF/nhận xét/trao giải cũng dùng D1; không chuyển sang giao diện cũ. Database kiểm quyền từng tài khoản.

Hai migration 0011–0012 nhập đúng 13 cuộc thi mẫu và 6 dự án mẫu cho tài khoản chuyên dùng `hustly-btc3` đã được tạo trước khi triển khai. Các mẫu chỉ để xem; dữ liệu hiển thị gốc lấy từ bản ghi mẫu đã xác thực. Mẫu không xuất hiện thêm bản sao trong API danh sách chung; không đổi quyền/dữ liệu hai cuộc thi TEST hiện có. Nếu phải khởi tạo môi trường rỗng, tạo tài khoản đó bằng luồng đăng ký rồi chạy `backend/seeds/v47-samples.sql` riêng. Không dùng lại mật khẩu, dữ liệu thử hoặc thông tin cá nhân của môi trường khác.

Kiểm tra từ gốc repo:
```sh
node backend/scripts/build-v47-seed.mjs --check
node backend/scripts/qa/v47-mine.mjs .
node backend/scripts/qa/v47-sample-catalog.mjs .
export HH_CHROMIUM_PATH=/path/to/chromium
for name in v47-auth-browser v47-account-browser v47-catalog-browser v47-creator-real v47-host-actions v47-notification-db; do
  node "backend/scripts/qa/$name.mjs" . || exit 1
done
```

Chỉ dùng dữ liệu thử; chưa có gửi email, lưu ảnh dự án, mốc dự án, công cụ nộp riêng nhiều vòng, hay mọi kiểu câu hỏi đăng ký. Giao diện hiển thị rõ những thao tác chưa được hỗ trợ, không ghi thành công giả.
