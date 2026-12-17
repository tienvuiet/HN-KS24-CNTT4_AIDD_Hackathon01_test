# PHIẾU NỘP BÀI – HACKATHON 01 (150 PHÚT)

- **Mã đề:** 01
- **Họ và tên:** Chưa cung cấp trong buổi luyện tập
- **Lớp:** HN-KS24-CNTT4 (theo tên repository được cung cấp)
- **Link repository GitHub:** https://github.com/tienvuiet/HN-KS24-CNTT4_AIDD_Hackathon01_test
- **Hệ điều hành:** Windows 11
- **Phiên bản:** Java 17.0.20.1 (Eclipse Adoptium), Gradle 8.14.3, Spring Boot 3.3.5, MySQL 8.0.44, Node.js 22.18.0, npm 10.9.3, React 18.3.1, Vite 5.4.21.

## 1. Quy trình AI-Driven và tài liệu

- [AGENTS.md](AGENTS.md) — quy ước cụ thể về công nghệ, tên tiếng Anh, tiền nguyên, ngày ISO, xử lý lỗi, transaction/khóa sức chứa, Git và bí mật.
- [docs/requirements.md](docs/requirements.md) — đặc tả API, đầu vào/đầu ra, quy tắc, trường hợp biên và phạm vi.
- [docs/plan.md](docs/plan.md) — kế hoạch theo từng bước có tiêu chí xác nhận.
- [README.md](README.md) — hướng dẫn chạy với MySQL và tái lập kiểm chứng.
- [scripts/verify-api.mjs](scripts/verify-api.mjs), [scripts/verify-ui.mjs](scripts/verify-ui.mjs) — script kiểm chứng API HTTP thật và thao tác Chromium thật, có assertion và đầu vào cụ thể.

Buổi luyện tập sử dụng Codex theo yêu cầu người dùng. Khởi tạo commit gốc trước khi thay đổi, đặc tả trước khi lập trình, thực hiện backend/MySQL rồi React, chạy xây dựng và kiểm chứng API/UI, rà soát Git. Qua kiểm chứng đã phát hiện cổng 8080 và 8081 bị ứng dụng khác sử dụng, chuyển instance kiểm thử sang 18080, và sửa yêu cầu favicon 404 phát hiện trong console Chromium. Mã sản phẩm vẫn mặc định 8080/5173.

## Môi trường kiểm chứng thực tế

Chạy ngày 17/12/2026 trên một instance MySQL 8.0.44 riêng (localhost:3307), nạp `pawcare-clinic/database/init.sql` đúng 9 đơn mẫu trước mỗi lượt kiểm thử. Backend là JAR từ `gradle build`, chạy cổng 18080 với `PAWCARE_TODAY=2026-12-20`. Frontend Vite tại http://localhost:5173, proxy `PAWCARE_BACKEND_URL=http://127.0.0.1:18080`.

Lệnh chạy API từ thư mục repository:

```powershell
$env:PAWCARE_API_URL="http://localhost:18080/api"
node scripts/verify-api.mjs
```

Các dòng JSON dưới đây được lấy trực tiếp từ stdout của lần chạy cuối, mỗi dòng chứa tên ca, phương thức, đầu vào, HTTP status và kết quả so khớp bằng assertion. Một số kết quả thành công được script chọn các thuộc tính quan trọng để đọc thuận tiện. Mọi giá trị tiền trong API là VND.

## 2. Bằng chứng chạy thật – Vấn đề 1

