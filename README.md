# Bảo tàng số: Hầm trú ẩn hình chữ A

Bảng thuyết minh điện tử cho sản phẩm học tập môn GDQP-AN của lớp 11A1, Trường THPT Sóc Sơn.

## Chạy trang

Đây là website tĩnh, không cần cài framework hay bước build. Mở `index.html` bằng trình duyệt hoặc chạy một máy chủ tĩnh trong thư mục dự án.

Mô hình 3D dùng Three.js từ CDN nên cần kết nối Internet để tải thư viện. Các ảnh, CSS và JavaScript của dự án dùng đường dẫn tương đối.

## Cấu trúc

- `index.html` — nội dung trang và các khu vực thuyết minh.
- `styles.css`, `palette.css`, `details.css`, `presentation.css`, `model.css`, `immersive.css` — giao diện và kiểu chữ.
- `app.js` — tương tác tab, hộp ảnh và sa bàn 3D.
- `assets/` — ảnh minh họa dùng trên trang.

## Đưa lên GitHub Pages

1. Tạo repository và đưa toàn bộ thư mục dự án lên nhánh `main`.
2. Trong **Settings → Pages**, chọn **Deploy from a branch**, nhánh `main` và thư mục `/ (root)`.
3. Mở địa chỉ GitHub Pages được cấp và thử các nút đổi góc nhìn, xoay, phóng to, các tab thuyết minh trên máy tính và điện thoại.

Không đổi vị trí thư mục `assets/` hoặc các file HTML/CSS/JS nếu chưa cập nhật những đường dẫn tương đối đang dùng.
