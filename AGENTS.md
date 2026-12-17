# Quy ước làm việc PawCare

- Java 17, Spring Boot 3, Gradle, MySQL 8, React 18 và Vite; API tại 8080, UI tại 5173. Giữ mặc định `PAWCARE_TODAY=2026-12-20`.
- Tên lớp, biến, cột và tệp mới bằng tiếng Anh. Tiền VND lưu bằng số nguyên; ngày dùng `LocalDate` và kiểm tra chính xác `YYYY-MM-DD`.
- Mọi kiểm tra nghiệp vụ thực hiện ở service phía server; client hiển thị lỗi JSON `{ "error": "..." }`. Không nhận giá/phí/trạng thái tính sẵn từ client.
- Thay đổi trạng thái, đổi lịch và ghi lịch sử trong một transaction. Khóa đơn khi cập nhật, khóa sức chứa theo loại chuồng trước khi đếm và ghi, tránh đặt vượt chỗ khi có yêu cầu đồng thời.
- Giữ nguyên chín đơn mẫu và `sample-agent.diff`. Không đọc, in hoặc đưa `.env` vào Git. Kiểm tra danh sách tệp staged trước khi commit, loại trừ build, cache và node_modules.
- Mỗi giai đoạn có một commit rõ nghĩa. Chỉ ghi kết quả đã chạy thực tế vào `submission.md`; ghi rõ nếu bước kiểm chứng chưa chạy được.