```jsonl
{"label":"Health","input":{"method":"GET","path":"/health"},"status":200,"output":{"ok":true,"today":"2026-12-20"}}
{"label":"9 seed stays in ID order","input":{"method":"GET","path":"/stays"},"status":200,"output":[{"id":1,"petName":"Milo","status":"BOOKED"},{"id":2,"petName":"Bong","status":"BOOKED"},{"id":3,"petName":"Lucky","status":"BOOKED"},{"id":4,"petName":"Kiki","status":"CANCELLED"},{"id":5,"petName":"Max","status":"COMPLETED"},{"id":6,"petName":"Su","status":"BOOKED"},{"id":7,"petName":"Bi","status":"BOOKED"},{"id":8,"petName":"Na","status":"BOOKED"},{"id":9,"petName":"Xoai","status":"BOOKED"}]}
{"label":"Trim and case-insensitive name","input":{"method":"GET","path":"/stays?petName=%20mIlO%20"},"status":200,"output":[{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}]}
{"label":"Substring and status combination","input":{"method":"GET","path":"/stays?petName=il&status=BOOKED"},"status":200,"output":[{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}]}
{"label":"Status COMPLETED","input":{"method":"GET","path":"/stays?status=COMPLETED"},"status":200,"output":[{"id":5,"petName":"Max","ownerName":"Do Hai Nam","kennelType":"LARGE","checkInDate":"2026-12-15","nights":2,"totalPrice":500000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":500000}]}
{"label":"Invalid status","input":{"method":"GET","path":"/stays?status=INVALID"},"status":400,"output":{"error":"Trạng thái không hợp lệ"}}
{"label":"Empty explicit status","input":{"method":"GET","path":"/stays?status="},"status":400,"output":{"error":"Trạng thái không hợp lệ"}}
{"label":"Create SMALL","input":{"method":"POST","path":"/stays","body":{"petName":" TestPet ","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2}},"status":201,"output":{"id":10,"petName":"TestPet","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}}
{"label":"Empty name","input":{"method":"POST","path":"/stays","body":{"petName":"  ","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2}},"status":400,"output":{"error":"Tên thú cưng phải có từ 1 đến 100 ký tự"}}
{"label":"Empty owner","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2}},"status":400,"output":{"error":"Tên chủ nuôi phải có từ 1 đến 100 ký tự"}}
{"label":"Invalid kennel","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"MEDIUM","checkInDate":"2026-12-24","nights":2}},"status":400,"output":{"error":"Loại chuồng không hợp lệ"}}
{"label":"Impossible date","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-02-31","nights":2}},"status":400,"output":{"error":"Ngày lịch không hợp lệ"}}
{"label":"Wrong format","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-2","nights":2}},"status":400,"output":{"error":"Ngày phải có định dạng YYYY-MM-DD"}}
{"label":"Past date","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-19","nights":2}},"status":400,"output":{"error":"Ngày nhận chuồng không được trước TODAY"}}
{"label":"Zero nights","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-24","nights":0}},"status":400,"output":{"error":"Số đêm phải là số nguyên từ 1 đến 30"}}
{"label":"31 nights","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-24","nights":31}},"status":400,"output":{"error":"Số đêm phải là số nguyên từ 1 đến 30"}}
{"label":"Fractional nights","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-24","nights":1.5}},"status":400,"output":{"error":"Số đêm phải là số nguyên từ 1 đến 30"}}
{"label":"String nights","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-24","nights":"2"}},"status":400,"output":{"error":"Số đêm phải là số nguyên từ 1 đến 30"}}
{"label":"Full SMALL capacity","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-26","nights":2}},"status":409,"output":{"error":"Ngày đã đủ 4 chuồng SMALL"}}
{"label":"LARGE on full SMALL date","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"LARGE","checkInDate":"2026-12-26","nights":1}},"status":201,"output":{"id":11,"petName":"TestPet","kennelType":"LARGE","checkInDate":"2026-12-26","nights":1,"totalPrice":250000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}}
{"label":"Cancel booked stay","input":{"method":"POST","path":"/stays/10/cancel"},"status":200,"output":{"id":10,"petName":"TestPet","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}}
{"label":"Cancelled row still present","input":{"method":"GET","path":"/stays?petName=TestPet&status=CANCELLED"},"status":200,"output":[{"id":10,"petName":"TestPet","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}]}
{"label":"Cancel already cancelled","input":{"method":"POST","path":"/stays/4/cancel"},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Cancel completed","input":{"method":"POST","path":"/stays/5/cancel"},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Cancel missing","input":{"method":"POST","path":"/stays/9999/cancel"},"status":404,"output":{"error":"Không tìm thấy đơn lưu trú"}}
```

## 3. Bằng chứng chạy thật – Vấn đề 2

