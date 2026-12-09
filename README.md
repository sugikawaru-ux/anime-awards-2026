# ANIME AWARDS 2026
> **Slogan:** *Discover. Review. Vote. Celebrate Anime.*

Website giới thiệu, đánh giá điểm chất lượng (1–10) và bình chọn anime xuất sắc nhất qua bốn mùa **Winter, Spring, Summer và Fall 2026**. Dự án được xây dựng phục vụ đồ án học phần lập trình web cơ bản.

---

## 1. Công nghệ sử dụng
- **HTML5**: Cấu trúc ngữ nghĩa đa trang, tách biệt rõ ràng từng chức năng.
- **CSS3**: Thiết kế giao diện **Dark Mode** chủ đạo **Tím – Xanh Neon – Đen**, hiệu ứng hover mượt mà và hỗ trợ Responsive đa thiết bị (`css/style.css`, `css/responsive.css`, `css/auth.css`, `css/admin.css`).
- **Vanilla JavaScript (ES Modules)**: Xử lý toàn bộ nghiệp vụ phía client, không sử dụng React/Vue/Angular/TypeScript hay Tailwind CSS.
- **Firebase (Web SDK v10 qua ES Modules)**:
  - **Firebase Authentication**: Đăng ký/Đăng nhập Email & Mật khẩu, gửi email xác minh tài khoản, đăng nhập Google OAuth và gửi email đặt lại mật khẩu.
  - **Cloud Firestore**: Lưu trữ người dùng, danh mục anime, mùa phát hành, đánh giá, bình luận, yêu thích, tin nhắn liên hệ và yêu cầu hỗ trợ.

---

## 2. Cấu trúc thư mục dự án
```text
anime-awards-2026/
├── index.html                 # Trang chủ
├── about-me.html              # Giới thiệu sinh viên thực hiện
├── about-school.html          # Giới thiệu trường học
├── seasons.html               # Danh sách anime theo 4 mùa 2026
├── explore.html               # Tìm kiếm, lọc thể loại/mùa & sắp xếp
├── anime-detail.html          # Chi tiết anime, chấm điểm 1-10 & bình luận
├── ranking.html               # Bảng xếp hạng tổng hợp 2026
├── contact.html               # Biểu mẫu liên hệ gửi vào Firestore
├── login.html                 # Đăng nhập Email / Google
├── register.html              # Đăng ký Email (có xác minh) / Google
├── forgot-password.html       # Khôi phục mật khẩu & ghi nhận hỗ trợ
├── profile.html               # Hồ sơ người dùng, yêu thích & lịch sử hoạt động
│
├── admin/
│   ├── dashboard.html         # Thống kê tổng quan hệ thống
│   ├── manage-anime.html      # Thêm/sửa/xóa anime, mùa, thể loại, link xem
│   ├── manage-users.html      # Quản lý danh sách & trạng thái tài khoản
│   ├── manage-comments.html   # Kiểm duyệt bình luận & theo dõi đánh giá
│   ├── manage-support.html    # Xử lý yêu cầu hỗ trợ & tin nhắn liên hệ
│   └── manage-content.html    # Chỉnh sửa nội dung About Me & About School
│
├── css/
│   ├── style.css
│   ├── responsive.css
│   ├── auth.css
│   └── admin.css
│
├── js/
│   ├── firebase-config.js
│   ├── auth.js
│   ├── navigation.js
│   ├── home.js
│   ├── about-me.js
│   ├── about-school.js
│   ├── seasons.js
│   ├── explore.js
│   ├── anime-detail.js
│   ├── ranking.js
│   ├── contact.js
│   ├── profile.js
│   └── admin.js
│
├── images/
│   ├── logo/
│   ├── banners/
│   ├── anime/
│   └── avatars/
│
└── README.md