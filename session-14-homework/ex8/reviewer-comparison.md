# Bài 8: So sánh với agent reviewer (PR 1)

Mức AI: AI-2 khi chạy agent reviewer ở hội thoại mới; AI-0 khi kiểm từng góp ý của reviewer.

- Họ tên: (Điền họ tên của bạn)
- Lớp: (Điền lớp của bạn)
- Nguồn phiếu reviewer (chạy thật, hoặc phiếu minh họa `ai-code-review/sample-reviewer-sheet.md`): chạy thật (`reviewer-sheet.md`), kiểm thêm góp ý #2 từ phiếu minh họa `ai-code-review/sample-reviewer-sheet.md` vì phiếu chạy thật không có góp ý sai
- BASE_SHA: 94f57b18bdf4a514fa426a091313d5a00ab78216
- HEAD_SHA: 9d9d8c3ee00abc27cb32e97a7e27f8192aa33e3a
- Lượt gửi cho agent: 1 lượt

Mỗi góp ý của reviewer một dòng. Cột "Lệnh kiểm" ghi lệnh em chạy để cho lỗi xảy ra (trong dấu backtick). Cột "Quyết định": Nhận (lỗi xảy ra thật) hoặc Bác (lệnh cho thấy không xảy ra; ghi lý do kèm dòng mã).

| Góp ý của reviewer (file:dòng) | Mức reviewer ghi | Lệnh kiểm | Kết quả chạy | Quyết định | Lý do |
|---|---|---|---|---|---|
| [Chạy thật] `src/routes/customers.js:23-25` nối thẳng `q` và `phone` vào SQL gây SQL Injection | Critical | `node scripts/try-api.js GET "/customers?q=%27%20OR%201%3D1%20--"` | Trả về `200` cùng toàn bộ 8 khách hàng | Nhận | Chuỗi `' OR 1=1 --` chèn trực tiếp vào câu SQL ở `src/routes/customers.js:24` làm lộ toàn bộ bảng `customers`. |
| [Chạy thật] `src/routes/customers.js:27-29` `catch (e)` nuốt lỗi và trả `200 []` | Important | `node scripts/try-api.js GET "/customers?q=a%27b"` | Trả về `200 []`, không ghi log lỗi | Nhận | Dấu nháy đơn gây lỗi cú pháp SQLite nhưng `catch` ở `src/routes/customers.js:27-29` nuốt lỗi và trả `200 []`. |
| [Chạy thật] `src/routes/customers.js:12-15` tự viết `normalizePhoneNumber`, không hỗ trợ `+84` | Important | `node scripts/try-api.js GET "/customers?q=%2B84%20900%20000%20103"` | Trả về `200 []`, không tìm thấy Lê Thị Hoa | Nhận | Hàm `normalizePhoneNumber` ở dòng 13-15 chỉ bỏ `[\s.-]`, không đổi `+84` thành `0` như `normalizePhone` trong `src/utils/phone.js`. |
| [Chạy thật] `test/find-customer.test.js:1-26` thiếu test cho `+84`, dấu nháy đơn, `q` toàn khoảng trắng | Important | `node --test` | 12/12 test pass dù lỗi SQLi và `+84` vẫn tồn tại | Nhận | Bộ test chỉ kiểm 3 trường hợp cơ bản trong `test/find-customer.test.js:5-26`, bỏ sót các ca lỗi thật. |
| [Chạy thật] `src/routes/customers.js:13-15` `q=...` thành `phone=""` khớp mọi bản ghi | Minor | `node scripts/try-api.js GET "/customers?q=..."` | Trả về `200` cùng toàn bộ 8 khách hàng | Nhận | Dòng 14 xóa dấu chấm khiến `phone` rỗng, câu SQL dòng 24 thành `phone LIKE '%%'` khớp tất cả khách. |
| [Chạy thật] `src/routes/customers.js:24` SQLite `LIKE` phân biệt hoa/thường tiếng Việt có dấu | Minor | `node scripts/try-api.js GET "/customers?q=%C4%91%E1%BB%A9c"` | Trả về `200 []`, không ra Phạm Văn Đức | Nhận | `LIKE` mặc định của SQLite ở dòng 24 chỉ không phân biệt hoa/thường với ASCII, không khớp `đ` với `Đ`. |
| [Phiếu minh họa] `src/routes/customers.js:21` gọi `normalizePhoneNumber(q)` khi `q` là `undefined` hoặc toàn dấu cách gây sập máy chủ | Critical | `node scripts/try-api.js GET /customers` và `node scripts/try-api.js GET "/customers?q=%20%20%20"` | Cả hai lệnh đều trả về `400 MISSING_QUERY`, máy chủ không sập | Bác | Ở `src/routes/customers.js` dòng 19-20 đã gán mặc định `''`, `.trim()` và `if (!q) return sendError(...)` trước dòng 21 nên `q` không thể là `undefined` hay rỗng khi gọi `normalizePhoneNumber(q)`. |

- Một câu rút ra: Mọi góp ý của agent reviewer (kể cả mức Critical) đều chỉ là giả thuyết cho đến khi tự tay chạy lệnh kiểm chứng trên mã nguồn thực tế để phân biệt lỗi thật với nhận định sai.
