# PawCare Clinic — Hackathon 01 (Đề 01)

Ứng dụng quản lý lưu trú thú cưng nội bộ, Java 17 / Spring Boot 3 / Gradle / MySQL 8 và React / Vite.

## Khởi chạy

1. Từ thư mục `pawcare-clinic`, nạp dữ liệu mẫu vào MySQL bằng `mysql -u root -p`, sau đó chạy `source database/init.sql` trong MySQL CLI. Lệnh này tạo lại 9 đơn mẫu, vì vậy chỉ chạy trên cơ sở dữ liệu dùng luyện tập.
2. Trong `backend`, cung cấp biến môi trường `DB_USERNAME`, `DB_PASSWORD` qua phiên terminal. Có thể đặt `DB_URL` nếu MySQL dùng host/cổng khác. Mặc định `PAWCARE_TODAY=2026-12-20`. Chạy `gradle bootRun` (JDK 17).
3. Trong `frontend`, chạy `npm ci` và `npm run dev`. Mở http://localhost:5173. Kiểm tra backend tại http://localhost:8080/api/health.
4. Build frontend bằng `npm run build`, backend bằng `gradle build`.

## Sử dụng

- Tạo đơn, lọc theo tên/trạng thái, hủy đơn BOOKED; chọn Đổi lịch, Hoàn tất hoặc Lịch sử trong hàng tương ứng. Form đổi lịch và thanh toán xuất hiện bên dưới danh sách.
- Chọn ngày báo cáo để xem sức chứa từng loại, số đơn hoàn tất và tiền thực thu.
- API và quy tắc xem tại [docs/requirements.md](docs/requirements.md).
- Bằng chứng và phản biện mã mẫu xem tại [submission.md](submission.md).

## Kiểm chứng lại

Sau khi nạp mới đúng 9 đơn mẫu và chạy backend, từ thư mục gốc repository chạy `node scripts/verify-api.mjs`. Script gửi yêu cầu HTTP thật, xác nhận mã trạng thái và số liệu, in dòng JSON cho mỗi ca. Script thay đổi dữ liệu luyện tập. Mặc định dùng `http://localhost:8080/api`; có thể đặt `PAWCARE_API_URL` để trỏ tới instance kiểm thử.

Để kiểm tra bằng Chromium, nạp lại 9 đơn mẫu (sau ca API), bật backend/frontend rồi cài Playwright vào thư mục cache được Git ignore:

```powershell
npm install --prefix pawcare-clinic/backend/.gradle/ui-test playwright
$env:PAWCARE_CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"
node scripts/verify-ui.mjs
```

Đặt đường dẫn Chrome theo máy hoặc cài Chromium bằng Playwright. Có thể đặt `PAWCARE_UI_URL` để chọn địa chỉ giao diện và `PAWCARE_SCREENSHOT` để lưu ảnh bằng chứng. Nếu cổng backend 8080 đã được dùng, có thể chạy instance luyện tập với `--server.port=18080` và đặt `PAWCARE_BACKEND_URL=http://localhost:18080` trước khi bật Vite. Origin mặc định của UI là http://localhost:5173.
