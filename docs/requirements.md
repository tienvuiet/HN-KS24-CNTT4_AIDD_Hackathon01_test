# Đặc tả và trường hợp biên

## API

| Phương thức và đường dẫn | Đầu vào | Kết quả thành công |
|---|---|---|
| GET /api/stays | `petName`, `status` (tùy chọn) | 200, mảng theo id tăng dần |
| POST /api/stays | `petName`, `ownerName`, `kennelType`, `checkInDate`, `nights` | 201, đơn BOOKED |
| POST /api/stays/{id}/cancel | không | 200, đơn CANCELLED |
| POST /api/stays/{id}/reschedule | `newDate` | 200, `{stay, fee, history}` |
| GET /api/stays/{id}/history | không | 200, mảng lịch sử theo lần đổi |
| POST /api/stays/{id}/complete | `loyaltyCode` tùy chọn | 200, đơn COMPLETED |
| GET /api/reports/daily | `date` | 200, công suất và doanh thu |

## Quy tắc

- Tên thú cưng tìm theo chuỗi con không phân biệt hoa thường, trim hai đầu; kết hợp lọc trạng thái chính xác. Tham số status có giá trị ngoài ba trạng thái trả 400. UI bỏ tham số khi chọn tất cả.
- Tên bắt buộc, 1–100 ký tự sau trim. Loại SMALL/LARGE có đơn giá 200.000/250.000. Số đêm nguyên 1–30. Ngày ISO 4 chữ số năm, hợp lệ theo lịch, ngày tạo/đổi >= TODAY. Sai dữ liệu trả 400.
- Sức chứa tính theo ngày **nhận chuồng**, chỉ BOOKED, 4 đơn mỗi loại. SMALL đầy vẫn cho đặt LARGE. Đơn nhiều đêm không chiếm các ngày nhận khác.
- Không thấy ID trả 404; mọi thao tác thay trạng thái của đơn không BOOKED trả 409. Hủy giữ hàng dữ liệu. Đổi tối đa 2 lần; ngày trùng, không hợp lệ, trước TODAY trả 400; ngày nhận cũ trước TODAY, quá giới hạn hoặc hết chỗ trả 409.
- Phí tính bằng số ngày từ TODAY đến ngày cũ: >=3 miễn phí, 1–2 là 15%, 0 là 30%. Lịch sử lưu ngày cũ/mới, số ngày báo trước, phí, ngày thực hiện (TODAY). Tổng phí cộng dồn và lịch sử ghi cùng transaction.
- Hoàn tất cho phép mã trống (0), hoặc PAW10 đúng chữ hoa, >=2 đêm, giảm 10% giá gốc tối đa 100.000. Làm tròn số nguyên; mã sai/không đủ đêm trả 400. Thực thu = giá gốc + phí đổi − giảm giá. Đơn hoàn tất cũ #5 có thực thu 500.000.
- Báo cáo yêu cầu ngày ISO hợp lệ (kể cả ngày quá khứ), công suất chỉ BOOKED, doanh thu chỉ COMPLETED có ngày nhận trùng ngày yêu cầu. Không có dữ liệu thì các tổng bằng 0 và chỗ trống = 4.
- JSON sai cú pháp, sai kiểu hoặc trường bắt buộc thiếu trả 400. Mọi lỗi nghiệp vụ đều dùng JSON `error`.

## Phạm vi

Quản lý lịch lưu trú nội bộ, dữ liệu lưu bền vững MySQL, UI thao tác toàn bộ API. Không tích hợp cổng thanh toán, đăng nhập, thông báo khách hàng, lịch theo đêm hay quản lý thú y.