```jsonl
{"label":"Target SMALL capacity full","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-12-26"}},"status":409,"output":{"error":"Ngày đã đủ 4 chuồng SMALL"}}
{"label":"Same date","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-12-25"}},"status":400,"output":{"error":"Ngày mới phải khác ngày nhận hiện tại"}}
{"label":"Past new date","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-12-19"}},"status":400,"output":{"error":"Ngày nhận chuồng không được trước TODAY"}}
{"label":"Impossible new date","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-02-31"}},"status":400,"output":{"error":"Ngày lịch không hợp lệ"}}
{"label":"Invalid new date format","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-1-01"}},"status":400,"output":{"error":"Ngày phải có định dạng YYYY-MM-DD"}}
{"label":"Free first change","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-12-27"}},"status":200,"output":{"stay":{"id":1,"petName":"Milo","kennelType":"SMALL","checkInDate":"2026-12-27","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":1,"totalFee":0,"discount":0,"finalAmount":null},"fee":0,"history":[{"id":1,"sequenceNumber":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"changedOn":"2026-12-20"}]}}
{"label":"Free second change","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-12-28"}},"status":200,"output":{"stay":{"id":1,"petName":"Milo","kennelType":"SMALL","checkInDate":"2026-12-28","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":2,"totalFee":0,"discount":0,"finalAmount":null},"fee":0,"history":[{"id":1,"sequenceNumber":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"changedOn":"2026-12-20"},{"id":2,"sequenceNumber":2,"oldDate":"2026-12-27","newDate":"2026-12-28","daysBefore":7,"fee":0,"changedOn":"2026-12-20"}]}}
{"label":"Third change rejected","input":{"method":"POST","path":"/stays/1/reschedule","body":{"newDate":"2026-12-29"}},"status":409,"output":{"error":"Đã đạt giới hạn 2 lần đổi lịch"}}
{"label":"15% fee, 2 days before","input":{"method":"POST","path":"/stays/2/reschedule","body":{"newDate":"2026-12-29"}},"status":200,"output":{"stay":{"id":2,"petName":"Bong","kennelType":"SMALL","checkInDate":"2026-12-29","nights":3,"totalPrice":600000,"status":"BOOKED","rescheduleCount":1,"totalFee":90000,"discount":0,"finalAmount":null},"fee":90000,"history":[{"id":3,"sequenceNumber":1,"oldDate":"2026-12-22","newDate":"2026-12-29","daysBefore":2,"fee":90000,"changedOn":"2026-12-20"}]}}
{"label":"30% fee on same day, LARGE capacity separate","input":{"method":"POST","path":"/stays/3/reschedule","body":{"newDate":"2026-12-26"}},"status":200,"output":{"stay":{"id":3,"petName":"Lucky","kennelType":"LARGE","checkInDate":"2026-12-26","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":1,"totalFee":150000,"discount":0,"finalAmount":null},"fee":150000,"history":[{"id":4,"sequenceNumber":1,"oldDate":"2026-12-20","newDate":"2026-12-26","daysBefore":0,"fee":150000,"changedOn":"2026-12-20"}]}}
{"label":"Cancelled stays cannot change","input":{"method":"POST","path":"/stays/4/reschedule","body":{"newDate":"2026-12-29"}},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Completed stays cannot change","input":{"method":"POST","path":"/stays/5/reschedule","body":{"newDate":"2026-12-29"}},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Missing stay","input":{"method":"POST","path":"/stays/9999/reschedule","body":{"newDate":"2026-12-29"}},"status":404,"output":{"error":"Không tìm thấy đơn lưu trú"}}
{"label":"History persisted for Milo","input":{"method":"GET","path":"/stays/1/history"},"status":200,"output":[{"id":1,"sequenceNumber":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"changedOn":"2026-12-20"},{"id":2,"sequenceNumber":2,"oldDate":"2026-12-27","newDate":"2026-12-28","daysBefore":7,"fee":0,"changedOn":"2026-12-20"}]}
{"label":"History persisted for Bong","input":{"method":"GET","path":"/stays/2/history"},"status":200,"output":[{"id":3,"sequenceNumber":1,"oldDate":"2026-12-22","newDate":"2026-12-29","daysBefore":2,"fee":90000,"changedOn":"2026-12-20"}]}
{"label":"Missing history","input":{"method":"GET","path":"/stays/9999/history"},"status":404,"output":{"error":"Không tìm thấy đơn lưu trú"}}
{"label":"One-day advance case","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-21","nights":2}},"status":201,"output":{"id":12,"petName":"TestPet","kennelType":"SMALL","checkInDate":"2026-12-21","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}}
{"label":"15% one day before","input":{"method":"POST","path":"/stays/12/reschedule","body":{"newDate":"2026-12-20"}},"status":200,"output":{"stay":{"id":12,"petName":"TestPet","kennelType":"SMALL","checkInDate":"2026-12-20","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":1,"totalFee":60000,"discount":0,"finalAmount":null},"fee":60000,"history":[{"id":5,"sequenceNumber":1,"oldDate":"2026-12-21","newDate":"2026-12-20","daysBefore":1,"fee":60000,"changedOn":"2026-12-20"}]}}
{"label":"Accumulate 15% + 30%","input":{"method":"POST","path":"/stays/12/reschedule","body":{"newDate":"2026-12-23"}},"status":200,"output":{"stay":{"id":12,"petName":"TestPet","kennelType":"SMALL","checkInDate":"2026-12-23","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":2,"totalFee":180000,"discount":0,"finalAmount":null},"fee":120000,"history":[{"id":5,"sequenceNumber":1,"oldDate":"2026-12-21","newDate":"2026-12-20","daysBefore":1,"fee":60000,"changedOn":"2026-12-20"},{"id":6,"sequenceNumber":2,"oldDate":"2026-12-20","newDate":"2026-12-23","daysBefore":0,"fee":120000,"changedOn":"2026-12-20"}]}}
```

