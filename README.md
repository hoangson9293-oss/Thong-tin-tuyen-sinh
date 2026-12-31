# Website Thông Tin Tuyển Sinh — Đại Học Huế

Website tĩnh gọn nhẹ (HTML + Tailwind CSS CDN + JavaScript thuần), chạy trực tiếp trên **GitHub Pages** và quản trị toàn bộ nội dung bằng trang `/admin.html` theo phương án tải/upload file `data.json`.

## Cấu trúc thư mục
- `index.html`: Trang chính (Banner logo Đại Học Huế, 2 phần tuyển sinh, nút đăng ký Google Form, link duy nhất tới trang Liên hệ).
- `khoa-hoc.html`: Trang phụ hiển thị chi tiết từng khóa học/ngành học khi click từ trang chính.
- `lien-he.html`: Trang phụ hiển thị số điện thoại tư vấn và thông tin liên hệ.
- `admin.html`: Trang quản trị trực quan (mật khẩu mặc định: `hue2026`).
- `data.json`: File lưu toàn bộ nội dung website.
- `images/logo.png`: Logo Đại Học Huế.

## Cách đưa lên GitHub Pages chạy thử
1. Tạo Repository mới trên GitHub (chế độ **Public**), ví dụ: `tuyen-sinh-dh-hue`.
2. Giải nén toàn bộ thư mục này, chọn **Add file → Upload files** trên GitHub rồi kéo thả tất cả các file và thư mục con (`index.html`, `khoa-hoc.html`, `lien-he.html`, `admin.html`, `data.json`, `css/`, `js/`, `images/`) vào.
3. Bấm **Commit changes**.
4. Vào **Settings → Pages** → ở mục **Branch** chọn `main` và `/ (root)` → bấm **Save**.
5. Đợi khoảng 1 phút, link website sẽ hiện ra dạng `https://<ten-tai-khoan>.github.io/tuyen-sinh-dh-hue/`.

## Cách chỉnh sửa nội dung bằng trang Admin
1. Truy cập `https://<link-web-cua-ban>/admin.html` và đăng nhập bằng mật khẩu `hue2026` (có thể đổi mật khẩu ở Tab 1).
2. Chỉnh sửa Banner, dán link Google Form, thêm nội dung chi tiết khóa học, cập nhật số điện thoại tư vấn.
3. Bấm **Lưu tạm & Xem trước** để kiểm tra giao diện trước khi xuất bản.
4. Bấm **Tải về data.json**.
5. Vào Repository trên GitHub → **Add file → Upload files** → kéo thả file `data.json` vừa tải về để ghi đè lên file cũ → bấm **Commit changes**. Sau khoảng 30–60 giây, toàn bộ website sẽ hiển thị nội dung mới.
