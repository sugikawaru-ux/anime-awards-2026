// ============================================================================
// js/about-me.js - Dữ liệu sinh viên thực hiện đồ án (dễ chỉnh sửa)
// ============================================================================

const STUDENT_PROFILE = {
  fullName: "Nguyễn Minh Khoa",
  studentId: "SV20260148",
  className: "D23CNTT-02",
  major: "Công nghệ thông tin / Phát triển ứng dụng web",
  avatar: "images/avatars/student-avatar.jpg",
  hobbies: [
    "Xem anime theo mùa",
    "Lập trình Frontend thuần",
    "Chỉnh sửa ảnh & thiết kế poster",
    "Theo dõi giải đấu Esports"
  ],
  bio: "Tôi là sinh viên đang theo học chuyên ngành lập trình web, yêu thích việc xây dựng các giao diện tương tác trực quan bằng HTML5, CSS3 và Vanilla JavaScript kết hợp cơ sở dữ liệu đám mây Firebase.",
  reasonForTopic:
    "Anime theo từng năm luôn có số lượng tác phẩm lớn và đa dạng thể loại. Tôi chọn đề tài ANIME AWARDS 2026 để thực hành trọn vẹn quy trình xây dựng website: tổ chức dữ liệu theo mùa, tìm kiếm/lọc đa tiêu chí, xác thực người dùng, bình chọn - bình luận thời gian thực và quản trị nội dung."
};

function renderAboutMe() {
  const container = document.getElementById("aboutMeContainer");
  if (!container) return;

  const fallbackAvatar = "https://placehold.co/400x400/131324/00f5d4?text=STUDENT";
  const hobbyHTML = STUDENT_PROFILE.hobbies
    .map((hobby) => `<span class="hobby-tag">${hobby}</span>`)
    .join("");

  container.innerHTML = `
    <aside class="info-card">
      <div class="avatar-frame">
        <img
          src="${STUDENT_PROFILE.avatar}"
          alt="Ảnh đại diện ${STUDENT_PROFILE.fullName}"
          onerror="this.onerror=null; this.src='${fallbackAvatar}';"
        />
      </div>
      <h2 style="font-size: 1.3rem; font-weight: 800;">${STUDENT_PROFILE.fullName}</h2>
      <p style="color: var(--accent-cyan); font-size: 0.9rem; margin-top: 4px;">
        MSSV: ${STUDENT_PROFILE.studentId}
      </p>
      <p style="color: var(--text-secondary); font-size: 0.86rem; margin-top: 4px;">
        Lớp: ${STUDENT_PROFILE.className}
      </p>
    </aside>

    <div class="info-card">
      <span class="section__tag">HỒ SƠ SINH VIÊN</span>
      <h2 class="section__title" style="margin-bottom: 10px;">Thông Tin Học Tập & Đề Tài</h2>
      <p style="color: var(--text-secondary);">${STUDENT_PROFILE.bio}</p>

      <div class="info-list">
        <div class="info-item">
          <span class="info-item__label">Họ và tên</span>
          <span class="info-item__value">${STUDENT_PROFILE.fullName}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Mã sinh viên</span>
          <span class="info-item__value">${STUDENT_PROFILE.studentId}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Lớp</span>
          <span class="info-item__value">${STUDENT_PROFILE.className}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Ngành học</span>
          <span class="info-item__value">${STUDENT_PROFILE.major}</span>
        </div>
      </div>

      <div style="margin-top: 22px;">
        <span class="info-item__label">Sở thích cá nhân</span>
        <div class="hobby-tags">${hobbyHTML}</div>
      </div>

      <div style="margin-top: 22px;">
        <span class="info-item__label">Lý do chọn đề tài ANIME AWARDS 2026</span>
        <p style="color: var(--text-secondary); margin-top: 6px;">${STUDENT_PROFILE.reasonForTopic}</p>
      </div>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", renderAboutMe);