Kiểm tra bổ sung đơn cũ đã quá ngày nhận và đúng mốc báo trước 3 ngày bằng hai fixture SQL chỉ trong instance kiểm thử. Truy vấn SQL sau các ca HTTP chứng minh lịch sử và trạng thái được lưu bền vững, gồm các đơn đã hủy và hoàn tất.

```text
INSERT INTO stays (id,pet_name,owner_name,kennel_type,check_in_date,nights,total_price,status) VALUES (100,'Overdue','Fixture','SMALL','2026-12-19',2,400000,'BOOKED'), (101,'ExactThree','Fixture','LARGE','2026-12-23',2,500000,'BOOKED');
{"input":{"method":"POST","path":"/stays/100/reschedule","body":{"newDate":"2026-12-24"}},"status":409,"output":{"error":"Đơn đã quá ngày nhận chuồng"}}
{"input":{"method":"POST","path":"/stays/101/reschedule","body":{"newDate":"2026-12-24"}},"status":200,"output":{"stay":{"id":101,"petName":"ExactThree","ownerName":"Fixture","kennelType":"LARGE","checkInDate":"2026-12-24","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":1,"totalFee":0,"discount":0,"finalAmount":null},"fee":0,"history":[{"id":7,"sequenceNumber":1,"oldDate":"2026-12-23","newDate":"2026-12-24","daysBefore":3,"fee":0,"changedOn":"2026-12-20"}]}}
SELECT id,pet_name,status,check_in_date,reschedule_count,total_fee,discount,final_amount FROM stays WHERE id IN (1,2,3,10,11,12,13,100,101) ORDER BY id; SELECT stay_id,sequence_number,old_date,new_date,days_before,fee,changed_on FROM reschedule_logs ORDER BY id;
id	pet_name	status	check_in_date	reschedule_count	total_fee	discount	final_amount
1	Milo	BOOKED	2026-12-28	2	0	0	NULL
2	Bong	COMPLETED	2026-12-29	1	90000	60000	630000
3	Lucky	BOOKED	2026-12-26	1	150000	0	NULL
10	TestPet	CANCELLED	2026-12-24	0	0	0	NULL
11	TestPet	COMPLETED	2026-12-26	0	0	0	250000
12	TestPet	BOOKED	2026-12-23	2	180000	0	NULL
13	TestPet	COMPLETED	2026-12-30	0	0	100000	7400000
100	Overdue	BOOKED	2026-12-19	0	0	0	NULL
101	ExactThree	BOOKED	2026-12-24	1	0	0	NULL
stay_id	sequence_number	old_date	new_date	days_before	fee	changed_on
1	1	2026-12-25	2026-12-27	5	0	2026-12-20
1	2	2026-12-27	2026-12-28	7	0	2026-12-20
2	1	2026-12-22	2026-12-29	2	90000	2026-12-20
3	1	2026-12-20	2026-12-26	0	150000	2026-12-20
12	1	2026-12-21	2026-12-20	1	60000	2026-12-20
12	2	2026-12-20	2026-12-23	0	120000	2026-12-20
101	1	2026-12-23	2026-12-24	3	0	2026-12-20
```

