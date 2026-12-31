# Chuẩn bị máy cho BTVN Session 14

| Cần có | Kiểm bằng | Ghi chú |
|---|---|---|
| Node 22.5 trở lên | `node --version` | Repo `laundry-api` dùng `node:sqlite`, Node cũ hơn 22.5 báo `No such built-in module: node:sqlite`. Tải ở nodejs.org (bản LTS), cài xong mở lại terminal |
| Git, đã đặt tên và email | `git --version`, `git config user.name`, `git config user.email` | Chưa có tên thì `git commit` báo "Please tell me who you are". Đặt: `git config --global user.name "Họ và tên"` và `git config --global user.email "email-cua-ban@example.com"` |
| Git Bash | `bash --version` | Cài kèm Git trên Windows. Lệnh trong đề viết cho Git Bash |
| Python 3.10 trở lên | `python --version` | Chỉ Bài 7 cần (`python check.py`) |
| Antigravity IDE đã đăng nhập | mở một thư mục, gửi một câu chào trong ô trò chuyện của agent | Chỉ Bài 6 và Bài 8 cần |

Kiểm nhanh tất cả (trừ Antigravity): đứng ở thư mục gốc của gói, chạy

```
node check-environment.js
```

Mọi dòng phải là `ĐẠT`. Dòng `LƯU Ý` về Python chỉ ảnh hưởng Bài 7.

**Mở terminal ở đúng thư mục.** Trong File Explorer, mở thư mục của bài (ví dụ `ex3`), bấm chuột phải vào chỗ trống, chọn "Open Git Bash here". Hoặc trong Git Bash gõ `cd /d/aidd-s14-homework/session-14-homework/ex3` (đổi theo chỗ bạn giải nén). Gõ `ls` phải thấy các tệp của bài.

**Không dùng mạng, không cài gói npm.** Các repo trong gói chỉ dùng thư viện có sẵn của Node; không cần `npm install`.
