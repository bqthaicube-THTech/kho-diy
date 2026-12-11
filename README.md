# Kho DIY (bản công khai)

Bản tĩnh của Kho DIY, phục vụ qua GitHub Pages. Trang tự nhận ra khi không chạy trong Claude và đọc dữ liệu đã duyệt từ `data/live.json` thay cho cơ sở dữ liệu của artifact. Bản này chỉ để xem: duyệt hàng chờ, thêm, sửa, ẩn mục và yêu cầu quét vẫn làm trên bản Claude.

## Cập nhật dữ liệu

1. Xuất các collection `items`, `videos`, `sources`, `scans` của artifact bằng `db_list` (mỗi dòng một JSON).
2. Chạy `python3 -I tools/export_live.py --items items.txt --videos videos.txt --sources sources.txt --scans scans.txt --out data/live.json`.
   Chỉ mục và video có `status: "published"` được đưa ra; lịch sử sửa và mã người dùng bị bỏ.
3. Commit và push lên `main`. GitHub Pages tự đăng lại sau khoảng một phút.

`catalog.json`, `basics.json`, `videos.json` là danh mục gốc, chép từ thư mục `site/` của dự án khi chúng đổi.
