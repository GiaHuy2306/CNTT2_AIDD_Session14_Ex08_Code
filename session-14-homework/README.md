# Gói bài tập Session 14: Dự án legacy (review, debug, test bao quanh, dọn từng bước)

**Tải zip về máy rồi giải nén.** Không làm trong trình xem zip của Drive (ở đó chỉ thấy tên tệp, không chạy được). Nên giải nén vào một đường dẫn ngắn, ví dụ `D:\aidd-s14-homework`.

Đọc `SETUP.md` trước, rồi chạy `node check-environment.js` để biết máy đã sẵn sàng chưa.

## Bối cảnh chung

Nhóm chị Linh vừa nhận bảo trì `laundry-api`, API của tiệm giặt ủi Cô Ba (mã từ 2024, người viết cũ đã nghỉ). Có ba việc: review hai PR do agent viết, sửa báo lỗi doanh thu của chị Ba, viết test bao quanh rồi dọn module tính tiền `src/pricing.js`. Bài 7 dùng một dự án khác (`parking-lot`, bãi gửi xe) để luyện lại review và test bao quanh.

## Các bài

| Bài | Thư mục | Việc chính | Cấp độ | Thời gian | Mức AI |
|---|---|---|---|---|---|
| 1 | `ex1` | Đọc diff PR 1 theo checklist năm mục (không cần repo) | Dễ | 20 phút | AI-0 |
| 2 | `ex2` | Ra giả thuyết cho báo lỗi doanh thu bằng lệnh chạy thật | Dễ | 20 phút | AI-0 |
| 3 | `ex3` | Tái hiện bằng test đỏ, sửa đúng gốc, chứng minh chống quay lại | Trung bình | 35 phút | AI-0 |
| 4 | `ex4` | Test bao quanh `src/pricing.js`, cho bản sai chạy qua | Trung bình | 35 phút | AI-0 |
| 5 | `ex5` | Phản biện mã AI: review hai PR, chạy thật cho lỗi xảy ra | Khá | 45 phút | AI-0 |
| 6 | `ex6` | Giao agent dọn `src/pricing.js` từng bước, mỗi bước một commit | Khá | 40 phút | AI-2 |
| 7 | `ex7` | Bài tổng hợp: review PR và test bao quanh trên dự án `parking-lot` | Giỏi | 60 phút | AI-0 |
| 8 | `ex8` | Kiểm phiếu của agent reviewer bằng lệnh (tùy chọn) | Xuất sắc | 30 phút | AI-2 |

Mỗi bài làm độc lập: bài nào cũng có sẵn đủ thứ trong thư mục của nó (bài cần repo thì có `starter/setup-repo.js` dựng repo đúng trạng thái). Nên làm theo thứ tự 1 đến 8. Chỉ Bài 6 và Bài 8 dùng agent trong Antigravity; hai bài này có đường dự phòng khi hết lượt.

## Công cụ tự kiểm

| Bài | Lệnh (đứng trong thư mục của bài) |
|---|---|
| 1 | `node check-sheet.js checklist-sheet.md` |
| 2 | `node check-sheet.js hypothesis-sheet.md` |
| 3, 4, 5, 6, 8 | `node check-exercise.mjs laundry-api` |
| 7 | `python check.py` |

Công cụ in `ĐẠT` / `HỎNG` (Bài 1, 2) hoặc `Đạt` / `Chưa đạt` (các bài khác) cho từng mục, kèm gợi ý sửa. Công cụ kiểm hình thức và chạy lại test, lệnh của bạn; nội dung góp ý, giả thuyết có đúng không vẫn do giảng viên chấm.

## Quy tắc chung

- Lệnh trong đề chạy được ở Git Bash. Lệnh có dạng `LAUNDRY_API_NOW="..." node ...` chỉ chạy ở Git Bash.
- Dòng `ExperimentalWarning: SQLite is an experimental feature` là cảnh báo của Node 22, bỏ qua.
- Không sửa `data/`, `scripts/`, `package.json`, `AGENTS.md`, test có sẵn của repo. Không merge nhánh PR, không sửa nhánh PR.
- Lỡ làm hỏng repo: dựng repo mới bằng `node starter/setup-repo.js --name laundry-api-2` (rồi dùng `laundry-api-2` trong lệnh tự kiểm), hoặc đổi tên thư mục cũ.
- Không chép khóa, mật khẩu, email đăng nhập vào bài nộp. Khi nén bài, không nén `node_modules`.