## 4. Bằng chứng chạy thật – Vấn đề 3

```jsonl
{"label":"Invalid loyalty code","input":{"method":"POST","path":"/stays/2/complete","body":{"loyaltyCode":"BAD"}},"status":400,"output":{"error":"Mã PAW10 chỉ áp dụng cho đơn từ 2 đêm; mã khác không hợp lệ"}}
{"label":"PAW10 requires 2 nights","input":{"method":"POST","path":"/stays/6/complete","body":{"loyaltyCode":"PAW10"}},"status":400,"output":{"error":"Mã PAW10 chỉ áp dụng cho đơn từ 2 đêm; mã khác không hợp lệ"}}
{"label":"Complete with PAW10 and reschedule fee","input":{"method":"POST","path":"/stays/2/complete","body":{"loyaltyCode":"PAW10"}},"status":200,"output":{"id":2,"petName":"Bong","kennelType":"SMALL","checkInDate":"2026-12-29","nights":3,"totalPrice":600000,"status":"COMPLETED","rescheduleCount":1,"totalFee":90000,"discount":60000,"finalAmount":630000}}
{"label":"Cancel completed after payment","input":{"method":"POST","path":"/stays/2/cancel"},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Change completed after payment","input":{"method":"POST","path":"/stays/2/reschedule","body":{"newDate":"2026-12-30"}},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Complete twice","input":{"method":"POST","path":"/stays/2/complete","body":{}},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Complete cancelled","input":{"method":"POST","path":"/stays/4/complete","body":{}},"status":409,"output":{"error":"Chỉ thao tác được với đơn BOOKED"}}
{"label":"Complete missing","input":{"method":"POST","path":"/stays/9999/complete","body":{}},"status":404,"output":{"error":"Không tìm thấy đơn lưu trú"}}
{"label":"Complete without code","input":{"method":"POST","path":"/stays/11/complete"},"status":200,"output":{"id":11,"petName":"TestPet","kennelType":"LARGE","checkInDate":"2026-12-26","nights":1,"totalPrice":250000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":250000}}
{"label":"30 night LARGE","input":{"method":"POST","path":"/stays","body":{"petName":"TestPet","ownerName":"TestOwner","kennelType":"LARGE","checkInDate":"2026-12-30","nights":30}},"status":201,"output":{"id":13,"petName":"TestPet","kennelType":"LARGE","checkInDate":"2026-12-30","nights":30,"totalPrice":7500000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"discount":0,"finalAmount":null}}
{"label":"PAW10 maximum discount","input":{"method":"POST","path":"/stays/13/complete","body":{"loyaltyCode":"PAW10"}},"status":200,"output":{"id":13,"petName":"TestPet","kennelType":"LARGE","checkInDate":"2026-12-30","nights":30,"totalPrice":7500000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"discount":100000,"finalAmount":7400000}}
{"label":"Report Dec 29","input":{"method":"GET","path":"/reports/daily?date=2026-12-29"},"status":200,"output":{"date":"2026-12-29","small":{"used":0,"available":4,"total":4},"large":{"used":0,"available":4,"total":4},"completedCount":1,"totalPrice":600000,"totalFee":90000,"discount":60000,"finalAmount":630000}}
{"label":"Report Dec 26","input":{"method":"GET","path":"/reports/daily?date=2026-12-26"},"status":200,"output":{"date":"2026-12-26","small":{"used":4,"available":0,"total":4},"large":{"used":1,"available":3,"total":4},"completedCount":1,"totalPrice":250000,"totalFee":0,"discount":0,"finalAmount":250000}}
{"label":"Historical completed seed Max","input":{"method":"GET","path":"/reports/daily?date=2026-12-15"},"status":200,"output":{"date":"2026-12-15","small":{"used":0,"available":4,"total":4},"large":{"used":0,"available":4,"total":4},"completedCount":1,"totalPrice":500000,"totalFee":0,"discount":0,"finalAmount":500000}}
{"label":"Empty report date","input":{"method":"GET","path":"/reports/daily?date=2027-01-01"},"status":200,"output":{"date":"2027-01-01","small":{"used":0,"available":4,"total":4},"large":{"used":0,"available":4,"total":4},"completedCount":0,"totalPrice":0,"totalFee":0,"discount":0,"finalAmount":0}}
{"label":"Missing report date","input":{"method":"GET","path":"/reports/daily"},"status":400,"output":{"error":"Ngày phải có định dạng YYYY-MM-DD"}}
{"label":"Invalid report format","input":{"method":"GET","path":"/reports/daily?date=2026-1-01"},"status":400,"output":{"error":"Ngày phải có định dạng YYYY-MM-DD"}}
{"label":"Impossible report date","input":{"method":"GET","path":"/reports/daily?date=2026-02-31"},"status":400,"output":{"error":"Ngày lịch không hợp lệ"}}
{"label":"Valid early calendar date","input":{"method":"GET","path":"/reports/daily?date=0001-01-01"},"status":200,"output":{"date":"0001-01-01","small":{"used":0,"available":4,"total":4},"large":{"used":0,"available":4,"total":4},"completedCount":0,"totalPrice":0,"totalFee":0,"discount":0,"finalAmount":0}}
{"label":"Year zero is invalid","input":{"method":"GET","path":"/reports/daily?date=0000-01-01"},"status":400,"output":{"error":"Năm phải từ 0001 đến 9999"}}
```

