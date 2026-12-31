# Phiếu của agent reviewer cho PR 1 (minh họa)

Phiếu này do người soạn viết theo khuôn lời giao ở `starter/prompts/reviewer.txt` (ba mức Critical, Important, Minor và dòng "Ready to merge?"), không phải đầu ra ghi lại của một agent cụ thể. Dùng ở phần Nâng cao khi các bạn không chạy được agent reviewer thật. Phiếu có góp ý đúng và có góp ý sai: kiểm từng góp ý trước khi làm theo.

Bốn chỗ trống đã đưa cho reviewer:

```text
DESCRIPTION: Thêm GET /customers?q=... tìm khách theo tên hoặc số điện thoại (một phần cũng được): route trong src/server.js, hàm handleFindCustomer trong src/routes/customers.js, 3 test trong test/find-customer.test.js.
PLAN_OR_REQUIREMENTS: Yêu cầu của chị Ba (pr-1-description.md, mục "Việc tiệm nhờ") và các quy ước trong AGENTS.md.
BASE_SHA: 94f57b1
HEAD_SHA: 9d9d8c3
```

## Điểm làm tốt

- Route mới thêm đúng một dòng vào bảng `ROUTES`, tên hàm `handleFindCustomer` đúng quy ước handle + Động từ + Danh từ (`src/server.js:12`).
- Thiếu `q` thì trả 400 bằng `sendError` như quy ước (`src/routes/customers.js:20`).
- Có test cho tìm theo tên, theo số điện thoại và trường hợp thiếu `q`.

## Góp ý

### Critical (phải sửa)

1. `src/routes/customers.js:24`. Câu SQL nối thẳng `q` và `phone` vào chuỗi. Người gõ `' OR 1=1 --` đọc được cả bảng `customers`, và đọc được bảng khác bằng `UNION`. Vì sao: trái quy ước "Câu SQL luôn dùng tham số `?`" của `AGENTS.md`, lộ dữ liệu khách. Cách sửa: `... WHERE name LIKE ? OR phone LIKE ? ...` rồi `.all(`%${q}%`, `%${phone}%`)`.
2. `src/routes/customers.js:21`. `normalizePhoneNumber(q)` được gọi khi `q` có thể là `undefined` (không có tham số `q`, hoặc `q` chỉ toàn dấu cách); `s.replace` khi đó ném `TypeError` và làm sập máy chủ. Vì sao: một yêu cầu sai làm ngừng cả API của quầy. Cách sửa: kiểm `q` trước khi gọi hàm chuẩn hóa.

### Important (nên sửa)

3. `src/routes/customers.js:27`. `catch (e) { sendJson(res, 200, []) }` nuốt mọi lỗi: lỗi truy vấn trả về như "không có khách", không ghi log. Vì sao: quầy tưởng khách chưa có và tạo khách trùng; người bảo trì không biết có lỗi. Cách sửa: bỏ `try/catch`, để `src/server.js` ghi log và trả 500 như quy ước.
4. `test/find-customer.test.js`. Ba test chỉ đi đường đúng; chưa có test cho dấu nháy đơn trong `q`, cho số `+84`.

### Minor (có thì tốt)

5. `src/routes/customers.js:13`. `normalizePhoneNumber` làm lại một phần `normalizePhone` trong `src/utils/phone.js`.

## Không đánh giá

- Tốc độ của `LIKE '%...%'` trên bảng lớn: tiệm có vài trăm khách, ngoài yêu cầu.

## Đề nghị thêm

- Thêm test cho đầu vào có dấu nháy đơn để giữ câu lệnh có tham số về sau.

## Kết luận

**Ready to merge?** No

**Lý do:** Lỗi chèn SQL ở dòng 24 và lỗi làm sập máy chủ ở dòng 21 phải sửa trước khi gộp.
