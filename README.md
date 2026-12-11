# Kho DIY (bản công khai)

Bản tĩnh của Kho DIY, phục vụ qua GitHub Pages. Bản này chỉ có hai phần **Kho DIY** và **Linh kiện mới** (cùng trang chi tiết từng mục). Mọi phần khác, cùng việc duyệt, thêm, sửa, ẩn mục và quét nguồn, chỉ có trên bản quản trị trong Claude.

Trang tự nhận ra khi không chạy trong Claude và đọc các mục đã duyệt từ `data/live.json`.

## Cập nhật dữ liệu

Tác vụ quét định kỳ làm việc này sau mỗi lượt quét (bước 7 trong RUNBOOK của dự án):

1. Xuất collection `items` của artifact bằng `db_list` (mỗi dòng một JSON).
2. `python3 -I tools/export_live.py --items items.txt --out data/live.json`
   Chỉ mục có `status: "published"` được đưa ra; lịch sử sửa và mã người dùng bị bỏ. Nguồn, lịch sử quét, video, hàng chờ không bao giờ được đưa lên repo.
3. Commit và push lên `main`. GitHub Pages tự đăng lại sau khoảng một phút.

`catalog.json`, `basics.json` là danh mục gốc, chép từ thư mục `site/` của dự án khi chúng đổi.