Kiểm tra đồng thời 5 yêu cầu tạo đơn SMALL cùng ngày và xác nhận báo cáo chỉ có 4 chỗ BOOKED.

```text
{"label":"5 concurrent creates for SMALL","input":{"method":"POST","path":"/stays","bodies":[{"petName":"Concurrent0","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-31","nights":1},{"petName":"Concurrent1","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-31","nights":1},{"petName":"Concurrent2","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-31","nights":1},{"petName":"Concurrent3","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-31","nights":1},{"petName":"Concurrent4","ownerName":"TestOwner","kennelType":"SMALL","checkInDate":"2026-12-31","nights":1}]},"statuses":[201,201,201,201,409]}
{"label":"Capacity remains exactly four","input":{"method":"GET","path":"/reports/daily?date=2026-12-31"},"status":200,"output":{"date":"2026-12-31","small":{"used":4,"available":0,"total":4},"large":{"used":0,"available":4,"total":4},"completedCount":0,"totalPrice":0,"totalFee":0,"discount":0,"finalAmount":0}}
PASS: 66 assertions/cases
```

### Kiểm chứng UI React

Nạp lại đúng 9 đơn mẫu. Chạy Chromium bằng `node scripts/verify-ui.mjs`, thao tác các form, nút, bộ lọc, lịch sử, thanh toán và báo cáo trên giao diện thực. Script xác nhận response HTTP thành công, nội dung trên DOM và tải lại trang, đồng thời kiểm tra lỗi console và uncaught exception.

```text
PASS: Loaded 9 seed rows from MySQL
PASS: Name filter with surrounding whitespace and status filter
PASS: Created LARGE 2 nights, 500.000 VND
PASS: Cancelled and retained row
PASS: Rescheduled Milo, history and new date still present after reload
PASS: Bong: fee 90.000, PAW10 discount 60.000, final amount 630.000
PASS: Dec 29 report displays fee, discount and collected revenue
PASS: Completed stay retains reschedule history
PASS: Dec 26 report displays SMALL 4/4, LARGE 0/4
PASS: Payment and cancellation persist after reload
PASS: No browser console errors or uncaught exceptions
```

