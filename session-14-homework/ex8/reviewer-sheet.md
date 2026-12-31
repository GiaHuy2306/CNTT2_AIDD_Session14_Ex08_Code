# Phiếu Review PR: `GET /customers?q=...`

## Critical

### 1. Lỗ hổng SQL Injection và vi phạm quy ước truy vấn tham số hóa
- **Vị trí:** `src/routes/customers.js:23-25`
- **Sai gì:** Nối chuỗi trực tiếp đầu vào người dùng (`q` và `phone`) vào câu lệnh SQL:
  `"SELECT id, name, phone, member FROM customers WHERE name LIKE '%" + q + "%' OR phone LIKE '%" + phone + "%' ORDER BY id"`
  Ngoài ra, các ký tự wildcard của `LIKE` (`%`, `_`) trong `q` cũng không được escape.
- **Vì sao:**
  - Cho phép kẻ tấn công chèn mã SQL tùy ý (ví dụ đọc toàn bộ danh sách khách hàng hoặc dùng `UNION SELECT` để trích xuất bảng `settings` chứa `counter_pin_code`).
  - Vi phạm trực tiếp quy ước trong `AGENTS.md`: *"Câu SQL luôn dùng tham số `?` của node:sqlite ... không nối chuỗi người gõ vào câu SQL"*.
- **Cách sửa:** Dùng câu lệnh tham số hóa `?` của `node:sqlite` và escape ký tự `%`, `_`, `\` trước khi đưa vào `LIKE`:
  ```js
  const escapeLike = s => s.replace(/[\\%_]/g, '\\$&');
  const rows = db.prepare(
    "SELECT id, name, phone, member FROM customers WHERE name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' ORDER BY id"
  ).all(`%${escapeLike(q)}%`, `%${escapeLike(phone)}%`);
  ```
- **Cách tái hiện:**
  - Gọi `GET /customers?q=' OR '1'='1` -> API trả về toàn bộ 8 khách hàng thay vì mảng rỗng.
  - Gọi `GET /customers?q=' UNION SELECT 1, setting_key, setting_value, 0 FROM settings --` -> rò rỉ dữ liệu bảng `settings`.

---

## Important

### 2. Nuốt lỗi trong khối `catch`, trả về `200 []` khi DB gặp sự cố
- **Vị trí:** `src/routes/customers.js:27-29`
- **Sai gì:** Bọc truy vấn SQL trong `try { ... } catch (e) { sendJson(res, 200, []); }`.
- **Vì sao:**
  - Che giấu lỗi hệ thống/câu truy vấn bằng cách trả về HTTP `200 []` như thể không tìm thấy khách hàng nào, khiến nhân viên quầy dễ hiểu nhầm là khách chưa tồn tại và tạo khách trùng.
  - Vi phạm quy ước trong `AGENTS.md`: *"không nuốt lỗi: không để `catch` rỗng, không đổi lỗi thành mảng rỗng hay `null`; lỗi không lường trước thì để `src/server.js` ghi log và trả 500"*.
- **Cách sửa:** Bỏ khối `try ... catch` trong `handleFindCustomer` để lỗi không lường trước nổi lên cho `src/server.js` (dòng 25-30) ghi log và trả `500 SERVER_ERROR`.
- **Cách tái hiện:** Với mã hiện tại, gọi `GET /customers?q=a'b` -> câu SQL lỗi cú pháp SQLite nhưng API vẫn trả về `200 []` và không ghi log lỗi nào.

### 3. Không xử lý tiền tố `+84` và tự viết hàm trùng lặp thay vì dùng `normalizePhone()`
- **Vị trí:** `src/routes/customers.js:12-15, 21`
- **Sai gì:** Tự định nghĩa `normalizePhoneNumber(s)` chỉ xóa `[\s.-]`, không chuyển `+84` (hay `84`) thành `0`, và không tận dụng `normalizePhone()` đã có sẵn ở `src/utils/phone.js`.
- **Vì sao:**
  - Không đáp ứng yêu cầu của chị Ba (*"Khách hay đọc số kiểu +84 hoặc có dấu chấm."*). Trong DB, số điện thoại được lưu dạng `0900000103`; khi gõ `+84 900 000 103` hoặc `+84900.000.103`, chuỗi sau chuẩn hóa là `+84900000103`, không khớp với DB.
  - Vi phạm quy ước trong `AGENTS.md`: *"Số điện thoại chuẩn hóa bằng `normalizePhone()` ... trước khi viết hàm mới, tìm trong `src/utils/` xem đã có chưa"*.
