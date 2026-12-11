# Kho DIY

Bản tĩnh của Kho DIY, phục vụ qua GitHub Pages.

- **Khách** thấy hai phần **Kho DIY** và **Linh kiện mới** (cùng trang chi tiết từng mục), đọc từ `data/live.json`: chỉ các mục đã duyệt.
- **Quản trị**: bấm **Đăng nhập**, nhập mật khẩu. Trang mở khóa dữ liệu ẩn ngay trong trình duyệt và hiện mọi phần còn lại (DIY hoàn thiện, Video, Tổng hợp nguồn, Link chú ý, Nguồn theo dõi, SourceRadar, Thêm thành phẩm, Duyệt). Sửa, duyệt, ẩn mục được lưu thẳng lên repo.

## Mã hóa

| Tệp | Nội dung |
| --- | --- |
| `data/live.json` | Mục đã duyệt, dạng rõ (công khai). |
| `data/private.enc.json` | Toàn bộ dữ liệu ẩn (mục, hàng chờ, nguồn, lịch sử quét, video, link chú ý), mã hóa AES-256-GCM bằng khóa dữ liệu. |
| `keys/vault.json` | Khóa dữ liệu, được khóa hai lần: bằng mật khẩu (PBKDF2-SHA256, 600.000 vòng) và bằng khóa công khai RSA-OAEP của bộ quét. Kèm khóa GitHub để lưu từ web, mã hóa bằng khóa dữ liệu. |
| `keys/scanner-public.json` | Khóa công khai của bộ quét. Khóa riêng chỉ nằm trong thư mục dự án riêng tư của chủ sở hữu. |

`vault.js` chứa toàn bộ phần mã hóa, dùng chung cho trang và công cụ Node.

## Cài đặt

1. Tạo khóa GitHub dạng fine-grained, chỉ cho repo này, quyền **Contents: Read and write**.
2. Mở `setup.html` trên trang, đặt mật khẩu (ít nhất 12 ký tự) và dán khóa GitHub. Trang tự tạo `keys/vault.json`.
   Dùng lại `setup.html` để đổi mật khẩu hoặc thay khóa GitHub khi khóa hết hạn.

## Bộ quét

`tools/vault-cli.js` giải mã, áp kết quả quét, mã hóa lại và ghi `data/live.json`. Xem RUNBOOK của dự án, mục "Cách B".

## Kiểm thử

`tests/admin-e2e.js` chạy toàn bộ luồng (cài đặt, đăng nhập, duyệt, gộp với bộ quét, ẩn mục, đăng xuất) trên GitHub API giả lập.