![Giao diện thực tế sau khi hoàn tất Bong, mở lịch sử đổi và báo cáo ngày 2026-12-29](docs/ui-verification.png)

## 5. Phản biện mã agent – Vấn đề 4 (`sample-agent.diff`)

| STT | Vị trí / đoạn mã lỗi | Hậu quả thực tế | Cách sửa đúng |
|---|---|---|---|
| 1 | Dòng 9–12, hunk `cancelStay`: agent xóa điều kiện `if (stay.getStatus() != StayStatus.BOOKED)` và luôn gọi `stay.setStatus(CANCELLED)`. | Đơn #4 đã hủy vẫn trả thành công khi hủy lần nữa, đơn #5 COMPLETED có thể bị chuyển thành CANCELLED. Dữ liệu thanh toán và báo cáo doanh thu của đơn hoàn tất biến mất khỏi tập thống kê COMPLETED. Vi phạm trạng thái và tính nhất quán tài chính. | Sau khi tìm đơn (không tồn tại trả 404), kiểm tra trạng thái BOOKED và trả 409 nếu CANCELLED/COMPLETED. Chỉ cập nhật status, giữ hàng dữ liệu; khóa đơn và thực hiện transaction. |
| 2 | Dòng 27–29: `countByCheckInDateAndStatus(newDate, StayStatus.BOOKED)` đếm tất cả loại chuồng nhưng dùng `MAX_CAPACITY_PER_TYPE`. | Ngày 26/12 có 4 SMALL và 0 LARGE, agent từ chối sai Lucky LARGE dù vẫn còn 4 chỗ LARGE. Nếu 2 SMALL và 2 LARGE thì cả hai loại bị báo đầy khi mỗi loại còn 2 chỗ. | Đếm theo ngày nhận, **kennelType của đơn**, trạng thái BOOKED, so với 4. Khóa sức chứa của loại chuồng trong transaction trước khi đếm và lưu để tránh vượt chỗ ở yêu cầu đồng thời. |
| 3 | Dòng 32–35: `ChronoUnit.DAYS.between(stay.getCheckInDate(), newDate)` dùng khoảng cách giữa hai ngày đặt thay vì số ngày báo trước từ TODAY. | Lucky nhận ngày 20/12, dời sang 26/12: agent tính 6 ngày và miễn phí, đúng là 0 ngày báo trước → 150.000. Milo ngày 25/12 dời sang 27/12: agent tính 2 ngày, thu sai 60.000, đúng là 5 ngày báo trước → miễn phí. Bong ngày 22/12 dời sang 29/12: đúng phí 90.000 nhưng agent miễn phí. Đơn đã quá ngày nhận có thể được đổi. | Tính `ChronoUnit.DAYS.between(today, stay.getCheckInDate())` trước khi cập nhật ngày. Dưới 0 trả 409, 0 thu 30%, 1–2 thu 15%, từ 3 miễn phí. Làm tròn VND bằng số nguyên, cộng vào totalFee. |

Các thiếu sót liên quan trong phương thức đổi lịch cần sửa đồng thời: dòng 17 mới chỉ parse ngày, cần chặn ngày mới trước TODAY hoặc trùng ngày cũ (400). Dòng 41 trả `List.of()` nên lịch sử luôn rỗng, phải INSERT bản ghi lịch sử mỗi lần đổi, gồm ngày cũ/mới, số ngày báo trước, phí và ngày thực hiện. Toàn bộ cập nhật đơn và lịch sử phải nằm trong cùng transaction; response trả danh sách lịch sử thật, thêm API xem lịch sử. Các chỉnh sửa đúng được áp dụng trong service và repository của bài làm. File `sample-agent.diff` giữ nguyên từ commit gốc.

## 6. Rà soát thay đổi, build React và lịch sử Git

### Backend build thực tế

```text
To honour the JVM settings for this build a single-use Daemon process will be forked. For more on this, please refer to https://docs.gradle.org/8.14.3/userguide/gradle_daemon.html#sec:disabling_the_daemon in the Gradle documentation.
Daemon will be stopped at the end of the build
> Task :compileJava
> Task :processResources UP-TO-DATE
> Task :classes
> Task :resolveMainClassName
> Task :bootJar
> Task :jar
> Task :assemble
> Task :compileTestJava NO-SOURCE
> Task :processTestResources NO-SOURCE
> Task :testClasses UP-TO-DATE
> Task :test NO-SOURCE
> Task :check UP-TO-DATE
> Task :build

BUILD SUCCESSFUL in 28s
5 actionable tasks: 4 executed, 1 up-to-date
```