- **Cách sửa:** Xóa `normalizePhoneNumber`, import `normalizePhone` từ `../utils/phone`. Vì `normalizePhone()` trả về `null` nếu là số chưa đủ 10 chữ số (trường hợp tìm một phần), có thể kết hợp:
  ```js
  const cleaned = q.replace(/[\s.-]/g, '');
  const phone = normalizePhone(q) || (cleaned.startsWith('+84') ? '0' + cleaned.slice(3) : cleaned);
  ```
- **Cách tái hiện:** Gọi `GET /customers?q=%2B84%20900%20000%20103` (`+84 900 000 103`) -> API trả về `200 []` thay vì khách hàng `Lê Thị Hoa`.

### 4. Bộ test thiếu các trường hợp nghiệp vụ chính và biên bảo mật
- **Vị trí:** `test/find-customer.test.js:1-26`
- **Sai gì:** Chỉ có 3 test cơ bản (`q=Lan`, `q=0900000103`, không có `q`), chưa kiểm tra tìm theo `+84`, dấu chấm (`.`), tìm một phần số điện thoại, `q` toàn khoảng trắng, `error.code`, hay ký tự đặc biệt (`'`, `%`).
- **Vì sao:** Thiếu test cho các yêu cầu cốt lõi của chị Ba khiến lỗi `+84` và SQL injection lọt qua dù `npm test` vẫn xanh.
- **Cách sửa:** Bổ sung test trong `test/find-customer.test.js` cho:
  - Tìm với `+84 900 000 103` và `0900.000.103`
  - Tìm một phần số điện thoại (ví dụ `q=0103`)
  - Tìm với ký tự `'`, `%` không gây lỗi hoặc lộ toàn bộ danh sách
  - `GET /customers?q=%20%20` trả `400` và kiểm tra `r.body.error.code === 'MISSING_QUERY'`
- **Cách tái hiện:** Chạy `npm test` trên nhánh PR hiện tại: cả 3 test đều pass dù tìm `+84` đang hỏng và có SQL injection.

---

## Minor

### 5. Tìm kiếm với chuỗi chỉ gồm dấu phân cách (`.`, `-`) khớp toàn bộ danh sách khách hàng
- **Vị trí:** `src/routes/customers.js:13-15, 21, 24`
- **Sai gì:** Khi `q` là `...` hoặc `---`, `q.trim()` khác rỗng nhưng `normalizePhoneNumber(q)` trả về chuỗi rỗng `""`, khiến điều kiện `OR phone LIKE '%%'` khớp mọi bản ghi.
- **Vì sao:** Trả về toàn bộ danh sách khách hàng khi người dùng nhập dấu chấm/dấu gạch là sai hành vi tìm kiếm.
- **Cách sửa:** Chỉ áp dụng nhánh `OR phone LIKE ?` khi chuỗi `phone` sau chuẩn hóa không rỗng (và có chứa chữ số, ví dụ `/\d/.test(phone)`).
- **Cách tái hiện:** Gọi `GET /customers?q=...` -> API trả về toàn bộ 8 khách hàng.

### 6. Lưu ý về phân biệt hoa/thường tiếng Việt với SQLite `LIKE`
- **Vị trí:** `src/routes/customers.js:24`
- **Sai gì:** Toán tử `LIKE` mặc định của SQLite chỉ không phân biệt hoa/thường với ký tự ASCII (`A-Z`/`a-z`), còn ký tự tiếng Việt có dấu (như `đ`/`Đ`, `ê`/`Ê`) vẫn phân biệt hoa/thường.
- **Vì sao:** Nếu nhân viên gõ `q=đức` để tìm `Phạm Văn Đức`, SQLite `LIKE` sẽ không khớp.
- **Cách sửa:** Cân nhắc lọc theo `name.toLowerCase()` trong JS (danh sách khách tiệm giặt nhỏ) hoặc giữ ghi chú giới hạn nếu chỉ dùng `LIKE` SQL.
- **Cách tái hiện:** Gọi `GET /customers?q=%C4%91%E1%BB%A9c` (`đức`) -> không trả về khách `Phạm Văn Đức`.

---

**Ready to merge?** No — PR chứa lỗ hổng SQL Injection nghiêm trọng, nuốt lỗi trái quy ước `AGENTS.md`, và chưa hỗ trợ tìm số điện thoại dạng `+84` theo đúng yêu cầu.