`test NO-SOURCE` trong Gradle là vì kiểm chứng tích hợp chạy bằng script HTTP và Chromium bên ngoài Gradle; hai script trên đã chạy thật.

### Frontend build thực tế

```text
> pawcare-frontend@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 31 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.46 kB │ gzip:  0.30 kB
dist/assets/index-BdDjOz1o.css    4.13 kB │ gzip:  1.47 kB
dist/assets/index-fzDM4QZo.js   152.62 kB │ gzip: 49.12 kB
✓ built in 1.78s
```

### Git trước commit ghi phiếu nộp

```text
$ git log --oneline
cc4c73a docs: capture verified React history and daily report
87a9410 test: add reproducible API and browser verification
1f2cad5 fix: harden valid dates and frontend error handling
d5ab5e1 feat: connect React stay management and reports to API
392d1cb feat: implement transactional stays, rescheduling and daily reporting
683bda1 docs: specify business rules and verification plan
6865fc1 chore: preserve original PawCare starter kit

$ git diff --stat 6865fc1 HEAD
AGENTS.md                                          |   8 +
 README.md                                          |  31 ++
 docs/plan.md                                       |   8 +
 docs/requirements.md                               |  28 ++
 docs/ui-verification.png                           | Bin 0 -> 148115 bytes
 .../java/com/pawcare/config/DatabaseSetup.java     |  24 ++
 .../com/pawcare/controller/StayController.java     |  82 +++++
 .../java/com/pawcare/exception/ApiException.java   |  16 +
 .../com/pawcare/exception/ApiExceptionHandler.java |  22 ++
 .../main/java/com/pawcare/model/KennelType.java    |  15 +
 .../main/java/com/pawcare/model/RescheduleLog.java |  51 +++
 .../src/main/java/com/pawcare/model/Stay.java      |  79 +++++
 .../main/java/com/pawcare/model/StayStatus.java    |   5 +
 .../repository/RescheduleLogRepository.java        |   9 +
 .../com/pawcare/repository/StayRepository.java     |  29 ++
 .../main/java/com/pawcare/service/StayService.java | 191 ++++++++++++
 pawcare-clinic/database/init.sql                   |  28 +-
 pawcare-clinic/frontend/index.html                 |   1 +
 pawcare-clinic/frontend/src/App.jsx                | 345 +++++++++++++--------
 pawcare-clinic/frontend/src/styles.css             | 113 ++++---
 pawcare-clinic/frontend/vite.config.js             |   2 +-
 scripts/verify-api.mjs                             | 110 +++++++
 scripts/verify-ui.mjs                              | 107 +++++++
 23 files changed, 1124 insertions(+), 180 deletions(-)

$ git status
On branch main
nothing to commit, working tree clean

$ git diff --exit-code 6865fc1 HEAD -- sample-agent.diff
Exit code 0; không có dòng khác biệt.

$ git ls-files | lọc .env, build, .gradle, node_modules, dist
(không có kết quả)

$ git check-ignore pawcare-clinic/.env pawcare-clinic/backend/build pawcare-clinic/backend/.gradle pawcare-clinic/frontend/node_modules pawcare-clinic/frontend/dist
pawcare-clinic/.env
pawcare-clinic/backend/build
pawcare-clinic/backend/.gradle
pawcare-clinic/frontend/node_modules
pawcare-clinic/frontend/dist
```

Rà soát diff chỉ gồm nghiệp vụ, mở rộng schema, ghép UI, quy trình và bằng chứng kiểm chứng. Không mở hoặc đọc nội dung `.env`. Cơ sở dữ liệu kiểm thử riêng, dữ liệu mẫu gốc không bị thay đổi trong repository. Phiếu này được commit ở bước cuối cùng, sau đó kiểm tra lại status và push nhánh main.
